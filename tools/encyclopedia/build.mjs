// Static encyclopedia pages for World Survey: /countries/<slug>/ for the 195 countries, /countries/<region>/ for
// the five regions, /countries/<region>/<subregion>/ for the 24 subregions (src/subregions.js) and /countries/,
// the index that lists the countries by region and from A to Z, in every language of src/i18n/locales.js; the
// index the search box of the static pages reads (find.mjs); and for English also sitemap.xml and
// robots-sitemap.txt.
//
//   node tools/encyclopedia/build.mjs <outDir>                 # every language (build.py: dist), one process each
//   node tools/encyclopedia/build.mjs <outDir> --locale=de     # one language: <outDir>/de/countries/…
//   node tools/encyclopedia/build.mjs <outDir> --with-assets   # also copy fonts, flags, icon, og.png (local preview)
//
// Inputs: data/countries.json, data/world.json, data/encyclopedia.json (from fetch.mjs), data/facts.json
// (tools/facts/collect.mjs), tools/facts/currency-corrections.json, data/names.json and the cached Natural
// Earth marine polygons (water names on the maps). No network and no external requests: every asset URL is
// root-absolute on the same origin. The pages need no JavaScript: the one inline block is Speculation Rules, which
// is data, and the search script (assets/find.js) only improves a link.
//
// This file is layout and data. Every word a page prints comes from the page catalog (tools/i18n/<code>.mjs
// over en.mjs), names from data/names.json, figures from Intl; pages are written with unprefixed addresses and
// finishPage() adds the language prefix, the hreflang set and the picker.
//
// Links out of these pages are made from the same sources as their targets: game routes from src/routes.js,
// lessons from src/game/course.js, list and comparison pages from tools/reference/urls.mjs.
import { readFile, writeFile, mkdir, copyFile, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { ROOT, CACHE, SITE, REGIONS, MIN_RANK_YEAR, slug, esc } from './lib.mjs';
import { createMapper } from './map.mjs';
import { writeRegionRelief } from './relief.mjs';
import { makeProse, makeQuestions, fromBottom, isSarPair } from './prose.mjs';
import { speculationTagFor } from './speculation.mjs';
import { makeFind } from './find.mjs';
import { buildRoutes, regionSlug as routeRegionSlug } from '../../src/routes.js';
import { buildCourse } from '../../src/game/course.js';
import { SUBREGIONS, subregionsOf } from '../../src/subregions.js';
import { letterOf } from '../../src/i18n/locales.js';
import { LISTS, LISTS_INDEX, COMPARE_INDEX, LANGUAGES_INDEX, CURRENCIES_INDEX, ORGANISATIONS_INDEX, ORGANISATIONS, footNav, listLabel, listPath, comparePath, languagePath, currencyPath, listOfFact, listOfMeasure, referencePaths } from '../reference/urls.mjs';
import { FIELDS, GROUPS } from '../facts/registry.mjs';
import { applyCorrections } from '../facts/corrections.mjs';
import { loadLocale, localesFromArgs, LOCALES, DEFAULT_LOCALE } from '../i18n/load.mjs';
import { localizeCountries, countryRef, placeOf, regionPlace, subregionPlace, tiers, fit } from '../i18n/data.mjs';
import { finishPage, outDir, PICKER_SLOT, stylesheetHref } from '../i18n/pages.mjs';
import { runPerLocale } from '../i18n/spawn.mjs';
import { HEAD_LINK as ENTITY_MAP_LINK } from '../entitymap/lib.mjs';

const argv = process.argv.slice(2);
const outArg = argv.find((a) => !a.startsWith('--'));
if (!outArg) {
  console.error('usage: node tools/encyclopedia/build.mjs <outDir> [--locale=<code>] [--with-assets]');
  process.exit(2);
}
const OUT = path.resolve(process.cwd(), outArg);
const WITH_ASSETS = argv.includes('--with-assets');
// Development only: --only=PER,LIE renders just those country pages (sitemap still lists every page).
const ONLY = new Set((argv.find((a) => a.startsWith('--only='))?.slice(7) ?? '').split(',').filter(Boolean));

// Without --locale (or with several): one process per language, all at once.
const asked = localesFromArgs(argv);
if (!asked || asked.length !== 1) {
  const t0 = Date.now();
  try {
    const results = await runPerLocale(import.meta.url, argv, asked ?? LOCALES);
    for (const r of results) {
      if (r.stderr.trim()) console.error(r.stderr.trim().split('\n').map((l) => `[${r.locale}] ${l}`).join('\n'));
      console.log(r.stdout.trim());
    }
    console.log(`encyclopedia: ${results.length} languages (${results.map((r) => r.locale).join(', ')}), ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    process.exit(0);
  } catch (err) {
    console.error(`encyclopedia build failed:\n${err.message}`);
    process.exit(1);
  }
}
const LOCALE = asked[0];
const L = await loadLocale(LOCALE);
const { T, F } = L;
const IS_DEFAULT = LOCALE === DEFAULT_LOCALE;
const OUT_L = outDir(OUT, LOCALE);

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };

// ---------- Inputs ----------
const cj = await readJson(path.join(ROOT, 'data/countries.json'));
const topo = await readJson(path.join(ROOT, 'data/world.json'));
const encDoc = await readJson(path.join(ROOT, 'data/encyclopedia.json'));
const factsDoc = await readJson(path.join(ROOT, 'data/facts.json'));
applyCorrections(cj, encDoc);
const marinePath = path.join(CACHE, 'ne/ne_50m_geography_marine_polys.geojson');
let marine = { type: 'FeatureCollection', features: [] };
if (await exists(marinePath)) marine = await readJson(marinePath);
else console.error('warning: marine polygons not cached (run fetch.mjs); maps will have no water names');

const enc = encDoc.countries;
// The country table as this language prints it: `name` and `capital` are display names, `en` the English name.
const countries = localizeCountries(cj.countries, L);
const all = new Map(countries.map((c) => [c.iso3, c]));
const sov = countries.filter((c) => c.sovereign).sort((a, b) => F.compare(a.name, b.name));
if (sov.length !== 195) throw new Error(`expected 195 countries, got ${sov.length}`);
for (const c of sov) if (!enc[c.iso3]) throw new Error(`data/encyclopedia.json has no ${c.iso3}; rerun fetch.mjs`);
for (const c of sov) if (!factsDoc.countries[c.iso3]) throw new Error(`data/facts.json has no ${c.iso3}; rerun tools/facts/collect.mjs`);
// The pages carry the date of the newest data on them.
const GENERATED = [encDoc.generated, factsDoc.generated].sort().pop();
const RETRIEVED = '2026-11-03';

const regionSlug = (r) => slug(r);
const countryUrl = (c) => c.url;
const regionUrl = (r) => `/countries/${regionSlug(r)}/`;
const reserved = new Set(REGIONS.map(regionSlug));
for (const c of sov) if (reserved.has(c.slug)) throw new Error(`country slug ${c.slug} collides with a region page`);

// The subregions with their countries, A to Z in this language, and `place`, what the catalog's sentences take.
const subs = new Map(SUBREGIONS.map((s) => [s.key, { ...s, title: L.subregionName(s.key), place: subregionPlace(s.key, L), members: sov.filter((c) => c.subregion === s.key) }]));
const partsOf = (region) => subregionsOf(region).map((s) => subs.get(s.key));
for (const c of sov) if (subs.get(c.subregion)?.region !== c.region) throw new Error(`src/subregions.js has no ${c.subregion} in ${c.region} (${c.iso3})`);
for (const s of subs.values()) if (!s.members.length) throw new Error(`no country is in ${s.key} (src/subregions.js)`);

// Where the names of this language come from, for the Sources list: the CLDR version and the date of the
// Wikidata labels as data/names.json records them; `peaks` says whether the highest points are Wikidata labels
// (true) or named by the language's own rule (false).
const NAME_SOURCES = {
  cldr: (L.nameSources ?? []).map((x) => /CLDR (\S+)/.exec(x.name)?.[1]).find(Boolean) ?? '',
  date: (L.nameSources ?? []).find((x) => /Capital/.test(x.what))?.retrieved ?? null,
  peaks: typeof L.grammar?.peakName !== 'function',
};
const wikidataCapitals = new Set(
  (cj.sources.find((s) => /fallback/.test(s.what))?.what.split(':')[1] ?? '').split(',').map((s) => s.trim()).filter(Boolean),
);

// ---------- What the sentences of the catalog receive ----------
// ref(iso3): a country by code, as a sentence gets it. An area the table does not hold is named as given.
const ref = (iso3, fallback) => {
  const c = all.get(iso3);
  return c ? countryRef(c) : countryRef({ iso3: iso3 ?? null, en: fallback ?? iso3, name: fallback ?? iso3, sovereign: false });
};
const place = (c) => placeOf(c, L);
const water = (name) => T.waterName({ en: name });
const point = (latLng, digits = 1) => T.figLatLng(latLng, digits);
const and = (items) => F.list(items);

// ---------- Links into the game, the course and the reference pages ----------
const ROUTES = buildRoutes(L.app);
const ROUTE_BY_PATH = new Map(ROUTES.map((r) => [r.path, r]));
const routeH1 = (p) => {
  const r = ROUTE_BY_PATH.get(p);
  if (!r) throw new Error(`src/routes.js has no ${p}`);
  return r.h1;
};
for (const r of REGIONS) if (routeRegionSlug(r) !== regionSlug(r)) throw new Error(`region slug for ${r} differs between src/routes.js and the encyclopedia`);
// Quizzes with a page per region (/play/find/europe/ ...), in the order src/routes.js lists them.
const REGION_MODES = [...new Set(ROUTES.filter((r) => r.view === 'play' && r.region).map((r) => r.mode))];
const quizUrl = (mode, region) => `/play/${mode}/${regionSlug(region)}/`;
for (const m of REGION_MODES) for (const r of REGIONS) routeH1(quizUrl(m, r));
for (const m of ['find', 'flagquiz', 'capitals']) if (!REGION_MODES.includes(m)) throw new Error(`src/routes.js has no region pages for /play/${m}/`);
const CAPITAL_QUIZ = ROUTE_BY_PATH.has('/play/capitalquiz/') ? '/play/capitalquiz/' : null;
const quizLinks = (region) => [
  ...REGION_MODES.map((m) => [quizUrl(m, region), routeH1(quizUrl(m, region))]),
  ...(CAPITAL_QUIZ ? [[CAPITAL_QUIZ, routeH1(CAPITAL_QUIZ)]] : []),
];
for (const p of ['/learn/', '/atlas/', '/about/', ...REGIONS.map((r) => `/learn/${regionSlug(r)}/`)]) routeH1(p);

// The course is built from the English table, so a lesson has the same countries and address in every
// language; the catalog only names it.
const course = buildCourse(cj.countries, L.app);
const lessonOf = new Map();
for (const l of course.lessons) for (const iso of l.iso3) lessonOf.set(iso, l);
for (const c of sov) if (!lessonOf.has(c.iso3)) throw new Error(`no lesson in src/game/course.js teaches ${c.iso3}`);
const lessonNames = (l) => and(l.iso3.map((iso) => esc(all.get(iso).name)));

// The list pages a country appears on. A ranking list links only when this country has a rank in it, and the
// link carries that rank; the others follow the flag the list is built from. "Smallest countries" is a short
// list (the 30 with the least area, as tools/reference/lists.mjs cuts it), so only those link to it.
// tools/seo/verify.mjs checks every one of these links against the built list page, so a rule that drifts
// from the reference builder fails there.
const RANK_KEY = { neighbours: 'neighbourCount' };
const SMALLEST_LINKED = 30;
const smallestFirst = [...sov].sort((a, b) => a.area - b.area || F.compare(a.name, b.name)).slice(0, SMALLEST_LINKED);
const LIST_RULES = {
  'smallest-countries': (c) => (smallestFirst.includes(c) ? { note: T.rankSmallest({ fromBottom: fromBottom(sov, (o) => o.area, c.area) }) } : null),
  'landlocked-countries': (c) => (c.landlocked ? {} : null),
  'island-countries': (c) => (c.island ? {} : null),
  'capital-cities': (c) => (c.capital ? {} : null),
  'flags-of-the-world': (c) => (c.flag ? {} : null),
};
for (const l of LISTS) if (!LIST_RULES[l.slug] && !l.measure && !l.fact) console.error(`warning: no membership rule for /lists/${l.slug}/; country pages will not link to it`);
function listsFor(c, e) {
  const out = [];
  for (const l of LISTS.filter((x) => x.group === 'core')) {
    const rule = LIST_RULES[l.slug];
    if (rule) {
      const hit = rule(c, e);
      if (hit) out.push({ ...l, ...hit });
    } else if (l.measure) {
      const r = e.ranks[RANK_KEY[l.measure] ?? l.measure];
      if (r?.world) out.push({ ...l, rank: r });
    }
  }
  return out;
}

// Link to a country page when it is one of the 195; plain text otherwise.
const link = (iso3, label) => {
  const c = all.get(iso3);
  const text = esc(label ?? c?.name ?? iso3);
  return c?.sovereign ? `<a href="${countryUrl(c)}">${text}</a>` : text;
};

// Per-country share images: assets/og/<slug>.png, drawn once by tools/seo/og.mjs with English lettering and
// used by every language. A page names its own image only when the file is there; otherwise it keeps the
// site image.
const OG_W = 1200, OG_H = 630;
const ogDir = path.join(ROOT, 'assets', 'og');
const ogImages = new Set((await exists(ogDir)) ? (await readdir(ogDir)).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)) : []);

// ---------- Shared chrome ----------
const WORDMARK = `<a class="wordmark" href="/" aria-label="${esc(T.wordmarkLabel)}"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12.5"/><path d="M3.5 16h25M16 3.5c-4 3.6-6 7.8-6 12.5s2 8.9 6 12.5M16 3.5c4 3.6 6 7.8 6 12.5s-2 8.9-6 12.5"/><path class="tri" d="M16 11.5l3.6 6.3h-7.2z"/></svg><span>${esc(T.siteName)}</span></a>`;
const ICON = {
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17M13 5l7 7-7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v17M5 13l7 7 7-7"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/></svg>',
  globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-2.8 2.4-4.2 5.2-4.2 8.5s1.4 6.1 4.2 8.5M12 3.5c2.8 2.4 4.2 5.2 4.2 8.5s-1.4 6.1-4.2 8.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5l11 6.5-11 6.5z"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 21V4M5.5 4.5h12l-2.5 4 2.5 4h-12"/></svg>',
};
const speculationTag = speculationTagFor(LOCALE);
const find = makeFind(L);

function head({ title, desc, url, jsonld, type = 'website', image = null, region = false }) {
  const ld = JSON.stringify(jsonld).replace(/</g, '\\u003c');
  // A page with its own share image says how big it is and what it shows; the rest share the site image.
  const og = image
    ? `<meta property="og:image" content="${SITE}${image.src}">
<meta property="og:image:width" content="${image.width}">
<meta property="og:image:height" content="${image.height}">
<meta property="og:image:alt" content="${esc(image.alt)}">`
    : `<meta property="og:image" content="${SITE}/assets/og.png">`;
  const tw = image
    ? `<meta name="twitter:image" content="${SITE}${image.src}">
<meta name="twitter:image:alt" content="${esc(image.alt)}">`
    : `<meta name="twitter:image" content="${SITE}/assets/og.png">`;
  return `<!doctype html>
<html lang="${LOCALE}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta name="theme-color" content="#f4f5f0">
<meta name="color-scheme" content="light">
<meta property="og:type" content="${type}">
<meta property="og:locale" content="${L.ogLocale}">
<meta property="og:site_name" content="${esc(T.siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
${og}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
${tw}
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
${ENTITY_MAP_LINK}
<link rel="preload" href="/assets/fonts/archivo-latin-wdth-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${stylesheetHref()}">${region ? '\n<style>@view-transition { navigation: none; }</style>' : ''}
<script type="application/ld+json">${ld}</script>
${speculationTag}
<script src="/assets/analytics.js" defer></script>
${find.script}
</head>
<body>
<div class="neat" aria-hidden="true"></div>`;
}

function mast(current) {
  const nav = [[T.navCountries, '/countries/'], ...REGIONS.map((r) => [L.regionName(r), regionUrl(r)])]
    .map(([t, u]) => `<a href="${u}"${current === u ? ' aria-current="page"' : ''}>${esc(t)}</a>`).join('');
  return `<header class="mast">${WORDMARK}<nav aria-label="${esc(T.mastLabel)}">${nav}</nav>${find.control}${PICKER_SLOT}<a class="btn play" href="/">${ICON.play}${esc(T.navPlay)}</a></header>`;
}

// The footer is the same on every static page (footNav in tools/reference/urls.mjs), so it marks no link as current.
const colophon = `<footer class="colophon"><nav class="foot" aria-label="${esc(T.siteName)}">${footNav(T).map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</nav><p>${T.footNote({ maker: '<a href="https://aimantas.com/">Aimantas</a>' })}</p></footer>
</body>
</html>
`;

function crumbs(items) {
  const li = items.map(([name, url], i) => (i === items.length - 1 ? `<li aria-current="page">${esc(name)}</li>` : `<li><a href="${url}">${esc(name)}</a></li>`)).join('');
  return `<nav class="crumbs" aria-label="${esc(T.crumbsLabel)}"><ol>${li}</ol></nav>`;
}
const breadcrumbLd = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + url })),
});
const webSite = { '@type': 'WebSite', name: T.siteName, url: `${SITE}/` };

