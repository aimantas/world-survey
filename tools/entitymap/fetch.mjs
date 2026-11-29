// Looks up and checks the Wikidata items the EntityMap names in `sameAs`, and writes them to
// tools/entitymap/wikidata.json. Not part of the build: it reads the network (or its cache); the build reads
// only the file it writes, which is kept in git so every identifier can be reviewed.
//
//   node tools/entitymap/fetch.mjs            use the cached answers when there are any
//   node tools/entitymap/fetch.mjs --refresh  ask Wikidata again
//
// Nothing here is guessed. A country's item is the one that carries its ISO 3166-1 alpha-3 code (P298, best
// rank) and is an instance of "country" (Q6256) or "sovereign state" (Q3624078); exactly one item must pass,
// and its English label must be the country's name, official name or a listed spelling in our own data. The
// other items (regions, sources, the one concept) are pinned by hand below, each with the English label it
// must still carry; a label that has changed stops the script instead of being accepted.
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, TOOLS } from '../encyclopedia/lib.mjs';
import { USER_AGENT } from '../facts/registry.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(TOOLS, '.cache', 'entitymap');
const OUT = path.join(HERE, 'wikidata.json');
const refresh = process.argv.includes('--refresh');
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };

// Pinned by hand on 2026-11-24 after reading each item's label and description on Wikidata.
export const PINNED = {
  europe: { qid: 'Q46', label: 'Europe' },
  asia: { qid: 'Q48', label: 'Asia' },
  africa: { qid: 'Q15', label: 'Africa' },
  americas: { qid: 'Q828', label: 'Americas' },
  // Q55643 is Australasia, Melanesia, Micronesia and Polynesia, as the site's region is; Q538 leaves Australasia out.
  oceania: { qid: 'Q55643', label: 'Oceania' },
  worldBank: { qid: 'Q7164', label: 'World Bank' },
  wikidata: { qid: 'Q2013', label: 'Wikidata' },
  naturalEarth: { qid: 'Q6980476', label: 'Natural Earth' },
  spacedRepetition: { qid: 'Q1095869', label: 'spaced repetition' },
};
const COUNTRY_TYPES = ['Q6256', 'Q3624078'];
// An English label on Wikidata that is none of the names our data holds for the country, accepted by hand
// with the reason. Anything else that does not match stops the script.
const ACCEPTED_LABELS = {
  TUR: ['Turkey'], // Q43: Wikidata's English label is still the name used before "Türkiye" was adopted in 2022
};

async function cached(name, load) {
  const file = path.join(CACHE, name);
  if (!refresh && (await exists(file))) return JSON.parse(await readFile(file, 'utf8'));
  const data = { retrieved: new Date().toISOString().slice(0, 10), ...(await load()) };
  await mkdir(CACHE, { recursive: true });
  await writeFile(file, JSON.stringify(data));
  return data;
}

const cj = JSON.parse(await readFile(path.join(ROOT, 'data/countries.json'), 'utf8'));
const enc = JSON.parse(await readFile(path.join(ROOT, 'data/encyclopedia.json'), 'utf8')).countries;
const sov = cj.countries.filter((c) => c.sovereign).sort((a, b) => a.iso3.localeCompare(b.iso3));
if (sov.length !== 195) throw new Error(`expected 195 countries, got ${sov.length}`);

