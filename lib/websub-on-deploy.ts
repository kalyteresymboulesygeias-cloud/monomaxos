import { pingHub, publicPosts } from "@/lib/syndication";
import { SITE_ORIGIN, siteUrl } from "@/lib/site";

const FIRST_CHECK_MS = 30_000;
const RETRY_MS = 30_000;
const ATTEMPTS = 20;

/**
 * Every new article ships as a new deploy. The build runs while the old container still serves
 * monomaxos.gr, so a ping from the build makes the hub fetch the old feed. Instead, once this server
 * has started, wait until the public feed lists this build's newest article, then ping the hub.
 */
export function pingWhenLive() {
  const newest = publicPosts()[0];
  if (!newest) return;
  const link = siteUrl(`/${newest.slug}/`);
  let attempt = 0;

  const check = async () => {
    attempt += 1;
    try {
      const res = await fetch(`${SITE_ORIGIN}/rss.xml`, { cache: "no-store", headers: { "cache-control": "no-cache" } });
      const body = res.ok ? await res.text() : "";
      if (body.includes(`<link>${link}</link>`)) {
        const results = await pingHub();
        console.log(`[websub] ${newest.slug}: ${results.map((r) => `${r.feed} ${r.status}`).join(", ")}`);
        return;
      }
    } catch (error) {
      console.warn("[websub] feed check failed:", error instanceof Error ? error.message : String(error));
    }
    if (attempt < ATTEMPTS) setTimeout(check, RETRY_MS).unref();
    else console.warn(`[websub] the live feed never listed ${newest.slug}; no ping sent`);
  };

  setTimeout(check, FIRST_CHECK_MS).unref();
}
