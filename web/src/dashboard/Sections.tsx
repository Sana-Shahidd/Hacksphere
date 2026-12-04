import { useState } from "react";
import { DataTable } from "../components/DataTable";
import { AreaChart } from "./Charts";
import { fig, messageRows, STATUS_PILL, totals, whyText } from "../derive";
import { num, rs } from "../format";
import { plural, useI18n } from "../i18n";
import { AREA_ICONS } from "../intro/icons";
import { AREAS, type Area, type Result } from "../types";

/** "Day 3: SHORTFALL food …" → "food …" (the day is shown separately, localised). */
const cleanProblem = (p: string) => p.replace(/^Day (\d+): /, "").replace(/^SHORTFALL /, "");
const useProblemText = () => cleanProblem;

/* ---------- Overview: key figures that tilt under the cursor ---------- */
export function Metrics({ r }: { r: Result | null }) {
  const { t } = useI18n();
  const k = r ? totals(r) : null;
  const warn = r?.plan.problems.length ?? 0;
  const cards = [
    { lab: t("m_families"), val: r ? num(fig(r, "families")) : "—", pill: r ? t("m_people", { n: num(fig(r, "people")) }) : t("m_noplan"), cls: r ? "info" : "warn" },
    { lab: t("m_spent"), val: k ? rs(k.spent) : "—", pill: k ? t("m_left", { x: rs(k.left) }) : t("m_load"), cls: k && k.left <= 0 ? "bad" : "warn" },
    { lab: t("m_ration"), val: r ? `${num(fig(r, "ration kg per day"))} ${t("kg")}` : "—", pill: r ? t("m_trips", { n: num(fig(r, "vehicle trips per day")) }) : "—", cls: "" },
    { lab: t("m_checks"), val: k ? `${k.passed} / ${k.checks.length}` : "—", pill: r ? (warn ? t("m_warn", { n: warn }) : t("m_nowarn")) : "—", cls: warn ? "bad" : "" },
  ];
  return (
    <section className="grid cards" aria-label={t("m_checks")}>
      {cards.map((c) => (
        <article className="card metric" key={c.lab}>
          <div className="lab">{c.lab}</div>
          <div className="val" dir="ltr">{c.val}</div>
          <span className={`pill ${c.cls}`}>{c.pill}</span>
        </article>
      ))}
    </section>
  );
}

