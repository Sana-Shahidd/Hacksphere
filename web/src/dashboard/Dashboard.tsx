import { useEffect, useRef, useState } from "react";
import { fig, messageRows, totals } from "../derive";
import { bind, bindAll, reduced } from "../fx";
import { num, rs } from "../format";
import { PLATE_ICONS } from "../intro/icons";
import type { Info, Mode, Result } from "../types";
import { Feed } from "./Feed";
import { Budget, DailyPlan, Decisions, Metrics, Trace, Warnings } from "./Sections";
import { Story, type Layer } from "./Story";
import "./dashboard.css";

const VIEWS = ["overview", "ops", "budget", "dec"] as const;
type View = (typeof VIEWS)[number];
const NAV: Record<View, string> = { overview: "Overview", ops: "Operations", budget: "Budget", dec: "Decisions" };
const TITLE: Record<View, string> = { overview: "Relief overview", ops: "Operations", budget: "Budget", dec: "Decisions" };
const PLATE: Record<View, { x: number; y: number; c: string }> = {
  overview: { x: 0, y: 0, c: "#3b82f6" },
  ops: { x: 1, y: 0, c: "#10b981" },
  budget: { x: 0, y: 1, c: "#d97706" },
  dec: { x: 1, y: 1, c: "#6366f1" },
};

interface Props {
  result: Result | null;
  info: Info | null;
  busy: boolean;
  error: { message: string; trace: string } | null;
  onRun: (text: string, mode: Mode) => Promise<boolean>;
  onReset: () => void;
  onIntro: () => void;
}

