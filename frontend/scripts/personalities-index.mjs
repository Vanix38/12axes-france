// Página /personalities : catálogo agrupado por área de
// atuação, com busca, filtro por área, retrato e a "faixa" de 12 ícones de polo.
// Reaproveita o CSS do catálogo de ideologias e soma os estilos do card com foto.
import { siteHeader } from './site-header.mjs';
import { iconLinks } from './cdn.mjs';
import { ARROW, IDEOLOGIES_CSS, dna, dnaLegend } from './ideologies-index.mjs';
import { poleSprite } from './pole-icons.mjs';
import { buildCardPoles, renderFilterButton, renderFilterDrawer, renderClientFilterScript } from './catalogue-filters.mjs';

// Ordem das áreas no catálogo (a mesma do mockup de docs/).
export const AREA_ORDER = ['politico', 'teorico', 'filosofo', 'economista', 'intelectual', 'ativista', 'religioso', 'empresario'];

export const AREA_LABELS = {
  fr: {
    politico: 'Politique',
    religioso: 'Religion',
    economista: 'Économie',
    filosofo: 'Philosophie',
    teorico: 'Théorie politique',
    empresario: 'Entreprise',
    intelectual: 'Vie intellectuelle',
    ativista: 'Militantisme'
  }
};

const STR = {
  fr: {
    skip: 'Aller à la liste',
    catalogNav: 'Catalogue',
    homeAria: '12 axes, page d’accueil',
    eyebrow: 'Catalogue',
    lead: (n) => `${n} dirigeants, penseurs, économistes et militants cartographiés par 12 Axes, classés par domaine. Chacun a une photo, une courte biographie et un profil complet sur les 12 axes.`,
    stats: ['personnalités', 'domaines', 'axes par profil'],
    areasAria: 'Domaines',
    searchLabel: 'Rechercher une personnalité',
    searchPlaceholder: 'Rechercher un nom, une fonction ou une époque',
    filterAria: 'Filtrer par domaine',
    count: ['personnalité', 'personnalités'],
    viewProfile: 'Voir le profil',
    dnaNote:
      '<b>Comment lire la bande de 12 icônes :</b> chaque icône est un axe et montre le pôle vers lequel penche la personne. Plus l’icône est forte, plus la position est intense. Survolez pour voir les valeurs.',
    legendAria: 'Pôles de chaque axe, dans l’ordre de la bande',
    emptyTitle: 'Aucune personnalité trouvée',
    emptyText: 'Essayez un autre terme ou effacez les filtres.',
    found: ['personnalité trouvée', 'personnalités trouvées'],
    clear: 'Effacer les filtres',
    credit: 'Portraits : Wikimedia Commons / Wikipédia, selon la source indiquée sur chaque profil.',
    portraitAlt: (name) => `Portrait de ${name}`,
    ctaTitle: 'À qui ressemblez-vous le plus ?',
    ctaText: (n) => `Répondez au quiz et découvrez lesquelles de ces ${n} personnalités pensent le plus comme vous.`,
    takeTheTest: 'Faire le test',
    footer: 'Quiz politique indépendant · 12axes.vercel.app · © 2026. Tous droits réservés',
    descriptions: {
      politico: 'Chefs d’État, parlementaires, révolutionnaires et dirigeants de partis qui ont exercé le pouvoir ou l’ont disputé.',
      teorico: 'Auteurs qui ont formulé les doctrines, programmes et concepts qui guident mouvements et gouvernements.',
      filosofo: 'Penseurs qui ont débattu de la justice, de la liberté, de l’autorité et de la nature de l’État.',
      economista: 'Économistes dont les idées ont façonné les politiques monétaires et budgétaires et le débat entre marché et État.',
      intelectual: 'Écrivains, historiens, journalistes et universitaires qui ont influencé le débat public.',
      ativista: 'Militants et responsables de mouvements sociaux, de droits civiques, syndicaux et de causes spécifiques.',
      religioso: 'Chefs et penseurs religieux ayant une influence directe sur la vie politique et morale.',
      empresario: 'Entrepreneurs et dirigeants ayant un rôle ou une influence notable en politique.'
    }
  }
};

export function initials(name) {
  const words = name.replace(/[.,]/g, '').split(/\s+/).filter((w) => /^\p{Lu}/u.test(w));
  if (words.length === 0) return name.slice(0, 1).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 1);
  return words[0].slice(0, 1) + words[words.length - 1].slice(0, 1);
}

