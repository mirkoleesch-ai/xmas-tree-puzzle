"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { IS_CONTRACT_CONFIGURED, IS_TESTNET } from "@/lib/contract";
import { useLang } from "@/lib/i18n";

export function Header() {
  const { lang, isDe, setLang } = useLang();

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-500/15 bg-obsidian/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 via-emerald-500/15 to-fuchsia-500/20 shadow-neon-cyan">
            <span className="text-xl" aria-hidden="true">
              🎄
            </span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="bg-gradient-to-r from-cyan-300 via-emerald-300 to-amber-300 bg-clip-text text-base font-extrabold tracking-wide text-transparent sm:text-lg">
                XMAS26 Puzzle
              </span>
              <span
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold sm:inline-flex ${
                  !IS_CONTRACT_CONFIGURED
                    ? "border-amber-400/40 bg-amber-500/10 text-amber-300"
                    : IS_TESTNET
                    ? "border-purple-400/40 bg-purple-500/15 text-purple-200"
                    : "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full animate-pulse ${
                    !IS_CONTRACT_CONFIGURED
                      ? "bg-amber-400"
                      : IS_TESTNET
                      ? "bg-purple-400"
                      : "bg-emerald-400"
                  }`}
                />
                {!IS_CONTRACT_CONFIGURED
                  ? isDe
                    ? "Demo-Vorschau"
                    : "Demo Preview"
                  : IS_TESTNET
                  ? "Base Sepolia"
                  : isDe
                  ? "Live auf Base"
                  : "Live on Base"}
              </span>
            </div>
            <span className="hidden text-xs text-slate-400 sm:block">
              {isDe
                ? "The Growing Christmas Tree · 500 ERC-721 Unikate"
                : "The Growing Christmas Tree · 500 Unique ERC-721s"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Language switch"
            className="inline-flex items-center rounded-xl border border-slate-700/80 bg-slate-900/90 p-0.5 text-[11px] font-bold"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-lg px-2 py-1 transition ${
                lang === "en"
                  ? "bg-cyan-400/20 text-cyan-200"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("de")}
              className={`rounded-lg px-2 py-1 transition ${
                lang === "de"
                  ? "bg-cyan-400/20 text-cyan-200"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              DE
            </button>
          </div>
          <ConnectButton
            accountStatus={{ smallScreen: "avatar", largeScreen: "full" }}
            chainStatus={{ smallScreen: "icon", largeScreen: "full" }}
            showBalance={{ smallScreen: false, largeScreen: true }}
          />
        </div>
      </div>
    </header>
  );
}
