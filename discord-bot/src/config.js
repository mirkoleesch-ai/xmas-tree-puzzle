const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

function requireEnv(name) {
  const val = (process.env[name] || "").trim();
  if (!val) {
    throw new Error(`Missing required environment variable: ${name} (check your .env file)`);
  }
  return val;
}

function getConfig({ requireDiscord = true } = {}) {
  const rpcUrl = (process.env.RPC_URL || "https://mainnet.base.org").trim();
  const wssRpcUrl = (process.env.WSS_RPC_URL || "").trim();
  const contractAddress = (process.env.CONTRACT_ADDRESS || "").trim();
  const mintWebsiteUrl = (process.env.MINT_WEBSITE_URL || "https://xmas.baseguard402.xyz").trim();
  const explorerBaseUrl = (
    process.env.BLOCK_EXPLORER_URL ||
    (rpcUrl.toLowerCase().includes("sepolia") ? "https://sepolia.basescan.org" : "https://basescan.org")
  ).replace(/\/$/, "");
  const openseaBaseUrl = (
    process.env.OPENSEA_BASE_URL ||
    (rpcUrl.toLowerCase().includes("sepolia")
      ? "https://testnets.opensea.io/assets/base-sepolia"
      : "https://opensea.io/assets/base")
  ).replace(/\/$/, "");

  const cfg = {
    rpcUrl,
    wssRpcUrl,
    contractAddress,
    mintWebsiteUrl,
    explorerBaseUrl,
    openseaBaseUrl,
    pollIntervalMs: Math.max(4000, Number(process.env.POLL_INTERVAL_MS) || 12000),
    discordToken: (process.env.DISCORD_TOKEN || "").trim(),
    discordClientId: (process.env.DISCORD_CLIENT_ID || "").trim(),
    discordGuildId: (process.env.DISCORD_GUILD_ID || "").trim(),
    announcementChannelId: (process.env.ANNOUNCEMENT_CHANNEL_ID || "").trim(),
    goldenTicketStep: Math.max(5, Number(process.env.GOLDEN_TICKET_STEP) || 25),
    goldenTicketRoleId: (process.env.GOLDEN_TICKET_ROLE_ID || "").trim(),
    elfRoleId: (process.env.ELF_ROLE_ID || "").trim(),
    telegramBotToken: (process.env.TELEGRAM_BOT_TOKEN || "").trim(),
    telegramChatId: (process.env.TELEGRAM_CHAT_ID || "").trim(),
    xCrosspostWebhookUrl: (process.env.X_CROSSPOST_WEBHOOK_URL || "").trim(),
    bonusContractAddress: (
      process.env.BONUS_CONTRACT_ADDRESS || "0x629A6F458BB83119961a47b0a1A454fEe81F577b"
    ).trim(),
    bonusAirdropEnabled: String(process.env.BONUS_AIRDROP_ENABLED || "false").trim().toLowerCase() === "true",
    bonusAirdropperPrivateKey: (process.env.BONUS_AIRDROPPER_PRIVATE_KEY || "").trim(),
    bonusMinGasEth: Math.max(0.00005, Number(process.env.BONUS_MIN_GAS_ETH) || 0.0002),
    dailyPromoEnabled: String(process.env.DAILY_PROMO_ENABLED ?? "true").trim().toLowerCase() !== "false",
    dailyPromoHourUtc: Number.isInteger(Number(process.env.DAILY_PROMO_HOUR_UTC))
      ? Math.max(0, Math.min(23, Number(process.env.DAILY_PROMO_HOUR_UTC)))
      : 17, // 18:00 CET
  };

  if (requireDiscord) {
    requireEnv("DISCORD_TOKEN");
    requireEnv("DISCORD_CLIENT_ID");
    requireEnv("CONTRACT_ADDRESS");
  }

  return cfg;
}

module.exports = { getConfig, requireEnv };
