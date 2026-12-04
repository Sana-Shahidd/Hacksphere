import { cell } from "../format";
import { colLabel, useI18n } from "../i18n";
import type { Row } from "../types";

export function DataTable({ rows }: { rows: Row[] }) {
  const { t } = useI18n();
  if (!rows.length) return <p className="muted">{t("nothing")}</p>;
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c} className={typeof rows[0][c] === "number" ? "n" : ""}>{colLabel(t, c)}</th>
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
                  <td key={c} dir="auto" className={`${typeof v === "number" ? "num" : ""} ${bad ? "bad" : ""}`}>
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