const regionLinks = (current) =>
  `<ul class="regions">${REGIONS.map((r) => `<li><a href="${regionUrl(r)}"${current === r ? ' aria-current="page"' : ''}>${esc(L.regionName(r))} <span class="num">${sov.filter((c) => c.region === r).length}</span></a></li>`).join('')}</ul>`;

// Countries as a ruled list of flags and names; `current` is the page the list stands on.
const flagImg = (c, w, h) => (flagUrl(c) ? `<img src="${flagUrl(c)}" width="${w}" height="${h}" alt="" loading="lazy">` : '');
const countryList = (list, current = null) => `<ul class="clist">${list.map((c) => `<li><a href="${countryUrl(c)}"${c === current ? ' aria-current="page"' : ''}>${flagImg(c, 28, 21)}<span>${esc(c.name)}</span></a></li>`).join('')}</ul>`;
const itemList = (name, list) => ({ '@type': 'ItemList', name, numberOfItems: list.length, itemListElement: list.map((c, k) => ({ '@type': 'ListItem', position: k + 1, name: c.name, url: SITE + countryUrl(c) })) });

// ---------- Text helpers ----------
// Long single words get a narrower H1 on small screens so map lettering never breaks mid-word.
const h1Class = (name) => {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  return longest >= 11 ? ' class="l"' : longest >= 9 ? ' class="m"' : '';
};
const yr = (y) => (y ? ` <span class="yr">${y}</span>` : '');
const rankCell = (r, key) => (r?.[key] ? `<span class="rank">${T.rankHtml({ rank: r[key], of: r[key === 'world' ? 'worldOf' : 'regionOf'] })}</span>` : '<span class="rank">—</span>');
const flagUrl = (c) => (c.flag ? `/${c.flag}` : null);
const areaNum = (a) => (a < 10 ? F.fixed(a, 2) : F.int(a));