export function Warnings({ r }: { r: Result }) {
  const { t } = useI18n();
  const clean = useProblemText();
  const grouped = new Map<string, number[]>();
  for (const p of r.plan.problems) {
    const m = p.match(/^Day (\d+): /);
    const key = clean(p);
    grouped.set(key, [...(grouped.get(key) ?? []), ...(m ? [Number(m[1])] : [])]);
  }
  if (!grouped.size && !r.plan.unenforced.length && !r.changes.length) return null;
  const span = (days: number[]) => {
    if (!days.length) return t("plan");
    const contiguous = days.every((d, i) => i === 0 || d === days[i - 1] + 1);
    return `${t("day")} ${days.length > 1 ? (contiguous ? `${days[0]}–${days[days.length - 1]}` : days.join(", ")) : days[0]}`;
  };
  return (
    <article className="card">
      <h2>{t("att_h")}</h2>
      <p className="d">{t("att_d")}</p>
      {r.changes.length > 0 && (
        <div className="banner info"><span className="dot" /><span dir="auto">{t("last_update")} {r.changes.join(" · ")}</span></div>
      )}
      <ul className="warn-list">
        {[...grouped].map(([text, days]) => (
          <li key={text}>
            <span className="pill bad">{span(days)}</span>
            <span dir="auto">{text}</span>
          </li>
        ))}
        {r.plan.unenforced.map((u) => (
          <li key={u.msg + u.rule}>
            <span className="pill warn">{t("msg")} {u.msg}</span>
            <span dir="auto">{t("check_hand")} ({t(u.area)}): {u.rule}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* ---------- Operations: the daily plan + model trace ---------- */
export function DailyPlan({ r }: { r: Result }) {
  const { t } = useI18n();
  const clean = useProblemText();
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
          <h2>{t("dp_h")}</h2>
          <p className="d">{t(r.plan.priority)}</p>
        </div>
        <div className="seg" role="group" aria-label={t("dp_h")}>
          <button type="button" aria-pressed={area === "all"} onClick={() => setArea("all")}>{t("all")}</button>
          {AREAS.map((a) => (
            <button type="button" key={a} aria-pressed={area === a} onClick={() => setArea(a)} title={t(a)}>
              <span className="seg-ico">{AREA_ICONS[a]}</span>
              <span className="seg-txt">{t(a)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="days" role="tablist" aria-label={t("day")}>
        {r.plan.days.map((x, i) => (
          <button key={x.day} role="tab" aria-selected={i === day} className={i === day ? "on" : ""} onClick={() => setDay(i)}>
            <b>{t("day")} {x.day}</b>
            <small dir="ltr">{x.date}</small>
          </button>
        ))}
      </div>
      {issues.length > 0 && (
        <div className="banner bad"><span className="dot" /><span>{t("day_issues", { n: issues.length, d: d.day })} <span dir="auto">{issues.map(clean).join(" · ")}</span></span></div>
      )}
      <div className="areas" key={`${day}-${area}`}>
        {shown.map((a, i) => (
          <section className="area" key={a} style={{ "--d": `${i * 60}ms` } as React.CSSProperties}>
            <h3><span className="area-ico">{AREA_ICONS[a]}</span>{t(a)}</h3>
            <AreaChart area={a} rows={d[a]} />
            <DataTable rows={d[a]} />
          </section>
        ))}
      </div>
    </article>
  );
}

export function Trace({ r, q }: { r: Result; q: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const k = totals(r);
  const calls = r.trace.filter((c) => !q || `${c.input}\n${c.output}`.toLowerCase().includes(q));
  return (
    <article className="card" id="trace">
      <h2>{t("tr_h")}</h2>
      <p className="d">{t("tr_d")}</p>
      {calls.map((c) => {
        const failed = c.output.includes("[CALL FAILED");
        const isOpen = !!open[c.n];
        let preview = c.output.slice(0, 110);
        try {
          const parsed = JSON.parse(c.output);
          const facts = (parsed.messages ?? []).reduce((s: number, m: { facts?: unknown[] }) => s + (m.facts?.length ?? 0), 0);
          preview = t("extracted", { f: facts, m: parsed.messages?.length ?? 0 });
        } catch { /* show raw */ }
        return (
          <div className={`call ${failed ? "failed" : ""}`} key={c.n}>
            <div className="h">
              <b>{t("call")} #{c.n}</b>
              <span dir="ltr">{c.provider ? `${c.provider} · ` : ""}{c.model}</span>
              <span className={`pill ${failed ? "bad" : ""}`}>{failed ? t("failed") : c.area}</span>
              <span className="tk" dir="ltr">
                prompt={c.usage?.prompt_tokens ?? "–"} · completion={c.usage?.completion_tokens ?? "–"} · total={c.usage?.total_tokens ?? "–"}
              </span>
            </div>
            {c.note && <p className="why call-note" dir="auto">↪ {c.note}</p>}
            {isOpen ? (
              <code className="full" dir="ltr">{`INPUT:\n${c.input}\n\nOUTPUT:\n${c.output}`}</code>
            ) : (
              <code dir="auto">{failed ? c.output.trim() : `→ ${preview}`}</code>
            )}
            <button type="button" className="chip" onClick={() => setOpen((o) => ({ ...o, [c.n]: !isOpen }))}>
              {t(isOpen ? "hide_raw" : "read_raw")}
            </button>
          </div>
        );
      })}
      {!calls.length && <div className="call"><code>{q ? t("no_trace_q", { q }) : t("no_trace")}</code></div>}
      <p className="tot">{t("tot_tokens")} <b>{num(k.tokens)}</b> · {plural(t, "calls", k.calls)} · {plural(t, "runs", r.runs.length)}</p>
      <p className="demo">{t("tr_demo")}</p>
    </article>
  );
}

/* ---------- Budget ---------- */
export function Budget({ r }: { r: Result }) {
  const { t } = useI18n();
  const { plan } = r;
  const uses = [...new Set(plan.days.flatMap((d) => d.budget.map((b) => String(b.use))))];
  const spent = (i: number, u: string) => Number(plan.days[i].budget.find((b) => b.use === u)?.["spent today"] ?? 0);
  const byUse = uses.map((u) => ({ u, v: plan.days.reduce((s, _, i) => s + spent(i, u), 0) }));
  const maxUse = Math.max(1, ...byUse.map((x) => x.v));
  const k = totals(r);
  return (
    <div className="grid two">
      <article className="card">
        <h2>{t("fp_h")}</h2>
        <p className="d">{t("fp_d")}</p>
        <div className="bars">
          {plan.funds.map((f) => {
            const p = f.amount ? Math.min(1, f.spent / f.amount) : 0;
            return (
              <div className={`bar ${p >= 0.995 ? "r" : ""}`} key={f.fund}>
                <div className="t"><span dir="auto"><b>{f.fund}</b> · {f.covers.split(", ").map((c) => t(c)).join(", ")}</span><span dir="ltr">{rs(f.spent)} / {rs(f.amount)}</span></div>
                <div className="track"><div className="fill" style={{ transform: `scaleX(${p.toFixed(3)})` }} /></div>
              </div>
            );
          })}
        </div>
        <div className="total"><span>{t("total_committed")}</span><b dir="ltr">{rs(k.spent)}</b></div>
      </article>
      <article className="card">
        <h2>{t("where_h")}</h2>
        <p className="d">{t("where_d", { n: plan.days.length })}</p>
        <div className="bars">
          {byUse.map(({ u, v }) => (
            <div className="bar" key={u}>
              <div className="t"><span>{t(u)}</span><span dir="ltr">{rs(v)}</span></div>
              <div className="track"><div className="fill" style={{ transform: `scaleX(${(v / maxUse).toFixed(3)})` }} /></div>
            </div>
          ))}
        </div>
        <div className="total"><span>{t("left_all")}</span><b dir="ltr">{rs(k.left)}</b></div>
      </article>
      <article className="card span-2">
        <h2>{t("by_day_h")}</h2>
        <div className="tblwrap">
          <table>
            <thead>
              <tr><th>{t("use")}</th>{plan.days.map((d) => <th key={d.day} className="n">{t("day")} {d.day}</th>)}<th className="n">{t("total")}</th></tr>
            </thead>
            <tbody>
              {byUse.map(({ u, v }) => (
                <tr key={u}>
                  <td>{t(u)}</td>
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
/** A message cell that can be edited in place and sent back through the planner. */
function MessageCell({ id, text, why, busy, onEdit }: { id: number; text: string; why: string; busy: boolean; onEdit: (id: number, text: string) => Promise<boolean> }) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (draft === null)
    return (
      <>
        <span className="txt" dir="auto">{text}</span>
        <span className="why" dir="auto">{why}</span>
        <button type="button" className="chip edit-btn" disabled={busy} onClick={() => setDraft(text)} aria-label={t("edit_label", { n: id })}>
          ✎ {t("edit")}
        </button>
      </>
    );
  const changed = draft.trim() !== text.trim() && draft.trim().length > 0;
  async function save() {
    setSaving(true);
    const ok = await onEdit(id, draft!);
    setSaving(false);
    if (ok) setDraft(null);
  }
  return (
    <div className="msg-edit">
      <textarea
        value={draft}
        dir="auto"
        autoFocus
        rows={Math.min(8, Math.max(3, Math.ceil(draft.length / 90)))}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setDraft(null);
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && changed && !busy) save();
        }}
        aria-label={t("edit_label", { n: id })}
        disabled={saving}
      />
      <p className="why">{t("edit_hint")}</p>
      <div className="msg-edit-actions">
        <button type="button" className="btn" onClick={save} disabled={!changed || busy}>
          {saving ? <><span className="spinner" /> {t("reprocessing")}</> : t("save_reprocess")}
        </button>
        <button type="button" className="btn ghost" onClick={() => setDraft(null)} disabled={saving}>{t("cancel")}</button>
      </div>
    </div>
  );
}

export function Decisions({ r, q, busy, onEdit }: { r: Result; q: string; busy: boolean; onEdit: (id: number, text: string) => Promise<boolean> }) {
  const { t } = useI18n();
  const rows = messageRows(r)
    .map((row) => ({ ...row, why: whyText(row, t) }))
    .filter(({ m, why, status }) => !q || `${m.sender} ${m.text} ${why} ${t(`st_${status}`)}`.toLowerCase().includes(q));
  return (
    <>
      <article className="card">
        <h2>{t("dec_h")}</h2>
        <p className="d">{t("dec_d")}</p>
        <ul className="dec-list">
          {r.decisions.map((d) => <li key={d} dir="auto">{d}</li>)}
        </ul>
      </article>
      <article className="card" id="messages">
        <h2>{t("msgs_h")}</h2>
        <p className="d">{t("msgs_d")}</p>
        <div className="tblwrap">
          <table>
            <thead><tr><th>#</th><th>{t("c_from")}</th><th>{t("c_msg")}</th><th>{t("c_status")}</th></tr></thead>
            <tbody>
              {rows.map(({ m, status, why }) => (
                <tr key={m.id}>
                  <td className="n">{m.id}</td>
                  <td dir="auto">
                    {m.sender}
                    {m.live && <span className="why">{t("live_update")}</span>}
                    {m.edited && <span className="pill info edited-pill">{t("edited")}</span>}
                  </td>
                  <td><MessageCell key={m.text} id={m.id} text={m.text} why={why} busy={busy} onEdit={onEdit} /></td>
                  <td><span className={`pill ${STATUS_PILL[status]}`}>{t(`st_${status}`)}</span></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={4} className="empty-row">{q ? t("no_msgs_q", { q }) : t("no_msgs")}</td></tr>}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}
