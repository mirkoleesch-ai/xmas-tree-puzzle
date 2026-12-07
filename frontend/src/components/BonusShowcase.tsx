"use client";

import { EXPLORER_BASE_URL } from "@/lib/contract";
import { useLang } from "@/lib/i18n";

const BONUS_CONTRACT_ADDRESS = "0x629A6F458BB83119961a47b0a1A454fEe81F577b";

interface BonusShowcaseProps {
  mintedCount: number;
}

export function BonusShowcase({ mintedCount }: BonusShowcaseProps) {
  const { isDe } = useLang();
  const nikolausClaimed = Math.max(0, Math.min(10, mintedCount - 3));
  const nikolausRemaining = Math.max(0, 10 - nikolausClaimed);
  const nikolausActive = mintedCount < 13;

  const angelClaimed = Math.max(0, Math.min(10, mintedCount - 490));
  const angelRemaining = Math.max(0, 10 - angelClaimed);
  const angelLiveNow = mintedCount >= 490 && mintedCount < 500;

  return (
    <section className="mx-auto mt-12 max-w-6xl px-4 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-amber-300">
            {isDe
              ? "🎁 Exklusive 2-für-1 Sammel-Airdrops · Limitiert auf je 10 Stück"
              : "🎁 Exclusive 2-for-1 Collector Airdrops · Strictly Limited to 10 Each"}
          </span>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
            {isDe
              ? "Bonus-NFTs für Frühstarter & Baum-Vollender"
              : "Free Bonus NFTs for Early Minters & Tree Finishers"}
          </h2>
        </div>
        <a
          href={`${EXPLORER_BASE_URL}/address/${BONUS_CONTRACT_ADDRESS}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs text-cyan-300 hover:underline"
        >
          {isDe ? "Bonus-Contract" : "Bonus Contract"} (XMAS26B): 0x629A…577b ↗
        </a>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Card 1: Cyber Neon-Santa (#4..#13) */}
        <div
          className={`flex flex-col gap-4 rounded-3xl border p-5 backdrop-blur sm:flex-row sm:items-center ${
            nikolausActive
              ? "border-rose-400/45 bg-gradient-to-br from-rose-500/15 via-slate-950/90 to-cyan-500/10 shadow-[0_0_30px_rgba(244,63,94,0.18)]"
              : "border-slate-800 bg-slate-950/70 opacity-85"
          }`}
        >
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
                  Die nächsten <strong>10 Käufer (Teile #4 bis #13)</strong> erhalten zusätzlich ein
                  streng limitiertes, nummeriertes <strong>Cyber Neon-Nikolaus</strong> Sammel-NFT
                  gratis automatisch per Airdrop direkt in ihre Base-Wallet!
                </>
              ) : (
                <>
                  The next <strong>10 minters (Pieces #4 to #13)</strong> automatically receive a
                  strictly limited, numbered <strong>Cyber Neon-Santa</strong> collectible NFT
                  airdropped straight to their Base wallet for FREE!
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

        {/* Card 2: Golden Cyber-Angel (#491..#500) */}
        <div
          className={`flex flex-col gap-4 rounded-3xl border p-5 backdrop-blur sm:flex-row sm:items-center ${
            angelLiveNow
              ? "border-amber-400/60 bg-gradient-to-br from-amber-500/20 via-slate-950/90 to-emerald-500/10 shadow-neon-gold"
              : "border-amber-400/25 bg-gradient-to-br from-amber-500/10 via-slate-950/85 to-slate-950"
          }`}
        >
          <img
            src="/bonus/images/20.png"
            alt="Golden Cyber-Angel Finale Trophy NFT"
            className="h-32 w-32 shrink-0 self-center rounded-2xl border border-amber-400/50 object-cover shadow-lg sm:h-36 sm:w-36"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-amber-200">
                {angelLiveNow
                  ? isDe
                    ? "🔥 FINALE LIVE!"
                    : "🔥 FINALE LIVE!"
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
                  zusätzlich die streng limitierte <strong>Golden Cyber-Angel</strong> Trophäe
                  gratis per Airdrop frei — inklusive der legendären Baumspitze{" "}
                  <strong>#500</strong>!
                </>
              ) : (
                <>
                  The final <strong>10 tree finishers (Pieces #491 to #500)</strong> automatically
                  unlock the limited <strong>Golden Cyber-Angel</strong> trophy NFT airdropped for
                  FREE — including the legendary Golden Star <strong>#500</strong>!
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
      </div>
    </section>
  );
}
