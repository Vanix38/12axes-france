import { useState, type ReactNode } from 'react';
import { t } from '../../i18n';
import type { Axis, AxisResult, CountryDimensionMatch, CountryMatch, PersonalityMatch, ProfileDimension } from '../../types/quiz';
import { resolveCountryFlagSrc } from '../../utils/countryFlags';
import { SafeImg } from '../editorial/primitives';
import { CountUpValue } from './CountUpValue';
import { clickableProps } from './InfoSheet';
import { PersonalityInfoSheet, Portrait } from './PersonalitiesSection';
import { ProfileSheet } from './ProfileSheet';
import { DimList, FarList, MatchHero, Tabs, type DimItem, type FarItem } from './parts';

type CountryTab = 'current' | 'vote2027' | 'historical';

interface CountriesSectionProps {
  axes: Axis[];
  results: Map<string, AxisResult>;
  current: CountryMatch;
  historical: CountryMatch;
  dimensions: CountryDimensionMatch[];
  historicalDimensions?: CountryDimensionMatch[];
  distant: CountryMatch[];
  historicalDistant?: CountryMatch[];
  /** Classement candidats 2027 (onglet France) : sous-onglet dédié. */
  election2027?: PersonalityMatch[];
  /** Para reusar a seção fora dos resultados (página de comparação entre pessoas). */
  title?: string;
  id?: string;
  header?: ReactNode;
}

function caption(match: CountryMatch): string {
  return match.historical && match.period ? match.period : match.category;
}

export function flagAlt(match: CountryMatch): string {
  return t.flagAlt(match.historical ? t.flagHistoricLabel : t.flagLabel, match.name);
}

/** Card do país mais compatível (aba atual ou histórica). */
export function CountryHero({ match }: { match: CountryMatch }) {
  return (
    <MatchHero
      visual={<SafeImg className="e-flagbig" src={resolveCountryFlagSrc(match.flagPath)} alt={flagAlt(match)} fallback={t.flagUnavailable} />}
      compatibility={match.compatibility}
      name={match.name}
      tags={[match.category, match.historical ? match.period : ''].filter(Boolean)}
      description={match.description}
    />
  );
}

export function countryDimItems(dimensions: CountryDimensionMatch[], onInfo?: (match: CountryMatch, dimension: ProfileDimension) => void): DimItem[] {
  return dimensions.map(({ dimension, match }) => ({
    key: dimension,
    visual: <SafeImg className="e-flagimg" src={resolveCountryFlagSrc(match.flagPath)} alt={flagAlt(match)} fallback={t.flagUnavailable} />,
    label: t.dimensionLabels[dimension],
    name: match.name,
    caption: caption(match),
    compatibility: match.compatibility,
    infoLabel: t.personalityInfoAria(match.name),
    onInfo: onInfo && (() => onInfo(match, dimension))
  }));
}

export function countryFarItems(distant: CountryMatch[]): FarItem[] {
  return distant.map((match) => ({ key: match.countryId, name: match.name, caption: caption(match) }));
}

export function CountriesSection({
  current,
  historical,
  dimensions,
  historicalDimensions = [],
  distant,
  historicalDistant = [],
  election2027 = [],
  axes,
  results,
  title,
  id,
  header
}: CountriesSectionProps) {
  const hasVote2027 = election2027.length > 0;
  // France : seulement 2027 + historiques (le « pays actuel » = toujours la France, inutile).
  const [tab, setTab] = useState<CountryTab>(() => (hasVote2027 ? 'vote2027' : 'current'));
  const showVote = hasVote2027 && tab !== 'historical';
  const showHistorical = tab === 'historical';
  const shown = showHistorical ? historical : current;
  const shownDimensions = showHistorical && historicalDimensions.length > 0 ? historicalDimensions : dimensions;
  const shownDistant = showHistorical && historicalDistant.length > 0 ? historicalDistant : distant;
  const [info, setInfo] = useState<CountryMatch | null>(null);
  const [voteInfo, setVoteInfo] = useState<PersonalityMatch | null>(null);

  const sectionTitle = showVote ? t.vote2027Title : (title ?? t.countriesSectionTitle);
  const tabOptions: { value: CountryTab; label: string }[] = hasVote2027
    ? [
        { value: 'vote2027', label: t.vote2027Tab },
        { value: 'historical', label: t.countryHistoricalTab }
      ]
    : [
        { value: 'current', label: t.countryCurrentTab },
        { value: 'historical', label: t.countryHistoricalTab }
      ];

  return (
    <section className="e-panel" id={id ?? 'paises'} data-reveal>
      <h2>{sectionTitle}</h2>
      {header}
      <Tabs label={sectionTitle} value={tab} onChange={setTab} options={tabOptions} />

      {showVote ? (
        election2027.length === 0 ? (
          <p className="e-empty">{t.vote2027Empty}</p>
        ) : (
          <ol className="e-rank e-rank-single">
            {election2027.map((match, index) => {
              const percentile = match.compatibilityPercentile;
              return (
                <li
                  key={match.personalityId}
                  {...{
                    ...clickableProps(t.personalityInfoAria(match.name), () => setVoteInfo(match)),
                    className: 'e-rk e-clickable'
                  }}
                >
                  <span className="e-rk-n">{String(index + 1).padStart(2, '0')}</span>
                  <Portrait match={match} className="e-rk-av" />
                  <div className="e-rk-i">
                    <b>{match.name}</b>
                    <small>{match.role}</small>
                    {percentile != null && <small className="e-rk-pct">{t.vote2027Percentile(Math.round(percentile))}</small>}
                    <div className="e-bar">
                      <i style={{ width: `${Math.max(0, Math.min(100, match.compatibility))}%` }} />
                    </div>
                  </div>
                  <span className="e-pctc">
                    <CountUpValue value={match.compatibility} decimals={0} />
                  </span>
                </li>
              );
            })}
          </ol>
        )
      ) : (
        <>
          <CountryHero key={shown.countryId} match={shown} />
          <DimList items={countryDimItems(shownDimensions, setInfo)} />
          <FarList title={t.countriesDistantTitle} items={countryFarItems(shownDistant)} />
        </>
      )}
      {info && <CountryInfoSheet match={info} onClose={() => setInfo(null)} />}
      {voteInfo && <PersonalityInfoSheet match={voteInfo} onClose={() => setVoteInfo(null)} />}
    </section>
  );
}

/** Ficha de um país ou regime: o que é, em poucas linhas. */
export function CountryInfoSheet({ match, onClose }: { match: CountryMatch; onClose: () => void }) {
  return (
    <ProfileSheet
      titleId="e-country-sheet-title"
      visual={<SafeImg className="e-sheet-flag" src={resolveCountryFlagSrc(match.flagPath)} alt={flagAlt(match)} fallback={t.flagUnavailable} />}
      label={match.category}
      name={match.name}
      caption={match.historical && match.period ? match.period : undefined}
      description={match.description}
      onClose={onClose}
    />
  );
}
