import { useState } from "react";
import type { Fact, Message, Rejection } from "../types";

function factText(f: Fact) {
  const { type, ...rest } = f;
  const parts = Object.entries(rest)
    .filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && !v.length))
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`);
  return { type, detail: parts.join(" · ") };
}

export function Messages({ messages, rejected }: { messages: Message[]; rejected: Rejection[] }) {
  const [filter, setFilter] = useState<"all" | "rejected" | "ignored">("all");
  const byMsg = new Map<number, Rejection[]>();
  for (const r of rejected) byMsg.set(r.msg, [...(byMsg.get(r.msg) ?? []), r]);
  const list = messages.filter((m) =>
    filter === "rejected" ? byMsg.has(m.id) : filter === "ignored" ? !m.relevant : true,
  );

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="segmented">
          {(["all", "rejected", "ignored"] as const).map((f) => (
            <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
              {f === "all" ? `All (${messages.length})` : f === "rejected" ? `With rejections (${byMsg.size})` : `Not relevant (${messages.filter((m) => !m.relevant).length})`}
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 && <p className="muted">No messages here.</p>}
      {list.map((m) => (
        <article className={`card msg ${byMsg.has(m.id) ? "has-reject" : ""}`} key={m.id}>
          <header>
            <span className="msg-id">#{m.id}</span>
            <span className="pill">{m.sender}</span>
            {m.date && <span className="muted small">{m.date}</span>}
            {m.live && <span className="pill accent">update</span>}
            {!m.relevant && <span className="pill">not relevant</span>}
          </header>
          <p className="msg-text">{m.text}</p>
          {m.facts.length > 0 && (
            <ul className="facts">
              {m.facts.map((f, i) => {
                const { type, detail } = factText(f);
                return (
                  <li key={i}>
                    <code>{type}</code> {detail}
                  </li>
                );
              })}
            </ul>
          )}
          {byMsg.get(m.id)?.map((r, i) => (
            <div className="banner bad" key={i}>
              <b>Rejected ({r.area}):</b> {r.reason}
            </div>
          ))}
        </article>
      ))}
    </div>
  );
}
