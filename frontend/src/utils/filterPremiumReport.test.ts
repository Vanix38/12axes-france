import { describe, expect, it } from 'vitest';
import { isFrenchPersonality } from '../data/frenchCatalog';
import { filterPremiumReport } from './filterPremiumReport';
import type { PremiumReport } from '../types/quiz';

function emptyReport(overrides: Partial<PremiumReport> = {}): PremiumReport {
  return {
    axisAnalysis: [],
    topCountries: [],
    personalitiesByArea: [],
    disagreements: [],
    idealGovernment: [],
    timeline: [],
    ranking: { ideologies: [], personalities: [], countries: [], parties: [] },
    ...overrides
  };
}

describe('filterPremiumReport', () => {
  it('onglet étranger retire les personnalités françaises du ranking', () => {
    const macron = 'emmanuel-macron';
    const foreign = 'winston-churchill';
    const report = emptyReport({
      personalitiesByArea: [
        { personalityId: macron, name: 'M', category: 'politico', compatibility: 90, role: '', lifespan: '', description: '', imagePath: '' },
        { personalityId: foreign, name: 'C', category: 'politico', compatibility: 80, role: '', lifespan: '', description: '', imagePath: '' }
      ],
      ranking: {
        ideologies: [],
        personalities: [
          { id: macron, name: 'M', category: 'Centro', historical: false, compatibility: 90 },
          { id: foreign, name: 'C', category: 'Centro', historical: false, compatibility: 80 }
        ],
        countries: [],
        parties: []
      }
    });
    const filtered = filterPremiumReport(report, 'foreign');
    expect(filtered.personalitiesByArea.every((m) => !isFrenchPersonality(m.personalityId))).toBe(true);
    expect(filtered.ranking.personalities.every((r) => !isFrenchPersonality(r.id))).toBe(true);
  });
});
