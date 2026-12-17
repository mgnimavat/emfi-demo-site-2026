import { notFound } from 'next/navigation';
import { locales, isLocale } from '@/lib/i18n';
import { settlementAtlasPreviewSlug, settlementGlobeSlug, wealthAssetV3Slug, wealthDarkRibbonSlug } from '@/lib/i18n/routing';
import { serviceDictionaries } from '@/lib/i18n/service-dictionaries';
import WealthAssetManagementV3Page from '@/app/services/wealth-asset-management-v3/page';
import { LocalizedServicePageSection, servicePages, isServicePage, type ServicePage } from '@/containers/Sections/LocalizedServicePageSection';

type PageProps = { params: Promise<{ locale: string; service: string }> };
const previewServices = new Map<string, ServicePage>([
  ['settlement-custody-archive', 'settlement-custody'],
  ['wealth-asset-management-archive', 'wealth-asset-management'],
  [settlementGlobeSlug, 'settlement-custody'],
  [settlementAtlasPreviewSlug, 'settlement-custody'],
  [wealthDarkRibbonSlug, 'wealth-asset-management'],
  [wealthAssetV3Slug, 'wealth-asset-management'],
]);
const getServicePage = (service: string) => previewServices.get(service) ?? service;

export const dynamicParams = false;
export const generateStaticParams = () => locales.flatMap((locale) =>
  [...Object.keys(servicePages), ...previewServices.keys()].map((service) => ({ locale, service }))
);
export const generateMetadata = async ({ params }: PageProps) => {
  const { locale, service } = await params;
  const servicePage = getServicePage(service);
  if (!isLocale(locale) || !isServicePage(servicePage)) notFound();
  const copy = serviceDictionaries[locale][servicePages[servicePage]];
  return {
    title: service === wealthAssetV3Slug
      ? `${serviceDictionaries[locale].wealth.redesign.hero.title} (v3)`
      : servicePage === 'wealth-asset-management'
      ? serviceDictionaries[locale].wealth.redesign.hero.title
      : copy.title,
    description: copy.description,
    ...(previewServices.has(service) && { robots: { index: false, follow: true } }),
    alternates: { languages: Object.fromEntries(locales.map((language) =>
      [language, `/${language}/services/${service}`]
    )) },
  };
};
const LocalizedServicePage = async ({ params }: PageProps) => {
  const { locale, service } = await params;
  const servicePage = getServicePage(service);
  if (!isLocale(locale) || !isServicePage(servicePage)) notFound();
  if (service === wealthAssetV3Slug) return <WealthAssetManagementV3Page />;
  return <LocalizedServicePageSection service={servicePage} locale={locale}
    settlementVariant={service === settlementAtlasPreviewSlug ? 'v3'
      : service === settlementGlobeSlug ? 'v2' : service === 'settlement-custody' ? 'archive' : undefined}
    wealthVariant={service === 'wealth-asset-management-archive' ? 'archive' : undefined}
    darkRibbons={service === wealthDarkRibbonSlug} />;
};
export default LocalizedServicePage;
