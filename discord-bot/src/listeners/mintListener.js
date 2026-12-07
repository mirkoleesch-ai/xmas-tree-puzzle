const {
  EmbedBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const { ethers } = require("ethers");
const { renderTreeState } = require("../../../generator/renderLiveTree");
const { renderFlexCard } = require("../../../generator/renderFlexCard");
const { TOTAL_PIECES, getPieceTraits, getDynamicPriceEth } = require("../../../generator/traits");
const { CONTRACT_ABI, formatEth, shortenAddress, buildProgressBar } = require("../contract");
const { recordMintAttribution, markMilestoneIfNew } = require("../stateStore");
const path = require("path");
let exportGermanTaxFiles = null;
try {
  ({ exportGermanTaxFiles } = require("../taxLedger"));
} catch (_) {}

const RARITY_COLORS = {
  Legendary: 0xffd700,
  Rare: 0xc084fc,
  Common: 0x00f5ff,
};

const CROSSPOST_MILESTONES_PCT = [10, 25, 50, 75, 90, 100];

async function crosspostMilestone({ config, treePngBuffer, caption, mintedTotal, nextPriceEth }) {
  // 1. Optional Telegram Channel Cross-Post (sendPhoto with live growing tree PNG)
  if (config.telegramBotToken && config.telegramChatId) {
    try {
      const form = new FormData();
      form.append("chat_id", config.telegramChatId);
      form.append("caption", caption);
      form.append("photo", new Blob([treePngBuffer], { type: "image/png" }), `xmas-tree-${mintedTotal}.png`);
      const res = await fetch(`https://api.telegram.org/bot${config.telegramBotToken}/sendPhoto`, {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        console.warn("[CrossPost] Telegram sendPhoto HTTP", res.status);
      } else {
        console.log(`[CrossPost] Telegram milestone posted (${mintedTotal}/${TOTAL_PIECES})`);
      }
    } catch (err) {
      console.warn("[CrossPost] Telegram error:", err.message || err);
    }
  }

  // 2. Optional X / Make / Zapier / n8n Cross-Post Webhook
  if (config.xCrosspostWebhookUrl) {
    try {
      const res = await fetch(config.xCrosspostWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "XMAS26_MILESTONE",
          mintedTotal,
          maxSupply: TOTAL_PIECES,
          nextPriceEth,
          caption,
          mintWebsiteUrl: config.mintWebsiteUrl,
        }),
      });
      if (!res.ok) console.warn("[CrossPost] X webhook HTTP", res.status);
    } catch (err) {
      console.warn("[CrossPost] X webhook error:", err.message || err);
    }
  }
}

async function tryGrantDiscordRole({ channel, discordUserId, roleId, reason }) {
  if (!discordUserId || !roleId || !channel?.guild) return false;
  try {
    const member = await channel.guild.members.fetch(discordUserId);
    if (member && !member.roles.cache.has(roleId)) {
      await member.roles.add(roleId, reason);
      return true;
    }
  } catch (err) {
    console.warn(`[Roles] Could not assign role ${roleId} to ${discordUserId}:`, err.message || err);
  }
  return false;
}

/**
 * Real-time viral announcement engine for PieceMinted events:
 * - Renders BOTH live growing tree PNG & personalized Social Flex-Card PNG
 * - Adds 1-Click "Auf X teilen" button under every announcement
 * - Triggers Golden Ticket milestones (every 25th piece) & Sniper countdowns (<=3 left)
 * - Updates Multi-Server Battle leaderboard & awards "Weihnachts-Elf" role at 3 referrals
 * - Cross-posts major milestones (10%, 25%, 50%, 75%, 90%, 100%) to Telegram & X webhook
 */
