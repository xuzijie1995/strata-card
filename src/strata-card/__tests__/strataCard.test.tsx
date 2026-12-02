import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  StrataCard,
  buildDefaultFilename,
  getMonogram,
  interpolateRgb,
  renderCompositeCardCanvas,
  rgbToCss,
  wrapText,
  type StrataCardHandle,
  type TextMeasurer,
} from '../index';
import { MATERIALS, getMaterialById, obsidianMaterial } from '../../materials';
import { SAMPLE_CARD_DATA } from '../../demo/sampleData';

const fixedWidthMeasurer: TextMeasurer = {
  measureText: (text: string) => ({
    width: Array.from(text).reduce((sum, ch) => sum + (/[\u4e00-\u9fff]/.test(ch) ? 20 : 10), 0),
  }),
};

describe('inkRenderer pure helpers', () => {
  it('wraps English sentences onto at most 2 lines and adds ellipsis on overflow', () => {
    const lines = wrapText(
      fixedWidthMeasurer,
      'Layered metallic card engine with zero external WebGL runtime dependencies',
      260,
      2,
    );
    expect(lines).toHaveLength(2);
    expect(lines[0].length).toBeGreaterThan(0);
    expect(lines[1].endsWith('…')).toBe(true);
    expect(fixedWidthMeasurer.measureText(lines[0]).width).toBeLessThanOrEqual(260);
    expect(fixedWidthMeasurer.measureText(lines[1]).width).toBeLessThanOrEqual(260);
  });

  it('wraps CJK and unbroken long tokens cleanly without overflowing maxWidth', () => {
    const cjkLines = wrapText(
      fixedWidthMeasurer,
      '修复华为云对象存储列举接口在高并发场景下偶发空指针异常的问题',
      200,
      2,
    );
    expect(cjkLines).toHaveLength(2);
    expect(cjkLines[1].endsWith('…')).toBe(true);
    expect(fixedWidthMeasurer.measureText(cjkLines[0]).width).toBeLessThanOrEqual(200);
    expect(fixedWidthMeasurer.measureText(cjkLines[1]).width).toBeLessThanOrEqual(200);

    const hashLines = wrapText(
      fixedWidthMeasurer,
      'sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      220,
      2,
    );
    expect(hashLines).toHaveLength(2);
    expect(hashLines[1].endsWith('…')).toBe(true);
  });

  it('computes monograms for single-word, multi-word, CJK, and empty names', () => {
    expect(getMonogram('novadev')).toBe('N');
    expect(getMonogram('Cloud Xu')).toBe('CX');
    expect(getMonogram('张伟')).toBe('张');
    expect(getMonogram('   ')).toBe('?');
  });
});

describe('rim lighting & export helpers', () => {
  it('interpolates RGB tuples with clamping', () => {
    expect(interpolateRgb([50, 50, 50], [150, 100, 250], 0)).toEqual([50, 50, 50]);
    expect(interpolateRgb([50, 50, 50], [150, 100, 250], 0.5)).toEqual([100, 75, 150]);
    expect(interpolateRgb([50, 50, 50], [150, 100, 250], 1)).toEqual([150, 100, 250]);
    expect(interpolateRgb([50, 50, 50], [150, 100, 250], 2.5)).toEqual([150, 100, 250]);
    expect(rgbToCss([100, 75, 150])).toBe('rgb(100, 75, 150)');
  });

  it('builds sanitized default filenames and renders 2x composite canvases', () => {
    expect(buildDefaultFilename(SAMPLE_CARD_DATA, obsidianMaterial, 'front')).toBe(
      'nova_dev-obsidian-front.png',
    );
    const canvas = renderCompositeCardCanvas({
      data: SAMPLE_CARD_DATA,
      material: obsidianMaterial,
      side: 'back',
      scale: 2,
    });
    expect(canvas.width).toBe(2000);
    expect(canvas.height).toBe(1262);
  });
});

describe('v1 dark metallic materials registry', () => {
  it('exposes 3 unique, complete dark materials that draw both sides without throwing', () => {
    expect(MATERIALS).toHaveLength(3);
    const ids = new Set(MATERIALS.map((m) => m.id));
    expect(ids).toEqual(new Set(['obsidian', 'blackGold', 'blueprint']));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;

    for (const mat of MATERIALS) {
      expect(mat.name.length).toBeGreaterThan(0);
      expect(mat.ink.primaryText).toBeTruthy();
      expect(mat.rim.dark).toHaveLength(3);
      expect(mat.rim.light).toHaveLength(3);
      expect(() => mat.drawBase(ctx, 1000, 631, 'front')).not.toThrow();
      expect(() => mat.drawBase(ctx, 1000, 631, 'back')).not.toThrow();
      expect(() => mat.drawTopo(ctx, 1000, 631, 'front')).not.toThrow();
      expect(() => mat.drawTopo(ctx, 1000, 631, 'back')).not.toThrow();
    }

    expect(getMaterialById('blackGold').id).toBe('blackGold');
    expect(getMaterialById('blueprint').id).toBe('blueprint');
    expect(getMaterialById('non-existent').id).toBe('obsidian');
  });
});

