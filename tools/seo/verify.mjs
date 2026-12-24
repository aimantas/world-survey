// Checks the search layer of a built World Survey: node tools/seo/verify.mjs <dist>   (exit 1 on failure)
//
// Every check runs for every language of src/i18n/locales.js: English at the root of <dist>, the others
// under <dist>/<code>/. Expected pages come from the contracts, never from a hard-coded count: routes from
// src/routes.js, lessons from buildCourse() in src/game/course.js, atlas and country pages from
// data/countries.json, and the reference pages (/lists/, /compare/, the hubs) from tools/reference/urls.mjs
// when those folders are in the output. Expected words come from the catalogs of the language (the game
// catalog for a route's own text, the page catalog for what this layer adds).
// It passes with or without the reference pages; when they are there, they are held to the same rules.
//
// Every page: unique title and description within its language, the right canonical, noindex exactly where
// intended, no document-relative URLs. Shells (routes, lessons, atlas): Open Graph and Twitter tags, one JSON-LD
// block of the expected types with only known schema.org properties, breadcrumbs that resolve and follow the
// route families, Speculation Rules, and the crawlable block with its lists (a region quiz's countries, the
// course outline, a lesson's countries). Country pages: Questions section equal to its FAQPage JSON-LD, links to
// lists, comparisons, the lesson and the region quizzes, the shared footer. Site files: sitemap, robots.txt,
// llms.txt, llms-full.txt, manifest, icons, the IndexNow key file. No "?region=" link anywhere, no private
// markers, outbound hosts on an allowlist.
//
// Languages: <html lang> and og:locale match the folder; the canonical is the page itself in its own language
// (an atlas shell's too: the atlas view of a country is a page of its own, with its own heading, what the view
// shows, where the country sits and links to the atlas view of the countries around it); the only noindex
// pages are /review/ and /medals/, a player's own progress; every indexable page carries the full hreflang
// set (every language and x-default, absolute, the same on every version, each target an indexable page
// that carries the set back); a noindex page carries none; the picker has a link to this page in each
// language with the current one marked; a page in another language links no unprefixed page; /sitemap.xml is
// an index of one file per language (tools/seo/sitemaps.mjs), each within the limits of a sitemap file, their
// union every indexable page and no noindex one, each URL with the same alternates as its page; a language or
// currency page with a single country is indexed like the rest; the HTML site map of a language is in exact
// parity with that language's sitemap file.
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES, SITE, REGION_SLUGS, REGION_COUNT, regionSlug, buildRoutes } from '../../src/routes.js';
import { buildCourse } from '../../src/game/course.js';
import { FLAG_PRESETS, CAPITAL_PRESETS } from '../../src/game/modes.js';
import { SUBREGIONS, subregionsOf, subregionPath } from '../../src/subregions.js';
import { REGIONS, MIN_RANK_YEAR, slug, esc, unesc as unescText, textOf, faqOf } from '../encyclopedia/lib.mjs';
import { fromBottom } from '../encyclopedia/prose.mjs';
import { LISTS, LISTS_INDEX, COMPARE_INDEX, SITE_MAP, APP_HELP, APP_PRIVACY, PRIVACY, OWN_PAGES, ownPageSource, GOVERNING_LINK, CONTACT, ENTITY_MAP_HTML, LANGUAGES_INDEX, CURRENCIES_INDEX, ORGANISATIONS_INDEX, ORGANISATIONS, REFERENCE_SECTIONS, footNav, listPath, listLabel, comparePath, referencePaths, singleCountryHubPaths, languagePath, currencyPath, listOfFact } from '../reference/urls.mjs';
import { SITEMAP_INDEX, sitemapPath, readSitemaps } from './sitemaps.mjs';
import { readStamps } from './lastmod.mjs';
import { FIELDS } from '../facts/registry.mjs';
import { applyCorrections } from '../facts/corrections.mjs';
import { loadLocale, LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, localePath } from '../i18n/load.mjs';
import { localizeCountries, countryRef, regionPlace, tiers, fit } from '../i18n/data.mjs';
import { OG_LOCALE } from '../i18n/format.mjs';
import { outDir, isPagePath, alternateUrls, readAlternates, readPicker, stripLanguageAdditions, localizeLinks, unfinishOwnPage } from '../i18n/pages.mjs';
import { splitLocale } from '../../src/i18n/locales.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const OUT = path.resolve(process.cwd(), process.argv[2] ?? 'dist');
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
const problems = [];
const warnings = [];
const fail = (m) => problems.push(m);
const warn = (m) => warnings.push(m);

const PRIVATE = /\/Users\/|localhost|127\.0\.0\.1|@gmail/i;
const ANALYTICS_SCRIPT = '';
const ANALYTICS_TAG = '<script src="/assets/analytics.js" defer></script>';
const FIND_TAG = /<script src="\/assets\/find\.js\?v=[0-9a-f]{8}" defer><\/script>/;
const ALLOWED_HOSTS = new Set([
  'apps.apple.com', // the iPhone app on the App Store (app/ pages)
  'geography.aimantas.com', 'aimantas.com', 'schema.org', 'www.sitemaps.org', 'www.google.com', 'www.w3.org',
  'www.naturalearthdata.com', 'github.com', 'opendatacommons.org', 'data.worldbank.org', 'creativecommons.org',
  'www.wikidata.org', 'registry.opendata.aws', 'www.worldbank.org', 'cldr.unicode.org',
  'entitymap.org', // the standard entitymap.html and entitymap.json follow, linked and named as their schema
  'www.apple.com', // the iPhone app's privacy page (app/privacy/) links Apple's privacy policy
  'policies.google.com', // the app's privacy page links Google's explanation of AdMob data use
  'www.cloudflare.com', // the site's privacy page (privacy/) links the privacy policy of its host
]);
const CRAWLERS = ['Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'CCBot', 'DuckDuckBot'];
// The soft target was 15 KB while the site had twelve lists; the hubs, the names of the fact lists and the
// Languages section add about 3 KB.
const LLMS_SOFT_KB = 17.5, LLMS_HARD_KB = 18.5;

async function walk(dir, acc = []) {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) await walk(p, acc);
    else acc.push(p);
  }
  return acc;
}
const attr = (h, rx) => h.match(rx)?.[1];
const unesc = (s) => (s == null ? s : unescText(s));
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const freshPop = (o) => (o.population != null && o.populationYear >= MIN_RANK_YEAR ? o.population : null);

// ---------- The contracts (the same in every language) ----------
const cj = JSON.parse(await readFile(path.join(ROOT, 'data/countries.json'), 'utf8'));
const factsDoc = JSON.parse(await readFile(path.join(ROOT, 'data/facts.json'), 'utf8'));
const encDoc = JSON.parse(await readFile(path.join(ROOT, 'data/encyclopedia.json'), 'utf8'));
applyCorrections(cj, encDoc);
const sovEn = cj.countries.filter((c) => c.sovereign).sort((a, b) => a.name.localeCompare(b.name, 'en'));
const countryPath = (c) => `/countries/${slug(c.en ?? c.name)}/`;
const byPathEn = new Map(ROUTES.map((r) => [r.path, r]));
const courseEn = buildCourse(cj.countries);
const lessonOfEn = new Map();
for (const l of courseEn.lessons) for (const iso of l.iso3) lessonOfEn.set(iso, l);

// Regions: the names, slugs and counts in src/routes.js against the data.
if (!same(Object.values(REGION_SLUGS).slice().sort(), REGIONS.slice().sort())) fail('REGION_SLUGS in src/routes.js does not name the five regions');
for (const r of REGIONS) {
  const n = sovEn.filter((c) => c.region === r).length;
  if (REGION_COUNT[r] !== n) fail(`REGION_COUNT.${r} is ${REGION_COUNT[r]} in src/routes.js, the data has ${n}`);
  if (regionSlug(r) !== slug(r)) fail(`region slug for ${r}: ${regionSlug(r)} in src/routes.js, ${slug(r)} in the encyclopedia`);
}
// The course: every country taught once, lesson numbers in order.
if (lessonOfEn.size !== sovEn.length || courseEn.lessons.reduce((n, l) => n + l.iso3.length, 0) !== sovEn.length) fail(`the course teaches ${lessonOfEn.size} countries, expected ${sovEn.length} once each`);
courseEn.lessons.forEach((l, i) => { if (l.number !== i + 1 || l.path !== `/learn/${l.slug}/`) fail(`lesson ${l.slug}: number ${l.number} or path ${l.path} out of step`); });

// Route families, derived the way the game groups them: a chooser's games, a mode's region pages, /learn/.
const modePath = (m) => `/play/${m}/`;
const CHOOSER_KIDS = { flags: FLAG_PRESETS.map(modePath), capitals: CAPITAL_PRESETS.map(modePath), higherlower: ROUTES.filter((r) => r.mode === 'higherlower').map((r) => r.path) };
const parentOf = new Map();
const HUBS = ROUTES.filter((r) => r.view === 'chooser');
for (const h of HUBS) for (const k of CHOOSER_KIDS[h.which] ?? []) parentOf.set(k, h.path);
for (const h of HUBS) if (!CHOOSER_KIDS[h.which]?.length) fail(`chooser ${h.path} (which: ${h.which}) has no known games`);
const REGION_QUIZ = ROUTES.filter((r) => r.view === 'play' && r.region);
for (const r of REGION_QUIZ) parentOf.set(r.path, modePath(r.mode));
const LEARN_REGIONS = ROUTES.filter((r) => r.view === 'learn' && r.region);
for (const r of LEARN_REGIONS) parentOf.set(r.path, '/learn/');
const chainOf = (p) => { const c = []; for (let x = p; x; x = parentOf.get(x)) c.unshift(x); return ['/', ...c]; };
// The mode pages every region must have (the country pages link to them).
for (const m of ['find', 'flagquiz', 'capitals']) for (const r of REGIONS) if (!byPathEn.has(`${modePath(m)}${slug(r)}/`)) fail(`src/routes.js has no ${modePath(m)}${slug(r)}/`);
for (const r of REGIONS) if (!byPathEn.has(`/learn/${slug(r)}/`)) fail(`src/routes.js has no /learn/${slug(r)}/`);

// Reference pages: part of the output only once their generator has run.
const HAS_LISTS = await exists(path.join(OUT, 'lists'));
const HAS_COMPARE = await exists(path.join(OUT, 'compare'));
// The pages written by hand (the iPhone app's help and privacy pages, the site's privacy page): in the folder
// whenever build.py made it.
const HAS_OWN = await exists(path.join(OUT, 'app', 'index.html'));
const HAS_HUBS = await exists(path.join(OUT, 'languages'));
const HUB_INDEXES = [LANGUAGES_INDEX, CURRENCIES_INDEX, ORGANISATIONS_INDEX];
// A link into a section the reference generator owns: /lists/, /compare/ or one of the hubs.
const refSection = (p) => REFERENCE_SECTIONS.find((sec) => p.startsWith(`/${sec}/`)) ?? null;
const sectionBuilt = new Map();
for (const sec of REFERENCE_SECTIONS) sectionBuilt.set(sec, await exists(path.join(OUT, sec)));
const refPaths = referencePaths(cj.countries);
const refSet = new Set(refPaths);
// Language and currency pages with a single country: indexed like every other page since 28 November 2026.
const SINGLE = singleCountryHubPaths(cj.countries);
// The only pages kept out of search, in every language: each shows one player's own progress, kept in the
// browser, so there is nothing on them for anyone else to find.
const NOINDEX = ['/review/', '/medals/'];

