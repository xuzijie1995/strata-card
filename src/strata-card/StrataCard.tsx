'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import styles from './StrataCard.module.css';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  type CardMaterial,
  type CardSide,
  type ExportPngOptions,
  type StrataCardHandle,
  type StrataCardProps,
} from './types';
import { clamp, interpolateRgb, rgbToCss } from './noise';
import { drawCardInk, loadAvatarImage } from './inkRenderer';
import { exportCardPng } from './exportPng';

const MAX_TILT_DEG = 8;

function configureCanvas(canvas: HTMLCanvasElement, dpr: number): CanvasRenderingContext2D | null {
  const targetW = Math.round(CARD_WIDTH * dpr);
  const targetH = Math.round(CARD_HEIGHT * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  return ctx;
}

function getRestingRimColor(material: CardMaterial): string {
  return rgbToCss(interpolateRgb(material.rim.dark, material.rim.light, 0.35));
}

export const StrataCard = forwardRef<StrataCardHandle, StrataCardProps>(function StrataCard(
  {
    data,
    material,
    defaultSide = 'front',
    interactive = true,
    onSideChange,
    className,
  },
  ref,
) {
  const [side, setSideState] = useState<CardSide>(defaultSide);
  const sideRef = useRef<CardSide>(defaultSide);
  sideRef.current = side;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const frontBaseRef = useRef<HTMLCanvasElement | null>(null);
  const frontTopoRef = useRef<HTMLCanvasElement | null>(null);
  const frontInkRef = useRef<HTMLCanvasElement | null>(null);
  const backBaseRef = useRef<HTMLCanvasElement | null>(null);
  const backTopoRef = useRef<HTMLCanvasElement | null>(null);
  const backInkRef = useRef<HTMLCanvasElement | null>(null);

  const avatarImgRef = useRef<HTMLImageElement | null>(null);
  const materialRef = useRef<CardMaterial>(material);
  materialRef.current = material;

  const dataRef = useRef(data);
  dataRef.current = data;

  const setSide = useCallback(
    (nextSide: CardSide) => {
      setSideState((prev) => {
        if (prev === nextSide) return prev;
        onSideChange?.(nextSide);
        return nextSide;
      });
    },
    [onSideChange],
  );

  const flip = useCallback(() => {
    setSideState((prev) => {
      const next: CardSide = prev === 'front' ? 'back' : 'front';
      onSideChange?.(next);
      return next;
    });
  }, [onSideChange]);

  useImperativeHandle(
    ref,
    () => ({
      flip,
      setSide,
      exportPng: async (options?: ExportPngOptions) => {
        await exportCardPng(dataRef.current, materialRef.current, {
          side: options?.side ?? sideRef.current,
          filename: options?.filename,
          scale: options?.scale,
        });
      },
    }),
    [flip, setSide],
  );

  // Paint Layer 1 (base) & Layer 2 (topo) whenever material changes
  useEffect(() => {
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

    const fBase = frontBaseRef.current ? configureCanvas(frontBaseRef.current, dpr) : null;
    if (fBase) material.drawBase(fBase, CARD_WIDTH, CARD_HEIGHT, 'front');

    const bBase = backBaseRef.current ? configureCanvas(backBaseRef.current, dpr) : null;
    if (bBase) material.drawBase(bBase, CARD_WIDTH, CARD_HEIGHT, 'back');

    const fTopo = frontTopoRef.current ? configureCanvas(frontTopoRef.current, dpr) : null;
    if (fTopo) material.drawTopo(fTopo, CARD_WIDTH, CARD_HEIGHT, 'front');

    const bTopo = backTopoRef.current ? configureCanvas(backTopoRef.current, dpr) : null;
    if (bTopo) material.drawTopo(bTopo, CARD_WIDTH, CARD_HEIGHT, 'back');
  }, [material]);

  // Paint Layer 3 (ink) on data / material / avatar / web-font readiness
  const paintInkLayers = useCallback(
    (avatarImg: HTMLImageElement | null) => {
      const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

      const fInk = frontInkRef.current ? configureCanvas(frontInkRef.current, dpr) : null;
      if (fInk) {
        drawCardInk(fInk, data, material.ink, 'front', avatarImg, CARD_WIDTH, CARD_HEIGHT);
      }

      const bInk = backInkRef.current ? configureCanvas(backInkRef.current, dpr) : null;
      if (bInk) {
        drawCardInk(bInk, data, material.ink, 'back', null, CARD_WIDTH, CARD_HEIGHT);
      }
    },
    [data, material.ink],
  );

  useEffect(() => {
    let cancelled = false;

    paintInkLayers(avatarImgRef.current);

    if (data.avatarUrl) {
      loadAvatarImage(data.avatarUrl).then((img) => {
        if (cancelled) return;
        avatarImgRef.current = img;
        paintInkLayers(img);
      });
    } else if (avatarImgRef.current !== null) {
      avatarImgRef.current = null;
      paintInkLayers(null);
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          paintInkLayers(avatarImgRef.current);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [data, material.ink, paintInkLayers]);

  const resetTiltVars = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    el.classList.remove(styles.isLit);
    const rim = getRestingRimColor(materialRef.current);
    el.style.setProperty('--sc-px', '0');
    el.style.setProperty('--sc-py', '0');
    el.style.setProperty('--sc-rx', '0deg');
    el.style.setProperty('--sc-ry', '0deg');
    el.style.setProperty('--sc-mx', '50%');
    el.style.setProperty('--sc-my', '50%');
    el.style.setProperty('--sc-band', '50%');
    el.style.setProperty('--sc-band-a', '0');
    el.style.setProperty('--sc-rim-left', rim);
    el.style.setProperty('--sc-rim-right', rim);
  }, []);

  useEffect(() => {
    resetTiltVars();
  }, [interactive, material, resetTiltVars]);

  // High-frequency pointer handler: writes ONLY CSS variables (zero setState, zero canvas redraw)
  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (
        !interactive ||
        event.pointerType === 'touch' ||
        !Number.isFinite(event.clientX) ||
        !Number.isFinite(event.clientY)
      ) {
        return;
      }
      const el = stageRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      const ny = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      const px = nx * 2 - 1;
      const py = ny * 2 - 1;

      const rx = (-py * MAX_TILT_DEG).toFixed(3);
      const ry = (px * MAX_TILT_DEG).toFixed(3);
      const mx = `${(nx * 100).toFixed(2)}%`;
      const my = `${(ny * 100).toFixed(2)}%`;

      // Physical directional key-light reflection:
      // Sweeps opposite to cursor X, peaks near the card center when hovering left,
      // and smoothly fades out when hovering toward the right side.
      const bandPos = clamp(54 - nx * 64 - (ny - 0.5) * 14, -22, 60);
      const leftBias = clamp((0.76 - nx) / 0.76, 0, 1);
      const smoothBias = leftBias * leftBias * (3 - 2 * leftBias);
      const verticalFactor = 1 - Math.abs(py) * 0.2;
      const mat = materialRef.current;
      const bandAlpha = (mat.gloss.bandMaxAlpha * smoothBias * verticalFactor).toFixed(4);

      // Swap rim factors when flipped so screen-left/screen-right edge lighting stays consistent
      const rimSign = sideRef.current === 'back' ? -1 : 1;
      const leftFactor = clamp(0.5 - px * 0.5 * rimSign, 0, 1);
      const rightFactor = clamp(0.5 + px * 0.5 * rimSign, 0, 1);
      const rimLeft = rgbToCss(interpolateRgb(mat.rim.dark, mat.rim.light, leftFactor));
      const rimRight = rgbToCss(interpolateRgb(mat.rim.dark, mat.rim.light, rightFactor));

      el.classList.add(styles.isLit);
      el.style.setProperty('--sc-px', px.toFixed(4));
      el.style.setProperty('--sc-py', py.toFixed(4));
      el.style.setProperty('--sc-rx', `${rx}deg`);
      el.style.setProperty('--sc-ry', `${ry}deg`);
      el.style.setProperty('--sc-mx', mx);
      el.style.setProperty('--sc-my', my);
      el.style.setProperty('--sc-band', `${bandPos.toFixed(2)}%`);
      el.style.setProperty('--sc-band-a', bandAlpha);
      el.style.setProperty('--sc-rim-left', rimLeft);
      el.style.setProperty('--sc-rim-right', rimRight);
    },
    [interactive],
  );

  const handlePointerLeave = useCallback(() => {
    if (!interactive) return;
    resetTiltVars();
  }, [interactive, resetTiltVars]);

  const handleClick = useCallback(() => {
    if (!interactive) return;
    flip();
  }, [interactive, flip]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (!interactive) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        flip();
      }
    },
    [interactive, flip],
  );

  const isFlipped = side === 'back';
  const restingRim = getRestingRimColor(material);
  const stageStyle = {
    '--sc-band-color': material.gloss.bandColor,
    '--sc-spot-color': material.gloss.spotColor,
    '--sc-spot-alpha': String(material.gloss.spotAlpha),
    '--sc-shadow-color': material.shadowColor ?? 'rgba(0, 0, 0, 0.56)',
    '--sc-rim-left': restingRim,
    '--sc-rim-right': restingRim,
  } as CSSProperties;

  const ariaLabelParts = [
    data.brandPrefix ? `${data.brandPrefix} ${data.brandName}` : data.brandName,
    data.name,
    data.serial,
    data.role,
    `showing ${side} side`,
    interactive ? 'activate to flip' : undefined,
  ].filter(Boolean);

  const stageClassName = [
    styles.stage,
    interactive ? styles.interactive : '',
    isFlipped ? styles.isFlipped : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={stageRef}
      className={stageClassName}
      style={stageStyle}
      data-side={side}
      data-material={material.id}
      role={interactive ? 'button' : 'img'}
      tabIndex={interactive ? 0 : undefined}
      aria-pressed={interactive ? isFlipped : undefined}
      aria-label={ariaLabelParts.join(', ')}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.tilt}>
        <div className={styles.shadow} aria-hidden="true" />
        <div className={styles.flipper}>
          {/* Left & Right metallic thickness edges */}
          <div className={`${styles.rim} ${styles.rimLeft}`} aria-hidden="true" />
          <div className={`${styles.rim} ${styles.rimRight}`} aria-hidden="true" />

          {/* Front Face */}
          <div className={`${styles.face} ${styles.front}`} aria-hidden={isFlipped}>
            <canvas ref={frontBaseRef} className={`${styles.layer} ${styles.layerBase}`} />
            <canvas ref={frontTopoRef} className={`${styles.layer} ${styles.layerTopo}`} />
            <canvas ref={frontInkRef} className={`${styles.layer} ${styles.layerInk}`} />
            <div className={styles.gloss} aria-hidden="true" />
          </div>

          {/* Back Face */}
          <div className={`${styles.face} ${styles.back}`} aria-hidden={!isFlipped}>
            <canvas ref={backBaseRef} className={`${styles.layer} ${styles.layerBase}`} />
            <canvas ref={backTopoRef} className={`${styles.layer} ${styles.layerTopo}`} />
            <canvas ref={backInkRef} className={`${styles.layer} ${styles.layerInk}`} />
            <div className={styles.gloss} aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
});
