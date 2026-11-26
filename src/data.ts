import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The open dataset ships next to dist/ in the npm package. */
export const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");

export const DATASETS = ["surahs", "juz", "ramadan", "remembrance", "khatam"] as const;
export type DatasetName = (typeof DATASETS)[number];

type L<T = string> = { en: T; ar: T };

export interface Surah {
  number: number;
  slug: string;
  name: string;
  nameAr: string;
  aka: string[];
  meaning: string;
  revelation: "Meccan" | "Medinan";
  ayahCount: number;
  juzStart: number;
  juzEnd: number;
  pageStart: number;
  pageEnd: number;
  readingMinutes: number;
  summary: L<string | null>;
  virtues: { text: string; source: string }[];
  weakNote: string | null;
  url: L;
}

export interface JuzEdge {
  surah: number;
  ayah: number;
  surahName: string;
  ref: string;
}

export interface Juz {
  number: number;
  nameAr: string;
  nameEn: string | null;
  start: JuzEdge;
  end: JuzEdge;
  ayahCount: number;
  pageStart: number;
  pageEnd: number;
  surahs: number[];
  readingMinutes: number;
  url: L;
}

export interface RamadanSeason {
  hijriYear: number;
  gregorianYear: number;
  firstFast: string;
  firstTaraweeh: string | null;
  lastTenNightsBegin: string | null;
  night27Begins: string | null;
  eidAlFitr: string | null;
  eidAlFitrAlt: string | null;
  estimateOnly: boolean;
  milestones: { key: string; date: string; label: L; note: L | null; url: L | null }[];
}

export interface RemembranceItem {
  id: string;
  kind: "dua" | "dhikr";
  group: string | null;
  title: L;
  arabic: string | null;
  transliteration: string | null;
  meaning: L | null;
  virtue: L;
  isQuranVerse: boolean;
  quranRef: string | null;
  source: { ref: string; refAr: string | null; grade: "quran" | "sahih" | "hasan" | "athar" };
  repeat: number[] | null;
  url: L;
}

export interface Meta {
  name: string;
  description: string;
  license: string;
  licenseUrl: string;
  attribution: string;
  source: string;
  generated: string;
  notes?: string[];
}

export interface Datasets {
  surahs: Meta & { surahs: Surah[] };
  juz: Meta & { juz: Juz[] };
  ramadan: Meta & { countdownUrl: L; seasons: RamadanSeason[] };
  remembrance: Meta & { items: RemembranceItem[] };
  khatam: Meta & { totalPages: number; totalJuz: number; calculatorUrl: L };
}

const cache = new Map<DatasetName, unknown>();

export function rawDataset(name: DatasetName): string {
  return fs.readFileSync(path.join(DATA_DIR, `${name}.json`), "utf8");
}

export function load<K extends DatasetName>(name: K): Datasets[K] {
  if (!cache.has(name)) cache.set(name, JSON.parse(rawDataset(name)));
  return cache.get(name) as Datasets[K];
}
