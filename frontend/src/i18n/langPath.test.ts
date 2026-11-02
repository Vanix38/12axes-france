import { describe, expect, it } from 'vitest';
import { apiLang, catalogPathPrefix, homePath, paymentLang } from './index';

describe('chemins FR uniquement', () => {
  it('le français vit à la racine, sans préfixe', () => {
    expect(catalogPathPrefix('fr')).toBe('');
    expect(homePath('fr')).toBe('/');
  });

  it('API en français, paiement international', () => {
    expect(apiLang('fr')).toBe('fr');
    expect(paymentLang('fr')).toBe('en');
  });
});
