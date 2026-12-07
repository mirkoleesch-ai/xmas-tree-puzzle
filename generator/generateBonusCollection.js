#!/usr/bin/env node
/**
 * Generates 20 exclusive bonus airdrop NFTs (1000x1000 PNG + extensionless metadata `1`..`20`):
 *   - #1..#10  : Cyber Neon-Nikolaus (Free Bonus Airdrop for XMAS26 pieces #4..#13)
 *   - #11..#20 : Golden Cyber-Angel  (Free Finale Trophy Airdrop for XMAS26 pieces #491..#500)
 */

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const SIZE = 1000;

const NIKOLAUS_ACCENTS = [
  { name: "Laser Crimson & Cyan", hat: "#FF1E56", trim: "#00F5FF", visor: "#00FF9C", bg: "#1B0718" },
  { name: "Neon Ruby & Electric Blue", hat: "#FF2A6D", trim: "#38BDF8", visor: "#FFD700", bg: "#140A24" },
  { name: "Hyper Scarlet & Mint", hat: "#F43F5E", trim: "#00FF9C", visor: "#00F5FF", bg: "#091B20" },
  { name: "Cyber Red & Violet", hat: "#EF4444", trim: "#C084FC", visor: "#00F5FF", bg: "#1A0B2E" },
  { name: "Plasma Cherry & Gold", hat: "#FF1744", trim: "#FFD700", visor: "#00F5FF", bg: "#221008" },
  { name: "Neon Coral & Ice", hat: "#FB7185", trim: "#67E8F9", visor: "#A855F7", bg: "#081829" },
  { name: "Crimson Pulse & Emerald", hat: "#E11D48", trim: "#34D399", visor: "#FACC15", bg: "#071E1A" },
  { name: "Magenta Santa & Cyan", hat: "#FF2EF5", trim: "#00F5FF", visor: "#FFD700", bg: "#21072A" },
  { name: "Solar Red & Frost", hat: "#FF3B30", trim: "#E0F2FE", visor: "#00F5FF", bg: "#0C152B" },
  { name: "Apex Ruby & Pure Gold", hat: "#FF004D", trim: "#FFD700", visor: "#00FF9C", bg: "#260B14" },
];

const ANGEL_ACCENTS = [
  { name: "Solar Gold & Cyber Cyan", wing: "#FFD700", halo: "#00F5FF", core: "#FFFFFF", bg: "#241804" },
  { name: "Pure Gold & Aurora Emerald", wing: "#FACC15", halo: "#00FF9C", core: "#FFFBEB", bg: "#082018" },
  { name: "Radiant Amber & Plasma Violet", wing: "#F59E0B", halo: "#C084FC", core: "#FFFFFF", bg: "#1B0C2E" },
  { name: "Celestial Gold & Hyper Pink", wing: "#FDE047", halo: "#FF2EF5", core: "#FFFFFF", bg: "#260822" },
  { name: "Starlight Gold & Ice Blue", wing: "#FFD700", halo: "#38BDF8", core: "#E0F2FE", bg: "#08172E" },
  { name: "Imperial Gold & Crimson Laser", wing: "#FBBF24", halo: "#FF2A6D", core: "#FFFFFF", bg: "#260813" },
  { name: "Aurelia & Neon Teal", wing: "#FFD700", halo: "#2DD4BF", core: "#FFFFFF", bg: "#062122" },
  { name: "Nova Gold & Electric Indigo", wing: "#FDE047", halo: "#818CF8", core: "#FFFFFF", bg: "#0F1033" },
  { name: "Crown Gold & Prism Mint", wing: "#F59E0B", halo: "#34D399", core: "#FFFBEB", bg: "#08221A" },
  { name: "Supreme Apex Gold (#500)", wing: "#FFD700", halo: "#FFFFFF", core: "#00F5FF", bg: "#2B1D03" },
];

function buildStarfield(seed) {
  let s = seed >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const out = [];
  for (let i = 0; i < 80; i++) {
    const x = (rng() * SIZE).toFixed(1);
    const y = (rng() * SIZE).toFixed(1);
    const r = (0.9 + rng() * 2.5).toFixed(1);
    const o = (0.25 + rng() * 0.7).toFixed(2);
    out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#F8FAFC" opacity="${o}" />`);
  }
  return out.join("\n  ");
}

