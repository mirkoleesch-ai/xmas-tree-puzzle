#!/usr/bin/env node
/**
 * Live Christmas Tree Grid Renderer ("The Growing Christmas Tree")
 *
 * Exports:
 *   renderTreeState(mintedCount, options) -> Promise<Buffer> (1400x1680 PNG)
 *
 * Lights up exactly `mintedCount` of the 500 puzzle pieces in their exact
 * deterministic neon colors & shapes, while unminted pieces remain sleek
 * dark holographic silhouettes waiting to be unlocked.
 *
 * CLI preview:
 *   node generator/renderLiveTree.js 42
 */

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const {
  TOTAL_PIECES,
  TREE_ROWS,
  mulberry32,
  getAllPieceTraits,
  getDynamicPriceEth,
} = require("./traits");

const WIDTH = 1400;
const HEIGHT = 1680;
const ALL_PIECES = getAllPieceTraits();

function miniShapeSvg(shapeId, cx, cy, size, color, lit) {
  if (!lit) {
    // Subtle dark silhouette glyph for unminted slots
    return `<rect x="${(cx - size * 0.42).toFixed(1)}" y="${(cy - size * 0.42).toFixed(1)}" width="${(size * 0.84).toFixed(1)}" height="${(size * 0.84).toFixed(1)}" rx="5" fill="#0E172A" stroke="#1E304F" stroke-width="1.3" />`;
  }

  const r = size * 0.44;
  if (shapeId === "topper") {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * i) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 1.45 : r * 0.6;
      pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
    }
    return `
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 1.65).toFixed(1)}" fill="${color}" opacity="0.30" />
      <polygon points="${pts.join(" ")}" fill="${color}" stroke="#FFFFFF" stroke-width="1.6" />
    `;
  }

  if (shapeId === "star") {
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 1.15 : r * 0.46;
      pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
    }
    return `
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 1.3).toFixed(1)}" fill="${color}" opacity="0.22" />
      <polygon points="${pts.join(" ")}" fill="${color}" stroke="#FFFFFF" stroke-width="1.1" />
    `;
  }

  if (shapeId === "snowflake") {
    return `
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 1.25).toFixed(1)}" fill="${color}" opacity="0.20" />
      <g stroke="${color}" stroke-width="2.1" stroke-linecap="round">
        <line x1="${(cx - r).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(cx + r).toFixed(1)}" y2="${cy.toFixed(1)}" />
        <line x1="${(cx - r * 0.5).toFixed(1)}" y1="${(cy - r * 0.86).toFixed(1)}" x2="${(cx + r * 0.5).toFixed(1)}" y2="${(cy + r * 0.86).toFixed(1)}" />
        <line x1="${(cx + r * 0.5).toFixed(1)}" y1="${(cy - r * 0.86).toFixed(1)}" x2="${(cx - r * 0.5).toFixed(1)}" y2="${(cy + r * 0.86).toFixed(1)}" />
      </g>
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.4" fill="#FFFFFF" />
    `;
  }

  // Ornament (bauble)
  return `
    <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 1.3).toFixed(1)}" fill="${color}" opacity="0.22" />
    <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" stroke="#FFFFFF" stroke-width="1.2" />
    <circle cx="${(cx - r * 0.3).toFixed(1)}" cy="${(cy - r * 0.3).toFixed(1)}" r="${(r * 0.24).toFixed(1)}" fill="#FFFFFF" opacity="0.7" />
  `;
}

