import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { calculatePlates, KG_PLATES, LBS_PLATES } from '../core/calculators';
import type { WeightUnit } from '../core/types';

interface PlateCalculatorModalProps {
  initialWeight: number;
  unit: WeightUnit;
  defaultBarWeight: number;
  onClose: () => void;
  onApplyWeight?: (weight: number) => void;
}

export function PlateCalculatorModal({
  initialWeight,
  unit,
  defaultBarWeight,
  onClose,
  onApplyWeight,
}: PlateCalculatorModalProps) {
  const [targetWeight, setTargetWeight] = useState<number>(initialWeight || (unit === 'lbs' ? 135 : 60));
  const [barWeight, setBarWeight] = useState<number>(defaultBarWeight);
  const [disabledPlates, setDisabledPlates] = useState<number[]>([]);

  const catalog = unit === 'lbs' ? LBS_PLATES : KG_PLATES;
  const barPresets = unit === 'lbs' ? [45, 35, 25, 15] : [20, 15, 10];
  const step = unit === 'lbs' ? 5 : 2.5;

  const result = calculatePlates(targetWeight, barWeight, unit, disabledPlates);

  const togglePlate = (w: number) => {
    setDisabledPlates((prev) => (prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w]));
  };

  // Flatten per-side plates for visual barbell sleeve
  const visualPlates = result.perSide.flatMap(({ plate, count }) =>
    Array.from({ length: count }, () => plate)
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Barbell Plate Calculator</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close plate calculator">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Weight stepper */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: 52, padding: 0 }}
              onClick={() => setTargetWeight((w) => Math.max(barWeight, w - step))}
            >
              <Minus size={18} />
            </button>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                type="number"
                className="input mono"
                style={{ textAlign: 'center', fontSize: 22, fontWeight: 700, height: 50 }}
                value={targetWeight || ''}
                onChange={(e) => setTargetWeight(Number(e.target.value) || 0)}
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
                }}
              >
                {unit}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: 52, padding: 0 }}
              onClick={() => setTargetWeight((w) => w + step)}
            >
              <Plus size={18} />
            </button>
          </div>

          {/* Visual Barbell Sleeve Preview */}
          <div
            className="card"
            style={{
              padding: '22px 14px',
              marginBottom: 16,
              background: 'var(--bg-input)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                width: '100%',
                height: 118,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              {/* Barbell shaft */}
              <div
                style={{
                  position: 'absolute',
                  left: 10,
                  right: 10,
                  height: 12,
                  borderRadius: 6,
                  background: 'linear-gradient(180deg, #94a3b8 0%, #475569 100%)',
                }}
              />
              {/* Collar */}
              <div
                style={{
                  width: 12,
                  height: 30,
                  borderRadius: 3,
                  background: '#cbd5e1',
                  zIndex: 2,
                  marginRight: 4,
                  marginLeft: -90,
                }}
              />
              {/* Plates on one side */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 3, zIndex: 2 }}>
                {visualPlates.length === 0 ? (
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', background: 'var(--bg-input)', padding: '4px 10px', borderRadius: 8 }}>
                    Empty bar ({barWeight} {unit})
                  </span>
                ) : (
                  visualPlates.map((p, i) => (
                    <div
                      key={`${p.weight}-${i}`}
                      style={{
                        width: p.widthPx,
                        height: `${p.heightPct}px`,
                        borderRadius: 4,
                        background: p.color,
                        boxShadow: 'inset -2px 0 4px rgba(0,0,0,0.35), 0 2px 6px rgba(0,0,0,0.45)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 9,
                        fontWeight: 800,
                        color: p.color === '#E2E8F0' || p.color === '#EAB308' ? '#0f172a' : '#ffffff',
                        writingMode: 'vertical-rl',
                      }}
                    >
                      {p.label}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div style={{ marginTop: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                Load Per Side
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginTop: 6 }}>
                {result.perSide.length === 0 ? (
                  <span className="chip">Bar Only ({barWeight} {unit})</span>
                ) : (
                  result.perSide.map(({ plate, count }) => (
                    <span
                      key={plate.weight}
                      className="chip mono"
                      style={{
                        borderColor: plate.color,
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: plate.color,
                          display: 'inline-block',
                        }}
                      />
                      {count}× {plate.weight} {unit}
                    </span>
                  ))
                )}
              </div>
              {result.remainder > 0 && (
                <div style={{ fontSize: 11.5, color: 'var(--amber)', marginTop: 8 }}>
                  Closest loadable weight: <strong className="mono">{result.achievedWeight} {unit}</strong> ({result.remainder} {unit} shy)
                </div>
              )}
            </div>
          </div>

          {/* Bar Weight Presets */}
          <div style={{ marginBottom: 14 }}>
            <span className="field-label">Barbell Weight ({unit})</span>
            <div style={{ display: 'flex', gap: 8 }}>
              {barPresets.map((bw) => (
                <button
                  key={bw}
                  type="button"
                  className={`btn btn-sm mono ${barWeight === bw ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => setBarWeight(bw)}
                >
                  {bw}
                </button>
              ))}
            </div>
          </div>

          {/* Available Plates Toggle */}
          <div style={{ marginBottom: 18 }}>
            <span className="field-label">Available Gym Plates (tap to toggle)</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {catalog.map((p) => {
                const enabled = !disabledPlates.includes(p.weight);
                return (
                  <button
                    key={p.weight}
                    type="button"
                    className={`chip mono ${enabled ? 'chip-cobalt' : ''}`}
                    style={{
                      opacity: enabled ? 1 : 0.4,
                      textDecoration: enabled ? 'none' : 'line-through',
                      padding: '6px 12px',
                    }}
                    onClick={() => togglePlate(p.weight)}
                  >
                    {p.weight} {unit}
                  </button>
                );
              })}
            </div>
          </div>

          {onApplyWeight && (
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => {
                onApplyWeight(result.achievedWeight);
                onClose();
              }}
            >
              Use {result.achievedWeight} {unit}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
