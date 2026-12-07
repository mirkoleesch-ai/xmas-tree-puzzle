"use client";

import { useEffect, useState } from "react";
import { REVEAL_TIMESTAMP } from "@/lib/contract";
import { useLang } from "@/lib/i18n";

interface CountdownTimerProps {
  revealTimestamp?: number;
  isRevealed?: boolean;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function calcTimeLeft(targetSec: number): TimeLeft {
  const diff = targetSec * 1000 - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, expired: false };
}

export function CountdownTimer({
  revealTimestamp = REVEAL_TIMESTAMP,
  isRevealed = false,
}: CountdownTimerProps) {
  const { isDe } = useLang();
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    setTimeLeft(calcTimeLeft(revealTimestamp));
    const interval = setInterval(() => {
      setTimeLeft(calcTimeLeft(revealTimestamp));
    }, 1000);
    return () => clearInterval(interval);
  }, [revealTimestamp]);

  const revealedNow = isRevealed || Boolean(timeLeft?.expired);

  if (revealedNow) {
    return (
      <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-center shadow-neon-gold">
        <p className="text-sm font-bold tracking-wide text-amber-300">
          {isDe
            ? "🎁 HEILIGABEND-REVEAL AKTIV! Alle 500 Puzzleteile enthüllt ✨"
            : "🎁 CHRISTMAS EVE REVEAL LIVE! All 500 puzzle pieces revealed ✨"}
        </p>
      </div>
    );
  }

  const cells = [
    { label: isDe ? "Tage" : "Days", val: timeLeft ? String(timeLeft.days).padStart(2, "0") : "--" },
    { label: isDe ? "Std" : "Hrs", val: timeLeft ? String(timeLeft.hours).padStart(2, "0") : "--" },
    { label: "Min", val: timeLeft ? String(timeLeft.minutes).padStart(2, "0") : "--" },
    { label: isDe ? "Sek" : "Sec", val: timeLeft ? String(timeLeft.seconds).padStart(2, "0") : "--" },
  ];

  return (
    <div className="rounded-2xl border border-cyan-500/20 bg-slate-950/70 p-4 backdrop-blur">
      <div className="mb-2.5 flex items-center justify-between text-xs">
        <span className="font-semibold uppercase tracking-wider text-cyan-300">
          {isDe ? "🎁 Reveal-Countdown" : "🎁 Reveal Countdown"}
        </span>
        <span className="font-mono text-slate-400">
          {isDe ? "24. Dez 2026 · 18:00 UTC" : "Dec 24, 2026 · 18:00 UTC"}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {cells.map((c) => (
          <div
            key={c.label}
            className="flex flex-col items-center rounded-xl border border-slate-800 bg-slate-900/80 py-2"
          >
            <span className="font-mono text-xl font-extrabold text-white sm:text-2xl">
              {c.val}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
              {c.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