const titleFor = (c) => fit(60, tiers(T.countryTitle, { c: countryRef(c) }));

function descFor(c, e) {
  const n = e.sovereignNeighbourCount;
  const only = n === 1 ? e.neighbours.find((x) => x.sovereign) : null;
  // Promise World Bank figures only when the page has some.
  const hasWorldBank = c.population != null || c.gdp != null || c.lifeExpectancy != null || Object.values(e.stats).some(Boolean);
  const cands = tiers(T.countryDesc, {
    c: countryRef(c), population: c.population, year: c.populationYear, area: c.area, island: c.island, landlocked: c.landlocked,
    neighbours: n, neighbour: only ? ref(only.iso3, only.name) : null, place: place(c), hasWorldBank,
  });
  // The last tier is the lead alone, cut if even that is too long.
  return cands.slice(0, -1).find((s) => s.length <= 160) ?? cands.at(-1).slice(0, 160);
}

// ---------- Facts and figures (data/facts.json) ----------
// The facts the collector published, by group, and for each ranked one the order of its list page (rank, then
// value, then name) so a country can name the countries just above and below it.
const FACT_FIELDS = FIELDS.filter((f) => factsDoc.fields[f.id]);
for (const f of FACT_FIELDS) if (!T[`factRow_${f.id}`]) throw new Error(`the page catalog has no factRow_${f.id}`);
const factOf = (c, id) => factsDoc.countries[c.iso3].facts[id] ?? null;
const factRank = (c, id) => factsDoc.countries[c.iso3].ranks[id] ?? null;
const factOrder = new Map(FACT_FIELDS.filter((f) => f.rank).map((f) => [f.id, sov.filter((c) => factRank(c, f.id)).sort((a, b) => factRank(a, f.id).world - factRank(b, f.id).world || factOf(b, f.id).value - factOf(a, f.id).value || F.compare(a.name, b.name))]));
const hubPaths = new Set(referencePaths(cj.countries));
const hubLink = (href, label) => {
  if (!hubPaths.has(href)) throw new Error(`${href} is not a page in tools/reference/urls.mjs`);
  return `<a href="${href}">${esc(label)}</a>`;
};
const orgById = new Map(ORGANISATIONS.map((o) => [o.id, o]));
for (const o of ORGANISATIONS) if (!T[`orgName_${o.id}`]) throw new Error(`the page catalog has no orgName_${o.id}`);
const orgName = (o) => T[`orgName_${o.id}`];
const leftCount = sov.filter((c) => factOf(c, 'drivingSide')?.value === 'left').length;
// A world rank as a link to the list that ranks it.
const rankLink = (r, listSlug) => `<span class="rank">${listSlug ? `<a href="${listPath(listSlug)}">` : ''}${T.rankHtml({ rank: r.world, of: r.worldOf })}${listSlug ? '</a>' : ''}</span>`;
// The list page that ranks one of the measures in "How it compares", if there is one.
const listOfKey = (key) => (listOfMeasure.get(key === 'neighbourCount' ? 'neighbours' : key) ?? listOfFact.get(key))?.slug ?? null;

function factRow(c, f) {
  const row = T[`factRow_${f.id}`], d = factOf(c, f.id), label = T.factsColRank;
  if (!d) return `<tr><th scope="row">${esc(row)}</th><td><span class="num">—</span><span class="src">${T.noData}</span></td><td class="r none" data-label="${label}">—</td></tr>`;
  const source = T[`srcShort_${d.source}`];
  const list = listOfFact.get(f.id);
  if (f.id === 'drivingSide') {
    // Only a country on the list links to it: a link to a list is a claim to be on it (tools/seo/verify.mjs).
    const side = list && d.value === 'left' ? `<span class="src"><a href="${listPath(list.slug)}">${esc(T.factsLeftOf({ n: leftCount }))}</a></span>` : '—';
    return `<tr><th scope="row">${esc(row)}</th><td>${esc(T[`drivingSide_${d.value}`])}<span class="src">${esc(T.factsUndated({ source }))}</span></td><td class="r${side === '—' ? ' none' : ''}" data-label="${label}">${side}</td></tr>`;
  }
  const fig = `<span class="num">${esc(T[`factFig_${f.id}`](d.value))}</span>`;
  const stale = d.year != null && d.year < MIN_RANK_YEAR;
  const notRanked = T[`factsNotRanked_${f.id}`];
  const src = `${d.year != null ? T.factsDated({ year: d.year, source, unitNote: T[`factUnitNote_${f.id}`] }) : T.factsUndated({ source })}${f.rank && stale ? T.factsStale({ minYear: MIN_RANK_YEAR }) : !f.rank && notRanked ? `${T.noteSeparator}${notRanked}` : ''}`;
  const r = f.rank ? factRank(c, f.id) : null;
  let rank = '—';
  if (r && list) {
    // The countries next to this one in the list: the nearest with a better rank and the nearest with a worse
    // one. Countries that share its rank are passed over, so "1st" is never "after" anyone.
    const order = factOrder.get(f.id), at = order.indexOf(c);
    const above = order.slice(0, at).reverse().find((o) => factRank(o, f.id).world < r.world), below = order.slice(at + 1).find((o) => factRank(o, f.id).world > r.world);
    const near = T.factsBetween({ above: above ? ref(above.iso3) : null, below: below ? ref(below.iso3) : null });
    rank = `${rankLink(r, list.slug)}${near ? `<span class="src">${near}</span>` : ''}`;
  }
  return `<tr><th scope="row">${esc(row)}</th><td>${f.id === 'highestPoint' ? L.peakIn(T.factsPeak({ name: esc(d.name), fig }), d.name) : fig}<span class="src">${esc(src)}</span></td><td class="r${rank === '—' ? ' none' : ''}" data-label="${label}">${rank}</td></tr>`;
}

function factsSection(c) {
  const groups = GROUPS.map((g) => [g, FACT_FIELDS.filter((f) => f.group === g)]).filter(([, fs]) => fs.length);
  if (!groups.length) return '';
  // A group with no figure at all for this country (Vatican City) says so once instead of row by row.
  const body = groups.map(([g, fs]) => `<tr class="grp"><th scope="colgroup" colspan="3">${esc(T[`group_${g}`])}</th></tr>${fs.some((f) => factOf(c, f.id)) ? fs.map((f) => factRow(c, f)).join('') : `<tr><td colspan="3"><span class="src">${esc(T.factsGroupEmpty)}</span></td></tr>`}`).join('');
  const mine = factsDoc.countries[c.iso3].organisations.map((id) => orgById.get(id)).filter(Boolean).sort((a, b) => F.compare(orgName(a), orgName(b)));
  const orgs = ORGANISATIONS.length ? `<div class="more"><div><h3>${esc(T.factsOrgsHeading)}</h3><p>${T.factsOrgsLead({ c: countryRef(c), k: mine.length, total: ORGANISATIONS.length })}</p>${mine.length ? `<ul class="regions">${mine.map((o) => `<li>${hubLink(o.path, orgName(o))}</li>`).join('')}</ul>` : ''}<p class="note">${esc(T.factsOrgsSource({ date: factsDoc.generated }))}. ${hubLink(ORGANISATIONS_INDEX, T.navAllOrganisations)}</p></div></div>` : '';
  const hasGov = groups.some(([g]) => g === 'governance');
  return `<section class="section measure" id="facts"><h2>${esc(T.factsHeading)} <small>${esc(T.factsSub)}</small></h2>
<div class="table-wrap"><table class="ruled figs"><thead><tr><th scope="col">${T.colMeasure}</th><th scope="col">${T.colFigure}</th><th scope="col" class="r">${T.factsColRank}</th></tr></thead><tbody>${body}</tbody>
<caption>${esc(T.factsCaption)}</caption></table></div>${hasGov ? `\n<p class="note">${esc(T.factsGovernanceNote)}</p>` : ''}
${orgs}
</section>`;
}

