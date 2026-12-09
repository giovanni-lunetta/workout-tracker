import { useState } from 'react';

export interface ChartPoint {
  label: string;
  value: number;
  sublabel?: string;
}

interface LineChartSvgProps {
  data: ChartPoint[];
  unit?: string;
  accentColor?: string;
  height?: number;
  deltaTone?: 'semantic' | 'neutral';
}

export function LineChartSvg({
  data,
  unit = '',
  accentColor = '#3B82F6',
  height = 175,
  deltaTone = 'semantic',
}: LineChartSvgProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '24px 12px', fontSize: 13 }}>
        Not enough logged sessions yet to plot a trend.
      </div>
    );
  }

  const width = 340;
  const padL = 42;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const values = data.map((d) => d.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const range = rawMax - rawMin;
  const minVal = range === 0 ? Math.max(0, rawMin - 10) : rawMin - range * 0.15;
  const maxVal = range === 0 ? rawMax + 10 : rawMax + range * 0.15;

  const xFor = (i: number) =>
    data.length === 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW;
  const yFor = (v: number) =>
    padT + plotH - ((v - minVal) / (maxVal - minVal || 1)) * plotH;

  const coords = data.map((d, i) => ({ x: xFor(i), y: yFor(d.value), ...d }));
  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const activeIdx = selectedIdx !== null && selectedIdx < data.length ? selectedIdx : data.length - 1;
  const activePoint = coords[activeIdx];
  const firstVal = data[0].value;
  const delta = Math.round((data[data.length - 1].value - firstVal) * 10) / 10;

  const yTicks = [minVal, (minVal + maxVal) / 2, maxVal];
  const gradId = `chartGrad_${accentColor.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <div>
      {/* Top metric readout */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
        <div>
          <span className="mono" style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>
            {activePoint.value.toLocaleString()}
          </span>
          {unit && (
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginLeft: 5, fontWeight: 600 }}>
              {unit}
            </span>
          )}
          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>
            {activePoint.label}
          </span>
        </div>

        {data.length > 1 && (
          <span
            className={`chip mono ${
              deltaTone === 'neutral'
                ? 'chip-cobalt'
                : delta >= 0
                  ? 'chip-emerald'
                  : 'chip-danger'
            }`}
            style={{ padding: '2px 8px', fontSize: 11 }}
          >
            {delta > 0 ? '+' : ''}
            {delta} {unit}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal subtle guide lines */}
        {yTicks.map((t, idx) => {
          const y = yFor(t);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(255,255,255,0.07)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="hsl(215, 15%, 48%)"
                fontFamily="JetBrains Mono, monospace"
              >
                {Math.round(t)}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={accentColor}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Interactive Data Points */}
        {coords.map((c, i) => {
          const isSelected = i === activeIdx;
          return (
            <g key={i} style={{ cursor: 'pointer' }} onClick={() => setSelectedIdx(i)}>
              <circle cx={c.x} cy={c.y} r="14" fill="transparent" />
              <circle
                cx={c.x}
                cy={c.y}
                r={isSelected ? 5.5 : 3.5}
                fill={isSelected ? '#FFFFFF' : accentColor}
                stroke={accentColor}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
              {(i === 0 || i === coords.length - 1 || (coords.length <= 6) || isSelected) && (
                <text
                  x={c.x}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill={isSelected ? '#FFFFFF' : 'hsl(215, 15%, 52%)'}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {c.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
