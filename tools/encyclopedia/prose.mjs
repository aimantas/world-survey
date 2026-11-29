// Data-driven prose for the country pages. This file decides WHAT a page says: which facts are worth a
// sentence (island, landlocked, enclaved, neighbour count, size and rank extremes, hemispheres, outlying or
// undrawn borders) and in which order. HOW each sentence reads is in the page catalog (tools/i18n/<code>.mjs):
// every sentence is one catalog function called with the data it needs. Neutral sentences rotate through a few
// phrasings chosen by a stable hash of the ISO code (`seed`), so pages read differently without any
// randomness between builds.
import { hash, MIN_RANK_YEAR } from './lib.mjs';

// Position from the bottom: 1 = smallest. Counts states with a strictly smaller value.
export function fromBottom(list, get, v) {
  return list.filter((o) => get(o) != null && get(o) < v).length + 1;
}

const freshPop = (o) => (o.population != null && o.populationYear >= MIN_RANK_YEAR ? o.population : null);
const ok = (stat) => stat && stat.ranked !== false;

// China's two special administrative regions are described by the official names world-countries gives them.
export const isSarPair = (c, others) => c.iso3 === 'CHN' && others.every((x) => /Special Administrative Region of the People's Republic of China/.test(x.official ?? ''));

// The hemispheres of the main landmass as the catalog's hemispheres() wants them.
export function hemisphereData(e) {
  const h = e.hemispheres, x = e.extremes;
  return {
    ns: h.main.filter((k) => k === 'Northern' || k === 'Southern'),
    ew: h.main.filter((k) => k === 'Eastern' || k === 'Western'),
    antimeridian: Boolean(x?.crossesAntimeridian),
  };
}

// X: { T, ref, place, regionOf, all, enc, sov, water, compare }
//   T        the page catalog                      ref(iso3)   a country as the sentences get it
//   place    where this country is (placeOf)       all         Map iso3 -> localized record
//   enc      data/encyclopedia.json countries      sov         the 195, localized
//   water    a sea's English name in the language  compare     alphabetical order of the language
export function makeProse(c, e, X) {
  const { T, ref, place, all, enc, sov, water, compare } = X;
  const me = ref(c.iso3);
  const seed = (key) => hash(`${c.iso3}:${key}`);
  const allNbs = [...e.neighbours].map((x) => ({ ...x, shown: all.get(x.iso3)?.name ?? x.name })).sort((a, b) => compare(a.shown, b.shown));
  const nbs = allNbs.filter((x) => x.sovereign); // counts and lists: the 195 only
  const others = allNbs.filter((x) => !x.sovereign);
  const nbRefs = nbs.map((x) => ref(x.iso3));
  const n = nbs.length;
  const R = e.ranks;
  const paras = [];

  // ---------- 1. Place, borders, size ----------
  {
    const s = [];
    if (c.island) {
      s.push(T.proseIsland({ c: me, place, seed: seed('open') }));
      const near = e.nearestCapitals[0];
      if (near && c.capital) s.push(T.proseNearestCapital({ c: me, near: ref(near.iso3), km: near.km }));
    } else if (c.landlocked && n === 1 && c.borders.length === 1) {
      s.push(T.proseEnclaved({ c: me, place, neighbour: nbRefs[0] }));
    } else if (c.landlocked) {
      s.push(T.proseLandlocked({ c: me, place, neighbours: nbRefs, seed: seed('open') }));
    } else if (n === 0) {
      s.push(T.proseNoBorder({ c: me, place, others: others.length > 0 }));
    } else if (n === 1) {
      s.push(T.proseOneNeighbour({ c: me, place, neighbour: nbRefs[0], seed: seed('open') }));
    } else {
      s.push(T.proseBordered({ c: me, place, neighbours: nbRefs, seed: seed('open') }));
    }
    if (others.length) s.push(T.alsoBorders({ c: me, others: others.map((x) => ref(x.iso3, x.name)), sar: isSarPair(c, others), subject: 'it', html: true }));
    const nr = R.neighbourCount;
    if (n >= 7 && nr) {
      const more = nr.world - 1;
      if (more === 0) s.push(T.proseMostNeighbours({ tied: sov.filter((o) => o.iso3 !== c.iso3 && enc[o.iso3]?.sovereignNeighbourCount === n).map((o) => ref(o.iso3)) }));
      else s.push(T.proseMoreNeighbours({ more }));
    }
    // Borders that need a word of explanation.
    const outlying = allNbs.filter((x) => x.viaOutlyingSelf).map((x) => ref(x.iso3, x.name));
    if (outlying.length) s.push(T.proseOutlyingBorders({ neighbours: outlying }));
    for (const x of allNbs.filter((y) => y.viaOutlyingOther && !y.viaOutlyingSelf)) s.push(T.proseBorderOnOutlying({ neighbour: ref(x.iso3, x.name) }));
    const undrawn = allNbs.filter((x) => !x.inGeometry).map((x) => ref(x.iso3, x.name));
    if (undrawn.length) s.push(T.proseUndrawnBorders({ neighbours: undrawn }));

    const ar = R.area;
    const small = fromBottom(sov, (o) => o.area, c.area);
    const close = e.closestInArea.slice(0, 2).map((i) => ref(i));
    if (ar.world === 1) s.push(T.proseSizeLargest({ area: c.area }));
    else if (ar.world <= 10) s.push(T.proseSizeTop({ area: c.area, rank: ar.world, seed: seed('size') }));
    else if (small <= 10) s.push(T.proseSizeSmallest({ area: c.area, fromBottom: small }));
    else if (ar.region === 1) s.push(T.proseSizeLargestInRegion({ area: c.area, place, close }));
    else if (ar.region === ar.regionOf) s.push(T.proseSizeSmallestInRegion({ area: c.area, place }));
    else s.push(T.proseSize({ area: c.area, rank: ar.world, regionRank: ar.region, regionOf: ar.regionOf, place, close, seed: seed('size') }));
    paras.push(s.join(' '));
  }

  // ---------- 2. People ----------
  {
    const s = [];
    if (c.population == null) {
      s.push(T.prosePopNone({ c: me }));
    } else if (R.population) {
      const pr = R.population, population = c.population, year = c.populationYear;
      if (pr.world <= 3) s.push(T.prosePopTop({ c: me, rank: pr.world, population, year }));
      else if (pr.region === 1) s.push(T.prosePopMostInRegion({ population, year, place }));
      else if (pr.region === pr.regionOf) s.push(T.prosePopLeastInRegion({ population, year, place }));
      else if (pr.world > pr.worldOf / 2) s.push(T.prosePopSmall({ c: me, population, year, fromBottom: fromBottom(sov, freshPop, c.population), of: pr.worldOf, seed: seed('pop') }));
      else s.push(T.prosePop({ c: me, population, year, rank: pr.world, of: pr.worldOf, regionRank: pr.region, regionOf: pr.regionOf, place, seed: seed('pop') }));
      const dr = R.density, d = e.density?.value;
      if (dr && d != null) {
        const lower = fromBottom(sov, (o) => enc[o.iso3]?.density?.value ?? null, d) - 1;
        if (dr.world <= 10) s.push(T.proseDensityTop({ density: d, rank: dr.world, of: dr.worldOf }));
        else if (lower < 10) s.push(T.proseDensityLow({ density: d, lower }));
        else s.push(T.proseDensity({ density: d, seed: seed('dens') }));
      }
      const u = ok(e.stats.urbanPct) && R.urbanPct ? e.stats.urbanPct : null;
      if (u) {
        if (R.urbanPct.world === 1) s.push(T.proseUrbanTop({ value: u.value, year: u.year, of: R.urbanPct.worldOf }));
        else if (u.value < 50) s.push(T.proseUrbanMinority({ value: u.value, year: u.year }));
        else s.push(T.proseUrban({ value: u.value, year: u.year, seed: seed('urb') }));
      }
      const g = ok(e.stats.popGrowthPct) && R.popGrowthPct ? e.stats.popGrowthPct : null;
      if (g) {
        if (g.value < 0) s.push(T.proseShrinking({ value: -g.value, year: g.year }));
        else if (R.popGrowthPct.world <= 15) s.push(T.proseGrowthTop({ value: g.value, year: g.year, rank: R.popGrowthPct.world, of: R.popGrowthPct.worldOf }));
      }
    }
    paras.push(s.join(' '));
  }

  // ---------- 3. Economy, health, land ----------
  {
    const s = [];
    const pc = e.stats.gdpPerCapita, r = R.gdpPerCapita;
    if (pc && r) s.push(T.proseGdpPerCapita({ value: pc.value, year: pc.year, rank: r.world, of: r.worldOf, regionRank: r.region, regionOf: r.regionOf, place, seed: seed('gdp') }));
    else if (c.population != null && !pc) s.push(T.proseGdpPerCapitaNone({ c: me }));
    const le = c.lifeExpectancy, lr = R.lifeExpectancy;
    if (le != null && lr) s.push(T.proseLifeExpectancy({ value: le, year: c.lifeExpectancyYear, rank: lr.world, of: lr.worldOf, regionRank: lr.region, place, seed: seed('le') }));
    const notable = [];
    const f = ok(e.stats.fertility) ? e.stats.fertility : null;
    if (f && (f.value >= 4 || f.value <= 1.3)) notable.push(T.proseFertility({ value: f.value, year: f.year }));
    const fo = ok(e.stats.forestPct) && R.forestPct ? e.stats.forestPct : null;
    if (fo && (fo.value >= 60 || R.forestPct.world <= 10 || fo.value < 1)) notable.push(T.proseForest({ value: fo.value, year: fo.year }));
    const it = ok(e.stats.internetPct) ? e.stats.internetPct : null;
    if (it && (it.value >= 98 || it.value < 25)) notable.push(T.proseInternet({ value: it.value, year: it.year }));
    s.push(...notable.slice(0, 2));
    // Values too old to compare: say so once, with their years, instead of ranking them.
    const stale = [
      ...(e.staleCore ?? []).map((x) => [x.key, x.year]),
      ...Object.entries(e.stats).filter(([, st]) => st && st.ranked === false).map(([k, st]) => [k, st.year]),
    ].filter(([k], i, arr) => arr.findIndex(([k2]) => k2 === k) === i);
    if (stale.length) s.push(T.proseStale({ items: stale.map(([key, year]) => ({ key, year })), minYear: MIN_RANK_YEAR }));
    if (s.length) paras.push(s.join(' '));
  }

  // ---------- 4. Where on Earth ----------
  {
    const s = [];
    const h = e.hemispheres, x = e.extremes;
    s.push(T.hemispheres({ c: me, subject: c.inMap ? 'landmass' : 'name', ...hemisphereData(e), html: true }));
    const extra = h.all.filter((k) => !h.main.includes(k));
    if (extra.length) s.push(T.proseHemispheresExtra({ extra }));
    if (x && x.spanNorthSouthKm >= 100) s.push(T.proseSpan({ south: x.south, north: x.north, km: x.spanNorthSouthKm, seed: seed('span') }));
    const a = e.antipode;
    if (a && c.capital) {
      if (a.kind === 'land') s.push(T.proseAntipodeLand({ c: me, land: ref(a.iso3, a.name) }));
      else s.push(T.proseAntipodeWater({ c: me, water: a.name ? water(a.name) : null, km: a.nearestLand.km, land: ref(a.nearestLand.iso3, a.nearestLand.name), seed: seed('anti') }));
    }
    paras.push(s.join(' '));
  }
  return paras.filter(Boolean);
}

// ---------- Questions ----------
// The questions people type about a country, each answered in one or two sentences from the same record as
// the rest of the sheet. Plain text, no markup: the page prints it and the FAQPage JSON-LD repeats it word for
// word. A question is left out when the record cannot answer it (no population for Vatican City, no currency
// for a country the data lists none for); nothing is filled in.
//
// X adds to the above: languageName, currencyName (names in the page's language) and point (a printed position).
export function makeQuestions(c, e, X) {
  const { T, ref, place, all, sov, compare, languageName, currencyName, point } = X;
  const me = ref(c.iso3);
  const shown = (x) => all.get(x.iso3)?.name ?? x.name;
  const sovNbs = e.neighbours.filter((x) => x.sovereign).sort((a, b) => compare(shown(a), shown(b)));
  const others = e.neighbours.filter((x) => !x.sovereign);
  const n = sovNbs.length;
  const R = e.ranks;
  const qa = [];

  // Where: the region the data gives it, how many land neighbours, which hemispheres.
  qa.push([T.faqWhereQ({ c: me }), T.faqWhereA({ c: me, place, island: c.island, neighbours: n, hemispheres: T.hemispheres({ c: me, subject: c.inMap ? 'landmass' : 'it', ...hemisphereData(e), html: false }) })]);

  if (c.capital) qa.push([T.faqCapitalQ({ c: me }), T.faqCapitalA({ c: me, at: c.capitalLatLng ? point(c.capitalLatLng, 2) : null })]);

  if (c.population != null && c.populationYear) {
    const r = R.population;
    qa.push([T.faqPopulationQ({ c: me }), T.faqPopulationA({
      c: me, population: c.population, year: c.populationYear, rank: r ? r.world : null, of: r ? r.worldOf : null,
      fromBottom: r ? fromBottom(sov, freshPop, c.population) : null, stale: !r && c.populationYear < MIN_RANK_YEAR, minYear: MIN_RANK_YEAR,
    })]);
  }

  {
    const r = R.area;
    const near = all.get(e.closestInArea[0]);
    qa.push([T.faqSizeQ({ c: me }), T.faqSizeA({ c: me, area: c.area, rank: r.world, of: r.worldOf, fromBottom: fromBottom(sov, (o) => o.area, c.area), near: near ? ref(near.iso3) : null, nearArea: near?.area ?? null })]);
  }

  {
    const near = n === 0 && c.capital ? e.nearestCapitals?.[0] : null;
    qa.push([T.faqBordersQ({ c: me }), T.faqBordersA({
      c: me, neighbours: sovNbs.map((x) => ref(x.iso3)), island: c.island,
      near: near ? ref(near.iso3) : null, km: near ? near.km : null,
      // A border that sits away from the main landmass (France and Brazil, through French Guiana) gets a word.
      far: sovNbs.filter((x) => x.viaOutlyingSelf).map((x) => ref(x.iso3)),
      also: others.length ? T.alsoBorders({ c: me, others: others.map((x) => ref(x.iso3, x.name)), sar: isSarPair(c, others), subject: 'it', html: false }) : '',
    })]);
  }

  if (c.languages?.length) qa.push([T.faqLanguagesQ({ c: me }), T.faqLanguagesA({ c: me, languages: c.languages.map(languageName) })]);

  if (e.currencies?.length) qa.push([T.faqCurrencyQ({ c: me }), T.faqCurrencyA({ c: me, currencies: e.currencies.map((x) => ({ name: currencyName(x), code: x.code, en: x.name })) })]);
  return qa;
}
