// Checks the EntityMap in a built folder against EntityMap v1.0 (https://entitymap.org/spec/v1.0) and against
// what this site promises about it. It fails (exit 1) when
//   a required field is missing, a type or predicate is not in v1.0, ids repeat, a relation points at an entity
//   that is not there, both directions of an inverse pair are declared, a sameAs is not a Wikidata or Wikipedia
//   URI (or not one confirmed in wikidata.json)                                    (validateMap in lib.mjs)
//   a passage is over 600 characters, is not on its page word for word, names another title than the page's
//   <title>, or carries another publisher than publisher.name; an entity has no passage or more than five
//   the manifest and the shard files disagree, or a shard file is not listed
//   entitymap.html is not what the generator makes from these JSON files, lacks an element section 6 of the
//   spec requires, or carries noindex
//   the <link rel="entitymap"> is missing from the head of any page of any language, the footer link from any
//   static page, home shell, the home sheet or the 404 page, the line from robots.txt or llms.txt, the entry
//   from the sitemap (the English file of the index), or the headers for the JSON files from _headers
//
//   node tools/entitymap/verify.mjs <dist>
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REGIONS, slug } from '../encyclopedia/lib.mjs';
import { loadLocale, LOCALES, DEFAULT_LOCALE, localePath } from '../i18n/load.mjs';
import { versionedAsset } from '../i18n/pages.mjs';
import { makeChrome } from '../reference/chrome.mjs';
import {
  SITE, ENTITY_MAP_JSON, ENTITY_MAP_HTML, SHARD_DIR, ROOT_URL, PUBLISHER, VERIFICATION_STATUS, PROFILE, HEAD_LINK, FOOTER_LABEL, ROBOTS_LINE,
  esc, allEntities, validateMap,
} from './lib.mjs';
import { renderCompanion, entityAnchor, entityLd } from './html.mjs';
import { readSitemaps, sitemapPath } from '../seo/sitemaps.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const outArg = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!outArg) { console.error('usage: node tools/entitymap/verify.mjs <dist>'); process.exit(2); }
const OUT = path.resolve(process.cwd(), outArg);
const problems = [];
const fail = (m) => problems.push(m);
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
const read = async (rel) => ((await exists(path.join(OUT, rel))) ? readFile(path.join(OUT, rel), 'utf8') : null);
const readJson = async (rel, what) => { const text = await read(rel); if (text == null) { fail(`${what}: ${rel} is not in ${outArg}`); return null; } try { return JSON.parse(text); } catch (err) { fail(`${rel} is not JSON: ${err.message}`); return null; } };
const kb = (s) => `${(Buffer.byteLength(s) / 1024).toFixed(1)} KB`;
const FOOTER_LINK = `<a href="${ENTITY_MAP_HTML}">${FOOTER_LABEL}</a>`;

// ---------- The files ----------
const root = await readJson(ENTITY_MAP_JSON.slice(1), 'the manifest');
if (!root) { console.log(`FAILED: ${problems.join('; ')}`); process.exit(1); }
const shards = [];
for (const entry of root.shards ?? []) {
  if (!String(entry.url ?? '').startsWith(`${SITE}${SHARD_DIR}/`)) { fail(`the manifest lists the shard ${entry.url}, which is not under ${SITE}${SHARD_DIR}/`); continue; }
  const p = entry.url.slice(SITE.length);
  const doc = await readJson(p.slice(1), 'a shard the manifest lists');
  if (doc) shards.push({ path: p, doc });
}
const shardFiles = (await exists(path.join(OUT, SHARD_DIR.slice(1)))) ? (await readdir(path.join(OUT, SHARD_DIR.slice(1)))).sort() : [];
const listedFiles = (root.shards ?? []).map((s) => String(s.url).split('/').pop()).sort();
if (shardFiles.join() !== listedFiles.join()) fail(`${SHARD_DIR}/ holds ${shardFiles.join(', ') || 'nothing'}; the manifest lists ${listedFiles.join(', ') || 'nothing'}`);

// ---------- The standard's rules, and every passage against its page in this folder ----------
const wd = JSON.parse(await readFile(path.join(HERE, 'wikidata.json'), 'utf8'));
const wikidataUri = (qid) => `https://www.wikidata.org/wiki/${qid}`;
const confirmed = new Set([...Object.values(wd.countries), ...Object.values(wd.items)].map((x) => wikidataUri(x.qid)));
const pageOf = async (sourceUrl) => { const p = sourceUrl.slice(SITE.length); return read(p.endsWith('/') ? path.join(p, 'index.html') : p); };
const { problems: mapProblems, stats } = await validateMap({ root, shards }, { pageOf, wikidata: confirmed });
problems.push(...mapProblems);

