"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatEther, parseEther } from "viem";
import { useReadContracts } from "wagmi";
import { BonusShowcase } from "@/components/BonusShowcase";
import { CommunityPulse } from "@/components/CommunityPulse";
import { CountdownTimer } from "@/components/CountdownTimer";
import { FaqSection } from "@/components/FaqSection";
import { GiftPieceCard } from "@/components/GiftPieceCard";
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
import { buildFallbackTreeStats, type LiveTreeStats } from "@/lib/liveStats";

interface TreeExperienceProps {
  initialStats?: LiveTreeStats;
}

export function TreeExperience({ initialStats }: TreeExperienceProps) {
  const { lang, t, numberLocale } = useLang();
  const potBadgeLabel =
    lang === "de"
      ? "50 % Jackpot:"
      : lang === "ja"
      ? "50% 賞金プール:"
      : lang === "ko"
      ? "50% 상금풀:"
      : lang === "zh"
      ? "50% 奖池:"
      : "50% Eve Pot:";
  const [ownedIds, setOwnedIds] = useState<number[]>([]);
  const [highlightTokenId, setHighlightTokenId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [mintBoxVisible, setMintBoxVisible] = useState(true);
  const [views, setViews] = useState<{ total_views: number; unique_visitors: number; today_views: number } | null>(null);
  const [serverStats, setServerStats] = useState<LiveTreeStats>(
    () => initialStats ?? buildFallbackTreeStats()
  );
  const countedRef = useRef(false);
  const mintSectionRef = useRef<HTMLDivElement | null>(null);

  const fetchServerStats = useCallback(() => {
    fetch("/api/tree-stats", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: LiveTreeStats | null) => {
        if (d && typeof d.minted === "number" && typeof d.priceWei === "string") {
          setServerStats(d);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!countedRef.current) {
      countedRef.current = true;
      fetch("/api/views", { method: "POST" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d && typeof d.total_views === "number") setViews(d);
        })
        .catch(() => {});
    }
    fetchServerStats();
    const timer = setInterval(fetchServerStats, 15_000);
    return () => clearInterval(timer);
  }, [fetchServerStats]);

  useEffect(() => {
    const el = mintSectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setMintBoxVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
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
      : serverStats.minted;

  const livePriceWei =
    IS_CONTRACT_CONFIGURED && contractReads?.[1]?.status === "success"
      ? (contractReads[1].result as bigint)
      : BigInt(
          serverStats.priceWei ||
            parseEther((BASE_PRICE_ETH + liveTotalSupply * PRICE_STEP_ETH).toFixed(5)).toString()
        );

  const isRevealed =
    IS_CONTRACT_CONFIGURED && contractReads?.[2]?.status === "success"
      ? Boolean(contractReads[2].result)
      : serverStats.isRevealed;

  const revealTimestamp =
    IS_CONTRACT_CONFIGURED && contractReads?.[3]?.status === "success"
      ? Number(contractReads[3].result as bigint)
      : serverStats.revealTimestamp || REVEAL_TIMESTAMP;

  // Exact cumulative revenue from one-way linear pricing: sum_{i=0}^{N-1}(BASE + i*STEP)
  const cumulativeRevenueNum =
    liveTotalSupply * BASE_PRICE_ETH +
    ((liveTotalSupply * Math.max(0, liveTotalSupply - 1)) / 2) * PRICE_STEP_ETH;
  const cumulativeRevenueEth = cumulativeRevenueNum.toFixed(5);
  const rafflePotEth = (cumulativeRevenueNum * 0.5).toFixed(5);
  const livePriceEthNum = Number(formatEther(livePriceWei));
  const quickFiatLabel =
    lang === "de"
      ? `~${(livePriceEthNum * 1385).toFixed(2).replace(".", ",")} €`
      : `~$${(livePriceEthNum * 1465).toFixed(2)}`;
  const nextPieceNum = Math.min(500, liveTotalSupply + 1);

  const handleMintSuccess = useCallback(
    (mintedId: number | null) => {
      if (mintedId) setHighlightTokenId(mintedId);
      setRefreshKey((k) => k + 1);
      refetch();
      fetchServerStats();
    },
    [refetch, fetchServerStats]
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
      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-10">
        <div className="mb-5 text-center sm:mb-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-cyan-300">
            ✨ Interactive On-Chain Event on {TARGET_CHAIN.name}
          </span>
          <h1 className="mt-4 bg-gradient-to-r from-white via-cyan-200 to-emerald-300 bg-clip-text text-3xl font-black tracking-tight text-transparent sm:text-5xl">
            The Growing Christmas Tree
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {t.heroDescBefore}
            <strong className="text-amber-300">#500</strong>
            {t.heroDescAfter}
          </p>

          {/* Live Telemetry & Visitor Counter Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-slate-900/80 px-3.5 py-1.5 font-mono text-slate-200">
              👁️{" "}
              <strong className="text-cyan-300">
                {views ? views.total_views.toLocaleString(numberLocale) : "…"}
              </strong>{" "}
              {t.views}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-slate-900/80 px-3.5 py-1.5 font-mono text-slate-200">
              👥{" "}
              <strong className="text-purple-300">
                {views ? views.unique_visitors.toLocaleString(numberLocale) : "…"}
              </strong>{" "}
              {t.visitors}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-slate-900/80 px-3.5 py-1.5 font-mono text-slate-200">
              💰 <strong className="text-emerald-300">{cumulativeRevenueEth} ETH</strong>{" "}
              {t.totalVolume}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-3.5 py-1.5 font-mono text-amber-100">
              🏆{" "}
              <strong className="text-amber-300">
                {potBadgeLabel} {rafflePotEth} ETH
              </strong>{" "}
              <span className="text-amber-200/80">(Max 3.24 ETH)</span>
            </span>
          </div>
        </div>

        {/* Two-Column Hero Grid: Mobile shows 1-Click MintBox FIRST above the fold; Desktop shows Tree left + MintBox right */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-7">
            <LiveTreeCanvas
              mintedCount={liveTotalSupply}
              ownedTokenIds={ownedIds}
              highlightTokenId={highlightTokenId}
            />
          </div>

          <div
            id="mint-box"
            ref={mintSectionRef}
            className="order-1 flex scroll-mt-20 flex-col gap-4 lg:order-2 lg:col-span-5 lg:gap-5"
          >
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

      {/* Gift a Piece to a Friend (1-Click ERC-721 Transfer + Gift Card Message) */}
      <GiftPieceCard
        ownedTokenIds={ownedIds}
        onGiftSuccess={() => {
          setRefreshKey((k) => k + 1);
          refetch();
        }}
      />

      {/* Connected Wallet Piece Gallery */}
      <MyPiecesGallery onOwnedIdsLoaded={setOwnedIds} refreshKey={refreshKey} />

      {/* Transparent 3-Point FAQ */}
      <FaqSection />

      {/* Compact Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 py-6 pb-20 lg:pb-6">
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

      {/* Compact Single-Row Mobile Quick-Mint Bar (< 12% viewport height, hidden while MintBox is on screen) */}
      {liveTotalSupply < 500 && (
        <div
          aria-hidden={mintBoxVisible}
          className={`fixed inset-x-0 bottom-0 z-40 border-t border-emerald-400/30 bg-slate-950/95 px-3.5 py-2.5 backdrop-blur transition-transform duration-200 lg:hidden ${
            mintBoxVisible
              ? "pointer-events-none translate-y-full"
              : "translate-y-0"
          }`}
        >
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-mono text-xs font-bold text-white">
                #{nextPieceNum} · {livePriceEthNum.toFixed(5)} ETH{" "}
                <span className="text-emerald-300">({quickFiatLabel})</span>
              </p>
              <p className="truncate text-[11px] text-amber-300">
                {liveTotalSupply < 13
                  ? lang === "de"
                    ? "🎅 Gratis 2-für-1 Nikolaus + 50% Jackpot"
                    : "🎅 FREE 2-for-1 Santa NFT + 50% Draw"
                  : lang === "de"
                  ? "🏆 50% Heiligabend-Jackpot aktiv"
                  : "🏆 50% Christmas Eve Draw active"}
              </p>
            </div>
            <button
              type="button"
              tabIndex={mintBoxVisible ? -1 : 0}
              onClick={() =>
                mintSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="shrink-0 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 text-xs font-black text-slate-950 shadow-neon-green active:scale-95"
            >
              ⚡ Mint #{nextPieceNum}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
