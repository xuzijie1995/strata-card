import { createPaperFiberPattern, type CardMaterial } from '../strata-card';

export const blueprintMaterial: CardMaterial = {
  id: 'blueprint',
  name: 'Blueprint',
  subtitle: 'Prussian drafting blue · coordinate grid',
  drawBase(ctx, w, h, side) {
    // Deep Prussian cyanotype drafting gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#08182d');
    bg.addColorStop(0.5, '#0c2341');
    bg.addColorStop(1, '#091b33');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle overhead drafting lamp glow
    const lampX = side === 'front' ? w * 0.66 : w * 0.42;
    const lamp = ctx.createRadialGradient(lampX, h * 0.36, 20, lampX, h * 0.36, w * 0.62);
    lamp.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
    lamp.addColorStop(0.55, 'rgba(30, 96, 168, 0.05)');
    lamp.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);

    // Cotton blueprint paper fiber & micro-grain
    const fiber = createPaperFiberPattern(ctx, {
      seed: 777,
      alpha: 0.052,
      fiberRgb: [165, 218, 255],
    });
    if (fiber) {
      ctx.fillStyle = fiber;
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle edge darkening
    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.3, w * 0.5, h * 0.5, w * 0.7);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(2, 10, 22, 0.42)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  },

  drawTopo(ctx, w, h, side) {
    ctx.save();
    const opacityScale = side === 'front' ? 1 : 0.52;

    // Minor architectural grid (25px)
    const minor = 25;
    ctx.strokeStyle = `rgba(125, 211, 252, ${(0.045 * opacityScale).toFixed(4)})`;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (let x = minor; x < w; x += minor) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = minor; y < h; y += minor) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Major architectural grid (100px)
    const major = 100;
    ctx.strokeStyle = `rgba(125, 211, 252, ${(0.115 * opacityScale).toFixed(4)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = major; x < w; x += major) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = major; y < h; y += major) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Coordinate dot matrix at major intersections
    ctx.fillStyle = `rgba(56, 189, 248, ${(0.28 * opacityScale).toFixed(4)})`;
    for (let x = major; x < w; x += major) {
      for (let y = major; y < h; y += major) {
        ctx.fillRect(x - 1, y - 1, 2.5, 2.5);
      }
    }

    // Technical crosshair reticles & orthographic projection schematic
    const drawCrosshair = (cx: number, cy: number, size: number, alpha: number) => {
      ctx.strokeStyle = `rgba(125, 211, 252, ${(alpha * opacityScale).toFixed(4)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - size, cy);
      ctx.lineTo(cx - 4, cy);
      ctx.moveTo(cx + 4, cy);
      ctx.lineTo(cx + size, cy);
      ctx.moveTo(cx, cy - size);
      ctx.lineTo(cx, cy - 4);
      ctx.moveTo(cx, cy + 4);
      ctx.lineTo(cx, cy + size);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.stroke();
    };

    if (side === 'front') {
      const cx = 780;
      const cy = 290;
      // Dashed drafting circles
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.18)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, 126, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 74, 0, Math.PI * 2);
      ctx.stroke();

      // 45-degree engineering dimension lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.beginPath();
      ctx.moveTo(cx - 155, cy + 155);
      ctx.lineTo(cx + 155, cy - 155);
      ctx.stroke();

      drawCrosshair(cx, cy, 22, 0.42);
      drawCrosshair(600, 200, 12, 0.25);
      drawCrosshair(900, 400, 12, 0.25);
    } else {
      drawCrosshair(800, 300, 16, 0.34);
      drawCrosshair(200, 400, 12, 0.24);
    }

    // Subtle technical corner crop brackets
    const m = 28;
    const arm = 16;
    ctx.strokeStyle = `rgba(125, 211, 252, ${(0.24 * opacityScale).toFixed(4)})`;
    ctx.lineWidth = 1.2;
    const corners: Array<[number, number, number, number]> = [
      [m, m, 1, 1],
      [w - m, m, -1, 1],
      [m, h - m, 1, -1],
      [w - m, h - m, -1, -1],
    ];
    corners.forEach(([x, y, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * arm, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * arm);
      ctx.stroke();
    });

    ctx.restore();
  },

  ink: {
    primaryText: '#f0f8ff',
    secondaryText: '#9cc7e8',
    mutedText: '#6290b6',
    accent: '#38bdf8',
    divider: 'rgba(125, 211, 252, 0.22)',
    border: 'rgba(125, 211, 252, 0.30)',
    magstripe: '#050f1e',
    avatarBg: '#102b4d',
    avatarText: '#bae6fd',
    brandPrefixBg: 'rgba(56, 189, 248, 0.20)',
    brandPrefixText: '#7dd3fc',
    serialText: '#7dd3fc',
  },

  rim: {
    dark: [18, 46, 78],
    light: [96, 178, 232],
  },

  gloss: {
    bandColor: '186, 230, 253',
    bandMaxAlpha: 0.24,
    spotColor: '224, 242, 254',
    spotAlpha: 0.16,
  },

  shadowColor: 'rgba(3, 14, 30, 0.62)',
};
