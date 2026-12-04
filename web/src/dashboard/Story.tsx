import { forwardRef } from "react";

export interface Layer {
  label: string;
  value: string;
  color: string;
}

const STEPS = [
  { t: "Read", d: "One model call reads every message, English or Roman Urdu, and picks out typed facts. Nothing is calculated by the model." },
  { t: "Check", d: "Plain code resolves conflicts: the higher family count wins, the newest price wins, and each sender may change only what they own." },
  { t: "Plan", d: "Shelter, food, transport, medicine and volunteer shifts are planned camp by camp, day by day, inside each fund pool." },
  { t: "Lock", d: "The plan stands only when all six checks pass: capacity, funds, vehicle weight, roads, cold chain and volunteer hours." },
];

/** Scroll-driven "exploded view": the stage is sticky while its tall parent scrolls past; the parent sets --p (0..1). */
export const Story = forwardRef<HTMLElement, { layers: Layer[] }>(function Story({ layers }, ref) {
  return (
    <section className="story" ref={ref} aria-labelledby="storyH">
      <div className="stage">
        <div className="prog" aria-hidden="true"><i /></div>
        <div className="copy">
          <h2 id="storyH">From message to plan</h2>
          <p className="d">Scroll to pull the plan apart, layer by layer.</p>
          <ol className="steps">
            {STEPS.map((s) => (
              <li key={s.t}>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="viz" aria-hidden="true">
          <div className="stack">
            {layers.map((l, i) => (
              <div className="layer" key={l.label} style={{ "--i": i, "--c": l.color } as React.CSSProperties}>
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
