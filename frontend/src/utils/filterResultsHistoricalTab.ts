import type {
  BookRecommendation,
  CountryDimensionMatch,
  CountryMatch,
  IdeologyMatch,
  PartyMatch,
  PersonalityMatch,
  QuizResult
} from '../types/quiz';
import { isFrenchCountry, isFrenchIdeology, isFrenchPersonality } from '../data/frenchCatalog';

function byCompatDesc<T extends { compatibility: number }>(a: T, b: T): number {
  return b.compatibility - a.compatibility;
}

function pickTop<T extends { compatibility: number }>(items: T[]): T | undefined {
  return items.length > 0 ? [...items].sort(byCompatDesc)[0] : undefined;
}

function filterPersonalities(items: PersonalityMatch[]): PersonalityMatch[] {
  return items.filter((m) => isFrenchPersonality(m.personalityId));
}

function filterParties(items: PartyMatch[]): PartyMatch[] {
  return items.filter((m) => isFrenchCountry(m.countryId));
}

function filterBooks(items: BookRecommendation[] | undefined): BookRecommendation[] {
  return (items ?? []).filter((b) => isFrenchPersonality(b.personalityId));
}

function filterIdeologies(items: IdeologyMatch[]): IdeologyMatch[] {
  return items.filter((m) => isFrenchIdeology(m.ideologyId));
}

function filterCountries(items: CountryMatch[]): CountryMatch[] {
  return items.filter((m) => isFrenchCountry(m.countryId));
}

function filterCountryDimensions(items: CountryDimensionMatch[]): CountryDimensionMatch[] {
  return items.filter((d) => isFrenchCountry(d.match.countryId));
}

/** Onglet « Historique » (vue France) : partis, personnalités, livres, idéologies et pays strictement français. */
export function filterResultsHistoricalTab(result: QuizResult): QuizResult {
  const personalityMatches = filterPersonalities(result.personalityMatches);
  const dimensionMatches = result.dimensionMatches.filter((d) => isFrenchPersonality(d.match.personalityId));
  const bottomPersonalityMatches = filterPersonalities(result.bottomPersonalityMatches);
  const topPersonalityMatch =
    (result.topPersonalityMatch && isFrenchPersonality(result.topPersonalityMatch.personalityId)
      ? result.topPersonalityMatch
      : undefined) ?? pickTop(personalityMatches);

  const topPartyMatches = filterParties(result.topPartyMatches ?? []);
  const topHistoricalPartyMatches = filterParties(result.topHistoricalPartyMatches ?? []);
  const partyDimensionMatches = (result.partyDimensionMatches ?? []).filter((d) =>
    isFrenchCountry(d.match.countryId)
  );
  const bottomPartyMatches = filterParties(result.bottomPartyMatches ?? []);
  const topPartyMatch =
    (result.topPartyMatch && isFrenchCountry(result.topPartyMatch.countryId) ? result.topPartyMatch : undefined) ??
    pickTop(topPartyMatches.filter((p) => !p.historical));
  const topHistoricalPartyMatch =
    (result.topHistoricalPartyMatch && isFrenchCountry(result.topHistoricalPartyMatch.countryId)
      ? result.topHistoricalPartyMatch
      : undefined) ?? pickTop(topHistoricalPartyMatches.filter((p) => p.historical));

  const matches = filterIdeologies(result.matches);
  const bottomIdeologyMatch =
    result.bottomIdeologyMatch && isFrenchIdeology(result.bottomIdeologyMatch.ideologyId)
      ? result.bottomIdeologyMatch
      : undefined;

  const topCountryMatches = filterCountries(result.topCountryMatches ?? []);
  const bottomCountryMatches = filterCountries(result.bottomCountryMatches);
  const topCountryMatch =
    (result.topCountryMatch && isFrenchCountry(result.topCountryMatch.countryId)
      ? result.topCountryMatch
      : undefined) ?? pickTop(topCountryMatches.filter((c) => !c.historical));
  const topHistoricalCountryMatch =
    (result.topHistoricalCountryMatch && isFrenchCountry(result.topHistoricalCountryMatch.countryId)
      ? result.topHistoricalCountryMatch
      : undefined) ?? pickTop(topCountryMatches.filter((c) => c.historical));

  return {
    ...result,
    matches,
    bottomIdeologyMatch,
    topPersonalityMatch,
    personalityMatches,
    dimensionMatches,
    bottomPersonalityMatches,
    bookRecommendations: filterBooks(result.bookRecommendations),
    topPartyMatch,
    topHistoricalPartyMatch,
    topPartyMatches,
    topHistoricalPartyMatches,
    partyDimensionMatches,
    bottomPartyMatches,
    topCountryMatch,
    topHistoricalCountryMatch,
    topCountryMatches,
    countryDimensionMatches: filterCountryDimensions(result.countryDimensionMatches),
    bottomCountryMatches
  } as QuizResult;
}
