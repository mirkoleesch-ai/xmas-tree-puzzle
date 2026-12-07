#!/usr/bin/env node
/**
 * Generates up to 500 unique futuristic neon Christmas puzzle piece NFTs
 * (1000x1000 PNG) + OpenSea-compatible metadata JSON (1.json .. 500.json).
 *
 * Usage:
 *   node generator/generateCollection.js                     # generates all 500 pieces
 *   node generator/generateCollection.js --count=12          # quick sample of 12 pieces
 *   node generator/generateCollection.js --start=495 --count=6
 *   node generator/generateCollection.js --base-image-uri=ipfs://QmYourCid/
 */

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { TOTAL_PIECES, mulberry32, getPieceTraits } = require("./traits");

const CANVAS_SIZE = 1000;

function buildPuzzlePath(edges) {
  // Centered 620x620 puzzle body (x: 190..810, y: 190..810) with sculpted interlocking tabs
  const x0 = 190;
  const y0 = 190;
  const x1 = 810;
  const y1 = 810;
  const midX = 500;
  const midY = 500;
  const tab = 76;
  const neck = 46;

  // Top edge (left -> right)
  const td = edges.top * -1; // -1 goes up (outward), +1 goes down (inward)
  const topSeg = `L ${midX - neck} ${y0} C ${midX - neck - 28} ${y0 + td * tab}, ${midX + neck + 28} ${y0 + td * tab}, ${midX + neck} ${y0} L ${x1} ${y0}`;

  // Right edge (top -> bottom)
  const rd = edges.right; // +1 goes right (outward), -1 goes left (inward)
  const rightSeg = `L ${x1} ${midY - neck} C ${x1 + rd * tab} ${midY - neck - 28}, ${x1 + rd * tab} ${midY + neck + 28}, ${x1} ${midY + neck} L ${x1} ${y1}`;

  // Bottom edge (right -> left)
  const bd = edges.bottom; // +1 goes down (outward), -1 goes up (inward)
  const bottomSeg = `L ${midX + neck} ${y1} C ${midX + neck + 28} ${y1 + bd * tab}, ${midX - neck - 28} ${y1 + bd * tab}, ${midX - neck} ${y1} L ${x0} ${y1}`;

  // Left edge (bottom -> top)
  const ld = edges.left * -1; // -1 goes left (outward), +1 goes right (inward)
  const leftSeg = `L ${x0} ${midY + neck} C ${x0 + ld * tab} ${midY + neck + 28}, ${x0 + ld * tab} ${midY - neck - 28}, ${x0} ${midY - neck} Z`;

  return `M ${x0} ${y0} ${topSeg} ${rightSeg} ${bottomSeg} ${leftSeg}`;
}

