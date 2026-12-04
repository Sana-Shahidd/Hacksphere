import { useEffect, useState } from "react";
import { ApiError, getState, resetPlan, runPlan } from "./api";
import { Dashboard } from "./dashboard/Dashboard";
import { useI18n } from "./i18n";
import { Intro } from "./intro/Intro";
import { stopSpeaking, useTheme } from "./prefs";
import type { Info, Mode, Result } from "./types";

type Screen = "intro" | "app";
const screenFromHash = (): Screen => (location.hash === "#app" ? "app" : "intro");

export default function App() {
  const { t } = useI18n();
  const { theme, toggle } = useTheme();
  const [screen, setScreen] = useState<Screen>(screenFromHash);
  const [result, setResult] = useState<Result | null>(null);
  const [info, setInfo] = useState<Info | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; trace: string } | null>(null);

  useEffect(() => {
    getState()
      .then((s) => {
        setInfo(s.info);
        setResult(s.empty ? null : s);
      })
      .catch((e: Error) => setError({ message: e.message, trace: "" }));
  }, []);

  // Browser back/forward moves between the intro and the planner.
  useEffect(() => {
    const onHash = () => { stopSpeaking(); setScreen(screenFromHash()); window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (s: Screen) => { location.hash = s === "app" ? "app" : ""; };

  async function run(text: string, mode: Mode) {
    setBusy(true);
    setError(null);
    try {
      setResult(await runPlan(text, mode));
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
    <Dashboard result={result} info={info} busy={busy} error={error} onRun={run} onReset={reset} onIntro={() => go("intro")} theme={theme} onTheme={toggle} />
  );
}
