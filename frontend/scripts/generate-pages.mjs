// Gera páginas estáticas de SEO (ideologias, países, personalidades) só em francês
// a partir dos JSONs do backend. Roda após o `vite build` e escreve direto em dist/.
// Fonte estrutural: backend/src/main/resources/data. Textos FR vêm dos
// overlays em data/i18n/fr/*.json (chaveados por id).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ideologiesIndexPage, IDEOLOGIES_CSS } from './ideologies-index.mjs';
import { SITE_HEADER_CSS } from './site-header.mjs';
import { writeTreeData } from './tree-data.mjs';
import { personalitiesIndexPage, PERSONALITIES_CSS } from './personalities-index.mjs';
import { personalityPage, PROFILE_CSS } from './personality-page.mjs';
import { ideologyPage } from './ideology-page.mjs';
import { countryPage, COUNTRY_PAGE_CSS } from './country-page.mjs';
import { countriesIndexPage, COUNTRIES_CSS } from './countries-index.mjs';
import { booksIndexPage, BOOKS_CSS } from './books-index.mjs';
import { partiesIndexPage, PARTIES_CSS } from './parties-index.mjs';
import { partyPage, PARTY_PAGE_CSS } from './party-page.mjs';
import { policyPages, POLICY_CSS } from './policy-pages.mjs';
import { cdnifyHtml, cdnifyShareImage } from './cdn.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DATA_DIR = resolve(ROOT, '../backend/src/main/resources/data');
const CATALOGUE_ONLY = process.argv.includes('--catalogue-only');
const DIST = join(ROOT, CATALOGUE_ONLY ? 'node_modules/.cache/catalogue-pages' : 'dist');
const SITE = (process.env.PUBLIC_SITE_URL || 'https://12axes.vercel.app').replace(/\/+$/, '');
// Dev catalogue cache (--catalogue-only) sert les URLs à la racine du serveur Vite, pas sous VITE_BASE_PATH.
const PATH_PREFIX = (() => {
  if (CATALOGUE_ONLY) return '';
  const raw = (process.env.VITE_BASE_PATH || '/').trim();
  if (!raw || raw === '/') return '';
  return raw.replace(/\/+$/, '');
})();
const GOOGLE_ANALYTICS_SNIPPET = `<!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-JF63DF6BNM"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-JF63DF6BNM');
    </script>`;

const readJson = (path) => JSON.parse(readFileSync(join(DATA_DIR, path), 'utf8'));

const baseAxes = readJson('axes.json');
const baseIdeologies = readJson('ideologies.json');
const baseCountries = readJson('countries.json');
const basePersonalities = readJson('personalities.json');
const baseParties = readJson('parties.json');
const baseBooks = readJson('books.json');
const ideologyProfiles = new Map(readJson('ideology-profiles.json').map((p) => [p.ideologyId, p.vector]));
const countryProfiles = new Map(readJson('countries-profiles.json').map((p) => [p.countryId, p.vector]));
const personalityProfiles = new Map(readJson('personality-profiles.json').map((p) => [p.personalityId, p.vector]));
const partyProfiles = new Map(readJson('parties-profiles.json').map((p) => [p.partyId, p.vector]));

function overlay(base, locale, file) {
  const path = join(DATA_DIR, 'i18n', locale, file);
  if (!existsSync(path)) {
    console.warn(`[i18n] overlay ausente: ${locale}/${file} — usando PT`);
    return base;
  }
  const byId = new Map(JSON.parse(readFileSync(path, 'utf8')).map((item) => [item.id, item]));
  return base.map((item) => {
    const tr = byId.get(item.id);
    if (!tr) console.warn(`[i18n] sem tradução ${locale}: ${file} → ${item.id} (fallback PT)`);
    return tr ? { ...item, ...tr } : item;
  });
}

