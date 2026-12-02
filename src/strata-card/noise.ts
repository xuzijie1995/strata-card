import type { RGBTuple } from './types';

const tileCache = new Map<string, HTMLCanvasElement>();

/**
 * Deterministic Mulberry32 PRNG so procedural textures stay identical
 * between live display and offscreen PNG export.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Clamp a number into [min, max].
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Linearly interpolate between two RGB tuples by factor t in [0, 1].
 */
export function interpolateRgb(dark: RGBTuple, light: RGBTuple, t: number): RGBTuple {
  const f = clamp(t, 0, 1);
  return [
    Math.round(dark[0] + (light[0] - dark[0]) * f),
    Math.round(dark[1] + (light[1] - dark[1]) * f),
    Math.round(dark[2] + (light[2] - dark[2]) * f),
  ];
}

export function rgbToCss([r, g, b]: RGBTuple): string {
  return `rgb(${r}, ${g}, ${b})`;
}

function getCachedTile(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): HTMLCanvasElement | null {
  const existing = tileCache.get(key);
  if (existing) {
    return existing;
  }
  if (typeof document === 'undefined') {
    return null;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const tileCtx = canvas.getContext('2d');
  if (!tileCtx) {
    return null;
  }
  draw(tileCtx, width, height);
  tileCache.set(key, canvas);
  return canvas;
}

export interface GrainOptions {
  size?: number;
  seed?: number;
  alpha?: number;
  lightRgb?: RGBTuple;
  darkRgb?: RGBTuple;
}

/**
 * Returns a cached CanvasPattern of fine metallic micro-grain.
 */
export function createGrainPattern(
  ctx: CanvasRenderingContext2D,
  options: GrainOptions = {},
): CanvasPattern | null {
  const {
    size = 256,
    seed = 42,
    alpha = 0.045,
    lightRgb = [255, 255, 255],
    darkRgb = [0, 0, 0],
  } = options;

  const key = `grain:${size}:${seed}:${alpha}:${lightRgb.join(',')}:${darkRgb.join(',')}`;
  const tile = getCachedTile(key, size, size, (tctx, w, h) => {
    const rand = createSeededRandom(seed);
    const imageData = tctx.createImageData(w, h);
    const data = imageData.data;
    const maxAlpha = Math.round(clamp(alpha, 0, 1) * 255);

    for (let i = 0; i < data.length; i += 4) {
      const v = rand();
      const isLight = v > 0.5;
      const rgb = isLight ? lightRgb : darkRgb;
      const strength = Math.abs(v - 0.5) * 2;
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
      data[i + 3] = Math.round(strength * maxAlpha);
    }
    tctx.putImageData(imageData, 0, 0);
  });

  return tile ? ctx.createPattern(tile, 'repeat') : null;
}

export interface PaperFiberOptions {
  size?: number;
  seed?: number;
  alpha?: number;
  fiberRgb?: RGBTuple;
}

/**
 * Returns a cached subtle blueprint cotton-paper grain + micro-fiber pattern.
 */
export function createPaperFiberPattern(
  ctx: CanvasRenderingContext2D,
  options: PaperFiberOptions = {},
): CanvasPattern | null {
  const { size = 256, seed = 777, alpha = 0.045, fiberRgb = [170, 218, 255] } = options;
  const key = `fiber:${size}:${seed}:${alpha}:${fiberRgb.join(',')}`;

  const tile = getCachedTile(key, size, size, (tctx, w, h) => {
    const rand = createSeededRandom(seed);
    const [r, g, b] = fiberRgb;

    const imageData = tctx.createImageData(w, h);
    const data = imageData.data;
    const maxA = Math.round(alpha * 255);
    for (let i = 0; i < data.length; i += 4) {
      const v = rand();
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = Math.round(v * maxA * 0.65);
    }
    tctx.putImageData(imageData, 0, 0);

    tctx.lineWidth = 0.7;
    for (let i = 0; i < 42; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 6 + rand() * 14;
      const angle = rand() * Math.PI * 2;
      tctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * (0.35 + rand() * 0.55)).toFixed(4)})`;
      tctx.beginPath();
      tctx.moveTo(x, y);
      tctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      tctx.stroke();
    }
  });

  return tile ? ctx.createPattern(tile, 'repeat') : null;
}
