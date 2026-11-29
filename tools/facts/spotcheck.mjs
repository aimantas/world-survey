// Spot check of data/facts.json against the live source APIs, by a different route than the collector takes.
//
//   node tools/facts/spotcheck.mjs                    # Cuba, Latvia, Brazil, Nigeria, Tuvalu
//   node tools/facts/spotcheck.mjs CUB,LVA            # other countries by ISO alpha-3
//
// World Bank: one request per indicator for the chosen countries with `mrnev=1` (most recent value), where the
// collector reads a year range for all countries. Where mrnev answers with an empty row, the last ten years are
// read instead and the line says so. Wikidata: the "truthy" values (wdt:) of the country item, where the
// collector reads every statement with its rank. Nothing is cached or written; exit 1 if a value differs.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from '../encyclopedia/lib.mjs';
import { USER_AGENT, SOURCES, FIELDS, ORGANISATIONS, WIKIDATA_ALIASES, WB_WINDOW_FROM } from './registry.mjs';

const isos = (process.argv[2] ?? 'CUB,LVA,BRA,NGA,TUV').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
const facts = JSON.parse(await readFile(path.join(ROOT, 'data/facts.json'), 'utf8'));
const cj = JSON.parse(await readFile(path.join(ROOT, 'data/countries.json'), 'utf8'));
const nameOf = new Map(cj.countries.map((c) => [c.iso3, c.name]));
for (const iso of isos) if (!facts.countries[iso]) throw new Error(`${iso} is not one of the 195`);
const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, accept = 'application/json') {
  for (let i = 0; i < 4; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: accept } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (i === 3) throw new Error(`${url}: ${e.message}`);
      await sleep(1500 * (i + 1));
    }
  }
}

let checked = 0, differ = 0;
const line = (iso, what, mine, theirs, ok, note = '') => {
  checked++;
  if (!ok) differ++;
  console.log(`${ok ? 'ok  ' : 'DIFF'} ${iso} ${what.padEnd(22)} facts.json ${String(mine).padEnd(26)} source ${String(theirs).padEnd(26)}${note}`);
};
const show = (v) => (v ? `${v.value}${v.year != null ? ` (${v.year})` : ''}` : 'no value');

// ---------- World Bank ----------
const thisYear = new Date().getUTCFullYear();
for (const f of FIELDS.filter((x) => x.indicator && facts.fields[x.id])) {
  const base = `https://api.worldbank.org/v2/country/${isos.join(';')}/indicator/${f.indicator}?format=json&per_page=1000`;
  const recent = await getJson(`${base}&mrnev=1`);
  const latest = new Map();
  for (const row of recent[1] ?? []) if (row.value != null) latest.set(row.countryiso3code, { value: Number(row.value), year: Number(row.date) });
  let note = '';
  const missing = isos.filter((iso) => !latest.has(iso));
  if (missing.length) {
    const range = await getJson(`${base}&date=${thisYear - 10}:${thisYear}`);
    for (const row of range[1] ?? []) {
      if (row.value == null || !missing.includes(row.countryiso3code)) continue;
      const prev = latest.get(row.countryiso3code);
      if (!prev || Number(row.date) > prev.year) latest.set(row.countryiso3code, { value: Number(row.value), year: Number(row.date), ranged: true });
    }
  }
  for (const iso of isos) {
    const mine = facts.countries[iso].facts[f.id] ?? null;
    let theirs = latest.get(iso) ?? null;
    if (theirs?.ranged) note = '  (mrnev was empty; read from the last ten years)';
    else note = '';
    if (theirs && f.zeroIsMissing && theirs.value === 0) { theirs = null; note = '  (source says exactly 0; treated as no value)'; }
    // Both have a value: same year and same rounded figure. Neither has one: agreement. Only the source has one:
    // fine when it is older than the collector's window, a difference otherwise.
    const ok = mine && theirs ? mine.year === theirs.year && mine.value === round(theirs.value, f.decimals) : !mine && !theirs ? true : Boolean(!mine && theirs && theirs.year < WB_WINDOW_FROM);
    line(iso, f.id, show(mine), theirs ? `${round(theirs.value, f.decimals)} (${theirs.year})` : 'no value', ok, note);
  }
  await sleep(120);
}

