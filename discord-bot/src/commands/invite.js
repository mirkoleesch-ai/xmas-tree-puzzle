const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { ethers } = require("ethers");
const { linkWallet, getReferralStats } = require("../stateStore");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("invite")
    .setDescription("Erstellt deinen persönlichen Referral-Link (?ref=0x...) & verknüpft deinen Server")
    .addStringOption((opt) =>
      opt
        .setName("wallet")
        .setDescription("Deine Base-Wallet-Adresse (0x...)")
        .setRequired(true)
    )
    .addStringOption((opt) =>
      opt
        .setName("eingeladen-von")
        .setDescription("Optional: Base-Wallet des Freundes, der dich eingeladen hat (0x...)")
        .setRequired(false)
    ),

  async execute(interaction, { config }) {
    const rawWallet = interaction.options.getString("wallet", true).trim();
    const rawRef = (interaction.options.getString("eingeladen-von", false) || "").trim();

    if (!ethers.isAddress(rawWallet)) {
      await interaction.reply({
        content: "❌ Bitte gib eine gültige Base/Ethereum Wallet-Adresse (`0x...`) ein.",
        ephemeral: true,
      });
      return;
    }

    const checksum = ethers.getAddress(rawWallet);
    const validRef = rawRef && ethers.isAddress(rawRef) ? ethers.getAddress(rawRef) : "";

    linkWallet({
      wallet: checksum,
      discordUserId: interaction.user.id,
      discordTag: interaction.user.username,
      guildId: interaction.guildId || "",
      guildName: interaction.guild?.name || "Direct",
      referrerWallet: validRef,
    });

    const stats = getReferralStats(checksum);
    const baseUrl = config.mintWebsiteUrl.replace(/\/$/, "");
    const serverParam = interaction.guildId ? `&server=${encodeURIComponent(interaction.guildId)}` : "";
    const personalLink = `${baseUrl}/?ref=${checksum}${serverParam}`;

    const embed = new EmbedBuilder()
      .setColor(0x00ff9c)
      .setTitle("🧝 Dein persönlicher XMAS26-Einladungslink")
      .setDescription(
        `Deine Wallet \`${checksum}\` ist jetzt mit **${interaction.guild?.name || "diesem Server"}** verknüpft — alle deine Mints zählen für das \`/top-servers\`-Ranking!\n\n` +
          `**Teile diesen Link mit Freunden:**\n${personalLink}\n\n` +
          `🎁 **Belohnung (0 Risiko):** Sobald **3 Freunde** über dich minten, schaltet der Bot dir automatisch die exklusive Discord-Rolle **„Weihnachts-Elf“** frei!`
      )
      .addFields(
        {
          name: "👥 Geworbene Mints",
          value: `**${stats.count} / 3** ${stats.count >= 3 ? "✅ Weihnachts-Elf freigeschaltet!" : ""}`,
          inline: true,
        },
        {
          name: "🏆 Server-Battle",
          value: interaction.guild?.name || "Aktiv",
          inline: true,
        }
      )
      .setFooter({ text: "Nur für dich sichtbar · Kopiere & teile den Link in deinen Chats" })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
