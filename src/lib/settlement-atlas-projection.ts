import { geoNaturalEarth1Raw } from 'd3-geo';
import countryOutlines from '@/content/world-map-paths.json';
import hongKongOutline from '@/content/settlement-hong-kong-outline.json';

export const settlementAtlasBounds = { width: 600, height: 274 };

const sourceViewBox = { width: 600, height: 290 };
const origin = { x: settlementAtlasBounds.width / 2, y: 154 };
const scale = 109;
const radians = Math.PI / 180;

export const projectSettlementAtlasPoint = (longitude: number, latitude: number) => {
  const [x, y] = geoNaturalEarth1Raw(longitude * radians, latitude * radians);
  return { x: origin.x + scale * x, y: origin.y - scale * y };
};

export const settlementAtlasCountries = [...countryOutlines, hongKongOutline].map(({ name, path }) => ({
  name,
  path: path.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => {
    const point = projectSettlementAtlasPoint(
      Number(x) / sourceViewBox.width * 360 - 180,
      90 - Number(y) / sourceViewBox.height * 180
    );
    return `${point.x.toFixed(2)},${point.y.toFixed(2)}`;
  }),
}));
