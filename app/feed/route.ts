import { NextResponse } from "next/server";
import { rssXml } from "@/lib/syndication";

export const dynamic = "force-dynamic";

export function GET() {
  return new NextResponse(rssXml("/feed/"), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
    },
  });
}
