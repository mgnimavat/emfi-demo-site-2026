import { AssetManagementV3 } from '@/containers/Sections/asset-management-v3/AssetManagementV3';
import { OfficeContactSection } from '@/containers/Sections/OfficeContactSection';
import localeStyles from '@/containers/Sections/LocalizedServicePageSection.module.css';
import styles from '@/containers/Sections/ServicePage.module.css';
import { WealthServiceSections } from '@/containers/Sections/WealthServiceSections';
import { dictionaries } from '@/lib/i18n';
import { serviceDictionaries } from '@/lib/i18n/service-dictionaries';
import { ServiceLocaleProvider } from '@/ui/hooks/useServiceLocale';

const dictionary = serviceDictionaries.en;
const copy = dictionary.wealth;
const [londonEntity] = dictionary.settlement.disclosures.entities;

export const metadata = {
  title: `${copy.redesign.hero.title} (v3)`,
  description: copy.description,
  robots: { index: false, follow: true },
};

const WealthAssetManagementV3Page = () => (
  <ServiceLocaleProvider locale="en" messages={copy.ui}>
    <div data-service="wealth-asset-management" data-wealth-variant="current" lang="en" dir="ltr"
      className={`${styles.page} ${localeStyles.page}`}>
      <AssetManagementV3 />
      <WealthServiceSections copy={copy.redesign} researchTeam={dictionary.research.team}
        aboutPeople={dictionaries.en.about.people} fundLeadAsTitle showFundSearch />
      <OfficeContactSection copy={dictionaries.en.common} officeCity="Cayman" sectionId="wealth-office"
        layout="columns" officeCities={['London', 'Cayman']} stretchColumns
        officeEntityNames={{ London: [londonEntity.name] }} />
    </div>
  </ServiceLocaleProvider>
);

export default WealthAssetManagementV3Page;
