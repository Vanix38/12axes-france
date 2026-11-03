/** Pathname sans suffixe .html, normalisé pour le routage client (GitHub Pages sous /repo/). */
export function appPathname(): string {
  if (typeof window === 'undefined') {
    return '/';
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  let path = window.location.pathname.replace(/\.html$/, '');
  if (base && base !== '/' && path.startsWith(base)) {
    path = path.slice(base.length) || '/';
  }
  path = path.replace(/\/+$/, '') || '/';
  return path;
}
