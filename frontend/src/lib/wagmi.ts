import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import {
  coinbaseWallet,
  metaMaskWallet,
  phantomWallet,
  rainbowWallet,
  walletConnectWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { createConfig, http } from "wagmi";
import { base, baseSepolia } from "wagmi/chains";
import { TARGET_CHAIN } from "./contract";

const projectId =
  (process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "").trim() ||
  "xmas26-growing-tree-demo-project-id";

const orderedChains =
  TARGET_CHAIN.id === baseSepolia.id
    ? ([baseSepolia, base] as const)
    : ([base, baseSepolia] as const);

const connectors = connectorsForWallets(
  [
    {
      groupName: "Empfohlen für Base & Mobile",
      wallets: [
        coinbaseWallet,
        metaMaskWallet,
        walletConnectWallet,
        phantomWallet,
        rainbowWallet,
      ],
    },
  ],
  {
    appName: "XMAS26 — The Growing Christmas Tree",
    projectId,
  }
);

export const wagmiConfig = createConfig({
  chains: orderedChains,
  connectors,
  transports: {
    [base.id]: http(
      (process.env.NEXT_PUBLIC_BASE_RPC_URL || "").trim() || "https://mainnet.base.org"
    ),
    [baseSepolia.id]: http(
      (process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || "").trim() || "https://sepolia.base.org"
    ),
  },
  ssr: true,
});
