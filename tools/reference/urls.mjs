// URL contract for the reference pages: /lists/, /compare/ and the hubs /languages/, /currencies/ and
// /organisations/. The page generator in this folder, the country pages (tools/encyclopedia) and the sitemap
// (tools/seo) all import from here, so a link and the page it points to can never drift apart.
//
// Paths are the same in every language (the language is a prefix added when a page is written) and are made
// from English names only. Nothing here holds text: a list's name comes from the page catalog through
// listLabel(T, list), the footer's words through footNav(T).
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, slug } from '../encyclopedia/lib.mjs';
import { FIELDS, EXISTING_STAT_LISTS } from '../facts/registry.mjs';
import { ENTITY_MAP_HTML, FOOTER_LABEL } from '../entitymap/lib.mjs';

// data/facts.json (tools/facts/collect.mjs) decides which fact lists and organisations exist: a field or an
// organisation that failed its checks there has no page, so nothing can link to one.
const factsFile = path.join(ROOT, 'data/facts.json');
if (!existsSync(factsFile)) throw new Error('data/facts.json not found; run: node tools/facts/collect.mjs');
const FACTS = JSON.parse(readFileSync(factsFile, 'utf8'));

// One page per list at /lists/<slug>/. `measure` names the field the table ranks by, where there is one.
// The first twelve are written by hand in lists.mjs (`group: 'core'`); `id` names their text in the catalog
// (listName_population, listTitle_population ...).
const CORE_LISTS = [
  { id: 'population', slug: 'countries-by-population', measure: 'population' },
  { id: 'area', slug: 'countries-by-area', measure: 'area' },
  { id: 'gdp', slug: 'countries-by-gdp', measure: 'gdp' },
  { id: 'gdpPerCapita', slug: 'countries-by-gdp-per-capita', measure: 'gdpPerCapita' },
  { id: 'density', slug: 'countries-by-population-density', measure: 'density' },
  { id: 'lifeExpectancy', slug: 'countries-by-life-expectancy', measure: 'lifeExpectancy' },
  { id: 'neighbours', slug: 'countries-by-number-of-neighbours', measure: 'neighbours' },
  { id: 'smallest', slug: 'smallest-countries', measure: 'area' },
  { id: 'landlocked', slug: 'landlocked-countries' },
  { id: 'island', slug: 'island-countries' },
  { id: 'capitals', slug: 'capital-cities' },
  { id: 'flags', slug: 'flags-of-the-world' },
].map((l) => ({ ...l, group: 'core' }));
// The rest come from the facts registry: one ranking per ranked fact that data/facts.json holds, one per ranked
// figure data/encyclopedia.json already held, and the list of countries that drive on the left. `fact` is the
// field id (its text is factListName_<id> and the other fact entries); `from` says which data file holds the values.
const FACT_LISTS = [
  ...EXISTING_STAT_LISTS.map((f) => ({ slug: f.list, measure: f.id, fact: f.id, group: f.group, from: 'encyclopedia' })),
  ...FIELDS.filter((f) => f.list && FACTS.fields[f.id]).map((f) => ({ slug: f.list, ...(f.rank ? { measure: f.id } : {}), fact: f.id, group: f.group, from: 'facts' })),
];
export const LISTS = [...CORE_LISTS, ...FACT_LISTS];
if (new Set(LISTS.map((l) => l.slug)).size !== LISTS.length) throw new Error('two lists share a slug');
// A list's name in a page catalog.
export function listLabel(T, l) {
  const label = l.fact ? T[`factListName_${l.fact}`] : T[`listName_${l.id}`];
  if (!label) throw new Error(`the page catalog has no name for /lists/${l.slug}/`);
  return label;
}
export const listOfFact = new Map(FACT_LISTS.map((l) => [l.fact, l]));
// The core lists that rank a figure the country pages print, by the key of that figure.
export const listOfMeasure = new Map(CORE_LISTS.filter((l) => l.measure && l.slug !== 'smallest-countries').map((l) => [l.measure, l]));

