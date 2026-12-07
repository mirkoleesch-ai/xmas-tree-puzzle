"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "de";

interface LangContextValue {
  lang: Lang;
  isDe: boolean;
  setLang: (next: Lang) => void;
}

const LangContext = createContext<LangContextValue>({
  lang: "en",
  isDe: false,
  setLang: () => {},
});

const STORAGE_KEY = "xmas26_lang";

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Default SSR to English for global reach (Google, X, Farcaster, US/Asia/UK visitors)
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "de" || saved === "en") {
        setLangState(saved);
        document.documentElement.lang = saved;
        return;
      }
      const browserLang = (navigator.language || "").toLowerCase();
      const detected: Lang = browserLang.startsWith("de") ? "de" : "en";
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

  return (
    <LangContext.Provider value={{ lang, isDe: lang === "de", setLang }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang(): LangContextValue {
  return useContext(LangContext);
}
