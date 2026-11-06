import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { HOME_AXES } from '../../data/homeAxes';
import { t } from '../../i18n';
import { fetchSharedResult } from '../../services/quizApi';
import type { ComparePair, CompareProfile, CompareProfiles, IdeologyMatch, QuizResult } from '../../types/quiz';
import {
  midpointAll,
  pairCompatibility,
  peoplePairIndexes,
  religionPreference,
  type PersonResult
} from '../../utils/peopleCompare';
import { PARTIES_ENABLED } from '../../utils/partyLogos';
import { ShareImageIcon } from '../editorial/primitives';
import { stageColors, useSharePreview } from '../results/SharePhoneStage';
import { resolveIdeologyColor } from '../../utils/ideologyColors';
import type { CompareShareData } from '../../utils/compareShareCard';
import type { NavSection } from './ComparePage';
import { CountriesPair, PartiesPair, PersonalitiesPair, type NearbyPeople } from './ComparePeopleNearby';
import { CompareSharedValues, ComparePeopleValues } from './ComparePeopleValues';

export type Names = string[];

export interface Loaded {
  results: QuizResult[];
  common: IdeologyMatch;
}

/** Résultat de chaque personne (+ moyenne du groupe) ; null tant que ça charge ou en cas d’échec. */
export function usePairResults(people: PersonResult[] | null): { loaded: Loaded | null; failed: boolean } {
  const [state, setState] = useState<{ key: string; loaded: Loaded } | null>(null);
  const [failed, setFailed] = useState(false);
  const key = people && people.length >= 2 ? JSON.stringify(people) : '';

  useEffect(() => {
    if (!people || people.length < 2) return;
    let cancelled = false;
    setFailed(false);
    Promise.all([
      ...people.map((person) => fetchSharedResult(person.values, religionPreference(person))),
      fetchSharedResult(
        midpointAll(people.map((person) => person.values)),
        null
      )
    ])
      .then((responses) => {
        if (cancelled) return;
        const common = responses[responses.length - 1];
        const results = responses.slice(0, -1);
        setState({ key, loaded: { results, common: common.topMatch } });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return { loaded: state?.key === key ? state.loaded : null, failed };
}

export function pairProfiles(
  profiles: CompareProfile[],
  people: PersonResult[],
  common: IdeologyMatch | null
): CompareProfiles {
  const pairs: ComparePair[] = peoplePairIndexes(people.length).map(([first, second]) => ({
    first,
    second,
    compatibility: pairCompatibility(people[first].values, people[second].values)
  }));
  return { profiles, pairs, commonIdeology: common };
}

/** Cartão de compartilhamento : uniquement pour 2 personnes (format stories). */
export function usePairShare(
  loaded: Loaded | null,
  profiles: CompareProfiles | null,
  names: Names,
  people: PersonResult[] | null,
  axes: typeof HOME_AXES
) {
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const canShare = Boolean(people && people.length === 2 && loaded && profiles);

  const shareData = useMemo<CompareShareData | null>(() => {
    if (!people || people.length !== 2 || !loaded || !profiles) return null;
    return {
      names: [names[0], names[1]],
      results: [loaded.results[0], loaded.results[1]],
      values: [people[0].values, people[1].values],
      axes,
      religions: [people[0].religion, people[1].religion],
      compatibility: profiles.pairs[0].compatibility
    };
  }, [loaded, profiles, names, people, axes]);

  const preview = useSharePreview(async () => {
    if (!shareData) throw new Error('sem dados');
    const { createCompareSharePng } = await import('../../utils/compareShareCard');
    return createCompareSharePng(shareData);
  }, [shareData]);

  const share = async () => {
    if (!shareData) return;
    setIsSharing(true);
    setShareError(null);
    try {
      const { exportCompareShare } = await import('../../utils/compareShareCard');
      await exportCompareShare(shareData);
    } catch (err) {
      setShareError(err instanceof Error ? err.message : t.errImage);
    } finally {
      setIsSharing(false);
    }
  };

  const actions = (className: string): ReactNode =>
    canShare ? (
      <>
        <div className={className}>
          <button className="e-btn e-btn-primary" type="button" onClick={share} disabled={isSharing}>
            {isSharing ? t.generatingPng : t.peopleShare} <ShareImageIcon />
          </button>
        </div>
        {shareError && (
          <p className="inline-error" role="alert">
            {shareError}
          </p>
        )}
      </>
    ) : null;

  const stage =
    canShare && loaded && shareData && preview.status !== 'error'
      ? {
          colors: stageColors(
            resolveIdeologyColor(loaded.results[0].topMatch.category),
            resolveIdeologyColor(loaded.results[1].topMatch.category)
          ),
          src: preview.src,
          sectionRef: preview.ref,
          isSharing,
          onShare: share
        }
      : null;

  return { actions, stage };
}

// Pays, personnalités, partis côte à côte, puis valeurs (chacun + intersection du groupe).
export function buildDetail(
  { results, common }: Loaded,
  { profiles }: CompareProfiles,
  names: Names,
  people: PersonResult[]
): { nearby: ReactNode; nav: NavSection[] } {
  const nearbyPeople: NearbyPeople = { profiles, results };
  const showParties = PARTIES_ENABLED && results.some((result) => (result.topPartyMatches?.length ?? 0) > 0);
  const hasValues = results.some((result) => (result.politicalValues?.length ?? 0) > 0);

  const shared = (results[0].politicalValues ?? []).filter((value) =>
    results.every((result) =>
      (result.politicalValues ?? []).some(
        (other) => other.categoryId === value.categoryId && other.valueId === value.valueId
      )
    )
  );
  const sharedReligion = people.every((person) => person.religion === people[0].religion)
    ? people[0].religion
    : null;

  const nearby = (
    <>
      <CountriesPair id="cmp-paises" title={t.comparePageCountriesTitle} people={nearbyPeople} />
      <PersonalitiesPair id="cmp-personalidades" title={t.peoplePersonalitiesTitle} people={nearbyPeople} />
      {showParties && <PartiesPair id="cmp-partidos" title={t.comparePagePartiesTitle} people={nearbyPeople} />}
      <ComparePeopleValues
        id="cmp-valores"
        title={t.peopleValuesTitle}
        people={names.map((name, index) => ({
          name,
          result: results[index],
          religion: people[index].religion
        }))}
      />
      <CompareSharedValues
        id="cmp-valores-comuns"
        title={t.peopleSharedValuesTitle}
        values={shared}
        category={common.category}
        religion={sharedReligion}
      />
    </>
  );

  const nav: NavSection[] = [
    { id: 'cmp-paises', label: () => t.comparePageNavCountries },
    { id: 'cmp-personalidades', label: () => t.peopleNavPersonalities },
    ...(showParties ? [{ id: 'cmp-partidos', label: () => t.comparePageNavParties }] : []),
    ...(hasValues ? [{ id: 'cmp-valores', label: () => t.peopleNavValues }] : []),
    ...(shared.length > 0 ? [{ id: 'cmp-valores-comuns', label: () => t.peopleNavSharedValues }] : [])
  ];
  return { nearby, nav };
}
