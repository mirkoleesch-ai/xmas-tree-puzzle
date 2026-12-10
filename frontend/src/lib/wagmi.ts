import { farcasterMiniApp } from "@farcaster/miniapp-wagmi-connector";
import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import {
  binanceWallet,
  bitgetWallet,
  coinbaseWallet,
  metaMaskWallet,
  okxWallet,
  phantomWallet,
  rabbyWallet,
  rainbowWallet,
  tokenPocketWallet,
  trustWallet,
  walletConnectWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { createConfig, fallback, http } from "wagmi";
import { base, baseSepolia } from "wagmi/chains";
import { TARGET_CHAIN } from "./contract";

const envMainnetRpc = (process.env.NEXT_PUBLIC_BASE_RPC_URL || "").trim();
const envSepoliaRpc = (process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || "").trim();

const baseMainnetTransports = [
  ...(envMainnetRpc ? [http(envMainnetRpc, { timeout: 8_000, retryCount: 1 })] : []),
  http("https://base-rpc.publicnode.com", { timeout: 8_000, retryCount: 1 }),
  http("https://mainnet.base.org", { timeout: 8_000, retryCount: 1 }),
  http("https://1rpc.io/base", { timeout: 8_000, retryCount: 1 }),
  http("https://base.llamarpc.com", { timeout: 8_000, retryCount: 1 }),
];

const baseSepoliaTransports = [
  ...(envSepoliaRpc ? [http(envSepoliaRpc, { timeout: 8_000, retryCount: 1 })] : []),
  http("https://base-sepolia-rpc.publicnode.com", { timeout: 8_000, retryCount: 1 }),
  http("https://sepolia.base.org", { timeout: 8_000, retryCount: 1 }),
];

const rawProjectId = (process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "").trim();
const projectId = /^[0-9a-f]{32}$/i.test(rawProjectId)
  ? rawProjectId
  : "ea50eae49df59099fac9aff6ea5f1abf";

const orderedChains =
  TARGET_CHAIN.id === baseSepolia.id
    ? ([baseSepolia, base] as const)
    : ([base, baseSepolia] as const);

coinbaseWallet.preference = "all";

const rainbowConnectors = connectorsForWallets(
  [
    {
      groupName: "Recommended for Base & Mobile",
      wallets: [
        coinbaseWallet,
        metaMaskWallet,
        okxWallet,
        bitgetWallet,
        walletConnectWallet,
      ],
    },
    {
      groupName: "Asia & Multi-Chain Wallets",
      wallets: [
        rabbyWallet,
        trustWallet,
        tokenPocketWallet,
        binanceWallet,
        phantomWallet,
        rainbowWallet,
      ],
    },
  ],
  {
    appName: "XMAS26 — The Growing Christmas Tree",
    appDescription: "500 unique neon Christmas Tree puzzle NFTs on Base",
    appUrl: "https://xmas.baseguard402.xyz",
    appIcon: "https://xmas.baseguard402.xyz/bonus/images/1.png",
    projectId,
  }
);

export const wagmiConfig = createConfig({
  chains: orderedChains,
  connectors: [farcasterMiniApp(), ...rainbowConnectors],
  transports: {
    [base.id]: fallback(baseMainnetTransports),
    [baseSepolia.id]: fallback(baseSepoliaTransports),
  },
  ssr: true,
});
