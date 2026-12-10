"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "de" | "ja" | "ko" | "zh";
export type RkLocale = "en-US" | "de-DE" | "ja-JP" | "ko-KR" | "zh-CN";

export const LANG_OPTIONS: readonly { code: Lang; label: string; short: string; rkLocale: RkLocale; numberLocale: string }[] = [
  { code: "en", label: "🇬🇧 English", short: "EN", rkLocale: "en-US", numberLocale: "en-US" },
  { code: "de", label: "🇩🇪 Deutsch", short: "DE", rkLocale: "de-DE", numberLocale: "de-DE" },
  { code: "ja", label: "🇯🇵 日本語", short: "日本語", rkLocale: "ja-JP", numberLocale: "ja-JP" },
  { code: "ko", label: "🇰🇷 한국어", short: "한국어", rkLocale: "ko-KR", numberLocale: "ko-KR" },
  { code: "zh", label: "🌏 中文", short: "中文", rkLocale: "zh-CN", numberLocale: "zh-CN" },
];

export interface CopyDict {
  liveOnBase: string;
  headerSubtitle: string;
  heroDescBefore: string;
  heroDescAfter: string;
  views: string;
  visitors: string;
  totalVolume: string;
  tapForDetails: string;
  yourPieces: (n: number) => string;
  glowing: string;
  unminted: string;
  treeHintBefore: string;
  treeHintAfter: string;
  piecesMinted: string;
  soldOut: string;
  remaining: (n: number) => string;
  nextPiece: string;
  currentPrice: string;
  nextLabel: string;
  pricingTitle: string;
  pricingBody: string;
  santaBadge: string;
  santaUrgency: (rem: number) => string;
  angelBadge: string;
  angelUrgency: (rem: number) => string;
  connectAndMint: (id: number) => string;
  mintNow: (eth: string) => string;
  confirmInWallet: string;
  confirmingOnBase: string;
  switchChain: (name: string) => string;
  switchingChain: (name: string) => string;
  viewOnOpenSea: string;
  verifiedErc721: (name: string) => string;
  overpayRefund: string;
  revealCountdown: string;
  revealDate: string;
  revealLive: string;
  days: string;
  hrs: string;
  min: string;
  sec: string;
  bonusEyebrow: string;
  bonusHeading: string;
  autoAirdropLive: string;
  liveNow2for1: string;
  allClaimed: string;
  leftUnit: string;
  santaTitle: string;
  santaDesc: string;
  angelTitle: string;
  angelDesc: string;
  tickerSanta: string;
  tickerAngel: string;
  delivered: string;
  nextUp: string;
  openSlot: string;
  apexSlot: string;
  sponsorsEyebrow: string;
  sponsorsHeading: string;
  sponsorsSub: string;
  slotsOpen: (n: number, total: number) => string;
  yourLogoHere: string;
  bookSlot: (id: number) => string;
  recentMints: string;
  recentMintsSub: string;
  topCollectors: string;
  collectorsSub: (n: number) => string;
  pieceUnit: (n: number) => string;
  myPieces: string;
  myPiecesSub: string;
  connectToSeePieces: string;
  zeroPiecesYet: string;
  faqEyebrow: string;
  faqHeading: string;
  faq: readonly { icon: string; title: string; body: string }[];
}