function buildLiveTreeSvg(mintedCount, options = {}) {
  const count = Math.max(0, Math.min(TOTAL_PIECES, Math.floor(Number(mintedCount) || 0)));
  const pct = ((count / TOTAL_PIECES) * 100).toFixed(1);
  const currentPriceEth =
    options.currentPriceEth !== undefined
      ? Number(options.currentPriceEth).toFixed(5)
      : getDynamicPriceEth(count).toFixed(5);

  const rng = mulberry32(20261224);
  const stars = [];
  for (let i = 0; i < 120; i++) {
    const sx = (rng() * WIDTH).toFixed(1);
    const sy = (rng() * (HEIGHT - 220)).toFixed(1);
    const sr = (0.7 + rng() * 2.1).toFixed(1);
    const op = (0.2 + rng() * 0.65).toFixed(2);
    stars.push(`<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#E2E8F0" opacity="${op}" />`);
  }

  // Layout tree rows vertically between y=195 and y=1325
  const topY = 205;
  const rowPitch = 39.5;
  const colPitch = 36.5;
  const centerX = WIDTH / 2;

  const pieceNodes = [];
  const litHaloNodes = [];

  for (const piece of ALL_PIECES) {
    const lit = piece.tokenId <= count;
    const rowWidth = (piece.rowCols - 1) * colPitch;
    const cx = centerX - rowWidth / 2 + piece.col * colPitch;
    const cy = topY + piece.row * rowPitch;
    const size = piece.tokenId === 500 ? 36 : 31;

    if (lit) {
      const haloR = piece.rarity === "Legendary" ? 26 : 19;
      const haloOp = piece.rarity === "Legendary" ? "0.38" : "0.24";
      litHaloNodes.push(
        `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${haloR}" fill="${piece.palette.primary}" opacity="${haloOp}" />`
      );
      pieceNodes.push(
        `<rect x="${(cx - 14).toFixed(1)}" y="${(cy - 14).toFixed(1)}" width="28" height="28" rx="6" fill="${piece.palette.dark}" stroke="${piece.palette.primary}" stroke-width="${piece.rarity === "Legendary" ? "2.1" : "1.4"}" />`
      );
    }

    pieceNodes.push(miniShapeSvg(piece.shape.id, cx, cy, size, piece.palette.primary, lit));
  }

  // Progress bar math
  const barX = 92;
  const barY = 1528;
  const barW = WIDTH - 184;
  const barH = 26;
  const fillW = Math.max(count > 0 ? 14 : 0, Math.round((count / TOTAL_PIECES) * barW));
  const trunkLit = count > 0;
  const soldOut = count >= TOTAL_PIECES;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <radialGradient id="skyBg" cx="50%" cy="42%" r="68%">
      <stop offset="0%" stop-color="#0D1936" />
      <stop offset="55%" stop-color="#060B19" />
      <stop offset="100%" stop-color="#02040A" />
    </radialGradient>
    <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="50%" stop-color="#00FF9C" />
      <stop offset="100%" stop-color="#FFD700" />
    </linearGradient>
    <linearGradient id="trunkGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${trunkLit ? "#7C3AED" : "#1E293B"}" />
      <stop offset="100%" stop-color="${trunkLit ? "#0EA5E9" : "#0F172A"}" />
    </linearGradient>
    <filter id="glowBlur" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="12" />
    </filter>
    <filter id="titleGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="6" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>

  <!-- Midnight Cyberpunk Starry Sky -->
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#skyBg)" />
  ${stars.join("\n  ")}

  <!-- Subtle Outer Christmas Tree Silhouette Aura -->
  <polygon points="700,155 1315,1315 85,1315" fill="#0A1A36" fill-opacity="0.32" stroke="#1E3A5F" stroke-width="2" stroke-dasharray="10 10" />

  <!-- Glowing Neon Trunk & Digital Pedestal -->
  <rect x="642" y="1308" width="116" height="92" rx="14" fill="url(#trunkGrad)" opacity="${trunkLit ? "0.85" : "0.45"}" stroke="${trunkLit ? "#38BDF8" : "#334155"}" stroke-width="2" />
  <ellipse cx="700" cy="1406" rx="230" ry="22" fill="${trunkLit ? "#00F5FF" : "#1E293B"}" opacity="${trunkLit ? "0.22" : "0.18"}" filter="url(#glowBlur)" />

  <!-- Soft Bloom Layer for All Lit Pieces -->
  <g filter="url(#glowBlur)">
    ${litHaloNodes.join("\n    ")}
  </g>

  <!-- 500 Puzzle-Piece Tree Grid -->
  <g>
    ${pieceNodes.join("\n    ")}
  </g>

  <!-- Header Banner -->
  <text x="700" y="76" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="42" font-weight="900" letter-spacing="4" fill="#F8FAFC" filter="url(#titleGlow)">THE GROWING CHRISTMAS TREE</text>
  <text x="700" y="116" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="20" font-weight="600" letter-spacing="2.5" fill="#38BDF8">XMAS26 · 500 UNIQUE PUZZLE NFTs ON BASE</text>

  <!-- Bottom Live Telemetry HUD -->
  <rect x="52" y="1442" width="${WIDTH - 104}" height="186" rx="24" fill="#070D1D" fill-opacity="0.92" stroke="#1E3A5F" stroke-width="2.5" />

  <text x="92" y="1496" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="30" font-weight="800" fill="#F8FAFC">${count} / ${TOTAL_PIECES} PIECES LIT (${pct}%)</text>
  <text x="${WIDTH - 92}" y="1496" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="28" font-weight="800" fill="${soldOut ? "#FFD700" : "#00FF9C"}">${soldOut ? "TREE COMPLETE · SOLD OUT!" : `LIVE PRICE: ${currentPriceEth} ETH`}</text>

  <!-- Progress Bar Track & Neon Fill -->
  <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="13" fill="#0F1B33" stroke="#243B61" stroke-width="2" />
  ${fillW > 0 ? `<rect x="${barX}" y="${barY}" width="${fillW}" height="${barH}" rx="13" fill="url(#progressGrad)" />` : ""}

  <text x="92" y="1596" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" fill="#94A3B8">ONE-WAY DYNAMIC PRICING · +0.00005 ETH / MINT</text>
  <text x="${WIDTH - 92}" y="1596" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" fill="#94A3B8">REVEAL: 24 DEC 2026 · 18:00 UTC</text>
</svg>`;
}

/**
 * Generates a PNG Buffer depicting the current Christmas Tree puzzle state.
 * @param {number} mintedCount Number of pieces minted so far (0..500).
 * @param {object} [options] Optional { outputPath, currentPriceEth }.
 * @returns {Promise<Buffer>} PNG image buffer.
 */
async function renderTreeState(mintedCount, options = {}) {
  const svg = buildLiveTreeSvg(mintedCount, options);
  const buffer = await sharp(Buffer.from(svg, "utf8"))
    .png({ compressionLevel: 8 })
    .toBuffer();

  if (options.outputPath) {
    fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
    fs.writeFileSync(options.outputPath, buffer);
  }
  return buffer;
}

if (require.main === module) {
  const mintedArg = process.argv[2] !== undefined ? Number(process.argv[2]) : 42;
  const outPath =
    process.argv[3] ||
    path.resolve(__dirname, `output/live-tree-${Math.max(0, Math.min(TOTAL_PIECES, mintedArg || 0))}.png`);

  renderTreeState(mintedArg, { outputPath: outPath })
    .then((buf) => {
      console.log(`[LiveTree] Rendered ${mintedArg}/${TOTAL_PIECES} tree -> ${outPath} (${(buf.length / 1024).toFixed(1)} KB)`);
    })
    .catch((err) => {
      console.error("[LiveTree] Failed:", err);
      process.exitCode = 1;
    });
}

module.exports = {
  WIDTH,
  HEIGHT,
  buildLiveTreeSvg,
  renderTreeState,
};
