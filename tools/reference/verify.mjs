// Checks the generated reference pages: node tools/reference/verify.mjs <outDir> [--locale=de,fr]   (exit 1 on failure)
//
// Every language of src/i18n/locales.js is checked (English at <outDir>, the others under <outDir>/<code>/);
// --locale limits the run to some. Expected words come from the page catalog of the language.
//
// Every page urls.mjs promises exists and nothing else sits in /lists/ or /compare/; one title, description,
// canonical and h1 each; titles and descriptions unique (within the two families and against every other page
// in <outDir>); descriptions 50-160 characters; JSON-LD parses with the expected nodes; every internal link and
// asset resolves (files for /lists/, /compare/, /countries/, /assets/; the route contract in src/routes.js for
// game links); no document-relative URLs, external resources, hosts off the allowlist or private markers; and
// the tables hold what the data says they should (row counts, rank order, "no data" never printed as zero).
// The lists made from the facts registry and the hubs (/languages/, /currencies/, /organisations/) are held to
// the same rules, plus: titles of 60 characters at most, figures equal to data/facts.json, and every hub page
// listing exactly its member countries and linking its index, its sibling hubs and related lists.
// Languages: <html lang>, og:locale, a canonical to itself, the full hreflang set and the picker on every
// page (every reference page is indexed: none carries a robots tag), every link inside the language's folder;
// a language or currency page with a single country carries its two extra sections, Quick facts and Neighbours.
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, SITE, MIN_RANK_YEAR, slug, esc } from '../encyclopedia/lib.mjs';
import { LISTS, LISTS_INDEX, COMPARE_INDEX, SITE_MAP, OWN_PAGES, CONTACT, ENTITY_MAP_HTML, LANGUAGES_INDEX, CURRENCIES_INDEX, ORGANISATIONS_INDEX, ORGANISATIONS, REFERENCE_SECTIONS, footNav, listPath, listLabel, comparePairs, referencePaths, singleCountryHubPaths, languageHubs, currencyHubs } from './urls.mjs';
import { loadData } from './data.mjs';
import { speculationTagFor } from './chrome.mjs';
import { resolve as resolveRoute } from '../../src/routes.js';
import { loadLocale, localesFromArgs, LOCALES, DEFAULT_LOCALE } from '../i18n/load.mjs';
import { OG_LOCALE } from '../i18n/format.mjs';
import { outDir, readLanguageLayer } from '../i18n/pages.mjs';

const argv = process.argv.slice(2);
const OUT = path.resolve(process.cwd(), argv.find((a) => !a.startsWith('--')) ?? 'tools/reference/_out');
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
const problems = [], warnings = [];
const fail = (m) => problems.push(m);
const warn = (m) => warnings.push(m);

const PRIVATE = /\/Users\/|localhost|127\.0\.0\.1|@gmail/i;
// Same allowlist as tools/seo/verify.mjs, so these pages pass that check once they are in the full build.
const ALLOWED_HOSTS = new Set(['geography.aimantas.com', 'aimantas.com', 'schema.org', 'www.naturalearthdata.com', 'github.com', 'opendatacommons.org', 'data.worldbank.org', 'creativecommons.org', 'www.wikidata.org', 'www.worldbank.org']);
const unesc = (s) => s?.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = (h) => unesc(h.replace(/<[^>]+>/g, ''));
const count = (h, rx) => (h.match(rx) ?? []).length;
const kb = (b) => `${(b / 1024).toFixed(1)} KB`;
const rxEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function walk(dir, acc = []) {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) await walk(p, acc);
    else acc.push(p);
  }
  return acc;
}

const reports = [];

