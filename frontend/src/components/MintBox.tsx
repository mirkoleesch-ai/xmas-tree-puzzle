"use client";

import { useConnectModal } from "@rainbow-me/rainbowkit";
import confetti from "canvas-confetti";
import { useEffect, useMemo, useRef, useState } from "react";
import { decodeEventLog, formatEther, parseEther } from "viem";
import {
  useAccount,
  useChainId,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import {
  CONTRACT_ADDRESS,
  EXPLORER_BASE_URL,
  IS_CONTRACT_CONFIGURED,
  MAX_SUPPLY,
  OPENSEA_ASSET_BASE_URL,
  PRICE_STEP_ETH,
  TARGET_CHAIN,
  XMAS_TREE_ABI,
  formatEthDisplay,
} from "@/lib/contract";
import { useLang } from "@/lib/i18n";
import { getPieceTraits } from "@/lib/treeData";

interface MintBoxProps {
  mintedCount: number;
  currentPriceWei: bigint;
  onMintSuccess: (mintedTokenId: number | null) => void;
}

function getFriendlyError(err: Error | null, isDe: boolean): string | null {
  if (!err) return null;
  const msg = err.message || String(err);
  if (/user rejected|user denied|rejected the request/i.test(msg)) {
    return isDe ? "Transaktion in der Wallet abgebrochen." : "Transaction rejected in wallet.";
  }
  if (/insufficient funds/i.test(msg)) {
    return isDe
      ? `Nicht genug ETH auf ${TARGET_CHAIN.name} für Mint-Preis + Gas.`
      : `Insufficient ETH on ${TARGET_CHAIN.name} for mint price + gas.`;
  }
  if (/MaxSupplyReached/i.test(msg)) {
    return isDe
      ? "Alle 500 Puzzleteile wurden bereits gemintet!"
      : "All 500 puzzle pieces have been minted!";
  }
  if (/InsufficientPayment/i.test(msg)) {
    return isDe
      ? "Der Preis ist gerade gestiegen — bitte klicke erneut auf Mint, um den aktuellen Preis zu laden."
      : "Price just stepped up — please click Mint again to load the latest live price.";
  }
  return msg.length > 160 ? `${msg.slice(0, 160)}…` : msg;
}

export function MintBox({ mintedCount, currentPriceWei, onMintSuccess }: MintBoxProps) {
  const { isDe } = useLang();
  const { isConnected } = useAccount();
  const activeChainId = useChainId();
  const { openConnectModal } = useConnectModal();
  const { switchChain, isPending: isSwitching } = useSwitchChain();

  const {
    data: txHash,
    error: writeError,
    isPending: isSigning,
    writeContract,
    reset: resetWrite,
  } = useWriteContract();

  const {
    data: receipt,
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: receiptError,
  } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: TARGET_CHAIN.id,
  });

  const [mintedTokenId, setMintedTokenId] = useState<number | null>(null);
  const [copiedDiscord, setCopiedDiscord] = useState(false);
  const [referrer, setReferrer] = useState<string>("");
  const celebratedTxRef = useRef<string | null>(null);

  // Capture ?ref=0x... and ?server=... from Discord/X invite links
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const refParam = (params.get("ref") || "").trim();
    const srvParam = (params.get("server") || "").trim();
    if (/^0x[a-fA-F0-9]{40}$/.test(refParam)) {
      window.localStorage.setItem("xmas26_ref", refParam);
      setReferrer(refParam);
    } else {
      const saved = window.localStorage.getItem("xmas26_ref") || "";
      if (/^0x[a-fA-F0-9]{40}$/.test(saved)) setReferrer(saved);
    }
    if (srvParam) {
      window.localStorage.setItem("xmas26_server", srvParam);
    }
  }, []);

  const isWrongNetwork = isConnected && activeChainId !== TARGET_CHAIN.id;
  const isSoldOut = mintedCount >= MAX_SUPPLY;
  const nextTokenEstimate = Math.min(MAX_SUPPLY, mintedCount + 1);

  const currentPriceEth = formatEthDisplay(formatEther(currentPriceWei));
  const nextPriceEth = formatEthDisplay(
    formatEther(currentPriceWei + parseEther(String(PRICE_STEP_ETH)))
  );

  // Extract exact minted tokenId from PieceMinted log & fire celebratory confetti once per tx
  useEffect(() => {
    if (!isConfirmed || !receipt || !txHash) return;
    if (celebratedTxRef.current === txHash) return;
    celebratedTxRef.current = txHash;

    let parsedTokenId: number | null = null;
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== CONTRACT_ADDRESS.toLowerCase()) continue;
      try {
        const decoded = decodeEventLog({
          abi: XMAS_TREE_ABI,
          data: log.data,
          topics: log.topics,
        });
        if (decoded.eventName === "PieceMinted" && decoded.args) {
          const args = decoded.args as unknown as { tokenId?: bigint };
          if (args.tokenId !== undefined) {
            parsedTokenId = Number(args.tokenId);
            break;
          }
        }
      } catch {
        // Ignore non-matching logs (e.g. Transfer)
      }
    }

    setMintedTokenId(parsedTokenId);
    onMintSuccess(parsedTokenId);

    confetti({
      particleCount: 110,
      spread: 80,
      origin: { y: 0.62 },
      colors: ["#00F5FF", "#00FF9C", "#FFD700", "#FF2EF5"],
    });
  }, [isConfirmed, receipt, txHash, onMintSuccess]);

  const mintedTraits = useMemo(
    () => (mintedTokenId ? getPieceTraits(mintedTokenId) : null),
    [mintedTokenId]
  );

  const errorText = getFriendlyError(writeError || receiptError, isDe);

  function handleMintClick() {
    if (!IS_CONTRACT_CONFIGURED) return;
    if (!isConnected) {
      openConnectModal?.();
      return;
    }
    if (isWrongNetwork) {
      switchChain({ chainId: TARGET_CHAIN.id });
      return;
    }
    setMintedTokenId(null);
    setCopiedDiscord(false);
    resetWrite();
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: XMAS_TREE_ABI,
      functionName: "mintPiece",
      value: currentPriceWei,
      chainId: TARGET_CHAIN.id,
    });
  }

  const shareText = mintedTokenId
    ? isDe
      ? `🎄 Ich habe gerade Puzzleteil #${mintedTokenId}/500 (${mintedTraits?.rarity ?? ""} ${mintedTraits?.shape.labelDe ?? ""}) bei "The Growing Christmas Tree" (XMAS26) auf Base gemintet! Der Baum leuchtet weiter ✨`
      : `🎄 Just minted Puzzle Piece #${mintedTokenId}/500 (${mintedTraits?.rarity ?? ""} ${mintedTraits?.shape.name ?? ""}) on "The Growing Christmas Tree" (XMAS26) on @base! Lighting up the tree ✨`
    : isDe
    ? `🎄 Ich lasse "The Growing Christmas Tree" (XMAS26) auf Base weiter aufleuchten!`
    : `🎄 Lighting up "The Growing Christmas Tree" (XMAS26) on @base!`;

  const xShareUrl = `https://x.com/intent/post?text=${encodeURIComponent(
    shareText
  )}&url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "https://xmas.baseguard402.xyz")}`;

  async function handleCopyDiscordShare() {
    try {
      await navigator.clipboard.writeText(
        `${shareText}\n🔗 ${EXPLORER_BASE_URL}/tx/${txHash}`
      );
      setCopiedDiscord(true);
      setTimeout(() => setCopiedDiscord(false), 2600);
    } catch {
      // Clipboard blocked on insecure context
    }
  }

  return (
    <div className="flex flex-col gap-5 rounded-3xl border border-emerald-400/25 bg-gradient-to-b from-slate-900/95 via-[#070E20]/95 to-slate-950/95 p-5 shadow-neon-green sm:p-7">
      {/* Top Badge Row */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
          ⚡ 1-Click Base Mint
        </span>
        <span className="font-mono text-xs text-slate-400">
          {isDe ? "Nächstes Teil:" : "Next Piece:"}{" "}
          <strong className="text-white">#{nextTokenEstimate}</strong>
        </span>
      </div>

      {/* Live Price Display */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {isDe ? "Aktueller Live-Preis" : "Current Live Price"}
            </p>
            <p className="mt-1 font-mono text-3xl font-black tracking-tight text-white sm:text-4xl">
              {isSoldOut ? (
                <span className="text-amber-300">SOLD OUT</span>
              ) : (
                <>
                  {currentPriceEth}{" "}
                  <span className="text-lg font-bold text-cyan-300">ETH</span>
                </>
              )}
            </p>
          </div>
          {!isSoldOut && (
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                {isDe ? "Danach" : "Next"}
              </p>
              <p className="font-mono text-sm font-bold text-amber-300">{nextPriceEth} ETH</p>
            </div>
          )}
        </div>

        {/* FOMO Price Step Notice */}
        {!isSoldOut && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <span aria-hidden="true">📈</span>
            <span>
              {isDe ? (
                <>
                  <strong>One-Way Dynamic Pricing:</strong> Nach diesem Kauf steigt der Preis
                  automatisch um <strong className="font-mono text-amber-300">+0.00005 ETH</strong>!
                </>
              ) : (
                <>
                  <strong>One-Way Dynamic Pricing:</strong> Price steps up automatically by{" "}
                  <strong className="font-mono text-amber-300">+0.00005 ETH</strong> after every
                  mint!
                </>
              )}
            </span>
          </div>
        )}
      </div>

      {/* Live Bonus Airdrop Urgency Banner (#4-#13 Santa / #491-#500 Golden Cyber-Angel) */}
      {!isSoldOut && mintedCount < 13 && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-400/45 bg-gradient-to-r from-rose-500/20 via-fuchsia-500/15 to-amber-500/15 px-3.5 py-2.5 text-xs text-rose-100">
          <span className="text-lg" aria-hidden="true">🎅</span>
          <span>
            {isDe ? (
              <>
                <strong className="text-amber-300">2-für-1 NIKOLAUS-AKTION:</strong> Noch{" "}
                <strong className="font-mono text-white">
                  {13 - Math.max(3, mintedCount)} / 10
                </strong>{" "}
                gratis <strong>Cyber Neon-Nikolaus</strong> Bonus-NFTs für Teile #4–#13!
              </>
            ) : (
              <>
                <strong className="text-amber-300">2-FOR-1 SANTA PROMO LIVE:</strong>{" "}
                <strong className="font-mono text-white">
                  {13 - Math.max(3, mintedCount)} / 10
                </strong>{" "}
                FREE <strong>Cyber Neon-Santa</strong> Bonus NFTs left for pieces #4–#13!
              </>
            )}
          </span>
        </div>
      )}
      {!isSoldOut && mintedCount >= 490 && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-400/55 bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-emerald-500/15 px-3.5 py-2.5 text-xs text-amber-100">
          <span className="text-lg" aria-hidden="true">👑</span>
          <span>
            {isDe ? (
              <>
                <strong className="text-amber-300">FINALE-TROPHÄE LIVE:</strong> Noch{" "}
                <strong className="font-mono text-white">{500 - mintedCount} / 10</strong> gratis{" "}
                <strong>Golden Cyber-Angel</strong> Bonus-NFTs für die Baum-Vollender #491–#500!
              </>
            ) : (
              <>
                <strong className="text-amber-300">FINALE TROPHY LIVE:</strong>{" "}
                <strong className="font-mono text-white">{500 - mintedCount} / 10</strong> FREE{" "}
                <strong>Golden Cyber-Angel</strong> Bonus NFTs left for pieces #491–#500!
              </>
            )}
          </span>
        </div>
      )}

      {/* Referral Invite Badge (when arriving via ?ref=0x...) */}
      {referrer && (
        <div className="rounded-xl border border-fuchsia-400/30 bg-fuchsia-500/10 px-3.5 py-2 text-xs text-fuchsia-200">
          🧝 {isDe ? "Eingeladen von" : "Invited by"}{" "}
          <code className="font-mono font-bold text-fuchsia-300">
            {referrer.slice(0, 6)}…{referrer.slice(-4)}
          </code>{" "}
          {isDe ? "(zählt für das Weihnachts-Elf-Programm!)" : "(counts for the Christmas Elf role!)"}
        </div>
      )}

      {/* Demo Warning if Contract Address Not Yet Set */}
      {!IS_CONTRACT_CONFIGURED && (
        <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          ⚠️ <strong>{isDe ? "Vorschau-Modus:" : "Preview Mode:"}</strong>{" "}
          <code className="font-mono text-amber-300">NEXT_PUBLIC_CONTRACT_ADDRESS</code> not set.
        </div>
      )}

      {/* Main Action Button (Connect / Switch to Base / 1-Click Mint) */}
      {isSoldOut ? (
        <a
          href={`${OPENSEA_ASSET_BASE_URL}/${CONTRACT_ADDRESS}/1`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 px-6 py-4 text-center text-base font-extrabold text-slate-950 shadow-neon-gold transition hover:brightness-110"
        >
          {isDe ? "🏆 Kollektion auf OpenSea ansehen" : "🏆 View Collection on OpenSea"}
        </a>
      ) : isWrongNetwork ? (
        <button
          type="button"
          onClick={() => switchChain({ chainId: TARGET_CHAIN.id })}
          disabled={isSwitching}
          className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-300 px-6 py-4 text-base font-extrabold text-slate-950 shadow-neon-gold transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
        >
          {isSwitching ? (
            <>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
              {isDe ? `Wechsle zu ${TARGET_CHAIN.name}…` : `Switching to ${TARGET_CHAIN.name}…`}
            </>
          ) : (
            <>{isDe ? `🔄 Auf ${TARGET_CHAIN.name} wechseln` : `🔄 Switch to ${TARGET_CHAIN.name}`}</>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleMintClick}
          disabled={!IS_CONTRACT_CONFIGURED || isSigning || isConfirming}
          className="group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-400 via-emerald-400 to-teal-300 px-6 py-4 text-base font-black text-slate-950 shadow-neon-green transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 sm:text-lg"
        >
          {isSigning ? (
            <>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
              {isDe ? "In Wallet bestätigen…" : "Confirm in Wallet…"}
            </>
          ) : isConfirming ? (
            <>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
              {isDe ? "Wird auf Base bestätigt…" : "Confirming on Base…"}
            </>
          ) : !isConnected ? (
            <>
              {isDe
                ? `🔗 Wallet verbinden & Teil #${nextTokenEstimate} minten`
                : `🔗 Connect Wallet & Mint Piece #${nextTokenEstimate}`}
            </>
          ) : (
            <>
              {isDe
                ? `🎄 Puzzleteil jetzt minten (${currentPriceEth} ETH)`
                : `🎄 Mint Puzzle Piece (${currentPriceEth} ETH)`}
            </>
          )}
        </button>
      )}

      {/* Pending Tx Link */}
      {txHash && isConfirming && (
        <p className="text-center text-xs text-cyan-300">
          {isDe ? "Transaktion gesendet — " : "Transaction submitted — "}
          <a
            href={`${EXPLORER_BASE_URL}/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-white"
          >
            {isDe ? "Live auf BaseScan verfolgen ↗" : "Track live on BaseScan ↗"}
          </a>
        </p>
      )}

      {/* Friendly Error Box */}
      {errorText && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
          ❌ {errorText}
        </div>
      )}

      {/* Celebration Success Banner */}
      {isConfirmed && txHash && (
        <div className="rounded-2xl border border-emerald-400/50 bg-emerald-500/10 p-4">
          <p className="text-base font-extrabold text-emerald-300">
            🎉{" "}
            {mintedTokenId
              ? isDe
                ? `Du hast Teil #${mintedTokenId} ergattert!`
                : `You claimed Piece #${mintedTokenId}!`
              : isDe
              ? "Dein Weihnachts-Puzzleteil wurde erfolgreich gemintet!"
              : "Your Christmas Puzzle Piece has been minted!"}
          </p>
          {mintedTraits && (
            <p className="mt-1 text-xs text-slate-200">
              {isDe ? "Trait-Vorschau:" : "Trait Preview:"}{" "}
              <strong className="text-amber-300">{mintedTraits.rarity}</strong> ·{" "}
              {isDe ? mintedTraits.shape.labelDe : mintedTraits.shape.name} in{" "}
              <em>{mintedTraits.palette.name}</em> ({mintedTraits.tier})
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`${EXPLORER_BASE_URL}/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              🔍 BaseScan ↗
            </a>
            <a
              href={xShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:border-cyan-400/60"
            >
              {isDe ? "𝕏 Auf X teilen" : "𝕏 Share on X"}
            </a>
            <button
              type="button"
              onClick={handleCopyDiscordShare}
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-400/40 bg-indigo-500/20 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/30"
            >
              {copiedDiscord
                ? isDe
                  ? "✅ Für Discord kopiert!"
                  : "✅ Copied for Discord!"
                : isDe
                ? "💬 Für Discord kopieren"
                : "💬 Copy for Discord"}
            </button>
          </div>
        </div>
      )}

      {/* Trust Micro-Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
        <span>
          {isDe
            ? `✅ ERC-721 Unikat auf ${TARGET_CHAIN.name}`
            : `✅ Verified ERC-721 on ${TARGET_CHAIN.name}`}
        </span>
        <span>
          {isDe
            ? "⚡ Überzahlungen automatisch erstattet"
            : "⚡ Overpayments refunded automatically"}
        </span>
      </div>
    </div>
  );
}