export const COPY: Record<Lang, CopyDict> = {
  en: {
    liveOnBase: "Live on Base",
    headerSubtitle: "The Growing Christmas Tree · 500 Unique ERC-721s",
    heroDescBefore: "500 unique neon Christmas puzzle pieces as ERC-721s on Base. Every mint lights up the next ornament live on the community tree — all the way to the Golden Star ",
    heroDescAfter: "!",
    views: "Views",
    visitors: "Visitors",
    totalVolume: "Total Volume",
    tapForDetails: "Tap any piece for details",
    yourPieces: (n) => `Your pieces highlighted (${n})`,
    glowing: "✨ Glowing",
    unminted: "🔒 Unminted",
    treeHintBefore: "Every minted piece unlocks the next glowing neon slot from bottom to top until the Golden Star ",
    treeHintAfter: ".",
    piecesMinted: "Pieces Minted",
    soldOut: "🏆 SOLD OUT",
    remaining: (n) => `${n} remaining`,
    nextPiece: "Next Piece:",
    currentPrice: "Current Live Price",
    nextLabel: "Next",
    pricingTitle: "One-Way Dynamic Pricing:",
    pricingBody: "Price steps up automatically by +0.00005 ETH after every mint!",
    santaBadge: "2-FOR-1 SANTA PROMO LIVE:",
    santaUrgency: (rem) => `${rem} / 10 FREE Cyber Neon-Santa Bonus NFTs left for pieces #4–#13!`,
    angelBadge: "FINALE TROPHY LIVE:",
    angelUrgency: (rem) => `${rem} / 10 FREE Golden Cyber-Angel Bonus NFTs left for pieces #491–#500!`,
    connectAndMint: (id) => `🔗 Connect Wallet & Mint Piece #${id}`,
    mintNow: (eth) => `🎄 Mint Puzzle Piece (${eth} ETH)`,
    confirmInWallet: "Confirm in Wallet…",
    confirmingOnBase: "Confirming on Base…",
    switchChain: (name) => `🔄 Switch to ${name}`,
    switchingChain: (name) => `Switching to ${name}…`,
    viewOnOpenSea: "View on OpenSea ↗",
    verifiedErc721: (name) => `✅ Verified ERC-721 on ${name}`,
    overpayRefund: "⚡ Overpayments refunded automatically",
    revealCountdown: "🎁 Reveal Countdown",
    revealDate: "Dec 24, 2026 · 18:00 UTC",
    revealLive: "🎁 CHRISTMAS EVE REVEAL LIVE! All 500 puzzle pieces revealed ✨",
    days: "Days",
    hrs: "Hrs",
    min: "Min",
    sec: "Sec",
    bonusEyebrow: "🎁 Exclusive 2-for-1 Collector Airdrops · Live On-Chain Ticker",
    bonusHeading: "Free Bonus NFTs for Early Minters & Tree Finishers",
    autoAirdropLive: "Auto-Airdrop Live",
    liveNow2for1: "🔥 LIVE NOW · 2-FOR-1",
    allClaimed: "✅ ALL 10 CLAIMED",
    leftUnit: "left",
    santaTitle: "🎅 Cyber Neon-Santa (1/10)",
    santaDesc: "The next 10 minters (Pieces #4 to #13) automatically receive a numbered Cyber Neon-Santa NFT airdropped straight to their Base wallet for FREE!",
    angelTitle: "👑 Golden Cyber-Angel (1/10)",
    angelDesc: "The final 10 tree finishers (Pieces #491 to #500) automatically unlock the limited Golden Cyber-Angel trophy airdropped for FREE — including Golden Star #500!",
    tickerSanta: "📡 Live On-Chain Delivery Ticker",
    tickerAngel: "📡 Live Finale Trophy Ticker",
    delivered: "delivered",
    nextUp: "🔥 Next up!",
    openSlot: "Open",
    apexSlot: "⭐ Apex",
    sponsorsEyebrow: "🌟 Branded Sponsor Ornaments · For Web3 Projects & Base Communities",
    sponsorsHeading: "Feature Your Project Brand on the Live Christmas Tree",
    sponsorsSub: "Strictly 6 exclusive partner ornament slots for the entire event: Your logo, tagline & clickable link stay featured live on xmas.baseguard402.xyz and in daily Discord updates.",
    slotsOpen: (n, t) => `${n} / ${t} Slots Open · 0.05 ETH`,
    yourLogoHere: "Your Logo & Link Here",
    bookSlot: (id) => `✨ Book Slot #${id}`,
    recentMints: "⚡ Recent Mints",
    recentMintsSub: "Live on-chain activity · Every new mint raises the price by +0.00005 ETH",
    topCollectors: "🏆 Top Tree Collectors",
    collectorsSub: (n) => `${n} collector wallet${n === 1 ? "" : "s"} lighting up the tree`,
    pieceUnit: (n) => (n === 1 ? "Piece" : "Pieces"),
    myPieces: "🧩 My Puzzle Pieces",
    myPiecesSub: "Verified live on-chain from your connected Base wallet via ERC721Enumerable.",
    connectToSeePieces: "Connect your wallet above (Coinbase, MetaMask, OKX, Bitget, Rabby, Phantom or WalletConnect) to view your collected Christmas puzzle pieces.",
    zeroPiecesYet: "Your wallet holds 0 puzzle pieces yet. Mint your first neon ornament above in 1 click! 🎄",
    faqEyebrow: "Simple & Transparent",
    faqHeading: "Frequently Asked Questions",
    faq: [
      {
        icon: "📈",
        title: "How does one-way dynamic pricing work?",
        body: "Minting starts at just 0.0005 ETH for Piece #1. With every mint, the smart contract automatically steps the price up linearly by +0.00005 ETH up to Piece #500 at 0.02545 ETH. Overpayments are refunded automatically.",
      },
      {
        icon: "🎁",
        title: "What happens at the Christmas Eve Reveal?",
        body: "Every mint lights up the next glowing neon ornament live on the collective tree. On Dec 24, 2026 at 18:00 UTC (or earlier once completed), the contract reveals the full illuminated tree artwork.",
      },
      {
        icon: "🧩",
        title: "What is XMAS26?",
        body: "XMAS26 is a pure digital ERC-721 collectible & community art event on Base (no buyback, no pool, no financial promise). Collect your piece, unlock free limited Bonus NFTs, and hold or trade freely on OpenSea.",
      },
    ],
  },
  de: {
    liveOnBase: "Live auf Base",
    headerSubtitle: "The Growing Christmas Tree · 500 ERC-721 Unikate",
    heroDescBefore: "500 einzigartige Neon-Weihnachts-Puzzleteile als ERC-721 auf Base. Jeder Mint lässt ein weiteres Ornament live am Baum aufleuchten — bis zur goldenen Spitze ",
    heroDescAfter: "!",
    views: "Aufrufe",
    visitors: "Besucher",
    totalVolume: "Gesamtumsatz",
    tapForDetails: "Tippe auf ein Teil für Details",
    yourPieces: (n) => `Deine Teile markiert (${n})`,
    glowing: "✨ Leuchtet",
    unminted: "🔒 Noch ungemintet",
    treeHintBefore: "Jedes gemintete Teil schaltet einen weiteren Neon-Slot von unten nach oben bis zur goldenen Spitze ",
    treeHintAfter: " frei.",
    piecesMinted: "Teile gemintet",
    soldOut: "🏆 AUSVERKAUFT",
    remaining: (n) => `Noch ${n} frei`,
    nextPiece: "Nächstes Teil:",
    currentPrice: "Aktueller Live-Preis",
    nextLabel: "Danach",
    pricingTitle: "One-Way Dynamic Pricing:",
    pricingBody: "Nach diesem Kauf steigt der Preis automatisch um +0.00005 ETH!",
    santaBadge: "2-für-1 NIKOLAUS-AKTION:",
    santaUrgency: (rem) => `Noch ${rem} / 10 gratis Cyber Neon-Nikolaus Bonus-NFTs für Teile #4–#13!`,
    angelBadge: "FINALE-TROPHÄE LIVE:",
    angelUrgency: (rem) => `Noch ${rem} / 10 gratis Golden Cyber-Angel Bonus-NFTs für Teile #491–#500!`,
    connectAndMint: (id) => `🔗 Wallet verbinden & Teil #${id} minten`,
    mintNow: (eth) => `🎄 Puzzleteil jetzt minten (${eth} ETH)`,
    confirmInWallet: "In Wallet bestätigen…",
    confirmingOnBase: "Wird auf Base bestätigt…",
    switchChain: (name) => `🔄 Auf ${name} wechseln`,
    switchingChain: (name) => `Wechsle zu ${name}…`,
    viewOnOpenSea: "Auf OpenSea ansehen ↗",
    verifiedErc721: (name) => `✅ ERC-721 Unikat auf ${name}`,
    overpayRefund: "⚡ Überzahlungen automatisch erstattet",
    revealCountdown: "🎁 Reveal-Countdown",
    revealDate: "24. Dez 2026 · 18:00 UTC",
    revealLive: "🎁 HEILIGABEND-REVEAL AKTIV! Alle 500 Puzzleteile enthüllt ✨",
    days: "Tage",
    hrs: "Std",
    min: "Min",
    sec: "Sek",
    bonusEyebrow: "🎁 Exklusive 2-für-1 Sammel-Airdrops · Live On-Chain Ticker",
    bonusHeading: "Bonus-NFTs für Frühstarter & Baum-Vollender",
    autoAirdropLive: "Auto-Airdrop aktiv",
    liveNow2for1: "🔥 JETZT AKTIV · 2-FÜR-1",
    allClaimed: "✅ ALLE 10 VERGEBEN",
    leftUnit: "frei",
    santaTitle: "🎅 Cyber Neon-Nikolaus (1/10)",
    santaDesc: "Die nächsten 10 Käufer (Teile #4 bis #13) erhalten zusätzlich ein nummeriertes Cyber Neon-Nikolaus NFT gratis automatisch per Airdrop direkt in ihre Base-Wallet!",
    angelTitle: "👑 Golden Cyber-Angel (1/10)",
    angelDesc: "Die letzten 10 Baum-Vollender (Teile #491 bis #500) schalten zusätzlich die limitierte Golden Cyber-Angel Trophäe gratis automatisch per Airdrop frei — inkl. Baumspitze #500!",
    tickerSanta: "📡 Live On-Chain Airdrop-Ticker",
    tickerAngel: "📡 Live Finale-Trophäen Ticker",
    delivered: "zugestellt",
    nextUp: "🔥 Nächster!",
    openSlot: "Frei",
    apexSlot: "⭐ Spitze",
    sponsorsEyebrow: "🌟 Branded Sponsoren-Kugeln · Für Web3-Projekte & Communities",
    sponsorsHeading: "Leuchte mit deinem Projekt-Logo auf dem Live-Baum",
    sponsorsSub: "Nur 6 exklusive Sponsoren-Kugeln für das gesamte Event: Dein Logo, Kurztext & Link leuchten dauerhaft auf xmas.baseguard402.xyz sowie in unseren täglichen Discord-Updates.",
    slotsOpen: (n, t) => `${n} / ${t} Slots frei · 0.05 ETH`,
    yourLogoHere: "Dein Logo & Link hier",
    bookSlot: (id) => `✨ Kugel #${id} buchen`,
    recentMints: "⚡ Zuletzt gemintet",
    recentMintsSub: "Live On-Chain-Aktivität · Jedes neue Teil erhöht den Preis um +0.00005 ETH",
    topCollectors: "🏆 Top Baum-Erleuchter",
    collectorsSub: (n) => `${n} Sammler-Wallets erleuchten den Baum`,
    pieceUnit: (n) => (n === 1 ? "Teil" : "Teile"),
    myPieces: "🧩 Meine Puzzleteile",
    myPiecesSub: "On-Chain verifiziert direkt aus deiner verbundenen Base-Wallet via ERC721Enumerable.",
    connectToSeePieces: "Verbinde oben rechts deine Wallet (Coinbase, MetaMask, OKX, Bitget, Phantom oder WalletConnect), um deine gesammelten Weihnachts-Puzzleteile hier zu sehen.",
    zeroPiecesYet: "Deine Wallet hält noch 0 Puzzleteile. Sichere dir oben mit 1 Klick dein erstes Neon-Ornament für den Baum! 🎄",
    faqEyebrow: "Kurz & Transparent",
    faqHeading: "Häufige Fragen (FAQ)",
    faq: [
      {
        icon: "📈",
        title: "Wie funktioniert der dynamische Preis?",
        body: "Der Mint startet extrem günstig bei 0.0005 ETH für Puzzleteil #1. Mit jedem geminteten Stück steigt der Preis im Smart Contract linear um +0.00005 ETH bis Teil #500 bei 0.02545 ETH. Überzahlungen werden sofort erstattet.",
      },
      {
        icon: "🎁",
        title: "Was passiert beim Heiligabend-Reveal?",
        body: "Jeder Kauf schaltet das nächste leuchtende Neon-Puzzleteil live am Baum frei. Am 24. Dezember 2026 um 18:00 UTC schaltet der Smart Contract automatisch auf das finale Reveal-Artwork um.",
      },
      {
        icon: "🧩",
        title: "Worum geht es bei XMAS26?",
        body: "XMAS26 ist ein reines digitales ERC-721 Sammel- & Community-Kunstprojekt auf Base (kein Rückkauf, kein Pool, kein Finanzprodukt). Sammle dein Teil, sichere dir gratis Bonus-NFTs und handle frei auf OpenSea.",
      },
    ],
  },
  ja: {
    liveOnBase: "Baseメインネット公開中",
    headerSubtitle: "光るクリスマスツリー · 限定500 ERC-721 NFT",
    heroDescBefore: "Baseチェーン上で輝く500個限定のネオン・クリスマスパズルNFT。ミントされるたびに下からオーナメントがリアルタイム点灯し、黄金のトップスター ",
    heroDescAfter: " へと成長します！",
    views: "閲覧数",
    visitors: "訪問者",
    totalVolume: "総取引額",
    tapForDetails: "ピースをタップして詳細を表示",
    yourPieces: (n) => `保有ピースをハイライト中 (${n})`,
    glowing: "✨ 点灯済み",
    unminted: "🔒 未ミント",
    treeHintBefore: "1ミントごとに下から上へネオンスロットが点灯し、伝説の頂点スター ",
    treeHintAfter: " で完成します。",
    piecesMinted: "ミント済み",
    soldOut: "🏆 完売",
    remaining: (n) => `残り ${n} 個`,
    nextPiece: "次のピース:",
    currentPrice: "現在のライブ価格",
    nextLabel: "次の価格",
    pricingTitle: "ワンウェイ動的価格:",
    pricingBody: "1ミントごとに自動で +0.00005 ETH ずつ価格が上昇します！",
    santaBadge: "2-for-1 サンタ特典開催中:",
    santaUrgency: (rem) => `残り ${rem} / 10 名様（#4〜#13）に限定 Cyber Neon-Santa NFT を無料自動エアドロップ！`,
    angelBadge: "フィナーレ特典開催中:",
    angelUrgency: (rem) => `残り ${rem} / 10 名様（#491〜#500）に限定 Golden Cyber-Angel NFT を無料自動エアドロップ！`,
    connectAndMint: (id) => `🔗 ウォレット接続して #${id} をミント`,
    mintNow: (eth) => `🎄 今すぐミント (${eth} ETH)`,
    confirmInWallet: "ウォレットで承認してください…",
    confirmingOnBase: "Baseチェーンで承認中…",
    switchChain: (name) => `🔄 ${name} に切り替え`,
    switchingChain: (name) => `${name} へ切り替え中…`,
    viewOnOpenSea: "OpenSeaで見る ↗",
    verifiedErc721: (name) => `✅ ${name} 検証済み ERC-721`,
    overpayRefund: "⚡ 過払い分は自動返金",
    revealCountdown: "🎁 リビール・カウントダウン",
    revealDate: "2026年12月24日 · 18:00 UTC",
    revealLive: "🎁 クリスマスイブ・リビール公開中！全500ピースが点灯 ✨",
    days: "日",
    hrs: "時間",
    min: "分",
    sec: "秒",
    bonusEyebrow: "🎁 限定 2-for-1 ボーナスエアドロップ · オンチェーン速報",
    bonusHeading: "アーリーミンター＆フィナーレ限定ボーナスNFT",
    autoAirdropLive: "自動エアドロップ稼働中",
    liveNow2for1: "🔥 開催中 · 2-FOR-1",
    allClaimed: "✅ 配布終了",
    leftUnit: "枠残り",
    santaTitle: "🎅 Cyber Neon-Santa (限定10枚)",
    santaDesc: "次の10名様（#4〜#13購入者）に、シリアル番号付き限定 Cyber Neon-Santa NFT を自動でBaseウォレットへ無料エアドロップ！",
    angelTitle: "👑 Golden Cyber-Angel (限定10枚)",
    angelDesc: "最後の10名様（#491〜#500完成者）に限定 Golden Cyber-Angel トロフィーNFTを無料自動エアドロップ！（黄金の頂点 #500 を含む）",
    tickerSanta: "📡 リアルタイム配布状況 (オンチェーン)",
    tickerAngel: "📡 フィナーレ特典 配布状況",
    delivered: "配布済み",
    nextUp: "🔥 次回対象！",
    openSlot: "空き",
    apexSlot: "⭐ 頂点",
    sponsorsEyebrow: "🌟 スポンサー・オーナメント枠 · Web3プロジェクト＆コミュニティ向け",
    sponsorsHeading: "あなたのプロジェクトロゴをライブツリーに掲載",
    sponsorsSub: "イベント全体で6枠限定：あなたのロゴ・紹介文・リンクを xmas.baseguard402.xyz とDiscord毎日更新に常時掲載します。",
    slotsOpen: (n, t) => `残り ${n} / ${t} 枠 · 0.05 ETH`,
    yourLogoHere: "あなたのロゴ＆リンクを掲載",
    bookSlot: (id) => `✨ 枠 #${id} を予約`,
    recentMints: "⚡ 最近のミント",
    recentMintsSub: "オンチェーン・ライブ履歴 · 1ミントごとに +0.00005 ETH 上昇",
    topCollectors: "🏆 トップコレクター",
    collectorsSub: (n) => `${n} 個のウォレットがツリーを点灯中`,
    pieceUnit: () => "個",
    myPieces: "🧩 マイパズルピース",
    myPiecesSub: "接続中のBaseウォレットからオンチェーンで直接取得しています。",
    connectToSeePieces: "ウォレット（OKX・Bitget・MetaMask・Coinbase・WalletConnect対応）を接続すると保有ピースが表示されます。",
    zeroPiecesYet: "まだ保有ピースはありません。上のボタンから1クリックで最初のオーナメントを点灯させましょう！🎄",
    faqEyebrow: "シンプル＆透明性",
    faqHeading: "よくある質問 (FAQ)",
    faq: [
      {
        icon: "📈",
        title: "動的価格（Dynamic Pricing）の仕組みは？",
        body: "#1は0.0005 ETHからスタートし、1ミントごとにスマートコントラクト上で自動的に +0.00005 ETH ずつ上昇します（最大#500で0.02545 ETH）。早いほどお得です。",
      },
      {
        icon: "🎁",
        title: "クリスマスイブのリビールとは？",
        body: "ミントごとにツリー上のネオンオーナメントが1つずつ点灯します。2026年12月24日 18:00 UTC（または500個完売時）に完成ツリーの最終アートが公開されます。",
      },
      {
        icon: "🧩",
        title: "XMAS26について",
        body: "Base上の純粋なデジタルERC-721コレクティブル＆コミュニティアート企画です（金融商品・利回り保証ではありません）。OpenSeaで自由に保有・売買できます。",
      },
    ],
  },
  ko: {
    liveOnBase: "Base 메인넷 라이브",
    headerSubtitle: "자라나는 크리스마스 트리 · 500개 한정 ERC-721",
    heroDescBefore: "Base 체인 위 500개 한정 네온 크리스마스 퍼즐 NFT. 민팅할 때마다 아래에서 황금별 ",
    heroDescAfter: " 까지 실시간으로 트리가 빛납니다!",
    views: "조회수",
    visitors: "방문자",
    totalVolume: "총 거래량",
    tapForDetails: "조각을 눌러 상세 정보 보기",
    yourPieces: (n) => `내 보유 조각 강조 (${n})`,
    glowing: "✨ 점등됨",
    unminted: "🔒 미민팅",
    treeHintBefore: "민팅할 때마다 아래에서 위로 네온 슬롯이 켜지며 황금별 ",
    treeHintAfter: " 에서 트리가 완성됩니다.",
    piecesMinted: "민팅 완료",
    soldOut: "🏆 완판",
    remaining: (n) => `${n}개 남음`,
    nextPiece: "다음 조각:",
    currentPrice: "현재 실시간 가격",
    nextLabel: "다음 가격",
    pricingTitle: "단방향 동적 가격:",
    pricingBody: "민팅 1회마다 가격이 자동으로 +0.00005 ETH씩 상승합니다!",
    santaBadge: "2-for-1 산타 이벤트 진행 중:",
    santaUrgency: (rem) => `남은 ${rem} / 10명(#4~#13)에게 한정판 Cyber Neon-Santa NFT 무료 자동 에어드랍!`,
    angelBadge: "피날레 트로피 이벤트:",
    angelUrgency: (rem) => `남은 ${rem} / 10명(#491~#500)에게 Golden Cyber-Angel NFT 무료 자동 에어드랍!`,
    connectAndMint: (id) => `🔗 지갑 연결 및 #${id} 민팅`,
    mintNow: (eth) => `🎄 지금 바로 민팅 (${eth} ETH)`,
    confirmInWallet: "지갑에서 서명해 주세요…",
    confirmingOnBase: "Base 체인에서 확인 중…",
    switchChain: (name) => `🔄 ${name} 네트워크로 전환`,
    switchingChain: (name) => `${name} 전환 중…`,
    viewOnOpenSea: "OpenSea에서 보기 ↗",
    verifiedErc721: (name) => `✅ ${name} 검증된 ERC-721`,
    overpayRefund: "⚡ 초과 송금액 자동 환불",
    revealCountdown: "🎁 리빌 카운트다운",
    revealDate: "2026년 12월 24일 · 18:00 UTC",
    revealLive: "🎁 크리스마스 이브 리빌 오픈! 500개 조각 전체 공개 ✨",
    days: "일",
    hrs: "시간",
    min: "분",
    sec: "초",
    bonusEyebrow: "🎁 한정판 2-for-1 보너스 에어드랍 · 온체인 실시간 현황",
    bonusHeading: "얼리 민터 & 트리 완성자 무료 보너스 NFT",
    autoAirdropLive: "자동 에어드랍 작동 중",
    liveNow2for1: "🔥 진행 중 · 2-FOR-1",
    allClaimed: "✅ 10개 마감",
    leftUnit: "남음",
    santaTitle: "🎅 Cyber Neon-Santa (10개 한정)",
    santaDesc: "다음 10명의 민터(#4~#13)에게 넘버링된 Cyber Neon-Santa NFT를 Base 지갑으로 자동 무료 에어드랍합니다!",
    angelTitle: "👑 Golden Cyber-Angel (10개 한정)",
    angelDesc: "마지막 10명의 완성자(#491~#500)에게 Golden Cyber-Angel 트로피 NFT를 자동 무료 에어드랍합니다! (전설의 황금별 #500 포함)",
    tickerSanta: "📡 실시간 온체인 에어드랍 현황",
    tickerAngel: "📡 피날레 트로피 현황",
    delivered: "지급 완료",
    nextUp: "🔥 바로 다음!",
    openSlot: "오픈",
    apexSlot: "⭐ 정상",
    sponsorsEyebrow: "🌟 브랜드 스폰서 오너먼트 · Web3 프로젝트 & 커뮤니티 전용",
    sponsorsHeading: "라이브 트리에 프로젝트 로고와 링크를 노출하세요",
    sponsorsSub: "전체 이벤트 단 6자리 한정: 프로젝트 로고·소개·링크가 xmas.baseguard402.xyz 및 데일리 디스코드 업데이트에 상시 노출됩니다.",
    slotsOpen: (n, t) => `${n} / ${t} 자리 오픈 · 0.05 ETH`,
    yourLogoHere: "프로젝트 로고 & 링크 자리",
    bookSlot: (id) => `✨ 슬롯 #${id} 예약`,
    recentMints: "⚡ 최근 민팅 내역",
    recentMintsSub: "실시간 온체인 활동 · 민팅마다 +0.00005 ETH 상승",
    topCollectors: "🏆 톱 콜렉터 리더보드",
    collectorsSub: (n) => `${n}개 지갑이 트리를 밝히고 있습니다`,
    pieceUnit: () => "개",
    myPieces: "🧩 내 퍼즐 조각",
    myPiecesSub: "연결된 Base 지갑에서 온체인으로 실시간 검증됩니다.",
    connectToSeePieces: "지갑(OKX, Bitget, MetaMask, Coinbase, WalletConnect)을 연결하면 보유 중인 크리스마스 조각을 확인할 수 있습니다.",
    zeroPiecesYet: "아직 보유한 조각이 없습니다. 위에서 원클릭으로 첫 네온 오너먼트를 민팅해 보세요! 🎄",
    faqEyebrow: "투명한 구조",
    faqHeading: "자주 묻는 질문 (FAQ)",
    faq: [
      {
        icon: "📈",
        title: "동적 가격(Dynamic Pricing)은 어떻게 작동하나요?",
        body: "#1은 0.0005 ETH에서 시작하며 민팅 1회마다 스마트 컨트랙트에서 +0.00005 ETH씩 자동 상승합니다(#500 기준 0.02545 ETH). 일찍 참여할수록 유리합니다.",
      },
      {
        icon: "🎁",
        title: "크리스마스 이브 리빌에는 무엇이 공개되나요?",
        body: "민팅할 때마다 트리 위 네온 오너먼트가 실시간으로 켜집니다. 2026년 12월 24일 18:00 UTC(또는 완판 시) 전체 완성 트리 아트워크가 공개됩니다.",
      },
      {
        icon: "🧩",
        title: "XMAS26 프로젝트는 무엇인가요?",
        body: "Base 체인 위의 순수 디지털 ERC-721 커뮤니티 아트 컬렉터블입니다(금융 상품이나 수익 보장 없음). OpenSea에서 자유롭게 보관 및 거래할 수 있습니다.",
      },
    ],
  },
  zh: {
    liveOnBase: "Base 主网已上线",
    headerSubtitle: "生长中的霓虹圣诞树 · 限量 500 枚 ERC-721",
    heroDescBefore: "Base 链上 500 枚独一无二的霓虹圣诞树拼图 NFT。每一次 Mint 都会实时点亮下一颗霓虹挂饰，直至点亮金色树顶之星 ",
    heroDescAfter: "！",
    views: "浏览量",
    visitors: "访客数",
    totalVolume: "总成交额",
    tapForDetails: "点击任意拼图查看详情",
    yourPieces: (n) => `已高亮显示你的拼图 (${n})`,
    glowing: "✨ 已点亮",
    unminted: "🔒 未铸造",
    treeHintBefore: "每次铸造都会从下至上点亮一个新的霓虹槽位，直至点亮金色树顶之星 ",
    treeHintAfter: "。",
    piecesMinted: "已铸造",
    soldOut: "🏆 已售罄",
    remaining: (n) => `剩余 ${n} 枚`,
    nextPiece: "下一枚编号:",
    currentPrice: "当前实时价格",
    nextLabel: "下一枚",
    pricingTitle: "单向递增定价:",
    pricingBody: "每次铸造后价格自动递增 +0.00005 ETH！",
    santaBadge: "买一送一圣诞老人福利:",
    santaUrgency: (rem) => `剩余 ${rem} / 10 名（#4–#13）自动免费空投限量赛博霓虹圣诞老人 NFT！`,
    angelBadge: "终章奖杯福利:",
    angelUrgency: (rem) => `剩余 ${rem} / 10 名（#491–#500）自动免费空投限量金色赛博天使 NFT！`,
    connectAndMint: (id) => `🔗 连接钱包并 Mint #${id}`,
    mintNow: (eth) => `🎄 立即铸造拼图 (${eth} ETH)`,
    confirmInWallet: "请在钱包中确认…",
    confirmingOnBase: "正在 Base 链上确认…",
    switchChain: (name) => `🔄 切换到 ${name}`,
    switchingChain: (name) => `正在切换到 ${name}…`,
    viewOnOpenSea: "在 OpenSea 查看 ↗",
    verifiedErc721: (name) => `✅ ${name} 链上已验证 ERC-721`,
    overpayRefund: "⚡ 多付金额自动退回",
    revealCountdown: "🎁 开图倒计时",
    revealDate: "2026年12月24日 · 18:00 UTC",
    revealLive: "🎁 平安夜开图已激活！全部 500 枚拼图已揭晓 ✨",
    days: "天",
    hrs: "时",
    min: "分",
    sec: "秒",
    bonusEyebrow: "🎁 限量买一送一链上空投 · 实时播报",
    bonusHeading: "早鸟铸造者与终章完成者免费奖励 NFT",
    autoAirdropLive: "自动空投运行中",
    liveNow2for1: "🔥 进行中 · 买一送一",
    allClaimed: "✅ 10 枚已领完",
    leftUnit: "剩余",
    santaTitle: "🎅 赛博霓虹圣诞老人 (限量 10 枚)",
    santaDesc: "接下来 10 位铸造者（#4 至 #13 号）将自动免费获得一枚带编号的赛博霓虹圣诞老人 NFT，直接空投至你的 Base 钱包！",
    angelTitle: "👑 金色赛博天使 (限量 10 枚)",
    angelDesc: "最后 10 位完成者（#491 至 #500 号）将自动免费解锁限量金色赛博天使奖杯 NFT（包含传奇树顶之星 #500）！",
    tickerSanta: "📡 链上空投实时状态",
    tickerAngel: "📡 终章奖杯实时状态",
    delivered: "已发放",
    nextUp: "🔥 下一个！",
    openSlot: "可领",
    apexSlot: "⭐ 树顶",
    sponsorsEyebrow: "🌟 品牌赞助挂饰位 · 面向 Web3 项目与社区",
    sponsorsHeading: "让你的项目 Logo 闪耀在实时圣诞树上",
    sponsorsSub: "整个活动仅限 6 个专属赞助位：你的 Logo、简介与链接将持续展示在 xmas.baseguard402.xyz 及每日 Discord 推送中。",
    slotsOpen: (n, t) => `剩余 ${n} / ${t} 个席位 · 0.05 ETH`,
    yourLogoHere: "展示你的项目 Logo 与链接",
    bookSlot: (id) => `✨ 预订 #${id} 号位`,
    recentMints: "⚡ 最新铸造记录",
    recentMintsSub: "链上实时动态 · 每枚新铸造价格递增 +0.00005 ETH",
    topCollectors: "🏆 顶级收藏家榜单",
    collectorsSub: (n) => `${n} 个钱包正在共同点亮圣诞树`,
    pieceUnit: () => "枚",
    myPieces: "🧩 我的拼图收藏",
    myPiecesSub: "直接从你连接的 Base 钱包实时链上读取验证。",
    connectToSeePieces: "连接钱包（支持 OKX、Bitget、MetaMask、Coinbase、WalletConnect）即可查看你收藏的圣诞拼图。",
    zeroPiecesYet: "你的钱包目前还没有拼图。点击上方按钮一键点亮你的第一颗霓虹挂饰！🎄",
    faqEyebrow: "简单透明",
    faqHeading: "常见问题 (FAQ)",
    faq: [
      {
        icon: "📈",
        title: "单向动态定价如何运作？",
        body: "#1 起始价仅 0.0005 ETH，每铸造一枚，智能合约自动线性加价 +0.00005 ETH（最高 #500 为 0.02545 ETH）。越早铸造越划算，多付金额自动退还。",
      },
      {
        icon: "🎁",
        title: "平安夜开图会发生什么？",
        body: "每次铸造都会在实时树形网格上点亮下一颗霓虹挂饰。2026年12月24日 18:00 UTC（或 500 枚售罄时）合约将揭晓完整发光圣诞树作品。",
      },
      {
        icon: "🧩",
        title: "关于 XMAS26",
        body: "XMAS26 是 Base 链上的纯数字 ERC-721 社区艺术收藏项目（无回购、无资金池、无金融回报承诺）。可在 OpenSea 自由持有或交易。",
      },
    ],
  },
};

