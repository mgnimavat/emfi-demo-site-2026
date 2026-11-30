import { LocalizedServicePageSection } from '@/containers/Sections/LocalizedServicePageSection';
import { serviceDictionaries } from '@/lib/i18n/service-dictionaries';

const copy = serviceDictionaries.en.wealth;

export const metadata = {
  title: `${copy.redesign.hero.title} (Dark Ribbon)`,
  description: copy.description,
  robots: { index: false, follow: true },
};

const WealthAssetManagementDarkRibbonPage = () => (
  <LocalizedServicePageSection service="wealth-asset-management" darkRibbons />
);

export default WealthAssetManagementDarkRibbonPage;
