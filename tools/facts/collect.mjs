// Builds data/facts.json from the registry (tools/facts/registry.mjs): extra country facts with their year and
// source, the member lists of an allowlist of international organisations, and a record of what is missing.
//
//   node tools/facts/collect.mjs              # download what is missing into tools/.cache/facts/, then derive
//   node tools/facts/collect.mjs --offline    # never touch the network (fails if the cache is incomplete)
//   node tools/facts/collect.mjs --force-wb   # refresh the World Bank responses
//   node tools/facts/collect.mjs --force-wd   # refresh the Wikidata responses
//
// Raw responses are cached outside git with a manifest (URL, bytes, SHA-256, retrieval date). Nothing from the
// cache is executed; a response is accepted only if it parses as JSON of the expected shape. The same cache
// gives byte-identical output: `generated` is the latest retrieval date in the manifest.
//
// A value keeps the year the source gives it. A missing value is absent, never zero. A field or an organisation
// that fails its checks is left out and named under `dropped`, not published with a caveat.
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, TOOLS, REGIONS, MIN_RANK_YEAR, rankBy } from '../encyclopedia/lib.mjs';
import { USER_AGENT, SOURCES, FIELDS, ORGANISATIONS, DROPPED, WIKIDATA_ALIASES, WB_WINDOW_FROM, WB_LICENCE_OK, MIN_COVERAGE, EXPECT_AS_OF } from './registry.mjs';

const CACHE = path.join(TOOLS, '.cache', 'facts');
const args = new Set(process.argv.slice(2));
const OFFLINE = args.has('--offline');

const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Requests ----------
const WB = 'https://api.worldbank.org/v2';
export const wbDefinitionUrl = (code) => `${WB}/indicator/${code}?format=json`;
export const wbLicenceUrl = (apiSource, code) => `${WB}/sources/${apiSource}/series/${code}/metadata?format=json`;
export const wbRangeUrl = (code, from, to) => `${WB}/country/all/indicator/${code}?format=json&date=${from}:${to}&per_page=20000`;

const ENTITY = 'http://www.wikidata.org/entity/';
export const QUERIES = {
  // Every membership statement for the allowlisted organisations, with its rank and end date, so that former
  // and deprecated memberships can be told apart here rather than hidden by the query.
  members: `SELECT ?org ?c ?iso3 ?rank ?end WHERE {
  VALUES ?org { ${ORGANISATIONS.map((o) => `wd:${o.qid}`).join(' ')} }
  ?c p:P463 ?st . ?st ps:P463 ?org ; wikibase:rank ?rank .
  OPTIONAL { ?c wdt:P298 ?iso3 }
  OPTIONAL { ?st pq:P582 ?end }
}`,
  // Highest point (P610) of every item with an ISO alpha-3 code, each candidate's labels and every elevation
  // statement (P2044) normalised to metres.
  highestPoint: `SELECT ?iso3 ?peak ?en ?mul ?rank ?end ?erank ?elev WHERE {
  ?c wdt:P298 ?iso3 .
  ?c p:P610 ?st . ?st ps:P610 ?peak ; wikibase:rank ?rank .
  OPTIONAL { ?st pq:P582 ?end }
  OPTIONAL { ?peak rdfs:label ?en . FILTER(LANG(?en) = "en") }
  OPTIONAL { ?peak rdfs:label ?mul . FILTER(LANG(?mul) = "mul") }
  OPTIONAL { ?peak p:P2044 ?est . ?est wikibase:rank ?erank ; psn:P2044 ?n . ?n wikibase:quantityAmount ?elev . }
}`,
  // Driving side (P1622) of every item with an ISO alpha-3 code.
  drivingSide: `SELECT ?iso3 ?side ?en ?mul ?rank ?end WHERE {
  ?c wdt:P298 ?iso3 .
  ?c p:P1622 ?st . ?st ps:P1622 ?side ; wikibase:rank ?rank .
  OPTIONAL { ?side rdfs:label ?en . FILTER(LANG(?en) = "en") }
  OPTIONAL { ?side rdfs:label ?mul . FILTER(LANG(?mul) = "mul") }
  OPTIONAL { ?st pq:P582 ?end }
}`,
};
const sparqlUrl = (q) => `${SOURCES.wikidata.api}?format=json&query=${encodeURIComponent(q)}`;

