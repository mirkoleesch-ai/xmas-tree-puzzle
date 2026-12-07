/**
 * Deterministic trait & 500-piece Christmas Tree geometry engine.
 * Shared across generateCollection.js, renderLiveTree.js, and discord-bot.
 */

const TOTAL_PIECES = 500;
const BASE_PRICE_ETH = 0.0005;
const PRICE_STEP_ETH = 0.00005;

/**
 * 28 sculpted evergreen rows summing to EXACTLY 500 puzzle pieces (top -> bottom):
 * - Tier 1 (Apex / Crown):   1, 3, 5, 7, 9                 = 25
 * - Tier 2 (Upper Boughs):   7, 9, 11, 13, 15, 17          = 72
 * - Tier 3 (Middle Boughs):  13, 15, 17, 19, 21, 23, 25    = 133
 * - Tier 4 (Lower Boughs):   19, 21, 23, 25, 27, 29, 31, 33 = 208
 * - Tier 5 (Festive Base):   29, 33                        = 62
 * Total = 500 pieces.
 */
const TREE_ROWS = [
  1, 3, 5, 7, 9,
  7, 9, 11, 13, 15, 17,
  13, 15, 17, 19, 21, 23, 25,
  19, 21, 23, 25, 27, 29, 31, 33,
  29, 33,
];

const TIER_BY_ROW = (rowIdx) => {
  if (rowIdx <= 4) return "Crown Apex";
  if (rowIdx <= 10) return "Upper Canopy";
  if (rowIdx <= 17) return "Mid Boughs";
  if (rowIdx <= 25) return "Lower Boughs";
  return "Festive Base";
};

const NEON_PALETTES = [
  { name: "Cyber Cyan", primary: "#00F5FF", secondary: "#0066FF", glow: "#38BDF8", dark: "#072638" },
  { name: "Hyper Magenta", primary: "#FF2EF5", secondary: "#9D00FF", glow: "#F472B6", dark: "#2E0938" },
  { name: "Aurora Emerald", primary: "#00FF9C", secondary: "#00B86B", glow: "#34D399", dark: "#062B22" },
  { name: "Solar Gold", primary: "#FFD700", secondary: "#FF7A00", glow: "#FACC15", dark: "#332205" },
  { name: "Plasma Violet", primary: "#C084FC", secondary: "#6D28D9", glow: "#A855F7", dark: "#1F1038" },
  { name: "Crimson Laser", primary: "#FF2A6D", secondary: "#FF6B35", glow: "#FB7185", dark: "#360A1C" },
];

const SHAPES = [
  { id: "star", name: "Star", labelDe: "Stern" },
  { id: "ornament", name: "Ornament", labelDe: "Kugel" },
  { id: "snowflake", name: "Snowflake", labelDe: "Schneeflocke" },
  { id: "topper", name: "Tree Topper", labelDe: "Spitze" },
];

/**
 * Mulberry32 deterministic PRNG so every tokenId (1..500) produces identical
 * traits, colors, puzzle edges, and coordinates everywhere.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildTreeLayout() {
  const sum = TREE_ROWS.reduce((acc, n) => acc + n, 0);
  if (sum !== TOTAL_PIECES) {
    throw new Error(`TREE_ROWS must sum to ${TOTAL_PIECES}, got ${sum}`);
  }

  // Assign tokenId 1 at the bottom row -> tokenId 500 at the apex crown
  // so the Christmas tree visually grows upward as mints happen!
  const slots = [];
  let tokenId = 1;
  for (let rowIdx = TREE_ROWS.length - 1; rowIdx >= 0; rowIdx--) {
    const cols = TREE_ROWS[rowIdx];
    for (let colIdx = 0; colIdx < cols; colIdx++) {
      slots.push({
        tokenId,
        row: rowIdx, // 0 = apex, 27 = bottom
        col: colIdx,
        rowCols: cols,
        tier: TIER_BY_ROW(rowIdx),
      });
      tokenId++;
    }
  }
  return slots;
}

const TREE_LAYOUT = buildTreeLayout();

function getPieceTraits(tokenId) {
  const id = Number(tokenId);
  if (!Number.isInteger(id) || id < 1 || id > TOTAL_PIECES) {
    throw new Error(`Invalid tokenId: ${tokenId} (expected 1..${TOTAL_PIECES})`);
  }

  const slot = TREE_LAYOUT[id - 1];
  const rng = mulberry32(id * 2654435761 ^ 0x2026c5a5);

  const rRarity = rng();
  const rShape = rng();
  const rPalette = rng();
  const rGlow = rng();

  // Top 5 crown pieces (#496..#500) are guaranteed Legendary Tree Toppers!
  let rarity;
  let shape;
  if (id >= 496) {
    rarity = "Legendary";
    shape = SHAPES[3]; // Tree Topper (Spitze)
  } else {
    if (rRarity < 0.065) {
      rarity = "Legendary";
    } else if (rRarity < 0.345) {
      rarity = "Rare";
    } else {
      rarity = "Common";
    }

    if (rarity === "Legendary" && rShape < 0.35) {
      shape = SHAPES[3]; // Rare/Legendary Tree Topper spire
    } else if (rShape < 0.34) {
      shape = SHAPES[0]; // Star (Stern)
    } else if (rShape < 0.68) {
      shape = SHAPES[1]; // Ornament (Kugel)
    } else {
      shape = SHAPES[2]; // Snowflake (Schneeflocke)
    }
  }

  // Apex piece #500 always shines in Solar Gold
  const palette =
    id === 500
      ? NEON_PALETTES[3]
      : NEON_PALETTES[Math.floor(rPalette * NEON_PALETTES.length)];

  const glowIntensity =
    rarity === "Legendary"
      ? "Hypernova (100%)"
      : rarity === "Rare"
      ? "Overdrive (85%)"
      : rGlow > 0.5
      ? "Neon Pulse (70%)"
      : "Soft Glow (55%)";

  // Deterministic interlocking puzzle edge tabs: 1 = tab out, -1 = blank in, 0 = flat
  const edges = {
    top: rng() > 0.5 ? 1 : -1,
    right: rng() > 0.5 ? 1 : -1,
    bottom: rng() > 0.5 ? 1 : -1,
    left: rng() > 0.5 ? 1 : -1,
  };

  return {
    tokenId: id,
    name: `XmasTreePuzzle #${id} — ${palette.name} ${shape.name}`,
    rarity,
    shape,
    palette,
    glowIntensity,
    edges,
    row: slot.row,
    col: slot.col,
    rowCols: slot.rowCols,
    tier: slot.tier,
    seed: id * 7919,
  };
}

function getAllPieceTraits() {
  const all = [];
  for (let id = 1; id <= TOTAL_PIECES; id++) {
    all.push(getPieceTraits(id));
  }
  return all;
}

function getDynamicPriceEth(mintedCount) {
  const count = Math.max(0, Math.min(TOTAL_PIECES, Number(mintedCount) || 0));
  return Number((BASE_PRICE_ETH + count * PRICE_STEP_ETH).toFixed(5));
}

module.exports = {
  TOTAL_PIECES,
  BASE_PRICE_ETH,
  PRICE_STEP_ETH,
  TREE_ROWS,
  NEON_PALETTES,
  SHAPES,
  TREE_LAYOUT,
  mulberry32,
  getPieceTraits,
  getAllPieceTraits,
  getDynamicPriceEth,
};