const STR = {
  fr: {
    htmlLang: 'fr',
    ogLocale: 'fr_FR',
    prefix: PATH_PREFIX,
    home: 'Accueil',
    navBooks: 'Livres',
    navIdeologies: 'Idéologies',
    navCountries: 'Pays',
    navCompare: 'Comparer',
    compareHref: `${PATH_PREFIX}/compare`,
    navPersonalities: 'Personnalités',
    navParties: 'Partis',
    navWebView: 'Vue en toile',
    navStart: 'Commencer',
    navCatalog: 'Catalogue',
    takeTheTest: 'Faire le test',
    axesTitle: 'Profil sur les 12 axes',
    ctaTitle: 'Et vous, où vous situez-vous sur le spectre politique ?',
    ctaText: 'Répondez au quiz et découvrez votre compatibilité avec des idéologies, des pays et des personnalités sur les 12 axes.',
    currentCountry: 'Pays actuel',
    historicalRegime: (period) => `Régime historique${period ? ` · ${period}` : ''}`,
    flagAlt: (name) => `Drapeau : ${name}`,
    imageSource: 'Source de l’image',
    homeAria: '12 Axes — page d’accueil',
    balanced: 'Équilibré',
    intensity: ['Équilibré', 'Incliné', 'Fort', 'Très fort'],
    subjectPrefix: (name) => name,
    ideologyTitle: (name) => `${name} — ce que c’est et sa position sur les 12 axes politiques | 12 Axes`,
    countryTitle: (name) => `${name} — profil politique sur les 12 axes | 12 Axes`,
    personalityTitle: (name) => `${name} — position politique sur les 12 axes | 12 Axes`,
    partyTitle: (name) => `${name} — profil politique sur les 12 axes | 12 Axes`,
    partyHeadline: (name) => `${name} — profil politique sur les 12 axes`,
    ideologyHeadline: (name) => `${name} — position politique sur les 12 axes`,
    countryHeadline: (name) => `${name} — profil politique sur les 12 axes`,
    ideologiesIndexTitle: (n) => `Idéologies politiques : liste complète de ${n} courants | 12 Axes`,
    ideologiesIndexDesc: (n) => `Liste complète de ${n} idéologies politiques, du communisme au libertarianisme, avec leur position sur 12 axes. Découvrez la vôtre avec le test politique 12 Axes, gratuit et rapide.`,
    ideologiesIndexHeading: 'Idéologies politiques',
    countriesIndexTitle: (n) => `Profils politiques de ${n} pays et régimes historiques | 12 Axes`,
    countriesIndexDesc: (n) => `Comparez le profil politique de ${n} pays et régimes historiques sur 12 axes. Découvrez quel pays vous correspond avec le test politique 12 Axes, gratuit.`,
    countriesIndexHeading: 'Pays et régimes',
    personalitiesIndexTitle: (n) => `${n} personnalités politiques et leurs positions | 12 Axes`,
    personalitiesIndexDesc: (n) => `Découvrez la position politique de ${n} personnalités sur 12 axes. Trouvez la figure politique qui vous correspond avec le test politique 12 Axes, gratuit et rapide.`,
    personalitiesIndexHeading: 'Personnalités politiques',
    partiesIndexTitle: (n) => `${n} partis, mouvements et organisations politiques et leurs positions | 12 Axes`,
    partiesIndexDesc: (n) => `Comparez le profil de ${n} partis, mouvements, maisons dynastiques et organisations sur 12 axes, avec le pays associé à chacun. Découvrez lequel vous correspond avec le test politique 12 Axes, gratuit.`,
    partiesIndexHeading: 'Partis et organisations',
    booksIndexTitle: (n) => `Livres politiques et philosophiques : ${n} œuvres essentielles | 12 Axes`,
    booksIndexDesc: (n) => `Bibliothèque de ${n} œuvres fondatrices de politique, de philosophie et d’économie écrites par les figures cartographiées sur les 12 Axes, avec profil sur 12 axes.`,
    booksIndexHeading: 'Livres et auteurs politiques'
  }
};

