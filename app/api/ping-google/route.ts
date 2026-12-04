import { NextResponse } from "next/server";
import { SITE_ORIGIN } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = process.env.PING_SECRET;
  const authHeader = request.headers.get("authorization");
  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = new URLSearchParams({
    "hub.mode": "publish",
    "hub.url": `${SITE_ORIGIN}/rss.xml`,
  });

  try {
    const res = await fetch("https://pubsubhubbub.appspot.com/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    if (res.ok) {
      return NextResponse.json({ success: true, message: "Google WebSub pinged successfully!" });
    }
    return NextResponse.json({ success: false, status: res.status }, { status: 500 });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to ping hub" }, { status: 500 });
  }
}
