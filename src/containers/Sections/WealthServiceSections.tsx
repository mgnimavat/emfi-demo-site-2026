import { Check } from 'lucide-react';
import { ExecutionReveal } from '@/components/sections/execution/reveal';
import { PersonCard } from '@/components/sections/person-card';
import { wealthProviderAssets } from '@/content/wealth-provider-assets';
import type { AboutCopy } from '@/lib/i18n';
import type { ResearchCopy, WealthCopy } from '@/lib/i18n/service-dictionaries';
import { ResearchExecutionHeroMockup, homeSettlementResponsiveSlides } from '@/components/home-17/research-execution-hero';
import { WealthFundSearch } from './WealthFundSearch';
import { InfrastructureProvidersCarousel } from './InfrastructureProvidersCarousel';
import theme from '@/components/sections/archive/theme.module.css';
import styles from './WealthServiceSections.module.css';
import bandStyles from './WhyServicePages.module.css';

const portfolioResearchNames = new Set([
  'Guillermo Guerrero',
  'Albani Granado',
  'Rosamnis Marcano',
  'Matias Montes',
]);

export const WealthServiceSections = ({
  copy, researchTeam, aboutPeople, archiveFund = false, fundLeadAsTitle = false, showFundSearch = false,
}: {
  copy: WealthCopy['redesign'];
  researchTeam: ResearchCopy['team'];
  aboutPeople: readonly AboutCopy['people'][number][];
  archiveFund?: boolean;
  fundLeadAsTitle?: boolean;
  showFundSearch?: boolean;
}) => {
  const team = (
    <section id="portfolio-team" className={styles.section} aria-labelledby="portfolio-team-heading">
      <div className={styles.container}>
        <ExecutionReveal className={theme.peopleIntro}>
          <h2 id="portfolio-team-heading" className={theme.sectionTitle}>{copy.team.title}</h2>
        </ExecutionReveal>
        <div className={styles.teamGrid}>
          {[
            ...copy.team.people.map((person) => ({
              ...person,
              description: aboutPeople.find(({ name }) => name === person.name)?.description,
            })),
            ...researchTeam.people.filter((person) => portfolioResearchNames.has(person.name)),
          ].map((person) => (
            <ExecutionReveal key={person.name}><PersonCard person={person} /></ExecutionReveal>
          ))}
        </div>
      </div>
    </section>
  );

  const fundSection = (
      <section id="fund-structure" className={`${styles.section} ${styles.fundStructure}`}
        aria-labelledby="fund-structure-heading">
        <div className={`${styles.container} ${styles.fundLayout}${archiveFund ? ` ${styles.fundArchiveLayout}` : ''}`}>
          <div className={styles.fundIntroduction}>
            <ExecutionReveal>
              <h2 id="fund-structure-heading" className={fundLeadAsTitle ? `${styles.title} ${styles.fundLeadTitle}` : styles.title}>
                {fundLeadAsTitle ? copy.fund.lead : (archiveFund ? copy.fund.archive.titleLines : copy.fund.titleLines)
                  .map((line) => <span key={line}>{line}</span>)}
              </h2>
            </ExecutionReveal>
            <ExecutionReveal delay={0.12}
              className={`${styles.descriptionContainer}${archiveFund ? ` ${styles.fundArchiveCopy}` : ''}`}>
              <p className={styles.description}>
                {archiveFund ? copy.fund.archive.lead : fundLeadAsTitle ? copy.fund.body : `${copy.fund.lead} ${copy.fund.body}`}
              </p>
              {archiveFund && <p className={styles.body}>{copy.fund.archive.body}</p>}
            </ExecutionReveal>
          </div>
          <ExecutionReveal className={styles.providers} aria-label={copy.fund.providersTitle}>
            <svg className={styles.logoFilter} aria-hidden="true" focusable="false">
              <defs>
                <filter id="wealth-provider-navy" colorInterpolationFilters="sRGB">
                  <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.6378 -2.1456 -.2166 0 3" />
                  <feComposite in2="SourceAlpha" operator="in" result="ink" />
                  <feFlood floodColor="var(--text-primary)" />
                  <feComposite in2="ink" operator="in" />
                </filter>
              </defs>
            </svg>
            <InfrastructureProvidersCarousel
              items={copy.fund.providers.map((provider) => {
                const asset = wealthProviderAssets[provider.id];
                return {
                  name: provider.name,
                  mark: provider.id,
                  logo: asset?.src,
                  logoWidth: asset?.width,
                  logoHeight: asset?.height,
                  showName: !asset,
                };
              })}
            />
          </ExecutionReveal>
        </div>
      </section>
  );

  return (
    <>
      {fundSection}
      <section id="portfolio-visibility" className={`${styles.section} ${styles.visibilitySection}`} aria-labelledby="portfolio-visibility-heading">
        <div className={`${styles.container} ${styles.visibilityContainer}`}>
          <ExecutionReveal className={styles.visibilityIntro}>
            <h2 id="portfolio-visibility-heading" className={styles.title}>
              {(showFundSearch ? copy.fund.titleLines : copy.visibility.titleLines)
                .map((line) => <span key={line}>{line}{' '}</span>)}
            </h2>
            <div className={styles.descriptionContainer}>
              <p className={styles.description}>{copy.visibility.body}</p>
            </div>
          </ExecutionReveal>
          <ExecutionReveal delay={0.12} className={styles.visibilityDashboard}>
            <ResearchExecutionHeroMockup
              square
              quietFrame
              trimChrome
              home15Trade
              views={homeSettlementResponsiveSlides}
            />
          </ExecutionReveal>
        </div>
      </section>
      {showFundSearch ? <WealthFundSearch copy={copy.fundSearch} /> : team}
      <section id="investment-mandate" className={`${styles.section} ${styles.mandateSection}`}
        aria-labelledby="mandate-heading">
        <div className={styles.container}>
          <div className={styles.splitLayout}>
            <ExecutionReveal className={styles.mandateIntro}>
              <h2 id="mandate-heading" className={styles.mandateTitle}>
                {copy.mandate.titleLines.map((line) => <span key={line}>{line}{' '}</span>)}
              </h2>
              <p className={styles.description}>{copy.mandate.body}</p>
            </ExecutionReveal>
            <ExecutionReveal delay={0.12} className={bandStyles.conditions}>
              <h3 id="mandate-steps-heading">{copy.mandate.stepsTitle}</h3>
              <ul role="list" aria-labelledby="mandate-steps-heading">
                {copy.mandate.steps.map((step) => (
                  <li key={step.title}>
                    <span className={bandStyles.conditionMark} aria-hidden="true">
                      <Check size={16} strokeWidth={2.4} />
                    </span>
                    <span className={styles.mandateStepCopy}>
                      <strong>{step.title}</strong>
                      <span>{step.body}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </ExecutionReveal>
          </div>
        </div>
      </section>
      {showFundSearch && team}
    </>
  );
};
