// Builds data/names.json: country, capital, region, subregion, language, currency and highest-point names in
// every language other than English. See tools/i18n/README.md for the shape.
//
//   node tools/i18n/names.mjs            build from the cache (fetches Wikidata once if the cache is empty)
//   node tools/i18n/names.mjs --refresh  fetch Wikidata again
//
// Sources: CLDR through Node's Intl.DisplayNames (country, region, language and currency names), world-countries
// (official country names, language codes; ODbL), Wikidata labels for capital cities and for the highest points
// of data/facts.json (CC0), and the hand overrides in tools/i18n/overrides/<code>.json, which win over
// everything. Nothing here is executed from the cache.
//
// A country's `official` name is left out when it is the same as its `name`: tools/i18n/load.mjs prints the
// name in that case, never the English official name. `peaks` is keyed by the English label data/facts.json
// carries ("Mount Kenya") and holds only the labels that differ from it; a language whose grammar module
// (src/i18n/grammar/<code>.js) exports peakName is named by that rule instead and its `peaks` is not read.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { LOCALES, DEFAULT_LOCALE } from '../../src/i18n/locales.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const cacheDir = path.join(root, 'tools/.cache/i18n');
const require = createRequire(import.meta.url);
const TARGETS = LOCALES.filter((l) => l !== DEFAULT_LOCALE);
// world-countries keys its translations by ISO 639-3.
// world-countries 5.1.0 has no Lithuanian: for `lt` the lookup finds nothing, and the official names come from
// the overrides (a country without one prints its name, never the English official name).
const WC_KEY = { de: 'deu', es: 'spa', pt: 'por', fr: 'fra', lt: 'lit' };
// Wikidata label languages to try in order. Portuguese prefers the Brazilian label where one exists.
const WD_LANGS = { de: ['de'], es: ['es'], pt: ['pt-br', 'pt'], fr: ['fr'], lt: ['lt'] };
// UN M.49 codes CLDR has names for. Subregions without a code are translated in the overrides.
const M49 = {
  Africa: '002', Americas: '019', Asia: '142', Europe: '150', Oceania: '009', Antarctic: 'AQ',
  'Australia and New Zealand': '053', Caribbean: '029', 'Central America': '013', 'Central Asia': '143',
  'Eastern Africa': '014', 'Eastern Asia': '030', 'Eastern Europe': '151', Melanesia: '054', Micronesia: '057',
  'Middle Africa': '017', 'North America': '021', 'Northern Africa': '015', 'Northern Europe': '154',
  Polynesia: '061', 'South America': '005', 'South-Eastern Asia': '035', 'Southern Africa': '018',
  'Southern Asia': '034', 'Southern Europe': '039', 'Western Africa': '011', 'Western Asia': '145', 'Western Europe': '155',
};

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const readJson = async (p, fallback) => (existsSync(p) ? JSON.parse(await readFile(p, 'utf8')) : fallback);

async function wikidataCapitals(refresh) {
  const file = path.join(cacheDir, 'wikidata-capitals.json');
  if (!refresh && existsSync(file)) return JSON.parse(await readFile(file, 'utf8'));
  const langs = ['en', ...new Set(Object.values(WD_LANGS).flat())];
  const v = (l) => `l_${l.replace('-', '_')}`;
  const query = `SELECT ?iso3 ?cap ${langs.map((l) => `?${v(l)}`).join(' ')} WHERE {
  ?c wdt:P298 ?iso3 ; p:P36 ?st . ?st ps:P36 ?cap .
  FILTER NOT EXISTS { ?st pq:P582 ?ended }
  ${langs.map((l) => `OPTIONAL { ?cap rdfs:label ?${v(l)} FILTER(LANG(?${v(l)}) = "${l}") }`).join('\n  ')}
}`;
  const res = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`, {
    headers: { 'User-Agent': 'WorldSurveyNames/1.0 (geography game build script)', Accept: 'application/sparql-results+json' },
  });
  if (!res.ok) throw new Error(`wikidata ${res.status}`);
  const rows = (await res.json()).results.bindings.map((b) => ({
    iso3: b.iso3.value, id: b.cap.value.split('/').pop(),
    labels: Object.fromEntries(langs.filter((l) => b[v(l)]).map((l) => [l, b[v(l)].value])),
  }));
  const out = { retrieved: new Date().toISOString().slice(0, 10), rows };
  await mkdir(cacheDir, { recursive: true });
  await writeFile(file, JSON.stringify(out));
  return out;
}

// The labels of the highest points in each language. The entities are the ones data/facts.json names
// (tools/facts/collect.mjs picked them from Wikidata's "highest point", P610); only their labels are asked for.
// The cache is fetched again when data/facts.json names a point it does not hold.
async function wikidataPeaks(refresh, peaks) {
  const file = path.join(cacheDir, 'wikidata-peaks.json');
  if (!refresh && existsSync(file)) {
    const cached = JSON.parse(await readFile(file, 'utf8'));
    const held = new Set(cached.rows.map((r) => r.id));
    if (peaks.every((p) => held.has(p.qid))) return cached;
  }
  const langs = [...new Set(Object.values(WD_LANGS).flat())];
  const v = (l) => `l_${l.replace('-', '_')}`;
  const query = `SELECT ?p ${langs.map((l) => `?${v(l)}`).join(' ')} WHERE {
  VALUES ?p { ${[...new Set(peaks.map((p) => `wd:${p.qid}`))].join(' ')} }
  ${langs.map((l) => `OPTIONAL { ?p rdfs:label ?${v(l)} FILTER(LANG(?${v(l)}) = "${l}") }`).join('\n  ')}
}`;
  const res = await fetch('https://query.wikidata.org/sparql?format=json', {
    method: 'POST',
    headers: { 'User-Agent': 'WorldSurveyNames/1.0 (geography game build script)', Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `query=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error(`wikidata ${res.status}`);
  const rows = (await res.json()).results.bindings.map((b) => ({
    id: b.p.value.split('/').pop(),
    labels: Object.fromEntries(langs.filter((l) => b[v(l)]).map((l) => [l, b[v(l)].value])),
  }));
  const out = { retrieved: new Date().toISOString().slice(0, 10), rows };
  await mkdir(cacheDir, { recursive: true });
  await writeFile(file, JSON.stringify(out));
  return out;
}

