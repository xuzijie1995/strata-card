import { createGrainPattern, type CardMaterial } from '../strata-card';

export const obsidianMaterial: CardMaterial = {
  id: 'obsidian',
  name: 'Obsidian',
  subtitle: 'Matte dark steel · concentric grid',
  drawBase(ctx, w, h, side) {
    // Deep brushed-matte obsidian metallic gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#12161d');
    bg.addColorStop(0.45, '#0b0e13');
    bg.addColorStop(1, '#07090d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle cool metallic bloom behind the emblem area
    const bloomX = side === 'front' ? w * 0.78 : w * 0.32;
    const bloomY = side === 'front' ? h * 0.44 : h * 0.56;
    const bloom = ctx.createRadialGradient(bloomX, bloomY, 20, bloomX, bloomY, w * 0.52);
    bloom.addColorStop(0, 'rgba(130, 155, 198, 0.085)');
    bloom.addColorStop(0.55, 'rgba(79, 134, 247, 0.025)');
    bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, w, h);

    // Fine micro-grain metal finish
    const grain = createGrainPattern(ctx, {
      seed: 42,
      alpha: 0.052,
      lightRgb: [220, 230, 245],
      darkRgb: [0, 0, 0],
    });
    if (grain) {
      ctx.fillStyle = grain;
      ctx.fillRect(0, 0, w, h);
    }

    // Soft perimeter vignette for sculptural depth
    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.68);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  },

  drawTopo(ctx, w, h, side) {
    // Orthogonal hairline grid
    const step = 42;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.036)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Concentric geometric reticle rings
    const cx = side === 'front' ? w * 0.775 : w * 0.34;
    const cy = side === 'front' ? h * 0.47 : h * 0.58;
    const baseOpacity = side === 'front' ? 1 : 0.45;
    const radii = [68, 134, 200, 266];

    radii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(218, 228, 245, ${((0.115 - idx * 0.022) * baseOpacity).toFixed(4)})`;
      ctx.lineWidth = idx === 1 ? 1.35 : 1;
      ctx.stroke();
    });

    // Subtle orthogonal reticle axes through concentric center
    const axisLen = side === 'front' ? 230 : 180;
    ctx.strokeStyle = `rgba(218, 228, 245, ${(0.055 * baseOpacity).toFixed(4)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - axisLen, cy + 0.5);
    ctx.lineTo(cx + axisLen, cy + 0.5);
    ctx.moveTo(cx + 0.5, cy - axisLen);
    ctx.lineTo(cx + 0.5, cy + axisLen);
    ctx.stroke();

    // Fine cardinal ticks on middle ring
    const tickRadius = 134;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.18 * baseOpacity).toFixed(4)})`;
    for (let a = 0; a < 12; a += 1) {
      const angle = (a / 12) * Math.PI * 2;
      const inner = a % 3 === 0 ? tickRadius - 8 : tickRadius - 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * tickRadius, cy + Math.sin(angle) * tickRadius);
      ctx.stroke();
    }

    // Center precision pip
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(79, 134, 247, ${(0.45 * baseOpacity).toFixed(4)})`;
    ctx.fill();
    ctx.restore();
  },

  ink: {
    primaryText: '#f4f7fb',
    secondaryText: '#9aa6b8',
    mutedText: '#606c7e',
    accent: '#4f86f7',
    divider: 'rgba(255, 255, 255, 0.11)',
    border: 'rgba(255, 255, 255, 0.15)',
    magstripe: '#05070a',
    avatarBg: '#171d26',
    avatarText: '#e6edf6',
    brandPrefixBg: 'rgba(255, 255, 255, 0.12)',
    brandPrefixText: '#e8eef7',
    serialText: '#cbd5e1',
  },

  rim: {
    dark: [50, 48, 46],
    light: [130, 128, 126],
  },

  gloss: {
    bandColor: '225, 235, 255',
    bandMaxAlpha: 0.26,
    spotColor: '246, 248, 250',
    spotAlpha: 0.16,
  },

  shadowColor: 'rgba(0, 0, 0, 0.58)',
};
