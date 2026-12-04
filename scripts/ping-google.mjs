const RSS_URL = "https://monomaxos.gr/rss.xml";
const HUB_URL = "https://pubsubhubbub.appspot.com/";

async function pingGoogle() {
  if (process.env.NODE_ENV !== "production" && !process.env.CI) {
    console.log("⏭️ Local build detected — skipping Google WebSub ping.");
    return;
  }

  console.log(`📡 Sending WebSub ping to Google for ${RSS_URL}...`);

  const params = new URLSearchParams({
    "hub.mode": "publish",
    "hub.url": RSS_URL,
  });

  try {
    const response = await fetch(HUB_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    if (response.ok) {
      console.log("✅ Google WebSub pinged successfully! (Status:", response.status, ")");
    } else {
      console.warn("⚠️ Google WebSub returned status:", response.status);
    }
  } catch (error) {
    console.warn("⚠️ Failed to ping Google WebSub:", error instanceof Error ? error.message : String(error));
  }
}

pingGoogle().catch((error) => {
  console.warn("⚠️ Failed to ping Google WebSub:", error instanceof Error ? error.message : String(error));
});
