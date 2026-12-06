import { NextResponse } from "next/server";
import { pingHub } from "@/lib/syndication";

export const dynamic = "force-dynamic";

/** Manual WebSub ping. Disabled unless PING_SECRET is set, so strangers cannot trigger it. */
export async function POST(request: Request) {
  const secret = process.env.PING_SECRET;
  if (!secret) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const results = await pingHub();
  const ok = results.every((result) => result.ok);
  return NextResponse.json({ success: ok, results }, { status: ok ? 200 : 502 });
}
