#!/usr/bin/env node
/**
 * The Growing Christmas Tree (XMAS26) — Discord Bot Entrypoint
 * Slash Commands: /tree, /mint, /my-pieces
 * Live Viral Engine: PieceMinted WebSocket/RPC listener -> live tree PNG embed
 */

const { Client, Collection, Events, GatewayIntentBits } = require("discord.js");
const { getConfig } = require("./config");
const { XmasTreeContractClient } = require("./contract");
const { createBonusAirdropper } = require("./bonusAirdropper");
const { startMintListener } = require("./listeners/mintListener");
const { startDailyPromoScheduler } = require("./dailyPromo");

const treeCommand = require("./commands/tree");
const mintCommand = require("./commands/mint");
const myPiecesCommand = require("./commands/my-pieces");
const topServersCommand = require("./commands/top-servers");
const inviteCommand = require("./commands/invite");
const promoCommand = require("./commands/promo");

async function main() {
  const config = getConfig({ requireDiscord: true });
  const contractClient = new XmasTreeContractClient(config);
  const bonusAirdropper = createBonusAirdropper({
    config,
    provider: contractClient.httpProvider,
  });

  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
  });

  const commands = new Collection();
  for (const cmd of [treeCommand, mintCommand, myPiecesCommand, topServersCommand, inviteCommand, promoCommand]) {
    commands.set(cmd.data.name, cmd);
  }

  let mintListener = null;
  let dailyPromoScheduler = null;

  client.once(Events.ClientReady, async (readyClient) => {
    console.log(`[Bot] Logged in as ${readyClient.user.tag}`);
    console.log(`[Bot] Watching XmasTreePuzzle at ${config.contractAddress}`);
    await bonusAirdropper.verifyReadiness();
    await bonusAirdropper.reconcileMissedBonuses({
      treeContract: contractClient.contract,
      onDelivered: async (res) => {
        if (!config.announcementChannelId) return;
        const ch = await readyClient.channels.fetch(config.announcementChannelId).catch(() => null);
        if (ch && ch.isTextBased()) {
          await ch.send(
            `${res.emoji} **Auto-Airdrop nachgeholt:** **${res.name}** für Baum-Teil **#${res.treePieceId}** wurde an \`${res.recipient}\` zugestellt! · [BaseScan](${res.basescanUrl}) · [OpenSea](${res.openseaUrl})`
          );
        }
      },
    });
    mintListener = startMintListener({
      discordClient: readyClient,
      contractClient,
      config,
      bonusAirdropper,
    });
    dailyPromoScheduler = startDailyPromoScheduler({
      discordClient: readyClient,
      contractClient,
      config,
    });
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction, { contractClient, config });
    } catch (err) {
      console.error(`[Bot] Command /${interaction.commandName} error:`, err);
      const msg = "❌ Beim Abrufen der On-Chain-Daten ist ein Fehler aufgetreten. Bitte versuche es gleich erneut.";
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply({ content: msg }).catch(() => {});
      } else {
        await interaction.reply({ content: msg, ephemeral: true }).catch(() => {});
      }
    }
  });

  async function shutdown(signal) {
    console.log(`\n[Bot] Received ${signal}, shutting down cleanly...`);
    if (dailyPromoScheduler) dailyPromoScheduler.stop();
    if (mintListener) await mintListener.stop();
    await contractClient.close();
    client.destroy();
    process.exit(0);
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  await client.login(config.discordToken);
}

main().catch((err) => {
  console.error("[Bot] Fatal startup error:", err);
  process.exitCode = 1;
});
