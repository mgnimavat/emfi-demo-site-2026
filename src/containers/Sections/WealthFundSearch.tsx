'use client';

import { Check, ChevronDown, Copy, FileSearch, Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  formatFundAmount,
  fundSearchMaxLength,
  fundSearchMinLength,
  type FundSearchOption,
} from '@/lib/fund-search';
import type { WealthCopy } from '@/lib/i18n/service-dictionaries';
import { useFundSearch } from '@/lib/use-fund-search';
import { useServiceLocale } from '@/ui/hooks/useServiceLocale';
import styles from './WealthFundSearch.module.css';

type FundSearchCopy = WealthCopy['redesign']['fundSearch'];
type FundIdentifier = 'isin' | 'lei';
const summaryFields = ['familyCurrency', 'domicile', 'incomeTreatment'] as const;
const detailFields = ['isin', 'fundHouse', 'minimumAmount', 'additionalAmount', 'lei', 'unitDecimals'] as const;

/** Demo default so the panel reads as filled on first paint. */
const exampleFund: FundSearchOption = {
  id: 'LU1116431138',
  name: 'FIDELITY ASIA PACIFIC OPPORTUNITIES "Y" (USD) ACC',
  isin: 'LU1116431138',
  fundHouse: 'FIDELITY INTERNATIONAL',
  familyCurrency: 'USD',
  incomeTreatment: 'ACC',
  domicile: 'LUXEMBOURG',
  lei: '549300478VTUOFTSUU57',
  unitDecimals: '2',
  minimumAmount: '2500',
  additionalAmount: '1000',
};

