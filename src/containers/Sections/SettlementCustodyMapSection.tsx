'use client';

import { useEffect, useId, useMemo, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { geoArea, geoPath } from 'd3-geo';
import type { GeometryCollection } from 'geojson';
import { ExecutionHeroTagline } from '@/components/sections/execution/hero-title';
import type { SettlementCopy } from '@/lib/i18n/service-dictionaries';
import {
  initialSettlementGlobeView,
  settlementGlobeBounds as globe,
  settlementGlobeCountries,
  settlementGlobeGrid,
  settlementGlobeProjection,
  type SettlementGlobeView,
} from '@/lib/settlement-map-projection';
import {
  getSettlementMarketLabel, getSettlementMarketName, settlementMarkets, settlementSmallMarkets,
} from '@/lib/settlement-markets';
import { useServiceLocale } from '@/ui/hooks/useServiceLocale';
import { SettlementMarketList } from './SettlementMarketList';
import { createSettlementGlobeLabels } from './settlement-globe-labels';
import type { createSettlementGlobeRenderer } from './settlement-globe-renderer';
import styles from './SettlementCustodyMapSection.module.css';
import labelStyles from './SettlementMarketLabels.module.css';

const countriesByName = new Map(settlementGlobeCountries.map(({ name, geometry }) => [name, geometry]));
const marketNames = new Set<string>(settlementMarkets.map(({ country }) => country));
const baseLand: GeometryCollection = {
  type: 'GeometryCollection',
  geometries: settlementGlobeCountries.flatMap(({ name, geometry }) =>
    marketNames.has(name) ? [] : [geometry]
  ),
};
const initialPath = geoPath(settlementGlobeProjection(initialSettlementGlobeView)).digits(2);
const initialGridOutline = initialPath(settlementGlobeGrid) ?? undefined;
const initialLandOutline = initialPath(baseLand) ?? undefined;
const marketShapes = settlementMarkets.flatMap((market) => {
  const geometry = countriesByName.get(market.country);
  return geometry ? [{ market, geometry, outline: initialPath(geometry) }] : [];
});
const labelMarkets = marketShapes.map(({ market, geometry }) => ({ market, area: geoArea(geometry) }))
  .sort((a, b) => b.area - a.area);
const keyboardStep = 15;
const dragThreshold = 4;
const rotationSpeed = 10;
const keyboardRotation = {
  ArrowLeft: [-keyboardStep, 0],
  ArrowRight: [keyboardStep, 0],
  ArrowUp: [0, keyboardStep],
  ArrowDown: [0, -keyboardStep],
} as const;

type CustodyMapCopy = SettlementCopy['custodyMap'];
type GlobeRenderer = NonNullable<ReturnType<typeof createSettlementGlobeRenderer>>;
type Drag = {
  id: number;
  x: number;
  y: number;
  degreesPerPixel: number;
  start: SettlementGlobeView;
  moved: boolean;
  pending?: SettlementGlobeView;
};

const shiftView = (view: SettlementGlobeView, longitude: number, latitude: number): SettlementGlobeView => ({
  longitude: ((view.longitude + longitude + 180) % 360 + 360) % 360 - 180,
  latitude: Math.max(-89.9, Math.min(89.9, view.latitude + latitude)),
});

export const SettlementCustodyMapSection = ({ title, copy, tagline }: {
  title: string;
  copy: CustodyMapCopy;
  tagline: SettlementCopy['heroTypewriter'];
}) => {
  const { locale } = useServiceLocale();
  const countryNames = useMemo(() => new Intl.DisplayNames(locale, { type: 'region' }), [locale]);
  const marketLabels = labelMarkets.map(({ market }) => ({
    id: market.id,
    name: getSettlementMarketName(market, countryNames, locale, copy),
  }));
  const view = useRef(initialSettlementGlobeView);
  const svgRef = useRef<SVGSVGElement>(null);
  const labelsRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<SVGPathElement>(null);
  const landRef = useRef<SVGPathElement>(null);
  const drawRef = useRef<((next: SettlementGlobeView) => void) | null>(null);
  const drag = useRef<Drag | null>(null);
  const animationFrame = useRef(0);
  const hovering = useRef(false);
  const keyboardFocused = useRef(false);
  const id = useId();
  const oceanFillId = `${id}-ocean-fill`;
  const coverageId = `${id}-market-coverage`;

  useEffect(() => {
    const svg = svgRef.current;
    const grid = gridRef.current;
    const land = landRef.current;
    const canvas = canvasRef.current;
    const labels = labelsRef.current;
    const map = svg?.parentElement;
    if (!svg || !grid || !land || !canvas || !labels || !map) return;

    const projection = settlementGlobeProjection(view.current);
    const path = geoPath(projection).digits(2);
    const labelLayer = createSettlementGlobeLabels(labels);
    const outlines = Array.from(svg.querySelectorAll<SVGPathElement>('[data-globe-market]'));
    const marketPaths = marketShapes.map(({ geometry }, index) => ({ geometry, element: outlines[index] }));
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let renderer: GlobeRenderer | null = null;
    let disposed = false;
    const draw = (next: SettlementGlobeView) => {
      view.current = next;
      projection.rotate([-next.longitude, -next.latitude]);
      labelLayer.draw(next, projection);
      if (renderer && (!motion.matches || drag.current?.moved) && (!hovering.current || drag.current?.moved)) {
        renderer.draw(next);
        if (!map.dataset.globeTexture) {
          map.dataset.globeTexture = 'true';
          svg.setAttribute('aria-describedby', coverageId);
        }
        return;
      }

      if (map.dataset.globeTexture) {
        delete map.dataset.globeTexture;
        svg.removeAttribute('aria-describedby');
      }
      grid.setAttribute('d', path(settlementGlobeGrid) ?? '');
      land.setAttribute('d', path(baseLand) ?? '');

      for (const { geometry, element } of marketPaths) {
        const outline = path(geometry);
        if (outline) {
          element.setAttribute('d', outline);
          if (element.hasAttribute('aria-hidden')) element.removeAttribute('aria-hidden');
        } else if (element.hasAttribute('d')) {
          element.removeAttribute('d');
          element.setAttribute('aria-hidden', 'true');
        }
      }
    };
    drawRef.current = draw;

    const resizeMap = () => {
      const { width, height } = svg.getBoundingClientRect();
      if (!width || !height) return;
      labelLayer.resize(width);
      renderer?.resize(width, height, window.devicePixelRatio);
      draw(view.current);
    };
    const resizeObserver = new ResizeObserver(resizeMap);
    resizeObserver.observe(svg);
    const refreshLabelMeasurements = () => {
      labelLayer.measure();
      labelLayer.draw(view.current, projection);
    };
    document.fonts.addEventListener('loadingdone', refreshLabelMeasurements);
    const handleContextLost = () => {
      renderer?.dispose();
      renderer = null;
      draw(view.current);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    void import('./settlement-globe-renderer').then(({ createSettlementGlobeRenderer }) => {
      if (disposed) return;
      const landStyle = getComputedStyle(land);
      renderer = createSettlementGlobeRenderer(canvas, baseLand, marketShapes.map(({ market, geometry }) => ({
        geometry,
        small: settlementSmallMarkets.has(market.id),
      })), {
        land: landStyle.fill,
        market: getComputedStyle(outlines[0]).fill,
        border: landStyle.stroke,
        grid: getComputedStyle(grid).stroke,
      });
      if (renderer) resizeMap();
    }).catch(() => {
      if (!disposed) handleContextLost();
    });

    let inView = false;
    let previousTime: number | undefined;
    let frame = 0;
    const rotate = (now: number) => {
      if (previousTime !== undefined && !drag.current && !hovering.current && !keyboardFocused.current) {
        const degrees = Math.min(now - previousTime, 100) * rotationSpeed / 1000;
        draw(shiftView(view.current, degrees, 0));
      }
      previousTime = now;
      frame = requestAnimationFrame(rotate);
    };
    const updateRotation = () => {
      cancelAnimationFrame(frame);
      if (motion.matches && map.dataset.globeTexture) draw(view.current);
      if (inView && !motion.matches) {
        previousTime = undefined;
        frame = requestAnimationFrame(rotate);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateRotation();
    });

    observer.observe(svg);
    motion.addEventListener('change', updateRotation);
    return () => {
      disposed = true;
      observer.disconnect();
      resizeObserver.disconnect();
      document.fonts.removeEventListener('loadingdone', refreshLabelMeasurements);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      motion.removeEventListener('change', updateRotation);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(animationFrame.current);
      renderer?.dispose();
      delete map.dataset.globeTexture;
      svg.removeAttribute('aria-describedby');
      drawRef.current = null;
    };
  }, [coverageId, locale]);

  const handleKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!Object.hasOwn(keyboardRotation, event.key)) return;
    const [longitude, latitude] = keyboardRotation[event.key as keyof typeof keyboardRotation];
    event.preventDefault();
    keyboardFocused.current = true;
    cancelAnimationFrame(animationFrame.current);
    drawRef.current?.(shiftView(view.current, longitude, latitude));
  };

  const startDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      degreesPerPixel: 150 / event.currentTarget.getBoundingClientRect().width,
      start: view.current,
      moved: false,
    };
  };

  const moveDrag = (event: PointerEvent<SVGSVGElement>) => {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;
    if (!gesture.moved) {
      if (Math.hypot(x, y) < dragThreshold) return;
      gesture.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = 'true';
    }

    gesture.pending = shiftView(gesture.start, -x * gesture.degreesPerPixel, y * gesture.degreesPerPixel);
    cancelAnimationFrame(animationFrame.current);
    animationFrame.current = requestAnimationFrame(() => {
      if (gesture.pending) drawRef.current?.(gesture.pending);
      gesture.pending = undefined;
    });
  };

  const endDrag = (event: PointerEvent<SVGSVGElement>) => {
    const gesture = drag.current;
    if (gesture?.id !== event.pointerId) return;
    cancelAnimationFrame(animationFrame.current);
    if (gesture.pending) drawRef.current?.(gesture.pending);
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    if (gesture.moved) drawRef.current?.(view.current);
  };

  return (
    <section id="custody-coverage" className={styles.section} data-settlement-map="globe" aria-labelledby="custody-coverage-heading">
      <div className={styles.layout}>
        <div className={styles.intro}>
          <h1 id="custody-coverage-heading" className={styles.title}>{title}</h1>
          <footer className={styles.caption}>
            <ExecutionHeroTagline key={locale} {...tagline} className={styles.tagline} />
          </footer>
        </div>

        <div className={styles.map}>
          <svg
            ref={svgRef}
            className={styles.atlas}
            viewBox={`0 0 ${globe.size} ${globe.size}`}
            role="group"
            aria-label={copy.marketSelection}
            aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
            tabIndex={0}
            onFocus={(event) => {
              keyboardFocused.current = event.currentTarget.matches(':focus-visible');
            }}
            onBlur={() => { keyboardFocused.current = false; }}
            onKeyDown={handleKeyDown}
            onPointerEnter={(event) => {
              hovering.current = event.pointerType === 'mouse';
              if (hovering.current) drawRef.current?.(view.current);
            }}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            onPointerLeave={(event) => {
              hovering.current = false;
              if (!drag.current?.moved) endDrag(event);
              drawRef.current?.(view.current);
            }}
          >
            <defs>
              <radialGradient id={oceanFillId} cx="35%" cy="26%" r="75%">
                <stop stopColor="var(--color-white)" />
                <stop offset=".69" stopColor="var(--color-blue-25)" />
                <stop offset="1" stopColor="var(--ocean-rim)" />
              </radialGradient>
            </defs>
            <circle className={styles.ocean} cx={globe.center} cy={globe.center} r={globe.radius}
              fill={`url(#${oceanFillId})`} vectorEffect="non-scaling-stroke" aria-hidden="true" />
            <desc id={coverageId}>{settlementMarkets.map((market) => getSettlementMarketLabel(market, countryNames, locale, copy)).join(', ')}</desc>
            <g className={styles.geography}>
              <path ref={gridRef} className={styles.graticule} d={initialGridOutline} aria-hidden="true" />
              <path ref={landRef} className={styles.land} d={initialLandOutline}
                vectorEffect="non-scaling-stroke" aria-hidden="true" />
              {marketShapes.map(({ market, outline }) => (
                <path
                  key={market.id}
                  d={outline ?? undefined}
                  className={styles.highlight}
                  data-globe-market={market.id}
                  data-small-market={settlementSmallMarkets.has(market.id) || undefined}
                  fillRule="evenodd"
                  vectorEffect="non-scaling-stroke"
                  role="img"
                  aria-hidden={!outline || undefined}
                  aria-label={getSettlementMarketLabel(market, countryNames, locale, copy)}
                />
              ))}
            </g>
          </svg>
          <canvas ref={canvasRef} className={styles.globeTexture} aria-hidden="true" />
          <svg ref={labelsRef} className={`${styles.globeLabels} ${labelStyles.labels}`} aria-hidden="true"
            viewBox={`0 0 ${globe.size} ${globe.size}`}>
            {marketLabels.map(({ id: marketId, name }) => (
              <g key={marketId} data-market-label={marketId} visibility="hidden">
                <line className={labelStyles.leader} />
                <circle className={labelStyles.anchor} />
                <text className={labelStyles.label}>{name}</text>
              </g>
            ))}
          </svg>
        </div>
        <SettlementMarketList title={copy.marketSelection} markets={marketLabels} className={styles.marketList} />
      </div>
    </section>
  );
};
