import { lazy, Suspense, useMemo } from 'react';
import { filterResultsHistoricalTab } from '../../utils/filterResultsHistoricalTab';
import { t } from '../../i18n';
import { track } from '../../utils/analytics';
import { Ring, ShareImageIcon } from '../editorial/primitives';
import { AreasSection } from './AreasSection';
import { AxesSection } from './AxesSection';
import { BooksSection } from './BooksSection';
import { ComparePersonSection } from './ComparePersonSection';
import { CompareSection } from './CompareSection';
import { CountriesSection } from './CountriesSection';
import { IdeologiesSection } from './IdeologiesSection';
import { PartiesSection } from './PartiesSection';
import { PaywallSection } from './PaywallSection';
import { PersonalitiesSection } from './PersonalitiesSection';
import { PhraseSection } from './PhraseSection';
import { PoliticalCompassSection } from './PoliticalCompassSection';
import { PoliticalValuesSection } from './PoliticalValuesSection';
import { SharePreviewSection } from './SharePreviewSection';
import { SignatureSection } from './SignatureSection';
import type { ResultsPagePanelProps } from './resultsPagePanelProps';
import { useFilteredAreaMatches } from './useFilteredAreaMatches';

const PremiumReportSection = lazy(() => import('./premium/PremiumReportSection'));

/** Contenu de la page résultats — onglet « historique » (implémentation dédiée, dupliquée pour l’instant). */
export function ResultsPageHistoricalPanel({
  result,
  quiz,
  axes,
  axisResults,
  religion,
  onEditAnswers,
  isSharing,
  error,
  onShare,
  showParties,
  politicalValues,
  compass,
  shownReport,
  hasPremium,
  salesOpen,
  openPaywall,
  actions,
  premiumAnswers,
  premiumVector,
  premiumToken,
  premiumDevOpen,
  previewAsFree,
  access,
  onPremiumReport
}: ResultsPagePanelProps) {
  const top = result.topMatch;
  const view = useMemo(() => filterResultsHistoricalTab(result), [result]);
  const areaMatches = useFilteredAreaMatches(shownReport, 'french');
  const showPersonalities = view.personalityMatches.length > 0;
  const showPartiesSection = showParties && (view.topPartyMatches?.length ?? 0) > 0;
  const showCountries = Boolean(view.topCountryMatch && view.topHistoricalCountryMatch);
  const showIdeologies =
    view.matches.length > 1 || (view.bottomIdeologyMatch !== undefined && view.bottomIdeologyMatch !== null);

  return (
    <>
      <article className="e-panel e-top">
        <div className="e-top-head">
          <div>
            <span className="e-tag e-tag-solid">{top.category}</span>
            <h2 className={top.name.length >= 18 ? 'e-long-name' : undefined}>{top.name}</h2>
          </div>
          <Ring pct={top.compatibility} size={120} stroke={6} />
        </div>
        <PhraseSection match={top} />
      </article>

      <AxesSection axes={axes} results={axisResults} religion={religion} onEditAnswers={onEditAnswers} />

      <div className="e-actions">
        <button className="e-btn e-btn-ghost" type="button" onClick={onShare} disabled={isSharing}>
          {isSharing ? t.generatingPng : t.saveOrShare} <ShareImageIcon />
        </button>
      </div>

      <SignatureSection
        unusual={result.mostUnusualAxis}
        common={result.mostCommonAxis}
        tension={result.axisTension}
        axes={axes}
        results={axisResults}
      />

      {showCountries && view.topCountryMatch && view.topHistoricalCountryMatch && (
        <CountriesSection
          current={view.topCountryMatch}
          historical={view.topHistoricalCountryMatch}
          dimensions={view.countryDimensionMatches}
          distant={view.bottomCountryMatches}
          axes={axes}
          results={axisResults}
        />
      )}

      {showPersonalities && view.topPersonalityMatch && (
        <PersonalitiesSection
          top={view.topPersonalityMatch}
          dimensions={view.dimensionMatches}
          distant={view.bottomPersonalityMatches}
          axes={axes}
          results={axisResults}
        />
      )}

      <AreasSection
        generalMatches={view.personalityMatches}
        areaMatches={areaMatches}
        axes={axes}
        results={axisResults}
        areaLocked={!hasPremium}
        onUnlock={salesOpen ? () => openPaywall('areas') : undefined}
      />

      <BooksSection books={view.bookRecommendations} />

      <SharePreviewSection result={view} quiz={quiz} axes={axes} religion={religion} isSharing={isSharing} onShare={onShare} />

      {actions}
      {error && (
        <p className="inline-error" role="alert">
          {error}
        </p>
      )}

      {showPartiesSection && (
        <PartiesSection
          current={view.topPartyMatch}
          historical={view.topHistoricalPartyMatch}
          top={view.topPartyMatches ?? []}
          dimensions={view.partyDimensionMatches ?? []}
          distant={view.bottomPartyMatches ?? []}
          axes={axes}
          results={axisResults}
        />
      )}

      <PoliticalValuesSection values={politicalValues} category={top.category} religion={religion} />

      {showIdeologies && view.bottomIdeologyMatch && (
        <IdeologiesSection others={view.matches.slice(1, 4)} distant={view.bottomIdeologyMatch} />
      )}

      {compass && (
        <PoliticalCompassSection position={compass} category={top.category} moralAxis={axes.find((axis) => axis.id === 'moral')} />
      )}

      {hasPremium ? (
        <Suspense fallback={null}>
          <PremiumReportSection
            vector={premiumVector}
            answers={premiumAnswers ?? null}
            token={premiumToken}
            religion={religion ?? null}
            axes={axes}
            results={axisResults}
            devOpen={premiumDevOpen && !previewAsFree}
            onReport={(report) => {
              onPremiumReport(report);
              if (report) track('premium_report_view');
            }}
            onDenied={access.revoke}
          />
        </Suspense>
      ) : (
        salesOpen && <PaywallSection access={access} onOpen={() => openPaywall('section')} />
      )}

      {hasPremium && actions}

      <ComparePersonSection axes={axes} results={axisResults} religion={religion} />

      <CompareSection
        axes={axes}
        results={axisResults}
        religion={religion}
        userCategory={top.category}
        closest={view.topPersonalityMatch ?? null}
        farthest={view.bottomPersonalityMatches?.[0] ?? null}
      />
    </>
  );
}
