const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getTopServers } = require("../stateStore");

const MEDALS = ["🥇", "🥈", "🥉"];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("top-servers")
    .setDescription("Zeigt das Live-Ranking im Multi-Server-Battle um die meisten Weihnachts-Puzzleteile"),

  async execute(interaction) {
    const top = getTopServers(10);

    const lines =
      top.length === 0
        ? [
            "Noch kein Server im Ranking! Nutze `/invite [deine-wallet]`, um deine Wallet mit diesem Discord-Server zu verknüpfen und Punkte für dein Team zu sammeln.",
          ]
        : top.map((srv, idx) => {
            const rank = MEDALS[idx] || `**#${idx + 1}**`;
            return `${rank} **${srv.guildName}** — **${srv.mintedCount}** ${
              srv.mintedCount === 1 ? "Puzzleteil" : "Puzzleteile"
            }`;
          });

    const embed = new EmbedBuilder()
      .setColor(0xffd700)
      .setTitle("🏆 XMAS26 Server-Battle — Top Communities")
      .setDescription(
        `Welche Discord-Community erleuchtet bis zum **24. Dezember** die meisten Teile des Weihnachtsbaums? Der Sieger-Server erhält einen Ehrenplatz im offiziellen Heiligabend-Reveal-Banner!\n\n` +
          lines.join("\n")
      )
      .setFooter({
        text: "Verknüpfe deine Wallet via /invite [wallet], damit deine Mints für diesen Server zählen!",
      })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
