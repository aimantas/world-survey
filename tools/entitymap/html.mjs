// entitymap.html: the companion page of the EntityMap, made from the same objects as the JSON files and from
// nothing else (spec section 6). It carries what that section requires:
//   <link rel="alternate" type="application/json" href="/entitymap.json">
//   one <script type="application/ld+json"> block per entity
//   every relation as a link to its target on this page (every entity of every shard is on it)
//   every passage in <blockquote data-publisher="…"> with the publisher's name as plain text in its <cite>:
//   "<page title> - published by <publisher>"
// and no noindex. The chrome (masthead, breadcrumb, footer) is the one of the static pages; the page is
// English only, so it has no language picker and no hreflang links.
import { PICKER_SLOT } from '../i18n/pages.mjs';
import { SITE, ENTITY_MAP_JSON, ENTITY_MAP_HTML, SPEC_SCHEMA, esc, allEntities } from './lib.mjs';

export const PAGE_TITLE = 'EntityMap · World Survey';
// schema.org types for the per-entity JSON-LD. A country is a Country; the game is a VideoGame, as on its own page.
const LD_TYPE = {
  Concept: 'DefinedTerm', ProprietaryTerm: 'DefinedTerm', Methodology: 'DefinedTerm', Metric: 'DefinedTerm', Taxonomy: 'DefinedTermSet',
  Person: 'Person', Organization: 'Organization', SoftwareProduct: 'SoftwareApplication', PhysicalProduct: 'Product', Service: 'Service',
  Platform: 'WebSite', Place: 'Place', Event: 'Event', Standard: 'CreativeWork', Regulation: 'Legislation',
};
const ldType = (e) => (e.entityId.startsWith('e_country_') ? 'Country' : e.entityId === 'e_world_survey' ? 'VideoGame' : LD_TYPE[e['@type']]);
// The order of the sections (one per entity type of the standard) and a line saying what this site files under each.
const SECTIONS = [
  ['SoftwareProduct', 'The game, and an open dataset it is built on.'],
  ['Organization', 'The maker of the game, and an institution whose figures the pages show.'],
  ['ProprietaryTerm', 'The game modes and views, under the names this site gives them.'],
  ['Methodology', 'How the site teaches the countries.'],
  ['Concept', 'A general idea the game relies on.'],
  ['Taxonomy', 'The classification the site keeps.'],
  ['Platform', 'Open data projects the pages are built on.'],
  ['Place', 'The regions and the countries the site has a page for.'],
];
const PREDICATE_WORDS = { PART_OF: 'Part of', PRODUCED_BY: 'Produced by', DEPENDS_ON: 'Depends on', COVERS: 'Covers', INCLUDES: 'Includes', INSTANCE_OF: 'Instance of', REQUIRES: 'Requires', DESCRIBED_BY: 'Described by' };
export const entityAnchor = (id) => `${SITE}${ENTITY_MAP_HTML}#${id}`;

export function entityLd(e) {
  return {
    '@context': 'https://schema.org', '@type': ldType(e), '@id': entityAnchor(e.entityId), name: e.name,
    ...(e.alternateName ? { alternateName: e.alternateName } : {}),
    description: e.description,
    ...(e.sameAs ? { sameAs: e.sameAs } : {}),
    subjectOf: { '@type': 'WebPage', url: e.hasChunks[0].sourceUrl },
  };
}

