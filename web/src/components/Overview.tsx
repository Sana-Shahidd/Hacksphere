import { num, title } from "../format";
import type { Result } from "../types";

export function Overview({ r }: { r: Result }) {
  const { plan } = r;
  const checks = Object.entries(plan.checks);
  const failed = checks.filter(([, ok]) => !ok).length;
  // Group repeated per-day warnings ("Day 1: X", "Day 2: X") into one line with the days listed.
  const grouped = new Map<string, number[]>();
  for (const p of plan.problems) {
    const m = p.match(/^Day (\d+): (.*)$/);
    const key = m ? m[2] : p;
    grouped.set(key, [...(grouped.get(key) ?? []), ...(m ? [Number(m[1])] : [])]);
  }

  return (
    <div className="stack">
      <div className="kpis">
        {Object.entries(plan.figures).map(([k, v]) => (
          <div className="kpi" key={k}>
            <b>{num(v)}</b>
            <span>{title(k)}</span>
          </div>
        ))}
      </div>

      {r.changes.length > 0 && (
        <section className="card accent">
          <h3>Changed in the last update</h3>
          <ul>
            {r.changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid-2">
        <section className="card">
          <h3>
            Checks <span className={`pill ${failed ? "bad" : "good"}`}>{failed ? `${failed} failed` : "all pass"}</span>
          </h3>
          <ul className="checks">
            {checks.map(([name, ok]) => (
              <li key={name} className={ok ? "good" : "bad"}>
                <span className="mark">{ok ? "✓" : "✕"}</span>
                {name}
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h3>Decisions</h3>
          <ul>
            {r.decisions.map((d) => (
              <li key={d}>{d}</li>
            ))}
            <li className="muted">{plan.priority}</li>
          </ul>
        </section>
      </div>

      <section className="card">
        <h3>
          Warnings <span className={`pill ${grouped.size ? "warn" : "good"}`}>{grouped.size || "none"}</span>
        </h3>
        {grouped.size === 0 && plan.unenforced.length === 0 && <p className="muted">No shortfalls.</p>}
        <ul className="warnings">
          {[...grouped].map(([text, days]) => (
            <li key={text}>
              {text}
              {days.length > 0 && <span className="muted small"> — day{days.length > 1 ? "s" : ""} {days.join(", ")}</span>}
            </li>
          ))}
          {plan.unenforced.map((u) => (
            <li key={u.msg + u.rule} className="unenforced">
              <b>Not enforced, check by hand</b> (msg {u.msg}, {u.area}): {u.rule}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
