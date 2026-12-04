import { useState, type ReactNode } from "react";
import { messageRows, type Status } from "../derive";
import { num, rs } from "../format";
import { useI18n } from "../i18n";
import type { Result } from "../types";

/* Categorical slots are assigned in a fixed order (validated light + dark); text never wears series colour. */
const USE_SLOT: Record<string, number> = { food: 1, medical: 2, shelter: 3, transport: 4 };
const STATUS_ORDER: Status[] = ["applied", "superseded", "manual", "rejected", "ignored"];
const STATUS_SLOT: Record<Status, number> = { applied: 1, superseded: 2, manual: 3, rejected: 4, ignored: 5 };

interface Tip { x: number; y: number; lines: string[] }

function useTip() {
  const [tip, setTip] = useState<Tip | null>(null);
  const on = (lines: string[]) => ({
    onPointerMove: (e: React.PointerEvent) => {
      const host = (e.currentTarget as HTMLElement).closest(".chart-body")!.getBoundingClientRect();
      setTip({ x: e.clientX - host.left, y: e.clientY - host.top, lines });
    },
    onPointerLeave: () => setTip(null),
    onFocus: (e: React.FocusEvent) => {
      const host = (e.currentTarget as HTMLElement).closest(".chart-body")!.getBoundingClientRect();
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setTip({ x: r.left - host.left + r.width / 2, y: r.top - host.top, lines });
    },
    onBlur: () => setTip(null),
    tabIndex: 0,
    "aria-label": lines.join(", "),
  });
  const node = tip && (
    <div className="chart-tip" style={{ left: tip.x, top: tip.y }} role="status">
      {tip.lines.map((l, i) => (i === 0 ? <b key={i}>{l}</b> : <span key={i}>{l}</span>))}
    </div>
  );
  return { on, node };
}

