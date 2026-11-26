import { load, type Juz, type RamadanSeason, type RemembranceItem, type Surah } from "./data.js";

/**
 * Tool logic, kept free of MCP types so it can be tested on its own.
 * Every result carries `attribution` and links back to qurangate.app.
 */

export const ATTRIBUTION = "Data: Quran Gate (https://qurangate.app), CC BY 4.0";
const DAY = 86_400_000;

export class ToolError extends Error {}

const isoToday = () => new Date().toISOString().slice(0, 10);
const utc = (d: string) => Date.parse(`${d}T00:00:00Z`);
const addDays = (d: string, n: number) => new Date(utc(d) + n * DAY).toISOString().slice(0, 10);
const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY);
const round = (n: number, places = 2) => +n.toFixed(places);

function checkDate(d: string, field: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(utc(d))) {
    throw new ToolError(`${field} must be a date in YYYY-MM-DD form, got "${d}"`);
  }
  return d;
}

// ---------- khatam_plan ----------

export interface KhatamInput {
  days?: number;
  pages_per_day?: number;
  start_date?: string;
  include_schedule?: boolean;
}

const SCHEDULE_LIMIT = 366;

/** Same maths as the calculator at qurangate.app/tools/khatam-calculator. */
export function khatamPlan(input: KhatamInput) {
  const { totalPages, totalJuz, calculatorUrl } = load("khatam");
  if (input.days != null && input.pages_per_day != null) {
    throw new ToolError("Give either days or pages_per_day, not both");
  }
  const start = checkDate(input.start_date ?? isoToday(), "start_date");
  let days: number;
  let pagesPerDay: number;
  let mode: "days" | "pages_per_day";
  if (input.pages_per_day != null) {
    if (!(input.pages_per_day > 0)) throw new ToolError("pages_per_day must be more than 0");
    mode = "pages_per_day";
    pagesPerDay = input.pages_per_day;
    days = Math.ceil(totalPages / pagesPerDay);
  } else {
    days = input.days ?? 30;
    if (!Number.isInteger(days) || days < 1) throw new ToolError("days must be a whole number of at least 1");
    mode = "days";
    pagesPerDay = totalPages / days;
  }

  const result: Record<string, unknown> = {
    mode,
    mushaf: `Madinah Mushaf, ${totalPages} pages, ${totalJuz} juz`,
    totalDays: days,
    pagesPerDay: round(pagesPerDay),
    juzPerDay: round(totalJuz / days),
    juzPerWeek: round((totalJuz / days) * 7),
    startDate: start,
    // The finish date is the start date plus the number of days, as on the site.
    finishDate: addDays(start, days),
    tip:
      pagesPerDay >= 20
        ? "About a juz a day or more: split it across the five prayers (4 pages after each)."
        : pagesPerDay >= 4
          ? "Read a few pages after each prayer to keep the pace."
          : "A short daily portion: tie it to one fixed time, such as after Fajr.",
    calculator: calculatorUrl.en,
    attribution: ATTRIBUTION,
  };

  if (input.include_schedule) {
    if (days > SCHEDULE_LIMIT) {
      result.schedule = null;
      result.scheduleNote = `Daily schedules are returned for plans up to ${SCHEDULE_LIMIT} days.`;
    } else {
      result.schedule = Array.from({ length: days }, (_, d) => {
        const from = mode === "days" ? Math.round((d * totalPages) / days) + 1 : Math.floor(d * pagesPerDay) + 1;
        const to = mode === "days" ? Math.round(((d + 1) * totalPages) / days) : Math.min(totalPages, Math.floor((d + 1) * pagesPerDay));
        return { day: d + 1, date: addDays(start, d), pageStart: from, pageEnd: Math.max(from, to) };
      });
    }
  }
  return result;
}

