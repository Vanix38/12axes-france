import { lazy, Suspense } from 'react';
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

      <CountriesSection
        current={result.topCountryMatch}
        historical={result.topHistoricalCountryMatch}
        dimensions={result.countryDimensionMatches}
        distant={result.bottomCountryMatches}
        axes={axes}
        results={axisResults}
      />

      <PersonalitiesSection
        top={result.topPersonalityMatch}
        dimensions={result.dimensionMatches}
        distant={result.bottomPersonalityMatches}
        axes={axes}
        results={axisResults}
      />

      <AreasSection
        generalMatches={result.personalityMatches}
        areaMatches={shownReport?.personalitiesByArea ?? []}
        axes={axes}
        results={axisResults}
        areaLocked={!hasPremium}
        onUnlock={salesOpen ? () => openPaywall('areas') : undefined}
      />

      <BooksSection books={result.bookRecommendations} />

      <SharePreviewSection result={result} quiz={quiz} axes={axes} religion={religion} isSharing={isSharing} onShare={onShare} />

      {actions}
      {error && (
        <p className="inline-error" role="alert">
          {error}
        </p>
      )}

      {showParties && (
        <PartiesSection
          current={result.topPartyMatch}
          historical={result.topHistoricalPartyMatch}
          top={result.topPartyMatches ?? []}
          dimensions={result.partyDimensionMatches ?? []}
          distant={result.bottomPartyMatches ?? []}
          axes={axes}
          results={axisResults}
        />
      )}

      <PoliticalValuesSection values={politicalValues} category={top.category} religion={religion} />

      <IdeologiesSection others={result.matches.slice(1, 4)} distant={result.bottomIdeologyMatch} />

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
        closest={result.topPersonalityMatch}
        farthest={result.bottomPersonalityMatches?.[0] ?? null}
      />
    </>
  );
}
