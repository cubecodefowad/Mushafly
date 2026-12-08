/** Interface metadata for the 18 Tajweed rule identifiers in the source data. */
export type TajweedRuleInfo = {
  label: string;
  description: string;
};

export const TAJWEED_RULES: Record<string, TajweedRuleInfo> = {
  hamzat_wasl: {
    label: "Hamzat al-Wasl",
    description: "Connecting hamzah, normally elided when reading continues.",
  },
  madd_2: { label: "Madd · 2 counts", description: "Natural elongation held for two counts." },
  madd_246: {
    label: "Madd · 2, 4 or 6",
    description: "Elongation whose length depends on the reading context.",
  },
  madd_6: { label: "Madd · 6 counts", description: "Necessary elongation held for six counts." },
  madd_munfasil: {
    label: "Madd Munfasil",
    description: "Separated elongation across a word boundary.",
  },
  madd_muttasil: {
    label: "Madd Muttasil",
    description: "Connected elongation within a single word.",
  },
  ikhfa: { label: "Ikhfa", description: "Partial nasal concealment of a noon or tanween." },
  ikhfa_shafawi: { label: "Ikhfa Shafawi", description: "Labial concealment of a meem before baa." },
  ghunnah: { label: "Ghunnah", description: "Nasal resonance on a doubled noon or meem." },
  idghaam_ghunnah: { label: "Idghaam with Ghunnah", description: "Merging with nasal resonance." },
  idghaam_no_ghunnah: {
    label: "Idghaam without Ghunnah",
    description: "Merging without nasal resonance.",
  },
  idghaam_shafawi: { label: "Idghaam Shafawi", description: "Labial merging of a meem." },
  idghaam_mutajanisayn: {
    label: "Idghaam Mutajanisayn",
    description: "Merging of letters that share a point of articulation.",
  },
  idghaam_mutaqaribayn: {
    label: "Idghaam Mutaqaribayn",
    description: "Merging of letters with nearby articulation points.",
  },
  iqlab: { label: "Iqlab", description: "Conversion of noon or tanween to a meem sound." },
  qalqalah: { label: "Qalqalah", description: "Echoing articulation of a quiet letter." },
  lam_shamsiyyah: { label: "Lam Shamsiyyah", description: "Assimilated solar lam, not pronounced." },
  silent: { label: "Silent", description: "A letter the source marks as not pronounced." },
};

export const KNOWN_RULES = new Set(Object.keys(TAJWEED_RULES));

export function ruleInfo(rule: string): TajweedRuleInfo {
  return (
    TAJWEED_RULES[rule] ?? {
      label: rule,
      description: "Rule identifier supplied by the source dataset.",
    }
  );
}

/** The pause and prostration signs printed in the Uthmani text, explained. */
export const TEXT_MARKS: Array<{
  glyph: string;
  name: string;
  short: string;
}> = [
  { glyph: "\u06D6", name: "Wasl awlā", short: "Continue if you can" },
  { glyph: "\u06D7", name: "Waqf awlā", short: "Stop if you can" },
  { glyph: "\u06D8", name: "Waqf lāzim", short: "Stop here" },
  { glyph: "\u06D9", name: "Lā waqf", short: "Do not stop" },
  { glyph: "\u06DA", name: "Waqf jā'iz", short: "Stop or continue" },
  { glyph: "\u06DB", name: "Mu'ānaqah", short: "Stop at one, not both" },
  { glyph: "\u06DC", name: "Saktah", short: "Pause without breathing" },
  { glyph: "\u06DE", name: "Rub' al-ḥizb", short: "Quarter-hizb divider" },
  { glyph: "\u06E9", name: "Sajdah", short: "Verse of prostration" },
];