export function Dashboard({ result: r, info, busy, error, onRun, onReset, onIntro }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const iso = useRef<HTMLDivElement>(null);
  const story = useRef<HTMLElement>(null);
  const [view, setView] = useState<View>("overview");
  const [hover, setHover] = useState<View | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [query, setQuery] = useState("");
  const viewRef = useRef(view);
  viewRef.current = view;
  const q = query.trim().toLowerCase();

  // Magnetic buttons, tilting metrics and card spotlights, re-bound after each render (binding is idempotent).
  useEffect(() => {
    bindAll(root.current);
    bind(iso.current, "iso", scene.current);
  });

  // Each view plays its cinematic entrance the first time it scrolls into sight.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }),
      { threshold: 0.05 },
    );
    root.current?.querySelectorAll(".view:not(.in)").forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, [r]);

  // Scroll: drive the story's --p and the active step/layer, plus scroll-spy for the nav.
  useEffect(() => {
    let ticking = false;
    let step = -2;
    const update = () => {
      ticking = false;
      const el = story.current;
      const stage = el?.querySelector<HTMLElement>(".stage");
      if (el && stage) {
        const steps = el.querySelectorAll(".steps li");
        const layers = el.querySelectorAll(".layer");
        let i = -1;
        if (reduced()) stage.style.removeProperty("--p");
        else {
          const rect = el.getBoundingClientRect();
          const span = el.offsetHeight - stage.offsetHeight;
          const p = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
          stage.style.setProperty("--p", p.toFixed(3));
          i = Math.min(3, Math.floor(p * 4));
        }
        if (i !== step) {
          step = i;
          steps.forEach((s, n) => s.classList.toggle("on", n === i));
          layers.forEach((s, n) => s.classList.toggle("on", n === i));
        }
      }
      let best: View = viewRef.current, bestDist = 1e9;
      root.current?.querySelectorAll<HTMLElement>(".view").forEach((sec) => {
        const rect = sec.getBoundingClientRect();
        const dist = Math.abs(rect.top - 140);
        if (rect.top <= window.innerHeight * 0.55 && rect.bottom >= 120 && dist < bestDist) {
          bestDist = dist;
          best = sec.dataset.view as View;
        }
      });
      if (best !== viewRef.current) setView(best);
    };
    const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    const resize = () => { if (window.innerWidth >= 768) setDrawer(false); queue(); };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", resize);
    queue();
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", resize);
    };
  }, [r]);

  useEffect(() => {
    document.title = `Flood Relief Planner · ${TITLE[view]}`;
  }, [view]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", esc);
    document.body.classList.toggle("drawer-open", drawer);
    return () => document.removeEventListener("keydown", esc);
  }, [drawer]);

  function show(v: View) {
    setDrawer(false);
    document.body.classList.remove("drawer-open"); // unlock scrolling now, before scrollIntoView runs
    setView(v);
    root.current?.querySelector(`.view[data-view="${v}"]`)?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  }

  const t = r ? totals(r) : null;
  const rows = r ? messageRows(r) : [];
  const flagged = rows.filter((x) => x.status === "rejected" || x.status === "superseded" || x.status === "manual").length;
  const matches = r && q
    ? { msgs: rows.filter(({ m, why }) => `${m.sender} ${m.text} ${why}`.toLowerCase().includes(q)).length,
        trace: r.trace.filter((c) => `${c.input}\n${c.output}`.toLowerCase().includes(q)).length }
    : null;

  const layers: Layer[] = [
    { label: "Messages", value: r ? `${num(r.messages.length)} read` : "—", color: "#60a5fa" },
    { label: "Headcount", value: r ? `${num(fig(r, "families"))} families` : "—", color: "#34d399" },
    { label: "Committed", value: t ? rs(t.spent) : "—", color: "#fbbf24" },
    { label: "Plan", value: t ? `${t.passed}/${t.checks.length} checks` : "—", color: "#a5b4fc" },
  ];

  const banner = error
    ? { bad: true, text: error.message }
    : !r
      ? { bad: false, text: "No active plan. Paste field messages below or load the demo pack to build one." }
      : t!.allOk
        ? { bad: false, text: `Plan valid · ${t!.passed}/${t!.checks.length} checks PASS · ${r.kind === "UPDATE" ? "updated" : "built"} from ${r.messages.length} messages` }
        : { bad: true, text: `Plan has failures: ${t!.checks.filter(([, ok]) => !ok).map(([n]) => n).join(", ")}` };

  return (
    <div className="dash-root" data-view={view} ref={root}>
      <div className="ambient" aria-hidden="true" />

      <div className="topbar">
        <button className="menu-btn" type="button" aria-label={drawer ? "Close menu" : "Open menu"} aria-expanded={drawer} onClick={() => setDrawer(!drawer)}>
          <span /><span /><span />
        </button>
        <div className="brand-sm">Flood Relief Planner</div>
      </div>
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}

      <div className="app">
        <aside className={drawer ? "open" : ""}>
          <div className="brand">
            <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
              <circle cx="17" cy="17" r="16" fill="none" stroke="rgba(255,255,255,.22)" />
              <path d="M17 7c-4 5.5-6.5 9-6.5 12.3a6.5 6.5 0 0013 0C23.5 16 21 12.5 17 7z" fill="#60a5fa" />
              <path d="M14.5 20.5a2.8 2.8 0 002.6 2.6" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            </svg>
            <span>Flood Relief<br />Planner</span>
          </div>

          <div className="scene" ref={scene} role="group" aria-label="Views">
            <div className="iso" ref={iso}>
              {VIEWS.map((v) => (
                <button
                  key={v}
                  className={`plate ${view === v ? "on" : ""}`}
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  style={{ "--x": PLATE[v].x, "--y": PLATE[v].y, "--c": PLATE[v].c } as React.CSSProperties}
                  onClick={() => show(v)}
                  onPointerEnter={() => setHover(v)}
                  onPointerLeave={() => setHover(null)}
                >
                  {PLATE_ICONS[v]}
                </button>
              ))}
            </div>
          </div>
          <p className="scene-label" aria-hidden="true">{NAV[hover ?? view]}</p>

          <nav aria-label="Sections">
            {VIEWS.map((v) => (
              <button key={v} className="navb" type="button" aria-current={view === v ? "page" : undefined} onClick={() => show(v)}>
                <span>{NAV[v]}</span>
                {v === "ops" && r && <small>{t!.calls}</small>}
                {v === "dec" && r && <small>{flagged}</small>}
              </button>
            ))}
            <button className="navb" type="button" onClick={onIntro}><span>← Animated intro</span></button>
          </nav>

          <div className="side-note">
            <b>{r ? `${r.plan.days.length}-day operation` : "No operation yet"}</b>
            <span>{info?.model ? `Reads with ${info.model}` : "Live state from out/state.json"}{r ? ` · ${r.runs.length} run${r.runs.length === 1 ? "" : "s"}` : ""}</span>
          </div>
        </aside>

        <main id="main">
          <div className="wrap">
            <header>
              <div className="titles">
                <p className="kicker">Flood relief operations</p>
                <h1>{TITLE[view]}</h1>
              </div>
              <div className="tools">
                <label className="search">
                  <span aria-hidden="true">⌕</span>
                  <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search messages and trace" aria-label="Search messages and trace" disabled={!r} />
                  {matches && <small>{matches.msgs} msg · {matches.trace} trace</small>}
                </label>
              </div>
            </header>

            <section className="view" data-view="overview">
              <div className={`banner ${banner.bad ? "bad" : ""}`} role="status">
                <span className="dot" />
                <span className="pre">{busy ? "Reading messages and re-planning…" : banner.text}</span>
              </div>
              {error?.trace && (
                <details className="card err-trace"><summary>Failure trace</summary><pre>{error.trace}</pre></details>
              )}
              {t && (
                <div className="chips">
                  {t.checks.map(([name, ok], i) => (
                    <span key={name} className={`pill ${ok ? "" : "bad"}`}>{ok ? "✓ PASS" : "✗ FAIL"} {i + 1}. {name}</span>
                  ))}
                </div>
              )}
              <Metrics r={r} />
              <div className={busy ? "busy" : ""}><Feed hasPlan={!!r} busy={busy} onRun={onRun} onReset={onReset} /></div>
              {r && <Warnings r={r} />}
              <Story ref={story} layers={layers} />
            </section>

            {r && (
              <>
                <section className="view" data-view="ops">
                  <div className="grid ops">
                    <DailyPlan r={r} />
                    <Trace r={r} q={q} />
                  </div>
                </section>
                <section className="view" data-view="budget">
                  <Budget r={r} />
                </section>
                <section className="view" data-view="dec">
                  <Decisions r={r} q={q} />
                </section>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
