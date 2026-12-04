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

export function Composer({ hasPlan, busy, onRun, onReset }: Props) {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<Mode>("auto");
  const [note, setNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const count = countMessages(text);

  const autoKind = count >= PACK_SIZE || !hasPlan ? "start a new operation" : "update the current plan";
  const effect = mode === "new" ? "start a new operation" : mode === "update" && hasPlan ? "update the current plan" : autoKind;

  async function loadSample() {
    try {
      setText((await getSample()).text);
      setNote("");
    } catch (e) {
      setNote((e as Error).message);
    }
  }

  async function loadFile(f: File | undefined) {
    if (!f) return;
    setText(await f.text());
    setNote(`Loaded ${f.name}`);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit() {
    if (await onRun(text, mode)) setText("");
  }

  return (
    <section className="card composer">
      <div className="card-head">
        <h2>Messages</h2>
        <div className="row gap-s">
          <button className="ghost" onClick={loadSample} disabled={busy}>
            Load demo
          </button>
          <button className="ghost" onClick={() => fileRef.current?.click()} disabled={busy}>
            Upload .txt
          </button>
          <input ref={fileRef} type="file" accept=".txt,text/plain" hidden onChange={(e) => loadFile(e.target.files?.[0])} />
        </div>
      </div>
      <div
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          loadFile(e.dataTransfer.files[0]);
        }}
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Paste messages here, or drop a .txt file.\n\n1. District office: 120 families displaced, Camp Alpha holds 400 people...\n2. Supplier: ration Rs 180 per kg...\n\nEnglish or Roman Urdu. Number them, or separate with blank lines."}
          spellCheck={false}
          disabled={busy}
        />
      </div>
      <div className="composer-foot">
        <div className="muted small">
          {count ? (
            <>
              <b>{count}</b> message{count === 1 ? "" : "s"} · will {effect}
            </>
          ) : (
            note || "6 or more messages start a new operation; fewer update the current one."
          )}
        </div>
        <div className="row gap-s">
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)} disabled={busy} aria-label="Run mode">
            <option value="auto">Auto</option>
            <option value="new">New operation</option>
            <option value="update" disabled={!hasPlan}>
              Update plan
            </option>
          </select>
          <button className="primary" onClick={submit} disabled={busy || !count}>
            {busy ? (
              <>
                <span className="spinner" /> Planning…
              </>
            ) : (
              "Build plan"
            )}
          </button>
        </div>
      </div>
      {hasPlan && (
        <button className="link danger small" onClick={onReset} disabled={busy}>
          Clear current operation
        </button>
      )}
    </section>
  );
}
