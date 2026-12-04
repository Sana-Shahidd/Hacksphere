import { useRef, useState } from "react";
import { getSample } from "../api";
import { countMessages } from "../format";
import { plural, useI18n } from "../i18n";
import type { Mode, Provider, ProviderId } from "../types";
import { ModelPicker } from "./ModelPicker";

interface Props {
  hasPlan: boolean;
  busy: boolean;
  onRun: (text: string, mode: Mode) => Promise<boolean>;
  onReset: () => void;
  providers: Provider[];
  provider: ProviderId;
  onProvider: (p: ProviderId) => void;
}

const PACK_SIZE = 6;
const TRY = [
  { label: "try1", m: "Supplier: ration price is now Rs 210 per kg from today." },
  { label: "try2", m: "Village: Ab 150 families hain, kal raat aur log aa gaye." },
  { label: "try3", m: "Driver: I will take the ambulance van with 500 kg of food to Camp Bravo." },
];
const MODES: Mode[] = ["auto", "new", "update"];

export function Feed({ hasPlan, busy, onRun, onReset, providers, provider, onProvider }: Props) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<Mode>("auto");
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const count = countMessages(text);
  const isNew = mode === "new" || !hasPlan || (mode === "auto" && count >= PACK_SIZE);

  async function loadFile(f?: File) {
    if (!f) return;
    setText(await f.text());
    setNote(t("loaded", { f: f.name }));
    if (file.current) file.current.value = "";
  }

  async function demo() {
    try {
      setText((await getSample()).text);
      setMode("new");
      setNote(t("demo_loaded"));
    } catch (e) {
      setNote((e as Error).message);
    }
  }

  async function submit() {
    if (await onRun(text, mode)) {
      setText("");
      setNote("");
      setMode("auto");
    }
  }

  return (
    <article className="card feed-card" id="feed">
      <div className="card-head">
        <div>
          <h2>{t("feed_h")}</h2>
          <p className="d">{t("feed_d")}</p>
        </div>
        <div className="feed-controls">
        {providers.length > 0 && <ModelPicker providers={providers} value={provider} onChange={onProvider} disabled={busy} />}
        <div className="seg" role="group" aria-label={t("mode")}>
          {MODES.map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} disabled={busy || (m === "update" && !hasPlan)} onClick={() => setMode(m)}>
              {t(`mode_${m}`)}
            </button>
          ))}
        </div>
        </div>
      </div>

      <div
        className="feed"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          loadFile(e.dataTransfer.files[0]);
        }}
      >
        <textarea
          value={text}
          dir="auto"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && count && !busy) submit(); }}
          placeholder={"1. District office: 120 families displaced, Camp Alpha holds 400 people…\n2. Supplier: ration Rs 180 per kg…"}
          spellCheck={false}
          disabled={busy}
          aria-label={t("messages")}
        />
      </div>

      <div className="chips">
        <span>{t("try")}</span>
        {TRY.map((c) => (
          <button key={c.label} className="chip" type="button" disabled={busy || !hasPlan} onClick={() => { setText(c.m); setMode("update"); }}>
            {t(c.label)}
          </button>
        ))}
      </div>

      <div className="feed-foot">
        <span className="d" aria-live="polite">
          {count ? <><b>{plural(t, "count", count)}</b> · {t(isNew ? "will_new" : "will_update")} {note && `· ${note}`}</> : note || t("ctrl_enter")}
        </span>
        <div className="feed-actions">
          <button className="btn ghost" type="button" onClick={demo} disabled={busy}>{t("btn_demo")}</button>
          <button className="btn green" type="button" onClick={() => file.current?.click()} disabled={busy}>{t("btn_upload")}</button>
          <input ref={file} type="file" accept=".txt,text/plain" hidden onChange={(e) => loadFile(e.target.files?.[0])} />
          {hasPlan && <button className="btn rose" type="button" onClick={onReset} disabled={busy}>{t("btn_reset")}</button>}
          <button className="btn" type="button" onClick={submit} disabled={busy || !count}>
            {busy ? <><span className="spinner" /> {t("planning")}</> : t(isNew ? "btn_build" : "btn_update")}
          </button>
        </div>
      </div>
    </article>
  );
}
