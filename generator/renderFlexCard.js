#!/usr/bin/env node
/**
 * Automated Social-Media Flex-Card Generator ("Flex-Bilder", 1200x675 PNG)
 * Generates a share-ready neon mint celebration card with token badge,
 * buyer info, optional Discord server battle badge, and live tree progress.
 */

const sharp = require("sharp");
const { TOTAL_PIECES, getPieceTraits } = require("./traits");

const FLEX_W = 1200;
const FLEX_H = 675;

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildFlexCardSvg({
  tokenId,
  minter = "0x0000...0000",
  mintedCount = 1,
  pricePaidEth = "0.00050",
  nextPriceEth = "0.00055",
  buyerLabel = "",
  serverName = "",
  isGoldenTicket = false,
}) {
  const traits = getPieceTraits(tokenId);
  const { palette, shape, rarity, tier } = traits;
  const pct = ((Math.min(TOTAL_PIECES, mintedCount) / TOTAL_PIECES) * 100).toFixed(1);
  const barW = 620;
  const fillW = Math.max(12, Math.round((Math.min(TOTAL_PIECES, mintedCount) / TOTAL_PIECES) * barW));
  const paddedId = String(tokenId).padStart(3, "0");
  const displayBuyer = escapeXml(buyerLabel || minter);
  const rarityColor =
    isGoldenTicket || rarity === "Legendary"
      ? "#FFD700"
      : rarity === "Rare"
      ? "#C084FC"
      : "#00F5FF";

  const shapeGlyph =
    shape.id === "ornament"
      ? `<circle cx="240" cy="340" r="115" fill="url(#mg)" stroke="#FFFFFF" stroke-width="5" />
         <rect x="214" y="198" width="52" height="28" rx="7" fill="${palette.secondary}" stroke="#FFFFFF" stroke-width="3" />
         <ellipse cx="198" cy="295" rx="22" ry="13" transform="rotate(-28 198 295)" fill="#FFFFFF" opacity="0.45" />`
      : shape.id === "snowflake"
      ? `<g stroke="${palette.primary}" stroke-width="9" stroke-linecap="round">
           <line x1="240" y1="205" x2="240" y2="475" />
           <line x1="123" y1="272" x2="357" y2="408" />
           <line x1="357" y1="272" x2="123" y2="408" />
         </g>
         <circle cx="240" cy="340" r="32" fill="#FFFFFF" stroke="${palette.primary}" stroke-width="6" />`
      : `<polygon points="240,192 276,288 378,302 298,366 322,468 240,410 158,468 182,366 102,302 204,288"
           fill="url(#mg)" stroke="${isGoldenTicket ? "#FFF7AE" : "#FFFFFF"}" stroke-width="6" stroke-linejoin="round" />`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${FLEX_W}" height="${FLEX_H}" viewBox="0 0 ${FLEX_W} ${FLEX_H}">
  <defs>
    <radialGradient id="bg" cx="25%" cy="50%" r="75%">
      <stop offset="0%" stop-color="${palette.dark}" />
      <stop offset="55%" stop-color="#070C1B" />
      <stop offset="100%" stop-color="#03050C" />
    </radialGradient>
    <linearGradient id="mg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${isGoldenTicket ? "#FFD700" : palette.primary}" />
      <stop offset="100%" stop-color="${isGoldenTicket ? "#FF7A00" : palette.secondary}" />
    </linearGradient>
    <linearGradient id="pg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="55%" stop-color="#00FF9C" />
      <stop offset="100%" stop-color="#FFD700" />
    </linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="16" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
  </defs>

  <rect width="${FLEX_W}" height="${FLEX_H}" fill="url(#bg)" />
  <rect x="24" y="24" width="${FLEX_W - 48}" height="${FLEX_H - 48}" rx="30" fill="none" stroke="${rarityColor}" stroke-opacity="0.45" stroke-width="3" />

  <!-- Left Neon Piece Showcase -->
  <circle cx="240" cy="340" r="175" fill="${palette.primary}" opacity="0.16" filter="url(#glow)" />
  <rect x="78" y="160" width="324" height="360" rx="34" fill="#080F22" fill-opacity="0.92" stroke="${rarityColor}" stroke-width="4" />
  <g filter="url(#glow)">${shapeGlyph}</g>

  <!-- Right Copy & Stats -->
  <rect x="462" y="76" width="${isGoldenTicket ? "410" : "300"}" height="46" rx="23" fill="${rarityColor}" fill-opacity="0.16" stroke="${rarityColor}" stroke-width="2" />
  <text x="488" y="106" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="20" font-weight="800" fill="${rarityColor}">${isGoldenTicket ? "GOLDEN TICKET GEWINNER!" : `XMAS26 · ${rarity.toUpperCase()} PIECE`}</text>

  <text x="462" y="198" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="60" font-weight="900" fill="#FFFFFF">TEIL #${paddedId} / 500</text>
  <text x="462" y="248" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="30" font-weight="700" fill="${palette.primary}">${escapeXml(shape.labelDe)} · ${escapeXml(palette.name)} (${escapeXml(tier)})</text>

  <!-- Buyer & Server Pill -->
  <rect x="462" y="286" width="664" height="72" rx="18" fill="#0B1328" stroke="#1E3A5F" stroke-width="2" />
  <text x="488" y="317" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" fill="#94A3B8">GEMINTET VON${serverName ? ` · SERVER: ${escapeXml(serverName.toUpperCase().slice(0, 22))}` : ""}</text>
  <text x="488" y="346" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="24" font-weight="800" fill="#F8FAFC">${displayBuyer}</text>

  <!-- Price Cards -->
  <rect x="462" y="380" width="320" height="86" rx="18" fill="#0B1328" stroke="#1E3A5F" stroke-width="2" />
  <text x="486" y="410" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" fill="#94A3B8">BEZAHLT</text>
  <text x="486" y="446" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="30" font-weight="900" fill="#00FF9C">${escapeXml(pricePaidEth)} ETH</text>

  <rect x="806" y="380" width="320" height="86" rx="18" fill="#0B1328" stroke="#1E3A5F" stroke-width="2" />
  <text x="830" y="410" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" fill="#94A3B8">NEUER LIVE-PREIS</text>
  <text x="830" y="446" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="30" font-weight="900" fill="#FFD700">${mintedCount >= TOTAL_PIECES ? "SOLD OUT" : `${escapeXml(nextPriceEth)} ETH`}</text>

  <!-- Tree Progress Bar -->
  <text x="462" y="514" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="22" font-weight="800" fill="#E2E8F0">BAUM-FORTSCHRITT: ${mintedCount} / ${TOTAL_PIECES} (${pct}%)</text>
  <rect x="462" y="532" width="${barW}" height="24" rx="12" fill="#0F1B33" stroke="#243B61" stroke-width="2" />
  <rect x="462" y="532" width="${fillW}" height="24" rx="12" fill="url(#pg)" />

  <text x="462" y="596" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" fill="#94A3B8">THE GROWING CHRISTMAS TREE · ERC-721 ON BASE · REVEAL 24.12.2026</text>
</svg>`;
}

async function renderFlexCard(params) {
  const svg = buildFlexCardSvg(params);
  return sharp(Buffer.from(svg, "utf8")).png({ compressionLevel: 8 }).toBuffer();
}

module.exports = { renderFlexCard, buildFlexCardSvg };
