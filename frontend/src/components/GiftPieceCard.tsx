"use client";

import { useEffect, useState } from "react";
import { isAddress, type Address } from "viem";
import { useAccount, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import {
  CONTRACT_ADDRESS,
  EXPLORER_BASE_URL,
  IS_CONTRACT_CONFIGURED,
  OPENSEA_ASSET_BASE_URL,
  TARGET_CHAIN,
  XMAS_TREE_ABI,
} from "@/lib/contract";
import { useLang, type Lang } from "@/lib/i18n";

interface GiftPieceCardProps {
  ownedTokenIds: number[];
  onGiftSuccess?: () => void;
}

const GIFT_COPY: Record<
  Lang,
  {
    badge: string;
    title: string;
    subtitle: string;
    selectPiece: string;
    recipientLabel: string;
    recipientPlaceholder: string;
    sendBtn: string;
    sendingBtn: string;
    confirmingBtn: string;
    invalidAddr: string;
    selfAddr: string;
    successTitle: string;
    copyCardBtn: string;
    copiedBtn: string;
    viewTx: string;
    mintFirstCta: string;
    mintFirstHint: string;
    giftMessage: (id: number, osUrl: string) => string;
  }
> = {
  en: {
    badge: "🎁 ON-CHAIN CHRISTMAS GIFT",
    title: "Gift a Tree Piece to a Friend",
    subtitle:
      "Send any piece you own straight to a friend's Base wallet in 1 click — a permanent on-chain holiday keepsake (0% extra fee).",
    selectPiece: "Choose your piece to gift",
    recipientLabel: "Friend's Base wallet address (0x…)",
    recipientPlaceholder: "0x...",
    sendBtn: "🎁 Send Piece as Gift",
    sendingBtn: "Confirm in Wallet…",
    confirmingBtn: "Delivering on Base…",
    invalidAddr: "Please enter a valid 0x Base wallet address.",
    selfAddr: "That is your own wallet — enter a friend's address.",
    successTitle: "🎉 Gift delivered on Base!",
    copyCardBtn: "📋 Copy Gift Message for Friend",
    copiedBtn: "✅ Gift Message Copied!",
    viewTx: "View on BaseScan ↗",
    mintFirstCta: "🎄 Mint a Piece to Gift ↑",
    mintFirstHint:
      "Mint any piece above first (early pieces #4–#13 also trigger a FREE Cyber Neon-Santa bonus for you!), then gift it to any Base wallet here in 1 click.",
    giftMessage: (id, osUrl) =>
      `🎄 Merry Christmas! I just gifted you Piece #${id} of The Growing Christmas Tree (XMAS26) on Base!\n✨ View your NFT: ${osUrl}\n🌐 See the live tree: https://xmas.baseguard402.xyz`,
  },
  de: {
    badge: "🎁 ON-CHAIN WEIHNACHTSGESCHENK",
    title: "Schenke einem Freund ein Baum-Stück",
    subtitle:
      "Sende jedes deiner Puzzleteile mit 1 Klick direkt an die Base-Wallet eines Freundes – als dauerhaftes digitales Weihnachtsgeschenk (0 % Gebühr).",
    selectPiece: "Wähle dein Stück zum Verschenken",
    recipientLabel: "Base-Wallet-Adresse des Empfängers (0x…)",
    recipientPlaceholder: "0x...",
    sendBtn: "🎁 Stück als Geschenk senden",
    sendingBtn: "In Wallet bestätigen…",
    confirmingBtn: "Wird auf Base zugestellt…",
    invalidAddr: "Bitte gib eine gültige 0x Base-Wallet-Adresse ein.",
    selfAddr: "Das ist deine eigene Wallet – gib die Adresse eines Freundes ein.",
    successTitle: "🎉 Geschenk erfolgreich auf Base zugestellt!",
    copyCardBtn: "📋 Geschenknachricht kopieren",
    copiedBtn: "✅ Nachricht kopiert!",
    viewTx: "Auf BaseScan ansehen ↗",
    mintFirstCta: "🎄 Erst ein Stück zum Verschenken minten ↑",
    mintFirstHint:
      "Minte oben ein Puzzleteil (bei #4–#13 erhältst du zusätzlich einen GRATIS Cyber Neon-Santa!) und sende es hier mit 1 Klick an eine beliebige Base-Wallet weiter.",
    giftMessage: (id, osUrl) =>
      `🎄 Frohe Weihnachten! Ich habe dir Stück #${id} von The Growing Christmas Tree (XMAS26) auf Base geschenkt!\n✨ Dein NFT: ${osUrl}\n🌐 Live-Baum ansehen: https://xmas.baseguard402.xyz`,
  },
  ja: {
    badge: "🎁 オンチェーン・クリスマスギフト",
    title: "友達にツリーのピースを贈ろう",
    subtitle:
      "保有しているピースを友達のBaseウォレットへ1クリックで直接プレゼントできます（追加手数料0%）。",
    selectPiece: "贈るピースを選択",
    recipientLabel: "友達のBaseウォレットアドレス (0x…)",
    recipientPlaceholder: "0x...",
    sendBtn: "🎁 ギフトとして送る",
    sendingBtn: "ウォレットで確認中…",
    confirmingBtn: "Baseで送信中…",
    invalidAddr: "有効な0xアドレスを入力してください。",
    selfAddr: "ご自身のアドレスです。友達のアドレスを入力してください。",
    successTitle: "🎉 Baseでギフトを送信しました！",
    copyCardBtn: "📋 友達へのギフトメッセージをコピー",
    copiedBtn: "✅ コピーしました！",
    viewTx: "BaseScanで確認 ↗",
    mintFirstCta: "🎄 ギフト用ピースをミント ↑",
    mintFirstHint:
      "まず上でピースをミント（#4〜#13は無料Cyber Neon-Santaボーナス付き！）すると、ここから友達のBaseウォレットへ1クリックで贈れます。",
    giftMessage: (id, osUrl) =>
      `🎄 メリークリスマス！Base上の「The Growing Christmas Tree (XMAS26)」ピース #${id} をプレゼントしました！\n✨ NFTを見る: ${osUrl}\n🌐 ライブツリー: https://xmas.baseguard402.xyz`,
  },
  ko: {
    badge: "🎁 온체인 크리스마스 선물",
    title: "친구에게 트리 조각 선물하기",
    subtitle:
      "보유한 트리 조각을 친구의 Base 지갑으로 1클릭 전송하세요 (추가 수수료 0%).",
    selectPiece: "선물할 조각 선택",
    recipientLabel: "친구의 Base 지갑 주소 (0x…)",
    recipientPlaceholder: "0x...",
    sendBtn: "🎁 선물로 보내기",
    sendingBtn: "지갑에서 확인 중…",
    confirmingBtn: "Base에서 전송 중…",
    invalidAddr: "유효한 0x Base 지갑 주소를 입력해 주세요.",
    selfAddr: "본인 지갑 주소입니다. 친구 주소를 입력해 주세요.",
    successTitle: "🎉 Base로 선물이 도착했습니다!",
    copyCardBtn: "📋 친구에게 보낼 선물 메시지 복사",
    copiedBtn: "✅ 복사 완료!",
    viewTx: "BaseScan에서 보기 ↗",
    mintFirstCta: "🎄 선물할 조각 먼저 민팅하기 ↑",
    mintFirstHint:
      "위에서 조각을 먼저 민팅(#4~#13은 무료 Cyber Neon-Santa 보너스 지급!)한 뒤, 여기서 친구의 Base 지갑으로 바로 선물할 수 있습니다.",
    giftMessage: (id, osUrl) =>
      `🎄 메리 크리스마스! Base의 The Growing Christmas Tree (XMAS26) #${id} 조각을 선물했어요!\n✨ NFT 보기: ${osUrl}\n🌐 라이브 트리: https://xmas.baseguard402.xyz`,
  },
  zh: {
    badge: "🎁 链上圣诞礼物",
    title: "送朋友一块圣诞树拼图",
    subtitle:
      "一键将您拥有的拼图直接转入朋友的 Base 钱包，成为永久链上圣诞纪念品（零额外手续费）。",
    selectPiece: "选择要赠送的拼图",
    recipientLabel: "朋友的 Base 钱包地址 (0x…)",
    recipientPlaceholder: "0x...",
    sendBtn: "🎁 一键赠送给朋友",
    sendingBtn: "请在钱包中确认…",
    confirmingBtn: "正在 Base 链上发送…",
    invalidAddr: "请输入有效的 0x Base 钱包地址。",
    selfAddr: "这是您自己的钱包地址，请输入朋友的地址。",
    successTitle: "🎉 礼物已在 Base 链上送达！",
    copyCardBtn: "📋 复制祝福卡片消息",
    copiedBtn: "✅ 已复制！",
    viewTx: "在 BaseScan 查看 ↗",
    mintFirstCta: "🎄 先铸造一块用于赠送 ↑",
    mintFirstHint:
      "先在上方铸造任意拼图（#4–#13 还自动赠送限量 Cyber Neon-Santa 奖励 NFT！），即可在此一键转赠给朋友。",
    giftMessage: (id, osUrl) =>
      `🎄 圣诞快乐！我刚在 Base 链上送了你一块《The Growing Christmas Tree (XMAS26)》第 #${id} 号拼图！\n✨ 查看你的 NFT: ${osUrl}\n🌐 实时圣诞树: https://xmas.baseguard402.xyz`,
  },
};

export function GiftPieceCard({ ownedTokenIds, onGiftSuccess }: GiftPieceCardProps) {
  const { lang } = useLang();
  const copy = GIFT_COPY[lang] || GIFT_COPY.en;
  const { address, isConnected } = useAccount();

  const [selectedId, setSelectedId] = useState<number>(ownedTokenIds[0] ?? 0);
  const [recipient, setRecipient] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [giftedTokenId, setGiftedTokenId] = useState<number | null>(null);

  useEffect(() => {
    if (ownedTokenIds.length > 0 && !ownedTokenIds.includes(selectedId)) {
      setSelectedId(ownedTokenIds[0]);
    }
  }, [ownedTokenIds, selectedId]);

  const { writeContract, data: txHash, isPending, error: writeError, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: TARGET_CHAIN.id,
  });

  useEffect(() => {
    if (isSuccess) {
      onGiftSuccess?.();
    }
  }, [isSuccess, onGiftSuccess]);

  const handleGift = () => {
    setFormError(null);
    const trimmed = recipient.trim();
    if (!address || !selectedId) return;
    if (!isAddress(trimmed)) {
      setFormError(copy.invalidAddr);
      return;
    }
    if (trimmed.toLowerCase() === address.toLowerCase()) {
      setFormError(copy.selfAddr);
      return;
    }
    reset();
    setGiftedTokenId(selectedId);
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: XMAS_TREE_ABI,
      functionName: "safeTransferFrom",
      args: [address, trimmed as Address, BigInt(selectedId)],
      chainId: TARGET_CHAIN.id,
    });
  };

  const handleCopyMessage = async () => {
    const id = giftedTokenId || selectedId || 4;
    const osUrl = `${OPENSEA_ASSET_BASE_URL}/${CONTRACT_ADDRESS}/${id}`;
    try {
      await navigator.clipboard.writeText(copy.giftMessage(id, osUrl));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  const canTransfer = Boolean(isConnected && IS_CONTRACT_CONFIGURED && ownedTokenIds.length > 0);

  return (
    <section id="gift-piece" className="mx-auto mt-12 max-w-6xl px-4 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-rose-500/30 bg-gradient-to-br from-rose-950/35 via-slate-950/90 to-emerald-950/30 p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-rose-200">
              {copy.badge}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
              {copy.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{copy.subtitle}</p>
          </div>

          {!canTransfer && (
            <div className="flex flex-col items-start gap-2 lg:items-end">
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
              >
                {copy.mintFirstCta}
              </a>
              <p className="max-w-sm text-xs text-slate-400 lg:text-right">{copy.mintFirstHint}</p>
            </div>
          )}
        </div>

        {canTransfer && (
          <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-3">
              <label
                htmlFor="gift-piece-select"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                {copy.selectPiece}
              </label>
              <select
                id="gift-piece-select"
                value={selectedId}
                onChange={(e) => setSelectedId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 font-mono text-sm font-bold text-white focus:border-rose-400 focus:outline-none"
              >
                {ownedTokenIds.map((id) => (
                  <option key={id} value={id}>
                    Piece #{id}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-6">
              <label
                htmlFor="gift-recipient-input"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                {copy.recipientLabel}
              </label>
              <input
                id="gift-recipient-input"
                type="text"
                value={recipient}
                onChange={(e) => {
                  setRecipient(e.target.value);
                  setFormError(null);
                }}
                placeholder={copy.recipientPlaceholder}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={handleGift}
                disabled={isPending || isConfirming}
                className="w-full rounded-xl bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isPending
                  ? copy.sendingBtn
                  : isConfirming
                    ? copy.confirmingBtn
                    : copy.sendBtn}
              </button>
            </div>
          </div>
        )}

        {formError && <p className="mt-3 text-xs font-semibold text-rose-300">⚠️ {formError}</p>}
        {writeError && (
          <p className="mt-3 text-xs font-semibold text-rose-300">
            ⚠️ {writeError.message.split("\n")[0].slice(0, 140)}
          </p>
        )}

        {isSuccess && txHash && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-emerald-200">{copy.successTitle}</p>
              <a
                href={`${EXPLORER_BASE_URL}/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-cyan-300 hover:underline"
              >
                {copy.viewTx}
              </a>
            </div>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/30"
            >
              {copied ? copy.copiedBtn : copy.copyCardBtn}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
