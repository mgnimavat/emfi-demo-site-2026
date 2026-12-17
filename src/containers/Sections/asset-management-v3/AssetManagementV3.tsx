'use client';

import { useEffect, useId, useState } from 'react';
import { WealthFundConsent } from '@/containers/Sections/WealthFundConsent';
import { fundPositionRanges, type FundPositionRange } from '@/lib/fund-position-data';
import { serviceDictionaries } from '@/lib/i18n/service-dictionaries';
import { isMarketSeries, MarketScaleChart, type MarketSeries } from './MarketScaleChart';
import styles from './AssetManagementV3.module.css';

const copy = serviceDictionaries.en.wealth.redesign.hero;
const gateKey = 'emfi-asset-management-v3-gate';
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

export const AssetManagementV3 = () => {
  const chartId = useId();
  const [range, setRange] = useState<FundPositionRange>('1-year');
  const [confirmed, setConfirmed] = useState<boolean | null>(null);
  const [series, setSeries] = useState<MarketSeries | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    try { setConfirmed(localStorage.getItem(gateKey) === '1'); } catch { setConfirmed(false); }
  }, []);

  useEffect(() => {
    if (confirmed !== true) return;
    const controller = new AbortController();
    const load = async () => {
      setStatus('loading');
      try {
        const response = await fetch(`/api/fund-market-value/${range}`, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('unavailable');
        const data: unknown = await response.json();
        if (controller.signal.aborted) return;
        if (!isMarketSeries(data)) throw new Error('invalid');
        setSeries(data);
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus('unavailable');
      }
    };
    void load();
    return () => controller.abort();
  }, [confirmed, range, retry]);

  const selectRange = (option: FundPositionRange) => {
    if (option === range) return;
    setStatus('loading');
    setRange(option);
  };

  const locked = confirmed === false;

  return (
    <section className={styles.section} aria-labelledby={`${chartId}-title`}>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 id={`${chartId}-title`} className={styles.heading}>{copy.title}</h1>
          <div className={styles.rangeBlock}>
            <p className={styles.fundName}>{copy.body}</p>
            <div className={styles.ranges} role="group" aria-label={copy.rangeLabel} inert={confirmed !== true}>
              {fundPositionRanges.map((option, index) => (
                <button key={option} type="button" aria-pressed={range === option}
                  onClick={() => selectRange(option)}>{copy.ranges[index]}</button>
              ))}
            </div>
          </div>
        </header>

        {locked && (
          <div className={styles.gate}>
            <WealthFundConsent copy={copy.gate} onConfirm={() => {
              try { localStorage.setItem(gateKey, '1'); } catch { /* private mode */ }
              setConfirmed(true);
            }} />
            <p className={styles.note}>{copy.risk}</p>
          </div>
        )}

        {confirmed === true && (
          <figure className={styles.chart}>
            <MarketScaleChart
              points={series?.points ?? null}
              loading={status === 'loading'}
              unavailable={status === 'unavailable'}
              onRetry={() => setRetry((value) => value + 1)}
              label={`Settled market value, scaled from 0 to 100. ${copy.ranges[fundPositionRanges.indexOf(range)]}.`}
              formatDate={(date) => dateFormat.format(date)}
              formatMonth={(date) => monthFormat.format(date)}
              unavailableLabel={copy.chartUnavailable}
              retryLabel={copy.chartRetry}
            />
          </figure>
        )}
      </div>
    </section>
  );
};