// <head> comum às páginas de catálogo com a identidade nova (papel/floresta).
export function catalogHead(L, { site, basePath, title, description, ogType, ogImage, css, jsonLd, gaSnippet, escapeHtml }) {
  const url = `${site}${L.s.prefix}${basePath}`;
  const ld = jsonLd.map((block) => `<script type="application/ld+json">${JSON.stringify(block)}</script>`).join('\n    ');
  return `<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#F4F1E8" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="copyright" content="© 2026 12 Axes. Tous droits réservés" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${url}" />
    ${iconLinks()}
    <meta property="og:type" content="${ogType}" />
    <meta property="og:site_name" content="12 Axes" />
    <meta property="og:locale" content="${L.s.ogLocale}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${site}${ogImage}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${site}${ogImage}" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@400..800&family=Poppins:wght@400;500;600&display=swap" />
    <link rel="stylesheet" href="${L.s.prefix}${css}" />
    ${ld}
    ${gaSnippet}
  </head>`;
}

export function personalitiesIndexPage(L, { locale, site, gaSnippet, escapeHtml, profiles, title, description }) {
  const t = STR[locale];
  const labels = AREA_LABELS[locale];
  const prefix = L.s.prefix;
  const n = L.personalities.length;
  const collator = new Intl.Collator(L.s.htmlLang);

  const unmapped = L.personalities.filter((p) => !AREA_ORDER.includes(p.category));
  if (unmapped.length > 0) {
    throw new Error(`personalities: área desconhecida: ${unmapped.map((p) => `${p.id} (${p.category})`).join(', ')}`);
  }

  const groups = AREA_ORDER.map((key) => ({
    key,
    label: labels[key],
    items: L.personalities.filter((p) => p.category === key).sort((a, b) => collator.compare(a.name, b.name))
  })).filter((g) => g.items.length > 0);

  const abar = groups
    .map((g) => `<a class="ab" href="#${g.key}"><b>${g.items.length}</b><span>${escapeHtml(g.label)}</span></a>`)
    .join('');

  const chips = groups
    .map((g) => `<button type="button" class="chip" data-cat="${g.key}" aria-pressed="false">${escapeHtml(g.label)}<em>${g.items.length}</em></button>`)
    .join('');

  const legend = dnaLegend(L.axes, escapeHtml);
  const { drawerHtml, activeFiltersBar } = renderFilterDrawer({ axes: L.axes, locale, type: 'personalities', escapeHtml });

  const card = (p) => {
    const text = [p.name, p.role, p.lifespan, p.description].filter(Boolean).join(' ').toLowerCase();
    const vec = profiles.get(p.id);
    const poles = buildCardPoles(L.axes, vec);
    const rels = (p.religions || []).join(' ');
    return `<li class="pc" data-text="${escapeHtml(text)}" data-poles="${escapeHtml(poles)}" data-religions="${escapeHtml(rels)}"><a href="${prefix}/personalities/${p.id}"><span class="pc-top"><span class="ph" data-i="${escapeHtml(initials(p.name))}"><img src="${p.imagePath}" alt="${escapeHtml(t.portraitAlt(p.name))}" width="72" height="72" loading="lazy" decoding="async"></span><span class="pc-id"><h3>${escapeHtml(p.name)}</h3><span class="meta">${escapeHtml(p.role)}</span>${p.lifespan ? `<span class="life">${escapeHtml(p.lifespan)}</span>` : ''}</span></span><p>${escapeHtml(p.description)}</p><span class="ic-foot">${dna(L.axes, vec, escapeHtml)}<span class="go">${escapeHtml(t.viewProfile)} ${ARROW}</span></span></a></li>`;
  };

  const sections = groups
    .map(
      (g) =>
        `<section class="cat" id="${g.key}" data-cat="${g.key}" aria-labelledby="h-${g.key}"><header class="cat-head"><div class="cat-title"><span class="cat-mark" aria-hidden="true"></span><div><h2 id="h-${g.key}">${escapeHtml(g.label)}</h2><p>${escapeHtml(t.descriptions[g.key])}</p></div></div><span class="cat-count"><b class="cc">${g.items.length}</b> <span class="cl">${escapeHtml(t.count[g.items.length === 1 ? 0 : 1])}</span></span></header><ul class="grid">${g.items.map(card).join('')}</ul></section>`
    )
    .join('');

  const basePath = '/personalities';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: L.s.personalitiesIndexHeading,
    description,
    inLanguage: L.s.htmlLang,
    url: `${site}${prefix}${basePath}`
  };
  const scriptStrings = JSON.stringify({ found: t.found, clear: t.clear, count: t.count });

  const html = `<!doctype html>
<html lang="${L.s.htmlLang}">
  ${catalogHead(L, { site, basePath, title, description, ogType: 'website', ogImage: '/logo.png', css: '/personalities.css', jsonLd: [jsonLd], gaSnippet, escapeHtml })}
  <body>
${poleSprite(L.axes)}
<a class="skip" href="#lista">${escapeHtml(t.skip)}</a>
${siteHeader({ L, basePath, current: 'personalities', webView: '/tree/personalities' })}

<div class="wrap hero">
  <p class="crumbs"><a href="${prefix || '/'}">${escapeHtml(L.s.home)}</a> / ${escapeHtml(L.s.navPersonalities)}</p>
  <p class="eyebrow">${escapeHtml(t.eyebrow)}</p>
  <h1>${escapeHtml(L.s.personalitiesIndexHeading)}</h1>
  <p class="lead">${escapeHtml(t.lead(n))}</p>
  <div class="stats"><div><b>${n}</b><span>${escapeHtml(t.stats[0])}</span></div><div><b>${groups.length}</b><span>${escapeHtml(t.stats[1])}</span></div><div><b>${L.axes.length}</b><span>${escapeHtml(t.stats[2])}</span></div></div>
  <nav class="abar" aria-label="${escapeHtml(t.areasAria)}">${abar}</nav>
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
  ${sections}
  <div class="empty" id="empty"><h2>${escapeHtml(t.emptyTitle)}</h2><p>${escapeHtml(t.emptyText)}</p></div>
  <p class="credit">${escapeHtml(t.credit)}</p>
  <aside class="cta"><div><h2>${escapeHtml(t.ctaTitle)}</h2><p>${escapeHtml(t.ctaText(n))}</p></div><a class="btn" href="${prefix || '/'}">${escapeHtml(t.takeTheTest)} ${ARROW}</a></aside>
</main>
<footer class="foot"><div class="wrap"><a class="logo" href="${prefix || '/'}"><b>12</b><span>axes</span></a><p>${escapeHtml(t.footer)}</p></div></footer>
<script>
window.__SCRIPT_STRINGS__=${scriptStrings};
document.querySelectorAll('.ph img').forEach(im=>{if(im.complete&&!im.naturalWidth)im.remove();else im.addEventListener('error',()=>im.remove())});
${renderClientFilterScript({ cardSelector: '.pc', hasHistorical: false, locale })}
</script>
  </body>
</html>`;

  return { basePath, html };
}