async function verifyLocale(locale) {
const L = await loadLocale(locale);
const { T, F } = L;
const OUT_L = outDir(OUT, locale);
const tag = locale === DEFAULT_LOCALE ? '' : `[${locale}] `;
const fail = (m) => problems.push(`${tag}${m}`);
const warn = (m) => warnings.push(`${tag}${m}`);
const speculationTag = speculationTagFor(locale);
// The chrome every static page shares: the footer as tools/seo/verify.mjs expects it, and the masthead nav of a
// country page of the same language already in <outDir>, when there is one to compare with. Pages are read
// with unprefixed addresses (readLanguageLayer), so the expected markup is written without the prefix too.
const FOOTER = `<footer class="colophon"><nav class="foot" aria-label="${esc(T.siteName)}">${footNav(T).map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</nav>`;
const sample = path.join(OUT_L, 'countries', 'index.html');
const mastOf = (h) => h.match(new RegExp(`<nav aria-label="${rxEsc(esc(T.mastLabel))}">[\\s\\S]*?</nav>`))?.[0].replace(/ aria-current="page"/g, '').split(` href="/${locale}/`).join(' href="/') ?? null;
const MAST = (await exists(sample)) ? mastOf(await readFile(sample, 'utf8')) : null;

const D = await loadData(OUT, L);
// Language and currency pages with a single country: indexed like the rest, and checked for the two sections
// that give them substance (Quick facts on the country, the languages or currencies around it).
const SINGLE = singleCountryHubPaths(D.cj.countries);
const pairs = comparePairs(D.cj.countries);
const countrySlugs = new Set(D.recs.map((r) => r.slug));
const langs = languageHubs(D.cj.countries), curs = currencyHubs(D.cj.countries);
// The three hub families: their index, their pages and the members each page must list.
const HUBS = [
  { key: 'languages', kind: 'language', index: LANGUAGES_INDEX, items: langs },
  { key: 'currencies', kind: 'currency', index: CURRENCIES_INDEX, items: curs },
  { key: 'organisations', kind: 'organisation', index: ORGANISATIONS_INDEX, items: ORGANISATIONS },
];
const hubOf = (url) => HUBS.find((f) => url.startsWith(f.index));
const kindOf = (url) => {
  if (url === LISTS_INDEX) return 'lists-index';
  if (url === COMPARE_INDEX) return 'compare-index';
  if (url.startsWith('/lists/')) return 'list';
  if (url.startsWith('/compare/')) return 'compare';
  const f = hubOf(url);
  return url === f.index ? `${f.key}-index` : f.kind;
};
const isIndex = (p) => p.kind.endsWith('-index');
const expected = referencePaths(D.cj.countries);
const wantPages = LISTS.length + pairs.length + 2 + HUBS.reduce((n, f) => n + f.items.length + 1, 0);
if (expected.length !== wantPages) fail(`urls.mjs lists ${expected.length} paths, expected ${wantPages}`);

// ---------- Pages present, nothing unexpected ----------
const pages = [];
for (const url of expected) {
  const file = path.join(OUT_L, url, 'index.html');
  if (!(await exists(file))) { fail(`missing page ${url}`); continue; }
  const raw = await readFile(file, 'utf8');
  // The page as a page of its language; from here on it is read with unprefixed addresses.
  // Every reference page is indexable: a canonical to itself, the full hreflang set, no robots tag.
  const layer = readLanguageLayer(raw, { url, locale, ogLocale: OG_LOCALE[locale], indexable: true });
  for (const m of layer.problems) fail(`${url}: ${m}`);
  pages.push({ url, kind: kindOf(url), file, raw, single: SINGLE.has(url), html: layer.html });
}
for (const family of REFERENCE_SECTIONS) {
  const dir = path.join(OUT_L, family);
  if (!(await exists(dir))) continue;
  for (const f of await walk(dir)) {
    const rel = `/${path.relative(OUT_L, f).split(path.sep).join('/')}`;
    if (!rel.endsWith('/index.html') || !expected.includes(rel.slice(0, -'index.html'.length))) fail(`unexpected file ${rel}`);
  }
}

// ---------- Per page ----------
const titles = new Map(), descs = new Map(), hosts = new Map(), gameLinks = new Map();
const fileCache = new Map();
const hasFile = async (p) => { if (!fileCache.has(p)) fileCache.set(p, await exists(p)); return fileCache.get(p); };
let ldBlocks = 0, linksChecked = 0, images = 0;

for (const p of pages) {
  const h = p.html;
  const one = (label, rx) => { const n = count(h, rx); if (n !== 1) fail(`${p.url}: ${n} ${label}`); };
  one('title tags', /<title>/g);
  one('meta descriptions', /<meta name="description"/g);
  one('canonical links', /<link rel="canonical"/g);
  one('h1 elements', /<h1[\s>]/g);
  one('main elements', /<main[\s>]/g);
  const title = unesc(h.match(/<title>([^<]*)<\/title>/)?.[1]);
  const desc = unesc(h.match(/<meta name="description" content="([^"]*)"/)?.[1]);
  p.title = title ?? '';
  p.desc = desc ?? '';
  if (!title) fail(`${p.url}: empty title`);
  if (!desc) fail(`${p.url}: empty description`);
  if (h.match(/<link rel="canonical" href="([^"]*)"/)?.[1] !== SITE + p.url) fail(`${p.url}: canonical is not ${SITE + p.url}`);
  for (const tag of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type', 'og:site_name']) if (!h.includes(`property="${tag}"`)) fail(`${p.url}: no ${tag}`);
  for (const tag of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) if (!h.includes(`name="${tag}"`)) fail(`${p.url}: no ${tag}`);
  if (unesc(h.match(/<meta property="og:title" content="([^"]*)"/)?.[1]) !== title) fail(`${p.url}: og:title differs from the title`);
  if (unesc(h.match(/<meta property="og:description" content="([^"]*)"/)?.[1]) !== desc) fail(`${p.url}: og:description differs from the description`);
  if (h.match(/<meta property="og:url" content="([^"]*)"/)?.[1] !== SITE + p.url) fail(`${p.url}: og:url`);
  if (h.match(/<meta property="og:image" content="([^"]*)"/)?.[1] !== `${SITE}/assets/og.png`) fail(`${p.url}: og:image`);
  // No reference page is kept out of search: none carries a robots tag.
  const robots = h.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? null;
  if (robots != null) fail(`${p.url}: robots is "${robots}", but every reference page is indexed`);
  // Length is held to for English; in another language it is a matter for that catalog, and counted in the report.
  if (desc && (desc.length < 50 || desc.length > 160)) { if (locale === DEFAULT_LOCALE) fail(`${p.url}: description is ${desc.length} characters`); }
  // The pages added with the facts work are held to the title length too; the older ones are reported below.
  const isNew = hubOf(p.url) || (p.kind === 'list' && LISTS.find((l) => listPath(l.slug) === p.url)?.fact);
  if (isNew && title && title.length > 60 && locale === DEFAULT_LOCALE) fail(`${p.url}: title is ${title.length} characters`);
  titles.set(title, [...(titles.get(title) ?? []), p.url]);
  descs.set(desc, [...(descs.get(desc) ?? []), p.url]);
  const css = [...h.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1].split('?')[0]);
  if (css.join(' ') !== '/assets/encyclopedia.css /assets/reference.css') fail(`${p.url}: stylesheets are ${css.join(', ')}`);
  for (const part of ['<header class="mast">', '<nav class="crumbs"', '<div class="neat"']) if (!h.includes(part)) fail(`${p.url}: no ${part}`);
  if (!h.includes(FOOTER)) fail(`${p.url}: footer navigation differs from the country pages'`);
  if (MAST && !h.includes(MAST)) fail(`${p.url}: masthead navigation differs from the country pages'`);
  if (/Built by AI|built by AI|AI-generated/i.test(h)) fail(`${p.url}: mentions how the page was made`);
  if (/[\u{1F300}-\u{1FAFF}\u{2190}-\u{21FF}\u{2600}-\u{27BF}]/u.test(h)) fail(`${p.url}: emoji or arrow glyph in the page`);
  if (locale === DEFAULT_LOCALE && /\b(neighbor|color|center)(s|ed|ing)?\b/.test(text(h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '')))) fail(`${p.url}: American spelling`);
  // The words of the table script: English is its default, another language hands its own over.
  const words = h.match(/ data-words="([^"]*)"/g) ?? [];
  if (locale === DEFAULT_LOCALE ? words.length : /data-enhance/.test(h) && !words.length) fail(`${p.url}: ${locale === DEFAULT_LOCALE ? 'an English page carries data-words' : 'an enhanced table without data-words'}`);
  for (const w of words) { try { const j = JSON.parse(unesc(w.slice(13, -1))); for (const k of ['all', 'region', 'name', 'country', 'capital', 'shown', 'regions']) if (!j[k]) fail(`${p.url}: data-words has no "${k}"`); if (!/\{shown\}/.test(j.shown) || !/\{total\}/.test(j.shown)) fail(`${p.url}: data-words.shown lost its placeholders`); } catch (e) { fail(`${p.url}: data-words does not parse`); } }

  // JSON-LD
  const lds = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (lds.length !== 1) fail(`${p.url}: ${lds.length} JSON-LD blocks`);
  for (const m of lds) {
    let j;
    try { j = JSON.parse(m[1]); ldBlocks++; } catch (e) { fail(`${p.url}: JSON-LD does not parse: ${e.message}`); continue; }
    if (j['@context'] !== 'https://schema.org') fail(`${p.url}: JSON-LD @context`);
    const graph = j['@graph'] ?? [j];
    const node = (type) => graph.find((x) => x['@type'] === type);
    const wp = node('WebPage'), bc = node('BreadcrumbList');
    if (!wp || !bc) { fail(`${p.url}: JSON-LD needs WebPage and BreadcrumbList`); continue; }
    if (wp.url !== SITE + p.url || wp.name !== title || wp.description !== desc) fail(`${p.url}: WebPage node does not match the page`);
    for (const x of graph) if ('inLanguage' in x && x.inLanguage !== locale) fail(`${p.url}: JSON-LD ${x['@type']} says inLanguage ${x.inLanguage}`);
    if (wp.isPartOf?.['@type'] !== 'WebSite') fail(`${p.url}: WebPage is not part of the WebSite`);
    if (wp.author?.name !== 'Aimantas') fail(`${p.url}: author is not Aimantas`);
    bc.itemListElement.forEach((it, i) => { if (it.position !== i + 1 || !it.item?.startsWith(SITE)) fail(`${p.url}: breadcrumb ${i + 1}`); });
    if (bc.itemListElement.at(-1)?.item !== SITE + p.url) fail(`${p.url}: last breadcrumb is not the page`);
    for (const it of bc.itemListElement.slice(1)) {
      const u = it.item.slice(SITE.length);
      if (!(await hasFile(path.join(OUT_L, u, 'index.html')))) fail(`${p.url}: breadcrumb ${u} has no file`);
    }
    if (hubOf(p.url) && !isIndex(p)) {
      const item = hubOf(p.url).items.find((x) => x.path === p.url);
      const il = node('ItemList');
      if (il?.numberOfItems !== item.members.length) fail(`${p.url}: ItemList says ${il?.numberOfItems} countries, the data has ${item.members.length}`);
      if (wp.mainEntity?.['@id'] !== il?.['@id']) fail(`${p.url}: WebPage mainEntity is not the member list`);
      const want = { language: 'Language', currency: 'Thing', organisation: 'Organization' }[p.kind];
      if (wp.about?.['@type'] !== want || !wp.about?.name) fail(`${p.url}: about is not a ${want}`);
      if (p.kind === 'organisation' && wp.about.sameAs !== `https://www.wikidata.org/wiki/${item.qid}`) fail(`${p.url}: about does not point at ${item.qid}`);
    }
    if (p.kind !== 'compare') {
      const il = node('ItemList');
      if (!il || !il.itemListElement?.length || il.itemListElement.length > 12) fail(`${p.url}: ItemList missing or too long`);
      for (const it of il?.itemListElement ?? []) if (!(await hasFile(path.join(OUT_L, it.url.slice(SITE.length), 'index.html')))) fail(`${p.url}: ItemList item ${it.url} has no file`);
    }
    if (p.kind === 'list') {
      const list = LISTS.find((l) => listPath(l.slug) === p.url);
      const ds = node('Dataset');
      if (list.measure && !ds) fail(`${p.url}: statistical list without a Dataset node`);
      if (ds) {
        if (!ds.name || !ds.description || ds.description.length < 50) fail(`${p.url}: Dataset needs a name and a description of 50+ characters`);
        if (!ds.license?.length || !ds.isBasedOn?.length || !ds.citation) fail(`${p.url}: Dataset names no source or licence`);
        for (const s of ds.isBasedOn ?? []) if (!s.license || !s.publisher?.name || !s.url) fail(`${p.url}: Dataset source incomplete`);
      }
    }
    if (p.kind === 'compare') {
      const pair = pairs.find((x) => x.path === p.url);
      const want = [pair.a, pair.b].map((c) => `${SITE}/countries/${slug(c.name)}/#country`); // pairs come from the English table
      const got = (wp.about ?? []).map((x) => x['@id']);
      if (got.join(' ') !== want.join(' ')) fail(`${p.url}: about is ${got.join(', ')}`);
    }
  }
  const scripts = [...h.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]);
  for (const s of scripts) if (!/type="(application\/ld\+json|speculationrules)"/.test(s) && !/src="\/assets\/reference\.js\?v=[0-9a-f]{8}" defer/.test(s) && !/src="\/assets\/find\.js\?v=[0-9a-f]{8}" defer/.test(s) && s.trim() !== 'src="/assets/analytics.js" defer') fail(`${p.url}: unexpected script ${s}`);
  if (h.split('<script src="/assets/analytics.js" defer></script>').length !== 2) fail(`${p.url}: the analytics tag is missing or repeated`);
  // Same Speculation Rules as the country pages, when that module is in the tree.
  const spec = h.match(/<script type="speculationrules">[\s\S]*?<\/script>/g) ?? [];
  if (speculationTag ? spec.length !== 1 || spec[0] !== speculationTag : spec.length) fail(`${p.url}: speculation rules differ from the country pages'`);

  // URLs: root-absolute only, same-origin resources, known hosts.
  for (const m of h.matchAll(/<(img|script|source|iframe|link|use|a)\b([^>]*)>/g)) {
    const ref = m[2].match(/\s(?:src|href)="([^"]*)"/)?.[1];
    if (ref == null) continue;
    const external = /^https?:\/\//.test(ref);
    // The footer's contact link is an address to write to: the one link that is neither a page nor a file.
    if (m[1] === 'a' && ref === CONTACT) continue;
    if (!external && !ref.startsWith('/') && !ref.startsWith('#')) { fail(`${p.url}: document-relative URL ${ref}`); continue; }
    if (ref.startsWith('//')) { fail(`${p.url}: protocol-relative URL ${ref}`); continue; }
    if (external) {
      if (m[1] !== 'a' && !(m[1] === 'link' && /rel="(canonical|entitymap)"/.test(m[2]))) fail(`${p.url}: external resource ${ref}`);
      continue;
    }
    if (ref.startsWith('#')) {
      if (m[1] !== 'use') fail(`${p.url}: fragment-only link ${ref}`);
      else if (!h.includes(`id="${ref.slice(1)}"`)) fail(`${p.url}: <use> points at missing ${ref}`);
      continue;
    }
    linksChecked++;
    const clean = decodeURI(ref.split('#')[0].split('?')[0]);
    if (clean === SITE_MAP) continue; // the HTML site map is written and checked by tools/seo, after this step
    if (clean === ENTITY_MAP_HTML) continue; // and the EntityMap page by tools/entitymap, after that
    if (OWN_PAGES.includes(clean)) continue; // a hand-written page (privacy), copied by build.py and checked by tools/seo
    if (/^\/(lists|compare|languages|currencies|organisations|countries|assets)\//.test(clean)) {
      // A page lives in the language's folder; a file (stylesheet, script, flag) has one address for all.
      const target = clean.endsWith('/') ? path.join(OUT_L, clean, 'index.html') : path.join(OUT, clean);
      if (!(await hasFile(target))) fail(`${p.url}: broken link ${ref}`);
    } else {
      // Game routes are pre-rendered by tools/seo; check them against the route contract.
      const r = resolveRoute(clean);
      if (r.unknown) fail(`${p.url}: ${ref} is not a route in src/routes.js`);
      const atlas = clean.match(/^\/atlas\/([a-z0-9-]+)\/$/);
      if (atlas && !countrySlugs.has(atlas[1])) fail(`${p.url}: atlas link to unknown country ${atlas[1]}`);
      gameLinks.set(clean, (gameLinks.get(clean) ?? 0) + 1);
    }
  }
  if (/url\(\s*['"]?(https?:)?\/\//.test(h) || /\sstyle="/.test(h)) fail(`${p.url}: inline style or external url()`);
  for (const u of h.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
    const host = u[1].toLowerCase();
    hosts.set(host, (hosts.get(host) ?? 0) + 1);
    if (!ALLOWED_HOSTS.has(host)) fail(`${p.url}: outbound host ${host} is not on the allowlist`);
  }
  for (const m of h.matchAll(/<img\b([^>]*)>/g)) {
    images++;
    if (!/\swidth="\d+"/.test(m[1]) || !/\sheight="\d+"/.test(m[1]) || !/\salt="/.test(m[1])) fail(`${p.url}: image without width, height or alt: ${m[1].slice(0, 60)}`);
  }
  const pm = h.match(PRIVATE);
  if (pm) fail(`${p.url}: private marker "${pm[0]}"`);
  p.bytes = Buffer.byteLength(h);
}

// ---------- Uniqueness within the language, also against the rest of its folder ----------
for (const [t, u] of titles) if (u.length > 1) fail(`duplicate title "${t}": ${u.join(', ')}`);
for (const [d, u] of descs) if (u.length > 1) fail(`duplicate description: ${u.join(', ')}`);
let otherPages = 0;
for (const f of (await walk(OUT_L)).filter((x) => x.endsWith('index.html'))) {
  const rel = `/${path.relative(OUT_L, f).split(path.sep).join('/')}`;
  if (/^\/(lists|compare|languages|currencies|organisations|_[^/]*)\//.test(rel)) continue;
  if (locale === DEFAULT_LOCALE && LOCALES.includes(rel.split('/')[1])) continue; // another language's folder
  const h = await readFile(f, 'utf8');
  otherPages++;
  const t = unesc(h.match(/<title>([^<]*)<\/title>/)?.[1]), d = unesc(h.match(/<meta name="description" content="([^"]*)"/)?.[1]);
  if (t && titles.has(t)) fail(`title "${t}" is also used by ${rel}`);
  if (d && descs.has(d)) fail(`description of ${descs.get(d)[0]} is also used by ${rel}`);
}

// ---------- Content against the data ----------
const page = (url) => pages.find((x) => x.url === url);
const rowsOf = (h) => [...(h.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1] ?? '').matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
const sovereign = D.recs.length;
const wantRows = {
  'countries-by-population': sovereign, 'countries-by-area': sovereign, 'countries-by-gdp': sovereign, 'countries-by-gdp-per-capita': sovereign,
  'countries-by-population-density': sovereign, 'countries-by-life-expectancy': sovereign, 'countries-by-number-of-neighbours': sovereign,
  'smallest-countries': 30, 'landlocked-countries': D.recs.filter((r) => r.c.landlocked).length, 'island-countries': D.recs.filter((r) => r.c.island).length,
  'capital-cities': sovereign,
  'countries-that-drive-on-the-left': D.recs.filter((r) => r.f.drivingSide?.value === 'left').length,
};
// A ranking made from the facts registry lists every country, like the seven written by hand.
for (const l of LISTS) if (l.fact && l.measure) wantRows[l.slug] = sovereign;
const measureKey = { population: 'population', area: 'area', gdp: 'gdp', gdpPerCapita: 'gdpPerCapita', density: 'density', lifeExpectancy: 'lifeExpectancy', neighbours: 'neighbours' };
for (const l of LISTS) if (l.fact && l.measure) measureKey[l.measure] = l.measure;
let factFigures = 0;
for (const list of LISTS) {
  const p = page(listPath(list.slug));
  if (!p) continue;
  if (text(p.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '') !== listLabel(T, list)) fail(`${p.url}: h1 is not "${listLabel(T, list)}"`);
  const paras = [...(p.html.match(/<section class="prose[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '').matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => text(m[1]));
  if (paras.length < 2 || paras.join(' ').length < 200) fail(`${p.url}: summary prose is missing or too thin`);
  if (!/class="btn btn--go" href="\/(higher-or-lower|play)\//.test(p.html)) fail(`${p.url}: no call to action into the game`);
  for (const other of LISTS) if (!p.html.includes(`href="${listPath(other.slug)}"`)) fail(`${p.url}: no link to ${listPath(other.slug)}`);
  if (!p.html.includes(`href="${COMPARE_INDEX}"`)) fail(`${p.url}: no link to ${COMPARE_INDEX}`);
  if (list.slug === 'flags-of-the-world') {
    const flags = [...p.html.matchAll(/<li data-name="[^"]*"><a href="(\/countries\/[^"]+)"><img src="(\/assets\/flags\/[^"]+)" width="\d+" height="\d+" alt="[^"]+" loading="lazy">/g)];
    if (flags.length !== sovereign || new Set(flags.map((m) => m[1])).size !== sovereign) fail(`${p.url}: ${flags.length} flags, expected ${sovereign}`);
    continue;
  }
  const rows = rowsOf(p.html);
  if (rows.length !== wantRows[list.slug]) fail(`${p.url}: ${rows.length} table rows, expected ${wantRows[list.slug]}`);
  const linked = new Set(rows.map((r) => r.match(/<th scope="row"[^>]*><a href="(\/countries\/[^"]+)"/)?.[1]));
  if (linked.size !== rows.length || linked.has(undefined)) fail(`${p.url}: rows do not each link one country page`);
  for (const r of rows) if (/<img/.test(r) && !/<img [^>]*width="24" height="18"[^>]*loading="lazy"/.test(r)) fail(`${p.url}: a flag is not small and lazy-loaded`);
  if (list.fact === 'drivingSide') {
    // Exactly the countries data/facts.json puts on the left, and none from the right.
    const want = new Set(D.recs.filter((r) => r.f.drivingSide?.value === 'left').map((r) => r.url));
    for (const u of linked) if (!want.has(u)) fail(`${p.url}: lists ${u}, which does not drive on the left in data/facts.json`);
    for (const u of want) if (!linked.has(u)) fail(`${p.url}: ${u} drives on the left but is not listed`);
  }
  if (!list.measure) continue;
  // Ranked tables: ranks never go down, equal ranks only for equal figures, no figure for a country without one.
  const key = measureKey[list.measure];
  const smallest = list.slug === 'smallest-countries';
  let prevRank = 0, prevSort = null, unranked = false;
  for (const r of rows) {
    const rank = r.match(/<td class="rk"[^>]*>([^<]*)<\/td>/)?.[1];
    const href = r.match(/<a href="(\/countries\/[^"]+)"/)[1];
    const rec = D.recs.find((x) => x.url === href);
    const f = rec.m[key];
    const sort = r.match(/<td class="r"[^>]* data-sort="([^"]*)"/)?.[1];
    if (rank === '—') {
      unranked = true;
      if (f && !f.stale) fail(`${p.url}: ${rec.name} has a current figure but no rank`);
      if (!f && !r.includes(T.noDataLower)) fail(`${p.url}: ${rec.name} has no figure but the row does not say "${T.noDataLower}"`);
      if (!f && sort !== '') fail(`${p.url}: ${rec.name} has no figure but sorts as ${sort}`);
      if (f?.stale && !r.includes(T.listStaleCell({ minYear: MIN_RANK_YEAR }))) fail(`${p.url}: ${rec.name} is stale but not marked`);
      continue;
    }
    if (unranked) fail(`${p.url}: ranked row after the unranked ones (${rec.name})`);
    const n = Number(rank);
    if (!Number.isInteger(n) || n < prevRank) fail(`${p.url}: rank ${rank} out of order at ${rec.name}`);
    if (!smallest && n !== rec.rank[key]) fail(`${p.url}: ${rec.name} is ranked ${n}, the country page says ${rec.rank[key]}`);
    if (!f || f.stale) fail(`${p.url}: ${rec.name} is ranked without a current figure`);
    if (prevSort != null && n === prevRank && Number(sort) !== prevSort) fail(`${p.url}: ${rec.name} shares rank ${n} with a different figure`);
    if (f && Math.abs(Number(sort) - f.value) > 1e-6 * Math.max(1, Math.abs(f.value))) fail(`${p.url}: ${rec.name} figure ${sort} is not the data value ${f.value}`);
    if (f?.year && !r.includes(`<span class="yr">${f.year}</span>`)) fail(`${p.url}: ${rec.name} figure has no year`);
    // A fact list prints the figure exactly as the catalog's factCell_<id> formats the value in the data.
    if (list.fact && f) { factFigures++; const cell = T[`factCell_${list.fact}`](f.value); if (!r.includes(`<span class="num">${cell}</span>`)) fail(`${p.url}: ${rec.name} does not print ${cell}`); }
    // The highest point under the country's name is the one L.peakName gives for the page's language, as on
    // the country page; an English label is not accepted where the language has a name of its own.
    if (list.fact === 'highestPoint' && f?.name) {
      const peak = L.heading(L.peakName(f.name));
      if (!r.includes(`<span class="src">${esc(peak)}</span>`)) fail(`${p.url}: ${rec.name} row does not name ${peak}`);
    }
    prevRank = n;
    prevSort = Number(sort);
  }
}
{
  const p = page(LISTS_INDEX);
  if (p) for (const l of LISTS) if (!p.html.includes(`href="${listPath(l.slug)}"`)) fail(`${LISTS_INDEX}: no link to ${l.slug}`);
  const c = page(COMPARE_INDEX);
  if (c) for (const x of pairs) if (!c.html.includes(`href="${x.path}"`)) fail(`${COMPARE_INDEX}: no link to ${x.path}`);
}
// ---------- Hubs against the data ----------
let hubRows = 0, sideLists = 0;
for (const f of HUBS) {
  const idx = page(f.index);
  if (idx) {
    for (const x of f.items) if (!idx.html.includes(`href="${x.path}"`)) fail(`${f.index}: no link to ${x.path}`);
    if (count(idx.html, /<ul class="index">/g) !== 1 || count(idx.html.match(/<ul class="index">[\s\S]*?<\/ul>/)?.[0] ?? '', /<li>/g) !== f.items.length) fail(`${f.index}: the index does not list ${f.items.length} items`);
    for (const other of HUBS) if (other !== f && !idx.html.includes(`href="${other.index}"`)) fail(`${f.index}: no link to ${other.index}`);
    if (!idx.html.includes(`href="${LISTS_INDEX}"`)) fail(`${f.index}: no link to ${LISTS_INDEX}`);
  }
  for (const x of f.items) {
    const p = page(x.path);
    if (!p) continue;
    const h = p.html;
    const want = new Set(x.members.map((iso) => D.byIso.get(iso).url));
    const rows = rowsOf(h);
    const linked = rows.map((r) => r.match(/<th scope="row"[^>]*><a href="(\/countries\/[^"]+)"/)?.[1]);
    hubRows += rows.length;
    if (rows.length !== want.size || new Set(linked).size !== want.size || linked.some((u) => !want.has(u))) fail(`${p.url}: the table lists ${rows.length} countries, the data has ${want.size} members`);
    if (!new RegExp(`<dd>${want.size} <small>`).test(h)) fail(`${p.url}: the title block does not give the count ${want.size}`);
    if (!h.includes(`href="${f.index}"`)) fail(`${p.url}: no link to its index ${f.index}`);
    if (!/<a href="\/lists\/[a-z0-9-]+\/"/.test(h)) fail(`${p.url}: no related list`);
    if (!/class="btn btn--go" href="\/(atlas|play)\//.test(h)) fail(`${p.url}: no call to action into the game`);
    const paras = [...(h.match(/<section class="prose[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '').matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => text(m[1]));
    if (paras.length < 2 || paras.join(' ').length < 200) fail(`${p.url}: summary prose is missing or too thin`);
    // The h1 is the hub's name with a capital, never a bare lower-case name ("español").
    const h1 = text(h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
    if (!h1 || h1 !== L.heading(h1)) fail(`${p.url}: the h1 "${h1}" does not start with a capital`);
    // The member table and each block of sibling links are in the order the language sorts what they print.
    const inOrder = (names) => names.every((n, i) => i === 0 || F.compare(names[i - 1], n) <= 0);
    if (!inOrder(rows.map((r) => unesc(r.match(/<th scope="row"[^>]* data-sort="([^"]*)"/)?.[1] ?? '')))) fail(`${p.url}: the member table is not in alphabetical order for ${locale}`);
    for (const m of h.matchAll(/<h3 class="also">([^<]*)<\/h3><ul class="lnav">([\s\S]*?)<\/ul>/g)) {
      if (unesc(m[1]) === T.hubRelatedLists || /class="num"/.test(m[2])) continue; // related lists keep their own order; shared members go most first
      const labels = [...m[2].matchAll(/<a href="[^"]*">([^<]*)<\/a>/g)].map((x) => unesc(x[1]));
      sideLists++;
      if (!inOrder(labels)) fail(`${p.url}: "${unesc(m[1])}" is not in alphabetical order for ${locale}`);
      for (const l of labels) if (l !== L.heading(l)) fail(`${p.url}: the link "${l}" in "${unesc(m[1])}" does not start with a capital`);
    }
    // Sibling hubs: every other hub of the family that shares a member country is one link away.
    const mine = new Set(x.members);
    for (const o of f.items) if (o !== x && o.members.some((iso) => mine.has(iso)) && !h.includes(`href="${o.path}"`)) fail(`${p.url}: no link to ${o.path}, which shares a country with it`);
    if (f.items.length > 1 && !f.items.some((o) => o !== x && h.includes(`href="${o.path}"`))) fail(`${p.url}: links no sibling hub`);
    for (const r of rows) if (/<img/.test(r) && !/<img [^>]*width="24" height="18"[^>]*loading="lazy"/.test(r)) fail(`${p.url}: a flag is not small and lazy-loaded`);
    // Population figures are the data's, with their year; a country without one says so.
    for (const iso of x.members) {
      const rec = D.byIso.get(iso), row = rows[linked.indexOf(rec.url)] ?? '';
      const pop = rec.m.population;
      if (pop && !(row.includes(`data-sort="${pop.value}"`) && row.includes(`<span class="yr">${pop.year}</span>`))) fail(`${p.url}: ${rec.name} population is not the data value with its year`);
      if (!pop && !row.includes(T.noDataLower)) fail(`${p.url}: ${rec.name} has no population but the row does not say "${T.noDataLower}"`);
    }
  }
}
// The same member lists as data/facts.json, organisation by organisation.
for (const o of ORGANISATIONS) {
  const inData = D.recs.filter((r) => r.orgs.includes(o.id)).map((r) => r.iso3).sort();
  if (inData.join() !== [...o.members].sort().join()) fail(`${o.path}: members in urls.mjs differ from the countries' organisations in data/facts.json`);
  if (o.members.length !== o.expected) fail(`${o.path}: ${o.members.length} members, the checked count is ${o.expected}`);
}

let maps = 0;
for (const x of pairs) {
  const p = page(x.path);
  if (!p) continue;
  const h = p.html;
  const [sa, sb] = [x.a, x.b].map((c) => slug(c.name));
  for (const s of [sa, sb]) {
    if (!h.includes(`href="/countries/${s}/"`)) fail(`${p.url}: no link to /countries/${s}/`);
    if (!h.includes(`href="/atlas/${s}/"`)) fail(`${p.url}: no globe link for ${s}`);
  }
  if (!h.includes('href="/higher-or-lower/neighbours/"')) fail(`${p.url}: no call to action`);
  if (!h.includes(`href="${COMPARE_INDEX}"`)) fail(`${p.url}: no link to ${COMPARE_INDEX}`);
  if (count(h, /<div class="tb-duo">/g) !== 1 || count(h.match(/<div class="tb-duo">[\s\S]*?<\/div>/)?.[0] ?? '', /<img /g) !== 2) fail(`${p.url}: both flags are not in the title block`);
  if (!h.includes(`<h1 class="pair">${T.compareH1({ a: D.byIso.get(x.a.iso3).ref, b: D.byIso.get(x.b.iso3).ref })}</h1>`)) fail(`${p.url}: h1 wording`);
  if (rowsOf(h).length !== 10) fail(`${p.url}: comparison table has ${rowsOf(h).length} rows, expected 10`);
  if (/<svg class="map map--pair"/.test(h)) maps++;
  const sentences = [...(h.match(/<section class="prose[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '').matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => text(m[1])).join(' ').split(/(?<=[.!?])\s+(?=[A-Z])/).filter((s) => !/^D\.C\./.test(s));
  if (L.own.size === 0 && locale === DEFAULT_LOCALE && (sentences.length < 3 || sentences.length > 6)) warn(`${p.url}: ${sentences.length} sentences of prose`);
  // Each country's other neighbours must be linked as comparisons.
  for (const [me, other] of [[x.a, x.b], [x.b, x.a]]) {
    for (const n of D.byIso.get(me.iso3).nbs) {
      if (n.iso3 === other.iso3) continue;
      const want = pairs.find((q) => (q.a.iso3 === me.iso3 && q.b.iso3 === n.iso3) || (q.b.iso3 === me.iso3 && q.a.iso3 === n.iso3));
      if (!want || !h.includes(`href="${want.path}"`)) fail(`${p.url}: no link to ${me.name} and ${n.name}`);
    }
  }
}
if (maps !== 0 && maps !== pairs.length) fail(`${maps} of ${pairs.length} comparison pages have a map`);
if (maps === 0 && pairs.length) warn('comparison pages have no locator maps (built with --no-maps, or data/world.json is missing)');
// A language or currency page with one country says more than its one table row: Quick facts on the country
// (with the figures of the data) and Neighbours, where every language or currency named is a link that
// resolves. A page with several countries has neither section.
let singleBuilt = 0;
for (const p of pages.filter((x) => x.kind === 'language' || x.kind === 'currency')) {
  const h = p.html;
  const facts = h.match(/<section class="section" id="country">([\s\S]*?)<\/section>/)?.[1] ?? null;
  const around = h.match(/<section class="section" id="neighbours">([\s\S]*?)<\/section>/)?.[1] ?? null;
  if (!p.single) { if (facts != null || around != null) fail(`${p.url}: a page with several countries carries the sections of a single-country page`); continue; }
  singleBuilt++;
  const hub = [...langs, ...curs].find((x) => x.path === p.url), rec = D.byIso.get(hub.members[0]);
  if (facts == null) { fail(`${p.url}: no Quick facts section on its one country`); continue; }
  if (!facts.includes(`<h2>${esc(T.quickFacts)} <small><a href="${rec.url}">${esc(rec.name)}</a></small></h2>`)) fail(`${p.url}: Quick facts is not headed with a link to ${rec.name}`);
  const rows = count(facts, /<dt>/g);
  if (rows < 4) fail(`${p.url}: Quick facts has ${rows} rows`);
  if (rec.c.capital && !facts.includes(`<dt>${esc(T.labelCapital)}</dt><dd>${esc(rec.c.capital)}</dd>`)) fail(`${p.url}: Quick facts does not give the capital ${rec.c.capital}`);
  if (rec.m.population && !facts.includes(`<span class="num">${esc(F.int(rec.m.population.value))}</span> <span class="yr">${rec.m.population.year}</span>`)) fail(`${p.url}: Quick facts does not give the population of the data with its year`);
  if (p.kind === 'currency') {
    const cur = rec.e.currencies.find((x) => x.name === hub.name);
    if (!facts.includes(`(${esc(cur.code)}${cur.symbol ? `, ${esc(cur.symbol)}` : ''})`)) fail(`${p.url}: Quick facts does not give the code and symbol ${cur.code} ${cur.symbol ?? ''}`);
    if (rec.m.gdp && !facts.includes(`<span class="num">${esc(T.figUsd(rec.m.gdp.value))}</span> <span class="yr">${rec.m.gdp.year}</span>`)) fail(`${p.url}: Quick facts does not give the GDP of the data with its year`);
  } else {
    for (const n of rec.e.nativeNames.filter((x) => x.language === hub.name)) if (!facts.includes(esc(n.official))) fail(`${p.url}: Quick facts does not give the country's name in the language (${n.official})`);
  }
  // Neighbours: the countries that share a land border, or the nearest capitals of a country without one.
  const land = rec.e.neighbours.filter((n) => n.sovereign && D.byIso.has(n.iso3));
  const wantAround = land.length ? land.map((n) => D.byIso.get(n.iso3)) : rec.c.borders.length ? [] : (rec.e.nearestCapitals ?? []).filter((n) => D.byIso.has(n.iso3)).map((n) => D.byIso.get(n.iso3));
  if (!wantAround.length) { if (around != null) fail(`${p.url}: a Neighbours section for a country with none to list`); continue; }
  if (around == null) { fail(`${p.url}: no Neighbours section`); continue; }
  const items = [...around.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  if (items.length !== wantAround.length) fail(`${p.url}: Neighbours lists ${items.length} countries, the data has ${wantAround.length}`);
  wantAround.forEach((o, i) => {
    const it = items[i] ?? '';
    if (!it.includes(`<a href="${o.url}">${esc(o.name)}</a>`)) fail(`${p.url}: Neighbours does not list ${o.name} in the order of the data`);
    const named = p.kind === 'currency' ? o.e.currencies.length : o.c.languages.length;
    if (count(it, new RegExp(`<a href="/${p.kind === 'currency' ? 'currencies' : 'languages'}/[a-z0-9-]+/">`, 'g')) !== named) fail(`${p.url}: Neighbours does not link the ${named} ${p.kind === 'currency' ? 'currencies' : 'languages'} of ${o.name}`);
  });
  if (!land.length && !around.includes(`<p class="note">${esc(T.nbNone)}</p>`)) fail(`${p.url}: a country without a land border is not introduced as such`);
}
if (singleBuilt !== SINGLE.size) fail(`${singleBuilt} of ${SINGLE.size} single-country language and currency pages were found`);

reports.push({ locale, pages, titles, descs, hosts, gameLinks, ldBlocks, linksChecked, images, otherPages, factFigures, hubRows, sideLists, maps, pairs: pairs.length, langs: langs.length, curs: curs.length, single: SINGLE.size, own: L.own.size });
}

const asked = localesFromArgs(argv) ?? LOCALES;
for (const locale of asked) await verifyLocale(locale);

// ---------- Assets ----------
for (const f of ['reference.css', 'reference.js']) {
  const built = path.join(OUT, 'assets', f), src = path.join(ROOT, 'assets', f);
  if (!(await exists(built))) { fail(`assets/${f} was not copied`); continue; }
  const t = await readFile(built, 'utf8');
  if (t !== (await readFile(src, 'utf8'))) fail(`assets/${f} in the output differs from the source`);
  if (/url\(\s*['"]?(https?:)?\/\//.test(t) || /@import/.test(t) || /https?:\/\//.test(t)) fail(`assets/${f} names something external`);
  if (PRIVATE.test(t)) fail(`assets/${f} has a private marker`);
}

// ---------- Report ----------
const isIndex = (p) => p.kind.endsWith('-index');
for (const r of reports) {
  const { pages } = r;
  const by = (kind) => pages.filter((p) => p.kind === kind);
  const sizes = pages.map((p) => p.bytes ?? 0).sort((a, b) => a - b);
  const total = sizes.reduce((s, b) => s + b, 0);
  const med = (list) => { const s = list.map((p) => p.bytes).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
  const longTitles = pages.filter((p) => p.title.length > 60);
  const dl = pages.map((p) => p.desc.length);
  if (r.locale === DEFAULT_LOCALE) {
    const biggest = [...pages].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((p) => `${p.url} ${kb(p.bytes)}`);
    console.log(`pages: ${by('list').length} lists, ${by('compare').length} comparisons, ${by('language').length} languages, ${by('currency').length} currencies, ${by('organisation').length} organisations, ${pages.filter(isIndex).length} indexes (expected ${LISTS.length} / ${r.pairs} / ${r.langs} / ${r.curs} / ${ORGANISATIONS.length} / 5); maps: ${r.maps}; language and currency pages with one country (indexed, with Quick facts and Neighbours): ${r.single}`);
    console.log(`fact lists: ${LISTS.filter((l) => l.fact).length}, ${r.factFigures} ranked figures equal to the data; hubs: ${r.hubRows} member rows equal to the data, ${r.sideLists} side lists in alphabetical order`);
    console.log(`titles: ${r.titles.size} unique of ${pages.length}, also unique against ${r.otherPages} other pages in the folder; over 60 characters: ${longTitles.length ? longTitles.map((p) => `${p.url} (${p.title.length})`).join(', ') : 'none'}`);
    console.log(`descriptions: ${r.descs.size} unique of ${pages.length}; length ${Math.min(...dl)}-${Math.max(...dl)} characters`);
    console.log(`JSON-LD blocks parsed: ${r.ldBlocks}; internal links and assets checked: ${r.linksChecked}; images: ${r.images}; game routes linked: ${r.gameLinks.size} distinct`);
    console.log(`size: ${(total / 1048576).toFixed(1)} MB in all, median ${kb(sizes[sizes.length >> 1])} (lists ${kb(med(by('list')))}, comparisons ${kb(med(by('compare')))}); largest ${biggest.join(', ')}`);
    console.log(`outbound hosts: ${[...r.hosts].map(([h, n]) => `${h} (${n})`).join(', ')}`);
  } else {
    console.log(`[${r.locale}] ${pages.length} pages, ${r.own} catalog exports of its own; titles ${r.titles.size} unique (${longTitles.length} over 60 characters), descriptions ${r.descs.size} unique (length ${Math.min(...dl)}-${Math.max(...dl)}, ${dl.filter((n) => n < 50 || n > 160).length} outside 50-160); ${r.factFigures} ranked figures and ${r.hubRows} member rows equal to the data; ${r.linksChecked} links checked; ${(total / 1048576).toFixed(1)} MB; lang, canonical, hreflang, picker and prefixed links on every page, ${r.single} pages with one country indexed`);
  }
}
if (warnings.length) {
  console.log(`\nwarnings: ${warnings.length}`);
  for (const w of warnings.slice(0, 20)) console.log('  ' + w);
  if (warnings.length > 20) console.log(`  … ${warnings.length - 20} more`);
}
if (problems.length) {
  console.log(`\nFAILED: ${problems.length} problems`);
  for (const p of problems.slice(0, 40)) console.log('  ' + p);
  if (problems.length > 40) console.log(`  … ${problems.length - 40} more`);
  process.exit(1);
}
console.log('\nverify ok');
