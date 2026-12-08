/**
 * Recitation sources, carried over from the web app.
 *
 * The default reciter streams one MP3 per verse from the pinned quranjson
 * mirror. Every other reciter streams from everyayah.com, which names each file
 * `<surah:3><ayah:3>.mp3` inside a folder per reciter. A reciter is only listed
 * if the audited manifest found every ayah file. Audio is online-only by
 * design: this port implements no downloads and no offline recitation.
 */
import manifest from "./generated/reciters.json";

export type ReciterKind = "hafs" | "warsh" | "translation";

export type Reciter = {
  id: string;
  name: string;
  bitrate: string | null;
  kind: ReciterKind;
  language: string;
  source: string;
  sourceUrl: string;
  folder: string | null;
  bismillahFiles: boolean;
};

export const RECITERS = manifest as Reciter[];

export const DEFAULT_RECITER = "ghamadi";

const BY_ID = new Map(RECITERS.map((reciter) => [reciter.id, reciter]));

export function isReciterId(value: unknown): value is string {
  return typeof value === "string" && BY_ID.has(value);
}

export function reciterInfo(id: string): Reciter {
  return BY_ID.get(id) ?? RECITERS[0];
}

export const RECITER_GROUPS: Array<{ kind: ReciterKind; label: string; note: string }> = [
  {
    kind: "hafs",
    label: "Arabic — Hafs",
    note: "Matches the Arabic text shown in the reader.",
  },
  {
    kind: "warsh",
    label: "Warsh reading",
    note: "A different reading; the Arabic text shown is Hafs.",
  },
  {
    kind: "translation",
    label: "Translated recitations",
    note: "The recitation follows a translation, not the Arabic ayah.",
  },
];

export const ACTIVE_GROUPS = RECITER_GROUPS.filter((group) =>
  RECITERS.some((reciter) => reciter.kind === group.kind),
);

const pad3 = (value: number) => String(value).padStart(3, "0");

export function everyayahUrl(folder: string, surah: number, verse: number): string {
  return `https://everyayah.com/data/${folder}/${pad3(surah)}${pad3(verse)}.mp3`;
}

/**
 * Resolves the MP3 for one verse. The pinned URL stays authoritative for the
 * default reciter and is what marks a verse as having audio at all.
 */
export function recitationUrl(
  reciter: string,
  surah: number,
  verse: number,
  pinnedUrl: string | null,
): string | null {
  if (!pinnedUrl) return null;
  const info = reciterInfo(reciter);
  if (!info.folder) return pinnedUrl;
  if (verse === 0 && !info.bismillahFiles) return everyayahUrl(info.folder, 1, 1);
  return everyayahUrl(info.folder, surah, verse);
}
