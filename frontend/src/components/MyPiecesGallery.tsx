"use client";

import { useEffect, useMemo } from "react";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import {
  CONTRACT_ADDRESS,
  IS_CONTRACT_CONFIGURED,
  OPENSEA_ASSET_BASE_URL,
  TARGET_CHAIN,
  XMAS_TREE_ABI,
} from "@/lib/contract";
import { useLang } from "@/lib/i18n";
import { getPieceTraits, type PieceTraits } from "@/lib/treeData";

interface MyPiecesGalleryProps {
  onOwnedIdsLoaded?: (ids: number[]) => void;
  refreshKey?: number;
}

function MiniPieceBadge({ piece }: { piece: PieceTraits }) {
  const { palette, shape } = piece;
  return (
    <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={`g-${piece.tokenId}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.primary} />
          <stop offset="100%" stopColor={palette.secondary} />
        </linearGradient>
      </defs>
      <rect
        x="10"
        y="10"
        width="100"
        height="100"
        rx="22"
        fill={palette.dark}
        stroke={palette.primary}
        strokeWidth="3"
      />
      {shape.id === "ornament" ? (
        <>
          <rect x="50" y="22" width="20" height="10" rx="3" fill={palette.secondary} />
          <circle
            cx="60"
            cy="66"
            r="30"
            fill={`url(#g-${piece.tokenId})`}
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />
          <circle cx="50" cy="55" r="6" fill="#FFFFFF" opacity="0.5" />
        </>
      ) : shape.id === "snowflake" ? (
        <g stroke={palette.primary} strokeWidth="4" strokeLinecap="round">
          <line x1="60" y1="26" x2="60" y2="94" />
          <line x1="30" y1="43" x2="90" y2="77" />
          <line x1="90" y1="43" x2="30" y2="77" />
          <circle cx="60" cy="60" r="10" fill="#FFFFFF" stroke={palette.primary} strokeWidth="3" />
        </g>
      ) : shape.id === "topper" ? (
        <polygon
          points="60,20 71,48 96,52 76,68 83,96 60,80 37,96 44,68 24,52 49,48"
          fill={`url(#g-${piece.tokenId})`}
          stroke="#FFF7AE"
          strokeWidth="2.5"
        />
      ) : (
        <polygon
          points="60,24 69,48 94,54 73,69 80,94 60,79 40,94 47,69 26,54 51,48"
          fill={`url(#g-${piece.tokenId})`}
          stroke="#FFFFFF"
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

export function MyPiecesGallery({ onOwnedIdsLoaded, refreshKey = 0 }: MyPiecesGalleryProps) {
  const { isDe } = useLang();
  const { address, isConnected } = useAccount();

  const { data: balanceRaw, isLoading: isLoadingBalance } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: XMAS_TREE_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    chainId: TARGET_CHAIN.id,
    scopeKey: `bal-${refreshKey}`,
    query: {
      enabled: Boolean(isConnected && address && IS_CONTRACT_CONFIGURED),
    },
  });

  const balance = Number(balanceRaw ?? BigInt(0));
  const cappedCount = Math.min(balance, 50);

  const indexContracts = useMemo(() => {
    if (!address || cappedCount <= 0) return [];
    return Array.from({ length: cappedCount }, (_, i) => ({
      address: CONTRACT_ADDRESS,
      abi: XMAS_TREE_ABI,
      functionName: "tokenOfOwnerByIndex" as const,
      args: [address, BigInt(i)] as const,
      chainId: TARGET_CHAIN.id,
    }));
  }, [address, cappedCount]);

  const { data: tokenResults, isLoading: isLoadingIds } = useReadContracts({
    contracts: indexContracts,
    scopeKey: `ids-${refreshKey}-${cappedCount}`,
    query: {
      enabled: indexContracts.length > 0,
    },
  });

  const ownedTokenIds = useMemo(() => {
    if (!tokenResults) return [];
    return tokenResults
      .map((r) => (r.status === "success" && typeof r.result === "bigint" ? Number(r.result) : null))
      .filter((id): id is number => id !== null && id >= 1 && id <= 500)
      .sort((a, b) => a - b);
  }, [tokenResults]);

  useEffect(() => {
    onOwnedIdsLoaded?.(ownedTokenIds);
  }, [ownedTokenIds, onOwnedIdsLoaded]);

  return (
    <section id="my-pieces" className="mx-auto mt-14 max-w-6xl px-4 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            {isDe ? "🧩 Meine Puzzleteile" : "🧩 My Puzzle Pieces"}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {isDe ? (
              <>
                On-Chain verifiziert direkt aus deiner verbundenen Base-Wallet via{" "}
                <code className="font-mono text-cyan-300">ERC721Enumerable</code>.
              </>
            ) : (
              <>
                Verified live on-chain from your connected Base wallet via{" "}
                <code className="font-mono text-cyan-300">ERC721Enumerable</code>.
              </>
            )}
          </p>
        </div>
        {isConnected && IS_CONTRACT_CONFIGURED && (
          <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs font-bold text-cyan-200">
            {balance}{" "}
            {isDe
              ? balance === 1
                ? "Teil im Besitz"
                : "Teile im Besitz"
              : balance === 1
              ? "Piece Owned"
              : "Pieces Owned"}
          </span>
        )}
      </div>

      {!isConnected ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/60 p-8 text-center">
          <p className="text-sm text-slate-300">
            {isDe
              ? "Verbinde oben rechts deine Wallet (MetaMask, Coinbase Wallet, Phantom oder WalletConnect), um deine gesammelten Weihnachts-Puzzleteile hier zu sehen."
              : "Connect your wallet above (MetaMask, Coinbase Wallet, Phantom, or WalletConnect) to view your collected Christmas puzzle pieces here."}
          </p>
        </div>
      ) : !IS_CONTRACT_CONFIGURED ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/60 p-8 text-center text-sm text-slate-400">
          Wallet connected — set <code className="font-mono text-amber-300">NEXT_PUBLIC_CONTRACT_ADDRESS</code>.
        </div>
      ) : isLoadingBalance || isLoadingIds ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : ownedTokenIds.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/60 p-8 text-center">
          <p className="text-sm text-slate-300">
            {isDe ? (
              <>
                Deine Wallet hält noch <strong>0 Puzzleteile</strong>. Sichere dir oben mit 1 Klick
                dein erstes Neon-Ornament für den Baum! 🎄
              </>
            ) : (
              <>
                Your wallet holds <strong>0 puzzle pieces</strong> yet. Mint your first neon
                ornament above in 1 click! 🎄
              </>
            )}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ownedTokenIds.map((id) => {
            const piece = getPieceTraits(id);
            const osUrl = `${OPENSEA_ASSET_BASE_URL}/${CONTRACT_ADDRESS}/${id}`;
            return (
              <a
                key={id}
                href={osUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 transition hover:-translate-y-0.5 hover:border-cyan-400/50 hover:shadow-neon-cyan"
              >
                <MiniPieceBadge piece={piece} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-base font-extrabold text-white">
                      #{piece.tokenId}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        piece.rarity === "Legendary"
                          ? "bg-amber-500/20 text-amber-300"
                          : piece.rarity === "Rare"
                          ? "bg-purple-500/20 text-purple-300"
                          : "bg-cyan-500/15 text-cyan-300"
                      }`}
                    >
                      {piece.rarity}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-200">
                    {isDe ? piece.shape.labelDe : piece.shape.name} · {piece.palette.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{piece.tier}</p>
                  <p className="mt-2 text-xs font-semibold text-cyan-300 group-hover:underline">
                    {isDe ? "Auf OpenSea ansehen ↗" : "View on OpenSea ↗"}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
}
