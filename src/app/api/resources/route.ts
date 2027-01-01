import { NextResponse } from "next/server";
import { getLive2026Resources } from "@/lib/scrapers/resourceScraper";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const country = searchParams.get("country") ?? "IN";
  const refresh = searchParams.get("refresh") === "1";

  const data = await getLive2026Resources(country, refresh);
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
