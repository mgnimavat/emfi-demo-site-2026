'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import styles from './HeroDirectAnimation.module.css';

const VB = 600;
const CENTER = VB / 2;
const INK = '#071932';
const LINE_WIDTH = 44;

type Pt = [number, number];
type EndIcon = 'lock' | 'chip' | 'shield';
type Master = {
  d: string;
  markLength: number;
  endStart: number;
  total: number;
  /** Point clouds used when `bridge` morphs the mark into the end icon. */
  markPts?: Pt[];
  endPts?: Pt[];
};
type EndSpec = {
  path: string;
  origin: Pt;
  scale: number;
  samples: number;
  details: readonly string[];
  detailLength: number;
  /** `direct`: one stroke draws the mark, then morphs into the end icon. */
  bridge?: 'direct';
  label: { motion: string; still: string };
};

/** Centre line of the EMFI mark on its 144-unit artboard: stem up, then the bowl round to the open end. */
const MARK_SPINE = 'M72 80.35V14.2A57.8 57.8 0 1 0 129.8 72C129.8 59 125.5 45 118.9 33.85';
/** The bowl's outer edge spans 300 units. */
const MARK_SCALE = (150 - LINE_WIDTH / 2) / 57.8;

/** Path length over which detail strokes (keyhole / pins / check) draw in. */
const DETAIL_LEAD = 160;

const ends: Record<EndIcon, EndSpec> = {
  lock: {
    /** Starts where the shackle meets the body, runs round the body, then up the post and over the open shackle. */
    path: 'M201 353H581A110 110 0 0 1 691 463V732A110 110 0 0 1 581 842H183A110 110 0 0 1 73 732V463A110 110 0 0 1 183 353H201V235A179 179 0 0 1 556.5 205.5',
    origin: [382, 449],
    scale: 0.44,
    samples: 480,
    details: ['M382 535V662'],
    detailLength: 127,
    bridge: 'direct',
    label: {
      motion: 'The EMFI mark draws, then the same line becomes an unlocked padlock',
      still: 'EMFI mark',
    },
  },
  chip: {
    /** Rounded body starting on the top edge; eight pins draw in as the body finishes. */
    path: 'M230 170H534A90 90 0 0 1 624 260V504A90 90 0 0 1 534 594H230A90 90 0 0 1 140 504V260A90 90 0 0 1 230 170',
    origin: [382, 382],
    scale: 0.4,
    samples: 360,
    details: [
      'M290 170V70',
      'M474 170V70',
      'M290 594V694',
      'M474 594V694',
      'M140 290H40',
      'M140 474H40',
      'M624 290H724',
      'M624 474H724',
    ],
    detailLength: 100,
    bridge: 'direct',
    label: {
      motion: 'The EMFI mark draws, then the same line becomes a processor',
      still: 'EMFI mark',
    },
  },
  shield: {
    /**
     * Heraldic crest matching the review screenshot: centre peak, curved shoulders,
     * near-vertical sides and a pointed base. Check overlaps the right rim as it draws in.
     */
    path: 'M195 208C275 162 328 118 382 98C436 118 489 162 569 208C592 222 612 258 612 308V418C612 508 518 582 382 668C246 582 152 508 152 418V308C152 258 172 222 195 208',
    origin: [382, 385],
    /** Sized to read like the brand mark's ~300-unit footprint. */
    scale: 0.64,
    samples: 400,
    details: ['M248 352L352 518L618 238'],
    detailLength: 700,
    bridge: 'direct',
    label: {
      motion: 'The EMFI mark draws, then the same line becomes a shield with a checkmark',
      still: 'EMFI mark',
    },
  },
};

const TOP = 108;
const TURN = 80;
const STEP = 3;

const PHASES = [
  { id: 'draw', ms: 1600 },
  { id: 'holdMark', ms: 900 },
  { id: 'travel', ms: 4200 },
  { id: 'holdEnd', ms: 2400 },
  { id: 'back', ms: 4200 },
] as const;

const TOTAL = PHASES.reduce((sum, phase) => sum + phase.ms, 0);
const INTRO = PHASES[0].ms;

const motionQuery = '(prefers-reduced-motion: reduce)';
const subscribeToMotion = (notify: () => void) => {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
};
const getReducedMotion = () => window.matchMedia(motionQuery).matches;
const getServerReducedMotion = () => false;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);

const mulberry32 = (seed: number) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const unit = (a: Pt, b: Pt): Pt => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy) || 1;
  return [dx / length, dy / length];
};

/** Direction of the mark's open end, from the last curve handle of `MARK_SPINE`. */
const EXIT = unit([125.5, 45], [118.9, 33.85]);

const samplePath = (d: string, count: number, scale: number, origin: Pt): Pt[] => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
  path.setAttribute('d', d);
  svg.appendChild(path);
  document.body.appendChild(svg);
  const length = path.getTotalLength();
  const points: Pt[] = [];
  for (let i = 0; i < count; i += 1) {
    const point = path.getPointAtLength((length * i) / (count - 1));
    points.push([CENTER + (point.x - origin[0]) * scale, CENTER + (point.y - origin[1]) * scale]);
  }
  svg.remove();
  return points;
};

