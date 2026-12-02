import type { CardData } from '../strata-card';

/**
 * Self-contained geometric SVG avatar encoded as DataURL so first paint and
 * lossless 2x PNG export work 100% offline with zero CORS failure.
 */
const DEFAULT_AVATAR_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1b263b"/>
      <stop offset="55%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#090d16"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#60a5fa"/>
      <stop offset="100%" stop-color="#3b82f6"/>
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="28%" r="60%">
      <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#60a5fa" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="240" height="240" fill="url(#bg)"/>
  <rect width="240" height="240" fill="url(#glow)"/>
  <g stroke="#93c5fd" stroke-opacity="0.18" fill="none" stroke-width="1.5">
    <circle cx="120" cy="120" r="88"/>
    <circle cx="120" cy="120" r="62"/>
    <line x1="20" y1="120" x2="220" y2="120"/>
    <line x1="120" y1="20" x2="120" y2="220"/>
  </g>
  <!-- Three stacked geometric strata layers -->
  <polygon points="120,66 174,94 120,122 66,94" fill="#1e293b" stroke="url(#accent)" stroke-width="3.5"/>
  <polyline points="66,120 120,148 174,120" fill="none" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <polyline points="66,146 120,174 174,146" fill="none" stroke="#60a5fa" stroke-opacity="0.7" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="120" cy="94" r="5" fill="#f8fafc"/>
</svg>
`.trim();

export const SAMPLE_AVATAR_DATA_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(DEFAULT_AVATAR_SVG)}`;

export const SAMPLE_CARD_DATA: CardData = {
  brandPrefix: 'STRATA',
  brandName: 'CardKit',
  role: 'BUILDER',
  serial: 'No. 0042',
  name: 'nova_dev',
  handle: '@nova_dev',
  since: 'Jan 2026',
  avatarUrl: SAMPLE_AVATAR_DATA_URL,

  timelineStart: 'v0.1.0 · 2024',
  timelineEnd: 'v1.0.0 · 2026',
  timelineProgress: 0.68,
  milestoneLabel: 'HIGHLIGHT',
  milestoneMeta: 'Demo Entry · #0042',
  milestoneTitle: 'Sample back-face note with automatic two-line wrapping',
  tagline: 'Demo Card Preview',
  website: 'example.dev',
};
