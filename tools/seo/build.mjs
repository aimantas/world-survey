// Search and AI-search layer for World Survey. Runs on a built dist/ after the encyclopedia and reference steps:
//
//   node tools/seo/build.mjs <dist>
//
// Writes, from the game shell <dist>/index.html, the route contract src/routes.js and the course the game
// builds (src/game/course.js), for every language of src/i18n/locales.js (English at the root, the others
// under <dist>/<code>/):
//   index.html and <path>index.html     one pre-rendered shell per route: <html lang>, title, description,
//                                       canonical, hreflang, Open Graph, Twitter, robots, JSON-LD,
//                                       Speculation Rules, the language picker pointing at this page in each
//                                       language, and a crawlable block in <main id="panel"> the app
//                                       replaces. Region quiz pages list their countries, /learn/ pages
//                                       their lessons. The shell's own text (data-i18n) is pre-rendered
//   learn/<lesson>/index.html           one shell per lesson, indexable, self-canonical
//   atlas/<slug>/index.html             195 atlas shells: the atlas view of one country, indexable, self-canonical
//   app/index.html, app/privacy/…,      the iPhone app's help page and privacy policy and the site's privacy
//   privacy/index.html                  page, written by hand in each language (app/, privacy/ and their
//                                       <code>/ folders) and copied here by build.py: this step adds their
//                                       hreflang set and the language picker, nothing else
//   sitemap/index.html                  the HTML site map: a link to every sitemap URL of the language
// and once for the whole site:
//   <dist>/sitemap.xml                  every indexable page in every language, each with its hreflang
//                                       alternates as xhtml:link
//   <dist>/robots.txt                   allow all, named search and AI crawlers, Sitemap line
//   <dist>/llms.txt, <dist>/llms-full.txt   llmstxt.org summary and a fact line per country (English)
//   <dist>/manifest.webmanifest, icons  web app manifest; icons copied from assets/icons/
//   <dist>/<key>.txt                    the IndexNow key file (see indexnow.mjs)
//
// What a page says comes from the catalogs: the route's own text from the game catalog (src/i18n/<code>.js),
// everything this layer adds from the page catalog (tools/i18n/<code>.mjs).
//
// Idempotent: it strips what it added before, so running it twice gives the same files. No network.
// SOURCE_DATE_EPOCH (seconds) pins the build date: the <lastmod> of a page that changed, and "Generated".
import { readFile, writeFile, mkdir, copyFile, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES, SITE, REGION_SLUGS, REGION_COUNT, regionSlug, buildRoutes } from '../../src/routes.js';
import { SUBREGIONS, subregionsOf, subregionPath } from '../../src/subregions.js';
import { buildCourse } from '../../src/game/course.js';
import { FLAG_PRESETS, CAPITAL_PRESETS } from '../../src/game/modes.js';
import { SITE as ENC_SITE, REGIONS, slug, esc } from '../encyclopedia/lib.mjs';
import { speculationTagFor } from '../encyclopedia/speculation.mjs';
import { LISTS, LISTS_INDEX, COMPARE_INDEX, SITE_MAP, APP_PAGES, APP_HELP, PRIVACY, OWN_PAGES, ownPageSource, LANGUAGES_INDEX, CURRENCIES_INDEX, ORGANISATIONS_INDEX, ORGANISATIONS, listPath, listLabel, comparePairs, referencePaths, languageHubs, currencyHubs } from '../reference/urls.mjs';
import { makeChrome, breadcrumbLd as staticCrumbLd } from '../reference/chrome.mjs';
import { applyCorrections } from '../facts/corrections.mjs';
import { loadLocale, LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, localePath } from '../i18n/load.mjs';
import { localizeCountries, countryRef, placeOf, regionPlace, subregionPlace, tiers, fit } from '../i18n/data.mjs';
import { localizeLinks, hreflangTags, alternateUrls, outDir, finishOwnPage } from '../i18n/pages.mjs';
import { SITEMAP_INDEX, sitemapPath, MAX_URLS, indexXml, urlsetXml } from './sitemaps.mjs';
import { lastmodStamper } from './lastmod.mjs';
import { ENTITY_MAP_JSON, ENTITY_MAP_HTML, FOOTER_LABEL as ENTITY_MAP_LABEL, ROBOTS_LINE as ENTITY_MAP_ROBOTS } from '../entitymap/lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const outArg = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!outArg) {
  console.error('usage: node tools/seo/build.mjs <dist>');
  process.exit(2);
}
const OUT = path.resolve(process.cwd(), outArg);
const t0 = Date.now();

const fail = (msg) => {
  console.error(`seo build failed: ${msg}`);
  process.exit(1);
};
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
// Function replacements everywhere: page text contains "$" (US$) that a string replacement would expand.
const sub = (s, rx, fn) => s.replace(rx, fn);

if (SITE !== ENC_SITE) fail(`src/routes.js SITE ${SITE} differs from the encyclopedia's ${ENC_SITE}`);
const BUILD_DATE = (process.env.SOURCE_DATE_EPOCH ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000) : new Date()).toISOString().slice(0, 10);

// ---------- Inputs ----------
const shellFile = path.join(OUT, 'index.html');
if (!(await exists(shellFile))) fail(`${shellFile} not found; run after build.py has copied the game`);
// A repeat run may be reading the generated home page as its template.
const SHELL = (await readFile(shellFile, 'utf8')).replace('id="panel" data-tone="home"', 'id="panel"');
const cj = await readJson(path.join(ROOT, 'data/countries.json'));
const encDoc = await readJson(path.join(ROOT, 'data/encyclopedia.json'));
const factsDoc = await readJson(path.join(ROOT, 'data/facts.json'));
applyCorrections(cj, encDoc);
const enc = encDoc.countries;
const sovEn = cj.countries.filter((c) => c.sovereign).sort((a, b) => a.name.localeCompare(b.name, 'en'));
if (sovEn.length !== 195) fail(`expected 195 sovereign countries, got ${sovEn.length}`);
for (const c of sovEn) if (!enc[c.iso3]) fail(`data/encyclopedia.json has no ${c.iso3}`);
const slugs = new Set(sovEn.map((c) => slug(c.name)));
if (slugs.size !== 195) fail('two countries share a slug');

// The route plan (paths, modes, regions) is the same in every language; ROUTES is the English one.
const byPathEn = new Map(ROUTES.map((r) => [r.path, r]));
for (const r of ROUTES) {
  if (!/^\/([a-z0-9-]+\/)*$/.test(r.path)) fail(`route path ${r.path} is not a /lower-case/trailing-slash/ path`);
  if (r.path.startsWith('/countries/')) fail(`route ${r.path} collides with the encyclopedia`);
  for (const k of ['title', 'description', 'h1', 'intro']) if (!r[k]) fail(`route ${r.path} has no ${k}`);
}
if (!byPathEn.get('/')) fail('src/routes.js has no / route');
for (const l of LOCALES) if (l !== DEFAULT_LOCALE && byPathEn.has(`/${l}/`)) fail(`route /${l}/ collides with a language prefix`);

// ---------- Contract checks: regions and the course ----------
if (Object.values(REGION_SLUGS).slice().sort().join() !== REGIONS.slice().sort().join()) fail('REGION_SLUGS in src/routes.js does not name the five regions');
for (const r of REGIONS) {
  if (regionSlug(r) !== slug(r)) fail(`region slug for ${r} differs between src/routes.js and the encyclopedia`);
  const n = sovEn.filter((c) => c.region === r).length;
  if (REGION_COUNT[r] !== n) fail(`REGION_COUNT.${r} is ${REGION_COUNT[r]} in src/routes.js but the data has ${n} countries`);
}
// The English course: the same lessons, order and slugs as in every language; only the names differ.
const courseEn = buildCourse(cj.countries);
const lessonOfEn = new Map();
for (const l of courseEn.lessons) {
  if (byPathEn.has(l.path)) fail(`lesson ${l.path} collides with a route`);
  if (!/^\/learn\/[a-z0-9-]+\/$/.test(l.path)) fail(`lesson path ${l.path} is not /learn/<slug>/`);
  for (const iso of l.iso3) {
    if (!sovEn.some((c) => c.iso3 === iso)) fail(`lesson ${l.slug} teaches ${iso}, which is not one of the 195`);
    if (lessonOfEn.has(iso)) fail(`${iso} is taught by two lessons`);
    lessonOfEn.set(iso, l);
  }
}
for (const c of sovEn) if (!lessonOfEn.has(c.iso3)) fail(`no lesson teaches ${c.iso3}`);
if (new Set(courseEn.lessons.map((l) => l.path)).size !== courseEn.lessons.length) fail('two lessons share a path');

