import {
  isFrenchCountry,
  isFrenchIdeology,
  isFrenchParty,
  isFrenchPersonality
} from '../data/frenchCatalog';
import type { PremiumReport, TimelineEntry, TimelineEra } from '../types/quiz';

export type ResultsTabScope = 'foreign' | 'french';

function keepPersonality(scope: ResultsTabScope, id: string): boolean {
  return scope === 'french' ? isFrenchPersonality(id) : !isFrenchPersonality(id);
}

function keepIdeology(scope: ResultsTabScope, id: string): boolean {
  return scope === 'french' ? isFrenchIdeology(id) : !isFrenchIdeology(id);
}

function keepCountry(scope: ResultsTabScope, id: string): boolean {
  if (scope === 'french') {
    return isFrenchCountry(id);
  }
  return true;
}

function keepParty(scope: ResultsTabScope, partyId: string): boolean {
  return scope === 'french' ? isFrenchParty(partyId) : !isFrenchParty(partyId);
}

function filterTimelineEntry(scope: ResultsTabScope, entry: TimelineEntry): TimelineEntry | null {
  if (entry.type === 'personality' && entry.personality) {
    return keepPersonality(scope, entry.personality.personalityId) ? entry : null;
  }
  if (entry.type === 'country' && entry.country) {
    return keepCountry(scope, entry.country.countryId) ? entry : null;
  }
  if (entry.type === 'party' && entry.party) {
    return keepParty(scope, entry.party.partyId) ? entry : null;
  }
  return null;
}

function filterTimeline(scope: ResultsTabScope, timeline: TimelineEra[]): TimelineEra[] {
  return timeline.map((era) => ({
    ...era,
    entries: era.entries.map((e) => filterTimelineEntry(scope, e)).filter((e): e is TimelineEntry => e !== null),
    highlights: era.highlights.map((e) => filterTimelineEntry(scope, e)).filter((e): e is TimelineEntry => e !== null)
  }));
}

/** Rapport premium filtré comme les sections résultats (onglet Actuel vs Historique). */
export function filterPremiumReport(report: PremiumReport, scope: ResultsTabScope): PremiumReport {
  return {
    axisAnalysis: report.axisAnalysis,
    topCountries: report.topCountries.filter((c) => keepCountry(scope, c.countryId)),
    personalitiesByArea: report.personalitiesByArea.filter((m) => keepPersonality(scope, m.personalityId)),
    disagreements: report.disagreements.filter((d) => {
      if (d.kind === 'ideology') {
        return keepIdeology(scope, d.profileId);
      }
      if (d.kind === 'personality') {
        return keepPersonality(scope, d.profileId);
      }
      return keepCountry(scope, d.profileId);
    }),
    idealGovernment: report.idealGovernment.filter((seat) => keepPersonality(scope, seat.holder.personalityId)),
    timeline: filterTimeline(scope, report.timeline),
    ranking: {
      ideologies: report.ranking.ideologies.filter((r) => keepIdeology(scope, r.id)),
      personalities: report.ranking.personalities.filter((r) => keepPersonality(scope, r.id)),
      countries: report.ranking.countries.filter((r) => keepCountry(scope, r.id)),
      parties: report.ranking.parties.filter((r) => keepParty(scope, r.id))
    }
  };
}
