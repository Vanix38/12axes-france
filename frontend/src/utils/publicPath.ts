/** Préfixe Vite (ex. `/12axes-france` sur GitHub Pages), vide à la racine du domaine. */
export function publicPathPrefix(): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  return base === '/' || base === '' ? '' : base;
}

/** Chemin absolu côté navigateur, avec le préfixe de déploiement si besoin. */
export function publicPath(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${publicPathPrefix()}${normalized}`;
}