// ---------- Structured data: the types these builders emit and the schema.org properties each may carry ----------
const TP = ['@type', '@id', 'name', 'description', 'url'];
const SCHEMA = {
  WebSite: [...TP, 'inLanguage', 'publisher'],
  WebPage: [...TP, 'inLanguage', 'isPartOf', 'about', 'mainEntity', 'dateModified', 'primaryImageOfPage'],
  CollectionPage: [...TP, 'inLanguage', 'isPartOf', 'about', 'dateModified'],
  FAQPage: [...TP, 'inLanguage', 'isPartOf', 'about', 'mainEntity'],
  Question: ['@type', 'name', 'acceptedAnswer'],
  Answer: ['@type', 'text'],
  VideoGame: [...TP, 'genre', 'gamePlatform', 'applicationCategory', 'operatingSystem', 'isAccessibleForFree', 'inLanguage', 'author', 'publisher', 'image'],
  Quiz: [...TP, 'about', 'educationalUse', 'learningResourceType', 'isAccessibleForFree', 'inLanguage', 'spatialCoverage', 'author'],
  Course: [...TP, 'provider', 'inLanguage', 'isAccessibleForFree', 'about', 'syllabusSections', 'hasPart'],
  Syllabus: [...TP, 'inLanguage', 'isAccessibleForFree', 'spatialCoverage', 'isPartOf', 'hasPart'],
  LearningResource: [...TP, 'position', 'learningResourceType', 'educationalUse', 'isAccessibleForFree', 'inLanguage', 'teaches', 'about', 'spatialCoverage', 'isPartOf', 'provider'],
  BreadcrumbList: ['@type', 'itemListElement'],
  ItemList: ['@type', 'name', 'numberOfItems', 'itemListElement'],
  ListItem: ['@type', 'position', 'name', 'item', 'url'],
  Person: ['@type', 'name', 'url'],
  Thing: ['@type', 'name'],
  Place: ['@type', 'name', 'url', 'containedInPlace', 'containsPlace'],
  Country: [...TP, 'alternateName', 'image', 'geo', 'containedInPlace', 'containsPlace'],
  City: ['@type', 'name', 'geo'],
  GeoCoordinates: ['@type', 'latitude', 'longitude'],
  ImageObject: ['@type', 'url', 'width', 'height'],
};
function checkSchema(node, where) {
  if (Array.isArray(node)) { for (const x of node) checkSchema(x, where); return; }
  if (!node || typeof node !== 'object') return;
  const type = node['@type'];
  if (type) {
    const allowed = SCHEMA[type];
    if (!allowed) fail(`${where}: JSON-LD type ${type} is not one this site is checked for`);
    else for (const k of Object.keys(node)) if (!allowed.includes(k)) fail(`${where}: ${type} has property "${k}", which is not on the checked list for that type`);
  } else if (Object.keys(node).some((k) => k !== '@id')) {
    fail(`${where}: JSON-LD node without @type: ${JSON.stringify(node).slice(0, 80)}`);
  }
  for (const [k, v] of Object.entries(node)) if (k !== '@context') checkSchema(v, where);
}
// Every node that states a language states the page's.
function checkLanguage(node, locale, where) {
  if (Array.isArray(node)) { for (const x of node) checkLanguage(x, locale, where); return; }
  if (!node || typeof node !== 'object') return;
  if ('inLanguage' in node && node.inLanguage !== locale) fail(`${where}: JSON-LD ${node['@type']} says inLanguage ${node.inLanguage}`);
  for (const v of Object.values(node)) checkLanguage(v, locale, where);
}

