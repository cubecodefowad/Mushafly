import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TANZIL_EXCLUDED, TANZIL_TRANSLATIONS } from "@/data/translations";
import surahMetaJson from "@/data/generated/surah-meta.json";

const TRANSLATION_ROOT = path.join(process.cwd(), "public", "quran", "translation");
const pad3 = (n: number) => String(n).padStart(3, "0");

type TranslationFile = {
  name: string;
  index: string;
  verse: Record<string, string>;
  count: number;
};

const surahMeta = surahMetaJson as Array<{ number: number; verseCount: number }>;

function readTranslation(id: string, surah: number): TranslationFile {
  return JSON.parse(
    fs.readFileSync(path.join(TRANSLATION_ROOT, id, `${pad3(surah)}.json`), "utf8"),
  ) as TranslationFile;
}

describe("Tanzil translation datasets", () => {
  it("registers the one integrated dataset and keeps exclusions explicit", () => {
    expect(TANZIL_TRANSLATIONS.map((entry) => entry.id)).toEqual(["en.sahih"]);
    expect(TANZIL_TRANSLATIONS[0].translator).toBe("Saheeh International");
    expect(TANZIL_EXCLUDED).toEqual([]);
  });

  it("stores 114 surah files and 6,236 non-empty verses", () => {
    for (const translation of TANZIL_TRANSLATIONS) {
      const dir = path.join(TRANSLATION_ROOT, translation.languageCode);
      expect(fs.existsSync(dir), translation.id).toBe(true);
      const files = fs.readdirSync(dir).filter((file) => file.endsWith(".json"));
      expect(files, translation.id).toHaveLength(114);

      let rows = 0;
      for (const meta of surahMeta) {
        const data = readTranslation(translation.languageCode, meta.number);
        expect(data.index, `${translation.id} ${meta.number}`).toBe(pad3(meta.number));
        expect(data.count, `${translation.id} ${meta.number}`).toBe(meta.verseCount);

        const keys = Object.keys(data.verse);
        expect(keys, `${translation.id} ${meta.number}`).toHaveLength(meta.verseCount);
        for (let verse = 1; verse <= meta.verseCount; verse++) {
          const text = data.verse[`verse_${verse}`];
          expect(typeof text, `${translation.id} ${meta.number}:${verse}`).toBe("string");
          expect(text.length, `${translation.id} ${meta.number}:${verse}`).toBeGreaterThan(0);
          expect(text.includes("\uFFFD"), `${translation.id} ${meta.number}:${verse}`).toBe(
            false,
          );
          rows++;
        }
      }
      expect(rows, translation.id).toBe(6236);
    }
  });

  it("preserves the Saheeh International source text exactly", () => {
    expect(readTranslation("en.sahih", 1).verse.verse_1).toBe(
      "In the name of Allah, the Entirely Merciful, the Especially Merciful.",
    );
    expect(readTranslation("en.sahih", 1).verse.verse_7).toBe(
      "The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.",
    );
  });

  it("keeps the dataset left-to-right English", () => {
    for (const translation of TANZIL_TRANSLATIONS) {
      expect(translation.direction, translation.id).toBe("ltr");
      expect(translation.htmlLang, translation.id).toBe("en");
    }
  });
});
