import namedays from "@/scripts/data/namedays.json";
import movableFeasts from "@/scripts/data/movable_feasts.json";
import internationalDays from "@/scripts/data/international_days.json";
import synaxarion from "@/scripts/data/orthodox_synaxarion.json";
import { getIndex } from "@/lib/content";

/** Same data and rules as scripts/autoblog/namedays.py, so the page and the daily article agree. */

export type CalendarDay = { year: number; month: number; day: number };

export type NamedayData = {
  day: CalendarDay;
  feasts: string[];
  groups: string[][];
  worldDays: string[];
  saints: string[];
};

type Relative = { offset: number; title: string; names?: string[]; all_saints?: boolean };
type Conditional = { date: string; title: string; names: string[]; if_before_easter_offset: number };

const FIXED = (namedays as { days: Record<string, { groups: string[][] }> }).days;
const RELATIVE = (movableFeasts as { relative: Relative[] }).relative;
const CONDITIONAL = (movableFeasts as { conditional: Conditional[] }).conditional;
const WORLD = (internationalDays as { days: Record<string, string[]> }).days;
const SAINTS = (synaxarion as { days: Record<string, string[]> }).days;

export const GREEK_MONTHS_GEN = [
  "Ιανουαρίου", "Φεβρουαρίου", "Μαρτίου", "Απριλίου", "Μαΐου", "Ιουνίου",
  "Ιουλίου", "Αυγούστου", "Σεπτεμβρίου", "Οκτωβρίου", "Νοεμβρίου", "Δεκεμβρίου",
];
const MONTH_SLUGS = [
  "ianoyarioy", "fevroyarioy", "martioy", "aprilioy", "maioy", "ioynioy",
  "ioylioy", "aygoystoy", "septemvrioy", "oktovrioy", "noemvrioy", "dekemvrioy",
];
const GREEK_DAYS = ["Κυριακή", "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο"];

const utc = ({ year, month, day }: CalendarDay) => Date.UTC(year, month - 1, day);
const fromUtc = (ms: number): CalendarDay => {
  const d = new Date(ms);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
};
export const addDays = (day: CalendarDay, n: number) => fromUtc(utc(day) + n * 86_400_000);
const key = ({ month, day }: CalendarDay) => `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
const same = (a: CalendarDay, b: CalendarDay) => utc(a) === utc(b);

/** Today's date on the Athens calendar. */
export function athensToday(now = new Date()): CalendarDay {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Athens", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return { year: +parts.year, month: +parts.month, day: +parts.day };
}

/** Orthodox Easter on the Gregorian calendar (Meeus' Julian algorithm, valid 1900-2099). */
export function orthodoxEaster(year: number): CalendarDay {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return addDays({ year, month, day }, 13);
}

export function namedaysFor(day: CalendarDay): NamedayData {
  const pascha = orthodoxEaster(day.year);
  const groups = (FIXED[key(day)]?.groups ?? []).map((group) => [...group]);
  const feasts: string[] = [];
  for (const rule of RELATIVE) {
    if (same(addDays(pascha, rule.offset), day)) {
      feasts.push(rule.title);
      if (rule.names?.length && !rule.all_saints) groups.push(rule.names);
    }
  }
  for (const rule of CONDITIONAL) {
    const [month, dom] = rule.date.split("-").map(Number);
    const nominal = { year: day.year, month, day: dom };
    const actual = utc(nominal) <= utc(pascha) ? addDays(pascha, rule.if_before_easter_offset) : nominal;
    if (same(actual, day)) {
      feasts.push(rule.title);
      groups.push(rule.names);
    }
  }
  return { day, feasts, groups, worldDays: WORLD[key(day)] ?? [], saints: [...feasts, ...(SAINTS[key(day)] ?? [])] };
}

export function greekDate(day: CalendarDay, withWeekday = true) {
  const weekday = GREEK_DAYS[new Date(utc(day)).getUTCDay()];
  const date = `${day.day} ${GREEK_MONTHS_GEN[day.month - 1]}`;
  return withWeekday ? `${weekday} ${date}` : date;
}

/** Slug of the permanent nameday article for a calendar date, when it has been published. */
export function eortologioArticleSlug(day: CalendarDay): string | undefined {
  const slug = `eortologio-${day.day}-${MONTH_SLUGS[day.month - 1]}`;
  return getIndex().some((post) => post.slug === slug) ? slug : undefined;
}
