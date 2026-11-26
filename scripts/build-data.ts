/**
 * Builds the open dataset in quran-gate-mcp/data/ from the Quran Gate website
 * source. Run with `npm run build:data`. The site is looked up at
 * ../Quran Gate Website/quran-gate, or wherever QURAN_GATE_SITE points; tsx
 * loads the site's tsconfig so its `@/lib/*` aliases resolve.
 *
 * What goes into the dataset (all Quran Gate editorial data):
 *   - facts derived from the Mushaf structure (ayah counts, juz, pages)
 *   - our own surah summaries and the hadith references the site already cites
 *   - Ramadan dates, khatam schedules, du'a and dhikr references
 *
 * What never goes in: Quran text or Quran translations (Tanzil, Pickthall or
 * Quran Foundation). Quran-sourced du'as are given as a verse reference and a
 * link instead of the verse text.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { RemembranceItem } from "../../Quran Gate Website/quran-gate/lib/remembrance";

// The website's Next.js app (repo "Quran Gate Website", folder quran-gate/).
// Its lib/ modules read content/ relative to process.cwd(), so switch there
// before importing them.
const SITE_DIR = path.resolve(process.env.QURAN_GATE_SITE ?? "../Quran Gate Website/quran-gate");
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");
if (!fs.existsSync(path.join(SITE_DIR, "lib/surahs.ts"))) {
  throw new Error(`Website source not found at ${SITE_DIR}. Set QURAN_GATE_SITE to the quran-gate/ folder.`);
}
process.chdir(SITE_DIR);
const lib = (name: string) => import(path.join(SITE_DIR, "lib", `${name}.ts`));
const { getAllSurahGuides, getSurahText } = await lib("surahs");
const { GUIDES_AR } = await lib("surahs-ar");
const { getAllJuz, juzEdge, JUZ_NAMES_AR, JUZ_NAMES_EN } = await lib("juz");
const { SEASONS, milestones } = await lib("ramadan");
const { PAGES } = await lib("remembrance");

const SITE = "https://qurangate.app";
const TOTAL_PAGES = 604;
const TOTAL_JUZ = 30;
const WORDS_PER_MINUTE = 40;
const GENERATED = new Date().toISOString().slice(0, 10);

const meta = (description: string) => ({
  name: "Quran Gate open dataset",
  description,
  license: "CC-BY-4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  attribution: "Quran Gate (https://qurangate.app)",
  source: "https://github.com/masaatchi1372/quran-gate-mcp",
  generated: GENERATED,
});

function write(file: string, body: unknown) {
  fs.writeFileSync(path.join(OUT, file), JSON.stringify(body, null, 2) + "\n");
  console.log(`wrote data/${file}`);
}

fs.mkdirSync(OUT, { recursive: true });

// ---------- surahs ----------
/**
 * The site's summaries for these surahs quote a few words of a verse. The
 * dataset carries no Quran text, so they are restated here with a verse
 * reference instead of the quotation. The build fails if a new summary on the
 * site starts quoting verses, so this list stays complete.
 */
