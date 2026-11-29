// Cross-checks every country's official languages against Wikidata. Not part of the build: it reads the
// network (or its cache) and prints a report; the corrections themselves are typed by hand into
// language-corrections.json.
//
//   node tools/facts/language-check.mjs            compare, using the cached Wikidata answer when there is one
//   node tools/facts/language-check.mjs --refresh  ask Wikidata again
//   node tools/facts/language-check.mjs --json     the disagreements as JSON
//
// world-countries side: the languages of each of the 195 by ISO 639-3 code, as world-countries 5.1.0 keys them
// (data/countries.json keeps only the names), before and after tools/facts/language-corrections.json is
// applied. Wikidata side: "official language" (P37) statements that are not deprecated and carry no end date
// (P582), on the item with the country's ISO alpha-3 code or on one of the aliases in registry.mjs, with the
// language's ISO 639-3 code (P220). A language item without a code is listed by its label and can never match.
//
// A disagreement is not an error in either source. world-countries lists national, regional and widely spoken
// languages beside the official ones and files some under a macrolanguage or a dialect code; Wikidata lists
// what editors entered as official, sometimes at sub-national level. Only a difference whose reason can be
// stated with the law and its date goes into the corrections file.
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, TOOLS } from '../encyclopedia/lib.mjs';
import { USER_AGENT, SOURCES, WIKIDATA_ALIASES } from './registry.mjs';
import { applyLanguageCorrections, languageCorrections } from './corrections.mjs';

const CACHE = path.join(TOOLS, '.cache', 'facts', 'wikidata', 'languages.json');
const args = new Set(process.argv.slice(2));
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
const ENTITY = 'http://www.wikidata.org/entity/';
const require = createRequire(import.meta.url);

const QUERY = `SELECT ?c ?iso3 ?lang ?code ?en ?rank ?end WHERE {
  { ?c wdt:P298 ?iso3 . } UNION { VALUES ?c { ${Object.keys(WIKIDATA_ALIASES).map((q) => `wd:${q}`).join(' ')} } }
  ?c p:P37 ?st . ?st ps:P37 ?lang ; wikibase:rank ?rank .
  OPTIONAL { ?lang wdt:P220 ?code }
  OPTIONAL { ?lang rdfs:label ?en . FILTER(LANG(?en) = "en") }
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
const sov = cj.countries.filter((c) => c.sovereign).sort((a, b) => a.name.localeCompare(b.name, 'en'));
// Codes come from world-countries, which keys each language by ISO 639-3; a corrected country takes the codes
// of its correction.
const wc = new Map(require(path.join(TOOLS, 'node_modules/world-countries/countries.json')).map((c) => [c.cca3, c]));
const codeOf = new Map();
for (const c of wc.values()) for (const [code, name] of Object.entries(c.languages || {})) if (!codeOf.has(name)) codeOf.set(name, code);
for (const fix of languageCorrections().corrections) for (const x of fix.languages) codeOf.set(x.name, x.code);
const codes = (c) => (c.languages ?? []).map((n) => codeOf.get(n) ?? `(${n})`);
const nameOf = new Map([...codeOf].map(([name, code]) => [code, name]));
const before = new Map(sov.map((c) => [c.iso3, codes(c)]));
const applied = applyLanguageCorrections(cj, null);
const after = new Map(sov.map((c) => [c.iso3, codes(c)]));

const wd = await wikidata();
const current = new Map();
for (const r of wd.rows) {
  const iso = r.iso3 ?? WIKIDATA_ALIASES[r.c.replace(ENTITY, '')];
  if (!iso || !before.has(iso) || r.rank?.endsWith('DeprecatedRank') || r.end) continue;
  const label = r.code ?? `(${r.en ?? r.lang.replace(ENTITY, '')})`;
  if (!current.has(iso)) current.set(iso, new Map());
  current.get(iso).set(label, r.en ?? null);
}
const show = (code, names) => (code.startsWith('(') ? code : `${names?.get(code) ?? nameOf.get(code) ?? '?'} (${code})`);
const rows = [];
for (const c of sov) {
  const here = new Set(after.get(c.iso3)), w = current.get(c.iso3) ?? new Map();
  const onlyHere = [...here].filter((x) => !w.has(x)).sort();
  const onlyWd = [...w.keys()].filter((x) => !here.has(x)).sort();
  if (onlyHere.length || onlyWd.length) {
    rows.push({ iso3: c.iso3, name: c.name, worldCountries: before.get(c.iso3), corrected: after.get(c.iso3).join() === before.get(c.iso3).join() ? null : after.get(c.iso3), wikidata: [...w.keys()].sort(), onlyHere: onlyHere.map((x) => show(x)), onlyWikidata: onlyWd.map((x) => show(x, w)) });
  }
}
const noStatement = sov.filter((c) => !current.has(c.iso3)).map((c) => c.iso3);

if (args.has('--json')) {
  console.log(JSON.stringify({ retrieved: wd.retrieved, applied, disagreements: rows, noCurrentStatement: noStatement }, null, 1));
} else {
  console.log(`Wikidata P37 as retrieved ${wd.retrieved}: ${wd.rows.length} statements; ${sov.length} countries compared`);
  console.log(`corrections applied from language-corrections.json: ${applied.length ? applied.map((a) => a.iso3).join(', ') : 'none'}`);
  console.log(`agree: ${sov.length - rows.length}; disagree: ${rows.length}${noStatement.length ? `; no current statement in Wikidata: ${noStatement.join(', ')}` : ''}\n`);
  for (const r of rows) {
    console.log(`${r.iso3} ${r.name}${r.corrected ? ' (corrected)' : ''}:${r.onlyHere.length ? ` only here: ${r.onlyHere.join(', ')}.` : ''}${r.onlyWikidata.length ? ` only in Wikidata: ${r.onlyWikidata.join(', ')}.` : ''}`);
  }
}
