import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

function createMock2DContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const noop = vi.fn();
  const gradient = { addColorStop: vi.fn() };

  const ctx = {
    canvas,
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    font: '16px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    save: noop,
    restore: noop,
    scale: noop,
    rotate: noop,
    translate: noop,
    setTransform: noop,
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    fillText: noop,
    drawImage: noop,
    setLineDash: noop,
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
    createPattern: vi.fn(() => ({}) as CanvasPattern),
    createImageData: vi.fn((w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    })),
    putImageData: noop,
    measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
  };

  return ctx as unknown as CanvasRenderingContext2D;
}

Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  configurable: true,
  value: function getContext(this: HTMLCanvasElement, contextId: string) {
    if (contextId === '2d') {
      return createMock2DContext(this);
    }
    return null;
  },
});

Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
  configurable: true,
  value: function toBlob(cb: BlobCallback, type = 'image/png') {
    cb(new Blob(['mock-png-bytes'], { type }));
  },
});
