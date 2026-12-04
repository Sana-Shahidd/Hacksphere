import type { Message, Result } from "./types";

export type Status = "applied" | "rejected" | "superseded" | "manual" | "ignored";

export const STATUS_LABEL: Record<Status, string> = {
  applied: "Applied",
  rejected: "Rejected",
  superseded: "Superseded",
  manual: "Check by hand",
  ignored: "Not relevant",
};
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
  why: string;
}

/** What each message did to the plan, and why. */
export function messageRows(r: Result): Row[] {
  return r.messages.map((m) => {
    const rej = r.rejected.filter((x) => x.msg === m.id);
    const manual = r.plan.unenforced.filter((u) => u.msg === m.id);
    if (!m.relevant) return { m, status: "ignored", why: "Not about the relief operation; no facts taken from it." };
    if (rej.some((x) => /rule broken|returned nothing/i.test(x.reason)))
      return { m, status: "rejected", why: rej.map((x) => x.reason).join(" ") };
    if (manual.length)
      return { m, status: "manual", why: `No rule can enforce this; the coordinator must check it. ${rej.map((x) => x.reason).join(" ")}`.trim() };
    if (rej.length) return { m, status: "superseded", why: rej.map((x) => x.reason).join(" ") };
    const n = m.facts.length;
    return { m, status: "applied", why: `${n} fact${n === 1 ? "" : "s"} read: ${[...new Set(m.facts.map((f) => f.type))].join(", ")}.` };
  });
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
