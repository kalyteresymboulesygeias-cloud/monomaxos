import type { Metadata } from "next";
import Link from "next/link";
import { addDays, athensToday, eortologioArticleSlug, greekDate, namedaysFor, type CalendarDay, type NamedayData } from "@/lib/namedays";
import { siteUrl } from "@/lib/site";
import { athensIso } from "@/lib/syndication";

// One permanent URL whose content follows the Athens date; regenerated in the background.
export const revalidate = 600;

const PATH = "/eortologio-simera/";

const isoDay = ({ year, month, day }: CalendarDay) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

function mainNames(data: NamedayData) {
  return [...new Set(data.groups.map((group) => group[0]).filter(Boolean))];
}

function namesSentence(data: NamedayData) {
  const names = mainNames(data);
  if (!names.length) return "Σήμερα δεν υπάρχει γνωστή ονομαστική εορτή.";
  return `Σήμερα γιορτάζουν: ${names.join(", ")}.`;
}

export function generateMetadata(): Metadata {
  const today = athensToday();
  const data = namedaysFor(today);
  const names = mainNames(data);
  const description = names.length
    ? `${greekDate(today)}: ${names.slice(0, 8).join(", ")}${names.length > 8 ? " και άλλοι" : ""}. Όλα τα ονόματα, ο άγιος της ημέρας και οι γιορτές των επόμενων ημερών.`
    : `${greekDate(today)}: το εορτολόγιο της ημέρας και οι γιορτές των επόμενων ημερών.`;
  return {
    title: `Ποιοι γιορτάζουν σήμερα, ${greekDate(today)} | Εορτολόγιο`,
    description,
    alternates: { canonical: PATH },
    openGraph: { type: "website", title: `Ποιοι γιορτάζουν σήμερα, ${greekDate(today)}`, description, url: siteUrl(PATH) },
  };
}

function NameGroups({ data }: { data: NamedayData }) {
  if (!data.groups.length) return <p className="text-muted">Δεν υπάρχει γνωστή ονομαστική εορτή.</p>;
  return (
    <ul className="space-y-2">
      {data.groups.map((group) => (
        <li key={group.join("|")} className="leading-relaxed">
          <strong className="font-semibold text-ink">{group[0]}</strong>
          {group.length > 1 ? <span className="text-muted">: {group.slice(1).join(", ")}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export default function EortologioSimera() {
  const today = athensToday();
  const data = namedaysFor(today);
  const tomorrow = namedaysFor(addDays(today, 1));
  const week = [2, 3, 4, 5, 6, 7].map((n) => namedaysFor(addDays(today, n)));
  const todayArticle = eortologioArticleSlug(today);
  const url = siteUrl(PATH);
  const modified = athensIso(`${isoDay(today)}T00:00:00`);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `Ποιοι γιορτάζουν σήμερα, ${greekDate(today)}`,
      description: namesSentence(data),
      url,
      inLanguage: "el",
      dateModified: modified,
      isPartOf: { "@type": "WebSite", name: "Monomaxos.gr", url: siteUrl("/") },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Αρχική", item: siteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Εορτολόγιο", item: siteUrl("/category/eortologio/") },
        { "@type": "ListItem", position: 3, name: "Ποιοι γιορτάζουν σήμερα", item: url },
      ],
    },
  ];

  return (
    <article className="mx-auto max-w-[72ch] space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header>
        <p className="text-xs font-medium text-pine">
          <Link href="/category/eortologio/" className="hover:underline">
            Εορτολόγιο
          </Link>
        </p>
        <h1 className="mt-3 text-balance font-serif text-4xl leading-[1.15] text-ink sm:text-5xl">Ποιοι γιορτάζουν σήμερα</h1>
        <p className="mt-4 text-lg text-muted">
          <time dateTime={isoDay(today)}>{greekDate(today)} {today.year}</time>
        </p>
        <p className="mt-6 text-lg leading-relaxed text-ink">{namesSentence(data)}</p>
      </header>

      <section>
        <h2 className="font-serif text-2xl text-pine-deep">Τα ονόματα της ημέρας</h2>
        <div className="mt-4">
          <NameGroups data={data} />
        </div>
        {data.feasts.length ? <p className="mt-4 text-ink">Κινητή εορτή: {data.feasts.join(", ")}.</p> : null}
        {data.worldDays.length ? <p className="mt-4 text-ink">Επίσης σήμερα: {data.worldDays.join(", ")}.</p> : null}
        {todayArticle ? (
          <p className="mt-6">
            <Link href={`/${todayArticle}/`} className="font-medium text-pine underline hover:text-pine-deep">
              Διαβάστε το αφιέρωμα της ημέρας: Εορτολόγιο {greekDate(today, false)}
            </Link>
          </p>
        ) : null}
      </section>

      {data.saints.length ? (
        <section>
          <h2 className="font-serif text-2xl text-pine-deep">Η Εκκλησία τιμά σήμερα</h2>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-ink">
            {data.saints.map((saint) => (
              <li key={saint}>{saint}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2 className="font-serif text-2xl text-pine-deep">Ποιοι γιορτάζουν αύριο, {greekDate(tomorrow.day)}</h2>
        <div className="mt-4">
          <NameGroups data={tomorrow} />
        </div>
      </section>

      <section>
        <h2 className="font-serif text-2xl text-pine-deep">Οι γιορτές των επόμενων ημερών</h2>
        <ul className="mt-4 space-y-3">
          {week.map((entry) => {
            const slug = eortologioArticleSlug(entry.day);
            const names = mainNames(entry);
            return (
              <li key={isoDay(entry.day)} className="leading-relaxed">
                {slug ? (
                  <Link href={`/${slug}/`} className="font-medium text-pine underline hover:text-pine-deep">
                    {greekDate(entry.day)}
                  </Link>
                ) : (
                  <span className="font-medium text-ink">{greekDate(entry.day)}</span>
                )}
                <span className="text-muted">: {names.length ? names.join(", ") : "χωρίς γνωστή ονομαστική εορτή"}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="text-sm italic text-muted">
        Οι ημερομηνίες ακολουθούν το νέο (Γρηγοριανό) ημερολόγιο που τηρεί η Εκκλησία της Ελλάδος. Η σελίδα ανανεώνεται αυτόματα κάθε μέρα.
      </p>
    </article>
  );
}