const SUMMARY_OVERRIDES: Record<number, { en?: string; ar?: string }> = {
  13: { ar: "تشير سورة الرعد إلى آيات الله في السماء والأرض والمطر والرعد (الآية 13) دليلاً على قدرته وصدق الوحي. وتقابل بين الحق والباطل، وفيها أن القلوب تطمئن بذكر الله (الآية 28)." },
  36: {
    en: "Yaseen opens by swearing by the Wise Quran that the Prophet ﷺ is one of the messengers, on a straight path. It then tells of a town that rejected three messengers, and of a man who came running from the far end of the city to defend them and was admitted to Paradise after his death (36:20–27).",
    ar: "تبدأ السورة بالقسم بالقرآن الحكيم على أن النبي ﷺ من المرسلين على صراط مستقيم، ثم تقص خبر القرية التي كذّبت ثلاثة رسل، والرجل الذي جاء من أقصى المدينة يسعى ينصرهم، فأُدخل الجنة بعد موته (الآيات 20 إلى 27).",
  },
  42: { ar: "تبيّن سورة الشورى أن الوحي من عند الله وأن الدين الذي شرعه للأنبياء قبله واحد (الآية 13). وتقرر أن الله لا يشبهه شيء (الآية 11)، وتصف المؤمنين بأن أمرهم شورى بينهم (الآية 38)." },
  54: { ar: "تبدأ سورة القمر باقتراب الساعة وانشقاق القمر (الآية 1). وتذكر بإيجاز أقوام نوح وعاد وثمود ولوط وآل فرعون، وتكرر آية تيسير القرآن للذكر (الآيات 17 و22 و32 و40)." },
  55: { ar: "تبدأ السورة باسم الله الرحمن، ثم تعدّد نعمه: علّم القرآن، وخلق الإنسان وعلّمه البيان، والشمس والقمر بحسبان، والسماء رفعها ووضع الميزان. وبعد كل طائفة من النعم تأتي الآية المتكررة خطاباً للإنس والجن." },
  56: {
    en: "Al-Waqiah opens with the Event itself, the Day of Judgement, and states that its coming cannot be denied (56:1–2). People are then divided into three: the foremost, brought near to Allah; the companions of the right; and the companions of the left.",
    ar: "تبدأ السورة بذكر الواقعة، يوم القيامة، وأن وقوعها لا كذب فيه (الآيتان 1 و2)، ثم تقسم الناس ثلاثة أزواج: السابقون المقرّبون، وأصحاب اليمين، وأصحاب الشمال.",
  },
  67: {
    en: "Al-Mulk opens by declaring that all sovereignty is in Allah's hand (67:1) and spends its 30 verses pointing at creation as evidence: seven heavens without a flaw, stars as lamps, birds held up in the sky by nothing but the Most Merciful.",
    ar: "تبدأ السورة بتمجيد الله الذي بيده الملك (الآية 1)، ثم تلفت النظر إلى آيات الخلق: سبع سماوات طباقاً لا تفاوت فيها، ونجوم زُيّنت بها السماء، وطير صافّات في الجو ما يمسكهن إلا الرحمن.",
  },
  74: { ar: "تبدأ سورة المدثر بخطاب النبي ﷺ والأمر بالقيام والإنذار (الآيتان 1 و2) وتكبير الرب وتطهير الثياب والصبر. وتحذّر من النار، وتقرر أن كل نفس بما كسبت رهينة (الآية 38)." },
  77: { ar: "تبدأ سورة المرسلات بالقسم بالمرسلات عرفاً، وتقرر أن ما يوعد الناس به واقع. وتذكّرهم بخلقهم وبإهلاك الأمم السابقة، وتكرر في أثنائها الوعيد بالويل للمكذبين يوم القيامة." },
  96: { ar: "آياتها الخمس الأولى هي أول ما نزل على النبي ﷺ عند جمهور العلماء: الأمر بالقراءة باسم الرب الخالق، الذي خلق الإنسان من علق وعلّم بالقلم (الآيات 1 إلى 5). ثم تحذّر من يطغى وينهى عن الصلاة، وتُختم بالأمر بالسجود والاقتراب." },
  109: {
    en: "Surah Al-Kafirun is a declaration that worship belongs to Allah alone and is not shared or traded, ending with a clear separation between the believers' religion and that of those who reject it (109:6).",
    ar: "سورة الكافرون إعلان أن العبادة لله وحده لا مساومة فيها ولا اشتراك، وتُختم بالمفاصلة بين دين المؤمنين ودين المكذبين (الآية 6).",
  },
};
const VERSE_QUOTE = /[“﴿][^”﴾]{3,}[”﴾]/;
function summary(number: number, lang: "en" | "ar", text: string | null) {
  const out = SUMMARY_OVERRIDES[number]?.[lang] ?? text;
  if (out && VERSE_QUOTE.test(out)) {
    throw new Error(`Surah ${number} (${lang}) summary quotes a verse: add it to SUMMARY_OVERRIDES`);
  }
  return out;
}

