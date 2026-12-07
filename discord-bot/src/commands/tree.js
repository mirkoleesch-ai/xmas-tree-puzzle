const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require("discord.js");
const { renderTreeState } = require("../../../generator/renderLiveTree");
const { buildProgressBar } = require("../contract");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tree")
    .setDescription("Zeigt den aktuellen Live-Fortschritt, Preis & das leuchtende Weihnachtsbaum-Bild"),

  async execute(interaction, { contractClient, config }) {
    await interaction.deferReply();

    const stats = await contractClient.getTreeStats();
    const pngBuffer = await renderTreeState(stats.mintedCount, {
      currentPriceEth: stats.currentPriceEth,
    });

    const pct = ((stats.mintedCount / stats.maxSupply) * 100).toFixed(1);
    const bar = buildProgressBar(stats.mintedCount, stats.maxSupply, 14);
    const attachment = new AttachmentBuilder(pngBuffer, {
      name: `xmas-tree-${stats.mintedCount}.png`,
    });

    const embed = new EmbedBuilder()
      .setColor(stats.soldOut ? 0xffd700 : 0x00f5ff)
      .setTitle("🎄 The Growing Christmas Tree — Live Status")
      .setDescription(
        `${bar}\n**${stats.mintedCount} / ${stats.maxSupply} Puzzleteile gemintet (${pct}%)**\n` +
          (stats.soldOut
            ? "✨ **ALLE 500 TEILE LEUCHTEN!** Der Baum ist vollständig!"
            : `Noch **${stats.remaining}** Teile bis zur fertigen Baumspitze!`)
      )
      .addFields(
        {
          name: "💎 Aktueller Mint-Preis",
          value: stats.soldOut ? "**SOLD OUT**" : `**${stats.currentPriceEth} ETH** (Base)`,
          inline: true,
        },
        {
          name: "📈 Preis für nächstes Teil",
          value: stats.soldOut ? "—" : `**${stats.nextPriceEth} ETH** (+${stats.priceStepEth} ETH)`,
          inline: true,
        },
        {
          name: "🎁 Christmas Reveal",
          value: stats.isRevealed
            ? "✅ **Revealed!**"
            : `<t:${stats.revealTimestamp}:R> (<t:${stats.revealTimestamp}:f>)`,
          inline: true,
        }
      )
      .setImage(`attachment://xmas-tree-${stats.mintedCount}.png`)
      .setFooter({
        text: `XmasTreePuzzle (XMAS26) on Base · Nutze /mint für dein eigenes Puzzleteil`,
      })
      .setTimestamp();

    await interaction.editReply({
      content: stats.soldOut ? undefined : `🔗 Direkt mitmachen: ${config.mintWebsiteUrl}`,
      embeds: [embed],
      files: [attachment],
    });
  },
};
