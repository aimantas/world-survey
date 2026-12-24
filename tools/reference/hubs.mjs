// The hubs: /languages/, /currencies/ and /organisations/, each an index and one page per item with the
// countries that belong to it. Languages and currencies are as the country table lists them (world-countries,
// with the dated corrections of tools/facts/currency-corrections.json); organisations are the ones that passed
// their membership check in data/facts.json (Wikidata). Every sentence comes from the page catalog
// (tools/i18n/<code>.mjs); the URLs from urls.mjs.
//
// A language or currency page that lists a single country (103 languages and 127 currencies) is indexed like
// the others. So that it says more than one table row, it carries two more sections, made from the data and
// from labels and sentences the catalogs already have: Quick facts on its one country (for a language the
// country's own name in it, for a currency the code, the symbol, GDP per head and inflation) and Neighbours,
// the languages or currencies of the countries around it, each a link to its own page.
import { SITE, REGIONS, slug, esc } from '../encyclopedia/lib.mjs';
import { LISTS, LISTS_INDEX, LANGUAGES_INDEX, CURRENCIES_INDEX, ORGANISATIONS_INDEX, ORGANISATIONS, listPath, listLabel, languageHubs, currencyHubs, listOfFact } from './urls.mjs';
import { ICON, breadcrumbLd, author, srcLink, licLink, regionUrl } from './chrome.mjs';
import { subregionPath } from '../../src/subregions.js';
import { yearsOf, sum, fitDesc } from './data.mjs';
import { tiers, fit } from '../i18n/data.mjs';

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';
const num = (s) => `<span class="num">${s}</span>`;
const yr = (y) => (y ? ` <span class="yr">${y}</span>` : '');
const flagImg = (r) => (r.flag ? `<img src="${r.flag}" width="24" height="18" alt="" loading="lazy">` : '');
// Tables long enough to be worth sorting and filtering get the list pages' script.
const ENHANCE_FROM = 8;

