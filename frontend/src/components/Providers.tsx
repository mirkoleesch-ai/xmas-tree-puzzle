"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { darkTheme, RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";
import { TARGET_CHAIN } from "@/lib/contract";
import { LanguageProvider, useLang } from "@/lib/i18n";
import { wagmiConfig } from "@/lib/wagmi";

function RainbowKitWithLocale({ children }: { children: ReactNode }) {
  const { isDe } = useLang();
  return (
    <RainbowKitProvider
      initialChain={TARGET_CHAIN}
      locale={isDe ? "de-DE" : "en-US"}
      modalSize="compact"
      theme={darkTheme({
        accentColor: "#00F5FF",
        accentColorForeground: "#040712",
        borderRadius: "large",
        overlayBlur: "small",
      })}
    >
      {children}
    </RainbowKitProvider>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 6_000,
            refetchOnWindowFocus: true,
          },
        },
      })
  );

  return (
    <LanguageProvider>
      <WagmiProvider config={wagmiConfig}>
        <QueryClientProvider client={queryClient}>
          <RainbowKitWithLocale>{children}</RainbowKitWithLocale>
        </QueryClientProvider>
      </WagmiProvider>
    </LanguageProvider>
  );
}
