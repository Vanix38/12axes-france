import { useState, type ReactNode } from 'react';
import { t } from '../../i18n';
import type { Axis, AxisResult, PartyDimensionMatch, PartyMatch, ProfileDimension } from '../../types/quiz';
import { resolveCountryFlagSrc } from '../../utils/countryFlags';
import { resolvePartyLogoSrc } from '../../utils/partyLogos';
import { SafeImg } from '../editorial/primitives';
import { CountUpValue } from './CountUpValue';
import { clickableProps } from './InfoSheet';
import { ProfileSheet } from './ProfileSheet';
import { DimList, FarList, MatchHero, Tabs, type DimItem, type FarItem } from './parts';

interface PartiesSectionProps {
  current?: PartyMatch | null;
  historical?: PartyMatch | null;
  /** Top 3 partis actifs. */
  top?: PartyMatch[];
  /** Top 3 partis historiques (onglet Historique). */
  topHistorical?: PartyMatch[];
  dimensions?: PartyDimensionMatch[];
  historicalDimensions?: PartyDimensionMatch[];
  distant: PartyMatch[];
  historicalDistant?: PartyMatch[];
  axes?: Axis[];
  results?: Map<string, AxisResult>;
  /** Para reusar a seção fora dos resultados (página de comparação entre pessoas). */
  title?: string;
  id?: string;
  header?: ReactNode;
}

// Tipo · período (se histórico) · país associado, abaixo do nome.
function tags(match: PartyMatch): string[] {
  return [match.category, match.historical ? match.period : '', match.countryName].filter(Boolean);
}

// Logo oficial quadrado 1:1 do partido/organização, sobre fundo claro para qualquer símbolo escuro.
function Logo({ match, className }: { match: PartyMatch; className: string }) {
  return (
    <SafeImg
      className={className}
      src={resolvePartyLogoSrc(match.logoPath)}
      alt={t.partyLogoAlt(match.name)}
      fallback={t.partyLogoUnavailable}
    />
  );
}

/** Card do partido mais compatível (aba atual ou histórica). */
export function PartyHero({ match }: { match: PartyMatch }) {
  return (
    <MatchHero
      visual={<Logo match={match} className="e-logobig" />}
      compatibility={match.compatibility}
      name={match.name}
      tags={tags(match)}
      description={match.description}
      kickerPrefix={
        match.countryFlagPath ? (
          <SafeImg
            className="e-flagmini"
            src={resolveCountryFlagSrc(match.countryFlagPath)}
            alt={t.flagAlt(match.historical ? t.flagHistoricLabel : t.flagLabel, match.countryName)}
            fallback=""
          />
        ) : null
      }
    />
  );
}

export function partyDimItems(dimensions: PartyDimensionMatch[], onInfo?: (match: PartyMatch, dimension: ProfileDimension) => void): DimItem[] {
  return dimensions.map(({ dimension, match }) => ({
    key: dimension,
    visual: (
      <div className="e-dim-visual">
        <Logo match={match} className="e-logoimg" />
        {match.countryFlagPath && (
          <SafeImg
            className="e-flagmini"
            src={resolveCountryFlagSrc(match.countryFlagPath)}
            alt={t.flagAlt(match.historical ? t.flagHistoricLabel : t.flagLabel, match.countryName)}
            fallback=""
          />
        )}
      </div>
    ),
    label: t.dimensionLabels[dimension],
    name: match.name,
    caption: tags(match).join(' · '),
    compatibility: match.compatibility,
    infoLabel: t.personalityInfoAria(match.name),
    onInfo: onInfo && (() => onInfo(match, dimension))
  }));
}

export function partyFarItems(distant: PartyMatch[]): FarItem[] {
  return distant.map((match) => ({ key: match.partyId, name: match.name, caption: tags(match).join(' · ') }));
}

export function PartiesSection({
  current,
  historical,
  top = [],
  topHistorical = [],
  dimensions = [],
  historicalDimensions = [],
  distant,
  historicalDistant = [],
  axes,
  results,
  title,
  id,
  header
}: PartiesSectionProps) {
  const currentMatch = current ?? top.find((m) => !m.historical) ?? top[0] ?? null;
  const historicalMatch =
    historical ?? topHistorical.find((m) => m.historical) ?? top.find((m) => m.historical) ?? null;
  const [tab, setTab] = useState<'current' | 'historical'>('current');
  const [info, setInfo] = useState<PartyMatch | null>(null);

  const shown = tab === 'current' ? (currentMatch ?? historicalMatch) : (historicalMatch ?? currentMatch);
  if (!shown) {
    return null;
  }

  const shownDimensions = tab === 'current' ? dimensions : historicalDimensions.length > 0 ? historicalDimensions : dimensions;
  const shownDistant = tab === 'current' ? distant : historicalDistant.length > 0 ? historicalDistant : distant;
  // Top 3 aligné sur l'onglet : actifs vs historiques (pas de partis disparus dans Actif).
  const ranking = (tab === 'current' ? top : topHistorical.length > 0 ? topHistorical : top)
    .filter((match) => (tab === 'current' ? !match.historical : match.historical))
    .slice(0, 3);

  return (
    <section className="e-panel" id={id ?? 'partidos'} data-reveal>
      <h2>{title ?? t.partiesSectionTitle}</h2>
      {header}

      {currentMatch && historicalMatch && (
        <Tabs
          label={title ?? t.partiesSectionTitle}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'current', label: t.partyCurrentTab },
            { value: 'historical', label: t.partyHistoricalTab }
          ]}
        />
      )}

      <PartyHero key={shown.partyId} match={shown} />

      {ranking.length > 0 && (
        <>
          <p className="e-sub">{t.partiesTopTitle}</p>
          <ol className="e-rank e-rank-single">
            {ranking.map((match, index) => (
              <li
                key={match.partyId}
                {...{
                  ...clickableProps(t.personalityInfoAria(match.name), () => setInfo(match)),
                  className: 'e-rk e-clickable'
                }}
              >
                <span className="e-rk-n">{String(index + 1).padStart(2, '0')}</span>
                <Logo match={match} className="e-rk-av e-rk-logo" />
                <div className="e-rk-i">
                  <b>{match.name}</b>
                  <small>{tags(match).join(' · ')}</small>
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

      <DimList items={partyDimItems(shownDimensions, setInfo)} />

      <FarList title={t.partiesDistantTitle} items={partyFarItems(shownDistant)} />
      {info && <PartyInfoSheet match={info} onClose={() => setInfo(null)} />}
    </section>
  );
}

/** Ficha de um partido ou organização: o que é, em poucas linhas. */
export function PartyInfoSheet({ match, onClose }: { match: PartyMatch; onClose: () => void }) {
  return (
    <ProfileSheet
      titleId="e-party-sheet-title"
      visual={<Logo match={match} className="e-sheet-logo" />}
      label={match.category}
      name={match.name}
      caption={tags(match).join(' · ')}
      description={match.description}
      onClose={onClose}
    />
  );
}