// ---------- Route families (for breadcrumbs and the related-links list) ----------
// A chooser route (/flags/, /capitals/, /higher-or-lower/) is the parent of the games it offers; the game's own
// preset lists say which. A region quiz (/play/find/europe/) sits under its mode page, a region of the course
// under /learn/.
const modePath = (m) => `/play/${m}/`;
const CHOOSER_KIDS = {
  flags: FLAG_PRESETS.map(modePath),
  capitals: CAPITAL_PRESETS.map(modePath),
  higherlower: ROUTES.filter((r) => r.mode === 'higherlower').map((r) => r.path),
};
const parentOf = new Map();
const HUBS = ROUTES.filter((r) => r.view === 'chooser').map((r) => r.path);
for (const p of HUBS) {
  const kids = CHOOSER_KIDS[byPathEn.get(p).which];
  if (!kids?.length) fail(`chooser ${p} (which: ${byPathEn.get(p).which}) has no games listed; add its presets to CHOOSER_KIDS in tools/seo/build.mjs`);
  for (const k of kids) {
    if (!byPathEn.has(k)) fail(`${p} offers ${k}, which is not a route`);
    parentOf.set(k, p);
  }
}
const REGION_QUIZ = ROUTES.filter((r) => r.view === 'play' && r.region);
for (const r of REGION_QUIZ) {
  if (!byPathEn.has(modePath(r.mode)) || !REGIONS.includes(r.region)) fail(`region quiz ${r.path} has no mode page or an unknown region`);
  if (r.path !== `${modePath(r.mode)}${regionSlug(r.region)}/`) fail(`region quiz ${r.path} is not /play/<mode>/<region>/`);
  parentOf.set(r.path, modePath(r.mode));
}
const LEARN = '/learn/';
const LEARN_REGIONS = ROUTES.filter((r) => r.view === 'learn' && r.region).map((r) => r.path);
for (const p of LEARN_REGIONS) parentOf.set(p, LEARN);
for (const p of [LEARN, '/atlas/', '/about/']) if (!byPathEn.has(p)) fail(`src/routes.js has no ${p}`);
for (const r of REGIONS) if (!byPathEn.has(`${LEARN}${slug(r)}/`)) fail(`src/routes.js has no ${LEARN}${slug(r)}/`);
// Games that stand on their own on the home sheet: the daily, and play modes outside a chooser.
const CORE = ROUTES.filter((r) => r.view === 'daily' || (['play', 'blitz'].includes(r.view) && !r.region && !parentOf.has(r.path))).map((r) => r.path);
const HL = CHOOSER_KIDS.higherlower;
const hlSlug = (p) => p.split('/')[2];

const regionUrl = (r) => `/countries/${slug(r)}/`;
const learnUrl = (r) => `${LEARN}${slug(r)}/`;
const regionQuizzes = (where) => REGION_QUIZ.filter(where).map((r) => r.path);

// ---------- Shell rendering ----------
const OG_IMAGE = `${SITE}/assets/og.png`;
const AUTHOR = { '@type': 'Person', name: 'Aimantas', url: 'https://aimantas.com/' };
const MANAGED_HEAD = [
  /<meta\s+name="description"[^>]*>\n?/g,
  /<meta\s+name="robots"[^>]*>\n?/g,
  /<link\s+rel="canonical"[^>]*>\n?/g,
  /<link\s+rel="alternate"\s+hreflang="[^"]*"[^>]*>\n?/g,
  /<meta\s+property="og:[^"]*"[^>]*>\n?/g,
  /<meta\s+name="twitter:[^"]*"[^>]*>\n?/g,
  /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\n?/g,
  /<script\s+type="speculationrules">[\s\S]*?<\/script>\n?/g,
];
const MAIN = /(<main\b[^>]*\bid="panel"[^>]*>)([\s\S]*?)(<\/main>)/;
const OLD_BLOCK = /<section class="seo-shell">[\s\S]*?<\/section>\n?/g;
if (!/<title>[\s\S]*?<\/title>/.test(SHELL)) fail('index.html has no <title>');
if (!MAIN.test(SHELL)) fail('index.html has no <main id="panel">');
if (!/<nav class="lang"[\s\S]*?<\/nav>/.test(SHELL)) fail('index.html has no <nav class="lang"> language picker');

// The shell's own words in the page's language: every data-i18n text and data-i18n-label label, the way
// src/ui/shell.js does it on boot. English is the shell as written.
function localiseShellText(html, t) {
  let out = html.replace(/<[a-z0-9]+\b[^>]*\sdata-i18n-label="[^"]+"[^>]*>/g, (tag) => {
    const key = tag.match(/\sdata-i18n-label="([^"]+)"/)[1];
    return /\saria-label="[^"]*"/.test(tag) ? tag.replace(/(\saria-label=")[^"]*(")/, (_, a, z) => `${a}${esc(t(key))}${z}`) : tag.replace(/>$/, ` aria-label="${esc(t(key))}">`);
  });
  out = out.replace(/<([a-z0-9]+)\b([^>]*\sdata-i18n="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/g, (whole, tag, attrs, key, inner) => {
    // The element's own text is what follows its last child element (a legend row is a drawing, then a word).
    const cut = inner.lastIndexOf('>') + 1;
    return `<${tag}${attrs}>${inner.slice(0, cut)}${esc(t(key))}</${tag}>`;
  });
  return out;
}

// The picker of the shell (index.html): its links, one per language, point at this page in each language.
function setPicker(html, pagePathEn, locale) {
  return html.replace(/<nav class="lang"[\s\S]*?<\/nav>/, (nav) => nav
    .replace(/<a href="[^"]*" hreflang="([a-z-]+)" lang="([a-z-]+)"(?: aria-current="true")?>/g, (_, hl, lg) => `<a href="${localePath(hl, pagePathEn)}" hreflang="${hl}" lang="${lg}"${hl === locale ? ' aria-current="true"' : ''}>`)
    .replace(/(<span class="lang__code">)[^<]*(<\/span>)/, (_, a, z) => `${a}${locale.toUpperCase()}${z}`));
}

async function writePage(dir, urlPath, html) {
  const to = path.join(dir, urlPath);
  await mkdir(to, { recursive: true });
  await writeFile(path.join(to, 'index.html'), html);
}

