// Manual WebSub ping: `node scripts/ping-google.mjs`. Deploys ping on their own (instrumentation.ts).
const HUB_URL = "https://pubsubhubbub.appspot.com/";
const FEEDS = ["https://monomaxos.gr/rss.xml", "https://monomaxos.gr/feed/"];

for (const feed of FEEDS) {
  try {
    const response = await fetch(HUB_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ "hub.mode": "publish", "hub.url": feed }).toString(),
    });
    console.log(`${feed}: ${response.status}`);
  } catch (error) {
    console.warn(`${feed}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
