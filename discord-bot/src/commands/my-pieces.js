const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getPieceTraits } = require("../../../generator/traits");
const { shortenAddress } = require("../contract");

const RARITY_EMOJI = {
  Legendary: "🌟",
  Rare: "💜",
  Common: "💠",
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("my-pieces")
    .setDescription("Zeigt on-chain alle XmasTreePuzzle-Teile einer Base-Wallet an")
    .addStringOption((opt) =>
      opt
        .setName("wallet")
        .setDescription("Base / Ethereum Wallet-Adresse (0x...)")
        .setRequired(true)
    ),

  async execute(interaction, { contractClient, config }) {
    const rawWallet = interaction.options.getString("wallet", true).trim();
    await interaction.deferReply();

    let result;
    try {
      result = await contractClient.getWalletPieces(rawWallet);
    } catch (err) {
      await interaction.editReply({
        content: `❌ ${err.message || "Ungültige Wallet-Adresse."}`,
      });
      return;
    }

    if (result.balance === 0) {
      const emptyEmbed = new EmbedBuilder()
        .setColor(0x64748b)
        .setTitle(`🧩 Puzzleteile von ${shortenAddress(result.wallet)}`)
        .setDescription(
          `Diese Wallet besitzt aktuell noch **0 Puzzleteile**.\nNutze \`/mint\`, um dein erstes leuchtendes Teil im Weihnachtsbaum zu sichern!`
        )
        .setFooter({ text: result.wallet });
      await interaction.editReply({ embeds: [emptyEmbed] });
      return;
    }

    const previewLimit = 25;
    const lines = result.tokenIds.slice(0, previewLimit).map((id) => {
      const t = getPieceTraits(id);
      const badge = RARITY_EMOJI[t.rarity] || "🎄";
      const osLink = `${config.openseaBaseUrl}/${config.contractAddress}/${id}`;
      return `${badge} **[#${id}](${osLink})** · \`${t.rarity}\` · ${t.shape.labelDe} (${t.palette.name}) · *${t.tier}*`;
    });

    if (result.tokenIds.length > previewLimit) {
      lines.push(`… und **${result.tokenIds.length - previewLimit} weitere Teile**!`);
    }

    const counts = { Legendary: 0, Rare: 0, Common: 0 };
    for (const id of result.tokenIds) {
      const r = getPieceTraits(id).rarity;
      counts[r] = (counts[r] || 0) + 1;
    }

    const embed = new EmbedBuilder()
      .setColor(0xc084fc)
      .setTitle(`🧩 Puzzleteile von ${shortenAddress(result.wallet)} (${result.balance} Stück)`)
      .setURL(`${config.explorerBaseUrl}/address/${result.wallet}`)
      .setDescription(lines.join("\n"))
      .addFields(
        { name: "🌟 Legendary", value: String(counts.Legendary), inline: true },
        { name: "💜 Rare", value: String(counts.Rare), inline: true },
        { name: "💠 Common", value: String(counts.Common), inline: true }
      )
      .setFooter({ text: `On-Chain verifiziert via ERC721Enumerable · ${result.wallet}` })
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};
