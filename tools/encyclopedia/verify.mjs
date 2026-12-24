// Checks a generated encyclopedia: node tools/encyclopedia/verify.mjs <outDir> [--locale=de,fr]   (exit 1 on failure)
//
// Every language of src/i18n/locales.js is checked (English at <outDir>, the others under <outDir>/<code>/);
// --locale limits the run to some. Per language: page counts and slugs, internal links (game routes against
// src/routes.js, lessons against the course, lists and comparisons against tools/reference/urls.mjs), unique
// titles and descriptions, JSON-LD parses, the Questions section equal to its FAQPage JSON-LD, the shared footer,
// no script other than JSON-LD, one Speculation Rules block, the analytics loader and the search box (its index
// names every country, region and subregion, and only pages of the site), no external requests, no private markers, sitemap
// coverage, page sizes; and the Facts and figures section against data/facts.json: every figure with its year
// and source, a rank only where the data has one, links to the country's languages, currencies and organisations.
// And what makes a page a page of its language: <html lang>, og:locale, a canonical to itself, the full hreflang
// set, the picker with a link for each language, every link to a page inside the language's folder.
//
// Expected words come from the page catalog of the language (tools/i18n/<code>.mjs over en.mjs), so a
// translation is checked the same way as the English text.
import { readFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { ROOT, SITE, REGIONS, MIN_RANK_YEAR, slug, esc, faqOf, unesc, textOf } from './lib.mjs';
import { fromBottom } from './prose.mjs';
import { buildRoutes } from '../../src/routes.js';
import { SUBREGIONS, subregionsOf } from '../../src/subregions.js';
import { buildCourse } from '../../src/game/course.js';
import { referencePaths, comparePath, listPath, languagePath, currencyPath, listOfFact, footNav, COMPARE_INDEX, SITE_MAP, ENTITY_MAP_HTML, ORGANISATIONS } from '../reference/urls.mjs';
import { FIELDS } from '../facts/registry.mjs';
import { applyCorrections } from '../facts/corrections.mjs';
import { loadLocale, localesFromArgs, LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, localePath } from '../i18n/load.mjs';
import { localizeCountries, countryRef, placeOf, tiers } from '../i18n/data.mjs';
import { OG_LOCALE } from '../i18n/format.mjs';
import { outDir, isPagePath, alternateUrls, readAlternates, readPicker, stripLanguageAdditions } from '../i18n/pages.mjs';
import { splitLocale } from '../../src/i18n/locales.js';
import { readSitemaps } from '../seo/sitemaps.mjs';

const argv = process.argv.slice(2);
const out = path.resolve(process.cwd(), argv.find((a) => !a.startsWith('--')) ?? 'tools/encyclopedia/_out');
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };
const problems = [];
const fail = (m) => problems.push(m);

const cj = JSON.parse(await readFile(path.join(ROOT, 'data/countries.json'), 'utf8'));
const encDoc = JSON.parse(await readFile(path.join(ROOT, 'data/encyclopedia.json'), 'utf8'));
const factsDoc = JSON.parse(await readFile(path.join(ROOT, 'data/facts.json'), 'utf8'));
applyCorrections(cj, encDoc);
const iso3s = new Set(cj.countries.filter((c) => c.sovereign).map((c) => c.iso3));
const countrySlugs = new Set(cj.countries.filter((c) => c.sovereign).map((c) => slug(c.name)));
const modes = new Set([...(await readFile(path.join(ROOT, 'src/game/modes.js'), 'utf8')).matchAll(/id:\s*'([a-z]+)'/g)].map((m) => m[1]));
const refPaths = new Set(referencePaths(cj.countries));
const MIN_YEAR = MIN_RANK_YEAR;
const FACT_FIELDS = FIELDS.filter((f) => factsDoc.fields[f.id]);
const freshPop = (o) => (o.population != null && o.populationYear >= MIN_YEAR ? o.population : null);

// Same pattern as build.py's generic private-marker check.
const ANALYTICS_TAG = '<script src="/assets/analytics.js" defer></script>';
const PRIVATE = /\/Users\/|localhost|127\.0\.0\.1|@gmail/i;

