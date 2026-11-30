import type { SettlementCopy } from '@/lib/i18n/service-dictionaries';
import type { Locale } from '@/lib/i18n/routing';

export const settlementMarkets = [
  { id: 'AR', country: 'Argentina', anchor: [-64, -39] },
  { id: 'AU', country: 'Australia', anchor: [134, -25] },
  { id: 'BH', country: 'Bahrain', anchor: [50.02, 24.81] },
  { id: 'BR', country: 'Brazil', anchor: [-52, -11] },
  { id: 'CL', country: 'Chile', anchor: [-69.99, -29.33] },
  { id: 'CO', country: 'Colombia', anchor: [-74, 4] },
  { id: 'CR', country: 'Costa Rica', anchor: [-84.41, 9.25] },
  { id: 'DK', country: 'Denmark', anchor: [9.3, 56.1] },
  { id: 'DE', country: 'Germany', anchor: [10.4, 51.1] },
  { id: 'GR', country: 'Greece', anchor: [22.42, 39.39] },
  { id: 'HK', country: 'Hong Kong', anchor: [114.17, 22.32] },
  { id: 'IL', country: 'Israel', anchor: [34.76, 31.27] },
  { id: 'IT', country: 'Italy', anchor: [12.5, 43] },
  { id: 'JP', country: 'Japan', anchor: [138.3, 36.5] },
  { id: 'KZ', country: 'Kazakhstan', anchor: [67, 48.2] },
  { id: 'KW', country: 'Kuwait', anchor: [47.44, 28.58] },
  { id: 'MX', country: 'Mexico', anchor: [-102, 24] },
  { id: 'NL', country: 'Netherlands', anchor: [5.3, 52.4] },
  { id: 'NO', country: 'Norway', anchor: [10, 62] },
  { id: 'OM', country: 'Oman', anchor: [57.4, 21] },
  { id: 'PA', country: 'Panama', anchor: [-79.69, 7.24] },
  { id: 'PE', country: 'Peru', anchor: [-75, -9] },
  { id: 'PL', country: 'Poland', anchor: [19.3, 52] },
  { id: 'QA', country: 'Qatar', anchor: [50.76, 24.59] },
  { id: 'SA', country: 'Saudi Arabia', anchor: [44, 23.65] },
  { id: 'ZA', country: 'South Africa', anchor: [25, -30] },
  { id: 'ES', country: 'Spain', anchor: [-3.5, 40] },
  { id: 'CH', country: 'Switzerland', anchor: [8.31, 46.71] },
  { id: 'TR', country: 'Turkey', anchor: [34.8, 39.1] },
  { id: 'AE', country: 'United Arab Emirates', anchor: [54.28, 23.42] },
  { id: 'GB', country: 'United Kingdom', anchor: [-2.2, 54.5] },
  { id: 'UY', country: 'Uruguay', anchor: [-56.24, -33.08] },
  { id: 'US', country: 'United States', anchor: [-99, 39] },
] as const;

export const settlementSmallMarkets = new Set(['BH', 'HK', 'KW', 'QA']);

export type SettlementMarket = (typeof settlementMarkets)[number];

export const getSettlementMarketName = (
  { id, country }: SettlementMarket,
  countryNames: Intl.DisplayNames,
  locale: Locale,
  copy: SettlementCopy['custodyMap']
): string => {
  if (id === 'HK') return copy.hongKong;
  return locale === 'en' ? country : countryNames.of(id) ?? country;
};

export const getSettlementMarketLabel = (
  market: SettlementMarket,
  countryNames: Intl.DisplayNames,
  locale: Locale,
  copy: SettlementCopy['custodyMap']
): string => {
  const name = getSettlementMarketName(market, countryNames, locale, copy);
  return market.id === 'AE' ? [name, copy.exchanges.ADX, copy.exchanges.DFM].join(' · ') : name;
};