// The sources of the facts on one country page: only what the page shows.
function factSources(c) {
  const out = [];
  const shown = FACT_FIELDS.map((f) => [f, factOf(c, f.id)]).filter(([, d]) => d);
  const cc = '<span>(<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</span>';
  const span = (list) => { const ys = list.map(([, d]) => d.year).filter(Boolean); return ys.length ? (Math.min(...ys) === Math.max(...ys) ? `${Math.min(...ys)}` : `${Math.min(...ys)}–${Math.max(...ys)}`) : null; };
  const wdi = shown.filter(([, d]) => d.source === 'wdi'), wgi = shown.filter(([, d]) => d.source === 'wgi'), wd = shown.filter(([, d]) => d.source === 'wikidata');
  const S = factsDoc.sources;
  if (wdi.length) out.push(T.factsSourceWb({ years: span(wdi), date: S.wdi.retrieved, updated: S.wdi.apiLastUpdated ?? null, link: `<a href="${S.wdi.url}">${esc(L.sourceName(S.wdi.name))}</a>`, licence: cc }));
  if (wgi.length) out.push(T.factsSourceWgi({ year: span(wgi), date: S.wgi.retrieved, link: `<a href="${S.wgi.url}">${esc(L.sourceName(S.wgi.name))}</a>`, licence: cc }));
  const hasOrgs = ORGANISATIONS.length > 0;
  if (wd.length || hasOrgs) out.push(T.factsSourceWikidata({ date: S.wikidata.retrieved, link: `<a href="${S.wikidata.url}">${esc(S.wikidata.name)}</a>`, licence: `<span>(<a href="${S.wikidata.licenceUrl}">${esc(S.wikidata.licence)}</a>)</span>`, peak: wd.some(([f]) => f.id === 'highestPoint'), side: wd.some(([f]) => f.id === 'drivingSide'), orgs: hasOrgs }));
  return out;
}