interface LangContextValue {
  lang: Lang;
  isDe: boolean;
  t: CopyDict;
  rkLocale: RkLocale;
  numberLocale: string;
  setLang: (next: Lang) => void;
}

const LangContext = createContext<LangContextValue>({
  lang: "en",
  isDe: false,
  t: COPY.en,
  rkLocale: "en-US",
  numberLocale: "en-US",
  setLang: () => {},
});

const STORAGE_KEY = "xmas26_lang";

function detectBrowserLang(): Lang {
  const b = (navigator.language || "").toLowerCase();
  if (b.startsWith("de")) return "de";
  if (b.startsWith("ja")) return "ja";
  if (b.startsWith("ko")) return "ko";
  if (b.startsWith("zh")) return "zh";
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const urlParam = new URLSearchParams(window.location.search).get("lang")?.trim().toLowerCase() as Lang | undefined;
      if (urlParam && urlParam in COPY) {
        setLangState(urlParam);
        window.localStorage.setItem(STORAGE_KEY, urlParam);
        document.documentElement.lang = urlParam;
        return;
      }
      const saved = window.localStorage.getItem(STORAGE_KEY) as Lang | null;
      if (saved && saved in COPY) {
        setLangState(saved);
        document.documentElement.lang = saved;
        return;
      }
      const detected = detectBrowserLang();
      setLangState(detected);
      document.documentElement.lang = detected;
    } catch {
      // Fallback to EN
    }
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage errors
    }
  };

  const meta = LANG_OPTIONS.find((o) => o.code === lang) || LANG_OPTIONS[0];

  return (
    <LangContext.Provider
      value={{
        lang,
        isDe: lang === "de",
        t: COPY[lang],
        rkLocale: meta.rkLocale,
        numberLocale: meta.numberLocale,
        setLang,
      }}
    >
      {children}
    </LangContext.Provider>
  );
}

export function useLang(): LangContextValue {
  return useContext(LangContext);
}
