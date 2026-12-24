// Writes the EntityMap of World Survey: <dist>/entitymap.json (the manifest, with the entities that are not
// places), <dist>/entitymap/part-NNN.json (the five regions and the 195 countries) and <dist>/entitymap.html
// (the companion page, made from the same objects). The standard is EntityMap v1.0,
// https://entitymap.org/spec/v1.0; what this site publishes and why is in README.md beside this file.
//
//   node tools/entitymap/build.mjs <dist>
//
// It runs after tools/seo/build.mjs, because every passage is copied from a built English page: nothing is
// written by hand here but the short descriptions, and tools/entitymap/verify.mjs reads each passage back
// from its page. The date is the build date the seo step uses, so the same day and the same sources give the
// same files. No network: the Wikidata items come from wikidata.json (tools/entitymap/fetch.mjs).
import { readFile, writeFile, mkdir, rm, copyFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, REGIONS, slug } from '../encyclopedia/lib.mjs';
import { applyCorrections } from '../facts/corrections.mjs';
import { loadLocale, DEFAULT_LOCALE } from '../i18n/load.mjs';
import { localizeCountries, countryRef } from '../i18n/data.mjs';
import { versionedAsset } from '../i18n/pages.mjs';
import { makeChrome } from '../reference/chrome.mjs';
import { buildCourse } from '../../src/game/course.js';
import {
  SITE, SPEC_VERSION, SPEC_SCHEMA, ENTITY_MAP_JSON, ENTITY_MAP_HTML, SHARD_DIR, ROOT_URL, PUBLISHER, VERIFICATION_STATUS, PROFILE,
  MAX_CHUNK, textOf, titleOf, decode, leadingPassage, sentences, validateMap,
} from './lib.mjs';
import { renderCompanion } from './html.mjs';
import { restampEntry } from '../seo/lastmod.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const outArg = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!outArg) { console.error('usage: node tools/entitymap/build.mjs <dist>'); process.exit(2); }
const OUT = path.resolve(process.cwd(), outArg);
const fail = (m) => { console.error(`entitymap: ${m}`); process.exit(1); };
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
// Entities per shard file. The spec asks for shards past 200 entities and splits by size, not by type.
// Shards are packed by size, at most SHARD_SIZE entities each, without splitting a region from its countries:
// a region lists its countries (INCLUDES), so keeping them in one file keeps those relations inside it.
const SHARD_SIZE = 120;
// The same date the seo step stamps on the sitemap: today, or SOURCE_DATE_EPOCH for a repeatable build.
const BUILD_DATE = (process.env.SOURCE_DATE_EPOCH ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000) : new Date()).toISOString().slice(0, 10);
const GENERATED = `${BUILD_DATE}T00:00:00Z`;

// ---------- Inputs ----------
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const cj = await readJson(path.join(ROOT, 'data/countries.json'));
const encDoc = await readJson(path.join(ROOT, 'data/encyclopedia.json'));
applyCorrections(cj, encDoc);
const wd = await readJson(path.join(HERE, 'wikidata.json'));
const L = await loadLocale(DEFAULT_LOCALE);
const { T } = L;
const countries = localizeCountries(cj.countries, L).filter((c) => c.sovereign).sort((a, b) => L.F.compare(a.name, b.name));
if (countries.length !== 195) fail(`expected 195 countries, got ${countries.length}`);
const wikidataUri = (qid) => `https://www.wikidata.org/wiki/${qid}`;
// The numbers the descriptions state come from the data, never from this file.
const N = countries.length, LESSONS = buildCourse(cj.countries).total;

