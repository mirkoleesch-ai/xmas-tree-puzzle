"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useState } from "react";
import { parseEther } from "viem";
import {
  useAccount,
  useChainId,
  useSendTransaction,
  useSwitchChain,
  useWaitForTransactionReceipt,
} from "wagmi";
import { EXPLORER_BASE_URL, TARGET_CHAIN } from "@/lib/contract";
import { useLang } from "@/lib/i18n";
import {
  SPONSOR_RECEIVER_WALLET,
  SPONSOR_SLOTS,
  SPONSOR_X_HANDLE,
  type SponsorSlot,
} from "@/lib/sponsors";

export function SponsorOrnaments() {
  const { isDe } = useLang();
  const { isConnected } = useAccount();
  const activeChainId = useChainId();
  const { openConnectModal } = useConnectModal();
  const { switchChain, isPending: isSwitching } = useSwitchChain();

  const [selectedSlot, setSelectedSlot] = useState<SponsorSlot | null>(null);
  const [projectName, setProjectName] = useState("");
  const [projectUrl, setProjectUrl] = useState("");

  const {
    data: txHash,
    error: sendError,
    isPending: isSigning,
    sendTransaction,
    reset: resetSend,
  } = useSendTransaction();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: TARGET_CHAIN.id,
  });

  const availableCount = SPONSOR_SLOTS.filter((s) => s.status === "available").length;
  const isWrongNetwork = isConnected && activeChainId !== TARGET_CHAIN.id;

  function handleSelectSlot(slot: SponsorSlot) {
    setSelectedSlot(slot);
    resetSend();
  }

  function handleReserveOnChain() {
    if (!selectedSlot) return;
    if (!isConnected) {
      openConnectModal?.();
      return;
    }
    if (isWrongNetwork) {
      switchChain({ chainId: TARGET_CHAIN.id });
      return;
    }
    resetSend();
    sendTransaction({
      to: SPONSOR_RECEIVER_WALLET,
      value: parseEther(selectedSlot.priceEth),
      chainId: TARGET_CHAIN.id,
    });
  }

  const inquiryText = selectedSlot
    ? `@${SPONSOR_X_HANDLE} Hey! I'd like to book Branded Sponsor Ornament Slot #${selectedSlot.slotId} (${selectedSlot.priceEth} ETH) on the XMAS26 Base Tree!${
        projectName ? ` Project: ${projectName}` : ""
      }${projectUrl ? ` · ${projectUrl}` : ""}${
        txHash ? ` · On-chain TX: ${EXPLORER_BASE_URL}/tx/${txHash}` : ""
      }`
    : "";

  const xInquiryUrl = `https://x.com/intent/post?text=${encodeURIComponent(inquiryText)}`;

  return (
    <section id="sponsors" className="mx-auto mt-14 max-w-6xl px-4 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-amber-300">
            {isDe
              ? "🌟 Branded Sponsoren-Kugeln · Für Web3-Projekte & Communities"
              : "🌟 Branded Sponsor Ornaments · For Web3 Projects & Base Communities"}
          </span>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
            {isDe
              ? "Leuchte mit deinem Projekt-Logo auf dem Live-Baum"
              : "Feature Your Project Brand on the Live Christmas Tree"}
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-slate-400 sm:text-sm">
            {isDe
              ? "Nur 6 exklusive Sponsoren-Kugeln für das gesamte Event: Dein Logo, Kurztext & Link leuchten dauerhaft auf xmas.baseguard402.xyz sowie in unseren täglichen Discord-Updates."
              : "Strictly 6 exclusive partner ornament slots for the entire event: Your logo, tagline & clickable link stay featured live on xmas.baseguard402.xyz and inside our daily Discord Advent updates."}
          </p>
        </div>
        <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 font-mono text-xs font-bold text-amber-200">
          {availableCount} / {SPONSOR_SLOTS.length} {isDe ? "Slots frei · 0.05 ETH" : "Slots Open · 0.05 ETH"}
        </span>
      </div>

      {/* 6 Branded Ornament Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SPONSOR_SLOTS.map((slot) =>
          slot.status === "booked" ? (
            <a
              key={slot.slotId}
              href={slot.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-cyan-400/45 bg-gradient-to-br from-cyan-500/15 via-slate-950/90 to-emerald-500/10 p-4 shadow-[0_0_24px_rgba(0,245,255,0.14)] transition hover:-translate-y-0.5 hover:border-cyan-300"
            >
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 text-2xl shadow-lg"
                style={{
                  borderColor: slot.accentColor || "#00F5FF",
                  background: "radial-gradient(circle at 35% 30%, rgba(0,245,255,0.35), rgba(4,7,18,0.95))",
                }}
              >
                {slot.badgeEmoji || "🌟"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    {isDe ? `Founding Sponsor · Kugel #${slot.slotId}` : `Founding Sponsor · Ornament #${slot.slotId}`}
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                    LIVE
                  </span>
                </div>
                <p className="mt-0.5 truncate text-base font-black text-white group-hover:text-cyan-200">
                  {slot.name}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-300">
                  {isDe ? slot.taglineDe : slot.taglineEn}
                </p>
              </div>
            </a>
          ) : (
            <div
              key={slot.slotId}
              className={`flex items-center gap-4 rounded-2xl border p-4 transition ${
                selectedSlot?.slotId === slot.slotId
                  ? "border-amber-400/70 bg-amber-500/15 shadow-neon-gold"
                  : "border-dashed border-amber-400/30 bg-slate-950/70 hover:border-amber-400/60"
              }`}
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-dashed border-amber-400/50 bg-amber-500/10 text-xl text-amber-300">
                ✨
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    {isDe ? `Sponsoren-Kugel #${slot.slotId}` : `Sponsor Ornament #${slot.slotId}`}
                  </span>
                  <span className="font-mono text-[11px] font-extrabold text-white">
                    {slot.priceEth} ETH
                  </span>
                </div>
                <p className="mt-0.5 text-sm font-bold text-slate-200">
                  {isDe ? "Dein Logo & Link hier" : "Your Logo & Link Here"}
                </p>
                <p className="text-[11px] text-slate-400">{slot.priceEurHint}</p>
                <button
                  type="button"
                  onClick={() => handleSelectSlot(slot)}
                  className="mt-2 inline-flex items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                >
                  {isDe ? `✨ Kugel #${slot.slotId} buchen` : `✨ Book Slot #${slot.slotId}`}
                </button>
              </div>
            </div>
          )
        )}
      </div>

      {/* Interactive Sponsor Booking Panel */}
      {selectedSlot && (
        <div className="mt-5 rounded-3xl border border-amber-400/45 bg-gradient-to-br from-amber-500/10 via-slate-950/95 to-cyan-500/10 p-5 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-black text-white">
                {isDe
                  ? `🌟 Sponsoren-Kugel #${selectedSlot.slotId} reservieren (${selectedSlot.priceEth} ETH · ${selectedSlot.priceEurHint})`
                  : `🌟 Reserve Sponsor Ornament #${selectedSlot.slotId} (${selectedSlot.priceEth} ETH · ${selectedSlot.priceEurHint})`}
              </h3>
              <p className="mt-0.5 text-xs text-slate-300">
                {isDe
                  ? "Direkt on-chain auf Base reservieren (100 % an die verifizierte Owner-Wallet) oder vorab kurz auf X anfragen."
                  : "Reserve directly on-chain on Base (sent to verified Owner wallet) or message us on X first."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedSlot(null)}
              className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder={isDe ? "Projekt- / Community-Name (z. B. BaseBuilders)" : "Project / Community Name (e.g. BaseBuilders)"}
              className="rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <input
              type="url"
              value={projectUrl}
              onChange={(e) => setProjectUrl(e.target.value)}
              placeholder={isDe ? "Website oder X-Link (https://...)" : "Website or X URL (https://...)"}
              className="rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleReserveOnChain}
              disabled={isSigning || isConfirming || isSwitching}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-300 px-4 py-2.5 text-xs font-black text-slate-950 shadow-neon-gold transition hover:brightness-110 disabled:opacity-60"
            >
              {isSigning
                ? isDe
                  ? "In Wallet bestätigen…"
                  : "Confirm in Wallet…"
                : isConfirming
                ? isDe
                  ? "Wird auf Base bestätigt…"
                  : "Confirming on Base…"
                : isWrongNetwork
                ? isDe
                  ? `Auf ${TARGET_CHAIN.name} wechseln`
                  : `Switch to ${TARGET_CHAIN.name}`
                : !isConnected
                ? isDe
                  ? `🔗 Wallet verbinden & ${selectedSlot.priceEth} ETH reservieren`
                  : `🔗 Connect Wallet & Reserve (${selectedSlot.priceEth} ETH)`
                : isDe
                ? `⚡ Jetzt on-chain buchen (${selectedSlot.priceEth} ETH)`
                : `⚡ Reserve On-Chain Now (${selectedSlot.priceEth} ETH)`}
            </button>

            <a
              href={xInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-100 transition hover:border-cyan-400/60"
            >
              {isDe ? "𝕏 Kurz auf X anfragen" : "𝕏 Inquire / Send Logo on X"}
            </a>
          </div>

          {sendError && (
            <p className="mt-3 text-xs text-rose-300">
              ❌ {sendError.message.slice(0, 140)}
            </p>
          )}

          {isConfirmed && txHash && (
            <div className="mt-3 rounded-xl border border-emerald-400/45 bg-emerald-500/15 p-3 text-xs text-emerald-200">
              ✅{" "}
              {isDe
                ? `Zahlung bestätigt! Klicke jetzt auf „Kurz auf X anfragen“, um uns dein Logo & den TX-Hash zu schicken — wir schalten Kugel #${selectedSlot.slotId} sofort frei.`
                : `Payment confirmed on Base! Click "Inquire / Send Logo on X" above to share your logo & TX hash — we'll activate Ornament #${selectedSlot.slotId} right away.`}{" "}
              <a
                href={`${EXPLORER_BASE_URL}/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono underline"
              >
                BaseScan ↗
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
