import { useState } from 'react';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutSlice[];
  /** Texte au centre (valeur principale), ex. le total. */
  centerValue?: string;
  /** Texte secondaire sous la valeur, ex. « Total ». */
  centerLabel?: string;
  size?: number;
  /** Phrase lue par les lecteurs d'écran. */
  ariaLabel: string;
  /** Formate la part affichée au survol (par défaut : pourcentage). */
  formatValue?: (value: number, pct: number) => string;
}

const STROKE = 22;

/** Graphique circulaire (anneau) en SVG pur : aucune dépendance. Survol = détail de la part. */
export function DonutChart({
  data,
  centerValue,
  centerLabel,
  size = 220,
  ariaLabel,
  formatValue,
}: DonutChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const slices = data.filter((d) => d.value > 0);
  const total = slices.reduce((sum, d) => sum + d.value, 0);
  const radius = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let offset = 0;
  const arcs = slices.map((slice) => {
    const fraction = total > 0 ? slice.value / total : 0;
    const length = fraction * circumference;
    const arc = { slice, fraction, length, offset };
    offset += length;
    return arc;
  });

  const focus = active !== null ? arcs[active] : null;
  const mainText = focus
    ? formatValue
      ? formatValue(focus.slice.value, focus.fraction * 100)
      : `${(focus.fraction * 100).toFixed(1).replace('.0', '')} %`
    : centerValue;
  const subText = focus ? focus.slice.label : centerLabel;

  return (
    <div className="relative mx-auto shrink-0" style={{ width: size, height: size }}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        role="img"
        aria-label={ariaLabel}
        className="-rotate-90"
      >
        <circle cx={center} cy={center} r={radius} fill="none" stroke="#EEF3F8" strokeWidth={STROKE} />
        {arcs.map(({ slice, length, offset: start }, i) => {
          // Un mince espace entre les parts, sauf s'il n'y en a qu'une.
          const gap = arcs.length > 1 ? 2 : 0;
          return (
            <circle
              key={slice.label}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth={active === i ? STROKE + 4 : STROKE}
              strokeDasharray={`${Math.max(0, length - gap)} ${circumference - Math.max(0, length - gap)}`}
              strokeDashoffset={-start}
              className="cursor-pointer transition-all duration-300"
              opacity={active === null || active === i ? 1 : 0.45}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive((cur) => (cur === i ? null : i))}
            />
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        {mainText && (
          <span className="font-mono text-base font-bold leading-tight text-[#0F4C81] tabular-nums sm:text-lg">
            {mainText}
          </span>
        )}
        {subText && <span className="mt-1 text-[11px] leading-tight text-[#526273]">{subText}</span>}
      </div>
    </div>
  );
}