// ---------- What this site publishes ----------
if (JSON.stringify(root.publisher) !== JSON.stringify(PUBLISHER)) fail(`publisher is ${JSON.stringify(root.publisher)}, the site's is ${JSON.stringify(PUBLISHER)}`);
if (root.verificationStatus !== VERIFICATION_STATUS) fail(`verificationStatus is "${root.verificationStatus}", tools/entitymap/lib.mjs says "${VERIFICATION_STATUS}"`);
if (root.profile !== PROFILE) fail(`profile is "${root.profile}"`);
const all = allEntities({ root, shards });
if (all.length > 200 && !shards.length) fail(`${all.length} entities in one file: past 200 the map is sharded`);
if (!(root.entities ?? []).length) fail('the manifest holds no entity of its own');
const byId = new Map(all.map((x) => [x.entity.entityId, x.entity]));
// Sourced from pages a reader can open: no passage from a page that is not in English or not at its own address.
for (const { entity: e } of all) for (const c of e.hasChunks ?? []) if (LOCALES.some((l) => l !== DEFAULT_LOCALE && String(c.sourceUrl).startsWith(`${SITE}/${l}/`))) fail(`${c.chunkId}: quoted from a page that is not English (${c.sourceUrl})`);
// The places: every one of the 195 countries and the five regions, each country with its confirmed Wikidata item and its region.
const cj = JSON.parse(await readFile(path.join(ROOT, 'data/countries.json'), 'utf8'));
const sov = cj.countries.filter((c) => c.sovereign);
for (const r of REGIONS) {
  const e = byId.get(`e_region_${slug(r).replace(/-/g, '_')}`);
  if (!e || e['@type'] !== 'Place') { fail(`no Place for the region ${r}`); continue; }
  if (e.sameAs !== wikidataUri(wd.items[slug(r).replace(/-/g, '_')]?.qid)) fail(`${e.entityId}: sameAs is not the region's item in wikidata.json`);
}
for (const c of sov) {
  const e = byId.get(`e_country_${c.iso3.toLowerCase()}`);
  if (!e || e['@type'] !== 'Place') { fail(`no Place for ${c.iso3} ${c.name}`); continue; }
  if (e.name !== c.name) fail(`${e.entityId}: named "${e.name}", the data says "${c.name}"`);
  if (e.sameAs !== wikidataUri(wd.countries[c.iso3]?.qid)) fail(`${e.entityId}: sameAs ${e.sameAs} is not the country's item in wikidata.json`);
  // Each region INCLUDES its countries; a country appears in exactly one region's list, its own.
  const listed = all.filter((x) => (x.entity.relations ?? []).some((r) => r.predicate === 'INCLUDES' && r.targetId === e.entityId) && x.entity.entityId.startsWith('e_region_'));
  if (listed.length !== 1 || listed[0].entity.entityId !== `e_region_${slug(c.region).replace(/-/g, '_')}`) fail(`${e.entityId}: not INCLUDED by its region ${c.region} alone`);
  if (!(e.hasChunks ?? []).every((ch) => ch.sourceUrl === `${SITE}/countries/${slug(c.name)}/`)) fail(`${e.entityId}: a passage is not from the country's own page`);
}
const places = all.filter((x) => x.entity['@type'] === 'Place').length;
if (places !== sov.length + REGIONS.length) fail(`${places} places, expected ${sov.length} countries and ${REGIONS.length} regions`);
for (const id of ['e_world_survey', 'e_aimantas', 'e_field_course', 'e_spaced_review']) if (!byId.has(id)) fail(`no entity ${id}`);
if (!(byId.get('e_world_survey')?.relations ?? []).some((r) => r.predicate === 'PRODUCED_BY' && r.targetId === 'e_aimantas')) fail('World Survey is not PRODUCED_BY Aimantas');

