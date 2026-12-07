"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseEther } from "viem";
import { useReadContracts } from "wagmi";
import { BonusShowcase } from "@/components/BonusShowcase";
import { CommunityPulse } from "@/components/CommunityPulse";
import { CountdownTimer } from "@/components/CountdownTimer";
import { FaqSection } from "@/components/FaqSection";
import { Header } from "@/components/Header";
import { LiveTreeCanvas } from "@/components/LiveTreeCanvas";
import { MintBox } from "@/components/MintBox";
import { MyPiecesGallery } from "@/components/MyPiecesGallery";
import { OwnerPanel } from "@/components/OwnerPanel";
import { SponsorOrnaments } from "@/components/SponsorOrnaments";
import {
  BASE_PRICE_ETH,
  CONTRACT_ADDRESS,
  EXPLORER_BASE_URL,
  IS_CONTRACT_CONFIGURED,
  PRICE_STEP_ETH,
  REVEAL_TIMESTAMP,
  TARGET_CHAIN,
  XMAS_TREE_ABI,
} from "@/lib/contract";
import { useLang } from "@/lib/i18n";

const DEMO_MINTED_COUNT = 42;
const DEMO_PRICE_WEI = parseEther(
  (BASE_PRICE_ETH + DEMO_MINTED_COUNT * PRICE_STEP_ETH).toFixed(5)
);

