// The /lists/ family: an index and one page per entry in LISTS (urls.mjs). Every figure is computed from
// data/countries.json and data/encyclopedia.json at build time; every word comes from the page catalog
// (tools/i18n/<code>.mjs): this file works out what a list says and hands the data to the catalog's sentences.
import { SITE, MIN_RANK_YEAR, REGIONS, esc, distanceKm } from '../encyclopedia/lib.mjs';
import { LISTS, LISTS_INDEX, COMPARE_INDEX, listPath, listLabel, comparePath } from './urls.mjs';
import { ICON, breadcrumbLd, author, srcLink, licLink } from './chrome.mjs';
import { yearsOf, sum, median, fitDesc } from './data.mjs';
import { GROUPS } from '../facts/registry.mjs';
import { buildFactLists } from './factlists.mjs';
import { tiers } from '../i18n/data.mjs';

const WB_CODE = { population: 'SP.POP.TOTL', gdp: 'NY.GDP.MKTP.CD', gdpPerCapita: 'NY.GDP.PCAP.CD', lifeExpectancy: 'SP.DYN.LE00.IN' };
const indicatorUrl = (code) => `https://data.worldbank.org/indicator/${code}`;

const flagImg = (r, w = 24, h = 18, alt = '') => (r.flag ? `<img src="${r.flag}" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy">` : '');
const num = (s) => `<span class="num">${s}</span>`;
const yr = (y) => (y ? ` <span class="yr">${y}</span>` : '');

