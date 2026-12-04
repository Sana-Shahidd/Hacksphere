import { useCallback, useEffect, useState } from "react";
import { fig, totals } from "./derive";
import { plural, type Lang, type T } from "./i18n";
import { num } from "./format";
import type { Result } from "./types";

/* ---------- Theme: light / dark, stamped on <html data-theme> ---------- */
export type Theme = "light" | "dark";

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem("relief-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch { /* storage unavailable */ }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      try { localStorage.setItem("relief-theme", next); } catch { /* ignore */ }
      return next;
    });
  }, []);
  return { theme, toggle };
}

/* ---------- Read aloud (Web Speech API) ---------- */
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

function voiceFor(code: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const base = code.split("-")[0];
  return voices.find((v) => v.lang.toLowerCase() === code.toLowerCase())
    ?? voices.find((v) => v.lang.toLowerCase().startsWith(base));
}

/** Speak `text`; returns false when no voice exists for the language (caller falls back). */
export function speak(text: string, code: string, onEnd: () => void): boolean {
  const synth = window.speechSynthesis;
  synth.cancel();
  const voice = voiceFor(code);
  if (!voice && code.startsWith("ur")) return false;
  // Long text is split into sentences: some engines stop after ~15 seconds of one utterance.
  const parts = text.match(/[^.!?۔]+[.!?۔]?/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = voice?.lang ?? code;
    if (voice) u.voice = voice;
    u.rate = 0.98;
    if (i === parts.length - 1) { u.onend = onEnd; u.onerror = onEnd; }
    synth.speak(u);
  });
  return true;
}

export const stopSpeaking = () => canSpeak() && window.speechSynthesis.cancel();

/** A short spoken summary of the plan in the chosen language. */
export function planSummary(r: Result | null, t: T, lang: Lang): string {
  if (!r) return `${t("sp_intro")} ${t("sp_none")}`;
  const k = totals(r);
  const money = (n: number) => (lang === "ur" ? `${num(Math.round(n))} ${t("rs")}` : `${t("rs")} ${num(Math.round(n))}`);
  const failed = k.checks.filter(([, ok]) => !ok).map(([n]) => t(n));
  const firstWarn = r.plan.problems[0]?.replace(/^Day (\d+): /, `${t("day")} $1: `).replace(/^SHORTFALL /, "");
  const rejected = r.rejected.length;
  return [
    t("sp_intro"),
    t("sp_main", { families: num(fig(r, "families")), people: num(fig(r, "people")), days: r.plan.days.length }),
    t("sp_money", { spent: money(k.spent), left: money(k.left) }),
    failed.length ? t("sp_checks_bad", { f: failed.length, c: k.checks.length, list: failed.join(", ") }) : t("sp_checks_ok", { c: k.checks.length }),
    r.plan.problems.length ? t("sp_warn", { n: r.plan.problems.length, first: firstWarn ?? "" }) : t("sp_nowarn"),
    rejected ? t("sp_rej", { n: rejected }) : "",
    plural(t, "count", r.messages.length) + ".",
  ].filter(Boolean).join(" ");
}