function startMintListener({ discordClient, contractClient, config, bonusAirdropper = null }) {
  if (!config.announcementChannelId) {
    console.warn("[MintListener] ANNOUNCEMENT_CHANNEL_ID not set — live announcements disabled.");
    return { stop: async () => {} };
  }

  const seenEvents = new Set();
  const goldenStep = Math.max(5, Number(config.goldenTicketStep) || 25);
  let stopped = false;
  let pollTimer = null;
  let reconnectTimer = null;
  let lastPolledBlock = null;
  let wsProvider = null;
  let wsContract = null;

  async function announceMint({ minter, tokenId, pricePaidWei, newTotalSupply, txHash }) {
    const id = Number(tokenId);
    const total = Number(newTotalSupply);
    const dedupeKey = `${txHash || "nohash"}:${id}`;
    if (seenEvents.has(dedupeKey)) return;
    seenEvents.add(dedupeKey);
    if (seenEvents.size > 2000) {
      const oldest = seenEvents.values().next().value;
      seenEvents.delete(oldest);
    }

    try {
      const channel = await discordClient.channels.fetch(config.announcementChannelId);
      if (!channel || !channel.isTextBased()) {
        console.error(`[MintListener] Channel ${config.announcementChannelId} is missing or not text-based.`);
        return;
      }

      const traits = getPieceTraits(id);
      const soldOut = total >= TOTAL_PIECES;
      const paidEth = formatEth(pricePaidWei);
      const nextPriceEth = soldOut ? null : getDynamicPriceEth(total).toFixed(5);
      const pctNum = (total / TOTAL_PIECES) * 100;
      const pct = pctNum.toFixed(1);
      const bar = buildProgressBar(total, TOTAL_PIECES, 14);

      // Server-Battle & Referral attribution
      const { link, serverName, referralUnlock } = recordMintAttribution({ minter, tokenId: id });
      const buyerLabel = link?.discordTag ? `@${link.discordTag} (${shortenAddress(minter)})` : shortenAddress(minter);

      // Golden Ticket logic (every 25th piece: #25, #50, #75, ... #500)
      const isGoldenTicket = id % goldenStep === 0;
      const nextGoldenId = Math.min(TOTAL_PIECES, Math.ceil((total + 1) / goldenStep) * goldenStep);
      const piecesToNextGolden = nextGoldenId - total;
      const showSniperAlert = !soldOut && !isGoldenTicket && piecesToNextGolden > 0 && piecesToNextGolden <= 3;

      // Render both Live Tree & personalized Social Flex-Card in parallel
      const [treePngBuffer, flexPngBuffer] = await Promise.all([
        renderTreeState(total, { currentPriceEth: soldOut ? paidEth : nextPriceEth }),
        renderFlexCard({
          tokenId: id,
          minter: shortenAddress(minter),
          mintedCount: total,
          pricePaidEth: paidEth,
          nextPriceEth: nextPriceEth || paidEth,
          buyerLabel,
          serverName,
          isGoldenTicket,
        }),
      ]);

      const treeFile = `growing-tree-${total}.png`;
      const flexFile = `flex-piece-${id}.png`;
      const attachments = [
        new AttachmentBuilder(treePngBuffer, { name: treeFile }),
        new AttachmentBuilder(flexPngBuffer, { name: flexFile }),
      ];

      const buyerLink = `[${shortenAddress(minter)}](${config.explorerBaseUrl}/address/${minter})`;
      const txLink = txHash ? ` · [BaseScan](${config.explorerBaseUrl}/tx/${txHash})` : "";
      const osLink = `${config.openseaBaseUrl}/${config.contractAddress}/${id}`;

      const extraNotices = [];
      let bonusResult = null;
      if ((id >= 4 && id <= 13) || (id >= 491 && id <= 500)) {
        if (bonusAirdropper && typeof bonusAirdropper.maybeAirdropForPiece === "function") {
          bonusResult = await bonusAirdropper.maybeAirdropForPiece({
            recipient: minter,
            treePieceId: id,
          });
        }
      }

      if (id >= 4 && id <= 13) {
        const nikRem = Math.max(0, 13 - id);
        if (bonusResult?.status === "airdropped") {
          extraNotices.push(
            `🎅 **2-FÜR-1 NIKOLAUS-BONUS ZUGESTELLT!** **Cyber Neon-Nikolaus #${id - 3}/10** wurde soeben vollautomatisch an deine Wallet geairdroppt! · [Bonus-TX](${bonusResult.basescanUrl}) · [Auf OpenSea](${bonusResult.openseaUrl}) *(Noch ${nikRem}/10 frei)*`
          );
        } else {
          extraNotices.push(
            `🎅 **2-FÜR-1 NIKOLAUS-BONUS FREIGESCHALTET!** Käufer von Teil **#${id}** erhält gratis **Cyber Neon-Nikolaus #${id - 3}/10** als Bonus-NFT per Airdrop! *(Noch ${nikRem}/10 frei)*`
          );
        }
      } else if (id >= 491 && id <= 500) {
        const angRem = Math.max(0, 500 - id);
        if (bonusResult?.status === "airdropped") {
          extraNotices.push(
            `👑 **FINALE-TROPHÄE ZUGESTELLT!** **Golden Cyber-Angel #${id - 490}/10** wurde soeben vollautomatisch an deine Wallet geairdroppt! · [Bonus-TX](${bonusResult.basescanUrl}) · [Auf OpenSea](${bonusResult.openseaUrl}) *(Noch ${angRem}/10 frei)*`
          );
        } else {
          extraNotices.push(
            `👑 **FINALE-TROPHÄE FREIGESCHALTET!** Baum-Vollender von Teil **#${id}** erhält gratis **Golden Cyber-Angel #${id - 490}/10** per Airdrop! *(Noch ${angRem}/10 frei)*`
          );
        }
      }
      if (isGoldenTicket) {
        extraNotices.push(
          `🎟️ **GOLDEN TICKET GEWINNER!** Teil **#${id}** schaltet den geheimen **VIP-Role-Pass** frei!`
        );
        if (link?.discordUserId && config.goldenTicketRoleId) {
          await tryGrantDiscordRole({
            channel,
            discordUserId: link.discordUserId,
            roleId: config.goldenTicketRoleId,
            reason: `XMAS26 Golden Ticket #${id}`,
          });
        }
      } else if (showSniperAlert) {
        extraNotices.push(
          `⚡ **SNIPER-ALARM:** NUR NOCH **${piecesToNextGolden} ${
            piecesToNextGolden === 1 ? "TEIL" : "TEILE"
          }** bis zum nächsten **Golden-Ornament #${nextGoldenId}** (VIP-Role-Pass)!`
        );
      }
      if (serverName) {
        extraNotices.push(`🏆 **Server-Battle:** +1 Punkt für **${serverName}** (\`/top-servers\`)!`);
      }
      if (referralUnlock) {
        extraNotices.push(
          `🧝 **Weihnachts-Elf freigeschaltet!** \`${shortenAddress(referralUnlock.referrerWallet)}\` hat **${referralUnlock.count} Freunde** geworben!`
        );
        if (referralUnlock.discordUserId && config.elfRoleId) {
          await tryGrantDiscordRole({
            channel,
            discordUserId: referralUnlock.discordUserId,
            roleId: config.elfRoleId,
            reason: "XMAS26 3+ Referrals — Weihnachts-Elf",
          });
        }
      }

      const embed = new EmbedBuilder()
        .setColor(isGoldenTicket ? 0xffd700 : RARITY_COLORS[traits.rarity] || 0x00ff9c)
        .setTitle(
          soldOut
            ? `🎆 FINALE! Puzzleteil #${id} gemintet — DER WEIHNACHTSBAUM IST VOLLSTÄNDIG! 🎄`
            : isGoldenTicket
            ? `🎟️ GOLDEN TICKET #${id} GEKNACKT! Der Baum glüht auf Base!`
            : `🎄 Neues Puzzleteil #${id} leuchtet am Baum!`
        )
        .setURL(osLink)
        .setDescription(
          `${buyerLink} hat **[Weihnachts-Puzzleteil #${id}](${osLink})** (**${traits.rarity}** · ${traits.shape.labelDe} in *${traits.palette.name}*) gemintet!${txLink}\n\n` +
            `${bar} **${total} / ${TOTAL_PIECES} (${pct}%)**` +
            (extraNotices.length > 0 ? `\n\n${extraNotices.join("\n")}` : "")
        )
        .addFields(
          { name: "👤 Käufer", value: `\`${buyerLabel}\``, inline: true },
          { name: "🧩 Token-ID", value: `**#${id}** (${traits.tier})`, inline: true },
          { name: "💰 Bezahlt", value: `**${paidEth} ETH**`, inline: true },
          {
            name: "📈 Neuer Live-Preis",
            value: soldOut ? "🏆 **SOLD OUT (500/500)**" : `**${nextPriceEth} ETH**`,
            inline: true,
          },
          {
            name: "✨ Seltenheit & Form",
            value: `${traits.rarity} · ${traits.shape.labelDe}`,
            inline: true,
          },
          {
            name: "🎟️ Nächstes Golden Ticket",
            value: soldOut ? "Abgeschlossen" : `**#${nextGoldenId}** (noch ${piecesToNextGolden})`,
            inline: true,
          }
        )
        .setThumbnail(`attachment://${flexFile}`)
        .setImage(`attachment://${treeFile}`)
        .setFooter({ text: "The Growing Christmas Tree (XMAS26) on Base · Teile deine Flex-Card auf X!" })
        .setTimestamp();

      const tweetText = `🎄 Teil #${id}/500 (${traits.rarity} ${traits.shape.labelDe}) leuchtet jetzt bei "The Growing Christmas Tree" (XMAS26) auf Base! Fortschritt: ${total}/500 (${pct}%) · Live-Preis: ${
        soldOut ? "SOLD OUT" : `${nextPriceEth} ETH`
      } ✨`;
      const xIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        tweetText
      )}&url=${encodeURIComponent(config.mintWebsiteUrl)}`;

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel("𝕏 Auf X (Twitter) teilen")
          .setStyle(ButtonStyle.Link)
          .setURL(xIntentUrl),
        new ButtonBuilder()
          .setLabel(soldOut ? "Auf OpenSea ansehen" : "🎄 Nächstes Teil minten")
          .setStyle(ButtonStyle.Link)
          .setURL(soldOut ? osLink : config.mintWebsiteUrl)
      );

      await channel.send({ embeds: [embed], files: attachments, components: [row] });
      console.log(`[MintListener] Announced PieceMinted #${id} (${total}/${TOTAL_PIECES}) by ${shortenAddress(minter)}`);

      // Automatically update server-side GoBD German tax ledger (.xlsx + .csv + .json) on every sale
      if (typeof exportGermanTaxFiles === "function") {
        const taxDir = process.env.TAX_OUTPUT_DIR || path.resolve(__dirname, "../../data/tax");
        const ledgerPath = process.env.TAX_LEDGER_PATH || path.resolve(__dirname, "../../data/xmas26_tax_ledger.json");
        exportGermanTaxFiles({
          rpcUrl: config.rpcUrl,
          ledgerPath,
          xlsxPath: path.join(taxDir, "XMAS26_Steuer_Verkaufsjournal_DE.xlsx"),
          csvPath: path.join(taxDir, "XMAS26_Steuer_Verkaufsjournal_DE.csv"),
        }).catch((taxErr) => {
          console.warn("[TaxLedger] Background update warning:", taxErr.message || taxErr);
        });
      }

      // Cross-post to Telegram & X webhook on major % milestones (10%, 25%, 50%, 75%, 90%, 100%)
      for (const mPct of CROSSPOST_MILESTONES_PCT) {
        if (pctNum >= mPct && markMilestoneIfNew(mPct)) {
          const caption =
            `🎄 MEILENSTEIN: ${mPct}% des Growing Christmas Tree (${total}/${TOTAL_PIECES}) leuchten jetzt auf Base!\n` +
            `📈 Aktueller Live-Preis: ${soldOut ? "SOLD OUT!" : `${nextPriceEth} ETH (+0.00005 ETH/Mint)`}\n` +
            `🔗 1-Klick-Mint: ${config.mintWebsiteUrl}`;
          await crosspostMilestone({
            config,
            treePngBuffer,
            caption,
            mintedTotal: total,
            nextPriceEth,
          });
        }
      }
    } catch (err) {
      console.error(`[MintListener] Failed to announce mint #${id}:`, err);
    }
  }

  async function pollOnce() {
    if (stopped) return;
    try {
      const latestBlock = await contractClient.httpProvider.getBlockNumber();
      if (lastPolledBlock === null) {
        lastPolledBlock = latestBlock;
        return;
      }
      if (latestBlock <= lastPolledBlock) return;

      const fromBlock = lastPolledBlock + 1;
      const toBlock = Math.min(latestBlock, fromBlock + 500);
      const events = await contractClient.contract.queryFilter(
        contractClient.contract.filters.PieceMinted(),
        fromBlock,
        toBlock
      );
      lastPolledBlock = toBlock;

      for (const ev of events) {
        const [minter, tokenId, pricePaid, newTotalSupply] = ev.args;
        await announceMint({
          minter,
          tokenId,
          pricePaidWei: pricePaid,
          newTotalSupply,
          txHash: ev.transactionHash,
        });
      }
    } catch (err) {
      console.warn("[MintListener] HTTP poll warning:", err.message || err);
    }
  }

  function startHttpPolling() {
    if (pollTimer || stopped) return;
    console.log(`[MintListener] Starting HTTP RPC polling every ${config.pollIntervalMs}ms...`);
    pollOnce();
    pollTimer = setInterval(pollOnce, config.pollIntervalMs);
  }

  function connectWebSocket() {
    if (stopped || !config.wssRpcUrl) return;
    try {
      wsProvider = new ethers.WebSocketProvider(config.wssRpcUrl);
      wsContract = new ethers.Contract(config.contractAddress, CONTRACT_ABI, wsProvider);

      wsContract.on("PieceMinted", async (minter, tokenId, pricePaid, newTotalSupply, event) => {
        await announceMint({
          minter,
          tokenId,
          pricePaidWei: pricePaid,
          newTotalSupply,
          txHash: event?.log?.transactionHash || event?.transactionHash,
        });
      });

      const rawWs = wsProvider.websocket;
      if (rawWs && typeof rawWs.on === "function") {
        rawWs.on("close", () => {
          if (stopped) return;
          console.warn("[MintListener] WebSocket closed — reconnecting in 8s...");
          scheduleReconnect();
        });
        rawWs.on("error", (err) => {
          console.warn("[MintListener] WebSocket error:", err.message || err);
        });
      }

      console.log("[MintListener] Connected real-time WebSocket listener for PieceMinted.");
    } catch (err) {
      console.warn("[MintListener] WebSocket init failed, relying on HTTP polling:", err.message || err);
      scheduleReconnect();
    }
  }

  function scheduleReconnect() {
    if (stopped || reconnectTimer) return;
    reconnectTimer = setTimeout(async () => {
      reconnectTimer = null;
      if (wsContract) {
        try {
          await wsContract.removeAllListeners();
        } catch (_) {}
      }
      if (wsProvider) {
        try {
          await wsProvider.destroy();
        } catch (_) {}
      }
      wsContract = null;
      wsProvider = null;
      connectWebSocket();
    }, 8000);
  }

  startHttpPolling();
  if (config.wssRpcUrl) {
    connectWebSocket();
  }

  return {
    announceMint,
    async stop() {
      stopped = true;
      if (pollTimer) clearInterval(pollTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsContract) {
        try {
          await wsContract.removeAllListeners();
        } catch (_) {}
      }
      if (wsProvider) {
        try {
          await wsProvider.destroy();
        } catch (_) {}
      }
    },
  };
}

module.exports = { startMintListener };