// ---------- Wikidata ----------
const sparql = async (q) => (await getJson(`${SOURCES.wikidata.api}?format=json&query=${encodeURIComponent(q)}`, 'application/sparql-results+json')).results.bindings;
const values = isos.map((i) => `"${i}"`).join(' ');
const alias = Object.entries(WIKIDATA_ALIASES).filter(([, iso]) => isos.includes(iso));
{
  const rows = await sparql(`SELECT ?iso3 ?peak ?label ?elev WHERE { VALUES ?iso3 { ${values} } ?c wdt:P298 ?iso3 ; wdt:P610 ?peak . OPTIONAL { ?peak wdt:P2044 ?elev } OPTIONAL { ?peak rdfs:label ?label . FILTER(LANG(?label) IN ("en", "mul")) } }`);
  for (const iso of isos) {
    const mine = facts.countries[iso].facts.highestPoint ?? null;
    const theirs = rows.filter((r) => r.iso3.value === iso).map((r) => ({ name: r.label?.value, value: r.elev ? Number(r.elev.value) : null }));
    const ok = mine ? theirs.some((t) => t.name === mine.name && t.value != null && Math.abs(t.value - mine.value) <= 0.05) : true;
    line(iso, 'highestPoint', mine ? `${mine.name} ${mine.value} m` : 'no value', theirs.map((t) => `${t.name} ${t.value} m`).join(' / ') || 'no value', ok, mine ? '' : '  (not used: see gaps in data/facts.json)');
  }
  const sides = await sparql(`SELECT ?iso3 ?label WHERE { VALUES ?iso3 { ${values} } ?c wdt:P298 ?iso3 ; wdt:P1622 ?side . ?side rdfs:label ?label . FILTER(LANG(?label) IN ("en", "mul")) }`);
  for (const iso of isos) {
    const mine = facts.countries[iso].facts.drivingSide?.value ?? 'no value';
    const theirs = [...new Set(sides.filter((r) => r.iso3.value === iso).map((r) => r.label.value.toLowerCase()))].join('/') || 'no value';
    line(iso, 'drivingSide', mine, theirs, mine === theirs);
  }
  // Memberships: the truthy "member of" values of the country item (and of an alias item) among the published
  // organisations. A former membership has an end date and is not truthy-filtered by Wikidata, so the list is
  // compared one way: every organisation in data/facts.json must be among the truthy values.
  const published = facts.organisations;
  const orgValues = published.map((o) => `wd:${o.qid}`).join(' ');
  const mem = await sparql(`SELECT ?iso3 ?org WHERE { VALUES ?iso3 { ${values} } VALUES ?org { ${orgValues} } ?c wdt:P298 ?iso3 ; wdt:P463 ?org . }`);
  const viaAlias = alias.length ? await sparql(`SELECT ?c ?org WHERE { VALUES ?c { ${alias.map(([q]) => `wd:${q}`).join(' ')} } VALUES ?org { ${orgValues} } ?c wdt:P463 ?org . }`) : [];
  for (const iso of isos) {
    const mine = facts.countries[iso].organisations;
    const theirs = new Set([
      ...mem.filter((r) => r.iso3.value === iso).map((r) => r.org.value.split('/').pop()),
      ...viaAlias.filter((r) => WIKIDATA_ALIASES[r.c.value.split('/').pop()] === iso).map((r) => r.org.value.split('/').pop()),
    ]);
    const missing = mine.filter((id) => !theirs.has(published.find((o) => o.id === id).qid));
    line(iso, 'organisations', mine.join(',') || 'none', `${theirs.size} of the ${published.length} published, as truthy values`, missing.length === 0, missing.length ? `  missing in Wikidata now: ${missing.join(',')}` : '');
  }
}

const dropped = facts.droppedOrganisations.map((o) => o.id);
console.log(`\ncountries: ${isos.map((i) => nameOf.get(i)).join(', ')}; data/facts.json generated ${facts.generated}`);
console.log(`organisations not published (failed their check or have no checkable count): ${dropped.join(', ') || 'none'}; candidates in the registry: ${ORGANISATIONS.length}`);
console.log(`${checked} values compared, ${differ} differ`);
if (differ) process.exit(1);
