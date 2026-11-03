import { useState } from 'react';
import { t } from '../../i18n';
import type { PersonalityMatch } from '../../types/quiz';
import { CountUpValue } from './CountUpValue';
import { clickableProps } from './InfoSheet';
import { PersonalityHero, PersonalityInfoSheet, Portrait } from './PersonalitiesSection';

interface Presidential2027SectionProps {
  matches: PersonalityMatch[];
}

/** Onglet France : candidats à la présidentielle 2027 classés par proximité idéologique. */
export function Presidential2027Section({ matches }: Presidential2027SectionProps) {
  const [info, setInfo] = useState<PersonalityMatch | null>(null);
  if (matches.length === 0) {
    return null;
  }

  const top = matches[0];
  const others = matches.slice(1);

  return (
    <section className="e-panel" id="presidentielle-2027" data-reveal aria-labelledby="presidentielle-2027-titre">
      <header className="e-read-head">
        <div>
          <h2 id="presidentielle-2027-titre">{t.presidentielle2027SectionTitle}</h2>
          <p className="e-read-lead">{t.presidentielle2027Lead}</p>
        </div>
      </header>

      <PersonalityHero match={top} />

      {others.length > 0 && (
        <>
          <p className="e-sub">{t.presidentielle2027RankingTitle}</p>
          <ol className="e-rank">
            {others.map((match, index) => (
              <li
                key={match.personalityId}
                {...{
                  ...clickableProps(t.personalityInfoAria(match.name), () => setInfo(match)),
                  className: 'e-rk e-clickable'
                }}
              >
                <span className="e-rk-n">{String(index + 2).padStart(2, '0')}</span>
                <Portrait match={match} className="e-rk-av" />
                <div className="e-rk-i">
                  <b>{match.name}</b>
                  <small>{match.role}</small>
                  <div className="e-bar">
                    <i style={{ width: `${Math.max(0, Math.min(100, match.compatibility))}%` }} />
                  </div>
                </div>
                <span className="e-pctc">
                  <CountUpValue value={match.compatibility} decimals={0} />
                </span>
              </li>
            ))}
          </ol>
        </>
      )}

      {info && <PersonalityInfoSheet match={info} onClose={() => setInfo(null)} />}
    </section>
  );
}
