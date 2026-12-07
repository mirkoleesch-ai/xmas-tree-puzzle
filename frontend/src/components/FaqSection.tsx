const FAQ_ITEMS = [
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

export function FaqSection() {
  return (
    <section id="faq" className="mx-auto mt-16 max-w-6xl px-4 pb-20 sm:px-6">
      <div className="mb-6 text-center">
        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-300">
          Kurz & Transparent
        </span>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Häufige Fragen (FAQ)
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {FAQ_ITEMS.map((item) => (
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
