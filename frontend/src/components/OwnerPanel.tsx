"use client";

import { useState } from "react";
import { formatEther } from "viem";
import {
  useAccount,
  useBalance,
  useChainId,
  useReadContract,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import {
  CONTRACT_ADDRESS,
  EXPLORER_BASE_URL,
  IS_CONTRACT_CONFIGURED,
  TARGET_CHAIN,
  XMAS_TREE_ABI,
  formatEthDisplay,
} from "@/lib/contract";

interface OwnerPanelProps {
  isRevealed: boolean;
  onActionSuccess?: () => void;
}

const CLOUDFLARE_PRE_REVEAL_URI = "https://x402.baseguard402.xyz/xmas26/metadata/";
const CLOUDFLARE_REVEALED_URI = "https://x402.baseguard402.xyz/xmas26/reveal/reveal.json";

export function OwnerPanel({ isRevealed, onActionSuccess }: OwnerPanelProps) {
  const { address, isConnected } = useAccount();
  const activeChainId = useChainId();
  const { switchChain } = useSwitchChain();
  const [confirmReveal, setConfirmReveal] = useState(false);

  const { data: ownerAddr } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: XMAS_TREE_ABI,
    functionName: "owner",
    chainId: TARGET_CHAIN.id,
    query: { enabled: IS_CONTRACT_CONFIGURED && isConnected },
  });

  const isOwner =
    Boolean(address) &&
    typeof ownerAddr === "string" &&
    address!.toLowerCase() === ownerAddr.toLowerCase();

  const { data: token1Uri, refetch: refetchUri } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: XMAS_TREE_ABI,
    functionName: "tokenURI",
    args: [BigInt(1)],
    chainId: TARGET_CHAIN.id,
    query: { enabled: isOwner && IS_CONTRACT_CONFIGURED },
  });

  const needsCloudflareUriSwitch =
    typeof token1Uri === "string" && !token1Uri.startsWith(CLOUDFLARE_PRE_REVEAL_URI);

  const { data: contractBal, refetch: refetchBal } = useBalance({
    address: CONTRACT_ADDRESS,
    chainId: TARGET_CHAIN.id,
    query: { enabled: isOwner && IS_CONTRACT_CONFIGURED, refetchInterval: 15_000 },
  });

  const { data: txHash, isPending, error, writeContract, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: TARGET_CHAIN.id,
  });

  // Completely hidden for all normal visitors
  if (!isOwner) return null;

  const balWei = contractBal?.value ?? BigInt(0);
  const balEth = formatEthDisplay(formatEther(balWei));
  const wrongChain = activeChainId !== TARGET_CHAIN.id;

  function handleWithdraw() {
    if (wrongChain) {
      switchChain({ chainId: TARGET_CHAIN.id });
      return;
    }
    reset();
    writeContract(
      {
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "withdraw",
        chainId: TARGET_CHAIN.id,
      },
      {
        onSuccess: () => {
          setTimeout(() => {
            refetchBal();
            onActionSuccess?.();
          }, 3000);
        },
      }
    );
  }

  function handleSwitchToCloudflareUri() {
    if (wrongChain) {
      switchChain({ chainId: TARGET_CHAIN.id });
      return;
    }
    reset();
    writeContract(
      {
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "setBaseURIs",
        args: [CLOUDFLARE_PRE_REVEAL_URI, CLOUDFLARE_REVEALED_URI],
        chainId: TARGET_CHAIN.id,
      },
      {
        onSuccess: () => {
          setTimeout(() => {
            refetchUri();
            onActionSuccess?.();
          }, 3000);
        },
      }
    );
  }

  function handleReveal() {
    if (wrongChain) {
      switchChain({ chainId: TARGET_CHAIN.id });
      return;
    }
    reset();
    writeContract(
      {
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "revealTree",
        chainId: TARGET_CHAIN.id,
      },
      {
        onSuccess: () => {
          setConfirmReveal(false);
          setTimeout(() => onActionSuccess?.(), 3000);
        },
      }
    );
  }

  return (
    <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
      <div className="rounded-3xl border border-amber-400/45 bg-gradient-to-r from-amber-500/10 via-slate-950/90 to-emerald-500/10 p-5 shadow-neon-gold">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-amber-300">
              👑 Owner-Tresor (nur für deine Wallet sichtbar)
            </span>
            <p className="mt-2 text-lg font-extrabold text-white">
              Abrufbares Contract-Guthaben:{" "}
              <span className="font-mono text-emerald-300">{balEth} ETH</span>
            </p>
            <p className="text-xs text-slate-400">
              100 % der Mint-Einnahmen gehen über <code className="font-mono">withdraw()</code> direkt an deine Owner-Wallet{" "}
              <code className="font-mono text-amber-200">
                {address?.slice(0, 6)}…{address?.slice(-4)}
              </code>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {needsCloudflareUriSwitch && (
              <button
                type="button"
                onClick={handleSwitchToCloudflareUri}
                disabled={isPending || isConfirming}
                className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-4 py-2.5 text-xs font-black text-slate-950 transition hover:brightness-110 disabled:opacity-50"
              >
                {isPending || isConfirming
                  ? "⏳ Speichere URI…"
                  : "🌐 1-Klick: Metadaten auf 0 € Cloudflare-CDN umstellen"}
              </button>
            )}

            <button
              type="button"
              onClick={handleWithdraw}
              disabled={isPending || isConfirming || balWei === BigInt(0)}
              className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-2.5 text-sm font-black text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending || isConfirming
                ? "⏳ Wird ausgeführt…"
                : wrongChain
                ? `🔄 Auf ${TARGET_CHAIN.name} wechseln`
                : `💰 ${balEth} ETH abheben`}
            </button>

            {!isRevealed &&
              (!confirmReveal ? (
                <button
                  type="button"
                  onClick={() => setConfirmReveal(true)}
                  className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                >
                  🎁 Früh-Reveal…
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleReveal}
                  disabled={isPending || isConfirming}
                  className="rounded-xl border border-rose-400 bg-rose-500/25 px-4 py-2.5 text-xs font-bold text-rose-100 hover:bg-rose-500/40"
                >
                  ⚠️ Reveal dauerhaft bestätigen
                </button>
              ))}
          </div>
        </div>

        {error && (
          <p className="mt-3 text-xs text-rose-300">
            ❌ {(error.message || "Fehler").slice(0, 140)}
          </p>
        )}
        {isSuccess && txHash && (
          <p className="mt-3 text-xs text-emerald-300">
            ✅ Erfolgreich bestätigt!{" "}
            <a
              href={`${EXPLORER_BASE_URL}/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              Transaktion auf BaseScan ansehen ↗
            </a>
          </p>
        )}
      </div>
    </section>
  );
}
