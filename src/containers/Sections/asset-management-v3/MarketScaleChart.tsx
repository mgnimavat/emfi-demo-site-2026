'use client';

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { monotonePath, nearestIndex, toPlot, type SeriesPoint } from './series';
import styles from './AssetManagementV3.module.css';

const dateStops = [0, 0.33, 0.66, 1] as const;
const scaleTicks = [0, 20, 40, 60, 80, 100];

export type MarketSeries = { currency: 'USD' | null; points: SeriesPoint[] };

export const isMarketSeries = (data: unknown): data is MarketSeries => {
  if (typeof data !== 'object' || data === null || !('currency' in data) || !('points' in data)) return false;
  const { currency, points } = data;
  if (currency !== 'USD' && currency !== null) return false;
  return Array.isArray(points) && points.length > 1 && points.every((point, index) => (
    typeof point === 'object' && point !== null &&
    'date' in point && typeof point.date === 'number' && Number.isFinite(point.date) &&
    'value' in point && typeof point.value === 'number' && Number.isFinite(point.value) &&
    (index === 0 || point.date > points[index - 1].date)
  ));
};

const valueDomain = (points: SeriesPoint[]) => {
  let low = points[0].value;
  let high = points[0].value;
  for (const point of points) {
    if (point.value < low) low = point.value;
    if (point.value > high) high = point.value;
  }
  const pad = (high - low) * 0.08 || Math.abs(high) * 0.02 || 1;
  return { min: low >= 0 ? Math.max(0, low - pad) : low - pad, max: high + pad };
};

