export const locales = ['en', 'es', 'ar'] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (value: string): value is Locale =>
  locales.some((locale) => locale === value);

export const settlementGlobeSlug = 'settlement-custody-v2';
export const settlementAtlasPreviewSlug = 'settlement-custody-v3';
export const wealthDarkRibbonSlug = 'wealth-asset-management-dark-ribbon';
export const wealthAssetV3Slug = 'wealth-asset-management-v3';

export const localizedPaths = [
  '/',
  '/why-emfi/direct-access',
  '/why-emfi/responsive-technology',
  '/why-emfi/dependable-operations',
  '/why-emfi/direct-access-old',
  '/why-emfi/responsive-technology-old',
  '/why-emfi/dependable-operations-old',
  '/about',
  '/contact',
  '/services/research-execution',
  '/services/settlement-custody',
  '/services/settlement-custody-archive',
  `/services/${settlementGlobeSlug}`,
  `/services/${settlementAtlasPreviewSlug}`,
  '/services/wealth-asset-management',
  '/services/wealth-asset-management-archive',
  `/services/${wealthAssetV3Slug}`,
  `/services/${wealthDarkRibbonSlug}`,
] as const;
export const isLocalizedPath = (pathname: string) =>
  localizedPaths.some((path) => path === pathname);

export const getBasePath = (pathname: string) => {
  const [, locale, ...segments] = pathname.split('/');
  const basePath = `/${segments.join('/')}`;
  return isLocale(locale) && isLocalizedPath(basePath) ? basePath : pathname;
};
export const getPageLocale = (pathname: string): Locale => {
  const locale = pathname.split('/')[1];
  return isLocale(locale) && isLocalizedPath(getBasePath(pathname)) ? locale : 'en';
};
export const localizeHref = (href: string, locale: Locale) => {
  const boundary = href.search(/[?#]/);
  const pathname = boundary < 0 ? href : href.slice(0, boundary);
  const suffix = boundary < 0 ? '' : href.slice(boundary);
  return isLocalizedPath(pathname)
    ? `/${locale}${pathname === '/' ? '' : pathname}${suffix}`
    : href;
};
