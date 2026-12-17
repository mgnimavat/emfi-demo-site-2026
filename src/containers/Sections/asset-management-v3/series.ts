export type SeriesPoint = { date: number; value: number };

type PlotPoint = { x: number; y: number };

/** Monotone cubic so the area does not overshoot between observations. */
export const monotonePath = (points: PlotPoint[]) => {
  if (points.length < 2) return '';
  const count = points.length;
  const delta: number[] = [];
  const slope: number[] = [];
  for (let index = 0; index < count - 1; index += 1) {
    const width = points[index + 1].x - points[index].x || 1;
    delta.push(width);
    slope.push((points[index + 1].y - points[index].y) / width);
  }
  const tangent = slope.map((value, index) => {
    if (index === 0) return value;
    const previous = slope[index - 1];
    return previous * value <= 0 ? 0 : (previous + value) / 2;
  });
  tangent.push(slope[count - 2]);
  for (let index = 0; index < count - 1; index += 1) {
    if (slope[index] === 0) {
      tangent[index] = 0;
      tangent[index + 1] = 0;
      continue;
    }
    const left = tangent[index] / slope[index];
    const right = tangent[index + 1] / slope[index];
    const magnitude = left * left + right * right;
    if (magnitude > 9) {
      const scale = 3 / Math.sqrt(magnitude);
      tangent[index] = scale * left * slope[index];
      tangent[index + 1] = scale * right * slope[index];
    }
  }
  let path = `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let index = 0; index < count - 1; index += 1) {
    const width = delta[index];
    const controlStart = points[index].y + tangent[index] * width / 3;
    const controlEnd = points[index + 1].y - tangent[index + 1] * width / 3;
    path += ` C${(points[index].x + width / 3).toFixed(2)} ${controlStart.toFixed(2)} ${(points[index + 1].x - width / 3).toFixed(2)} ${controlEnd.toFixed(2)} ${points[index + 1].x.toFixed(2)} ${points[index + 1].y.toFixed(2)}`;
  }
  return path;
};

export const toPlot = (
  points: SeriesPoint[], width: number, left: number, top: number, bottom: number,
  yMin: number, yMax: number,
): PlotPoint[] => {
  const first = points[0].date;
  const span = points[points.length - 1].date - first || 1;
  const scale = yMax - yMin || 1;
  return points.map((point) => ({
    x: left + (point.date - first) / span * width,
    y: bottom - (point.value - yMin) / scale * (bottom - top),
  }));
};

export const nearestIndex = (plot: PlotPoint[], x: number) => {
  let low = 0;
  let high = plot.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (plot[mid].x < x) low = mid + 1;
    else high = mid;
  }
  if (low === 0) return 0;
  return x - plot[low - 1].x < plot[low].x - x ? low - 1 : low;
};