export function renderCompanion({ root, shards, C, css, buildDate, formatDate, int }) {
  const all = allEntities({ root, shards }).map((x) => x.entity);
  const byId = new Map(all.map((e) => [e.entityId, e]));
  const publisher = root.publisher.name;
  const chunks = all.reduce((n, e) => n + e.hasChunks.length, 0);
  const types = [...new Set(all.map((e) => e['@type']))];
  for (const t of types) if (!SECTIONS.some(([type]) => type === t)) throw new Error(`entitymap.html has no section for the type ${t}`);
  const sections = SECTIONS.filter(([type]) => types.includes(type)).map(([type, about]) => ({ type, about, id: `type-${type.toLowerCase()}`, entities: all.filter((e) => e['@type'] === type) }));
  const url = ENTITY_MAP_HTML;
  const desc = `What World Survey knows, entity by entity: ${int(all.length)} entities and ${int(chunks)} passages quoted from its pages, published by ${publisher} as an EntityMap for AI search.`;
  const ldJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

  const relation = (r) => {
    const target = byId.get(r.targetId);
    const words = PREDICATE_WORDS[r.predicate];
    if (!words) throw new Error(`entitymap.html has no wording for the predicate ${r.predicate}`);
    // A target on this page is a link to it; one that is not is named with its address, if it has one.
    const name = target ? `<a href="#${target.entityId}">${esc(r.targetName)}</a>` : r.targetUri ? `<a href="${esc(r.targetUri)}">${esc(r.targetName)}</a>` : esc(r.targetName);
    return `<li><span class="em-pred" title="${r.predicate}">${words}</span> ${name}</li>`;
  };
  const quote = (c) => `<blockquote data-publisher="${esc(c.publisher)}" id="${c.chunkId}">
<p>${esc(c.text)}</p>
<cite><a href="${esc(c.sourceUrl)}">${esc(c.pageTitle)}</a> - published by ${esc(c.publisher)}</cite>
</blockquote>`;
  const entity = (e) => `<article class="em-entity" id="${e.entityId}">
<h3>${esc(e.name)}</h3>
<p class="em-meta"><span>${e['@type']}</span>${e.alternateName ? `<span>${esc(e.alternateName)}</span>` : ''}${e.canonicalLabel ? `<span>${esc(e.canonicalLabel)}</span>` : ''}${e.sameAs ? `<a href="${esc(e.sameAs)}">Wikidata ${esc(e.sameAs.split('/').pop())}</a>` : ''}</p>
<p>${esc(e.description)}</p>
${e.relations?.length ? `<ul class="em-rel">${e.relations.map(relation).join('')}</ul>\n` : ''}${e.hasChunks.map(quote).join('\n')}
<script type="application/ld+json">${ldJson(entityLd(e))}</script>
</article>`;

  const crumbItems = [['World Survey', '/'], ['EntityMap', url]];
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': SITE + url, url: SITE + url, name: PAGE_TITLE, description: desc, inLanguage: 'en', dateModified: buildDate, isPartOf: C.webSite, publisher: { '@type': 'Organization', name: publisher, url: root.publisher.url } },
      C.breadcrumbLd(crumbItems),
    ],
  };
  const head = C.head({ title: PAGE_TITLE, desc, url, jsonld, assets: { css } })
    .replace(/(<link rel="canonical" href="[^"]*">\n)/, (m) => `${m}<link rel="alternate" type="application/json" href="${ENTITY_MAP_JSON}">\n`);
  if (!head.includes(`<link rel="alternate" type="application/json" href="${ENTITY_MAP_JSON}">`)) throw new Error('entitymap.html: no canonical link to put the JSON alternate after');
  const draft = root.verificationStatus === 'generator-draft';
  const files = [[ENTITY_MAP_JSON, `${root.entities.length} entities`], ...shards.map((s) => [s.path, `${s.doc.entities.length} entities`])];
  const body = `
${C.mast(null).split(PICKER_SLOT).join('')}
<main class="page">
${C.crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>EntityMap v${esc(root.version)}</span><span>${esc(root.verificationStatus)}</span></div>
<div class="tb-body"><h1 class="l">EntityMap</h1><p class="deck">What this site knows, entity by entity, with the passages that say so</p></div>
<dl class="tb-cells"><div><dt>Entities</dt><dd>${int(all.length)}</dd></div><div><dt>Passages</dt><dd>${int(chunks)}</dd></div><div><dt>Published by</dt><dd>${esc(publisher)}</dd></div><div><dt>Generated</dt><dd>${esc(formatDate(buildDate))}</dd></div></dl>
</header>
<div class="grid">
<section class="prose measure wide"><p class="lead">An EntityMap is a sitemap for meaning: where a sitemap lists pages, this lists the things the pages are about, how they relate, and the sentences that back each one. Every passage below is quoted word for word from the page it links to and is published by ${esc(publisher)}.</p>
<p>The machine-readable file is <a href="${ENTITY_MAP_JSON}">entitymap.json</a>; the places are in ${shards.map((s) => `<a href="${s.path}">${esc(s.path.split('/').pop())}</a>`).join(' and ')}. The format is <a href="${SPEC_SCHEMA}">EntityMap v${esc(root.version)}</a>.${draft ? ' This map was made by the site’s build from its own pages and has not yet been reviewed line by line by a person, which is what “generator-draft” says.' : ''}</p>
<ul class="regions">${sections.map((s) => `<li><a href="#${s.id}">${s.type} <span class="num">${s.entities.length}</span></a></li>`).join('')}</ul>
<p class="note">Files: ${files.map(([p, n]) => `<a href="${p}">${esc(p)}</a> (${n})`).join(', ')}.</p></section>
${sections.map((s) => `<section class="reg wide em-type" id="${s.id}"><h2 class="h2">${s.type} <small class="num">${s.entities.length}</small></h2>
<p class="note">${esc(s.about)}</p>
<div class="em-list">
${s.entities.map(entity).join('\n')}
</div></section>`).join('\n')}
</div>
</main>
${C.colophon}`;
  return head + body;
}