// ---------- The indexable reference pages (the same paths in every language) ----------
const HAS_REFERENCE = await exists(path.join(OUT, 'lists', 'index.html'));
const refAll = HAS_REFERENCE ? referencePaths(cj.countries) : [];
const refPaths = refAll;
const refMissing = [];
for (const l of LOCALES) for (const p of refAll) if (!(await exists(path.join(outDir(OUT, l), p, 'index.html')))) refMissing.push(localePath(l, p));
if (refMissing.length) console.error(`warning: ${refMissing.length} reference pages are in the URL contract but not in <dist> (${refMissing.slice(0, 3).join(', ')}${refMissing.length > 3 ? ' …' : ''}); the sitemap lists them and verify will fail`);
const HAS_HUBS = refPaths.includes(LANGUAGES_INDEX);
// The pages written by hand (the iPhone app's help and privacy pages, the site's privacy page): in the build
// whenever build.py made it.
const HAS_OWN = await exists(path.join(OUT, APP_HELP, 'index.html'));
const unescText = (s) => s.replace(/&nbsp;/g, '\u00a0').replace(/&shy;/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const langHubs = languageHubs(cj.countries), curHubs = currencyHubs(cj.countries);
const pairsEn = comparePairs(cj.countries);

// ---------- One language: the shells and the site map page ----------
// Returns what the site files below need from it.
async function buildLocale(locale, entries) {
  const L = await loadLocale(locale);
  const { T, F } = L;
  const OUT_L = outDir(OUT, locale);
  const routes = buildRoutes(L.app);
  const byPath = new Map(routes.map((r) => [r.path, r]));
  const countries = localizeCountries(cj.countries, L);
  const all = new Map(countries.map((c) => [c.iso3, c]));
  const sov = countries.filter((c) => c.sovereign).sort((a, b) => F.compare(a.name, b.name));
  const course = buildCourse(cj.countries, L.app);
  const lessonOf = new Map();
  for (const l of course.lessons) for (const iso of l.iso3) lessonOf.set(iso, l);
  const place = (region) => regionPlace(region, L);
  const and = (items) => F.list(items);
  const speculationTag = speculationTagFor(locale);

  const countryUrl = (c) => c.url;
  const flagUrl = (c) => `/${c.flag}`;
  // "Population" for /higher-or-lower/population/: the measure's own name in the game catalog.
  const shortH1 = (r) => L.t(`route.hl.${hlSlug(r.path)}.name`);
  const crumbName = (r) => (r.mode === 'higherlower' ? shortH1(r) : r.h1);
  const plainTitle = (r) => T.shellPlainTitle({ title: r.title });

  const Lk = (href, label) => ({ href, label: label ?? byPath.get(href).h1 });
  const maybe = (href, label) => (byPath.has(href) ? [Lk(href, label)] : []);
  function related(r) {
    const others = (list) => list.filter((p) => p !== r.path).map((p) => Lk(p));
    const hub = HUBS.includes(parentOf.get(r.path)) ? parentOf.get(r.path) : null;
    const regionKids = regionQuizzes((x) => parentOf.get(x.path) === r.path).map((p) => Lk(p));
    if (r.path === '/') return { label: T.shellGames, items: [...[...CORE, ...HUBS, LEARN, '/atlas/'].map((p) => Lk(p)), Lk('/countries/', T.shellAllCountries), Lk(LISTS_INDEX, T.shellListsAndRankings), Lk(COMPARE_INDEX, T.shellCompareNeighbours), Lk(LANGUAGES_INDEX, T.homeLanguages), Lk(CURRENCIES_INDEX, T.homeCurrencies), Lk(ORGANISATIONS_INDEX, T.homeOrganisations), Lk('/about/'), Lk(SITE_MAP, T.shellSiteMap), Lk(ENTITY_MAP_HTML, ENTITY_MAP_LABEL)] };
    if (r.view === 'chooser') {
      const kids = CHOOSER_KIDS[r.which];
      return r.which === 'higherlower'
        ? { label: T.shellMeasures, items: kids.map((p) => Lk(p, shortH1(byPath.get(p)))) }
        : { label: T.shellChooserGames({ which: r.which }), items: kids.map((p) => Lk(p)) };
    }
    if (r.view === 'play' && r.region) {
      const parent = byPath.get(parentOf.get(r.path));
      return {
        label: T.shellMoreOn({ place: place(r.region) }),
        items: [
          ...regionQuizzes((x) => x.region === r.region && x.path !== r.path).map((p) => Lk(p)),
          Lk(learnUrl(r.region)),
          Lk(regionUrl(r.region), T.shellRegionFacts({ place: place(r.region) })),
          ...regionQuizzes((x) => x.mode === r.mode && x.path !== r.path).map((p) => Lk(p)),
          Lk(parent.path, T.shellAllWorld({ h1: parent.h1 })),
        ],
      };
    }
    if (hub && r.mode === 'higherlower') return { label: T.shellOtherMeasures, items: [...HL.filter((p) => p !== r.path).map((p) => Lk(p, shortH1(byPath.get(p)))), Lk(hub, T.shellChooserAll({ which: 'higherlower' }))] };
    if (hub) {
      const which = byPath.get(hub).which;
      return { label: T.shellChooserMore({ which }), items: [...others(CHOOSER_KIDS[which]), ...regionKids, Lk(hub, T.shellChooserAll({ which }))] };
    }
    if (CORE.includes(r.path)) return { label: T.shellMoreGames, items: [...regionKids, ...others(CORE), ...HUBS.map((p) => Lk(p)), Lk(LEARN), Lk('/atlas/')] };
    if (r.path === LEARN) return { label: T.shellCourseByRegion, items: [...LEARN_REGIONS.map((p) => Lk(p)), ...maybe('/review/'), Lk('/countries/', T.shellAllCountries), Lk('/', T.shellAllGames)] };
    if (r.view === 'learn' && r.region) {
      return {
        label: T.shellMoreCourse,
        items: [
          ...LEARN_REGIONS.filter((p) => p !== r.path).map((p) => Lk(p)),
          Lk(LEARN, T.shellWholeCourse({ total: course.total })),
          Lk(regionUrl(r.region), T.shellRegionFacts({ place: place(r.region) })),
          ...regionQuizzes((x) => x.region === r.region).map((p) => Lk(p)),
        ],
      };
    }
    if (r.path === '/review/') return { label: T.shellLearn, items: [Lk(LEARN), ...maybe('/daily/'), Lk('/', T.shellAllGames)] };
    if (r.path === '/atlas/') return { label: T.shellExplore, items: [Lk('/countries/', T.shellAllCountries), Lk(LISTS_INDEX, T.shellListsAndRankings), Lk(COMPARE_INDEX, T.shellCompareNeighbours), Lk(LANGUAGES_INDEX, T.homeLanguages), Lk(CURRENCIES_INDEX, T.homeCurrencies), Lk(ORGANISATIONS_INDEX, T.homeOrganisations), ...maybe('/play/find/')] };
    if (r.path === '/medals/') return { label: T.shellPlay, items: [...maybe('/daily/'), ...maybe('/play/find/'), Lk(LEARN), Lk('/atlas/'), Lk('/', T.shellAllGames)] };
    if (r.path === '/about/') return { label: T.shellExplore, items: [Lk('/', T.shellPlayWorldSurvey), Lk('/countries/', T.shellAllCountries), Lk(LISTS_INDEX, T.shellListsAndRankings), Lk(LEARN), Lk('/atlas/'), Lk(SITE_MAP, T.shellSiteMap)] };
    return { label: T.shellGames, items: [Lk('/', T.shellAllGames)] };
  }
  function crumbsFor(r) {
    const chain = [];
    for (let p = r.path; p; p = parentOf.get(p)) chain.unshift(p);
    return [[T.siteName, '/'], ...chain.map((p) => [crumbName(byPath.get(p)), p])];
  }

  // ---------- Crawlable content beyond the intro ----------
  // What a region quiz covers, the course outline, a region's lessons. Plain lists with links to the country
  // pages: the app replaces the whole block on boot, so this is for crawlers and readers without JavaScript.
  const cname = (iso) => all.get(iso).name;
  const atlasUrl = (c) => `/atlas/${c.slug}/`;
  const flagImg = (c, w, h) => `<img src="${flagUrl(c)}" alt="${esc(T.flagOfThe({ c: countryRef(c) }))}" width="${w}" height="${h}" loading="lazy">`;
  // "Lesson name: its countries". The colon is the language's (French sets a no-break space before it).
  const lessonItem = (l) => `<li><a href="${l.path}">${esc(l.name)}</a>${esc(F.colon)}${esc(and(l.iso3.map(cname)))}</li>`;
  const lessonList = (lessons) => `<ol class="seo-shell__list" start="${lessons[0].number}">${lessons.map(lessonItem).join('')}</ol>`;
  function extraFor(r) {
    // Home: a direct link to every country page, so none is more than one link from the front door.
    if (r.path === '/') return `<h2>${esc(T.shellAllCountriesAZ({ n: sov.length }))}</h2>\n<ul class="seo-shell__list">${sov.map((c) => `<li><a href="${countryUrl(c)}">${esc(c.name)}</a></li>`).join('')}</ul>\n`;
    if (r.view === 'play' && r.region) {
      const members = sov.filter((c) => c.region === r.region);
      const of = place(r.region);
      if (r.mode === 'capitals') {
        const withCap = members.filter((c) => c.capital).sort((a, b) => F.compare(a.capital, b.capital));
        return `<h2>${esc(T.shellCapitalsOf({ n: withCap.length, place: of }))}</h2>\n<ul class="seo-shell__list">${withCap.map((c) => `<li>${esc(c.capital)}, <a href="${countryUrl(c)}">${esc(c.name)}</a></li>`).join('')}</ul>\n`;
      }
      if (r.mode === 'flagquiz') {
        const withFlag = members.filter((c) => c.flag);
        return `<h2>${esc(T.shellFlagsOf({ n: withFlag.length, place: of }))}</h2>\n<ul class="seo-shell__list">${withFlag.map((c) => `<li>${flagImg(c, 24, 18)}<a href="${countryUrl(c)}">${esc(c.name)}</a></li>`).join('')}</ul>\n`;
      }
      return `<h2>${esc(T.shellCountriesOf({ n: members.length, place: of }))}</h2>\n<ul class="seo-shell__list">${members.map((c) => `<li><a href="${countryUrl(c)}">${esc(c.name)}</a></li>`).join('')}</ul>\n`;
    }
    // The atlas, browsed without the game the two ways its panel offers: the country pages by region and
    // subregion, then the atlas view of every country, A to Z.
    if (r.path === '/atlas/') {
      const byRegion = REGIONS.map((g) => `<h3><a href="${regionUrl(g)}">${esc(L.regionName(g))}</a></h3>\n<ul class="seo-shell__list seo-shell__list--parts">${subregionsOf(g).map((s) => `<li><a href="${s.path}">${esc(L.subregionName(s.key))}</a>${esc(F.colon)}${sov.filter((c) => c.subregion === s.key).map((c) => `<a href="${countryUrl(c)}">${esc(c.name)}</a>`).join(', ')}</li>`).join('')}</ul>\n`).join('');
      return `<h2>${esc(T.indexByRegion)}</h2>\n${byRegion}<h2>${esc(T.shellAllCountriesAZ({ n: sov.length }))}</h2>\n<ul class="seo-shell__list">${sov.map((c) => `<li><a href="${atlasUrl(c)}">${esc(c.name)}</a></li>`).join('')}</ul>\n`;
    }
    if (r.path === LEARN) {
      return LEARN_REGIONS.map((p) => {
        const x = byPath.get(p);
        const lessons = course.byRegion(x.region);
        return `<h2><a href="${x.path}">${esc(L.regionName(x.region))}</a>${esc(T.shellCourseRegion({ lessons: lessons.length, countries: REGION_COUNT[x.region] }))}</h2>\n${lessonList(lessons)}\n`;
      }).join('');
    }
    if (r.view === 'learn' && r.region) {
      const lessons = course.byRegion(r.region);
      return `<h2>${esc(T.shellLessons({ n: lessons.length }))}</h2>\n${lessonList(lessons)}\n`;
    }
    return '';
  }

  // ---------- Structured data ----------
  const WEBSITE = { '@type': 'WebSite', '@id': `${SITE}/#website`, name: T.siteName, url: `${SITE}/` };
  const breadcrumbLd = (items) => ({
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })),
  });
  // What a play route is, in schema.org terms: a Quiz (a LearningResource) about a subject, free, in the page's
  // language, covering a region where the route has one. Every property used here exists on the type it is on.
  const placeLd = (region) => ({ '@type': 'Place', name: L.regionName(region) });
  const webPage = (url, title, description, more = {}) => ({ '@type': 'WebPage', '@id': url, url, name: title, description, inLanguage: locale, isPartOf: WEBSITE, ...more });
  const quizLd = (r, url) => ({
    '@type': 'Quiz', '@id': `${url}#quiz`, name: plainTitle(r), description: r.description, url,
    about: { '@type': 'Thing', name: T.quizAbout({ mode: r.mode }) },
    educationalUse: 'self-assessment', learningResourceType: 'quiz', isAccessibleForFree: true, inLanguage: locale,
    ...(r.region ? { spatialCoverage: placeLd(r.region) } : {}),
    author: AUTHOR,
  });
  // The course: one Course on /learn/, a Syllabus section per region page, a LearningResource per lesson.
  const COURSE_ID = `${SITE}${LEARN}#course`;
  const courseRef = () => ({ '@type': 'Course', '@id': COURSE_ID, name: plainTitle(byPath.get(LEARN)), url: SITE + LEARN });
  const lessonRef = (l) => ({ '@type': 'LearningResource', '@id': `${SITE}${l.path}#lesson`, name: l.name, url: SITE + l.path, position: l.number });
  const sectionId = (r) => `${SITE}${r.path}#section`;

  function routeLd(r) {
    const url = SITE + r.path;
    if (r.path === '/') {
      return {
        '@context': 'https://schema.org',
        '@graph': [
          { ...WEBSITE, description: r.description, inLanguage: locale, publisher: AUTHOR },
          {
            '@type': 'VideoGame', '@id': `${SITE}/#game`, name: T.siteName, description: r.description, url,
            genre: T.gameGenres.split(', '), gamePlatform: T.gamePlatform, applicationCategory: 'GameApplication', operatingSystem: T.gameOs,
            isAccessibleForFree: true, inLanguage: locale, author: AUTHOR, publisher: AUTHOR, image: OG_IMAGE,
          },
        ],
      };
    }
    const graph = [];
    if (r.mode) {
      graph.push(webPage(url, r.title, r.description, { mainEntity: { '@id': `${url}#quiz` } }), quizLd(r, url));
    } else if (r.path === LEARN) {
      graph.push(webPage(url, r.title, r.description, { mainEntity: { '@id': COURSE_ID } }), {
        ...courseRef(), description: r.description, provider: AUTHOR, inLanguage: locale, isAccessibleForFree: true,
        about: { '@type': 'Thing', name: T.courseAbout },
        syllabusSections: LEARN_REGIONS.map((p) => {
          const x = byPath.get(p);
          return {
            '@type': 'Syllabus', '@id': sectionId(x), name: plainTitle(x), url: SITE + x.path,
            description: T.courseSectionDesc({ lessons: course.byRegion(x.region).length, countries: REGION_COUNT[x.region], place: place(x.region) }),
          };
        }),
        hasPart: course.lessons.map(lessonRef),
      });
    } else if (r.view === 'learn' && r.region) {
      graph.push(webPage(url, r.title, r.description, { mainEntity: { '@id': sectionId(r) } }), {
        '@type': 'Syllabus', '@id': sectionId(r), name: plainTitle(r), description: r.description, url,
        inLanguage: locale, isAccessibleForFree: true, spatialCoverage: placeLd(r.region), isPartOf: courseRef(),
        hasPart: course.byRegion(r.region).map(lessonRef),
      });
    } else if (r.path === '/atlas/') {
      // The atlas collects the views of the countries, in the order the page lists them.
      graph.push({ ...webPage(url, r.title, r.description), '@type': 'CollectionPage' }, {
        '@type': 'ItemList', name: T.shellAllCountriesAZ({ n: sov.length }), numberOfItems: sov.length,
        itemListElement: sov.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: SITE + atlasUrl(c) })),
      });
    } else {
      graph.push(webPage(url, r.title, r.description));
    }
    graph.push(breadcrumbLd(crumbsFor(r)));
    return { '@context': 'https://schema.org', '@graph': graph };
  }

  function headBlock({ title, description, canonical, url, noindex, ld }) {
    const json = JSON.stringify(ld).replace(/</g, '\\u003c');
    return [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(description)}">`,
      noindex ? '<meta name="robots" content="noindex,follow">' : null,
      `<link rel="canonical" href="${canonical}">`,
      '<meta property="og:type" content="website">',
      `<meta property="og:locale" content="${L.ogLocale}">`,
      `<meta property="og:site_name" content="${esc(T.siteName)}">`,
      `<meta property="og:title" content="${esc(title)}">`,
      `<meta property="og:description" content="${esc(description)}">`,
      `<meta property="og:url" content="${url}">`,
      `<meta property="og:image" content="${OG_IMAGE}">`,
      '<meta property="og:image:width" content="1200">',
      '<meta property="og:image:height" content="630">',
      `<meta property="og:image:alt" content="${esc(T.shellShareAlt)}">`,
      '<meta name="twitter:card" content="summary_large_image">',
      `<meta name="twitter:title" content="${esc(title)}">`,
      `<meta name="twitter:description" content="${esc(description)}">`,
      `<meta name="twitter:image" content="${OG_IMAGE}">`,
      `<meta name="twitter:image:alt" content="${esc(T.shellShareAlt)}">`,
      `<script type="application/ld+json">${json}</script>`,
      speculationTag,
    ].filter(Boolean).join('\n') + '\n';
  }

  // The block must not contain a <section>: the strip pattern above ends at the first </section>.
  function shellBlock({ h1, intro, extra = '', links }) {
    if (/<\/?section\b/.test(extra)) fail(`shell content for "${h1}" contains a <section>`);
    const li = links.items.map((i) => `<li><a href="${esc(i.href)}">${esc(i.label)}</a></li>`).join('');
    return `\n<section class="seo-shell">\n<h1>${esc(h1)}</h1>\n<p>${esc(intro)}</p>\n${extra}<nav class="seo-shell__links" aria-label="${esc(links.label)}"><ul>${li}</ul></nav>\n</section>\n`;
  }

  // A page is rendered with unprefixed addresses, then put in its language: links, hreflang, the picker.
  // The shell's own words in the page's language, and the one figure it prints before the game starts: the
  // scale bar's "1,000 km", written as the game writes a length in that language.
  const base = L.isDefault ? SHELL : localiseShellText(SHELL, L.t).replace(/(<span id="scalebar-km">)[^<]*(<\/span>)/, (_, a, z) => `${a}${esc(F.unit(1000, 'kilometer'))}${z}`);
  function render(page) {
    let h = sub(base, /<!--[\s\S]*?-->\n?/g, () => ''); // design notes stay in source
    h = sub(h, /<html lang="[^"]*">/, () => `<html lang="${locale}">`);
    h = sub(h, /<title>[\s\S]*?<\/title>\n?/, () => '\u0000HEAD\u0000');
    for (const rx of MANAGED_HEAD) h = sub(h, rx, () => '');
    h = sub(h, '\u0000HEAD\u0000', () => headBlock(page));
    h = sub(h, MAIN, (_, open, inner, close) => `${open}${shellBlock(page)}${inner.replace(OLD_BLOCK, '').trim()}${close}`);
    // Reserve the home sheet's space before the first module or WebGL frame.
    if (page.path === '/') h = h.replace('id="panel"', 'id="panel" data-tone="home"');
    h = localizeLinks(h, locale);
    if (!page.noindex) h = sub(h, /(<link rel="canonical" href="[^"]*">\n)/, (m) => `${m}${hreflangTags(page.path)}\n`);
    return setPicker(h, page.path, locale);
  }

  // ---------- 1. Routes ----------
  const pages = [];
  for (const r of routes) {
    const url = SITE + r.path;
    pages.push({
      path: r.path, kind: 'route', title: r.title, description: r.description, canonical: url, url, noindex: !!r.noindex,
      ld: routeLd(r), h1: r.h1, intro: r.intro, extra: extraFor(r), links: related(r),
    });
  }

  // ---------- 2. Lesson shells ----------
  // One page per lesson of the course, made the way the atlas shells are but indexable and self-canonical:
  // the game serves the lesson at the same address.
  course.lessons.forEach((l, i) => {
    const members = l.iso3.map((iso) => all.get(iso));
    const refs = members.map(countryRef);
    const n = members.length;
    const url = SITE + l.path;
    const title = fit(60, tiers(T.lessonTitle, { lesson: l.name, n }));
    const descs = tiers(T.lessonDesc, { number: l.number, total: course.total, countries: refs });
    // The last tier is the lead alone: used when nothing longer fits.
    const description = descs.slice(0, -1).find((d) => d.length <= 160) ?? descs.at(-1);
    const intro = T.lessonIntro({ number: l.number, total: course.total, countries: refs, group: l.group, groupEn: courseEn.lessons[i].group, place: place(l.region) });
    const prev = course.lessons[l.number - 2], next = course.lessons[l.number];
    const region = byPath.get(learnUrl(l.region));
    const crumbs = [[T.siteName, '/'], [byPath.get(LEARN).h1, LEARN], [region.h1, region.path], [l.name, l.path]];
    const extra = `<h2>${esc(T.lessonCountriesHeading)}</h2>\n<ul class="seo-shell__list seo-shell__list--lesson">${members.map((c) => `<li>${c.flag ? flagImg(c, 32, 24) : ''}<a href="${countryUrl(c)}">${esc(c.name)}</a>${c.capital ? T.lessonCapital({ c: countryRef(c) }) : ''}</li>`).join('')}</ul>\n`;
    pages.push({
      path: l.path, kind: 'lesson', title, description, canonical: url, url, noindex: false, h1: l.name, intro, extra,
      ld: {
        '@context': 'https://schema.org',
        '@graph': [
          webPage(url, title, description, { mainEntity: { '@id': `${url}#lesson` } }),
          {
            ...lessonRef(l), description, learningResourceType: 'lesson', educationalUse: 'instruction', isAccessibleForFree: true, inLanguage: locale,
            teaches: T.lessonTeaches({ countries: refs }),
            about: members.map((c) => ({ '@type': 'Country', '@id': `${SITE}${countryUrl(c)}#country`, name: c.name })),
            spatialCoverage: placeLd(l.region), isPartOf: courseRef(), provider: AUTHOR,
          },
          breadcrumbLd(crumbs),
        ],
      },
      links: {
        label: T.shellMoreLessons,
        items: [
          ...(prev ? [Lk(prev.path, T.lessonPrevious({ lesson: prev.name }))] : []),
          ...(next ? [Lk(next.path, T.lessonNext({ lesson: next.name }))] : []),
          Lk(region.path, T.lessonRegionAll({ h1: region.h1, n: course.byRegion(l.region).length })),
          Lk(LEARN, T.shellWholeCourse({ total: course.total })),
          ...regionQuizzes((x) => x.region === l.region && x.mode === 'find').map((p) => Lk(p)),
        ],
      },
    });
  });

  // ---------- 3. Atlas country shells ----------
  // The atlas view of one country: the game with that country on the globe. An indexable page of its own
  // (its own canonical, the hreflang set, in the sitemap), and not a second country page: where the country
  // page is a sheet of facts, this block says where the country sits on the globe (region, hemispheres, the
  // position of its capital, how far it reaches) and which countries lie around it, each a link to that
  // country's own atlas view. Every word is a label or sentence the catalogs already have; the figures are
  // the data's. The app replaces the block with the globe when it starts.
  const atlasLabel = (c) => T.atlasH1({ c: countryRef(c) });
  const row = (label, value) => `<li>${esc(label)}${esc(F.colon)}${value}</li>`;
  function atlasExtra(c) {
    const e = enc[c.iso3], x = e.extremes, h = e.hemispheres;
    const where = [
      row(T.labelRegion, `<a href="${regionUrl(c.region)}">${esc(c.regionName)}</a> · <a href="${subregionPath(c.subregion)}">${esc(c.subregionName)}</a>`),
      h ? row(T.whereHemispheres, T.whereHemisphereList({ main: h.main, extra: h.all.length > h.main.length ? h.all.filter((k) => !h.main.includes(k)) : [] }).replace(/<br>/g, ' ')) : '',
      c.capital && c.capitalLatLng ? row(T.labelCapital, `${esc(c.capital)}, ${T.figLatLng(c.capitalLatLng, 2)}`) : '',
      ...(x ? [row(T.whereNorth, T.figLat(x.north, 2)), row(T.whereSouth, T.figLat(x.south, 2)), row(T.whereWest, T.figLng(x.west, 2)), row(T.whereEast, T.figLng(x.east, 2)), row(T.whereSpan, T.whereAbout({ km: x.spanNorthSouthKm }))] : []),
    ].filter(Boolean).join('');
    // Around it: the countries it shares a land border with, nearest capital first, or the nearest capitals
    // of a country without a land border. Each opens that country's atlas view.
    // The link is that view's own heading, a question ("Where is Jamaica?"): the distance follows it without
    // the colon a plain label takes.
    const after = (label) => (/[?？]\s*$/.test(label) ? ' ' : esc(F.colon));
    const item = (o, km) => `<li><a href="${atlasUrl(o)}">${esc(atlasLabel(o))}</a>${km != null ? `${after(atlasLabel(o))}${T.figKm(km)}${c.capital && o.capital ? ` (${T.nbCapitals({ from: esc(c.capital), to: esc(o.capital), measured: true })})` : ''}` : ''}</li>`;
    const land = e.neighbours.filter((n) => n.sovereign && all.get(n.iso3)?.sovereign);
    const near = land.length || c.borders.length ? [] : (e.nearestCapitals ?? []).filter((n) => all.get(n.iso3)?.sovereign);
    const around = land.length
      ? `<h2>${esc(T.neighboursHeading)}</h2>\n<p>${esc(F.capital(T.neighboursSub({ n: land.length, others: 0 })))}</p>\n<ul class="seo-shell__list">${land.map((n) => item(all.get(n.iso3), n.capitalKm ?? null)).join('')}</ul>\n`
      : near.length ? `<h2>${esc(T.neighboursHeading)}</h2>\n<p>${esc(T.nbNone)}</p>\n<ul class="seo-shell__list">${near.map((n) => item(all.get(n.iso3), n.km)).join('')}</ul>\n` : '';
    return `<p>${esc(byPath.get('/atlas/').intro)}</p>\n<h2>${esc(T.whereHeading)}</h2>\n<ul class="seo-shell__list">${where}</ul>\n${around}`;
  }
  // In the English order whatever the language, so the files are written in the same order every time.
  for (const c of [...sov].sort((a, b) => a.en.localeCompare(b.en, 'en'))) {
    const p = atlasUrl(c);
    if (byPath.has(p)) fail(`atlas slug ${c.slug} collides with a route`);
    const me = countryRef(c);
    // The view answers "Where is <country>?": that question is its heading, leads its title (the longest
    // version that fits 60 characters) and opens its description. The country page answers "what is it?".
    const h1 = T.atlasH1({ c: me });
    const title = fit(60, tiers(T.atlasTitle, { c: me }));
    const description = fit(160, tiers(T.atlasDesc, { c: me }));
    const intro = T.atlasIntro({ c: me, place: placeOf(c, L) });
    const crumbs = [[T.siteName, '/'], [T.navAtlas, '/atlas/'], [c.name, p]];
    const lesson = lessonOf.get(c.iso3);
    pages.push({
      path: p, kind: 'atlas', title, description, canonical: SITE + p, url: SITE + p, noindex: false, h1, intro, extra: atlasExtra(c),
      ld: {
        '@context': 'https://schema.org',
        '@graph': [
          // Named by its heading, and about the country its country page describes (that page's Country node).
          webPage(SITE + p, h1, description, { about: { '@id': `${SITE}${countryUrl(c)}#country` } }),
          breadcrumbLd(crumbs),
        ],
      },
      links: {
        label: T.atlasMore({ c: me }),
        items: [
          Lk(countryUrl(c), T.atlasCountryLink({ c: me })),
          Lk(subregionPath(c.subregion), T.countriesOfThe({ place: subregionPlace(c.subregion, L) })),
          Lk(regionUrl(c.region), T.countriesOfThe({ place: place(c.region) })),
          ...regionQuizzes((x) => x.region === c.region && x.mode === 'find').map((q) => Lk(q)),
          Lk(lesson.path, T.atlasLesson({ number: lesson.number, lesson: lesson.name })),
          Lk('/atlas/', T.navAtlas),
        ],
      },
    });
  }

  for (const p of pages) await writePage(OUT_L, p.path, render(p));

  // ---------- 4a. The pages written by hand ----------
  // The iPhone app's help page and privacy policy, and the site's own privacy page: written by hand in every
  // language and copied into this folder by build.py. Here each gets the hreflang set and the language picker
  // (finishOwnPage in tools/i18n/pages.mjs adds those and nothing else). The site map names the app's two by
  // their own <title>, under the h1 of the help page, and the privacy page by its h1.
  const ownPages = new Map();
  if (HAS_OWN) {
    for (const p of OWN_PAGES) {
      const file = path.join(OUT_L, p, 'index.html');
      if (!(await exists(file))) fail(`${localePath(locale, p)} is not in the build: a hand-written page exists in every language (${ownPageSource(p, L.isDefault ? null : locale)})`);
      let html;
      try { html = finishOwnPage(await readFile(file, 'utf8'), { url: p, locale, label: L.t('lang.label') }); } catch (err) { fail(err.message); }
      await writeFile(file, html);
      const text = (rx) => unescText((html.match(rx)?.[1] ?? '').replace(/<[^>]+>/g, '')).trim();
      const page = { title: text(/<title>([\s\S]*?)<\/title>/), h1: text(/<h1[^>]*>([\s\S]*?)<\/h1>/) };
      if (!page.title || !page.h1) fail(`${localePath(locale, p)}: no title or no h1`);
      ownPages.set(p, page);
    }
  }

  // ---------- 4b. The HTML site map ----------
  // One static page with a link to every sitemap URL of this language, grouped the way the site is. It is made
  // from the same `entries` as sitemap.xml, so the two cannot disagree (verify.mjs compares them). Country pages
  // come first: this is the page that puts all 195 one link away, A to Z.
  {
    const C = makeChrome(L);
    const pairs = pairsEn.map((x) => ({ path: x.path, a: countryRef(all.get(x.a.iso3)), b: countryRef(all.get(x.b.iso3)) }));
    const label = new Map([['/', T.siteMapHome], ['/countries/', T.siteMapCountries], [LISTS_INDEX, T.navAllLists], [COMPARE_INDEX, T.siteMapComparisons]]);
    for (const r of routes) if (!label.has(r.path)) label.set(r.path, r.h1);
    for (const l of course.lessons) label.set(l.path, T.siteMapLesson({ number: l.number, lesson: l.name }));
    for (const r of REGIONS) label.set(regionUrl(r), T.countriesOfThe({ place: place(r) }));
    for (const s of SUBREGIONS) label.set(s.path, T.countriesOfThe({ place: subregionPlace(s.key, L) }));
    for (const c of sov) label.set(countryUrl(c), c.name);
    for (const c of sov) label.set(atlasUrl(c), atlasLabel(c));
    for (const l of LISTS) label.set(listPath(l.slug), listLabel(T, l));
    for (const x of pairs) label.set(x.path, T.pairVs({ a: x.a, b: x.b }));
    label.set(LANGUAGES_INDEX, T.siteMapLanguages).set(CURRENCIES_INDEX, T.siteMapCurrencies).set(ORGANISATIONS_INDEX, T.siteMapOrganisations);
    // A language or a currency stands alone here, so its name takes a capital ("Español", "Euro (EUR)").
    for (const h of langHubs) label.set(h.path, L.heading(L.languageName(h.name)));
    const curCode = new Map(sov.flatMap((c) => enc[c.iso3].currencies.map((x) => [x.name, x.code])));
    for (const h of curHubs) label.set(h.path, L.heading(T.currencyLabel({ currency: { name: L.currencyName({ code: curCode.get(h.name), name: h.name }), en: h.name, code: curCode.get(h.name) } })));
    for (const o of ORGANISATIONS) label.set(o.path, T[`orgName_${o.id}`]);
    for (const [p, page] of ownPages) label.set(p, p === PRIVACY ? page.h1 : page.title);

    const listed = [...entries.keys()].filter((p) => p !== SITE_MAP);
    const left = new Set(listed);
    const take = (paths) => paths.filter((p) => left.delete(p));
    // A to Z as the language sorts the names it prints; English keeps the order of the URL contract.
    const byLabel = (paths) => (L.isDefault ? paths : [...paths].sort((a, b) => F.compare(label.get(a), label.get(b))));
    const flagOf = new Map(sov.map((c) => [countryUrl(c), c]));
    const sections = [
      { id: 'countries', title: T.siteMapSection_countries, paths: take(sov.map(countryUrl)) },
      { id: 'regions', title: T.siteMapSection_regions, paths: take(['/countries/', ...REGIONS.flatMap((r) => [regionUrl(r), ...subregionsOf(r).map((s) => s.path)])]) },
      // The games and the pages about the site: the routes, then the privacy page beside About.
      { id: 'games', title: T.siteMapSection_games, paths: take([...routes.filter((r) => !r.region && r.view !== 'learn').map((r) => r.path), ...(ownPages.has(PRIVACY) ? [PRIVACY] : [])]) },
      // The atlas view of each country, in the order of the country list above.
      { id: 'atlas', title: T.navAtlas, paths: take(sov.map(atlasUrl)) },
      { id: 'region-quizzes', title: T.siteMapSection_regionQuizzes, paths: take(REGION_QUIZ.map((r) => r.path)) },
      { id: 'course', title: T.siteMapSection_course, paths: take([LEARN, ...LEARN_REGIONS, ...course.lessons.map((l) => l.path)]) },
      { id: 'lists', title: T.siteMapSection_lists, paths: take([LISTS_INDEX, ...LISTS.map((l) => listPath(l.slug))]) },
      { id: 'compare', title: T.siteMapSection_compare, paths: take([COMPARE_INDEX, ...byLabel(pairs.map((x) => x.path))]) },
      { id: 'languages', title: T.siteMapSection_languages, paths: take([LANGUAGES_INDEX, ...byLabel(langHubs.map((h) => h.path))]) },
      { id: 'currencies', title: T.siteMapSection_currencies, paths: take([CURRENCIES_INDEX, ...byLabel(curHubs.map((h) => h.path))]) },
      { id: 'organisations', title: T.siteMapSection_organisations, paths: take([ORGANISATIONS_INDEX, ...byLabel(ORGANISATIONS.map((o) => o.path))]) },
      // The iPhone app's help page and privacy policy, under the name the help page gives the app.
      { id: 'app', title: ownPages.get(APP_HELP)?.h1 ?? '', paths: take(APP_PAGES.filter((p) => ownPages.has(p))) },
    ].filter((x) => x.paths.length);
    if (left.size) fail(`the site map has no section for ${left.size} sitemap URLs (first: ${[...left][0]})`);
    for (const p of listed) if (!label.has(p)) fail(`the site map has no label for ${p}`);

    const item = (p) => {
      const c = flagOf.get(p);
      return `<li><a href="${p}">${c?.flag ? `<img src="${flagUrl(c)}" width="28" height="21" alt="" loading="lazy">` : ''}<span>${esc(label.get(p))}</span></a></li>`;
    };
    const url = SITE_MAP;
    const title = T.siteMapTitle;
    // The counts are of the pages this page links: a language or currency page with a single country is not among them.
    const linkedIn = (id) => Math.max(0, (sections.find((x) => x.id === id)?.paths.length ?? 0) - 1);
    const counts = { lessons: course.total, countries: sov.length, lists: LISTS.length, comparisons: pairs.length };
    const desc = HAS_HUBS
      ? T.siteMapDesc({ ...counts, languages: linkedIn('languages'), currencies: linkedIn('currencies'), organisations: linkedIn('organisations') })
      : T.siteMapDescShort(counts);
    const crumbItems = [[T.siteName, '/'], [T.navSiteMap, url]];
    const jsonld = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', '@id': SITE + url, url: SITE + url, name: T.siteMapH1, description: desc, inLanguage: locale, isPartOf: C.webSite },
        staticCrumbLd(crumbItems),
      ],
    };
    const lead = (HAS_HUBS ? T.siteMapLead : T.siteMapLeadShort)({ pages: listed.length, countries: sov.length, lessons: course.total });
    const html = `${C.head({ title, desc, url, jsonld })}
${C.mast(null)}
<main class="page">
${C.crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>${esc(T.siteMapH1)}</span><span>${esc(T.siteMapPages({ n: listed.length }))}</span></div>
<div class="tb-body"><h1 class="l">${esc(T.siteMapH1)}</h1><p class="deck">${esc(T.siteMapDeck)}</p></div>
</header>
<div class="grid">
<section class="prose measure wide"><p class="lead">${esc(lead)} ${T.siteMapXml({ href: '/sitemap.xml' })}</p><ul class="regions">${sections.map((x) => `<li><a href="#${x.id}">${esc(x.title)} <span class="num">${x.paths.length}</span></a></li>`).join('')}</ul></section>
${sections.map((x) => `<section class="reg wide" id="${x.id}"><h2 class="h2">${esc(x.title)} <small class="num">${x.paths.length}</small></h2><ul class="clist">${x.paths.map(item).join('')}</ul></section>`).join('\n')}
</div>
</main>
${C.colophon}`;
    await writePage(OUT_L, SITE_MAP, C.finish(html, { url }));
  }

  const fell = [...L.fallbacks].map(([name, k]) => `${name} ×${k}`);
  if (fell.length) console.error(`warning: ${fell.length} catalog functions of ${locale} threw and were answered in English: ${fell.slice(0, 8).join(', ')}${fell.length > 8 ? ' …' : ''}`);
  return { L, routes, byPath, course, sov, pages };
}

