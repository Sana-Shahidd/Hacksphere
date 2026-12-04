import { useCallback, useEffect, useRef, useState } from "react";
import { fig, totals } from "../derive";
import { animateNumber, reduced } from "../fx";
import { num, rs, title } from "../format";
import type { Result } from "../types";
import { AREA_ICONS, Arrow, Bolt, Chip } from "./icons";
import "./intro.css";

const AREAS = ["shelter", "food", "transport", "medical", "budget", "shifts"];
const BUBBLES = [
  "District · Family count",
  "Supplier · Ration price",
  "Roman Urdu · Kal raat update",
  "Transport · Trucks & van",
  "Donor · Fund release",
  "Medical · Doctor hours",
  "Village · Bridge closed",
];

interface Props {
  result: Result | null;
  onEnter: () => void;
}

export function Intro({ result, onEnter }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const budgetEl = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const t = result ? totals(result) : null;
  const budgetTarget = useRef(0);
  budgetTarget.current = t?.spent ?? 0;

  // Auto-scroll state lives in refs so event handlers see the latest values.
  const run = useRef({ auto: false, raf: 0, timer: 0 });

  const stop = useCallback((markDone = true) => {
    run.current.auto = false;
    cancelAnimationFrame(run.current.raf);
    clearTimeout(run.current.timer);
    if (markDone) {
      if (fill.current) fill.current.style.width = "100%";
      setDone(true);
    }
  }, []);

  useEffect(() => {
    document.title = "Flood Relief Planner · Messages in, valid plan out";
  }, []);

  useEffect(() => {
    const el = root.current!;
    const steps = [...el.querySelectorAll<HTMLElement>(".intro-step")];
    const reveals = [...el.querySelectorAll<HTMLElement>(".reveal")];
    const vortex = el.querySelector<HTMLElement>(".vortex-stage");
    let budgetAnimated = false;
    const timers: number[] = [];

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-visible");
          if (!budgetAnimated && budgetEl.current && e.target.contains(budgetEl.current) && budgetTarget.current) {
            budgetAnimated = true;
            animateNumber(budgetEl.current, budgetTarget.current, 750, "Rs ");
          }
          io.unobserve(e.target);
        }
      },
      { threshold: 0.15 },
    );

    // Reset, then play the staged entrance.
    stop(false);
    setDone(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    if (fill.current) fill.current.style.width = "10%";
    steps.forEach((s) => s.classList.remove("is-visible"));
    reveals.forEach((r) => { r.classList.remove("is-visible"); io.observe(r); });
    vortex?.classList.remove("is-animating");
    void document.body.offsetHeight;

    if (reduced()) {
      steps.forEach((s) => s.classList.add("is-visible"));
      reveals.forEach((r) => r.classList.add("is-visible"));
      vortex?.classList.add("is-animating");
      stop(true);
      return () => io.disconnect();
    }

    const delays: Record<string, number> = { 1: 40, 2: 140, 3: 240 };
    steps.forEach((s) => timers.push(window.setTimeout(() => s.classList.add("is-visible"), delays[s.dataset.step ?? "1"] ?? 80)));
    timers.push(window.setTimeout(() => {
      vortex?.classList.add("is-animating");
      if (fill.current) fill.current.style.width = "28%";
    }, 260));

    // ~1.85s for the vortex, then a smooth camera pan down the whole page.
    run.current.timer = window.setTimeout(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return stop(true);
      run.current.auto = true;
      const startY = window.scrollY, dist = max - startY, t0 = performance.now(), dur = 5200;
      const step = (now: number) => {
        if (!run.current.auto) return;
        const p = Math.min((now - t0) / dur, 1);
        const eased = -(Math.cos(Math.PI * p) - 1) / 2; // easeInOutSine
        window.scrollTo({ top: startY + dist * eased, behavior: "instant" as ScrollBehavior });
        if (fill.current) fill.current.style.width = `${Math.round(28 + p * 72)}%`;
        if (p < 1) run.current.raf = requestAnimationFrame(step);
        else stop(true);
      };
      run.current.raf = requestAnimationFrame(step);
    }, 1850);

    // Any manual scroll gesture hands control back to the user.
    const cancel = () => run.current.auto && stop(true);
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("keydown", cancel);

    return () => {
      timers.forEach(clearTimeout);
      stop(false);
      io.disconnect();
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", cancel);
    };
  }, [playKey, stop]);

  function skip() {
    stop(true);
    root.current?.querySelectorAll(".reveal").forEach((r) => r.classList.add("is-visible"));
    root.current?.querySelector("#cta-finale")?.scrollIntoView({ behavior: "smooth" });
  }

  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    stop(true);
    root.current?.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const firstRejected = result?.rejected.find((r) => /rule broken/i.test(r.reason));

  return (
    <div className="intro-root" ref={root}>
      <div className={`intro-hud ${done ? "is-done" : ""}`}>
        <div className="intro-progress-track">
          <div className="intro-progress-fill" ref={fill} />
        </div>
        <button type="button" className="skip-btn" onClick={skip}>
          Skip Intro →
        </button>
      </div>

      <div className="page-frame">
        <main className="canvas">
          <div className="ambient-glow ambient-glow--top" aria-hidden="true" />
          <div className="ambient-glow ambient-glow--mid" aria-hidden="true" />
          <div className="hero-grid-lines" aria-hidden="true" />

          <header className="navbar intro-step" data-step="1">
            <a href="#hero" className="brand" onClick={jump("#hero")}>
              <span className="brand-tile"><Bolt /></span>
              <span className="brand-name">Flood Relief Planner</span>
              <span className="brand-tag">Agentic · Rule-checked</span>
            </a>
            <nav className="nav-links" aria-label="Primary">
              <a href="#hero" onClick={jump("#hero")}>Signal Vortex</a>
              <a href="#dashboard" onClick={jump("#dashboard")}>Live Plan</a>
              <a href="#capabilities" onClick={jump("#capabilities")}>Validator</a>
              <a href="#cta-finale" onClick={jump("#cta-finale")}>Launch</a>
            </nav>
            <div className="nav-actions">
              <button type="button" className="btn btn--ghost" onClick={() => setPlayKey((k) => k + 1)}>
                Replay Intro
              </button>
              <button type="button" className="btn btn--primary" onClick={onEnter}>
                Open planner
              </button>
            </div>
          </header>

          {/* Stage 1: field messages swirl into the AI core, six areas check in */}
          <section className="hero" id="hero">
            <div className="hero-center">
              <p className="eyebrow intro-step" data-step="1">Autonomous flood relief intelligence</p>
              <h1 className="hero-title intro-step" data-step="2">
                <span className="title-line">Turn Field Messages</span>
                <span className="title-line title-line--with-badge">
                  <span>Into</span>
                  <span className="hero-icon-badge" aria-hidden="true"><Bolt /></span>
                  <span>Relief Plans</span>
                </span>
              </h1>
              <p className="hero-subtitle intro-step" data-step="3">
                Messages in. Valid plan out. District orders, supplier quotes and Roman Urdu updates from the villages
                converge into a five-day plan that passes six hard checks.
              </p>
            </div>

            <div className="vortex-stage intro-step" data-step="3">
              <div className="bubble-field" aria-hidden="true">
                {BUBBLES.map((b, i) => (
                  <div key={b} className={`msg-bubble b${i + 1}`}>{b}</div>
                ))}
              </div>
              <div className="circuit-core" aria-hidden="true">
                <div className="core-halo" />
                <div className="core-ring core-ring--outer" />
                <div className="core-ring core-ring--inner" />
                <div className="core-chip"><Chip /></div>
              </div>
              <div className="five-areas">
                {AREAS.map((a, i) => (
                  <div className="area-node" style={{ "--i": i } as React.CSSProperties} key={a}>
                    <div className="area-icon">
                      {AREA_ICONS[a]}
                      <span className="check-badge">✓</span>
                    </div>
                    <span>{title(a)}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Stage 2: live plan preview, fed from the real plan when there is one */}
          <section className="section-preview" id="dashboard">
            <div className="section-header reveal">
              <p className="eyebrow">Relief execution engine</p>
              <h2 className="section-title">
                Where Messy Signals Meet <span className="text-accent">Intelligence</span>
              </h2>
              <p className="section-subtitle">
                One model call reads English and Roman Urdu updates. Plain Python resolves who may change what, plans every
                camp and day, and blocks unsafe proposals.
              </p>
            </div>

            <div className="dashboard-shell reveal">
              <aside className="dash-sidebar">
                <div className="dash-brand">
                  <span className="brand-tile brand-tile--sm"><Bolt /></span>
                  <span>Relief Core</span>
                </div>
                <span className="dash-menu-label">Pipeline</span>
                <ul className="dash-nav">
                  <li className="active">Plan Overview</li>
                  <li>Daily Operations</li>
                  <li>Model Trace ({t?.calls ?? 1} call{t?.calls === 1 ? "" : "s"})</li>
                  <li>Rejection Guard</li>
                </ul>
              </aside>
              <div className="dash-main">
                <div className="dash-topbar">
                  <div className="dash-search">
                    <span className="status-dot status-dot--emerald pulse-dot" />
                    <span>State synced · out/state.json</span>
                  </div>
                  <span className={`badge-chip--emerald ${t && !t.allOk ? "is-bad" : ""}`}>
                    {t ? `${t.passed} / ${t.checks.length} Checks ${t.allOk ? "PASS" : "— see failures"}` : "6 / 6 Checks PASS"}
                  </span>
                </div>
                <div className="dash-greeting">
                  <div>
                    <h3>{result ? `${num(result.plan.days.length)}-Day Relief Plan` : "Autonomous Relief Plan"}</h3>
                    <p>
                      {result
                        ? `${num(result.messages.length)} messages · ${num(fig(result, "families"))} families · ${num(fig(result, "people"))} people`
                        : "Families · camps · funds · vehicles · volunteers"}
                    </p>
                  </div>
                  <div className="live-toast">
                    <span className="status-dot status-dot--emerald" />
                    <span>{result?.decisions.find((d) => /newest/.test(d)) ?? "Newest price wins; higher family count wins"}</span>
                  </div>
                </div>
                <div className="dash-kpis">
                  <div className="dash-kpi-card">
                    <span className="dash-kpi-label">Families Sheltered</span>
                    <strong className="dash-kpi-val">
                      {result ? num(result.plan.days[0]?.shelter.reduce((s, r) => s + Number(r.families ?? 0), 0) ?? 0) : "Camp Fit"}
                    </strong>
                    <span className="dash-kpi-delta positive">Camp capacity never exceeded</span>
                  </div>
                  <div className="dash-kpi-card">
                    <span className="dash-kpi-label">Ration per Day</span>
                    <strong className="dash-kpi-val">{result ? `${num(fig(result, "ration kg per day"))} kg` : "Auto-Sized"}</strong>
                    <span className="dash-kpi-delta">Families × kg per family</span>
                  </div>
                  <div className="dash-kpi-card">
                    <span className="dash-kpi-label">Funds Left</span>
                    <strong className="dash-kpi-val">{t ? rs(t.left) : "Within Pools"}</strong>
                    <span className="dash-kpi-delta positive">Money never crosses pools</span>
                  </div>
                  <div className="dash-kpi-card">
                    <span className="dash-kpi-label">Rejected Updates</span>
                    <strong className="dash-kpi-val">{result ? num(result.rejected.length) : "Guarded"}</strong>
                    <span className="dash-kpi-delta positive">Each with the rule it broke</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Stage 3: capability bento */}
          <section className="section-capabilities" id="capabilities">
            <div className="section-header reveal">
              <p className="eyebrow">Platform capabilities</p>
              <h2 className="section-title">Built for Zero-Hallucination Planning</h2>
            </div>
            <div className="bento-grid">
              <article className="bento-card reveal">
                <div className="bento-visual">
                  <div className="stream-pill">
                    <span className="status-dot status-dot--emerald pulse-dot" />
                    Live Signal Stream
                  </div>
                  <div className="stream-toast">
                    <strong>Conflict Intercepted</strong>
                    <span>
                      {firstRejected ? firstRejected.reason.replace(/^Rule broken: /, "") : "3,000 kg load > 1,500 kg truck"} → <em>REJECTED</em>
                    </span>
                  </div>
                </div>
                <h3>Real-Time Conflict Guard</h3>
                <p>Proposals never change facts. Each is checked against weight, road and fund rules and rejected with the exact rule it broke.</p>
              </article>

              <article className="bento-card reveal">
                <div className="bento-visual">
                  <div className="model-number" ref={budgetEl}>{t ? "Rs 0" : "100% Code Math"}</div>
                  <span className="delta-badge">Zero LLM arithmetic</span>
                  <div className="formula-pill">Food + Medical + Shelter + Transport</div>
                </div>
                <h3>Deterministic Arithmetic</h3>
                <p>The model only reads. Pure Python sizes rations, trips, medicine packs, shifts and fund balances, every day of the plan.</p>
              </article>

              <article className="bento-card reveal">
                <div className="bento-visual bento-visual--rings">
                  <div className="ring ring--outer" />
                  <div className="ring ring--inner" />
                  <span className="orbit-tag orbit-tag--1">Capacity ✓</span>
                  <span className="orbit-tag orbit-tag--2">Cold chain ✓</span>
                  <span className="orbit-tag orbit-tag--3">Funds ✓</span>
                  <div className="center-core">{t ? `${t.passed}/${t.checks.length}` : "6/6"}</div>
                </div>
                <h3>Six Hard Checks</h3>
                <p>Camp capacity, fund pools, vehicle weight, road access, cold-chain medicine and volunteer hours are verified on every run.</p>
              </article>
            </div>
          </section>

          {/* Stage 4: finale */}
          <section className="cta-finale reveal" id="cta-finale">
            <div className="cta-finale__glow" aria-hidden="true" />
            <p className="eyebrow eyebrow--light">Flood Relief Planner</p>
            <h2 className="cta-finale__title">Messages in. Valid plan out.</h2>
            <p className="cta-finale__sub">Every constraint verified. Every conflict logged. Ready to run your relief operation.</p>
            <div className="cta-finale__checks">
              {AREAS.map((a) => <span key={a}>{title(a)} ✓</span>)}
            </div>
            <button type="button" className="btn btn--finale" onClick={onEnter}>
              <span>Build your relief plan</span>
              <Arrow />
            </button>
          </section>
        </main>
      </div>
    </div>
  );
}