// ---------- Country page ----------
function countryPage(c, i, mapper) {
  const e = enc[c.iso3];
  const me = countryRef(c), where = place(c);
  const url = countryUrl(c);
  const title = titleFor(c);
  const desc = descFor(c, e);
  const prev = sov[(i - 1 + sov.length) % sov.length], next = sov[(i + 1) % sov.length];
  const R = e.ranks;
  const map = mapper.countryMap(c);
  const X = { T, ref, place: where, all, enc, sov, water, compare: F.compare, languageName: L.languageName, currencyName: L.currencyName, point };
  const paras = makeProse(c, e, X);
  const part = subs.get(c.subregion);
  const crumbItems = [[T.siteName, '/'], [T.navCountries, '/countries/'], [c.regionName, regionUrl(c.region)], [part.title, part.path], [c.name, url]];
  const questions = makeQuestions(c, e, X);
  const image = ogImages.has(c.slug) ? { src: `/assets/og/${c.slug}.png`, width: OG_W, height: OG_H, alt: T.countryShareAlt({ c: me, hasPopulation: c.population != null }) } : null;
  const official = L.officialName(c, e.official);

  const alternate = [...new Set([e.official, ...e.nativeNames.map((n) => n.official), ...e.altSpellings, ...(IS_DEFAULT ? [] : [official, c.en])])].filter((s) => s && s !== c.name);
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Country',
        '@id': `${SITE}${url}#country`,
        name: c.name,
        alternateName: alternate,
        url: SITE + url,
        ...(flagUrl(c) ? { image: SITE + flagUrl(c) } : {}),
        geo: { '@type': 'GeoCoordinates', latitude: c.labelLatLng[0], longitude: c.labelLatLng[1] },
        containedInPlace: { '@type': 'Place', name: part.title, url: SITE + part.path, containedInPlace: { '@type': 'Place', name: c.regionName, url: SITE + regionUrl(c.region) } },
        ...(c.capital && c.capitalLatLng ? { containsPlace: { '@type': 'City', name: c.capital, geo: { '@type': 'GeoCoordinates', latitude: c.capitalLatLng[0], longitude: c.capitalLatLng[1] } } } : {}),
      },
      breadcrumbLd(crumbItems),
      { '@type': 'WebPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: LOCALE, dateModified: GENERATED, about: { '@id': `${SITE}${url}#country` }, isPartOf: webSite, ...(image ? { primaryImageOfPage: { '@type': 'ImageObject', url: SITE + image.src, width: image.width, height: image.height } } : {}) },
      // The Questions section, word for word.
      {
        '@type': 'FAQPage',
        '@id': `${SITE}${url}#questions`,
        name: T.faqName({ c: me }),
        inLanguage: LOCALE,
        isPartOf: { '@id': SITE + url },
        about: { '@id': `${SITE}${url}#country` },
        mainEntity: questions.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })),
      },
    ],
  };

  // Questions, then the ways on from this sheet: a neighbour to compare with, the lists it is on, its lesson, the quizzes.
  const faqHtml = `<div class="faq">${questions.map(([qn, an]) => `<div><h3>${esc(qn)}</h3><p>${esc(an)}</p></div>`).join('')}</div>`;
  const compareNbs = c.borders.map((iso) => all.get(iso)).filter((o) => o?.sovereign).sort((a, b) => F.compare(a.name, b.name));
  const lists = listsFor(c, e);
  const lesson = lessonOf.get(c.iso3);
  const classmates = lesson.iso3.filter((iso) => iso !== c.iso3).map((iso) => ref(iso));
  const more = [
    compareNbs.length ? `<div><h3>${esc(T.moreCompare)}</h3><ul class="regions">${compareNbs.map((o) => `<li><a href="${comparePath(c, o)}">${esc(T.pairAnd({ a: me, b: countryRef(o) }))}</a></li>`).join('')}</ul></div>` : '',
    lists.length ? `<div><h3>${esc(T.moreLists)}</h3><ul class="ranked">${lists.map((l) => `<li><a href="${listPath(l.slug)}">${esc(listLabel(T, l))}</a>${l.rank ? `<span class="rank">${T.rankHtml({ rank: l.rank.world, of: l.rank.worldOf })}</span>` : l.note ? `<span class="rank">${esc(l.note)}</span>` : ''}</li>`).join('')}</ul></div>` : '',
    `<div><h3>${esc(T.moreLearn)}</h3><p>${T.moreLearnText({ c: me, href: lesson.path, number: lesson.number, total: course.total, lesson: esc(lesson.name), classmates })}</p></div>`,
    `<div><h3>${esc(T.moreQuiz)}</h3><ul class="regions">${quizLinks(c.region).map(([u, t]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul></div>`,
  ].filter(Boolean).join('');

  // Quick facts
  const cur = e.currencies.length ? e.currencies.map((x) => `${hubLink(currencyPath(x.name), L.currencyName(x))} <span class="num">(${esc(x.code)}${x.symbol ? `, ${esc(x.symbol)}` : ''})</span>`).join('<br>') : '—';
  const dem = e.demonym ? esc(T.demonym({ iso3: c.iso3, m: e.demonym.m, f: e.demonym.f })) : '—';
  const facts = [
    [T.labelCapital, c.capital ? esc(c.capital) : '—'],
    [T.labelPopulation, c.population != null ? `<span class="num">${F.int(c.population)}</span>${yr(c.populationYear)}` : '—'],
    [T.labelArea, `<span class="num">${T.figArea(c.area)}</span><br><span class="yr">${T.rankText({ rank: R.area.world, of: 195 })}</span>`],
    [T.labelRegion, `<a href="${regionUrl(c.region)}">${esc(c.regionName)}</a><br><a href="${part.path}">${esc(part.title)}</a>`],
    [T.labelLanguages, c.languages.length ? F.plainList(c.languages.map((l) => hubLink(languagePath(l), L.languageName(l)))) : '—', c.languages.length > 3],
    [T.labelCurrency, cur, e.currencies.length > 2],
    ...(e.demonym && !dem ? [] : [[T.labelDemonym, dem]]),
    [T.labelCallingCode, e.callingCodes ? `<span class="num">${e.callingCodes.map(esc).join(', ')}</span>` : '—'],
    [T.labelDomain, e.tld.length ? `<span class="num">${e.tld.map(esc).join(' ')}</span>` : '—'],
    [T.labelIsoCodes, `<span class="num">${esc(c.iso2 ?? '—')} · ${esc(c.iso3)}${c.ccn3 ? ` · ${esc(c.ccn3)}` : ''}</span>`],
  ];
  if (e.nativeNames.length) facts.push([T.labelNativeNames, e.nativeNames.map((n) => `${esc(n.official)} <span class="yr">${esc(L.languageName(n.language))}</span>`).join('<br>'), true]);
  const factsHtml = facts.map(([k, val, wide]) => `<div${wide ? ' class="wide"' : ''}><dt>${k}</dt><dd>${val}</dd></div>`).join('');

  // How it compares
  const s = e.stats;
  const sovNbs = e.neighbours.filter((x) => x.sovereign), others = e.neighbours.filter((x) => !x.sovereign);
  const otherRefs = others.map((x) => ref(x.iso3, x.name));
  const stale = (year) => year != null && year < MIN_RANK_YEAR;
  const wbRow = (key, val, year, usd = false) => [T[`measure_${key}`], val, year ? T.srcWorldBank({ year, usd, stale: stale(year), minYear: MIN_RANK_YEAR }) : null, stale(year) ? null : R[key], listOfKey(key)];
  const rows = [
    wbRow('population', c.population != null ? `<span class="num">${F.int(c.population)}</span>` : null, c.populationYear),
    [T.measure_area, `<span class="num">${T.figArea(c.area)}</span>`, T.srcWc, R.area, listOfKey('area')],
    wbRow('gdp', c.gdp != null ? `<span class="num">${T.figUsd(c.gdp)}</span>` : null, c.gdpYear, true),
    wbRow('gdpPerCapita', s.gdpPerCapita ? `<span class="num">${T.figUsd(s.gdpPerCapita.value)}</span>` : null, s.gdpPerCapita?.year, true),
    [T.measure_density, e.density ? `<span class="num">${T.figDensity(e.density.value)}</span>` : null, e.density ? T.srcDensity({ year: e.density.populationYear }) : null, R.density, listOfKey('density')],
    wbRow('lifeExpectancy', c.lifeExpectancy != null ? `<span class="num">${T.figYears(c.lifeExpectancy)}</span>` : null, c.lifeExpectancyYear),
    wbRow('urbanPct', s.urbanPct ? `<span class="num">${T.figPct(s.urbanPct.value)}</span>` : null, s.urbanPct?.year),
    wbRow('forestPct', s.forestPct ? `<span class="num">${T.factFig_forestPct(s.forestPct.value)}</span>` : null, s.forestPct?.year),
    wbRow('popGrowthPct', s.popGrowthPct ? `<span class="num">${T.factFig_popGrowthPct(s.popGrowthPct.value)}</span>` : null, s.popGrowthPct?.year),
    wbRow('internetPct', s.internetPct ? `<span class="num">${T.figPct(s.internetPct.value)}</span>` : null, s.internetPct?.year),
    wbRow('fertility', s.fertility ? `<span class="num">${T.factFig_fertility(s.fertility.value)}</span>` : null, s.fertility?.year),
    [T.measure_neighbours, `<span class="num">${e.sovereignNeighbourCount}</span>`, T.srcNeighbours({ others: otherRefs }), R.neighbourCount, listOfKey('neighbourCount')],
  ];
  // The world rank opens the list that ranks the measure; the region rank has no list of its own.
  const worldCell = (r, listSlug) => (r?.world ? rankLink(r, listSlug) : rankCell(r, 'world'));
  const tableRows = rows.map(([label, val, src, r, listSlug]) =>
    `<tr><th scope="row">${label}</th><td>${val ?? '<span class="num">—</span>'}${val && src ? `<span class="src">${esc(src)}</span>` : !val ? `<span class="src">${T.noData}</span>` : ''}</td><td class="r" data-label="${T.colWorld}">${val ? worldCell(r, listSlug) : '—'}</td><td class="r" data-label="${esc(c.regionName)}">${val ? rankCell(r, 'region') : '—'}</td></tr>`).join('');
  const nearList = (list) => and(list.map((iso3) => link(iso3)));

  // Neighbours
  let nbHtml;
  if (e.neighbours.length) {
    nbHtml = `<ul class="nbs">${[...sovNbs, ...others].map((n) => {
      const nc = all.get(n.iso3);
      const them = ref(n.iso3, n.name);
      const notes = [];
      if (c.capital && n.capital) notes.push(T.nbCapitals({ from: esc(c.capital), to: esc(nc?.capital ?? n.capital), measured: n.capitalKm != null }));
      if (!n.sovereign) notes.push(T.nbNoSheet);
      if (!n.inGeometry) notes.push(T.nbTooShort);
      if (n.viaOutlyingSelf) notes.push(T.nbOutlyingSelf({ c: me }));
      if (n.viaOutlyingOther) notes.push(T.nbOutlyingOther({ c: them }));
      return `<li><div class="row"><span class="name">${link(n.iso3, them.name)}</span>${n.capitalKm != null ? `<span class="km">${T.figKm(n.capitalKm)}</span>` : ''}</div>${notes.length ? `<div class="sub">${notes.join(T.noteSeparator)}</div>` : ''}</li>`;
    }).join('')}</ul>${others.length ? `<p class="note">${T.nbOthersNote({ c: me, others: otherRefs, sar: isSarPair(c, others) })}</p>` : ''}`;
  } else {
    nbHtml = `<p class="note">${T.nbNone}</p><ul class="nbs">${e.nearestCapitals.map((n) => {
      const nc = all.get(n.iso3);
      return `<li><div class="row"><span class="name">${link(n.iso3)}</span><span class="km">${T.figKm(n.km)}</span></div><div class="sub">${T.nbCapitals({ from: esc(c.capital), to: esc(nc.capital), measured: false })}</div></li>`;
    }).join('')}</ul>`;
  }

  // Where on Earth
  const h = e.hemispheres, x = e.extremes, a = e.antipode;
  const hemiTxt = T.whereHemisphereList({ main: h.main, extra: h.all.length > h.main.length ? h.all.filter((k) => !h.main.includes(k)) : [] });
  let antiTxt = '—';
  if (a) {
    antiTxt = `<span class="num">${point(a.latLng, 2)}</span><br>`;
    antiTxt += a.kind === 'land'
      ? T.whereAntipodeLand({ land: ref(a.iso3, a.name) })
      : T.whereAntipodeWater({ water: a.name ? water(a.name) : null, km: a.nearestLand.km, land: ref(a.nearestLand.iso3, a.nearestLand.name) });
  }
  const whereRows = [
    [T.whereHemispheres, hemiTxt],
    [T.labelCapital, c.capitalLatLng ? `${esc(c.capital)}<br><span class="num">${point(c.capitalLatLng, 2)}</span>` : '—'],
    [T.whereNorth, x ? `<span class="num">${T.figLat(x.north, 2)}</span>` : '—'],
    [T.whereSouth, x ? `<span class="num">${T.figLat(x.south, 2)}</span>` : '—'],
    [T.whereWest, x ? `<span class="num">${T.figLng(x.west, 2)}</span>` : '—'],
    [T.whereEast, x ? `<span class="num">${T.figLng(x.east, 2)}</span>` : '—'],
    [T.whereSpan, x ? T.whereAbout({ km: x.spanNorthSouthKm }) : '—'],
    [T.whereAntipode({ c: me }), antiTxt],
  ];
  const whereHtml = whereRows.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('');

  // Sources: only the World Bank years this page shows.
  const years = [c.populationYear, c.gdpYear, c.lifeExpectancyYear, ...Object.values(s).map((v) => v?.year)].filter(Boolean);
  const yrRange = years.length ? (Math.min(...years) === Math.max(...years) ? `${Math.min(...years)}` : `${Math.min(...years)}–${Math.max(...years)}`) : null;
  const sources = [
    T.countrySrcBoundaries,
    // In another language the names are not world-countries' English ones: the catalog says where they come
    // from (data/names.json, `sources`). A language that has no such line yet keeps the general one.
    !IS_DEFAULT && L.has('countrySrcNamesLocal') ? T.countrySrcNamesLocal(NAME_SOURCES) : T.countrySrcNames,
    T.countrySrcCapital({ wikidata: wikidataCapitals.has(c.iso3) }),
    yrRange ? T.countrySrcWorldBank({ years: yrRange }) : T.countrySrcWorldBankNone({ c: me }),
    T.countrySrcFlag,
    T.countrySrcRetrieved({ date: RETRIEVED }),
    ...factSources(c),
  ];

  const body = `
${mast(regionUrl(c.region))}
<main class="page">
${crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>${esc(T.countrySheet({ n: i + 1, total: 195, place: where }))}</span><span>${esc(c.iso3)} · ${point(c.labelLatLng)}</span></div>
<div class="tb-body"><h1${h1Class(c.name)}>${esc(c.name)}</h1><p class="deck">${esc(official)}${e.nativeNames.length === 1 && e.nativeNames[0].official !== official ? ` <span>· ${esc(e.nativeNames[0].official)}</span>` : ''}</p></div>
<dl class="tb-cells"><div><dt>${T.labelCapital}</dt><dd>${c.capital ? esc(c.capital) : '—'}</dd></div><div><dt>${T.labelPopulation}</dt><dd>${c.population != null ? `${T.figPeople(c.population)} <small>${c.populationYear}</small>` : '—'}</dd></div><div><dt>${T.labelArea}</dt><dd>${T.figArea(c.area)}</dd></div><div><dt>${T.labelNeighbours}</dt><dd>${e.sovereignNeighbourCount}</dd></div></dl>
</header>
<div class="grid">
<figure class="figure" id="map"><div class="frame">${map.svg}</div><figcaption>${T.countryMapCaption({ c: me, inMap: c.inMap, tiny: c.tiny, hasNeighbours: c.borders.length > 0, centre: point([map.centre[1], map.centre[0]]) })}</figcaption></figure>
<section class="prose measure" aria-label="${esc(T.aboutLabel({ c: me }))}">${paras.map((p, k) => `<p${k === 0 ? ' class="lead"' : ''}>${p}</p>`).join('')}</section>
<aside class="side block" aria-label="${esc(T.quickFacts)}">
<div class="tb-head"><span>${esc(T.quickFacts)}</span><span>${esc(c.iso3)}</span></div>
<div class="tb-body">
${flagUrl(c) ? `<figure class="flag"><img src="${flagUrl(c)}" width="300" height="225" alt="${esc(T.flagOf({ c: me }))}"><figcaption>${esc(T.flagOf({ c: me }))}</figcaption></figure>` : ''}
<div class="actions"><a class="btn btn--go" href="/atlas/${c.slug}/">${ICON.globe}${esc(T.findOnGlobe({ c: me }))}</a><div class="btn-pair"><a class="btn" href="${quizUrl('find', c.region)}">${ICON.play}${esc(routeH1(quizUrl('find', c.region)))}</a><a class="btn" href="${quizUrl('flagquiz', c.region)}">${ICON.flag}${esc(routeH1(quizUrl('flagquiz', c.region)))}</a></div></div>
<dl class="facts">${factsHtml}</dl>
</div>
</aside>
<section class="section measure" id="compare"><h2>${esc(T.compareHeading)} <small>${esc(T.compareSub({ place: where, n: R.area.regionOf }))}</small></h2>
<div class="table-wrap"><table class="ruled cmp"><thead><tr><th scope="col">${T.colMeasure}</th><th scope="col">${T.colFigure}</th><th scope="col" class="r">${T.colWorld}</th><th scope="col" class="r">${esc(c.regionName)}</th></tr></thead><tbody>${tableRows}</tbody>
<caption>${esc(T.compareCaption)}</caption></table></div>
<div class="near"><p><b>${esc(T.closestArea)}</b>${nearList(e.closestInArea)}</p>${e.closestInPopulation.length ? `<p><b>${esc(T.closestPopulation)}</b>${nearList(e.closestInPopulation)}</p>` : ''}</div>
</section>
${factsSection(c)}
<section class="section measure" id="neighbours"><h2>${esc(T.neighboursHeading)} <small>${esc(T.neighboursSub({ n: sovNbs.length, others: others.length }))}</small></h2>${nbHtml}</section>
<section class="section measure" id="where"><h2>${esc(T.whereHeading)} <small>${esc(T.whereSub)}</small></h2><dl class="where">${whereHtml}</dl></section>
<section class="section measure" id="questions"><h2>${esc(T.faqHeading)} <small>${esc(T.faqSub)}</small></h2>${faqHtml}</section>
<section class="section measure" id="more"><h2>${esc(T.moreHeading({ c: me }))} <small>${esc(T.moreSub)}</small></h2><div class="more">${more}</div></section>
<section class="section measure" id="subregion"><h2>${esc(T.countriesOfThe({ place: part.place }))} <small class="num">${part.members.length}</small></h2>${countryList(part.members, c)}
<ul class="regions"><li><a href="${part.path}">${esc(T.shellRegionFacts({ place: part.place }))}</a></li><li><a href="${regionUrl(c.region)}">${esc(T.shellRegionFacts({ place: regionPlace(c.region, L) }))}</a></li></ul></section>
<nav class="measure" aria-label="${esc(T.pagerLabel)}"><div class="pager"><a href="${countryUrl(prev)}" rel="prev"><small>${esc(T.pagerPrev)}</small><span>${esc(prev.name)}</span></a><a href="${countryUrl(next)}" rel="next"><small>${esc(T.pagerNext)}</small><span>${esc(next.name)}</span></a></div>${regionLinks(c.region)}</nav>
<footer class="sources measure"><h2 class="h2">${esc(T.sourcesHeading)}</h2><ul>${sources.map((x) => `<li>${x}</li>`).join('')}</ul></footer>
</div>
</main>
${colophon}`;
  return { url, title, desc, html: head({ title, desc, url, jsonld, type: 'article', image }) + body };
}

