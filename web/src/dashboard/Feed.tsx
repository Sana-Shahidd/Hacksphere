import { useRef, useState } from "react";
import { getSample } from "../api";
import { countMessages } from "../format";
import type { Mode } from "../types";

interface Props {
  hasPlan: boolean;
  busy: boolean;
  onRun: (text: string, mode: Mode) => Promise<boolean>;
  onReset: () => void;
}

const PACK_SIZE = 6;
const TRY = [
  { label: "Ration price rises", m: "Supplier: ration price is now Rs 210 per kg from today." },
  { label: "Roman Urdu headcount", m: "Village: Ab 150 families hain, kal raat aur log aa gaye." },
  { label: "Overloaded van", m: "Driver: I will take the ambulance van with 500 kg of food to Camp Bravo." },
];
const MODES: { id: Mode; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "new", label: "New operation" },
  { id: "update", label: "Update" },
];

export function Feed({ hasPlan, busy, onRun, onReset }: Props) {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<Mode>("auto");
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const count = countMessages(text);
  const auto = count >= PACK_SIZE || !hasPlan ? "start a new operation" : "update the current plan";
  const effect = mode === "new" ? "start a new operation" : mode === "update" && hasPlan ? "update the current plan" : auto;

  async function loadFile(f?: File) {
    if (!f) return;
    setText(await f.text());
    setNote(`Loaded ${f.name}`);
    if (file.current) file.current.value = "";
  }

  async function demo() {
    try {
      setText((await getSample()).text);
      setMode("new");
      setNote("Demo pack loaded: 13 messages");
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
          <h2>Feed the planner</h2>
          <p className="d">Paste field messages (English or Roman Urdu), drop a .txt, or load the demo pack. 6+ messages start a new operation; fewer update the plan.</p>
        </div>
        <div className="seg" role="group" aria-label="Run mode">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} disabled={busy || (m.id === "update" && !hasPlan)} onClick={() => setMode(m.id)}>
              {m.label}
            </button>
          ))}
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
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && count && !busy) submit(); }}
          placeholder={"1. District office: 120 families displaced, Camp Alpha holds 400 people…\n2. Supplier: ration Rs 180 per kg…"}
          spellCheck={false}
          disabled={busy}
          aria-label="Messages"
        />
      </div>

      <div className="chips">
        <span>Try:</span>
        {TRY.map((c) => (
          <button key={c.label} className="chip" type="button" disabled={busy || !hasPlan} onClick={() => { setText(c.m); setMode("update"); }}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="feed-foot">
        <span className="d" aria-live="polite">
          {count ? <><b>{count}</b> message{count === 1 ? "" : "s"} · will {effect} {note && `· ${note}`}</> : note || "Ctrl + Enter to run"}
        </span>
        <div className="feed-actions">
          <button className="btn ghost" type="button" onClick={demo} disabled={busy}>Load demo</button>
          <button className="btn green" type="button" onClick={() => file.current?.click()} disabled={busy}>Upload .txt</button>
          <input ref={file} type="file" accept=".txt,text/plain" hidden onChange={(e) => loadFile(e.target.files?.[0])} />
          {hasPlan && <button className="btn rose" type="button" onClick={onReset} disabled={busy}>Reset</button>}
          <button className="btn" type="button" onClick={submit} disabled={busy || !count}>
            {busy ? <><span className="spinner" /> Planning…</> : hasPlan && effect.startsWith("update") ? "Update plan" : "Build plan"}
          </button>
        </div>
      </div>
    </article>
  );
}
