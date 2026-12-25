import { useState } from 'react';
import type { SeasonPoint } from '../lib/results';

/**
 * Очки игрока за сезон нарастающим итогом: одна линия, точка на каждый турнир.
 * Наведите или нажмите на точку — подсказка с турниром и очками.
 * Табличный вид того же — история турниров ниже на странице.
 */
export default function PointsChart({ data, label, formatDate }: { data: SeasonPoint[]; label: string; formatDate: (iso: string) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (data.length === 0) return null;

  const W = 640;
  const H = 220;
  const pad = { l: 40, r: 24, t: 20, b: 34 };
  const max = Math.max(...data.map((d) => d.total), 10);
  const niceMax = Math.ceil((max * 1.15) / 50) * 50 || 50; // запас сверху для подписи
  const x = (i: number) => (data.length === 1 ? (pad.l + W - pad.r) / 2 : pad.l + (i * (W - pad.l - pad.r)) / (data.length - 1));
  const y = (v: number) => pad.t + (1 - v / niceMax) * (H - pad.t - pad.b);
  const ticks = [0, niceMax / 2, niceMax];
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.total)}`).join(' ');
  const short = (iso: string) => {
    const [, m, d] = iso.split('-');
    return `${d}.${m}`;
  };
  const h = hover != null ? data[hover] : null;

  return (
    <div className="card p-3 sm:p-4">
      <div className="text-xs font-bold uppercase tracking-wider text-muted mb-1">{label}</div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={label}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeWidth="1" />
              <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-muted)">
                {v}
              </text>
            </g>
          ))}
          {data.map((d, i) => (
            <text key={d.tournamentId} x={x(i)} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--color-muted)">
              {short(d.date)}
            </text>
          ))}
          <path d={path} fill="none" stroke="var(--color-court-500)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {data.map((d, i) => (
            <g key={d.tournamentId}>
              <circle cx={x(i)} cy={y(d.total)} r={hover === i ? 6 : 4.5} fill="var(--color-court-500)" stroke="#fff" strokeWidth="2" />
              {/* увеличенная зона наведения/нажатия */}
              <circle
                cx={x(i)}
                cy={y(d.total)}
                r="18"
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onClick={() => setHover(hover === i ? null : i)}
              />
            </g>
          ))}
          {/* подпись только у последней точки */}
          <text
            x={x(data.length - 1)}
            y={y(data[data.length - 1].total) - 12}
            textAnchor={data.length === 1 ? 'middle' : 'end'}
            fontSize="13"
            fontWeight="700"
            fill="var(--color-ink)"
          >
            {data[data.length - 1].total}
          </text>
        </svg>
        {h && hover != null && (
          <div
            className="absolute pointer-events-none bg-white border border-line rounded-lg shadow-sm px-2.5 py-1.5 text-xs whitespace-nowrap -translate-x-1/2 -translate-y-full"
            style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(h.total) / H) * 100}%`, marginTop: -10 }}
          >
            <div className="font-semibold">{h.name}</div>
            <div className="text-muted">
              {formatDate(h.date)} · +{h.points} → <b className="text-ink">{h.total}</b>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
