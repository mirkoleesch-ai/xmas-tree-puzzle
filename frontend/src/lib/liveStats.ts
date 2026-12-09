import { createPublicClient, fallback, formatEther, http, parseEther } from "viem";
import { base, baseSepolia } from "wagmi/chains";
import {
  BASE_PRICE_ETH,
  CONTRACT_ADDRESS,
  IS_CONTRACT_CONFIGURED,
  PRICE_STEP_ETH,
  REVEAL_TIMESTAMP,
  TARGET_CHAIN,
  XMAS_TREE_ABI,
} from "./contract";

export interface LiveTreeStats {
  minted: number;
  priceWei: string;
  priceEth: string;
  isRevealed: boolean;
  revealTimestamp: number;
  source: "rpc" | "fallback";
}

// Conservative last-known on-chain floor if every public RPC is momentarily unreachable
const SAFE_FALLBACK_MINTED = 5;

export function buildFallbackTreeStats(minted = SAFE_FALLBACK_MINTED): LiveTreeStats {
  const safeMinted = Math.max(0, Math.min(500, minted));
  const priceEth = (BASE_PRICE_ETH + safeMinted * PRICE_STEP_ETH).toFixed(5);
  return {
    minted: safeMinted,
    priceWei: parseEther(priceEth).toString(),
    priceEth,
    isRevealed: false,
    revealTimestamp: REVEAL_TIMESTAMP,
    source: "fallback",
  };
}

export async function fetchLiveTreeStats(): Promise<LiveTreeStats> {
  if (!IS_CONTRACT_CONFIGURED) {
    return buildFallbackTreeStats(SAFE_FALLBACK_MINTED);
  }

  const isSepolia = TARGET_CHAIN.id === baseSepolia.id;
  const envRpc = isSepolia
    ? (process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || "").trim()
    : (process.env.NEXT_PUBLIC_BASE_RPC_URL || "").trim();

  const transports = isSepolia
    ? [
        ...(envRpc ? [http(envRpc, { timeout: 6_000, retryCount: 0 })] : []),
        http("https://base-sepolia-rpc.publicnode.com", { timeout: 6_000, retryCount: 0 }),
        http("https://sepolia.base.org", { timeout: 6_000, retryCount: 0 }),
      ]
    : [
        ...(envRpc ? [http(envRpc, { timeout: 6_000, retryCount: 0 })] : []),
        http("https://base-rpc.publicnode.com", { timeout: 6_000, retryCount: 0 }),
        http("https://mainnet.base.org", { timeout: 6_000, retryCount: 0 }),
        http("https://1rpc.io/base", { timeout: 6_000, retryCount: 0 }),
        http("https://base.llamarpc.com", { timeout: 6_000, retryCount: 0 }),
      ];

  try {
    const client = createPublicClient({
      chain: isSepolia ? baseSepolia : base,
      transport: fallback(transports),
    });

    const [supply, priceWei, revealed, revealTs] = await Promise.all([
      client.readContract({
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "totalSupply",
      }) as Promise<bigint>,
      client.readContract({
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "getCurrentPrice",
      }) as Promise<bigint>,
      client.readContract({
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "isRevealed",
      }) as Promise<boolean>,
      client.readContract({
        address: CONTRACT_ADDRESS,
        abi: XMAS_TREE_ABI,
        functionName: "REVEAL_TIMESTAMP",
      }) as Promise<bigint>,
    ]);

    return {
      minted: Number(supply),
      priceWei: priceWei.toString(),
      priceEth: Number(formatEther(priceWei)).toFixed(5),
      isRevealed: Boolean(revealed),
      revealTimestamp: Number(revealTs) || REVEAL_TIMESTAMP,
      source: "rpc",
    };
  } catch {
    return buildFallbackTreeStats(SAFE_FALLBACK_MINTED);
  }
}
