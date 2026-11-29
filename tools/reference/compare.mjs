// The /compare/ family: an index and one page per pair of countries that share a land border (comparePairs in
// urls.mjs). Figures, differences and distances are computed from the build data here; every sentence is a
// function of the page catalog (compare* in tools/i18n/<code>.mjs) that receives them.
import { SITE, MIN_RANK_YEAR, esc, hash } from '../encyclopedia/lib.mjs';
import { COMPARE_INDEX, LISTS, LISTS_INDEX, comparePath, comparePairs, listPath, listLabel } from './urls.mjs';
import { ICON, breadcrumbLd, author, srcLink, licLink } from './chrome.mjs';
import { ratioKind, capitalKm, fitDesc } from './data.mjs';
import { tiers, fit } from '../i18n/data.mjs';

const num = (s) => `<span class="num">${s}</span>`;
const yr = (y) => (y ? ` <span class="yr">${y}</span>` : '');
const flagImg = (r, w, h, alt = '', lazy = true) => (r.flag ? `<img src="${r.flag}" width="${w}" height="${h}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}>` : '');

// Numeric rows of the side-by-side table, by the id of the measure; `src` names the source of the row.
const ROWS = ['population', 'area', 'density', 'gdp', 'gdpPerCapita', 'lifeExpectancy', 'neighbours'];

// Which of two figures is larger and by what ratio; null when one is missing or too old to compare.
// The countries are given as the catalog's sentences want them (`hi`, `lo`), the records as hiRec, loRec.
function versus(A, B, key) {
  const fa = A.m[key], fb = B.m[key];
  if (!fa || !fb || fa.stale || fb.stale) return null;
  const [hi, lo] = fa.value >= fb.value ? [A, B] : [B, A];
  const hv = hi.m[key].value, lv = lo.m[key].value;
  const yh = hi.m[key].year, yl = lo.m[key].year;
  return { hi: hi.ref, lo: lo.ref, hiRec: hi, loRec: lo, hv, lv, yh, yl, r: lv > 0 ? hv / lv : Infinity, d: hv - lv, equal: hv === lv };
}