export function buildLists(D, assets, C) {
  const { recs, SRC, T, F, L } = D;
  const { head, mast, colophon, crumbs, webSite, sourcesFooter } = C;
  const label = (l) => listLabel(T, l);
  const listBySlug = new Map(LISTS.map((l) => [l.slug, l]));
  const listById = new Map(LISTS.filter((l) => l.id).map((l) => [l.id, l]));
  const pages = [];
  const index = []; // one row per list for /lists/

  const byName = (a, b) => F.compare(a.name, b.name);
  const ranked = (key) => recs.filter((r) => r.m[key] && !r.m[key].stale)
    .sort((a, b) => a.rank[key] - b.rank[key] || b.m[key].value - a.m[key].value || byName(a, b));
  const staleOf = (key) => recs.filter((r) => r.m[key]?.stale).sort((a, b) => b.m[key].value - a.m[key].value);
  const missingOf = (key) => recs.filter((r) => !r.m[key]);
  const v = (r, key) => r.m[key].value;
  const y = (r, key) => r.m[key].year;
  const refs = (list) => list.map((r) => r.ref);
  const source = esc(SRC.wc.short), sourceName = esc(SRC.wc.name);

  // ---------- Shared furniture ----------

  // Every list, grouped: the twelve written here first, then the fact lists by the group of their fact.
  const LIST_GROUPS = ['core', ...GROUPS].map((g) => [g, LISTS.filter((l) => l.group === g)]).filter(([, ls]) => ls.length);
  const otherLists = (current) => LIST_GROUPS.map(([g, ls]) => `<h3 class="also">${esc(T[`group_${g}`])}</h3><ul class="lnav">${ls.map((l) => `<li><a href="${listPath(l.slug)}"${l.slug === current ? ' aria-current="page"' : ''}>${esc(label(l))}</a></li>`).join('')}</ul>`).join('\n');
  const allCountryPages = T.navAllCountries({ n: 195 });
  const sideCard = (current) => `<aside class="side block" aria-label="${esc(T.listsMore)}">
<div class="tb-head"><span>${esc(T.listsMore)}</span><span>${esc(T.sheets({ n: LISTS.length }))}</span></div>
<div class="tb-body">
${otherLists(current)}
<div class="actions"><a class="btn" href="${COMPARE_INDEX}">${esc(T.listsCompareTwo)}</a><a class="btn" href="/countries/">${esc(allCountryPages)}</a></div>
</div>
</aside>`;
  const actions = (primary, secondary = []) => `<div class="actions actions--after"><a class="btn btn--go" href="${primary[0]}">${ICON[primary[2] ?? 'play']}${esc(primary[1])}</a>${secondary.length ? `<div class="btn-pair">${secondary.map(([href, text, icon]) => `<a class="btn" href="${href}">${ICON[icon ?? 'globe']}${esc(text)}</a>`).join('')}</div>` : ''}</div>`;

  // What assets/reference.js prints when it adds the sort and filter controls. English is the script's own
  // default, so an English table carries no attribute; the other languages hand their words over here.
  const REGION_LABELS = Object.fromEntries(REGIONS.map((r) => [r, D.L.regionName(r)]));
  const enhance = D.L.isDefault ? ' data-enhance' : ` data-enhance data-words="${esc(JSON.stringify({ all: T.toolsAll, region: T.toolsRegion, name: T.toolsName, country: T.toolsCountry, capital: T.toolsCapital, shown: T.toolsShown({ shown: '{shown}', total: '{total}' }), regions: REGION_LABELS }))}"`;

  // cols: [{ head, sub, cls, sort, row }]; rows: [{ region, cells: [{ html, sort }] }]
  // `multi`: more than one figure column, so on phones a year drops under its figure instead of widening the row.
  // `tight`: a table of text columns that gives up its flags on the narrowest phones rather than scroll sideways.
  function table({ cols, rows, caption, multi = false, tight = false }) {
    const th = cols.map((c) => `<th scope="col"${c.cls ? ` class="${c.cls}"` : ''}${c.sort ? ` data-sort-type="${c.sort}"` : ''}>${c.head}${c.sub ? `<span class="src">${c.sub}</span>` : ''}</th>`).join('');
    const tr = rows.map((r) => `<tr data-region="${esc(r.region)}">${r.cells.map((cell, i) => {
      const c = cols[i];
      const attrs = `${c.cls ? ` class="${c.cls}"` : ''}${cell.sort != null ? ` data-sort="${esc(cell.sort)}"` : ''}`;
      return c.row ? `<th scope="row"${attrs}>${cell.html}</th>` : `<td${attrs}>${cell.html}</td>`;
    }).join('')}</tr>`).join('\n');
    return `<div class="table-wrap"><table class="ruled ctable rtable${multi ? ' multi' : ''}${tight ? ' tight' : ''}"${enhance}><caption>${caption}</caption><thead><tr>${th}</tr></thead><tbody>\n${tr}\n</tbody></table></div>`;
  }
  const COL = {
    rank: { head: T.colRank, cls: 'rk', sort: 'number' },
    flag: { head: `<span class="sr-only">${T.colFlag}</span>`, cls: 'flagcell' },
    country: { head: T.colCountry, cls: 'cn', sort: 'text', row: true },
    region: { head: T.colRegion, cls: 'rg hide-s', sort: 'text' },
  };
  const cell = {
    rank: (n, i) => ({ html: n ?? '—', sort: i + 1 }),
    flag: (r) => ({ html: flagImg(r) }),
    country: (r, extra = '') => ({ html: `<a href="${r.url}">${esc(r.name)}</a>${extra}`, sort: r.name }),
    region: (r) => ({ html: esc(r.regionName), sort: r.regionName }),
    none: () => ({ html: `<span class="nd">${T.noDataLower}</span>`, sort: '' }),
  };

  const wbSource = (keys) => T.listSrcWb({ indicators: keys.filter((k) => WB_CODE[k]).map((k) => `<a href="${indicatorUrl(WB_CODE[k])}">${esc(T[`wbIndicator_${k}`])}</a>`), link: srcLink(SRC.wb), licence: licLink(SRC.wb) });
  const wcSource = (what) => T.sourceLine({ what, link: srcLink(SRC.wc), licence: licLink(SRC.wc) });
  const flagSource = T.sourceFlags({ link: srcLink(SRC.flags), licence: `<span>(${esc(SRC.flags.licence)})</span>` });
  const retrieved = (what) => `${T.retrieved({ date: D.retrieved })} ${what}`;

  // One page. `spec.main` is the HTML between the summary and the sources.
  function add(slugName, spec) {
    const list = listBySlug.get(slugName);
    if (!list) throw new Error(`no list ${slugName} in urls.mjs`);
    const url = listPath(list.slug);
    const name = label(list);
    const crumbItems = [[T.siteName, '/'], [T.navLists, LISTS_INDEX], [name, url]];
    const top10 = spec.items.slice(0, 10);
    const graph = [
      { '@type': 'WebPage', '@id': SITE + url, url: SITE + url, name: spec.title, description: spec.desc, inLanguage: D.L.locale, dateModified: spec.modified ?? D.generated, isPartOf: webSite, author, mainEntity: { '@id': `${SITE}${url}#list` } },
      breadcrumbLd(crumbItems),
      {
        '@type': 'ItemList', '@id': `${SITE}${url}#list`, name, numberOfItems: spec.items.length,
        itemListOrder: spec.order ?? 'https://schema.org/ItemListOrderDescending',
        itemListElement: top10.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: SITE + r.url })),
      },
    ];
    if (spec.dataset) {
      const ds = spec.dataset;
      graph.push({
        '@type': 'Dataset', '@id': `${SITE}${url}#dataset`, name: ds.name ?? name, description: ds.description, url: SITE + url, inLanguage: D.L.locale,
        isAccessibleForFree: true, dateModified: spec.modified ?? D.generated, creator: author, license: ds.sources.map((s) => s.licenceUrl),
        ...(ds.variable ? { variableMeasured: ds.variable } : {}),
        ...(ds.coverage ? { temporalCoverage: ds.coverage } : {}),
        isBasedOn: ds.sources.map((s) => ({ '@type': 'Dataset', name: s.title, url: s.url, license: s.licenceUrl, publisher: { '@type': 'Organization', name: s.publisher } })),
        citation: ds.sources.map((s) => `${s.publisher}${F.colon}${s.title} (${s.licence})`).join('; '),
      });
    }
    const body = `
${mast(LISTS_INDEX)}
<main class="page">
${crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>${spec.headL}</span><span>${spec.headR}</span></div>
<div class="tb-body"><h1 class="list">${esc(name)}</h1><p class="deck">${spec.deck}</p></div>
<dl class="tb-cells">${spec.cells.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl>
</header>
<div class="grid grid--ref">
<section class="prose measure${spec.wide ? ' wide' : ''}" aria-label="${esc(T.summaryLabel)}">${spec.paras.map((p, k) => `<p${k === 0 ? ' class="lead"' : ''}>${p}</p>`).join('')}
${actions(spec.cta[0], spec.cta.slice(1))}</section>
${spec.main}
${spec.wide ? `<nav class="section wide" aria-label="${esc(T.listsMore)}"><h2>${esc(T.listsMore)}</h2>${otherLists(list.slug)}<div class="actions actions--after"><div class="btn-pair"><a class="btn" href="${COMPARE_INDEX}">${esc(T.listsCompareTwo)}</a><a class="btn" href="/countries/">${esc(allCountryPages)}</a></div></div></nav>` : sideCard(list.slug)}
${sourcesFooter(spec.sources)}
</div>
</main>
${colophon}`;
    pages.push({ url, title: spec.title, desc: spec.desc, kind: 'list', html: head({ title: spec.title, desc: spec.desc, url, jsonld: { '@context': 'https://schema.org', '@graph': graph }, type: 'article', assets, script: true }) + body });
    index.push({ list, url, fig: spec.indexFig, blurb: spec.indexBlurb });
  }

  // The two ends of the population and the GDP list say what they measure ("Most people" and "Fewest people",
  // "Largest economy" and "Smallest economy") in a language that has the two newer labels; one that does not
  // keeps the general pair on both lists, so the two cells always match.
  const ENDS = {
    population: L.has('cellFewestPeople') ? [T.cellMostPeople, T.cellFewestPeople] : [T.cellLargest, T.cellSmallest],
    gdp: L.has('cellSmallestEconomy') ? [T.cellLargestEconomy, T.cellSmallestEconomy] : [T.cellLargest, T.cellSmallest],
  };
  const wbDs = (key) => ({ publisher: T.srcWb, title: T.datasetWdi({ label: T[`wbIndicator_${key}`], code: WB_CODE[key] }), url: indicatorUrl(WB_CODE[key]), licence: SRC.wb.licence, licenceUrl: SRC.wb.licenceUrl });
  const wcDs = { publisher: T.datasetWcPublisher, title: SRC.wc.name, url: SRC.wc.url, licence: SRC.wc.licence, licenceUrl: SRC.wc.licenceUrl };
  const coverage = (list, key) => { const t = yearsOf(list.map((r) => r.m[key])); return t ? t.replace('–', '/') : null; };
  const staleNote = (key) => {
    const st = staleOf(key), no = missingOf(key);
    const out = [];
    if (st.length) out.push(T.listStale({ items: st.map((r) => ({ c: r.ref, year: y(r, key) })), minYear: MIN_RANK_YEAR }));
    if (no.length) out.push(T.listNoFigure({ measure: key, countries: refs(no) }));
    return out.join(' ');
  };
  const tail = (key, fmt) => [
    ...staleOf(key).map((r) => ({ r, rank: null, fig: `${fmt(r)}${yr(y(r, key))}<span class="src">${T.listStaleCell({ minYear: MIN_RANK_YEAR })}</span>`, sort: v(r, key) })),
    ...missingOf(key).map((r) => ({ r, rank: null, fig: null })),
  ];
  // The standard ranked table: rank, flag, country, one figure with its year, region.
  const rankedTable = ({ key, list, th, sub, fmt, caption, extra }) => {
    const rows = [...list.map((r) => ({ r, rank: r.rank[key], fig: `${fmt(r)}${yr(y(r, key))}`, sort: v(r, key) })), ...tail(key, fmt)];
    return table({
      cols: [COL.rank, COL.flag, COL.country, { head: th, sub, cls: 'r', sort: 'number' }, COL.region],
      rows: rows.map((row, i) => ({ region: row.r.region, cells: [cell.rank(row.rank, i), cell.flag(row.r), cell.country(row.r, extra ? extra(row.r) : ''), row.fig ? { html: row.fig, sort: row.sort } : cell.none(), cell.region(row.r)] })),
      caption,
    });
  };
  const section = (title, small, inner) => `<section class="section" id="list"><h2>${title} <small>${small}</small></h2>\n${inner}</section>`;
  const checkDesc = (slugName, ...cands) => fitDesc(`/lists/ ${slugName}`, ...cands);
  const descOf = (id, fn, d) => checkDesc(id, ...tiers(fn, d));
  const cta = (id) => [listPath(listById.get(id).slug), T[`ctaList_${id}`], 'flag'];
  const nbLinks = (r) => (r.nbs.length ? `<span class="src nbl">${r.nbs.map((o) => `<a href="${comparePath(r.c, o.c)}">${esc(o.name)}</a>`).join(', ')}</span>` : '');

  // ---------- Countries by population ----------
  {
    const key = 'population', list = ranked(key), N = list.length, [top, second] = list, bottom = list.at(-1);
    const vals = list.map((r) => v(r, key)), med = median(vals), yrs = yearsOf(list.map((r) => r.m[key]));
    const over100 = vals.filter((x) => x > 1e8).length, under1 = vals.filter((x) => x < 1e6).length, no = missingOf(key);
    const d = {
      n: N, total: recs.length, top: top.ref, second: second.ref, bottom: bottom.ref, topValue: v(top, key), secondValue: v(second, key), bottomValue: v(bottom, key),
      topYear: y(top, key), secondYear: y(second, key), bottomYear: y(bottom, key), years: yrs, median: med, over100, under1, missing: refs(no), licence: SRC.wb.licence,
    };
    const paras = [T.listP1_population(d), T.listP2_population(d)];
    if (no.length) paras.push(T.listP3_population(d));
    add('countries-by-population', {
      title: T.listTitle_population(d),
      desc: descOf(key, T.listDesc_population, d),
      headL: T.listHeadRanked({ n: N }), headR: `${T.srcWb} · ${yrs}`,
      deck: T.listDeck_population,
      cells: [[ENDS.population[0], `${esc(top.name)} <small>${T.figPeople(v(top, key))}</small>`], [ENDS.population[1], `${esc(bottom.name)} <small>${F.int(v(bottom, key))}</small>`], [T.cellMedian, T.figPeople(med)], [T.cellOver100Million, `${over100}`]],
      paras, cta: [['/higher-or-lower/population/', T.ctaHigherLower_population], ['/play/find/', T.ctaFindCountry, 'globe'], cta('density')],
      main: section(T.allCountries({ n: recs.length }), T.listOrder_population, rankedTable({ key, list, th: T.measure_population, sub: T.srcWb, fmt: (r) => num(F.int(v(r, key))), caption: T.listCaption_population(d) })),
      sources: [wbSource([key]), retrieved(T.listComputed_counts)],
      items: list, dataset: { description: T.listDataset_population(d), variable: T.wbIndicator_population, coverage: coverage(list, key), sources: [wbDs(key)] },
      indexFig: T.listFigRanked({ n: N }), indexBlurb: T.listBlurb_population(d),
    });
  }

  // ---------- Countries by area ----------
  {
    const key = 'area', list = ranked(key), N = list.length, [top, second] = list, bottom = list.at(-1);
    const vals = list.map((r) => v(r, key)), med = median(vals), total = sum(vals);
    const big = list.filter((r) => v(r, key) > 1e6), share = (sum(big.map((r) => v(r, key))) / total) * 100;
    const d = {
      n: N, top: top.ref, second: second.ref, bottom: bottom.ref, topValue: v(top, key), secondValue: v(second, key), bottomValue: v(bottom, key),
      ratio: v(top, key) / v(second, key), median: med, big: big.length, share, source, sourceName, licence: SRC.wc.licence,
    };
    add('countries-by-area', {
      title: T.listTitle_area(d),
      desc: descOf(key, T.listDesc_area, d),
      headL: T.listHeadRanked({ n: N }), headR: source,
      deck: T.listDeck_area,
      cells: [[T.cellLargest, `${esc(top.name)} <small>${T.figArea(v(top, key))}</small>`], [T.cellSmallest, `${esc(bottom.name)} <small>${T.figArea(v(bottom, key))}</small>`], [T.cellMedian, T.figArea(med)], [T.cellOver1MillionKm2, `${big.length}`]],
      paras: [T.listP1_area(d), T.listP2_area(d)],
      cta: [['/higher-or-lower/area/', T.ctaHigherLower_area], cta('smallest'), ['/play/find/', T.ctaFindCountry, 'globe']],
      main: section(T.allCountries({ n: N }), T.listOrder_area, rankedTable({ key, list, th: T.colAreaKm2, sub: source, fmt: (r) => num(D.areaNum(v(r, key))), caption: T.listCaption_area(d) })),
      sources: [wcSource(T.listWcWhat_area), retrieved(T.listComputed_shares)],
      items: list, dataset: { description: T.listDataset_area(d), variable: T.listVariable_area, sources: [wcDs] },
      indexFig: T.listFigRanked({ n: N }), indexBlurb: T.listBlurb_area(d),
    });
  }

  // ---------- Countries by GDP ----------
  {
    const key = 'gdp', list = ranked(key), N = list.length, [top, second] = list, bottom = list.at(-1);
    const vals = list.map((r) => v(r, key)), med = median(vals), yrs = yearsOf(list.map((r) => r.m[key]));
    const trillion = vals.filter((x) => x > 1e12).length;
    const d = {
      n: N, top: top.ref, second: second.ref, bottom: bottom.ref, topValue: v(top, key), secondValue: v(second, key), bottomValue: v(bottom, key),
      topYear: y(top, key), secondYear: y(second, key), bottomYear: y(bottom, key), ratio: v(top, key) / v(second, key), years: yrs, median: med, trillion,
      licence: SRC.wb.licence, minYear: MIN_RANK_YEAR,
    };
    const paras = [T.listP1_gdp(d), T.listP2_gdp(d)];
    const note = staleNote(key);
    if (note) paras.push(note);
    add('countries-by-gdp', {
      title: T.listTitle_gdp(d),
      desc: descOf(key, T.listDesc_gdp, d),
      headL: T.listHeadRanked({ n: N }), headR: `${T.srcWb} · ${yrs}`,
      deck: T.listDeck_gdp,
      cells: [[ENDS.gdp[0], `${esc(top.name)} <small>${T.figUsd(v(top, key))}</small>`], [ENDS.gdp[1], `${esc(bottom.name)} <small>${T.figUsd(v(bottom, key))}</small>`], [T.cellMedian, T.figUsd(med)], [T.cellOverTrillion, `${trillion}`]],
      paras, cta: [['/higher-or-lower/economy/', T.ctaHigherLower_economy], cta('gdpPerCapita'), ['/play/find/', T.ctaFindCountry, 'globe']],
      main: section(T.allCountries({ n: recs.length }), T.listOrder_gdp, rankedTable({ key, list, th: T.measure_gdp, sub: T.colGdpSub, fmt: (r) => num(F.int(v(r, key) / 1e6)), caption: T.listCaption_gdp(d) })),
      sources: [wbSource([key]), retrieved(T.listComputed_counts)],
      items: list, dataset: { description: T.listDataset_gdp(d), variable: T.wbIndicator_gdp, coverage: coverage(list, key), sources: [wbDs(key)] },
      indexFig: T.listFigRanked({ n: N }), indexBlurb: T.listBlurb_gdp(d),
    });
  }

  // ---------- Countries by GDP per capita ----------
  {
    const key = 'gdpPerCapita', list = ranked(key), N = list.length, [top, second] = list, bottom = list.at(-1);
    const vals = list.map((r) => v(r, key)), med = median(vals), yrs = yearsOf(list.map((r) => r.m[key]));
    const rich = vals.filter((x) => x > 50000).length, poor = vals.filter((x) => x < 1000).length;
    const d = {
      n: N, top: top.ref, second: second.ref, bottom: bottom.ref, topValue: v(top, key), secondValue: v(second, key), bottomValue: v(bottom, key),
      topYear: y(top, key), secondYear: y(second, key), bottomYear: y(bottom, key), years: yrs, median: med, rich, poor, licence: SRC.wb.licence, minYear: MIN_RANK_YEAR,
    };
    const paras = [T.listP1_gdpPerCapita(d), T.listP2_gdpPerCapita(d)];
    const note = staleNote(key);
    if (note) paras.push(note);
    add('countries-by-gdp-per-capita', {
      title: T.listTitle_gdpPerCapita(d),
      desc: descOf(key, T.listDesc_gdpPerCapita, d),
      headL: T.listHeadRanked({ n: N }), headR: `${T.srcWb} · ${yrs}`,
      deck: T.listDeck_gdpPerCapita,
      cells: [[T.cellHighest, `${esc(top.name)} <small>${T.figUsd(v(top, key))}</small>`], [T.cellLowest, `${esc(bottom.name)} <small>${T.figUsd(v(bottom, key))}</small>`], [T.cellMedian, T.figUsd(med)], [T.cellOver50000, `${rich}`]],
      paras, cta: [['/higher-or-lower/economy/', T.ctaHigherLower_economy], cta('gdp'), cta('lifeExpectancy')],
      main: section(T.allCountries({ n: recs.length }), T.listOrder_gdpPerCapita, rankedTable({ key, list, th: T.measure_gdpPerCapita, sub: T.colGdpPerCapitaSub, fmt: (r) => num(F.int(v(r, key))), caption: T.listCaption_gdpPerCapita(d) })),
      sources: [wbSource([key]), retrieved(T.listComputed_counts)],
      items: list, dataset: { description: T.listDataset_gdpPerCapita(d), variable: T.wbIndicator_gdpPerCapita, coverage: coverage(list, key), sources: [wbDs(key)] },
      indexFig: T.listFigRanked({ n: N }), indexBlurb: T.listBlurb_gdpPerCapita(d),
    });
  }

  // ---------- Countries by population density ----------
  {
    const key = 'density', list = ranked(key), N = list.length, [top, second] = list, bottom = list.at(-1);
    const vals = list.map((r) => v(r, key)), med = median(vals), yrs = yearsOf(list.map((r) => r.m[key]));
    const dense = vals.filter((x) => x > 1000).length, thin = vals.filter((x) => x < 10).length, no = missingOf(key);
    const d = {
      n: N, top: top.ref, second: second.ref, bottom: bottom.ref, topValue: v(top, key), secondValue: v(second, key), bottomValue: v(bottom, key),
      topYear: y(top, key), years: yrs, median: med, dense, thin, missing: refs(no), source, sourceName, licence: SRC.wb.licence, wcLicence: SRC.wc.licence,
    };
    const paras = [T.listP1_density(d), T.listP2_density(d)];
    if (no.length) paras.push(T.listP3_density(d));
    add('countries-by-population-density', {
      title: T.listTitle_density(d),
      desc: descOf(key, T.listDesc_density, d),
      headL: T.listHeadRanked({ n: N }), headR: `${T.srcWb} · ${source}`,
      deck: T.listDeck_density,
      cells: [[T.cellDensest, `${esc(top.name)} <small>${D.densityStr(v(top, key))}</small>`], [T.cellThinnest, `${esc(bottom.name)} <small>${D.densityStr(v(bottom, key))}</small>`], [T.cellMedian, `${D.densityStr(med)} <small>${T.unitPerKm2}</small>`], [T.cellOver1000PerKm2, `${dense}`]],
      paras, cta: [['/higher-or-lower/density/', T.ctaHigherLower_density], cta('population'), cta('area')],
      main: section(T.allCountries({ n: recs.length }), T.listOrder_density, rankedTable({ key, list, th: T.colPeoplePerKm2, sub: T.colPopulationYear, fmt: (r) => num(D.densityStr(v(r, key))), caption: T.listCaption_density(d) })),
      sources: [wbSource(['population']), wcSource(T.listWcWhat_area), retrieved(T.listComputed_density)],
      items: list, dataset: { description: T.listDataset_density(d), variable: T.listVariable_density, coverage: coverage(list, key), sources: [wbDs('population'), wcDs] },
      indexFig: T.listFigRanked({ n: N }), indexBlurb: T.listBlurb_density(d),
    });
  }

  // ---------- Countries by life expectancy ----------
  {
    const key = 'lifeExpectancy', list = ranked(key), N = list.length, bottomV = v(list.at(-1), key);
    const tops = list.filter((r) => r.rank[key] === 1), bottoms = list.filter((r) => v(r, key) === bottomV);
    const top = tops[0], bottom = bottoms[0];
    const vals = list.map((r) => v(r, key)), med = median(vals), yrs = yearsOf(list.map((r) => r.m[key]));
    const eighty = vals.filter((x) => x >= 80).length, sixty = vals.filter((x) => x < 60).length, no = missingOf(key);
    const d = {
      n: N, tops: refs(tops), bottoms: refs(bottoms), top: top.ref, bottom: bottom.ref, topValue: v(top, key), bottomValue: bottomV,
      topYear: y(top, key), bottomYear: y(bottom, key), years: yrs, median: med, eighty, sixty, missing: refs(no), licence: SRC.wb.licence,
    };
    const paras = [T.listP1_lifeExpectancy(d), T.listP2_lifeExpectancy(d)];
    if (no.length) paras.push(T.listP3_lifeExpectancy(d));
    add('countries-by-life-expectancy', {
      title: T.listTitle_lifeExpectancy(d),
      desc: descOf(key, T.listDesc_lifeExpectancy, d),
      headL: T.listHeadRanked({ n: N }), headR: `${T.srcWb} · ${yrs}`,
      deck: T.listDeck_lifeExpectancy,
      cells: [[T.cellHighest, `${esc(top.name)} <small>${T.figYears(v(top, key))}</small>`], [T.cellLowest, `${esc(bottom.name)} <small>${T.figYears(bottomV)}</small>`], [T.cellMedian, `${F.fixed(med, 1)} <small>${T.unitYears}</small>`], [T.cell80Years, `${eighty}`]],
      paras, cta: [['/higher-or-lower/life-expectancy/', T.ctaHigherLower_lifeExpectancy], cta('gdpPerCapita'), ['/play/find/', T.ctaFindCountry, 'globe']],
      main: section(T.allCountries({ n: recs.length }), T.listOrder_lifeExpectancy, rankedTable({ key, list, th: T.colYears, sub: T.srcWb, fmt: (r) => num(F.fixed(v(r, key), 1)), caption: T.listCaption_lifeExpectancy(d) })),
      sources: [wbSource([key]), retrieved(T.listComputed_counts)],
      items: list, dataset: { description: T.listDataset_lifeExpectancy(d), variable: T.wbIndicator_lifeExpectancy, coverage: coverage(list, key), sources: [wbDs(key)] },
      indexFig: T.listFigRanked({ n: N }), indexBlurb: T.listBlurb_lifeExpectancy(d),
    });
  }

  // ---------- Countries by number of neighbours ----------
  {
    const key = 'neighbours', list = ranked(key), N = list.length;
    const tops = list.filter((r) => r.rank[key] === 1), topN = v(tops[0], key);
    const nextN = v(list[tops.length], key), nexts = list.filter((r) => v(r, key) === nextN);
    const vals = list.map((r) => v(r, key)), med = median(vals);
    const none = vals.filter((x) => x === 0).length, one = vals.filter((x) => x === 1).length;
    const others = [...new Map(recs.flatMap((r) => r.otherAreas).map((o) => [o.iso3, o.name])).values()].sort((a, b) => F.compare(a, b));
    const d = { n: N, tops: refs(tops), nexts: refs(nexts), topValue: topN, nextValue: nextN, none, one, median: med, others: others.map(esc), source, sourceName, licence: SRC.wc.licence };
    add('countries-by-number-of-neighbours', {
      title: T.listTitle_neighbours(d),
      desc: descOf(key, T.listDesc_neighbours, d),
      headL: T.listHeadRanked({ n: N }), headR: source,
      deck: T.listDeck_neighbours(d),
      cells: [[T.cellMost, `${tops.map((r) => esc(r.name)).join(', ')} <small>${topN}</small>`], [T.cellNoNeighbour, `${none}`], [T.cellExactlyOne, `${one}`], [T.cellMedian, Number.isInteger(med) ? `${med}` : F.fixed(med, 1)]],
      paras: [T.listP1_neighbours(d), T.listP2_neighbours(d), T.listP3_neighbours(d)],
      cta: [['/higher-or-lower/neighbours/', T.ctaHigherLower_neighbours], [COMPARE_INDEX, T.listsCompareTwo, 'flag'], ['/learn/', T.ctaLearnCountries, 'globe']],
      main: section(T.allCountries({ n: N }), T.listOrder_neighbours, rankedTable({ key, list, th: T.colNeighbours, sub: source, fmt: (r) => num(v(r, key)), extra: nbLinks, caption: T.listCaption_neighbours(d) })),
      sources: [wcSource(T.listWcWhat_neighbours), retrieved(T.listComputed_borders)],
      items: list, dataset: { description: T.listDataset_neighbours(d), variable: T.listVariable_neighbours, sources: [wcDs] },
      indexFig: T.listFigRanked({ n: N }), indexBlurb: T.listBlurb_neighbours(d),
    });
  }

  // ---------- The smallest countries in the world ----------
  {
    const key = 'area', N = 30;
    const asc = [...recs].sort((a, b) => v(a, key) - v(b, key) || byName(a, b));
    const list = asc.slice(0, N), [top, second] = list, last = list.at(-1);
    const total = sum(list.map((r) => v(r, key)));
    const bigger = asc.slice(N).find((r) => v(r, key) > total);
    const islands = list.filter((r) => r.c.island).length, locked = list.filter((r) => r.c.landlocked).length;
    const fromBottom = (r) => asc.filter((o) => v(o, key) < v(r, key)).length + 1;
    const d = {
      n: N, total: recs.length, top: top.ref, second: second.ref, third: list[2].ref, last: last.ref, topValue: v(top, key), secondValue: v(second, key), thirdValue: v(list[2], key), lastValue: v(last, key),
      sum: total, bigger: bigger ? bigger.ref : null, biggerValue: bigger ? v(bigger, key) : null, biggerFromBottom: bigger ? fromBottom(bigger) : null, islands, landlocked: locked,
      byRegion: D.byRegion(list), source, sourceName, licence: SRC.wc.licence, wbLicence: SRC.wb.licence,
    };
    const rows = list.map((r, i) => ({
      region: r.region,
      cells: [cell.rank(fromBottom(r), i), cell.flag(r), cell.country(r), { html: num(D.areaNum(v(r, key))), sort: v(r, key) },
        r.m.population ? { html: `${num(F.int(r.m.population.value))}${yr(r.m.population.year)}`, sort: r.m.population.value } : cell.none(),
        { html: num(T.figSide(Math.sqrt(v(r, key)))), sort: Math.sqrt(v(r, key)) }, cell.region(r)],
    }));
    add('smallest-countries', {
      title: T.listTitle_smallest(d),
      desc: descOf('smallest', T.listDesc_smallest, d),
      headL: T.listHead_smallest(d), headR: source,
      deck: T.listDeck_smallest(d),
      cells: [[T.cellSmallest, `${esc(top.name)} <small>${T.figArea(v(top, key))}</small>`], [T.cellSecond, `${esc(second.name)} <small>${T.figArea(v(second, key))}</small>`], [T.cellAllTogether({ n: N }), T.figArea(total)], [T.cellIslandCountries, `${islands}`]],
      paras: [T.listP1_smallest(d), T.listP2_smallest(d), T.listP3_smallest(d)],
      cta: [['/higher-or-lower/area/', T.ctaHigherLower_area], [listPath('countries-by-area'), T.ctaList_allArea, 'flag'], ['/play/find/', T.ctaFindCountry, 'globe']],
      main: section(T.listSection_smallest(d), T.listOrder_smallest, table({
        cols: [COL.rank, COL.flag, COL.country, { head: T.colAreaKm2, sub: source, cls: 'r', sort: 'number' }, { head: T.labelPopulation, sub: T.srcWb, cls: 'r hide-s', sort: 'number' }, { head: T.colSquare, sub: T.colSquareSub, cls: 'r', sort: 'number' }, COL.region],
        rows,
        caption: T.listCaption_smallest(d),
      })),
      sources: [wcSource(T.listWcWhat_smallest), wbSource(['population']), retrieved(T.listComputed_squares)],
      items: list, order: 'https://schema.org/ItemListOrderAscending',
      dataset: { name: T.listDatasetName_smallest(d), description: T.listDataset_smallest(d), variable: T.listVariable_area, sources: [wcDs, wbDs('population')] },
      indexFig: T.listFigListed({ n: N }), indexBlurb: T.listBlurb_smallest(d),
    });
  }

  // ---------- Landlocked countries ----------
  {
    const list = recs.filter((r) => r.c.landlocked), N = list.length;
    const byArea = [...list].sort((a, b) => v(b, 'area') - v(a, 'area'));
    const withPop = list.filter((r) => r.m.population && !r.m.population.stale).sort((a, b) => v(b, 'population') - v(a, 'population'));
    const double = list.filter((r) => r.c.borders.length && r.c.borders.every((i) => D.all.get(i)?.landlocked));
    const enclaved = list.filter((r) => r.c.borders.length === 1);
    const absent = REGIONS.filter((reg) => !list.some((r) => r.region === reg));
    const d = {
      n: N, total: recs.length, byRegion: D.byRegion(list), absent: absent.map(D.regionPlace), largest: byArea[0].ref, smallest: byArea.at(-1).ref, populous: withPop[0].ref,
      largestValue: v(byArea[0], 'area'), smallestValue: v(byArea.at(-1), 'area'), populousValue: v(withPop[0], 'population'), populousYear: y(withPop[0], 'population'),
      double: refs(double), enclaved: refs(enclaved), source, sourceName, licence: SRC.wc.licence, wbLicence: SRC.wb.licence,
    };
    const paras = [T.listP1_landlocked(d), T.listP2_landlocked(d)];
    if (double.length) paras.push(T.listP3_landlocked(d));
    paras.push(T.listP4_landlocked(d));
    const rows = list.map((r) => ({
      region: r.region,
      cells: [cell.flag(r), cell.country(r, nbLinks(r)),
        { html: num(r.nbs.length), sort: r.nbs.length }, { html: num(D.areaNum(v(r, 'area'))), sort: v(r, 'area') },
        r.m.population ? { html: `${num(F.int(v(r, 'population')))}${yr(y(r, 'population'))}`, sort: v(r, 'population') } : cell.none(), cell.region(r)],
    }));
    add('landlocked-countries', {
      title: T.listTitle_landlocked(d),
      desc: descOf('landlocked', T.listDesc_landlocked, d),
      headL: T.listHeadOf({ n: N, total: recs.length }), headR: source,
      deck: T.listDeck_landlocked,
      cells: [[T.cellLandlocked, T.ofTotalHtml({ n: N, total: recs.length })], [T.cellLargest, `${esc(byArea[0].name)}`], [T.cellSmallest, `${esc(byArea.at(-1).name)}`], [T.cellMostPeople, `${esc(withPop[0].name)}`]],
      paras, cta: [['/play/find/', T.ctaFindOnGlobe, 'globe'], ['/higher-or-lower/neighbours/', T.ctaHigherLowerNeighboursShort, 'play'], cta('island')],
      main: section(T.listSection_landlocked(d), T.sortAZ, table({
        multi: true,
        cols: [COL.flag, { ...COL.country, head: `${T.colCountry}<span class="src">${T.colLandNeighbours}</span>` }, { head: T.colNeighbours, cls: 'r hide-s', sort: 'number' }, { head: T.colAreaKm2, sub: source, cls: 'r', sort: 'number' }, { head: T.labelPopulation, sub: T.srcWb, cls: 'r', sort: 'number' }, COL.region],
        rows,
        caption: T.listCaption_landlocked(d),
      })),
      sources: [wcSource(T.listWcWhat_landlocked), wbSource(['population']), retrieved(T.listComputed_neighbours)],
      items: list, order: 'https://schema.org/ItemListUnordered',
      indexFig: T.listFigListed({ n: N }), indexBlurb: T.listBlurb_landlocked(d),
    });
  }

  // ---------- Island countries ----------
  {
    const list = recs.filter((r) => r.c.island), N = list.length;
    const byArea = [...list].sort((a, b) => v(b, 'area') - v(a, 'area'));
    const withPop = list.filter((r) => r.m.population && !r.m.population.stale).sort((a, b) => v(b, 'population') - v(a, 'population'));
    const noBorderNotIsland = recs.filter((r) => !r.c.island && r.c.borders.length === 0);
    // Countries named as examples of "has a land border, so not listed": only while the data still says so.
    const examples = ['IDN', 'IRL', 'GBR'].map((i) => D.byIso.get(i)).filter((r) => r && !r.c.island && r.nbs.length);
    const d = {
      n: N, total: recs.length, byRegion: D.byRegion(list), largest: byArea[0].ref, smallest: byArea.at(-1).ref, populous: withPop[0].ref, fewest: withPop.at(-1).ref,
      largestValue: v(byArea[0], 'area'), smallestValue: v(byArea.at(-1), 'area'), populousValue: v(withPop[0], 'population'), populousYear: y(withPop[0], 'population'), fewestValue: v(withPop.at(-1), 'population'),
      examples: refs(examples), noBorder: refs(noBorderNotIsland), source, sourceName, licence: SRC.wc.licence, wbLicence: SRC.wb.licence,
    };
    const rows = list.map((r) => ({
      region: r.region,
      cells: [cell.flag(r), cell.country(r, r.c.subregion ? `<span class="src">${esc(r.c.subregionName)}</span>` : ''), { html: num(D.areaNum(v(r, 'area'))), sort: v(r, 'area') },
        r.m.population ? { html: `${num(F.int(v(r, 'population')))}${yr(y(r, 'population'))}`, sort: v(r, 'population') } : cell.none(),
        r.m.density ? { html: num(D.densityStr(v(r, 'density'))), sort: v(r, 'density') } : cell.none(), cell.region(r)],
    }));
    add('island-countries', {
      title: T.listTitle_island(d),
      desc: descOf('island', T.listDesc_island, d),
      headL: T.listHeadOf({ n: N, total: recs.length }), headR: `${source} · ${T.srcWb}`,
      deck: T.listDeck_island,
      cells: [[T.cellIslandCountries, T.ofTotalHtml({ n: N, total: recs.length })], [T.cellLargest, `${esc(byArea[0].name)}`], [T.cellSmallest, `${esc(byArea.at(-1).name)}`], [T.cellMostPeople, `${esc(withPop[0].name)}`]],
      paras: [T.listP1_island(d), T.listP2_island(d), T.listP3_island(d)],
      cta: [['/play/find/', T.ctaFindOnGlobe, 'globe'], ['/play/find/oceania/', T.ctaOceaniaQuiz, 'play'], cta('landlocked')],
      main: section(T.listSection_island(d), T.sortAZ, table({
        multi: true,
        cols: [COL.flag, { ...COL.country, head: `${T.colCountry}<span class="src">${T.colSubregion}</span>` }, { head: T.colAreaKm2, sub: source, cls: 'r', sort: 'number' }, { head: T.labelPopulation, sub: T.srcWb, cls: 'r', sort: 'number' }, { head: T.colPerKm2, cls: 'r hide-s', sort: 'number' }, COL.region],
        rows,
        caption: T.listCaption_island(d),
      })),
      sources: [wcSource(T.listWcWhat_island), wbSource(['population']), T.listSrcOutlines({ link: srcLink(SRC.ne), licence: esc(SRC.ne.licence) }), retrieved(T.listComputed_densities)],
      items: list, order: 'https://schema.org/ItemListUnordered',
      indexFig: T.listFigListed({ n: N }), indexBlurb: T.listBlurb_island(d),
    });
  }

  // ---------- Capital cities of the world ----------
  {
    const list = recs.filter((r) => r.c.capital && r.c.capitalLatLng), N = list.length;
    const lat = (r) => r.c.capitalLatLng[0];
    const north = [...list].sort((a, b) => lat(b) - lat(a))[0], south = [...list].sort((a, b) => lat(a) - lat(b))[0];
    const southern = list.filter((r) => lat(r) < 0).length;
    // Nearest other capital for each, to find the closest pair and the most isolated capital.
    const nearest = list.map((r) => {
      let best = null;
      for (const o of list) {
        if (o === r) continue;
        const km = distanceKm(r.c.capitalLatLng, o.c.capitalLatLng);
        if (!best || km < best.km) best = { o, km };
      }
      return { r, ...best };
    });
    const closest = [...nearest].sort((a, b) => a.km - b.km)[0], lonely = [...nearest].sort((a, b) => b.km - a.km)[0];
    const wiki = list.filter((r) => D.wikidataCapitals.has(r.iso3));
    const d = {
      n: N, north: north.ref, south: south.ref, northLat: lat(north), southLat: lat(south), southern, closeA: closest.r.ref, closeB: closest.o.ref, closeKm: closest.km,
      lonely: lonely.r.ref, lonelyNear: lonely.o.ref, lonelyKm: lonely.km, wikidata: wiki.map((r) => esc(r.c.capital)), source, sourceName, licence: SRC.wc.licence,
    };
    const rows = list.map((r) => ({
      region: r.region,
      cells: [cell.flag(r), cell.country(r), { html: esc(r.c.capital), sort: r.c.capital },
        { html: `${num(T.figLat(lat(r), 2))} ${num(T.figLng(r.c.capitalLatLng[1], 2))}`, sort: lat(r) }, cell.region(r)],
    }));
    add('capital-cities', {
      title: T.listTitle_capitals(d),
      desc: descOf('capitals', T.listDesc_capitals, d),
      headL: T.listHead_capitals(d), headR: `${source} · Natural Earth`,
      deck: T.listDeck_capitals,
      cells: [[T.cellCapitals, `${N}`], [T.cellNorthernmost, `${esc(north.c.capital)} <small>${T.figLat(lat(north))}</small>`], [T.cellSouthernmost, `${esc(south.c.capital)} <small>${T.figLat(lat(south))}</small>`], [T.cellSouthOfEquator, `${southern}`]],
      paras: [T.listP1_capitals(d), T.listP2_capitals(d), T.listP3_capitals(d)],
      cta: [['/play/capitals/', T.ctaCapitalPin], ['/learn/', T.ctaLearnCountries, 'globe'], ['/play/find/', T.ctaFindCountry, 'globe']],
      main: section(T.listSection_capitals(d), T.listOrder_capitals, table({
        tight: true,
        cols: [COL.flag, COL.country, { head: T.colCapital, cls: 'cp', sort: 'text' }, { head: T.colCoordinates, sub: T.colCoordinatesSub, cls: 'r coord', sort: 'number' }, COL.region],
        rows,
        caption: T.listCaption_capitals(d),
      })),
      sources: [wcSource(T.listWcWhat_capitals), T.listSrcPositions({ link: srcLink(SRC.ne), wikidata: d.wikidata }), retrieved(T.listComputed_distances)],
      items: list, order: 'https://schema.org/ItemListOrderAscending',
      indexFig: T.listFigListed({ n: N }), indexBlurb: T.listBlurb_capitals(d),
    });
  }

  // ---------- Flags of the world ----------
  {
    const list = recs.filter((r) => r.flag), N = list.length;
    if (N !== recs.length) throw new Error(`flags: ${recs.length - N} countries have no flag file`);
    const byRegion = D.byRegion(list);
    const d = { n: N, byRegion, regions: REGIONS.length, sourceName: esc(SRC.flags.name) };
    const main = REGIONS.map((reg) => {
      const members = list.filter((r) => r.region === reg);
      return `<section class="reg wide" id="${reg.toLowerCase()}"><h2 class="h2">${esc(T.listSection_flags({ place: D.regionPlace(reg) }))} <small class="num">${members.length}</small></h2><ul class="flaggrid">${members.map((r) => `<li data-name="${esc(r.name)}"><a href="${r.url}"><img src="${r.flag}" width="120" height="90" alt="${esc(T.flagOfThe({ c: r.ref }))}" loading="lazy"><span>${esc(r.name)}</span></a></li>`).join('')}</ul></section>`;
    }).join('\n');
    add('flags-of-the-world', {
      title: T.listTitle_flags(d),
      desc: descOf('flags', T.listDesc_flags, d),
      headL: T.listHead_flags(d), headR: T.listHeadRight_flags(d),
      deck: T.listDeck_flags,
      cells: byRegion.slice(0, 5).map(({ place, n }) => [esc(place.regionName), `${n} <small>${T.unitFlags}</small>`]),
      paras: [T.listP1_flags(d), T.listP2_flags(d)],
      cta: [['/play/flagquiz/', T.ctaFlagQuiz, 'flag'], ['/play/lookalikes/', T.ctaLookalikes, 'flag'], ['/flags/', T.ctaFlagGames, 'play']],
      wide: true,
      main: `<div class="wide"${enhance} data-items=".flaggrid li" data-groups=".reg"></div>\n${main}`,
      sources: [flagSource, wcSource(T.listWcWhat_flags), retrieved('')],
      items: list, order: 'https://schema.org/ItemListOrderAscending',
      indexFig: T.listFig_flags(d), indexBlurb: T.listBlurb_flags(d),
    });
  }

  // ---------- The lists made from the facts registry ----------
  buildFactLists({ D, add, table, COL, cell, rankedTable, section, refs, ranked, staleOf, missingOf, num, yr, checkDesc, label });

  if (pages.length !== LISTS.length) throw new Error(`built ${pages.length} list pages for ${LISTS.length} entries in urls.mjs`);

  // ---------- /lists/ ----------
  {
    const url = LISTS_INDEX;
    const title = T.listsIndexTitle;
    const ordered = LISTS.map((l) => index.find((x) => x.list.slug === l.slug));
    const desc = checkDesc('index', ...tiers(T.listsIndexDesc, { n: LISTS.length, total: recs.length }));
    const crumbItems = [[T.siteName, '/'], [T.navLists, url]];
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: D.L.locale, dateModified: D.generated, isPartOf: webSite, author },
        breadcrumbLd(crumbItems),
        { '@type': 'ItemList', name: T.listsIndexItemList, numberOfItems: ordered.length, itemListElement: ordered.slice(0, 12).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: label(x.list), url: SITE + x.url })) },
      ],
    };
    const body = `
${mast(url)}
<main class="page">
${crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>${esc(T.listsIndexHead({ n: LISTS.length }))}</span><span>${esc(T.nCountriesLabel({ n: recs.length }))}</span></div>
<div class="tb-body"><h1 class="list">${esc(T.listsIndexH1)}</h1><p class="deck">${esc(T.listsIndexDeck({ total: recs.length }))}</p></div>
</header>
<div class="grid grid--ref">
<section class="prose measure wide"><p class="lead">${T.listsIndexLead({ n: LISTS.length, total: recs.length, source })}</p><p>${T.listsIndexSecond({ href: COMPARE_INDEX })}</p></section>
<section class="section wide" id="lists"><h2>${esc(T.listsIndexSection)} <small>${esc(T.sheets({ n: LISTS.length }))}</small></h2>
${LIST_GROUPS.map(([g, ls]) => `<h3 class="also">${esc(T[`group_${g}`])}</h3><ul class="index">${ls.map((l) => ordered.find((x) => x.list.slug === l.slug)).map((x) => `<li><div class="row"><a class="name" href="${x.url}">${esc(label(x.list))}</a><span class="fig">${esc(x.fig)}</span></div><div class="sub">${esc(x.blurb)}</div></li>`).join('')}</ul>`).join('\n')}</section>
<nav class="wide" aria-label="${esc(T.moreLabel)}"><div class="actions"><div class="btn-pair"><a class="btn btn--go" href="/higher-or-lower/">${ICON.play}${esc(T.ctaHigherLower)}</a><a class="btn" href="${COMPARE_INDEX}">${ICON.flag}${esc(T.listsCompareTwo)}</a><a class="btn" href="/countries/">${ICON.globe}${esc(T.navAllCountries({ n: recs.length }))}</a></div></div></nav>
${sourcesFooter([wbSource(['population', 'gdp', 'gdpPerCapita', 'lifeExpectancy']), wcSource(T.listWcWhat_index), flagSource, retrieved(T.listsIndexComputed), T.listsIndexSourceFacts({ link: srcLink(SRC.wb), licence: licLink(SRC.wb), date: D.factsRetrieved }), T.listsIndexSourceWgi({ link: srcLink(SRC.wgi), licence: licLink(SRC.wgi) }), T.listsIndexSourceWikidata({ link: srcLink(SRC.wd), licence: licLink(SRC.wd) })])}
</div>
</main>
${colophon}`;
    pages.unshift({ url, title, desc, kind: 'lists-index', html: head({ title, desc, url, jsonld, assets }) + body });
  }
  return pages;
}
