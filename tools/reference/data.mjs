// Loads the build inputs for the reference pages and turns them into one record per country, named in the
// page's language. Inputs come from the source tree (data/) or, failing that, from <outDir>/data/. Never the
// network. The currency corrections of tools/facts/currency-corrections.json are applied to what is loaded.
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, MIN_RANK_YEAR, REGIONS, distanceKm } from '../encyclopedia/lib.mjs';
import { LISTS } from './urls.mjs';
import { applyCorrections } from '../facts/corrections.mjs';
import { loadLocale } from '../i18n/load.mjs';
import { localizeCountries, countryRef, placeOf, regionPlace } from '../i18n/data.mjs';

const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };

async function firstJson(rel, outDir) {
  for (const base of [ROOT, outDir].filter(Boolean)) {
    const p = path.join(base, rel);
    if (await exists(p)) return JSON.parse(await readFile(p, 'utf8'));
  }
  return null;
}

// A value with its year; `stale` marks World Bank values too old to rank or compare (same rule as the country pages).
const figure = (value, year = null) => (value == null ? null : { value, year, stale: year != null && year < MIN_RANK_YEAR });

// `L` is the language the records are named in (tools/i18n/load.mjs); English when left out. A record's `name`
// is the country's name in that language and `en` its English name; `c` is the localized country record
// (c.capital is the capital in that language, c.en and c.enCapital the English ones); `slug` and `url` never
// change with the language. `ref` is the country as the sentences of the page catalog receive it.
export async function loadData(outDir, L = null) {
  if (!L) L = await loadLocale();
  const { F } = L;
  const cj = await firstJson('data/countries.json', outDir);
  if (!cj) throw new Error('data/countries.json not found in the source tree or the output folder');
  const encDoc = await firstJson('data/encyclopedia.json', outDir);
  if (!encDoc) throw new Error('data/encyclopedia.json not found; run: node tools/encyclopedia/fetch.mjs --offline');
  const topo = await firstJson('data/world.json', outDir);
  const factsDoc = await firstJson('data/facts.json', outDir);
  if (!factsDoc) throw new Error('data/facts.json not found; run: node tools/facts/collect.mjs');
  const corrections = applyCorrections(cj, encDoc);

  const enc = encDoc.countries;
  const countries = localizeCountries(cj.countries, L);
  const all = new Map(countries.map((c) => [c.iso3, c]));
  const sovRaw = countries.filter((c) => c.sovereign).sort((a, b) => F.compare(a.name, b.name));
  if (sovRaw.length !== 195) throw new Error(`expected 195 countries, got ${sovRaw.length}`);

  const recs = sovRaw.map((c) => {
    const e = enc[c.iso3];
    if (!e) throw new Error(`data/encyclopedia.json has no ${c.iso3}; rerun tools/encyclopedia/fetch.mjs`);
    const pc = e.stats?.gdpPerCapita ?? null;
    const pop = figure(c.population, c.populationYear);
    return {
      c, e,
      iso3: c.iso3,
      name: c.name,
      en: c.en,
      slug: c.slug,
      url: c.url,
      flag: c.flag ? `/${c.flag}` : null,
      region: c.region,
      regionName: c.regionName,
      // `capitalSame`: the capital carries the country's name, as the page's language writes the two.
      ref: { ...countryRef(c), capitalSame: Boolean(c.capital) && c.capital === c.name },
      place: placeOf(c, L),
      m: {
        population: pop,
        area: figure(c.area),
        gdp: figure(c.gdp, c.gdpYear),
        gdpPerCapita: pc ? figure(pc.value, pc.year) : null,
        // Unrounded, so equal-looking densities still rank the way the country pages rank them.
        density: pop && c.area ? { value: c.population / c.area, year: c.populationYear, stale: pop.stale } : null,
        lifeExpectancy: figure(c.lifeExpectancy, c.lifeExpectancyYear),
        neighbours: figure(e.sovereignNeighbourCount),
      },
      // World ranks as the country pages print them (largest first, equal values share a rank).
      rank: {
        population: e.ranks.population?.world ?? null,
        area: e.ranks.area?.world ?? null,
        gdp: e.ranks.gdp?.world ?? null,
        gdpPerCapita: e.ranks.gdpPerCapita?.world ?? null,
        density: e.ranks.density?.world ?? null,
        lifeExpectancy: e.ranks.lifeExpectancy?.world ?? null,
        neighbours: e.ranks.neighbourCount?.world ?? null,
      },
    };
  });
  const byIso = new Map(recs.map((r) => [r.iso3, r]));

  // The facts work: every fact of data/facts.json on the record (`f`), its organisations (`orgs`), and the
  // ranked ones among them, together with the five ranked figures data/encyclopedia.json already held, as
  // measures (`m`) with their world rank, exactly like the seven above.
  for (const r of recs) {
    const fc = factsDoc.countries[r.iso3];
    if (!fc) throw new Error(`data/facts.json has no ${r.iso3}; rerun tools/facts/collect.mjs`);
    r.f = fc.facts;
    r.fRank = fc.ranks;
    r.orgs = fc.organisations;
    for (const l of LISTS) {
      if (!l.measure || !l.fact) continue;
      if (l.from === 'encyclopedia') {
        const st = r.e.stats?.[l.fact] ?? null;
        r.m[l.fact] = st ? figure(st.value, st.year) : null;
        r.rank[l.fact] = r.e.ranks[l.fact]?.world ?? null;
      } else {
        const fd = fc.facts[l.fact] ?? null;
        r.m[l.fact] = fd ? { ...figure(fd.value, fd.year ?? null), ...(fd.name ? { name: fd.name } : {}) } : null;
        r.rank[l.fact] = fc.ranks[l.fact]?.world ?? null;
      }
    }
  }

  // A stale or missing value must carry no rank, and a fresh one must have one: the two files have to agree.
  for (const r of recs) {
    for (const k of Object.keys(r.m)) {
      const f = r.m[k];
      const ranked = Boolean(f && !f.stale);
      if (ranked !== (r.rank[k] != null)) throw new Error(`${r.iso3}: ${k} value and rank disagree between countries.json and encyclopedia.json`);
    }
  }

  // Sovereign land neighbours, and neighbouring areas outside the 195 (Kosovo, Western Sahara, ...).
  for (const r of recs) {
    r.nbs = r.c.borders.map((i) => byIso.get(i)).filter(Boolean).sort((a, b) => F.compare(a.name, b.name));
    r.otherAreas = r.c.borders.filter((i) => !byIso.has(i)).map((i) => all.get(i)).filter(Boolean).sort((a, b) => F.compare(a.name, b.name));
    if (r.nbs.length !== r.m.neighbours.value) throw new Error(`${r.iso3}: neighbour count ${r.m.neighbours.value} does not match its borders (${r.nbs.length})`);
  }

  const src = (rx, fallback) => {
    const s = (cj.sources ?? []).find((x) => rx.test(x.name)) ?? {};
    return { ...fallback, ...(s.name ? { full: s.name } : {}), retrieved: s.retrieved ?? null };
  };
  // Sources: `short` is how a table names one (from the page catalog), `name` the publisher's own name.
  const SRC = {
    wb: src(/World Bank/, { short: L.T.srcWb, name: 'World Bank World Development Indicators', url: 'https://data.worldbank.org/', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/' }),
    wgi: { short: L.T.srcShort_wgi, name: factsDoc.sources.wgi.name, url: factsDoc.sources.wgi.url, licence: factsDoc.sources.wgi.licence, licenceUrl: factsDoc.sources.wgi.licenceUrl, retrieved: factsDoc.sources.wgi.retrieved },
    wd: { short: L.T.srcShort_wikidata, name: factsDoc.sources.wikidata.name, url: factsDoc.sources.wikidata.url, licence: factsDoc.sources.wikidata.licence, licenceUrl: factsDoc.sources.wikidata.licenceUrl, retrieved: factsDoc.sources.wikidata.retrieved },
    wc: src(/world-countries/, { short: L.T.srcWc, name: 'world-countries (mledoze/countries)', url: 'https://github.com/mledoze/countries', licence: 'ODbL 1.0', licenceUrl: 'https://opendatacommons.org/licenses/odbl/1-0/' }),
    ne: src(/Natural Earth 1:50m Admin/, { short: 'Natural Earth', name: 'Natural Earth', url: 'https://www.naturalearthdata.com/', licence: 'public domain' }),
    flags: src(/flag-icons/, { short: 'flag-icons', name: 'flag-icons', url: 'https://github.com/lipis/flag-icons', licence: 'MIT' }),
  };
  if (SRC.wc.full) SRC.wc.name = SRC.wc.full;
  if (SRC.flags.full) SRC.flags.name = SRC.flags.full.replace(/\s*\(lipis\)/, '');
  // A source's name and licence as the page's language writes them (the catalog's sourceName); `nameEn` keeps
  // the publisher's own. A language without sourceName gets the English names, as before.
  for (const s of Object.values(SRC)) { s.nameEn = s.name; s.name = L.sourceName(s.name); s.licence = L.sourceName(s.licence); }
  const wikidataCapitals = new Set(
    ((cj.sources ?? []).find((s) => /fallback/.test(s.what))?.what.split(':')[1] ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  );

  // Where a list's countries are, most first: [{ place, n }], as the catalog's sentences want it.
  const byRegion = (list) => REGIONS.map((reg) => ({ place: regionPlace(reg, L), n: list.filter((r) => r.region === reg).length })).filter((x) => x.n).sort((a, b) => b.n - a.n || REGIONS.indexOf(a.place.region) - REGIONS.indexOf(b.place.region));

  return {
    L, T: L.T, F,
    cj, encDoc, enc, topo, all, countries, recs, byIso, SRC, wikidataCapitals, factsDoc, corrections,
    generated: encDoc.generated ?? cj.generated,
    // ISO dates; the catalog prints them in the page's language.
    retrieved: SRC.wb.retrieved ?? cj.generated,
    // Pages made from data/facts.json carry its date: a later retrieval than the rest.
    factsGenerated: factsDoc.generated,
    factsRetrieved: factsDoc.generated,
    REGIONS,
    byRegion,
    regionPlace: (reg) => regionPlace(reg, L),
    // Bare figures in the page's language.
    densityStr: (d) => (d >= 100 ? F.int(d) : F.fixed(d, 1)),
    areaNum: (a) => (a < 10 ? F.fixed(a, 2) : F.int(a)),
  };
}

// ---------- Arithmetic shared by the lists and the comparisons ----------
// Nothing here prints a word: figures are printed by the page catalog or by D.densityStr / D.areaNum.

export const yearsOf = (figs) => {
  const ys = figs.filter((f) => f && f.year != null).map((f) => f.year);
  if (!ys.length) return null;
  const lo = Math.min(...ys), hi = Math.max(...ys);
  return lo === hi ? `${lo}` : `${lo}–${hi}`;
};
export const sum = (list) => list.reduce((s, v) => s + v, 0);
export function median(values) {
  const v = [...values].sort((a, b) => a - b);
  const n = v.length;
  return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
}

// A ratio reads as "times" from double upward and as a percentage below that; under 0.05% it is a tie.
export const ratioKind = (r) => (r >= 1.995 ? 'times' : (r - 1) * 100 >= 0.05 ? 'pct' : 'equal');

export const capitalKm = (a, b) => Math.round(distanceKm(a.c.capitalLatLng, b.c.capitalLatLng));

// A meta description that fits a search snippet (50 to 160 characters): the first candidate that does, or the
// first one cut back to whole sentences, then whole words. A data refresh must never break the build over a
// long name; verify.mjs still reports a description that ends up outside the range.
// A cut is made at a full stop, a semicolon or a colon that a space follows. The space a language sets before
// the mark (French: a no-break space before ; and :) goes with it, so the text never ends with a space before
// its full stop, and it ends with one full stop only.
const TRAILING = /[\s\u00a0\u202f.;:,]+$/u;
export function cutDesc(text, max = 160) {
  let t = text;
  while (t.length > max) {
    let cut = -1;
    for (const m of t.matchAll(/[.;:](?=\s)/g)) cut = m.index;
    if (cut <= 0) break;
    t = `${t.slice(0, cut).replace(TRAILING, '')}.`;
  }
  if (t.length > max) t = `${t.slice(0, max - 1).replace(/[\s\u00a0\u202f]+\S*$/u, '').replace(/[\s\u00a0\u202f.;:,«(„“]+$/u, '')}…`;
  return t;
}
export function fitDesc(where, ...cands) {
  const ok = cands.find((t) => t.length >= 50 && t.length <= 160);
  if (ok) return ok;
  const t = cutDesc(cands[0]);
  console.error(`warning: ${where}: no description candidate fits 50-160 characters; using "${t}"`);
  return t;
}
