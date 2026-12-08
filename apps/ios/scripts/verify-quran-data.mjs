#!/usr/bin/env node
/**
 * Release-blocking check for the ported data.
 *
 * Compares the bundled native records against the pinned runtime copies under
 * `public/quran` (the same files the web reader serves) field by field, then
 * runs both Tajweed renderers — the web original and the iOS port — over all
 * 6,348 rows and requires identical segments. Any difference fails the run.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, "..");
const repoRoot = path.resolve(appRoot, "../..");
const quranRoot = path.join(repoRoot, "public", "quran");
const require = createRequire(import.meta.url);

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const pad3 = (n) => String(n).padStart(3, "0");
const fail = (message) => {
  console.error(`FAIL ${message}`);
  process.exitCode = 1;
};

const meta = readJson(path.join(appRoot, "src", "data", "generated", "surah-meta.json"));
if (meta.length !== 114) fail(`surah count ${meta.length}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "mushafly-verify-"));
function compile(source, outDir) {
  // Both renderers import only types; strip that line so each file can be
  // compiled standalone without a project path alias.
  const text = fs
    .readFileSync(source, "utf8")
    .split("\n")
    .map((line) => {
      if (!line.startsWith("import type")) return line;
      if (line.includes("./quran")) {
        return "type TajweedRange = [number, number, string];";
      }
      return [
        "type RenderSegment = { text: string; rule?: string };",
        'type TajweedReason = "out-of-bounds" | "overlap" | "unknown-rule" | "alignment" | "missing-annotations";',
        "type TajweedRender = {",
        '  status: "ok" | "none" | "unavailable";',
        "  reason?: TajweedReason;",
        "  segments: RenderSegment[];",
        "  appliedRules: string[];",
        "};",
      ].join("\n");
    })
    .join("\n");
  const standalone = path.join(temp, `${path.basename(outDir)}-tajweed.ts`);
  fs.writeFileSync(standalone, text);
  execFileSync(
    path.join(appRoot, "node_modules", ".bin", "tsc"),
    [
      standalone,
      "--ignoreConfig",
      "--outDir",
      outDir,
      "--module",
      "commonjs",
      "--target",
      "es2022",
      "--skipLibCheck",
      "--moduleResolution",
      "node",
      "--ignoreDeprecations",
      "6.0",
    ],
    { cwd: appRoot, stdio: "inherit" },
  );
  return require(path.join(outDir, `${path.basename(outDir)}-tajweed.js`));
}
const webTajweed = compile(path.join(repoRoot, "src", "data", "tajweed.ts"), path.join(temp, "web"));
const iosTajweed = compile(path.join(appRoot, "src", "data", "tajweed.ts"), path.join(temp, "ios"));

// Known rule identifiers are derived from the source annotations themselves,
// so the comparison does not depend on a hand-copied list.

let rows = 0;
let numbered = 0;
let bismillahRows = 0;
let tajweedOk = 0;
const statuses = new Map();

for (const surah of meta) {
  const file = pad3(surah.number);
  const sourceArabic = readJson(path.join(quranRoot, "surah", `${file}.json`));
  const sourceEnglish = readJson(path.join(quranRoot, "translation", "en", `${file}.json`));
  const sourceTajweed = readJson(path.join(quranRoot, "tajweed", `${file}.json`));
  const sourceAudio = readJson(path.join(quranRoot, "audio", file, "index.json"));
  const bundled = readJson(
    path.join(appRoot, "src", "data", "generated", "surahs", `${file}.json`),
  );

  if (bundled.n !== surah.number) fail(`surah identity ${file}`);
  if (bundled.verses.length !== Object.keys(sourceArabic.verse).length) {
    fail(`row count ${file}`);
  }

  const knownRules = new Set();
  for (const ranges of Object.values(sourceTajweed.verse ?? {})) {
    if (Array.isArray(ranges)) for (const range of ranges) knownRules.add(range.rule);
  }

  for (const verse of bundled.verses) {
    const key = `verse_${verse.n}`;
    rows++;
    if (verse.n === 0) bismillahRows++;
    else numbered++;

    if (verse.ar !== sourceArabic.verse[key]) fail(`Arabic differs ${file}:${verse.n}`);
    if (verse.en !== sourceEnglish.verse[key]) fail(`English differs ${file}:${verse.n}`);

    const sourceRanges = sourceTajweed.verse[key] ?? null;
    const bundledRanges = verse.tw ?? null;
    const sourceTuples = Array.isArray(sourceRanges)
      ? sourceRanges.map((range) => [range.start, range.end, range.rule])
      : null;
    if (JSON.stringify(sourceTuples) !== JSON.stringify(bundledRanges)) {
      fail(`Tajweed ranges differ ${file}:${verse.n}`);
    }

    const sourceAudioFile = sourceAudio.verse?.[key]?.file ?? null;
    if ((verse.au ?? null) !== sourceAudioFile) fail(`Audio mapping differs ${file}:${verse.n}`);

    const webInput = Array.isArray(bundledRanges)
      ? bundledRanges.map(([start, end, rule]) => ({ start, end, rule }))
      : bundledRanges;
    const web = webTajweed.renderTajweed(verse.ar, webInput, { knownRules });
    const ios = iosTajweed.renderTajweed(verse.ar, bundledRanges, knownRules);
    if (JSON.stringify(web) !== JSON.stringify(ios)) {
      fail(`Renderer differs ${file}:${verse.n}`);
    }
    if (web.status === "ok") {
      tajweedOk++;
      if (web.segments.map((segment) => segment.text).join("") !== verse.ar) {
        fail(`Tajweed concat ${file}:${verse.n}`);
      }
    }
    statuses.set(web.status, (statuses.get(web.status) ?? 0) + 1);
  }
}

if (rows !== 6348) fail(`expected 6,348 rows, got ${rows}`);
if (numbered !== 6236) fail(`expected 6,236 numbered verses, got ${numbered}`);
if (bismillahRows !== 112) fail(`expected 112 Bismillah rows, got ${bismillahRows}`);

const translations = readJson(path.join(appRoot, "src", "data", "generated", "translations.json"));
if (translations.length !== 68) fail(`translation datasets ${translations.length}`);
if (new Set(translations.map((item) => item.languageCode)).size !== 68) {
  fail("duplicate translation codes");
}
const reciters = readJson(path.join(appRoot, "src", "data", "generated", "reciters.json"));
if (reciters.length !== 71) fail(`reciters ${reciters.length}`);

const archiveDir = path.join(appRoot, "assets", "quran", "translations");
const archives = fs.readdirSync(archiveDir).filter((name) => name.endsWith(".zip"));
if (archives.length !== 68) fail(`translation archives ${archives.length}`);
for (const dataset of translations) {
  if (!archives.includes(`${dataset.languageCode}.zip`)) {
    fail(`missing archive for ${dataset.languageCode}`);
  }
}

const { unzipSync, strFromU8 } = require("fflate");
let translationRows = 0;
for (const dataset of translations) {
  const archive = fs.readFileSync(path.join(archiveDir, `${dataset.languageCode}.zip`));
  const entries = unzipSync(archive);
  const names = Object.keys(entries).filter((name) => name.endsWith(".json"));
  if (names.length !== 114) fail(`${dataset.languageCode}: ${names.length} files in archive`);
  for (const name of names) {
    const translated = JSON.parse(strFromU8(entries[name]));
    const source = readJson(
      path.join(quranRoot, "translation", dataset.languageCode, name),
    );
    if (JSON.stringify(translated.verse) !== JSON.stringify(source.verse)) {
      fail(`${dataset.languageCode}/${name}: corpus differs from pinned source`);
    }
    translationRows += Object.keys(source.verse).length;
  }
}

const index = readJson(path.join(appRoot, "src", "data", "generated", "search-index.json"));
if (index.entries.length !== 6236) fail(`search index entries ${index.entries.length}`);

console.log(
  [
    `rows verified: ${rows} (${numbered} numbered + ${bismillahRows} Bismillah)`,
    `Tajweed rendered: ${tajweedOk} exact, ${statuses.get("unavailable") ?? 0} flagged unavailable, ${statuses.get("none") ?? 0} with no annotations`,
    `translations: ${translations.length} archives, ${translationRows.toLocaleString()} verse rows identical to source`,
    `reciters: ${reciters.length}`,
    `search entries: ${index.entries.length}`,
    process.exitCode ? "VERIFICATION FAILED" : "all checks passed",
  ].join("\n"),
);