// ---------- Reading the built English pages ----------
const pages = new Map();
async function page(urlPath) {
  if (!pages.has(urlPath)) {
    const file = path.join(OUT, urlPath, 'index.html');
    if (!(await exists(file))) fail(`${urlPath} is not in ${outArg}; this step runs after the page builders`);
    const html = await readFile(file, 'utf8');
    pages.set(urlPath, { html, url: SITE + urlPath, title: titleOf(html) });
  }
  return pages.get(urlPath);
}
const firstMatch = (html, rx, what, urlPath) => { const m = html.match(rx); if (!m) fail(`${urlPath}: no ${what}`); return m[1]; };
// The crawlable block of a game page: its h1 and its introduction.
const shellOf = (p, urlPath) => {
  const block = firstMatch(p.html, /<section class="seo-shell">([\s\S]*?)<\/section>/, 'pre-rendered block', urlPath);
  return { h1: textOf(firstMatch(block, /<h1>([\s\S]*?)<\/h1>/, 'h1', urlPath)), intro: textOf(firstMatch(block, /<p>([\s\S]*?)<\/p>/, 'introduction', urlPath)) };
};
// The paragraphs of the summary of a static page; the first is its lead.
const paragraphsOf = (p, urlPath) => [...firstMatch(p.html, /<section class="prose measure[^"]*"[^>]*>([\s\S]*?)<\/section>/, 'summary', urlPath).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => textOf(m[1]));
// The lines of the Sources list of a static page.
const sourceLinesOf = (p, urlPath) => [...firstMatch(p.html, /<footer class="sources measure">([\s\S]*?)<\/footer>/, 'Sources list', urlPath).matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1]));
// The answer under one question of a country page.
const answerOf = (p, question, urlPath) => {
  const faq = firstMatch(p.html, /<div class="faq">([\s\S]*?)<\/div><\/section>/, 'Questions section', urlPath);
  const hit = [...faq.matchAll(/<div><h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p><\/div>/g)].find((m) => decode(m[1]) === question);
  if (!hit) fail(`${urlPath}: no answer to "${question}"`);
  return textOf(hit[2]);
};
// The line of the footer that names the maker.
const footerLineOf = (p, urlPath) => textOf(firstMatch(p.html, /<footer class="colophon">[\s\S]*?<p>([\s\S]*?)<\/p><\/footer>/, 'footer line', urlPath));

// ---------- Making entities ----------
const entities = []; // { entity, place: boolean }
const ids = new Set();
function entity(id, type, name, description, { place = false, ...more } = {}) {
  const entityId = `e_${id}`;
  if (ids.has(entityId)) fail(`${entityId} is made twice`);
  ids.add(entityId);
  const n = sentences(description).length;
  if (n < 1 || n > 3) fail(`${entityId}: the description has ${n} sentences`);
  const e = { entityId, '@type': type, name, description, ...more, relations: [], hasChunks: [] };
  entities.push({ entity: e, place });
  return e;
}
// A passage copied from a page: at most 600 characters and five sentences, cut at a sentence end if longer.
function chunk(e, p, text, contentType) {
  const passage = text.length <= MAX_CHUNK && sentences(text).length <= 5 ? text : leadingPassage(text);
  if (!passage) fail(`${e.entityId}: no sentence of the passage from ${p.url} fits ${MAX_CHUNK} characters`);
  e.hasChunks.push({ chunkId: `c_${e.entityId.slice(2)}_${e.hasChunks.length + 1}`, text: passage, sourceUrl: p.url, pageTitle: p.title, publisher: PUBLISHER.name, retrieved: GENERATED, contentType });
}
const relate = (e, predicate, target, more = {}) => e.relations.push({ predicate, targetId: target.entityId, targetName: target.name, ...more });
// The page of the site that describes an entity, linked by its address and title.
const describedBy = (e, p, what) => e.relations.push({ predicate: 'DESCRIBED_BY', targetName: p.title, targetUri: p.url, targetDescription: what });
const firstSentence = (text) => sentences(text)[0];

// World Survey and its maker.
const home = await page('/'), about = await page('/about/'), index = await page('/countries/');
const game = entity('world_survey', 'SoftwareProduct', T.siteName,
  `World Survey is a free geography game played on a 3D relief globe: every answer is given on the globe, by finding a country, pinning a capital or matching a flag. It covers ${N} countries and has a page of facts for each, a field course of ${LESSONS} lessons and an atlas.`);
chunk(game, home, shellOf(home, '/').intro, 'definition');
chunk(game, about, shellOf(about, '/about/').intro, 'evidence');
const maker = entity('aimantas', 'Organization', PUBLISHER.name,
  'Aimantas is the maker and publisher of World Survey. Every page of the site names it in its footer and links to aimantas.com.');
chunk(maker, index, footerLineOf(index, '/countries/'), 'evidence');
chunk(maker, about, firstSentence(shellOf(about, '/about/').intro), 'evidence');
relate(game, 'PRODUCED_BY', maker, { targetUri: PUBLISHER.url });

