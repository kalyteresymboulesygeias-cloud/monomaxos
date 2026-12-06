import { decode, getIndex, getPost, type IndexItem, type Post } from "@/lib/content";
import { eortologioRedirectMap } from "@/lib/eortologio";
import { mediaUrl } from "@/lib/media";
import { SITE_ORIGIN, siteUrl } from "@/lib/site";

const HOUR = 60 * 60 * 1000;

const athensParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Athens",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function athensOffsetMs(instant: number) {
  const parts = Object.fromEntries(athensParts.formatToParts(instant).map((part) => [part.type, part.value]));
  const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return wall - instant;
}

/** Content dates are Athens wall-clock time without an offset. */
export function publishedInstant(stamp: string) {
  const [day, time = "00:00:00"] = stamp.split("T");
  const wall = Date.parse(`${day}T${time}Z`);
  let instant = wall - athensOffsetMs(wall);
  instant = wall - athensOffsetMs(instant);
  return instant;
}

/** ISO 8601 with the Athens offset, e.g. 2026-12-06T07:00:00+02:00. */
export function athensIso(stamp: string) {
  const [day, time = "00:00:00"] = stamp.split("T");
  const wall = Date.parse(`${day}T${time}Z`);
  const offset = Math.round((wall - publishedInstant(stamp)) / 60000);
  const sign = offset < 0 ? "-" : "+";
  const hh = String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0");
  const mm = String(Math.abs(offset) % 60).padStart(2, "0");
  return `${day}T${time.slice(0, 8).padEnd(8, ":00")}${sign}${hh}:${mm}`;
}

export function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function publicPosts(): IndexItem[] {
  const index = getIndex();
  const redirected = eortologioRedirectMap(index.map((post) => post.slug));
  return index
    .filter((post) => !redirected.has(post.slug))
    .sort((a, b) => publishedInstant(b.date) - publishedInstant(a.date));
}

function articleUrl(slug: string) {
  return siteUrl(`/${slug}/`);
}

function summary(post: Post | undefined) {
  if (!post) return "";
  const text = post.meta_description || post.excerpt?.rendered || "";
  return decode(text.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

export function newsSitemapXml(now = Date.now()) {
  const cutoff = now - 48 * HOUR;
  const items = publicPosts()
    .filter((post) => publishedInstant(post.date) >= cutoff)
    .map((post) => {
      const published = new Date(publishedInstant(post.date)).toISOString().replace(/\.\d{3}Z$/, "Z");
      return `  <url>
    <loc>${escapeXml(articleUrl(post.slug))}</loc>
    <news:news>
      <news:publication>
        <news:name>Monomaxos.gr</news:name>
        <news:language>el</news:language>
      </news:publication>
      <news:publication_date>${published}</news:publication_date>
      <news:title>${escapeXml(post.title)}</news:title>
    </news:news>
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${items}
</urlset>
`;
}

export const WEBSUB_HUB = "https://pubsubhubbub.appspot.com/";

/** Both feed URLs are public (/feed/ is the one the layout advertises), so both announce the hub. */
export const FEED_PATHS = ["/rss.xml", "/feed/"] as const;

function enclosure(post: IndexItem, full: Post | undefined) {
  const src = mediaUrl(full?.featured_image?.url ?? post.image ?? undefined);
  if (!src) return "";
  const url = new URL(src, SITE_ORIGIN).href;
  const type = /\.png(\?|$)/i.test(url) ? "png" : /\.webp(\?|$)/i.test(url) ? "webp" : "jpeg";
  return `\n      <enclosure url="${escapeXml(url)}" type="image/${type}" length="0" />`;
}

const feedCache = new Map<string, string>();

/** Content only changes with a new deploy, so each feed is built once per server. */
export function rssXml(selfPath: (typeof FEED_PATHS)[number] = "/rss.xml") {
  let xml = feedCache.get(selfPath);
  if (xml === undefined) {
    xml = buildRssXml(selfPath);
    feedCache.set(selfPath, xml);
  }
  return xml;
}

function buildRssXml(selfPath: string) {
  const items = publicPosts()
    .slice(0, 30)
    .map((post) => {
      const full = getPost(post.slug);
      const link = articleUrl(post.slug);
      const published = new Date(publishedInstant(post.date)).toUTCString();
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${published}</pubDate>
      <description>${escapeXml(summary(full))}</description>${enclosure(post, full)}
    </item>`;
    })
    .join("\n");
  const newest = publicPosts()[0];
  const lastBuild = newest ? `\n    <lastBuildDate>${new Date(publishedInstant(newest.modified ?? newest.date)).toUTCString()}</lastBuildDate>` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml("Monomaxos.gr - Υγεία, Ευεξία & Ενημέρωση")}</title>
    <link>${escapeXml(siteUrl("/"))}</link>
    <description>${escapeXml("Ενημερωτικό περιοδικό για την υγεία, τη διατροφή και την καθημερινότητα.")}</description>
    <language>el</language>${lastBuild}
    <atom:link href="${escapeXml(`${SITE_ORIGIN}${selfPath}`)}" rel="self" type="application/rss+xml" />
    <atom:link href="${WEBSUB_HUB}" rel="hub" />
${items}
  </channel>
</rss>
`;
}

/** Tells the WebSub hub that both feeds changed; the hub then refetches them and notifies subscribers (Googlebot). */
export async function pingHub() {
  const results = await Promise.all(
    FEED_PATHS.map(async (path) => {
      const params = new URLSearchParams({ "hub.mode": "publish", "hub.url": `${SITE_ORIGIN}${path}` });
      try {
        const res = await fetch(WEBSUB_HUB, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: params.toString(),
        });
        return { feed: path, status: res.status, ok: res.ok };
      } catch (error) {
        return { feed: path, status: 0, ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    }),
  );
  return results;
}