// ---------- 4. The pages of the sitemap ----------
// The same paths in every language. The reference pages are listed when they have been built into this folder;
// a language or currency page with a single country is listed like the rest. What a page's <lastmod> is, is
// decided once every page is written (4c): the day the page last changed, not the day of this build.
//
// The country pages come from the sitemap the encyclopedia step wrote: one <urlset> at /sitemap.xml. When
// this script runs again on a folder it has already finished, that file is the index it wrote, and the same
// entries are read from the English file.
const readIfThere = async (rel) => ((await exists(path.join(OUT, rel))) ? readFile(path.join(OUT, rel), 'utf8') : '');
let prevSitemap = await readIfThere(SITEMAP_INDEX.slice(1));
if (/<sitemapindex[\s>]/.test(prevSitemap)) prevSitemap = await readIfThere(sitemapPath(DEFAULT_LOCALE).slice(1));
const prev = [...prevSitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({ loc: m[1].match(/<loc>([^<]+)<\/loc>/)?.[1] })).filter((e) => e.loc?.startsWith(`${SITE}/countries/`));
if (!prev.length) console.error('warning: no encyclopedia sitemap entries found in <dist>/sitemap.xml; writing routes only');

const countryUrlEn = (c) => `/countries/${slug(c.name)}/`;
const byCountryPath = new Map(sovEn.map((c) => [countryUrlEn(c), c]));
const regionPaths = new Set(REGIONS.map(regionUrl));
const subregionPaths = new Set(SUBREGIONS.map((s) => s.path));
const lessonPaths = new Set(courseEn.lessons.map((l) => l.path));
const listPaths = new Set([LISTS_INDEX, ...LISTS.map((l) => listPath(l.slug))]);
const hubIndexes = new Set([LANGUAGES_INDEX, CURRENCIES_INDEX, ORGANISATIONS_INDEX]);
const priority = (p) => {
  if (p === '/') return '1.0';
  if ([...CORE, ...HUBS, LEARN, '/atlas/', '/countries/'].includes(p)) return '0.8';
  if (regionPaths.has(p) || parentOf.has(p) || listPaths.has(p)) return '0.7';
  if (hubIndexes.has(p)) return '0.6';
  if (subregionPaths.has(p) || byCountryPath.has(p) || lessonPaths.has(p)) return '0.6';
  if (p.startsWith(COMPARE_INDEX) && p !== COMPARE_INDEX) return '0.4';
  return '0.5';
};
const entries = new Map(); // unprefixed path -> { path, priority }
const add = (p) => { if (!entries.has(p)) entries.set(p, { path: p, priority: priority(p) }); };
for (const r of ROUTES) if (!r.noindex) add(r.path);
for (const l of courseEn.lessons) add(l.path);
for (const e of prev) add(e.loc.slice(SITE.length));
for (const p of refPaths) add(p);
// The atlas view of every country.
for (const c of sovEn) add(`/atlas/${slug(c.name)}/`);
// The pages written by hand, where the build has them.
if (HAS_OWN) for (const p of OWN_PAGES) add(p);
add(SITE_MAP);

