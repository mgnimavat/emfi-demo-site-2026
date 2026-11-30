import { geoDistance, type GeoProjection } from 'd3-geo';
import { settlementGlobeBounds, type SettlementGlobeView } from '@/lib/settlement-map-projection';
import { settlementMarkets } from '@/lib/settlement-markets';

type Point = { x: number; y: number };
type Box = { left: number; right: number; top: number; bottom: number };
type Placement = readonly [x: number, y: number, align: 'start' | 'middle' | 'end'];
type GlobeLabel = {
  group: SVGGElement;
  leader: SVGLineElement;
  text: SVGTextElement;
  coordinates: [number, number];
  interiorWidth: number;
  width: number;
  height: number;
  visible: boolean;
  opacity: string;
  placement?: Placement;
};

const placements: readonly Placement[] = [
  [8, 0, 'start'], [-8, 0, 'end'],
  [0, -15, 'middle'], [0, 15, 'middle'],
  [11, -14, 'start'], [-11, -14, 'end'], [11, 14, 'start'], [-11, 14, 'end'],
  [19, -24, 'start'], [-19, -24, 'end'], [19, 24, 'start'], [-19, 24, 'end'],
  [32, -9, 'start'], [-32, -9, 'end'], [32, 9, 'start'], [-32, 9, 'end'],
];
const centered: Placement = [0, 0, 'middle'];
const interiorWidths = new Map<string, number>([['AU', .26], ['BR', .22], ['KZ', .2], ['US', .26]]);
const anchorByMarket = new Map<string, readonly [number, number]>(
  settlementMarkets.map(({ id, anchor }) => [id, anchor])
);
const labelAlign = { start: 0, middle: .5, end: 1 } as const;
const textClearance = 2.5;
const leaderClearance = 3;
const globeRimClearance = 5;
const fadeAngle = 70 * Math.PI / 180;
const horizonAngle = 81 * Math.PI / 180;

const overlaps = (first: Box, second: Box) =>
  first.left < second.right && first.right > second.left &&
  first.top < second.bottom && first.bottom > second.top;

const coversAnchor = (box: Box, { x, y }: Point) =>
  x > box.left && x < box.right && y > box.top && y < box.bottom;

const fitsGlobe = (box: Box, center: number, radius: number) => {
  const x = Math.max(Math.abs(box.left - center), Math.abs(box.right - center));
  const y = Math.max(Math.abs(box.top - center), Math.abs(box.bottom - center));
  return x * x + y * y <= radius * radius;
};

const setVisibility = (label: GlobeLabel, visible: boolean) => {
  if (label.visible === visible) return;
  label.group.setAttribute('visibility', visible ? 'visible' : 'hidden');
  label.visible = visible;
};

export const createSettlementGlobeLabels = (layer: SVGSVGElement) => {
  const labels = Array.from(layer.querySelectorAll<SVGGElement>('[data-market-label]')).flatMap(
    (group): GlobeLabel[] => {
      const marketId = group.dataset.marketLabel ?? '';
      const coordinates = anchorByMarket.get(marketId);
      const leader = group.querySelector('line');
      const text = group.querySelector('text');
      if (!coordinates || !leader || !text) return [];

      return [{
        group, leader, text, coordinates: [coordinates[0], coordinates[1]],
        interiorWidth: interiorWidths.get(marketId) ?? 0,
        width: 0, height: 0,
        visible: group.getAttribute('visibility') === 'visible',
        opacity: group.getAttribute('opacity') ?? '1.00',
      }];
    }
  );
  let scale = 0;

  const measure = () => {
    for (const label of labels) {
      const { width, height } = label.text.getBBox();
      if (width !== label.width || height !== label.height) label.placement = undefined;
      label.width = width;
      label.height = height;
    }
  };

  const resize = (width: number) => {
    scale = width / settlementGlobeBounds.size;
    layer.setAttribute('viewBox', `0 0 ${width} ${width}`);
    measure();
  };

  const draw = ({ longitude, latitude }: SettlementGlobeView, projection: GeoProjection) => {
    if (!scale) return;
    const center = settlementGlobeBounds.center * scale;
    const radius = settlementGlobeBounds.radius * scale - globeRimClearance;
    const facing: [number, number] = [longitude, latitude];
    const placed: Box[] = [];
    const visible = labels.flatMap((label) => {
      const angle = geoDistance(facing, label.coordinates);
      const point = angle < horizonAngle ? projection(label.coordinates) : null;
      if (!point) {
        setVisibility(label, false);
        return [];
      }
      return [{ label, angle, anchor: { x: point[0] * scale, y: point[1] * scale } }];
    });

    for (const { label, angle, anchor } of visible) {
      const fits = ([x, y, align]: Placement) => {
        const start = anchor.x + x - label.width * labelAlign[align];
        const halfHeight = label.height / 2;
        const box: Box = {
          left: start - textClearance,
          right: start + label.width + textClearance,
          top: anchor.y + y - halfHeight - textClearance,
          bottom: anchor.y + y + halfHeight + textClearance,
        };
        if (!fitsGlobe(box, center, radius) || placed.some((other) => overlaps(box, other)) ||
          visible.some((other) => other.label !== label && coversAnchor(box, other.anchor))) return false;

        placed.push(box);
        return true;
      };
      const availableInterior = radius * label.interiorWidth * Math.cos(angle);
      let placement = label.placement === centered ? undefined : label.placement;
      if (availableInterior > label.width / 2 + textClearance && fits(centered)) {
        placement = centered;
      } else if (!placement || !fits(placement)) {
        placement = placements.find(fits);
      }
      if (!placement) {
        setVisibility(label, false);
        continue;
      }

      const opacity = Math.min(1, (horizonAngle - angle) / (horizonAngle - fadeAngle)).toFixed(2);
      if (label.opacity !== opacity) {
        label.group.setAttribute('opacity', opacity);
        label.opacity = opacity;
      }
      label.group.setAttribute('transform', `translate(${anchor.x.toFixed(2)} ${anchor.y.toFixed(2)})`);
      if (placement !== label.placement) {
        const [x, y, align] = placement;
        label.text.setAttribute('x', String(x));
        label.text.setAttribute('y', String(y));
        label.text.setAttribute('text-anchor', align);
        label.group.toggleAttribute('data-inside', placement === centered);
        label.leader.setAttribute('x2', String(Math.sign(x) * Math.max(0, Math.abs(x) - leaderClearance)));
        label.leader.setAttribute('y2', String(Math.sign(y) * Math.max(0, Math.abs(y) - label.height / 2 - leaderClearance)));
        label.placement = placement;
      }
      setVisibility(label, true);
    }
  };

  return { draw, measure, resize };
};