const refresh = process.argv.includes('--refresh');
const data = JSON.parse(await readFile(path.join(root, 'data/countries.json'), 'utf8'));
const enc = JSON.parse(await readFile(path.join(root, 'data/encyclopedia.json'), 'utf8'));
// The highest points the pages print: English label and Wikidata entity, from data/facts.json.
const factsFile = path.join(root, 'data/facts.json');
const peaks = [];
if (existsSync(factsFile)) {
  const facts = JSON.parse(await readFile(factsFile, 'utf8'));
  for (const c of Object.values(facts.countries)) { const p = c.facts?.highestPoint; if (p?.name && p.qid && !peaks.some((x) => x.qid === p.qid)) peaks.push({ name: p.name, qid: p.qid }); }
}
const wdPeaks = peaks.length ? await wikidataPeaks(refresh, peaks) : { retrieved: null, rows: [] };
const peakLabels = new Map(wdPeaks.rows.map((r) => [r.id, r.labels]));
const wc = new Map(require(path.join(root, 'tools/node_modules/world-countries/countries.json')).map((c) => [c.cca3, c]));
const wd = await wikidataCapitals(refresh);
const capsByIso = new Map();
for (const r of wd.rows) (capsByIso.get(r.iso3) || capsByIso.set(r.iso3, []).get(r.iso3)).push(r);

const countries = data.countries;
const regions = [...new Set(countries.map((c) => c.region).filter(Boolean))].sort();
const subregions = [...new Set(countries.map((c) => c.subregion).filter(Boolean))].sort();
// English language name (as data/countries.json spells it) -> ISO 639-3 code, from world-countries.
const langCode = new Map();
for (const c of wc.values()) for (const [code, name] of Object.entries(c.languages || {})) if (!langCode.has(name)) langCode.set(name, code);
// A language a correction introduces (tools/facts/language-corrections.json) is named too, by the code the
// correction gives it. The names the corrections replace stay in the file: the game reads data/countries.json
// as it is and still asks for them.
const langFixFile = path.join(root, 'tools/facts/language-corrections.json');
const langFixes = existsSync(langFixFile) ? JSON.parse(await readFile(langFixFile, 'utf8')).corrections ?? [] : [];
for (const fix of langFixes) for (const x of fix.languages ?? []) if (x.name && x.code && !langCode.has(x.name)) langCode.set(x.name, x.code);
const languages = [...new Set([...countries.flatMap((c) => c.languages || []), ...langFixes.flatMap((fix) => (fix.languages ?? []).map((x) => x.name))])].sort();
const encRows = Array.isArray(enc.countries) ? enc.countries : Object.values(enc.countries);
const currencies = [...new Set(encRows.flatMap((r) => (r.currencies || []).map((k) => k.code)).filter(Boolean))].sort();

