import {
  CARD_CORNER_RADIUS,
  CARD_HEIGHT,
  CARD_WIDTH,
  type CardData,
  type CardMaterial,
  type CardSide,
  type ExportPngOptions,
} from './types';
import { drawCardInk, loadAvatarImage, traceRoundedRect } from './inkRenderer';

export interface CompositeCardParams {
  data: CardData;
  material: CardMaterial;
  side: CardSide;
  scale?: number;
  avatarImage?: HTMLImageElement | null;
}

/**
 * Renders all 3 card layers + subtle static optical highlight into a crisp
 * offscreen rounded-corner canvas ready for lossless PNG export.
 */
export function renderCompositeCardCanvas({
  data,
  material,
  side,
  scale = 2,
  avatarImage = null,
}: CompositeCardParams): HTMLCanvasElement {
  const safeScale = Math.max(1, Math.min(4, scale));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(CARD_WIDTH * safeScale);
  canvas.height = Math.round(CARD_HEIGHT * safeScale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('StrataCard: Failed to acquire 2D context for PNG export.');
  }

  ctx.scale(safeScale, safeScale);

  // Clip everything to exact credit-card rounded silhouette
  ctx.save();
  traceRoundedRect(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_CORNER_RADIUS);
  ctx.clip();

  // Layer 1: Material Base
  ctx.save();
  material.drawBase(ctx, CARD_WIDTH, CARD_HEIGHT, side);
  ctx.restore();

  // Layer 2: Material Topographic / Parallax Pattern
  ctx.save();
  material.drawTopo(ctx, CARD_WIDTH, CARD_HEIGHT, side);
  ctx.restore();

  // Layer 3: Unified User Ink
  ctx.save();
  drawCardInk(ctx, data, material.ink, side, avatarImage, CARD_WIDTH, CARD_HEIGHT);
  ctx.restore();

  // Layer 4 (Static): Subtle diagonal metallic reflection so exported PNG retains tactile depth
  ctx.save();
  const sheen = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT * 0.85);
  const sheenAlpha = Math.min(0.16, material.gloss.bandMaxAlpha * 0.55);
  sheen.addColorStop(0, `rgba(${material.gloss.bandColor}, 0)`);
  sheen.addColorStop(0.32, `rgba(${material.gloss.bandColor}, ${(sheenAlpha * 0.9).toFixed(4)})`);
  sheen.addColorStop(0.48, `rgba(${material.gloss.bandColor}, 0)`);
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.restore();

  // Outer crisp hairline edge
  traceRoundedRect(ctx, 0.75, 0.75, CARD_WIDTH - 1.5, CARD_HEIGHT - 1.5, CARD_CORNER_RADIUS - 0.75);
  ctx.strokeStyle = material.ink.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
  return canvas;
}

function sanitizeFilenameSegment(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'card';
}

export function buildDefaultFilename(data: CardData, material: CardMaterial, side: CardSide): string {
  const userPart = sanitizeFilenameSegment(data.name || 'strata');
  const matPart = sanitizeFilenameSegment(material.id);
  return `${userPart}-${matPart}-${side}.png`;
}

/**
 * Composes and downloads a lossless 2x PNG of the requested card side.
 */
export async function exportCardPng(
  data: CardData,
  material: CardMaterial,
  options: ExportPngOptions = {},
): Promise<void> {
  const side: CardSide = options.side ?? 'front';
  const scale = options.scale ?? 2;
  const filename = options.filename ?? buildDefaultFilename(data, material, side);

  const avatarImage = side === 'front' ? await loadAvatarImage(data.avatarUrl) : null;
  const canvas = renderCompositeCardCanvas({
    data,
    material,
    side,
    scale,
    avatarImage,
  });

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/png');
  });

  if (!blob) {
    throw new Error('StrataCard: Failed to encode PNG blob.');
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
