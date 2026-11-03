// Tudo o que as páginas geradas pedem além do HTML sai da CDN (o Cloudflare Pages, mesma origem que serve /assets):
// na Vercel todo pedido e todo byte entregue são cobrados, e o HTML só precisa dela porque o endereço do site é o dela.
// VITE_ASSETS_CDN vazio (build local / GitHub Pages): chemins locaux, avec VITE_BASE_PATH si besoin.
const CDN = (process.env.VITE_ASSETS_CDN ?? '').trim().replace(/\/+$/, '');
const SITE = (process.env.PUBLIC_SITE_URL || 'https://12axes.vercel.app').replace(/\/+$/, '');
const PATH_PREFIX = (() => {
  const raw = (process.env.VITE_BASE_PATH || '/').trim();
  if (!raw || raw === '/') return '';
  return raw.replace(/\/+$/, '');
})();
const prefixed = (path) => `${PATH_PREFIX}${path}`;
const escapeRe = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Pastas de public/ que moram na CDN, mais o logo usado nas metatags de compartilhamento.
const ASSET_DIRS = 'personalities/portraits|countries/flags|parties/logos|share-examples|candidates';

// <link> dos ícones. Cada visita pede de 3 a 4 deles.
export function iconLinks() {
  const icon = (file) => (CDN ? `${CDN}${file}` : prefixed(file));
  return `<link rel="icon" type="image/x-icon" href="${icon('/favicon.ico')}" sizes="any" />
    <link rel="icon" type="image/png" sizes="32x32" href="${icon('/favicon-32x32.png')}" />
    <link rel="apple-touch-icon" sizes="180x180" href="${icon('/apple-touch-icon.png')}" />`;
}

// Se uma imagem da CDN falhar (ou ainda não existir lá, num deploy que a Vercel termina antes), tenta uma vez a cópia
// do próprio site. Um único ouvinte em captura cobre todas as <img>, inclusive as preguiçosas. Na primeira falha ele
// segura o evento (stopPropagation) para que os handlers da página, que removem a imagem quebrada e mostram as iniciais,
// só rodem se a cópia local também falhar.
const IMAGE_FALLBACK = `document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&!t.getAttribute('data-f')){var s=t.getAttribute('src')||'';if(s.indexOf(${JSON.stringify(CDN)})===0){t.setAttribute('data-f','1');e.stopPropagation();t.src=${JSON.stringify(PATH_PREFIX)}+s.slice(${CDN.length})}}},true)`;

/**
 * Só o logo das metatags de compartilhamento. Para as homes do app (SPA), que já tratam falha de imagem no próprio React
 * e não podem receber o ouvinte global de cdnifyHtml (ele seguraria o evento antes do onError do React).
 */
export function cdnifyShareImage(html) {
  if (!CDN) return html;
  return html.replaceAll(`${SITE}/logo.png`, `${CDN}/logo.png`);
}

/**
 * Sous GitHub Pages (/repo/), les chemins absolus /personalities/… doivent porter le préfixe,
 * sinon le navigateur demande owner.github.io/personalities (404).
 */
function withBasePath(html) {
  if (!PATH_PREFIX) return html;
  return html.replace(
    new RegExp(`(["'])(?!${escapeRe(PATH_PREFIX)})/((?:${ASSET_DIRS})/[^"'\\s]+)`, 'g'),
    `$1${PATH_PREFIX}/$2`
  );
}

/** Reescreve o HTML de uma página gerada para buscar imagens, CSS e imagens de compartilhamento na CDN. */
export function cdnifyHtml(html) {
  const localized = withBasePath(html);
  if (!CDN) return localized;
  return localized
    // Imagens de public/ (déjà préfixées ou non) → CDN.
    .replace(new RegExp(`(["'])(?:${escapeRe(PATH_PREFIX)})?/((?:${ASSET_DIRS})/[^"'\\s]+)`, 'g'), `$1${CDN}/$2`)
    // og:image, twitter:image e "image" do JSON-LD, que levam o endereço completo do site.
    .replace(new RegExp(`${escapeRe(SITE)}/((?:logo\\.png|(?:${ASSET_DIRS})/[^"'\\s<\\\\]+))`, 'g'), `${CDN}/$1`)
    // CSS des pages catalogue (avec ou sans préfixe GitHub Pages).
    .replace(
      new RegExp(`<link rel="stylesheet" href="(?:${escapeRe(PATH_PREFIX)})?/([A-Za-z0-9_-]+\\.css)"`, 'g'),
      (_match, file) =>
        `<link rel="stylesheet" href="${CDN}/${file}" onerror="this.onerror=null;this.href='${prefixed(`/${file}`)}'"`
    )
    .replace('</head>', `<script>${IMAGE_FALLBACK}</script></head>`);
}