// A World Bank answer is [meta, rows]; an error comes back as HTTP 200 with a message object.
const isWbData = (j) => Array.isArray(j) && j.length === 2 && !j[0]?.message && Array.isArray(j[1]);
const isWbMeta = (j) => Array.isArray(j?.source);
const isSparql = (j) => Array.isArray(j?.results?.bindings) && Array.isArray(j?.head?.vars);

async function download(url, dest, accept, valid) {
  if (OFFLINE) throw new Error(`--offline and ${path.relative(ROOT, dest)} is not cached`);
  await mkdir(path.dirname(dest), { recursive: true });
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: accept } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (!valid(JSON.parse(buf.toString('utf8')))) throw new Error('unexpected response shape');
      await writeFile(dest, buf);
      return;
    } catch (e) {
      last = e;
      await sleep(1500 * (i + 1));
    }
  }
  throw new Error(`${url}: ${last.message}`);
}

async function fetchAll() {
  await mkdir(CACHE, { recursive: true });
  const manifestPath = path.join(CACHE, 'manifest.json');
  const manifest = (await exists(manifestPath)) ? JSON.parse(await readFile(manifestPath, 'utf8')) : {};
  const today = new Date().toISOString().slice(0, 10);
  const toYear = new Date().getUTCFullYear();
  const get = async (key, url, rel, accept, valid, force, note = null) => {
    const dest = path.join(CACHE, rel);
    if (force || !(await exists(dest))) {
      console.log('fetch', key);
      await download(url, dest, accept, valid);
      await sleep(150); // one request at a time, with a pause: these are shared public endpoints
    }
    const buf = await readFile(dest);
    const prev = manifest[key];
    manifest[key] = prev && prev.sha256 === sha(buf) ? prev : { url: note ?? url, file: rel, bytes: buf.length, sha256: sha(buf), retrieved: today };
    return JSON.parse(buf.toString('utf8'));
  };

  const raw = { wb: {}, wd: {} };
  for (const f of FIELDS.filter((x) => SOURCES[x.source].api === SOURCES.wdi.api)) {
    const src = SOURCES[f.source];
    const force = args.has('--force-wb');
    raw.wb[f.id] = {
      definition: await get(`wb:def:${f.indicator}`, wbDefinitionUrl(f.indicator), `worldbank/${f.indicator}.definition.json`, 'application/json', isWbData, force),
      licence: await get(`wb:licence:${f.indicator}`, wbLicenceUrl(src.apiSource, f.indicator), `worldbank/${f.indicator}.licence.json`, 'application/json', isWbMeta, force),
      data: await get(`wb:data:${f.indicator}`, wbRangeUrl(f.indicator, WB_WINDOW_FROM, toYear), `worldbank/${f.indicator}.json`, 'application/json', isWbData, force),
    };
  }
  for (const name of Object.keys(QUERIES)) {
    raw.wd[name] = await get(`wikidata:${name}`, sparqlUrl(QUERIES[name]), `wikidata/${name}.json`, 'application/sparql-results+json', isSparql, args.has('--force-wd'), `${SOURCES.wikidata.api} (query "${name}" in tools/facts/collect.mjs)`);
  }
  // Keys of facts that left the registry stay in the cache folder but not in the manifest.
  const live = new Set([...FIELDS.filter((f) => f.indicator).flatMap((f) => [`wb:def:${f.indicator}`, `wb:licence:${f.indicator}`, `wb:data:${f.indicator}`]), ...Object.keys(QUERIES).map((n) => `wikidata:${n}`)]);
  for (const k of Object.keys(manifest)) if (!live.has(k)) delete manifest[k];
  const sorted = Object.fromEntries(Object.keys(manifest).sort().map((k) => [k, manifest[k]]));
  await writeFile(manifestPath, JSON.stringify(sorted, null, 2) + '\n');
  return { raw, manifest: sorted };
}