const LOCALES = ['fr'];

function groupBy(list, keyFn) {
  const map = new Map();
  for (const item of list) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
}

const escapeHtml = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

function truncate(text, max = 158) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

// ── Páginas de índice ───────────────────────────────────────────────────────
function buildIndexes(L) {
  const p = L.s.prefix;
  const n = { i: L.ideologies.length, c: L.countries.length, p: L.personalities.length, b: L.books.length, pa: L.parties.length };

  return [
    booksIndexPage(L, {
      locale: L.locale,
      site: SITE,
      gaSnippet: GOOGLE_ANALYTICS_SNIPPET,
      escapeHtml,
      profiles: personalityProfiles,
      title: L.s.booksIndexTitle(n.b),
      description: L.s.booksIndexDesc(n.b)
    }),
    ideologiesIndexPage(L, {
      locale: L.locale,
      site: SITE,
      gaSnippet: GOOGLE_ANALYTICS_SNIPPET,
      escapeHtml,
      profiles: ideologyProfiles,
      title: L.s.ideologiesIndexTitle(n.i),
      description: L.s.ideologiesIndexDesc(n.i)
    }),
    countriesIndexPage(L, {
      locale: L.locale,
      site: SITE,
      gaSnippet: GOOGLE_ANALYTICS_SNIPPET,
      escapeHtml,
      profiles: countryProfiles,
      title: L.s.countriesIndexTitle(n.c),
      description: L.s.countriesIndexDesc(n.c)
    }),
    personalitiesIndexPage(L, {
      locale: L.locale,
      site: SITE,
      gaSnippet: GOOGLE_ANALYTICS_SNIPPET,
      escapeHtml,
      profiles: personalityProfiles,
      title: L.s.personalitiesIndexTitle(n.p),
      description: L.s.personalitiesIndexDesc(n.p)
    }),
    partiesIndexPage(L, {
      locale: L.locale,
      site: SITE,
      gaSnippet: GOOGLE_ANALYTICS_SNIPPET,
      escapeHtml,
      profiles: partyProfiles,
      title: L.s.partiesIndexTitle(n.pa),
      description: L.s.partiesIndexDesc(n.pa)
    })
  ];
}

// ── Montagem por locale ─────────────────────────────────────────────────────
function buildLocaleContext(locale) {
  const ideologies = overlay(baseIdeologies, locale, 'ideologies.json');
  const countries = overlay(baseCountries, locale, 'countries.json');
  const personalities = overlay(basePersonalities, locale, 'personalities.json');
  const parties = overlay(baseParties, locale, 'parties.json');
  const books = baseBooks.map((b) => ({
    ...b,
    // Sem título/URL no idioma (ex.: fr), usa o EN (conteúdo do catálogo segue em inglês) antes do PT.
    title: (b.title && (b.title[locale] || b.title.en || b.title.pt)) || '',
    url: (b.url && (b.url[locale] || b.url.en || b.url.pt)) || ''
  }));
  return {
    locale,
    s: STR[locale],
    axes: overlay(baseAxes, locale, 'axes.json'),
    ideologies,
    countries,
    personalities,
    parties,
    // Tipo canônico (valor fechado em PT) de cada perfil: o overlay EN traduz o rótulo da categoria.
    partyKindById: new Map(baseParties.map((p) => [p.id, p.category])),
    books,
    countryById: new Map(countries.map((c) => [c.id, c])),
    personalityById: new Map(personalities.map((p) => [p.id, p])),
    ideologiesByCountry: groupBy(ideologies, (i) => i.countryId),
    ideologiesByPersonality: groupBy(ideologies, (i) => i.personalityId)
  };
}

