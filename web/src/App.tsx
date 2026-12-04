import { useEffect, useState } from "react";
import { ApiError, getState, resetPlan, runPlan } from "./api";
import { Budget } from "./components/Budget";
import { Composer } from "./components/Composer";
import { DayPlan } from "./components/DayPlan";
import { Messages } from "./components/Messages";
import { Overview } from "./components/Overview";
import { Trace } from "./components/Trace";
import type { Info, Mode, Result } from "./types";

const TABS = ["overview", "plan", "budget", "messages", "trace"] as const;
type Tab = (typeof TABS)[number];
const LABEL: Record<Tab, string> = { overview: "Overview", plan: "Daily plan", budget: "Budget", messages: "Messages", trace: "Trace" };

export default function App() {
  const [result, setResult] = useState<Result | null>(null);
  const [info, setInfo] = useState<Info | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; trace: string } | null>(null);
  const [tab, setTab] = useState<Tab>("overview");

  useEffect(() => {
    getState()
      .then((s) => {
        setInfo(s.info);
        setResult(s.empty ? null : s);
      })
      .catch((e: Error) => setError({ message: e.message, trace: "" }))
      .finally(() => setLoading(false));
  }, []);

  async function run(text: string, mode: Mode) {
    setBusy(true);
    setError(null);
    try {
      setResult(await runPlan(text, mode));
      setTab("overview");
      return true;
    } catch (e) {
      const err = e as ApiError;
      setError({ message: err.message, trace: err.traceText ?? "" });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (!confirm("Clear the current operation? Its plan, messages and trace will be deleted.")) return;
    try {
      await resetPlan();
      setResult(null);
      setError(null);
    } catch (e) {
      setError({ message: (e as Error).message, trace: "" });
    }
  }

  const rejectedCount = result?.rejected.length ?? 0;

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>Flood Relief Planner</h1>
          <p className="muted small">Turns field messages into a checked five-day relief plan.</p>
        </div>
        {info?.model && (
          <span className="pill" title="Model used to read messages">
            {info.model}
          </span>
        )}
      </header>

      <div className="layout">
        <aside>
          <Composer hasPlan={!!result} busy={busy} onRun={run} onReset={reset} />
          {error && (
            <div className="banner bad" role="alert">
              <b>Run failed.</b> <span className="pre">{error.message}</span>
              {error.trace && (
                <details>
                  <summary>Trace</summary>
                  <pre>{error.trace}</pre>
                </details>
              )}
            </div>
          )}
          {result && (
            <section className="card small muted">
              <b>{result.messages.length}</b> messages · <b>{result.runs.length}</b> run{result.runs.length === 1 ? "" : "s"} · last:{" "}
              {result.kind.toLowerCase()}
            </section>
          )}
        </aside>

        <main>
          {loading ? (
            <div className="empty">
              <span className="spinner" /> Loading…
            </div>
          ) : !result ? (
            <div className="empty card">
              <h2>No plan yet</h2>
              <p className="muted">
                Paste field messages on the left (or click <b>Load demo</b>) and press <b>Build plan</b>. The model reads them once;
                the rules, conflicts and the five-day plan are worked out by plain code.
              </p>
            </div>
          ) : (
            <>
              <nav className="tabs" role="tablist">
                {TABS.map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
                    {LABEL[t]}
                    {t === "messages" && rejectedCount > 0 && <span className="count">{rejectedCount}</span>}
                  </button>
                ))}
              </nav>
              <div className={busy ? "dim" : ""}>
                {tab === "overview" && <Overview r={result} />}
                {tab === "plan" && <DayPlan plan={result.plan} />}
                {tab === "budget" && <Budget plan={result.plan} />}
                {tab === "messages" && <Messages messages={result.messages} rejected={result.rejected} />}
                {tab === "trace" && <Trace r={result} />}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