// ---------- Region and subregion pages ----------
// What both kinds of page share: the figures of their countries, the relief map with its caption, and the table.
function figuresOf(members) {
  const byArea = [...members].sort((a, b) => b.area - a.area);
  const withPop = members.filter((c) => c.population != null && c.populationYear >= MIN_RANK_YEAR).sort((a, b) => b.population - a.population);
  const landlocked = members.filter((c) => c.landlocked), islands = members.filter((c) => c.island);
  return {
    area: members.reduce((s, c) => s + c.area, 0),
    largest: countryRef(byArea[0]),
    populous: countryRef(withPop[0]),
    extremes: T.regionExtremes({
      largest: countryRef(byArea[0]), largestArea: byArea[0].area, smallest: countryRef(byArea.at(-1)), smallestArea: byArea.at(-1).area,
      most: countryRef(withPop[0]), mostPop: withPop[0].population, mostYear: withPop[0].populationYear, fewest: countryRef(withPop.at(-1)), fewestPop: withPop.at(-1).population,
    }),
    shape: landlocked.length || islands.length ? T.regionShape({ n: members.length, landlocked: landlocked.map(countryRef), islands: islands.map(countryRef) }) : null,
  };
}

// The map: /assets/regions/<slug>.webp is its shaded relief, written once, by the English run.
async function reliefMap(name, draw) {
  const relief = `regions/${name}.webp`;
  const map = draw(`/assets/${relief}`);
  if (IS_DEFAULT) await writeRegionRelief(path.join(OUT, 'assets', relief), map);
  return map;
}
const mapFigure = (map, place, n, view) => `<figure class="figure" id="map">
<div class="frame" id="region-sheet">${map.svg}</div>
<figcaption>
<label><input type="checkbox" checked aria-controls="region-sheet">${esc(T.regionMapNames)}</label>
<a href="/atlas/#${view}">${ICON.globe}${esc(T.regionOpenAtlas)}</a>
<details><summary aria-label="${esc(T.regionMapInfo)}" title="${esc(T.regionMapInfo)}">${ICON.info}</summary>
<p>${T.regionMapCaption({ place, n, centre: point([map.centre[1], map.centre[0]]) })}</p></details>
</figcaption>
</figure>`;

const countryTable = (members) => `<div class="table-wrap"><table class="ruled ctable"><thead><tr><th scope="col" class="flagcell"><span class="sr-only">${esc(T.colFlag)}</span></th><th scope="col" aria-sort="ascending" data-sort-type="text">${esc(T.colCountry)}<span class="src">${esc(T.labelCapital)}</span></th><th scope="col" class="r" data-sort-type="number">${esc(T.labelPopulation)}</th><th scope="col" class="r" data-sort-type="number">${esc(T.colAreaKm2)}</th></tr></thead><tbody>${members.map((c) => `<tr><td class="flagcell">${flagImg(c, 24, 18)}</td><th scope="row" data-sort="${esc(c.name)}"><a href="${countryUrl(c)}">${esc(c.name)}</a><span class="src">${c.capital ? esc(c.capital) : '—'}</span></th><td class="r" data-sort="${c.population ?? ''}">${c.population != null ? `<span class="num">${F.int(c.population)}</span><span class="src">${c.populationYear}</span>` : '—'}</td><td class="r" data-sort="${c.area}"><span class="num">${areaNum(c.area)}</span></td></tr>`).join('')}</tbody>
<caption>${esc(T.regionTableCaption)}</caption></table></div>`;