function writePage(prefix, { basePath, html }) {
  // DIST est déjà la racine du site publié (ex. artefact GitHub Pages sous /repo/).
  // Le préfixe URL (VITE_BASE_PATH) sert aux href/canonical, pas au chemin fichier —
  // sinon les pages finissent en /repo/repo/ideologies.html.
  const file = join(DIST, `${basePath.replace(/^\//, '')}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, cdnifyHtml(html));
  void prefix;
  return basePath;
}

// ── Rotas do app servidas como arquivos físicos ────────────────────────────
// O SEO em francês vive direto no index.html (idioma único, na raiz). results.html
// fica sem canonical para que cada URL de resultado compartilhado possa ser
// indexada individualmente.
function buildHomeVariants() {
  const index = cdnifyShareImage(readFileSync(join(DIST, 'index.html'), 'utf8'));
  writeFileSync(join(DIST, 'index.html'), index);

  writeFileSync(join(DIST, '240questions.html'), index);
  const results = index.replace(/^\s*<link rel="canonical"[^\n]*\n/m, '');
  writeFileSync(join(DIST, 'results.html'), results);
  // /r é o link curto de resultado (QR code do cartão): mesma página, também sem canonical.
  writeFileSync(join(DIST, 'r.html'), results);
}

const allPaths = [];
for (const locale of LOCALES) {
  const L = buildLocaleContext(locale);
  const profileCtx = {
    locale,
    site: SITE,
    gaSnippet: GOOGLE_ANALYTICS_SNIPPET,
    escapeHtml,
    truncate,
    profiles: { ideology: ideologyProfiles, country: countryProfiles, personality: personalityProfiles, party: partyProfiles }
  };
  const pages = [
    ...buildIndexes(L),
    ...policyPages(L, { site: SITE, gaSnippet: GOOGLE_ANALYTICS_SNIPPET, escapeHtml }),
    ...L.ideologies.map((i) => ideologyPage(L, i, profileCtx)),
    ...L.countries.map((c) => countryPage(L, c, profileCtx)),
    ...L.personalities.map((p) => personalityPage(L, p, profileCtx)),
    ...L.parties.map((p) => partyPage(L, p, profileCtx))
  ];
  for (const page of pages) allPaths.push(writePage(L.s.prefix, page));
}

if (!CATALOGUE_ONLY) buildHomeVariants();

writeFileSync(join(DIST, 'ideologies.css'), IDEOLOGIES_CSS + SITE_HEADER_CSS);
writeFileSync(join(DIST, 'personalities.css'), PERSONALITIES_CSS + SITE_HEADER_CSS);
writeFileSync(join(DIST, 'profile.css'), PROFILE_CSS + COUNTRY_PAGE_CSS + PARTY_PAGE_CSS + SITE_HEADER_CSS);
writeFileSync(join(DIST, 'countries.css'), COUNTRIES_CSS + SITE_HEADER_CSS);
writeFileSync(join(DIST, 'parties.css'), PARTIES_CSS + SITE_HEADER_CSS);
writeFileSync(join(DIST, 'books.css'), BOOKS_CSS + SITE_HEADER_CSS);
writeFileSync(join(DIST, 'policy.css'), POLICY_CSS + SITE_HEADER_CSS);

// Dados prontos da visualização em teia (/tree/*): similaridade, layout e vizinhos calculados aqui, não no navegador.
const treeFiles = writeTreeData(DATA_DIR, DIST);

const today = new Date().toISOString().slice(0, 10);
// SITE inclut déjà le préfixe GitHub Pages (…/repo) ; allPaths sont des chemins racine (/ideologies…).
const sitemapUrls = [`/`, ...allPaths]
  .map((p) => `  <url><loc>${SITE}${p === '/' ? '' : p}</loc><lastmod>${today}</lastmod></url>`)
  .join('\n');
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`
);

writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`Geradas ${allPaths.length} páginas (${LOCALES.join(', ')}) + sitemap.xml + robots.txt + ideologies.css + personalities.css + profile.css + countries.css + parties.css + books.css + ${treeFiles} arquivos de tree-data em dist/`);