const guides = new Map(getAllSurahGuides().map((g) => [g.number, g]));
const surahs = Array.from({ length: 114 }, (_, i) => {
  const number = i + 1;
  const text = getSurahText(number);
  const g = guides.get(number);
  if (!g) throw new Error(`No guide for surah ${number}`);
  const ar = GUIDES_AR[g.slug];
  const words = text.ayahs.reduce((sum, a) => sum + a.ar.split(" ").length, 0);
  const first = text.ayahs[0];
  const last = text.ayahs[text.ayahs.length - 1];
  return {
    number,
    slug: g.slug,
    name: g.name.replace(/^Surah\s+/, ""),
    nameAr: (ar?.name ?? text.nameAr).replace(/^سورة\s+/, ""),
    aka: g.aka,
    meaning: text.meaning,
    revelation: text.revelation,
    ayahCount: text.ayahCount,
    juzStart: first.juz,
    juzEnd: last.juz,
    pageStart: first.page,
    pageEnd: last.page,
    readingMinutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
    summary: { en: summary(number, "en", g.about[0]), ar: summary(number, "ar", ar?.about[0] ?? null) },
    virtues: g.virtues.map((v) => ({ text: v.text, source: v.source })),
    weakNote: g.weakNote ?? null,
    url: { en: `${SITE}/surah/${g.slug}`, ar: `${SITE}/ar/surah/${g.slug}` },
  };
});
write("surahs.json", {
  ...meta(
    "Metadata for the 114 surahs: revelation place, ayah count, juz and page span (Madinah Mushaf, 604 pages), reading time, Quran Gate summaries, and hadith references for virtues where the site cites them. No Quran text."
  ),
  notes: [
    "Virtues are paraphrased in indirect speech; each carries its collection and hadith number. The references are pending a scholarly check and are absent for most surahs on purpose.",
    "readingMinutes assumes recitation at about 40 Arabic words per minute.",
  ],
  surahs,
});

// ---------- juz ----------
const juz = getAllJuz().map((j) => {
  const a = juzEdge(j, "first");
  const b = juzEdge(j, "last");
  return {
    number: j.n,
    nameAr: JUZ_NAMES_AR[j.n - 1],
    nameEn: JUZ_NAMES_EN[j.n] ?? null,
    start: { surah: a.surah, ayah: a.ayah, surahName: a.nameEn, ref: `${a.surah}:${a.ayah}` },
    end: { surah: b.surah, ayah: b.ayah, surahName: b.nameEn, ref: `${b.surah}:${b.ayah}` },
    ayahCount: j.ayahCount,
    pageStart: j.firstPage,
    pageEnd: j.lastPage,
    surahs: j.sections.map((s) => s.surah),
    readingMinutes: j.minutes,
    url: { en: `${SITE}/juz/${j.n}`, ar: `${SITE}/ar/juz/${j.n}` },
  };
});
write("juz.json", {
  ...meta("Boundaries of the 30 juz (ajza) of the Quran: first and last ayah, ayah count, pages in the Madinah Mushaf, surahs covered and reading time."),
  juz,
});

// ---------- ramadan ----------
const abs = (href?: Record<"en" | "ar", string>) =>
  href ? { en: `${SITE}${href.en}`, ar: `${SITE}${href.ar}` } : null;
const ramadan = SEASONS.map((s) => ({
  hijriYear: s.hijriYear,
  gregorianYear: s.gregorianYear,
  firstFast: s.start,
  firstTaraweeh: milestones(s).find((m) => m.key === "taraweeh")?.date ?? null,
  lastTenNightsBegin: s.lastTenNights ?? null,
  night27Begins: s.qadr27 ?? null,
  eidAlFitr: s.eid ?? null,
  eidAlFitrAlt: s.eidAlt ?? null,
  estimateOnly: !s.eid,
  milestones: milestones(s).map((m) => ({
    key: m.key,
    date: m.date,
    label: m.label,
    note: m.note ?? null,
    url: abs(m.href),
  })),
}));
write("ramadan.json", {
  ...meta("Expected Ramadan dates (first fast, first taraweeh, last ten nights, 27th night, Eid al-Fitr) with related Quran Gate reading plans."),
  notes: [
    "Dates follow astronomical calculation and can move by a day with local moon sighting.",
    "Evening milestones (taraweeh, last ten nights, 27th night) begin at sunset on the date given.",
    "Seasons with estimateOnly: true have only an approximate first fast.",
  ],
  countdownUrl: { en: `${SITE}/ramadan-countdown`, ar: `${SITE}/ar/ramadan-countdown` },
  seasons: ramadan,
});

