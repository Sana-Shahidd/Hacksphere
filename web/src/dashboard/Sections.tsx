import { useState } from "react";
import { DataTable } from "../components/DataTable";
import { fig, messageRows, STATUS_LABEL, STATUS_PILL, totals } from "../derive";
import { num, rs, title } from "../format";
import { AREA_ICONS } from "../intro/icons";
import { AREAS, type Area, type Result } from "../types";

/* ---------- Overview: key figures that tilt under the cursor ---------- */
export function Metrics({ r }: { r: Result | null }) {
  const t = r ? totals(r) : null;
  const warn = r?.plan.problems.length ?? 0;
  const cards = [
    { lab: "Families planned", val: r ? num(fig(r, "families")) : "—", pill: r ? `${num(fig(r, "people"))} people` : "No active plan", cls: r ? "info" : "warn" },
    { lab: "Budget spent", val: t ? rs(t.spent) : "—", pill: t ? `${rs(t.left)} left` : "Load messages below", cls: t && t.left <= 0 ? "bad" : "warn" },
    { lab: "Ration per day", val: r ? `${num(fig(r, "ration kg per day"))} kg` : "—", pill: r ? `${num(fig(r, "vehicle trips per day"))} trips / day` : "—", cls: "" },
    { lab: "Checks", val: t ? `${t.passed} / ${t.checks.length}` : "—", pill: r ? (warn ? `${warn} shortfall warnings` : "No shortfalls") : "—", cls: warn ? "bad" : "" },
  ];
  return (
    <section className="grid cards" aria-label="Key figures">
      {cards.map((c) => (
        <article className="card metric" key={c.lab}>
          <div className="lab">{c.lab}</div>
          <div className="val">{c.val}</div>
          <span className={`pill ${c.cls}`}>{c.pill}</span>
        </article>
      ))}
    </section>
  );
}

export function Warnings({ r }: { r: Result }) {
  const grouped = new Map<string, number[]>();
  for (const p of r.plan.problems) {
    const m = p.match(/^Day (\d+): (.*)$/);
    const key = m ? m[2] : p;
    grouped.set(key, [...(grouped.get(key) ?? []), ...(m ? [Number(m[1])] : [])]);
  }
  if (!grouped.size && !r.plan.unenforced.length && !r.changes.length) return null;
  return (
    <article className="card">
      <h2>Needs attention</h2>
      <p className="d">Shortfalls in the plan, and rules no code can enforce.</p>
      {r.changes.length > 0 && (
        <div className="banner info"><span className="dot" />Last update: {r.changes.join(" · ")}</div>
      )}
      <ul className="warn-list">
        {[...grouped].map(([text, days]) => (
          <li key={text}>
            <span className="pill bad">{days.length ? `Day ${days.length > 1 ? `${days[0]}–${days[days.length - 1]}` : days[0]}` : "Plan"}</span>
            {text.replace(/^SHORTFALL /, "")}
          </li>
        ))}
        {r.plan.unenforced.map((u) => (
          <li key={u.msg + u.rule}>
            <span className="pill warn">Msg {u.msg}</span>Check by hand ({u.area}): {u.rule}
          </li>
        ))}
      </ul>
    </article>
  );
}