// The games and views of the app, each named as its own page names it.
const MODES = [
  ['find', '/play/find/', 'Find it', 'a game mode'], ['name', '/play/name/', 'Name it', 'a game mode'],
  ['capital_pin', '/play/capitals/', 'Capital pin', 'a game mode'], ['capital_quiz', '/play/capitalquiz/', 'Capital quiz', 'a game mode'],
  ['flag_quiz', '/play/flagquiz/', 'Flag quiz', 'a game mode'], ['lookalike_flags', '/play/lookalikes/', 'Lookalike flags', 'a game mode'],
  ['flag_blitz', '/play/flagblitz/', 'Flag blitz', 'a game mode'], ['flag_hunt', '/play/flags/', 'Flag hunt', 'a game mode'],
  ['flag_match', '/play/flagmatch/', 'Flag match', 'a game mode'], ['higher_or_lower', '/higher-or-lower/', 'Higher or lower', 'a game mode'],
  ['streak', '/play/streak/', 'Streak', 'a game mode'], ['daily_expedition', '/daily/', 'Daily expedition', 'the daily game'],
  ['atlas', '/atlas/', 'World atlas', 'the reference view'], ['review', '/review/', 'Review', 'the review of missed countries'],
];
const modes = new Map();
for (const [id, urlPath, expected, kind] of MODES) {
  const p = await page(urlPath), shell = shellOf(p, urlPath);
  if (shell.h1 !== expected) fail(`${urlPath} is headed "${shell.h1}", expected "${expected}": the mode was renamed, review MODES in tools/entitymap/build.mjs`);
  const e = entity(`mode_${id}`, 'ProprietaryTerm', shell.h1, `${shell.h1} is ${kind} of World Survey. ${firstSentence(shell.intro)}`, { maturityStatus: 'established' });
  chunk(e, p, shell.intro, 'definition');
  describedBy(e, p, `The World Survey page where ${shell.h1} is played or opened.`);
  // The game names its parts (INCLUDES), so every part is reached from it; the inverse is implicit in the spec.
  relate(game, 'INCLUDES', e);
  modes.set(id, e);
}

// The course, and the idea the review is built on.
const learn = await page('/learn/'), review = await page('/review/');
const course = entity('field_course', 'Methodology', shellOf(learn, '/learn/').h1,
  `The field course is how World Survey teaches all ${N} countries: ${LESSONS} short lessons, each showing a few neighbouring countries with their flags and capitals and then asking the player to find and name them.`);
chunk(course, learn, shellOf(learn, '/learn/').intro, 'procedure');
describedBy(course, learn, 'The World Survey page that lists the lessons of the field course by region.');
relate(game, 'INCLUDES', course);
const spaced = entity('spaced_review', 'Concept', 'Spaced review',
  'Spaced review brings a country the player missed back at growing intervals: after a day, then three days, then two weeks.',
  { canonicalLabel: 'spaced repetition', sameAs: wikidataUri(wd.items.spacedRepetition.qid) });
chunk(spaced, review, firstSentence(shellOf(review, '/review/').intro), 'definition');
relate(modes.get('review'), 'DEPENDS_ON', spaced);

// The sources the pages credit. A passage is a sentence or a Sources line that names the source.
const lists = await page('/lists/'), islands = await page('/lists/island-countries/');
const listLines = sourceLinesOf(lists, '/lists/'), listLead = paragraphsOf(lists, '/lists/')[0];
const naming = (texts, word, what) => { const hit = texts.find((t) => t.includes(word)); if (!hit) fail(`no ${what} names ${word}`); return hit; };
const aboutData = naming(sentences(shellOf(about, '/about/').intro), 'Natural Earth', 'sentence of /about/');
const SOURCES = [
  ['world_bank', 'Organization', 'World Bank', wd.items.worldBank.qid,
    'The World Bank is the source of the population, economy, land, energy, connectivity and governance figures on World Survey, taken from its World Development Indicators and Worldwide Governance Indicators under CC BY 4.0. Each figure is shown with its year.',
    [[lists, naming(sentences(listLead), 'World Bank', 'sentence of /lists/')], [lists, naming(listLines, 'World Bank World Development Indicators', 'Sources line of /lists/')], [lists, naming(listLines, 'Worldwide Governance Indicators', 'Sources line of /lists/')]]],
  ['natural_earth', 'Platform', 'Natural Earth', wd.items.naturalEarth.qid,
    'Natural Earth is the public-domain map dataset behind the country outlines, the locator maps and the capital positions on World Survey.',
    [[about, aboutData], [islands, naming(sourceLinesOf(islands, '/lists/island-countries/'), 'Natural Earth', 'Sources line of /lists/island-countries/')]]],
  ['wikidata', 'Platform', 'Wikidata', wd.items.wikidata.qid,
    'Wikidata is the open knowledge base World Survey takes the highest point of each country, the side of the road traffic drives on and the membership of international organisations from, under CC0 1.0.',
    [[lists, naming(sentences(listLead), 'Wikidata', 'sentence of /lists/')], [lists, naming(listLines, 'Wikidata', 'Sources line of /lists/')]]],
  ['world_countries', 'SoftwareProduct', 'world-countries', null,
    'world-countries is the open dataset (mledoze/countries, ODbL 1.0) World Survey takes country names, codes, regions, area, land borders, languages and currencies from.',
    [[lists, naming(listLines, 'world-countries', 'Sources line of /lists/')], [about, aboutData]]],
];
for (const [id, type, name, qid, description, passages] of SOURCES) {
  const e = entity(`source_${id}`, type, name, description, qid ? { sameAs: wikidataUri(qid) } : {});
  for (const [p, text] of passages) chunk(e, p, text, 'evidence');
  relate(game, 'DEPENDS_ON', e);
}