const byCode = await cached('countries.json', async () => {
  const query = `SELECT ?c ?iso3 ?label ?desc (GROUP_CONCAT(DISTINCT STRAFTER(STR(?t), "entity/"); separator=" ") AS ?types) WHERE {
  VALUES ?iso3 { ${sov.map((c) => `"${c.iso3}"`).join(' ')} }
  ?c wdt:P298 ?iso3 .
  OPTIONAL { ?c wdt:P31 ?t }
  OPTIONAL { ?c rdfs:label ?label FILTER(LANG(?label) = "en") }
  OPTIONAL { ?c schema:description ?desc FILTER(LANG(?desc) = "en") }
} GROUP BY ?c ?iso3 ?label ?desc`;
  const res = await fetch('https://query.wikidata.org/sparql?format=json', {
    method: 'POST',
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `query=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error(`Wikidata answered HTTP ${res.status}`);
  const json = await res.json();
  if (!Array.isArray(json?.results?.bindings)) throw new Error('unexpected response shape');
  return { rows: json.results.bindings.map((b) => ({ qid: b.c.value.split('/').pop(), iso3: b.iso3.value, label: b.label?.value ?? null, description: b.desc?.value ?? null, types: (b.types?.value ?? '').split(' ').filter(Boolean) })) };
});

const pinned = await cached('pinned.json', async () => {
  const ids = Object.values(PINNED).map((p) => p.qid);
  const res = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=labels|descriptions&languages=en&format=json`, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`Wikidata answered HTTP ${res.status}`);
  const json = await res.json();
  return { entities: Object.fromEntries(ids.map((id) => [id, { label: json.entities?.[id]?.labels?.en?.value ?? null, description: json.entities?.[id]?.descriptions?.en?.value ?? null }])) };
});

// ---------- Countries: exactly one country item per code, with a label we know ----------
const plain = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^the /, '').replace(/[^a-z0-9]+/g, ' ').trim();
const countries = {};
const problems = [];
for (const c of sov) {
  const candidates = byCode.rows.filter((r) => r.iso3 === c.iso3);
  const states = candidates.filter((r) => r.types.some((t) => COUNTRY_TYPES.includes(t)));
  if (states.length !== 1) { problems.push(`${c.iso3} ${c.name}: ${states.length} items with this code are a country or a sovereign state (${candidates.map((r) => `${r.qid} ${r.label}`).join('; ') || 'none carry the code'})`); continue; }
  const item = states[0], e = enc[c.iso3];
  const known = [c.name, e?.official, ...(e?.altSpellings ?? []), ...(e?.nativeNames ?? []).flatMap((n) => [n.official, n.common]), ...(ACCEPTED_LABELS[c.iso3] ?? [])].map(plain);
  if (!known.includes(plain(item.label))) { problems.push(`${c.iso3} ${c.name}: the item ${item.qid} is labelled "${item.label}", which is none of the country's names in our data`); continue; }
  countries[c.iso3] = { qid: item.qid, label: item.label, description: item.description, instanceOf: item.types.filter((t) => COUNTRY_TYPES.includes(t)), otherItemsWithTheCode: candidates.filter((r) => r !== item).map((r) => `${r.qid} ${r.label}`) };
}

// ---------- Pinned items: the label must still be the one that was read ----------
const items = {};
for (const [key, pin] of Object.entries(PINNED)) {
  const got = pinned.entities[pin.qid];
  if (!got?.label) { problems.push(`${key}: ${pin.qid} has no English label`); continue; }
  if (got.label !== pin.label) { problems.push(`${key}: ${pin.qid} is labelled "${got.label}", pinned as "${pin.label}"`); continue; }
  items[key] = { qid: pin.qid, label: got.label, description: got.description };
}

if (problems.length) {
  console.error(`NOT WRITTEN: ${problems.length} items could not be confirmed:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
const doc = {
  retrieved: [byCode.retrieved, pinned.retrieved].sort().pop(),
  source: 'Wikidata (CC0 1.0), https://www.wikidata.org/',
  method: 'Countries: the one item with the ISO 3166-1 alpha-3 code (P298) that is an instance of country (Q6256) or sovereign state (Q3624078), its English label checked against the names in data/. Other items: pinned by hand in tools/entitymap/fetch.mjs, their English label checked at retrieval.',
  countries,
  items,
};
await writeFile(OUT, `${JSON.stringify(doc, null, 1)}\n`);
console.log(`tools/entitymap/wikidata.json: ${Object.keys(countries).length} countries and ${Object.keys(items).length} other items confirmed on Wikidata (retrieved ${doc.retrieved})`);
const twice = Object.entries(countries).filter(([, v]) => v.otherItemsWithTheCode.length);
if (twice.length) console.log(`  codes carried by a second item, which is not a country: ${twice.map(([iso, v]) => `${iso} (${v.otherItemsWithTheCode.join(', ')})`).join('; ')}`);
