/**
 * Search over the derived index. The same normalization policy as the web app:
 * matching happens on a derived copy, and the displayed Quranic string is never
 * altered. Excerpts are cut from the original text so diacritics are intact.
 */
import type { SearchEntry } from "./search-types";

export type { SearchEntry };
export type SearchMode = "all" | "arabic" | "english";
export type SearchMatch = { entry: SearchEntry; score: number; matched: SearchMode };

const ARABIC_MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF]/u;

const ARABIC_LETTER_MAP: Record<string, string> = {
  "\u0622": "\u0627",
  "\u0623": "\u0627",
  "\u0625": "\u0627",
  "\u0671": "\u0627",
  "\u0649": "\u064A",
  "\u0629": "\u0647",
  "\u0624": "\u0648",
  "\u0626": "\u064A",
  "\u0621": "",
};

function isKeepable(code: number): boolean {
  return (
    (code >= 0x0621 && code <= 0x064a) ||
    (code >= 0x0660 && code <= 0x0669) ||
    (code >= 0x06f0 && code <= 0x06f9) ||
    (code >= 0x0030 && code <= 0x0039) ||
    (code >= 0x0041 && code <= 0x005a) ||
    (code >= 0x0061 && code <= 0x007a) ||
    code === 0x0020
  );
}

export type Normalized = { text: string; map: number[] };

export function normalizeWithMap(source: string): Normalized {
  let text = "";
  const map: number[] = [];
  let lastWasSpace = true;

  for (let i = 0; i < source.length; ) {
    const ascii = source.charCodeAt(i);
    if (ascii < 0x80) {
      if (ascii === 0x20) {
        if (!lastWasSpace) {
          text += " ";
          map.push(i);
          lastWasSpace = true;
        }
        i += 1;
        continue;
      }
      const letter =
        ascii >= 0x61 && ascii <= 0x7a ? ascii : ascii >= 0x41 && ascii <= 0x5a ? ascii + 0x20 : 0;
      if (letter || (ascii >= 0x30 && ascii <= 0x39)) {
        text += String.fromCharCode(letter || ascii);
        map.push(i);
        lastWasSpace = false;
      } else if (!lastWasSpace) {
        text += " ";
        map.push(i);
        lastWasSpace = true;
      }
      i += 1;
      continue;
    }

    const codePoint = source.codePointAt(i);
    if (codePoint === undefined) break;
    const char = String.fromCodePoint(codePoint);
    const width = char.length;

    if (width === 1 && ARABIC_MARKS.test(char)) {
      i += width;
      continue;
    }

    let mapped = char;
    if (width === 1 && ARABIC_LETTER_MAP[char] !== undefined) {
      mapped = ARABIC_LETTER_MAP[char];
    } else if (!isKeepable(codePoint)) {
      mapped = char
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .toLowerCase();
      mapped = mapped.replace(/[^a-z0-9\u0621-\u064a]/gu, " ");
    } else {
      mapped = char.toLowerCase();
    }

    if (mapped === "") {
      i += width;
      continue;
    }

    for (const outChar of mapped) {
      if (outChar === " ") {
        if (lastWasSpace) continue;
        lastWasSpace = true;
      } else {
        lastWasSpace = false;
      }
      text += outChar;
      map.push(i);
    }
    i += width;
  }

  const trimmed = text.trim();
  return { text: trimmed, map: map.slice(0, trimmed.length) };
}

export function normalize(text: string): string {
  return normalizeWithMap(text).text;
}

export function excerptFor(text: string, normalizedQuery: string, maxLength = 170): string {
  const { text: normalized, map } = normalizeWithMap(text);
  const hit = normalizedQuery ? normalized.indexOf(normalizedQuery) : -1;

  if (hit < 0 || text.length <= maxLength) {
    return text.length <= maxLength ? text : `${text.slice(0, maxLength).trimEnd()}…`;
  }

  const sourceIndex = map[hit] ?? 0;
  let start = Math.max(0, sourceIndex - Math.floor(maxLength * 0.3));
  let end = Math.min(text.length, start + maxLength);
  if (end === text.length) start = Math.max(0, end - maxLength);

  if (start > 0) {
    const space = text.indexOf(" ", start);
    if (space !== -1 && space < sourceIndex) start = space + 1;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(" ", end);
    if (space > sourceIndex) end = space;
  }

  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

export function searchQuran(
  entries: SearchEntry[],
  rawQuery: string,
  mode: SearchMode = "all",
  limit = 60,
): { matches: SearchMatch[]; total: number } {
  const query = normalize(rawQuery);
  if (query.length < 2) return { matches: [], total: 0 };
  const tokens = query.split(" ").filter(Boolean);
  const matches: SearchMatch[] = [];

  for (const entry of entries) {
    const fields: Array<{ text: string; matched: SearchMode }> =
      mode === "arabic"
        ? [{ text: entry.na, matched: "arabic" }]
        : mode === "english"
          ? [{ text: entry.nt, matched: "english" }]
          : [
              { text: entry.na, matched: "arabic" },
              { text: entry.nt, matched: "english" },
            ];

    let best = 0;
    let matched: SearchMode = fields[0].matched;
    const combined = fields.map((field) => field.text).join(" ");

    for (const field of fields) {
      const index = field.text.indexOf(query);
      if (index >= 0) {
        const score = 1000 - Math.min(index, 900);
        if (score > best) {
          best = score;
          matched = field.matched;
        }
      }
    }

    if (best === 0 && tokens.length > 1 && tokens.every((token) => combined.includes(token))) {
      best = 300 + Math.min(tokens.length, 20);
      matched = fields[0].matched;
    }

    if (best > 0) matches.push({ entry, score: best, matched });
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.entry.s !== b.entry.s) return a.entry.s - b.entry.s;
    return a.entry.v - b.entry.v;
  });

  return { matches: matches.slice(0, limit), total: matches.length };
}

export type SearchIndex = {
  source: { repository: string; commit: string };
  entries: SearchEntry[];
};

let indexCache: SearchIndex | null = null;

/** The derived index is loaded only when a search is actually made. */
export function loadSearchIndex(): SearchIndex {
  if (indexCache) return indexCache;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const raw = require("./generated/search-index.json") as SearchIndex;
  indexCache = raw;
  return raw;
}
