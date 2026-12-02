import { createGrainPattern, type CardMaterial } from '../strata-card';

export const blackGoldMaterial: CardMaterial = {
  id: 'blackGold',
  name: 'Black Gold',
  subtitle: 'Obsidian matte · gilded contours',
  drawBase(ctx, w, h, side) {
    // Rich warm obsidian-espresso metallic matte base
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#16120e');
    bg.addColorStop(0.5, '#0e0c0a');
    bg.addColorStop(1, '#080705');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle warm champagne-gold diffuse ambient glow in corners
    const glowX = side === 'front' ? w * 0.84 : w * 0.18;
    const glow = ctx.createRadialGradient(glowX, h * 0.24, 10, glowX, h * 0.24, w * 0.56);
    glow.addColorStop(0, 'rgba(214, 173, 92, 0.13)');
    glow.addColorStop(0.5, 'rgba(182, 132, 56, 0.045)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const counterGlow = ctx.createRadialGradient(w * 0.12, h * 0.88, 10, w * 0.12, h * 0.88, w * 0.42);
    counterGlow.addColorStop(0, 'rgba(196, 150, 74, 0.065)');
    counterGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = counterGlow;
    ctx.fillRect(0, 0, w, h);

    // Fine satin sandblasted grain
    const grain = createGrainPattern(ctx, {
      seed: 314,
      alpha: 0.046,
      lightRgb: [242, 218, 165],
      darkRgb: [0, 0, 0],
    });
    if (grain) {
      ctx.fillStyle = grain;
      ctx.fillRect(0, 0, w, h);
    }

    // Gentle vignette
    const vignette = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.26, w * 0.5, h * 0.5, w * 0.68);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  },

  drawTopo(ctx, w, h, side) {
    ctx.save();
    const opacityScale = side === 'front' ? 1 : 0.46;

    // Flowing organic topographic contour waves
    const waveCount = 15;
    const phaseOffset = side === 'front' ? 0 : 1.7;

    for (let i = 0; i < waveCount; i += 1) {
      const t = i / (waveCount - 1);
      const isIndexContour = i % 4 === 0;
      const baseY = -40 + t * (h + 160);

      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 18) {
        const nx = x / w;
        const primary = Math.sin(nx * 4.2 + t * 2.8 + phaseOffset) * (32 + t * 24);
        const harmonic = Math.cos(nx * 8.5 - t * 3.4 + phaseOffset * 0.6) * 14;
        const ridge = Math.sin((nx - 0.72) * 3.4 + t * 1.6) * 26;
        const y = baseY + primary + harmonic + ridge * (side === 'front' ? 1 : 0.6);

        if (x === -20) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      const alpha = (isIndexContour ? 0.165 : 0.075) * opacityScale;
      ctx.strokeStyle = `rgba(218, 178, 98, ${alpha.toFixed(4)})`;
      ctx.lineWidth = isIndexContour ? 1.45 : 0.9;
      ctx.stroke();
    }

    // Subtle concentric topographic summit loops in upper-right (front)
    if (side === 'front') {
      const summitX = w * 0.81;
      const summitY = h * 0.34;
      for (let k = 1; k <= 4; k += 1) {
        ctx.beginPath();
        const rx = 34 * k;
        const ry = 22 * k;
        ctx.ellipse(summitX, summitY, rx, ry, -0.32, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(232, 196, 120, ${(0.18 - k * 0.032).toFixed(4)})`;
        ctx.lineWidth = k === 1 ? 1.3 : 0.9;
        ctx.stroke();
      }
    }

    ctx.restore();
  },

  ink: {
    primaryText: '#f8f3e8',
    secondaryText: '#b8aa91',
    mutedText: '#7a6e5b',
    accent: '#d6ad5c',
    divider: 'rgba(214, 173, 92, 0.22)',
    border: 'rgba(214, 173, 92, 0.30)',
    magstripe: '#060504',
    avatarBg: '#1d1812',
    avatarText: '#ebcc89',
    brandPrefixBg: 'rgba(214, 173, 92, 0.16)',
    brandPrefixText: '#e6c57a',
    serialText: '#d6ad5c',
  },

  rim: {
    dark: [74, 55, 28],
    light: [226, 186, 108],
  },

  gloss: {
    bandColor: '245, 215, 148',
    bandMaxAlpha: 0.28,
    spotColor: '255, 236, 188',
    spotAlpha: 0.18,
  },

  shadowColor: 'rgba(10, 7, 2, 0.62)',
};