const paragraphs = (list) => list.filter(Boolean).map((x, k) => `<p${k === 0 ? ' class="lead"' : ''}>${x}</p>`).join('');
const chips = (links) => `<ul class="regions">${links.map(([u, t, n]) => `<li><a href="${u}">${esc(t)}${n != null ? ` <span class="num">${n}</span>` : ''}</a></li>`).join('')}</ul>`;
const lessonItems = (lessons) => `<ol class="ranked lessons">${lessons.map((l) => `<li><a href="${l.path}">${esc(l.name)}</a><span class="sub">${T.regionLesson({ number: l.number, countries: lessonNames(l) })}</span></li>`).join('')}</ol>`;
// The name fills its column: the size follows its longest word (assets/encyclopedia.css, .region-intro h1).
const areaH1 = (name) => {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  const size = longest > 12 ? 'w13' : longest > 10 ? 'w11' : longest > 8 ? 'w9' : longest > 6 ? 'long-name' : null;
  return `<h1${size ? ` class="${size}"` : ''}>${esc(name)}</h1>`;
};

async function regionPage(region, mapper) {
  const members = sov.filter((c) => c.region === region);
  const parts = partsOf(region);
  const where = regionPlace(region, L);
  const url = regionUrl(region);
  const map = await reliefMap(regionSlug(region), (relief) => mapper.regionMap(region, members, relief));
  const fig = figuresOf(members);
  const title = fit(60, tiers(T.regionTitle, { place: where }));
  const desc = T.regionDesc({ place: where, n: members.length, largest: fig.largest, populous: fig.populous }).slice(0, 160);
  const crumbItems = [[T.siteName, '/'], [T.navCountries, '/countries/'], [where.regionName, url]];
  const lessons = course.byRegion(region);
  const learnUrl = `/learn/${regionSlug(region)}/`;
  const quizzes = quizLinks(region);
  const bySize = [...parts].sort((a, b) => b.members.length - a.members.length || F.compare(a.title, b.title));
  const lead = T.regionLead({ place: where, n: members.length, subregions: bySize.map((s) => ({ name: s.title, a: `<a href="${s.path}">${esc(s.title)}</a>`, n: s.members.length })), area: fig.area });

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: LOCALE, dateModified: GENERATED, isPartOf: webSite, about: { '@type': 'Place', name: where.regionName, containsPlace: parts.map((s) => ({ '@type': 'Place', name: s.title, url: SITE + s.path })) } },
      breadcrumbLd(crumbItems),
      itemList(T.countriesOf({ place: where }), members),
    ],
  };
  // Mix distinct silhouettes, crosses, stripes and colours at thumbnail size.
  const examples = {
    Europe: ['FRA', 'SWE', 'ITA'], Africa: ['KEN', 'ZAF', 'TUN'], Asia: ['JPN', 'IND', 'KOR'],
    Americas: ['BRA', 'CAN', 'ARG'], Oceania: ['AUS', 'PNG', 'FJI'],
  };
  const flags = examples[region].map((iso) => `<img src="${flagUrl(all.get(iso))}" width="28" height="21" alt="">`).join('');
  const allLabel = esc(T.allCountries({ n: members.length })), partsLabel = esc(T.subregionsOf({ place: where }));
  const body = `
${mast(url)}
<main class="page region-page">
<div class="region-intro">
<header class="title">
${crumbs(crumbItems)}
${areaH1(where.regionName)}
<p class="deck">${esc(T.regionDeck({ place: where, n: members.length }))}</p>
</header>
${mapFigure(map, where, members.length, regionSlug(region))}
<div class="region-play">
<div class="actions">
<a class="btn btn--go" href="${quizUrl('find', region)}">${ICON.play}<span>${esc(routeH1(quizUrl('find', region)))}</span>${ICON.next}</a>
<a class="btn" href="${quizUrl('flagquiz', region)}">${ICON.flag}<span>${esc(routeH1(quizUrl('flagquiz', region)))}</span><span class="sample-flags">${flags}</span></a>
</div>
<nav aria-label="${esc(where.regionName)}"><a href="#subregions">${partsLabel}${ICON.down}</a><a href="#list">${allLabel}${ICON.down}</a><a href="#learn">${esc(T.regionLearnHeading)}${ICON.down}</a></nav>
</div>
</div>
<div class="region-content">
<section class="section measure" id="subregions"><h2>${partsLabel} <small class="num">${parts.length}</small></h2>
<ul class="parts">${parts.map((s) => `<li><h3><a href="${s.path}">${esc(s.title)}</a> <span class="num">${s.members.length}</span></h3><p>${s.members.map((c) => `<a href="${countryUrl(c)}">${esc(c.name)}</a>`).join(', ')}</p></li>`).join('')}</ul></section>
<section class="section" id="list"><h2>${allLabel} <small>${esc(T.sortAZ)}</small></h2>
${countryTable(members)}</section>
<aside><section class="prose measure"><h2 class="h2">${esc(T.regionSheet({ n: members.length }))}</h2>
${paragraphs([lead, fig.extremes, fig.shape])}</section></aside>
<section class="section measure" id="learn"><h2>${esc(T.regionLearnHeading)} <small>${esc(T.regionLearnSub({ lessons: lessons.length, quizzes: quizzes.length }))}</small></h2><div class="more">
<div><h3><a href="${learnUrl}">${esc(routeH1(learnUrl))}</a>${esc(T.regionLessons({ n: lessons.length }))}</h3>${lessonItems(lessons)}</div>
<div><h3>${esc(T.regionQuizzes)}</h3>${chips(quizzes)}</div>
<div><h3>${esc(T.regionRank)}</h3>${chips([...LISTS.map((l) => [listPath(l.slug), listLabel(T, l)]), ...REFERENCE_INDEXES])}</div>
</div></section>
<nav class="measure wide" aria-label="${esc(T.regionsLabel)}"><h2 class="h2">${esc(T.regionOthers)}</h2>${regionLinks(region)}</nav>
</div>
</main>
${colophon}`;
  // The primary actions leave the static atlas for WebGL. Use the game's
  // immediate navigation so Chromium never starts a transition it must abort.
  return { url, title, desc, html: head({ title, desc, url, jsonld, region: true }) + body };
}
const REFERENCE_INDEXES = [[LISTS_INDEX, T.navAllLists], [COMPARE_INDEX, T.regionCompare], [LANGUAGES_INDEX, T.navLanguages], [CURRENCIES_INDEX, T.navCurrencies], [ORGANISATIONS_INDEX, T.navOrganisations]];
const CORE_LISTS = LISTS.filter((l) => l.group === 'core').map((l) => [listPath(l.slug), listLabel(T, l)]);

async function subregionPage(key, mapper) {
  const { region, slug: name, path: url, title: h1, place: where, members } = subs.get(key);
  const n = members.length;
  const parent = regionPlace(region, L);
  const map = await reliefMap(name, (relief) => mapper.subregionMap(key, members, relief));
  const fig = figuresOf(members);
  const title = fit(60, tiers(T.subregionTitle, { place: where }));
  const desc = fit(160, tiers(T.subregionDesc, { place: where, n, largest: fig.largest, populous: fig.populous }));
  const crumbItems = [[T.siteName, '/'], [T.navCountries, '/countries/'], [parent.regionName, regionUrl(region)], [h1, url]];
  // The lessons that teach these countries, in the order of the course; the quizzes are the region's.
  const lessons = [...new Set(members.map((c) => lessonOf.get(c.iso3)))].sort((a, b) => a.number - b.number);
  const quizzes = quizLinks(region);
  const lead = T.subregionLead({ place: where, parent: { ...parent, a: `<a href="${regionUrl(region)}">${esc(parent.regionName)}</a>` }, n, countries: members.map(countryRef), area: fig.area });
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: LOCALE, dateModified: GENERATED, isPartOf: webSite, about: { '@type': 'Place', name: h1, containedInPlace: { '@type': 'Place', name: parent.regionName, url: SITE + regionUrl(region) } } },
      breadcrumbLd(crumbItems),
      itemList(T.countriesOfThe({ place: where }), members),
    ],
  };
  const allLabel = esc(T.allCountries({ n }));
  const others = partsOf(region).filter((s) => s.key !== key);
  const body = `
${mast(regionUrl(region))}
<main class="page region-page">
<div class="region-intro">
<header class="title">
${crumbs(crumbItems)}
${areaH1(h1)}
<p class="deck">${esc(T.regionDeck({ place: where, n }))}</p>
</header>
${mapFigure(map, where, n, name)}
<div class="region-play">
<div class="actions">
<a class="btn btn--go" href="/atlas/#${name}">${ICON.globe.replace('<svg ', '<svg class="line" ')}<span>${esc(T.openOnGlobe({ place: where }))}</span>${ICON.next}</a>
<a class="btn" href="${quizUrl('find', region)}">${ICON.play}<span>${esc(routeH1(quizUrl('find', region)))}</span>${ICON.next}</a>
</div>
<nav aria-label="${esc(h1)}"><a href="#list">${allLabel}${ICON.down}</a><a href="#learn">${esc(T.regionLearnHeading)}${ICON.down}</a></nav>
</div>
</div>
<div class="region-content">
<section class="section" id="list"><h2>${allLabel} <small>${esc(T.sortAZ)}</small></h2>
${countryTable(members)}</section>
<aside><section class="prose measure"><h2 class="h2">${esc(T.subregionSheet({ n }))}</h2>
${paragraphs([lead, fig.extremes, fig.shape])}
<p class="note">${esc(T.subregionNote)}</p></section></aside>
<section class="section measure" id="learn"><h2>${esc(T.regionLearnHeading)} <small>${esc(T.regionLearnSub({ lessons: lessons.length, quizzes: quizzes.length }))}</small></h2><div class="more">
<div><h3>${esc(T.subregionLessons)}</h3>${lessonItems(lessons)}</div>
<div><h3>${esc(T.regionQuizzes)}</h3>${chips(quizzes)}</div>
<div><h3>${esc(T.regionRank)}</h3>${chips([...CORE_LISTS, ...REFERENCE_INDEXES])}</div>
</div></section>
<nav class="measure wide" aria-label="${esc(parent.regionName)}"><h2 class="h2">${esc(T.subregionOthers({ place: parent }))}</h2>${chips([...others.map((s) => [s.path, s.title, s.members.length]), [regionUrl(region), T.countriesOfThe({ place: parent }), sov.filter((c) => c.region === region).length]])}</nav>
</div>
</main>
${colophon}`;
  return { url, title, desc, html: head({ title, desc, url, jsonld, region: true }) + body };
}