// ---------- 1 to 3 and 4b, per language ----------
const built = new Map();
for (const locale of LOCALES) built.set(locale, await buildLocale(locale, entries));
const EN = built.get(DEFAULT_LOCALE);
const { T: TEN, F: FEN } = EN.L;
const byPath = EN.byPath, course = EN.course, sov = EN.sov;

// ---------- The 404 page: the words of its Contact and Privacy links ----------
// One 404.html serves every language and puts itself in the language of the address when it loads, from the
// game catalog. Contact and Privacy are words of the page catalogs, which it cannot load, so they are written
// into it here for every language. English is the page as written.
{
  const file = path.join(OUT, '404.html');
  if (await exists(file)) {
    const html = await readFile(file, 'utf8');
    const SLOT = '<script type="application/json" id="words">{}</script>';
    const filled = /<script type="application\/json" id="words">[^<]*<\/script>/;
    if (!filled.test(html)) fail('404.html has no <script type="application/json" id="words"> for the words of its Contact and Privacy links');
    for (const [word, text] of [['contact', TEN.navContact], ['privacy', TEN.navPrivacy]]) {
      if (!html.includes(` data-word="${word}">${esc(text)}</a>`)) fail(`404.html: its ${word} link does not read "${text}", the English catalog's word`);
    }
    const words = Object.fromEntries(LOCALES.filter((l) => l !== DEFAULT_LOCALE).map((l) => [l, { contact: built.get(l).L.T.navContact, privacy: built.get(l).L.T.navPrivacy }]));
    await writeFile(file, html.replace(filled, () => SLOT.replace('{}', () => JSON.stringify(words).replace(/</g, '\\u003c'))));
  }
}

