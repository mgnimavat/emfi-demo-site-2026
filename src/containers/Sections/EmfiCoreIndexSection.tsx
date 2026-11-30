'use client';

import { useState } from 'react';
import { ExecutionReveal } from '@/components/sections/execution/reveal';
import sectionStyles from '@/components/sections/execution/workstation-section.module.css';
import { emfiCoreIndexPoints, emfiCoreIndexSource } from '@/content/emfi-core-index';
import type { ResearchCopy } from '@/lib/i18n/service-dictionaries';
import { TimeSeriesPlot } from '@/ui/components/TimeSeriesPlot';
import { useServiceLocale } from '@/ui/hooks/useServiceLocale';
import styles from './EmfiCoreIndexSection.module.css';

const indexTicks = [98, 100, 102, 104, 106, 108];
const plotId = 'emfi-core-index-plot';
const ranges = [
  { id: 'year', points: emfiCoreIndexPoints },
  { id: 'sixMonths', points: emfiCoreIndexPoints.slice(-7) },
  { id: 'threeMonths', points: emfiCoreIndexPoints.slice(-4) },
] as const;

export const EmfiCoreIndexSection = ({ copy }: { copy: ResearchCopy['coreIndex'] }) => {
  const { locale, t } = useServiceLocale();
  const [range, setRange] = useState<(typeof ranges)[number]>(ranges[0]);
  const formatMonth = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const formatAxisValue = new Intl.NumberFormat(locale);
  const formatIndexValue = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const chartInstructions = t('Use Left and Right arrow keys to explore points, or Home and End to jump to the first and last point.');

  return (
    <section id="emfi-core-index" className={styles.section} aria-labelledby="emfi-core-index-heading">
      <div className={styles.layout}>
        <ExecutionReveal className={styles.copy}>
          <h2 id="emfi-core-index-heading" className={sectionStyles.featureTitle}>{copy.title}</h2>
          <p className={styles.description}>{copy.description}</p>
        </ExecutionReveal>
        <ExecutionReveal className={styles.visual}>
          <figure className={styles.figure}>
            <div className={styles.toolbar}>
              <p className={styles.toolbarTitle}>{copy.chartLabel}</p>
              <div className={styles.ranges} role="group" aria-label={copy.rangeLabel}>
                {ranges.map((option) => (
                  <button key={option.id} type="button" aria-controls={plotId} aria-pressed={range === option}
                    onClick={() => setRange(option)}>
                    <bdi>{copy.ranges[option.id]}</bdi>
                  </button>
                ))}
              </div>
            </div>
            <TimeSeriesPlot id={plotId} title={copy.title}
              description={`${copy.description} ${chartInstructions}`}
              state={{ kind: 'ready', points: range.points }} valueTicks={indexTicks}
              formatAxisDate={formatMonth.format} formatTooltipDate={formatMonth.format}
              formatAxisValue={formatAxisValue.format} formatTooltipValue={formatIndexValue.format}
              minDateTickSpacing={90} showNativeTooltip={false} />
            <figcaption className={styles.source}>
              <a href={emfiCoreIndexSource}>{copy.source}</a>
            </figcaption>
          </figure>
        </ExecutionReveal>
      </div>
    </section>
  );
};
