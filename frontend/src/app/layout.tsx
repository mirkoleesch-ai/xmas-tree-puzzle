import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/Providers";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://xmas-tree-puzzle.vercel.app");

const farcasterFrameEmbed = JSON.stringify({
  version: "next",
  imageUrl: `${siteUrl}/opengraph-image`,
  button: {
    title: "🎄 Mint Puzzle Piece on Base",
    action: {
      type: "launch_frame",
      name: "XMAS26 Tree",
      url: siteUrl,
      splashImageUrl: `${siteUrl}/opengraph-image`,
      splashBackgroundColor: "#040712",
    },
  },
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "XMAS26 Puzzle — The Growing Christmas Tree on Base",
  description:
    "Minte in 1 Klick eines von 500 einzigartigen Neon-Weihnachts-Puzzleteilen auf Base (ERC-721) und lass den Community-Weihnachtsbaum live aufleuchten.",
  openGraph: {
    title: "🎄 XMAS26 Puzzle — The Growing Christmas Tree",
    description:
      "500 einzigartige ERC-721 Weihnachts-Puzzleteile auf Base mit One-Way Dynamic Pricing & Heiligabend-Reveal.",
    type: "website",
  },
  other: {
    "fc:frame": farcasterFrameEmbed,
    "fc:miniapp": farcasterFrameEmbed,
  },
};

export const viewport: Viewport = {
  themeColor: "#040712",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de" className="dark">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
