'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  directCycle,
  directKeyTimes,
  directMarkPath,
  directStillTransform,
  directThreadFrames,
  directThreadWidth,
  directViewBox,
} from './hero-direct-paths';
import {
  responsiveCycle,
  responsiveDetailLength,
  responsiveDetailOffsets,
  responsiveDetailPath,
  responsiveKeyTimes,
  responsiveMarkPath,
  responsiveStillTransform,
  responsiveThreadFrames,
  responsiveThreadWidth,
  responsiveViewBox,
} from './hero-responsive-paths';
import {
  dependableCheckLength,
  dependableCheckOffsets,
  dependableCheckPath,
  dependableCycle,
  dependableDetailLength,
  dependableDetailOffsets,
  dependableDetailPath,
  dependableKeyTimes,
  dependableMarkPath,
  dependableStillTransform,
  dependableThreadFrames,
  dependableThreadWidth,
  dependableViewBox,
} from './hero-dependable-paths';
import styles from './HeroDirectAnimation.module.css';

const motionQuery = '(prefers-reduced-motion: reduce)';
const subscribeToMotion = (notify: () => void) => {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
};
const getReducedMotion = () => window.matchMedia(motionQuery).matches;
const getServerReducedMotion = () => false;

const ink = '#071932';

type StrokeMotion = {
  cycle: string;
  viewBox: string;
  markPath: string;
  stillTransform: string;
  keyTimes: string;
  frames: readonly string[];
  widths: string;
  strokeWidth: number;
  label: string;
  detail?: {
    d: string;
    length: number;
    offsets: string;
    strokeWidth?: number;
    accent?: {
      d: string;
      length: number;
      offsets: string;
      strokeWidth: number;
    };
  };
};

const HeroStrokeAnimation = ({ motion }: { motion: StrokeMotion }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const reduced = useSyncExternalStore(subscribeToMotion, getReducedMotion, getServerReducedMotion);

  useEffect(() => {
    const stage = stageRef.current;
    const svg = stage?.querySelector('svg');
    if (!stage || !svg || reduced) return;

    const motionNodes = stage.querySelectorAll<HTMLElement>('[data-motion]');
    const setPlaying = (playing: boolean) => {
      const state = playing ? 'running' : 'paused';
      motionNodes.forEach((node) => {
        node.style.animationPlayState = state;
      });
      if (playing) svg.unpauseAnimations();
      else svg.pauseAnimations();
    };

    const observer = new IntersectionObserver(([entry]) => {
      setPlaying(entry.isIntersecting);
    }, { threshold: 0.12 });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <div ref={stageRef} className={styles.stage}>
      <svg
        className={styles.graphic}
        viewBox={motion.viewBox}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={reduced ? 'EMFI mark' : motion.label}
      >
        <g className={styles.still} transform={motion.stillTransform}>
          <path d={motion.markPath} fill={ink} />
        </g>
        <g className={styles.lines} data-motion="" style={{ animationDuration: motion.cycle }}>
          <path
            d={motion.frames[0]}
            fill="none"
            stroke={ink}
            strokeWidth={motion.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {reduced ? null : (
              <>
                <animate
                  attributeName="d"
                  dur={motion.cycle}
                  repeatCount="indefinite"
                  calcMode="linear"
                  keyTimes={motion.keyTimes}
                  values={motion.frames.join(';')}
                />
                <animate
                  attributeName="stroke-width"
                  dur={motion.cycle}
                  repeatCount="indefinite"
                  calcMode="linear"
                  keyTimes={motion.keyTimes}
                  values={motion.widths}
                />
              </>
            )}
          </path>
          {motion.detail ? (
            <path
              d={motion.detail.d}
              fill="none"
              stroke={ink}
              strokeWidth={motion.detail.strokeWidth ?? 22}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={motion.detail.length}
              strokeDashoffset={motion.detail.length}
            >
              {reduced ? null : (
                <animate
                  attributeName="stroke-dashoffset"
                  dur={motion.cycle}
                  repeatCount="indefinite"
                  calcMode="linear"
                  keyTimes={motion.keyTimes}
                  values={motion.detail.offsets}
                />
              )}
            </path>
          ) : null}
          {motion.detail?.accent ? (
            <path
              d={motion.detail.accent.d}
              fill="none"
              stroke={ink}
              strokeWidth={motion.detail.accent.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={motion.detail.accent.length}
              strokeDashoffset={motion.detail.accent.length}
            >
              {reduced ? null : (
                <animate
                  attributeName="stroke-dashoffset"
                  dur={motion.cycle}
                  repeatCount="indefinite"
                  calcMode="linear"
                  keyTimes={motion.keyTimes}
                  values={motion.detail.accent.offsets}
                />
              )}
            </path>
          ) : null}
        </g>
      </svg>
    </div>
  );
};

const directMotion: StrokeMotion = {
  cycle: directCycle,
  viewBox: directViewBox,
  markPath: directMarkPath,
  stillTransform: directStillTransform,
  keyTimes: directKeyTimes,
  frames: directThreadFrames,
  widths: directThreadWidth,
  strokeWidth: 81,
  label: 'The EMFI mark unfolds as one wrapping line into a forward arrow',
};

export const HeroDirectAnimation = () => (
  <HeroStrokeAnimation motion={directMotion} />
);

export {
  HeroDirectWaveAnimation as HeroDirectAnimationV1,
  HeroResponsiveWaveAnimation as HeroResponsiveAnimationV1,
  HeroDependableWaveAnimation as HeroDependableAnimationV1,
} from './HeroDirectWaveAnimation';

export const HeroResponsiveAnimation = () => (
  <HeroStrokeAnimation motion={{
    cycle: responsiveCycle,
    viewBox: responsiveViewBox,
    markPath: responsiveMarkPath,
    stillTransform: responsiveStillTransform,
    keyTimes: responsiveKeyTimes,
    frames: responsiveThreadFrames,
    widths: responsiveThreadWidth,
    strokeWidth: 81,
    label: 'The EMFI mark unfolds as one line into a monitor and phone',
    detail: {
      d: responsiveDetailPath,
      length: responsiveDetailLength,
      offsets: responsiveDetailOffsets,
      strokeWidth: 24,
    },
  }} />
);

export const HeroDependableAnimation = () => (
  <HeroStrokeAnimation motion={{
    cycle: dependableCycle,
    viewBox: dependableViewBox,
    markPath: dependableMarkPath,
    stillTransform: dependableStillTransform,
    keyTimes: dependableKeyTimes,
    frames: dependableThreadFrames,
    widths: dependableThreadWidth,
    strokeWidth: 81,
    label: 'The EMFI mark unfolds as one line into a dependable seal',
    detail: {
      d: dependableDetailPath,
      length: dependableDetailLength,
      offsets: dependableDetailOffsets,
      strokeWidth: 14,
      accent: {
        d: dependableCheckPath,
        length: dependableCheckLength,
        offsets: dependableCheckOffsets,
        strokeWidth: 43,
      },
    },
  }} />
);