// ---------- Derive ----------
const bindings = (j) => j.results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])));
const qid = (uri) => uri?.startsWith(ENTITY) ? uri.slice(ENTITY.length) : null;
const rankOf = (uri) => (uri ?? '').split('#')[1] ?? '';
// Wikidata's "best" statements: preferred ones if there are any, else the normal ones; never deprecated.
function best(rows, key) {
  const live = rows.filter((r) => rankOf(r[key]) !== 'DeprecatedRank');
  const pref = live.filter((r) => rankOf(r[key]) === 'PreferredRank');
  return pref.length ? pref : live;
}
const decimalsOf = (n) => (String(n).split('.')[1] ?? '').length;

async function main() {
  const { raw, manifest } = await fetchAll();
  const cj = JSON.parse(await readFile(path.join(ROOT, 'data/countries.json'), 'utf8'));
  const sov = cj.countries.filter((c) => c.sovereign).sort((a, b) => a.iso3.localeCompare(b.iso3));
  if (sov.length !== 195) throw new Error(`expected 195 sovereign records, got ${sov.length}`);
  const isSov = new Set(sov.map((c) => c.iso3));
  const nameOf = new Map(cj.countries.map((c) => [c.iso3, c.name]));

  const facts = Object.fromEntries(sov.map((c) => [c.iso3, {}]));
  const fields = {};
  const dropped = DROPPED.map((d) => ({ ...d }));
  const gaps = [];
  const checks = [];
  const drop = (f, reason) => dropped.push({ id: f.id, what: f.label, source: f.indicator ? `World Bank ${f.indicator}` : `Wikidata, query ${f.query}`, reason });

  // ----- World Bank -----
  for (const f of FIELDS.filter((x) => x.indicator)) {
    const src = SOURCES[f.source];
    const r = raw.wb[f.id];
    const def = r.definition[1][0];
    if (!def || def.id !== f.indicator) { drop(f, 'The API has no definition for this code.'); continue; }
    if (def.source?.id !== src.apiSource) { drop(f, `The API now files this code under "${def.source?.value}" (source ${def.source?.id}), not under ${src.name}.`); continue; }
    const meta = Object.fromEntries((r.licence.source?.[0]?.concept?.[0]?.variable?.[0]?.metatype ?? []).map((m) => [m.id, m.value]));
    if (!WB_LICENCE_OK.test(meta.License_Type ?? '')) { drop(f, `The series licence is "${meta.License_Type ?? 'not stated'}", not CC BY 4.0.`); continue; }
    if (r.data[0].pages > 1) throw new Error(`${f.indicator}: ${r.data[0].pages} pages; raise per_page or narrow the window`);

    // The latest year with a value, per country. Rows for aggregates and territories are ignored.
    const latest = new Map();
    const zeros = new Set();
    for (const row of r.data[1]) {
      if (row.value == null || !isSov.has(row.countryiso3code)) continue;
      const year = Number(row.date);
      if (!Number.isInteger(year)) continue;
      if (f.zeroIsMissing && Number(row.value) === 0) { zeros.add(row.countryiso3code); continue; }
      const prev = latest.get(row.countryiso3code);
      if (!prev || year > prev.year) latest.set(row.countryiso3code, { year, value: Number(row.value) });
    }
    const bad = [];
    for (const [iso, v] of latest) {
      if (!Number.isFinite(v.value) || (f.range && (v.value < f.range[0] - 1e-9 || v.value > f.range[1] + 1e-9))) bad.push(`${iso} ${v.value}`);
    }
    if (bad.length) { drop(f, `Values outside the expected range ${JSON.stringify(f.range ?? 'finite')}: ${bad.slice(0, 5).join(', ')}.`); continue; }
    const current = [...latest.values()].filter((v) => v.year >= MIN_RANK_YEAR).length;
    const floor = f.minCoverage ?? MIN_COVERAGE;
    if (current < floor) { drop(f, `${current} of the 195 have a value from ${MIN_RANK_YEAR} or later; the floor for this field is ${floor}.`); continue; }

    const years = [...latest.values()].map((v) => v.year);
    fields[f.id] = {
      label: f.label, unit: f.unit, group: f.group, source: f.source, indicator: f.indicator, indicatorName: def.name,
      url: wbRangeUrl(f.indicator, WB_WINDOW_FROM, '<year of retrieval>'), page: f.source === 'wdi' ? `https://data.worldbank.org/indicator/${f.indicator}` : src.url,
      licence: meta.License_Type, pick: `latest year from ${WB_WINDOW_FROM} on with a value, per country`, decimals: f.decimals,
      ranks: f.rank, ...(f.rank ? { list: f.list } : { noRankReason: f.noRankReason }),
      apiLastUpdated: r.data[0].lastupdated ?? null, retrieved: manifest[`wb:data:${f.indicator}`].retrieved,
      coverage: { withValue: latest.size, current, oldestYear: years.length ? Math.min(...years) : null, latestYear: years.length ? Math.max(...years) : null },
    };
    for (const c of sov) {
      const v = latest.get(c.iso3);
      if (!v) { gaps.push(zeros.has(c.iso3) ? `${c.iso3}: World Bank ${f.indicator} is exactly 0 in every year it has; treated as no value` : `${c.iso3}: no World Bank ${f.indicator} since ${WB_WINDOW_FROM}`); continue; }
      const ranked = f.rank && v.year >= MIN_RANK_YEAR;
      if (f.rank && !ranked) gaps.push(`${c.iso3}: World Bank ${f.indicator} is from ${v.year}, not ranked`);
      facts[c.iso3][f.id] = { value: round(v.value, f.decimals), year: v.year, source: f.source, ranked };
    }
  }

  // ----- Wikidata: highest point -----
  {
    const f = FIELDS.find((x) => x.id === 'highestPoint');
    const byIso = new Map();
    for (const row of bindings(raw.wd.highestPoint)) {
      if (!isSov.has(row.iso3) || row.end) continue;
      if (!byIso.has(row.iso3)) byIso.set(row.iso3, []);
      byIso.get(row.iso3).push(row);
    }
    const found = new Map();
    const notes = [];
    for (const c of sov) {
      const rows = best(byIso.get(c.iso3) ?? [], 'rank');
      if (!rows.length) { notes.push(`${c.iso3}: no highest point (P610) in Wikidata`); continue; }
      const peaks = new Map();
      for (const row of rows) {
        if (!peaks.has(row.peak)) peaks.set(row.peak, []);
        peaks.get(row.peak).push(row);
      }
      const resolved = [];
      let unclear = null;
      for (const [uri, prs] of peaks) {
        const name = prs[0].en ?? prs[0].mul ?? null;
        if (!name) { unclear = `${qid(uri)} has no English label`; break; }
        const vals = [...new Set(best(prs.filter((p) => p.elev != null), 'erank').map((p) => p.elev))].map(Number).filter(Number.isFinite);
        if (!vals.length) { unclear = `${name} has no elevation (P2044)`; break; }
        // Two current elevations within a metre are the same survey, rounded differently: keep the more precise.
        if (Math.max(...vals) - Math.min(...vals) > 1) { unclear = `${name} has ${vals.length} current elevations (${vals.sort((a, b) => a - b).join(', ')} m)`; break; }
        const value = vals.sort((a, b) => decimalsOf(b) - decimalsOf(a) || b - a)[0];
        resolved.push({ name, qid: qid(uri), value });
      }
      if (unclear) { notes.push(`${c.iso3}: highest point not used: ${unclear}`); continue; }
      resolved.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'en'));
      const top = resolved[0];
      if (!(top.value > 0 && top.value <= 8849)) { notes.push(`${c.iso3}: highest point not used: ${top.name} at ${top.value} m is outside 0 to 8,849 m`); continue; }
      if (resolved.length > 1) checks.push(`${c.iso3}: Wikidata names ${resolved.length} highest points (${resolved.map((p) => `${p.name} ${p.value} m`).join(', ')}); the highest is used`);
      found.set(c.iso3, top);
    }
    // Five figures known from the national surveys, as a check that the query still means what it should.
    const ANCHORS = { NPL: [8848, 8850], CUB: [1972, 1975], LVA: [311, 312], BRA: [2993, 2996], NGA: [2419, 2419] };
    const off = Object.entries(ANCHORS).filter(([iso, [lo, hi]]) => !(found.get(iso)?.value >= lo && found.get(iso)?.value <= hi)).map(([iso]) => `${iso} ${found.get(iso)?.value ?? 'missing'}`);
    if (off.length) drop(f, `Check values are off: ${off.join(', ')}.`);
    else if (found.size < f.minCoverage) drop(f, `${found.size} of the 195 have a usable value; the floor is ${f.minCoverage}.`);
    else {
      gaps.push(...notes);
      fields[f.id] = {
        label: f.label, unit: f.unit, group: f.group, source: 'wikidata', query: 'highestPoint (P610, elevation P2044)', url: SOURCES.wikidata.api,
        licence: SOURCES.wikidata.licence, pick: 'undated: the statement as it stood on the retrieval date', decimals: f.decimals, ranks: true, list: f.list,
        retrieved: manifest['wikidata:highestPoint'].retrieved, coverage: { withValue: found.size, current: found.size },
      };
      for (const [iso, p] of found) facts[iso][f.id] = { value: round(p.value, f.decimals), name: p.name, qid: p.qid, source: 'wikidata', ranked: true };
    }
  }

  // ----- Wikidata: driving side -----
  {
    const f = FIELDS.find((x) => x.id === 'drivingSide');
    const byIso = new Map();
    for (const row of bindings(raw.wd.drivingSide)) {
      if (!isSov.has(row.iso3) || row.end) continue;
      if (!byIso.has(row.iso3)) byIso.set(row.iso3, []);
      byIso.get(row.iso3).push(row);
    }
    const found = new Map();
    const unclear = [];
    for (const c of sov) {
      const sides = [...new Set(best(byIso.get(c.iso3) ?? [], 'rank').map((r) => (r.en ?? r.mul ?? '').toLowerCase()))];
      if (sides.length === 1 && (sides[0] === 'left' || sides[0] === 'right')) found.set(c.iso3, sides[0]);
      else unclear.push(`${c.iso3} (${sides.join('/') || 'none'})`);
    }
    const WANT = { left: ['GBR', 'JPN', 'IND', 'AUS', 'ZAF', 'IRL', 'TUV'], right: ['USA', 'LVA', 'CUB', 'BRA', 'NGA', 'FRA', 'CHN'] };
    const off = Object.entries(WANT).flatMap(([side, list]) => list.filter((iso) => found.get(iso) !== side).map((iso) => `${iso} is not ${side}`));
    const left = [...found.values()].filter((s) => s === 'left').length;
    if (unclear.length) drop(f, `No single current value for ${unclear.slice(0, 8).join(', ')}.`);
    else if (off.length) drop(f, `Check values are off: ${off.join(', ')}.`);
    else if (left < 50 || left > 58) drop(f, `${left} countries drive on the left; 50 to 58 was expected.`);
    else {
      fields[f.id] = {
        label: f.label, unit: f.unit, group: f.group, source: 'wikidata', query: 'drivingSide (P1622)', url: SOURCES.wikidata.api,
        licence: SOURCES.wikidata.licence, pick: 'undated: the statement as it stood on the retrieval date', ranks: false, list: f.list,
        retrieved: manifest['wikidata:drivingSide'].retrieved, coverage: { withValue: found.size, current: found.size, left, right: found.size - left },
      };
      for (const [iso, side] of found) facts[iso][f.id] = { value: side, source: 'wikidata' };
    }
  }

  // ----- Wikidata: organisations -----
  const organisations = [];
  const droppedOrganisations = [];
  {
    const byOrg = new Map(ORGANISATIONS.map((o) => [o.qid, { current: new Set(), former: new Set(), outside: new Set() }]));
    for (const row of bindings(raw.wd.members)) {
      const bucket = byOrg.get(qid(row.org));
      if (!bucket || rankOf(row.rank) === 'DeprecatedRank') continue;
      const item = qid(row.c);
      const iso = row.iso3 ?? WIKIDATA_ALIASES[item] ?? null;
      if (!iso) continue; // people, bodies and lists that carry "member of" are not countries
      if (!isSov.has(iso)) { if (!row.end) bucket.outside.add(iso); continue; }
      (row.end ? bucket.former : bucket.current).add(iso);
    }
    for (const o of ORGANISATIONS) {
      const b = byOrg.get(o.qid);
      const members = [...b.current].sort();
      const base = { id: o.id, slug: o.slug, qid: o.qid, official: o.official };
      if (o.expect == null) { droppedOrganisations.push({ ...base, wikidataCount: members.length, reason: `Not published: ${o.why}.` }); continue; }
      const problems = [];
      if (members.length !== o.expect) problems.push(`Wikidata lists ${members.length} of the 195 as current members, the organisation's own list has ${o.expect}`);
      const missing = (o.must ?? []).filter((iso) => !b.current.has(iso)), wrong = (o.mustNot ?? []).filter((iso) => b.current.has(iso));
      if (missing.length) problems.push(`missing ${missing.map((i) => nameOf.get(i)).join(', ')}`);
      if (wrong.length) problems.push(`lists ${wrong.map((i) => nameOf.get(i)).join(', ')}, which ${wrong.length === 1 ? 'is' : 'are'} not ${wrong.length === 1 ? 'a member' : 'members'}`);
      if (problems.length) { droppedOrganisations.push({ ...base, wikidataCount: members.length, expected: o.expect, reason: `Failed the membership check on ${manifest['wikidata:members'].retrieved}: ${problems.join('; ')}.` }); continue; }
      organisations.push({ ...base, expected: o.expect, members, otherMembers: [...b.outside].sort() });
    }
  }
  const orgsOf = new Map(sov.map((c) => [c.iso3, organisations.filter((o) => o.members.includes(c.iso3)).map((o) => o.id)]));

  // ----- Ranks (same rule as data/encyclopedia.json: largest first, equal values share a rank) -----
  const ranks = Object.fromEntries(sov.map((c) => [c.iso3, {}]));
  for (const f of FIELDS.filter((x) => x.rank && fields[x.id])) {
    const get = (c) => (facts[c.iso3][f.id]?.ranked ? facts[c.iso3][f.id].value : null);
    const world = rankBy(sov, get);
    const region = Object.fromEntries(REGIONS.map((r) => [r, rankBy(sov.filter((c) => c.region === r), get)]));
    for (const c of sov) {
      if (!world.ranks.has(c.iso3)) continue;
      ranks[c.iso3][f.id] = { world: world.ranks.get(c.iso3), worldOf: world.of, region: region[c.region].ranks.get(c.iso3), regionOf: region[c.region].of };
    }
    fields[f.id].coverage.ranked = world.of;
  }

  // ----- Cross-checks against the figures the pages already print -----
  {
    // Total life expectancy (data/countries.json, an earlier retrieval) must lie between the male and female
    // figures of the same year. A miss means the World Bank revised the series between the two retrievals.
    const out = [];
    for (const c of sov) {
      const m = facts[c.iso3].lifeExpectancyMale, w = facts[c.iso3].lifeExpectancyFemale;
      if (!m || !w || c.lifeExpectancy == null || m.year !== c.lifeExpectancyYear || w.year !== c.lifeExpectancyYear) continue;
      if (c.lifeExpectancy < Math.min(m.value, w.value) - 0.1 || c.lifeExpectancy > Math.max(m.value, w.value) + 0.1) out.push(`${c.iso3} total ${c.lifeExpectancy}, male ${m.value}, female ${w.value}`);
    }
    checks.push(out.length ? `life expectancy: the total in data/countries.json is outside the male to female range for ${out.length} countries (${out.slice(0, 6).join('; ')}); refresh the older World Bank cache` : 'life expectancy: every total in data/countries.json lies between the male and female figures of the same year');
    const ages = sov.filter((c) => facts[c.iso3].age0to14Pct && facts[c.iso3].age65plusPct && facts[c.iso3].age0to14Pct.value + facts[c.iso3].age65plusPct.value >= 100);
    checks.push(ages.length ? `age shares: under 15 plus 65 and over reach 100% for ${ages.map((c) => c.iso3).join(', ')}` : 'age shares: under 15 plus 65 and over stay below 100% for every country');
  }

  // ----- Write -----
  const retrievedOf = (prefix) => Object.entries(manifest).filter(([k]) => k.startsWith(prefix)).map(([, m]) => m.retrieved).sort().pop() ?? null;
  const usedWb = (source) => Object.values(fields).filter((f) => f.source === source);
  const generated = Object.values(manifest).map((m) => m.retrieved).sort().pop();
  const sources = {};
  for (const [id, s] of Object.entries(SOURCES)) {
    const mine = id === 'wikidata' ? null : usedWb(id);
    sources[id] = {
      name: s.name, url: s.url, licence: s.licence, licenceUrl: s.licenceUrl, attribution: s.attribution,
      retrieved: id === 'wikidata' ? retrievedOf('wikidata:') : mine.map((f) => f.retrieved).sort().pop() ?? null,
      ...(mine ? { apiLastUpdated: mine.map((f) => f.apiLastUpdated).filter(Boolean).sort().pop() ?? null } : {}),
    };
  }
  const doc = {
    generated,
    note: 'Build-time facts for the static pages, written by tools/facts/collect.mjs from tools/facts/registry.mjs. Never shipped as a file. A missing value is absent, never zero.',
    sources,
    method: {
      year: `World Bank: the latest year from ${WB_WINDOW_FROM} on that has a value for the country, read from a year range (not from mrnev). Wikidata statements carry no year here; they are as retrieved.`,
      rounding: 'Values are rounded to the decimals of their field, and ranks use the rounded value, so equal printed figures share a rank.',
      ranks: `Competition ranking (1, 2, 2, 4), largest first, among the 195 with a value from ${MIN_RANK_YEAR} or later (region ranks within the region). Older values are stored with ranked false.`,
      organisations: `Current, non-deprecated "member of" (P463) statements without an end date, on the item that carries the ISO alpha-3 code or on one of the aliases ${Object.entries(WIKIDATA_ALIASES).map(([q, i]) => `${q} for ${i}`).join(', ')}. A list is published only if it has exactly the expected number of members (typed from the organisation's own list on ${EXPECT_AS_OF}) and passes its must and must-not codes.`,
      highestPoint: 'Best-rank "highest point" (P610) statements; elevation from the best-rank P2044 statements of that item, in metres. Two elevations within a metre: the more precise one. Further apart, or no English label: not used. Several named points: the highest.',
      drivingSide: 'Best-rank "driving side" (P1622) statement without an end date; used only when every one of the 195 has exactly one.',
    },
    fields,
    organisations,
    droppedOrganisations,
    dropped,
    checks,
    gaps,
    countries: Object.fromEntries(sov.map((c) => [c.iso3, { facts: facts[c.iso3], ranks: ranks[c.iso3], organisations: orgsOf.get(c.iso3) }])),
  };
  // One line per country keeps the file half the size and a refresh readable as a diff.
  const countryLines = `{\n${sov.map((c) => `  ${JSON.stringify(c.iso3)}: ${JSON.stringify(doc.countries[c.iso3])}`).join(',\n')}\n }`;
  const text = JSON.stringify({ ...doc, countries: '@@COUNTRIES@@' }, null, 1).replace('"@@COUNTRIES@@"', () => countryLines);
  await writeFile(path.join(ROOT, 'data/facts.json'), text + '\n');

  console.log(`data/facts.json: ${Object.keys(fields).length} of ${FIELDS.length} fields, ${organisations.length} of ${ORGANISATIONS.length} organisations, generated ${generated}; ${gaps.length} gaps`);
  for (const [id, f] of Object.entries(fields)) console.log(`  ${id.padEnd(22)} ${String(f.coverage.withValue).padStart(3)} with a value${f.coverage.ranked != null ? `, ${f.coverage.ranked} ranked` : ''}${f.coverage.latestYear ? `, years ${f.coverage.oldestYear} to ${f.coverage.latestYear}` : ''}`);
  for (const o of organisations) console.log(`  org ${o.id.padEnd(18)} ${o.members.length} members`);
  for (const o of droppedOrganisations) console.log(`  DROPPED org ${o.id}: ${o.reason}`);
  for (const d of dropped.slice(DROPPED.length)) console.log(`  DROPPED field ${d.id}: ${d.reason}`);
  for (const c of checks) console.log(`  check: ${c}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(`facts collect failed: ${e.message}`); process.exit(1); });