/** Leaves the open end, arcs over the top, ripples once and rounds down the left onto the end icon. */
const buildWave = (end: Pt, start: Pt, amp: number): Pt[] => {
  const [tx, ty] = EXIT;
  const lift = (end[1] - TURN * (1 + tx) - TOP) / -ty;
  const centre: Pt = [end[0] + tx * lift + TURN * ty, end[1] + ty * lift - TURN * tx];
  const points: Pt[] = [];
  for (let s = STEP; s < lift; s += STEP) points.push([end[0] + tx * s, end[1] + ty * s]);

  const from = Math.atan2(ty, tx);
  const arcSteps = Math.ceil((TURN * (from + Math.PI)) / STEP);
  for (let i = 0; i <= arcSteps; i += 1) {
    const a = from - ((from + Math.PI) * i) / arcSteps;
    points.push([centre[0] - TURN * Math.sin(a), centre[1] + TURN * Math.cos(a)]);
  }

  const run = centre[0] - start[0];
  const rippleSteps = Math.ceil(run / STEP);
  for (let i = 1; i <= rippleSteps; i += 1) {
    const u = i / rippleSteps;
    points.push([centre[0] - run * u, TOP + amp * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u)]);
  }

  const radius = (start[1] - TOP) / 2;
  const loopSteps = Math.ceil((Math.PI * radius) / STEP);
  for (let i = 1; i <= loopSteps; i += 1) {
    const a = -Math.PI / 2 - (Math.PI * i) / loopSteps;
    points.push([start[0] + radius * Math.cos(a), TOP + radius + radius * Math.sin(a)]);
  }
  return points;
};

const measure = (points: Pt[]) => {
  let length = 0;
  for (let i = 1; i < points.length; i += 1) {
    length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return length;
};

const subpath = (points: Pt[]) => {
  const [first, ...rest] = points;
  const line = rest.map((point) => `${point[0].toFixed(1)} ${point[1].toFixed(1)}`).join('L');
  return `M${first[0].toFixed(1)} ${first[1].toFixed(1)}${line ? `L${line}` : ''}`;
};

/** Resample a polyline to `count` evenly spaced points along its arc length. */
const resample = (points: Pt[], count: number): Pt[] => {
  const total = measure(points);
  if (total < 1 || points.length < 2) return points.slice();
  const out: Pt[] = [points[0]];
  let segment = 0;
  let covered = 0;
  for (let i = 1; i < count - 1; i += 1) {
    const target = (total * i) / (count - 1);
    while (segment < points.length - 2) {
      const next = covered + Math.hypot(
        points[segment + 1][0] - points[segment][0],
        points[segment + 1][1] - points[segment][1],
      );
      if (next >= target) break;
      covered = next;
      segment += 1;
    }
    const a = points[segment];
    const b = points[segment + 1];
    const span = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u = Math.min(1, Math.max(0, (target - covered) / span));
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  out.push(points[points.length - 1]);
  return out;
};

const morphPath = (from: Pt[], to: Pt[], t: number) => {
  const count = Math.min(from.length, to.length);
  const points: Pt[] = [];
  for (let i = 0; i < count; i += 1) {
    points.push([
      from[i][0] + (to[i][0] - from[i][0]) * t,
      from[i][1] + (to[i][1] - from[i][1]) * t,
    ]);
  }
  return subpath(points);
};

const buildMaster = (mark: Pt[], end: Pt[], seed: number, bridge?: 'direct'): Master => {
  if (bridge === 'direct') {
    const samples = 480;
    const markPts = resample(mark, samples);
    const endPts = resample(end, samples);
    const markLength = measure(markPts);
    return {
      d: subpath(markPts),
      markPts,
      endPts,
      markLength,
      endStart: markLength,
      total: measure(endPts),
    };
  }
  const random = mulberry32(seed);
  const amp = (random() < 0.5 ? -1 : 1) * (10 + random() * 4);
  const wave = buildWave(mark[mark.length - 1], end[0], amp);
  const all = mark.concat(wave, end.slice(1));
  let length = 0;
  const cumulative = [0];
  for (let i = 1; i < all.length; i += 1) {
    length += Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]);
    cumulative.push(length);
  }
  return {
    d: `M${all.map((point) => `${point[0].toFixed(1)} ${point[1].toFixed(1)}`).join('L')}`,
    markLength: cumulative[mark.length - 1],
    endStart: cumulative[mark.length - 1 + wave.length],
    total: length,
  };
};

