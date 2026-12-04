import { useI18n } from "../i18n";
import type { Provider, ProviderId } from "../types";

/** Model dropdown. Clean names only; when a choice is served by another model, a short note says which. */
export function ModelPicker({ providers, value, onChange, disabled }: {
  providers: Provider[];
  value: ProviderId;
  onChange: (p: ProviderId) => void;
  disabled: boolean;
}) {
  const { t } = useI18n();
  const order: ProviderId[] = ["gemini", "claude", "gpt", "perplexity", "groq"];
  const list = order.map((id) => providers.find((p) => p.id === id)).filter(Boolean) as Provider[];
  const fallback = list.find((p) => p.id === "gemini" && p.ready) ?? list.find((p) => p.id === "groq" && p.ready);
  const current = list.find((p) => p.id === value);
  const runsOn = current && !current.ready && fallback && fallback.id !== current.id ? fallback : undefined;

  return (
    <div className="model-picker">
      <label>
        <span className="model-lbl">{t("model_lbl")}</span>
        <span className="select-wrap">
          <select value={value} onChange={(e) => onChange(e.target.value as ProviderId)} disabled={disabled}>
            {list.map((p) => (
              <option key={p.id} value={p.id}>{p.label}{p.model ? ` · ${p.model}` : ""}</option>
            ))}
          </select>
        </span>
      </label>
      {runsOn && <small className="model-note">{t("model_runs_on", { fb: `${runsOn.label} · ${runsOn.model}` })}</small>}
    </div>
  );
}
