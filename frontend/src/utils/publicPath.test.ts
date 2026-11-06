import { afterEach, describe, expect, it, vi } from 'vitest';
import { publicPath, publicPathPrefix } from './publicPath';

describe('publicPath', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reste à la racine sans BASE_URL de projet', () => {
    vi.stubEnv('BASE_URL', '/');
    expect(publicPathPrefix()).toBe('');
    expect(publicPath('/tree-data/fr-ideologies.json')).toBe('/tree-data/fr-ideologies.json');
  });

  it('préfixe GitHub Pages une seule fois', () => {
    vi.stubEnv('BASE_URL', '/12axes-france/');
    expect(publicPathPrefix()).toBe('/12axes-france');
    expect(publicPath('/tree-data/fr-ideologies.json')).toBe('/12axes-france/tree-data/fr-ideologies.json');
    expect(publicPath('/12axes-france/tree-data/fr-ideologies.json')).toBe(
      '/12axes-france/tree-data/fr-ideologies.json'
    );
  });

  it('préfixe aussi /results avec query (lien « voir les résultats »)', () => {
    vi.stubEnv('BASE_URL', '/12axes-france/');
    expect(publicPath('/results?est=65&rep=32')).toBe('/12axes-france/results?est=65&rep=32');
    expect(publicPath('/12axes-france/results?est=65')).toBe('/12axes-france/results?est=65');
  });
});