export function buildCompare(D, assets, mapper, C) {
  const { SRC, T, F, L } = D;
  const { head, mast, colophon, crumbs, webSite, sourcesFooter } = C;
  const pairs = comparePairs(D.cj.countries).map((p) => ({ ...p, A: D.byIso.get(p.a.iso3), B: D.byIso.get(p.b.iso3) }));
  const pathOf = (x, o) => comparePath(x.c, o.c);
  const pages = [];
  const stats = [];
  const source = esc(SRC.wc.short);
  const and = (items) => F.list(items);
  const rowSrc = { population: T.srcWb, area: SRC.wc.short, density: T.compareSrcDensity, gdp: T.compareSrcWbUsd, gdpPerCapita: T.compareSrcWbUsd, lifeExpectancy: T.srcWb, neighbours: SRC.wc.short };
  const rowFig = {
    population: (f) => F.int(f.value), area: (f) => T.figArea(f.value), density: (f) => T.figPerKm2(D.densityStr(f.value)), gdp: (f) => T.figUsd(f.value),
    gdpPerCapita: (f) => T.figUsd(f.value), lifeExpectancy: (f) => T.figYears(f.value), neighbours: (f) => `${f.value}`,
  };

  for (const p of pairs) {
    const { A, B } = p;
    const a = A.ref, b = B.ref;
    const url = p.path;
    const key = `${A.iso3}${B.iso3}`;
    const seed = (k) => hash(`${key}:${k}`);
    const km = capitalKm(A, B);
    const ea = A.e.neighbours.find((n) => n.iso3 === B.iso3) ?? {};
    const shared = A.nbs.filter((o) => B.nbs.includes(o));
    const sharedOther = A.otherAreas.filter((o) => B.otherAreas.some((x) => x.iso3 === o.iso3));
    const sameSub = A.c.subregion && A.c.subregion === B.c.subregion;
    // What the two share: a subregion, a region, or neither.
    const scope = sameSub ? 'subregion' : A.region === B.region ? 'region' : null;
    const where = { scope, placeA: A.place, placeB: B.place };
    const capA = esc(A.c.capital), capB = esc(B.c.capital);

    const ar = versus(A, B, 'area'), pr = versus(A, B, 'population');
    stats.push({ p, km, ar, pr, shared });

    // ---------- Sentences ----------
    const s1 = T.compareBorder({ a, b, ...where, km, seed: seed('s1') });
    let s2, noFigures = false;
    if (!pr) {
      const gone = [A, B].filter((r) => !r.m.population || r.m.population.stale);
      noFigures = gone.every((r) => !r.m.gdp && !r.m.gdpPerCapita);
      s2 = T.compareSizeOnly({ area: ar, gone: gone.map((r) => r.ref), noFigures, source });
    } else if (ar.hiRec === pr.hiRec) {
      s2 = T.compareLargerBoth({ area: ar, pop: pr, source, seed: seed('s2') });
    } else {
      s2 = T.compareLargerSplit({ area: ar, pop: pr, source });
    }

    // Economy: the wider of the two gaps, or a plain statement of why there is no comparison.
    const pc = versus(A, B, 'gdpPerCapita'), gd = versus(A, B, 'gdp');
    let s3 = '';
    if (pc || gd) {
      const usePc = pc && (!gd || Math.log(pc.r) >= Math.log(gd.r) * 0.8);
      s3 = usePc ? T.compareGdpPerCapita({ vs: pc }) : T.compareGdp({ vs: gd });
    } else if (!noFigures) {
      const notes = [A, B].map((r) => {
        const f = r.m.gdp;
        if (!f) return T.compareNoGdp({ c: r.ref });
        if (f.stale) return T.compareOldGdp({ c: r.ref, year: f.year });
        return '';
      }).filter(Boolean);
      s3 = notes.join(' ');
    }

    // One more fact where the gap is worth a sentence: life expectancy or density.
    const le = versus(A, B, 'lifeExpectancy'), de = versus(A, B, 'density');
    const leScore = le ? le.d / 4 : 0, deScore = de ? Math.log(de.r) * 0.6 : 0;
    let s4 = '';
    if (Math.max(leScore, deScore) >= 0.25) s4 = leScore >= deScore ? T.compareLife({ vs: le }) : T.compareDensity({ vs: de });

    const otherRefs = sharedOther.map((o) => D.all.get(o.iso3) ?? o).map((o) => ({ iso3: o.iso3, en: o.en ?? o.name, name: o.name, html: esc(o.name), a: esc(o.name) }));
    let s5;
    if (A.nbs.length === 1 && B.nbs.length === 1) s5 = T.compareOnlyEachOther;
    else if (A.nbs.length === 1 || B.nbs.length === 1) {
      const [single, other] = A.nbs.length === 1 ? [A, B] : [B, A];
      s5 = T.compareOnlyNeighbour({ single: single.ref, other: other.ref, n: other.nbs.length });
    } else if (shared.length) {
      s5 = T.compareShared({ shared: shared.map((o) => o.ref), others: otherRefs });
    } else {
      s5 = T.compareNoShared({ a, b, na: A.nbs.length - 1, nb: B.nbs.length - 1, others: otherRefs });
    }
    const paras = [[s1, s2].join(' '), [s3, s4, s5].filter(Boolean).join(' ')];

    // Borders that need a word of explanation (same cases as on the country pages).
    const notes = [];
    if (ea.inGeometry === false) notes.push(T.compareNoteUndrawn({ a, b, source }));
    if (ea.viaOutlyingSelf) notes.push(T.compareNoteOutlying({ c: a }));
    if (ea.viaOutlyingOther) notes.push(T.compareNoteOutlying({ c: b }));

    // ---------- Table ----------
    const rowHtml = ROWS.map((rowKey) => {
      const fa = A.m[rowKey], fb = B.m[rowKey], vs = versus(A, B, rowKey);
      const fig = (r, f) => {
        const big = vs && !vs.equal && vs.hiRec === r ? ' class="big"' : '';
        return `<td${big} data-label="${esc(r.name)}">${f ? `${num(rowFig[rowKey](f))}${yr(f.year)}` : `<span class="nd">${T.noDataLower}</span>`}</td>`;
      };
      let d;
      if (!fa || !fb) d = `<span class="nd">${T.compareNoFigureFor({ countries: [A, B].filter((r) => !r.m[rowKey]).map((r) => r.ref) })}</span>`;
      else if (!vs) d = `<span class="nd">${T.compareTooOld({ items: [A, B].filter((r) => r.m[rowKey].stale).map((r) => ({ c: r.ref, year: r.m[rowKey].year })) })}</span>`;
      else if (vs.equal) d = `<span class="who">${T.compareEqual}</span>`;
      else if (rowKey === 'lifeExpectancy' || rowKey === 'neighbours') d = `<span class="who">${esc(vs.hiRec.name)}</span><span class="by">${T.compareBy({ key: rowKey, vs })}</span>`;
      else d = ratioKind(vs.r) === 'equal' ? `<span class="who">${T.compareAboutEqual}</span>` : `<span class="who">${esc(vs.hiRec.name)}</span><span class="by">${T.compareBy({ key: rowKey, vs })}</span>`;
      if (vs && fa.year !== fb.year) d += `<span class="by">${T.compareYearsDiffer({ a: fa.year, b: fb.year })}</span>`;
      return `<tr><th scope="row">${T[`measure_${rowKey}`]}<span class="src">${esc(rowSrc[rowKey])}</span></th>${fig(A, fa)}${fig(B, fb)}<td class="d">${d}</td></tr>`;
    }).join('\n');
    const langs = (r) => (r.c.languages.length ? esc(F.plainList(r.c.languages.map(L.languageName))) : '—');
    const curs = (r) => (r.e.currencies.length ? r.e.currencies.map((x) => `${esc(L.currencyName(x))} <span class="num">(${esc(x.code)})</span>`).join(', ') : '—');
    const commonLang = A.c.languages.filter((l) => B.c.languages.includes(l));
    const commonCur = A.e.currencies.filter((x) => B.e.currencies.some((o) => o.code === x.code));
    const textRow = (label, src, ta, tb, d) => `<tr><th scope="row">${label}<span class="src">${esc(src)}</span></th><td class="txt" data-label="${esc(A.name)}">${ta}</td><td class="txt" data-label="${esc(B.name)}">${tb}</td><td class="d">${d}</td></tr>`;
    const inCommon = (list) => (list.length ? `<span class="who">${T.compareInCommon}</span><span class="by">${esc(and(list))}</span>` : `<span class="nd">${T.compareNoneInCommon}</span>`);
    const textRows = [
      textRow(T.labelCapital, SRC.wc.short, capA, capB, `<span class="who">${num(T.figKm(km))}</span><span class="by">${T.compareApart}</span>`),
      textRow(T.labelLanguages, SRC.wc.short, langs(A), langs(B), inCommon(commonLang.map(L.languageName))),
      textRow(T.labelCurrency, SRC.wc.short, curs(A), curs(B), inCommon(commonCur.map((x) => L.currencyName(x)))),
    ].join('\n');

    // ---------- Head ----------
    const title = fit(60, tiers(T.compareTitle, { a, b }));
    // Promise World Bank comparisons only when both countries have the figures.
    const full = Boolean(pr && (pc || gd) && le);
    const desc = fitDesc(url, ...tiers(T.compareDesc, { a, b, popA: A.m.population?.value ?? null, popB: B.m.population?.value ?? null, areaA: A.c.area, areaB: B.c.area, km, full }));
    const pairLabel = T.pairAnd({ a, b });
    const crumbItems = [[T.siteName, '/'], [T.navCompare, COMPARE_INDEX], [pairLabel, url]];
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: L.locale, dateModified: D.generated, isPartOf: webSite, author, about: [{ '@id': `${SITE}${A.url}#country` }, { '@id': `${SITE}${B.url}#country` }] },
        breadcrumbLd(crumbItems),
      ],
    };

    // ---------- Map ----------
    let figure = '';
    if (mapper) {
      const map = mapper.pairMap(A.c, B.c, shared.map((o) => o.iso3));
      const ringed = [A, B].filter((r) => r.c.tiny || !r.c.inMap);
      figure = `<figure class="figure" id="map"><div class="frame">${map.svg}</div><figcaption>${T.compareMapCaption({ a, b, ringed: ringed.map((r) => r.ref), shared: shared.length > 0, centre: T.figLatLng([map.centre[1], map.centre[0]]) })}</figcaption>${notes.length ? `<p class="note">${notes.join(' ')}</p>` : ''}</figure>`;
    } else if (notes.length) figure = `<p class="note">${notes.join(' ')}</p>`;

    // ---------- Links ----------
    // Who leads on a measure; "not compared" when a figure is too old, "no data" when one is missing.
    const lead = (f, k) => (f && !f.equal ? esc(f.hiRec.name) : f ? T.compareEqual : `<span class="nd">${A.m[k] && B.m[k] ? T.compareNotCompared : T.noDataLower}</span>`);
    const facts = [
      [T.glanceCapitalsApart, num(T.figKm(km))],
      [T.glanceShared, num(shared.length)],
      [T.glanceLargerArea, lead(ar, 'area')],
      [T.glanceMorePeople, lead(pr, 'population')],
      [T.glanceLargerEconomy, lead(gd, 'gdp')],
      [T.glanceLongerLife, lead(le, 'lifeExpectancy')],
    ];
    const others = (x, o) => x.nbs.filter((n) => n !== o);
    const otherBlock = (x, o) => {
      const list = others(x, o);
      if (!list.length) return `<h3 class="also">${T.compareNoOther({ c: x.ref })}</h3>`;
      return `<h3 class="also">${T.compareOthers({ c: x.ref, n: list.length })}</h3><ul class="clist">${list.map((n) => `<li><a href="${pathOf(x, n)}">${flagImg(n, 28, 21)}<span>${esc(n.name)}</span></a></li>`).join('')}</ul>`;
    };
    const sharedHtml = shared.length
      ? `<section class="section measure" id="shared"><h2>${esc(T.glanceShared)} <small>${esc(T.compareSharedSub({ n: shared.length }))}</small></h2><ul class="pairs">${shared.map((o) => `<li>${flagImg(o, 28, 21)}<span class="name"><a href="${o.url}">${esc(o.name)}</a></span><span class="vsl">${T.compareWith({ hrefA: pathOf(o, A), a, hrefB: pathOf(o, B), b })}</span></li>`).join('')}</ul></section>`
      : '';

    const sources = [
      mapper ? T.compareSrcMap({ link: srcLink(SRC.ne) }) : '',
      T.sourceLine({ what: T.compareWcWhat, link: srcLink(SRC.wc), licence: licLink(SRC.wc) }),
      T.compareSrcPositions({ wikidata: [A, B].some((r) => D.wikidataCapitals.has(r.iso3)) }),
      [A, B].some((r) => r.m.population || r.m.gdp || r.m.lifeExpectancy) ? T.compareSrcWb({ link: srcLink(SRC.wb), licence: licLink(SRC.wb), minYear: MIN_RANK_YEAR }) : '',
      T.sourceFlags({ link: srcLink(SRC.flags), licence: `<span>(${esc(SRC.flags.licence)})</span>` }),
      `${T.retrieved({ date: D.retrieved })} ${T.compareComputed}`,
    ];

    const body = `
${mast(COMPARE_INDEX)}
<main class="page">
${crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>${esc(T.compareHead)}</span><span>${esc(A.iso3)} · ${esc(B.iso3)}</span></div>
<div class="tb-body"><h1 class="pair">${T.compareH1({ a, b })}</h1><p class="deck">${T.compareDeck(where)}</p></div>
<div class="tb-duo">${[A, B].map((r) => `<a href="${r.url}">${flagImg(r, 72, 54, T.flagOfThe({ c: r.ref }), false)}<b>${esc(r.name)}</b><span>${T.compareCapital({ c: r.ref })}</span></a>`).join('')}</div>
</header>
<div class="grid grid--ref">
${figure}
<section class="prose measure" aria-label="${esc(pairLabel)}">${paras.map((t, k) => `<p${k === 0 ? ' class="lead"' : ''}>${t}</p>`).join('')}</section>
<aside class="side block" aria-label="${esc(T.compareGlance)}">
<div class="tb-head"><span>${esc(T.compareGlance)}</span><span>${esc(A.iso3)} · ${esc(B.iso3)}</span></div>
<div class="tb-body">
<div class="actions"><a class="btn btn--go" href="/higher-or-lower/neighbours/">${ICON.play}${esc(T.ctaHigherLower_neighbours)}</a><a class="btn" href="/atlas/${A.slug}/">${ICON.globe}${T.findTheOnGlobe({ c: a })}</a><a class="btn" href="/atlas/${B.slug}/">${ICON.globe}${T.findTheOnGlobe({ c: b })}</a></div>
<dl class="facts">${facts.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl>
</div>
</aside>
<section class="section" id="figures"><h2>${esc(T.compareSideBySide)} <small>${esc(T.compareSideBySideSub)}</small></h2>
<div class="table-wrap"><table class="ruled vs"><caption>${T.compareTableCaption({ minYear: MIN_RANK_YEAR, source })}</caption>
<thead><tr><th scope="col">${T.colMeasure}</th><th scope="col" class="c">${esc(A.name)}</th><th scope="col" class="c">${esc(B.name)}</th><th scope="col">${T.colDifference}</th></tr></thead>
<tbody>
${rowHtml}
${textRows}
</tbody></table></div></section>
${sharedHtml}
<nav class="section" aria-label="${esc(T.compareMore)}"><h2>${esc(T.compareMore)} <small><a href="${COMPARE_INDEX}">${esc(T.compareAllPairs({ n: pairs.length }))}</a></small></h2>
${otherBlock(A, B)}
${otherBlock(B, A)}
<div class="actions actions--after"><div class="btn-pair"><a class="btn" href="${A.url}">${ICON.flag}${esc(T.compareFullPage({ c: a }))}</a><a class="btn" href="${B.url}">${ICON.flag}${esc(T.compareFullPage({ c: b }))}</a></div></div>
</nav>
${sourcesFooter(sources)}
</div>
</main>
${colophon}`;
    pages.push({ url, title, desc, kind: 'compare', html: head({ title, desc, url, jsonld, type: 'article', assets }) + body });
  }

  // ---------- /compare/ ----------
  {
    const url = COMPARE_INDEX;
    const withNbs = D.recs.filter((r) => r.nbs.length);
    const title = T.compareIndexTitle({ n: pairs.length });
    const byPop = stats.filter((s) => s.pr).sort((a, b) => b.pr.r - a.pr.r);
    const byArea = [...stats].sort((a, b) => b.ar.r - a.ar.r);
    const byKm = [...stats].sort((a, b) => a.km - b.km);
    const lop = byPop[0], even = byPop.at(-1), wide = byArea[0], near = byKm[0], far = byKm.at(-1);
    const pair = (s) => ({ a: s.p.A.ref, b: s.p.B.ref, href: s.p.path });
    const desc = fitDesc(url, ...tiers(T.compareIndexDesc, { n: pairs.length }));
    const crumbItems = [[T.siteName, '/'], [T.navCompare, url]];
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: L.locale, dateModified: D.generated, isPartOf: webSite, author },
        breadcrumbLd(crumbItems),
        { '@type': 'ItemList', name: T.compareIndexItemList, numberOfItems: pairs.length, itemListElement: pairs.slice(0, 10).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: T.comparePairName({ a: p.A.ref, b: p.B.ref }), url: SITE + p.path })) },
      ],
    };
    const paras = [
      T.compareIndexP1({ pairs: pairs.length, countries: withNbs.length }),
      T.compareIndexP2({ lopsided: pair(lop), pop: lop.pr, even: pair(even), evenRatio: even.pr.r, wide: pair(wide), wideRatio: wide.ar.r }),
      T.compareIndexP3({ near: pair(near), nearKm: near.km, far: pair(far), farKm: far.km }),
    ];
    const neighboursList = LISTS.find((l) => l.slug === 'countries-by-number-of-neighbours');
    const rows = withNbs.map((r) => `<li>${flagImg(r, 28, 21)}<span class="name"><a href="${r.url}">${esc(r.name)}</a></span><span class="vsl">${T.compareVs} ${r.nbs.map((n) => `<a href="${pathOf(r, n)}">${esc(n.name)}</a>`).join(' · ')}</span></li>`).join('\n');
    const body = `
${mast(url)}
<main class="page">
${crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>${esc(T.compareIndexHead({ n: pairs.length }))}</span><span>${esc(T.nCountriesLabel({ n: withNbs.length }))}</span></div>
<div class="tb-body"><h1 class="list">${esc(T.compareIndexH1)}</h1><p class="deck">${esc(T.compareIndexDeck)}</p></div>
<dl class="tb-cells"><div><dt>${T.cellPairs}</dt><dd>${pairs.length}</dd></div><div><dt>${T.cellWithNeighbour}</dt><dd>${T.ofTotalHtml({ n: withNbs.length, total: D.recs.length })}</dd></div><div><dt>${T.cellClosestCapitals}</dt><dd>${T.figKmNear(near.km)}</dd></div><div><dt>${T.cellFarthestCapitals}</dt><dd>${T.figKm(far.km)}</dd></div></dl>
</header>
<div class="grid grid--ref">
<section class="prose measure wide">${paras.map((t, k) => `<p${k === 0 ? ' class="lead"' : ''}>${t}</p>`).join('')}
<div class="actions actions--after"><a class="btn btn--go" href="/higher-or-lower/neighbours/">${ICON.play}${esc(T.ctaHigherLower_neighbours)}</a><div class="btn-pair"><a class="btn" href="${listPath(neighboursList.slug)}">${ICON.flag}${esc(listLabel(T, neighboursList))}</a><a class="btn" href="${LISTS_INDEX}">${ICON.globe}${esc(T.navAllLists)}</a></div></div></section>
<section class="section wide" id="pairs"><h2>${esc(T.compareIndexSection)} <small>${esc(T.compareIndexOrder)}</small></h2>
<ul class="pairs pairs--cols">
${rows}
</ul></section>
${sourcesFooter([
    T.sourceLine({ what: T.compareIndexWcWhat, link: srcLink(SRC.wc), licence: licLink(SRC.wc) }),
    T.compareIndexSrcWb({ link: srcLink(SRC.wb), licence: licLink(SRC.wb) }),
    T.sourceFlags({ link: srcLink(SRC.flags), licence: `<span>(${esc(SRC.flags.licence)})</span>` }),
    `${T.retrieved({ date: D.retrieved })} ${T.compareIndexComputed}`,
  ])}
</div>
</main>
${colophon}`;
    pages.unshift({ url, title, desc, kind: 'compare-index', html: head({ title, desc, url, jsonld, assets }) + body });
  }
  return pages;
}