export function buildHubs(D, assets, C) {
  const { recs, byIso, SRC, T, F, L } = D;
  const { head, mast, colophon, crumbs, webSite, sourcesFooter } = C;
  const total = recs.length;
  const pages = [];
  const byName = (a, b) => F.compare(a.name, b.name);
  const none = () => ({ html: `<span class="nd">${T.noDataLower}</span>`, sort: '' });
  // The first names of a list, for a description: "Argentina, Bolivia, Chile and 18 more".
  const firstNames = (members, n = 3) => T.firstNames({ names: members.map((r) => r.name), limit: n });
  // A title that fits a search result (60 characters), or the shortest candidate. Two hubs can carry the same
  // name in a language (world-countries lists "Sotho" and "Southern Sotho", one language in translation): when
  // the fitting title is taken, the page keeps its fullest one, which says what sets it apart.
  const takenTitles = new Set();
  const fitTitle = (fn, d) => {
    const cands = tiers(fn, d);
    const free = cands.filter((t) => !takenTitles.has(t));
    const title = free.length ? (free.find((t) => t.length <= 60) ?? free[0]) : fit(60, cands);
    takenTitles.add(title);
    return title;
  };
  const listName = new Map(LISTS.map((l) => [l.slug, listLabel(T, l)]));
  const related = (slugs) => slugs.filter((s) => listName.has(s)).map((s) => [listPath(s), listName.get(s)]);
  const lnav = (links, current = null) => `<ul class="lnav">${links.map(([href, label]) => `<li><a href="${href}"${href === current ? ' aria-current="page"' : ''}>${esc(label)}</a></li>`).join('')}</ul>`;
  const block = (title, links) => (links.length ? `<h3 class="also">${esc(title)}</h3>${lnav(links)}` : '');
  const wbPop = T.hubSourcePopulation({ link: srcLink(SRC.wb), licence: licLink(SRC.wb) });
  const flagsSrc = T.sourceFlags({ link: srcLink(SRC.flags), licence: `<span>(${esc(SRC.flags.licence)})</span>` });
  const wcSrc = (what) => T.sourceLine({ what, link: srcLink(SRC.wc), licence: licLink(SRC.wc) });
  const wcCaption = `${esc(SRC.wc.name)}, ${SRC.wc.licence}`;
  const source = esc(SRC.wc.short);
  const retrieved = (date) => `${T.retrieved({ date })} ${T.hubComputed}`;

  // What assets/reference.js prints when it enhances a table (see lists.mjs); English is the script's default.
  const REGION_LABELS = Object.fromEntries(REGIONS.map((r) => [r, L.regionName(r)]));
  const enhanceAttr = L.isDefault ? ' data-enhance' : ` data-enhance data-words="${esc(JSON.stringify({ all: T.toolsAll, region: T.toolsRegion, name: T.toolsName, country: T.toolsCountry, capital: T.toolsCapital, shown: T.toolsShown({ shown: '{shown}', total: '{total}' }), regions: REGION_LABELS }))}"`;

  function table({ cols, rows, caption }) {
    const enhance = rows.length >= ENHANCE_FROM;
    const th = cols.map((c) => `<th scope="col"${c.cls ? ` class="${c.cls}"` : ''}${c.sort && enhance ? ` data-sort-type="${c.sort}"` : ''}>${c.head}${c.sub ? `<span class="src">${c.sub}</span>` : ''}</th>`).join('');
    const tr = rows.map((r) => `<tr data-region="${esc(r.region)}">${r.cells.map((cell, i) => {
      const c = cols[i];
      const attrs = `${c.cls ? ` class="${c.cls}"` : ''}${cell.sort != null ? ` data-sort="${esc(cell.sort)}"` : ''}`;
      return c.row ? `<th scope="row"${attrs}>${cell.html}</th>` : `<td${attrs}>${cell.html}</td>`;
    }).join('')}</tr>`).join('\n');
    return { enhance, html: `<div class="table-wrap"><table class="ruled ctable rtable multi"${enhance ? enhanceAttr : ''}><caption>${caption}</caption><thead><tr>${th}</tr></thead><tbody>\n${tr}\n</tbody></table></div>` };
  }
  const COL = {
    flag: { head: `<span class="sr-only">${T.colFlag}</span>`, cls: 'flagcell' },
    country: { head: `${T.colCountry}<span class="src">${T.colCapital}</span>`, cls: 'cn', sort: 'text', row: true },
    population: { head: T.labelPopulation, sub: T.srcWb, cls: 'r', sort: 'number' },
    area: { head: T.colAreaKm2, sub: source, cls: 'r hide-s', sort: 'number' },
    gdp: { head: T.colGdp, sub: T.colGdpSub, cls: 'r', sort: 'number' },
    region: { head: T.colRegion, cls: 'rg hide-s', sort: 'text' },
  };
  const cell = {
    flag: (r) => ({ html: flagImg(r) }),
    country: (r) => ({ html: `<a href="${r.url}">${esc(r.name)}</a>${r.c.capital ? `<span class="src">${esc(r.c.capital)}</span>` : ''}`, sort: r.name }),
    population: (r) => (r.m.population ? { html: `${num(F.int(r.m.population.value))}${yr(r.m.population.year)}`, sort: r.m.population.value } : none()),
    area: (r) => ({ html: num(D.areaNum(r.m.area.value)), sort: r.m.area.value }),
    gdp: (r) => (r.m.gdp ? { html: `${num(F.int(r.m.gdp.value / 1e6))}${yr(r.m.gdp.year)}`, sort: r.m.gdp.value } : none()),
    region: (r) => ({ html: esc(r.regionName), sort: r.regionName }),
    links: (links) => (links.length ? { html: `<span class="nbl">${links.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join(', ')}</span>`, sort: links.length } : { html: '—', sort: 0 }),
  };
  const topBy = (members, key) => members.filter((r) => r.m[key] && !r.m[key].stale).sort((a, b) => b.m[key].value - a.m[key].value || byName(a, b))[0] ?? null;
  // Where to send a reader to find the members on the globe: one country, one region, or the whole world.
  function findLink(members) {
    if (members.length === 1) return [`/atlas/${members[0].slug}/`, T.findOnGlobe({ c: members[0].ref }), 'globe'];
    const regions = new Set(members.map((r) => r.region));
    return [regions.size === 1 ? `/play/find/${slug([...regions][0])}/` : '/play/find/', T.hubFind, 'globe'];
  }
  const actions = (primary, secondary) => `<div class="actions actions--after"><a class="btn btn--go" href="${primary[0]}">${ICON[primary[2] ?? 'play']}${esc(primary[1])}</a><div class="btn-pair">${secondary.map(([href, label, icon]) => `<a class="btn" href="${href}">${ICON[icon ?? 'globe']}${esc(label)}</a>`).join('')}</div></div>`;

  // One hub page. `spec.main` is the member table; `spec.side` the blocks of onward links.
  function page(kind, family, spec) {
    const crumbItems = [[T.siteName, '/'], [family.crumb, family.index], [spec.crumb, spec.url]];
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebPage', '@id': SITE + spec.url, url: SITE + spec.url, name: spec.title, description: spec.desc, inLanguage: L.locale, dateModified: spec.modified, isPartOf: webSite, author, about: spec.about, mainEntity: { '@id': `${SITE}${spec.url}#list` } },
        breadcrumbLd(crumbItems),
        { '@type': 'ItemList', '@id': `${SITE}${spec.url}#list`, name: spec.listName, numberOfItems: spec.members.length, itemListOrder: 'https://schema.org/ItemListUnordered', itemListElement: spec.members.slice(0, 10).map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: SITE + r.url })) },
      ],
    };
    const body = `
${mast(null)}
<main class="page">
${crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>${spec.headL}</span><span>${spec.headR}</span></div>
<div class="tb-body"><h1 class="list">${esc(spec.h1)}</h1><p class="deck">${esc(spec.deck)}</p></div>
<dl class="tb-cells">${spec.cells.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl>
</header>
<div class="grid grid--ref">
<section class="prose measure" aria-label="${T.summaryLabel}">${spec.paras.map((p, k) => `<p${k === 0 ? ' class="lead"' : ''}>${p}</p>`).join('')}
${actions(findLink(spec.members), [[family.index, family.all, 'flag'], ['/countries/', T.navAllCountries({ n: total }), 'globe']])}</section>
<section class="section" id="list"><h2>${esc(spec.section)} <small>${esc(spec.sectionSub)}</small></h2>
${spec.table.html}</section>
${spec.extra ?? ''}<aside class="side block" aria-label="${esc(family.more)}">
<div class="tb-head"><span>${esc(family.more)}</span><span>${esc(T.sheets({ n: family.count }))}</span></div>
<div class="tb-body">
${spec.side.filter(Boolean).join('\n')}
<div class="actions"><a class="btn" href="${family.index}">${esc(family.all)}</a><a class="btn" href="${LISTS_INDEX}">${esc(T.navAllLists)}</a></div>
</div>
</aside>
${sourcesFooter(spec.sources)}
</div>
</main>
${colophon}`;
    pages.push({ url: spec.url, title: spec.title, desc: spec.desc, kind, single: spec.members.length === 1, html: head({ title: spec.title, desc: spec.desc, url: spec.url, jsonld, type: 'article', assets, script: spec.table.enhance }) + body });
  }

  // An index page: every hub of the family, the one with the most countries first.
  function indexPage(kind, family, spec) {
    const crumbItems = [[T.siteName, '/'], [family.crumb, family.index]];
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebPage', '@id': SITE + family.index, url: SITE + family.index, name: spec.title, description: spec.desc, inLanguage: L.locale, dateModified: spec.modified, isPartOf: webSite, author },
        breadcrumbLd(crumbItems),
        { '@type': 'ItemList', name: spec.h1, numberOfItems: spec.items.length, itemListElement: spec.items.slice(0, 12).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.label, url: SITE + x.url })) },
      ],
    };
    const others = FAMILIES.filter((f) => f.key !== family.key);
    const body = `
${mast(null)}
<main class="page">
${crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>${esc(spec.headL)}</span><span>${esc(T.nCountriesLabel({ n: total }))}</span></div>
<div class="tb-body"><h1 class="list">${esc(spec.h1)}</h1><p class="deck">${esc(spec.deck)}</p></div>
</header>
<div class="grid grid--ref">
<section class="prose measure wide"><p class="lead">${spec.lead}</p><p>${esc(spec.second)}</p></section>
<section class="section wide" id="list"><h2>${esc(spec.section)} <small>${esc(spec.sectionSub)}</small></h2>
<ul class="index">${spec.items.map((x) => `<li><div class="row"><a class="name" href="${x.url}">${esc(x.label)}</a><span class="fig">${esc(x.fig)}</span></div><div class="sub">${esc(x.sub)}</div></li>`).join('')}</ul></section>
<nav class="wide" aria-label="${T.moreLabel}"><div class="actions"><div class="btn-pair">${others.map((f) => `<a class="btn" href="${f.index}">${ICON.flag}${esc(f.all)}</a>`).join('')}<a class="btn" href="${LISTS_INDEX}">${ICON.flag}${esc(T.navAllLists)}</a><a class="btn" href="/countries/">${ICON.globe}${esc(T.navAllCountries({ n: total }))}</a></div></div></nav>
${sourcesFooter(spec.sources)}
</div>
</main>
${colophon}`;
    pages.push({ url: family.index, title: spec.title, desc: spec.desc, kind, html: head({ title: spec.title, desc: spec.desc, url: family.index, jsonld, assets }) + body });
  }

  // A hub's `name` is its English key (the slug and the link from the country page are made from it);
  // `shown` is what the page prints inside a sentence ("español", "euro"). Where the name stands alone (the h1,
  // the breadcrumb, a label in a list of links, the start of the title) it takes a capital: L.heading().
  // Members are in the language's alphabetical order.
  const membersOf = (h) => h.members.map((i) => byIso.get(i)).sort(byName);
  const langs = languageHubs(D.cj.countries).map((h) => ({ ...h, shown: L.languageName(h.name), recs: membersOf(h) }));
  // A currency's code and symbol are on the country records of data/encyclopedia.json.
  const curInfo = new Map();
  for (const r of recs) for (const x of r.e.currencies) if (!curInfo.has(x.name)) curInfo.set(x.name, x);
  const curs = currencyHubs(D.cj.countries).map((h) => {
    const info = curInfo.get(h.name) ?? {};
    return { ...h, ...info, shown: info.code ? L.currencyName({ code: info.code, name: h.name }) : h.name, recs: membersOf(h) };
  });
  for (const h of curs) if (!h.code) throw new Error(`currency "${h.name}" has no code in data/encyclopedia.json`);
  const orgs = ORGANISATIONS.map((o) => {
    const name = T[`orgName_${o.id}`];
    if (!name) throw new Error(`the page catalog has no orgName_${o.id}`);
    return { ...o, shown: name, full: T[`orgFull_${o.id}`] ?? null, also: T[`orgAlso_${o.id}`] ?? null, recs: membersOf(o) };
  });
  const FAMILIES = [
    { key: 'languages', crumb: T.navLanguages, index: LANGUAGES_INDEX, all: T.navAllLanguages, more: T.hubMore_languages, count: langs.length },
    { key: 'currencies', crumb: T.navCurrencies, index: CURRENCIES_INDEX, all: T.navAllCurrencies, more: T.hubMore_currencies, count: curs.length },
    { key: 'organisations', crumb: T.navOrganisations, index: ORGANISATIONS_INDEX, all: T.navAllOrganisations, more: T.hubMore_organisations, count: orgs.length },
  ];
  const [LANG, CUR, ORGF] = FAMILIES;
  const byShown = (a, b) => F.compare(a.shown, b.shown);
  const mostFirst = (list) => [...list].sort((a, b) => b.recs.length - a.recs.length || byShown(a, b));
  // Hubs that share a country with this one, then the other hubs of each region it reaches.
  function siblingBlocks(h, all, headings, label = (x) => x.shown) {
    const mine = new Set(h.members);
    // Each block is in the alphabetical order of the labels it prints, as the page's language sorts them.
    const links = (list) => list.map((o) => [o.path, L.heading(label(o))]).sort((a, b) => F.compare(a[1], b[1]));
    const alongside = all.filter((o) => o !== h && o.members.some((i) => mine.has(i)));
    const seen = new Set([h, ...alongside]);
    const blocks = [block(headings.alongside, links(alongside))];
    for (const { place } of D.byRegion(h.recs)) {
      const more = all.filter((o) => !seen.has(o) && o.recs.some((r) => r.region === place.region));
      more.forEach((o) => seen.add(o));
      blocks.push(block(headings.moreOf(place), links(more)));
    }
    return blocks;
  }
  const popSum = (members) => {
    const withPop = members.filter((r) => r.m.population);
    return { sum: sum(withPop.map((r) => r.m.population.value)), years: yearsOf(withPop.map((r) => r.m.population)) };
  };
  const biggest = (members) => {
    const top = topBy(members, 'population'), largest = topBy(members, 'area');
    return top ? T.hubBiggest({ top: top.ref, population: top.m.population.value, year: top.m.population.year, largest: largest.ref, area: largest.m.area.value }) : null;
  };
  const together = (members) => { const p = popSum(members); return p.sum ? T.hubTogether({ k: members.length, population: p.sum, years: p.years, area: sum(members.map((r) => r.m.area.value)) }) : null; };
  const anchors = (links) => links.map(([href, n]) => `<a href="${href}">${esc(n)}</a>`);

  // ---------- A page with one country: what the data says about that country and the ones around it ----------
  // Nothing here is new text: the labels are the country page's (Quick facts, Neighbours), the figures the
  // data's, and every language or currency named is a link to its own page.
  const fact = (label, value, wide = false) => `<div${wide ? ' class="wide"' : ''}><dt>${esc(label)}</dt><dd>${value}</dd></div>`;
  const figure = (text, year = null) => `${num(esc(text))}${yr(year)}`;
  const langLinks = (r, current = null) => r.c.languages.map((n) => { const o = langs.find((x) => x.name === n); return o.name === current ? esc(o.shown) : `<a href="${o.path}">${esc(o.shown)}</a>`; });
  const curLinks = (r, current = null) => r.e.currencies.map((x) => {
    const o = curs.find((z) => z.name === x.name);
    const code = ` ${num(`(${esc(o.code)}${o.symbol ? `, ${esc(o.symbol)}` : ''})`)}`;
    return o.name === current ? `${esc(o.shown)}${code}` : `<a href="${o.path}">${esc(o.shown)}</a>${code}`;
  });
  const regionFact = (r) => fact(T.labelRegion, `<a href="${regionUrl(r.region)}">${esc(r.regionName)}</a><br><span class="yr"><a href="${subregionPath(r.c.subregion)}">${esc(r.c.subregionName)}</a></span>`);
  const peopleFact = (r) => (r.m.population ? fact(T.labelPopulation, figure(F.int(r.m.population.value), r.m.population.year)) : '');
  const countryFacts = (r, rows) => `<section class="section" id="country"><h2>${esc(T.quickFacts)} <small><a href="${r.url}">${esc(r.name)}</a></small></h2>
<dl class="facts">${rows.filter(Boolean).join('')}</dl></section>
`;
  // The countries around it, nearest capital first as on the country page, each with the languages or
  // currencies it lists. A country with no land border gets the nearest capitals instead.
  function around(r, linksOf) {
    const item = (o, km, to) => `<li><div class="row"><span class="name"><a href="${o.url}">${esc(o.name)}</a></span>${km != null ? `<span class="km">${T.figKm(km)}</span>` : ''}</div><div class="sub">${r.c.capital && to ? `${T.nbCapitals({ from: esc(r.c.capital), to: esc(to), measured: km != null })}${T.noteSeparator}` : ''}${F.plainList(linksOf(o)) || '—'}</div></li>`;
    const land = r.e.neighbours.filter((n) => n.sovereign && byIso.has(n.iso3));
    if (land.length) {
      return `<section class="section" id="neighbours"><h2>${esc(T.neighboursHeading)} <small>${esc(T.neighboursSub({ n: land.length, others: 0 }))}</small></h2>
<ul class="nbs">${land.map((n) => item(byIso.get(n.iso3), n.capitalKm ?? null, byIso.get(n.iso3).c.capital)).join('')}</ul></section>
`;
    }
    const near = r.c.borders.length ? [] : (r.e.nearestCapitals ?? []).filter((n) => byIso.has(n.iso3));
    if (!near.length) return '';
    return `<section class="section" id="neighbours"><h2>${esc(T.neighboursHeading)} <small>${esc(T.neighboursSub({ n: 0, others: 0 }))}</small></h2>
<p class="note">${esc(T.nbNone)}</p><ul class="nbs">${near.map((n) => item(byIso.get(n.iso3), n.km, byIso.get(n.iso3).c.capital)).join('')}</ul></section>
`;
  }

  // ---------- Languages ----------
  for (const h of langs) {
    const k = h.recs.length, one = k === 1 ? h.recs[0] : null;
    const top = topBy(h.recs, 'population'), largest = topBy(h.recs, 'area');
    const otherLangs = (r) => r.c.languages.filter((n) => n !== h.name).map((n) => { const o = langs.find((x) => x.name === n); return [o.path, o.shown]; });
    const byRegion = D.byRegion(h.recs);
    const paras = [T.languageLead({ name: h.shown, k, total, byRegion, c: one?.ref ?? null, place: one?.place ?? null, source })];
    if (one) {
      const others = otherLangs(one);
      paras.push([
        one.m.population ? T.languageOne({ c: one.ref, population: one.m.population.value, year: one.m.population.year, area: one.m.area.value, name: h.shown }) : T.languageOneNoPop({ c: one.ref, area: one.m.area.value }),
        others.length ? T.languageOthers({ k: others.length, links: anchors(others) }) : null,
      ].filter(Boolean).join(' '));
    } else {
      paras.push([biggest(h.recs), together(h.recs), T.languageNotSpeakers({ name: h.shown })].filter(Boolean).join(' '));
    }
    paras.push(esc(T.languageLimit));
    const t = table({
      cols: [COL.flag, COL.country, COL.population, COL.area, { head: T.languageOtherCol, cls: 'oth hide-s', sort: 'number' }, COL.region],
      rows: h.recs.map((r) => ({ region: r.region, cells: [cell.flag(r), cell.country(r), cell.population(r), cell.area(r), cell.links(otherLangs(r)), cell.region(r)] })),
      caption: T.languageCaption({ wc: wcCaption, wb: SRC.wb.licence }),
    });
    const section = T.languageSection({ name: h.shown, k });
    // One country: its own name in this language, where it is, its people and size, every language and
    // currency it lists; then the languages of the countries around it.
    const native = one ? one.e.nativeNames.filter((n) => n.language === h.name) : [];
    const extra = one ? countryFacts(one, [
      native.length ? fact(T.labelNativeNames, native.map((n) => `${esc(n.official)}${n.common && n.common !== n.official ? ` <span class="yr">${esc(n.common)}</span>` : ''}`).join('<br>'), true) : '',
      one.c.capital ? fact(T.labelCapital, esc(one.c.capital)) : '',
      regionFact(one), peopleFact(one),
      fact(T.labelArea, figure(T.figArea(one.m.area.value))),
      fact(T.labelLanguages, F.plainList(langLinks(one, h.name)), one.c.languages.length > 3),
      one.e.currencies.length ? fact(T.labelCurrency, curLinks(one).join('<br>'), one.e.currencies.length > 2) : '',
    ]) + around(one, (o) => langLinks(o)) : '';
    page('language', LANG, {
      url: h.path, crumb: L.heading(h.shown), extra, modified: D.generated,
      title: L.heading(fitTitle(T.languageTitle, { name: h.shown, k, c: one?.ref ?? null })),
      desc: fitDesc(h.path, ...tiers(T.languageDesc, { name: h.shown, k, total, c: one?.ref ?? null, first: firstNames(h.recs), population: one?.m.population?.value ?? null, year: one?.m.population?.year })),
      about: { '@type': 'Language', name: h.shown }, listName: section, members: h.recs,
      headL: esc(T.languageHead({ k })), headR: source, h1: L.heading(h.shown), deck: T.languageDeck({ k, c: one?.ref ?? null }),
      cells: [[T.cellCountries, T.ofTotalHtml({ n: k, total })], [T.cellRegions, `${byRegion.length}`], [T.cellMostPeople, top ? esc(top.name) : '—'], [T.cellLargest, esc(largest.name)]],
      paras, table: t, section, sectionSub: T.sortAZ,
      side: [...siblingBlocks(h, langs, { alongside: T.languageAlongside({ name: h.shown }), moreOf: (place) => T.languageMoreOf({ place }) }), block(T.hubRelatedLists, related(['countries-by-population', 'countries-by-area', 'capital-cities', 'flags-of-the-world']))],
      sources: [wcSrc(T.languageWcWhat), ...(one && one.e.currencies.length ? [wcSrc(T.labelCurrency)] : []), wbPop, flagsSrc, retrieved(D.retrieved)],
    });
  }
  {
    const ordered = mostFirst(langs), top = ordered[0];
    indexPage('languages-index', LANG, {
      title: T.languagesTitle, h1: T.languagesH1, deck: T.languagesDeck({ total }), headL: T.languagesHead({ n: langs.length }), modified: D.generated,
      desc: fitDesc(LANGUAGES_INDEX, ...tiers(T.languagesDesc, { n: langs.length, total, top: ordered.slice(0, 3).map((h) => ({ name: h.shown, k: h.recs.length })) })),
      lead: T.languagesLead({ n: langs.length, total, href: top.path, top: top.shown, topK: top.recs.length, single: langs.filter((h) => h.recs.length === 1).length, source }),
      second: T.languagesSecond, section: T.languagesSection, sectionSub: T.mostCountriesFirst,
      items: ordered.map((h) => ({ url: h.path, label: L.heading(h.shown), fig: T.hubCountries({ k: h.recs.length }), sub: firstNames(h.recs, 4) })),
      sources: [wcSrc(T.languageWcWhat), retrieved(D.retrieved)],
    });
  }

  // ---------- Currencies ----------
  const currencyOf = (o) => ({ name: o.shown, en: o.name, code: o.code, symbol: o.symbol ?? null });
  const curLabel = (o) => T.currencyLabel({ currency: currencyOf(o) });
  for (const h of curs) {
    const k = h.recs.length, one = k === 1 ? h.recs[0] : null;
    const topGdp = topBy(h.recs, 'gdp'), topPop = topBy(h.recs, 'population');
    const currency = currencyOf(h);
    const otherCurs = (r) => r.e.currencies.filter((x) => x.name !== h.name).map((x) => { const o = curs.find((z) => z.name === x.name); return [o.path, curLabel(o)]; });
    const byRegion = D.byRegion(h.recs);
    const paras = [T.currencyLead({ currency, k, total, byRegion, c: one?.ref ?? null, place: one?.place ?? null, source })];
    if (one) {
      const others = otherCurs(one);
      paras.push([
        one.m.gdp ? T.currencyOne({ c: one.ref, gdp: one.m.gdp.value, year: one.m.gdp.year, population: one.m.population.value, populationYear: one.m.population.year }) : T.currencyOneNoGdp({ c: one.ref, population: one.m.population?.value ?? null, populationYear: one.m.population?.year }),
        others.length ? T.currencyOthers({ k: others.length, links: anchors(others) }) : null,
      ].filter(Boolean).join(' '));
    } else if (topGdp && topPop) {
      paras.push(T.currencyEconomy({ top: topGdp.ref, gdp: topGdp.m.gdp.value, year: topGdp.m.gdp.year, populous: topPop.ref, population: topPop.m.population.value, populationYear: topPop.m.population.year }));
    }
    paras.push(esc(T.currencyLimit));
    const t = table({
      cols: [COL.flag, COL.country, COL.gdp, { ...COL.population, cls: 'r hide-s' }, { head: T.currencyOtherCol, cls: 'oth hide-s', sort: 'number' }, COL.region],
      rows: h.recs.map((r) => ({ region: r.region, cells: [cell.flag(r), cell.country(r), cell.gdp(r), cell.population(r), cell.links(otherCurs(r)), cell.region(r)] })),
      caption: T.currencyCaption({ wc: wcCaption, wb: SRC.wb.licence }),
    });
    const section = T.currencySection({ currency, k });
    // One country: the currency with its code and symbol, the economy behind it (GDP, GDP per head and the
    // inflation rate, each with its year), the country's languages; then the currencies of the countries around it.
    const inflation = one?.f.inflationPct ?? null, inflationList = listOfFact.get('inflationPct');
    const perHead = one?.m.gdpPerCapita ?? null;
    const extra = one ? countryFacts(one, [
      fact(T.labelCurrency, curLinks(one, h.name).join('<br>'), one.e.currencies.length > 1),
      one.c.capital ? fact(T.labelCapital, esc(one.c.capital)) : '',
      regionFact(one), peopleFact(one),
      one.m.gdp ? fact(T.measure_gdp, figure(T.figUsd(one.m.gdp.value), one.m.gdp.year)) : '',
      perHead ? fact(T.measure_gdpPerCapita, figure(T.figUsd(perHead.value), perHead.year)) : '',
      inflation && T.factRow_inflationPct ? fact(T.factRow_inflationPct, `${inflationList ? `<a href="${listPath(inflationList.slug)}">` : ''}${figure(T.factFig_inflationPct(inflation.value), inflation.year)}${inflationList ? '</a>' : ''}`) : '',
      fact(T.labelLanguages, F.plainList(langLinks(one)), one.c.languages.length > 3),
    ]) + around(one, (o) => curLinks(o)) : '';
    page('currency', CUR, {
      url: h.path, crumb: L.heading(h.shown), extra, modified: D.generated,
      title: L.heading(fitTitle(T.currencyTitle, { currency, k, c: one?.ref ?? null })),
      desc: fitDesc(h.path, ...tiers(T.currencyDesc, { currency, k, total, c: one?.ref ?? null, first: firstNames(h.recs) })),
      about: { '@type': 'Thing', name: h.shown, alternateName: h.code }, listName: section, members: h.recs,
      headL: esc(T.currencyHead({ k })), headR: source, h1: L.heading(h.shown), deck: T.currencyDeck({ currency, k, c: one?.ref ?? null }),
      cells: [[T.cellCountries, T.ofTotalHtml({ n: k, total })], [T.cellIsoCode, esc(h.code)], [T.cellLargestEconomy, topGdp ? esc(topGdp.name) : '—'], [T.cellMostPeople, topPop ? esc(topPop.name) : '—']],
      paras, table: t, section, sectionSub: T.sortAZ,
      side: [...siblingBlocks(h, curs, { alongside: T.currencyAlongside({ currency }), moreOf: (place) => T.currencyMoreOf({ place }) }, curLabel), block(T.hubRelatedLists, related(['countries-by-gdp', 'countries-by-gdp-per-capita', 'countries-by-inflation-rate', 'countries-by-population']))],
      sources: [
        wcSrc(T.currencyWcWhat), ...(one ? [wcSrc(T.labelLanguages)] : []), T.hubSourceGdpPopulation({ link: srcLink(SRC.wb), licence: licLink(SRC.wb) }),
        ...(one && (perHead || inflation) ? [T.sourceLine({ what: F.list([perHead ? T.measure_gdpPerCapita : null, inflation ? T.factRow_inflationPct : null].filter(Boolean)), link: srcLink(SRC.wb), licence: licLink(SRC.wb) })] : []),
        flagsSrc, retrieved(D.retrieved),
      ],
    });
  }
  {
    const ordered = mostFirst(curs), top = ordered[0];
    indexPage('currencies-index', CUR, {
      title: T.currenciesTitle, h1: T.currenciesH1, deck: T.currenciesDeck({ total }), headL: T.currenciesHead({ n: curs.length }), modified: D.generated,
      desc: fitDesc(CURRENCIES_INDEX, ...tiers(T.currenciesDesc, { n: curs.length, total, top: ordered.slice(0, 3).map((h) => ({ currency: currencyOf(h), k: h.recs.length })) })),
      lead: T.currenciesLead({ n: curs.length, total, href: top.path, top: currencyOf(top), topK: top.recs.length, single: curs.filter((h) => h.recs.length === 1).length, source }),
      second: T.currenciesSecond, section: T.currenciesSection, sectionSub: T.mostCountriesFirst,
      items: ordered.map((h) => ({ url: h.path, label: L.heading(curLabel(h)), fig: T.hubCountries({ k: h.recs.length }), sub: firstNames(h.recs, 4) })),
      sources: [wcSrc(T.currencyWcWhat), retrieved(D.retrieved)],
    });
  }

  // ---------- Organisations ----------
  const wikidataLic = `<span>(<a href="${CC0}">${esc(SRC.wd.licence)}</a>)</span>`;
  for (const o of orgs) {
    const k = o.recs.length;
    const top = topBy(o.recs, 'population'), largest = topBy(o.recs, 'area');
    const mine = new Set(o.members);
    const shares = orgs.filter((x) => x !== o).map((x) => [x, x.members.filter((i) => mine.has(i)).length]);
    const sharing = shares.filter(([, n]) => n).sort((a, b) => b[1] - a[1] || byShown(a[0], b[0]));
    const apart = shares.filter(([, n]) => !n).map(([x]) => x).sort(byShown);
    const byRegion = D.byRegion(o.recs);
    const paras = [
      `${esc(T.organisationLead({ name: o.shown, full: o.full, k, total, byRegion }))} ${esc(T.organisationSource({ date: D.factsRetrieved }))}`,
      [biggest(o.recs), together(o.recs)].filter(Boolean).join(' '),
      o.also ? esc(o.also) : null,
    ].filter(Boolean);
    const t = table({
      cols: [COL.flag, COL.country, COL.population, COL.area, COL.region],
      rows: o.recs.map((r) => ({ region: r.region, cells: [cell.flag(r), cell.country(r), cell.population(r), cell.area(r), cell.region(r)] })),
      caption: T.organisationCaption({ wc: wcCaption, wb: SRC.wb.licence }),
    });
    const section = T.organisationSection({ name: o.shown, k });
    page('organisation', ORGF, {
      url: o.path, crumb: o.shown, modified: D.factsGenerated,
      title: fitTitle(T.organisationTitle, { name: o.shown, k }),
      desc: fitDesc(o.path, ...tiers(T.organisationDesc, { name: o.shown, full: o.full, k, total, byRegion, first: firstNames(o.recs) })),
      about: { '@type': 'Organization', name: o.full ?? o.shown, ...(o.full ? { alternateName: o.shown } : {}), sameAs: `https://www.wikidata.org/wiki/${o.qid}` },
      listName: section, members: o.recs,
      headL: esc(T.organisationHead({ k })), headR: esc(SRC.wd.short), h1: o.shown, deck: T.organisationDeck({ full: o.full, k, date: D.factsRetrieved }),
      cells: [[T.cellMemberCountries, T.ofTotalHtml({ n: k, total })], [T.cellRegions, `${byRegion.length}`], [T.cellMostPeople, top ? esc(top.name) : '—'], [T.cellLargest, esc(largest.name)]],
      paras, table: t, section, sectionSub: T.sortAZ,
      side: [
        sharing.length ? `<h3 class="also">${esc(T.organisationShares({ name: o.shown }))}</h3><ul class="lnav">${sharing.map(([x, n]) => `<li><a href="${x.path}">${esc(x.shown)} <span class="num">${esc(T.organisationShared({ k: n }))}</span></a></li>`).join('')}</ul>` : '',
        block(T.organisationSharesNone, apart.map((x) => [x.path, x.shown])),
        block(T.hubRelatedLists, related(['countries-by-population', 'countries-by-gdp', 'countries-by-area', 'countries-by-gdp-per-capita'])),
      ],
      sources: [
        T.sourceLine({ what: T.organisationWhat({ qid: o.qid }), link: `<a href="https://www.wikidata.org/wiki/${o.qid}">${esc(SRC.wd.name)}</a>`, licence: wikidataLic }),
        wcSrc(T.hubOrgWcWhat), wbPop, flagsSrc, `${T.hubRetrievedTwo({ membership: D.factsRetrieved, rest: D.retrieved })} ${T.hubComputed}`,
      ],
    });
  }
  {
    const ordered = mostFirst(orgs);
    indexPage('organisations-index', ORGF, {
      title: T.organisationsTitle, h1: T.organisationsH1, deck: T.organisationsDeck({ n: orgs.length }), headL: T.organisationsHead({ n: orgs.length }), modified: D.factsGenerated,
      desc: fitDesc(ORGANISATIONS_INDEX, ...tiers(T.organisationsDesc, { n: orgs.length, names: ordered.map((o) => o.shown) })),
      lead: esc(T.organisationsLead({ n: orgs.length, total, date: D.factsRetrieved })),
      second: T.organisationsSecond, section: T.organisationsSection, sectionSub: T.mostMembersFirst,
      items: ordered.map((o) => ({ url: o.path, label: o.shown, fig: T.organisationMembers({ k: o.recs.length }), sub: T.organisationSub({ full: o.full, regions: T.inRegionsText({ byRegion: D.byRegion(o.recs) }) }) })),
      sources: [T.sourceLine({ what: T.organisationWhatAll, link: srcLink(SRC.wd), licence: wikidataLic }), retrieved(D.factsRetrieved)],
    });
  }
  return pages;
}