// ---------- entitymap.html (spec section 6) ----------
const html = await read(ENTITY_MAP_HTML.slice(1));
if (html == null) fail(`${ENTITY_MAP_HTML} is not in ${outArg}`);
else {
  const where = ENTITY_MAP_HTML;
  if (!html.includes(`<link rel="alternate" type="application/json" href="${ENTITY_MAP_JSON}">`)) fail(`${where}: no <link rel="alternate" type="application/json"> to ${ENTITY_MAP_JSON}`);
  if (/<meta[^>]+name="robots"[^>]*noindex/i.test(html)) fail(`${where}: carries noindex`);
  if (!html.includes(`<link rel="canonical" href="${SITE}${ENTITY_MAP_HTML}">`)) fail(`${where}: the canonical link is not its own address`);
  if (/<link rel="alternate" hreflang=/.test(html)) fail(`${where}: has hreflang links, but it is one file for every language`);
  if (!/<html lang="en">/.test(html)) fail(`${where}: not marked as English`);
  // Per-entity JSON-LD: one block for each entity, saying what the JSON says.
  const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { fail(`${where}: a JSON-LD block does not parse`); return null; } }).filter(Boolean);
  const ldById = new Map(lds.filter((x) => x['@id']).map((x) => [x['@id'], x]));
  const quotes = [...html.matchAll(/<blockquote\b([^>]*)>([\s\S]*?)<\/blockquote>/g)];
  for (const q of quotes) if (!/\sdata-publisher="[^"]+"/.test(q[1])) fail(`${where}: a blockquote without data-publisher`);
  const quoteById = new Map(quotes.map((q) => [q[1].match(/\sid="([^"]+)"/)?.[1], q]));
  let chunkCount = 0;
  for (const { entity: e } of all) {
    const article = html.match(new RegExp(`<article class="em-entity" id="${e.entityId}">([\\s\\S]*?)</article>`))?.[1];
    if (article == null) { fail(`${where}: no element with id="${e.entityId}"`); continue; }
    const ld = ldById.get(entityAnchor(e.entityId));
    if (!ld) fail(`${where}: no JSON-LD block for ${e.entityId}`);
    else { let want = null; try { want = entityLd(e); } catch { /* an entity too broken to describe: reported above */ } if (want && JSON.stringify(ld) !== JSON.stringify(want)) fail(`${where}: the JSON-LD of ${e.entityId} is not what the JSON says`); }
    if (!article.includes(`<p>${esc(e.description)}</p>`)) fail(`${where}: ${e.entityId} is shown without its description`);
    // Relations to entities on the page are links to them.
    for (const r of e.relations ?? []) if (r.targetId && !article.includes(`<a href="#${r.targetId}">${esc(r.targetName)}</a>`)) fail(`${where}: ${e.entityId} ${r.predicate} ${r.targetName} is not a link to #${r.targetId}`);
    // Every passage: a blockquote that names the publisher in an attribute and, in plain text, in its cite.
    for (const c of e.hasChunks ?? []) {
      chunkCount++;
      const q = quoteById.get(c.chunkId);
      if (!q) { fail(`${where}: no blockquote for ${c.chunkId}`); continue; }
      if (!q[1].includes(` data-publisher="${esc(c.publisher)}"`)) fail(`${where}: the blockquote of ${c.chunkId} does not carry data-publisher="${c.publisher}"`);
      if (!q[2].includes(`<p>${esc(c.text)}</p>`)) fail(`${where}: the blockquote of ${c.chunkId} is not the passage`);
      if (!q[2].includes(`<cite><a href="${esc(c.sourceUrl)}">${esc(c.pageTitle)}</a> - published by ${esc(c.publisher)}</cite>`)) fail(`${where}: the cite of ${c.chunkId} is not "<page title> - published by ${c.publisher}" with a link to its page`);
      if (!article.includes(`id="${c.chunkId}"`)) fail(`${where}: ${c.chunkId} is not under its entity ${e.entityId}`);
    }
  }
  if (quotes.length !== chunkCount) fail(`${where}: ${quotes.length} blockquotes for ${chunkCount} passages`);
  if (lds.filter((x) => String(x['@id'] ?? '').startsWith(`${SITE}${ENTITY_MAP_HTML}#`)).length !== all.length) fail(`${where}: the number of per-entity JSON-LD blocks is not the number of entities`);
  for (const m of html.matchAll(/href="#([^"]+)"/g)) if (!html.includes(`id="${m[1]}"`)) fail(`${where}: a link to #${m[1]}, which is not on the page`);
  // The page is made from the JSON and from nothing else: making it again gives the same bytes.
  const L = await loadLocale(DEFAULT_LOCALE);
  let again = null;
  try { again = renderCompanion({ root, shards, C: makeChrome(L), css: versionedAsset('entitymap.css'), buildDate: String(root.generated).slice(0, 10), formatDate: L.F.date, int: L.F.int }); } catch (err) { fail(`${where}: cannot be made again from the JSON files (${err.message})`); }
  // build.py adds one robots tag to every indexable page after this page is written.
  if (again != null && again !== html.replace(/<meta name="robots" content="index, follow[^"]*">\n/, '')) fail(`${where}: differs from what tools/entitymap/html.mjs makes from the JSON files (it must not be edited by hand)`);
  if (!(await exists(path.join(OUT, 'assets/entitymap.css')))) fail('assets/entitymap.css is not in the folder');
}

// ---------- Discovery (spec section 2) ----------
async function walk(dir, acc = []) {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) { if (!['assets', 'data', 'src', 'vendor'].includes(path.relative(OUT, p))) await walk(p, acc); } else if (d.name.endsWith('.html')) acc.push(p);
  }
  return acc;
}
const files = await walk(OUT);
let headLinks = 0, footerLinks = 0, staticPages = 0;
for (const f of files) {
  const rel = `/${path.relative(OUT, f).split(path.sep).join('/')}`;
  const h = await readFile(f, 'utf8');
  const head = h.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? '';
  const n = head.split(HEAD_LINK).length - 1;
  if (n !== 1) fail(`${rel}: ${n ? `${n} copies of` : 'no'} ${HEAD_LINK} in its head`);
  else headLinks++;
  if (h.split('rel="entitymap"').length - 1 > 1) fail(`${rel}: more than one rel="entitymap" link`);
  // A static page ends with the shared footer, and the footer ends with the link.
  const footer = h.match(/<footer class="colophon">[\s\S]*?<\/footer>/)?.[0];
  if (footer) { staticPages++; if (footer.includes(`${FOOTER_LINK}</nav>`)) footerLinks++; else fail(`${rel}: the footer does not end with ${FOOTER_LINK}`); }
  else if (/assets\/encyclopedia\.css/.test(head)) fail(`${rel}: a static page without the shared footer`);
}
if (!files.length) fail('no HTML files found');
// The home page of every language, as crawlers get it; the home sheet, as players get it; the 404 page.
for (const l of LOCALES) {
  const home = await read(path.join(localePath(l, '/').slice(1), 'index.html'));
  const links = home?.match(/<nav class="seo-shell__links"[\s\S]*?<\/nav>/)?.[0] ?? '';
  if (!links.includes(FOOTER_LINK)) fail(`${localePath(l, '/')}: the pre-rendered links of the home page lack ${FOOTER_LINK}`);
}
const homeJs = await read('src/ui/home.js');
if (!homeJs?.includes(`href="${ENTITY_MAP_HTML}">${FOOTER_LABEL}</a>`)) fail(`src/ui/home.js: the footer links of the home sheet lack ${FOOTER_LINK}`);
const notFound = await read('404.html');
if (!notFound?.includes(FOOTER_LINK)) fail(`404.html: no ${FOOTER_LINK}`);
// The 404 page's script gives its page links the language of the address: the links it names by a key of the
// game catalog (data-i18n) or by a word of the page catalogs (data-word). The EntityMap link carries neither.
if (notFound && !/querySelectorAll\('main a\[data-i18n\], main a\[data-word\]\[href\^="\/"\]'\)/.test(notFound)) fail('404.html: its script would put a language prefix on the EntityMap link');
if (notFound && !notFound.includes(`<a href="${ENTITY_MAP_HTML}">${FOOTER_LABEL}</a>`)) fail('404.html: the EntityMap link carries an attribute the script localises links by');

