/**
 * Design tokens for Mushafly iOS.
 *
 * The palettes are the web application's validated themes, carried over so the
 * native app reads as the same product. Each mushaf design owns a complete
 * palette for both brightnesses; the reader never places glass behind Arabic
 * text, so contrast is unaffected by the Liquid Glass navigation.
 */
export type Appearance = "light" | "dark";

export type Palette = {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  muted: string;
  accent: string;
  accentStrong: string;
  border: string;
  highlight: string;
  frameRule: string;
  glassTint: string;
};

export type MushafTheme = "plain" | "madinah" | "andalus" | "ottoman";

export const MUSHAF_THEMES: Array<{
  id: MushafTheme;
  label: string;
  description: string;
}> = [
  { id: "plain", label: "Plain", description: "No frame. The quiet page as it is." },
  {
    id: "madinah",
    label: "Madinah",
    description: "Emerald paper, gold leaf, rosette corners.",
  },
  { id: "andalus", label: "Andalus", description: "Aged parchment, bronze rules." },
  { id: "ottoman", label: "Ottoman", description: "Ivory and indigo, gilded frame." },
];

const LIGHT: Palette = {
  background: "#FAF8F3",
  surface: "#FFFFFF",
  surfaceMuted: "#F3EFE6",
  text: "#252821",
  muted: "#666A61",
  accent: "#426B55",
  accentStrong: "#2F5440",
  border: "#E7E3DA",
  highlight: "#EEE7D8",
  frameRule: "#E7E3DA",
  glassTint: "rgba(255,255,255,0.55)",
};

const DARK: Palette = {
  background: "#171916",
  surface: "#20231F",
  surfaceMuted: "#1C1F1B",
  text: "#F1EEE6",
  muted: "#B1B4AA",
  accent: "#A4C5A9",
  accentStrong: "#C4DEC7",
  border: "#383C35",
  highlight: "#2A2E28",
  frameRule: "#383C35",
  glassTint: "rgba(32,35,31,0.55)",
};

const MUSHAF_OVERRIDES: Record<
  Exclude<MushafTheme, "plain">,
  Record<Appearance, Partial<Palette>>
> = {
  madinah: {
    light: {
      background: "#F6F4E8",
      surface: "#FFFDF4",
      surfaceMuted: "#EEEADE",
      text: "#1E2A22",
      muted: "#55604F",
      accent: "#2C6242",
      accentStrong: "#214B33",
      border: "#E0DBC7",
      highlight: "#EEE5CA",
      frameRule: "#A9863F",
      glassTint: "rgba(246,244,232,0.62)",
    },
    dark: {
      background: "#121A15",
      surface: "#1A231C",
      surfaceMuted: "#17201A",
      text: "#EEE9DC",
      muted: "#AEB6A6",
      accent: "#A3CBAA",
      accentStrong: "#C3DFC6",
      border: "#2E3A31",
      highlight: "#232E25",
      frameRule: "#C2A15C",
      glassTint: "rgba(18,26,21,0.62)",
    },
  },
  andalus: {
    light: {
      background: "#F7EFE2",
      surface: "#FDF8EE",
      surfaceMuted: "#F0E5D3",
      text: "#2B211A",
      muted: "#695745",
      accent: "#84452C",
      accentStrong: "#67341F",
      border: "#E5D6BF",
      highlight: "#EFDFC5",
      frameRule: "#9C6A3C",
      glassTint: "rgba(247,239,226,0.62)",
    },
    dark: {
      background: "#1A1410",
      surface: "#231B15",
      surfaceMuted: "#1E1712",
      text: "#F3E9DB",
      muted: "#BFAE98",
      accent: "#E0A87E",
      accentStrong: "#F0C5A2",
      border: "#3A2E24",
      highlight: "#292018",
      frameRule: "#C49A6A",
      glassTint: "rgba(26,20,16,0.62)",
    },
  },
  ottoman: {
    light: {
      background: "#F4F2EA",
      surface: "#FDFCF7",
      surfaceMuted: "#EBE8DD",
      text: "#1C2532",
      muted: "#56606F",
      accent: "#2E4A79",
      accentStrong: "#22375C",
      border: "#DEDADB",
      highlight: "#E5E9F0",
      frameRule: "#A78843",
      glassTint: "rgba(244,242,234,0.62)",
    },
    dark: {
      background: "#131822",
      surface: "#1B212C",
      surfaceMuted: "#171D27",
      text: "#ECF0F6",
      muted: "#AEB7C7",
      accent: "#A9C0E8",
      accentStrong: "#C9D9F5",
      border: "#2C3546",
      highlight: "#222B39",
      frameRule: "#B99B59",
      glassTint: "rgba(19,24,34,0.62)",
    },
  },
};

export function resolvePalette(appearance: Appearance, mushaf: MushafTheme): Palette {
  const base = appearance === "dark" ? DARK : LIGHT;
  if (mushaf === "plain") return base;
  return { ...base, ...MUSHAF_OVERRIDES[mushaf][appearance] };
}

export const fonts = {
  arabic: "AmiriQuran",
  urdu: "NotoNastaliqUrdu",
  serif: "Georgia",
} as const;

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Tajweed colours, carried over from the validated web palette. */
export const TAJWEED_COLORS: Record<string, { light: string; dark: string }> = {
  hamzat_wasl: { light: "#7B4FA0", dark: "#C9A7F0" },
  madd_2: { light: "#1E5FA8", dark: "#8FB8EC" },
  madd_246: { light: "#176F73", dark: "#79C9CC" },
  madd_6: { light: "#A32E3C", dark: "#F08A96" },
  madd_munfasil: { light: "#2E6B3E", dark: "#8FCB9A" },
  madd_muttasil: { light: "#7A4A1E", dark: "#D6A66F" },
  ikhfa: { light: "#A14A22", dark: "#E8A47D" },
  ikhfa_shafawi: { light: "#7A5B12", dark: "#D9C06E" },
  ghunnah: { light: "#8B3A62", dark: "#E69AB8" },
  idghaam_ghunnah: { light: "#4A6B1A", dark: "#B5CE7A" },
  idghaam_no_ghunnah: { light: "#3D6B52", dark: "#8FC7A8" },
  idghaam_shafawi: { light: "#3B5F82", dark: "#9FBEDC" },
  idghaam_mutajanisayn: { light: "#66508C", dark: "#C3AFE3" },
  idghaam_mutaqaribayn: { light: "#8A4F6B", dark: "#DFA2BF" },
  iqlab: { light: "#A63A5B", dark: "#F093AC" },
  qalqalah: { light: "#A3402E", dark: "#F09884" },
  lam_shamsiyyah: { light: "#615846", dark: "#C0B49A" },
  silent: { light: "#6B6E66", dark: "#A9ACA3" },
};

export function tajweedColor(rule: string, appearance: Appearance): string {
  return TAJWEED_COLORS[rule]?.[appearance] ?? (appearance === "dark" ? "#B1B4AA" : "#666A61");
}
