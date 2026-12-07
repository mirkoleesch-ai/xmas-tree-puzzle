export interface SponsorSlot {
  slotId: number;
  priceEth: string;
  priceEurHint: string;
  status: "booked" | "available";
  name?: string;
  taglineEn?: string;
  taglineDe?: string;
  url?: string;
  badgeEmoji?: string;
  accentColor?: string;
}

export const SPONSOR_RECEIVER_WALLET =
  "0x811B8434b8365b48373a4620C1b9C8436Ea9833b" as const;

export const SPONSOR_X_HANDLE = "mino9380";

export const SPONSOR_SLOTS: readonly SponsorSlot[] = [
  {
    slotId: 1,
    priceEth: "0.05",
    priceEurHint: "~67 € / ~$75",
    status: "booked",
    name: "BaseGuard402",
    taglineEn: "AI Token, Wallet & Rug Security API on Base (x402 & MCP)",
    taglineDe: "KI-Token-, Wallet- & Rug-Security API auf Base (x402 & MCP)",
    url: "https://baseguard402.xyz",
    badgeEmoji: "🛡️",
    accentColor: "#00F5FF",
  },
  {
    slotId: 2,
    priceEth: "0.05",
    priceEurHint: "~67 € / ~$75",
    status: "available",
  },
  {
    slotId: 3,
    priceEth: "0.05",
    priceEurHint: "~67 € / ~$75",
    status: "available",
  },
  {
    slotId: 4,
    priceEth: "0.05",
    priceEurHint: "~67 € / ~$75",
    status: "available",
  },
  {
    slotId: 5,
    priceEth: "0.05",
    priceEurHint: "~67 € / ~$75",
    status: "available",
  },
  {
    slotId: 6,
    priceEth: "0.05",
    priceEurHint: "~67 € / ~$75",
    status: "available",
  },
];
