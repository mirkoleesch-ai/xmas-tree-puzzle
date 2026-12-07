"use client";

import { useLang } from "@/lib/i18n";

const FAQ_ITEMS_DE = [
  {
    icon: "📈",
    title: "Wie funktioniert der dynamische Preis?",
    body: "Der Mint startet extrem günstig bei 0.0005 ETH für Puzzleteil #1. Mit jedem einzelnen geminteten Stück steigt der Preis im Smart Contract automatisch und linear um +0.00005 ETH (One-Way Dynamic Pricing) bis Teil #500 bei 0.02545 ETH. Wer früh dabei ist, zahlt am wenigsten — eventuelle Überzahlungen erstattet der Smart Contract sofort zurück.",
  },
  {
    icon: "🎁",
    title: "Was passiert beim Heiligabend-Reveal?",
    body: "Während des Events schaltet jeder Kauf ein weiteres leuchtendes Neon-Puzzleteil im kollektiven Weihnachtsbaum frei (Live-Updates auf dieser Seite & im Discord). Am 24. Dezember 2026 um 18:00 UTC (Timestamp 1798131600) — oder früher durch den Owner — schaltet der Smart Contract automatisch auf das finale Reveal-Artwork um.",
  },
  {
    icon: "🧩",
    title: "Worum geht es bei XMAS26?",
    body: "XMAS26 ist ein reines digitales ERC-721 Sammel- & Community-Kunstprojekt auf Base. Jedes der 500 Puzzleteile ist ein einzigartiges NFT-Unikat (kein fungibler Anteil, kein Rückkauf- oder Pool-Mechanismus, kein Finanzprodukt). Du sammelst dein Stück vom Baum, schaltest es für die Community frei und kannst es wie jedes ERC-721-NFT frei halten oder auf OpenSea handeln.",
  },
];

const FAQ_ITEMS_EN = [
  {
    icon: "📈",
    title: "How does one-way dynamic pricing work?",
    body: "Minting starts at just 0.0005 ETH for Piece #1. With every single mint, the smart contract automatically steps the price up linearly by +0.00005 ETH up to Piece #500 at 0.02545 ETH. Early minters pay the lowest price — and any overpayment is refunded automatically inside the same transaction.",
  },
  {
    icon: "🎁",
    title: "What happens at the Christmas Eve Reveal?",
    body: "Throughout December, every mint lights up the next glowing neon ornament on the collective Christmas tree (live here & in Discord). On Dec 24, 2026 at 18:00 UTC (timestamp 1798131600) — or earlier once completed — the contract reveals the full illuminated tree artwork.",
  },
  {
    icon: "🧩",
    title: "What is XMAS26?",
    body: "XMAS26 is a pure digital ERC-721 collectible & community art event on Base. Each of the 500 puzzle pieces is a unique non-fungible token (no buyback, no pool, no financial promise). Collect your piece of the tree, unlock free limited Cyber Neon-Santa / Golden Cyber-Angel bonus NFTs, and hold or trade freely on OpenSea.",
  },
];

export function FaqSection() {
  const { isDe } = useLang();
  const items = isDe ? FAQ_ITEMS_DE : FAQ_ITEMS_EN;

  return (
    <section id="faq" className="mx-auto mt-16 max-w-6xl px-4 pb-20 sm:px-6">
      <div className="mb-6 text-center">
        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-300">
          {isDe ? "Kurz & Transparent" : "Simple & Transparent"}
        </span>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {isDe ? "Häufige Fragen (FAQ)" : "Frequently Asked Questions"}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-5 backdrop-blur"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-lg">
              {item.icon}
            </div>
            <h3 className="text-base font-bold text-white">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
