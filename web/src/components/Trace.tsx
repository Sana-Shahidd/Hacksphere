import { num } from "../format";
import type { Result } from "../types";

const t = (v: number | undefined) => (v === undefined || v === null ? "not reported" : num(v));

export function Trace({ r }: { r: Result }) {
  const total = r.trace.reduce((s, c) => s + (c.usage?.total_tokens ?? 0), 0);
  return (
    <div className="stack">
      <section className="card">
        <h3>Runs</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Kind</th>
                <th>Model calls</th>
                <th className="num">Tokens</th>
              </tr>
            </thead>
            <tbody>
              {r.runs.map(([kind, a, b], i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td className={kind.includes("FAILED") ? "bad" : ""}>{kind}</td>
                  <td>{b - a}</td>
                  <td className="num">{num(r.trace.slice(a, b).reduce((s, c) => s + (c.usage?.total_tokens ?? 0), 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small">
          <b>Total tokens: {num(total)}</b>
        </p>
      </section>

      {r.trace.map((c) => (
        <details className="card call" key={c.n}>
          <summary>
            <b>Call #{c.n}</b> · {c.model} · {c.area} · in {t(c.usage?.prompt_tokens)}, out {t(c.usage?.completion_tokens)}
            {c.output.includes("[CALL FAILED") && <span className="pill bad">failed</span>}
          </summary>
          <h4>Input</h4>
          <pre>{c.input}</pre>
          <h4>Output</h4>
          <pre>{c.output}</pre>
        </details>
      ))}

      <details className="card call">
        <summary>
          <b>Full text trace</b>
        </summary>
        <pre>{r.trace_text}</pre>
      </details>
    </div>
  );
}
