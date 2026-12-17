'use client';

import { useReducedMotion, motion } from 'framer-motion';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useServiceLocale } from '@/ui/hooks/useServiceLocale';
import { TechnologyPartnerMark } from './TechnologyPartnerIcons';
import styles from './WhyServicePages.module.css';

const LOGO_SLIDER_DISCLAIMER =
  'Disclaimer: These names and logos identify specific EMFI relationships and do not imply endorsement. Permissions apply only to the relevant entity.';

/** Same pace as the home Dependable / Direct depositories carousel. */
const HOLD_MS = 3800;
const LOGO_ROW_GAP = 10;
const LOGO_ROW_PEEK_NEXT = 0.5;
const COLUMNS = 3;

const chunk = <T,>(list: readonly T[], size: number) => {
  const slides: T[][] = [];
  for (let i = 0; i < list.length; i += size) slides.push(list.slice(i, i + size));
  return slides;
};

const partnerAriaLabel = (name: string) => (
  name === 'AWS' ? 'Amazon Web Services (AWS)' : name
);

const PartnerCard = ({ name }: { name: string }) => (
  <div className={styles.partnerCard} aria-label={partnerAriaLabel(name)}>
    <span className={styles.partnerMark} data-mark={name}>
      <TechnologyPartnerMark name={name} />
    </span>
  </div>
);

/**
 * Peek carousel for Responsive "Technology Partners".
 * Three logos per slide. Same vertical peek as Dependable / Depositories:
 * active row fully in view, half of the next row below with a wash.
 */
export const TechnologyPartnersCarousel = ({ items }: { items: readonly string[] }) => {
  const { t } = useServiceLocale();
  const reduceMotion = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const slides = useMemo(() => chunk(items, COLUMNS), [items]);
  const count = slides.length;
  const loop = useMemo(() => [...slides, ...slides, ...slides], [slides]);
  const [index, setIndex] = useState(0);
  const [metrics, setMetrics] = useState({ viewport: 0, slide: 0 });
  const [pos, setPos] = useState(count);
  const [instant, setInstant] = useState(false);
  const prevIndexRef = useRef(0);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const measure = () => {
      const slideEl = viewport.querySelector<HTMLElement>('[data-partners-slide]');
      const slide = slideEl?.offsetHeight ?? 0;
      if (slide <= 0) return;
      const next = {
        viewport: slide * (1 + LOGO_ROW_PEEK_NEXT) + LOGO_ROW_GAP,
        slide,
      };
      setMetrics((current) => (current.slide === next.slide && current.viewport === next.viewport ? current : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (count < 2) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, HOLD_MS);
    return () => window.clearInterval(id);
  }, [count]);

  useEffect(() => {
    const prev = prevIndexRef.current;
    prevIndexRef.current = index;
    if (prev === index || count < 1) return;

    const prevMod = ((prev % count) + count) % count;
    const nextMod = ((index % count) + count) % count;
    if ((prevMod + 1) % count === nextMod) {
      setPos((current) => current + 1);
      return;
    }

    setInstant(true);
    setPos(count + nextMod);
  }, [index, count]);

  useEffect(() => {
    if (pos < count * 2) return;
    const timeout = window.setTimeout(() => {
      setInstant(true);
      setPos((current) => current - count);
    }, reduceMotion ? 0 : 640);
    return () => window.clearTimeout(timeout);
  }, [pos, count, reduceMotion]);

  useEffect(() => {
    if (!instant) return;
    const id = window.requestAnimationFrame(() => setInstant(false));
    return () => window.cancelAnimationFrame(id);
  }, [instant, pos]);

  /* Round so logo SVGs stay on whole pixels (avoids 1x blur). */
  const y = metrics.slide > 0 ? -Math.round(pos * (metrics.slide + LOGO_ROW_GAP)) : 0;

  return (
    <div className={`${styles.providersCarousel} ${styles.partnersCarousel}`}>
      <div
        ref={viewportRef}
        className={styles.providersCarouselViewport}
        style={metrics.viewport > 0 ? { height: metrics.viewport } : undefined}
      >
        <motion.div
          className={styles.providersCarouselTrack}
          style={{ gap: LOGO_ROW_GAP }}
          animate={{ y }}
          transition={
            instant || reduceMotion
              ? { duration: 0 }
              : { duration: 0.62, ease: [0.22, 1, 0.36, 1] }
          }
        >
          {loop.map((slide, i) => {
            const isActive = i === pos;
            return (
              <div
                key={`${slide[0] ?? 'slide'}-${i}`}
                className={styles.providersCarouselSlide}
                data-partners-slide=""
                data-active={isActive ? 'true' : 'false'}
                aria-hidden={isActive ? undefined : true}
              >
                <ul className={styles.providersCarouselRow} role="list">
                  {slide.map((name) => (
                    <li key={name} className={styles.providerItem}>
                      <PartnerCard name={name} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </motion.div>
      </div>
      <p className={styles.slideDisclaimer}>{t(LOGO_SLIDER_DISCLAIMER)}</p>
    </div>
  );
};
