#!/usr/bin/env node
/**
 * Renders 108 crisp 1080x1080 PNG frames (9.0s @ 12fps) for the XMAS26 Promo Timelapse:
 *   - Frames 0..64  (0.0s–5.4s): Growing Neon Christmas Tree 0 -> 500 with snow & live price HUD
 *   - Frames 65..82 (5.4s–6.8s): Golden Star #500 Apex Burst & shimmer across full 500/500 tree
 *   - Frames 83..107(6.8s–9.0s): 2-for-1 Bonus CTA Card featuring real Cyber Neon-Santa & Golden Cyber-Angel PNGs
 */

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { TOTAL_PIECES, mulberry32, getAllPieceTraits, getDynamicPriceEth } = require("./traits");

const SIZE = 1080;
const TOTAL_FRAMES = 108;
const ALL_PIECES = getAllPieceTraits();

// Precompute deterministic snow particles
const snowRng = mulberry32(20261224);
const SNOW = Array.from({ length: 64 }, () => ({
  x: snowRng() * SIZE,
  y: snowRng() * SIZE,
  r: 1.4 + snowRng() * 2.8,
  speedY: 4.5 + snowRng() * 7.5,
  driftX: (snowRng() - 0.5) * 2.4,
  opacity: 0.25 + snowRng() * 0.55,
}));

function snowSvg(frameIdx) {
  return SNOW.map((s) => {
    const cx = ((s.x + frameIdx * s.driftX) % SIZE + SIZE) % SIZE;
    const cy = (s.y + frameIdx * s.speedY) % SIZE;
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${s.r.toFixed(1)}" fill="#E0F2FE" opacity="${s.opacity.toFixed(2)}" />`;
  }).join("");
}