function ChartCard({ title, sub, table, children }: { title: string; sub: string; table: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  const [asTable, setAsTable] = useState(false);
  return (
    <article className="card chart-card">
      <div className="chart-head">
        <div>
          <h3>{title}</h3>
          <p className="chart-sub">{sub}</p>
        </div>
        <button type="button" className="chip" onClick={() => setAsTable(!asTable)} aria-pressed={asTable}>
          {t(asTable ? "ch_chart" : "ch_table")}
        </button>
      </div>
      {asTable ? <div className="tblwrap chart-table">{table}</div> : children}
    </article>
  );
}

/* ---------- 1. Camp occupancy: meter bars (people against capacity) ---------- */
function CampChart({ r }: { r: Result }) {
  const { t } = useI18n();
  const { on, node } = useTip();
  const day = r.plan.days[0];
  if (!day) return null;
  const rows = day.shelter.map((s) => ({ camp: String(s.camp), people: Number(s.people ?? 0), cap: Number(s.capacity ?? 0) }));
  const max = Math.max(1, ...rows.map((x) => Math.max(x.cap, x.people)));
  const table = (
    <table>
      <thead><tr><th>{t("col_camp")}</th><th className="n">{t("col_people")}</th><th className="n">{t("col_capacity")}</th></tr></thead>
      <tbody>{rows.map((x) => <tr key={x.camp}><td>{x.camp}</td><td className="n">{num(x.people)}</td><td className="n">{num(x.cap)}</td></tr>)}</tbody>
    </table>
  );
  return (
    <ChartCard title={t("ch_camps", { d: day.day })} sub={t("ch_camps_d")} table={table}>
      <div className="chart-body meters" dir="ltr">
        {rows.map((x) => {
          const pct = x.cap ? x.people / x.cap : 0;
          return (
            <div className="meter-row" key={x.camp} {...on([x.camp, `${num(x.people)} ${t("people")} / ${num(x.cap)} ${t("capacity")}`, `${Math.round(pct * 100)}%`])}>
              <div className="meter-label">
                <span>{x.camp}</span>
                <span className="meter-val">{num(x.people)} / {num(x.cap)}{pct >= 0.995 && <em> · {t("full")}</em>}</span>
              </div>
              <div className="meter-track" style={{ width: `${(x.cap / max) * 100}%` }}>
                <div className="meter-fill" style={{ width: `${Math.min(100, pct * 100)}%` }} />
              </div>
            </div>
          );
        })}
        {node}
      </div>
    </ChartCard>
  );
}

/* ---------- 2. Spending by day: stacked columns ---------- */
function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}
const compact = (v: number) => (v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${Math.round(v / 1e3)}K` : num(v));

function SpendChart({ r }: { r: Result }) {
  const { t } = useI18n();
  const { on, node } = useTip();
  const uses = Object.keys(USE_SLOT).filter((u) => r.plan.days.some((d) => d.budget.some((b) => b.use === u)));
  const val = (di: number, u: string) => Number(r.plan.days[di].budget.find((b) => b.use === u)?.["spent today"] ?? 0);
  const totals = r.plan.days.map((_, i) => uses.reduce((s, u) => s + val(i, u), 0));
  const top = niceMax(Math.max(...totals, 1));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);
  const table = (
    <table>
      <thead><tr><th>{t("col_use")}</th>{r.plan.days.map((d) => <th key={d.day} className="n">{t("day")} {d.day}</th>)}</tr></thead>
      <tbody>
        {uses.map((u) => <tr key={u}><td>{t(u)}</td>{r.plan.days.map((d, i) => <td key={d.day} className="n">{rs(val(i, u))}</td>)}</tr>)}
        <tr><td><b>{t("total")}</b></td>{totals.map((v, i) => <td key={i} className="n"><b>{rs(v)}</b></td>)}</tr>
      </tbody>
    </table>
  );
  return (
    <ChartCard title={t("ch_spend")} sub={t("ch_spend_d")} table={table}>
      <ul className="legend">
        {uses.map((u) => <li key={u}><i className={`sw s${USE_SLOT[u]}`} />{t(u)}</li>)}
      </ul>
      <div className="chart-body cols" dir="ltr">
        <div className="y-axis">{[...ticks].reverse().map((v) => <span key={v}>{compact(v)}</span>)}</div>
        <div className="plot">
          {ticks.map((v) => <div key={v} className="grid-line" style={{ bottom: `${(v / top) * 100}%` }} />)}
          {r.plan.days.map((d, i) => (
            <div className="col" key={d.day}>
              <span className="col-total" style={{ bottom: `${(totals[i] / top) * 100}%` }}>{compact(totals[i])}</span>
              <div className="stack-col" style={{ height: `${(totals[i] / top) * 100}%` }}>
                {uses.map((u) => {
                  const v = val(i, u);
                  return v > 0 ? (
                    <div key={u} className={`seg-fill s${USE_SLOT[u]}`} style={{ flexGrow: v }}
                      {...on([`${t("day")} ${d.day} · ${d.date}`, `${t(u)}: ${rs(v)}`, `${t("total")}: ${rs(totals[i])}`])} />
                  ) : null;
                })}
              </div>
              <span className="x-label">{t("day")} {d.day}</span>
            </div>
          ))}
        </div>
        {node}
      </div>
    </ChartCard>
  );
}

/* ---------- 3. Message outcomes: one tall segmented bar ---------- */
function OutcomeChart({ r }: { r: Result }) {
  const { t } = useI18n();
  const { on, node } = useTip();
  const rows = messageRows(r);
  const counts = STATUS_ORDER.map((s) => ({ s, n: rows.filter((x) => x.status === s).length })).filter((x) => x.n > 0);
  const total = rows.length || 1;
  const table = (
    <table>
      <thead><tr><th>{t("c_status")}</th><th className="n">{t("messages")}</th><th className="n">%</th></tr></thead>
      <tbody>{counts.map(({ s, n }) => <tr key={s}><td>{t(`st_${s}`)}</td><td className="n">{n}</td><td className="n">{Math.round((n / total) * 100)}%</td></tr>)}</tbody>
    </table>
  );
  return (
    <ChartCard title={t("ch_out")} sub={t("ch_out_d", { n: rows.length })} table={table}>
      <div className="chart-body" dir="ltr">
        <div className="segbar" role="img" aria-label={counts.map(({ s, n }) => `${t(`st_${s}`)} ${n}`).join(", ")}>
          {counts.map(({ s, n }) => (
            <div key={s} className={`segbar-part s${STATUS_SLOT[s]}`} style={{ flexGrow: n }}
              {...on([t(`st_${s}`), `${n} / ${rows.length}`, `${Math.round((n / total) * 100)}%`])}>
              {n / total >= 0.08 && <span>{n}</span>}
            </div>
          ))}
        </div>
        {node}
      </div>
      <ul className="legend">
        {counts.map(({ s, n }) => (
          <li key={s}><i className={`sw s${STATUS_SLOT[s]}`} />{t(`st_${s}`)}{n / total < 0.08 && <b> {n}</b>}</li>
        ))}
      </ul>
    </ChartCard>
  );
}

export function Charts({ r }: { r: Result }) {
  const { t } = useI18n();
  return (
    <section className="charts" aria-labelledby="chartsH">
      <div className="charts-head">
        <h2 id="chartsH">{t("ch_h")}</h2>
        <p className="d">{t("ch_d")}</p>
      </div>
      <div className="grid charts-grid">
        <CampChart r={r} />
        <SpendChart r={r} />
        <OutcomeChart r={r} />
      </div>
    </section>
  );
}
