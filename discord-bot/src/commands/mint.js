const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const { buildProgressBar } = require("../contract");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mint")
    .setDescription("Zeigt den Live-Preis, direkten Mint-Link, Wallet-Deep-Link & Kurzanleitung"),

  async execute(interaction, { contractClient, config }) {
    await interaction.deferReply({ ephemeral: true });

    const stats = await contractClient.getTreeStats();
    const nextTokenId = Math.min(stats.maxSupply, stats.mintedCount + 1);
    const bar = buildProgressBar(stats.mintedCount, stats.maxSupply, 12);

    const mintUrl = config.mintWebsiteUrl;
    const coinbaseWalletDeepLink = `https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(mintUrl)}`;
    const basescanWriteUrl = `${config.explorerBaseUrl}/address/${config.contractAddress}#writeContract`;

    const embed = new EmbedBuilder()
      .setColor(stats.soldOut ? 0xffd700 : 0x00ff9c)
      .setTitle(
        stats.soldOut
          ? "🎄 XmasTreePuzzle ist ausverkauft (500/500)!"
          : `✨ Sichere dir Puzzleteil #${nextTokenId} von ${stats.maxSupply}`
      )
      .setDescription(
        stats.soldOut
          ? "Alle 500 einzigartigen Weihnachts-Puzzleteile wurden gemintet! Schau dir die Sammlung auf OpenSea an."
          : `${bar} **${stats.mintedCount}/${stats.maxSupply}**\n\n` +
              `Jedes gemintete Teil lässt den Baum weiter aufleuchten und erhöht den Preis für das nächste Teil um **+${stats.priceStepEth} ETH** (One-Way Dynamic Pricing).\n\n` +
              `**Kurzanleitung (Base Mainnet):**\n` +
              `1️⃣ Öffne die Mint-Seite oder den Coinbase Wallet Deep-Link unten.\n` +
              `2️⃣ Verbinde deine Wallet auf dem **Base-Netzwerk** (ETH auf Base).\n` +
              `3️⃣ Bestätige \`mintPiece()\` mit mindestens **${stats.currentPriceEth} ETH** *(Überzahlungen werden automatisch vom Smart Contract erstattet)*.\n` +
              `4️⃣ Kurz danach erscheint dein leuchtendes Puzzleteil automatisch im Discord-Ankündigungskanal!`
      )
      .addFields(
        {
          name: "💎 Live-Preis jetzt",
          value: stats.soldOut ? "SOLD OUT" : `**${stats.currentPriceEth} ETH**`,
          inline: true,
        },
        {
          name: "📈 Preis danach",
          value: stats.soldOut ? "—" : `**${stats.nextPriceEth} ETH**`,
          inline: true,
        },
        {
          name: "📜 Smart Contract",
          value: `\`${config.contractAddress}\``,
          inline: false,
        }
      )
      .setFooter({ text: "ERC-721 Sammel-NFT auf Base · Nur für dich sichtbar" })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel(stats.soldOut ? "Auf OpenSea ansehen" : "🎄 Jetzt auf Website minten")
        .setStyle(ButtonStyle.Link)
        .setURL(stats.soldOut ? `${config.openseaBaseUrl}/${config.contractAddress}/1` : mintUrl),
      new ButtonBuilder()
        .setLabel("📱 Coinbase Wallet Deep-Link")
        .setStyle(ButtonStyle.Link)
        .setURL(coinbaseWalletDeepLink),
      new ButtonBuilder()
        .setLabel("🔍 BaseScan Contract")
        .setStyle(ButtonStyle.Link)
        .setURL(basescanWriteUrl)
    );

    await interaction.editReply({
      embeds: [embed],
      components: [row],
    });
  },
};
