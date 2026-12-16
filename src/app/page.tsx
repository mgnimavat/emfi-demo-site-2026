import { HomePageSection } from '@/containers/Sections/HomePageSection';
import { marketingDictionaries } from '@/lib/i18n/marketing-dictionaries';

const copy = marketingDictionaries.en.home;
export const metadata = {
  title: { absolute: copy.title },
  description: copy.description,
};
// Home: one mouse-wheel step per section (shared with the other marketing pages).
const HomePage = () => <HomePageSection />;
export default HomePage;
