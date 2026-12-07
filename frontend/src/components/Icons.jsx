// Small UI icons drawn in code (the player buttons use the team's SVG files in /assets).
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const CopyIcon = (p) => (
  <svg viewBox="0 0 24 24" width="26" height="26" {...base} {...p}>
    <rect x="8" y="8" width="12" height="13" rx="2" />
    <path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2" />
  </svg>
);
export const CheckIcon = (p) => (
  <svg viewBox="0 0 24 24" width="24" height="24" {...base} strokeWidth={3} {...p}><path d="M4 12.5l5 5L20 6.5" /></svg>
);
export const ArrowLeft = (p) => (
  <svg viewBox="0 0 24 24" width="24" height="24" {...base} strokeWidth={3} {...p}><path d="M20 12H5M11 5l-7 7 7 7" /></svg>
);
export const ArrowRight = (p) => (
  <svg viewBox="0 0 24 24" width="24" height="24" {...base} strokeWidth={3} {...p}><path d="M4 12h15M13 5l7 7-7 7" /></svg>
);
export const ChevronDown = (p) => (
  <svg viewBox="0 0 24 24" width="22" height="22" {...p}><path d="M3 6h18l-9 13z" fill="currentColor" /></svg>
);
