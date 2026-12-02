import {
  CARD_CORNER_RADIUS,
  CARD_HEIGHT,
  CARD_WIDTH,
  type CardData,
  type CardInkPalette,
  type CardSide,
} from './types';
import { clamp } from './noise';

export const SANS_FONT =
  '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const MONO_FONT =
  '"JetBrains Mono", "SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

const avatarCache = new Map<string, Promise<HTMLImageElement | null>>();

/**
 * Draw a rounded rectangle path cleanly across all browser engines.
 */
export function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Extract 1-2 crisp monogram initials from a display name.
 */
export function getMonogram(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';

  const parts = trimmed.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    const a = Array.from(parts[0])[0] ?? '';
    const b = Array.from(parts[1])[0] ?? '';
    return (a + b).toUpperCase();
  }
  const chars = Array.from(trimmed);
  return (chars[0] ?? '?').toUpperCase();
}

/**
 * Measure helper interface so wrapText can be tested without a full browser DOM.
 */
export interface TextMeasurer {
  measureText: (text: string) => { width: number };
}

function truncateWithEllipsis(measurer: TextMeasurer, text: string, maxWidth: number): string {
  const ellipsis = '…';
  if (measurer.measureText(text).width <= maxWidth) {
    return text;
  }
  const chars = Array.from(text.trimEnd());
  while (chars.length > 0) {
    const candidate = `${chars.join('').trimEnd()}${ellipsis}`;
    if (measurer.measureText(candidate).width <= maxWidth) {
      return candidate;
    }
    chars.pop();
  }
  return ellipsis;
}

/**
 * Wraps mixed Latin + CJK text into at most `maxLines` lines within `maxWidth`.
 * Breaks on spaces for Latin words, falls back to character-level breaks for
 * CJK sequences or long unbroken tokens (hashes/URLs), and appends `…` if clipped.
 */
export function wrapText(
  measurer: TextMeasurer,
  rawText: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const text = rawText.replace(/\s+/g, ' ').trim();
  if (!text || maxLines <= 0 || maxWidth <= 0) {
    return [];
  }

  // Tokenize into: Latin/numeric runs, whitespace, or individual CJK/other chars
  const tokens = text.match(/(\s+|[A-Za-z0-9_@#./:-]+|.)/gu) ?? [text];
  const lines: string[] = [];
  let current = '';

  const pushTokenOverflow = (token: string, remainingIndex: number): boolean => {
    const chars = Array.from(token);
    for (let c = 0; c < chars.length; c += 1) {
      const ch = chars[c];
      const test = current + ch;
      if (measurer.measureText(test).width <= maxWidth || current.length === 0) {
        current = test;
      } else {
        lines.push(current.trimEnd());
        if (lines.length === maxLines - 1) {
          const rest = chars.slice(c).join('') + tokens.slice(remainingIndex + 1).join('');
          lines.push(truncateWithEllipsis(measurer, rest.trimStart(), maxWidth));
          return true;
        }
        current = ch;
      }
    }
    return false;
  };

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (/^\s+$/.test(token)) {
      if (current.length > 0 && !current.endsWith(' ')) {
        current += ' ';
      }
      continue;
    }

    const candidate = current + token;
    if (measurer.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    // Need to wrap
    if (lines.length === maxLines - 1) {
      const rest = candidate + tokens.slice(i + 1).join('');
      lines.push(truncateWithEllipsis(measurer, rest.trimStart(), maxWidth));
      return lines;
    }

    if (current.trim().length > 0) {
      lines.push(current.trimEnd());
      current = '';
      if (measurer.measureText(token).width <= maxWidth) {
        current = token;
      } else if (pushTokenOverflow(token, i)) {
        return lines;
      }
    } else if (pushTokenOverflow(token, i)) {
      return lines;
    }
  }

  if (current.trim().length > 0 && lines.length < maxLines) {
    lines.push(truncateWithEllipsis(measurer, current.trimEnd(), maxWidth));
  }

  return lines.slice(0, maxLines);
}

/**
 * Safely loads an avatar URL with CORS anonymous mode so the canvas is never
 * tainted when exporting PNG. Resolves to `null` on failure or timeout.
 */
export function loadAvatarImage(url?: string, timeoutMs = 5000): Promise<HTMLImageElement | null> {
  if (!url || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }

  const cached = avatarCache.get(url);
  if (cached) {
    return cached;
  }

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    let settled = false;

    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);

    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        finish(img);
      } else {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = url;
  });

  avatarCache.set(url, promise);
  return promise;
}

