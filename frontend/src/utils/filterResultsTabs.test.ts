import { describe, expect, it } from 'vitest';
import { isFrenchCountry, isFrenchPersonality } from '../data/frenchCatalog';
import { filterResultsActiveTab } from './filterResultsActiveTab';
import { filterResultsHistoricalTab } from './filterResultsHistoricalTab';
import type { QuizResult } from '../types/quiz';

function minimalResult(overrides: Partial<QuizResult> = {}): QuizResult {
  const baseMatch = {
    ideologyId: 'x',
    name: 'Test',
    category: 'Cat',
    compatibility: 80,
    description: '',
    longDescription: ''
  };
  const personality = (id: string, countryId?: string) => ({
    personalityId: id,
    name: id,
    category: 'Cat',
    compatibility: 70,
    role: '',
    lifespan: '',
    description: '',
    imagePath: ''
  });
  const party = (countryId: string) => ({
    countryId,
    partyId: `p-${countryId}`,
    name: countryId,
    category: 'Cat',
    compatibility: 60,
    countryName: countryId,
    logoPath: '',
    historical: false,
    description: ''
  });
  return {
    topMatch: baseMatch,
    matches: [baseMatch],
    bottomIdeologyMatch: baseMatch,
    topPersonalityMatch: personality('macron'),
    personalityMatches: [personality('macron'), personality('churchill')],
    dimensionMatches: [],
    bottomPersonalityMatches: [personality('macron')],
    bookRecommendations: [
      { personalityId: 'macron', title: 'A', author: 'A', compatibility: 50, affiliateUrl: '', affiliateTag: '' },
      { personalityId: 'churchill', title: 'B', author: 'B', compatibility: 40, affiliateUrl: '', affiliateTag: '' }
    ],
    topPartyMatch: party('franca'),
    topHistoricalPartyMatch: party('reino-da-franca'),
    topPartyMatches: [party('franca'), party('estados-unidos')],
    partyDimensionMatches: [],
    bottomPartyMatches: [],
    topCountryMatch: {
      countryId: 'franca',
      name: 'France',
      category: 'Cat',
      compatibility: 90,
      flagPath: '',
      historical: false,
      description: ''
    },
    topHistoricalCountryMatch: {
      countryId: 'reino-da-franca',
      name: 'Royaume',
      category: 'Cat',
      compatibility: 50,
      flagPath: '',
      historical: true,
      period: 'X',
      description: ''
    },
    topCountryMatches: [],
    countryDimensionMatches: [],
    bottomCountryMatches: [],
    axes: [],
    mostUnusualAxis: null,
    mostCommonAxis: null,
    axisTension: null,
    ...overrides
  } as QuizResult;
}

describe('filterResultsActiveTab', () => {
  it('retire partis et personnalités français, conserve les pays', () => {
    const filtered = filterResultsActiveTab(minimalResult());
    expect(filtered.topPartyMatches?.every((p) => !isFrenchCountry(p.countryId))).toBe(true);
    expect(filtered.personalityMatches.every((p) => !isFrenchPersonality(p.personalityId))).toBe(true);
    expect(filtered.topCountryMatch?.countryId).toBe('franca');
    expect(filtered.bookRecommendations?.every((b) => !isFrenchPersonality(b.personalityId))).toBe(true);
  });
});

describe('filterResultsHistoricalTab', () => {
  it('ne garde que les profils français, y compris les pays', () => {
    const filtered = filterResultsHistoricalTab(minimalResult());
    expect(filtered.topPartyMatches?.every((p) => isFrenchCountry(p.countryId))).toBe(true);
    expect(filtered.personalityMatches.every((p) => isFrenchPersonality(p.personalityId))).toBe(true);
    expect(filtered.topCountryMatch && isFrenchCountry(filtered.topCountryMatch.countryId)).toBe(true);
  });
});
