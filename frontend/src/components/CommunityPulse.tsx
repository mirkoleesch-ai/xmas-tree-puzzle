"use client";

import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import {
  BASE_PRICE_ETH,
  CONTRACT_ADDRESS,
  EXPLORER_BASE_URL,
  IS_CONTRACT_CONFIGURED,
  OPENSEA_ASSET_BASE_URL,
  PRICE_STEP_ETH,
  TARGET_CHAIN,
  XMAS_TREE_ABI,
} from "@/lib/contract";
import { useLang } from "@/lib/i18n";
import { getPieceTraits } from "@/lib/treeData";

interface CommunityPulseProps {
  mintedCount: number;
  refreshKey?: number;
}

function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function CommunityPulse({ mintedCount, refreshKey = 0 }: CommunityPulseProps) {
  const { isDe } = useLang();
  const safeMinted = Math.max(0, Math.min(500, mintedCount));

  // Query ownerOf(1..safeMinted) via Multicall3 (works reliably on every Base RPC without eth_getLogs block limits!)
  const ownerCalls = useMemo(() => {
    if (!IS_CONTRACT_CONFIGURED || safeMinted === 0) return [];
    return Array.from({ length: safeMinted }, (_, idx) => ({
      address: CONTRACT_ADDRESS,
      abi: XMAS_TREE_ABI,
      functionName: "ownerOf" as const,
      args: [BigInt(idx + 1)] as const,
      chainId: TARGET_CHAIN.id,
    }));
  }, [safeMinted]);

  const { data: ownerResults, isLoading } = useReadContracts({
    contracts: ownerCalls,
    scopeKey: `pulse-${refreshKey}-${safeMinted}`,
    query: {
      enabled: ownerCalls.length > 0,
      refetchInterval: 15_000,
    },
  });

  const { recentMints, leaderboard, uniqueHolders } = useMemo(() => {
    if (!IS_CONTRACT_CONFIGURED) {
      // Demo preview data when contract is not yet configured
      const demo = [42, 41, 40, 39, 38, 37].map((id, i) => ({
        tokenId: id,
        owner: `0x${(1000 + i * 1111).toString(16).padEnd(40, "a")}`,
        priceEth: (BASE_PRICE_ETH + (id - 1) * PRICE_STEP_ETH).toFixed(5),
      }));
      return {
        recentMints: demo,
        leaderboard: [
          { owner: demo[0].owner, count: 8 },
          { owner: demo[1].owner, count: 5 },
          { owner: demo[2].owner, count: 4 },
          { owner: demo[3].owner, count: 3 },
          { owner: demo[4].owner, count: 2 },
        ],
        uniqueHolders: 19,
      };
    }

    if (!ownerResults || ownerResults.length === 0) {
      return { recentMints: [], leaderboard: [], uniqueHolders: 0 };
    }

    const entries: { tokenId: number; owner: string; priceEth: string }[] = [];
    const counts = new Map<string, number>();

    ownerResults.forEach((res, idx) => {
      if (res.status === "success" && typeof res.result === "string") {
        const tokenId = idx + 1;
        const owner = res.result;
        entries.push({
          tokenId,
          owner,
          priceEth: (BASE_PRICE_ETH + (tokenId - 1) * PRICE_STEP_ETH).toFixed(5),
        });
        counts.set(owner, (counts.get(owner) || 0) + 1);
      }
    });

    const latest = [...entries].reverse().slice(0, 6);
    const ranked = Array.from(counts.entries())
      .map(([owner, count]) => ({ owner, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      recentMints: latest,
      leaderboard: ranked,
      uniqueHolders: counts.size,
    };
  }, [ownerResults]);

  const medals = ["🥇", "🥈", "🥉", "4️⃣", "5️⃣"];

  return (
    <section className="mx-auto mt-12 max-w-6xl px-4 sm:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Live Mint Feed */}
        <div className="rounded-3xl border border-cyan-500/20 bg-slate-950/75 p-5 backdrop-blur lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {isDe ? "⚡ Zuletzt gemintet" : "⚡ Recent Mints"}
              </h2>
              <p className="text-xs text-slate-400">
                {isDe
                  ? "Live On-Chain-Aktivität · Jedes neue Teil erhöht den Preis um +0.00005 ETH"
                  : "Live on-chain activity · Every new mint raises the price by +0.00005 ETH"}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Live
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 animate-pulse rounded-xl bg-slate-900/70" />
              ))}
            </div>
          ) : recentMints.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              {isDe
                ? "Noch keine Mints — sichere dir jetzt Teil #1 zum Startpreis von 0.00050 ETH!"
                : "No mints yet — claim Piece #1 at the 0.00050 ETH starting price!"}
            </p>
          ) : (
            <div className="space-y-2">
              {recentMints.map((m) => {
                const t = getPieceTraits(m.tokenId);
                return (
                  <div
                    key={m.tokenId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-xs transition hover:border-cyan-500/40"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor: t.palette.primary,
                          boxShadow: `0 0 8px ${t.palette.primary}`,
                        }}
                      />
                      <a
                        href={`${OPENSEA_ASSET_BASE_URL}/${CONTRACT_ADDRESS}/${m.tokenId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-bold text-white hover:text-cyan-300"
                      >
                        #{m.tokenId}
                      </a>
                      <span className="hidden truncate text-slate-300 sm:inline">
                        {isDe ? t.shape.labelDe : t.shape.name} · {t.palette.name}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          t.rarity === "Legendary"
                            ? "bg-amber-500/20 text-amber-300"
                            : t.rarity === "Rare"
                            ? "bg-purple-500/20 text-purple-300"
                            : "bg-cyan-500/15 text-cyan-300"
                        }`}
                      >
                        {t.rarity}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <a
                        href={`${EXPLORER_BASE_URL}/address/${m.owner}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-slate-400 hover:text-cyan-300"
                      >
                        {shortAddr(m.owner)}
                      </a>
                      <span className="font-mono font-bold text-emerald-300">{m.priceEth} ETH</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Top Baum-Erleuchter Leaderboard */}
        <div className="rounded-3xl border border-amber-400/20 bg-slate-950/75 p-5 backdrop-blur lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {isDe ? "🏆 Top Baum-Erleuchter" : "🏆 Top Tree Collectors"}
              </h2>
              <p className="text-xs text-slate-400">
                {isDe
                  ? `${uniqueHolders} Sammler-Wallets erleuchten den Baum`
                  : `${uniqueHolders} collector wallet${uniqueHolders === 1 ? "" : "s"} lighting up the tree`}
              </p>
            </div>
            <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
              Top 5
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 animate-pulse rounded-xl bg-slate-900/70" />
              ))}
            </div>
          ) : leaderboard.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              {isDe ? "Hol dir Platz 🥇 auf dem Leaderboard!" : "Claim the 🥇 #1 spot on the leaderboard!"}
            </p>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((row, idx) => (
                <a
                  key={row.owner}
                  href={`${EXPLORER_BASE_URL}/address/${row.owner}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-xs transition hover:border-amber-400/45"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">{medals[idx] || "•"}</span>
                    <span className="font-mono font-semibold text-slate-200">
                      {shortAddr(row.owner)}
                    </span>
                  </div>
                  <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 font-mono font-bold text-amber-300">
                    {row.count}{" "}
                    {isDe ? (row.count === 1 ? "Teil" : "Teile") : row.count === 1 ? "Piece" : "Pieces"}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