// The country index: the classification the site keeps, and the five regions it sorts the countries into.
const taxonomy = entity('country_index', 'Taxonomy', 'Countries of the world',
  `The country index of World Survey: ${N} countries, the member states of the United Nations plus the two UN observer states, Vatican City and Palestine, grouped into ${REGIONS.length} regions.`);
chunk(taxonomy, index, paragraphsOf(index, '/countries/')[0], 'definition');
describedBy(taxonomy, index, 'The World Survey index of all countries, A to Z and by region.');
relate(game, 'INCLUDES', taxonomy);

const regionEntity = new Map();
for (const r of REGIONS) {
  const urlPath = `/countries/${slug(r)}/`, p = await page(urlPath), paras = paragraphsOf(p, urlPath);
  const key = slug(r).replace(/-/g, '_'), item = wd.items[key];
  if (!item) fail(`tools/entitymap/wikidata.json has no item for the region ${r}`);
  const n = countries.filter((c) => c.region === r).length;
  const e = entity(`region_${key}`, 'Place', L.regionName(r), `${L.regionName(r)} is one of the ${REGIONS.length} regions World Survey sorts its ${N} countries into, with ${n} of them.`, { place: true, sameAs: wikidataUri(item.qid) });
  chunk(e, p, paras[0], 'definition');
  if (paras[1]) chunk(e, p, paras[1], 'statistic');
  regionEntity.set(r, e);
}

// The 195 countries: where each is, its capital, and two passages from its own page.
for (const c of countries) {
  const item = wd.countries[c.iso3];
  if (!item) fail(`tools/entitymap/wikidata.json has no item for ${c.iso3}; run: node tools/entitymap/fetch.mjs`);
  const p = await page(c.url), me = countryRef(c), official = encDoc.countries[c.iso3].official;
  const where = firstSentence(answerOf(p, T.faqWhereQ({ c: me }), c.url));
  const e = entity(`country_${c.iso3.toLowerCase()}`, 'Place', c.name, `${where}${c.capital ? ` Its capital is ${c.capital}.` : ''}`,
    { place: true, ...(official && official !== c.name ? { alternateName: official } : {}), sameAs: wikidataUri(item.qid) });
  chunk(e, p, paragraphsOf(p, c.url)[0], 'definition');
  if (c.capital) chunk(e, p, answerOf(p, T.faqCapitalQ({ c: me }), c.url), 'evidence');
  // The country's own page, as the document that describes it.
  e.relations.push({ predicate: 'DESCRIBED_BY', targetName: p.title, targetUri: p.url, targetDescription: `The World Survey page for ${c.name}: map, capital, flag, figures, neighbours and questions.` });
  relate(regionEntity.get(c.region), 'INCLUDES', e);  // a region lists its countries, so each country is reached from it
}

