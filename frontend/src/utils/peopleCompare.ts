import { parseReligion, parseReligionList, type Religion } from './religion';
import { publicPath } from './publicPath';
import { parseShortResult } from './shortLinks';

// Comparaison entre 2 à 4 personnes :
// /compare/people?an=Vous&a=65,32,...&bn=Julia&b=40,51,...&cn=Paul&c=...
// (a/b/c/d = % du pôle gauche des 13 axes, ordre RESULT_URL_KEYS ; ra/rb/… = religion, optionnel).
/** Route interne (sans le préfixe GitHub Pages), à comparer avec appPathname(). */
export const PEOPLE_COMPARE_ROUTE = '/compare/people';
/** Lien public (avec le préfixe de déploiement), pour les href et l'historique. */
export const PEOPLE_COMPARE_PATH = publicPath(PEOPLE_COMPARE_ROUTE);
export const MIN_PEOPLE = 2;
export const MAX_PEOPLE = 4;
/** Slots URL : a = vous, b/c/d = les autres. */
export const PEOPLE_SLOTS = ['a', 'b', 'c', 'd'] as const;

// URL de resultado compartilhável: /results?est=65&rep=32.5&... (uma chave por eixo, valor = % do polo
// esquerdo, na mesma ordem de axes.json e dos ids de HOME_AXES).
export const RESULT_URL_KEYS = ['est', 'rep', 'pod', 'imi', 'dip', 'int', 'eco', 'con', 'com', 'rel', 'mor', 'tec', 'eur'] as const;

/** Nombre d'axes avant l'ajout de l'axe Europe : les liens de cette époque restent lisibles. */
export const LEGACY_AXIS_COUNT = 12;

/** Complète un vecteur à 12 valeurs (ancien lien) avec l'axe Europe au centre ; null si la taille ne colle pas. */
export function withLegacyAxes(values: number[]): number[] | null {
  if (values.length === RESULT_URL_KEYS.length) return values;
  if (values.length === LEGACY_AXIS_COUNT) return [...values, ...Array(RESULT_URL_KEYS.length - LEGACY_AXIS_COUNT).fill(50)];
  return null;
}

/** 13 axes × 3 chiffres (dixièmes de % : 36.3 → 363). Les anciens codes à 36 chiffres restent acceptés. */
export const RESULT_CODE_LENGTH = RESULT_URL_KEYS.length * 3;

export const MAX_NAME_LENGTH = 40;

// Dois perfis ficam em lados opostos de um eixo quando cada um passa do centro (50%) por pelo menos esta folga,
// cada um para um polo. Ficar perto do centro mas já do outro lado conta: o ponto na trilha cruza a linha do meio.
export const OPPOSITE_SIDE_MARGIN = 2;

export interface PersonResult {
  values: number[];
  /** A religião (a primeira, quando há várias): usada nos ícones e nos valores. */
  religion: Religion | null;
  /** Todas as religiões, separadas por vírgula ("catholic,protestant"), quando o perfil tem mais de uma; o filtro usa todas. */
  religionFilter?: string | null;
}

/** O que vai para a API como preferência religiosa: todas as religiões da pessoa, ou a única. */
export function religionPreference(person: PersonResult): string | null {
  return person.religionFilter ?? person.religion;
}

function personReligion(raw: string | null): Pick<PersonResult, 'religion' | 'religionFilter'> {
  const list = parseReligionList(raw);
  return list.length > 1 ? { religion: list[0], religionFilter: list.join(',') } : { religion: list[0] ?? null };
}

export type ResultLinkProblem = { kind: 'empty' } | { kind: 'missing'; keys: string[] } | { kind: 'invalid'; keys: string[] };

export type ResultLinkParse = ({ ok: true } & PersonResult) | { ok: false; problem: ResultLinkProblem };

/**
 * Code compact des 12 scores : chaque % (1 décimale) → 3 chiffres (36.3 → 363, 25 → 250).
 * 100 % est encodé 999 (99.9) pour rester sur 3 chiffres.
 */
export function encodeResultCode(values: number[]): string {
  if (values.length !== RESULT_URL_KEYS.length) return '';
  return values
    .map((value) => {
      const tenths = Math.round(Math.min(100, Math.max(0, value)) * 10);
      return String(Math.min(999, tenths)).padStart(3, '0');
    })
    .join('');
}

/** Décode un code 36 chiffres (espaces / tirets ignorés). Null si invalide. */
export function parseResultCode(raw: string): number[] | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== RESULT_CODE_LENGTH && digits.length !== LEGACY_AXIS_COUNT * 3) return null;
  const values: number[] = [];
  for (let i = 0; i < digits.length / 3; i += 1) {
    const tenths = Number(digits.slice(i * 3, i * 3 + 3));
    if (!Number.isFinite(tenths) || tenths < 0 || tenths > 999) return null;
    values.push(tenths / 10);
  }
  return withLegacyAxes(values);
}