// ---------- 4c. The sitemaps: an index at /sitemap.xml and one file per language ----------
// Each language's file lists its pages, every URL with its hreflang alternates and its image. The English
// file also lists the one file of the whole site, the EntityMap page. robots.txt names the index.
const TOTAL_URLS = entries.size * LOCALES.length;
if (entries.size + 1 > MAX_URLS) fail(`${entries.size} pages in one language: a sitemap file holds ${MAX_URLS} URLs at most, split the language's file`);
const imageFor = (p) => {
  if (p === '/') return OG_IMAGE;
  const c = byCountryPath.get(p);
  return c?.flag ? `${SITE}/${c.flag}` : null;
};
const xmlEsc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// <lastmod>: the day each page last changed. Every page of every language is in the folder now; each is
// hashed and compared with the record of the build that is live (tools/seo/lastmod.json, see lastmod.mjs).
// A page with the recorded hash keeps the recorded date; a changed or a new page carries the day of this
// build. One date per page per language: a translation that changed does not move the other versions.
const stamp = await lastmodStamper(OUT, BUILD_DATE);
const stamps = new Map(); // the page's address in its language -> { lastmod, state }
for (const locale of LOCALES) for (const e of entries.values()) stamps.set(localePath(locale, e.path), await stamp(localePath(locale, e.path)));
// The EntityMap page (tools/entitymap, the step after this one) is one file for the whole site: a single
// English URL without alternates, with the priority and change frequency its standard asks for. That step
// writes the page and then dates this entry (restampEntry); until then it carries the date of the page that
// is in the folder, or today's when there is none yet.
const entityMapStamp = await stamp(ENTITY_MAP_HTML);
const ENTITY_MAP_URL = `  <url><loc>${SITE}${ENTITY_MAP_HTML}</loc><lastmod>${entityMapStamp.lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`;
const alternatesXml = (p) => alternateUrls(p).map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${xmlEsc(href)}"/>`).join('');
const urlXml = (locale, e) => {
  const img = imageFor(e.path);
  return `  <url><loc>${xmlEsc(SITE + localePath(locale, e.path))}</loc><lastmod>${stamps.get(localePath(locale, e.path)).lastmod}</lastmod><priority>${e.priority}</priority>${img ? `<image:image><image:loc>${xmlEsc(img)}</image:loc></image:image>` : ''}${alternatesXml(e.path)}</url>`;
};
// In the index each file carries the newest date among its pages.
const newestOf = (locale) => [...[...entries.values()].map((e) => stamps.get(localePath(locale, e.path)).lastmod), ...(locale === DEFAULT_LOCALE ? [entityMapStamp.lastmod] : [])].sort().pop();
const sitemapFiles = LOCALES.map((locale) => ({ locale, path: sitemapPath(locale), lastmod: newestOf(locale), urls: [...[...entries.values()].map((e) => urlXml(locale, e)), ...(locale === DEFAULT_LOCALE ? [ENTITY_MAP_URL] : [])] }));
for (const f of sitemapFiles) await writeFile(path.join(OUT, f.path.slice(1)), urlsetXml(f.urls));
await writeFile(path.join(OUT, SITEMAP_INDEX.slice(1)), indexXml(sitemapFiles.map((f) => ({ loc: SITE + f.path, lastmod: f.lastmod }))));
const stampCount = (state) => [...stamps.values()].filter((x) => x.state === state).length;
const lastmodLine = `lastmod: ${stampCount('kept')} pages as recorded, ${stampCount('changed')} changed and ${stampCount('new')} new dated ${BUILD_DATE} (the record is the build that is live; after deploying this one run: node tools/seo/lastmod.mjs record ${path.relative(process.cwd(), OUT) || '.'})`;

