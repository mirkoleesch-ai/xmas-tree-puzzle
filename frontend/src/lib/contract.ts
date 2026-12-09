import type { Abi, Address } from "viem";
import { base, baseSepolia } from "wagmi/chains";
import rawAbi from "@contracts/abi/XmasTreePuzzle.json";

export const XMAS_TREE_ABI = rawAbi as Abi;

export const MAX_SUPPLY = 500;
export const BASE_PRICE_ETH = 0.0005;
export const PRICE_STEP_ETH = 0.00005;
export const REVEAL_TIMESTAMP = 1798131600; // 24 Dec 2026 18:00:00 UTC

const rawChainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || "8453");
export const TARGET_CHAIN = rawChainId === baseSepolia.id ? baseSepolia : base;
export const IS_TESTNET = TARGET_CHAIN.id === baseSepolia.id;

export const DEFAULT_MAINNET_CONTRACT: Address = "0x9956a21bdCD9A7EEa1bab89d81D14aaE65D3Cb72";

const rawAddress = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "").trim();
const envIsValid = /^0x[a-fA-F0-9]{40}$/.test(rawAddress) && !/^0x0{40}$/.test(rawAddress);
const resolvedAddress: Address = envIsValid
  ? (rawAddress as Address)
  : !IS_TESTNET
    ? DEFAULT_MAINNET_CONTRACT
    : "0x0000000000000000000000000000000000000000";

export const IS_CONTRACT_CONFIGURED = !/^0x0{40}$/.test(resolvedAddress);
export const CONTRACT_ADDRESS: Address = resolvedAddress;

export const EXPLORER_BASE_URL = IS_TESTNET
  ? "https://sepolia.basescan.org"
  : "https://basescan.org";

export const OPENSEA_ASSET_BASE_URL = IS_TESTNET
  ? "https://testnets.opensea.io/assets/base-sepolia"
  : "https://opensea.io/assets/base";

export const DISCORD_INVITE_URL =
  (process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "").trim() || "https://discord.com";

export function formatEthDisplay(ethValue: number | string, decimals = 5): string {
  const n = Number(ethValue);
  if (!Number.isFinite(n)) return "0.00050";
  return n.toFixed(decimals);
}