// ---------- remembrance ----------
const items: (RemembranceItem & { group?: string })[] = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "content/remembrance/items.json"), "utf8")
);
const pageFor = new Map(PAGES.map((p) => [p.itemId, p]));
/** "2:201" or "20:25–28" → the verse on its surah page (the site anchors each ayah). */
function verseUrl(ref: string) {
  const [s, a] = ref.split(":");
  const slug = surahs[Number(s) - 1].slug;
  const anchor = `#ayah-${parseInt(a, 10)}`;
  return { en: `${SITE}/surah/${slug}${anchor}`, ar: `${SITE}/ar/surah/${slug}${anchor}` };
}
const remembrance = items.map((i) => {
  const p = pageFor.get(i.id);
  // A du'a is verse text when it is graded "quran", or when its reference
  // leads with the verse and adds the hadith that recommends it ("Qur'an 2:201
  // · Sahih al-Bukhari 6389"). The takbirat cite verses for the practice but
  // use a Companion's wording, so they are not verse text.
  const verse = i.source.ref.match(/^Qur'?an\s+(\d+:\d+(?:[-–]\d+)?)/)?.[1];
  const fromQuran = i.source.grade === "quran" || (!!verse && !/wording from/i.test(i.source.ref));
  return {
    id: i.id,
    kind: i.kind,
    group: i.group ?? null,
    title: i.title,
    // Verse text and translations are not ours to redistribute: Quran-sourced
    // entries carry the reference and a link only.
    arabic: fromQuran ? null : i.arabic,
    transliteration: fromQuran ? null : i.transliteration,
    meaning: fromQuran ? null : i.meaning,
    virtue: i.virtue,
    isQuranVerse: fromQuran,
    quranRef: fromQuran ? (verse ?? null) : null,
    source: { ref: i.source.ref, refAr: i.source.refAr ?? null, grade: i.source.grade },
    repeat: i.counter?.phases.map((ph) => ph.target) ?? null,
    url: p
      ? { en: `${SITE}/${p.section}/${p.slug}`, ar: `${SITE}/ar/${p.section}/${p.slug}` }
      : fromQuran && verse
        ? verseUrl(verse)
        : { en: `${SITE}/${i.kind}`, ar: `${SITE}/ar/${i.kind}` },
  };
});
write("remembrance.json", {
  ...meta("Du'a and dhikr from the Quran Gate app library, each with its source and grade (Quran, sahih, hasan or a Companion report)."),
  notes: [
    "Only Quran, sahih and hasan sources (plus two clearly labelled Companion reports) are included.",
    "Entries sourced from the Quran give the verse reference and a link, not the verse text or a translation.",
    "Arabic text of hadith du'as is classical and public domain; transliterations, meanings and virtue summaries are Quran Gate's.",
  ],
  items: remembrance,
});

// ---------- khatam ----------
function schedule(days: number) {
  return Array.from({ length: days }, (_, d) => ({
    day: d + 1,
    pageStart: Math.round((d * TOTAL_PAGES) / days) + 1,
    pageEnd: Math.round(((d + 1) * TOTAL_PAGES) / days),
  }));
}
write("khatam.json", {
  ...meta("Khatam (complete Quran reading) schedules for 30, 60 and 365 days over the 604-page Madinah Mushaf, with a page range for each day."),
  totalPages: TOTAL_PAGES,
  totalJuz: TOTAL_JUZ,
  calculatorUrl: { en: `${SITE}/tools/khatam-calculator`, ar: `${SITE}/ar/tools/khatam-calculator` },
  plans: [30, 60, 365].map((days) => ({
    days,
    pagesPerDay: +(TOTAL_PAGES / days).toFixed(2),
    juzPerWeek: +((TOTAL_JUZ / days) * 7).toFixed(2),
    schedule: schedule(days),
  })),
});
