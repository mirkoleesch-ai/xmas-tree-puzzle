"use client";

import { useMemo, useState } from "react";
import { useLang } from "@/lib/i18n";
import { ALL_PIECES, TOTAL_PIECES, type PieceTraits } from "@/lib/treeData";

interface LiveTreeCanvasProps {
  mintedCount: number;
  ownedTokenIds?: number[];
  highlightTokenId?: number | null;
}

const VIEW_W = 860;
const VIEW_H = 790;
const CENTER_X = VIEW_W / 2;
const TOP_Y = 58;
const ROW_PITCH = 22.8;
const COL_PITCH = 23.2;

export function LiveTreeCanvas({
  mintedCount,
  ownedTokenIds = [],
  highlightTokenId = null,
}: LiveTreeCanvasProps) {
  const { isDe } = useLang();
  const [selectedPiece, setSelectedPiece] = useState<PieceTraits | null>(null);
  const ownedSet = useMemo(() => new Set(ownedTokenIds), [ownedTokenIds]);
  const safeMinted = Math.max(0, Math.min(TOTAL_PIECES, mintedCount));
  const pct = ((safeMinted / TOTAL_PIECES) * 100).toFixed(1);

  return (
    <div className="relative flex flex-col items-center rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-[#091229]/95 via-[#060B19]/95 to-[#040712] p-4 shadow-neon-cyan sm:p-6">
      {/* Subtle Top Pill */}
      <div className="mb-2 flex w-full items-center justify-between text-xs text-slate-400">
        <span className="font-mono text-cyan-300">LIVE TREE GRID · 500 SLOTS</span>
        <span className="font-mono">
          {ownedTokenIds.length > 0
            ? isDe
              ? `Deine Teile markiert (${ownedTokenIds.length})`
              : `Your pieces highlighted (${ownedTokenIds.length})`
            : isDe
            ? "Tippe auf ein Teil für Details"
            : "Tap any piece for details"}
        </span>
      </div>

      {/* Interactive 500-Piece Glowing Christmas Tree SVG */}
      <div className="relative w-full max-w-[540px]">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-auto w-full select-none drop-shadow-[0_0_24px_rgba(0,245,255,0.14)]"
          role="img"
          aria-label={`Weihnachtsbaum-Fortschritt: ${safeMinted} von 500 Puzzleteilen leuchten`}
        >
          <defs>
            <radialGradient id="treeAura" cx="50%" cy="48%" r="55%">
              <stop offset="0%" stopColor="#00F5FF" stopOpacity="0.14" />
              <stop offset="60%" stopColor="#6D28D9" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#040712" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="trunkNeon" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={safeMinted > 0 ? "#8B5CF6" : "#1E293B"} />
              <stop offset="100%" stopColor={safeMinted > 0 ? "#06B6D4" : "#0F172A"} />
            </linearGradient>
            <filter id="pieceGlow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ambient Nebula Glow */}
          <ellipse cx={CENTER_X} cy={380} rx={380} ry={340} fill="url(#treeAura)" />

          {/* Dashed Holographic Tree Outline */}
          <polygon
            points={`${CENTER_X},26 ${CENTER_X + 392},692 ${CENTER_X - 392},692`}
            fill="#0A162F"
            fillOpacity="0.34"
            stroke="#1E3A5F"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />

          {/* Glowing Neon Trunk & Pedestal */}
          <rect
            x={CENTER_X - 36}
            y={692}
            width={72}
            height={58}
            rx={10}
            fill="url(#trunkNeon)"
            fillOpacity={safeMinted > 0 ? 0.85 : 0.45}
            stroke={safeMinted > 0 ? "#38BDF8" : "#334155"}
            strokeWidth="1.5"
          />
          <ellipse
            cx={CENTER_X}
            cy={756}
            rx={140}
            ry={12}
            fill={safeMinted > 0 ? "#00F5FF" : "#1E293B"}
            fillOpacity={safeMinted > 0 ? 0.22 : 0.16}
          />

          {/* 500 Puzzle Piece Slots */}
          {ALL_PIECES.map((piece) => {
            const lit = piece.tokenId <= safeMinted;
            const isOwned = ownedSet.has(piece.tokenId);
            const isHighlighted = highlightTokenId === piece.tokenId;
            const rowWidth = (piece.rowCols - 1) * COL_PITCH;
            const cx = CENTER_X - rowWidth / 2 + piece.col * COL_PITCH;
            const cy = TOP_Y + piece.row * ROW_PITCH;
            const isApex = piece.tokenId === 500;
            const r = isApex ? 11 : 7.8;

            return (
              <g
                key={piece.tokenId}
                className="cursor-pointer transition-opacity hover:opacity-100"
                onMouseEnter={() => setSelectedPiece(piece)}
                onClick={() => setSelectedPiece(piece)}
              >
                {lit ? (
                  <>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={piece.rarity === "Legendary" || isHighlighted ? r + 6 : r + 3.5}
                      fill={piece.palette.primary}
                      opacity={isHighlighted ? 0.55 : piece.rarity === "Legendary" ? 0.34 : 0.22}
                    />
                    <rect
                      x={cx - r}
                      y={cy - r}
                      width={r * 2}
                      height={r * 2}
                      rx={piece.shape.id === "ornament" ? r : 3.5}
                      fill={piece.palette.primary}
                      stroke={isOwned || isHighlighted ? "#FFFFFF" : piece.palette.glow}
                      strokeWidth={isOwned || isHighlighted ? 2.2 : 1}
                      filter={isApex || piece.rarity === "Legendary" || isHighlighted ? "url(#pieceGlow)" : undefined}
                    />
                    {piece.shape.id === "star" || piece.shape.id === "topper" ? (
                      <circle cx={cx} cy={cy} r={2.4} fill="#FFFFFF" opacity={0.92} />
                    ) : null}
                  </>
                ) : (
                  <rect
                    x={cx - 6.8}
                    y={cy - 6.8}
                    width={13.6}
                    height={13.6}
                    rx={3}
                    fill="#0E172A"
                    stroke={isApex ? "#FFD700" : "#1E2E4A"}
                    strokeOpacity={isApex ? 0.55 : 0.9}
                    strokeWidth={isApex ? 1.5 : 1}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Selected Piece Inspector Strip */}
      <div className="mt-2 flex min-h-[36px] w-full items-center justify-center rounded-xl border border-slate-800/80 bg-slate-950/75 px-3 py-1.5 text-center text-xs">
        {selectedPiece ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: selectedPiece.palette.primary }}
            />
            <span className="font-mono font-bold text-white">#{selectedPiece.tokenId}</span>
            <span className="text-slate-300">
              {isDe ? selectedPiece.shape.labelDe : selectedPiece.shape.name} ·{" "}
              {selectedPiece.palette.name}
            </span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                selectedPiece.rarity === "Legendary"
                  ? "bg-amber-500/20 text-amber-300"
                  : selectedPiece.rarity === "Rare"
                  ? "bg-purple-500/20 text-purple-300"
                  : "bg-cyan-500/15 text-cyan-300"
              }`}
            >
              {selectedPiece.rarity}
            </span>
            <span className="text-slate-400">
              {selectedPiece.tokenId <= safeMinted
                ? isDe
                  ? "✨ Leuchtet"
                  : "✨ Glowing"
                : isDe
                ? "🔒 Noch ungemintet"
                : "🔒 Unminted"}
            </span>
          </div>
        ) : (
          <span className="text-slate-400">
            {isDe ? (
              <>
                Jedes gemintete Teil schaltet einen weiteren Neon-Slot von unten nach oben bis zur
                goldenen Spitze <strong className="text-amber-300">#500</strong> frei.
              </>
            ) : (
              <>
                Every minted piece unlocks the next glowing neon slot from bottom to top until the
                Golden Star <strong className="text-amber-300">#500</strong>.
              </>
            )}
          </span>
        )}
      </div>

      {/* Large Live Progress Bar */}
      <div className="mt-4 w-full">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <span className="text-sm font-bold text-white sm:text-base">
            {safeMinted} / {TOTAL_PIECES} {isDe ? "Teile gemintet" : "Pieces Minted"} —{" "}
            <span className="text-cyan-300">{pct}%</span>
          </span>
          <span className="font-mono text-xs text-slate-400">
            {safeMinted >= TOTAL_PIECES
              ? isDe
                ? "🏆 AUSVERKAUFT"
                : "🏆 SOLD OUT"
              : isDe
              ? `Noch ${TOTAL_PIECES - safeMinted} frei`
              : `${TOTAL_PIECES - safeMinted} remaining`}
          </span>
        </div>
        <div className="h-4 w-full overflow-hidden rounded-full border border-slate-800 bg-slate-900/90 p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 transition-all duration-700"
            style={{ width: `${Math.max(safeMinted > 0 ? 2 : 0, Number(pct))}%` }}
          />
        </div>
      </div>
    </div>
  );
}
