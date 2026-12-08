/**
 * Translation registry and on-device dataset extraction.
 *
 * English (Itani) is bundled inside each surah record, as on the web reader.
 * Every other dataset — 65 Tanzil translations plus the two quranjson ones —
 * ships as a compressed archive and is extracted once into the app's document
 * directory the first time it is selected. That keeps all 68 datasets available
 * offline without putting 109 MB of JSON inside the JavaScript bundle.
 */
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";
import { strFromU8, unzipSync } from "fflate";
import registry from "./generated/translations.json";
import { TRANSLATION_ARCHIVES } from "./generated/translation-assets";
import { getSurah, pad3 } from "./quran";

export type TranslationInfo = {
  languageCode: string;
  id: string;
  label: string;
  name: string;
  shortName?: string;
  translator: string;
  source: string;
  lastUpdate?: string;
  direction: "ltr" | "rtl";
  htmlLang?: string;
  language?: string;
  group?: string;
  rows?: number;
};

export const TRANSLATIONS = registry as TranslationInfo[];
export const DEFAULT_TRANSLATION = TRANSLATIONS[0]?.languageCode ?? "en";
export const DEFAULT_TRANSLATION_INFO = TRANSLATIONS[0];

export function isTranslationLanguage(value: unknown): value is string {
  return typeof value === "string" && TRANSLATIONS.some((item) => item.languageCode === value);
}

export function translationInfo(languageCode: string): TranslationInfo {
  return (
    TRANSLATIONS.find((item) => item.languageCode === languageCode) ?? TRANSLATIONS[0]
  );
}

export function translationLabel(info: TranslationInfo): string {
  return info.shortName ?? info.name;
}

export type TranslationGroup = { label: string; translations: TranslationInfo[] };

export function groupedTranslations(): TranslationGroup[] {
  const groups: TranslationGroup[] = [];
  for (const translation of TRANSLATIONS) {
    const label = translation.group ?? translation.language ?? translation.label;
    let group = groups.find((candidate) => candidate.label === label);
    if (!group) {
      group = { label, translations: [] };
      groups.push(group);
    }
    group.translations.push(translation);
  }
  return groups;
}

export type TranslatedVerses = Record<number, string>;

const memory = new Map<string, TranslatedVerses>();
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function decodeBase64(input: string): Uint8Array {
  if (typeof globalThis.atob === "function") {
    const binary = globalThis.atob(input.replace(/\s/g, ""));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  }
  const clean = input.replace(/[^A-Za-z0-9+/=]/g, "");
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let buffer = 0;
  let bits = 0;
  let offset = 0;
  for (const char of clean) {
    if (char === "=") break;
    const value = B64.indexOf(char);
    if (value < 0) continue;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[offset++] = (buffer >> bits) & 0xff;
    }
  }
  return bytes.subarray(0, offset);
}

const translationRoot = `${FileSystem.documentDirectory ?? ""}translations/`;

async function ensureDataset(languageCode: string): Promise<string> {
  const dir = `${translationRoot}${languageCode}/`;
  const probe = `${dir}001.json`;
  const info = await FileSystem.getInfoAsync(probe);
  if (info.exists) return dir;

  const moduleId = TRANSLATION_ARCHIVES[languageCode];
  if (!moduleId) throw new Error("This translation is not available offline.");

  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const files = unzipSync(decodeBase64(base64));

  for (const [name, data] of Object.entries(files)) {
    if (!/^\d{3}\.json$/.test(name)) continue;
    await FileSystem.writeAsStringAsync(`${dir}${name}`, strFromU8(data));
  }
  return dir;
}

export async function loadTranslation(
  languageCode: string,
  surahNumber: number,
): Promise<TranslatedVerses> {
  const cacheKey = `${languageCode}:${surahNumber}`;
  const cached = memory.get(cacheKey);
  if (cached) return cached;

  if (languageCode === "en") {
    const verses: TranslatedVerses = {};
    for (const verse of getSurah(surahNumber).verses) verses[verse.n] = verse.en;
    memory.set(cacheKey, verses);
    return verses;
  }

  const dir = await ensureDataset(languageCode);
  const raw = await FileSystem.readAsStringAsync(`${dir}${pad3(surahNumber)}.json`);
  const payload = JSON.parse(raw) as { verse?: Record<string, string> };
  const verses: TranslatedVerses = {};
  for (const [key, text] of Object.entries(payload.verse ?? {})) {
    const number = Number(key.replace("verse_", ""));
    if (Number.isInteger(number) && typeof text === "string") verses[number] = text;
  }
  memory.set(cacheKey, verses);
  return verses;
}

/** True when a dataset has already been extracted to local storage. */
export async function isDatasetInstalled(languageCode: string): Promise<boolean> {
  if (languageCode === "en") return true;
  const info = await FileSystem.getInfoAsync(`${translationRoot}${languageCode}/001.json`);
  return info.exists;
}

export { translationRoot };
