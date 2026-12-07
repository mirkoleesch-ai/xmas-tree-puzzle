import { ImageResponse } from "next/og";
import { createPublicClient, formatEther, http } from "viem";
import { base, baseSepolia } from "wagmi/chains";
import {
  BASE_PRICE_ETH,
  CONTRACT_ADDRESS,
  IS_CONTRACT_CONFIGURED,
  MAX_SUPPLY,
  PRICE_STEP_ETH,
  TARGET_CHAIN,
  XMAS_TREE_ABI,
} from "@/lib/contract";
import { TREE_ROWS } from "@/lib/treeData";

export const runtime = "nodejs";
export const revalidate = 15;
export const alt = "The Growing Christmas Tree (XMAS26) on Base";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function fetchLiveStats() {
  if (!IS_CONTRACT_CONFIGURED) {
    return {
      minted: 42,
      priceEth: (BASE_PRICE_ETH + 42 * PRICE_STEP_ETH).toFixed(5),
    };
  }
  try {
    const rpc =
      TARGET_CHAIN.id === baseSepolia.id
        ? process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org"
        : process.env.NEXT_PUBLIC_BASE_RPC_URL || "https://mainnet.base.org";
    const client = createPublicClient({
      chain: TARGET_CHAIN.id === baseSepolia.id ? baseSepolia : base,
      transport: http(rpc),
    });
    const [supply, priceWei] = await Promise.all([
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
    ]);
    return {
      minted: Number(supply),
      priceEth: Number(formatEther(priceWei)).toFixed(5),
    };
  } catch {
    return {
      minted: 3,
      priceEth: (BASE_PRICE_ETH + 3 * PRICE_STEP_ETH).toFixed(5),
    };
  }
}

const NEON_COLORS = ["#00F5FF", "#FF2EF5", "#00FF9C", "#FFD700", "#C084FC", "#FF2A6D"];

export default async function OpenGraphImage() {
  const { minted, priceEth } = await fetchLiveStats();
  const pct = ((minted / MAX_SUPPLY) * 100).toFixed(1);
  const soldOut = minted >= MAX_SUPPLY;

  // Map rowIdx (0=apex .. 27=bottom) -> tokenId range from bottom up
  const rowRanges: { rowIdx: number; cols: number; startId: number }[] = [];
  let cursor = 1;
  for (let r = TREE_ROWS.length - 1; r >= 0; r--) {
    rowRanges[r] = { rowIdx: r, cols: TREE_ROWS[r], startId: cursor };
    cursor += TREE_ROWS[r];
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          background: "radial-gradient(circle at 28% 50%, #0E1F45 0%, #050915 58%, #02040A 100%)",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
          padding: "42px 52px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Left: Live Glowing 500-Piece Christmas Tree Preview */}
        <div
          style={{
            width: "460px",
            height: "540px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "28px",
            border: "2px solid rgba(0, 245, 255, 0.28)",
            background: "rgba(6, 11, 25, 0.88)",
            padding: "20px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
            {rowRanges.map((row) => (
              <div key={row.rowIdx} style={{ display: "flex", gap: "3px" }}>
                {Array.from({ length: row.cols }, (_, colIdx) => {
                  const tokenId = row.startId + colIdx;
                  const lit = tokenId <= minted;
                  const color =
                    tokenId === 500
                      ? "#FFD700"
                      : NEON_COLORS[(tokenId * 7) % NEON_COLORS.length];
                  return (
                    <div
                      key={colIdx}
                      style={{
                        width: tokenId === 500 ? "13px" : "9px",
                        height: tokenId === 500 ? "13px" : "9px",
                        borderRadius: tokenId % 2 === 0 ? "50%" : "2px",
                        background: lit ? color : "#12203A",
                        boxShadow: lit ? `0 0 8px ${color}` : "none",
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          {/* Trunk */}
          <div
            style={{
              width: "44px",
              height: "28px",
              marginTop: "6px",
              borderRadius: "6px",
              background: minted > 0 ? "linear-gradient(180deg, #8B5CF6, #06B6D4)" : "#1E293B",
            }}
          />
        </div>

        {/* Right: Live Price, Progress & Call-to-Action */}
        <div
          style={{
            width: "600px",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "8px 18px",
              borderRadius: "999px",
              border: "1.5px solid rgba(0, 255, 156, 0.45)",
              background: "rgba(0, 255, 156, 0.12)",
              color: "#6EE7B7",
              fontSize: "20px",
              fontWeight: 700,
              alignSelf: "flex-start",
            }}
          >
            LIVE ON {TARGET_CHAIN.name.toUpperCase()} · XMAS26
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ fontSize: "52px", fontWeight: 900, lineHeight: 1.05, color: "#FFFFFF" }}>
              The Growing Christmas Tree
            </div>
            <div style={{ fontSize: "24px", color: "#94A3B8" }}>
              500 unique neon ERC-721 puzzle pieces. Price rises +0.00005 ETH after every mint.
            </div>
          </div>

          {/* Live Stats Row */}
          <div style={{ display: "flex", gap: "18px" }}>
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: "18px 22px",
                borderRadius: "20px",
                border: "1.5px solid rgba(0, 245, 255, 0.3)",
                background: "rgba(15, 23, 42, 0.85)",
              }}
            >
              <span style={{ fontSize: "16px", color: "#94A3B8", fontWeight: 600 }}>
                TREE PROGRESS
              </span>
              <span style={{ fontSize: "34px", fontWeight: 900, color: "#00F5FF", marginTop: "4px" }}>
                {minted} / 500 ({pct}%)
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: "18px 22px",
                borderRadius: "20px",
                border: "1.5px solid rgba(0, 255, 156, 0.35)",
                background: "rgba(15, 23, 42, 0.85)",
              }}
            >
              <span style={{ fontSize: "16px", color: "#94A3B8", fontWeight: 600 }}>
                LIVE MINT PRICE
              </span>
              <span style={{ fontSize: "34px", fontWeight: 900, color: soldOut ? "#FFD700" : "#00FF9C", marginTop: "4px" }}>
                {soldOut ? "SOLD OUT" : `${priceEth} ETH`}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div
            style={{
              width: "100%",
              height: "22px",
              borderRadius: "999px",
              background: "#0F1B33",
              border: "1.5px solid #243B61",
              display: "flex",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.max(minted > 0 ? 3 : 0, Number(pct))}%`,
                height: "100%",
                background: "linear-gradient(90deg, #00F5FF, #00FF9C, #FFD700)",
              }}
            />
          </div>

          <div style={{ fontSize: "20px", color: "#CBD5E1", fontWeight: 600 }}>
            Reveal: 24 Dec 2026 · 18:00 UTC · 1-Click Mint on Base
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