const pngSize = async (f) => { const b = await readFile(f); return b.toString('ascii', 1, 4) === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
const matcher = (patterns) => {
  const list = [].concat(patterns ?? []);
  if (typeof URLPattern !== 'function') return null; // Node before 23.8: structure is still checked below
  const compiled = list.map((p) => new URLPattern(p, `${SITE}/`));
  return (p) => compiled.some((c) => c.test(SITE + p));
};

// What the page of each language says about its alternates, for the reciprocity check and the sitemap.
const alternatesOf = new Map(); // absolute URL -> its hreflang set as a string ('' for a noindex page)
const indexable = new Map(); // locale -> Set of unprefixed paths that are indexable pages
const stats = [];

// ---------- One language ----------
async function verifyLocale(locale) {
  const L = await loadLocale(locale);
  const { T, F } = L;
  const OUT_L = outDir(OUT, locale);
  const tag = locale === DEFAULT_LOCALE ? '' : `[${locale}] `;
  const lfail = (m) => fail(`${tag}${m}`);
  const lwarn = (m) => warn(`${tag}${m}`);
  const at = (p) => localePath(locale, p);
  const routes = buildRoutes(L.app);
  const byPath = new Map(routes.map((r) => [r.path, r]));
  const course = buildCourse(cj.countries, L.app);
  const countries = localizeCountries(cj.countries, L);
  const byIso = new Map(countries.map((c) => [c.iso3, c]));
  const sov = countries.filter((c) => c.sovereign).sort((a, b) => F.compare(a.name, b.name));
  const lessonOf = new Map();
  for (const l of course.lessons) for (const iso of l.iso3) lessonOf.set(iso, l);
  const place = (region) => regionPlace(region, L);

  // URL path (or absolute URL on SITE), unprefixed -> file. A page is in the language's folder; a file
  // (/assets/…, /sitemap.xml) has one address for every language.
  const fileFor = (ref) => {
    let p = ref.startsWith(SITE) ? ref.slice(SITE.length) : ref;
    p = decodeURI(p.split('#')[0].split('?')[0]) || '/';
    return p.endsWith('/') ? path.join(OUT_L, p, 'index.html') : path.join(OUT, p);
  };

  // ---------- Expected pages ----------
  const expected = new Map(); // unprefixed url path -> { kind, noindex, canonical (unprefixed), ... }
  for (const r of routes) expected.set(r.path, { kind: 'route', noindex: !!r.noindex, canonical: r.path, route: r });
  course.lessons.forEach((l, i) => {
    if (expected.has(l.path)) lfail(`lesson ${l.path} collides with a route`);
    expected.set(l.path, { kind: 'lesson', noindex: false, canonical: l.path, lesson: l, lessonEn: courseEn.lessons[i] });
  });
  // The atlas view of a country is a page of its own: indexable, its own canonical, the hreflang set.
  for (const c of sov) expected.set(`/atlas/${c.slug}/`, { kind: 'atlas', noindex: false, canonical: `/atlas/${c.slug}/`, country: c });
  expected.set('/countries/', { kind: 'encyclopedia', noindex: false, canonical: '/countries/' });
  for (const r of REGIONS) expected.set(`/countries/${slug(r)}/`, { kind: 'encyclopedia', noindex: false, canonical: `/countries/${slug(r)}/`, region: r });
  for (const s of SUBREGIONS) expected.set(s.path, { kind: 'encyclopedia', noindex: false, canonical: s.path, subregion: s });
  for (const c of sov) expected.set(countryPath(c), { kind: 'encyclopedia', noindex: false, canonical: countryPath(c), country: c });
  if (HAS_LISTS || HAS_COMPARE) for (const p of refPaths) expected.set(p, { kind: 'reference', noindex: false, canonical: p });
  for (const [u, e] of expected) if (e.noindex !== NOINDEX.includes(u)) lfail(`${u}: ${e.noindex ? 'is noindex, but only' : 'must be noindex: only'} ${NOINDEX.join(' and ')} are kept out of search`);
  expected.set(SITE_MAP, { kind: 'sitemap', noindex: false, canonical: SITE_MAP });
  // The pages written by hand in each language (the iPhone app's two, the privacy page): indexable like the rest.
  if (HAS_OWN) for (const u of OWN_PAGES) expected.set(u, { kind: 'own', noindex: false, canonical: u });
  const want = { own: HAS_OWN ? OWN_PAGES.length : 0, sitemap: 1, route: routes.length, lesson: course.total, atlas: sov.length, encyclopedia: 1 + REGIONS.length + SUBREGIONS.length + sov.length, reference: HAS_LISTS || HAS_COMPARE ? refPaths.length : 0 };

  const pages = [];
  for (const [url, meta] of expected) {
    const file = fileFor(url);
    if (!(await exists(file))) { lfail(`missing ${url} (${path.relative(OUT, file)})`); continue; }
    pages.push({ url, ...meta, file, raw: await readFile(file, 'utf8') });
  }
  indexable.set(locale, new Set(pages.filter((p) => !p.noindex).map((p) => p.url)));
  // Nothing in the language's folder that is not an expected page.
  const htmlFiles = (await walk(OUT_L)).filter((f) => f.endsWith('.html'));
  for (const f of htmlFiles) {
    const rel = `/${path.relative(OUT_L, f).split(path.sep).join('/')}`;
    if (rel === '/404.html') continue;
    if (locale === DEFAULT_LOCALE && LOCALES.includes(rel.split('/')[1])) continue; // another language's folder
    const url = rel === '/index.html' ? '/' : rel.replace(/index\.html$/, '');
    if (!expected.has(url)) lwarn(`unexpected HTML page ${rel}`);
  }

  // ---------- Speculation Rules ----------
  const STATIC_SAMPLES = [SITE_MAP, '/countries/', '/countries/peru/', '/lists/', '/lists/countries-by-area/', '/compare/', '/compare/bolivia-vs-peru/', LANGUAGES_INDEX, languagePath('Spanish'), CURRENCIES_INDEX, currencyPath('Euro'), ORGANISATIONS_INDEX, ...ORGANISATIONS.slice(0, 1).map((o) => o.path)].map(at);
  const GAME_SAMPLES = ['/', ...routes.map((r) => r.path).filter((p) => p !== '/'), '/atlas/peru/', course.lessons[0].path].map(at);
  // The same pages in another language must never be speculated on from here.
  const OTHER = LOCALES.filter((l) => l !== locale).flatMap((l) => [localePath(l, '/countries/peru/'), localePath(l, '/play/find/')]);
  let speculationChecked = 0;
  function checkSpeculation(p) {
    const blocks = [...p.raw.matchAll(/<script type="speculationrules">([\s\S]*?)<\/script>/g)];
    if (blocks.length !== 1) { lfail(`${p.url}: ${blocks.length} speculation rules blocks, expected one`); return; }
    let rules;
    try { rules = JSON.parse(blocks[0][1]); } catch (e) { lfail(`${p.url}: speculation rules do not parse: ${e.message}`); return; }
    for (const k of Object.keys(rules)) if (!['prerender', 'prefetch'].includes(k)) lfail(`${p.url}: speculation rules key ${k}`);
    for (const kind of ['prerender', 'prefetch']) {
      if (!Array.isArray(rules[kind]) || !rules[kind].length) { lfail(`${p.url}: speculation rules have no ${kind}`); continue; }
      for (const r of rules[kind]) if (r.eagerness !== 'moderate' || !r.where?.href_matches) lfail(`${p.url}: ${kind} rule is not a moderate document rule`);
    }
    const pre = matcher(rules.prerender?.flatMap((r) => r.where?.href_matches ?? []));
    const fetch = matcher(rules.prefetch?.flatMap((r) => r.where?.href_matches ?? []));
    if (!pre || !fetch) return;
    for (const s of STATIC_SAMPLES) {
      if (!pre(s)) lfail(`${p.url}: static page ${s} is not prerendered`);
      if (fetch(s)) lfail(`${p.url}: static page ${s} is also prefetched`);
    }
    for (const s of GAME_SAMPLES) {
      if (pre(s)) lfail(`${p.url}: game page ${s} would be prerendered`);
      if (!fetch(s)) lfail(`${p.url}: game page ${s} is not prefetched`);
    }
    for (const s of OTHER) if (pre(s) || fetch(s)) lfail(`${p.url}: speculates on ${s}, a page in another language`);
    speculationChecked++;
  }

  // ---------- Links to the reference pages ----------
  let refLinks = 0;
  async function checkRefLink(where, href) {
    const p = (href.startsWith(SITE) ? href.slice(SITE.length) : href).split('#')[0];
    const sec = refSection(p);
    if (!sec) return false;
    refLinks++;
    if (!refSet.has(p)) { lfail(`${where}: ${p} is not a reference page (tools/reference/urls.mjs)`); return true; }
    if (sectionBuilt.get(sec) && !(await exists(fileFor(p)))) lfail(`${where}: ${p} has no file`);
    return true;
  }

  // The footer of every static page, in this language (unprefixed, as the pages are read below).
  const FOOTER = `<footer class="colophon"><nav class="foot" aria-label="${esc(T.siteName)}">${footNav(T).map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</nav>`;

  // ---------- Per page ----------
  const titles = new Map(), descs = new Map();
  const otherFooter = [];
  let ldBlocks = 0, shellLinks = 0, faqPages = 0, faqQuestions = 0, ogOwn = 0, longTitles = 0, oddDescs = 0, pickers = 0, hreflangSets = 0, unprefixed = 0;
  const kindCount = { own: 0, sitemap: 0, route: 0, lesson: 0, atlas: 0, encyclopedia: 0, reference: 0 };
  const listBack = new Map(); // list path -> country paths that say they are on it
  const inbound = new Map(); // page path -> the pages that link to it (for the orphan check)
  let factRanksChecked = 0, hubLinksChecked = 0, atlasAround = 0, atlasLongTitles = 0;

  for (const p of pages) {
    const raw = p.raw;
    kindCount[p.kind]++;
    const shell = p.kind === 'route' || p.kind === 'lesson' || p.kind === 'atlas';

    // ---------- Language: what the page says about itself, on the page as written ----------
    if (!raw.includes(`<html lang="${locale}">`)) lfail(`${p.url}: no <html lang="${locale}">`);
    // (A hand-written page carries no Open Graph at all: a help or policy page, not a card.)
    const ogLocale = attr(raw, /<meta property="og:locale" content="([^"]*)"/);
    if (p.kind !== 'own' && ogLocale !== OG_LOCALE[locale]) lfail(`${p.url}: og:locale ${ogLocale}, expected ${OG_LOCALE[locale]}`);
    const canon = attr(raw, /<link rel="canonical" href="([^"]*)"/);
    if (canon !== SITE + at(p.canonical)) lfail(`${p.url}: canonical ${canon}, expected ${SITE + at(p.canonical)}`);
    // hreflang: the full set on an indexable page, none on a noindex one.
    const alts = readAlternates(raw);
    const wantAlts = alternateUrls(p.url);
    alternatesOf.set(SITE + at(p.url), p.noindex ? '' : alts.map((a) => a.join(' ')).join('|'));
    if (p.noindex) {
      if (alts.length) lfail(`${p.url}: a noindex page carries hreflang links`);
    } else {
      hreflangSets++;
      if (!same(alts.map((a) => a.join(' ')), wantAlts.map((a) => a.join(' ')))) lfail(`${p.url}: hreflang set is ${alts.map((a) => a[0]).join(',') || 'missing'}, expected ${wantAlts.map((a) => a[0]).join(',')} with absolute URLs of this page`);
    }
    // The picker: a link to this page in each language, the current one marked.
    const picker = readPicker(raw);
    if (!picker) lfail(`${p.url}: no language picker (<nav class="lang">)`);
    else {
      pickers++;
      if (!picker.label) lfail(`${p.url}: the language picker has no aria-label`);
      if (picker.code !== locale.toUpperCase()) lfail(`${p.url}: the picker shows ${picker.code}, expected ${locale.toUpperCase()}`);
      if (picker.links.length !== LOCALES.length) lfail(`${p.url}: the picker has ${picker.links.length} links, expected ${LOCALES.length}`);
      LOCALES.forEach((l, i) => {
        const a = picker.links[i];
        if (!a) return;
        if (a.hreflang !== l || a.lang !== l || a.href !== localePath(l, p.url) || a.text !== LOCALE_NAMES[l]) lfail(`${p.url}: picker link ${i + 1} is ${a.href} (${a.hreflang}, "${a.text}"), expected ${localePath(l, p.url)} (${l}, "${LOCALE_NAMES[l]}")`);
        if (a.current !== (l === locale)) lfail(`${p.url}: picker link ${l} is ${a.current ? '' : 'not '}marked current`);
      });
      for (const a of picker.links) if (!(await exists(path.join(outDir(OUT, a.hreflang), p.url, 'index.html')))) lfail(`${p.url}: picker link ${a.href} has no file`);
    }
    // Without the picker and the hreflang links, a page in another language links no unprefixed page.
    let own = stripLanguageAdditions(raw);
    if (p.kind === 'own') {
      // A hand-written page is its author's page with the hreflang set, the picker and the picker's style
      // added: taken out again, it is the source file to the byte.
      own = unfinishOwnPage(raw);
      const rel = ownPageSource(p.url, locale === DEFAULT_LOCALE ? null : locale), source = path.join(HERE, '..', '..', rel);
      if (!(await exists(source))) lfail(`${p.url}: no source file ${rel}`);
      else if (own !== await readFile(source, 'utf8')) lfail(`${p.url}: differs from ${rel} in more than the hreflang set, the picker and its style`);
      // A translated privacy page says that the English one governs, and links it: the one link a hand-written
      // page may have to a page of another language (the app's policy must, the site's may). It is set aside
      // before the links are read.
      if (locale !== DEFAULT_LOCALE) {
        const english = new RegExp(`<a href="${p.url.replace(/[/.]/g, '\\$&')}"(?: hreflang="en")?>`, 'g');
        const governing = (own.match(english) ?? []).length, { min, max } = GOVERNING_LINK.get(p.url) ?? { min: 0, max: 0 };
        if (governing < min || governing > max) lfail(`${p.url}: ${governing} links to its English page as the governing version, expected ${min === max ? (max ? 'one' : 'none') : `${min} to ${max}`}`);
        own = own.replace(english, '<a href="#english">');
      }
    }
    if (locale !== DEFAULT_LOCALE) {
      for (const m of own.matchAll(/\shref="(\/[^"]*)"/g)) if (isPagePath(m[1]) && splitLocale(m[1]).locale !== locale) { unprefixed++; lfail(`${p.url}: links ${m[1]}, a page outside /${locale}/`); }
      for (const m of own.matchAll(/https:\/\/geography\.aimantas\.com(\/[^"'\s<>)]*)/g)) if (isPagePath(m[1]) && splitLocale(m[1].split('#')[0]).locale !== locale) { unprefixed++; lfail(`${p.url}: names ${SITE}${m[1]}, a page outside /${locale}/`); }
    }
    // From here on the page is read with unprefixed addresses, so one set of rules serves every language.
    const h = locale === DEFAULT_LOCALE ? own : own.split(` href="/${locale}/`).join(' href="/').split(`${SITE}/${locale}/`).join(`${SITE}/`);
    if (locale !== DEFAULT_LOCALE && localizeLinks(h, locale) !== own) lfail(`${p.url}: its links are not the unprefixed page with /${locale}/ added`);

    // Inline SVG titles name maps and country links. Only HTML titles count toward the page title.
    const htmlOnly = h.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, '');
    const pageTitles = htmlOnly.match(/<title\b[^>]*>/gi) ?? [];
    const title = unesc(attr(htmlOnly.split('</head>', 1)[0], /<title>([^<]*)<\/title>/));
    const desc = unesc(attr(h, /<meta name="description" content="([^"]*)"/));
    if (!title) lfail(`${p.url}: no title`);
    if (!desc) lfail(`${p.url}: no description`);
    if (pageTitles.length !== 1) lfail(`${p.url}: ${pageTitles.length} title tags`);
    if ((h.match(/<meta name="description"/g) ?? []).length !== 1) lfail(`${p.url}: description tag count`);
    if ((h.match(/<link rel="canonical"/g) ?? []).length !== 1) lfail(`${p.url}: canonical tag count`);
    const robots = attr(h, /<meta name="robots" content="([^"]*)"/);
    if (p.noindex && !/noindex/.test(robots ?? '')) lfail(`${p.url}: should be noindex`);
    if (p.noindex && !/follow/.test((robots ?? '').replace('noindex', ''))) lfail(`${p.url}: noindex without follow`);
    if (!p.noindex && /noindex/.test(robots ?? '')) lfail(`${p.url}: indexable page carries noindex`);
    titles.set(title, [...(titles.get(title) ?? []), p.url]);
    descs.set(desc, [...(descs.get(desc) ?? []), p.url]);
    p.title = title;
    p.desc = desc;
    // Length is a matter for the catalog of each language: named for English, counted for the others.
    if (title && title.length > 60) { longTitles++; if (locale === DEFAULT_LOCALE) warn(`${p.url}: title ${title.length} chars`); }
    if (desc && (desc.length > 160 || desc.length < 50)) { oddDescs++; if (locale === DEFAULT_LOCALE) warn(`${p.url}: description ${desc.length} chars`); }

    // Nested pages must not use document-relative URLs (they would resolve under /play/find/ and break).
    for (const m of h.matchAll(/\s(?:src|href)="([^"]*)"/g)) {
      const ref = m[1];
      if (!ref || /^(https?:|mailto:|data:|#|\/)/.test(ref)) continue;
      lfail(`${p.url}: relative URL ${ref}`);
    }
    // Links to lists, comparisons and hubs, on whichever page they sit; and who links to whom.
    for (const m of h.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) {
      const href = unesc(m[1]);
      await checkRefLink(p.url, href);
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      const target = href.split('#')[0].split('?')[0];
      if (target === p.url) continue;
      if (!inbound.has(target)) inbound.set(target, new Set());
      inbound.get(target).add(p.url);
    }
    // A hand-written page: one h1, no script; the app's help page leads to its privacy policy and the site's
    // privacy page to the app's. It has no Open Graph, no JSON-LD and none of the site's chrome; what it says
    // is its author's.
    if (p.kind === 'own') {
      if ((h.match(/<h1[\s>]/g) ?? []).length !== 1) lfail(`${p.url}: expected one h1`);
      if (/<script\b/.test(h)) lfail(`${p.url}: a hand-written page carries a script`);
      if (p.url === APP_HELP && !h.includes(`<a href="${APP_PRIVACY}">`)) lfail(`${p.url}: no link to ${APP_PRIVACY}`);
      if (p.url === PRIVACY && !h.includes(`<a href="${APP_PRIVACY}">`)) lfail(`${p.url}: no link to ${APP_PRIVACY}, the iPhone app's own policy`);
      if (!/<style data-added="languages">/.test(raw)) lfail(`${p.url}: the picker's style element is missing`);
      p.html = h;
      continue;
    }
    // The other builder checks the rest of its own pages.
    if (p.kind === 'reference') {
      if (!h.includes(FOOTER)) otherFooter.push(p.url);
      continue;
    }
    // The HTML site map: static chrome like the country pages. Its links are compared with sitemap.xml below.
    if (p.kind === 'sitemap') {
      if (!h.includes(FOOTER)) lfail(`${p.url}: footer navigation is missing or changed`);
      if ((h.match(/<h1[\s>]/g) ?? []).length !== 1) lfail(`${p.url}: expected one h1`);
      if (h.split(ANALYTICS_TAG).length !== 2) lfail(`${p.url}: expected the analytics loader exactly once`);
      const lds = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
      if (lds.length !== 1) lfail(`${p.url}: ${lds.length} JSON-LD blocks`);
      for (const m of lds) {
        try { const j = JSON.parse(m[1]); ldBlocks++; checkSchema(j['@graph'] ?? [j], `${tag}${p.url}`); checkLanguage(j, locale, `${tag}${p.url}`); } catch (e) { lfail(`${p.url}: JSON-LD does not parse: ${e.message}`); }
      }
      if ((h.match(/<script/g) ?? []).length !== 4 || !FIND_TAG.test(h)) lfail(`${p.url}: its scripts are not JSON-LD, speculation rules, the analytics loader and the search box`);
      checkSpeculation(p);
      p.html = h;
      continue;
    }

    for (const t of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) if (!h.includes(`property="${t}"`)) lfail(`${p.url}: no ${t}`);
    for (const t of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) if (!h.includes(`name="${t}"`)) lfail(`${p.url}: no ${t}`);
    if (shell) {
      if (unesc(attr(h, /<meta property="og:title" content="([^"]*)"/)) !== title) lfail(`${p.url}: og:title differs from title`);
      if (unesc(attr(h, /<meta property="og:description" content="([^"]*)"/)) !== desc) lfail(`${p.url}: og:description differs from description`);
      if (attr(h, /<meta property="og:url" content="([^"]*)"/) !== SITE + p.url) lfail(`${p.url}: og:url`);
    }
    if ((h.match(/<h1[\s>]/g) ?? []).length !== 1) lfail(`${p.url}: expected one h1, found ${(h.match(/<h1[\s>]/g) ?? []).length}`);

    // Share image: the file is there; a page with its own image states its real size and describes it.
    const ogImage = attr(h, /<meta property="og:image" content="([^"]*)"/);
    if (ogImage && !(ogImage.startsWith(`${SITE}/`) && (await exists(fileFor(ogImage))))) lfail(`${p.url}: og:image ${ogImage} has no file`);
    if (ogImage && attr(h, /<meta name="twitter:image" content="([^"]*)"/) !== ogImage) lfail(`${p.url}: twitter:image differs from og:image`);
    if (ogImage?.includes('/assets/og/')) {
      ogOwn++;
      const size = (await exists(fileFor(ogImage))) ? await pngSize(fileFor(ogImage)) : null;
      const w = attr(h, /<meta property="og:image:width" content="([^"]*)"/), hh = attr(h, /<meta property="og:image:height" content="([^"]*)"/);
      if (!size || `${size[0]}x${size[1]}` !== `${w}x${hh}`) lfail(`${p.url}: og:image is ${size?.join('x')}, declared ${w}x${hh}`);
      if (!attr(h, /<meta property="og:image:alt" content="([^"]+)"/)) lfail(`${p.url}: og:image has no alt`);
      if (ogImage !== `${SITE}/assets/og/${p.url.split('/')[2]}.png`) lfail(`${p.url}: og:image ${ogImage} is another page's`);
    }

    // JSON-LD
    const lds = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (!lds.length) lfail(`${p.url}: no JSON-LD`);
    if (shell && lds.length !== 1) lfail(`${p.url}: ${lds.length} JSON-LD blocks`);
    let graph = [];
    for (const m of lds) {
      let j;
      try { j = JSON.parse(m[1]); ldBlocks++; } catch (e) { lfail(`${p.url}: JSON-LD does not parse: ${e.message}`); continue; }
      if (j['@context'] !== 'https://schema.org') lfail(`${p.url}: JSON-LD @context ${j['@context']}`);
      const g = j['@graph'] ?? [j];
      graph = graph.concat(g);
      checkSchema(g, `${tag}${p.url}`);
      checkLanguage(g, locale, `${tag}${p.url}`);
      for (const bc of g.filter((x) => x['@type'] === 'BreadcrumbList')) {
        bc.itemListElement.forEach((it, i) => {
          if (it.position !== i + 1) lfail(`${p.url}: breadcrumb position ${it.position}`);
          if (!it.item?.startsWith(SITE)) lfail(`${p.url}: breadcrumb item ${it.item}`);
        });
        for (const it of bc.itemListElement) if (!(await exists(fileFor(it.item)))) lfail(`${p.url}: breadcrumb ${it.item} has no file`);
      }
    }
    const types = graph.map((x) => x['@type']);
    const node = (type) => graph.find((x) => x['@type'] === type);
    const crumbPaths = (node('BreadcrumbList')?.itemListElement ?? []).map((it) => it.item.slice(SITE.length));
    if (p.url === '/') {
      const game = node('VideoGame');
      if (!types.includes('WebSite') || !game) lfail(`/: JSON-LD types ${types}`);
      if (graph.some((x) => x.potentialAction)) lfail('/: potentialAction without a search URL');
      for (const k of ['name', 'description', 'url', 'genre', 'gamePlatform', 'applicationCategory', 'operatingSystem', 'isAccessibleForFree', 'inLanguage', 'author', 'publisher', 'image']) if (game?.[k] == null) lfail(`/: VideoGame has no ${k}`);
      if (game && (game.author?.name !== 'Aimantas' || game.publisher?.name !== 'Aimantas')) lfail('/: VideoGame author/publisher is not Aimantas');
    } else if (shell) {
      const wp = node(p.url === '/atlas/' ? 'CollectionPage' : 'WebPage');
      if (!wp || !types.includes('BreadcrumbList')) lfail(`${p.url}: JSON-LD types ${types}`);
      if (wp && wp.isPartOf?.['@type'] !== 'WebSite') lfail(`${p.url}: WebPage is not isPartOf the WebSite`);
      if (wp && wp.url !== SITE + p.url) lfail(`${p.url}: WebPage url ${wp.url}`);
      if (crumbPaths.at(-1) !== p.url || crumbPaths[0] !== '/') lfail(`${p.url}: breadcrumb does not run from / to the page`);
    }
    if (p.kind === 'route' && p.url !== '/') {
      const r = p.route;
      // Breadcrumbs follow the families: flag and capital games under their chooser, region quizzes under their mode.
      if (!same(crumbPaths, chainOf(r.path))) lfail(`${p.url}: breadcrumb ${crumbPaths.join(' > ')}, expected ${chainOf(r.path).join(' > ')}`);
      const quiz = node('Quiz');
      if (r.mode) {
        if (!quiz) lfail(`${p.url}: play route without a Quiz node`);
        else {
          for (const k of ['name', 'description', 'url', 'about', 'educationalUse', 'isAccessibleForFree', 'inLanguage']) if (quiz[k] == null) lfail(`${p.url}: Quiz has no ${k}`);
          if (quiz.isAccessibleForFree !== true || quiz.inLanguage !== locale || quiz.url !== SITE + p.url) lfail(`${p.url}: Quiz free/language/url`);
          if ((quiz.spatialCoverage?.name ?? null) !== (r.region ? L.regionName(r.region) : null)) lfail(`${p.url}: Quiz spatialCoverage ${quiz.spatialCoverage?.name}, route region ${r.region}`);
          if (node('WebPage')?.mainEntity?.['@id'] !== quiz['@id']) lfail(`${p.url}: WebPage mainEntity is not the Quiz`);
        }
      } else if (quiz) lfail(`${p.url}: Quiz node on a route that is not a play mode`);
      const lessonRefs = (list) => (list ?? []).map((x) => `${x['@id']}|${x.url}|${x.position}|${x.name}`);
      const lessonWant = (list) => list.map((l) => `${SITE}${l.path}#lesson|${SITE}${l.path}|${l.number}|${l.name}`);
      if (r.path === '/learn/') {
        const c = node('Course');
        if (!c) lfail('/learn/: no Course node');
        else {
          if (c.provider?.name !== 'Aimantas') lfail('/learn/: Course provider is not Aimantas');
          for (const k of ['name', 'description', 'url']) if (!c[k]) lfail(`/learn/: Course has no ${k}`);
          if (!same(lessonRefs(c.hasPart), lessonWant(course.lessons))) lfail('/learn/: Course hasPart does not match buildCourse()');
          if (!same((c.syllabusSections ?? []).map((x) => x.url), LEARN_REGIONS.map((x) => SITE + x.path))) lfail('/learn/: Course syllabusSections are not the region pages');
        }
      } else if (r.view === 'learn' && r.region) {
        const s = node('Syllabus');
        if (!s || s.isPartOf?.['@type'] !== 'Course' || s.isPartOf?.['@id'] !== `${SITE}/learn/#course`) lfail(`${p.url}: no Syllabus that is part of the course`);
        else if (!same(lessonRefs(s.hasPart), lessonWant(course.byRegion(r.region)))) lfail(`${p.url}: Syllabus hasPart does not match the region's lessons`);
      }
    }
    if (p.kind === 'lesson') {
      const l = p.lesson, lr = node('LearningResource');
      if (!same(crumbPaths, ['/', '/learn/', `/learn/${slug(l.region)}/`, l.path])) lfail(`${p.url}: breadcrumb ${crumbPaths.join(' > ')}`);
      if (!lr) lfail(`${p.url}: no LearningResource node`);
      else {
        if (lr.isPartOf?.['@type'] !== 'Course' || lr.isPartOf?.['@id'] !== `${SITE}/learn/#course`) lfail(`${p.url}: LearningResource is not isPartOf the course`);
        if (lr.position !== l.number || lr.name !== l.name || lr.url !== SITE + l.path) lfail(`${p.url}: LearningResource name/position/url`);
        if (!same((lr.about ?? []).map((x) => x['@id']), l.iso3.map((iso) => `${SITE}${countryPath(byIso.get(iso))}#country`))) lfail(`${p.url}: LearningResource about does not list the lesson's countries`);
        if (lr.spatialCoverage?.name !== L.regionName(l.region) || lr.isAccessibleForFree !== true || lr.inLanguage !== locale) lfail(`${p.url}: LearningResource region/free/language`);
      }
      for (const iso of l.iso3) if (!desc?.includes(byIso.get(iso).name)) lfail(`${p.url}: description does not name ${byIso.get(iso).name}`);
    }
    if (p.kind === 'atlas') {
      // Named by its heading ("Where is Cuba?") and about the country of its country page: a reference to that
      // page's Country node and nothing more.
      const wp = node('WebPage'), want = `${SITE}${countryPath(p.country)}#country`;
      if (wp?.name !== T.atlasH1({ c: countryRef(p.country) })) lfail(`${p.url}: WebPage name "${wp?.name}" is not the page's heading`);
      if (wp?.about?.['@id'] !== want || Object.keys(wp.about).length !== 1) lfail(`${p.url}: WebPage about is ${JSON.stringify(wp?.about)}, expected {"@id":"${want}"}`);
    }

    const importmap = h.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1];
    if (importmap) {
      try {
        for (const [k, v] of Object.entries(JSON.parse(importmap).imports ?? {})) if (!/^(\/|https?:)/.test(v)) lfail(`${p.url}: importmap "${k}" is relative (${v})`);
      } catch (e) { lfail(`${p.url}: importmap does not parse`); }
    }
    checkSpeculation(p);
    if (h.split(ANALYTICS_TAG).length !== 2) lfail(`${p.url}: the analytics tag is missing or repeated`);

    // ---------- Encyclopedia pages ----------
    if (p.kind === 'encyclopedia') {
      if (!h.includes(FOOTER)) lfail(`${p.url}: footer navigation is missing or changed`);
      const hrefs = new Set([...h.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map((m) => unesc(m[1])));
      for (const l of hrefs) if (l.startsWith('/') && !refSection(l) && !(await exists(fileFor(l)))) lfail(`${p.url}: link ${l} has no file`);
      const region = p.country?.region ?? p.region;
      if (region) {
        for (const m of ['find', 'flagquiz', 'capitals']) if (!hrefs.has(`${modePath(m)}${slug(region)}/`)) lfail(`${p.url}: no link to ${modePath(m)}${slug(region)}/`);
      }
      // The way down and up: the index links every region, subregion and country; a region its subregions and
      // countries; a subregion its countries, its region and the lessons that teach them; a country both.
      const inside = p.subregion ? sov.filter((c) => c.subregion === p.subregion.key) : p.region ? sov.filter((c) => c.region === p.region) : p.country ? [] : sov;
      const steps = [
        ...inside.map(countryPath),
        ...(p.country ? [subregionPath(p.country.subregion), `/countries/${slug(p.country.region)}/`, '/countries/'] : []),
        ...(p.region ? [...subregionsOf(p.region).map((s) => s.path), '/countries/'] : []),
        ...(p.subregion ? [`/countries/${slug(p.subregion.region)}/`, '/countries/', `/play/find/${slug(p.subregion.region)}/`, ...inside.map((c) => lessonOf.get(c.iso3).path)] : []),
        ...(p.url === '/countries/' ? [...REGIONS.map((r) => `/countries/${slug(r)}/`), ...SUBREGIONS.map((s) => s.path)] : []),
      ];
      for (const x of new Set(steps)) if (!hrefs.has(x)) lfail(`${p.url}: no link to ${x}`);
      if (p.region) {
        for (const l of course.byRegion(p.region)) if (!hrefs.has(l.path)) lfail(`${p.url}: no link to lesson ${l.path}`);
        for (const l of LISTS) if (!hrefs.has(listPath(l.slug))) lfail(`${p.url}: no link to ${listPath(l.slug)}`);
        for (const x of HUB_INDEXES) if (!hrefs.has(x)) lfail(`${p.url}: no link to ${x}`);
        if (!hrefs.has(`/learn/${slug(p.region)}/`)) lfail(`${p.url}: no link to /learn/${slug(p.region)}/`);
      }
      if (p.country) {
        const c = p.country;
        // Questions: five to seven, and the JSON-LD says exactly what the page prints.
        const { visible, ld } = faqOf(h);
        faqPages++;
        faqQuestions += visible.length;
        if (visible.length < 5 || visible.length > 7) lfail(`${p.url}: ${visible.length} questions, expected 5 to 7`);
        if (!ld) lfail(`${p.url}: no FAQPage JSON-LD`);
        else if (!same(visible.map((x) => x.join('\u0000')), ld.map((x) => x.join('\u0000')))) lfail(`${p.url}: FAQPage JSON-LD differs from the visible Questions section`);
        for (const [q, a] of visible) if (!/[?？]\s*$/.test(q) || !a || /undefined|null|NaN/.test(q + a)) lfail(`${p.url}: question "${q}" or its answer is malformed`);
        if (c.capital && !visible.some(([, a]) => a.includes(c.capital))) lfail(`${p.url}: no answer names the capital`);
        // The population answer is the catalog's sentence for the figure, its year and its rank in the data.
        if (c.population != null && c.populationYear) {
          const r = encDoc.countries[c.iso3].ranks.population ?? null;
          const wantAnswer = T.faqPopulationA({
            c: countryRef(c), population: c.population, year: c.populationYear, rank: r ? r.world : null, of: r ? r.worldOf : null,
            fromBottom: r ? fromBottom(sov, freshPop, c.population) : null, stale: !r && c.populationYear < MIN_RANK_YEAR, minYear: MIN_RANK_YEAR,
          });
          const got = visible.find(([q]) => q === T.faqPopulationQ({ c: countryRef(c) }))?.[1];
          if (got !== wantAnswer || !wantAnswer.includes(String(c.populationYear))) lfail(`${p.url}: population answer without year and source`);
        }
        // One comparison per sovereign land neighbour, the lesson that teaches it, the lists it says it is on.
        const nbs = c.borders.map((iso) => byIso.get(iso)).filter((o) => o?.sovereign);
        const compareLinks = [...hrefs].filter((l) => l.startsWith('/compare/') && l !== COMPARE_INDEX).sort();
        if (!same(compareLinks, nbs.map((o) => comparePath(c, o)).sort())) lfail(`${p.url}: comparison links ${compareLinks.length}, expected one per land neighbour (${nbs.length})`);
        if (!hrefs.has(lessonOf.get(c.iso3).path)) lfail(`${p.url}: no link to its lesson ${lessonOf.get(c.iso3).path}`);
        const more = h.match(/<section class="section measure" id="more">([\s\S]*?)<\/section>/)?.[1] ?? '';
        if (!/<a href="\/lists\//.test(more)) lfail(`${p.url}: "See it in the lists" has no list`);
        // Every list a country page links to, wherever on the page, must link back to it.
        for (const l of hrefs) if (l.startsWith('/lists/') && l !== LISTS_INDEX) listBack.set(l, [...(listBack.get(l) ?? []), p.url]);
        // The hubs: each of its languages, currencies and organisations, and no organisation it is not in.
        const e = encDoc.countries[c.iso3], fc = factsDoc.countries[c.iso3];
        for (const name of c.languages) { hubLinksChecked++; if (!hrefs.has(languagePath(name))) lfail(`${p.url}: no link to its language ${languagePath(name)}`); }
        for (const x of e.currencies) { hubLinksChecked++; if (!hrefs.has(currencyPath(x.name))) lfail(`${p.url}: no link to its currency ${currencyPath(x.name)}`); }
        for (const o of ORGANISATIONS) {
          hubLinksChecked++;
          if (fc.organisations.includes(o.id) !== hrefs.has(o.path)) lfail(`${p.url}: ${fc.organisations.includes(o.id) ? 'no link to' : 'links to'} ${o.path}, and it ${fc.organisations.includes(o.id) ? 'is' : 'is not'} a member`);
        }
        // Facts and figures: every ranked fact prints the rank the data holds, as a link to the list that ranks it.
        const factsSec = h.match(/<section class="section measure" id="facts">([\s\S]*?)<\/section>/)?.[1];
        if (!factsSec) lfail(`${p.url}: no Facts and figures section`);
        else {
          for (const f of FIELDS.filter((x) => x.rank && factsDoc.fields[x.id])) {
            const r = fc.ranks[f.id], list = listOfFact.get(f.id);
            const wantRank = r && list ? `<a href="${listPath(list.slug)}">${T.rankHtml({ rank: r.world, of: r.worldOf })}</a>` : null;
            factRanksChecked++;
            if (wantRank && !factsSec.includes(wantRank)) lfail(`${p.url}: ${f.id} is ranked ${r.world} of ${r.worldOf} in data/facts.json, but the page does not link that rank to ${listPath(list.slug)}`);
            if (!wantRank && list && factsSec.includes(`href="${listPath(list.slug)}"`)) lfail(`${p.url}: links a rank to ${listPath(list.slug)} without a rank in data/facts.json`);
          }
        }
      }
    }

    // ---------- Crawlable shell block (routes, lessons, atlas) ----------
    if (shell) {
      const block = h.match(/<main\b[^>]*\bid="panel"[^>]*>\s*<section class="seo-shell">([\s\S]*?)<\/section>/)?.[1];
      if (!block) { lfail(`${p.url}: no seo-shell block at the start of <main id="panel">`); continue; }
      if (/\sstyle=/.test(block)) lfail(`${p.url}: inline style in the shell block`);
      if (/<script/.test(block)) lfail(`${p.url}: script in the shell block`);
      const h1 = unesc(block.match(/<h1>([^<]*)<\/h1>/)?.[1]);
      const intro = unesc(block.match(/<p>([^<]*)<\/p>/)?.[1]);
      if (p.route && h1 !== p.route.h1) lfail(`${p.url}: shell h1 "${h1}", expected "${p.route.h1}"`);
      if (p.route && intro !== p.route.intro) lfail(`${p.url}: shell intro differs from the route`);
      if (!h1 || !intro) lfail(`${p.url}: shell has no h1 or intro`);
      if (!/<nav class="seo-shell__links" aria-label="[^"]+"><ul>(<li><a href="[^"]+">[^<]+<\/a><\/li>)+<\/ul><\/nav>/.test(block)) lfail(`${p.url}: shell links are not a <nav><ul> list`);
      const links = [...block.matchAll(/<a href="([^"]+)"/g)].map((m) => unesc(m[1]));
      if (links.includes(p.url)) lfail(`${p.url}: shell links to itself`);
      for (const l of links) {
        shellLinks++;
        if (refSection(l)) continue; // checked above, with or without the files
        if (!(await exists(fileFor(l)))) lfail(`${p.url}: shell link ${l} has no file`);
      }
      // The list of what the page covers: <li> items of the seo-shell__list.
      const list = block.match(/<[ou]l class="seo-shell__list[^"]*"[^>]*>([\s\S]*?)<\/[ou]l>/)?.[1] ?? '';
      const items = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
      const itemLinks = items.map((it) => it.match(/<a href="([^"]+)"/)?.[1]);
      const lazyFlag = (it, c, w, hgt) => it.includes(`<img src="/${c.flag}" alt="`) && it.includes(` width="${w}" height="${hgt}" loading="lazy">`) && !/alt=""/.test(it);
      // The pre-rendered shell speaks the language of its folder: the words around the title block too.
      if (locale !== DEFAULT_LOCALE && !h.includes(`>${esc(L.t('nav.learn'))}</a>`)) lfail(`${p.url}: the shell's own text (data-i18n) is not pre-rendered in ${locale}`);
      // The scale bar's static figure is written as the language writes a length ("1 000 km", "1.000 km").
      if (!h.includes(`<span id="scalebar-km">${esc(L.F.unit(1000, 'kilometer'))}</span>`)) lfail(`${p.url}: the scale bar does not read ${L.F.unit(1000, 'kilometer')}`);

      if (p.kind === 'route') {
        const r = p.route;
        if (r.path === '/' && !links.includes('/countries/')) lfail('/: shell does not link to /countries/');
        if (r.path === '/') for (const w of ['/learn/', LISTS_INDEX, ...HUB_INDEXES, ...HUBS.map((x) => x.path)]) if (!links.includes(w)) lfail(`/: shell does not link to ${w}`);
        // A chooser links to each of its games; a mode page to each of its region pages.
        if (r.view === 'chooser') for (const k of CHOOSER_KIDS[r.which] ?? []) if (!links.includes(k)) lfail(`${p.url}: shell does not link to ${k}`);
        for (const k of REGION_QUIZ.filter((x) => parentOf.get(x.path) === r.path)) if (!links.includes(k.path)) lfail(`${p.url}: shell does not link to ${k.path}`);
        if (r.view === 'play' && r.region) {
          const members = sov.filter((c) => c.region === r.region);
          if (!same(itemLinks.slice().sort(), members.map(countryPath).sort())) lfail(`${p.url}: lists ${items.length} countries, the region has ${members.length}`);
          const heading = (r.mode === 'capitals' ? T.shellCapitalsOf : r.mode === 'flagquiz' ? T.shellFlagsOf : T.shellCountriesOf)({ n: members.length, place: place(r.region) });
          if (!block.includes(`<h2>${esc(heading)}</h2>`)) lfail(`${p.url}: list heading does not give the count ${members.length}`);
          const bySlug = new Map(members.map((c) => [countryPath(c), c]));
          items.forEach((it, i) => {
            const c = bySlug.get(itemLinks[i]);
            if (!c) return;
            if (r.mode === 'capitals' && !textOf(it).startsWith(`${c.capital}, ${c.name}`)) lfail(`${p.url}: item for ${c.name} is not "Capital, Country"`);
            if (r.mode === 'flagquiz' && !lazyFlag(it, c, 24, 18)) lfail(`${p.url}: no sized, lazy-loaded flag beside ${c.name}`);
            if (!textOf(it).includes(c.name)) lfail(`${p.url}: item does not name ${c.name}`);
          });
          for (const w of [parentOf.get(r.path), `/learn/${slug(r.region)}/`, `/countries/${slug(r.region)}/`]) if (!links.includes(w)) lfail(`${p.url}: shell does not link to ${w}`);
        }
        if (r.path === '/learn/' || (r.view === 'learn' && r.region)) {
          const lessons = r.region ? course.byRegion(r.region) : course.lessons;
          const lessonItems = [...block.matchAll(/<li><a href="(\/learn\/[^"]+)">([^<]*)<\/a>([^<]*)<\/li>/g)].filter((m) => unesc(m[3]).startsWith(L.F.colon)).map((m) => `${m[1]}|${unesc(m[2])}|${unesc(m[3]).slice(L.F.colon.length)}`);
          const wantItems = lessons.map((l) => `${l.path}|${l.name}|`);
          if (lessonItems.length !== lessons.length || !lessonItems.every((x, i) => x.startsWith(wantItems[i]))) lfail(`${p.url}: lesson outline does not match buildCourse() (${lessonItems.length} of ${lessons.length})`);
          lessons.forEach((l, i) => { for (const iso of l.iso3) if (!lessonItems[i]?.includes(byIso.get(iso).name)) lfail(`${p.url}: lesson ${l.slug} does not name ${byIso.get(iso).name}`); });
          if (r.region && !links.includes('/learn/')) lfail(`${p.url}: shell does not link to /learn/`);
          if (!r.region) for (const x of LEARN_REGIONS) if (!links.includes(x.path)) lfail(`/learn/: shell does not link to ${x.path}`);
        }
      }
      if (p.kind === 'lesson') {
        const l = p.lesson;
        const members = l.iso3.map((iso) => byIso.get(iso));
        if (h1 !== l.name) lfail(`${p.url}: shell h1 "${h1}", expected "${l.name}"`);
        const wantIntro = T.lessonIntro({ number: l.number, total: course.total, countries: members.map(countryRef), group: l.group, groupEn: p.lessonEn.group, place: place(l.region) });
        if (intro !== wantIntro) lfail(`${p.url}: intro does not say which lesson it is`);
        if (!same(itemLinks, members.map(countryPath))) lfail(`${p.url}: countries listed do not match the lesson, in order`);
        items.forEach((it, i) => {
          const c = members[i];
          if (!c) return;
          if (!lazyFlag(it, c, 32, 24)) lfail(`${p.url}: no sized, lazy-loaded flag for ${c.name}`);
          if (c.capital && !it.includes(T.lessonCapital({ c: countryRef(c) }))) lfail(`${p.url}: no capital for ${c.name}`);
        });
        const prev = course.lessons[l.number - 2], next = course.lessons[l.number];
        for (const w of [prev?.path, next?.path, `/learn/${slug(l.region)}/`, '/learn/'].filter(Boolean)) if (!links.includes(w)) lfail(`${p.url}: shell does not link to ${w}`);
      }
      if (p.kind === 'atlas') {
        const c = p.country, e = encDoc.countries[c.iso3];
        for (const w of [countryPath(c), `/play/find/${slug(c.region)}/`, lessonOf.get(c.iso3).path, '/atlas/']) if (!links.includes(w)) lfail(`${p.url}: shell does not link to ${w}`);
        // The atlas view is not a second country page: its own h1, its own introduction, what the view is
        // for, where the country sits and the countries around it, each a link to that country's atlas view.
        if (h1 !== T.atlasH1({ c: countryRef(c) })) lfail(`${p.url}: h1 "${h1}" is not the atlas heading`);
        if (h1 === c.name) lfail(`${p.url}: the h1 is the country page's`);
        // Its title is the longest version the catalog offers that fits 60 characters (the shortest when none
        // does), its description the same within 160: the question the view answers leads both.
        const wantTitle = fit(60, tiers(T.atlasTitle, { c: countryRef(c) })), wantDesc = fit(160, tiers(T.atlasDesc, { c: countryRef(c) }));
        if (p.title !== wantTitle) lfail(`${p.url}: title "${p.title}", expected "${wantTitle}"`);
        if (p.desc !== wantDesc) lfail(`${p.url}: description is not the catalog's for this length`);
        if (wantTitle.length > 60) atlasLongTitles++;
        if (!block.includes(`<p>${esc(byPath.get('/atlas/').intro)}</p>`)) lfail(`${p.url}: the block does not say what the atlas view shows`);
        if (!block.includes(`<h2>${esc(T.whereHeading)}</h2>`) || !block.includes(`<li>${esc(T.labelRegion)}${esc(F.colon)}`)) lfail(`${p.url}: no "${T.whereHeading}" list with the region`);
        if (c.capital && c.capitalLatLng && !block.includes(`<li>${esc(T.labelCapital)}${esc(F.colon)}${esc(c.capital)}, ${T.figLatLng(c.capitalLatLng, 2)}</li>`)) lfail(`${p.url}: the capital is not placed (${c.capital})`);
        const land = e.neighbours.filter((n) => n.sovereign && byIso.get(n.iso3)?.sovereign);
        const around = land.length ? land : c.borders.length ? [] : (e.nearestCapitals ?? []).filter((n) => byIso.get(n.iso3)?.sovereign);
        const aroundLinks = links.filter((l) => /^\/atlas\/[a-z0-9-]+\/$/.test(l));
        if (!same(aroundLinks, around.map((n) => `/atlas/${byIso.get(n.iso3).slug}/`))) lfail(`${p.url}: links the atlas view of ${aroundLinks.length} countries around it, the data has ${around.length}`);
        if (around.length && !block.includes(`<h2>${esc(T.neighboursHeading)}</h2>`)) lfail(`${p.url}: no "${T.neighboursHeading}" heading`);
        atlasAround += around.length;
        // And the country page sends its reader here: the two pages point at each other.
        const countryHtml = (await exists(fileFor(countryPath(c)))) ? await readFile(fileFor(countryPath(c)), 'utf8') : '';
        if (!countryHtml.includes(`href="${at(p.url)}"`)) lfail(`${countryPath(c)}: no link to its atlas view ${p.url}`);
      }
      // The atlas itself links the atlas view of every country.
      // It lists the page of every country under its region and subregion, too.
      if (p.kind === 'route' && p.route.path === '/atlas/') {
        const want = sov.map((c) => `/atlas/${c.slug}/`);
        const views = links.filter((l) => /^\/atlas\/[a-z0-9-]+\/$/.test(l));
        if (!same(views, want)) lfail(`${p.url}: lists the atlas view of ${views.length} countries, expected all ${want.length} in the language's order`);
        for (const g of REGIONS) {
          const at = block.indexOf(`<h3><a href="/countries/${slug(g)}/">${esc(L.regionName(g))}</a></h3>`);
          if (at < 0) { lfail(`${p.url}: no heading for the region ${g}`); continue; }
          const rows = [...(block.slice(at).match(/<ul class="[^"]*seo-shell__list--parts">([\s\S]*?)<\/ul>/)?.[1] ?? '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => [...m[1].matchAll(/<a href="([^"]+)">/g)].map((x) => x[1]).join(' '));
          const wantRows = subregionsOf(g).map((s) => [s.path, ...sov.filter((c) => c.subregion === s.key).map(countryPath)].join(' '));
          if (!same(rows, wantRows)) lfail(`${p.url}: the countries of ${g} are not listed by subregion`);
        }
        const items = node('ItemList')?.itemListElement ?? [];
        if (!same(items.map((x) => x.url), want.map((u) => SITE + u))) lfail(`${p.url}: the ItemList names ${items.length} countries, expected the ${want.length} the page lists`);
      }
    }
  }
  if (otherFooter.length) lwarn(`${otherFooter.length} reference pages do not carry the encyclopedia's footer navigation (first: ${otherFooter[0]})`);
  const dupT = [...titles].filter(([, u]) => u.length > 1);
  const dupD = [...descs].filter(([, u]) => u.length > 1);
  for (const [t, u] of dupT) lfail(`duplicate title "${t}": ${u.join(', ')}`);
  for (const [, u] of dupD) lfail(`duplicate description on ${u.join(', ')}`);
  for (const k of Object.keys(want)) if (kindCount[k] !== want[k]) lfail(`${kindCount[k]} ${k} pages, expected ${want[k]}`);
  // Kept out of search: the two pages of a player's own progress and nothing else. Read from the files, not
  // from what was expected: no page of the language may carry a robots tag but these.
  const robotsTagged = pages.filter((p) => /<meta name="robots" content="[^"]*noindex/.test(p.raw)).map((p) => p.url);
  if (!same(robotsTagged.slice().sort(), NOINDEX.slice().sort())) lfail(`pages with a noindex robots tag: ${robotsTagged.join(', ') || 'none'}; expected exactly ${NOINDEX.join(' and ')}`);
  // Every other page carries the tag build.py adds, exactly once.
  for (const p of pages) if (!NOINDEX.includes(p.url) && ((p.raw.match(/<meta name="robots"/g) || []).length !== 1 || attr(p.raw, /<meta name="robots" content="([^"]*)"/) !== 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1')) lfail(`${p.url}: robots tag is not "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"`);
  for (const p of pages) if (NOINDEX.includes(p.url) && attr(p.raw, /<meta name="robots" content="([^"]*)"/) !== 'noindex,follow') lfail(`${p.url}: robots is not noindex,follow`);

  // A country page that says "see it in this list" must be on that list: the list page links back to it.
  let backChecked = 0;
  if (HAS_LISTS) {
    for (const [list, from] of listBack) {
      if (!(await exists(fileFor(list)))) continue; // already reported
      const listHtml = await readFile(fileFor(list), 'utf8');
      for (const u of from) {
        backChecked++;
        if (!listHtml.includes(`href="${at(u)}"`)) lfail(`${u} says it is on ${list}, but that list does not link to it`);
      }
    }
  }
  // No orphans: every page is linked from at least one other page besides the site map. A language or
  // currency page with one country is reached from that country's page and from its index.
  let orphansChecked = 0;
  for (const p of pages) {
    // (The app's help page is the address the App Store gives; on the site only the site map leads to it.)
    if (p.url === '/' || p.kind === 'sitemap' || p.url === APP_HELP) continue;
    orphansChecked++;
    const from = [...(inbound.get(p.url) ?? [])].filter((u) => u !== SITE_MAP);
    if (!from.length) lfail(`${p.url}: orphan page, linked from no page other than the site map`);
  }
  const s = { locale, pages, kindCount, want, titles: titles.size, descs: descs.size, ldBlocks, shellLinks, faqPages, faqQuestions, ogOwn, speculationChecked, hubLinksChecked, factRanksChecked, atlasLongTitles, orphansChecked, refLinks, backChecked, longTitles, oddDescs, pickers, hreflangSets, unprefixed, atlasAround, noindexPages: robotsTagged.length, single: pages.filter((p) => SINGLE.has(p.url)).length, own: L.own.size, course, routes };
  stats.push(s);
  return s;
}

for (const locale of LOCALES) await verifyLocale(locale);
const EN = stats.find((s) => s.locale === DEFAULT_LOCALE);

// ---------- hreflang across the versions: identical and reciprocal ----------
// Each indexable page names one alternate per language and x-default; each language's target must be an
// indexable page that names the same set. (That every set is the expected one was checked per page; this reads what the targets say.)
let reciprocal = 0;
for (const [url, set] of alternatesOf) {
  if (!set) continue;
  for (const pair of set.split('|')) {
    const [lang, href] = pair.split(' ');
    if (lang === 'x-default') continue;
    reciprocal++;
    if (!alternatesOf.has(href)) fail(`${url}: hreflang ${lang} points at ${href}, which is not a page of this site`);
    else if (alternatesOf.get(href) === '') fail(`${url}: hreflang ${lang} points at ${href}, a noindex page`);
    else if (alternatesOf.get(href) !== set) fail(`${url}: hreflang ${lang} points at ${href}, which carries a different set`);
  }
}

// ---------- No query-string region links anywhere ----------
const allFiles = await walk(OUT);
const emitted = allFiles.filter((f) => /\.(html|txt|xml|webmanifest)$/.test(f) && !/^(src|vendor|assets|data)$/.test(path.relative(OUT, f).split(path.sep)[0]));
let regionQueries = 0;
for (const f of emitted) {
  const t = await readFile(f, 'utf8');
  if (/[?&](?:amp;)?region=|%3Fregion%3D/i.test(t)) { regionQueries++; fail(`${path.relative(OUT, f)}: a "?region=" link (region pages are paths: /play/find/europe/)`); }
}

// ---------- Static-page navigation: view transitions; the picker's styles ----------
const cssFile = path.join(OUT, 'assets/encyclopedia.css');
const css = (await exists(cssFile)) ? await readFile(cssFile, 'utf8') : '';
if (!css) fail('no assets/encyclopedia.css');
else {
  if (!/@view-transition\s*\{\s*navigation:\s*auto;?\s*\}/.test(css)) fail('encyclopedia.css: no @view-transition { navigation: auto }');
  if (!/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*@view-transition\s*\{\s*navigation:\s*none;?\s*\}/.test(css)) fail('encyclopedia.css: view transitions are not switched off for prefers-reduced-motion');
  for (const sel of ['.lang__button', '.lang__list', ".lang__list a[aria-current='true']"]) if (!css.includes(sel)) fail(`encyclopedia.css: no rule for the language picker (${sel})`);
}

// ---------- Sitemaps: an index at /sitemap.xml and one file per language ----------
const fileOf = (url) => { const p = url.slice(SITE.length); return p.endsWith('/') ? path.join(OUT, p, 'index.html') : path.join(OUT, p); };
const maps = await readSitemaps(OUT, SITE);
for (const m of maps.problems) fail(`sitemap: ${m}`);
// The index names one file per language, in the order of the languages, and nothing else.
const wantFiles = LOCALES.map((l) => SITE + sitemapPath(l));
const gotFiles = (maps.index?.entries ?? []).map((e) => e.loc);
if (!same(gotFiles, wantFiles)) fail(`sitemap: ${SITEMAP_INDEX} lists ${gotFiles.map((f) => f.slice(SITE.length)).join(', ') || 'nothing'}, expected ${wantFiles.map((f) => f.slice(SITE.length)).join(', ')}`);
for (const f of await readdir(OUT)) if (/^sitemap.*\.xml$/.test(f) && f !== SITEMAP_INDEX.slice(1) && !wantFiles.includes(`${SITE}/${f}`)) fail(`sitemap: ${f} is in the folder but not in the index`);
const urls = maps.urls;
const locs = urls.map((u) => u.loc);
const locSet = new Set(locs);
if (locSet.size !== locs.length) fail('sitemap: a URL is listed twice');
const pageOf = new Map(); // absolute URL -> { page, locale }
for (const s of stats) for (const p of s.pages) pageOf.set(SITE + localePath(s.locale, p.url), { p, locale: s.locale });
const refPriority = (u) => (u.startsWith('/lists/') ? '0.7' : HUB_INDEXES.includes(u) ? '0.6' : u === COMPARE_INDEX || !u.startsWith('/compare/') ? '0.5' : '0.4');
const wantPriority = (p) => (p.kind === 'lesson' || p.subregion ? '0.6' : p.kind === 'reference' ? refPriority(p.url) : p.kind === 'atlas' || p.kind === 'own' ? '0.5' : null);
const perLocale = Object.fromEntries(LOCALES.map((l) => [l, 0]));
const SITE_FILES = new Set([SITE + ENTITY_MAP_HTML]);
let siteFiles = 0;
for (const u of urls) {
  if (!u.loc?.startsWith(`${SITE}/`)) { fail(`sitemap: off-site loc ${u.loc}`); continue; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(u.lastmod ?? '')) fail(`sitemap: ${u.loc} lastmod ${u.lastmod}`);
  if (!(await exists(fileOf(u.loc)))) { fail(`sitemap: ${u.loc} has no file`); continue; }
  // A file of the whole site, not a page of one language (the EntityMap page, written and checked by
  // tools/entitymap): listed once, in the English file, without alternates, and outside the count each
  // language must match.
  if (SITE_FILES.has(u.loc)) {
    siteFiles++;
    if (u.file !== sitemapPath(DEFAULT_LOCALE)) fail(`sitemap: ${u.loc} is in ${u.file}, expected ${sitemapPath(DEFAULT_LOCALE)}`);
    if (u.alternates) fail(`sitemap: ${u.loc} is one file for every language but lists alternates`);
    if (/<meta name="robots" content="[^"]*noindex/.test(await readFile(fileOf(u.loc), 'utf8'))) fail(`sitemap: noindex page ${u.loc}`);
    continue;
  }
  const hit = pageOf.get(u.loc);
  if (!hit) { fail(`sitemap: ${u.loc} is not a known page`); continue; }
  const { p, locale } = hit;
  if (u.file !== sitemapPath(locale)) fail(`sitemap: ${u.loc} is in ${u.file}, the file of another language`);
  perLocale[locale]++;
  if (p.noindex || /<meta name="robots" content="[^"]*noindex/.test(p.raw)) fail(`sitemap: noindex page ${u.loc}`);
  if (SITE + localePath(locale, p.canonical) !== u.loc) fail(`sitemap: ${u.loc} canonicalises to ${SITE + localePath(locale, p.canonical)}`);
  if (wantPriority(p) && u.priority !== wantPriority(p)) fail(`sitemap: ${u.loc} priority ${u.priority}, expected ${wantPriority(p)}`);
  for (const img of u.images) if (!img.startsWith(SITE) || !(await exists(fileOf(img)))) fail(`sitemap: image ${img} has no file`);
  // The alternates in the sitemap are the page's own hreflang set.
  if (u.alternates !== alternatesOf.get(u.loc)) fail(`sitemap: ${u.loc} lists other alternates than the page's hreflang links`);
}
// The union of the files is every indexable page of every language, and only those.
for (const s of stats) for (const p of s.pages) if (!p.noindex && !locSet.has(SITE + localePath(s.locale, p.url))) fail(`sitemap misses ${localePath(s.locale, p.url)}`);
if (new Set(Object.values(perLocale)).size !== 1) fail(`sitemap: the languages do not have the same number of URLs (${LOCALES.map((l) => `${l} ${perLocale[l]}`).join(', ')})`);
if (siteFiles !== SITE_FILES.size) fail(`sitemap: ${siteFiles} of ${SITE_FILES.size} files of the whole site are listed (${[...SITE_FILES].join(', ')})`);

// ---------- lastmod: the day a page last changed, not the day of the build ----------
// tools/seo/lastmod.json is the record of the build that is live: every sitemap page's hash and lastmod. A page
// whose hash is the recorded one keeps the recorded date. The pages that changed, and the new ones, all carry
// one date, the day of this build, and never an earlier one than the record had. In the index each file
// carries the newest date among its pages. (tools/seo/lastmod.mjs says what the hash leaves out.)
const stamped = await readStamps(OUT);
const movedDates = new Set();
for (const r of stamped.rows) {
  if (!r.hash) continue; // a URL without a file is reported above
  if (r.state === 'kept') {
    if (r.lastmod !== r.was.lastmod) fail(`sitemap: ${r.path} has not changed since the record but its lastmod is ${r.lastmod}, recorded ${r.was.lastmod}`);
  } else {
    movedDates.add(r.lastmod);
    if (r.was && r.lastmod < r.was.lastmod) fail(`sitemap: ${r.path} changed but its lastmod ${r.lastmod} is earlier than the recorded ${r.was.lastmod}`);
  }
}
if (movedDates.size > 1) fail(`sitemap: the pages that changed or are new carry ${movedDates.size} dates (${[...movedDates].sort().join(', ')}); they are of one build and carry its day`);
const buildDay = [...movedDates][0] ?? null;
if (buildDay) for (const r of stamped.rows) if (r.state === 'kept' && r.lastmod > buildDay) fail(`sitemap: ${r.path} keeps ${r.lastmod}, later than the day the changed pages carry (${buildDay})`);
for (const f of maps.files) {
  const newest = f.urls.map((u) => u.lastmod).sort().pop();
  const inIndex = maps.index.entries.find((e) => e.loc === f.loc)?.lastmod;
  if (inIndex !== newest) fail(`sitemap: the index dates ${f.path} ${inIndex}, its newest page is of ${newest}`);
}
if (!Object.keys(stamped.record.pages).length) warn('tools/seo/lastmod.json holds no page: every sitemap URL is dated by this build. Record the live build with node tools/seo/lastmod.mjs record <dist>');
// The hash leaves the hreflang links, the picker and the "?v=" of a stylesheet out. Nothing else on a page may
// change from one build to the next without the page changing: no page prints the service worker's version.
{
  const swVersion = (await exists(path.join(OUT, 'sw.js'))) ? (await readFile(path.join(OUT, 'sw.js'), 'utf8')).match(/const VERSION = '([0-9a-f]+)'/)?.[1] : null;
  if (swVersion) for (const s of stats) for (const p of s.pages) if (p.raw.includes(swVersion)) fail(`${localePath(s.locale, p.url)}: prints the service worker's version (${swVersion}); its hash for lastmod would change with every build`);
}
// The HTML site map of each language links every sitemap URL of that language and nothing outside it
// (sitemap.xml itself aside).
for (const s of stats) {
  const siteMapPage = s.pages.find((p) => p.kind === 'sitemap');
  if (!siteMapPage?.html) continue;
  const main = siteMapPage.html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';
  const hrefs = [...main.matchAll(/<a\b[^>]*\shref="([^"#][^"]*)"/g)].map((m) => m[1]);
  const linked = new Set(hrefs);
  const mine = [...indexable.get(s.locale)].filter((u) => locSet.has(SITE + localePath(s.locale, u)));
  const unlinked = mine.filter((u) => u !== SITE_MAP && !linked.has(u));
  const outside = [...linked].filter((u) => !mine.includes(u) && u !== SITEMAP_INDEX);
  if (unlinked.length) fail(`${localePath(s.locale, SITE_MAP)}: ${unlinked.length} sitemap URLs are not linked (first: ${unlinked[0]})`);
  if (outside.length) fail(`${localePath(s.locale, SITE_MAP)}: links ${outside.length} pages that are not in ${sitemapPath(s.locale)} (first: ${outside[0]})`);
  if (hrefs.length !== linked.size + 1) fail(`${localePath(s.locale, SITE_MAP)}: ${hrefs.length - linked.size - 1} pages are linked twice`); // "/" sits in the breadcrumb and the list
  // Exact parity with the language's sitemap file: the same pages, one link each.
  const inFile = (maps.files.find((f) => f.path === sitemapPath(s.locale))?.urls ?? []).filter((u) => !SITE_FILES.has(u.loc)).map((u) => splitLocale(u.loc.slice(SITE.length)).path);
  const onPage = new Set([...linked].filter((u) => u !== SITEMAP_INDEX));
  const missing = inFile.filter((u) => u !== SITE_MAP && !onPage.has(u)), extra = [...onPage].filter((u) => !inFile.includes(u));
  if (missing.length || extra.length) fail(`${localePath(s.locale, SITE_MAP)}: not in parity with ${sitemapPath(s.locale)}: ${missing.length} of its URLs are not linked (first: ${missing[0] ?? 'none'}), ${extra.length} links are not in it (first: ${extra[0] ?? 'none'})`);
  for (const u of SINGLE) if (!linked.has(u)) fail(`${localePath(s.locale, SITE_MAP)}: does not link the single-country page ${u}`);
  for (const c of sovEn) if (!linked.has(`/atlas/${slug(c.name)}/`)) fail(`${localePath(s.locale, SITE_MAP)}: does not link the atlas view of ${c.name}`);
  // The sections that are lists of names run A to Z as the page's language sorts what it prints (the first
  // link of the hub sections is their index). English keeps the order of the URL contract for the comparisons
  // and the organisations. A language or a currency stands alone here, so its label starts with a capital.
  const SL = await loadLocale(s.locale);
  const sorted = (names) => names.every((n, i) => i === 0 || SL.F.compare(names[i - 1], n) <= 0);
  for (const m of main.matchAll(/<section class="reg wide" id="([^"]+)">[\s\S]*?<ul class="clist">([\s\S]*?)<\/ul>/g)) {
    const names = [...m[2].matchAll(/<span>([^<]*)<\/span>/g)].map((x) => unesc(x[1]));
    const alphabetical = s.locale === DEFAULT_LOCALE ? ['countries', 'languages', 'currencies'] : ['countries', 'compare', 'languages', 'currencies', 'organisations'];
    if (alphabetical.includes(m[1]) && !sorted(m[1] === 'countries' ? names : names.slice(1))) fail(`${localePath(s.locale, SITE_MAP)}: the section "${m[1]}" is not in alphabetical order for ${s.locale}`);
    if (['languages', 'currencies'].includes(m[1])) for (const n of names) if (n !== SL.heading(n)) fail(`${localePath(s.locale, SITE_MAP)}: "${n}" does not start with a capital`);
  }
}
const maxPri = Math.max(...urls.map((u) => Number(u.priority ?? 0)));
const homes = new Set(LOCALES.map((l) => SITE + localePath(l, '/')));
if (urls.filter((u) => homes.has(u.loc)).some((u) => u.priority !== '1.0') || urls.filter((u) => Number(u.priority) === maxPri).some((u) => !homes.has(u.loc))) fail('sitemap: the home pages are not the only ones with the highest priority');

// ---------- robots.txt ----------
const robotsFile = path.join(OUT, 'robots.txt');
const robots = (await exists(robotsFile)) ? await readFile(robotsFile, 'utf8') : '';
if (!robots) fail('no robots.txt');
const groups = robots.split(/\n\s*\n/).map((g) => g.split('\n').filter((l) => l && !l.startsWith('#')));
const allowsAll = (ua) => groups.some((g) => g.some((l) => l.toLowerCase() === `user-agent: ${ua.toLowerCase()}`) && g.includes('Allow: /'));
for (const ua of ['*', ...CRAWLERS]) if (!allowsAll(ua)) fail(`robots.txt: no "Allow: /" group for ${ua}`);
for (const l of robots.split('\n')) if (/^Disallow:\s*\S/i.test(l)) fail(`robots.txt: ${l}`);
if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) fail('robots.txt: no Sitemap line');
if (await exists(path.join(OUT, 'robots-sitemap.txt'))) warn('robots-sitemap.txt still in dist (build.py normally consumes it)');

// ---------- llms.txt, llms-full.txt (English) ----------
const LEN = await loadLocale(DEFAULT_LOCALE);
const course = EN.course;
const llmsFile = path.join(OUT, 'llms.txt');
const llms = (await exists(llmsFile)) ? await readFile(llmsFile, 'utf8') : '';
if (!llms) fail('no llms.txt');
else {
  if (!/^# World Survey\n\n> \S/.test(llms)) fail('llms.txt: must open with "# World Survey" and a blockquote summary');
  const sections = ['## Game modes', '## Quizzes by region', '## Field course', '## Country encyclopedia', ...(HAS_LISTS ? ['## Lists'] : []), ...(HAS_COMPARE ? ['## Compare'] : []), ...(HAS_HUBS ? ['## Languages, currencies and organisations'] : []), '## Languages', '## Data sources', '## Optional'];
  let at = -1;
  for (const s of sections) {
    const i = llms.indexOf(`\n${s}\n`);
    if (i < 0) fail(`llms.txt: no "${s}" section`);
    else if (i < at) fail(`llms.txt: "${s}" is out of order`);
    at = Math.max(at, i);
  }
  if (llms.lastIndexOf('\n## ') !== llms.indexOf('\n## Optional')) fail('llms.txt: "Optional" must be the last section');
  const links = [...llms.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  for (const l of links) {
    if (!l.startsWith(SITE)) continue;
    if (!(await exists(fileOf(l)))) fail(`llms.txt: link ${l} has no file`);
    const p = l.slice(SITE.length).split('#')[0];
    if (refSection(p) && !refSet.has(p)) fail(`llms.txt: ${p} is not a reference page (tools/reference/urls.mjs)`);
  }
  for (const r of ROUTES.filter((x) => !x.noindex && x.path !== '/about/')) if (!llms.includes(`](${SITE}${r.path})`)) fail(`llms.txt: no link to ${r.path}`);
  for (const r of REGIONS) if (!llms.includes(`](${SITE}/countries/${slug(r)}/)`)) fail(`llms.txt: no link to region ${r}`);
  if (!SUBREGIONS.some((s) => llms.includes(SITE + s.path))) fail('llms.txt: gives no subregion address');
  if (!llms.includes(`${SITE}${course.lessons[0].path}`)) fail('llms.txt: the course section gives no lesson address');
  // The entry points, one per language, each named in its own language.
  const langSection = llms.slice(llms.indexOf('\n## Languages\n'), llms.indexOf('\n## Data sources\n'));
  for (const l of LOCALES) if (!langSection.includes(`[${LOCALE_NAMES[l]}](${SITE}${localePath(l, '/')})`)) fail(`llms.txt: the Languages section has no entry point for ${l}`);
  // The twelve lists written by hand are linked and described; a list made from the facts registry is named in
  // the sentence that gives the address pattern, or linked.
  if (HAS_LISTS) for (const p of [LISTS_INDEX, ...LISTS.filter((l) => l.group === 'core').map((l) => listPath(l.slug))]) if (!llms.includes(`](${SITE}${p}): `)) fail(`llms.txt: no described link to ${p}`);
  if (HAS_LISTS) {
    const more = llms.split('\n').find((l) => l.includes(`${SITE}/lists/countries-by-<measure>/`)) ?? '';
    for (const l of LISTS.filter((x) => x.fact)) {
      const name = LEN.T.llmsRankingName({ label: listLabel(LEN.T, l) });
      const named = l.slug === `countries-by-${slug(name)}` && new RegExp(`[:,] ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[,.]`).test(more);
      if (!named && !llms.includes(`](${SITE}${listPath(l.slug)})`)) fail(`llms.txt: ${listPath(l.slug)} is neither named with the address pattern nor linked`);
    }
  }
  if (HAS_HUBS) for (const x of HUB_INDEXES) if (!llms.includes(`](${SITE}${x}): `)) fail(`llms.txt: no described link to ${x}`);
  if (!HAS_HUBS && /\/(languages|currencies|organisations)\//.test(llms)) fail('llms.txt links to a hub, which is not built');
  if (HAS_COMPARE && !llms.includes(`](${SITE}${COMPARE_INDEX}): `)) fail('llms.txt: no described link to /compare/');
  if (HAS_COMPARE && !llms.includes(`${SITE}/compare/<a>-vs-<b>/`)) fail('llms.txt: no sentence on the comparison URL pattern');
  if (!HAS_LISTS && /\/lists\//.test(llms)) fail('llms.txt links to /lists/, which is not built');
  const kb = Buffer.byteLength(llms) / 1024;
  if (kb > LLMS_HARD_KB) fail(`llms.txt is ${kb.toFixed(1)} KB, over ${LLMS_HARD_KB} KB`);
  else if (kb > LLMS_SOFT_KB) warn(`llms.txt is ${kb.toFixed(1)} KB, over the ${LLMS_SOFT_KB} KB target`);
}
const fullFile = path.join(OUT, 'llms-full.txt');
const full = (await exists(fullFile)) ? await readFile(fullFile, 'utf8') : '';
if (!full) fail('no llms-full.txt');
else {
  const lines = full.split('\n').filter((l) => l.startsWith('- '));
  if (lines.length !== sovEn.length) fail(`llms-full.txt: ${lines.length} country lines, expected ${sovEn.length}`);
  for (const c of sovEn) {
    const url = SITE + countryPath(c);
    const line = lines.find((l) => l.endsWith(` ${url}`));
    if (!line) { fail(`llms-full.txt: no line for ${c.name}`); continue; }
    if (!line.startsWith(`- ${c.name}`)) fail(`llms-full.txt: line for ${url} does not start with the name`);
    if (c.population != null && !/population [\d,]+ \(\d{4}, World Bank\)/.test(line)) fail(`llms-full.txt: ${c.name} population without year and source`);
    if (c.gdp != null && !/GDP US\$[\d.,]+(?: (?:trillion|billion|million))? \(\d{4}, World Bank, current US\$\)/.test(line)) fail(`llms-full.txt: ${c.name} GDP without year and source`);
    if (c.lifeExpectancy != null && !/life expectancy [\d.]+ years \(\d{4}, World Bank\)/.test(line)) fail(`llms-full.txt: ${c.name} life expectancy without year and source`);
    if (!/area [\d.,]+ km² \(world-countries\)/.test(line)) fail(`llms-full.txt: ${c.name} area without source`);
    if (c.capital && !line.includes(`capital ${c.capital}`)) fail(`llms-full.txt: ${c.name} capital`);
  }
}

// ---------- Manifest and icons ----------
const manFile = path.join(OUT, 'manifest.webmanifest');
if (!(await exists(manFile))) fail('no manifest.webmanifest');
else {
  let man;
  try { man = JSON.parse(await readFile(manFile, 'utf8')); } catch (e) { fail(`manifest.webmanifest does not parse: ${e.message}`); }
  if (man) {
    if (man.short_name !== 'World Survey' || man.start_url !== '/' || man.display !== 'standalone' || man.background_color !== '#f4f5f0' || man.theme_color !== '#f4f5f0' || !man.name) fail('manifest: required fields');
    for (const want2 of [['192x192', null], ['512x512', null], ['512x512', 'maskable']]) if (!man.icons?.some((i) => i.sizes === want2[0] && i.type === 'image/png' && (i.purpose ?? null) === want2[1])) fail(`manifest: no ${want2[0]} ${want2[1] ?? 'any'} PNG icon`);
    for (const i of man.icons ?? []) {
      const f = path.join(OUT, i.src);
      if (!(await exists(f))) { fail(`manifest icon ${i.src} has no file`); continue; }
      if (i.type === 'image/png') {
        const [w, hgt] = (await pngSize(f)) ?? [];
        if (`${w}x${hgt}` !== i.sizes) fail(`manifest icon ${i.src} is ${w}x${hgt}, declared ${i.sizes}`);
      }
    }
  }
}
const touch = path.join(OUT, 'assets/icons/apple-touch-icon.png');
if (!(await exists(touch))) fail('no assets/icons/apple-touch-icon.png');
else if ((await pngSize(touch))?.join('x') !== '180x180') fail('apple-touch-icon is not 180x180');
for (const f of ['favicon.ico', 'apple-touch-icon.png']) if (!(await exists(path.join(OUT, f)))) fail(`no /${f}`);
const homeShell = EN.pages.find((p) => p.url === '/')?.raw ?? '';
for (const [t, rx] of [['manifest', /<link rel="manifest" href="\/manifest\.webmanifest">/], ['apple-touch-icon', /<link rel="apple-touch-icon" href="\/assets\/icons\/apple-touch-icon\.png">/], ['favicon.ico', /<link rel="icon" href="\/favicon\.ico" sizes="32x32">/]]) {
  if (!rx.test(homeShell)) warn(`index.html has no <link rel="${t === 'favicon.ico' ? 'icon' : t}"> for ${t} yet`);
}

// ---------- The offline copy: every language starts from its own shell, with its names ----------
const swFile = path.join(OUT, 'sw.js');
let swState = 'no sw.js (the service worker step has not run)';
if (await exists(swFile)) {
  const sw = await readFile(swFile, 'utf8');
  const core = JSON.parse(sw.match(/const CORE = (\[[\s\S]*?\]);/)?.[1] ?? '[]');
  if (!core.includes('/data/names.json')) fail('sw.js does not precache /data/names.json: offline, the game would show English names in every language');
  for (const l of LOCALES) if (!core.includes(localePath(l, '/'))) fail(`sw.js does not precache the home shell ${localePath(l, '/')}`);
  for (const l of LOCALES) if (!core.includes(`/src/i18n/${l}.js`)) fail(`sw.js does not precache the game catalog /src/i18n/${l}.js`);
  const pagesPrecached = core.filter((u) => u.endsWith('/') && !LOCALES.some((l) => u === localePath(l, '/')));
  if (pagesPrecached.length) fail(`sw.js precaches ${pagesPrecached.length} pre-rendered pages (first: ${pagesPrecached[0]}); only the home shells belong there`);
  swState = `${core.length} files precached, ${LOCALES.length} home shells and data/names.json among them`;
}
if (!(await exists(path.join(OUT, 'data/names.json')))) fail('data/names.json is not in the build: the game shows English place names in every language');

// ---------- IndexNow key file ----------
const keySrc = path.join(HERE, 'indexnow-key.txt');
let indexNow = 'no key';
if (!(await exists(keySrc))) warn('tools/seo/indexnow-key.txt is missing: no IndexNow key file is served');
else {
  const key = (await readFile(keySrc, 'utf8')).trim();
  if (!/^[a-f0-9]{32}$/.test(key)) fail('tools/seo/indexnow-key.txt is not a 32-character hexadecimal key');
  const served = path.join(OUT, `${key}.txt`);
  if (!(await exists(served))) fail('the IndexNow key file /<key>.txt is not in the output');
  else if ((await readFile(served, 'utf8')).trim() !== key) fail('the IndexNow key file does not contain the key');
  else indexNow = 'key file served at /<key>.txt';
  const strays = (await readdir(OUT)).filter((f) => /^[a-f0-9]{32}\.txt$/.test(f) && f !== `${key}.txt`);
  if (strays.length) fail(`stray IndexNow key files: ${strays.join(', ')}`);
}

// ---------- Privacy and outbound hosts ----------
const textFiles = allFiles.filter((f) => /\.(html|txt|xml|webmanifest|json|css|js|svg)$/.test(f) && !path.relative(OUT, f).split(path.sep).includes('vendor'));
const hosts = new Map();
for (const f of textFiles) {
  const t = await readFile(f, 'utf8');
  // The analytics loader names the one outside host the site loads; nothing else may.
  const rel = path.relative(OUT, f).split(path.sep).join('/');
  const m = (rel === 'assets/analytics.js' ? t.replace(ANALYTICS_SCRIPT, '') : t).match(PRIVATE);
  if (m) fail(`${rel}: private marker "${m[0]}"`);
  // Outbound hosts: pages and the files this layer writes (licence texts under assets/ name their own hosts).
  if (/\.(html|txt|xml|webmanifest)$/.test(f) && !/^(assets|data|vendor)$/.test(path.relative(OUT, f).split(path.sep)[0])) {
    for (const u of t.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
      const host = u[1].toLowerCase();
      hosts.set(host, (hosts.get(host) ?? 0) + 1);
      if (!ALLOWED_HOSTS.has(host)) fail(`${path.relative(OUT, f)}: outbound host ${host} is not on the allowlist`);
    }
  }
}
// The 404 page: one file for every language. Its Contact and Privacy links read as the English catalog has
// them, and carry the words of every other language for the page to put in when it loads.
{
  const file = path.join(OUT, '404.html');
  if (!(await exists(file))) fail('404.html is missing');
  else {
    const html = await readFile(file, 'utf8');
    const TEN = (await loadLocale(DEFAULT_LOCALE)).T;
    if (!html.includes(`<a href="${CONTACT}" data-word="contact">${esc(TEN.navContact)}</a>`)) fail(`404.html: no Contact link to ${CONTACT} reading "${TEN.navContact}"`);
    if (!html.includes(`<a href="${PRIVACY}" data-word="privacy">${esc(TEN.navPrivacy)}</a>`)) fail(`404.html: no Privacy link to ${PRIVACY} reading "${TEN.navPrivacy}"`);
    let words = null;
    try { words = JSON.parse(html.match(/<script type="application\/json" id="words">([^<]*)<\/script>/)?.[1] ?? 'null'); } catch { /* reported below */ }
    if (!words) fail('404.html: no readable <script type="application/json" id="words">');
    else for (const l of LOCALES.filter((x) => x !== DEFAULT_LOCALE)) {
      const T = (await loadLocale(l)).T;
      if (words[l]?.contact !== T.navContact || words[l]?.privacy !== T.navPrivacy) fail(`404.html: the words for ${l} are ${JSON.stringify(words[l])}, the catalog has "${T.navContact}" and "${T.navPrivacy}"`);
    }
    if (words && Object.keys(words).some((l) => !LOCALES.includes(l) || l === DEFAULT_LOCALE)) fail(`404.html: words for ${Object.keys(words).join(', ')}, expected ${LOCALES.filter((x) => x !== DEFAULT_LOCALE).join(', ')}`);
  }
}
// The game's own modules: document-relative asset strings break on nested routes such as /play/find/.
const srcFiles = allFiles.filter((f) => f.endsWith('.js') && path.relative(OUT, f).startsWith(`src${path.sep}`));
const relRefs = [];
for (const f of srcFiles) {
  const t = await readFile(f, 'utf8');
  for (const m of t.matchAll(/['"`]((?:assets|data|vendor)\/[^'"`$\s]+\.[a-z0-9]+)['"`]/g)) relRefs.push(`${path.relative(OUT, f)}: ${m[1]}`);
  for (const m of t.matchAll(/fetch\(\s*['"`](?!\/|https?:|\$\{)([^'"`]+)['"`]/g)) relRefs.push(`${path.relative(OUT, f)}: fetch(${m[1]})`);
}
if (relRefs.length) warn(`document-relative asset URLs in src/ (break under nested routes unless resolved against "/"): ${[...new Set(relRefs)].slice(0, 12).join('; ')}${relRefs.length > 12 ? ` … ${relRefs.length} in all` : ''}`);

// ---------- Report ----------
const sumOf = (k) => stats.reduce((n, s) => n + s[k], 0);
const allSame = (k) => new Set(stats.map((s) => JSON.stringify(typeof k === 'function' ? k(s) : s[k]))).size === 1;
const refState = HAS_LISTS || HAS_COMPARE ? `${EN.kindCount.reference} reference` : 'reference pages not built';
console.log(`languages: ${LOCALES.join(', ')}; pages per language: ${EN.kindCount.route} route, ${EN.kindCount.lesson} lesson, ${EN.kindCount.atlas} atlas, ${EN.kindCount.encyclopedia} encyclopedia, ${refState}, ${EN.kindCount.own} written by hand, 1 site map (expected ${EN.want.route} / ${EN.want.lesson} / ${EN.want.atlas} / ${EN.want.encyclopedia}${EN.want.reference ? ` / ${EN.want.reference}` : ''})${allSame('kindCount') ? ', the same in every language' : ''}`);
console.log(`titles and descriptions unique within each language: ${stats.map((s) => `${s.locale} ${s.titles}/${s.descs} of ${s.pages.length}`).join(', ')}; JSON-LD blocks parsed: ${sumOf('ldBlocks')}; shell links checked: ${sumOf('shellLinks')}`);
console.log(`course: ${course.total} lessons teach ${lessonOfEn.size} countries; region quiz pages: ${REGION_QUIZ.length}; regions ${REGIONS.map((r) => `${r} ${REGION_COUNT[r]}`).join(', ')} match the data`);
console.log(`questions: ${sumOf('faqQuestions')} on ${sumOf('faqPages')} country pages, each equal to its FAQPage JSON-LD; speculation rules checked on ${sumOf('speculationChecked')} pages; pages with their own share image: ${sumOf('ogOwn')}`);
console.log(`country pages: ${sumOf('hubLinksChecked')} links to language, currency and organisation hubs and ${sumOf('factRanksChecked')} fact ranks checked against the data; orphan check on ${sumOf('orphansChecked')} pages`);
console.log(`links to /lists/, /compare/ and the hubs: ${sumOf('refLinks')}, all in the URL contract${HAS_LISTS || HAS_COMPARE ? ' and resolving' : ' (files not built, so not resolved)'}${HAS_LISTS ? `; ${sumOf('backChecked')} list memberships confirmed on the list pages` : ''}; "?region=" links: ${regionQueries}`);
console.log(`hreflang: ${sumOf('hreflangSets')} indexable pages carry the full set (${LOCALES.join(', ')}, x-default), ${reciprocal} alternates read back from their targets; pickers: ${sumOf('pickers')} with ${LOCALES.length} links and the current one marked; unprefixed page links on pages of the other languages: ${sumOf('unprefixed')}`);
console.log(`kept out of search: ${stats.map((s) => `${s.locale} ${s.noindexPages}`).join(', ')} pages (${NOINDEX.join(' and ')} in each language, a player's own progress); indexed with a canonical to themselves and the hreflang set: ${EN.kindCount.atlas} atlas views per language (${sumOf('atlasAround')} links to the atlas view of a neighbouring country) and ${EN.single} language and currency pages with one country`);
{
  const n = (state) => stamped.rows.filter((r) => r.state === state).length;
  const kept = {}; for (const r of stamped.rows) if (r.state === 'kept') kept[r.lastmod] = (kept[r.lastmod] ?? 0) + 1;
  console.log(`lastmod: ${n('kept')} pages unchanged since the record of ${stamped.record.recorded ?? 'no day'} keep their date (${Object.keys(kept).sort().map((d) => `${d} ${kept[d]}`).join(', ') || 'none'}); ${n('changed')} changed and ${n('new')} new carry ${buildDay ?? 'no date'}; each file of the index carries its newest`);
  console.log(`atlas views: titles over 60 characters with no shorter version in the catalog: ${stats.map((s) => `${s.locale} ${s.atlasLongTitles}`).join(', ')}`);
}
console.log(`sitemap: an index of ${maps.files.length} files (${maps.files.map((f) => `${f.path.slice(1)} ${f.urls.length} URLs ${(f.bytes / 1024).toFixed(0)} KB`).join(', ')}); ${urls.length} URLs in all (${LOCALES.map((l) => `${l} ${perLocale[l]}`).join(', ')}${siteFiles ? `, and ${siteFiles} for the whole site: /entitymap.html` : ''}; ${urls.filter((u) => u.images.length).length} with an image), all resolve, none is noindex, each with the alternates its page carries; every language's HTML site map is in parity with its file`);
console.log(`page catalogs: ${stats.map((s) => `${s.locale} ${s.locale === DEFAULT_LOCALE ? 'source' : `${s.own} exports of its own`}`).join(', ')}; titles over 60 characters / descriptions outside 50-160: ${stats.map((s) => `${s.locale} ${s.longTitles}/${s.oddDescs}`).join(', ')}`);
console.log(`robots.txt: ${CRAWLERS.length} named crawlers + *; llms.txt ${(Buffer.byteLength(llms) / 1024).toFixed(1)} KB; llms-full.txt ${(Buffer.byteLength(full) / 1024).toFixed(1)} KB; IndexNow: ${indexNow}; service worker: ${swState}`);
console.log(`outbound hosts: ${[...hosts].map(([h, n]) => `${h} (${n})`).join(', ')}`);
if (warnings.length) {
  console.log(`\nwarnings: ${warnings.length}`);
  for (const w of warnings.slice(0, 30)) console.log('  ' + w);
  if (warnings.length > 30) console.log(`  … ${warnings.length - 30} more`);
}
if (problems.length) {
  console.log(`\nFAILED: ${problems.length} problems`);
  for (const p of problems.slice(0, 40)) console.log('  ' + p);
  if (problems.length > 40) console.log(`  … ${problems.length - 40} more`);
  process.exit(1);
}
console.log('\nseo verify ok');
