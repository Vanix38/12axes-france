import manifest from '../../../profile-audit/fr-2027-presidentielle/manifest.json';
import personalitiesBase from '../../../backend/src/main/resources/data/personalities.json';
import personalitiesFr from '../../../backend/src/main/resources/data/i18n/fr/personalities.json';
import personalityProfiles from '../../../backend/src/main/resources/data/personality-profiles.json';
import type { Axis, AxisResult, PersonalityCategory, PersonalityMatch } from '../types/quiz';
import { pairCompatibility } from '../utils/peopleCompare';

type PersonalityRow = {
  id: string;
  name: string;
  role: string;
  category: PersonalityCategory;
  lifespan: string;
  description: string;
  imagePath: string;
  imageSourceName?: string;
  imageSourceUrl?: string;
  imageNote?: string;
};

const candidateOrder = manifest.candidates.map((c) => c.id);
const candidateIds = new Set(candidateOrder);

const frById = new Map((personalitiesFr as unknown as Partial<PersonalityRow>[]).map((row) => [row.id!, row]));
const baseById = new Map((personalitiesBase as unknown as PersonalityRow[]).map((row) => [row.id, row]));

const vectorsById = new Map<string, Record<string, number>>();
for (const row of personalityProfiles as { personalityId: string; vector: Record<string, number> }[]) {
  if (candidateIds.has(row.personalityId)) {
    vectorsById.set(row.personalityId, row.vector);
  }
}

function metaFor(id: string): PersonalityRow | undefined {
  const fr = frById.get(id);
  const base = baseById.get(id);
  if (!base && !fr) {
    return undefined;
  }
  return {
    ...base,
    ...fr,
    id,
    category: (fr?.category ?? base?.category ?? 'politico') as PersonalityCategory,
    name: fr?.name ?? base?.name ?? id,
    role: fr?.role ?? base?.role ?? '',
    lifespan: fr?.lifespan ?? base?.lifespan ?? '',
    description: fr?.description ?? base?.description ?? '',
    imagePath: fr?.imagePath ?? base?.imagePath ?? ''
  };
}

/** Classement de compatibilité avec les candidats déclarés à la présidentielle 2027. */
export function rankPresidentielle2027(axes: Axis[], axisResults: Map<string, AxisResult>): PersonalityMatch[] {
  const user = axes.map((axis) => axisResults.get(axis.id)?.leftPercent ?? 50);
  const ranked: PersonalityMatch[] = [];

  for (const id of candidateOrder) {
    const meta = metaFor(id);
    const vector = vectorsById.get(id);
    if (!meta || !vector) {
      continue;
    }
    const profileValues = axes.map((axis) => vector[axis.id] ?? 50);
    ranked.push({
      personalityId: id,
      name: meta.name,
      role: meta.role,
      category: meta.category,
      lifespan: meta.lifespan,
      description: meta.description,
      imagePath: meta.imagePath,
      imageSourceName: meta.imageSourceName,
      imageSourceUrl: meta.imageSourceUrl,
      imageNote: meta.imageNote,
      compatibility: pairCompatibility(user, profileValues),
      vector
    });
  }

  return ranked.sort((a, b) => b.compatibility - a.compatibility);
}

export const FR2027_CANDIDATE_COUNT = candidateOrder.length;
