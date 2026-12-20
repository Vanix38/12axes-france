import type { Lang } from '../i18n';
import { parseReligion, type Religion } from './religion';
import { withLegacyAxes } from './peopleCompare';

/**
 * Adresse publique du site français (GitHub Pages, préfixe /12axes-france compris) : le QR de la carte pointe
 * vers elle, pas vers l'adresse d'où la personne a généré l'image. Avant, c'était le site brésilien 12axes.vercel.app.
 */
export const PUBLIC_ORIGIN = 'https://vanix38.github.io/12axes-france';
/** Même adresse, sans https:// : pour les textes et pieds de page. */
export const PUBLIC_SITE_LABEL = PUBLIC_ORIGIN.replace(/^https?:\/\//, '');

/** Caminho do link curto de resultado: /r?v=70-80-20-… (os 13 eixos, % do polo esquerdo, separados por traço). */
export const SHORT_RESULT_PATH = '/r';

/** Religião em uma letra no link curto (o QR code fica menor). Ortodoxo é "o" e "outra religião" é "x". */
const RELIGION_CODES: Record<Religion, string> = {
  catholic: 'c',
  protestant: 'p',
  orthodox: 'o',
  judaism: 'j',
  islam: 'i',
  buddhism: 'b',
  hinduism: 'h',
  other: 'x'
};

/** Aceita o código de uma letra ("c") e o nome inteiro ("catholic"), dos links já espalhados. */
function parseReligionCode(raw: string | null): Religion | null {
  const value = (raw ?? '').trim().toLowerCase();
  const byCode = (Object.keys(RELIGION_CODES) as Religion[]).find((religion) => RELIGION_CODES[religion] === value);
  return byCode ?? parseReligion(value);
}

/** "88.8" ou "70" (sem o ".0"): o menor texto que volta ao mesmo número com uma casa decimal. */
function compact(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function shortResultQuery(values: number[], religion: Religion | null): string {
  const parts = [`v=${values.map(compact).join('-')}`];
  if (religion) parts.push(`r=${RELIGION_CODES[religion]}`);
  return parts.join('&');
}

/** Link curto de um resultado, para o QR code do cartão de compartilhamento. */
export function shortResultUrl(values: number[], religion: Religion | null, origin = PUBLIC_ORIGIN): string {
  return `${origin}${SHORT_RESULT_PATH}?${shortResultQuery(values, religion)}`;
}

/** Lê /r?v=…&r=…: null quando não traz os 12 valores válidos (0 a 100). */
export function parseShortResult(search: string): { values: number[]; religion: Religion | null } | null {
  const params = new URLSearchParams(search);
  const raw = params.get('v');
  if (!raw) return null;
  const values = withLegacyAxes(raw.split(/[-,]/).map((part) => Number(part)));
  if (!values || values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) return null;
  return { values, religion: parseReligionCode(params.get('r') ?? params.get('religion')) };
}

/**
 * Link da comparação entre duas pessoas para o QR code: igual ao /compare/people de sempre, mas com as vírgulas
 * dos vetores sem codificar (cada "%2C" a menos deixa o QR menor) e os valores arredondados para inteiros.
 */
export function compactCompareUrl(
  names: [string, string],
  values: [number[], number[]],
  religions: [string | null, string | null],
  origin = PUBLIC_ORIGIN
): string {
  // Inteiros: meio ponto a menos de precisão no QR, em troca de um link bem mais curto (e um QR mais fácil de ler).
  const list = (items: number[]): string => items.map((value) => String(Math.round(value))).join(',');
  const parts = [
    `an=${encodeURIComponent(names[0])}`,
    `a=${list(values[0])}`,
    ...(religions[0] ? [`ra=${religions[0]}`] : []),
    `bn=${encodeURIComponent(names[1])}`,
    `b=${list(values[1])}`,
    ...(religions[1] ? [`rb=${religions[1]}`] : [])
  ];
  return `${origin}/compare/people?${parts.join('&')}`;
}