export const PERSONALITIES_CSS = `${IDEOLOGIES_CSS}
.cat{--c:var(--floresta);--cb:#DCE6E0}.chip{--c:var(--floresta);--cb:#DCE6E0}
.abar{margin-top:32px;display:grid;grid-template-columns:repeat(8,1fr);gap:8px}
.ab{text-decoration:none;background:var(--sup);border:1px solid var(--borda);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;line-height:1.2;transition:border-color .15s}
.ab:hover{border-color:var(--floresta)}
.ab b{font-family:var(--display);font-size:22px;letter-spacing:-.03em;color:var(--floresta)}
.ab span{font-size:12.5px;color:var(--suave);margin-top:4px}
.life{font-size:12.5px;color:var(--suave);font-variant-numeric:tabular-nums;margin-top:2px;display:inline-block;background:var(--neutro);padding:2px 8px;border-radius:999px;width:fit-content}
@media (max-width:980px){.abar{grid-template-columns:repeat(4,1fr)}}
@media (max-width:640px){.abar{display:none}}
@media (min-width:981px){.tools .wrap{flex-wrap:wrap}.chips{flex:1;min-width:0;flex-wrap:wrap;overflow:visible}}
@media (max-width:980px){.chips{min-width:0;max-width:100%}}
.pc a{height:100%;display:flex;flex-direction:column;gap:12px;text-decoration:none;background:var(--sup);border:1px solid var(--borda);border-radius:20px;padding:18px 18px 14px;position:relative;overflow:hidden;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.pc a::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:var(--c)}
.pc a:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--c) 45%,var(--borda));box-shadow:0 12px 28px rgba(16,16,16,.07)}
.pc-top{display:flex;gap:14px;align-items:center}
.ph{flex:none;width:64px;height:64px;border-radius:18px;overflow:hidden;position:relative;background:var(--cb);box-shadow:inset 0 0 0 2px var(--c)}
.ph::before{content:attr(data-i);position:absolute;inset:0;display:grid;place-items:center;font:700 20px var(--display);color:var(--c);letter-spacing:-.02em}
.ph img{position:relative;display:block;width:100%;height:100%;object-fit:cover;filter:grayscale(.15) contrast(1.03);transition:filter .2s ease}
.pc a:hover .ph img{filter:none}
.pc-id{min-width:0;display:flex;flex-direction:column;gap:2px}
.pc h3{font-family:var(--display);font-weight:600;font-size:17.5px;letter-spacing:-.015em;line-height:1.22}
.meta{font-size:13px;color:var(--suave);line-height:1.35}
.pc p{font-size:14px;color:var(--suave);line-height:1.55;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;flex:1}
.pc .ic-foot{margin-top:0}
.pc a:hover .go svg{transform:translateX(3px)}
.pc[hidden]{display:none}
.credit{font-size:12.5px;color:var(--suave);margin:8px 0 0}
@media (max-width:640px){.ph{width:56px;height:56px;border-radius:16px}}
`;
