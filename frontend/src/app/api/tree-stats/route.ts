import { NextResponse } from "next/server";
import { fetchLiveTreeStats } from "@/lib/liveStats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const stats = await fetchLiveTreeStats();
  return NextResponse.json(stats, {
    headers: {
      "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30",
    },
  });
}
