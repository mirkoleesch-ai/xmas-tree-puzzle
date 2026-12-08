import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/Providers";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://xmas.baseguard402.xyz";

const farcasterMiniAppEmbed = JSON.stringify({
  version: "1",
  imageUrl: `${siteUrl}/opengraph-image`,
  button: {
    title: "🎄 Mint Piece on Base",
    action: {
      type: "launch_miniapp",
      name: "XMAS26 Tree",
      url: siteUrl,
      splashImageUrl: `${siteUrl}/splash.png`,
      splashBackgroundColor: "#040712",
    },
  },
});

const farcasterFrameEmbed = JSON.stringify({
  version: "1",
  imageUrl: `${siteUrl}/opengraph-image`,
  button: {
    title: "🎄 Mint Piece on Base",
    action: {
      type: "launch_frame",
      name: "XMAS26 Tree",
      url: siteUrl,
      splashImageUrl: `${siteUrl}/splash.png`,
      splashBackgroundColor: "#040712",
    },
  },
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "XMAS26 — The Growing Christmas Tree | 500 Interactive NFTs on Base",
  description:
    "Mint 1 of 500 unique neon Christmas Tree puzzle pieces on Base (ERC-721). Every mint lights up the live community tree until Golden Star #500 on Dec 24 — with limited Cyber Neon-Santa & Golden Cyber-Angel Bonus NFTs!",
  keywords: [
    "Base NFT",
    "Christmas Tree NFT",
    "XMAS26",
    "ERC-721 Base",
    "Onchain Christmas",
    "BaseGuard402",
    "Interactive NFT",
  ],
  openGraph: {
    title: "🎄 XMAS26 — The Growing Christmas Tree on Base",
    description:
      "500 unique neon ERC-721 puzzle pieces on Base. One-way dynamic pricing from 0.0005 ETH + 2-for-1 Cyber Neon-Santa & Golden Cyber-Angel Bonus Airdrops!",
    type: "website",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "🎄 XMAS26 — The Growing Christmas Tree on Base",
    description:
      "500 pieces. 1 living Christmas Tree on Base. Mint now & unlock limited Cyber Neon-Santa (1/10) Bonus NFTs!",
  },
  other: {
    "fc:miniapp": farcasterMiniAppEmbed,
    "fc:frame": farcasterFrameEmbed,
  },
};

export const viewport: Viewport = {
  themeColor: "#040712",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
