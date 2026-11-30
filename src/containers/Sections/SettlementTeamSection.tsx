import { PersonCard } from '@/components/sections/person-card';
import { ExecutionReveal } from '@/components/sections/execution/reveal';
import type { SettlementCopy } from '@/lib/i18n/service-dictionaries';
import theme from '@/components/sections/archive/theme.module.css';

export const SettlementTeamSection = ({ copy }: { copy: SettlementCopy['team'] }) => (
  <section id="settlement-team" className={`${theme.peopleBand} ${theme.section}`} aria-labelledby="settlement-team-heading">
    <div className={theme.container}>
      <ExecutionReveal className={theme.peopleIntro}>
        <h2 id="settlement-team-heading" className={theme.sectionTitle}>{copy.title}</h2>
      </ExecutionReveal>
      <div className={theme.personGrid}>
        {copy.people.map((person) => (
          <ExecutionReveal key={person.name}><PersonCard person={person} /></ExecutionReveal>
        ))}
      </div>
    </div>
  </section>
);
