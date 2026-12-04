import { useI18n } from "../i18n";
import type { Provider, ProviderId } from "../types";

/** Model dropdown. A provider without a key says, in the option itself, who will answer instead. */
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
  const substitute = current && !current.ready ? fallback : undefined;

  return (
    <div className="model-picker">
      <label>
        <span className="model-lbl">{t("model_lbl")}</span>
        <span className="select-wrap">
          <select value={value} onChange={(e) => onChange(e.target.value as ProviderId)} disabled={disabled} aria-describedby="modelNote">
            {list.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}{p.model ? ` · ${p.model}` : ""}{p.ready ? "" : ` · ${t("no_key")}`}
              </option>
            ))}
          </select>
        </span>
      </label>
      <small id="modelNote" className={`model-note ${substitute ? "warn" : ""}`} dir="auto">
        {substitute ? t("model_uses", { fb: substitute.label }) + ` (${current!.missing})` : current?.ready ? "✓" : current?.missing}
      </small>
    </div>
  );
}
