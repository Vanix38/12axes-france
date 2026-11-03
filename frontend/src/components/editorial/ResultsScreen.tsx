import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../../i18n';
import type { Axis, AxisResult, PremiumReport, QuizPayload, QuizResult } from '../../types/quiz';
import { catStyle } from '../../utils/ideologyColors';
import { PdfReport } from '../report/PdfReport';
import '../../styles/report.css';
import { ResultsNav } from '../results/ResultsNav';
import { PaywallModal } from '../results/PaywallModal';
import { UnlockCelebration } from '../results/UnlockCelebration';
import { PreviewSwitch } from '../results/PreviewSwitch';
import { usePremiumAccess } from '../results/usePremiumAccess';
import { CsvIcon, DownloadIcon, ShareImageIcon } from './primitives';
import { track } from '../../utils/analytics';
import { pdfButtonAction } from '../../utils/pdfAccess';
import { paywallEnabled, paywallMode, salesOpen } from '../../utils/paywallFlag';
import { downloadRankingXlsx } from '../../utils/rankingXlsx';
import { computeCompass } from '../../utils/politicalCompass';
import { PARTIES_ENABLED } from '../../utils/partyLogos';
import type { SavedAnswers } from '../../utils/quizProgress';
import type { Religion } from '../../utils/religion';
import { Tabs } from '../results/parts';
import { ResultsPageActivePanel } from '../results/ResultsPageActivePanel';
import { ResultsPageHistoricalPanel } from '../results/ResultsPageHistoricalPanel';
import type { ResultsPagePanelProps } from '../results/resultsPagePanelProps';
import { filterResultsActiveTab } from '../../utils/filterResultsActiveTab';
import { filterResultsHistoricalTab } from '../../utils/filterResultsHistoricalTab';
import { filterPremiumReport } from '../../utils/filterPremiumReport';
import { rankPresidentielle2027 } from '../../data/rankPresidentielle2027';

// Fork France: le rapport complet est gratuit pour tout le monde (VITE_PREMIUM_FREE=false pour le désactiver).
const PREMIUM_FREE = import.meta.env.VITE_PREMIUM_FREE !== 'false';
// Mode développement local: ouvre sans paiement (le backend doit aussi avoir PREMIUM_DEV_OPEN).
const PREMIUM_DEV_OPEN = !PREMIUM_FREE && import.meta.env.VITE_PREMIUM_DEV_OPEN === 'true';
// Paywall désactivé en mode gratuit. Sinon: VITE_PAYWALL_EN_ENABLED (true / preview / paused).
const PAYWALL_MODE = PREMIUM_FREE ? 'off' : paywallMode(import.meta.env.VITE_PAYWALL_EN_ENABLED);

interface ResultsScreenProps {
  result: QuizResult;
  quiz: QuizPayload | null;
  axes: Axis[];
  axisResults: Map<string, AxisResult>;
  isSharing: boolean;
  error: string | null;
  onShare: () => void;
  religion?: Religion | null;
  onEditAnswers?: () => void;
  premiumAnswers?: SavedAnswers | null;
}

