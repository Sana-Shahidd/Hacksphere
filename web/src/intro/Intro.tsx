import { useCallback, useEffect, useRef, useState } from "react";
import { InstallButton, LangSwitch, ThemeToggle } from "../components/Toolbar";
import { fig, totals } from "../derive";
import { animateNumber, reduced } from "../fx";
import { num, rs } from "../format";
import { useI18n } from "../i18n";
import type { Theme } from "../prefs";
import type { Result } from "../types";
import { AREA_ICONS, Arrow, Bolt, Chip } from "./icons";
import "./intro.css";

const AREAS = ["shelter", "food", "transport", "medical", "budget", "shifts"];

interface Props {
  result: Result | null;
  onEnter: () => void;
  theme: Theme;
  onTheme: () => void;
}

export function Intro({ result, onEnter, theme, onTheme }: Props) {
  const { t: tr } = useI18n();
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
    document.title = `${tr("brand")} · ${tr("i_doc_title")}`;
  }, [tr]);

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
          {tr("i_skip")}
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
              <span className="brand-name">{tr("brand")}</span>
              <span className="brand-tag">{tr("i_tag")}</span>
            </a>
            <nav className="nav-links" aria-label={tr("views")}>
              <a href="#hero" onClick={jump("#hero")}>{tr("i_nav1")}</a>
              <a href="#dashboard" onClick={jump("#dashboard")}>{tr("i_nav2")}</a>
              <a href="#capabilities" onClick={jump("#capabilities")}>{tr("i_nav3")}</a>
              <a href="#cta-finale" onClick={jump("#cta-finale")}>{tr("i_nav4")}</a>
            </nav>
            <div className="nav-actions">
              <LangSwitch />
              <ThemeToggle theme={theme} onToggle={onTheme} />
              <InstallButton />
              <button type="button" className="btn btn--ghost" onClick={() => setPlayKey((k) => k + 1)}>
                {tr("i_replay")}
              </button>
              <button type="button" className="btn btn--primary" onClick={onEnter}>
                {tr("i_open")}
              </button>
            </div>
          </header>

          {/* Stage 1: field messages swirl into the AI core, six areas check in */}
          <section className="hero" id="hero">
            <div className="hero-center">
              <p className="eyebrow intro-step" data-step="1">{tr("i_eyebrow")}</p>
              <h1 className="hero-title intro-step" data-step="2">
                <span className="title-line">{tr("i_t1")}</span>
                <span className="title-line title-line--with-badge">
                  <span>{tr("i_t2")}</span>
                  <span className="hero-icon-badge" aria-hidden="true"><Bolt /></span>
                  <span>{tr("i_t3")}</span>
                </span>
              </h1>
              <p className="hero-subtitle intro-step" data-step="3">{tr("i_sub")}</p>
            </div>

            <div className="vortex-stage intro-step" data-step="3">
              <div className="bubble-field" aria-hidden="true">
                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <div key={i} className={`msg-bubble b${i}`}>{tr(`i_b${i}`)}</div>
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
                    <span>{tr(a)}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Stage 2: live plan preview, fed from the real plan when there is one */}
          <section className="section-preview" id="dashboard">
            <div className="section-header reveal">
              <p className="eyebrow">{tr("i_s2_eyebrow")}</p>
              <h2 className="section-title">
                {tr("i_s2_t1")} <span className="text-accent">{tr("i_s2_t2")}</span>
              </h2>
              <p className="section-subtitle">{tr("i_s2_sub")}</p>
            </div>

            <div className="dashboard-shell reveal">
              <aside className="dash-sidebar">
                <div className="dash-brand">
                  <span className="brand-tile brand-tile--sm"><Bolt /></span>
                  <span>{tr("i_core")}</span>
                </div>
                <span className="dash-menu-label">{tr("i_pipeline")}</span>
                <ul className="dash-nav">
                  <li className="active">{tr("i_m1")}</li>
                  <li>{tr("i_m2")}</li>
                  <li>{tr("i_m3", { n: t?.calls ?? 1 })}</li>
                  <li>{tr("i_m4")}</li>
                </ul>
              </aside>
              <div className="dash-main">
                <div className="dash-topbar">
                  <div className="dash-search">
                    <span className="status-dot status-dot--emerald pulse-dot" />
                    <span dir="ltr">{tr("i_synced")}</span>
                  </div>
                  <span className={`badge-chip--emerald ${t && !t.allOk ? "is-bad" : ""}`}>
                    {tr(t && !t.allOk ? "i_checks_bad" : "i_checks", { p: t?.passed ?? 6, c: t?.checks.length ?? 6 })}
                  </span>
                </div>
                <div className="dash-greeting">
                  <div>
                    <h3>{result ? tr("i_plan_t", { n: result.plan.days.length }) : tr("i_plan_t0")}</h3>
                    <p>
                      {result
                        ? tr("i_plan_sub", { m: num(result.messages.length), f: num(fig(result, "families")), p: num(fig(result, "people")) })
                        : tr("i_plan_sub0")}
                    </p>
                  </div>
                  <div className="live-toast">
                    <span className="status-dot status-dot--emerald" />
                    <span dir="auto">{result?.decisions.find((d) => /newest/.test(d)) ?? tr("i_toast0")}</span>
                  </div>
                </div>
                <div className="dash-kpis">
                  <div className="dash-kpi-card">
                    <span className="dash-kpi-label">{tr("i_k1")}</span>
                    <strong className="dash-kpi-val">
                      {result ? num(result.plan.days[0]?.shelter.reduce((s, r) => s + Number(r.families ?? 0), 0) ?? 0) : tr("i_k1v")}
                    </strong>
                    <span className="dash-kpi-delta positive">{tr("i_k1d")}</span>
                  </div>
                  <div className="dash-kpi-card">
                    <span className="dash-kpi-label">{tr("i_k2")}</span>
                    <strong className="dash-kpi-val">{result ? `${num(fig(result, "ration kg per day"))} ${tr("kg")}` : tr("i_k2v")}</strong>
                    <span className="dash-kpi-delta">{tr("i_k2d")}</span>
                  </div>
                  <div className="dash-kpi-card">
                    <span className="dash-kpi-label">{tr("i_k3")}</span>
                    <strong className="dash-kpi-val" dir="ltr">{t ? rs(t.left) : tr("i_k3v")}</strong>
                    <span className="dash-kpi-delta positive">{tr("i_k3d")}</span>
                  </div>
                  <div className="dash-kpi-card">
                    <span className="dash-kpi-label">{tr("i_k4")}</span>
                    <strong className="dash-kpi-val">{result ? num(result.rejected.length) : tr("i_k4v")}</strong>
                    <span className="dash-kpi-delta positive">{tr("i_k4d")}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Stage 3: capability bento */}
          <section className="section-capabilities" id="capabilities">
            <div className="section-header reveal">
              <p className="eyebrow">{tr("i_s3_eyebrow")}</p>
              <h2 className="section-title">{tr("i_s3_t")}</h2>
            </div>
            <div className="bento-grid">
              <article className="bento-card reveal">
                <div className="bento-visual">
                  <div className="stream-pill">
                    <span className="status-dot status-dot--emerald pulse-dot" />
                    {tr("i_stream")}
                  </div>
                  <div className="stream-toast">
                    <strong>{tr("i_conflict")}</strong>
                    <span dir="auto">
                      {firstRejected ? firstRejected.reason.replace(/^Rule broken: /, "") : tr("i_conflict_ex")} → <em>{tr("i_rejected")}</em>
                    </span>
                  </div>
                </div>
                <h3>{tr("i_c1_t")}</h3>
                <p>{tr("i_c1_d")}</p>
              </article>

              <article className="bento-card reveal">
                <div className="bento-visual">
                  <div className="model-number" ref={budgetEl} dir="ltr">{t ? "Rs 0" : tr("i_math")}</div>
                  <span className="delta-badge">{tr("i_zero")}</span>
                  <div className="formula-pill">{tr("i_formula")}</div>
                </div>
                <h3>{tr("i_c2_t")}</h3>
                <p>{tr("i_c2_d")}</p>
              </article>

              <article className="bento-card reveal">
                <div className="bento-visual bento-visual--rings">
                  <div className="ring ring--outer" />
                  <div className="ring ring--inner" />
                  <span className="orbit-tag orbit-tag--1">{tr("i_o1")}</span>
                  <span className="orbit-tag orbit-tag--2">{tr("i_o2")}</span>
                  <span className="orbit-tag orbit-tag--3">{tr("i_o3")}</span>
                  <div className="center-core">{t ? `${t.passed}/${t.checks.length}` : "6/6"}</div>
                </div>
                <h3>{tr("i_c3_t")}</h3>
                <p>{tr("i_c3_d")}</p>
              </article>
            </div>
          </section>

          {/* Stage 4: finale */}
          <section className="cta-finale reveal" id="cta-finale">
            <div className="cta-finale__glow" aria-hidden="true" />
            <p className="eyebrow eyebrow--light">{tr("brand")}</p>
            <h2 className="cta-finale__title">{tr("i_f_title")}</h2>
            <p className="cta-finale__sub">{tr("i_f_sub")}</p>
            <div className="cta-finale__checks">
              {AREAS.map((a) => <span key={a}>{tr(a)} ✓</span>)}
            </div>
            <button type="button" className="btn btn--finale" onClick={onEnter}>
              <span>{tr("i_cta")}</span>
              <Arrow />
            </button>
          </section>
        </main>
      </div>
    </div>
  );
}
