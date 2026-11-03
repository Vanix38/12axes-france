import ideologies from '../../../backend/src/main/resources/data/ideologies.json';
import parties from '../../../backend/src/main/resources/data/parties.json';

/** Pays et régimes du catalogue rattachés à la France (actuels et historiques). */
export const FRENCH_COUNTRY_IDS = new Set([
  'franca',
  'reino-da-franca',
  'imperio-napoleonico',
  'primeira-republica-francesa',
  'terceira-republica-francesa',
  'franca-de-vichy',
  'franca-de-gaulle'
]);

const manifestModules = import.meta.glob('../../../profile-audit/fr-*-presidentielle/manifest.json', {
  eager: true,
  import: 'default'
}) as Record<string, { candidates?: { id: string }[] }>;

const frenchPersonalityIds = new Set<string>();
const frenchIdeologyIds = new Set<string>();
const frenchPartyIds = new Set<string>();

for (const row of ideologies as { id: string; countryId?: string; personalityId?: string }[]) {
  if (row.countryId && FRENCH_COUNTRY_IDS.has(row.countryId)) {
    frenchIdeologyIds.add(row.id);
    if (row.personalityId) {
      frenchPersonalityIds.add(row.personalityId);
    }
  }
}

for (const row of parties as { id: string; countryId?: string }[]) {
  if (row.countryId && FRENCH_COUNTRY_IDS.has(row.countryId)) {
    frenchPartyIds.add(row.id);
  }
}

for (const manifest of Object.values(manifestModules)) {
  for (const candidate of manifest.candidates ?? []) {
    frenchPersonalityIds.add(candidate.id);
  }
}

export function isFrenchCountry(countryId: string): boolean {
  return FRENCH_COUNTRY_IDS.has(countryId);
}

export function isFrenchPersonality(personalityId: string): boolean {
  return frenchPersonalityIds.has(personalityId);
}

export function isFrenchIdeology(ideologyId: string): boolean {
  return frenchIdeologyIds.has(ideologyId);
}

export function isFrenchParty(partyId: string): boolean {
  return frenchPartyIds.has(partyId);
}
