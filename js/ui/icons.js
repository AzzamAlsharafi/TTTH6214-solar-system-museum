/* Original inline SVG icons (stroke = currentColor, so CSS sets their colour). */
const S = (body, vb = '0 0 24 24') =>
  `<svg class="ico" viewBox="${vb}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  gear: S('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  soundOn: S('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>'),
  soundOff: S('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m23 9-6 6"/><path d="m17 9 6 6"/>'),
  back: S('<path d="M15 18l-6-6 6-6"/>'),
  close: S('<path d="M18 6 6 18M6 6l12 12"/>'),
  lock: S('<rect x="4.5" y="10.5" width="15" height="10" rx="2.2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>'),
  star: S('<path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" fill="currentColor"/>'),
  trophy: S('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'),
  target: S('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>'),
  info: S('<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-5M12 8h.01"/>'),
  weight: S('<path d="M6.5 8h11l2.5 12H4z"/><circle cx="12" cy="5" r="2.2"/>'),
  compare: S('<circle cx="7" cy="14" r="4.5"/><circle cx="17" cy="10" r="6.5"/>'),
  moon: S('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
  stamp: S('<path d="M9 4h6v5l2 3H7l2-3z"/><rect x="4" y="12" width="16" height="4" rx="1"/><path d="M5 20h14"/>'),
  reset: S('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  rocket: S('<path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.1 2.1 0 0 0-2.9-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-4A13 13 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>'),
  home: S('<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/>'),
  sun: S('<circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v2.5M12 20v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M1.5 12H4M20 12h2.5M4.2 19.8 6 18M18 6l1.8-1.8"/>'),
  ruler: S('<rect x="2" y="7" width="20" height="10" rx="1.5"/><path d="M6 7v4M10 7v3M14 7v4M18 7v3"/>'),
  clock: S('<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2"/>'),
  orbit: S('<ellipse cx="12" cy="12" rx="10.5" ry="5" transform="rotate(-20 12 12)"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/><circle cx="20.5" cy="8.6" r="1.8" fill="currentColor"/>'),
  thermo: S('<path d="M14 14.8V4.5a2 2 0 0 0-4 0v10.3a4 4 0 1 0 4 0z"/>'),
  globe: S('<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.7 2.8 4 6 4 9.5s-1.3 6.7-4 9.5c-2.7-2.8-4-6-4-9.5s1.3-6.7 4-9.5z"/>'),
  sparkle: S('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
  check: S('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  arrowRight: S('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  hand: S('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-2a1.5 1.5 0 0 1 3 0V12M14 10.5a1.5 1.5 0 0 1 3 0V12M17 11.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1.6a7 7 0 0 1-5-2.1L3.5 16a1.6 1.6 0 0 1 2.3-2.2L8 16"/>'),
};

export const icon = (name) => ICONS[name] || '';

/* Orbi, the museum guide robot (original character). Colours come from CSS variables. */
export const ORBI_SVG = `
<svg class="orbi-svg" viewBox="0 0 100 100" aria-hidden="true">
  <defs>
    <radialGradient id="orbiBody" cx="38%" cy="32%" r="75%">
      <stop offset="0" style="stop-color:var(--orbi-light)"/><stop offset="1" style="stop-color:var(--orbi-main)"/>
    </radialGradient>
  </defs>
  <g class="orbi-float">
    <line x1="50" y1="22" x2="50" y2="9" style="stroke:var(--orbi-line)" stroke-width="3"/>
    <circle class="orbi-antenna" cx="50" cy="8" r="5" style="fill:var(--orbi-accent)"/>
    <ellipse cx="50" cy="56" rx="44" ry="9" fill="none" style="stroke:var(--orbi-accent)" stroke-width="3" opacity=".8" transform="rotate(-14 50 56)"/>
    <circle cx="50" cy="52" r="31" fill="url(#orbiBody)" style="stroke:var(--orbi-line)" class="orbi-shell"/>
    <rect x="29" y="40" width="42" height="24" rx="12" style="fill:var(--orbi-face)"/>
    <g class="orbi-eyes"><ellipse cx="41" cy="52" rx="4.2" ry="5.4" style="fill:var(--orbi-eye)"/><ellipse cx="59" cy="52" rx="4.2" ry="5.4" style="fill:var(--orbi-eye)"/></g>
    <path d="M44 60q6 4 12 0" style="stroke:var(--orbi-eye)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M27 60a31 31 0 0 0 46 0" fill="none" style="stroke:var(--orbi-accent)" stroke-width="3" stroke-dasharray="0 9" stroke-linecap="round"/>
  </g>
</svg>`;
