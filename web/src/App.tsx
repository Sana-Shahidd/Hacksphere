import { useEffect, useState } from "react";
import { ApiError, editMessage, getState, resetPlan, runPlan } from "./api";
import { Dashboard } from "./dashboard/Dashboard";
import { useI18n } from "./i18n";
import { Intro } from "./intro/Intro";
import { stopSpeaking, useTheme } from "./prefs";
import type { Info, Mode, ProviderId, Result } from "./types";

type Screen = "intro" | "app";
const screenFromHash = (): Screen => (location.hash === "#app" || location.hash === "#partners" ? "app" : "intro");
const PROVIDER_IDS: ProviderId[] = ["gemini", "claude", "gpt", "perplexity", "groq"];

function initialProvider(): ProviderId {
  try {
    const saved = localStorage.getItem("relief-provider") as ProviderId | null;
    if (saved && PROVIDER_IDS.includes(saved)) return saved;
  } catch { /* storage unavailable */ }
  return "gemini";
}

export default function App() {
  const { t } = useI18n();
  const { theme, toggle } = useTheme();
  const [screen, setScreen] = useState<Screen>(screenFromHash);
  const [result, setResult] = useState<Result | null>(null);
  const [info, setInfo] = useState<Info | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; trace: string } | null>(null);
  const [provider, setProviderState] = useState<ProviderId>(initialProvider);

  const setProvider = (p: ProviderId) => {
    setProviderState(p);
    try { localStorage.setItem("relief-provider", p); } catch { /* ignore */ }
  };

  useEffect(() => {
    getState()
      .then((s) => {
        setInfo(s.info);
        setResult(s.empty ? null : s);
      })
      .catch((e: Error) => setError({ message: e.message, trace: "" }));
  }, []);

  // Keep the model list current (keys added to .env show up without a manual reload).
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      getState().then((s) => setInfo(s.info)).catch(() => { /* offline: keep what we have */ });
    };
    const id = setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(id); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);

  // Browser back/forward moves between the intro and the planner.
  useEffect(() => {
    const onHash = () => { stopSpeaking(); setScreen(screenFromHash()); window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (s: Screen) => { location.hash = s === "app" ? "app" : ""; };

  /** Run one planner job (a run or an edit) with shared busy / error handling. */
  async function job(fn: () => Promise<Result>) {
    setBusy(true);
    setError(null);
    try {
      setResult(await fn());
      return true;
    } catch (e) {
      const err = e as ApiError;
      setError({ message: err.message, trace: err.traceText ?? "" });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const run = (text: string, mode: Mode) => job(() => runPlan(text, mode, provider));
  const edit = (id: number, text: string) => job(() => editMessage(id, text, provider));

  async function reset() {
    if (!confirm(t("confirm_reset"))) return;
    try {
      await resetPlan();
      setResult(null);
      setError(null);
    } catch (e) {
      setError({ message: (e as Error).message, trace: "" });
    }
  }

  return screen === "intro" ? (
    <Intro result={result} onEnter={() => go("app")} theme={theme} onTheme={toggle} />
  ) : (
    <Dashboard
      result={result} info={info} busy={busy} error={error}
      onRun={run} onEdit={edit} onReset={reset} onIntro={() => go("intro")}
      theme={theme} onTheme={toggle}
      provider={provider} onProvider={setProvider}
    />
  );
}
