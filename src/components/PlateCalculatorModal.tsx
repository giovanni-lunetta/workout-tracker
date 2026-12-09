import { useState } from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { calculatePlates, KG_PLATES, LBS_PLATES } from '../core/calculators';
import type { WeightUnit } from '../core/types';
import { SmartNumInput } from './SmartNumInput';

interface PlateCalculatorModalProps {
  initialWeight: number;
  unit: WeightUnit;
  defaultBarWeight: number;
  onClose: () => void;
  onApplyWeight?: (weight: number) => void;
}

const BAR_PRESETS_LBS = [
  { label: 'Barbell', weight: 45 },
  { label: 'Light Bar', weight: 35 },
  { label: 'Smith Bar', weight: 20 },
  { label: 'Light Smith', weight: 15 },
  { label: 'Plates Only', weight: 0 },
];

const BAR_PRESETS_KG = [
  { label: 'Barbell', weight: 20 },
  { label: 'Light Bar', weight: 15 },
  { label: 'Smith Bar', weight: 10 },
  { label: 'Plates Only', weight: 0 },
];

export function PlateCalculatorModal({
  initialWeight,
  unit,
  defaultBarWeight,
  onClose,
  onApplyWeight,
}: PlateCalculatorModalProps) {
  const [mode, setMode] = useState<'target' | 'builder'>('target');
  const [targetWeight, setTargetWeight] = useState<number>(initialWeight || (unit === 'lbs' ? 135 : 60));
  const [barWeight, setBarWeight] = useState<number>(defaultBarWeight);
  const [disabledPlates, setDisabledPlates] = useState<number[]>([]);
  const [builtPerSide, setBuiltPerSide] = useState<number[]>(() => {
    const initial = calculatePlates(initialWeight || (unit === 'lbs' ? 135 : 60), defaultBarWeight, unit);
    return initial.perSide.flatMap(({ plate, count }) => Array.from({ length: count }, () => plate.weight));
  });

  const catalog = unit === 'lbs' ? LBS_PLATES : KG_PLATES;
  const barPresets = unit === 'lbs' ? BAR_PRESETS_LBS : BAR_PRESETS_KG;
  const step = unit === 'lbs' ? 5 : 2.5;

  const targetResult = calculatePlates(targetWeight, barWeight, unit, disabledPlates);

  const builderPlatesTotal = builtPerSide.reduce((s, w) => s + w * 2, 0);
  const builderAchieved = Math.round((barWeight + builderPlatesTotal) * 100) / 100;

  const activeWeight = mode === 'target' ? targetResult.achievedWeight : builderAchieved;

  const visualPlates =
    mode === 'target'
      ? targetResult.perSide.flatMap(({ plate, count }) => Array.from({ length: count }, () => plate))
      : [...builtPerSide]
          .sort((a, b) => b - a)
          .map((w) => catalog.find((c) => c.weight === w)!)
          .filter(Boolean);

  const groupedBuilder = catalog
    .map((plate) => ({
      plate,
      count: builtPerSide.filter((w) => w === plate.weight).length,
    }))
    .filter((x) => x.count > 0);

  const activeSummary = mode === 'target' ? targetResult.perSide : groupedBuilder;

  const toggleDisabledPlate = (w: number) => {
    setDisabledPlates((prev) => (prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w]));
  };

  const removeOneBuiltPlate = (weight: number) => {
    setBuiltPerSide((prev) => {
      const idx = prev.indexOf(weight);
      if (idx < 0) return prev;
      return prev.filter((_, j) => j !== idx);
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Plate Calculator</h2>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1 }}>
              Barbell, Smith Machine, or Plates-Only Sled
            </div>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close plate calculator">
            <X size={18} />
          </button>
        </div>

        <div className={`modal-body ${onApplyWeight ? 'has-footer' : ''}`}>
          {/* Mode Switcher */}
          <div className="segmented" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={`segmented-btn ${mode === 'target' ? 'active' : ''}`}
              onClick={() => setMode('target')}
            >
              Target → Plates
            </button>
            <button
              type="button"
              className={`segmented-btn ${mode === 'builder' ? 'active' : ''}`}
              onClick={() => {
                const calc = calculatePlates(targetWeight, barWeight, unit, disabledPlates);
                setBuiltPerSide(calc.perSide.flatMap(({ plate, count }) => Array.from({ length: count }, () => plate.weight)));
                setMode('builder');
              }}
            >
              Tap Plates → Total
            </button>
          </div>

          {/* Target Weight Input OR Builder Total Readout */}
          {mode === 'target' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: 48, padding: 0 }}
                onClick={() => setTargetWeight((w) => Math.max(barWeight, w - step))}
                aria-label="Decrease weight"
              >
                <Minus size={18} />
              </button>
              <div style={{ flex: 1, position: 'relative' }}>
                <SmartNumInput
                  value={targetWeight}
                  decimal
                  className="input mono"
                  style={{ textAlign: 'center', fontSize: 22, fontWeight: 700, height: 48 }}
                  onCommit={(val) => setTargetWeight(val ?? barWeight)}
                  ariaLabel="Target weight"
                />
                <span
                  style={{
                    position: 'absolute',
                    right: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    fontWeight: 700,
                    pointerEvents: 'none',
                  }}
                >
                  {unit}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: 48, padding: 0 }}
                onClick={() => setTargetWeight((w) => w + step)}
                aria-label="Increase weight"
              >
                <Plus size={18} />
              </button>
            </div>
          ) : (
            <div style={{ textAlign: 'center', marginBottom: 14 }}>
              <div className="mono" style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.08 }}>
                {builderAchieved} <span style={{ fontSize: 15, color: 'var(--text-secondary)' }}>{unit}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                {barWeight > 0
                  ? `${barWeight} ${unit} bar + ${builderPlatesTotal} ${unit} plates`
                  : `${builderPlatesTotal} ${unit} total plates (both sides)`}
              </div>
            </div>
          )}

          {/* Centered Barbell Sleeve Preview */}
          <div
            className="card"
            style={{
              padding: '14px 12px',
              marginBottom: 14,
              background: 'var(--bg-input)',
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', textAlign: 'center', marginBottom: 6 }}>
              Per Side ({barWeight > 0 ? `${barWeight} ${unit} Bar` : 'Plates Only'})
            </div>

            <div
              style={{
                width: '100%',
                height: 98,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 10,
                  right: 10,
                  height: 9,
                  borderRadius: 5,
                  background: 'linear-gradient(180deg, #94a3b8 0%, #334155 100%)',
                }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 3, zIndex: 2, maxWidth: '94%', overflowX: 'auto', padding: '0 6px' }}>
                <div
                  style={{
                    width: 9,
                    height: 24,
                    borderRadius: 3,
                    background: '#cbd5e1',
                    flexShrink: 0,
                    marginRight: 3,
                  }}
                />
                {visualPlates.length === 0 ? (
                  <span
                    className="mono"
                    style={{
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      background: 'var(--bg-card)',
                      padding: '5px 10px',
                      borderRadius: 8,
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {barWeight > 0 ? `Empty bar (${barWeight} ${unit})` : 'Tap plates below'}
                  </span>
                ) : (
                  visualPlates.map((p, i) => (
                    <button
                      key={`${p.weight}-${i}`}
                      type="button"
                      disabled={mode !== 'builder'}
                      onClick={() => mode === 'builder' && removeOneBuiltPlate(p.weight)}
                      title={mode === 'builder' ? `Tap to remove ${p.weight} ${unit}` : undefined}
                      style={{
                        width: Math.max(12, Math.min(20, p.widthPx)),
                        height: `${Math.round(p.heightPct * 0.88)}px`,
                        borderRadius: 4,
                        background: p.color,
                        flexShrink: 0,
                        cursor: mode === 'builder' ? 'pointer' : 'default',
                        boxShadow: 'inset -2px 0 4px rgba(0,0,0,0.35), 0 2px 6px rgba(0,0,0,0.6)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 8.5,
                        fontWeight: 800,
                        color: p.color === '#E2E8F0' || p.color === '#EAB308' ? '#0f172a' : '#ffffff',
                        writingMode: 'vertical-rl',
                      }}
                    >
                      {p.label}
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Per-side pill breakdown (interactive remove in Builder mode) */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 8 }}>
              {activeSummary.length === 0 ? (
                <span className="chip">{barWeight > 0 ? `Bar Only (${barWeight} ${unit})` : `0 ${unit}`}</span>
              ) : (
                activeSummary.map(({ plate, count }) =>
                  mode === 'builder' ? (
                    <button
                      key={plate.weight}
                      type="button"
                      className="chip mono"
                      style={{ borderColor: plate.color, color: 'var(--text-primary)', paddingRight: 7 }}
                      onClick={() => removeOneBuiltPlate(plate.weight)}
                      title={`Remove one ${plate.weight} ${unit} per side`}
                    >
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: plate.color, display: 'inline-block' }} />
                      {count}× {plate.weight}
                      <X size={11} style={{ opacity: 0.7 }} />
                    </button>
                  ) : (
                    <span key={plate.weight} className="chip mono" style={{ borderColor: plate.color, color: 'var(--text-primary)' }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: plate.color, display: 'inline-block' }} />
                      {count}× {plate.weight} / side
                    </span>
                  )
                )
              )}
            </div>

            {mode === 'builder' && activeSummary.length > 0 && (
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6, textAlign: 'center' }}>
                Tap a plate chip above to remove 1 per side
              </div>
            )}

            {mode === 'target' && targetResult.remainder > 0 && (
              <div style={{ fontSize: 11.5, color: 'var(--amber)', marginTop: 8, textAlign: 'center' }}>
                Closest loadable: <strong className="mono">{targetResult.achievedWeight} {unit}</strong> ({targetResult.remainder} {unit} shy)
              </div>
            )}
          </div>

          {/* Builder Mode: Tap-a-Plate Grid */}
          {mode === 'builder' && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span className="field-label" style={{ margin: 0 }}>Tap to Add Plate (Per Side)</span>
                {builtPerSide.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ minHeight: 26, fontSize: 11.5 }}
                    onClick={() => setBuiltPerSide([])}
                  >
                    <RotateCcw size={12} /> Clear
                  </button>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                {catalog.map((p) => (
                  <button
                    key={p.weight}
                    type="button"
                    className="btn btn-secondary btn-sm mono"
                    style={{ borderColor: p.color, minHeight: 40 }}
                    onClick={() => setBuiltPerSide((prev) => [...prev, p.weight])}
                  >
                    +{p.weight} {unit}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bar / Machine Presets — Clean balanced grid */}
          <div style={{ marginBottom: 14 }}>
            <span className="field-label">Bar / Machine Starting Weight</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              {barPresets.map((bp) => {
                const active = barWeight === bp.weight;
                return (
                  <button
                    key={bp.label}
                    type="button"
                    className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                    style={{
                      minHeight: 36,
                      padding: '0 8px',
                      fontSize: 11.5,
                      flexDirection: 'column',
                      gap: 0,
                      boxShadow: 'none',
                    }}
                    onClick={() => setBarWeight(bp.weight)}
                  >
                    <span>{bp.label}</span>
                    <span className="mono" style={{ fontSize: 10, opacity: active ? 0.9 : 0.65 }}>
                      {bp.weight} {unit}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Available Plates Filter (Target mode) */}
          {mode === 'target' && (
            <div>
              <span className="field-label">Available Gym Plates (tap to toggle)</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                {catalog.map((p) => {
                  const enabled = !disabledPlates.includes(p.weight);
                  return (
                    <button
                      key={p.weight}
                      type="button"
                      className={`chip mono ${enabled ? 'chip-cobalt' : ''}`}
                      style={{
                        justifyContent: 'center',
                        opacity: enabled ? 1 : 0.36,
                        textDecoration: enabled ? 'none' : 'line-through',
                        padding: '6px 4px',
                        fontSize: 11.5,
                      }}
                      onClick={() => toggleDisabledPlate(p.weight)}
                    >
                      {p.weight}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {onApplyWeight && (
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => {
                onApplyWeight(activeWeight);
                onClose();
              }}
            >
              Apply {activeWeight} {unit} to Working Sets
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
