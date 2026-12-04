import type { Cell } from "./types";

const nf = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 1 });

export const num = (n: number) => nf.format(n);
export const rs = (n: number) => `Rs ${nf.format(Math.round(n))}`;

/** Show a table cell: money columns as rupees, numbers grouped, the rest as text. */
export function cell(key: string, v: Cell): string {
  if (v === null || v === undefined || v === "") return "–";
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "number") return /\brs\b|spent|amount|left/i.test(key) ? rs(v) : num(v);
  return String(v);
}

export const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Count messages: the same split rule as the Python side (numbered entries, blank-line blocks, or lines). */
export function countMessages(text: string): number {
  const t = text.replace(/\r\n/g, "\n").trim();
  if (!t) return 0;
  let expected = 1;
  for (const m of t.matchAll(/^[ \t]*(\d{1,3})(?:[.):|]|[ \t])/gm)) {
    if (Number(m[1]) === expected) expected++;
  }
  if (expected - 1 > 1) return expected - 1;
  const blocks = t.split(/\n\s*\n/).filter((p) => p.trim());
  if (blocks.length > 1) return blocks.length;
  return t.split("\n").filter((p) => p.trim()).length;
}
