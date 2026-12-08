/**
 * Strict Tajweed range renderer, ported unchanged from the web application.
 *
 * It never rewrites the Arabic string. If the source annotations cannot be
 * applied faithfully — out of bounds, overlapping, unknown rule, or a failed
 * final concatenation guard — the verse is returned as plain text with an
 * explicit reason instead of a guessed or partial overlay.
 */
import type { TajweedRange } from "./quran";

export type RenderSegment = { text: string; rule?: string };

export type TajweedReason =
  | "out-of-bounds"
  | "overlap"
  | "unknown-rule"
  | "alignment"
  | "missing-annotations";

export type TajweedRender = {
  status: "ok" | "none" | "unavailable";
  reason?: TajweedReason;
  segments: RenderSegment[];
  appliedRules: string[];
};

const BOM = "\uFEFF";

export function renderTajweed(
  sourceText: string,
  ranges: TajweedRange[] | null | undefined,
  knownRules: ReadonlySet<string>,
): TajweedRender {
  const plain: TajweedRender = {
    status: "none",
    segments: [{ text: sourceText }],
    appliedRules: [],
  };

  if (!Array.isArray(ranges)) {
    return {
      status: "unavailable",
      reason: "missing-annotations",
      segments: [{ text: sourceText }],
      appliedRules: [],
    };
  }
  if (ranges.length === 0) return plain;

  // The single known BOM artifact in 1:1 is measured without its prefix.
  const shift = sourceText.startsWith(BOM) ? 1 : 0;
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);

  let cursor = 0;
  const segments: RenderSegment[] = [];
  const applied = new Set<string>();

  for (const range of sorted) {
    const start = range[0] + shift;
    const end = range[1] + shift;
    const rule = range[2];

    if (
      !Number.isInteger(range[0]) ||
      !Number.isInteger(range[1]) ||
      start < 0 ||
      end > sourceText.length ||
      start >= end
    ) {
      return unavailable(sourceText, "out-of-bounds");
    }
    if (!knownRules.has(rule)) return unavailable(sourceText, "unknown-rule");
    if (start < cursor) return unavailable(sourceText, "overlap");

    if (start > cursor) segments.push({ text: sourceText.slice(cursor, start) });
    segments.push({ text: sourceText.slice(start, end), rule });
    applied.add(rule);
    cursor = end;
  }

  if (cursor < sourceText.length) segments.push({ text: sourceText.slice(cursor) });
  if (segments.map((segment) => segment.text).join("") !== sourceText) {
    return unavailable(sourceText, "alignment");
  }

  return { status: "ok", segments, appliedRules: [...applied] };
}

function unavailable(sourceText: string, reason: TajweedReason): TajweedRender {
  return {
    status: "unavailable",
    reason,
    segments: [{ text: sourceText }],
    appliedRules: [],
  };
}