export const MarketScaleChart = ({
  points, loading, unavailable, onRetry, label,
  formatDate, formatMonth, unavailableLabel, retryLabel, className,
}: {
  points: SeriesPoint[] | null;
  loading: boolean;
  unavailable: boolean;
  onRetry: () => void;
  label: string;
  formatDate: (date: number) => string;
  formatMonth: (date: number) => string;
  unavailableLabel: string;
  retryLabel: string;
  className?: string;
}) => {
  const chartId = useId();
  const plotRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1000, height: 280 });
  const [cursor, setCursor] = useState<number | null>(null);
  const shown = unavailable ? null : points;

  useEffect(() => { setCursor(null); }, [shown?.[0]?.date, shown?.length]);

  useEffect(() => {
    const element = plotRef.current;
    if (!element) return;
    const measure = () => {
      const width = Math.round(element.clientWidth);
      const height = Math.round(element.clientHeight);
      if (width > 0 && height > 0) {
        setSize((current) => current.width === width && current.height === height ? current : { width, height });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [unavailable, shown]);

  const plotLeft = size.width < 640 ? 12 : 16;
  const plotRight = 16;
  const plotTop = 18;
  const plotBottom = Math.max(plotTop + 1, size.height - 36);
  const innerWidth = Math.max(1, size.width - plotLeft - plotRight);
  const domain = shown ? valueDomain(shown) : null;
  const plotted = useMemo(
    () => shown && domain ? toPlot(shown, innerWidth, plotLeft, plotTop, plotBottom, domain.min, domain.max) : null,
    [shown, domain, innerWidth, plotLeft, plotTop, plotBottom],
  );
  const seriesKey = shown ? `${shown[0].date}-${shown.length}` : 'empty';
  const line = plotted ? monotonePath(plotted) : '';
  const area = line ? `${line} L${plotLeft + innerWidth} ${plotBottom} L${plotLeft} ${plotBottom} Z` : '';
  const active = cursor === null || !plotted || !shown ? null : { plot: plotted[cursor], point: shown[cursor] };

  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (!plotted) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * size.width;
    setCursor(nearestIndex(plotted, x));
  };

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!plotted) return;
    if (event.key === 'Escape') setCursor(null);
    else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setCursor(event.key === 'Home' ? 0 : plotted.length - 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const step = event.key === 'ArrowLeft' ? -1 : 1;
      setCursor((current) => Math.max(0, Math.min(plotted.length - 1, (current ?? plotted.length - 1) + step)));
    }
  };

  if (unavailable) {
    return (
      <div className={styles.state}>
        <p role="alert">{unavailableLabel}</p>
        <button type="button" className={styles.retry} onClick={onRetry}>{retryLabel}</button>
      </div>
    );
  }

  return (
    <div className={`${styles.plotWrap} ${className ?? ''}`} ref={plotRef}>
      <svg className={styles.plot} data-loading={loading || undefined} viewBox={`0 0 ${size.width} ${size.height}`} role="img"
        aria-label={label} tabIndex={plotted ? 0 : undefined}
        onPointerMove={move} onPointerLeave={() => setCursor(null)}
        onKeyDown={onKey} onBlur={() => setCursor(null)}>
        <defs>
          <linearGradient id={`${chartId}-fill`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-blue-500)" stopOpacity="0.34" />
            <stop offset="42%" stopColor="var(--color-blue-400, var(--color-blue-500))" stopOpacity="0.14" />
            <stop offset="100%" stopColor="var(--color-blue-200)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${chartId}-guide`} gradientUnits="userSpaceOnUse"
            x1="0" y1={plotTop} x2="0" y2={plotBottom}>
            <stop stopColor="var(--color-blue-500)" stopOpacity="0" />
            <stop offset="18%" stopColor="var(--color-blue-500)" stopOpacity="0.45" />
            <stop offset="82%" stopColor="var(--color-blue-500)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--color-blue-500)" stopOpacity="0" />
          </linearGradient>
          <filter id={`${chartId}-glow`} x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feColorMatrix in="blur" type="matrix"
              values="0 0 0 0 0.027  0 0 0 0 0.098  0 0 0 0 0.196  0 0 0 0.55 0" result="tint" />
            <feMerge>
              <feMergeNode in="tint" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g className={styles.gridLayer} aria-hidden="true">
          {domain && scaleTicks.map((tick) => {
            const y = plotBottom - tick / 100 * (plotBottom - plotTop);
            return (
              <line key={`h-${tick}`} x1={plotLeft} x2={plotLeft + innerWidth} y1={y} y2={y}
                className={styles.grid} data-baseline={tick === 0 || undefined} />
            );
          })}
          {dateStops.filter((stop) => stop !== 0 && stop !== 1).map((stop) => {
            const x = plotLeft + stop * innerWidth;
            return (
              <line key={`v-${stop}`} x1={x} x2={x} y1={plotTop} y2={plotBottom}
                className={styles.grid} data-vertical="" />
            );
          })}
        </g>
        {area && <path key={`${seriesKey}-area`} d={area} fill={`url(#${chartId}-fill)`} className={styles.area} />}
        {line && (
          <path key={`${seriesKey}-line`} d={line} pathLength={1} className={styles.line}
            filter={`url(#${chartId}-glow)`} />
        )}
        {active && (
          <line x1={active.plot.x} x2={active.plot.x} y1={plotTop} y2={plotBottom}
            stroke={`url(#${chartId}-guide)`} className={styles.guide} />
        )}
        {active && (
          <g className={styles.activePoint} pointerEvents="none">
            <circle cx={active.plot.x} cy={active.plot.y} r={10} className={styles.dotHalo} />
            <circle cx={active.plot.x} cy={active.plot.y} r={4.5} className={styles.dotFilled} />
          </g>
        )}
        {shown && dateStops.map((stop) => (
          <text key={stop} x={plotLeft + stop * innerWidth} y={size.height - 8}
            textAnchor={stop === 0 ? 'start' : stop === 1 ? 'end' : 'middle'}
            className={styles.axisLabel}>
            {formatMonth(shown[0].date + stop * (shown[shown.length - 1].date - shown[0].date))}
          </text>
        ))}
      </svg>
      {active && (
        <div className={styles.tooltip} data-place={active.plot.y < 72 ? 'below' : 'above'}
          style={{ '--tip-x': `${active.plot.x}px`, '--tip-y': `${active.plot.y}px` } as CSSProperties}>
          <time dateTime={new Date(active.point.date).toISOString().slice(0, 10)}>{formatDate(active.point.date)}</time>
        </div>
      )}
    </div>
  );
};
