'use client';

import { ArrowLeft, ArrowRight, ChartNoAxesCombined, Layers, Rocket, type LucideIcon } from 'lucide-react';
import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode, type TransitionEvent } from 'react';
import styles from './WhyServicePages.module.css';

export type TeaserItem = { title: string; body: string; code?: string };

const teaserIcons = {
  rocket: Rocket,
  layers: Layers,
  chart: ChartNoAxesCombined,
} satisfies Record<string, LucideIcon>;

export type TeaserIconName = keyof typeof teaserIcons;

type CarouselState = {
  items: readonly TeaserItem[];
  index: number;
  animate: boolean;
  active: number;
  go: (step: number) => void;
  onTransitionEnd: (event: TransitionEvent<HTMLUListElement>) => void;
  setPaused: (paused: boolean) => void;
};

const CarouselContext = createContext<CarouselState | null>(null);

const useCarousel = () => {
  const value = useContext(CarouselContext);
  if (!value) throw new Error('Teaser carousel controls must render inside TeaserCarousel');
  return value;
};

const TEASER_AUTOPLAY_MS = 5100;

export const TeaserCarousel = ({
  items,
  children,
  autoplay = false,
}: {
  items: readonly TeaserItem[];
  children: ReactNode;
  /** Advance slides on a loop (same pace as Technology Partners). */
  autoplay?: boolean;
}) => {
  const count = items.length;
  const [index, setIndex] = useState(count);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);

  const go = (step: number) => {
    setAnimate(true);
    setIndex((current) => current + step);
  };

  const onTransitionEnd = (event: TransitionEvent<HTMLUListElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== 'transform') return;
    if (index >= count * 2) {
      setAnimate(false);
      setIndex(count);
    } else if (index < count) {
      setAnimate(false);
      setIndex(index + count);
    }
  };

  useEffect(() => {
    if (animate) return;
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setAnimate(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [animate]);

  useEffect(() => {
    if (!autoplay || paused || count < 2) return;
    const id = window.setInterval(() => {
      setAnimate(true);
      setIndex((current) => current + 1);
    }, TEASER_AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [autoplay, paused, count]);

  const active = count === 0 ? 0 : ((index % count) + count) % count;

  return (
    <CarouselContext.Provider value={{ items, index, animate, active, go, onTransitionEnd, setPaused }}>
      {children}
    </CarouselContext.Provider>
  );
};

export const TeaserControls = () => {
  const { go } = useCarousel();
  return (
    <div className={styles.teaserControls}>
      <button type="button" className={styles.teaserControl} onClick={() => go(-1)} aria-label="Previous">
        <ArrowLeft size={18} strokeWidth={2.2} aria-hidden="true" />
      </button>
      <button type="button" className={`${styles.teaserControl} ${styles.teaserControlNext}`} onClick={() => go(1)} aria-label="Next">
        <ArrowRight size={18} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </div>
  );
};

export const TeaserTrack = ({
  label,
  icons,
  controlsBelow = false,
}: {
  label: string;
  icons?: readonly TeaserIconName[];
  /** Place prev/next under the first slide instead of in the band intro. */
  controlsBelow?: boolean;
}) => {
  const { items, index, animate, active, onTransitionEnd, setPaused } = useCarousel();
  const count = items.length;
  const track = [...items, ...items, ...items];

  return (
    <div
      className={`${styles.teaserCarousel}${controlsBelow ? ` ${styles.teaserCarouselWithControls}` : ''}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <p className="sr-only" aria-live="polite">
        {items[active] ? `${active + 1} of ${count}. ${items[active].title}` : ''}
      </p>
      <div className={styles.teaserViewport}>
        <ul
          className={styles.teaserTrack}
          data-animate={animate ? '' : undefined}
          style={{ '--teaser-index': String(index) } as CSSProperties}
          onTransitionEnd={onTransitionEnd}
        >
          {track.map((item, i) => {
            const place = i % count;
            const Icon = icons?.[place] ? teaserIcons[icons[place]] : undefined;
            const isActive = i === index;
            return (
            <li
              key={`${item.code ?? item.title}-${i}`}
              className={styles.teaserSlide}
              data-active={isActive ? 'true' : 'false'}
              aria-hidden={isActive ? undefined : true}
            >
              <article
                className={styles.teaserCard}
                data-inverse={place === 0 ? '' : undefined}
                data-plain={place === 2 ? '' : undefined}
              >
                {Icon ? (
                  <span className={styles.teaserIcon} aria-hidden="true">
                    <Icon size={22} strokeWidth={1.75} />
                  </span>
                ) : null}
                {item.code ? <p className={styles.teaserCode}>{item.code}</p> : null}
                <h3>{item.title}</h3>
                <p className={styles.teaserBody}>{item.body}</p>
              </article>
            </li>
            );
          })}
        </ul>
      </div>
      {controlsBelow ? <TeaserControls /> : null}
    </div>
  );
};
