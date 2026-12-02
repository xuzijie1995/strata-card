# StrataCard

Zero-WebGL 3D layered dark-metallic card kit for React with pluggable materials, GPU parallax, machined 3D rim edges, and lossless 2x PNG export.

---

## v1 Scope & Philosophy

v1 stays focused on the proven **dark-metallic 3-layer `<canvas>` + CSS 3D `screen` gloss** route—no forced light-card or rainbow-foil compromises baked into one bloated shell. Light, paper, or glass card styles can be evaluated later as separate routes if needed.

- **Four-layer orthogonal architecture**: static dark base (`l-base`) + GPU-parallax motif (`l-topo`) + unified light ink (`l-ink`) + pure CSS 3D optical/physical shell.
- **60/120fps zero-rerender interaction**: pointer tilt, dual-layer `screen` specular gloss, parallax offset, and directional rim lighting write directly to CSS custom properties—no `setState`, no Canvas redraws on pointer move.
- **Clean 3D physics**: machined left/right metallic thickness edges, decoupled tilt/flip 3D transforms, directional key-light sweep, and consistent front/back screen-space optics.
- **3 focused dark presets**: `obsidian`, `blackGold`, and `blueprint`.
- **Lossless 2x PNG export**: native offscreen `2000×1262` rounded-corner PNG composition with CORS-safe avatar loading and automatic monogram fallback.
- **Drop-in portability**: zero runtime dependencies beyond `react` and `react-dom`, isolated via CSS Modules + `'use client'` (works out-of-the-box in Vite, Next.js App/Pages Router, and Docusaurus).

---

## Two-Step Drop-In Portability

1. Copy `src/strata-card/` into your React project.
2. Copy the material preset(s) you want from `src/materials/` (e.g. `obsidian.ts`).
3. Render `<StrataCard />`:

```tsx
import { useRef } from 'react';
import { StrataCard, type CardData, type StrataCardHandle } from './strata-card';
import { obsidianMaterial } from './materials/obsidian';

const userData: CardData = {
  brandPrefix: 'STRATA',
  brandName: 'CardKit',
  role: 'BUILDER',
  serial: 'No. 0042',
  name: 'nova_dev',
  handle: '@nova_dev',
  since: 'Jan 2026',
  timelineStart: 'v0.1.0 · 2024',
  timelineEnd: 'v1.0.0 · 2026',
  timelineProgress: 0.68,
  milestoneLabel: 'HIGHLIGHT',
  milestoneMeta: 'Demo Entry · #0042',
  milestoneTitle: 'Sample back-face note with automatic two-line wrapping',
  tagline: 'Demo Card Preview',
  website: 'example.dev',
};

export function MemberBadge() {
  const cardRef = useRef<StrataCardHandle>(null);

  return (
    <div>
      <StrataCard ref={cardRef} data={userData} material={obsidianMaterial} />
      <button onClick={() => cardRef.current?.exportPng()}>Save 2x PNG</button>
      <button onClick={() => cardRef.current?.flip()}>Flip Card</button>
    </div>
  );
}
```

---

## v1 Built-In Dark Materials

| Preset | File | Character |
| :--- | :--- | :--- |
| **Obsidian** | `src/materials/obsidian.ts` | Matte charcoal steel, concentric rings, cool white sweep |
| **Black Gold** | `src/materials/blackGold.ts` | Espresso-black matte, gilded topographic contours, champagne gold sheen |
| **Blueprint** | `src/materials/blueprint.ts` | Prussian cyanotype drafting paper, coordinate dot grid, crosshairs |

Custom dark materials implement the `CardMaterial` interface exported from `src/strata-card/index.ts`.

---

## Local Development

```bash
npm install
npm run dev        # Start local preview gallery
npm test           # Run unit & component tests (Vitest)
npm run typecheck  # Strict TypeScript check
npm run build      # Build static SPA into dist/
```

---

## Deploy to Cloudflare Pages

- **Framework preset**: `Vite`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Environment variable**: `NODE_VERSION = 20`

---

## Project Structure

```text
strata-card/
└── src/
    ├── strata-card/         # Portable zero-dependency core
    │   ├── StrataCard.tsx
    │   ├── StrataCard.module.css
    │   ├── types.ts
    │   ├── inkRenderer.ts
    │   ├── noise.ts
    │   ├── exportPng.ts
    │   └── index.ts
    ├── materials/           # 3 focused dark material presets
    └── demo/                # Minimal preview gallery
```