describe('<StrataCard /> interaction & performance contract', () => {
  it('flips on click and keyboard Enter/Space and notifies onSideChange', () => {
    const onSideChange = vi.fn();
    render(
      <StrataCard
        data={SAMPLE_CARD_DATA}
        material={obsidianMaterial}
        onSideChange={onSideChange}
      />,
    );

    const card = screen.getByRole('button');
    expect(card).toHaveAttribute('data-side', 'front');
    expect(card).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(card);
    expect(card).toHaveAttribute('data-side', 'back');
    expect(card).toHaveAttribute('aria-pressed', 'true');
    expect(onSideChange).toHaveBeenLastCalledWith('back');

    fireEvent.keyDown(card, { key: 'Enter' });
    expect(card).toHaveAttribute('data-side', 'front');
    expect(onSideChange).toHaveBeenLastCalledWith('front');

    fireEvent.keyDown(card, { key: ' ' });
    expect(card).toHaveAttribute('data-side', 'back');
    expect(onSideChange).toHaveBeenLastCalledWith('back');
  });

  it('updates CSS variables on mouse pointer move without triggering React re-renders and ignores touch tilt', () => {
    let renderCount = 0;
    function Harness() {
      renderCount += 1;
      return <StrataCard data={SAMPLE_CARD_DATA} material={obsidianMaterial} />;
    }

    render(<Harness />);
    const card = screen.getByRole('button');
    const initialRenders = renderCount;

    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 500,
      height: 315,
      right: 500,
      bottom: 315,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const dispatchPointerMove = (clientX: number, clientY: number, pointerType: string) => {
      const evt = new MouseEvent('pointermove', { bubbles: true, clientX, clientY });
      Object.defineProperty(evt, 'pointerType', { value: pointerType });
      fireEvent(card, evt);
    };

    // Touch move should skip hover tilt
    dispatchPointerMove(450, 50, 'touch');
    expect(card.style.getPropertyValue('--sc-px')).toBe('0');

    // Mouse move near right edge: spotlight tracks right, diagonal sheen fades out (inverse optics)
    dispatchPointerMove(450, 157, 'mouse');
    expect(Number(card.style.getPropertyValue('--sc-px'))).toBeCloseTo(0.8, 2);
    expect(card.style.getPropertyValue('--sc-ry')).toContain('deg');
    expect(card.style.getPropertyValue('--sc-rim-right')).toMatch(/^rgb\(/);
    expect(Number(card.style.getPropertyValue('--sc-band-a'))).toBe(0);
    const rightBandPos = parseFloat(card.style.getPropertyValue('--sc-band'));

    // Mouse move near left edge: diagonal sheen pulls in opposite to spotlight, peaking near center
    dispatchPointerMove(60, 157, 'mouse');
    const leftBandPos = parseFloat(card.style.getPropertyValue('--sc-band'));
    expect(Number(card.style.getPropertyValue('--sc-band-a'))).toBeGreaterThan(0.15);
    expect(leftBandPos).toBeGreaterThan(rightBandPos);
    expect(leftBandPos).toBeLessThanOrEqual(60);
    expect(renderCount).toBe(initialRenders);

    // Leave resets tilt cleanly
    fireEvent.pointerLeave(card);
    expect(card.style.getPropertyValue('--sc-px')).toBe('0');
    expect(card.style.getPropertyValue('--sc-rx')).toBe('0deg');
  });

  it('respects interactive={false} while keeping imperative ref controls active', () => {
    const ref = createRef<StrataCardHandle>();
    const onSideChange = vi.fn();

    render(
      <StrataCard
        ref={ref}
        data={SAMPLE_CARD_DATA}
        material={obsidianMaterial}
        interactive={false}
        onSideChange={onSideChange}
      />,
    );

    const card = screen.getByRole('img');
    expect(card).not.toHaveAttribute('tabindex');
    expect(card).toHaveAttribute('data-side', 'front');

    fireEvent.click(card);
    expect(card).toHaveAttribute('data-side', 'front');
    expect(onSideChange).not.toHaveBeenCalled();

    // Imperative handle still works
    act(() => {
      ref.current?.setSide('back');
    });
    expect(card).toHaveAttribute('data-side', 'back');
    expect(onSideChange).toHaveBeenCalledWith('back');
  });
});
