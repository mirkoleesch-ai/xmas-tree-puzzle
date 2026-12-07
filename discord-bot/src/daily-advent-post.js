#!/usr/bin/env node
/**
 * Daily 19:00 CET Advent Countdown & Live-Tree Status Poster (Discord + optional Telegram).
 * Designed to run via cron (`0 18 * * *` UTC = 19:00 CET) on survival-bot-vm.
 */

const {
  REST,
  Routes,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const { getConfig } = require("./config");
const { XmasTreeContractClient, buildProgressBar } = require("./contract");
const { renderTreeState } = require("../../generator/renderLiveTree");
const { BASE_PRICE_ETH, PRICE_STEP_ETH, TOTAL_PIECES } = require("../../generator/traits");

async function fetchWebsiteViews() {
  try {
    const res = await fetch("https://x402.baseguard402.xyz/api/v1/xmas26-views", {
      headers: { "User-Agent": "xmas26-daily-advent" },
    });
    if (res.ok) return await res.json();
  } catch (_) {}
  return { total_views: 0, unique_visitors: 0, today_views: 0 };
}

async function main() {
  const config = getConfig({ requireDiscord: true });
  if (!config.announcementChannelId) {
    throw new Error("ANNOUNCEMENT_CHANNEL_ID is required for daily Advent post.");
  }

  const contractClient = new XmasTreeContractClient(config);
  const [stats, views] = await Promise.all([
    contractClient.getTreeStats(),
    fetchWebsiteViews(),
  ]);

  const nowSec = Math.floor(Date.now() / 1000);
  const daysLeft = Math.max(0, Math.ceil((stats.revealTimestamp - nowSec) / 86400));
  const pct = ((stats.mintedCount / stats.maxSupply) * 100).toFixed(1);
  const bar = buildProgressBar(stats.mintedCount, stats.maxSupply, 14);
  const revenueEth = (
    stats.mintedCount * BASE_PRICE_ETH +
    ((stats.mintedCount * (stats.mintedCount - 1)) / 2) * PRICE_STEP_ETH
  ).toFixed(5);

  const goldenStep = config.goldenTicketStep || 25;
  const nextGolden = Math.min(TOTAL_PIECES, Math.ceil((stats.mintedCount + 1) / goldenStep) * goldenStep);
  const toGolden = Math.max(0, nextGolden - stats.mintedCount);

  const pngBuffer = await renderTreeState(stats.mintedCount, {
    currentPriceEth: stats.currentPriceEth,
  });
  const fileName = `advent-tree-${stats.mintedCount}.png`;

  const embed = new EmbedBuilder()
    .setColor(stats.soldOut ? 0xffd700 : 0x00f5ff)
    .setTitle(
      daysLeft === 0
        ? "🎁 HEILIGABEND-REVEAL! The Growing Christmas Tree (XMAS26)"
        : `🕯️ Advents-Update · Noch ${daysLeft} ${daysLeft === 1 ? "Tag" : "Tage"} bis Heiligabend!`
    )
    .setDescription(
      `${bar}\n**${stats.mintedCount} / ${stats.maxSupply} Puzzleteile leuchten (${pct}%)**\n\n` +
        (stats.soldOut
          ? "🏆 Alle 500 Teile wurden gemintet — frohe Weihnachten auf Base!"
          : (stats.mintedCount < 13
              ? `🎅 **2-für-1 Nikolaus-Aktion:** Noch **${13 - Math.max(3, stats.mintedCount)} / 10** gratis **Cyber Neon-Nikolaus** Bonus-NFTs für Teile #4–#13!\n`
              : stats.mintedCount >= 490
              ? `👑 **Finale-Trophäe:** Noch **${500 - stats.mintedCount} / 10** gratis **Golden Cyber-Angel** Bonus-NFTs für Teile #491–#500!\n`
              : `👑 **Finale-Anreiz:** Die letzten 10 Teile (#491–#500) erhalten gratis die **Golden Cyber-Angel (1/10)** Trophäe!\n`) +
            `Noch **${toGolden} ${toGolden === 1 ? "Teil" : "Teile"}** bis zum nächsten **🎟️ Golden Ticket #${nextGolden}**!`)
    )
    .addFields(
      {
        name: "💎 Live-Mint-Preis",
        value: stats.soldOut ? "SOLD OUT" : `**${stats.currentPriceEth} ETH**`,
        inline: true,
      },
      {
        name: "💰 Gesamtumsatz",
        value: `**${revenueEth} ETH**`,
        inline: true,
      },
      {
        name: "👁️ Website-Aufrufe",
        value: `**${Number(views.total_views || 0)}** (${Number(views.unique_visitors || 0)} Besucher)`,
        inline: true,
      }
    )
    .setImage(`attachment://${fileName}`)
    .setFooter({ text: "Tägliches 19:00-Uhr-Advents-Update · XmasTreePuzzle (XMAS26) on Base" })
    .setTimestamp();

  const xText = `🎄 Noch ${daysLeft} Tage bis Heiligabend! ${stats.mintedCount}/500 Teile leuchten bereits bei "The Growing Christmas Tree" (XMAS26) auf @base · Live-Preis: ${stats.currentPriceEth} ETH ✨`;
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel(stats.soldOut ? "Auf OpenSea ansehen" : "🎄 Jetzt 1-Klick minten")
      .setStyle(ButtonStyle.Link)
      .setURL(config.mintWebsiteUrl),
    new ButtonBuilder()
      .setLabel("𝕏 Advents-Stand teilen")
      .setStyle(ButtonStyle.Link)
      .setURL(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(xText)}&url=${encodeURIComponent(
          config.mintWebsiteUrl
        )}`
      )
  );

  // Post directly via Discord REST API (zero persistent gateway login needed for cron!)
  const rest = new REST({ version: "10" }).setToken(config.discordToken);
  await rest.post(Routes.channelMessages(config.announcementChannelId), {
    body: {
      embeds: [embed.toJSON()],
      components: [row.toJSON()],
    },
    files: [{ name: fileName, data: pngBuffer, contentType: "image/png" }],
  });

  console.log(`[DailyAdvent] Posted 19:00 CET Advent update (${stats.mintedCount}/500, ${views.total_views} views)`);

  // Optional Telegram cross-post
  if (config.telegramBotToken && config.telegramChatId) {
    const form = new FormData();
    form.append("chat_id", config.telegramChatId);
    form.append("caption", `${xText}\n🔗 ${config.mintWebsiteUrl}`);
    form.append("photo", new Blob([pngBuffer], { type: "image/png" }), fileName);
    await fetch(`https://api.telegram.org/bot${config.telegramBotToken}/sendPhoto`, {
      method: "POST",
      body: form,
    }).catch(() => {});
  }

  await contractClient.close();
}

main().catch((err) => {
  console.error("[DailyAdvent] Failed:", err);
  process.exitCode = 1;
});