// ---------- Index ----------
function indexPage() {
  const url = '/countries/';
  const title = T.indexTitle;
  const counts = REGIONS.map((r) => [r, sov.filter((c) => c.region === r).length]).sort((a, b) => b[1] - a[1]);
  const desc = T.indexDesc({ regions: counts.map(([r, n]) => ({ name: L.regionName(r), n })) });
  const crumbItems = [[T.siteName, '/'], [T.navCountries, url]];
  const byRegion = REGIONS.map((r) => `<div class="reg" id="${regionSlug(r)}"><h3 class="h2"><a href="${regionUrl(r)}">${esc(L.regionName(r))}</a> <small class="num">${sov.filter((c) => c.region === r).length}</small></h3>
${partsOf(r).map((s) => `<div class="part"><h4><a href="${s.path}">${esc(s.title)}</a> <span class="num">${s.members.length}</span></h4>${countryList(s.members)}</div>`).join('\n')}</div>`).join('\n');
  const letters = new Map();
  for (const c of sov) { const l = letterOf(c.name, LOCALE); letters.set(l, [...(letters.get(l) ?? []), c]); }
  const az = [...letters].map(([letter, list]) => `<div class="letter" id="az-${letter.toLowerCase()}"><h3>${esc(letter)}</h3><ul>${list.map((c) => `<li><a href="${countryUrl(c)}">${esc(c.name)}</a></li>`).join('')}</ul></div>`).join('');
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': SITE + url, url: SITE + url, name: title, description: desc, inLanguage: LOCALE, dateModified: GENERATED, isPartOf: webSite },
      breadcrumbLd(crumbItems),
      itemList(T.indexH1, sov),
    ],
  };
  const jump = [['regions', T.indexByRegion], ['az', T.indexAZ], ['topics', T.indexTopics]];
  const body = `
${mast(url)}
<main class="page">
${crumbs(crumbItems)}
<header class="block title">
<div class="tb-head"><span>${esc(T.indexSheet)}</span><span>${esc(T.indexRegions)}</span></div>
<div class="tb-body"><h1 class="l">${esc(T.indexH1)}</h1><p class="deck">${esc(T.indexDeck)}</p></div>
</header>
<div class="grid index">
<section class="prose measure wide"><p class="lead">${esc(T.indexLead)}</p>
<nav class="jump" aria-label="${esc(T.indexJump)}">${jump.map(([id, t]) => `<a href="#${id}">${esc(t)}${ICON.down}</a>`).join('')}</nav></section>
<section class="section wide" id="regions"><h2>${esc(T.indexByRegion)} <small>${esc(T.indexRegions)}</small></h2>${regionLinks(null)}
${byRegion}</section>
<section class="section wide" id="az"><h2>${esc(T.indexAZ)} <small class="num">${sov.length}</small></h2>
<nav class="letters" aria-label="${esc(T.indexAZ)}">${[...letters.keys()].map((letter) => `<a href="#az-${letter.toLowerCase()}">${esc(letter)}</a>`).join('')}</nav>
<div class="az">${az}</div></section>
<section class="section wide" id="topics"><h2>${esc(T.indexTopics)}</h2>${chips([...CORE_LISTS, ...REFERENCE_INDEXES])}</section>
</div>
</main>
${colophon}`;
  return { url, title, desc, html: head({ title, desc, url, jsonld }) + body };
}

// ---------- Write ----------
async function copyDir(from, to, filter = () => true) {
  await mkdir(to, { recursive: true });
  for (const f of await readdir(from)) if (filter(f)) await copyFile(path.join(from, f), path.join(to, f));
}

const t0 = Date.now();
if (!ONLY.size) await rm(path.join(OUT_L, 'countries'), { recursive: true, force: true });
// Stylesheet, fonts, flags and share images have one address for every language: the English run writes them.
if (IS_DEFAULT) {
  await mkdir(path.join(OUT, 'assets'), { recursive: true });
  for (const f of ['encyclopedia.css', 'find.js']) await copyFile(path.join(ROOT, 'assets', f), path.join(OUT, 'assets', f));
  if (WITH_ASSETS) {
    await copyDir(path.join(ROOT, 'assets/fonts'), path.join(OUT, 'assets/fonts'));
    await copyDir(path.join(ROOT, 'assets/flags'), path.join(OUT, 'assets/flags'), (f) => f.endsWith('.svg'));
    for (const f of ['icon.svg', 'og.png', 'analytics.js']) if (await exists(path.join(ROOT, 'assets', f))) await copyFile(path.join(ROOT, 'assets', f), path.join(OUT, 'assets', f));
  }
  // The share images go with the pages that name them, so a page never points at a file that is not there.
  if (ogImages.size) {
    if (!ONLY.size) await rm(path.join(OUT, 'assets/og'), { recursive: true, force: true });
    await copyDir(ogDir, path.join(OUT, 'assets/og'), (f) => f.endsWith('.png'));
  }
}

const mapper = createMapper(topo, countries, marine, {
  upper: F.upper,
  km: (km) => T.figKm(km),
  water,
  countryTitle: (c) => T.mapTitleCountry({ c: countryRef(c) }),
  regionTitle: (region, n) => T.mapTitleRegion({ n, place: regionPlace(region, L) }),
  subregionTitle: (key, n) => T.mapTitleRegion({ n, place: subregionPlace(key, L) }),
});
const pages = [];
pages.push(indexPage());
const urlsAll = ['/', '/countries/', ...REGIONS.map(regionUrl), ...SUBREGIONS.map((s) => s.path), ...[...sov].sort((a, b) => a.en.localeCompare(b.en, 'en')).map(countryUrl)];
if (!ONLY.size) {
  if (IS_DEFAULT) await mkdir(path.join(OUT, 'assets/regions'), { recursive: true });
  for (const r of REGIONS) pages.push(await regionPage(r, mapper));
  for (const s of SUBREGIONS) pages.push(await subregionPage(s.key, mapper));
}
sov.forEach((c, i) => { if (!ONLY.size || ONLY.has(c.iso3)) pages.push(countryPage(c, i, mapper)); });

for (const p of pages) {
  const dir = path.join(OUT_L, p.url);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), finishPage(p.html, { url: p.url, locale: LOCALE, label: L.t('lang.label') }));
}

await mkdir(path.dirname(path.join(OUT, find.file)), { recursive: true });
await writeFile(path.join(OUT, find.file), find.json);

// The first sitemap: the country pages with the date of their data. tools/seo/build.mjs reads the dates from
// it and writes the final one, with every language.
if (IS_DEFAULT) {
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsAll.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${GENERATED}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  await writeFile(path.join(OUT, 'sitemap.xml'), sitemap);
  await writeFile(path.join(OUT, 'robots-sitemap.txt'), `Sitemap: ${SITE}/sitemap.xml\n`);
}

const sizes = pages.map((p) => Buffer.byteLength(p.html)).sort((a, b) => a - b);
const fell = [...L.fallbacks].map(([name, n]) => `${name} ×${n}`);
if (fell.length) console.error(`warning: ${fell.length} catalog functions of ${LOCALE} threw and were answered in English: ${fell.slice(0, 8).join(', ')}${fell.length > 8 ? ' …' : ''}`);
console.log(`encyclopedia [${LOCALE}]: ${pages.length} pages (195 countries, 5 regions, ${SUBREGIONS.length} subregions, index)${IS_DEFAULT ? `, sitemap ${urlsAll.length} URLs` : ''}, max ${(sizes.at(-1) / 1024).toFixed(1)} KB, median ${(sizes[sizes.length >> 1] / 1024).toFixed(1)} KB, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