const robots = await read('robots.txt');
if (!robots?.split('\n').includes(ROBOTS_LINE)) fail(`robots.txt: no line "${ROBOTS_LINE}"`);
// The page is listed once, in the English file of the sitemap index, without language alternates.
const maps = await readSitemaps(OUT, SITE);
for (const m of maps.problems) fail(`sitemap: ${m}`);
const entries = maps.urls.filter((u) => u.loc === `${SITE}${ENTITY_MAP_HTML}`);
if (entries.length !== 1) fail(`sitemap: ${entries.length} entries for ${ENTITY_MAP_HTML}, expected one`);
else {
  if (entries[0].file !== sitemapPath(DEFAULT_LOCALE)) fail(`sitemap: ${ENTITY_MAP_HTML} is listed in ${entries[0].file}, expected ${sitemapPath(DEFAULT_LOCALE)}`);
  if (entries[0].priority !== '0.9' || entries[0].changefreq !== 'weekly') fail(`sitemap: ${ENTITY_MAP_HTML} is not listed with priority 0.9 and changefreq weekly`);
  if (entries[0].alternates) fail(`sitemap: ${ENTITY_MAP_HTML} lists alternates, but it is one file for every language`);
}
if (maps.urls.some((u) => u.loc.endsWith(ENTITY_MAP_JSON) || (u.loc.endsWith(ENTITY_MAP_HTML) && u.loc !== `${SITE}${ENTITY_MAP_HTML}`))) fail('sitemap: lists the JSON file or a language copy of the EntityMap page');
const llms = await read('llms.txt');
if (!llms?.includes(`](${ROOT_URL})`)) fail(`llms.txt: no link to ${ROOT_URL}`);
// The JSON files answer other origins (the validator at entitymap.org fetches them) and say they are JSON.
const headers = (await read('_headers')) ?? '';
const rule = (p) => headers.split(/\n\s*\n/).find((b) => b.split('\n')[0].trim() === p) ?? '';
for (const p of [ENTITY_MAP_JSON, `${SHARD_DIR}/*`]) {
  const r = rule(p);
  if (!/^\s*Access-Control-Allow-Origin: \*$/m.test(r)) fail(`_headers: ${p} has no "Access-Control-Allow-Origin: *"`);
  if (!/^\s*Content-Type: application\/json/m.test(r)) fail(`_headers: ${p} has no JSON Content-Type`);
}
if (/X-Robots-Tag/i.test(rule(ENTITY_MAP_HTML))) fail(`_headers: ${ENTITY_MAP_HTML} carries an X-Robots-Tag`);
// The page is served at the address the standard fixes: without this rewrite the host answers a .html address
// with a redirect to the address without it (build.py, REDIRECTS).
const redirects = (await read('_redirects')) ?? '';
if (!redirects.split('\n').some((l) => l.trim() === `${ENTITY_MAP_HTML} ${ENTITY_MAP_HTML.replace(/\.html$/, '')} 200`)) fail(`_redirects: no rule that serves ${ENTITY_MAP_HTML} at its own address ("${ENTITY_MAP_HTML} ${ENTITY_MAP_HTML.replace(/\.html$/, '')} 200")`);

