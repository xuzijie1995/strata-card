import { useCallback, useRef, useState } from 'react';
import { StrataCard, type CardSide, type StrataCardHandle } from '../strata-card';
import { MATERIALS } from '../materials';
import { SAMPLE_CARD_DATA } from './sampleData';
import './App.css';

const MATERIAL_SWATCHES: Record<string, string> = {
  obsidian: 'linear-gradient(135deg, #27303f 0%, #090c10 100%)',
  blackGold: 'linear-gradient(135deg, #d6ad5c 0%, #14110e 65%)',
  blueprint: 'linear-gradient(135deg, #38bdf8 0%, #09182b 65%)',
};

export function App() {
  const cardRef = useRef<StrataCardHandle>(null);
  const [materialId, setMaterialId] = useState<string>(MATERIALS[0].id);
  const [side, setSide] = useState<CardSide>('front');
  const [exportState, setExportState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const activeMaterial = MATERIALS.find((m) => m.id === materialId) ?? MATERIALS[0];

  const handleSavePng = useCallback(async () => {
    if (!cardRef.current || exportState === 'saving') return;
    setExportState('saving');
    try {
      await cardRef.current.exportPng({ side, scale: 2 });
      setExportState('saved');
      window.setTimeout(() => setExportState('idle'), 1600);
    } catch {
      setExportState('error');
      window.setTimeout(() => setExportState('idle'), 2200);
    }
  }, [exportState, side]);

  const handleFlip = useCallback(() => {
    cardRef.current?.flip();
  }, []);

  return (
    <div
      className="gallery"
      style={{ '--gallery-accent': activeMaterial.ink.accent } as React.CSSProperties}
    >
      <header className="gallery-header">
        <div className="gallery-brand">
          <span className="gallery-brand-mark" aria-hidden="true" />
          <span className="gallery-brand-title">StrataCard</span>
          <span className="gallery-brand-tag">ZERO-WEBGL 3D</span>
        </div>

        <nav className="material-bar" aria-label="Card materials">
          {MATERIALS.map((mat) => {
            const isActive = mat.id === activeMaterial.id;
            return (
              <button
                key={mat.id}
                type="button"
                className={`material-pill ${isActive ? 'is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => setMaterialId(mat.id)}
              >
                <span
                  className="material-swatch"
                  style={{ background: MATERIAL_SWATCHES[mat.id] ?? mat.ink.accent }}
                  aria-hidden="true"
                />
                <span>{mat.name}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="gallery-stage">
        <div className="stage-heading">
          <h1 className="stage-title">{SAMPLE_CARD_DATA.name}&apos;s Card</h1>
          <p className="stage-meta">
            <span>{SAMPLE_CARD_DATA.serial}</span>
            <span className="meta-dot" aria-hidden="true">
              ·
            </span>
            <span>{activeMaterial.subtitle}</span>
          </p>
        </div>

        <div className="card-showcase">
          <StrataCard
            ref={cardRef}
            data={SAMPLE_CARD_DATA}
            material={activeMaterial}
            onSideChange={setSide}
          />
        </div>

        <p className="stage-hint">
          CLICK THE CARD TO TURN IT OVER · SHOWING {side.toUpperCase()}
        </p>

        <div className="stage-actions">
          <button
            type="button"
            className="action-btn action-btn-primary"
            onClick={handleSavePng}
            disabled={exportState === 'saving'}
          >
            {exportState === 'saving'
              ? 'Rendering 2x PNG...'
              : exportState === 'saved'
                ? 'Saved 2000×1262 PNG'
                : exportState === 'error'
                  ? 'Export Failed'
                  : 'Save PNG'}
          </button>

          <button type="button" className="action-btn" onClick={handleFlip}>
            Flip Card
          </button>
        </div>
      </main>
    </div>
  );
}

export default App;