function buildTreeFrameSvg(frameIdx, mintedCount, burstIntensity = 0) {
  const safeMinted = Math.max(0, Math.min(TOTAL_PIECES, Math.round(mintedCount)));
  const pct = ((safeMinted / TOTAL_PIECES) * 100).toFixed(1);
  const priceEth = getDynamicPriceEth(Math.min(499, safeMinted)).toFixed(5);
  const cxCenter = SIZE / 2;
  const topY = 178;
  const rowPitch = 21.8;
  const colPitch = 22.2;
  const barWidth = 820;
  const barFill = Math.max(12, Math.round((safeMinted / TOTAL_PIECES) * barWidth));

  // Pieces SVG
  const piecesSvg = ALL_PIECES.map((piece) => {
    const lit = piece.tokenId <= safeMinted;
    const rowWidth = (piece.rowCols - 1) * colPitch;
    const cx = cxCenter - rowWidth / 2 + piece.col * colPitch;
    const cy = topY + piece.row * rowPitch;
    const isApex = piece.tokenId === 500;
    const isFresh = lit && piece.tokenId > safeMinted - 14 && safeMinted < 500;

    if (!lit) {
      return `<rect x="${(cx - 6.2).toFixed(1)}" y="${(cy - 6.2).toFixed(1)}" width="12.4" height="12.4" rx="3" fill="#0B1428" stroke="${isApex ? "#F59E0B" : "#1C2E4A"}" stroke-width="${isApex ? "1.6" : "1"}" />`;
    }

    const r = isApex ? 12.5 : isFresh ? 9.4 : 7.8;
    const haloR = isApex ? 28 + burstIntensity * 26 : isFresh ? 18 : 12.5;
    const haloOp = isApex ? 0.45 + burstIntensity * 0.45 : isFresh ? 0.42 : 0.22;
    const col = piece.palette.primary;

    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${haloR.toFixed(1)}" fill="${col}" opacity="${haloOp.toFixed(2)}" />` +
      `<rect x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" rx="${piece.shape.id === "ornament" ? r.toFixed(1) : "3.5"}" fill="${col}" stroke="${isApex || isFresh ? "#FFFFFF" : piece.palette.glow}" stroke-width="${isApex || isFresh ? "2" : "0.9"}" />`;
  }).join("");

  const burstRays = burstIntensity > 0.01
    ? `<circle cx="${cxCenter}" cy="${topY}" r="${(75 + burstIntensity * 130).toFixed(1)}" fill="url(#apexBurst)" opacity="${(burstIntensity * 0.85).toFixed(2)}" />`
    : "";

  const statusPill = safeMinted >= 500
    ? `500 / 500 COMPLETE · DEC 24 REVEAL`
    : `LIVE ON BASE · ${safeMinted} / 500 MINTED (${pct}%)`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <radialGradient id="bgGrad" cx="50%" cy="44%" r="65%">
      <stop offset="0%" stop-color="#0C1B3A" />
      <stop offset="55%" stop-color="#060C1D" />
      <stop offset="100%" stop-color="#030610" />
    </radialGradient>
    <radialGradient id="apexBurst" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFFBEB" stop-opacity="0.95" />
      <stop offset="40%" stop-color="#FFD700" stop-opacity="0.55" />
      <stop offset="100%" stop-color="#FFD700" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="barGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="55%" stop-color="#00FF9C" />
      <stop offset="100%" stop-color="#FFD700" />
    </linearGradient>
    <linearGradient id="trunkGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#8B5CF6" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
  </defs>

  <rect width="${SIZE}" height="${SIZE}" fill="url(#bgGrad)" />
  ${snowSvg(frameIdx)}

  <!-- Top Header -->
  <rect x="240" y="34" width="600" height="38" rx="19" fill="#0B1933" stroke="#00F5FF" stroke-opacity="0.45" stroke-width="1.5" />
  <text x="540" y="59" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="18" font-weight="800" fill="#67E8F9" letter-spacing="2">${statusPill}</text>

  <text x="540" y="124" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="46" font-weight="900" fill="#FFFFFF">The Growing Christmas Tree</text>

  <!-- Holographic Tree Outline -->
  <polygon points="${cxCenter},150 ${cxCenter + 372},790 ${cxCenter - 372},790" fill="#0A162F" fill-opacity="0.32" stroke="#1E3A5F" stroke-width="1.5" stroke-dasharray="7 7" />

  <!-- Neon Trunk -->
  <rect x="${cxCenter - 34}" y="790" width="68" height="48" rx="9" fill="url(#trunkGrad)" fill-opacity="0.82" stroke="#38BDF8" stroke-width="1.4" />
  <ellipse cx="${cxCenter}" cy="844" rx="135" ry="11" fill="#00F5FF" fill-opacity="0.22" />

  ${burstRays}
  ${piecesSvg}

  <!-- Bottom Live Telemetry HUD -->
  <rect x="90" y="878" width="900" height="162" rx="24" fill="#070E20" fill-opacity="0.92" stroke="#1E3A5F" stroke-width="1.6" />

  <text x="130" y="922" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="24" font-weight="800" fill="#FFFFFF">${safeMinted} / 500 Pieces Illuminated</text>
  <text x="950" y="922" text-anchor="end" font-family="Menlo, Monaco, monospace" font-size="24" font-weight="800" fill="#00FF9C">${priceEth} ETH</text>

  <rect x="130" y="942" width="${barWidth}" height="22" rx="11" fill="#0F172A" stroke="#1E293B" stroke-width="1.5" />
  <rect x="130" y="942" width="${barFill}" height="22" rx="11" fill="url(#barGrad)" />

  <text x="130" y="1008" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="20" font-weight="700" fill="#FDE68A">2-for-1 Santa Bonus (#4–#13) · Auto-Airdrop</text>
  <text x="950" y="1008" text-anchor="end" font-family="Menlo, Monaco, monospace" font-size="21" font-weight="800" fill="#38BDF8">xmas.baseguard402.xyz</text>
</svg>`;
}

function buildBonusCardSvg(frameIdx, pulse) {
  const glowOp = (0.35 + pulse * 0.45).toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <radialGradient id="ctaBg" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#1A1038" />
      <stop offset="55%" stop-color="#070D1F" />
      <stop offset="100%" stop-color="#030610" />
    </radialGradient>
    <linearGradient id="ctaBtn" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00F5FF" />
      <stop offset="50%" stop-color="#00FF9C" />
      <stop offset="100%" stop-color="#FFD700" />
    </linearGradient>
  </defs>

  <rect width="${SIZE}" height="${SIZE}" fill="url(#ctaBg)" />
  ${snowSvg(frameIdx)}

  <!-- Top Pill -->
  <rect x="220" y="54" width="640" height="46" rx="23" fill="#4C0519" fill-opacity="0.75" stroke="#FB7185" stroke-width="2" />
  <text x="540" y="84" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="22" font-weight="900" fill="#FDE68A" letter-spacing="1.5">2-FOR-1 BONUS AIRDROP LIVE ON BASE</text>

  <text x="540" y="168" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="52" font-weight="900" fill="#FFFFFF">Mint 1 Piece · Get 2 NFTs!</text>
  <text x="540" y="214" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="25" font-weight="600" fill="#94A3B8">Starting at 0.00065 ETH (~$1) · Automated On-Chain Airdrop</text>

  <!-- Left Card Frame (Cyber Neon-Santa) -->
  <rect x="78" y="264" width="440" height="515" rx="30" fill="#0B1226" fill-opacity="0.92" stroke="#FB7185" stroke-opacity="${glowOp}" stroke-width="3.5" />
  <text x="298" y="688" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="28" font-weight="900" fill="#FFFFFF">Cyber Neon-Santa</text>
  <text x="298" y="724" text-anchor="middle" font-family="Menlo, Monaco, monospace" font-size="21" font-weight="700" fill="#FDA4AF">FREE for Pieces #4–#13</text>
  <text x="298" y="756" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="18" font-weight="700" fill="#FDE68A">Strictly Limited: Only 10 Ever</text>

  <!-- Right Card Frame (Golden Cyber-Angel) -->
  <rect x="562" y="264" width="440" height="515" rx="30" fill="#0B1226" fill-opacity="0.92" stroke="#FBBF24" stroke-opacity="${glowOp}" stroke-width="3.5" />
  <text x="782" y="688" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="28" font-weight="900" fill="#FFFFFF">Golden Cyber-Angel</text>
  <text x="782" y="724" text-anchor="middle" font-family="Menlo, Monaco, monospace" font-size="21" font-weight="700" fill="#FDE68A">FREE for Finale #491–#500</text>
  <text x="782" y="756" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="18" font-weight="700" fill="#6EE7B7">Includes Golden Star #500</text>

  <!-- Bottom CTA Pill -->
  <rect x="130" y="836" width="820" height="92" rx="46" fill="url(#ctaBtn)" />
  <text x="540" y="894" text-anchor="middle" font-family="Menlo, Monaco, monospace" font-size="36" font-weight="900" fill="#040712">xmas.baseguard402.xyz</text>

  <!-- Global Languages & Wallets Footer -->
  <text x="540" y="992" text-anchor="middle" font-family="-apple-system, Helvetica Neue, Arial, sans-serif" font-size="21" font-weight="700" fill="#94A3B8">EN · DE · JP · KR · ZH   |   Base · OKX · Bitget · Coinbase · MetaMask</text>
</svg>`;
}

async function main() {
  const outDir = process.argv[2] || "/tmp/xmas26_promo_frames";
  fs.mkdirSync(outDir, { recursive: true });

  // Prepare resized Bonus NFT artworks (356x356 rounded square) once
  const roundedMask = Buffer.from(
    `<svg width="356" height="356"><rect x="0" y="0" width="356" height="356" rx="26" ry="26" fill="#fff"/></svg>`
  );
  const santaImg = await sharp(path.resolve(__dirname, "../frontend/public/bonus/images/1.png"))
    .resize(356, 356)
    .composite([{ input: roundedMask, blend: "dest-in" }])
    .png()
    .toBuffer();
  const angelImg = await sharp(path.resolve(__dirname, "../frontend/public/bonus/images/20.png"))
    .resize(356, 356)
    .composite([{ input: roundedMask, blend: "dest-in" }])
    .png()
    .toBuffer();

  const tasks = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    tasks.push(async () => {
      const filePath = path.join(outDir, `frame_${String(f).padStart(4, "0")}.png`);
      if (f <= 64) {
        // Ease-in-out curve from 0 -> 500 pieces
        const t = f / 64;
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const minted = Math.round(eased * 500);
        const svg = buildTreeFrameSvg(f, minted, minted >= 498 ? 0.5 : 0);
        await sharp(Buffer.from(svg)).png({ compressionLevel: 6 }).toFile(filePath);
      } else if (f <= 82) {
        // Apex burst & shimmer hold at 500/500
        const phase = (f - 65) / 17;
        const pulse = 0.5 + 0.5 * Math.sin(phase * Math.PI * 3);
        const svg = buildTreeFrameSvg(f, 500, pulse);
        await sharp(Buffer.from(svg)).png({ compressionLevel: 6 }).toFile(filePath);
      } else {
        // 2-for-1 Bonus CTA Card
        const phase = (f - 83) / 24;
        const pulse = 0.5 + 0.5 * Math.sin(phase * Math.PI * 4);
        const svg = buildBonusCardSvg(f, pulse);
        await sharp(Buffer.from(svg))
          .composite([
            { input: santaImg, left: 120, top: 292 },
            { input: angelImg, left: 604, top: 292 },
          ])
          .png({ compressionLevel: 6 })
          .toFile(filePath);
      }
    });
  }

  // Run 8 frames concurrently
  const CONCURRENCY = 8;
  for (let i = 0; i < tasks.length; i += CONCURRENCY) {
    await Promise.all(tasks.slice(i, i + CONCURRENCY).map((fn) => fn()));
  }
  console.log(`RENDERED_FRAMES=${TOTAL_FRAMES} -> ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
