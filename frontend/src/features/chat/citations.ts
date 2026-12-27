// In code and formulas, "[2]" is an index and not a citation. The backend uses the same rule.
const PROTECTED = /(```[\s\S]*?```|`[^`\n]*`|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/;

function outsideCode(text: string, change: (text: string) => string): string {
  return text
    .split(PROTECTED)
    .map((part, i) => (i % 2 ? part : change(part)))
    .join("");
}

/** Turns "[2]" into a link that AnswerText draws as a page button. */
export const linkCitations = (text: string, count: number) =>
  outsideCode(text, (part) =>
    part.replace(/\[(\d+)\]/g, (mark, n) => (n >= 1 && n <= count ? `[${n}](#source-${n})` : mark)),
  );

/** For text that is still being written: its citations aren't matched to pages yet. */
export const withoutCitations = (text: string) =>
  outsideCode(text, (part) => part.replace(/\s*\[\d+(?:\s*,\s*\d+)*\]/g, "").replace(/\s*\[[\d,\s]*$/, ""));