// ---------- surah_info ----------

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/^(surah|surat|sura|soorah|سورة)\s+/u, "")
    .replace(/[\s'’`ʿʾ-]+/g, "")
    .replace(/^(al|an|ar|as|ash|at|ad|az|adh)(?=[a-z]{3,})/, "");

function surahKeys(s: Surah) {
  return [s.slug, s.name, s.nameAr, ...s.aka].map(norm);
}

export function findSurah(query: string | number): Surah | { matches: Surah[] } {
  const { surahs } = load("surahs");
  const q = String(query).trim();
  if (/^\d+$/.test(q)) {
    const n = Number(q);
    const s = surahs.find((x) => x.number === n);
    if (!s) throw new ToolError("Surah number must be between 1 and 114");
    return s;
  }
  const key = norm(q);
  if (!key) throw new ToolError("Give a surah number (1-114) or name");
  const exact = surahs.find((s) => surahKeys(s).includes(key));
  if (exact) return exact;
  const partial = surahs.filter((s) => surahKeys(s).some((k) => k.includes(key) || (k.length >= 3 && key.includes(k))));
  if (partial.length === 1) return partial[0];
  return { matches: partial.slice(0, 8) };
}

export function surahInfo(input: { surah: string | number }) {
  const found = findSurah(input.surah);
  if ("matches" in found) {
    if (!found.matches.length) throw new ToolError(`No surah matches "${input.surah}"`);
    return {
      message: `Several surahs match "${input.surah}". Call again with one of these numbers.`,
      matches: found.matches.map((s) => ({ number: s.number, name: s.name, nameAr: s.nameAr })),
      attribution: ATTRIBUTION,
    };
  }
  const s = found;
  return {
    number: s.number,
    name: `Surah ${s.name}`,
    nameAr: `سورة ${s.nameAr}`,
    alsoKnownAs: s.aka,
    meaning: s.meaning,
    revelation: s.revelation,
    revealedIn: s.revelation === "Meccan" ? "Makkah" : "Madinah",
    ayahCount: s.ayahCount,
    juz: s.juzStart === s.juzEnd ? `${s.juzStart}` : `${s.juzStart}-${s.juzEnd}`,
    pages: s.pageStart === s.pageEnd ? `${s.pageStart}` : `${s.pageStart}-${s.pageEnd}`,
    readingMinutes: s.readingMinutes,
    summary: s.summary,
    virtues: s.virtues,
    ...(s.weakNote ? { weakNarrationsNote: s.weakNote } : {}),
    ...(s.virtues.length ? {} : { virtuesNote: "No sourced hadith on this surah's virtues is listed in this dataset." }),
    readOnline: s.url,
    textNote: "Quran text and translation are not included. Read the full surah, in Arabic with an English translation, at the readOnline link.",
    attribution: ATTRIBUTION,
  };
}

// ---------- juz_info ----------

const before = (a: { surah: number; ayah: number }, b: { surah: number; ayah: number }) =>
  a.surah < b.surah || (a.surah === b.surah && a.ayah <= b.ayah);

export function juzInfo(input: { juz?: number; surah?: number; ayah?: number }) {
  const { juz } = load("juz");
  let j: Juz | undefined;
  if (input.juz != null) {
    j = juz.find((x) => x.number === input.juz);
    if (!j) throw new ToolError("juz must be between 1 and 30");
  } else if (input.surah != null) {
    const { surahs } = load("surahs");
    const s = surahs.find((x) => x.number === input.surah);
    if (!s) throw new ToolError("surah must be between 1 and 114");
    const ayah = input.ayah ?? 1;
    if (ayah < 1 || ayah > s.ayahCount) throw new ToolError(`Surah ${s.number} has ${s.ayahCount} ayahs`);
    const ref = { surah: s.number, ayah };
    j = juz.find((x) => before(x.start, ref) && before(ref, x.end));
  } else {
    throw new ToolError("Give juz (1-30), or surah (and optionally ayah) to find its juz");
  }
  if (!j) throw new ToolError("Juz not found");
  const { surahs } = load("surahs");
  return {
    juz: j.number,
    name: j.nameEn ? `Juz ${j.number} (${j.nameEn})` : `Juz ${j.number}`,
    nameAr: `جزء ${j.nameAr}`,
    starts: `${j.start.surahName} ${j.start.ref}`,
    ends: `${j.end.surahName} ${j.end.ref}`,
    start: j.start,
    end: j.end,
    ayahCount: j.ayahCount,
    pages: `${j.pageStart}-${j.pageEnd}`,
    surahs: j.surahs.map((n) => {
      const s = surahs.find((x) => x.number === n)!;
      return { number: n, name: s.name };
    }),
    readingMinutes: j.readingMinutes,
    ...(input.surah != null ? { lookedUp: `${input.surah}:${input.ayah ?? 1}` } : {}),
    readOnline: j.url,
    textNote: "Quran text is not included. Read the full juz at the readOnline link.",
    attribution: ATTRIBUTION,
  };
}

// ---------- ramadan_dates ----------

function activeSeason(seasons: RamadanSeason[], today: string) {
  return (
    seasons.find((s) => (s.eidAlFitrAlt ?? s.eidAlFitr ?? addDays(s.firstFast, 30)) >= today) ?? seasons[seasons.length - 1]
  );
}

export function ramadanDates(input: { year?: number; today?: string }) {
  const { seasons, countdownUrl, notes } = load("ramadan");
  const today = checkDate(input.today ?? isoToday(), "today");
  let s: RamadanSeason | undefined;
  if (input.year != null) {
    s = seasons.find((x) => x.hijriYear === input.year || x.gregorianYear === input.year);
    if (!s) {
      throw new ToolError(
        `No dates for ${input.year}. Available: ${seasons.map((x) => `${x.gregorianYear} (${x.hijriYear} AH)`).join(", ")}`
      );
    }
  } else {
    s = activeSeason(seasons, today);
  }
  const untilStart = daysBetween(today, s.firstFast);
  const end = s.eidAlFitr ?? addDays(s.firstFast, 29);
  const status =
    untilStart > 0
      ? { phase: "before", daysUntilRamadan: untilStart }
      : today < end
        ? { phase: "during", dayOfRamadan: 1 - untilStart }
        : { phase: "after" };
  const next = s.milestones.find((m) => m.date >= today);
  return {
    ramadan: `Ramadan ${s.hijriYear} AH (${s.gregorianYear})`,
    today,
    ...status,
    firstFast: s.firstFast,
    firstTaraweeh: s.firstTaraweeh,
    lastTenNightsBegin: s.lastTenNightsBegin,
    night27Begins: s.night27Begins,
    eidAlFitr: s.eidAlFitr,
    eidAlFitrAlternative: s.eidAlFitrAlt,
    estimateOnly: s.estimateOnly,
    nextMilestone: next ? { date: next.date, label: next.label.en, daysAway: daysBetween(today, next.date) } : null,
    milestones: s.milestones.map((m) => ({
      date: m.date,
      label: m.label.en,
      ...(m.note ? { note: m.note.en } : {}),
      ...(m.url ? { readingPlan: m.url.en } : {}),
    })),
    notes,
    countdown: countdownUrl,
    attribution: ATTRIBUTION,
  };
}

// ---------- dua_dhikr ----------

export interface DuaInput {
  query?: string;
  id?: string;
  kind?: "dua" | "dhikr";
  limit?: number;
}

function present(i: RemembranceItem) {
  return {
    id: i.id,
    kind: i.kind,
    title: i.title.en,
    titleAr: i.title.ar,
    ...(i.arabic
      ? { arabic: i.arabic, transliteration: i.transliteration, meaning: i.meaning?.en }
      : {
          quranRef: i.quranRef,
          textNote: `This ${i.kind} is a verse of the Quran${i.quranRef ? ` (${i.quranRef})` : ""}. The verse text is not included; read it at the link.`,
        }),
    virtue: i.virtue.en,
    source: i.source.ref,
    grade: i.source.grade,
    ...(i.repeat ? { repeat: i.repeat } : {}),
    link: i.url.en,
  };
}

export function duaDhikr(input: DuaInput) {
  const { items } = load("remembrance");
  if (input.id) {
    const i = items.find((x) => x.id === input.id);
    if (!i) throw new ToolError(`No item with id "${input.id}". Search with query instead.`);
    return { item: present(i), attribution: ATTRIBUTION };
  }
  const pool = input.kind ? items.filter((x) => x.kind === input.kind) : items;
  const limit = Math.min(Math.max(input.limit ?? 5, 1), 20);
  const words = (input.query ?? "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !["dua", "for", "the", "of", "and", "a", "to", "dhikr"].includes(w));
  if (!words.length) {
    return {
      count: pool.length,
      items: pool.map((i) => ({ id: i.id, kind: i.kind, title: i.title.en, source: i.source.ref })),
      hint: "Call again with id for the full entry, or with query to search (e.g. 'anxiety', 'parents', 'forgiveness').",
      attribution: ATTRIBUTION,
    };
  }
  const scored = pool
    .map((i) => {
      // The page slug carries the search terms people use ("dua-for-anxiety").
      const slug = i.url.en.split("/").pop()!.replace(/-/g, " ");
      const title = `${i.id.replace(/-/g, " ")} ${slug} ${i.title.en} ${i.title.ar} ${i.transliteration ?? ""}`.toLowerCase();
      const body = `${i.virtue.en} ${i.meaning?.en ?? ""} ${i.group ?? ""} ${i.source.ref}`.toLowerCase();
      const score = words.reduce((n, w) => n + (title.includes(w) ? 3 : 0) + (body.includes(w) ? 1 : 0), 0);
      return { i, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  return {
    query: input.query,
    count: scored.length,
    items: scored.map((x) => present(x.i)),
    ...(scored.length ? {} : { hint: "Nothing matched. Call without query to list every entry." }),
    attribution: ATTRIBUTION,
  };
}
