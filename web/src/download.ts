import { AREAS, type Result } from "./types";

function save(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Every row of every area for every day, in one long table (opens in Excel). */
export function downloadCsv(r: Result) {
  const rows: Record<string, unknown>[] = [];
  for (const d of r.plan.days)
    for (const area of AREAS)
      for (const row of d[area]) rows.push({ day: d.day, date: d.date, area, ...row });
  const cols = [...new Set(rows.flatMap((x) => Object.keys(x)))];
  const csv = [cols.join(","), ...rows.map((x) => cols.map((c) => csvCell(x[c])).join(","))].join("\r\n");
  save("relief-plan.csv", "﻿" + csv, "text/csv;charset=utf-8");
}

export function downloadJson(r: Result) {
  save("relief-plan.json", JSON.stringify({ plan: r.plan, decisions: r.decisions, rejected: r.rejected }, null, 2), "application/json");
}

/** Files the server already writes to out/ (report.html, trace.txt). */
export function downloadServerFile(name: "report.html" | "trace.txt") {
  const a = Object.assign(document.createElement("a"), { href: `/api/download/${name}`, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
}
