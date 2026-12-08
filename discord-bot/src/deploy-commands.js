#!/usr/bin/env node
/**
 * Registers slash commands (/tree, /mint, /my-pieces) with Discord.
 * If DISCORD_GUILD_ID is set in .env, registers instantly to that guild;
 * otherwise registers globally (takes up to ~1 hour to propagate).
 */

const { REST, Routes } = require("discord.js");
const { getConfig } = require("./config");
const treeCmd = require("./commands/tree");
const mintCmd = require("./commands/mint");
const myPiecesCmd = require("./commands/my-pieces");
const topServersCmd = require("./commands/top-servers");
const inviteCmd = require("./commands/invite");
const promoCmd = require("./commands/promo");

async function main() {
  const config = getConfig({ requireDiscord: true });
  const commands = [
    treeCmd.data.toJSON(),
    mintCmd.data.toJSON(),
    myPiecesCmd.data.toJSON(),
    topServersCmd.data.toJSON(),
    inviteCmd.data.toJSON(),
    promoCmd.data.toJSON(),
  ];

  const rest = new REST({ version: "10" }).setToken(config.discordToken);

  if (config.discordGuildId) {
    console.log(`[DeployCommands] Registering ${commands.length} guild slash commands for guild ${config.discordGuildId}...`);
    await rest.put(
      Routes.applicationGuildCommands(config.discordClientId, config.discordGuildId),
      { body: commands }
    );
    console.log("[DeployCommands] Guild commands registered instantly!");
  } else {
    console.log(`[DeployCommands] Registering ${commands.length} global slash commands...`);
    await rest.put(Routes.applicationCommands(config.discordClientId), { body: commands });
    console.log("[DeployCommands] Global commands registered!");
  }
}

main().catch((err) => {
  console.error("[DeployCommands] Failed:", err);
  process.exitCode = 1;
});
