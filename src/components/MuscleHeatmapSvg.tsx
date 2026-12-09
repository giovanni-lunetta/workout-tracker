import type { MuscleWeeklyStat } from '../core/analytics';
import { MUSCLE_LABELS } from '../core/types';
import type { MuscleGroup } from '../core/types';

interface MuscleHeatmapSvgProps {
  stats: MuscleWeeklyStat[];
  mode: 'volume' | 'recovery';
  selectedMuscle: MuscleGroup | null;
  onSelectMuscle: (m: MuscleGroup) => void;
}

export function MuscleHeatmapSvg({
  stats,
  mode,
  selectedMuscle,
  onSelectMuscle,
}: MuscleHeatmapSvgProps) {
  const byMuscle = new Map(stats.map((s) => [s.muscle, s]));

  const getFill = (m: MuscleGroup): string => {
    const s = byMuscle.get(m);
    if (!s) return 'hsl(222, 20%, 19%)';

    if (mode === 'volume') {
      if (s.weeklySets <= 0) return 'hsl(222, 20%, 19%)';
      const ratio = Math.min(1.2, s.weeklySets / s.targetMin);
      if (ratio < 0.5) return 'hsla(221, 88%, 56%, 0.35)';
      if (ratio < 0.95) return 'hsla(221, 92%, 58%, 0.68)';
      if (s.weeklySets <= s.targetMax) return 'hsl(217, 98%, 62%)';
      return 'hsl(192, 90%, 52%)'; // High/peak weekly stimulus
    }

    // Recovery freshness mode
    if (s.recoveryPct >= 90) return 'hsl(156, 68%, 42%)'; // Fresh & ready
    if (s.recoveryPct >= 60) return 'hsl(38, 92%, 54%)'; // Recovering
    return 'hsl(354, 78%, 56%)'; // Recently trained / fatigued
  };

  const getStroke = (m: MuscleGroup): string =>
    selectedMuscle === m ? '#FFFFFF' : 'hsl(222, 34%, 8%)';

  const getStrokeWidth = (m: MuscleGroup): number => (selectedMuscle === m ? 2.2 : 1.1);

  const regionProps = (m: MuscleGroup) => ({
    fill: getFill(m),
    stroke: getStroke(m),
    strokeWidth: getStrokeWidth(m),
    style: { cursor: 'pointer', transition: 'fill 0.25s ease' },
    onClick: () => onSelectMuscle(m),
  });

  const activeStat = selectedMuscle ? byMuscle.get(selectedMuscle) : null;

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'center' }}>
        {/* FRONT VIEW */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: 6 }}>
            FRONT
          </div>
          <svg viewBox="0 0 180 310" style={{ width: '100%', maxWidth: 162, height: 'auto' }} role="img" aria-label="Front muscle heatmap">
            {/* Head & Neck */}
            <circle cx="90" cy="24" r="15" fill="hsl(222, 18%, 22%)" />
            <rect x="82" y="38" width="16" height="12" rx="4" fill="hsl(222, 18%, 22%)" />

            {/* Front Delts */}
            <path d="M58 55 Q46 58 44 74 L58 76 Z" {...regionProps('front_delts')} />
            <path d="M122 55 Q134 58 136 74 L122 76 Z" {...regionProps('front_delts')} />

            {/* Side Delts (outer caps) */}
            <path d="M44 62 Q38 72 41 84 L49 82 L50 64 Z" {...regionProps('side_delts')} />
            <path d="M136 62 Q142 72 139 84 L131 82 L130 64 Z" {...regionProps('side_delts')} />

            {/* Chest */}
            <path d="M60 56 L88 56 L88 92 Q68 95 58 84 Z" {...regionProps('chest')} />
            <path d="M120 56 L92 56 L92 92 Q112 95 122 84 Z" {...regionProps('chest')} />

            {/* Biceps */}
            <path d="M42 86 L55 86 L53 122 L40 120 Z" {...regionProps('biceps')} />
            <path d="M138 86 L125 86 L127 122 L140 120 Z" {...regionProps('biceps')} />

            {/* Forearms */}
            <path d="M40 124 L52 126 L46 164 L35 162 Z" {...regionProps('forearms')} />
            <path d="M140 124 L128 126 L134 164 L145 162 Z" {...regionProps('forearms')} />

            {/* Abs / Core */}
            <rect x="70" y="96" width="18" height="16" rx="4" {...regionProps('abs')} />
            <rect x="92" y="96" width="18" height="16" rx="4" {...regionProps('abs')} />
            <rect x="71" y="114" width="17" height="16" rx="4" {...regionProps('abs')} />
            <rect x="92" y="114" width="17" height="16" rx="4" {...regionProps('abs')} />
            <rect x="73" y="132" width="15" height="18" rx="4" {...regionProps('abs')} />
            <rect x="92" y="132" width="15" height="18" rx="4" {...regionProps('abs')} />

            {/* Quads */}
            <path d="M63 158 L87 162 L85 230 L64 226 Q58 192 63 158 Z" {...regionProps('quads')} />
            <path d="M117 158 L93 162 L95 230 L116 226 Q122 192 117 158 Z" {...regionProps('quads')} />

            {/* Calves (front tibia/gastroc hint) */}
            <path d="M66 238 L82 238 L80 294 L68 294 Q63 266 66 238 Z" {...regionProps('calves')} />
            <path d="M114 238 L98 238 L100 294 L112 294 Q117 266 114 238 Z" {...regionProps('calves')} />
          </svg>
        </div>

        {/* BACK VIEW */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: 6 }}>
            BACK
          </div>
          <svg viewBox="0 0 180 310" style={{ width: '100%', maxWidth: 162, height: 'auto' }} role="img" aria-label="Back muscle heatmap">
            {/* Head */}
            <circle cx="90" cy="24" r="15" fill="hsl(222, 18%, 22%)" />

            {/* Upper Back / Traps */}
            <path d="M74 44 L106 44 L120 64 L106 96 L74 96 L60 64 Z" {...regionProps('upper_back')} />

            {/* Rear Delts */}
            <path d="M58 56 Q44 60 42 78 L56 80 Z" {...regionProps('rear_delts')} />
            <path d="M122 56 Q136 60 138 78 L124 80 Z" {...regionProps('rear_delts')} />

            {/* Lats */}
            <path d="M57 82 L73 94 L72 130 L62 122 Q54 102 57 82 Z" {...regionProps('lats')} />
            <path d="M123 82 L107 94 L108 130 L118 122 Q126 102 123 82 Z" {...regionProps('lats')} />

            {/* Lower Back */}
            <rect x="74" y="99" width="32" height="36" rx="6" {...regionProps('lower_back')} />

            {/* Triceps */}
            <path d="M41 82 L54 84 L52 122 L39 120 Z" {...regionProps('triceps')} />
            <path d="M139 82 L126 84 L128 122 L141 120 Z" {...regionProps('triceps')} />

            {/* Forearms */}
            <path d="M39 124 L51 126 L45 164 L34 162 Z" {...regionProps('forearms')} />
            <path d="M141 124 L129 126 L135 164 L146 162 Z" {...regionProps('forearms')} />

            {/* Glutes */}
            <path d="M62 140 L89 140 L89 178 Q66 180 60 162 Z" {...regionProps('glutes')} />
            <path d="M118 140 L91 140 L91 178 Q114 180 120 162 Z" {...regionProps('glutes')} />

            {/* Hamstrings */}
            <path d="M63 181 L87 181 L85 232 L65 230 Z" {...regionProps('hamstrings')} />
            <path d="M117 181 L93 181 L95 232 L115 230 Z" {...regionProps('hamstrings')} />

            {/* Calves */}
            <path d="M65 238 L84 238 L81 294 L68 294 Q61 264 65 238 Z" {...regionProps('calves')} />
            <path d="M115 238 L96 238 L99 294 L112 294 Q119 264 115 238 Z" {...regionProps('calves')} />
          </svg>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 14, marginTop: 10, fontSize: 11, color: 'var(--text-secondary)' }}>
        {mode === 'volume' ? (
          <>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: 'hsl(222, 20%, 19%)' }} /> 0 sets
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: 'hsla(221, 92%, 58%, 0.68)' }} /> Building
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: 'hsl(217, 98%, 62%)' }} /> Target Zone
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: 'hsl(192, 90%, 52%)' }} /> Peak
            </span>
          </>
        ) : (
          <>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: 'hsl(156, 68%, 42%)' }} /> Fresh (90%+)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: 'hsl(38, 92%, 54%)' }} /> Recovering
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: 'hsl(354, 78%, 56%)' }} /> Fatigued
            </span>
          </>
        )}
      </div>

      {/* Selected muscle inspection bar */}
      {activeStat && (
        <div
          className="card-compact"
          style={{
            marginTop: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-input)',
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{MUSCLE_LABELS[activeStat.muscle]}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              Target: {activeStat.targetMin}–{activeStat.targetMax} sets / wk · Recovery:{' '}
              <strong className="mono">{activeStat.recoveryPct}%</strong>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--cobalt-bright)' }}>
              {activeStat.weeklySets}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>sets (7d)</div>
          </div>
        </div>
      )}
    </div>
  );
}
