import { useMemo } from 'react';
import type { PersonalityMatch, PremiumReport } from '../../types/quiz';
import { isFrenchPersonality } from '../../data/frenchCatalog';

/** Personnalités du rapport premium filtrées selon l’onglet (France vs étranger). */
export function useFilteredAreaMatches(
  shownReport: PremiumReport | null,
  scope: 'foreign' | 'french'
): PersonalityMatch[] {
  return useMemo(() => {
    const list = shownReport?.personalitiesByArea ?? [];
    return list.filter((m) => (scope === 'french' ? isFrenchPersonality(m.personalityId) : !isFrenchPersonality(m.personalityId)));
  }, [shownReport, scope]);
}