function buildNikolausSvg(editionIdx, treePieceId) {
  const pal = NIKOLAUS_ACCENTS[editionIdx - 1];
  const stars = buildStarfield(202600 + editionIdx);
  const edPad = String(editionIdx).padStart(2, "0");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <radialGradient id="bgGrad" cx="50%" cy="48%" r="65%">
      <stop offset="0%" stop-color="${pal.bg}" />
      <stop offset="60%" stop-color="#060B18" />
      <stop offset="100%" stop-color="#02040A" />
    </radialGradient>
    <linearGradient id="hatGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${pal.hat}" />
      <stop offset="100%" stop-color="#991B1B" />
    </linearGradient>
    <linearGradient id="visorGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${pal.trim}" />
      <stop offset="50%" stop-color="${pal.visor}" />
      <stop offset="100%" stop-color="${pal.trim}" />
    </linearGradient>
    <filter id="glowStrong" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="16" result="b1" />
      <feGaussianBlur stdDeviation="6" result="b2" />
      <feMerge><feMergeNode in="b1" /><feMergeNode in="b2" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="glowSoft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="8" result="b" />
      <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="${pal.trim}" stroke-width="0.7" opacity="0.10" />
    </pattern>
  </defs>

  <rect width="${SIZE}" height="${SIZE}" fill="url(#bgGrad)" />
  <rect width="${SIZE}" height="${SIZE}" fill="url(#grid)" />
  ${stars}

  <!-- Outer Neon Ring -->
  <circle cx="500" cy="505" r="335" fill="${pal.hat}" opacity="0.11" filter="url(#glowStrong)" />
  <circle cx="500" cy="505" r="312" fill="none" stroke="${pal.trim}" stroke-width="4" stroke-dasharray="18 10" opacity="0.75" filter="url(#glowSoft)" />
  <circle cx="500" cy="505" r="292" fill="#080F22" fill-opacity="0.88" stroke="${pal.hat}" stroke-width="5" />

  <!-- Cyber Neon-Nikolaus Portrait -->
  <g filter="url(#glowStrong)">
    <!-- Futuristic Santa Hat -->
    <path d="M 332 420 Q 430 180 650 245 Q 585 280 618 352 L 668 420 Z" fill="url(#hatGrad)" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round" />
    <!-- Glowing Pom-Pom -->
    <circle cx="672" cy="292" r="34" fill="#FFFFFF" stroke="${pal.trim}" stroke-width="5" />
    <!-- Neon Fur Brim -->
    <rect x="312" y="396" width="376" height="58" rx="29" fill="#F8FAFC" stroke="${pal.trim}" stroke-width="5" />

    <!-- Face Base -->
    <rect x="368" y="454" width="264" height="140" rx="46" fill="#131E38" stroke="${pal.trim}" stroke-width="4" />

    <!-- Glowing Cyber Visor -->
    <rect x="382" y="476" width="236" height="54" rx="20" fill="url(#visorGrad)" stroke="#FFFFFF" stroke-width="4" />
    <line x1="406" y1="503" x2="594" y2="503" stroke="#040712" stroke-width="4" opacity="0.35" />

    <!-- Geometric Cyber Beard -->
    <path d="M 342 544 Q 500 572 658 544 L 612 722 Q 500 812 388 722 Z" fill="#E2E8F0" stroke="${pal.trim}" stroke-width="5" stroke-linejoin="round" />
    <path d="M 412 560 Q 500 600 588 560" fill="none" stroke="${pal.hat}" stroke-width="5" stroke-linecap="round" />
    <!-- Neon Circuit Lines on Beard -->
    <path d="M 500 605 L 500 745 M 446 620 L 466 710 M 554 620 L 534 710" stroke="${pal.trim}" stroke-width="4" stroke-linecap="round" opacity="0.8" />
    <circle cx="500" cy="748" r="9" fill="${pal.visor}" />
  </g>

  <!-- Top HUD -->
  <rect x="44" y="42" width="445" height="56" rx="14" fill="#080E1E" fill-opacity="0.9" stroke="${pal.hat}" stroke-width="2.5" />
  <text x="68" y="78" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="24" font-weight="900" letter-spacing="1.5" fill="#F8FAFC">CYBER NEON-NIKOLAUS</text>

  <rect x="708" y="42" width="248" height="56" rx="14" fill="#080E1E" fill-opacity="0.9" stroke="#FFD700" stroke-width="2.5" />
  <text x="832" y="78" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="24" font-weight="900" fill="#FFD700">BONUS #${edPad} / 10</text>

  <!-- Bottom HUD -->
  <rect x="44" y="896" width="912" height="62" rx="16" fill="#080E1E" fill-opacity="0.9" stroke="${pal.trim}" stroke-width="2" />
  <text x="72" y="935" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="21" font-weight="800" fill="#FFD700">EARLY BIRD AIRDROP</text>
  <text x="348" y="935" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="21" font-weight="700" fill="#E2E8F0">XMAS26 Teil #${treePieceId}</text>
  <text x="928" y="935" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="19" font-weight="700" fill="${pal.trim}">LIMITIERT 10 STÜCK · BASE</text>
</svg>`;
}

function buildAngelSvg(editionIdx, treePieceId) {
  const pal = ANGEL_ACCENTS[editionIdx - 1];
  const stars = buildStarfield(202699 + editionIdx);
  const edPad = String(editionIdx).padStart(2, "0");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <radialGradient id="bgGrad" cx="50%" cy="46%" r="65%">
      <stop offset="0%" stop-color="${pal.bg}" />
      <stop offset="58%" stop-color="#060B18" />
      <stop offset="100%" stop-color="#02040A" />
    </radialGradient>
    <linearGradient id="wingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${pal.wing}" />
      <stop offset="100%" stop-color="${pal.halo}" />
    </linearGradient>
    <filter id="glowStrong" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="18" result="b1" />
      <feGaussianBlur stdDeviation="6" result="b2" />
      <feMerge><feMergeNode in="b1" /><feMergeNode in="b2" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="${pal.wing}" stroke-width="0.7" opacity="0.10" />
    </pattern>
  </defs>

  <rect width="${SIZE}" height="${SIZE}" fill="url(#bgGrad)" />
  <rect width="${SIZE}" height="${SIZE}" fill="url(#grid)" />
  ${stars}

  <!-- Golden Radiance Aura -->
  <circle cx="500" cy="500" r="350" fill="${pal.wing}" opacity="0.16" filter="url(#glowStrong)" />
  <circle cx="500" cy="500" r="314" fill="none" stroke="${pal.wing}" stroke-width="4" stroke-dasharray="14 8" opacity="0.8" />

  <!-- Golden Cyber-Angel / Baum-Vollender Trophy -->
  <g filter="url(#glowStrong)">
    <!-- Levitating Cyber Halo -->
    <ellipse cx="500" cy="236" rx="108" ry="26" fill="none" stroke="${pal.halo}" stroke-width="10" />
    <ellipse cx="500" cy="236" rx="108" ry="26" fill="none" stroke="#FFFFFF" stroke-width="3" />

    <!-- Left Geometric Cyber Wings -->
    <path d="M 452 465 L 188 308 L 236 426 L 160 462 L 266 530 L 210 598 L 430 568 Z" fill="url(#wingGrad)" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round" />
    <!-- Right Geometric Cyber Wings -->
    <path d="M 548 465 L 812 308 L 764 426 L 840 462 L 734 530 L 790 598 L 570 568 Z" fill="url(#wingGrad)" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round" />

    <!-- Angel Head & Crown Core -->
    <circle cx="500" cy="340" r="56" fill="#0B1328" stroke="${pal.wing}" stroke-width="6" />
    <rect x="462" y="328" width="76" height="22" rx="11" fill="${pal.halo}" />

    <!-- Crystalline Robe & Star Heart -->
    <polygon points="500,404 590,746 500,806 410,746" fill="url(#wingGrad)" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round" />
    <polygon points="500,455 524,515 586,522 536,562 552,624 500,588 448,624 464,562 414,522 476,515" fill="${pal.core}" stroke="${pal.wing}" stroke-width="4" />
  </g>

  <!-- Top HUD -->
  <rect x="44" y="42" width="465" height="56" rx="14" fill="#080E1E" fill-opacity="0.9" stroke="#FFD700" stroke-width="2.5" />
  <text x="68" y="78" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="24" font-weight="900" letter-spacing="1.5" fill="#FFD700">GOLDEN CYBER-ANGEL</text>

  <rect x="698" y="42" width="258" height="56" rx="14" fill="#080E1E" fill-opacity="0.9" stroke="${pal.halo}" stroke-width="2.5" />
  <text x="827" y="78" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="24" font-weight="900" fill="${pal.halo}">FINALE #${edPad} / 10</text>

  <!-- Bottom HUD -->
  <rect x="44" y="896" width="912" height="62" rx="16" fill="#080E1E" fill-opacity="0.9" stroke="#FFD700" stroke-width="2" />
  <text x="72" y="935" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="21" font-weight="800" fill="#FFD700">BAUM-VOLLENDER TROPHÄE</text>
  <text x="412" y="935" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="21" font-weight="700" fill="#E2E8F0">XMAS26 Teil #${treePieceId}</text>
  <text x="928" y="935" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="19" font-weight="700" fill="${pal.halo}">LIMITIERT 10 STÜCK · BASE</text>
</svg>`;
}