/**
 * Clears cached avatar promises (useful for tests).
 */
export function clearAvatarCache(): void {
  avatarCache.clear();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacing: number,
  align: 'left' | 'right' = 'left',
): number {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * letterSpacing;

  let cursor = align === 'right' ? x - totalWidth : x;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + letterSpacing;
  }
  return totalWidth;
}

function drawInnerBorder(ctx: CanvasRenderingContext2D, w: number, h: number, color: string): void {
  ctx.save();
  traceRoundedRect(ctx, 1, 1, w - 2, h - 2, CARD_CORNER_RADIUS - 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawAvatar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
  name: string,
  ink: CardInkPalette,
  avatarImage: HTMLImageElement | null,
): void {
  ctx.save();
  traceRoundedRect(ctx, x, y, size, size, radius);
  ctx.clip();

  if (avatarImage && avatarImage.naturalWidth > 0 && avatarImage.naturalHeight > 0) {
    // Aspect-fill (cover) crop
    const scale = Math.max(size / avatarImage.naturalWidth, size / avatarImage.naturalHeight);
    const dw = avatarImage.naturalWidth * scale;
    const dh = avatarImage.naturalHeight * scale;
    const dx = x + (size - dw) / 2;
    const dy = y + (size - dh) / 2;
    ctx.drawImage(avatarImage, dx, dy, dw, dh);
  } else {
    // Crisp monogram fallback
    ctx.fillStyle = ink.avatarBg;
    ctx.fillRect(x, y, size, size);

    const sheen = ctx.createLinearGradient(x, y, x + size, y + size);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, size, size);

    const monogram = getMonogram(name);
    ctx.fillStyle = ink.avatarText;
    ctx.font = `600 ${monogram.length > 1 ? 40 : 48}px ${SANS_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(monogram, x + size / 2, y + size / 2 + 2);
  }
  ctx.restore();

  // Crisp subtle frame around avatar
  ctx.save();
  traceRoundedRect(ctx, x + 0.75, y + 0.75, size - 1.5, size - 1.5, radius);
  ctx.strokeStyle = ink.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawFrontInk(
  ctx: CanvasRenderingContext2D,
  data: CardData,
  ink: CardInkPalette,
  w: number,
  h: number,
  avatarImage: HTMLImageElement | null,
): void {
  const padX = 64;
  const rightX = w - padX;

  drawInnerBorder(ctx, w, h, ink.border);

  // 1. Top row: Brand prefix pill + Brand name
  let brandCursorX = padX;
  const topBaselineY = 82;

  if (data.brandPrefix && data.brandPrefix.trim()) {
    const prefix = data.brandPrefix.trim().toUpperCase();
    ctx.save();
    ctx.font = `700 13px ${MONO_FONT}`;
    ctx.textBaseline = 'middle';
    const textW =
      Array.from(prefix).reduce((sum, ch) => sum + ctx.measureText(ch).width, 0) +
      Math.max(0, prefix.length - 1) * 1.8;
    const pillPadX = 11;
    const pillH = 26;
    const pillW = textW + pillPadX * 2;
    const pillY = topBaselineY - pillH / 2 - 2;

    traceRoundedRect(ctx, brandCursorX, pillY, pillW, pillH, 5);
    ctx.fillStyle = ink.brandPrefixBg;
    ctx.fill();

    ctx.fillStyle = ink.brandPrefixText;
    drawTrackedText(ctx, prefix, brandCursorX + pillPadX, pillY + pillH / 2 + 0.5, 1.8, 'left');
    ctx.restore();

    brandCursorX += pillW + 14;
  }

  ctx.save();
  ctx.fillStyle = ink.primaryText;
  ctx.font = `600 28px ${SANS_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(data.brandName, brandCursorX, topBaselineY - 1);
  ctx.restore();

  // 2. Top-right role badge: accent dash + uppercase mono label
  if (data.role && data.role.trim()) {
    const roleText = data.role.trim().toUpperCase();
    ctx.save();
    ctx.font = `600 15px ${MONO_FONT}`;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink.secondaryText;
    const roleW = drawTrackedText(ctx, roleText, rightX, topBaselineY - 1, 2.2, 'right');

    // Small accent pill bar to the left of role text
    const barW = 18;
    const barH = 3.5;
    const barX = rightX - roleW - 12 - barW;
    const barY = topBaselineY - 1 - barH / 2;
    traceRoundedRect(ctx, barX, barY, barW, barH, 2);
    ctx.fillStyle = ink.accent;
    ctx.fill();
    ctx.restore();
  }

  // 3. Avatar / Monogram block
  drawAvatar(ctx, padX, 136, 114, 20, data.name, ink, avatarImage);

  // 4. Serial & Primary Name (anchored above footer divider)
  ctx.save();
  ctx.font = `500 19px ${MONO_FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink.serialText ?? ink.secondaryText;
  drawTrackedText(ctx, data.serial, padX, 370, 1.1, 'left');
  ctx.restore();

  // Auto-scale name gently if very long so it stays inside card bounds
  ctx.save();
  let nameFontSize = 56;
  const maxNameWidth = w - padX * 2 - 40;
  ctx.font = `600 ${nameFontSize}px ${SANS_FONT}`;
  while (nameFontSize > 32 && ctx.measureText(data.name).width > maxNameWidth) {
    nameFontSize -= 2;
    ctx.font = `600 ${nameFontSize}px ${SANS_FONT}`;
  }
  ctx.fillStyle = ink.primaryText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const displayName = truncateWithEllipsis(ctx, data.name, maxNameWidth);
  ctx.fillText(displayName, padX, 444);
  ctx.restore();

  // 5. Footer divider
  const dividerY = 514;
  ctx.save();
  ctx.strokeStyle = ink.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, dividerY);
  ctx.lineTo(rightX, dividerY);
  ctx.stroke();
  ctx.restore();

  // 6. Footer meta: since (left) & handle (right)
  const footerY = 566;
  ctx.save();
  ctx.font = `500 18px ${MONO_FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink.secondaryText;
  if (data.since) {
    ctx.textAlign = 'left';
    ctx.fillText(data.since, padX, footerY);
  }
  if (data.handle) {
    ctx.textAlign = 'right';
    ctx.fillText(data.handle, rightX, footerY);
  }
  ctx.restore();
}

function drawBackInk(
  ctx: CanvasRenderingContext2D,
  data: CardData,
  ink: CardInkPalette,
  w: number,
  h: number,
): void {
  const padX = 64;
  const rightX = w - padX;
  const contentW = rightX - padX;

  drawInnerBorder(ctx, w, h, ink.border);

  // 1. Top matte magnetic stripe
  const stripeY = 54;
  const stripeH = 74;
  ctx.save();
  ctx.fillStyle = ink.magstripe;
  ctx.fillRect(0, stripeY, w, stripeH);

  // Subtle horizontal sheen inside stripe for physical realism
  const stripeSheen = ctx.createLinearGradient(0, stripeY, w, stripeY);
  stripeSheen.addColorStop(0, 'rgba(255, 255, 255, 0.02)');
  stripeSheen.addColorStop(0.35, 'rgba(255, 255, 255, 0.06)');
  stripeSheen.addColorStop(0.65, 'rgba(0, 0, 0, 0.08)');
  stripeSheen.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
  ctx.fillStyle = stripeSheen;
  ctx.fillRect(0, stripeY, w, stripeH);

  ctx.strokeStyle = ink.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, stripeY);
  ctx.lineTo(w, stripeY);
  ctx.moveTo(0, stripeY + stripeH);
  ctx.lineTo(w, stripeY + stripeH);
  ctx.stroke();
  ctx.restore();

  // 2. Version timeline ruler
  const rulerY = 172;
  const tickCount = 49;
  const hasProgress =
    typeof data.timelineProgress === 'number' && Number.isFinite(data.timelineProgress);
  const activeIndex = hasProgress
    ? Math.round(clamp(data.timelineProgress as number, 0, 1) * (tickCount - 1))
    : -1;

  ctx.save();
  for (let i = 0; i < tickCount; i += 1) {
    const t = i / (tickCount - 1);
    const tx = padX + t * contentW;
    const isActive = i === activeIndex;
    const isMajor = i % 8 === 0;

    if (isActive) {
      // Soft halo behind the highlighted milestone tick
      ctx.save();
      ctx.fillStyle = ink.accent;
      ctx.globalAlpha = 0.25;
      traceRoundedRect(ctx, tx - 5, rulerY - 6, 10, 36, 5);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = ink.accent;
      traceRoundedRect(ctx, tx - 2, rulerY - 4, 4, 32, 2);
      ctx.fill();
    } else {
      const tickH = isMajor ? 22 : 13;
      const tickY = rulerY + (24 - tickH) / 2;
      ctx.fillStyle = isMajor ? ink.secondaryText : ink.mutedText;
      ctx.globalAlpha = isMajor ? 0.55 : 0.45;
      ctx.fillRect(tx - 0.75, tickY, 1.5, tickH);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();

  // Timeline start / end labels
  if (data.timelineStart || data.timelineEnd) {
    ctx.save();
    ctx.font = `500 15px ${MONO_FONT}`;
    ctx.fillStyle = ink.mutedText;
    ctx.textBaseline = 'alphabetic';
    if (data.timelineStart) {
      ctx.textAlign = 'left';
      ctx.fillText(data.timelineStart, padX, 232);
    }
    if (data.timelineEnd) {
      ctx.textAlign = 'right';
      ctx.fillText(data.timelineEnd, rightX, 232);
    }
    ctx.restore();
  }

  // 3. Milestone block (fixed slot)
  if (data.milestoneLabel || data.milestoneMeta || data.milestoneTitle) {
    if (data.milestoneLabel) {
      ctx.save();
      const labelY = 304;
      const barW = 18;
      const barH = 3.5;
      traceRoundedRect(ctx, padX, labelY - barH / 2 - 1, barW, barH, 2);
      ctx.fillStyle = ink.accent;
      ctx.fill();

      ctx.font = `700 14px ${MONO_FONT}`;
      ctx.fillStyle = ink.accent;
      ctx.textBaseline = 'middle';
      drawTrackedText(ctx, data.milestoneLabel.toUpperCase(), padX + barW + 11, labelY, 2.2, 'left');
      ctx.restore();
    }

    if (data.milestoneMeta) {
      ctx.save();
      ctx.font = `500 17px ${MONO_FONT}`;
      ctx.fillStyle = ink.secondaryText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(data.milestoneMeta, padX, 344);
      ctx.restore();
    }

    if (data.milestoneTitle) {
      ctx.save();
      ctx.font = `600 32px ${SANS_FONT}`;
      ctx.fillStyle = ink.primaryText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const lines = wrapText(ctx, data.milestoneTitle, contentW, 2);
      lines.forEach((line, idx) => {
        ctx.fillText(line, padX, 398 + idx * 44);
      });
      ctx.restore();
    }
  }

  // 4. Footer divider
  const dividerY = 514;
  ctx.save();
  ctx.strokeStyle = ink.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, dividerY);
  ctx.lineTo(rightX, dividerY);
  ctx.stroke();
  ctx.restore();

  // 5. Bottom tagline / website (left) & serial (right)
  const footerY = 566;
  ctx.save();
  ctx.font = `500 16px ${MONO_FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink.serialText ?? ink.primaryText;
  const serialW = drawTrackedText(ctx, data.serial, rightX, footerY, 1, 'right');

  // Accent bar to the left of back serial
  const serialBarW = 14;
  const serialBarH = 3;
  traceRoundedRect(ctx, rightX - serialW - 12 - serialBarW, footerY - 7, serialBarW, serialBarH, 1.5);
  ctx.fillStyle = ink.accent;
  ctx.fill();

  const leftParts = [data.tagline, data.website].filter((v): v is string => Boolean(v && v.trim()));
  if (leftParts.length > 0) {
    const maxLeftW = contentW - serialW - 48;
    ctx.font = `400 16px ${SANS_FONT}`;
    ctx.fillStyle = ink.secondaryText;
    ctx.textAlign = 'left';
    const joined = truncateWithEllipsis(ctx, leftParts.join('  ·  '), maxLeftW);
    ctx.fillText(joined, padX, footerY);
  }
  ctx.restore();
}

/**
 * Draws Layer 3 (l-ink) for either front or back side on a 1000×631 logical coordinate canvas.
 */
export function drawCardInk(
  ctx: CanvasRenderingContext2D,
  data: CardData,
  ink: CardInkPalette,
  side: CardSide,
  avatarImage: HTMLImageElement | null = null,
  w = CARD_WIDTH,
  h = CARD_HEIGHT,
): void {
  ctx.clearRect(0, 0, w, h);
  if (side === 'front') {
    drawFrontInk(ctx, data, ink, w, h, avatarImage);
  } else {
    drawBackInk(ctx, data, ink, w, h);
  }
}
