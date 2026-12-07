"use client";

import { useMemo } from "react";
import { useReadContracts } from "wagmi";
import {
  EXPLORER_BASE_URL,
  IS_CONTRACT_CONFIGURED,
  OPENSEA_ASSET_BASE_URL,
  TARGET_CHAIN,
} from "@/lib/contract";
import { useLang } from "@/lib/i18n";

const BONUS_CONTRACT_ADDRESS =
  "0x629A6F458BB83119961a47b0a1A454fEe81F577b" as const;

const BONUS_ABI = [
  {
    type: "function",
    name: "ownerOf",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "address" }],
  },
] as const;

interface BonusShowcaseProps {
  mintedCount: number;
}

function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function BonusShowcase({ mintedCount }: BonusShowcaseProps) {
  const { isDe } = useLang();

  // Read live on-chain ownerOf(1..20) on XmasTreeBonus via Multicall3 (allowFailure handles unminted slots cleanly)
  const bonusCalls = useMemo(() => {
    if (!IS_CONTRACT_CONFIGURED) return [];
    return Array.from({ length: 20 }, (_, i) => ({
      address: BONUS_CONTRACT_ADDRESS,
      abi: BONUS_ABI,
      functionName: "ownerOf" as const,
      args: [BigInt(i + 1)] as const,
      chainId: TARGET_CHAIN.id,
    }));
  }, []);

  const { data: bonusOwnersRaw } = useReadContracts({
    contracts: bonusCalls,
    allowFailure: true,
    query: {
      enabled: bonusCalls.length > 0,
      refetchInterval: 15_000,
    },
  });

  const { santaSlots, angelSlots, santaDeliveredCount, angelDeliveredCount } = useMemo(() => {
    const owners: (string | null)[] = Array.from({ length: 20 }, (_, i) => {
      const r = bonusOwnersRaw?.[i];
      if (r && r.status === "success" && typeof r.result === "string") {
        return r.result;
      }
      return null;
    });

    const sSlots = owners.slice(0, 10).map((owner, idx) => ({
      bonusId: idx + 1,
      edition: idx + 1,
      treePieceId: idx + 4,
      owner,
    }));

    const aSlots = owners.slice(10, 20).map((owner, idx) => ({
      bonusId: idx + 11,
      edition: idx + 1,
      treePieceId: idx + 491,
      owner,
    }));

    return {
      santaSlots: sSlots,
      angelSlots: aSlots,
      santaDeliveredCount: sSlots.filter((s) => Boolean(s.owner)).length,
      angelDeliveredCount: aSlots.filter((s) => Boolean(s.owner)).length,
    };
  }, [bonusOwnersRaw]);

  const nikolausClaimed = Math.max(santaDeliveredCount, Math.max(0, Math.min(10, mintedCount - 3)));
  const nikolausRemaining = Math.max(0, 10 - nikolausClaimed);
  const nikolausActive = mintedCount < 13;

  const angelClaimed = Math.max(angelDeliveredCount, Math.max(0, Math.min(10, mintedCount - 490)));
  const angelRemaining = Math.max(0, 10 - angelClaimed);
  const angelLiveNow = mintedCount >= 490 && mintedCount < 500;

  return (
    <section className="mx-auto mt-12 max-w-6xl px-4 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-amber-300">
            {isDe
              ? "🎁 Exklusive 2-für-1 Sammel-Airdrops · Live On-Chain Ticker"
              : "🎁 Exclusive 2-for-1 Collector Airdrops · Live On-Chain Ticker"}
          </span>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
            {isDe
              ? "Bonus-NFTs für Frühstarter & Baum-Vollender"
              : "Free Bonus NFTs for Early Minters & Tree Finishers"}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            {isDe ? "Auto-Airdrop aktiv" : "Auto-Airdrop Live"}
          </span>
          <a
            href={`${EXPLORER_BASE_URL}/address/${BONUS_CONTRACT_ADDRESS}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs text-cyan-300 hover:underline"
          >
            XMAS26B: 0x629A…577b ↗
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Card 1: Cyber Neon-Santa (#4..#13) */}
        <div
          className={`flex flex-col gap-4 rounded-3xl border p-5 backdrop-blur ${
            nikolausActive
              ? "border-rose-400/45 bg-gradient-to-br from-rose-500/15 via-slate-950/90 to-cyan-500/10 shadow-[0_0_30px_rgba(244,63,94,0.18)]"
              : "border-slate-800 bg-slate-950/70 opacity-85"
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <img
              src="/bonus/images/1.png"
              alt="Cyber Neon-Santa Bonus NFT"
              className="h-32 w-32 shrink-0 self-center rounded-2xl border border-rose-400/50 object-cover shadow-lg sm:h-36 sm:w-36"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase ${
                    nikolausActive
                      ? "bg-rose-500/25 text-rose-200"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {nikolausActive
                    ? isDe
                      ? "🔥 JETZT AKTIV · 2-FÜR-1"
                      : "🔥 LIVE NOW · 2-FOR-1"
                    : isDe
                    ? "✅ ALLE 10 VERGEBEN"
                    : "✅ ALL 10 CLAIMED"}
                </span>
                <span className="font-mono text-xs font-bold text-amber-300">
                  {nikolausRemaining} / 10 {isDe ? "frei" : "left"}
                </span>
              </div>
              <h3 className="mt-2 text-lg font-black text-white">
                {isDe ? "🎅 Cyber Neon-Nikolaus (1/10)" : "🎅 Cyber Neon-Santa (1/10)"}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {isDe ? (
                  <>
                    Die nächsten <strong>10 Käufer (Teile #4 bis #13)</strong> erhalten zusätzlich
                    ein nummeriertes <strong>Cyber Neon-Nikolaus</strong> NFT gratis automatisch per
                    Airdrop direkt in ihre Base-Wallet!
                  </>
                ) : (
                  <>
                    The next <strong>10 minters (Pieces #4 to #13)</strong> automatically receive a
                    numbered <strong>Cyber Neon-Santa</strong> NFT airdropped straight to their Base
                    wallet for FREE!
                  </>
                )}
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-400 to-cyan-400 transition-all duration-500"
                  style={{ width: `${(nikolausClaimed / 10) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Live On-Chain Santa Airdrop Proof Ticker */}
          <div className="rounded-2xl border border-rose-400/20 bg-slate-950/75 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="font-mono font-bold uppercase tracking-wider text-rose-200">
                {isDe ? "📡 Live On-Chain Airdrop-Ticker" : "📡 Live On-Chain Delivery Ticker"}
              </span>
              <span className="font-mono text-emerald-300">
                ✓ {santaDeliveredCount} / 10 {isDe ? "zugestellt" : "delivered"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {santaSlots.map((slot) =>
                slot.owner ? (
                  <a
                    key={slot.bonusId}
                    href={`${OPENSEA_ASSET_BASE_URL}/${BONUS_CONTRACT_ADDRESS}/${slot.bonusId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${isDe ? "Zugestellt an" : "Delivered to"} ${slot.owner}`}
                    className="flex flex-col rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-2 py-1.5 text-[10px] transition hover:border-emerald-300"
                  >
                    <span className="font-mono font-extrabold text-emerald-300">
                      🎅 #{slot.edition} ✓
                    </span>
                    <span className="truncate font-mono text-[9px] text-emerald-100/90">
                      {shortAddr(slot.owner)}
                    </span>
                  </a>
                ) : (
                  <div
                    key={slot.bonusId}
                    className={`flex flex-col rounded-xl border px-2 py-1.5 text-[10px] ${
                      slot.treePieceId === mintedCount + 1
                        ? "border-rose-400/60 bg-rose-500/15 text-rose-100"
                        : "border-slate-800 bg-slate-900/60 text-slate-400"
                    }`}
                  >
                    <span className="font-mono font-bold">
                      #{slot.edition} · #{slot.treePieceId}
                    </span>
                    <span className="font-mono text-[9px] opacity-85">
                      {slot.treePieceId === mintedCount + 1
                        ? isDe
                          ? "🔥 Nächster!"
                          : "🔥 Next up!"
                        : isDe
                        ? "Frei"
                        : "Open"}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Card 2: Golden Cyber-Angel (#491..#500) */}
        <div
          className={`flex flex-col gap-4 rounded-3xl border p-5 backdrop-blur ${
            angelLiveNow
              ? "border-amber-400/60 bg-gradient-to-br from-amber-500/20 via-slate-950/90 to-emerald-500/10 shadow-neon-gold"
              : "border-amber-400/25 bg-gradient-to-br from-amber-500/10 via-slate-950/85 to-slate-950"
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <img
              src="/bonus/images/20.png"
              alt="Golden Cyber-Angel Finale Trophy NFT"
              className="h-32 w-32 shrink-0 self-center rounded-2xl border border-amber-400/50 object-cover shadow-lg sm:h-36 sm:w-36"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-amber-200">
                  {angelLiveNow
                    ? "🔥 FINALE LIVE!"
                    : mintedCount >= 500
                    ? isDe
                      ? "🏆 VOLLENDET"
                      : "🏆 COMPLETED"
                    : isDe
                    ? "👑 FINALE-TROPHÄE"
                    : "👑 FINALE TROPHY"}
                </span>
                <span className="font-mono text-xs font-bold text-amber-300">
                  {angelRemaining} / 10 {isDe ? "frei" : "left"}
                </span>
              </div>
              <h3 className="mt-2 text-lg font-black text-white">
                👑 Golden Cyber-Angel (1/10)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {isDe ? (
                  <>
                    Die letzten <strong>10 Baum-Vollender (Teile #491 bis #500)</strong> schalten
                    zusätzlich die limitierte <strong>Golden Cyber-Angel</strong> Trophäe gratis
                    automatisch per Airdrop frei — inkl. Baumspitze <strong>#500</strong>!
                  </>
                ) : (
                  <>
                    The final <strong>10 tree finishers (Pieces #491 to #500)</strong> automatically
                    unlock the limited <strong>Golden Cyber-Angel</strong> trophy airdropped for
                    FREE — including Golden Star <strong>#500</strong>!
                  </>
                )}
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-500"
                  style={{ width: `${(angelClaimed / 10) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Live On-Chain Golden Cyber-Angel Proof Ticker */}
          <div className="rounded-2xl border border-amber-400/20 bg-slate-950/75 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="font-mono font-bold uppercase tracking-wider text-amber-200">
                {isDe ? "📡 Live Finale-Trophäen Ticker" : "📡 Live Finale Trophy Ticker"}
              </span>
              <span className="font-mono text-amber-300">
                ✓ {angelDeliveredCount} / 10 {isDe ? "zugestellt" : "delivered"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {angelSlots.map((slot) =>
                slot.owner ? (
                  <a
                    key={slot.bonusId}
                    href={`${OPENSEA_ASSET_BASE_URL}/${BONUS_CONTRACT_ADDRESS}/${slot.bonusId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${isDe ? "Zugestellt an" : "Delivered to"} ${slot.owner}`}
                    className="flex flex-col rounded-xl border border-amber-400/55 bg-amber-500/15 px-2 py-1.5 text-[10px] transition hover:border-amber-300"
                  >
                    <span className="font-mono font-extrabold text-amber-300">
                      👑 #{slot.edition} ✓
                    </span>
                    <span className="truncate font-mono text-[9px] text-amber-100/90">
                      {shortAddr(slot.owner)}
                    </span>
                  </a>
                ) : (
                  <div
                    key={slot.bonusId}
                    className={`flex flex-col rounded-xl border px-2 py-1.5 text-[10px] ${
                      slot.treePieceId === 500
                        ? "border-amber-400/50 bg-amber-500/10 text-amber-200"
                        : "border-slate-800 bg-slate-900/60 text-slate-400"
                    }`}
                  >
                    <span className="font-mono font-bold">
                      #{slot.edition} · #{slot.treePieceId}
                    </span>
                    <span className="font-mono text-[9px] opacity-85">
                      {slot.treePieceId === 500
                        ? isDe
                          ? "⭐ Spitze"
                          : "⭐ Apex"
                        : isDe
                        ? "Frei"
                        : "Open"}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