/* ---------- Operations: the daily plan + model trace ---------- */
export function DailyPlan({ r }: { r: Result }) {
  const [day, setDay] = useState(0);
  const [area, setArea] = useState<Area | "all">("all");
  const d = r.plan.days[Math.min(day, r.plan.days.length - 1)];
  if (!d) return null;
  const shown = area === "all" ? AREAS : [area];
  const issues = r.plan.problems.filter((p) => p.startsWith(`Day ${d.day}:`));
  return (
    <article className="card">
      <div className="card-head">
        <div>
          <h2>Daily plan</h2>
          <p className="d">{r.plan.priority}</p>
        </div>
        <div className="seg" role="group" aria-label="Area">
          <button type="button" aria-pressed={area === "all"} onClick={() => setArea("all")}>All</button>
          {AREAS.map((a) => (
            <button type="button" key={a} aria-pressed={area === a} onClick={() => setArea(a)} title={title(a)}>
              <span className="seg-ico">{AREA_ICONS[a]}</span>
              <span className="seg-txt">{title(a)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="days" role="tablist" aria-label="Day">
        {r.plan.days.map((x, i) => (
          <button key={x.day} role="tab" aria-selected={i === day} className={i === day ? "on" : ""} onClick={() => setDay(i)}>
            <b>Day {x.day}</b>
            <small>{x.date}</small>
          </button>
        ))}
      </div>
      {issues.length > 0 && (
        <div className="banner bad"><span className="dot" />{issues.length} issue{issues.length > 1 ? "s" : ""} on day {d.day}: {issues.map((p) => p.replace(/^Day \d+: /, "").replace(/^SHORTFALL /, "Short of ")).join(" · ")}</div>
      )}
      <div className="areas" key={`${day}-${area}`}>
        {shown.map((a, i) => (
          <section className="area" key={a} style={{ "--d": `${i * 60}ms` } as React.CSSProperties}>
            <h3><span className="area-ico">{AREA_ICONS[a]}</span>{title(a)}</h3>
            <DataTable rows={d[a]} />
          </section>
        ))}
      </div>
    </article>
  );
}

export function Trace({ r, q }: { r: Result; q: string }) {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const t = totals(r);
  const calls = r.trace.filter((c) => !q || `${c.input}\n${c.output}`.toLowerCase().includes(q));
  return (
    <article className="card" id="trace">
      <h2>Trace</h2>
      <p className="d">Every model call, numbered, with its area, input, output and tokens.</p>
      {calls.map((c) => {
        const failed = c.output.includes("[CALL FAILED");
        const isOpen = !!open[c.n];
        let preview = c.output.slice(0, 110);
        try {
          const parsed = JSON.parse(c.output);
          const facts = (parsed.messages ?? []).reduce((s: number, m: { facts?: unknown[] }) => s + (m.facts?.length ?? 0), 0);
          preview = `Extracted ${facts} facts from ${parsed.messages?.length ?? 0} messages (JSON validated)`;
        } catch { /* show raw */ }
        return (
          <div className={`call ${failed ? "failed" : ""}`} key={c.n}>
            <div className="h">
              <b>Call #{c.n}</b>
              <span>{c.model}</span>
              <span className={`pill ${failed ? "bad" : ""}`}>{failed ? "failed" : c.area}</span>
              <span className="tk">
                prompt={c.usage?.prompt_tokens ?? "–"} · completion={c.usage?.completion_tokens ?? "–"} · total={c.usage?.total_tokens ?? "–"}
              </span>
            </div>
            {isOpen ? (
              <code className="full">{`INPUT:\n${c.input}\n\nOUTPUT:\n${c.output}`}</code>
            ) : (
              <code>{failed ? c.output.trim() : `Out: ${preview}`}</code>
            )}
            <button type="button" className="chip" onClick={() => setOpen((o) => ({ ...o, [c.n]: !isOpen }))}>
              {isOpen ? "Hide raw trace ▴" : "Read full raw trace ▾"}
            </button>
          </div>
        );
      })}
      {!calls.length && <div className="call"><code>{q ? `No trace entries match "${q}"` : "No trace entries yet."}</code></div>}
      <p className="tot">Total tokens <b>{num(t.tokens)}</b> · {t.calls} call{t.calls === 1 ? "" : "s"} · {r.runs.length} run{r.runs.length === 1 ? "" : "s"}</p>
      <p className="demo">Token counts are reported directly by the provider API (prompt / completion / total).</p>
    </article>
  );
}

/* ---------- Budget ---------- */
export function Budget({ r }: { r: Result }) {
  const { plan } = r;
  const uses = [...new Set(plan.days.flatMap((d) => d.budget.map((b) => String(b.use))))];
  const spent = (i: number, u: string) => Number(plan.days[i].budget.find((b) => b.use === u)?.["spent today"] ?? 0);
  const byUse = uses.map((u) => ({ u, v: plan.days.reduce((s, _, i) => s + spent(i, u), 0) }));
  const maxUse = Math.max(1, ...byUse.map((x) => x.v));
  const t = totals(r);
  return (
    <div className="grid two">
      <article className="card">
        <h2>Fund pools</h2>
        <p className="d">Money never crosses pools; released instalments are respected.</p>
        <div className="bars">
          {plan.funds.map((f) => {
            const p = f.amount ? Math.min(1, f.spent / f.amount) : 0;
            return (
              <div className={`bar ${p >= 0.995 ? "r" : ""}`} key={f.fund}>
                <div className="t"><span><b>{f.fund}</b> · {f.covers}</span><span>{rs(f.spent)} / {rs(f.amount)}</span></div>
                <div className="track"><div className="fill" style={{ transform: `scaleX(${p.toFixed(3)})` }} /></div>
              </div>
            );
          })}
        </div>
        <div className="total"><span>Total committed</span><b>{rs(t.spent)}</b></div>
      </article>
      <article className="card">
        <h2>Where the money goes</h2>
        <p className="d">Spending by use across all {plan.days.length} days.</p>
        <div className="bars">
          {byUse.map(({ u, v }) => (
            <div className="bar" key={u}>
              <div className="t"><span>{title(u)}</span><span>{rs(v)}</span></div>
              <div className="track"><div className="fill" style={{ transform: `scaleX(${(v / maxUse).toFixed(3)})` }} /></div>
            </div>
          ))}
        </div>
        <div className="total"><span>Left in all pools</span><b>{rs(t.left)}</b></div>
      </article>
      <article className="card span-2">
        <h2>Spending by day</h2>
        <div className="tblwrap">
          <table>
            <thead>
              <tr><th>Use</th>{plan.days.map((d) => <th key={d.day} className="n">Day {d.day}</th>)}<th className="n">Total</th></tr>
            </thead>
            <tbody>
              {byUse.map(({ u, v }) => (
                <tr key={u}>
                  <td>{title(u)}</td>
                  {plan.days.map((d, i) => <td key={d.day} className="n">{rs(spent(i, u))}</td>)}
                  <td className="n"><b>{rs(v)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
}

/* ---------- Decisions ---------- */
export function Decisions({ r, q }: { r: Result; q: string }) {
  const rows = messageRows(r).filter(({ m, why, status }) => !q || `${m.sender} ${m.text} ${why} ${STATUS_LABEL[status]}`.toLowerCase().includes(q));
  return (
    <>
      <article className="card">
        <h2>Decisions</h2>
        <p className="d">How conflicting facts were settled.</p>
        <ul className="dec-list">
          {r.decisions.map((d) => <li key={d}>{d}</li>)}
        </ul>
      </article>
      <article className="card" id="messages">
        <h2>Messages</h2>
        <p className="d">What each message did to the plan, and why.</p>
        <div className="tblwrap">
          <table>
            <thead><tr><th>#</th><th>From</th><th>Message</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map(({ m, status, why }) => (
                <tr key={m.id}>
                  <td className="n">{m.id}</td>
                  <td>{title(m.sender)}{m.live && <span className="why">live update</span>}</td>
                  <td><span className="txt">{m.text}</span><span className="why">{why}</span></td>
                  <td><span className={`pill ${STATUS_PILL[status]}`}>{STATUS_LABEL[status]}</span></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={4} className="empty-row">{q ? `No messages match "${q}"` : "No messages yet."}</td></tr>}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}
