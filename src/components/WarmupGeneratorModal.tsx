import { useState } from 'react';
import { Flame, X } from 'lucide-react';
import { generateWarmupSets } from '../core/calculators';
import type { WarmupSetSuggestion } from '../core/calculators';
import type { WeightUnit } from '../core/types';

interface WarmupGeneratorModalProps {
  exerciseName: string;
  initialWorkingWeight: number;
  unit: WeightUnit;
  barWeight: number;
  onInsert: (warmups: WarmupSetSuggestion[]) => void;
  onClose: () => void;
}

export function WarmupGeneratorModal({
  exerciseName,
  initialWorkingWeight,
  unit,
  barWeight,
  onInsert,
  onClose,
}: WarmupGeneratorModalProps) {
  const [workingWeight, setWorkingWeight] = useState<number>(
    initialWorkingWeight || (unit === 'lbs' ? 185 : 80)
  );
  const warmups = generateWarmupSets(workingWeight, unit, barWeight);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Warm-Up Ramp Generator</h2>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{exerciseName}</div>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close warm-up generator">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ marginBottom: 16 }}>
            <label className="field-label" htmlFor="warmup-working-weight">
              Target First Working Set ({unit})
            </label>
            <input
              id="warmup-working-weight"
              type="number"
              className="input mono"
              style={{ fontSize: 18, fontWeight: 700 }}
              value={workingWeight || ''}
              onChange={(e) => setWorkingWeight(Number(e.target.value) || 0)}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
            {warmups.map((w, i) => (
              <div
                key={i}
                className="card-compact"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="chip chip-amber mono" style={{ padding: '3px 8px' }}>
                    W{i + 1}
                  </span>
                  <div>
                    <div className="mono" style={{ fontWeight: 700, fontSize: 15 }}>
                      {w.weight} {unit} × {w.reps} reps
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      {w.percent}% · {w.note}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              onInsert(warmups);
              onClose();
            }}
          >
            <Flame size={17} />
            Insert {warmups.length} Warm-Up Sets
          </button>
        </div>
      </div>
    </div>
  );
}