function buildShapeSvg(shapeId, palette, rarity) {
  const cx = 500;
  const cy = 500;
  const p = palette.primary;
  const s = palette.secondary;
  const accent = rarity === "Legendary" ? "#FFF7AE" : "#FFFFFF";

  if (shapeId === "star") {
    // 8-point cyber Christmas star
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * i) / 8 - Math.PI / 2;
      const r = i % 2 === 0 ? (i % 4 === 0 ? 195 : 135) : 58;
      pts.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
    }
    return `
      <polygon points="${pts.join(" ")}" fill="url(#motifGrad)" stroke="${accent}" stroke-width="5" filter="url(#neonStrong)" />
      <circle cx="${cx}" cy="${cy}" r="34" fill="${accent}" opacity="0.92" />
      <circle cx="${cx}" cy="${cy}" r="74" fill="none" stroke="${p}" stroke-width="3" stroke-dasharray="10 8" opacity="0.85" />
    `;
  }

  if (shapeId === "ornament") {
    // Futuristic neon holiday bauble with cyber circuit arcs
    return `
      <rect x="${cx - 32}" y="${cy - 196}" width="64" height="36" rx="8" fill="${s}" stroke="${accent}" stroke-width="4" filter="url(#neonSoft)" />
      <circle cx="${cx}" cy="${cy - 216}" r="22" fill="none" stroke="${accent}" stroke-width="6" filter="url(#neonSoft)" />
      <circle cx="${cx}" cy="${cy + 14}" r="165" fill="url(#motifGrad)" stroke="${accent}" stroke-width="6" filter="url(#neonStrong)" />
      <path d="M ${cx - 148} ${cy - 25} Q ${cx} ${cy + 55} ${cx + 148} ${cy - 25}" fill="none" stroke="${accent}" stroke-width="5" opacity="0.88" />
      <path d="M ${cx - 154} ${cy + 40} Q ${cx} ${cy + 115} ${cx + 154} ${cy + 40}" fill="none" stroke="${p}" stroke-width="5" stroke-dasharray="16 10" />
      <ellipse cx="${cx - 56}" cy="${cy - 48}" rx="34" ry="20" transform="rotate(-28 ${cx - 56} ${cy - 48})" fill="#FFFFFF" opacity="0.48" />
      <circle cx="${cx}" cy="${cy + 14}" r="26" fill="${accent}" opacity="0.9" />
    `;
  }

  if (shapeId === "snowflake") {
    // 6-fold geometric crystalline neon snowflake
    const arms = [];
    for (let i = 0; i < 6; i++) {
      const deg = i * 60;
      arms.push(`
        <g transform="rotate(${deg} ${cx} ${cy})">
          <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 185}" stroke="${accent}" stroke-width="7" stroke-linecap="round" />
          <line x1="${cx}" y1="${cy - 78}" x2="${cx - 38}" y2="${cy - 116}" stroke="${p}" stroke-width="6" stroke-linecap="round" />
          <line x1="${cx}" y1="${cy - 78}" x2="${cx + 38}" y2="${cy - 116}" stroke="${p}" stroke-width="6" stroke-linecap="round" />
          <line x1="${cx}" y1="${cy - 132}" x2="${cx - 28}" y2="${cy - 160}" stroke="${accent}" stroke-width="5" stroke-linecap="round" />
          <line x1="${cx}" y1="${cy - 132}" x2="${cx + 28}" y2="${cy - 160}" stroke="${accent}" stroke-width="5" stroke-linecap="round" />
          <circle cx="${cx}" cy="${cy - 188}" r="10" fill="${p}" stroke="${accent}" stroke-width="3" />
        </g>
      `);
    }
    return `
      <g filter="url(#neonStrong)">
        ${arms.join("\n")}
        <polygon points="${cx},${cy - 44} ${cx + 38},${cy - 22} ${cx + 38},${cy + 22} ${cx},${cy + 44} ${cx - 38},${cy + 22} ${cx - 38},${cy - 22}" fill="url(#motifGrad)" stroke="${accent}" stroke-width="4" />
      </g>
    `;
  }

  // "topper" — Legendary Cyber Tree Topper (Spitze)
  return `
    <g filter="url(#neonStrong)">
      <path d="M ${cx} ${cy - 225} L ${cx + 68} ${cy - 45} L ${cx + 185} ${cy - 12} L ${cx + 84} ${cy + 58} L ${cx + 122} ${cy + 185} L ${cx} ${cy + 108} L ${cx - 122} ${cy + 185} L ${cx - 84} ${cy + 58} L ${cx - 185} ${cy - 12} L ${cx - 68} ${cy - 45} Z"
        fill="url(#motifGrad)" stroke="${accent}" stroke-width="7" stroke-linejoin="round" />
      <polygon points="${cx},${cy - 135} ${cx + 36},${cy - 12} ${cx},${cy + 65} ${cx - 36},${cy - 12}" fill="${accent}" opacity="0.88" />
      <rect x="${cx - 18}" y="${cy + 115}" width="36" height="86" rx="10" fill="${s}" stroke="${accent}" stroke-width="4" />
      <circle cx="${cx}" cy="${cy - 225}" r="14" fill="#FFFFFF" />
    </g>
  `;
}

