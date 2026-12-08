const fs = require("fs");
const path = require("path");
const { EmbedBuilder, AttachmentBuilder } = require("discord.js");
const { renderTreeState } = require("../../generator/renderLiveTree");
const { buildProgressBar } = require("./contract");

const DEFAULT_STATE_PATH = path.resolve(__dirname, "../data/daily_promo_state.json");

function getUtcDateKey(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function computeBonusSlots(mintedCount) {
  const minted = Math.max(0, Number(mintedCount) || 0);
  // Early-bird Santa bonus covers pieces #4..#13 (10 slots total)
  const santasClaimed = Math.max(0, Math.min(10, minted - 3));
  const santasRemaining = Math.max(0, 10 - santasClaimed);

  // Finale Angel bonus covers pieces #491..#500 (10 slots total)
  const angelsClaimed = Math.max(0, Math.min(10, minted - 490));
  const angelsRemaining = Math.max(0, 10 - angelsClaimed);

  return { santasClaimed, santasRemaining, angelsClaimed, angelsRemaining };
}

function computeCountdown(revealTimestampSec, nowDate = new Date()) {
  const nowSec = Math.floor(nowDate.getTime() / 1000);
  const diffSec = Math.max(0, (Number(revealTimestampSec) || 0) - nowSec);
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const totalHours = Math.floor(diffSec / 3600);

  let mode = "standard";
  if (diffSec === 0) mode = "reveal";
  else if (totalHours <= 24) mode = "final_hours";
  else if (days <= 7) mode = "countdown_week";

  return { diffSec, days, hours, totalHours, mode };
}

function buildDailyPromoContent({
  stats,
  mintWebsiteUrl = "https://xmas.baseguard402.xyz",
  nowDate = new Date(),
  ethUsd = null,
  sponsorSlotsLeft = 5,
}) {
  const minted = Math.max(0, Number(stats.mintedCount) || 0);
  const maxSupply = Math.max(1, Number(stats.maxSupply) || 500);
  const remaining = Math.max(0, maxSupply - minted);
  const pct = ((minted / maxSupply) * 100).toFixed(1);
  const priceEth = stats.currentPriceEth || "0.00065";
  const soldOut = Boolean(stats.soldOut || remaining === 0);

  const bonus = computeBonusSlots(minted);
  const countdown = computeCountdown(stats.revealTimestamp, nowDate);
  const approxUsdStr =
    ethUsd && Number.isFinite(Number(ethUsd)) && Number(ethUsd) > 0
      ? ` (~$${(Number(priceEth) * Number(ethUsd)).toFixed(2)})`
      : "";

  // Headline depending on countdown phase
  let phaseTag = "🎄 DAILY TREE UPDATE";
  if (soldOut) phaseTag = "✨ 500/500 COMPLETE";
  else if (countdown.mode === "final_hours") phaseTag = `⏰ FINAL ${Math.max(1, countdown.totalHours)}H COUNTDOWN`;
  else if (countdown.mode === "countdown_week") phaseTag = `⏳ ${countdown.days} DAYS UNTIL REVEAL`;

  // Bonus line
  let bonusHook = "";
  if (soldOut) {
    bonusHook = "All 500 pieces & all 20 bonus editions are illuminated!";
  } else if (bonus.santasRemaining > 0) {
    bonusHook = `🔥 ${bonus.santasRemaining}/10 FREE Cyber Neon-Santa Bonus NFTs still open (#4–#13)!`;
  } else if (minted < 491) {
    bonusHook = `Next milestone: Golden Cyber-Angel Bonus (#491–#500) + Golden Star #500!`;
  } else {
    bonusHook = `🔥 FINALE ACTIVE: ${bonus.angelsRemaining}/10 FREE Golden Cyber-Angel NFTs left!`;
  }

  // 1) X Main Post — STRICTLY NO EXTERNAL LINK (5x-10x better reach!)
  const xPostMain = soldOut
    ? `${phaseTag}\n\nAll 500 / 500 pieces of The Growing Christmas Tree on @base are illuminated! 🎄✨\n\nThank you to every collector who lit up the tree together.\nCollection & reveal link in reply 👇`
    : `${phaseTag} · ${minted} / ${maxSupply} (${pct}%)\n\nThe neon Christmas tree on @base grows with every mint — price steps up +${stats.priceStepEth || "0.00005"} ETH each piece.\nCurrent piece: ${priceEth} ETH${approxUsdStr}.\n\n${bonusHook}\n\nMint link in reply 👇`;

  const xPostReply = `🎄 Light up piece #${Math.min(maxSupply, minted + 1)} on Base:\n${mintWebsiteUrl}\n\n🌐 EN | DE | 日本語 | 한국어 | 中文 · Digital art collectible (no financial promises)`;

  // 2) Farcaster Cast — STRICTLY <= 320 chars WITH link (renders live Frame!)
  let farcasterCast = soldOut
    ? `✨ 500/500 COMPLETE! The Growing Christmas Tree on Base is fully lit! 🎄⚡\n\n${mintWebsiteUrl}`
    : `${phaseTag}: ${minted}/${maxSupply} (${pct}%) lit on Base! 🎄⚡\n\nNext piece: ${priceEth} ETH${approxUsdStr} (each mint steps up).\n${bonusHook}\n\n${mintWebsiteUrl}`;
  if (farcasterCast.length > 320) {
    farcasterCast = `${phaseTag}: ${minted}/${maxSupply} lit on Base! 🎄⚡\nNext piece: ${priceEth} ETH.\n${bonus.santasRemaining > 0 ? `${bonus.santasRemaining}/10 FREE Neon-Santa bonuses left!` : `${remaining} left to Golden Star #500!`}\n\n${mintWebsiteUrl}`;
  }

  // 3) Gift-a-Friend Post (warm holiday impulse-buy angle, zero hype/financial promises)
  const giftPost = soldOut
    ? `🎁 The Growing Christmas Tree on Base is complete (500/500)! Explore the finished community artwork:\n${mintWebsiteUrl}`
    : `🎁 Christmas gift idea for crypto friends on @base:\n\nMint piece #${minted + 1} of The Growing Christmas Tree for ${priceEth} ETH${approxUsdStr} and send it straight to a friend's wallet as a permanent on-chain holiday keepsake! 🎄✨\n${bonus.santasRemaining > 0 ? `(Bonus: pieces #4–#13 include a FREE Cyber Neon-Santa NFT!)` : ""}\n\nLink in reply 👇`;

  const sponsorReminder =
    sponsorSlotsLeft > 0
      ? `💎 **Sponsor-Reminder:** Noch **${sponsorSlotsLeft} freie Ornament-Slots** à \`0.05 ETH\` offen – schreib heute 2–3 Base-Projekten eine kurze DM!`
      : "💎 Alle Sponsor-Slots sind vergeben!";

  return {
    phaseTag,
    minted,
    maxSupply,
    remaining,
    pct,
    priceEth,
    bonus,
    countdown,
    xPostMain,
    xPostReply,
    farcasterCast,
    giftPost,
    sponsorReminder,
  };
}

function buildDailyPromoEmbed(promo, stats, imageName) {
  const bar = buildProgressBar(promo.minted, promo.maxSupply, 14);
  const countdownText = stats.isRevealed
    ? "✅ Revealed!"
    : promo.countdown.mode === "final_hours"
      ? `🔥 **Noch ${Math.max(1, promo.countdown.totalHours)} Std.** (<t:${stats.revealTimestamp}:R>)`
      : `⏳ **Noch ${promo.countdown.days} Tage, ${promo.countdown.hours} Std.** (<t:${stats.revealTimestamp}:R>)`;

  return new EmbedBuilder()
    .setColor(promo.countdown.mode === "final_hours" ? 0xffd700 : 0x00ff9c)
    .setTitle(`📣 ${promo.phaseTag} — Tages-Promo & Countdown`)
    .setDescription(
      `${bar}\n**${promo.minted} / ${promo.maxSupply} Puzzleteile (${promo.pct}%)** · Noch **${promo.remaining}** bis zum Golden Star #500\n\n` +
        `${promo.sponsorReminder}`
    )
    .addFields(
      {
        name: "💎 Aktueller Preis",
        value: stats.soldOut ? "**SOLD OUT**" : `**${promo.priceEth} ETH**`,
        inline: true,
      },
      {
        name: "🎅 Santa-Bonus (#4–#13)",
        value: `**${promo.bonus.santasRemaining} / 10 frei**`,
        inline: true,
      },
      {
        name: "🎄 Reveal-Countdown",
        value: countdownText,
        inline: true,
      },
      {
        name: "🐦 1. X / Twitter Haupt-Post (OHNE Link + Bild oben anhängen!)",
        value: `\`\`\`text\n${promo.xPostMain}\n\`\`\``,
      },
      {
        name: "↩️ 2. X — Sofort als 1. Antwort darunter",
        value: `\`\`\`text\n${promo.xPostReply}\n\`\`\``,
      },
      {
        name: "🟣 3. Farcaster Cast (/nft oder /onchain-blocks, ≤ 320 Zeichen)",
        value: `\`\`\`text\n${promo.farcasterCast}\n\`\`\``,
      },
      {
        name: "🎁 4. Geschenk-Post (X / Farcaster)",
        value: `\`\`\`text\n${promo.giftPost}\n\`\`\``,
      }
    )
    .setImage(`attachment://${imageName}`)
    .setFooter({ text: "XMAS26 Daily Promo Generator · Nutze /promo jederzeit für frische Texte" })
    .setTimestamp();
}

async function fetchEthUsdSpot() {
  try {
    const res = await fetch("https://api.coinbase.com/v2/prices/ETH-USD/spot", {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const val = Number(json?.data?.amount);
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

async function createDailyPromoPayload({ contractClient, config, nowDate = new Date() }) {
  const [stats, ethUsd] = await Promise.all([contractClient.getTreeStats(), fetchEthUsdSpot()]);
  const pngBuffer = await renderTreeState(stats.mintedCount, {
    currentPriceEth: stats.currentPriceEth,
  });
  const imageName = `xmas-daily-${stats.mintedCount}.png`;
  const attachment = new AttachmentBuilder(pngBuffer, { name: imageName });
  const promo = buildDailyPromoContent({
    stats,
    mintWebsiteUrl: config.mintWebsiteUrl,
    nowDate,
    ethUsd,
  });
  const embed = buildDailyPromoEmbed(promo, stats, imageName);
  return { stats, promo, embed, attachment };
}

function readState(statePath) {
  try {
    return JSON.parse(fs.readFileSync(statePath, "utf8"));
  } catch {
    return {};
  }
}

function writeState(statePath, state) {
  try {
    fs.mkdirSync(path.dirname(statePath), { recursive: true });
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
  } catch (err) {
    console.warn("[DailyPromo] Could not persist state:", err.message);
  }
}

function startDailyPromoScheduler({
  discordClient,
  contractClient,
  config,
  statePath = DEFAULT_STATE_PATH,
  nowFn = () => new Date(),
  checkIntervalMs = 60_000,
}) {
  if (!config.dailyPromoEnabled) {
    console.log("[DailyPromo] Disabled via DAILY_PROMO_ENABLED=false.");
    return { stop: () => {}, tick: async () => false };
  }
  if (!config.announcementChannelId) {
    console.log("[DailyPromo] Skipped scheduler: ANNOUNCEMENT_CHANNEL_ID not set (use /promo manually).");
    return { stop: () => {}, tick: async () => false };
  }

  const targetHourUtc = Number.isInteger(config.dailyPromoHourUtc) ? config.dailyPromoHourUtc : 17; // 18:00 CET
  let state = readState(statePath);
  let posting = false;

  async function postDailyPromoNow(dateObj = nowFn()) {
    const channel = await discordClient.channels.fetch(config.announcementChannelId).catch(() => null);
    if (!channel || !channel.isTextBased()) {
      console.warn("[DailyPromo] Announcement channel not found or not text-based.");
      return false;
    }
    const { embed, attachment, promo } = await createDailyPromoPayload({
      contractClient,
      config,
      nowDate: dateObj,
    });
    await channel.send({
      content: `📣 **Tägliches XMAS26 Promo-Paket (${promo.minted}/${promo.maxSupply})** — Bild speichern & Texte unten in 30 Sek. auf X & Farcaster posten!`,
      embeds: [embed],
      files: [attachment],
    });
    console.log(`[DailyPromo] Posted daily countdown pack (${promo.minted}/${promo.maxSupply}) to channel ${config.announcementChannelId}`);
    return true;
  }

  async function tick() {
    if (posting) return false;
    const now = nowFn();
    const todayKey = getUtcDateKey(now);
    const hourUtc = now.getUTCHours();

    if (state.lastPostedDateKey === todayKey) return false;
    if (hourUtc < targetHourUtc) return false;

    posting = true;
    try {
      const ok = await postDailyPromoNow(now);
      if (ok) {
        state = { lastPostedDateKey: todayKey, lastPostedAtIso: now.toISOString() };
        writeState(statePath, state);
      }
      return ok;
    } catch (err) {
      console.error("[DailyPromo] Error posting daily pack:", err);
      return false;
    } finally {
      posting = false;
    }
  }

  const timer = setInterval(() => {
    tick().catch((e) => console.error("[DailyPromo] Tick error:", e));
  }, checkIntervalMs);
  if (typeof timer.unref === "function") timer.unref();

  console.log(
    `[DailyPromo] Scheduler active — posts daily at ${String(targetHourUtc).padStart(2, "0")}:00 UTC (${String((targetHourUtc + 1) % 24).padStart(2, "0")}:00 CET) to channel ${config.announcementChannelId}`
  );

  return {
    tick,
    postDailyPromoNow,
    stop: () => clearInterval(timer),
  };
}

module.exports = {
  getUtcDateKey,
  computeBonusSlots,
  computeCountdown,
  buildDailyPromoContent,
  buildDailyPromoEmbed,
  createDailyPromoPayload,
  startDailyPromoScheduler,
};
