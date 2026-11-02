// Página /parties : partidos, movimentos, casas dinásticas e organizações
// agrupados por tipo, com busca, filtro, logo 1:1, país associado e a faixa de 12 ícones
// de polo. Reaproveita o CSS do catálogo de personalidades e troca o retrato pelo logo.
import { siteHeader } from './site-header.mjs';
import { ARROW, dna, dnaLegend } from './ideologies-index.mjs';
import { poleSprite } from './pole-icons.mjs';
import { PERSONALITIES_CSS, catalogHead } from './personalities-index.mjs';
import { buildCardPoles, renderFilterButton, renderFilterDrawer, renderClientFilterScript } from './catalogue-filters.mjs';

// Tipos (campo `category` em PT, valor fechado do backend), na ordem de exibição.
const KINDS = [
  { key: 'Partido', slug: 'partidos', c: '#2D4778', cb: '#D6E0F2' },
  { key: 'Movimento', slug: 'movimentos', c: '#7A2E1B', cb: '#F0DCD5' },
  { key: 'Casa dinástica', slug: 'casas', c: '#5A3B5E', cb: '#E9DDEA' },
  { key: 'Organização armada', slug: 'armadas', c: '#880912', cb: '#F1D9DA' },
  { key: 'Organização internacional', slug: 'internacionais', c: '#102E24', cb: '#DCE6E0' }
];

const STR = {
  fr: {
    skip: 'Aller à la liste',
    catalogNav: 'Catalogue',
    homeAria: '12 axes, page d’accueil',
    eyebrow: 'Catalogue',
    lead: (n, cur, hist) => `${n} partis, mouvements, maisons dynastiques et organisations, ${cur} actuels et ${hist} historiques, avec un profil complet sur les 12 axes et le pays associé à chacun.`,
    stats: ['profils', 'actuels', 'historiques'],
    kindsAria: 'Types',
    searchLabel: 'Rechercher un parti ou une organisation',
    searchPlaceholder: 'Rechercher un parti, une organisation ou un pays',
    filterAria: 'Filtrer par type',
    count: { Partido: ['parti', 'partis'], Movimento: ['mouvement', 'mouvements'], 'Casa dinástica': ['maison', 'maisons'], 'Organização armada': ['organisation', 'organisations'], 'Organização internacional': ['organisation', 'organisations'] },
    viewProfile: 'Voir le profil',
    dnaNote:
      '<b>Comment lire la bande de 12 icônes :</b> chaque icône est un axe et montre le pôle vers lequel penche le parti ou l’organisation. Plus l’icône est forte, plus la position est intense. Survolez pour voir les valeurs.',
    legendAria: 'Pôles de chaque axe, dans l’ordre de la bande',
    emptyTitle: 'Aucun profil trouvé',
    emptyText: 'Essayez un autre terme ou effacez les filtres.',
    found: ['profil trouvé', 'profils trouvés'],
    clear: 'Effacer les filtres',
    logoAlt: (name) => `Symbole de ${name}`,
    ctaTitle: 'Quel parti vous correspond ?',
    ctaText: 'Répondez au quiz et découvrez quels partis, mouvements et organisations vous correspondent le mieux.',
    takeTheTest: 'Faire le test',
    footer: 'Quiz politique indépendant · 12axes.vercel.app · © 2026. Tous droits réservés',
    labels: {
      Partido: 'Partis',
      Movimento: 'Mouvements',
      'Casa dinástica': 'Maisons dynastiques',
      'Organização armada': 'Organisations armées',
      'Organização internacional': 'Organisations internationales'
    },
    descriptions: {
      Partido: 'Partis politiques, actuels et historiques, avec la pratique et les idées de chacun.',
      Movimento: 'Mouvements politiques et sociaux, de masse ou d’avant-garde.',
      'Casa dinástica': 'Dynasties et maisons royales et impériales, au pouvoir ou prétendantes.',
      'Organização armada': 'Groupes armés et insurgés, avec leur doctrine et leur pratique déclarées.',
      'Organização internacional': 'Organisations et blocs agissant au-dessus des États.'
    }
  }
};

