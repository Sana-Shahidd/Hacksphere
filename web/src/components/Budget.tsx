import { rs, title } from "../format";
import type { Plan } from "../types";

export function Budget({ plan }: { plan: Plan }) {
  const uses = [...new Set(plan.days.flatMap((d) => d.budget.map((b) => String(b.use))))];
  const spent = (day: number, use: string) => Number(plan.days[day].budget.find((b) => b.use === use)?.["spent today"] ?? 0);
  const total = (use: string) => plan.days.reduce((s, _, i) => s + spent(i, use), 0);

  return (
    <div className="stack">
      <div className="grid-2">
        {plan.funds.map((f) => {
          const pct = f.amount ? Math.min(100, (f.spent / f.amount) * 100) : 0;
          return (
            <section className="card" key={f.fund}>
              <h3>{f.fund}</h3>
              <p className="muted small">
                Covers {f.covers} · from msg {f.msg}
              </p>
              <div className="bar" aria-label={`${pct.toFixed(0)}% spent`}>
                <div style={{ width: `${pct}%` }} className={pct >= 99.5 ? "full" : ""} />
              </div>
              <div className="fund-nums">
                <div>
                  <b>{rs(f.spent)}</b>
                  <span>spent</span>
                </div>
                <div>
                  <b>{rs(f.left)}</b>
                  <span>left</span>
                </div>
                <div>
                  <b>{rs(f.amount)}</b>
                  <span>total</span>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <section className="card">
        <h3>Spending by day</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Use</th>
                {plan.days.map((d) => (
                  <th key={d.day} className="num">
                    Day {d.day}
                  </th>
                ))}
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {uses.map((u) => (
                <tr key={u}>
                  <td>{title(u)}</td>
                  {plan.days.map((d, i) => (
                    <td key={d.day} className="num">
                      {rs(spent(i, u))}
                    </td>
                  ))}
                  <td className="num">
                    <b>{rs(total(u))}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">Money never crosses fund pools; released instalments are respected.</p>
      </section>
    </div>
  );
}
