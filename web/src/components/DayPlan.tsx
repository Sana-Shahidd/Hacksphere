import { useState } from "react";
import { title } from "../format";
import { AREAS, type Area, type Plan } from "../types";
import { DataTable } from "./DataTable";

const ICON: Record<Area, string> = { shelter: "⛺", food: "🍚", transport: "🚚", medical: "💊", budget: "💰", shifts: "🕗" };

export function DayPlan({ plan }: { plan: Plan }) {
  const [day, setDay] = useState(0);
  const [area, setArea] = useState<Area | "all">("all");
  const d = plan.days[Math.min(day, plan.days.length - 1)];
  if (!d) return <p className="muted">No days planned.</p>;
  const shown = area === "all" ? AREAS : [area];
  const dayIssues = plan.problems.filter((p) => p.startsWith(`Day ${d.day}:`));

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="Day">
          {plan.days.map((x, i) => (
            <button key={x.day} className={i === day ? "on" : ""} onClick={() => setDay(i)} role="tab" aria-selected={i === day}>
              Day {x.day}
              <small>{x.date}</small>
            </button>
          ))}
        </div>
        <select value={area} onChange={(e) => setArea(e.target.value as Area | "all")} aria-label="Area">
          <option value="all">All areas</option>
          {AREAS.map((a) => (
            <option key={a} value={a}>
              {title(a)}
            </option>
          ))}
        </select>
      </div>

      {dayIssues.length > 0 && (
        <div className="banner warn">
          <b>{dayIssues.length} shortfall{dayIssues.length > 1 ? "s" : ""} on day {d.day}:</b>{" "}
          {dayIssues.map((p) => p.replace(/^Day \d+: SHORTFALL /, "")).join(" · ")}
        </div>
      )}

      {shown.map((a) => (
        <section className="card" key={a}>
          <h3>
            <span aria-hidden>{ICON[a]}</span> {title(a)}
          </h3>
          <DataTable rows={d[a]} />
        </section>
      ))}
    </div>
  );
}