function buildBonusMetadata(bonusId, baseImageUri) {
  const cleanBase = baseImageUri.endsWith("/") ? baseImageUri : `${baseImageUri}/`;
  const isNikolaus = bonusId <= 10;
  const edition = isNikolaus ? bonusId : bonusId - 10;
  const treePieceId = isNikolaus ? bonusId + 3 : 490 + edition; // #4..#13 or #491..#500
  const pal = isNikolaus ? NIKOLAUS_ACCENTS[edition - 1] : ANGEL_ACCENTS[edition - 1];

  return {
    name: isNikolaus
      ? `Cyber Neon-Nikolaus #${edition}/10 (XMAS26 Early-Bird Bonus)`
      : `Golden Cyber-Angel #${edition}/10 (XMAS26 Baum-Vollender Trophäe)`,
    description: isNikolaus
      ? `Streng limitiertes 1/10 Bonus-Sammel-NFT ("Cyber Neon-Nikolaus"), exklusiv verschenkt an den Käufer von Weihnachts-Puzzleteil #${treePieceId} bei "The Growing Christmas Tree" (XMAS26) auf Base.`
      : `Streng limitierte 1/10 Finale-Trophäe ("Golden Cyber-Angel"), exklusiv verschenkt an den Baum-Vollender von Weihnachts-Puzzleteil #${treePieceId} bei "The Growing Christmas Tree" (XMAS26) auf Base.`,
    image: `${cleanBase}${bonusId}.png`,
    external_url: "https://xmas-tree-puzzle.vercel.app",
    attributes: [
      { trait_type: "Kampagne", value: isNikolaus ? "Early-Bird Nikolaus (#4–#13)" : "Finale Baum-Vollender (#491–#500)" },
      { trait_type: "Figur", value: isNikolaus ? "Cyber Neon-Nikolaus" : "Golden Cyber-Angel" },
      { trait_type: "Seltenheit", value: "Mythic (10 Stück)" },
      { trait_type: "Farb-Edition", value: pal.name },
      { display_type: "number", trait_type: "Bonus-Edition", value: edition, max_value: 10 },
      { display_type: "number", trait_type: "Verknüpftes XMAS26-Teil", value: treePieceId, max_value: 500 },
    ],
  };
}

