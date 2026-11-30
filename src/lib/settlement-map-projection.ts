import { geoGraticule, geoOrthographic, type GeoProjection } from 'd3-geo';
import type { MultiPolygon } from 'geojson';
import countryOutlines from '@/content/world-map-paths.json';
import antarcticaOutline from '@/content/settlement-antarctica-outline.json';
import hongKongOutline from '@/content/settlement-hong-kong-outline.json';

export type SettlementGlobeView = { longitude: number; latitude: number };

export const settlementGlobeBounds = { size: 560, center: 280, radius: 269 };
export const initialSettlementGlobeView: SettlementGlobeView = { longitude: -77.3, latitude: -6.4 };
export const settlementGlobeGrid = geoGraticule().step([30, 30])();

const sourceViewBox = { width: 600, height: 290 };
type Coordinate = [longitude: number, latitude: number];

const signedArea = (ring: readonly Coordinate[]) => ring.reduce((area, [x, y], index) => {
  const [nextX, nextY] = ring[(index + 1) % ring.length];
  return area + x * nextY - nextX * y;
}, 0);

const contains = (ring: readonly Coordinate[], [x, y]: Coordinate) => {
  let inside = false;
  for (let index = 1; index < ring.length; index++) {
    const [previousX, previousY] = ring[index - 1];
    const [nextX, nextY] = ring[index];
    if ((previousY > y) !== (nextY > y) &&
      x < previousX + (nextX - previousX) * (y - previousY) / (nextY - previousY)) {
      inside = !inside;
    }
  }
  return inside;
};

const toMultiPolygon = (path: string): MultiPolygon => {
  const polygons: Coordinate[][][] = [];
  const holes: Coordinate[][] = [];

  for (const [, subpath] of path.matchAll(/M([^Z]+)Z/g)) {
    const ring = subpath.split('L').map((point): Coordinate => {
      const [x, y] = point.split(',').map(Number);
      return [x / sourceViewBox.width * 360 - 180, 90 - y / sourceViewBox.height * 180];
    });
    if (ring.length < 3) continue;

    const area = signedArea(ring);
    if (area === 0) continue;
    ring.push(ring[0]);
    if (area < 0) polygons.push([ring]);
    else holes.push(ring);
  }

  for (const hole of holes) {
    polygons.find(([outer]) => contains(outer, hole[0]))?.push(hole);
  }

  return { type: 'MultiPolygon', coordinates: polygons };
};

export const settlementGlobeCountries = [...countryOutlines, hongKongOutline, antarcticaOutline].map(
  ({ name, path }) => ({ name, geometry: toMultiPolygon(path) })
);

export const settlementGlobeProjection = ({ longitude, latitude }: SettlementGlobeView): GeoProjection =>
  geoOrthographic()
    .scale(settlementGlobeBounds.radius)
    .translate([settlementGlobeBounds.center, settlementGlobeBounds.center])
    .rotate([-longitude, -latitude])
    .clipAngle(90)
    .precision(.8);
