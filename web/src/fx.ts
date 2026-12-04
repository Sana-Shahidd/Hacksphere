/* Pointer-driven spring physics shared by the intro and dashboard:
   "mag"  - buttons drift toward the cursor (magnetic)
   "tilt" - cards tilt in 3D under the cursor
   "iso"  - the sidebar's isometric tile scene leans toward the cursor */

type Kind = "mag" | "tilt" | "iso";
interface Spring {
  k: Kind;
  t: HTMLElement;
  x: number; y: number; vx: number; vy: number; tx: number; ty: number;
  rest: boolean;
}

const RM = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
export const reduced = () => !!RM?.matches;

let fx: Spring[] = [];
let raf = 0;
const bound = new WeakSet<HTMLElement>();

function paint(s: Spring) {
  const x = s.x.toFixed(2), y = s.y.toFixed(2);
  if (s.k === "mag") s.t.style.transform = `translate3d(${x}px,${y}px,0)`;
  else if (s.k === "tilt") s.t.style.transform = `perspective(800px) rotateX(${y}deg) rotateY(${x}deg)`;
  else s.t.style.transform = `rotateX(${(58 + s.y).toFixed(2)}deg) rotateZ(${(-42 + s.x).toFixed(2)}deg)`;
}

function tick() {
  raf = 0;
  let live = false;
  fx = fx.filter((s) => s.t.isConnected);
  for (const s of fx) {
    if (s.rest) continue;
    s.vx = (s.vx + (s.tx - s.x) * 0.14) * 0.78;
    s.vy = (s.vy + (s.ty - s.y) * 0.14) * 0.78;
    s.x += s.vx;
    s.y += s.vy;
    if (Math.abs(s.vx) + Math.abs(s.vy) < 0.01 && Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) < 0.02) {
      s.x = s.tx; s.y = s.ty; s.vx = s.vy = 0; s.rest = true;
      if (!s.tx && !s.ty) s.t.style.transform = "";
      else paint(s);
    } else {
      paint(s);
      live = true;
    }
  }
  if (live) raf = requestAnimationFrame(tick);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

export function bind(el: HTMLElement | null, k: Kind, host?: HTMLElement | null) {
  if (!el || bound.has(el)) return;
  bound.add(el);
  const s: Spring = { k, t: el, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, rest: true };
  const h = host ?? el;
  fx.push(s);
  h.addEventListener("pointermove", (e) => {
    if (reduced() || e.pointerType === "touch") return;
    const r = h.getBoundingClientRect();
    const dx = (e.clientX - r.left) / r.width - 0.5;
    const dy = (e.clientY - r.top) / r.height - 0.5;
    if (k === "mag") { s.tx = dx * r.width * 0.22; s.ty = dy * r.height * 0.3; }
    else if (k === "tilt") { s.tx = dx * 9; s.ty = -dy * 9; }
    else { s.tx = dx * 16; s.ty = -dy * 10; }
    s.rest = false;
    kick();
  });
  h.addEventListener("pointerleave", () => { s.tx = s.ty = 0; s.rest = false; kick(); });
}

/** Cursor-following spotlight on cards (reads --mx / --my in CSS). */
export function glow(el: HTMLElement | null) {
  if (!el || bound.has(el)) return;
  bound.add(el);
  el.addEventListener("pointermove", (e) => {
    if (reduced()) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });
}

/** Bind every matching element under `root`; safe to call after each render. */
export function bindAll(root: HTMLElement | null) {
  if (!root) return;
  root.querySelectorAll<HTMLElement>(".btn, .chip, .seg button").forEach((el) => bind(el, "mag"));
  root.querySelectorAll<HTMLElement>(".metric").forEach((el) => bind(el, "tilt"));
  root.querySelectorAll<HTMLElement>(".card").forEach(glow);
}

/** Count up to `target` with an ease-out curve. */
export function animateNumber(el: HTMLElement, target: number, duration = 1000, prefix = "") {
  if (reduced()) { el.textContent = prefix + Math.round(target).toLocaleString("en-US"); return; }
  const start = performance.now();
  const frame = (now: number) => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = prefix + Math.round(target * eased).toLocaleString("en-US");
    if (p < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
