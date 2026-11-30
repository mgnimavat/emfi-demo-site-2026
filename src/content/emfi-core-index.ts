export const emfiCoreIndexSource = 'https://emfi.uk/english';

const monthlyChanges = [
  ['2026-01-31', 1.9],
  ['2026-02-28', 1.0],
  ['2026-03-31', -3.8],
  ['2026-04-30', 4.5],
  ['2026-05-31', 1.7],
  ['2026-06-30', 1.7],
  ['2026-07-31', -0.7],
  ['2026-08-31', 0.6],
  ['2026-09-30', -3.4],
  ['2026-10-31', 0.3],
] as const;

let indexValue = 100;
export const emfiCoreIndexPoints = [
  { date: Date.parse('2025-12-31'), value: indexValue },
  ...monthlyChanges.map(([monthEnd, changePercent]) => {
    indexValue *= 1 + changePercent / 100;
    return { date: Date.parse(monthEnd), value: indexValue };
  }),
];