const FundDetails = ({ fund, copy, headingId }: {
  fund: FundSearchOption | null;
  copy: FundSearchCopy;
  headingId: string;
}) => {
  const { locale } = useServiceLocale();
  const [feedback, setFeedback] = useState<{ field: FundIdentifier; copied: boolean } | null>(null);
  const summary = summaryFields.flatMap((field) => {
    const value = fund?.[field];
    if (!value) return [];
    const displayValue = field === 'incomeTreatment' && (value === 'ACC' || value === 'INC')
      ? copy.incomeLabels[value] : value;
    return [{ field, value: displayValue }];
  });
  const details = detailFields.flatMap((field) => {
    const value = fund?.[field];
    if (!value) return [];
    const displayValue = field === 'minimumAmount' || field === 'additionalAmount'
      ? formatFundAmount(value, locale) : value;
    return [{ field, value: displayValue }];
  });
  const currency = fund?.familyCurrency;
  const currencyName = currency && /^[A-Z]{3}$/.test(currency)
    ? new Intl.DisplayNames(locale, { type: 'currency', fallback: 'none' }).of(currency)
    : undefined;

  const copyIdentifier = async (field: FundIdentifier, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({ field, copied: true });
    } catch {
      setFeedback({ field, copied: false });
    }
  };

  return (
    <section className={styles.selection} aria-labelledby={headingId} data-empty={!fund}>
      <header className={styles.detailsHeader}>
        <h3 id={headingId} className={styles.detailsTitle}>{copy.detailsTitle}</h3>
        {fund && <p className={styles.detailsName}><bdi>{fund.name}</bdi></p>}
      </header>

      {fund ? (
        <>
          {summary.length > 0 && (
            <dl className={styles.summary}>
              {summary.map(({ field, value }) => (
                <div key={field}>
                  <dt>{copy[field]}</dt>
                  <dd>
                    <bdi>{value}</bdi>
                    {field === 'familyCurrency' && currencyName && currencyName !== value && (
                      <span className={styles.currencyName}><bdi>{currencyName}</bdi></span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {details.length > 0 && (
            <dl className={styles.details}>
              {details.map(({ field, value }) => {
                const identifier = field === 'isin' || field === 'lei';
                const copied = feedback?.field === field && feedback.copied;
                const actionLabel = (copied ? copy.identifierCopied : copy.copyIdentifier)
                  .replace('{identifier}', copy[field]);

                return (
                  <div key={field} className={styles.detailRow} data-identifier={identifier || undefined}>
                    <dt>{copy[field]}</dt>
                    <dd>
                      <bdi dir={identifier ? 'ltr' : undefined}>{value}</bdi>
                      {identifier && (
                        <button type="button" className={styles.copyButton} data-copied={copied || undefined}
                          aria-label={actionLabel} title={actionLabel}
                          onClick={() => void copyIdentifier(field, value)}>
                          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        </button>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
          <p role="status" className={feedback && !feedback.copied ? styles.copyFeedback : 'sr-only'}>
            {feedback && (feedback.copied ? copy.identifierCopied : copy.copyUnavailable)
              .replace('{identifier}', copy[feedback.field])}
          </p>
        </>
      ) : (
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true"><FileSearch size={24} /></span>
          <p>{copy.detailsEmpty}</p>
        </div>
      )}
    </section>
  );
};

export const WealthFundSearch = ({ copy }: { copy: FundSearchCopy }) => {
  const { locale } = useServiceLocale();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [selected, setSelected] = useState<FundSearchOption | null>(exampleFund);
  const expanded = open && !selected;
  const { state, retry } = useFundSearch(query, expanded);
  const results = state.status === 'ready' ? state.results : [];
  const activeId = expanded && results[active] ? `${id}-option-${active}` : undefined;
  const hint = copy.hint.replace('{min}', new Intl.NumberFormat(locale).format(fundSearchMinLength));
  const status = state.status === 'loading' ? copy.loading
    : state.status === 'error' ? copy.unavailable
    : state.status === 'ready' ? results.length ? copy.resultsReady : copy.empty
    : hint;

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const select = (option: FundSearchOption) => {
    if (state.status !== 'ready') return;
    setSelected(option);
    close();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      close();
      return;
    }
    if (selected) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (!results.length) return;
      const down = event.key === 'ArrowDown';
      setActive((current) => current < 0
        ? down ? 0 : results.length - 1
        : Math.max(0, Math.min(results.length - 1, current + (down ? 1 : -1))));
    } else if (event.key === 'Enter' && expanded && results[active]) {
      event.preventDefault();
      select(results[active]);
    }
  };

  return (
    <section id="fund-search" className={styles.section} aria-labelledby="fund-search-heading">
      <div className={styles.container}>
        <div className={styles.panel}>
          <div className={styles.intro}>
            <h2 id="fund-search-heading" className={styles.title}>{copy.title}</h2>
            <p className={styles.introCopy}>{copy.description}</p>
          </div>

          <div className={styles.searchPanel} onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) close();
          }}>
            <label htmlFor={`${id}-input`} className={styles.label}>{copy.label}</label>
            <div className={styles.search}>
              <div className={styles.field}>
                <Search size={17} aria-hidden="true" className={styles.searchIcon} />
                <input
                  ref={input}
                  id={`${id}-input`}
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={expanded}
                  aria-controls={expanded ? `${id}-list` : undefined}
                  aria-activedescendant={activeId}
                  aria-describedby={`${id}-hint`}
                  autoComplete="off"
                  dir="auto"
                  spellCheck={false}
                  maxLength={fundSearchMaxLength}
                  placeholder={copy.placeholder}
                  value={selected?.name ?? query}
                  onFocus={() => setOpen(true)}
                  onClick={() => setOpen(true)}
                  onKeyDown={onKeyDown}
                  onChange={(event) => {
                    setSelected(null);
                    setQuery(event.target.value);
                    setActive(-1);
                    setOpen(true);
                  }}
                />
                <button
                  type="button"
                  className={styles.toggle}
                  aria-label={selected ? copy.clear : expanded ? copy.hide : copy.show}
                  onClick={() => {
                    if (selected) {
                      setSelected(null);
                      setQuery('');
                    }
                    input.current?.focus();
                    if (expanded) close();
                    else setOpen(true);
                  }}
                >
                  {selected ? <X size={16} aria-hidden="true" />
                    : <ChevronDown size={17} aria-hidden="true" data-open={expanded} />}
                </button>
              </div>

              {expanded && (
                <div className={styles.dropdown}>
                  <div className={results.length ? 'sr-only' : styles.message} role="status">{status}</div>
                  {results.length > 0 && (
                    <div className={styles.listHeader} aria-hidden="true">
                      <span>{copy.fundName}</span>
                      <span>{copy.isin}</span>
                    </div>
                  )}
                  <ul id={`${id}-list`} role="listbox" aria-label={copy.label}
                    aria-busy={state.status === 'loading'} className={styles.options} hidden={!results.length}>
                    {results.map((fund, index) => (
                      <li id={`${id}-option-${index}`} key={fund.id} role="option"
                        aria-selected={active === index} className={styles.option}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => select(fund)}>
                        <span className={styles.fundName}><bdi>{fund.name}</bdi></span>
                        {fund.isin ? (
                          <span className={styles.code}>
                            <span className="sr-only">{copy.isin}{' '}</span>
                            <bdi dir="ltr">{fund.isin}</bdi>
                          </span>
                        ) : <span className={styles.emptyCode} aria-hidden="true">—</span>}
                      </li>
                    ))}
                  </ul>
                  {state.status === 'error' && (
                    <button type="button" className={styles.retry} onClick={() => {
                      input.current?.focus();
                      retry();
                    }}>{copy.retry}</button>
                  )}
                  {state.status === 'ready' && state.hasMore && (
                    <p className={styles.dropdownFooter}>{copy.refine}</p>
                  )}
                </div>
              )}
            </div>

            <p id={`${id}-hint`} className="sr-only">{hint}</p>
            <p role="status" className="sr-only">{selected?.name}</p>
            <FundDetails key={selected ? `fund:${selected.id}` : 'empty'} fund={selected} copy={copy}
              headingId={`${id}-details`} />
          </div>
        </div>
      </div>
    </section>
  );
};