export const LISTS_INDEX = '/lists/';
export const COMPARE_INDEX = '/compare/';
// The HTML site map: one page linking every URL in sitemap.xml. tools/seo/build.mjs writes it (it runs last and
// holds the full URL list); every static footer and the game's home sheet link to it.
export const SITE_MAP = '/sitemap/';
// The iPhone app's help page and privacy policy (the App Store's support and privacy URLs): written by hand in
// app/ (English) and app/<code>/ (each language), copied by build.py, given their hreflang set and picker by
// tools/seo/build.mjs. The same two addresses in every language, like every other page.
export const APP_HELP = '/app/';
export const APP_PRIVACY = '/app/privacy/';
export const APP_PAGES = [APP_HELP, APP_PRIVACY];
// The site's own privacy page, written and built the same way (privacy/ and privacy/<code>/ in the source).
export const PRIVACY = '/privacy/';
// Every page written by hand, and where its source is: '/app/privacy/' is app/privacy/index.html in English
// and app/de/privacy/index.html in German (the language comes after the first folder; in the build it comes
// first, as in every address).
export const OWN_PAGES = [...APP_PAGES, PRIVACY];
export function ownPageSource(urlPath, locale = null) {
  const [folder, ...rest] = urlPath.split('/').filter(Boolean);
  return [folder, ...(locale ? [locale] : []), ...rest, 'index.html'].join('/');
}
// A translated privacy page says that the English one governs and links it: the one link a hand-written page
// may have to a page of another language. The app's policy must carry it; the site's may.
export const GOVERNING_LINK = new Map([[APP_PRIVACY, { min: 1, max: 1 }], [PRIVACY, { min: 0, max: 1 }]]);
// The footer's contact link: an address to write to, the same in every language.
export const CONTACT = 'mailto:hello@aimantas.com';
export const listPath = (listSlug) => `/lists/${listSlug}/`;

// The English name of a country record, localized or not: slugs never change with the language.
const en = (c) => c.en ?? c.name;

// Two countries always make the same URL whichever one you start from: slugs in alphabetical order.
export function comparePath(a, b) {
  const [x, y] = [slug(en(a)), slug(en(b))].sort();
  return `/compare/${x}-vs-${y}/`;
}

// Every pair of sovereign countries that share a land border, once each.
export function comparePairs(countries) {
  const byIso = new Map(countries.map((c) => [c.iso3, c]));
  const seen = new Set();
  const pairs = [];
  for (const a of countries) {
    if (!a.sovereign) continue;
    for (const iso of a.borders || []) {
      const b = byIso.get(iso);
      if (!b?.sovereign) continue;
      const key = [a.iso3, b.iso3].sort().join('-');
      if (seen.has(key)) continue;
      seen.add(key);
      const [first, second] = [a, b].sort((p, q) => slug(en(p)).localeCompare(slug(en(q))));
      pairs.push({ a: first, b: second, path: comparePath(first, second) });
    }
  }
  return pairs.sort((p, q) => p.path.localeCompare(q.path));
}

// ---------- Hubs: one page per language, currency and organisation, and an index for each ----------
export const LANGUAGES_INDEX = '/languages/';
export const CURRENCIES_INDEX = '/currencies/';
export const ORGANISATIONS_INDEX = '/organisations/';
export const languagePath = (name) => `${LANGUAGES_INDEX}${slug(name)}/`;
export const currencyPath = (name) => `${CURRENCIES_INDEX}${slug(name)}/`;
export const organisationPath = (o) => `${ORGANISATIONS_INDEX}${o.slug}/`;
// Top-level folders the reference generator owns, and the three of them that are hubs.
export const HUB_SECTIONS = ['languages', 'currencies', 'organisations'];
export const REFERENCE_SECTIONS = ['lists', 'compare', ...HUB_SECTIONS];

