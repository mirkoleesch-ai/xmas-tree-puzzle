import { NextRequest, NextResponse } from "next/server";

const UPSTREAM_URL =
  process.env.XMAS26_VIEWS_API_URL || "https://x402.baseguard402.xyz/api/v1/xmas26-views";

export const dynamic = "force-dynamic";

async function forward(req: NextRequest, method: "GET" | "POST") {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  try {
    const res = await fetch(UPSTREAM_URL, {
      method,
      headers: {
        "X-Forwarded-For": clientIp,
        "User-Agent": "xmas26-vercel-counter",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json(
        { total_views: 0, unique_visitors: 0, today_views: 0 },
        { status: 200 }
      );
    }
    const data = await res.json();
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { total_views: 0, unique_visitors: 0, today_views: 0 },
      { status: 200 }
    );
  }
}

export async function GET(req: NextRequest) {
  return forward(req, "GET");
}

export async function POST(req: NextRequest) {
  return forward(req, "POST");
}