export function ResultsScreen({ result, quiz, axes, axisResults, isSharing, error, onShare, religion, onEditAnswers, premiumAnswers }: ResultsScreenProps) {
  const top = result.topMatch;
  const [pageTab, setPageTab] = useState<'current' | 'historical'>('current');
  const filteredCurrent = useMemo(() => filterResultsActiveTab(result), [result]);
  const filteredHistorical = useMemo(() => filterResultsHistoricalTab(result), [result]);
  const filteredForNav = pageTab === 'current' ? filteredCurrent : filteredHistorical;
  const PAYWALL_ENABLED = useMemo(
    () =>
      paywallEnabled({
        mode: PAYWALL_MODE,
        search: window.location.search,
        storage: (() => {
          try {
            return window.localStorage;
          } catch {
            return null;
          }
        })()
      }),
    []
  );
  const SALES_OPEN = useMemo(
    () =>
      salesOpen({
        mode: PAYWALL_MODE,
        enabled: PAYWALL_ENABLED,
        search: window.location.search,
        storage: (() => {
          try {
            return window.localStorage;
          } catch {
            return null;
          }
        })()
      }),
    [PAYWALL_ENABLED]
  );
  const showParties = PARTIES_ENABLED && (result.topPartyMatches?.length ?? 0) > 0;
  const politicalValues = result.politicalValues ?? [];
  const compass = computeCompass(axisResults);
  const [printingPdf, setPrintingPdf] = useState(false);
  const premiumVector = useMemo(() => result.axes.map((axis) => axis.leftPercent), [result]);
  const [premiumReportRaw, setPremiumReportRaw] = useState<PremiumReport | null>(null);
  const premiumScope = pageTab === 'current' ? 'foreign' : 'french';
  const [preview, setPreview] = useState<'paid' | 'free'>(() =>
    new URLSearchParams(window.location.search).get('preview') === 'free' ? 'free' : 'paid'
  );
  const previewAsFree = PREMIUM_DEV_OPEN && preview === 'free';
  const realAccess = usePremiumAccess(premiumVector, PAYWALL_ENABLED && (!PREMIUM_DEV_OPEN || previewAsFree));
  const access = previewAsFree
    ? { ...realAccess, state: realAccess.state.status === 'locked' ? realAccess.state : { status: 'locked' as const, problem: null, busy: false } }
    : realAccess;
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [celebrationClosed, setCelebrationClosed] = useState(false);
  const devCelebrate = (import.meta.env.DEV || PREMIUM_DEV_OPEN) && new URLSearchParams(window.location.search).get('celebrate') === '1';
  const celebrating = (access.justPaid || devCelebrate) && !celebrationClosed;
  const openPaywall = (source: 'section' | 'areas' | 'pdf') => {
    track('paywall_view', { source });
    setPaywallOpen(true);
  };
  const premiumToken = access.state.status === 'unlocked' ? access.state.token : null;
  const hasPremium = PREMIUM_FREE || (PREMIUM_DEV_OPEN && !previewAsFree) || premiumToken !== null;
  const shownReport = useMemo(() => {
    if (!hasPremium || !premiumReportRaw) {
      return null;
    }
    return filterPremiumReport(premiumReportRaw, premiumScope);
  }, [hasPremium, premiumReportRaw, premiumScope]);
  const pdfResult = pageTab === 'current' ? filteredCurrent : filteredHistorical;
  const presidentielle2027 = useMemo(
    () => (pageTab === 'historical' ? rankPresidentielle2027(axes, axisResults) : []),
    [pageTab, axes, axisResults]
  );

  const handlePdf = () => {
    const action = pdfButtonAction(SALES_OPEN, hasPremium);
    track('pdf_export_click', { locked: action === 'openModal' });
    if (action === 'openModal') openPaywall('pdf');
    else setPrintingPdf(true);
  };

  useEffect(() => {
    if (!printingPdf) {
      return;
    }
    let cancelled = false;
    const previousTitle = document.title;
    const finish = () => {
      document.title = previousTitle;
      setPrintingPdf(false);
    };
    (async () => {
      const images = Array.from(document.querySelectorAll<HTMLImageElement>('.rp-root img'));
      images.forEach((img) => {
        img.loading = 'eager';
      });
      await Promise.race([
        Promise.allSettled(images.map((img) => (img.complete ? Promise.resolve() : img.decode()))),
        new Promise((resolve) => setTimeout(resolve, 12000))
      ]);
      await document.fonts?.ready;
      if (cancelled) {
        return;
      }
      document.title = `${t.report.fileName}-${new Date().toISOString().slice(0, 10)}`;
      window.addEventListener('afterprint', finish, { once: true });
      window.print();
    })();
    return () => {
      cancelled = true;
      window.removeEventListener('afterprint', finish);
    };
  }, [printingPdf]);

  const actions = (
    <div className="e-actions">
      <button className="e-btn e-btn-primary" type="button" onClick={onShare} disabled={isSharing}>
        {isSharing ? t.generatingPng : t.saveOrShare} <ShareImageIcon />
      </button>
      <button className="e-btn e-btn-ghost" type="button" onClick={handlePdf} disabled={printingPdf || (hasPremium && !shownReport)}>
        {printingPdf ? t.generatingPdf : t.downloadPdf} <DownloadIcon />
      </button>
      {shownReport && (
        <button className="e-btn e-btn-ghost" type="button" onClick={() => void downloadRankingXlsx(shownReport.ranking, top.category)}>
          {t.exportCsv} <CsvIcon />
        </button>
      )}
    </div>
  );

  const panelProps: ResultsPagePanelProps = {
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
    premiumScope,
    hasPremium,
    salesOpen: SALES_OPEN,
    openPaywall,
    actions,
    premiumAnswers,
    premiumVector,
    premiumToken,
    premiumDevOpen: PREMIUM_DEV_OPEN,
    previewAsFree,
    access,
    onPremiumReport: setPremiumReportRaw
  };

  return (
    <main className="ed e-res" id="resultados" style={catStyle(top.category) as CSSProperties}>
      <div className="e-wrap e-res-grid">
        <div className="e-res-main">
          <header className="e-res-head">
            <p className="e-eyebrow">{t.resultsEyebrow}</p>
            <h1>
              {t.resultsH1Pre}
              <span>{t.resultsH1Em}</span>
            </h1>
          </header>

          <Tabs
            label={t.resultsPageTabsAria}
            value={pageTab}
            onChange={setPageTab}
            options={[
              { value: 'current', label: t.resultsPageCurrentTab },
              { value: 'historical', label: t.resultsPageHistoricalTab }
            ]}
          />

          <div role="tabpanel" id="results-page-current" hidden={pageTab !== 'current'}>
            {pageTab === 'current' && <ResultsPageActivePanel {...panelProps} />}
          </div>
          <div role="tabpanel" id="results-page-historical" hidden={pageTab !== 'historical'}>
            {pageTab === 'historical' && <ResultsPageHistoricalPanel {...panelProps} />}
          </div>

          {celebrating && (
            <UnlockCelebration
              name={top.name}
              category={top.category}
              token={premiumToken ?? (devCelebrate ? 'token-de-teste' : null)}
              onClose={() => setCelebrationClosed(true)}
            />
          )}

          {paywallOpen && !hasPremium && SALES_OPEN && <PaywallModal access={access} category={top.category} onClose={() => setPaywallOpen(false)} />}

          {PREMIUM_DEV_OPEN && <PreviewSwitch value={preview} onChange={setPreview} />}
        </div>

        <aside className="e-side" aria-label={t.resultsSummaryAria}>
          <ResultsNav
            premiumLocked={!hasPremium}
            premiumTarget={hasPremium ? 'premium-eixos' : SALES_OPEN ? 'relatorio-completo' : null}
            hasBooks={(filteredForNav.bookRecommendations?.length ?? 0) > 0}
            hasCompass={compass !== null}
            hasParties={showParties && (filteredForNav.topPartyMatches?.length ?? 0) > 0}
            hasValues={politicalValues.length > 0}
            countriesNavId={pageTab === 'historical' ? 'presidentielle-2027' : 'paises'}
            countriesNavLabel={
              pageTab === 'historical' ? () => t.resultsNavPresidentielle2027 : () => t.resultsNavCountries
            }
          />
        </aside>
      </div>
      {printingPdf && pdfButtonAction(SALES_OPEN, hasPremium) === 'print' &&
        createPortal(
          <div className="rp-root" aria-hidden="true">
            <PdfReport
              result={pdfResult}
              axes={axes}
              axisResults={axisResults}
              answeredCount={quiz ? quiz.questions.length : null}
              religion={religion}
              premium={hasPremium ? shownReport : null}
              presidentielle2027={presidentielle2027.length > 0 ? presidentielle2027 : undefined}
            />
          </div>,
          document.body
        )}
    </main>
  );
}
