import type { ReactNode } from 'react';
import type { Axis, AxisResult, PremiumReport, QuizPayload, QuizResult } from '../../types/quiz';
import type { CompassPosition } from '../../utils/politicalCompass';
import type { SavedAnswers } from '../../utils/quizProgress';
import type { Religion } from '../../utils/religion';
import type { ResultsTabScope } from '../../utils/filterPremiumReport';
import type { usePremiumAccess } from './usePremiumAccess';

export interface ResultsPagePanelProps {
  result: QuizResult;
  quiz: QuizPayload | null;
  axes: Axis[];
  axisResults: Map<string, AxisResult>;
  religion?: Religion | null;
  onEditAnswers?: () => void;
  isSharing: boolean;
  error: string | null;
  onShare: () => void;
  showParties: boolean;
  politicalValues: NonNullable<QuizResult['politicalValues']>;
  compass: CompassPosition | null;
  shownReport: PremiumReport | null;
  premiumScope: ResultsTabScope;
  hasPremium: boolean;
  salesOpen: boolean;
  openPaywall: (source: 'section' | 'areas' | 'pdf') => void;
  actions: ReactNode;
  premiumAnswers?: SavedAnswers | null;
  premiumVector: number[];
  premiumToken: string | null;
  premiumDevOpen: boolean;
  previewAsFree: boolean;
  access: ReturnType<typeof usePremiumAccess>;
  onPremiumReport: (report: PremiumReport | null) => void;
}