// ---------- Report ----------
const sizes = [[ENTITY_MAP_JSON, JSON.stringify(root, null, 1) + '\n'], ...shards.map((s) => [s.path, JSON.stringify(s.doc, null, 1) + '\n']), ...(html ? [[ENTITY_MAP_HTML, html]] : [])];
console.log(`entitymap: ${stats.entities} entities (${Object.entries(stats.byType).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${n} ${t}`).join(', ')}); ${stats.chunks} passages, each found word for word on its page (${stats.pages} pages read) with the page's title; ${stats.relations} relations (${Object.entries(stats.byPredicate).map(([p, n]) => `${n} ${p}`).join(', ')}); ${stats.sameAs} sameAs, all confirmed Wikidata items`);
console.log(`files: ${sizes.map(([p, s]) => `${p} ${kb(s)}`).join(', ')}; ${root.entities.length} entities in the manifest, ${shards.map((s) => `${s.doc.entities.length} in ${s.path.split('/').pop()}`).join(', ')}`);
console.log(`publisher "${root.publisher.name}" on every passage; verificationStatus ${root.verificationStatus}; generated ${root.generated}`);
console.log(`discovery: the head link on ${headLinks} of ${files.length} HTML files, the footer link on ${footerLinks} of ${staticPages} static pages, on the ${LOCALES.length} home pages, the home sheet and the 404 page; robots.txt, the English sitemap file (0.9, weekly, no alternates), llms.txt, _headers and _redirects name it`);
if (problems.length) {
  console.log(`\nFAILED: ${problems.length} problems`);
  for (const p of problems.slice(0, 40)) console.log(`  ${p}`);
  if (problems.length > 40) console.log(`  … ${problems.length - 40} more`);
  process.exit(1);
}
console.log('\nentitymap verify ok');
