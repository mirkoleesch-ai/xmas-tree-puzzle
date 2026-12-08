const { SlashCommandBuilder } = require("discord.js");
const { createDailyPromoPayload } = require("../dailyPromo");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("promo")
    .setDescription("Erstellt das aktuelle Tages-Update-Bild + fertige X-, Farcaster- & Geschenk-Posts"),

  async execute(interaction, { contractClient, config }) {
    await interaction.deferReply();
    const { embed, attachment, promo } = await createDailyPromoPayload({
      contractClient,
      config,
    });
    await interaction.editReply({
      content: `📣 **Aktuelles XMAS26 Promo-Paket (${promo.minted}/${promo.maxSupply})** — bereit zum Kopieren!`,
      embeds: [embed],
      files: [attachment],
    });
  },
};