const HeroWaveAnimation = ({ end }: { end: EndIcon }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const detailRefs = useRef<(SVGPathElement | null)[]>([]);
  const reduced = useSyncExternalStore(subscribeToMotion, getReducedMotion, getServerReducedMotion);
  const spec = ends[end];

  useEffect(() => {
    const stage = stageRef.current;
    const path = pathRef.current;
    const details = detailRefs.current.filter(Boolean) as SVGPathElement[];
    if (!stage || !path || details.length === 0 || reduced) return;

    const mark = samplePath(MARK_SPINE, 360, MARK_SCALE, [72, 72]);
    const endShape = samplePath(spec.path, spec.samples, spec.scale, spec.origin);
    let loop = 0;
    let master = buildMaster(mark, endShape, 11, spec.bridge);
    const direct = spec.bridge === 'direct';
    const apply = (d = master.d) => path.setAttribute('d', d);
    const showDetails = (drawn: number) => {
      details.forEach((detail) => {
        detail.style.opacity = drawn < 0.01 ? '0' : '1';
        detail.style.strokeDasharray = `${drawn * spec.detailLength} ${spec.detailLength * 2}`;
      });
    };
    const showStroke = (tail: number, head: number, length = master.total) => {
      const visible = Math.max(0, head - tail);
      path.style.opacity = visible < 0.5 ? '0' : '1';
      path.style.strokeDasharray = `${visible} ${length + 1000}`;
      path.style.strokeDashoffset = String(-tail);
    };
    const show = (tail: number, head: number) => {
      showStroke(tail, head);
      showDetails(Math.min(1, Math.max(0, (head - master.total + DETAIL_LEAD) / DETAIL_LEAD)));
    };
    const showMorph = (amount: number) => {
      if (!master.markPts || !master.endPts) return;
      apply(morphPath(master.markPts, master.endPts, amount));
      // Keep the whole stroke visible while the line itself converts shape.
      path.style.opacity = '1';
      path.style.strokeDasharray = 'none';
      path.style.strokeDashoffset = '0';
      showDetails(Math.min(1, Math.max(0, (amount - 0.72) / 0.28)));
    };
    apply();

    let elapsed = 0;
    let last = performance.now();
    let frame = 0;
    let visible = true;
    let current = -1;

    const tick = (now: number) => {
      const delta = Math.min(now - last, 64);
      last = now;
      if (visible && !document.hidden) elapsed += delta;
      const local = elapsed < INTRO ? elapsed : ((elapsed - INTRO) % (TOTAL - INTRO)) + INTRO;
      let consumed = 0;
      let index = 0;
      while (index < PHASES.length - 1 && local >= consumed + PHASES[index].ms) {
        consumed += PHASES[index].ms;
        index += 1;
      }
      const phase = PHASES[index];
      const progress = (local - consumed) / phase.ms;
      if (index !== current) {
        if (phase.id === 'holdMark' && current === PHASES.length - 1) {
          loop += 1;
          master = buildMaster(mark, endShape, 11 + loop * 7919, spec.bridge);
          apply();
        }
        current = index;
      }
      if (direct) {
        if (phase.id === 'draw') {
          apply(master.d);
          showStroke(0, master.markLength * ease(progress), master.markLength);
          showDetails(0);
        } else if (phase.id === 'holdMark') {
          apply(master.d);
          showStroke(0, master.markLength, master.markLength);
          showDetails(0);
        } else if (phase.id === 'holdEnd') {
          if (master.endPts) apply(subpath(master.endPts));
          showStroke(0, master.total, master.total);
          showDetails(1);
        } else {
          showMorph(ease(phase.id === 'travel' ? progress : 1 - progress));
        }
      } else if (phase.id === 'draw') show(0, master.markLength * ease(progress));
      else if (phase.id === 'holdMark') show(0, master.markLength);
      else if (phase.id === 'holdEnd') show(master.endStart, master.total);
      else {
        const amount = ease(phase.id === 'travel' ? progress : 1 - progress);
        show(master.endStart * amount, master.markLength + (master.total - master.markLength) * amount);
      }
      frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(stage);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [reduced, spec]);

  return (
    <div ref={stageRef} className={styles.stage}>
      <svg
        className={styles.graphic}
        viewBox={`0 0 ${VB} ${VB}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={reduced ? spec.label.still : spec.label.motion}
      >
        <path
          className={styles.waveMark}
          d={MARK_SPINE}
          transform={`translate(${CENTER} ${CENTER}) scale(${MARK_SCALE}) translate(-72 -72)`}
          fill="none"
          stroke={INK}
          strokeWidth={LINE_WIDTH / MARK_SCALE}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={pathRef}
          className={styles.waveLine}
          fill="none"
          stroke={INK}
          strokeWidth={LINE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        />
        {spec.details.map((d, index) => (
          <path
            key={d}
            ref={(node) => {
              detailRefs.current[index] = node;
            }}
            d={d}
            transform={`translate(${CENTER} ${CENTER}) scale(${spec.scale}) translate(${-spec.origin[0]} ${-spec.origin[1]})`}
            fill="none"
            stroke={INK}
            strokeWidth={LINE_WIDTH / spec.scale}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ opacity: 0 }}
            aria-hidden="true"
          />
        ))}
      </svg>
    </div>
  );
};

export const HeroDirectWaveAnimation = () => <HeroWaveAnimation end="lock" />;
export const HeroResponsiveWaveAnimation = () => <HeroWaveAnimation end="chip" />;
export const HeroDependableWaveAnimation = () => <HeroWaveAnimation end="shield" />;