async function generateBonusCollection({ baseImageUri = "ipfs://DEINE_BONUS_BILDER_CID/", skipImages = false } = {}) {
  const outRoot = path.resolve(__dirname, "output/bonus");
  const imgDir = path.join(outRoot, "images");
  const metaDir = path.join(outRoot, "metadata");
  fs.mkdirSync(imgDir, { recursive: true });
  fs.mkdirSync(metaDir, { recursive: true });

  for (let id = 1; id <= 20; id++) {
    if (!skipImages) {
      const svg = id <= 10 ? buildNikolausSvg(id, id + 3) : buildAngelSvg(id - 10, 490 + (id - 10));
      await sharp(Buffer.from(svg, "utf8"))
        .png({ compressionLevel: 9 })
        .toFile(path.join(imgDir, `${id}.png`));
    }
    const meta = buildBonusMetadata(id, baseImageUri);
    // Extensionless metadata (`1`..`20`) matching OpenZeppelin ERC721 `baseURI + tokenId`
    fs.writeFileSync(path.join(metaDir, `${id}`), JSON.stringify(meta, null, 2) + "\n", "utf8");
  }
  return { count: 20, imgDir, metaDir };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const uriArg = args.find((a) => a.startsWith("--base-image-uri="));
  const skipImages = args.includes("--metadata-only");
  const baseImageUri = uriArg ? uriArg.split("=", 2)[1] : "ipfs://DEINE_BONUS_BILDER_CID/";
  generateBonusCollection({ baseImageUri, skipImages })
    .then((r) => console.log("[BonusGen] Done:", r))
    .catch((e) => {
      console.error("[BonusGen] Error:", e);
      process.exitCode = 1;
    });
}

module.exports = { generateBonusCollection, buildBonusMetadata };
