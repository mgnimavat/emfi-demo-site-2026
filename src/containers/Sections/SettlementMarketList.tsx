import { useServiceLocale } from '@/ui/hooks/useServiceLocale';
import styles from './SettlementMarketLabels.module.css';

export const SettlementMarketList = ({ title, markets, className }: {
  title: string;
  markets: readonly { id: string; name: string }[];
  className?: string;
}) => {
  const { locale } = useServiceLocale();
  const collator = new Intl.Collator(locale);
  const sortedMarkets = [...markets].sort((a, b) => collator.compare(a.name, b.name));

  return (
    <div className={className ? `${styles.list} ${className}` : styles.list} data-market-list>
      <h2 className={styles.listTitle}>{title}</h2>
      <ul className={styles.listItems} role="list">
        {sortedMarkets.map(({ id, name }) => <li key={id}>{name}</li>)}
      </ul>
    </div>
  );
};
