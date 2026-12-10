"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { sdk } from "@farcaster/miniapp-sdk";
import { darkTheme, RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAccount, useConnect, WagmiProvider } from "wagmi";
import { TARGET_CHAIN } from "@/lib/contract";
import { LanguageProvider, useLang } from "@/lib/i18n";
import { wagmiConfig } from "@/lib/wagmi";

function FarcasterMiniAppBridge() {
  const { isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const attemptedAutoConnect = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function bootMiniApp() {
      try {
        await sdk.actions.ready();
        const inMiniApp = await sdk.isInMiniApp();
        if (!cancelled && inMiniApp && !isConnected && !attemptedAutoConnect.current) {
          const fc = connectors.find((c) => c.id.toLowerCase().includes("farcaster"));
          if (fc) {
            attemptedAutoConnect.current = true;
            connect({ connector: fc });
          }
        }
      } catch {
        // Running in standard browser outside Farcaster Mini-App container
      }
    }
    bootMiniApp();
    return () => {
      cancelled = true;
    };
  }, [connect, connectors, isConnected]);

  return null;
}

function RainbowKitWithLocale({ children }: { children: ReactNode }) {
  const { rkLocale } = useLang();
  return (
    <RainbowKitProvider
      initialChain={TARGET_CHAIN}
      locale={rkLocale}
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
          <FarcasterMiniAppBridge />
          <RainbowKitWithLocale>{children}</RainbowKitWithLocale>
        </QueryClientProvider>
      </WagmiProvider>
    </LanguageProvider>
  );
}
