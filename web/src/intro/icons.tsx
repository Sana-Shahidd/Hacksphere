/* Line icons shared by the intro and dashboard. */
const P = { stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

export const Bolt = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M13.5 3L5.5 13.5H11.5L10.5 21L18.5 10.5H12.5L13.5 3Z" fill="currentColor" />
  </svg>
);

export const Chip = () => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect x="9" y="9" width="14" height="14" rx="3" stroke="white" strokeWidth="2" />
    <path d="M13 3V7M19 3V7M13 25V29M19 25V29M3 13H7M3 19H7M25 13H29M25 19H29" stroke="white" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const Arrow = () => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M4.5 10H15.5M15.5 10L11 5.5M15.5 10L11 14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const AREA_ICONS: Record<string, JSX.Element> = {
  shelter: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path {...P} d="M12 4L3 20h18L12 4z" /><path {...P} d="M12 11l-3.5 9M12 11l3.5 9" /></svg>
  ),
  food: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path {...P} d="M4 11h16a8 8 0 01-16 0z" /><path {...P} d="M9 7c0-1.5 1-2 1-3.5M13 7c0-1.5 1-2 1-3.5" /></svg>
  ),
  transport: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path {...P} d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle {...P} cx="7" cy="17.5" r="1.8" /><circle {...P} cx="17" cy="17.5" r="1.8" /></svg>
  ),
  medical: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect {...P} x="4" y="4" width="16" height="16" rx="4" /><path {...P} d="M12 8v8M8 12h8" /></svg>
  ),
  budget: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path {...P} d="M4 17L9.5 11.5L13.5 15L20 8" /><path {...P} d="M15.5 8H20V12.5" /></svg>
  ),
  shifts: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...P} cx="12" cy="12" r="8" /><path {...P} d="M12 7v5l3 2" /></svg>
  ),
};

/* Sidebar plate icons (stroke styling comes from .plate svg). */
export const PLATE_ICONS: Record<string, JSX.Element> = {
  overview: <svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /></svg>,
  ops: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></svg>,
  budget: <svg viewBox="0 0 24 24"><path d="M12 3v18M16 7h-6a3 3 0 000 6h4a3 3 0 010 6H8" /></svg>,
  dec: <svg viewBox="0 0 24 24"><path d="M5 6h14M5 12h14M5 18h9" /></svg>,
  partners: <svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3" /><circle cx="16.5" cy="9" r="2.5" /><path d="M2.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M13.5 14.6c.9-.7 1.9-1.1 3-1.1 2.3 0 4 1.5 4.5 4.5" /></svg>,
};