export function partiesIndexPage(L, { locale, site, gaSnippet, escapeHtml, profiles, title, description }) {
  const t = STR[locale];
  const prefix = L.s.prefix;
  const collator = new Intl.Collator(L.s.htmlLang);
  // O `category` do catálogo EN vem traduzido; o tipo canônico é o do JSON PT.
  const kindOf = (party) => L.partyKindById.get(party.id);

  const groups = KINDS.map((k) => ({
    ...k,
    items: L.parties.filter((p) => kindOf(p) === k.key).sort((a, b) => collator.compare(a.name, b.name))
  })).filter((g) => g.items.length > 0);

  const n = L.parties.length;
  const current = L.parties.filter((p) => !p.historical).length;
  const historical = n - current;
  const countryName = (p) => L.countryById.get(p.countryId)?.name ?? '';

  const vars = (g) => `--c:${g.c};--cb:${g.cb}`;
  const abar = groups
    .map((g) => `<a class="ab" href="#${g.slug}" style="--c:${g.c}"><b>${g.items.length}</b><span>${escapeHtml(t.labels[g.key])}</span></a>`)
    .join('');
  const chips = groups
    .map((g) => `<button type="button" class="chip" data-cat="${g.slug}" style="${vars(g)}" aria-pressed="false"><span class="dot"></span>${escapeHtml(t.labels[g.key])}<em>${g.items.length}</em></button>`)
    .join('');
  const legend = dnaLegend(L.axes, escapeHtml);
  const { drawerHtml, activeFiltersBar } = renderFilterDrawer({ axes: L.axes, locale, type: 'parties', escapeHtml });

  const card = (p) => {
    const where = countryName(p);
    const text = [p.name, p.category, where, p.period, p.description].filter(Boolean).join(' ').toLowerCase();
    const vec = profiles.get(p.id);
    const poles = buildCardPoles(L.axes, vec);
    return `<li class="pc" data-text="${escapeHtml(text)}" data-poles="${escapeHtml(poles)}"><a href="${prefix}/parties/${p.id}"><span class="pc-top"><span class="lg"><img src="${p.logoPath}" alt="${escapeHtml(t.logoAlt(p.name))}" loading="lazy" decoding="async"></span><span class="pc-id"><h3>${escapeHtml(p.name)}</h3><span class="meta">${escapeHtml(where)}</span>${p.historical && p.period ? `<span class="life">${escapeHtml(p.period)}</span>` : ''}</span></span><p>${escapeHtml(p.description)}</p><span class="ic-foot">${dna(L.axes, vec, escapeHtml)}<span class="go">${escapeHtml(t.viewProfile)} ${ARROW}</span></span></a></li>`;
  };

  const section = (g) =>
    `<section class="cat" id="${g.slug}" data-cat="${g.slug}" style="${vars(g)}" aria-labelledby="h-${g.slug}"><header class="cat-head"><div class="cat-title"><span class="cat-mark" aria-hidden="true"></span><div><h2 id="h-${g.slug}">${escapeHtml(t.labels[g.key])}</h2><p>${escapeHtml(t.descriptions[g.key])}</p></div></div><span class="cat-count" data-one="${escapeHtml(t.count[g.key][0])}" data-many="${escapeHtml(t.count[g.key][1])}"><b class="cc">${g.items.length}</b> <span class="cl">${escapeHtml(t.count[g.key][g.items.length === 1 ? 0 : 1])}</span></span></header><ul class="grid">${g.items.map(card).join('')}</ul></section>`;

  const basePath = '/parties';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: L.s.partiesIndexHeading,
    description,
    inLanguage: L.s.htmlLang,
    url: `${site}${prefix}${basePath}`
  };
  const scriptStrings = JSON.stringify({ found: t.found, clear: t.clear });

  const html = `<!doctype html>
<html lang="${L.s.htmlLang}">
  ${catalogHead(L, { site, basePath, title, description, ogType: 'website', ogImage: '/logo.png', css: '/parties.css', jsonLd: [jsonLd], gaSnippet, escapeHtml })}
  <body>
${poleSprite(L.axes)}
<a class="skip" href="#lista">${escapeHtml(t.skip)}</a>
${siteHeader({ L, basePath, current: 'parties', webView: '/tree/parties' })}

<div class="wrap hero">
  <p class="crumbs"><a href="${prefix || '/'}">${escapeHtml(L.s.home)}</a> / ${escapeHtml(L.s.navParties)}</p>
  <p class="eyebrow">${escapeHtml(t.eyebrow)}</p>
  <h1>${escapeHtml(L.s.partiesIndexHeading)}</h1>
  <p class="lead">${escapeHtml(t.lead(n, current, historical))}</p>
  <div class="stats"><div><b>${n}</b><span>${escapeHtml(t.stats[0])}</span></div><div><b>${current}</b><span>${escapeHtml(t.stats[1])}</span></div><div><b>${historical}</b><span>${escapeHtml(t.stats[2])}</span></div></div>
  <nav class="abar" aria-label="${escapeHtml(t.kindsAria)}">${abar}</nav>
</div>

<div class="tools" role="search"><div class="wrap">
  <label class="search"><span class="sr">${escapeHtml(t.searchLabel)}</span>
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <input id="q" type="search" placeholder="${escapeHtml(t.searchPlaceholder)}" autocomplete="off"></label>
  ${renderFilterButton(locale)}
  <div class="chips" role="group" aria-label="${escapeHtml(t.filterAria)}">${chips}</div>
</div></div>
${drawerHtml}

<main id="lista" class="wrap">
  ${activeFiltersBar}
  <p class="result-info" id="info" aria-live="polite"></p>
  <p class="dna-note">${t.dnaNote}</p>
  <ul class="legend" aria-label="${escapeHtml(t.legendAria)}">${legend}</ul>
  ${groups.map(section).join('')}
  <div class="empty" id="empty"><h2>${escapeHtml(t.emptyTitle)}</h2><p>${escapeHtml(t.emptyText)}</p></div>
  <aside class="cta"><div><h2>${escapeHtml(t.ctaTitle)}</h2><p>${escapeHtml(t.ctaText)}</p></div><a class="btn" href="${prefix || '/'}">${escapeHtml(t.takeTheTest)} ${ARROW}</a></aside>
</main>
<footer class="foot"><div class="wrap"><a class="logo" href="${prefix || '/'}"><b>12</b><span>axes</span></a><p>${escapeHtml(t.footer)}</p></div></footer>
<script>
window.__SCRIPT_STRINGS__=${scriptStrings};
${renderClientFilterScript({ cardSelector: '.pc', hasHistorical: false, locale })}
</script>
  </body>
</html>`;

  return { basePath, html };
}

export const PARTIES_CSS = `${PERSONALITIES_CSS}
.lg{flex:none;width:64px;height:64px;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px var(--borda);display:grid;place-items:center}
.lg img{width:100%;height:100%;object-fit:contain;display:block;padding:6px;box-sizing:border-box}
.abar{grid-template-columns:repeat(5,1fr)}
.ab{border-top:4px solid var(--c);transition:transform .15s}
.ab:hover{transform:translateY(-2px);border-color:var(--borda);border-top-color:var(--c)}
.ab b{color:var(--c)}
@media (max-width:980px){.abar{grid-template-columns:repeat(3,1fr)}}
@media (max-width:640px){.abar{display:grid;grid-template-columns:repeat(2,1fr)}.lg{width:56px;height:56px}}
`;
