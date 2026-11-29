// Cross-checks every country's currencies against Wikidata. Not part of the build: it reads the network (or
// its cache) and prints a report; the corrections themselves are typed by hand into currency-corrections.json.
//
//   node tools/facts/currency-check.mjs            compare, using the cached Wikidata answer when there is one
//   node tools/facts/currency-check.mjs --refresh  ask Wikidata again
//   node tools/facts/currency-check.mjs --json     the disagreements as JSON
//
// world-countries side: the currency codes data/encyclopedia.json holds for each of the 195, before and after
// tools/facts/currency-corrections.json is applied. Wikidata side: "currency" (P38) statements that are not
// deprecated and carry no end date (P582), on the item with the country's ISO alpha-3 code or on one of the
// aliases in registry.mjs, with the currency's ISO 4217 code (P498). A currency item without a code is listed by
// its label and can never match.
//
// A disagreement is not an error in either source: Wikidata keeps historical and de facto currencies without an
// end date, and world-countries lists some currencies that circulate without being legal tender. Only a
// difference whose reason and date can be stated goes into the corrections file.
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, TOOLS } from '../encyclopedia/lib.mjs';
import { USER_AGENT, SOURCES, WIKIDATA_ALIASES } from './registry.mjs';
import { applyCurrencyCorrections } from './corrections.mjs';

const CACHE = path.join(TOOLS, '.cache', 'facts', 'wikidata', 'currencies.json');
const args = new Set(process.argv.slice(2));
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
const ENTITY = 'http://www.wikidata.org/entity/';

const QUERY = `SELECT ?c ?iso3 ?cur ?code ?en ?rank ?start ?end WHERE {
  { ?c wdt:P298 ?iso3 . } UNION { VALUES ?c { ${Object.keys(WIKIDATA_ALIASES).map((q) => `wd:${q}`).join(' ')} } }
  ?c p:P38 ?st . ?st ps:P38 ?cur ; wikibase:rank ?rank .
  OPTIONAL { ?cur wdt:P498 ?code }
  OPTIONAL { ?cur rdfs:label ?en . FILTER(LANG(?en) = "en") }
  OPTIONAL { ?st pq:P580 ?start }
  OPTIONAL { ?st pq:P582 ?end }
}`;

async function wikidata() {
  if (!args.has('--refresh') && (await exists(CACHE))) return JSON.parse(await readFile(CACHE, 'utf8'));
  const res = await fetch(`${SOURCES.wikidata.api}?format=json&query=${encodeURIComponent(QUERY)}`, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/sparql-results+json' } });
  if (!res.ok) throw new Error(`Wikidata answered HTTP ${res.status}`);
  const json = await res.json();
  if (!Array.isArray(json?.results?.bindings)) throw new Error('unexpected response shape');
  const out = { retrieved: new Date().toISOString().slice(0, 10), query: QUERY, rows: json.results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value]))) };
  await mkdir(path.dirname(CACHE), { recursive: true });
  await writeFile(CACHE, JSON.stringify(out));
  return out;
}

const cj = JSON.parse(await readFile(path.join(ROOT, 'data/countries.json'), 'utf8'));
const encDoc = JSON.parse(await readFile(path.join(ROOT, 'data/encyclopedia.json'), 'utf8'));
const sov = cj.countries.filter((c) => c.sovereign).sort((a, b) => a.name.localeCompare(b.name, 'en'));
const before = new Map(sov.map((c) => [c.iso3, encDoc.countries[c.iso3].currencies.map((x) => x.code)]));
const applied = applyCurrencyCorrections(cj, encDoc);
const after = new Map(sov.map((c) => [c.iso3, encDoc.countries[c.iso3].currencies.map((x) => x.code)]));

const wd = await wikidata();
const current = new Map(), ended = new Map();
for (const r of wd.rows) {
  const iso = r.iso3 ?? WIKIDATA_ALIASES[r.c.replace(ENTITY, '')];
  if (!iso || !before.has(iso) || r.rank?.endsWith('DeprecatedRank')) continue;
  const label = r.code ?? `(${r.en ?? r.cur.replace(ENTITY, '')})`;
  const into = r.end ? ended : current;
  if (!into.has(iso)) into.set(iso, new Map());
  into.get(iso).set(label, { since: r.start?.slice(0, 10) ?? null, until: r.end?.slice(0, 10) ?? null, name: r.en ?? null });
}
// A currency with one open statement and one closed one (re-adopted, or entered twice) counts as current.
const rows = [];
for (const c of sov) {
  const wc = new Set(after.get(c.iso3)), w = current.get(c.iso3) ?? new Map();
  const onlyWc = [...wc].filter((x) => !w.has(x)).sort();
  const onlyWd = [...w.keys()].filter((x) => !wc.has(x)).sort();
  if (onlyWc.length || onlyWd.length) {
    rows.push({ iso3: c.iso3, name: c.name, worldCountries: before.get(c.iso3), corrected: after.get(c.iso3).join() === before.get(c.iso3).join() ? null : after.get(c.iso3), wikidata: [...w.keys()].sort(), onlyHere: onlyWc, onlyWikidata: onlyWd.map((x) => `${x}${w.get(x).since ? ` since ${w.get(x).since}` : ''}`), endedInWikidata: [...(ended.get(c.iso3) ?? new Map())].filter(([k]) => !w.has(k)).map(([k, v]) => `${k} until ${v.until}`) });
  }
}
const noStatement = sov.filter((c) => !current.has(c.iso3)).map((c) => c.iso3);

if (args.has('--json')) {
  console.log(JSON.stringify({ retrieved: wd.retrieved, applied, disagreements: rows, noCurrentStatement: noStatement }, null, 1));
} else {
  console.log(`Wikidata P38 as retrieved ${wd.retrieved}: ${wd.rows.length} statements; ${sov.length} countries compared`);
  console.log(`corrections applied from currency-corrections.json: ${applied.length ? applied.map((a) => a.iso3).join(', ') : 'none'}`);
  console.log(`agree: ${sov.length - rows.length}; disagree: ${rows.length}${noStatement.length ? `; no current statement in Wikidata: ${noStatement.join(', ')}` : ''}\n`);
  for (const r of rows) {
    console.log(`${r.iso3} ${r.name}: here ${(r.corrected ?? r.worldCountries).join(', ') || 'none'}${r.corrected ? ` (world-countries: ${r.worldCountries.join(', ')})` : ''} | Wikidata ${r.wikidata.join(', ') || 'none'}`);
    if (r.onlyHere.length) console.log(`    only here: ${r.onlyHere.join(', ')}`);
    if (r.onlyWikidata.length) console.log(`    only in Wikidata: ${r.onlyWikidata.join(', ')}`);
    if (r.endedInWikidata.length) console.log(`    ended in Wikidata: ${r.endedInWikidata.join(', ')}`);
  }
}
