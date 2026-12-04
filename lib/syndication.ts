import { decode, getIndex, getPost, type IndexItem } from "@/lib/content";
import { eortologioRedirectMap } from "@/lib/eortologio";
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

export function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function publicPosts(): IndexItem[] {
  const index = getIndex();
  const redirected = eortologioRedirectMap(index.map((post) => post.slug));
  return index
    .filter((post) => !redirected.has(post.slug))
    .sort((a, b) => publishedInstant(b.date) - publishedInstant(a.date));
}

function articleUrl(slug: string) {
  return siteUrl(`/${slug}/`);
}

function summary(slug: string) {
  const post = getPost(slug);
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

export function rssXml() {
  const items = publicPosts()
    .slice(0, 30)
    .map((post) => {
      const link = articleUrl(post.slug);
      const published = new Date(publishedInstant(post.date)).toUTCString();
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${published}</pubDate>
      <description>${escapeXml(summary(post.slug))}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml("Monomaxos.gr - Υγεία, Ευεξία & Ενημέρωση")}</title>
    <link>${escapeXml(siteUrl("/"))}</link>
    <description>${escapeXml("Ενημερωτικό περιοδικό για την υγεία, τη διατροφή και την καθημερινότητα.")}</description>
    <language>el</language>
    <atom:link href="${escapeXml(`${SITE_ORIGIN}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub" />
${items}
  </channel>
</rss>
`;
}