const report = {};
const locales = {};
for (const l of TARGETS) {
  const ov = await readJson(path.join(here, 'overrides', `${l}.json`), {});
  const region = new Intl.DisplayNames([l], { type: 'region', fallback: 'none' });
  const language = new Intl.DisplayNames([l], { type: 'language', fallback: 'none' });
  const currency = new Intl.DisplayNames([l], { type: 'currency', fallback: 'none' });
  const miss = { countries: [], capitals: [], capitalsUnmatched: [], regions: [], subregions: [], languages: [], currencies: [], peaks: [] };
  const out = { countries: {}, regions: {}, subregions: {}, languages: {}, currencies: {}, peaks: {} };

  for (const c of countries) {
    const o = ov.countries?.[c.iso3] || {};
    const w = wc.get(c.iso3)?.translations?.[WC_KEY[l]];
    const name = o.name || (c.iso2 && region.of(c.iso2)) || w?.common || null;
    if (!name) miss.countries.push(c.iso3);
    const entry = { name: name || c.name };
    const official = o.official || w?.official || null;
    if (official && official !== entry.name) entry.official = official;
    if (c.capital) {
      let cap = o.capital || null;
      if (!cap) {
        const cands = capsByIso.get(c.iso3) || [];
        const hit = cands.find((r) => norm(r.labels.en) === norm(c.capital)) || (cands.length === 1 ? cands[0] : null);
        if (hit) cap = WD_LANGS[l].map((k) => hit.labels[k]).find(Boolean) || null;
        else if (c.sovereign) miss.capitalsUnmatched.push(`${c.iso3} ${c.capital}`);
      }
      if (!cap && c.sovereign) miss.capitals.push(`${c.iso3} ${c.capital}`);
      entry.capital = cap || c.capital;
    }
    out.countries[c.iso3] = entry;
  }
  for (const r of regions) { const v = ov.regions?.[r] || (M49[r] && region.of(M49[r])); if (!v) miss.regions.push(r); out.regions[r] = v || r; }
  for (const r of subregions) { const v = ov.subregions?.[r] || (M49[r] && region.of(M49[r])); if (!v) miss.subregions.push(r); out.subregions[r] = v || r; }
  for (const n of languages) {
    let v = ov.languages?.[n];
    if (!v && langCode.has(n)) { try { v = language.of(langCode.get(n)); } catch { v = null; } }
    if (!v) miss.languages.push(n);
    out.languages[n] = v || n;
  }
  for (const code of currencies) { let v = ov.currencies?.[code]; if (!v) { try { v = currency.of(code); } catch { v = null; } } if (!v) miss.currencies.push(code); out.currencies[code] = v || code; }
  // Highest points: the override, else the Wikidata label in the language. A label equal to the English one
  // is not stored, and a point without a label in the language keeps its English one on the page.
  for (const p of [...peaks].sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const labels = peakLabels.get(p.qid) || {};
    const v = ov.peaks?.[p.name] || WD_LANGS[l].map((k) => labels[k]).find(Boolean) || null;
    if (!v) miss.peaks.push(p.name);
    else if (v !== p.name) out.peaks[p.name] = v;
  }
  locales[l] = out;
  report[l] = miss;
}

const result = {
  generated: new Date().toISOString().slice(0, 10),
  sources: [
    { what: 'Country, region, subregion, language and currency names', name: `Unicode CLDR ${process.versions.cldr} through Node Intl.DisplayNames`, url: 'https://cldr.unicode.org/', licence: 'Unicode License v3' },
    { what: 'Official country names; language codes', name: 'world-countries (mledoze/countries)', url: 'https://github.com/mledoze/countries', licence: 'ODbL 1.0' },
    { what: 'Capital city names', name: 'Wikidata labels', url: 'https://www.wikidata.org/', licence: 'CC0 1.0', retrieved: wd.retrieved },
    ...(peaks.length ? [{ what: 'Names of the highest points, where the language has no rule of its own for them (src/i18n/grammar)', name: 'Wikidata labels', url: 'https://www.wikidata.org/', licence: 'CC0 1.0', retrieved: wdPeaks.retrieved }] : []),
    { what: 'Corrections and usual names where they differ', name: 'tools/i18n/overrides', licence: 'Own work' },
  ],
  locales,
};
await writeFile(path.join(root, 'data/names.json'), JSON.stringify(result, null, 1) + '\n');
const sovereign = countries.filter((c) => c.sovereign).length;
for (const l of TARGETS) {
  const m = report[l];
  console.log(`${l}: ${Object.keys(locales[l].countries).length} countries (${sovereign} sovereign), fallbacks -> countries ${m.countries.length}, capitals ${m.capitals.length} (unmatched in Wikidata ${m.capitalsUnmatched.length}), regions ${m.regions.length}, subregions ${m.subregions.length}, languages ${m.languages.length}, currencies ${m.currencies.length}; highest points: ${Object.keys(locales[l].peaks).length} of ${peaks.length} named differently from English, ${m.peaks.length} without a label`);
  for (const [k, v] of Object.entries(m)) if (v.length && process.argv.includes('--verbose')) console.log(`  ${k}: ${v.join('; ')}`);
}