const CRAWLERS = [
  'Googlebot', 'Bingbot', 'DuckDuckBot', 'Applebot',
  'OAI-SearchBot', 'ChatGPT-User', 'GPTBot',
  'Claude-SearchBot', 'Claude-User', 'ClaudeBot',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot-Extended', 'CCBot',
];
const robots = `# World Survey, a geography game on a 3D globe: ${SITE}/
# Every public page may be crawled. Pages that should stay out of search results say so with
# <meta name="robots" content="noindex">, so nothing is disallowed here.
# Summary for language models: ${SITE}/llms.txt

User-agent: *
Allow: /

${CRAWLERS.map((ua) => `User-agent: ${ua}\nAllow: /\n`).join('\n')}
Sitemap: ${SITE}/sitemap.xml
${ENTITY_MAP_ROBOTS}
`;
await writeFile(path.join(OUT, 'robots.txt'), robots);

// ---------- 5. llms.txt and llms-full.txt (English) ----------
// llms.txt stays a short map (about 15 KB at most): what the site is, one line per page family, where the data
// comes from. The 195 country lines live in llms-full.txt. Both are published in English only; llms.txt names
// the language entry points.
const unesc = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
async function pageDesc(urlPath) {
  const f = path.join(OUT, urlPath, 'index.html');
  if (!(await exists(f))) fail(`${urlPath} not found in <dist>; run the encyclopedia (and reference) steps first`);
  const d = (await readFile(f, 'utf8')).match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (!d) fail(`${urlPath} has no meta description`);
  return unesc(d);
}
const allEn = new Map(cj.countries.map((c) => [c.iso3, c]));
const wbSource = encDoc.sources.find((s) => /World Bank/.test(s.name));
const wbUpdated = wbSource?.apiLastUpdated;
const retrieved = cj.sources[0]?.retrieved;
const fallbackIso = (cj.sources.find((s) => /fallback/.test(s.what))?.what.split(':')[1] ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const fallbackSov = fallbackIso.filter((i) => allEn.get(i)?.sovereign).map((i) => allEn.get(i).name);
const regionCounts = REGIONS.map((r) => `${r} ${sovEn.filter((c) => c.region === r).length}`).join(', ');
const md = (label, href, note) => `- [${label}](${href}): ${note}`;
const listed = (paths) => paths.map((p) => md(byPath.get(p).h1, SITE + p, byPath.get(p).description));
const shortH1En = (p) => EN.L.t(`route.hl.${hlSlug(p)}.name`);
const REGION_MODES = [...new Set(REGION_QUIZ.map((r) => r.mode))];
// Lists and comparisons are described from their own built pages, and only when they are in this folder.
// The lists made from the facts registry are named, not described: a ranking whose address is its name
// (countries-by-birth-rate) goes by the pattern, any other list gets its own link.
const labelEn = (l) => listLabel(TEN, l);
const factLists = LISTS.filter((l) => l.fact);
const byPattern = factLists.filter((l) => l.slug === `countries-by-${slug(TEN.llmsRankingName({ label: labelEn(l) }))}`);
const moreRankings = byPattern.length ? `\n${TEN.llmsMoreRankings({ n: byPattern.length, names: byPattern.map((l) => TEN.llmsRankingName({ label: labelEn(l) })).join(', '), pattern: `${SITE}/lists/countries-by-<measure>/`, others: factLists.filter((l) => !byPattern.includes(l)).map((l) => `[${labelEn(l)}](${SITE}${listPath(l.slug)})`).join(', ') })}\n` : '';
let referenceSection = '';
if (HAS_REFERENCE && !refMissing.length) {
  const example = pairsEn.find((x) => x.path.includes('peru')) ?? pairsEn[0];
  referenceSection = `## Lists

${md('All lists', SITE + LISTS_INDEX, await pageDesc(LISTS_INDEX))}
${(await Promise.all(LISTS.filter((l) => l.group === 'core').map(async (l) => md(labelEn(l), SITE + listPath(l.slug), await pageDesc(listPath(l.slug)))))).join('\n')}
${moreRankings}
## Compare

${md('Compare countries', SITE + COMPARE_INDEX, await pageDesc(COMPARE_INDEX))}

Each pair of the 195 countries that share a land border has a page at ${SITE}/compare/<a>-vs-<b>/, with the two country names in alphabetical order (for example ${SITE}${example.path}): ${pairsEn.length} pairs.

${TEN.llmsHubsHeading}

${TEN.llmsLanguages({ url: SITE + LANGUAGES_INDEX, n: langHubs.length })}
${TEN.llmsCurrencies({ url: SITE + CURRENCIES_INDEX, n: curHubs.length })}
${TEN.llmsOrganisations({ url: SITE + ORGANISATIONS_INDEX, n: ORGANISATIONS.length, names: ORGANISATIONS.map((o) => TEN[`orgName_${o.id}`]).join(', ') })}

`;
}
// The entry points, one per language, each named in its own language and described in English.
const englishName = new Intl.DisplayNames(['en'], { type: 'language' });
const languagesSection = `${TEN.llmsLanguagesHeading}

${TEN.llmsLanguagesIntro}

${LOCALES.map((l) => `- [${LOCALE_NAMES[l]}](${SITE}${localePath(l, '/')}): ${TEN.llmsLanguageEntry({ name: englishName.of(l), prefix: l === DEFAULT_LOCALE ? null : `/${l}/` })}`).join('\n')}

`;

const llms = `# World Survey

> A free geography game on a 3D relief globe, made by Aimantas. Players find countries, pin capitals, match flags and compare country statistics, and every answer is given on the globe. It also has a static atlas with a page for each of the 195 countries. No account and no ads; progress stays in the player's browser.

World Survey covers 195 countries: the 193 member states of the United Nations plus the two UN observer states, Vatican City and Palestine (${regionCounts}). Every game mode, quiz region, lesson, country, list and comparison has its own address, and every address ends with a slash. Statistics are the latest World Bank value for each country, so years can differ between countries; every figure on the country pages shows its year.

## Game modes

${listed(['/', ...CORE]).join('\n')}
${HUBS.filter((h) => byPath.get(h).which !== 'higherlower').map((h) => listed([h, ...CHOOSER_KIDS[byPath.get(h).which]]).join('\n')).join('\n')}
${HUBS.filter((h) => byPath.get(h).which === 'higherlower').map((h) => `${listed([h])[0]} By measure: ${HL.map((p) => `[${shortH1En(p)}](${SITE}${p})`).join(', ')}.`).join('\n')}
${listed(['/atlas/']).join('\n')}

## Quizzes by region

${TEN.llmsCount({ n: REGION_MODES.length })} of the quizzes have a page for each region, at ${SITE}/play/<quiz>/<region>/ with the region as europe, asia, africa, americas or oceania. Each page lists the countries it asks.

${REGION_MODES.map((m) => `- ${byPath.get(modePath(m)).h1} (${TEN.shellPlainTitle({ title: byPath.get(modePath(m)).title })}): ${REGION_QUIZ.filter((r) => r.mode === m).map((r) => `[${r.region}](${SITE}${r.path})`).join(', ')}`).join('\n')}

## Field course

${listed([LEARN, ...LEARN_REGIONS]).join('\n')}

The course has ${course.total} lessons of four to six neighbouring countries. Each lesson has a page at ${SITE}/learn/<lesson>/ (for example ${SITE}${course.lessons[0].path}) naming its countries with their flags and capitals.

## Country encyclopedia

${md('Countries of the world', `${SITE}/countries/`, await pageDesc('/countries/'))}
${(await Promise.all(REGIONS.map(async (r) => md(r, SITE + regionUrl(r), await pageDesc(regionUrl(r)))))).join('\n')}

Each region page links its subregions, such as ${SITE}${subregionPath('Caribbean')}.

Every country has a page at ${SITE}/countries/<name>/ (for example ${SITE}/countries/peru/) with a locator map, flag, capital, population, area, neighbours, World Bank figures with their year, rankings and sources.

${referenceSection}${languagesSection}## Data sources

- [Natural Earth](https://www.naturalearthdata.com/): 1:50m country boundaries (packaged as world-atlas 2.0.2), 1:10m populated places for capital positions, 1:50m relief imagery and marine area names. Public domain.
- [world-countries 5.1.0 (mledoze/countries)](https://github.com/mledoze/countries): country names, official names, codes, regions, area, land borders, languages, currencies, calling codes and demonyms. Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).
- [World Bank World Development Indicators](https://data.worldbank.org/): population, GDP, GDP per capita, life expectancy, urban population, forest area, population growth, internet use and fertility, and from a later retrieval ${TEN.llmsSourceWb}; the latest value per country, with its year${wbUpdated ? ` (data as updated by the World Bank on ${wbUpdated}${factsDoc.sources.wdi.apiLastUpdated ? ` and ${factsDoc.sources.wdi.apiLastUpdated}` : ''})` : ''}. CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
${TEN.llmsSourceWgi({ updated: factsDoc.sources.wgi.apiLastUpdated })}
- [Wikidata](https://www.wikidata.org/): capital position where Natural Earth has no point${fallbackSov.length ? ` (${FEN.list(fallbackSov)} among the 195)` : ''}${TEN.llmsWikidataExtra({ date: factsDoc.sources.wikidata.retrieved })}. CC0 1.0.
- [flag-icons 7.6.0](https://github.com/lipis/flag-icons): flags. MIT.
- [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/): globe elevation. GMTED2010 terrain data courtesy of the U.S. Geological Survey; ETOPO1, U.S. National Oceanic and Atmospheric Administration.

Sources retrieved ${retrieved}${factsDoc.generated !== retrieved ? `; the later World Bank and Wikidata retrieval is from ${factsDoc.generated}` : ''}.

## Optional

- [Country facts in one file](${SITE}/llms-full.txt): one plain-text line per country with official name, capital, region, population, area, GDP, life expectancy and neighbours, each figure with its year and source
- [About World Survey](${SITE}/about/): ${byPath.get('/about/').description}
- [Sitemap](${SITE}/sitemap.xml): every indexable page
- [EntityMap](${SITE}${ENTITY_MAP_JSON}): the things this site covers (the game, its modes, the countries, the data sources), how they relate and the sentences that back each one, as EntityMap v1.0 JSON; the same as a page at ${SITE}${ENTITY_MAP_HTML}
- [Aimantas](https://aimantas.com/): the maker's site
`;
await writeFile(path.join(OUT, 'llms.txt'), llms);

const wb = (year) => `${year}, World Bank`;
function factLine(c) {
  const e = enc[c.iso3];
  const parts = [];
  parts.push(`capital ${c.capital ?? 'none listed'}`);
  parts.push(`${c.region}${c.subregion && c.subregion !== c.region ? `, ${c.subregion}` : ''}`);
  parts.push(c.population != null ? `population ${FEN.int(c.population)} (${wb(c.populationYear)})` : 'population: no World Bank figure');
  parts.push(`area ${TEN.figArea(c.area)} (world-countries)`);
  parts.push(c.gdp != null ? `GDP ${TEN.figUsd(c.gdp)} (${wb(c.gdpYear)}, current US$)` : 'GDP: no World Bank figure');
  parts.push(c.lifeExpectancy != null ? `life expectancy ${FEN.fixed(c.lifeExpectancy, 1)} years (${wb(c.lifeExpectancyYear)})` : 'life expectancy: no World Bank figure');
  const sovNbs = e.neighbours.filter((n) => n.sovereign).map((n) => n.name).sort((a, b) => a.localeCompare(b, 'en'));
  const others = e.neighbours.filter((n) => !n.sovereign).map((n) => n.name);
  const nb = sovNbs.length ? `land neighbours ${sovNbs.join(', ')}` : 'no land neighbours among the 195';
  parts.push(`${nb}${others.length ? `; also borders ${others.join(', ')}` : ''} (world-countries)`);
  const official = e.official && e.official !== c.name ? ` (${e.official})` : '';
  return `- ${c.name}${official}: ${parts.join('; ')}. ${SITE}${countryUrlEn(c)}`;
}
const llmsFull = `# World Survey: facts for 195 countries

> One line for each of the 195 countries in World Survey (193 UN member states plus the observer states Vatican City and Palestine), from the same data as the country pages at ${SITE}/countries/. Every figure carries its year and source. Generated ${BUILD_DATE}; sources retrieved ${retrieved}.

Sources: population, GDP (current US$) and life expectancy at birth come from the World Bank World Development Indicators (CC BY 4.0), the latest value for each country, so years differ. Official names, capitals, regions, area and land borders come from world-countries 5.1.0 (mledoze/countries, Open Database License 1.0). Land neighbours count only the 195; other areas a country borders are listed after "also borders". A missing figure is marked as missing, not zero.

${sovEn.map(factLine).join('\n')}
`;
await writeFile(path.join(OUT, 'llms-full.txt'), llmsFull);

// ---------- 6. Manifest and icons ----------
const ICON_SRC = path.join(ROOT, 'assets', 'icons');
const ICONS = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.ico'];
for (const f of ICONS) if (!(await exists(path.join(ICON_SRC, f)))) fail(`assets/icons/${f} missing; run node tools/seo/icons.mjs`);
await mkdir(path.join(OUT, 'assets', 'icons'), { recursive: true });
for (const f of ICONS) await copyFile(path.join(ICON_SRC, f), path.join(OUT, 'assets', 'icons', f));
await copyFile(path.join(ICON_SRC, 'favicon.ico'), path.join(OUT, 'favicon.ico'));
await copyFile(path.join(ICON_SRC, 'apple-touch-icon.png'), path.join(OUT, 'apple-touch-icon.png'));
const manifest = {
  id: '/',
  name: TEN.llmsManifestName,
  short_name: TEN.siteName,
  description: byPath.get('/').description,
  lang: 'en',
  dir: 'ltr',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  background_color: '#f4f5f0',
  theme_color: '#f4f5f0',
  categories: ['games', 'education'],
  icons: [
    { src: '/assets/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    { src: '/assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/assets/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
await writeFile(path.join(OUT, 'manifest.webmanifest'), `${JSON.stringify(manifest, null, 2)}\n`);

// ---------- 7. IndexNow key file ----------
// IndexNow proves ownership by a key served at /<key>.txt. The key is not a secret (anyone can fetch it); it
// is made once and kept in indexnow-key.txt. Submitting URLs is a separate, manual step: see indexnow.mjs.
const keyFile = path.join(HERE, 'indexnow-key.txt');
let indexNowKey = null;
if (await exists(keyFile)) {
  indexNowKey = (await readFile(keyFile, 'utf8')).trim();
  if (!/^[a-f0-9]{32}$/.test(indexNowKey)) fail('tools/seo/indexnow-key.txt must hold one 32-character hexadecimal key');
  for (const f of await readdir(OUT)) if (/^[a-f0-9]{32}\.txt$/.test(f) && f !== `${indexNowKey}.txt`) await rm(path.join(OUT, f));
  await writeFile(path.join(OUT, `${indexNowKey}.txt`), `${indexNowKey}\n`);
} else {
  console.error('warning: tools/seo/indexnow-key.txt not found; no IndexNow key file written');
}

// ---------- Report ----------
const count = (kind) => EN.pages.filter((p) => p.kind === kind).length;
const missingLinks = ['rel="manifest"', 'rel="apple-touch-icon"'].filter((t) => !SHELL.includes(t));
if (missingLinks.length) console.log(`note: index.html has no ${missingLinks.join(' / ')} link yet (see tools/seo/README.md)`);
console.log(`seo: ${LOCALES.length} languages (${LOCALES.join(', ')}), each ${count('route')} route shells (incl. /), ${count('lesson')} lesson shells, ${count('atlas')} atlas shells and a site map page; sitemap index with ${sitemapFiles.length} files, ${TOTAL_URLS + 1} URLs (the EntityMap page and ${entries.size} per language: ${prev.length} country pages kept from the encyclopedia's sitemap, ${sovEn.length} atlas pages, ${refPaths.length} reference pages${HAS_REFERENCE ? '' : ': /lists/ not built'}${HAS_OWN ? `, ${OWN_PAGES.length} hand-written pages` : ''}), IndexNow key file ${indexNowKey ? 'written' : 'missing'}, robots ${CRAWLERS.length} named crawlers, llms.txt ${(Buffer.byteLength(llms) / 1024).toFixed(1)} KB, llms-full.txt ${sovEn.length} countries ${(Buffer.byteLength(llmsFull) / 1024).toFixed(1)} KB, manifest + ${ICONS.length} icons, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(`seo ${lastmodLine}`);
