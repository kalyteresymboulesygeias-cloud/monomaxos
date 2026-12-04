import { NextResponse } from "next/server";
import { newsSitemapXml } from "@/lib/syndication";

export const dynamic = "force-dynamic";

export function GET() {
  return new NextResponse(newsSitemapXml(), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
    },
  });
}
