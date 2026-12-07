/**
 * Browser-safe mirror of generator/traits.js (identical Mulberry32 PRNG & 28-row layout)
 * so every single piece (#1..#500) in the live SVG tree and wallet gallery matches
 * the generated NFT artwork & Discord bot 1:1.
 */

export const TOTAL_PIECES = 500;

export const TREE_ROWS: readonly number[] = [
  1, 3, 5, 7, 9,
  7, 9, 11, 13, 15, 17,
  13, 15, 17, 19, 21, 23, 25,
  19, 21, 23, 25, 27, 29, 31, 33,
  29, 33,
];

export interface NeonPalette {
  name: string;
  primary: string;
  secondary: string;
  glow: string;
  dark: string;
}

export interface PieceShape {
  id: "star" | "ornament" | "snowflake" | "topper";
  name: string;
  labelDe: string;
}

export interface PieceTraits {
  tokenId: number;
  name: string;
  rarity: "Common" | "Rare" | "Legendary";
  shape: PieceShape;
  palette: NeonPalette;
  row: number;
  col: number;
  rowCols: number;
  tier: string;
}

const NEON_PALETTES: readonly NeonPalette[] = [
  { name: "Cyber Cyan", primary: "#00F5FF", secondary: "#0066FF", glow: "#38BDF8", dark: "#072638" },
  { name: "Hyper Magenta", primary: "#FF2EF5", secondary: "#9D00FF", glow: "#F472B6", dark: "#2E0938" },
  { name: "Aurora Emerald", primary: "#00FF9C", secondary: "#00B86B", glow: "#34D399", dark: "#062B22" },
  { name: "Solar Gold", primary: "#FFD700", secondary: "#FF7A00", glow: "#FACC15", dark: "#332205" },
  { name: "Plasma Violet", primary: "#C084FC", secondary: "#6D28D9", glow: "#A855F7", dark: "#1F1038" },
  { name: "Crimson Laser", primary: "#FF2A6D", secondary: "#FF6B35", glow: "#FB7185", dark: "#360A1C" },
];

const SHAPES: readonly PieceShape[] = [
  { id: "star", name: "Star", labelDe: "Stern" },
  { id: "ornament", name: "Ornament", labelDe: "Kugel" },
  { id: "snowflake", name: "Snowflake", labelDe: "Schneeflocke" },
  { id: "topper", name: "Tree Topper", labelDe: "Spitze" },
];

function tierByRow(rowIdx: number): string {
  if (rowIdx <= 4) return "Crown Apex";
  if (rowIdx <= 10) return "Upper Canopy";
  if (rowIdx <= 17) return "Mid Boughs";
  if (rowIdx <= 25) return "Lower Boughs";
  return "Festive Base";
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface TreeSlot {
  tokenId: number;
  row: number;
  col: number;
  rowCols: number;
  tier: string;
}

function buildLayout(): TreeSlot[] {
  const slots: TreeSlot[] = [];
  let tokenId = 1;
  for (let rowIdx = TREE_ROWS.length - 1; rowIdx >= 0; rowIdx--) {
    const cols = TREE_ROWS[rowIdx];
    for (let colIdx = 0; colIdx < cols; colIdx++) {
      slots.push({
        tokenId,
        row: rowIdx,
        col: colIdx,
        rowCols: cols,
        tier: tierByRow(rowIdx),
      });
      tokenId++;
    }
  }
  return slots;
}

const TREE_LAYOUT = buildLayout();

export function getPieceTraits(tokenId: number): PieceTraits {
  const id = Math.max(1, Math.min(TOTAL_PIECES, Math.floor(tokenId)));
  const slot = TREE_LAYOUT[id - 1];
  const rng = mulberry32((id * 2654435761) ^ 0x2026c5a5);

  const rRarity = rng();
  const rShape = rng();
  const rPalette = rng();
  rng(); // glow (kept for identical PRNG alignment)

  let rarity: PieceTraits["rarity"];
  let shape: PieceShape;
  if (id >= 496) {
    rarity = "Legendary";
    shape = SHAPES[3];
  } else {
    if (rRarity < 0.065) {
      rarity = "Legendary";
    } else if (rRarity < 0.345) {
      rarity = "Rare";
    } else {
      rarity = "Common";
    }

    if (rarity === "Legendary" && rShape < 0.35) {
      shape = SHAPES[3];
    } else if (rShape < 0.34) {
      shape = SHAPES[0];
    } else if (rShape < 0.68) {
      shape = SHAPES[1];
    } else {
      shape = SHAPES[2];
    }
  }

  const palette =
    id === 500
      ? NEON_PALETTES[3]
      : NEON_PALETTES[Math.floor(rPalette * NEON_PALETTES.length)];

  return {
    tokenId: id,
    name: `XmasTreePuzzle #${id}`,
    rarity,
    shape,
    palette,
    row: slot.row,
    col: slot.col,
    rowCols: slot.rowCols,
    tier: slot.tier,
  };
}

export const ALL_PIECES: readonly PieceTraits[] = Array.from(
  { length: TOTAL_PIECES },
  (_, idx) => getPieceTraits(idx + 1)
);