// The first sitemap (this step alone) is one file that lists the English country pages. The final one
// (tools/seo) is an index at the same address with one file per language: then the URLs are read from those.
const sm = await readFile(path.join(out, 'sitemap.xml'), 'utf8');
const SITEMAP_HAS_LANGUAGES = sm.includes('<sitemapindex');
const maps = SITEMAP_HAS_LANGUAGES ? await readSitemaps(out, SITE) : null;
if (maps?.problems.length) { console.log(`FAILED: sitemap: ${maps.problems.join('; ')}`); process.exit(1); }
const locs = maps ? maps.urls.map((u) => u.loc) : [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const reports = [];
// The version every page's stylesheet link must carry: the hash of the file in the folder being checked.
const hashOf = async (file) => createHash('sha256').update(await readFile(path.join(out, file))).digest('hex').slice(0, 8);
const cssHash = await hashOf('assets/encyclopedia.css');
// The search box: one script for every page, one index per language, both by their hash.
const FIND_TAG = `<script src="/assets/find.js?v=${await hashOf('assets/find.js')}" defer></script>`;

async function verifyLocale(locale) {
  const L = await loadLocale(locale);
  const { T, F } = L;
  const OUT_L = outDir(out, locale);
  const tag = locale === DEFAULT_LOCALE ? '' : `[${locale}] `;
  const lfail = (m) => fail(`${tag}${m}`);
  const at = (p) => localePath(locale, p);
  const countries = localizeCountries(cj.countries, L);
  const byIso = new Map(countries.map((c) => [c.iso3, c]));
  const sov = countries.filter((c) => c.sovereign).sort((a, b) => F.compare(a.name, b.name));
  const ref = (iso3) => countryRef(byIso.get(iso3));
  const expected = new Map([['/countries/', 'index'], ...REGIONS.map((r) => [`/countries/${slug(r)}/`, 'region']), ...SUBREGIONS.map((s) => [s.path, 'subregion']), ...sov.map((c) => [c.url, 'country'])]);
  const ROUTE_BY_PATH = new Map(buildRoutes(L.app).map((r) => [r.path, r]));
  // Pages other steps write: lessons (tools/seo) and the reference pages. Links to them are checked against
  // their URL contracts here, and against the files by tools/seo/verify.mjs once everything is built.
  const course = buildCourse(cj.countries, L.app);
  const lessonPaths = new Set(course.lessons.map((l) => l.path));
  const lessonOf = new Map(course.lessons.flatMap((l) => l.iso3.map((iso) => [iso, l])));
  const FOOTER = `<footer class="colophon"><nav class="foot" aria-label="${esc(T.siteName)}">${footNav(T).map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</nav>`;

  const pages = [];
  for (const [url, kind] of expected) {
    const file = path.join(OUT_L, url, 'index.html');
    if (!(await exists(file))) { lfail(`missing page ${url}`); continue; }
    pages.push({ url, kind, file, raw: await readFile(file, 'utf8') });
  }
  if (!(await exists(path.join(OUT_L, 'countries')))) { lfail('no countries/ folder: this language was not built'); return; }
  const under = async (at) => (await readdir(path.join(OUT_L, at), { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => `${at}${d.name}/`);
  const top = await under('/countries/');
  const dirs = [...top, ...(await Promise.all(top.map(under))).flat()];
  for (const d of dirs) if (!expected.has(d)) lfail(`unexpected page ${d}`);

  // The search index of this language: every country, region and subregion, and no address without a page.
  const findFile = `assets/find/${locale}.json`;
  if (!(await exists(path.join(out, findFile)))) { lfail(`no ${findFile}`); return; }
  const findControl = `href="/countries/#az" data-find="/${findFile}?v=${await hashOf(findFile)}"`;
  {
    // [name, note, address, flag, spellings]. A capital leads to its country, so an address may come twice.
    const items = JSON.parse(await readFile(path.join(out, findFile), 'utf8')).items.map(([name, , address]) => ({ name, ...splitLocale(address) }));
    const found = new Set(items.map((x) => x.path));
    for (const x of items) if (x.locale !== locale) lfail(`${findFile}: "${x.name}" leads outside this language`);
    for (const u of expected.keys()) if (u !== '/countries/' && !found.has(u)) lfail(`${findFile}: does not name ${u}`);
    for (const u of found) if (!expected.has(u) && !refPaths.has(u)) lfail(`${findFile}: ${u} is not a page of the site`);
    if (new Set(items.map((x) => `${x.name} ${x.path}`)).size !== items.length) lfail(`${findFile}: an entry is listed twice`);
    for (const c of sov) if (items.find((x) => x.path === c.url)?.name !== c.name) lfail(`${findFile}: ${c.url} is not under its name in this language, ${c.name}`);
  }

  const titles = new Map(), descs = new Map();
  const outbound = new Map();
  const gameRoutes = new Map();
  const otherPages = new Map();
  let ldCount = 0, questionCount = 0;
  for (const p of pages) {
    const raw = p.raw;
    // ---------- The page as a page of its language ----------
    if (!raw.includes(`<html lang="${locale}">`)) lfail(`${p.url}: no <html lang="${locale}">`);
    if (raw.match(/<meta property="og:locale" content="([^"]*)"/)?.[1] !== OG_LOCALE[locale]) lfail(`${p.url}: og:locale is not ${OG_LOCALE[locale]}`);
    const canon = raw.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
    if (canon !== SITE + at(p.url)) lfail(`${p.url}: canonical ${canon}`);
    const alts = readAlternates(raw).map((a) => a.join(' ')), wantAlts = alternateUrls(p.url).map((a) => a.join(' '));
    if (alts.join('|') !== wantAlts.join('|')) lfail(`${p.url}: hreflang set is not the ${LOCALES.length} languages and x-default for this page`);
    const picker = readPicker(raw);
    if (!picker || picker.links.length !== LOCALES.length || picker.code !== locale.toUpperCase()) lfail(`${p.url}: no language picker with ${LOCALES.length} links`);
    else LOCALES.forEach((l, i) => { const a = picker.links[i]; if (a.href !== localePath(l, p.url) || a.hreflang !== l || a.lang !== l || a.text !== LOCALE_NAMES[l] || a.current !== (l === locale)) lfail(`${p.url}: picker link ${l} is ${a.href}${a.current ? ' (current)' : ''}`); });
    const own = stripLanguageAdditions(raw);
    if (locale !== DEFAULT_LOCALE) {
      for (const m of own.matchAll(/\shref="(\/[^"]*)"/g)) if (isPagePath(m[1]) && splitLocale(m[1]).locale !== locale) lfail(`${p.url}: links ${m[1]}, a page outside /${locale}/`);
      for (const m of own.matchAll(/https:\/\/geography\.aimantas\.com(\/[^"'\s<>)]*)/g)) if (isPagePath(m[1]) && splitLocale(m[1].split('#')[0]).locale !== locale) lfail(`${p.url}: names ${SITE}${m[1]}, a page outside /${locale}/`);
    }
    // From here on the page is read with unprefixed addresses, so one set of rules serves every language.
    const h = locale === DEFAULT_LOCALE ? own : own.split(` href="/${locale}/`).join(' href="/').split(`${SITE}/${locale}/`).join(`${SITE}/`);
    p.html = h;

    const title = h.match(/<title>([^<]*)<\/title>/)?.[1];
    const desc = h.match(/<meta name="description" content="([^"]*)"/)?.[1];
    if (!title) lfail(`${p.url}: no title`);
    if (!desc) lfail(`${p.url}: no description`);
    for (const t of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) if (!h.includes(`property="${t}"`)) lfail(`${p.url}: no ${t}`);
    for (const t of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) if (!h.includes(`name="${t}"`)) lfail(`${p.url}: no ${t}`);
    if ((h.match(/<h1[\s>]/g) ?? []).length !== 1) lfail(`${p.url}: expected one h1`);
    titles.set(title, [...(titles.get(title) ?? []), p.url]);
    descs.set(desc, [...(descs.get(desc) ?? []), p.url]);
    p.title = title ?? '';
    p.desc = desc ?? '';

    // JSON-LD
    const lds = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (!lds.length) lfail(`${p.url}: no JSON-LD`);
    for (const m of lds) {
      try {
        const j = JSON.parse(m[1]);
        ldCount++;
        const types = (j['@graph'] ?? [j]).map((x) => x['@type']);
        for (const x of j['@graph'] ?? [j]) if ('inLanguage' in x && x.inLanguage !== locale) lfail(`${p.url}: JSON-LD ${x['@type']} says inLanguage ${x.inLanguage}`);
        if (p.kind === 'country' && !(types.includes('Country') && types.includes('BreadcrumbList') && types.includes('FAQPage'))) lfail(`${p.url}: JSON-LD types ${types}`);
        if (p.kind === 'country') {
          const c = j['@graph'].find((x) => x['@type'] === 'Country');
          if (!c.name || !c.geo?.latitude == null || !c.containedInPlace) lfail(`${p.url}: Country JSON-LD incomplete`);
        }
      } catch (e) { lfail(`${p.url}: JSON-LD does not parse: ${e.message}`); }
    }
    // The only other script allowed is one Speculation Rules block (data for the browser, not code).
    const spec = [...h.matchAll(/<script type="speculationrules">([\s\S]*?)<\/script>/g)];
    if (spec.length !== 1) lfail(`${p.url}: ${spec.length} speculation rules blocks, expected one`);
    else {
      try {
        const rules = JSON.parse(spec[0][1]);
        const pre = rules.prerender?.flatMap((r) => r.where?.href_matches ?? []) ?? [];
        const want = new RegExp(`^${at('/').replace(/\/$/, '')}/(countries|lists|compare|languages|currencies|organisations|sitemap)/\\*$`);
        if (!pre.includes(at('/countries/*')) || pre.some((x) => !want.test(x))) lfail(`${p.url}: prerender rules ${pre}`);
        if (![...(rules.prerender ?? []), ...(rules.prefetch ?? [])].every((r) => r.eagerness === 'moderate')) lfail(`${p.url}: speculation rules eagerness`);
      } catch (e) { lfail(`${p.url}: speculation rules do not parse: ${e.message}`); }
    }
    const analytics = h.split(ANALYTICS_TAG).length - 1;
    if (analytics !== 1) lfail(`${p.url}: ${analytics} analytics tags, expected one`);
    if (h.split(FIND_TAG).length !== 2) lfail(`${p.url}: the search script is missing, repeated or of another version`);
    if ((h.match(/<script/g) ?? []).length !== lds.length + spec.length + analytics + 1) lfail(`${p.url}: has a script that is not JSON-LD, speculation rules, the analytics loader or the search box`);
    if (h.split(findControl).length !== 2) lfail(`${p.url}: no search control with the index of this language (${findControl})`);
    if (!h.includes(FOOTER)) lfail(`${p.url}: footer navigation is missing or changed`);
    if (/[?&](?:amp;)?region=/.test(h)) lfail(`${p.url}: a "?region=" link (region quizzes are paths)`);

    // Resources must be same-origin; collect outbound links.
    // Tags that fetch: img/script/source/iframe src, and <link> unless it is only a pointer (the canonical
    // address, an alternate, the site's EntityMap).
    for (const m of h.matchAll(/<(img|script|source|iframe|link)\b([^>]*)>/g)) {
      if (m[1] === 'link' && /rel="(canonical|alternate|entitymap)"/.test(m[2])) continue;
      const r = m[2].match(/(?:src|href)="([^"]+)"/)?.[1];
      if (r && /^(https?:)?\/\//.test(r)) lfail(`${p.url}: external resource ${r}`);
    }
    if (/url\(\s*['"]?https?:/.test(h)) lfail(`${p.url}: external url() in inline style`);
    for (const m of h.matchAll(/<a\b[^>]*href="(https?:\/\/[^"/]+)[^"]*"/g)) outbound.set(m[1], (outbound.get(m[1]) ?? 0) + 1);

    // Internal links and assets.
    for (const m of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const r = m[1];
      if (r.startsWith('//')) continue;
      if (r.startsWith('/#')) { lfail(`${p.url}: legacy hash route ${r}`); continue; }
      // Game routes are real paths from src/routes.js (pre-rendered by tools/seo/build.mjs, not by this step):
      // check them against the route contract instead of the output folder.
      const [routePath, query = ''] = r.split('#')[0].split('?');
      const atlas = routePath.match(/^\/atlas\/([a-z0-9-]+)\/$/);
      if (ROUTE_BY_PATH.has(routePath) || atlas) {
        gameRoutes.set(r, (gameRoutes.get(r) ?? 0) + 1);
        if (atlas && !countrySlugs.has(atlas[1])) lfail(`${p.url}: atlas route to unknown country ${atlas[1]}`);
        const mode = ROUTE_BY_PATH.get(routePath)?.mode;
        if (mode && !modes.has(mode)) lfail(`${p.url}: route ${routePath} names unknown mode ${mode}`);
        if (query) lfail(`${p.url}: game route with a query string ${r}`);
        continue;
      }
      // The site map page is written by tools/seo, like the lessons, and the EntityMap page by
      // tools/entitymap after that; their addresses are part of the URL contract.
      if (lessonPaths.has(routePath) || refPaths.has(routePath) || routePath === SITE_MAP || routePath === ENTITY_MAP_HTML) {
        otherPages.set(routePath, (otherPages.get(routePath) ?? 0) + 1);
        continue;
      }
      if (/^\/(learn|lists|compare|languages|currencies|organisations)\//.test(routePath)) { lfail(`${p.url}: ${r} is not a lesson, list, comparison or hub in the URL contracts`); continue; }
      const clean = decodeURI(routePath);
      // A page lives in the language's folder; a file (stylesheet, flag, font) has one address for all.
      const target = clean.endsWith('/') ? path.join(OUT_L, clean, 'index.html') : path.join(out, clean);
      if (!(await exists(target))) {
        const inGame = !clean.endsWith('/') && (await exists(path.join(ROOT, clean)));
        lfail(`${p.url}: broken link ${r}${inGame ? ' (exists in the project; run with --with-assets)' : ''}`);
      }
    }
    const pm = h.match(PRIVATE);
    if (pm) lfail(`${p.url}: private marker "${pm[0]}"`);
    p.bytes = Buffer.byteLength(raw);
  }

  // Data rules from the release review: sovereign-only neighbour counts, calling codes, no ranks on stale values,
  // and no promise of World Bank figures where there are none.
  // The order of each fact's ranking (rank, then value, then name), to name a country's neighbours in it.
  const factOf = (c, id) => factsDoc.countries[c.iso3].facts[id] ?? null;
  const factRank = (c, id) => factsDoc.countries[c.iso3].ranks[id] ?? null;
  const factOrder = new Map(FACT_FIELDS.filter((f) => f.rank).map((f) => [f.id, sov.filter((c) => factRank(c, f.id)).sort((a, b) => factRank(a, f.id).world - factRank(b, f.id).world || factOf(b, f.id).value - factOf(a, f.id).value || F.compare(a.name, b.name))]));
  let factRows = 0, factRanked = 0, hubLinks = 0;
  // Alphabetical lists follow the order in which the language sorts the names it prints: the regions of the
  // country index and the table of each region page.
  {
    const inOrder = (names) => names.every((n, i) => i === 0 || F.compare(names[i - 1], n) <= 0);
    const indexHtml = pages.find((p) => p.kind === 'index')?.html ?? '';
    const linksOf = (html) => [...html.matchAll(/<a href="(\/countries\/[^"#]+)"/g)].map((m) => m[1]);
    const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
    const membersOf = (key) => sov.filter((c) => c.subregion === key).map((c) => c.url);
    // The index: each region with its subregions in the order of src/subregions.js, each subregion with its
    // countries A to Z; then all of them A to Z, under the letters the page jumps to.
    const parts = [...indexHtml.matchAll(/<div class="part"><h4><a href="([^"]+)">([^<]*)<\/a> <span class="num">(\d+)<\/span><\/h4><ul class="clist">([\s\S]*?)<\/ul>/g)];
    if (!same(parts.map((m) => m[1]), SUBREGIONS.map((s) => s.path))) lfail(`/countries/: ${parts.length} subregion lists, expected the ${SUBREGIONS.length} of src/subregions.js in their order`);
    parts.forEach((m, i) => {
      const want = membersOf(SUBREGIONS[i]?.key);
      if (!same(linksOf(m[4]), want) || Number(m[3]) !== want.length) lfail(`/countries/: the list of ${m[1]} is not its ${want.length} countries in alphabetical order for ${locale}`);
    });
    for (const r of REGIONS) if (!indexHtml.includes(`<div class="reg" id="${slug(r)}"><h3 class="h2"><a href="/countries/${slug(r)}/">`)) lfail(`/countries/: no heading for ${r}`);
    const az = indexHtml.match(/<section[^>]* id="az">([\s\S]*?)<\/section>/)?.[1] ?? '';
    if (!same(linksOf(az), sov.map((c) => c.url))) lfail(`/countries/: the A to Z does not list the ${sov.length} countries in alphabetical order for ${locale}`);
    const letters = [...az.matchAll(/<div class="letter" id="([^"]+)">/g)].map((m) => m[1]);
    if (!letters.length || !same([...az.matchAll(/<a href="#([^"]+)"/g)].map((m) => m[1]), letters)) lfail('/countries/: the letters do not match the A to Z');
    // A region and a subregion: a table of their countries, A to Z, and the way to their parts and their parent.
    for (const p of pages.filter((x) => x.kind === 'region' || x.kind === 'subregion')) {
      const names = [...p.html.matchAll(/<th scope="row" data-sort="([^"]*)"/g)].map((x) => unesc(x[1]));
      const s = SUBREGIONS.find((x) => x.path === p.url);
      const want = s ? membersOf(s.key) : sov.filter((c) => `/countries/${slug(c.region)}/` === p.url);
      if (names.length !== want.length || !inOrder(names)) lfail(`${p.url}: the table is not its ${want.length} countries in alphabetical order for ${locale}`);
      const links = new Set(linksOf(p.html));
      const near = s ? [`/countries/${slug(s.region)}/`, ...subregionsOf(s.region).map((x) => x.path)] : subregionsOf(REGIONS.find((r) => `/countries/${slug(r)}/` === p.url)).map((x) => x.path);
      for (const u of near) if (u !== p.url && !links.has(u)) lfail(`${p.url}: no link to ${u}`);
      if (!p.html.includes(`href="/atlas/#${p.url.split('/').at(-2)}"`)) lfail(`${p.url}: no link to its view in the atlas`);
    }
    // A country: the rest of its subregion, itself marked, and the trail region > subregion > country.
    for (const c of sov) {
      const p = pages.find((x) => x.url === c.url), s = SUBREGIONS.find((x) => x.key === c.subregion);
      if (!p) continue;
      const sec = p.html.match(/<section class="section measure" id="subregion">([\s\S]*?)<\/section>/)?.[1] ?? '';
      if (!same(linksOf(sec.match(/<ul class="clist">([\s\S]*?)<\/ul>/)?.[1] ?? ''), membersOf(c.subregion))) lfail(`${p.url}: does not list the countries of ${s.name}`);
      if (sec.split(`<a href="${c.url}" aria-current="page"`).length !== 2) lfail(`${p.url}: is not marked in the list of its subregion`);
      const crumbs = linksOf(p.html.match(/<nav class="crumbs"[\s\S]*?<\/nav>/)?.[0] ?? '');
      if (!same(crumbs, [`/countries/${slug(c.region)}/`, s.path])) lfail(`${p.url}: the breadcrumb runs ${crumbs.join(' > ')}`);
    }
    // Every page loads the stylesheet by the hash of the file that was built with it.
    for (const p of pages) if (!p.html.includes(`<link rel="stylesheet" href="/assets/encyclopedia.css?v=${cssHash}">`)) lfail(`${p.url}: the stylesheet link does not carry the version ${cssHash}`);
  }
  for (const c of sov) {
    const e = encDoc.countries[c.iso3];
    const me = countryRef(c);
    const sovCount = c.borders.filter((b) => iso3s.has(b)).length;
    if (e.sovereignNeighbourCount !== sovCount || e.ranks.neighbourCount?.world == null) lfail(`${c.iso3}: neighbour count ${e.sovereignNeighbourCount} vs ${sovCount}`);
    for (const code of e.callingCodes ?? []) if (/^\+\d$/.test(code) && !['+1', '+7'].includes(code)) lfail(`${c.iso3}: calling code ${code}`);
    for (const [k, st] of Object.entries(e.stats)) if (st && st.year < MIN_YEAR && e.ranks[k]) lfail(`${c.iso3}: ${k} from ${st.year} is ranked`);
    for (const [k, y] of [['population', c.populationYear], ['gdp', c.gdpYear], ['lifeExpectancy', c.lifeExpectancyYear]]) if (y != null && y < MIN_YEAR && e.ranks[k]) lfail(`${c.iso3}: ${k} from ${y} is ranked`);
    const page = pages.find((p) => p.url === c.url);
    if (!page) continue;
    // The line under the h1: the official name in the page's language (never the English one where the
    // language has its own), then the native official name unless it is the same string.
    {
      const deck = page.html.match(/<p class="deck">([^<]*)(?: <span>· ([^<]*)<\/span>)?<\/p>/);
      const official = L.officialName(c, e.official);
      if (!deck) lfail(`${c.iso3}: no deck under the h1`);
      else {
        if (unesc(deck[1]) !== official) lfail(`${c.iso3}: the deck reads "${unesc(deck[1])}", expected the official name "${official}"`);
        if (deck[2] != null && unesc(deck[2]) === unesc(deck[1])) lfail(`${c.iso3}: the deck prints "${unesc(deck[1])}" twice`);
        // The native official name is the data's, once corrected (tools/facts/native-name-corrections.json):
        // printed for a country with one, unless the official name in the page's language is the same.
        const wantNative = e.nativeNames.length === 1 && e.nativeNames[0].official !== official ? e.nativeNames[0].official : null;
        const gotNative = deck[2] != null ? unesc(deck[2]) : null;
        if (gotNative !== wantNative) lfail(`${c.iso3}: the deck's native name is ${gotNative ? `"${gotNative}"` : 'missing'}, expected ${wantNative ? `"${wantNative}"` : 'none'}`);
        if (locale !== DEFAULT_LOCALE && official !== e.official && unesc(deck[1]) === e.official) lfail(`${c.iso3}: the deck is the English official name`);
      }
    }
    const html = page.html;
    // Each official name in the country's own languages, as the data holds it once corrected: in Quick facts
    // with its language, and among the names the structured data gives the country.
    {
      const alternate = [...page.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => { try { const j = JSON.parse(m[1]); return (j['@graph'] ?? [j]).filter((x) => x['@type'] === 'Country').flatMap((x) => [].concat(x.alternateName ?? [])); } catch { return []; } });
      for (const n of e.nativeNames) {
        if (!html.includes(`${esc(n.official)} <span class="yr">${esc(L.languageName(n.language))}</span>`)) lfail(`${c.iso3}: Quick facts does not give the official name "${n.official}" (${n.language})`);
        if (n.official !== c.name && !alternate.includes(n.official)) lfail(`${c.iso3}: the structured data does not name "${n.official}" among the country's other names`);
      }
    }
    const hasWB = c.population != null || c.gdp != null || c.lifeExpectancy != null || Object.values(e.stats).some(Boolean);
    // A country without World Bank figures has the description the catalog writes for that case.
    if (!hasWB) {
      const only = sovCount === 1 ? e.neighbours.find((x) => x.sovereign) : null;
      const cands = tiers(T.countryDesc, { c: me, population: c.population, year: c.populationYear, area: c.area, island: c.island, landlocked: c.landlocked, neighbours: sovCount, neighbour: only ? ref(only.iso3) : null, place: placeOf(c, L), hasWorldBank: false });
      if (!cands.some((d) => unesc(page.desc) === d || unesc(page.desc) === d.slice(0, 160))) lfail(`${c.iso3}: description promises World Bank figures`);
    }
    const shown = html.match(new RegExp(`<dt>${esc(T.labelNeighbours).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</dt><dd>(\\d+)</dd>`))?.[1];
    if (Number(shown) !== sovCount) lfail(`${c.iso3}: title block shows ${shown} neighbours, expected ${sovCount}`);
    // Questions: five to seven, printed and in JSON-LD word for word; figures keep their year and source.
    const { visible, ld } = faqOf(html);
    questionCount += visible.length;
    if (visible.length < 5 || visible.length > 7) lfail(`${c.iso3}: ${visible.length} questions, expected 5 to 7`);
    if (!ld || visible.length !== ld.length || visible.some(([q, a], i) => q !== ld[i][0] || a !== ld[i][1])) lfail(`${c.iso3}: FAQPage JSON-LD differs from the visible Questions section`);
    const popQuestion = T.faqPopulationQ({ c: me }), curQuestion = T.faqCurrencyQ({ c: me });
    if (c.population != null && c.populationYear) {
      const r = e.ranks.population ?? null;
      const want = T.faqPopulationA({
        c: me, population: c.population, year: c.populationYear, rank: r ? r.world : null, of: r ? r.worldOf : null,
        fromBottom: r ? fromBottom(sov, freshPop, c.population) : null, stale: !r && c.populationYear < MIN_YEAR, minYear: MIN_YEAR,
      });
      if (visible.find(([q]) => q === popQuestion)?.[1] !== want || !want.includes(String(c.populationYear))) lfail(`${c.iso3}: population answer without year and source`);
    }
    if (c.population == null && visible.some(([q]) => q === popQuestion)) lfail(`${c.iso3}: a population question without a population figure`);
    if (!e.currencies.length && visible.some(([q]) => q === curQuestion)) lfail(`${c.iso3}: a currency question without a currency`);
    if (e.currencies.length && !visible.some(([q]) => q === curQuestion)) lfail(`${c.iso3}: has a currency but no currency question`);
    // Onward links: one comparison per sovereign land neighbour, the lesson that teaches it, the region quizzes.
    const hrefs = new Set([...html.matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1]));
    for (const b of c.borders.filter((x) => iso3s.has(x))) if (!hrefs.has(comparePath(c, byIso.get(b)))) lfail(`${c.iso3}: no comparison link with ${b}`);
    if ([...hrefs].filter((x) => x.startsWith('/compare/') && x !== COMPARE_INDEX).length !== sovCount) lfail(`${c.iso3}: comparison links do not match its ${sovCount} land neighbours`);
    if (!hrefs.has(lessonOf.get(c.iso3)?.path)) lfail(`${c.iso3}: no link to the lesson that teaches it`);
    for (const m of ['find', 'flagquiz', 'capitals']) if (!hrefs.has(`/play/${m}/${slug(c.region)}/`)) lfail(`${c.iso3}: no link to /play/${m}/${slug(c.region)}/`);
    // A figure too old to rank shows no rank in "How it compares": both rank cells are dashes.
    const cmp = html.match(/<section class="section measure" id="compare">([\s\S]*?)<\/section>/)?.[1] ?? '';
    const cmpRow = new Map([...cmp.matchAll(/<tr><th scope="row">([^<]*)<\/th>([\s\S]*?)<\/tr>/g)].map((m) => [unesc(m[1]), m[2]]));
    const staleYears = { population: c.populationYear, gdp: c.gdpYear, lifeExpectancy: c.lifeExpectancyYear, ...Object.fromEntries(Object.entries(e.stats).map(([k, st]) => [k, st?.year])) };
    for (const [k, y] of Object.entries(staleYears)) {
      if (y == null || y >= MIN_YEAR) continue;
      const row = cmpRow.get(T[`measure_${k}`]);
      if (!row) { lfail(`${c.iso3}: no row for ${k} in "How it compares"`); continue; }
      if ((row.match(/<span class="rank">—<\/span>/g) ?? []).length !== 2 || /<a href="\/lists\//.test(row)) lfail(`${c.iso3}: a stale value is ranked in the table`);
      if (!row.includes(esc(T.srcWorldBank({ year: y, usd: ['gdp', 'gdpPerCapita'].includes(k), stale: true, minYear: MIN_YEAR })))) lfail(`${c.iso3}: ${k} from ${y} is not marked as too old to rank`);
    }
    // Facts and figures: one row per published fact, each figure with its year and source, a rank only where
    // data/facts.json has one, and "No data" (never a zero) where it has no value.
    const fc = factsDoc.countries[c.iso3];
    const sec = html.match(/<section class="section measure" id="facts">([\s\S]*?)<\/section>/)?.[1];
    if (!sec) { lfail(`${c.iso3}: no Facts and figures section`); continue; }
    const rowOf = new Map([...sec.matchAll(/<tr><th scope="row">([^<]*)<\/th>([\s\S]*?)<\/tr>/g)].map((m) => [unesc(m[1]), m[2]]));
    for (const f of FACT_FIELDS) {
      const label = T[`factRow_${f.id}`], d = fc.facts[f.id] ?? null, row = rowOf.get(label);
      const groupHasData = FACT_FIELDS.some((x) => x.group === f.group && fc.facts[x.id]);
      if (!groupHasData) { if (row) lfail(`${c.iso3}: ${label} is printed although its whole group has no data`); continue; }
      if (!row) { lfail(`${c.iso3}: no row for ${label}`); continue; }
      factRows++;
      const plain = textOf(row);
      if (!d) { if (!plain.includes(T.noData) || /class="rank"/.test(row)) lfail(`${c.iso3}: ${label} has no value in the data but the row is not "${T.noData}"`); continue; }
      const figure = f.id === 'drivingSide' ? T[`drivingSide_${d.value}`] : T[`factFig_${f.id}`](d.value);
      if (!plain.includes(figure)) lfail(`${c.iso3}: ${label} does not print ${figure}`);
      // The highest point is named as the page's language names it (L.peakName: the same helper the builders use).
      if (f.id === 'highestPoint') {
        const peak = L.peakName(d.name);
        if (!plain.includes(peak) && !plain.includes(L.heading(peak))) lfail(`${c.iso3}: highest point does not name ${peak}`);
        if (peak !== d.name && L.heading(peak) !== d.name && plain.includes(d.name) && !peak.includes(d.name)) lfail(`${c.iso3}: highest point is still named in English (${d.name}), the language has ${peak}`);
      }
      const source = T[`srcShort_${d.source}`];
      const src = d.year != null ? T.factsDated({ year: d.year, source, unitNote: T[`factUnitNote_${f.id}`] }) : T.factsUndated({ source });
      if (!plain.includes(src)) lfail(`${c.iso3}: ${label} is printed without "${src}"`);
      const r = f.rank ? fc.ranks[f.id] ?? null : null, list = listOfFact.get(f.id);
      if (r) {
        factRanked++;
        if (d.year != null && d.year < MIN_YEAR) lfail(`${c.iso3}: ${f.id} from ${d.year} is ranked`);
        if (!row.includes(`<a href="${listPath(list.slug)}">${T.rankHtml({ rank: r.world, of: r.worldOf })}</a>`)) lfail(`${c.iso3}: ${label} does not link rank ${r.world} of ${r.worldOf} to its list`);
        // Under the rank: the nearest country with a better rank and the nearest with a worse one, as links.
        // A country never stands "after" or "before" one that shares its rank.
        const order = factOrder.get(f.id), i = order.indexOf(c);
        const above = order.slice(0, i).reverse().find((o) => factRank(o, f.id).world < r.world), below = order.slice(i + 1).find((o) => factRank(o, f.id).world > r.world);
        const near = T.factsBetween({ above: above ? ref(above.iso3) : null, below: below ? ref(below.iso3) : null });
        if (near && !row.includes(`<span class="src">${near}</span>`)) lfail(`${c.iso3}: ${label} does not link its neighbours in the ranking`);
      } else if (f.id !== 'drivingSide' && /class="rank"/.test(row)) lfail(`${c.iso3}: ${label} shows a rank the data does not have`);
      if (f.rank && d.year != null && d.year < MIN_YEAR && !plain.includes(T.factsStale({ minYear: MIN_YEAR }))) lfail(`${c.iso3}: ${label} is from ${d.year} but not marked as too old to rank`);
    }
    if (/<span class="num">0(?:[.,]0+)?[ %<]/.test(sec) && !FACT_FIELDS.some((f) => fc.facts[f.id]?.value === 0)) lfail(`${c.iso3}: Facts and figures prints a zero the data does not hold`);
    // Hubs: every language, currency and organisation of the country is linked; no organisation it is not in.
    for (const name of c.languages) { hubLinks++; if (!hrefs.has(languagePath(name))) lfail(`${c.iso3}: no link to ${languagePath(name)}`); }
    for (const x of e.currencies) { hubLinks++; if (!hrefs.has(currencyPath(x.name))) lfail(`${c.iso3}: no link to ${currencyPath(x.name)}`); }
    for (const o of ORGANISATIONS) { hubLinks++; if (fc.organisations.includes(o.id) !== hrefs.has(o.path)) lfail(`${c.iso3}: organisation link to ${o.path} does not match its membership`); }
  }

  // Sitemap: English always; the other languages once the final sitemap (every language) has been written.
  if (locale === DEFAULT_LOCALE && !locs.includes(`${SITE}/`)) lfail('sitemap misses /');
  if (locale === DEFAULT_LOCALE || SITEMAP_HAS_LANGUAGES) for (const u of expected.keys()) if (!locs.includes(SITE + at(u))) lfail(`sitemap misses ${at(u)}`);

  const dupT = [...titles].filter(([, u]) => u.length > 1), dupD = [...descs].filter(([, u]) => u.length > 1);
  for (const [t, u] of dupT) lfail(`duplicate title "${t}": ${u.join(', ')}`);
  for (const [, u] of dupD) lfail(`duplicate description: ${u.join(', ')}`);
  reports.push({ locale, pages, titles: titles.size, descs: descs.size, dupT, dupD, ldCount, questionCount, factRows, factRanked, hubLinks, gameRoutes, otherPages, outbound, own: L.own.size });
}

const asked = localesFromArgs(argv) ?? LOCALES;
for (const locale of asked) await verifyLocale(locale);

if (new Set(locs).size !== locs.length) fail('sitemap has duplicate URLs');
// build.py folds robots-sitemap.txt into robots.txt and removes it, so a full dist/ has only the latter.
if (await exists(path.join(out, 'robots-sitemap.txt'))) {
  const robots = (await readFile(path.join(out, 'robots-sitemap.txt'), 'utf8')).trim();
  if (robots !== `Sitemap: ${SITE}/sitemap.xml`) fail(`robots-sitemap.txt: ${robots}`);
} else if (!(await exists(path.join(out, 'robots.txt'))) || !(await readFile(path.join(out, 'robots.txt'), 'utf8')).includes(`Sitemap: ${SITE}/sitemap.xml`)) {
  fail('neither robots-sitemap.txt nor a robots.txt with the Sitemap line');
}
const css = await readFile(path.join(out, 'assets/encyclopedia.css'), 'utf8');
if (/url\(\s*['"]?https?:/.test(css) || /@import/.test(css)) fail('encyclopedia.css loads something external');
if (PRIVATE.test(css)) fail('encyclopedia.css has a private marker');
if (!css.includes('.lang__button') || !css.includes('.lang__list')) fail('encyclopedia.css has no rules for the language picker');

// Report
const kb = (b) => `${(b / 1024).toFixed(1)} KB`;
for (const r of reports) {
  const countryPages = r.pages.filter((p) => p.kind === 'country');
  const sizes = countryPages.map((p) => p.bytes).sort((a, b) => a - b);
  const longT = r.pages.filter((p) => p.title.length > 60), dl = r.pages.map((p) => p.desc.length);
  if (r.locale === DEFAULT_LOCALE) {
    const biggest = [...countryPages].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((p) => `${p.url} ${kb(p.bytes)}`);
    console.log(`pages: ${countryPages.length} country, ${r.pages.filter((p) => p.kind === 'region').length} region, ${r.pages.filter((p) => p.kind === 'index').length} index (expected 195 / 5 / 1)`);
    console.log(`titles: ${r.titles} unique of ${r.pages.length}; duplicates: ${r.dupT.length ? r.dupT.map(([t, u]) => `${t} -> ${u.join(', ')}`).join('; ') : 'none'}; over 60 chars: ${longT.length ? longT.map((p) => `${p.url} (${p.title.length})`).join(', ') : 'none'}`);
    console.log(`descriptions: ${r.descs} unique of ${r.pages.length}; duplicates: ${r.dupD.length ? r.dupD.map(([, u]) => `${u.join(', ')}`).join('; ') : 'none'}; length ${Math.min(...dl)}-${Math.max(...dl)} chars`);
    console.log(`JSON-LD blocks parsed: ${r.ldCount}; questions: ${r.questionCount} on ${countryPages.length} country pages, each equal to its FAQPage JSON-LD`);
    console.log(`country page HTML: min ${kb(sizes[0])}, median ${kb(sizes[sizes.length >> 1])}, max ${kb(sizes.at(-1))}; over 70 KB: ${sizes.filter((b) => b > 70 * 1024).length}; largest ${biggest.join(', ')}`);
    console.log(`other pages: ${r.pages.filter((p) => p.kind !== 'country').map((p) => `${p.url} ${kb(p.bytes)}`).join(', ')}`);
    console.log(`facts and figures: ${r.factRows} rows on ${countryPages.length} country pages equal to data/facts.json, ${r.factRanked} of them ranked and linked to their list; ${r.hubLinks} hub links checked`);
    console.log(`sitemap: ${locs.length} URLs; game routes linked: ${r.gameRoutes.size} distinct; lessons, lists and comparisons linked: ${r.otherPages.size} distinct; outbound link hosts: ${[...r.outbound].map(([h, n]) => `${h} (${n})`).join(', ')}`);
  } else {
    console.log(`[${r.locale}] ${r.pages.length} pages (${countryPages.length} country), ${r.own} catalog exports of its own; titles ${r.titles} unique, ${longT.length} over 60 chars; descriptions ${r.descs} unique, length ${Math.min(...dl)}-${Math.max(...dl)}; ${r.questionCount} questions, ${r.factRows} fact rows (${r.factRanked} ranked), ${r.hubLinks} hub links; country page median ${kb(sizes[sizes.length >> 1])}, max ${kb(sizes.at(-1))}; lang, canonical, hreflang, picker and prefixed links on every page`);
  }
}
if (problems.length) {
  console.log(`\nFAILED: ${problems.length} problems`);
  const kinds = new Map();
  for (const p of problems) { const k = p.replace(/^\[[a-z]+\] /, '').replace(/^[A-Z]{3}: /, '').replace(/\/[a-z0-9/-]+\/:? ?/, '').split(/ [A-ZÀ-Ý"“„«(]/)[0].slice(0, 60); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
  if (kinds.size > 1) console.log(`  by kind: ${[...kinds].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${n} × ${k}`).join('; ')}`);
  for (const p of problems.slice(0, 40)) console.log('  ' + p);
  if (problems.length > 40) console.log(`  … ${problems.length - 40} more`);
  process.exit(1);
}
console.log('\nverify ok');
