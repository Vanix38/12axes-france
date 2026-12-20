import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../i18n', () => ({ apiLang: () => 'fr', t: { errHttp: (status: number) => `Erreur HTTP ${status}` } }));

import { ApiError, apiErrorMessage, request, RETRY_DELAYS_MS } from './quizApi';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

async function settle<T>(promise: Promise<T>): Promise<T> {
  // Fait défiler toutes les attentes entre deux essais.
  for (let i = 0; i <= RETRY_DELAYS_MS.length; i += 1) {
    await vi.runAllTimersAsync();
  }
  return promise;
}

describe('request', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('réessaie un GET pendant que le backend se réveille (coupure puis 503)', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response('waking up', { status: 503 }))
      .mockResolvedValueOnce(jsonResponse(200, { ok: true }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(settle(request('/api/quiz'))).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('abandonne après le dernier essai', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    const pending = request('/api/quiz');
    const assertion = expect(pending).rejects.toBeInstanceOf(TypeError);
    await settle(pending.catch(() => undefined));
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(RETRY_DELAYS_MS.length + 1);
  });

  it('ne réessaie pas une erreur du backend (400, 404, 429)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(404, { message: 'Profil introuvable' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(request('/api/compare')).rejects.toMatchObject({ status: 404, message: 'Profil introuvable' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('ne réessaie pas un POST sauf si on le déclare sans effet de bord', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    await expect(request('/api/checkout', { method: 'POST', body: '{}' })).rejects.toBeInstanceOf(TypeError);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.useFakeTimers();
    fetchMock.mockReset();
    fetchMock.mockRejectedValueOnce(new TypeError('Load failed')).mockResolvedValueOnce(jsonResponse(200, { id: 1 }));
    await expect(settle(request('/api/results', { method: 'POST', body: '{}' }, true))).resolves.toEqual({ id: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('apiErrorMessage', () => {
  it('garde le message du backend et remplace les messages réseau du navigateur', () => {
    expect(apiErrorMessage(new ApiError('Trop de requêtes', 429), 'fallback')).toBe('Trop de requêtes');
    expect(apiErrorMessage(new TypeError('Load failed'), 'fallback')).toBe('fallback');
    expect(apiErrorMessage(new TypeError('NetworkError when attempting to fetch resource.'), 'fallback')).toBe('fallback');
  });
});
