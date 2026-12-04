import { useEffect, useRef, useState } from "react";
import { downloadCsv, downloadJson, downloadServerFile } from "../download";
import { englishT, LANGS, useI18n } from "../i18n";
import { canSpeak, planSummary, speak, stopSpeaking, type Theme } from "../prefs";
import { useInstall } from "../pwa";
import type { Result } from "../types";

/** "Install app" appears only when the browser offers installation (Chrome/Edge on desktop and Android). */
export function InstallButton() {
  const { t } = useI18n();
  const { canInstall, install } = useInstall();
  if (!canInstall) return null;
  return (
    <button type="button" className="icon-btn install-btn" onClick={install} title={t("install")}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="3" /><path d="M12 7v8M8.5 11.5L12 15l3.5-3.5" /></svg>
      <span className="icon-txt">{t("install")}</span>
    </button>
  );
}

export function LangSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="lang seg" role="group" aria-label={t("language")}>
      {LANGS.map((l) => (
        <button key={l.id} type="button" aria-pressed={lang === l.id} lang={l.id === "ur" ? "ur" : undefined} onClick={() => setLang(l.id)}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

const Sun = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
const Moon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" /></svg>;

export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const { t } = useI18n();
  const dark = theme === "dark";
  return (
    <button type="button" className="icon-btn" onClick={onToggle} aria-label={t(dark ? "theme_to_light" : "theme_to_dark")} title={t(dark ? "theme_to_light" : "theme_to_dark")}>
      {dark ? <Sun /> : <Moon />}
      <span className="icon-txt">{t(dark ? "theme_light" : "theme_dark")}</span>
    </button>
  );
}

export function ReadAloud({ result, onNote }: { result: Result | null; onNote: (msg: string) => void }) {
  const { t, lang } = useI18n();
  const [on, setOn] = useState(false);
  useEffect(() => () => { stopSpeaking(); }, []);
  useEffect(() => { stopSpeaking(); setOn(false); }, [lang]);

  function toggle() {
    if (!canSpeak()) return onNote(t("no_speech"));
    if (on) { stopSpeaking(); setOn(false); return; }
    const code = LANGS.find((l) => l.id === lang)!.speech;
    setOn(true);
    const done = () => setOn(false);
    if (!speak(planSummary(result, t, lang), code, done)) {
      // No Urdu voice on this device: read the English summary instead, and say why.
      onNote(t("no_voice"));
      speak(planSummary(result, englishT, "en"), "en-US", done);
    }
  }

  return (
    <button type="button" className={`icon-btn ${on ? "live" : ""}`} onClick={toggle} aria-pressed={on} title={t(on ? "stop" : "read")}>
      {on ? (
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 9a3.5 3.5 0 010 6M18.5 6.5a7 7 0 010 11" /></svg>
      )}
      <span className="icon-txt">{t(on ? "stop" : "read")}</span>
    </button>
  );
}

export function DownloadMenu({ result }: { result: Result | null }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  const items: [string, () => void][] = result
    ? [
        ["dl_pdf", () => setTimeout(() => window.print(), 50)],
        ["dl_report", () => downloadServerFile("report.html")],
        ["dl_csv", () => downloadCsv(result)],
        ["dl_json", () => downloadJson(result)],
        ["dl_trace", () => downloadServerFile("trace.txt")],
      ]
    : [];

  return (
    <div className="menu" ref={ref}>
      <button type="button" className="icon-btn" aria-haspopup="menu" aria-expanded={open} disabled={!result} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14" /></svg>
        <span className="icon-txt">{t("download")}</span>
      </button>
      {open && (
        <div className="menu-list" role="menu">
          {items.map(([k, fn]) => (
            <button key={k} type="button" role="menuitem" onClick={() => { setOpen(false); fn(); }}>
              {t(k)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
