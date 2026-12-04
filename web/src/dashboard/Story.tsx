import { forwardRef } from "react";
import { useI18n } from "../i18n";

export interface Layer {
  label: string;
  value: string;
  color: string;
}

/** Scroll-driven "exploded view": the stage is sticky while its tall parent scrolls past; the parent sets --p (0..1). */
export const Story = forwardRef<HTMLElement, { layers: Layer[] }>(function Story({ layers }, ref) {
  const { t } = useI18n();
  return (
    <section className="story" ref={ref} aria-labelledby="storyH">
      <div className="stage">
        <div className="prog" aria-hidden="true"><i /></div>
        <div className="copy">
          <h2 id="storyH">{t("story_h")}</h2>
          <p className="d">{t("story_hint")}</p>
          <ol className="steps">
            {[1, 2, 3, 4].map((i) => (
              <li key={i}>
                <h3>{t(`s${i}_t`)}</h3>
                <p>{t(`s${i}_d`)}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="viz" aria-hidden="true">
          <div className="stack">
            {layers.map((l, i) => (
              <div className="layer" key={i} style={{ "--i": i, "--c": l.color } as React.CSSProperties}>
                <b>{l.label}</b>
                <span>{l.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});
