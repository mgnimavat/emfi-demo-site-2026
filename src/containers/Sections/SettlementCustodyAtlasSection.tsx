'use client';

import { useMemo, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { SettlementCopy } from '@/lib/i18n/service-dictionaries';
import {
  projectSettlementAtlasPoint,
  settlementAtlasBounds as atlas,
  settlementAtlasCountries,
} from '@/lib/settlement-atlas-projection';
import {
  getSettlementMarketLabel, getSettlementMarketName, settlementMarkets, settlementSmallMarkets,
  type SettlementMarket,
} from '@/lib/settlement-markets';
import { useServiceLocale } from '@/ui/hooks/useServiceLocale';
import { SettlementMarketList } from './SettlementMarketList';
import styles from './SettlementCustodyAtlasSection.module.css';
import labelStyles from './SettlementMarketLabels.module.css';

const countryPaths = new Map(settlementAtlasCountries.map(({ name, path }) => [name, path]));
const activeMarketNames = new Set<string>(settlementMarkets.map(({ country }) => country));
const compactMarkets = new Set(['AU', 'BR', 'JP', 'KZ', 'US', 'ZA']);
const calloutGap = 2;

type Callout = readonly [x: number, y: number, alignment: 'start' | 'end'];
const callouts: Partial<Record<SettlementMarket['id'], Callout>> = {
  AR: [221, 240, 'start'],
  BH: [406, 101, 'start'],
  CL: [169, 211, 'end'],
  CO: [153, 157, 'end'],
  CR: [139, 132, 'end'],
  DK: [333, 37, 'start'],
  DE: [341, 62, 'start'],
  GR: [330, 100, 'end'],
  HK: [499, 116, 'start'],
  IL: [347, 113, 'end'],
  IT: [305, 93, 'end'],
  JP: [528, 83, 'start'],
  KW: [402, 90, 'start'],
  MX: [119, 111, 'end'],
  NL: [281, 59, 'end'],
  NO: [323, 26, 'start'],
  OM: [409, 134, 'start'],
  PA: [142, 144, 'end'],
  PE: [156, 174, 'end'],
  PL: [343, 50, 'start'],
  QA: [409, 111, 'start'],
  SA: [357, 126, 'end'],
  ZA: [357, 222, 'start'],
  ES: [277, 83, 'end'],
  CH: [282, 71, 'end'],
  TR: [374, 79, 'start'],
  AE: [409, 122, 'start'],
  GB: [280, 47, 'end'],
  UY: [229, 216, 'start'],
};

const mapMarkets = settlementMarkets.flatMap((market) => {
  const outline = countryPaths.get(market.country);
  const [longitude, latitude] = market.anchor;
  return outline ? [{ market, outline, anchor: projectSettlementAtlasPoint(longitude, latitude) }] : [];
});

type ExchangeTooltip = { name: string; x: number; y: number };
const exchangeTooltip = (name: string, path: SVGPathElement): ExchangeTooltip => {
  const { x, y, width, height } = path.getBBox();
  return { name, x: (x + width / 2) / atlas.width, y: (y + height / 2) / atlas.height };
};

export const SettlementCustodyAtlasSection = ({ title, copy, exploreLabel, showMarketNames = true }: {
  title: string;
  copy: SettlementCopy['custodyMap'];
  exploreLabel: string;
  showMarketNames?: boolean;
}) => {
  const { locale } = useServiceLocale();
  const countryNames = useMemo(() => new Intl.DisplayNames(locale, { type: 'region' }), [locale]);
  const [hoveredExchange, setHoveredExchange] = useState<ExchangeTooltip | null>(null);
  const [focusedExchange, setFocusedExchange] = useState<ExchangeTooltip | null>(null);
  const activeExchange = hoveredExchange ?? focusedExchange;
  const markets = mapMarkets.map(({ market, outline, anchor }) => ({
    market,
    outline,
    anchor,
    id: market.id,
    name: getSettlementMarketName(market, countryNames, locale, copy),
  }));

  return (
    <section id="custody-coverage" className={styles.section} data-settlement-map="atlas"
      aria-labelledby="custody-coverage-heading">
      <div className={styles.layout}>
        <h1 id="custody-coverage-heading" className={styles.title}>{title}</h1>
        <div className={styles.map}>
          <svg className={styles.atlas} viewBox={`0 0 ${atlas.width} ${atlas.height}`}
            role="group" aria-label={copy.marketSelection}>
            <g className={styles.land} fillRule="evenodd" aria-hidden="true">
              {settlementAtlasCountries.map(({ name, path }) => !activeMarketNames.has(name) && (
                <path key={name} d={path} vectorEffect="non-scaling-stroke" />
              ))}
            </g>
            {markets.map(({ market, name, outline }) => {
              const hasExchangeDetails = showMarketNames && market.id === 'AE';
              const label = market.id === 'AE' ? getSettlementMarketLabel(market, countryNames, locale, copy) : name;

              return (
                <path key={market.id} d={outline} className={styles.highlight}
                  data-exchanges={hasExchangeDetails || undefined}
                  data-small-market={settlementSmallMarkets.has(market.id) || undefined}
                  fillRule="evenodd" vectorEffect="non-scaling-stroke" role="img"
                  tabIndex={showMarketNames ? 0 : undefined} aria-label={label}
                  onPointerEnter={hasExchangeDetails ? (event) => {
                    if (event.pointerType !== 'touch') setHoveredExchange(exchangeTooltip(label, event.currentTarget));
                  } : undefined}
                  onPointerLeave={hasExchangeDetails ? () => setHoveredExchange(null) : undefined}
                  onFocus={hasExchangeDetails ? (event) => setFocusedExchange(exchangeTooltip(label, event.currentTarget)) : undefined}
                  onBlur={hasExchangeDetails ? () => setFocusedExchange(null) : undefined}
                  onClick={hasExchangeDetails ? (event) => setFocusedExchange(exchangeTooltip(label, event.currentTarget)) : undefined}
                />
              );
            })}
            {showMarketNames && (
              <g className={`${labelStyles.labels} ${styles.labels}`} aria-hidden="true">
                {markets.map(({ id, name, anchor }) => {
                  const callout = callouts[id];
                  const [x, y, alignment] = callout ?? [anchor.x, anchor.y, 'middle'];

                  return (
                    <g key={id} data-market-label={id} data-compact={compactMarkets.has(id) || undefined}
                      data-inside={!callout || undefined}>
                      {callout && (
                        <>
                          <line x1={anchor.x} y1={anchor.y}
                            x2={x + (alignment === 'end' ? calloutGap : -calloutGap)} y2={y}
                            className={labelStyles.leader} />
                          <circle cx={anchor.x} cy={anchor.y} className={labelStyles.anchor} />
                        </>
                      )}
                      <text x={x} y={y} textAnchor={alignment} className={labelStyles.label}>
                        {name}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
          </svg>
          {showMarketNames && activeExchange && (
            <span className={styles.tooltip} aria-hidden="true" style={{
              left: `clamp(27%, ${activeExchange.x * 100}%, 73%)`,
              top: `max(22%, ${activeExchange.y * 100}%)`,
            }}>
              {activeExchange.name}
            </span>
          )}
        </div>
        <div className={styles.footer}>
          <p className={styles.caption}>{copy.description}</p>
          <Button href="#settlement" variant="outline" showArrow={false}>
            {exploreLabel}
            <ArrowDown size={16} aria-hidden="true" />
          </Button>
        </div>
        {showMarketNames && <SettlementMarketList title={copy.marketSelection} markets={markets} />}
      </div>
    </section>
  );
};