function buildPieceSvg(traits) {
  const { tokenId, rarity, shape, palette, edges, tier, seed } = traits;
  const rng = mulberry32(seed + 1337);

  // Subtle background starfield
  const stars = [];
  for (let i = 0; i < 65; i++) {
    const sx = (rng() * CANVAS_SIZE).toFixed(1);
    const sy = (rng() * CANVAS_SIZE).toFixed(1);
    const sr = (0.8 + rng() * 2.4).toFixed(1);
    const op = (0.25 + rng() * 0.7).toFixed(2);
    stars.push(`<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#E2E8F0" opacity="${op}" />`);
  }

  const puzzlePath = buildPuzzlePath(edges);
  const motifSvg = buildShapeSvg(shape.id, palette, rarity);

  const rarityColor =
    rarity === "Legendary" ? "#FFD700" : rarity === "Rare" ? "#C084FC" : "#38BDF8";
  const frameStrokeWidth = rarity === "Legendary" ? 9 : rarity === "Rare" ? 7 : 5;
  const paddedId = String(tokenId).padStart(3, "0");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" viewBox="0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}">
  <defs>
    <radialGradient id="bgAura" cx="50%" cy="50%" r="65%">
      <stop offset="0%" stop-color="${palette.dark}" />
      <stop offset="55%" stop-color="#070B18" />
      <stop offset="100%" stop-color="#03050C" />
    </radialGradient>
    <linearGradient id="pieceFill" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.dark}" stop-opacity="0.96" />
      <stop offset="50%" stop-color="#0D162B" stop-opacity="0.96" />
      <stop offset="100%" stop-color="${palette.secondary}" stop-opacity="0.35" />
    </linearGradient>
    <linearGradient id="motifGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.primary}" />
      <stop offset="100%" stop-color="${palette.secondary}" />
    </linearGradient>
    <filter id="neonSoft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="8" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="neonStrong" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="16" result="blur1" />
      <feGaussianBlur stdDeviation="6" result="blur2" />
      <feMerge>
        <feMergeNode in="blur1" />
        <feMergeNode in="blur2" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <pattern id="cyberGrid" width="50" height="50" patternUnits="userSpaceOnUse">
      <path d="M 50 0 L 0 0 0 50" fill="none" stroke="${palette.primary}" stroke-width="0.7" opacity="0.10" />
    </pattern>
  </defs>

  <!-- Deep Space & Cyber Grid Background -->
  <rect width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" fill="url(#bgAura)" />
  <rect width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" fill="url(#cyberGrid)" />
  ${stars.join("\n  ")}

  <!-- Ambient Halo Behind Puzzle Piece -->
  <circle cx="500" cy="500" r="340" fill="${palette.primary}" opacity="${rarity === "Legendary" ? "0.18" : "0.11"}" filter="url(#neonStrong)" />

  <!-- Interlocking Neon Puzzle Piece Body -->
  <path d="${puzzlePath}" fill="url(#pieceFill)" stroke="${palette.primary}" stroke-width="${frameStrokeWidth}" stroke-linejoin="round" filter="url(#neonSoft)" />
  <path d="${puzzlePath}" fill="none" stroke="${rarity === "Legendary" ? "#FFD700" : "#FFFFFF"}" stroke-width="2" opacity="0.65" />

  <!-- Central Futuristic Christmas Motif -->
  ${motifSvg}

  <!-- Top HUD: Collection Title & Token Number -->
  <rect x="44" y="42" width="380" height="56" rx="14" fill="#080E1E" fill-opacity="0.86" stroke="${palette.primary}" stroke-width="2" />
  <text x="66" y="77" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="24" font-weight="800" letter-spacing="2" fill="#F8FAFC">XMAS TREE PUZZLE</text>

  <rect x="754" y="42" width="202" height="56" rx="14" fill="#080E1E" fill-opacity="0.86" stroke="${rarityColor}" stroke-width="2.5" />
  <text x="855" y="78" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="26" font-weight="800" fill="${rarityColor}">#${paddedId} / 500</text>

  <!-- Bottom HUD: Rarity, Shape, Tier -->
  <rect x="44" y="896" width="912" height="62" rx="16" fill="#080E1E" fill-opacity="0.88" stroke="${palette.primary}" stroke-opacity="0.6" stroke-width="2" />
  <text x="72" y="935" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="22" font-weight="700" fill="${rarityColor}">${rarity.toUpperCase()}</text>
  <text x="270" y="935" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="22" font-weight="600" fill="#E2E8F0">${shape.name} (${shape.labelDe})</text>
  <text x="928" y="935" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="20" font-weight="600" fill="${palette.primary}">${tier.toUpperCase()} · BASE</text>
</svg>`;
}

function buildMetadataJson(traits, baseImageUri) {
  const cleanBase = baseImageUri.endsWith("/") ? baseImageUri : `${baseImageUri}/`;
  return {
    name: `Weihnachts-Puzzleteil #${traits.tokenId}`,
    description: `Teil des interaktiven Community-Weihnachtsbaums ("The Growing Christmas Tree" auf Base) — ${traits.rarity} ${traits.shape.labelDe} in ${traits.palette.name} (${traits.tier}).`,
    image: `${cleanBase}${traits.tokenId}.png`,
    external_url: process.env.MINT_WEBSITE_URL || "https://xmas-tree-puzzle.example.com",
    attributes: [
      { trait_type: "Form", value: traits.shape.labelDe },
      { trait_type: "Shape", value: traits.shape.name },
      { trait_type: "Seltenheit", value: traits.rarity },
      { trait_type: "Neon-Farbe", value: traits.palette.name },
      { trait_type: "Baum-Ebene", value: traits.tier },
      { trait_type: "Leuchtkraft", value: traits.glowIntensity },
      { display_type: "number", trait_type: "Baum-Reihe", value: traits.row + 1 },
      { display_type: "number", trait_type: "Slot", value: traits.col + 1 },
      { display_type: "number", trait_type: "Edition", value: traits.tokenId, max_value: TOTAL_PIECES },
    ],
  };
}