// ---------- Files: the manifest and the shards ----------
const rootEntities = entities.filter((x) => !x.place).map((x) => x.entity);
const places = entities.filter((x) => x.place).map((x) => x.entity);
const shardPath = (i) => `${SHARD_DIR}/part-${String(i + 1).padStart(3, '0')}.json`;
const shards = [];
const groups = REGIONS.map((r) => { const region = regionEntity.get(r); return [region, ...places.filter((e) => e !== region && region.relations.some((x) => x.targetId === e.entityId))]; });
if (groups.flat().length !== places.length) fail('every place belongs to exactly one region group');
for (const group of groups) {
  const last = shards[shards.length - 1];
  if (last && last.entities.length + group.length <= SHARD_SIZE) last.entities.push(...group);
  else shards.push({ path: shardPath(shards.length), entities: [...group] });
}
const byEntityId = new Map([...rootEntities, ...places].map((e) => [e.entityId, e]));
const fileOf = new Map([...rootEntities.map((e) => [e.entityId, ENTITY_MAP_JSON]), ...shards.flatMap((s) => s.entities.map((e) => [e.entityId, s.path]))]);
// The taxonomy covers the regions, which live in a shard: the relation says which.
for (const r of REGIONS) relate(taxonomy, 'COVERS', regionEntity.get(r));
// A relation whose target is in another file names that file; an entity without relations carries no empty list.
for (const e of [...rootEntities, ...places]) {
  for (const r of e.relations) {
    if (fileOf.get(r.targetId) === fileOf.get(e.entityId)) continue;
    // A target in another file: name the file, and say what the target is, so a reader of one file alone knows.
    const t = byEntityId.get(r.targetId);
    r.targetShard = fileOf.get(r.targetId);
    if (t?.sameAs && !r.targetUri) r.targetUri = t.sameAs;
    if (t) r.targetDescription = firstSentence(t.description);
  }
  if (!e.relations.length) delete e.relations;
}

const head = { version: SPEC_VERSION, schema: SPEC_SCHEMA, publisher: PUBLISHER, generated: GENERATED, profile: PROFILE, verificationStatus: VERIFICATION_STATUS };
const root = { ...head, shards: shards.map((s) => ({ url: SITE + s.path, entityCount: s.entities.length, lastModified: GENERATED })), entities: rootEntities };
const shardDocs = shards.map((s) => ({ path: s.path, doc: { ...head, shardOf: ROOT_URL, entities: s.entities } }));

// The same rules the verifier applies, before anything is written (the passages are checked there, on the files).
const { problems, stats } = await validateMap({ root, shards: shardDocs }, { checkPages: false, wikidata: new Set([...Object.values(wd.countries), ...Object.values(wd.items)].map((x) => wikidataUri(x.qid))) });
if (problems.length) fail(`the map breaks ${problems.length} rules:\n  ${problems.slice(0, 20).join('\n  ')}`);

const json = (doc) => `${JSON.stringify(doc, null, 1)}\n`;
await rm(path.join(OUT, SHARD_DIR.slice(1)), { recursive: true, force: true });
await mkdir(path.join(OUT, SHARD_DIR.slice(1)), { recursive: true });
await writeFile(path.join(OUT, ENTITY_MAP_JSON.slice(1)), json(root));
for (const s of shardDocs) await writeFile(path.join(OUT, s.path.slice(1)), json(s.doc));

// ---------- The companion page, from the objects just written ----------
await mkdir(path.join(OUT, 'assets'), { recursive: true });
await copyFile(path.join(ROOT, 'assets/entitymap.css'), path.join(OUT, 'assets/entitymap.css'));
const html = renderCompanion({ root, shards: shardDocs, C: makeChrome(L), css: versionedAsset('entitymap.css'), buildDate: BUILD_DATE, formatDate: L.F.date, int: L.F.int });
await writeFile(path.join(OUT, ENTITY_MAP_HTML.slice(1)), html);

const kb = async (rel) => `${((await stat(path.join(OUT, rel))).size / 1024).toFixed(1)} KB`;
const types = Object.entries(stats.byType).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${n} ${t}`).join(', ');
// The sitemap entry of the page just written: the seo step, which ran before, could only date the page that
// was in the folder then. Its lastmod is the day the page last changed (tools/seo/lastmod.mjs); the timestamp
// it prints beside every passage is not counted as a change.
const stamped = await restampEntry(OUT, ENTITY_MAP_HTML, BUILD_DATE);
console.log(`entitymap: ${stats.entities} entities (${types}), ${stats.chunks} passages from ${pages.size} pages, ${stats.relations} relations; entitymap.json ${await kb('entitymap.json')} with ${rootEntities.length} entities, ${shardDocs.length} shards (${(await Promise.all(shardDocs.map(async (s) => `${s.path.slice(1)} ${s.doc.entities.length} entities ${await kb(s.path.slice(1))}`))).join('; ')}), entitymap.html ${await kb('entitymap.html')}; ${VERIFICATION_STATUS}, generated ${GENERATED}`);
if (stamped) console.log(`entitymap lastmod: ${stamped.lastmod} (${stamped.state})`);
