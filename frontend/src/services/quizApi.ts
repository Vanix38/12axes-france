import { apiLang, t } from '../i18n';
import type {
  CompareDetail,
  CompareItem,
  CompareProfiles,
  CompareType,
  QuizPayload,
  QuizResult,
  QuizVariant,
  SubmittedAnswer
} from '../types/quiz';
import { serializeCompareItems, type CompareRef } from '../utils/compareUrl';

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

/** Erro HTTP do backend; o status deixa a tela distinguir, por exemplo, um perfil inexistente (404). */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Le backend tourne sur l'offre gratuite de Render : après ~15 min sans visite il s'endort, et le réveil prend
// jusqu'à une minute. Pendant ce temps (et pendant un redéploiement), Render répond 502/503/504 ou coupe la
// connexion ; le navigateur, faute d'en-têtes CORS sur ces réponses, n'y voit qu'un « Failed to fetch ». Avec un
// seul essai, le quiz échouait et l'écran retombait sur l'accueil. On réessaie donc pendant ~45 s au total.
export const RETRY_DELAYS_MS = [1500, 3000, 5000, 8000, 12000, 15000];
const RETRYABLE_STATUS = new Set([502, 503, 504]);

function isSafeToRetry(options?: RequestInit): boolean {
  return !options?.method || options.method.toUpperCase() === 'GET';
}

/**
 * `safeToRetry` : vrai par défaut pour les GET. Un POST sans effet de bord (calcul du résultat) peut le passer
 * explicitement ; un paiement, jamais.
 */
export async function request<T>(path: string, options?: RequestInit, safeToRetry = isSafeToRetry(options)): Promise<T> {
  // Content-Type só quando há corpo: num GET ele transforma a chamada entre origens em uma
  // requisição "não simples", e o navegador gasta uma ida e volta extra (preflight OPTIONS).
  const headers = options?.body ? { 'Content-Type': 'application/json', ...options.headers } : options?.headers;
  const delays = safeToRetry ? RETRY_DELAYS_MS : [];

  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await fetch(`${API_URL}${path}`, { ...options, headers });

      if (!response.ok) {
        const message = await response.text();
        throw new ApiError(formatApiError(message, response.status), response.status);
      }

      return (await response.json()) as T;
    } catch (err) {
      const transient = err instanceof TypeError || (err instanceof ApiError && RETRYABLE_STATUS.has(err.status));
      if (!transient || attempt >= delays.length) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }
}

/**
 * Message à montrer pour une erreur d'appel : celui du backend quand il en renvoie un, sinon `fallback`.
 * Une coupure réseau est un TypeError dont le texte dépend du navigateur (« Failed to fetch », « Load failed »,
 * « NetworkError when attempting to fetch resource. ») et ne dit rien à la personne.
 */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError && err.message) return err.message;
  return fallback;
}

/** Réveille le backend dès l'arrivée sur le site, pour qu'il soit prêt quand la personne lance le quiz. */
export function wakeBackend(): void {
  if (typeof fetch !== 'function') return;
  fetch(`${API_URL}/api/health`).catch(() => {
    // Rien à faire : c'est seulement un réveil, la vraie requête réessaiera.
  });
}

function formatApiError(message: string, status: number): string {
  if (!message) {
    return t.errHttp(status);
  }

  try {
    const payload = JSON.parse(message) as { error?: unknown; message?: unknown };
    if (typeof payload.message === 'string' && payload.message.trim()) {
      return payload.message;
    }
    if (typeof payload.error === 'string' && payload.error.trim()) {
      return payload.error;
    }
  } catch {
    // The backend may return plain text for non-Spring errors.
  }

  return message;
}

export function fetchQuiz(variant: QuizVariant = 'short'): Promise<QuizPayload> {
  return request<QuizPayload>(`/api/quiz?variant=${variant}&lang=${apiLang()}`);
}

export function submitResults(
  variant: QuizVariant,
  answers: SubmittedAnswer[],
  archetype: Record<string, string> = {},
  religion: string | null = null
): Promise<QuizResult> {
  const religionParam = religion ? `&religion=${encodeURIComponent(religion)}` : '';
  return request<QuizResult>(`/api/results?lang=${apiLang()}${religionParam}`, {
    method: 'POST',
    body: JSON.stringify({ variant, answers, archetype })
  }, true);
}

// O endpoint é cacheado pelo navegador por uma hora; `rv` acompanha o formato da resposta para quem já abriu
// o mesmo link não ficar com uma versão antiga (sem os valores políticos, por exemplo). 3: saiu a lista de áreas de atuação,
// que agora é do Relatório completo.
const SHARED_RESULT_VERSION = 3;

export function fetchSharedResult(leftPercents: number[], religion: string | null = null): Promise<QuizResult> {
  const religionParam = religion ? `&religion=${encodeURIComponent(religion)}` : '';
  return request<QuizResult>(`/api/results/by-axes?v=${leftPercents.join(',')}&lang=${apiLang()}${religionParam}&rv=${SHARED_RESULT_VERSION}`);
}


// A busca de perfis acha qualquer um do catálogo: o filtro de religião dos rankings não vale aqui, porque quem digita o nome
// de um perfil (Distributismo, que é só para cristãos nos rankings) quer encontrá-lo. `rv` troca a URL em cache de uma hora.
const COMPARE_CATALOG_VERSION = 2;

export function fetchCompareCatalog(_religion: string | null = null): Promise<CompareItem[]> {
  return request<CompareItem[]>(`/api/compare/catalog?lang=${apiLang()}&rv=${COMPARE_CATALOG_VERSION}`);
}

// `rv` acompanha o formato da resposta: o endpoint é cacheado por uma hora e, sem isso, quem já abriu uma
// comparação ficaria com a resposta antiga (sem `religions`).
const COMPARE_DETAIL_VERSION = 2;

export function fetchCompare(type: CompareType, id: string, leftPercents: number[]): Promise<CompareDetail> {
  const values = leftPercents.map((value) => Math.round(value * 10) / 10).join(',');
  return request<CompareDetail>(
    `/api/compare?type=${type}&id=${encodeURIComponent(id)}&v=${values}&lang=${apiLang()}&rv=${COMPARE_DETAIL_VERSION}`
  );
}

// `v` acompanha o formato da resposta: o endpoint é cacheado por uma hora e, sem isso, quem já abriu uma
// comparação ficaria com a resposta antiga (sem as ideologias, países e partidos mais próximos).
const COMPARE_PROFILES_VERSION = 2;

export function fetchCompareProfiles(refs: CompareRef[]): Promise<CompareProfiles> {
  return request<CompareProfiles>(
    `/api/compare/profiles?items=${serializeCompareItems(refs)}&lang=${apiLang()}&v=${COMPARE_PROFILES_VERSION}`
  );
}