async function generateSinglePiece(tokenId, options = {}) {
  const outputDir = options.outputDir || path.resolve(__dirname, "output");
  const baseImageUri = options.baseImageUri || "ipfs://REPLACE_WITH_IMAGES_CID/";
  const imagesDir = path.join(outputDir, "images");
  const metadataDir = path.join(outputDir, "metadata");

  fs.mkdirSync(imagesDir, { recursive: true });
  fs.mkdirSync(metadataDir, { recursive: true });

  const traits = getPieceTraits(tokenId);
  const svg = buildPieceSvg(traits);

  const imagePath = path.join(imagesDir, `${tokenId}.png`);
  await sharp(Buffer.from(svg, "utf8"))
    .png({ compressionLevel: 9, palette: Boolean(options.compact), quality: options.compact ? 85 : 100 })
    .toFile(imagePath);

  const metadata = buildMetadataJson(traits, baseImageUri);
  // Save WITHOUT .json extension (`1`, `2`, ... `500`) to match OpenZeppelin ERC721 `baseURI + tokenId`
  const metadataPath = path.join(metadataDir, `${tokenId}`);
  fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2) + "\n", "utf8");

  return { tokenId, imagePath, metadataPath, traits };
}

async function generateCollection(options = {}) {
  const start = Math.max(1, Number(options.start) || 1);
  const count = Math.min(TOTAL_PIECES - start + 1, Math.max(1, Number(options.count) || TOTAL_PIECES));
  const concurrency = Math.max(1, Math.min(16, Number(options.concurrency) || 8));
  const outputDir = options.outputDir || path.resolve(__dirname, "output");
  const baseImageUri = options.baseImageUri || "ipfs://REPLACE_WITH_IMAGES_CID/";

  const ids = Array.from({ length: count }, (_, idx) => start + idx);
  const startedAt = Date.now();
  let completed = 0;
  const rarityCounts = { Common: 0, Rare: 0, Legendary: 0 };

  async function worker() {
    while (ids.length > 0) {
      const id = ids.shift();
      const res = await generateSinglePiece(id, { outputDir, baseImageUri });
      rarityCounts[res.traits.rarity] = (rarityCounts[res.traits.rarity] || 0) + 1;
      completed++;
      if (completed % 50 === 0 || completed === count) {
        console.log(`[Generator] Rendered ${completed}/${count} pieces (${((Date.now() - startedAt) / 1000).toFixed(1)}s)`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, count) }, () => worker()));

  const summary = {
    generatedCount: completed,
    startTokenId: start,
    endTokenId: start + count - 1,
    rarityCounts,
    outputDir,
    elapsedSeconds: Number(((Date.now() - startedAt) / 1000).toFixed(2)),
  };
  fs.writeFileSync(
    path.join(outputDir, "collection-summary.json"),
    JSON.stringify(summary, null, 2) + "\n",
    "utf8"
  );
  return summary;
}

function parseCliArgs(argv) {
  const args = {};
  for (const raw of argv) {
    if (raw.startsWith("--")) {
      const [k, v] = raw.slice(2).split("=");
      args[k] = v === undefined ? true : v;
    }
  }
  return args;
}

if (require.main === module) {
  const cli = parseCliArgs(process.argv.slice(2));
  generateCollection({
    start: cli.start ? Number(cli.start) : 1,
    count: cli.count ? Number(cli.count) : TOTAL_PIECES,
    concurrency: cli.concurrency ? Number(cli.concurrency) : 8,
    baseImageUri: cli["base-image-uri"] || "ipfs://REPLACE_WITH_IMAGES_CID/",
  })
    .then((summary) => {
      console.log("[Generator] Done:", JSON.stringify(summary));
    })
    .catch((err) => {
      console.error("[Generator] Failed:", err);
      process.exitCode = 1;
    });
}

module.exports = {
  CANVAS_SIZE,
  buildPieceSvg,
  buildMetadataJson,
  generateSinglePiece,
  generateCollection,
};
