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
  BASE_PRICE_ETH,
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
import { useLang, type Lang } from "@/lib/i18n";
import { getPieceTraits } from "@/lib/treeData";

const JACKPOT_I18N: Record<
  Lang,
  {
    title: string;
    potLabel: string;
    body: string;
    mobileCta: string;
  }
> = {
  en: {
    title: "50% Christmas Eve Jackpot",
    potLabel: "Live Pot:",
    body: "50% of all mint ETH goes straight back to 3 random external ornament holders on Dec 24 (18:00 CET / 17:00 UTC, verifiable on BaseScan) — every piece is a raffle ticket!",
    mobileCta: "On Mobile? 1-Tap Open in Base / Coinbase Wallet (No QR)",
  },
  de: {
    title: "50 % Heiligabend-Jackpot",
    potLabel: "Pot:",
    body: "50 % aller Mint-ETH im Vertrag gehen am 24.12. (18:00 MEZ / 17:00 UTC) live on-chain an 3 zufällige externe Piece-Holder — jedes Teil ist ein Gewinnlos!",
    mobileCta: "Am Handy? 1-Tap direkt in Base / Coinbase Wallet öffnen (ohne QR)",
  },
  ja: {
    title: "50% クリスマスイブ・ジャックポット",
    potLabel: "現在ポット:",
    body: "全ミントETHの50%が12月24日(17:00 UTC)にオンチェーン抽選で保有者3名へ還元されます！1ピース＝抽選チケット1枚（BaseScan検証可）",
    mobileCta: "スマホの方：QR不要・1タップでBase / Coinbase Walletを開く",
  },
  ko: {
    title: "50% 크리스마스 이브 온체인 잭팟",
    potLabel: "현재 상금풀:",
    body: "전체 민팅 ETH의 50%를 12월 24일(17:00 UTC) 무작위 홀더 3명에게 온체인으로 즉시 분배합니다 — 조각 1개당 추첨권 1장!",
    mobileCta: "모바일 접속 시: QR 없이 1탭으로 Base / Coinbase 지갑에서 열기",
  },
  zh: {
    title: "50% 平安夜链上大奖池",
    potLabel: "当前奖池:",
    body: "全部铸造 ETH 的 50% 将于 12月24日 (17:00 UTC) 在 Base 链上随机平分给 3 位持有者 — 每枚碎片即 1 张抽奖券！",
    mobileCta: "手机端免扫码：一键在 Base / Coinbase 钱包中打开",
  },
};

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
  const { lang, isDe, t } = useLang();
  const jpCopy = JACKPOT_I18N[lang];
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
  const [currentSiteUrl, setCurrentSiteUrl] = useState<string>("https://xmas.baseguard402.xyz");
  const celebratedTxRef = useRef<string | null>(null);

  // Capture ?ref=0x... and ?server=... from Discord/X invite links
  useEffect(() => {
    if (typeof window === "undefined") return;
    setCurrentSiteUrl(window.location.href);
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

  const currentPriceNum = Number(formatEther(currentPriceWei));
  const currentPriceEth = formatEthDisplay(formatEther(currentPriceWei));
  const fiatEstimateLabel = isDe
    ? `≈ ${(currentPriceNum * 1385).toFixed(2).replace(".", ",")} €`
    : `≈ $${(currentPriceNum * 1465).toFixed(2)} USD`;
  const nextPriceEth = formatEthDisplay(
    formatEther(currentPriceWei + parseEther(String(PRICE_STEP_ETH)))
  );
  const livePotEth = (
    (mintedCount * BASE_PRICE_ETH +
      ((mintedCount * Math.max(0, mintedCount - 1)) / 2) * PRICE_STEP_ETH) *
    0.5
  ).toFixed(5);
  const baseWalletDeepLink = `https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(currentSiteUrl)}`;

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
          {t.nextPiece} <strong className="text-white">#{nextTokenEstimate}</strong>
        </span>
      </div>

      {/* Live Price Display */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t.currentPrice}
            </p>
            <p className="mt-1 flex flex-wrap items-baseline gap-2 font-mono text-3xl font-black tracking-tight text-white sm:text-4xl">
              {isSoldOut ? (
                <span className="text-amber-300">SOLD OUT</span>
              ) : (
                <>
                  <span>
                    {currentPriceEth}{" "}
                    <span className="text-lg font-bold text-cyan-300">ETH</span>
                  </span>
                  <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-sans text-xs font-extrabold tracking-normal text-emerald-300 sm:text-sm">
                    {fiatEstimateLabel}
                  </span>
                </>
              )}
            </p>
          </div>
          {!isSoldOut && (
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                {t.nextLabel}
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
              <strong>{t.pricingTitle}</strong> {t.pricingBody}
            </span>
          </div>
        )}
      </div>

      {/* 50% Christmas Eve On-Chain Jackpot Banner */}
      {!isSoldOut && (
        <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-emerald-500/15 to-cyan-500/15 p-3.5 text-xs text-amber-100 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold uppercase tracking-wide text-amber-300">
              🏆 {jpCopy.title}
            </span>
            <span className="rounded-full border border-amber-300/40 bg-slate-950/70 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
              {jpCopy.potLabel} {livePotEth} ETH · Max 3.24 ETH
            </span>
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-200">
            {jpCopy.body}
          </p>
        </div>
      )}

      {/* Live Bonus Airdrop Urgency Banner (#4-#13 Santa / #491-#500 Golden Cyber-Angel) */}
      {!isSoldOut && mintedCount < 13 && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-400/45 bg-gradient-to-r from-rose-500/20 via-fuchsia-500/15 to-amber-500/15 px-3.5 py-2.5 text-xs text-rose-100">
          <span className="text-lg" aria-hidden="true">🎅</span>
          <span>
            <strong className="text-amber-300">{t.santaBadge}</strong>{" "}
            {t.santaUrgency(13 - Math.max(3, mintedCount))}
          </span>
        </div>
      )}
      {!isSoldOut && mintedCount >= 490 && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-400/55 bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-emerald-500/15 px-3.5 py-2.5 text-xs text-amber-100">
          <span className="text-lg" aria-hidden="true">👑</span>
          <span>
            <strong className="text-amber-300">{t.angelBadge}</strong>{" "}
            {t.angelUrgency(500 - mintedCount)}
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
              {t.switchingChain(TARGET_CHAIN.name)}
            </>
          ) : (
            <>{t.switchChain(TARGET_CHAIN.name)}</>
          )}
        </button>
      ) : (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleMintClick}
            disabled={!IS_CONTRACT_CONFIGURED || isSigning || isConfirming}
            className="group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-400 via-emerald-400 to-teal-300 px-6 py-4 text-base font-black text-slate-950 shadow-neon-green transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 sm:text-lg"
          >
            {isSigning ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
                {t.confirmInWallet}
              </>
            ) : isConfirming ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
                {t.confirmingOnBase}
              </>
            ) : !isConnected ? (
              <>{t.connectAndMint(nextTokenEstimate)}</>
            ) : (
              <>{t.mintNow(currentPriceEth)}</>
            )}
          </button>

          {!isConnected && (
            <a
              href={baseWalletDeepLink}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-400/40 bg-blue-500/15 px-4 py-2.5 text-center text-xs font-bold text-blue-200 transition hover:border-blue-300/70 hover:bg-blue-500/25"
            >
              <span>📱</span>
              <span>{jpCopy.mobileCta}</span>
            </a>
          )}
        </div>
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
        <span>{t.verifiedErc721(TARGET_CHAIN.name)}</span>
        <span>{t.overpayRefund}</span>
      </div>
    </div>
  );
}