// The organisations that passed their membership check: { id, slug, qid, members: [iso3], path }.
export const ORGANISATIONS = FACTS.organisations.map((o) => ({ ...o, path: organisationPath(o) }));

// Languages and currencies as the country table lists them for the 195: { name, slug, path, members: [iso3] },
// A to Z by their English name, which is also their key. Two names that make the same slug stop the build.
// Pass the table after tools/facts/corrections.mjs has been applied to it.
function hubsOf(countries, key, toPath) {
  const by = new Map();
  for (const c of countries) {
    if (!c.sovereign) continue;
    for (const name of c[key] ?? []) {
      if (!by.has(name)) by.set(name, []);
      by.get(name).push(c.iso3);
    }
  }
  const hubs = [...by].map(([name, members]) => ({ name, slug: slug(name), path: toPath(name), members: members.sort() })).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const seen = new Map();
  for (const h of hubs) {
    if (!h.slug) throw new Error(`${key}: "${h.name}" makes an empty slug`);
    if (seen.has(h.slug)) throw new Error(`${key}: "${h.name}" and "${seen.get(h.slug)}" share the slug ${h.slug}`);
    seen.set(h.slug, h.name);
  }
  return hubs;
}
export const languageHubs = (countries) => hubsOf(countries, 'languages', languagePath);
export const currencyHubs = (countries) => hubsOf(countries, 'currencies', currencyPath);

// A language or currency page that lists a single country. Since 28 November 2026 it is indexed like every
// other page (hreflang, sitemap, site map): tools/reference/hubs.mjs gives it a section on its one country and
// one on the languages or currencies around it, so it says more than the country page does about its subject.
// The detection stays, for that builder and for the verifiers that check the extra sections are there.
export const isSingleCountryHub = (hub) => hub.members.length === 1;
export const singleCountryHubPaths = (countries) => new Set([...languageHubs(countries), ...currencyHubs(countries)].filter(isSingleCountryHub).map((h) => h.path));

// The footer of every static page: [text, path] in order. One list, so the two page generators cannot drift;
// the three verify scripts spell the expected markup out themselves. The last link is the EntityMap
// (tools/entitymap): a file of the site, not a page of one language, so its address has no language prefix
// and its label is the standard's name in every language.
export { ENTITY_MAP_HTML };
export const footNav = (T) => [
  [T.navCountries, '/countries/'], [T.navLists, LISTS_INDEX], [T.navCompare, COMPARE_INDEX],
  [T.navLanguages, LANGUAGES_INDEX], [T.navCurrencies, CURRENCIES_INDEX], [T.navOrganisations, ORGANISATIONS_INDEX],
  [T.navLearn, '/learn/'], [T.navAtlas, '/atlas/'], [T.navPlay, '/'], [T.navApp, APP_HELP], [T.navAbout, '/about/'],
  [T.navContact, CONTACT], [T.navPrivacy, PRIVACY], [T.navSiteMap, SITE_MAP],
  [FOOTER_LABEL, ENTITY_MAP_HTML],
];

// Paths of every reference page that is written. All of them are indexed: they go to the sitemap of each
// language, to its site map page and to llms.txt.
export function referencePaths(countries) {
  return [
    LISTS_INDEX, ...LISTS.map((l) => listPath(l.slug)),
    COMPARE_INDEX, ...comparePairs(countries).map((p) => p.path),
    LANGUAGES_INDEX, ...languageHubs(countries).map((h) => h.path),
    CURRENCIES_INDEX, ...currencyHubs(countries).map((h) => h.path),
    ORGANISATIONS_INDEX, ...ORGANISATIONS.map((o) => o.path),
  ];
}
// The addresses of the atlas view of one country: /atlas/<slug>/, the game shell with that country on the
// globe (tools/seo/build.mjs writes them). `countries` are the sovereign ones, with their English names.
export const atlasPath = (c) => `/atlas/${slug(c.en ?? c.name)}/`;
