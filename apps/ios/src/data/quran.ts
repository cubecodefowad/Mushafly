/**
 * Quran data access for the native reader.
 *
 * Every string here comes from the same pinned quranjson records the web app
 * ships under `public/quran`; `scripts/build-quran-data.mjs` only reshapes them.
 * Nothing is normalized, trimmed or regenerated for display.
 */
import metaJson from "./generated/surah-meta.json";
import sourceJson from "./generated/source.json";
import { SURAH_ASSETS } from "./generated/surah-assets";

/** [start, end, rule] measured against the displayed source string. */
export type TajweedRange = [number, number, string];

export type RawVerse = {
  /** 0 for the unnumbered Bismillah row. */
  n: number;
  ar: string;
  en: string;
  tw: TajweedRange[] | null;
  au?: string;
  sz?: number;
  unit?: string;
};

export type SurahData = {
  n: number;
  name: string;
  arabicName: string;
  verseCount: number;
  place: string;
  type: string;
  bismillah: boolean;
  verses: RawVerse[];
};

export type SurahMeta = {
  number: number;
  name: string;
  arabicName: string;
  verseCount: number;
  place: string;
  type: string;
  bismillah: boolean;
};

export type SourceInfo = {
  repository: string;
  commit: string;
  license: string;
  translations: Array<{
    languageCode: string;
    name: string;
    translator: string;
  }>;
  tanzilCount?: number;
  audio: { reciter: string; source: string; licenseUrl: string; bitrate?: string };
};

export const SURAH_META = metaJson as unknown as SurahMeta[];
export const SOURCE = sourceJson as SourceInfo;

export const TOTAL_VERSES = 6236;

const AUDIO_BASE = `https://raw.githubusercontent.com/semarketir/quranjson/${SOURCE.commit}/source/audio`;

export const pad3 = (value: number) => String(value).padStart(3, "0");

const cache = new Map<number, SurahData>();

export function getSurah(number: number): SurahData {
  if (!Number.isInteger(number) || number < 1 || number > 114) {
    throw new Error(`Invalid surah number: ${String(number)}`);
  }
  const cached = cache.get(number);
  if (cached) return cached;
  const data = SURAH_ASSETS[number];
  if (!data) throw new Error(`Surah ${number} is missing from the bundle`);
  cache.set(number, data);
  return data;
}

export function getMeta(number: number): SurahMeta {
  return SURAH_META[number - 1] ?? SURAH_META[0];
}

export function getVerse(surah: SurahData, verseNumber: number): RawVerse | undefined {
  return surah.verses.find((verse) => verse.n === verseNumber);
}

/** The pinned per-verse MP3. Its presence marks a verse as having audio. */
export function pinnedAudioUrl(surahNumber: number, file: string): string {
  return `${AUDIO_BASE}/${pad3(surahNumber)}/${encodeURIComponent(file)}`;
}

export function verseKey(verse: RawVerse): string {
  return `${verse.n}`;
}
