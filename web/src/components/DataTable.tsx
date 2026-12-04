import { cell } from "../format";
import type { Row } from "../types";

export function DataTable({ rows, empty = "Nothing planned." }: { rows: Row[]; empty?: string }) {
  if (!rows.length) return <p className="muted">{empty}</p>;
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {cols.map((c) => {
                const v = r[c];
                const bad = typeof v === "string" && /NOT DELIVERABLE|SHORT/i.test(v);
                return (
                  <td key={c} className={`${typeof v === "number" ? "num" : ""} ${bad ? "bad" : ""}`}>
                    {cell(c, v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