export function TreeExperience() {
  const { isDe } = useLang();
  const [ownedIds, setOwnedIds] = useState<number[]>([]);
  const [highlightTokenId, setHighlightTokenId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [views, setViews] = useState<{ total_views: number; unique_visitors: number; today_views: number } | null>(null);
  const countedRef = useRef(false);

  useEffect(() => {
    if (countedRef.current) return;
    countedRef.current = true;
    fetch("/api/views", { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.total_views === "number") setViews(d);
      })
      .catch(() => {});
  }, []);

  const { data: contractReads, refetch } = useReadContracts({
    contracts: [
      {
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "totalSupply",
        chainId: TARGET_CHAIN.id,
      },
      {
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "getCurrentPrice",
        chainId: TARGET_CHAIN.id,
      },
      {
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "isRevealed",
        chainId: TARGET_CHAIN.id,
      },
      {
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "REVEAL_TIMESTAMP",
        chainId: TARGET_CHAIN.id,
      },
    ],
    query: {
      enabled: IS_CONTRACT_CONFIGURED,
      refetchInterval: 10_000,
    },
  });

  const liveTotalSupply =
    IS_CONTRACT_CONFIGURED && contractReads?.[0]?.status === "success"
      ? Number(contractReads[0].result as bigint)
      : DEMO_MINTED_COUNT;

  const livePriceWei =
    IS_CONTRACT_CONFIGURED && contractReads?.[1]?.status === "success"
      ? (contractReads[1].result as bigint)
      : DEMO_PRICE_WEI;

  const isRevealed =
    IS_CONTRACT_CONFIGURED && contractReads?.[2]?.status === "success"
      ? Boolean(contractReads[2].result)
      : false;

  const revealTimestamp =
    IS_CONTRACT_CONFIGURED && contractReads?.[3]?.status === "success"
      ? Number(contractReads[3].result as bigint)
      : REVEAL_TIMESTAMP;

  // Exact cumulative revenue from one-way linear pricing: sum_{i=0}^{N-1}(BASE + i*STEP)
  const cumulativeRevenueEth = (
    liveTotalSupply * BASE_PRICE_ETH +
    ((liveTotalSupply * (liveTotalSupply - 1)) / 2) * PRICE_STEP_ETH
  ).toFixed(5);

  const handleMintSuccess = useCallback(
    (mintedId: number | null) => {
      if (mintedId) setHighlightTokenId(mintedId);
      setRefreshKey((k) => k + 1);
      refetch();
    },
    [refetch]
  );

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      {/* Ambient Cyberpunk Background Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-[380px] w-[480px] rounded-full bg-fuchsia-600/10 blur-[130px]" />
        <div className="absolute left-0 top-1/2 h-[340px] w-[380px] rounded-full bg-emerald-500/10 blur-[120px]" />
      </div>

      <Header />

      {/* Hero Section */}
      <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-cyan-300">
            ✨ Interactive On-Chain Event on {TARGET_CHAIN.name}
          </span>
          <h1 className="mt-4 bg-gradient-to-r from-white via-cyan-200 to-emerald-300 bg-clip-text text-3xl font-black tracking-tight text-transparent sm:text-5xl">
            The Growing Christmas Tree
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {isDe ? (
              <>
                500 einzigartige Neon-Weihnachts-Puzzleteile als ERC-721 auf Base. Jeder Mint lässt
                ein weiteres Ornament live am Baum aufleuchten — bis zur goldenen Spitze{" "}
                <strong className="text-amber-300">#500</strong>!
              </>
            ) : (
              <>
                500 unique neon Christmas puzzle pieces as ERC-721s on Base. Every mint lights up
                the next ornament live on the community tree — all the way to the Golden Star{" "}
                <strong className="text-amber-300">#500</strong>!
              </>
            )}
          </p>

          {/* Live Telemetry & Visitor Counter Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-slate-900/80 px-3.5 py-1.5 font-mono text-slate-200">
              👁️{" "}
              <strong className="text-cyan-300">
                {views ? views.total_views.toLocaleString(isDe ? "de-DE" : "en-US") : "…"}
              </strong>{" "}
              {isDe ? "Aufrufe" : "Views"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-slate-900/80 px-3.5 py-1.5 font-mono text-slate-200">
              👥{" "}
              <strong className="text-purple-300">
                {views ? views.unique_visitors.toLocaleString(isDe ? "de-DE" : "en-US") : "…"}
              </strong>{" "}
              {isDe ? "Besucher" : "Visitors"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-slate-900/80 px-3.5 py-1.5 font-mono text-slate-200">
              💰 <strong className="text-emerald-300">{cumulativeRevenueEth} ETH</strong>{" "}
              {isDe ? "Gesamtumsatz" : "Total Volume"}
            </span>
          </div>
        </div>

        {/* Two-Column Hero Grid: Live Tree + 1-Click Mint Box & Countdown */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <LiveTreeCanvas
              mintedCount={liveTotalSupply}
              ownedTokenIds={ownedIds}
              highlightTokenId={highlightTokenId}
            />
          </div>

          <div className="flex flex-col gap-5 lg:col-span-5">
            <MintBox
              mintedCount={liveTotalSupply}
              currentPriceWei={livePriceWei}
              onMintSuccess={handleMintSuccess}
            />
            <CountdownTimer revealTimestamp={revealTimestamp} isRevealed={isRevealed} />
          </div>
        </div>
      </main>

      {/* Exclusive 2-for-1 Bonus Airdrops (Neon-Nikolaus & Golden Cyber-Angel) */}
      <BonusShowcase mintedCount={liveTotalSupply} />

      {/* Branded Sponsor Ornaments (6 Partner Slots on the Live Tree) */}
      <SponsorOrnaments />

      {/* Owner-Only Withdraw & Reveal Panel (invisible to normal visitors) */}
      <OwnerPanel isRevealed={isRevealed} onActionSuccess={() => refetch()} />

      {/* Live Mint Feed & Top Collectors Leaderboard */}
      <CommunityPulse mintedCount={liveTotalSupply} refreshKey={refreshKey} />

      {/* Connected Wallet Piece Gallery */}
      <MyPiecesGallery onOwnedIdsLoaded={setOwnedIds} refreshKey={refreshKey} />

      {/* Transparent 3-Point FAQ */}
      <FaqSection />

      {/* Compact Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-slate-400 sm:px-6">
          <span>🎄 XmasTreePuzzle (XMAS26) · 500 ERC-721 Collectibles on Base</span>
          {IS_CONTRACT_CONFIGURED && (
            <a
              href={`${EXPLORER_BASE_URL}/address/${CONTRACT_ADDRESS}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-cyan-300 hover:underline"
            >
              Contract: {CONTRACT_ADDRESS.slice(0, 6)}…{CONTRACT_ADDRESS.slice(-4)} ↗
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}