/**
 * Lê o link de resultado de qualquer jeito que a pessoa o cole: URL completa, só o caminho
 * (/results?est=...), só a query (?est=... ou est=...), com #âncora, com &amp; ou com espaços em volta.
 * Aceita aussi le code compact 36 chiffres (ex. 363758605788…).
 * Só importa o que vem depois do "?": domínio, caminho e idioma são ignorados e a ordem das chaves
 * não conta. Chaves desconhecidas passam; faltar um eixo ou trazer valor fora de 0 a 100 é erro.
 */
export function parseResultLink(raw: string): ResultLinkParse {
  const text = raw.trim().replace(/&amp;/gi, '&').replace(/#.*$/, '');
  if (!text) return { ok: false, problem: { kind: 'empty' } };

  // Code numérique seul (pas une query/URL avec =).
  if (!text.includes('=') && !text.includes('?')) {
    const coded = parseResultCode(text);
    if (coded) return { ok: true, values: coded, religion: null };
  }

  const query = text.includes('?') ? text.slice(text.indexOf('?') + 1) : text;
  const params = new URLSearchParams(query);
  const byKey = new Map<string, string>();
  params.forEach((value, key) => byKey.set(key.trim().toLowerCase(), value.trim()));

  // Ancien lien sans l'axe Europe : on le place au centre.
  const legacyKeys = RESULT_URL_KEYS.slice(LEGACY_AXIS_COUNT);
  if (RESULT_URL_KEYS.slice(0, LEGACY_AXIS_COUNT).every((key) => byKey.get(key))) {
    legacyKeys.forEach((key) => {
      if (!byKey.get(key)) byKey.set(key, '50');
    });
  }
  const missing = RESULT_URL_KEYS.filter((key) => !byKey.get(key));
  // Link curto do QR do cartão (/r?v=70-80-…&r=c): os 12 valores num só parâmetro.
  if (missing.length === RESULT_URL_KEYS.length && byKey.has('v')) {
    const short = parseShortResult(query);
    if (short) return { ok: true, ...short };
    return { ok: false, problem: { kind: 'invalid', keys: ['v'] } };
  }
  // ?code=3637… ou code=3637… dans une query.
  if (missing.length === RESULT_URL_KEYS.length && byKey.has('code')) {
    const coded = parseResultCode(byKey.get('code') ?? '');
    if (coded) return { ok: true, values: coded, religion: parseReligion(byKey.get('religion')) };
    return { ok: false, problem: { kind: 'invalid', keys: ['code'] } };
  }
  if (missing.length > 0) return { ok: false, problem: { kind: 'missing', keys: missing } };

  const values = RESULT_URL_KEYS.map((key) => Number((byKey.get(key) ?? '').replace(',', '.')));
  const invalid = RESULT_URL_KEYS.filter((_, index) => !Number.isFinite(values[index]) || values[index] < 0 || values[index] > 100);
  if (invalid.length > 0) return { ok: false, problem: { kind: 'invalid', keys: invalid } };

  return { ok: true, values, religion: parseReligion(byKey.get('religion')) };
}

export interface PeopleCompareLink {
  names: string[];
  people: PersonResult[];
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

function parseVector(raw: string | null): number[] | null {
  const values = withLegacyAxes((raw ?? '').split(',').map((part) => Number(part)));
  if (!values) return null;
  return values.every((value) => Number.isFinite(value) && value >= 0 && value <= 100) ? values : null;
}

export function cleanName(raw: string | null | undefined, fallback: string): string {
  return (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LENGTH) || fallback;
}

/** "E" para "Enzo"; "EX" para "Enzo Xavier" (e para mais de duas palavras, só as duas primeiras). */
export function personInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return words.map((word) => Array.from(word)[0]).join('').toUpperCase() || '?';
}

/** Primeiro nome, para as etiquetas pequenas ("Enzo" para "Enzo Xavier Santos"). */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function peopleCompareUrl({ names, people }: PeopleCompareLink): string {
  const count = Math.min(names.length, people.length, MAX_PEOPLE);
  if (count < MIN_PEOPLE) return PEOPLE_COMPARE_PATH;
  const params = new URLSearchParams();
  for (let i = 0; i < count; i += 1) {
    const slot = PEOPLE_SLOTS[i];
    params.set(`${slot}n`, names[i]);
    params.set(slot, people[i].values.map(round1).join(','));
    const religion = religionPreference(people[i]);
    if (religion) params.set(`r${slot}`, religion);
  }
  return `${PEOPLE_COMPARE_PATH}?${params.toString()}`;
}

/**
 * Null si moins de 2 vecteurs complets. Accepte 2–4 personnes (a/b obligatoires, c/d optionnels).
 * `fallbackNames[0]` = vous ; les suivants = « quelqu’un d’autre » si le nom manque.
 */
export function parsePeopleCompareUrl(search: string, fallbackNames: string[]): PeopleCompareLink | null {
  const params = new URLSearchParams(search);
  const names: string[] = [];
  const people: PersonResult[] = [];
  for (let i = 0; i < MAX_PEOPLE; i += 1) {
    const slot = PEOPLE_SLOTS[i];
    const values = parseVector(params.get(slot));
    if (!values) break;
    const fallback = fallbackNames[Math.min(i, fallbackNames.length - 1)] ?? fallbackNames[0] ?? '';
    names.push(cleanName(params.get(`${slot}n`), fallback));
    people.push({ values, ...personReligion(params.get(`r${slot}`)) });
  }
  if (people.length < MIN_PEOPLE) return null;
  return { names, people };
}

// Compatibilidade entre dois vetores: mesma fórmula do backend (ProfileMatchScorer.compatibility), para
// "você × outra pessoa" bater com o resto do site sem precisar de um endpoint novo.
const CENTER = 50;
const AXIS_SPREAD = 50;
const AXIS_WEIGHT = 0.42;
const DIRECTION_WEIGHT = 0.33;
const MAGNITUDE_WEIGHT = 0.18;
const OUTLIER_WEIGHT = 0.07;
const OPPOSITE_SIDE_MAX_PENALTY = 0.45;
const OPPOSITE_SIDE_SPREAD = 25;
const OUTLIER_FULL_SPREAD = 100;
const OUTLIER_EXPONENT = 2.5;
const DIRECTION_AUGMENT_RADIUS = 8;

export function pairCompatibility(first: number[], second: number[]): number {
  const size = Math.min(first.length, second.length);
  let axisTotal = 0;
  let dot = 0;
  let firstNorm = 0;
  let secondNorm = 0;
  let firstIntensity = 0;
  let secondIntensity = 0;
  let maxDiff = 0;
  for (let i = 0; i < size; i += 1) {
    const a = first[i];
    const b = second[i];
    const diff = Math.abs(a - b);
    let similarity = Math.max(0, 1 - (diff / AXIS_SPREAD) ** 2);
    if ((a - CENTER) * (b - CENTER) < 0) {
      similarity *=
        1 -
        OPPOSITE_SIDE_MAX_PENALTY *
          Math.tanh(Math.abs(a - CENTER) / OPPOSITE_SIDE_SPREAD) *
          Math.tanh(Math.abs(b - CENTER) / OPPOSITE_SIDE_SPREAD);
    }
    axisTotal += similarity;
    dot += (a - CENTER) * (b - CENTER);
    firstNorm += (a - CENTER) ** 2;
    secondNorm += (b - CENTER) ** 2;
    firstIntensity += Math.abs(a - CENTER);
    secondIntensity += Math.abs(b - CENTER);
    maxDiff = Math.max(maxDiff, diff);
  }
  const augment = size * DIRECTION_AUGMENT_RADIUS * DIRECTION_AUGMENT_RADIUS;
  const cosine = (dot + augment) / Math.sqrt((firstNorm + augment) * (secondNorm + augment));
  const axisSimilarity = (100 * axisTotal) / size;
  const directionSimilarity = CENTER + CENTER * cosine;
  const magnitudeSimilarity = 100 - 2 * Math.abs(firstIntensity / size - secondIntensity / size);
  const outlierSimilarity = 100 * Math.max(0, 1 - (maxDiff / OUTLIER_FULL_SPREAD) ** OUTLIER_EXPONENT);
  const score =
    AXIS_WEIGHT * axisSimilarity +
    DIRECTION_WEIGHT * directionSimilarity +
    MAGNITUDE_WEIGHT * magnitudeSimilarity +
    OUTLIER_WEIGHT * outlierSimilarity;
  return round1(Math.max(0, Math.min(100, score)));
}

/** Vecteur moyen de N personnes (idéologie « en commun »). */
export function midpointAll(vectors: number[][]): number[] {
  if (vectors.length === 0) return [];
  const size = vectors[0].length;
  return Array.from({ length: size }, (_, index) =>
    round1(vectors.reduce((sum, vector) => sum + vector[index], 0) / vectors.length)
  );
}

/** Vetor médio das duas pessoas, para achar a ideologia que têm em comum. */
export function midpoint(first: number[], second: number[]): number[] {
  return midpointAll([first, second]);
}

/** Tous les couples (i, j) avec i < j. */
export function peoplePairIndexes(count: number): Array<[number, number]> {
  const pairs: Array<[number, number]> = [];
  for (let first = 0; first < count; first += 1) {
    for (let second = first + 1; second < count; second += 1) {
      pairs.push([first, second]);
    }
  }
  return pairs;
}
