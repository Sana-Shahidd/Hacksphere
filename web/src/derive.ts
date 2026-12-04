import { plural, type T } from "./i18n";
import type { Message, Result } from "./types";

export type Status = "applied" | "rejected" | "superseded" | "manual" | "ignored";

export const STATUS_PILL: Record<Status, string> = {
  applied: "",
  rejected: "bad",
  superseded: "warn",
  manual: "warn",
  ignored: "info",
};

export interface Row {
  m: Message;
  status: Status;
  /** Rule reasons from the planner (kept in English: they quote rules and numbers). */
  reasons: string;
}

/** What each message did to the plan. */
export function messageRows(r: Result): Row[] {
  return r.messages.map((m) => {
    const rej = r.rejected.filter((x) => x.msg === m.id);
    const reasons = rej.map((x) => x.reason).join(" ");
    const manual = r.plan.unenforced.some((u) => u.msg === m.id);
    if (!m.relevant) return { m, status: "ignored", reasons };
    if (rej.some((x) => /rule broken|returned nothing/i.test(x.reason))) return { m, status: "rejected", reasons };
    if (manual) return { m, status: "manual", reasons };
    if (rej.length) return { m, status: "superseded", reasons };
    return { m, status: "applied", reasons };
  });
}

/** The "why" line under a message, in the UI language. */
export function whyText(row: Row, t: T) {
  const { m, status, reasons } = row;
  if (status === "ignored") return t("why_ignored");
  if (status === "manual") return `${t("why_manual")} ${reasons}`.trim();
  if (status !== "applied") return reasons;
  const types = [...new Set(m.facts.map((f) => f.type))].join(", ");
  return plural(t, "why_applied", m.facts.length, { types });
}

export function totals(r: Result) {
  const funds = r.plan.funds;
  const spent = funds.reduce((s, f) => s + f.spent, 0);
  const amount = funds.reduce((s, f) => s + f.amount, 0);
  const checks = Object.entries(r.plan.checks);
  const passed = checks.filter(([, ok]) => ok).length;
  const tokens = r.trace.reduce((s, c) => s + (c.usage?.total_tokens ?? 0), 0);
  const calls = r.trace.filter((c) => !c.output.includes("[CALL FAILED")).length;
  return { spent, amount, left: amount - spent, checks, passed, allOk: passed === checks.length, tokens, calls };
}

export const fig = (r: Result, key: string) => r.plan.figures[key] ?? 0;
