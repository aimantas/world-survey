// World Survey: the English text of the static pages (country pages, lists, comparisons, the language,
// currency and organisation pages, the site map and the pre-rendered shells of the game). Every other language
// (de.mjs, es.mjs, pt.mjs, fr.mjs) exports the same names; a name missing there falls back to the entry here.
// The contract is tools/i18n/README.md and `node tools/i18n/check.mjs` compares the catalogs.
//
// HOW ENTRIES WORK
//   export const name = 'Text';                 a label, a heading, a whole sentence without data.
//   export const name = (d) => `…`;             a sentence built from data. `d` is one object; the comment
//                                               above each function names its fields and where the text
//                                               appears. A function always returns a string.
//   export const figName = (value) => `…`;      names that start with fig, factFig_ or factCell_ take the
//                                               bare value and print it with its unit.
//   name_<id>                                   one entry per fact, measure, list, group or organisation
//                                               (factRow_birthRate, orgName_un). Translate each; the id
//                                               after the underscore is never shown.
//
// WHAT ARRIVES AS DATA
//   A country       { iso3, en, name, html, a, capital, capitalHtml }: `name` is the name in the page's
//                   language (data/names.json), `en` the English name, `html` the name escaped for markup,
//                   `a` the name as a link to its country page (plain text when it has no page), `capital`
//                   and `capitalHtml` the capital. Articles and prepositions come from the grammar module
//                   of the language, src/i18n/grammar/<code>.js, by `iso3` and name (inCountry(iso3, name),
//                   ofCountry …); the game uses the same module. English keeps its own below: needsThe.
//   A place         { region, regionName, subregion, subregionName, useRegion }: `region` and `subregion`
//                   are the English keys ('Americas', 'Caribbean'), the …Name fields are in the page's
//                   language. `useRegion` says the subregion would repeat the country's own name.
//   Numbers         raw. Print them with F (tools/i18n/format.mjs) for your language: F.int, F.fixed,
//                   F.compact, F.percent, F.list, F.date. Ordinals and plurals are yours to write.
//   seed            a stable number per country and sentence. Where English rotates between phrasings it
//                   picks by `seed % variants`; a language may offer more, fewer or one.
//   tier            0, 1, 2 … asks for a shorter version each time (titles of 60 characters, descriptions
//                   of 160). Return '' when there is no shorter one.
//   html            true where the sentence is printed as markup: use `html` and `a` of a country and escape
//                   any other text you add. Entries marked "text" are escaped by the builder: use `name`.
//
//   A highest point  `name` or `peak`: the English Wikidata label, escaped ("Mount Logan"). Print it as it
//                   comes, or put it through your grammar module's peakName: whatever a function leaves in
//                   English the builder puts in the page's language afterwards (L.peakIn in load.mjs), so a
//                   name is never localised twice and never stays English where the language has one.
//
// English only: needsThe, ordinal, nth, count and the other helpers at the top are not exported and need no
// translation. Exports that start with llms belong to llms.txt, which is published in English only.
import { formatters } from './format.mjs';

const F = formatters('en');
const { int, fixed } = F;
const and = F.list;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- English grammar (not exported) ----------

// Names that read with "the" in running text ("the United States", "the Marshall Islands").
const needsThe = (en) => /^(United |Republic of |Central African |Dominican |Czech Republic)|Islands$|^(Netherlands|Philippines|Bahamas|Maldives|Gambia|DR Congo)$/.test(en);
// A country with its article where English wants one. `text` is what to print: c.name, c.html or c.a.
const the = (c, text = c.name, start = false) => (needsThe(c.en) ? `${start ? 'The' : 'the'} ${text}` : text);
const theA = (c, start = false) => the(c, c.a, start);
const theHtml = (c, start = false) => the(c, c.html, start);
const theText = (c, start = false) => the(c, c.name, start);
const nm = (c, html) => (html ? c.html : c.name);
const theNm = (c, html, start = false) => the(c, nm(c, html), start);
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const be = (n, one, many) => (n === 1 ? one : many);
const vary = (seed, list) => list[seed % list.length];
const tierOf = (tier, list) => list[tier ?? 0] ?? '';
// A sentence that ends with a name that ends in a full stop ("Washington D.C.") takes no second one.
const stop = (text) => (/\.$/.test(text) ? text : `${text}.`);
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const count = (n) => (n >= 0 && n <= 10 ? WORDS[n] : int(n));
function ordinal(n) {
  const s = n % 100;
  if (s >= 11 && s <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
}
// "largest", "2nd-largest" ...
const nth = (n, word) => (n === 1 ? word : `${ordinal(n)}-${word}`);
const nCountries = (n) => `${int(n)} ${n === 1 ? 'country' : 'countries'}`;
const pct = (v, d = 1) => `${fixed(v, d)}%`;
// "the Americas", "the Caribbean", and every other region or subregion by its name. A subregion arrives here as a
// place of its own (subregionPlace in data.mjs), with its key in `region`.
const theRegion = (p) => (p.region === 'Americas' || p.region === 'Caribbean' ? `the ${p.regionName}` : p.regionName);
// Where a country is, as English says it: "the Caribbean", "Western Europe", "the Americas".
const wherePhrase = (p) => (p.useRegion ? theRegion(p) : p.subregion === 'Caribbean' ? `the ${p.subregionName}` : p.subregionName);
const STATE_WORD = { VAT: 'state', PSE: 'state' };
const kindOf = (c) => STATE_WORD[c.iso3] ?? 'country';
const HEMISPHERE = { Northern: 'Northern', Southern: 'Southern', Eastern: 'Eastern', Western: 'Western' };
const hemi = (k) => HEMISPHERE[k] ?? k;

// ---------- Figures with their unit ----------

// figPeople(value): a count of people in words above a million, on title blocks and in sentences.
export function figPeople(n) {
  if (n == null) return '';
  if (n >= 1e9) return `${fixed(n / 1e9, 2)} billion`;
  if (n >= 1e7) return `${fixed(n / 1e6, 1)} million`;
  if (n >= 1e6) return `${fixed(n / 1e6, 2)} million`;
  return int(n);
}
// figUsd(value): an amount in current US dollars, in words above a million.
export function figUsd(n) {
  if (n == null) return '';
  if (n >= 1e12) return `US$${fixed(n / 1e12, 2)} trillion`;
  if (n >= 1e9) return `US$${fixed(n / 1e9, 1)} billion`;
  if (n >= 1e6) return `US$${fixed(n / 1e6, 0)} million`;
  return `US$${int(n)}`;
}
// figArea(km2): an area with its unit; two decimals under 10 km².
export const figArea = (a) => `${a < 10 ? fixed(a, 2) : int(a)} km²`;
// figKm(km): a whole distance with its unit.
export const figKm = (km) => `${int(km)} km`;
// figKm1(km): a distance between capitals; one decimal under 10 km.
export const figKm1 = (km) => (km < 10 ? `${fixed(km, 1)} km` : `${int(km)} km`);
// figSide(km): the side of a square, in metres under a kilometre (the smallest countries).
export const figSide = (km) => (km < 1 ? `${int(km * 1000)} m` : `${fixed(km, 1)} km`);
// figYears(value): years of life.
export const figYears = (v) => `${fixed(v, 1)} years`;
// figPct(value): a percentage with one decimal.
export const figPct = (v) => pct(v);
// figPerKm2(text): a density already printed as a number, with its unit (people per km²).
export const figPerKm2 = (text) => `${text} per km²`;
// figLat(lat, digits) and figLng(lng, digits): a coordinate with its hemisphere letter. Near 0° one decimal
// would print "0.0°" for a point that is not on the line, so two are shown.
export function figLat(lat, d = 1) {
  if (Math.abs(lat) < 0.005) return '0°';
  const dd = Math.abs(lat) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lat), dd)}°${lat >= 0 ? 'N' : 'S'}`;
}
// figLng(lng, digits): a longitude with E or W.
export function figLng(lng, d = 1) {
  if (Math.abs(lng) < 0.005) return '0°';
  const dd = Math.abs(lng) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lng), dd)}°${lng >= 0 ? 'E' : 'W'}`;
}
// figLatLng([lat, lng], digits): a point, latitude first.
export const figLatLng = ([lat, lng], d = 1) => `${figLat(lat, d)} ${figLng(lng, d)}`;
// figTimes(ratio): "2.4 times", "24 times", "1,530 times" in the comparisons and lists.
export const figTimes = (r) => (r >= 9.95 ? `${int(r)} times` : `${fixed(r, 1).replace(/\.0$/, '')} times`);
// figMore(ratio): how much larger as a percentage, "18%" or "0.4%".
export const figMore = (r) => {
  const p = (r - 1) * 100;
  return p >= 0.95 ? `${Math.round(p)}%` : `${fixed(p, 1)}%`;
};

// ---------- Names and words used on every page ----------

export const siteName = 'World Survey';
// The wordmark's label for screen readers, in the masthead of every static page.
export const wordmarkLabel = 'World Survey, play the game';
// The masthead: its name for screen readers, its first link and the button into the game.
export const mastLabel = 'Atlas';
export const navCountries = 'Countries';
export const navPlay = 'Play';
// The footer links of every static page, in order.
export const navLists = 'Lists';
export const navCompare = 'Compare';
export const navLanguages = 'Languages';
export const navCurrencies = 'Currencies';
export const navOrganisations = 'Organisations';
export const navLearn = 'Learn';
export const navAtlas = 'Atlas';
export const navAbout = 'About';
export const navSiteMap = 'Site map';
// The footer's contact link (an email address) and the link to /privacy/.
export const navContact = 'Contact';
export const navPrivacy = 'Privacy';
export const navApp = 'iPhone app';
// Buttons and links to the index pages.
export const navAllLists = 'All lists';
export const navAllLanguages = 'All languages';
export const navAllCurrencies = 'All currencies';
export const navAllOrganisations = 'All organisations';
// { n }: the number of country pages. A button on lists and hubs.
export const navAllCountries = ({ n }) => `All ${n} country pages`;
// { maker }: the maker's name as a link (HTML). The last line of every static page.
export const footNote = ({ maker }) => `World Survey, a geography game on a 3D globe. Made by ${maker}.`;
export const crumbsLabel = 'Breadcrumb';
export const sourcesHeading = 'Sources';
// Source names as the tables print them.
export const srcWb = 'World Bank';
export const srcWc = 'world-countries';
export const noData = 'No data';
export const noDataLower = 'no data';
// Between notes on one line: "Lima to Quito; capital to capital".
export const noteSeparator = '; ';
// Column heads shared by the tables.
export const colFlag = 'Flag';
export const colCountry = 'Country';
export const colMeasure = 'Measure';
export const colFigure = 'Figure';
export const colWorld = 'World';
export const colRegion = 'Region';
export const colRank = 'Rank';
export const colAreaKm2 = 'Area km²';
export const sortAZ = 'A–Z';
// Labels of the facts on title blocks and in Quick facts.
export const labelCapital = 'Capital';
export const labelPopulation = 'Population';
export const labelArea = 'Area';
export const labelNeighbours = 'Neighbours';
export const labelRegion = 'Region';
export const labelLanguages = 'Languages';
export const labelCurrency = 'Currency';
export const labelDemonym = 'Demonym';
export const labelCallingCode = 'Calling code';
export const labelDomain = 'Internet domain';
export const labelIsoCodes = 'ISO codes';
export const labelNativeNames = 'Official name in local languages';
// The measures of "How it compares", the comparison table and the list columns, one per id.
export const measure_population = 'Population';
export const measure_area = 'Area';
export const measure_gdp = 'GDP';
export const measure_gdpPerCapita = 'GDP per capita';
export const measure_density = 'Population density';
export const measure_lifeExpectancy = 'Life expectancy';
export const measure_urbanPct = 'Urban population';
export const measure_forestPct = 'Forest area';
export const measure_popGrowthPct = 'Population growth';
export const measure_internetPct = 'Internet users';
export const measure_fertility = 'Fertility rate';
export const measure_neighbours = 'Land neighbours';
// { rank, of }: a rank with the number ranked, as markup ("12th <small>of 194</small>"). Every ranked cell.
export const rankHtml = ({ rank, of }) => `${ordinal(rank)} <small>of ${of}</small>`;
// { rank, of }: the same as plain text ("12th of 195"), under the area in Quick facts.
export const rankText = ({ rank, of }) => `${ordinal(rank)} of ${of}`;
// { fromBottom }: a place counted from the smallest ("smallest", "3rd-smallest"), beside "The smallest countries".
export const rankSmallest = ({ fromBottom }) => nth(fromBottom, 'smallest');
// { c }: alt text and caption of a flag, the country without its article. Country pages.
export const flagOf = ({ c }) => `Flag of ${c.name}`;
// { c }: alt text of a flag in running lists, the country with its article ("Flag of the Netherlands").
export const flagOfThe = ({ c }) => `Flag of ${theText(c)}`;
// { c }: the button that opens a country in the game's atlas. Text.
export const findOnGlobe = ({ c }) => `Find ${c.name} on the globe`;
// { a, b }: two countries as a link label or breadcrumb ("Peru and Chile"). Text.
export const pairAnd = ({ a, b }) => `${a.name} and ${b.name}`;
// { a, b }: two countries as the short label of their comparison ("Peru vs Chile"). Text.
export const pairVs = ({ a, b }) => `${a.name} vs ${b.name}`;
// { en }: a sea or ocean by its English name from Natural Earth ("North Pacific Ocean"). Map labels and
// antipodes. Translate through a table keyed by the English name; unknown names come back unchanged.
export const waterName = ({ en }) => en;
// { iso3, m, f }: the English demonyms of a country (world-countries has no others) and its code, for a
// language that keeps its own table by country. Quick facts; return '' to leave the row out in a language
// that has no table of its own.
export const demonym = ({ m, f }) => (m === f ? m : `${m} / ${f}`);
// { c }, { a, b }, { n, place }: the <title> of a locator map, read out by screen readers.
export const mapTitleCountry = ({ c }) => `Locator map of ${c.name}`;
// { a, b }: the <title> of a comparison map. Text.
export const mapTitlePair = ({ a, b }) => `Locator map of ${a.name} and ${b.name}`;
// { n, place }: the <title> of a region map. Text.
export const mapTitleRegion = ({ n, place }) => `Map of the ${n} countries of ${place.regionName}`;

// ---------- Country page: head ----------

// { c, tier }: the page title, 60 characters at most; tiers drop facts from the tail.
export const countryTitle = ({ c, tier }) => tierOf(tier, [': map, capital, flag and facts', ': map, capital and facts', ': map and facts', ' facts', ''].map((t) => `${c.name}${t} · World Survey`));
// { c, population, year, area, island, landlocked, neighbours, neighbour, place, hasWorldBank, tier }: the meta
// description, 160 characters at most. Tiers 0 to 2 say what shape the country has and shorten the tail,
// 3 to 5 drop the shape, 6 is the lead alone. `neighbour` is the only land neighbour, when there is one.
export function countryDesc({ c, population, year, area, island, landlocked, neighbours: n, neighbour, place, hasWorldBank, tier }) {
  const facts = [];
  if (c.capital) facts.push(`capital ${c.capital}`);
  if (population != null) facts.push(`${figPeople(population)} people (${year})`);
  facts.push(figArea(area));
  const lead = `${c.name}: ${facts.join(', ')}.`;
  const shape = island ? `An island country in ${wherePhrase(place)}.`
    : landlocked ? `Landlocked, with ${n} land ${n === 1 ? 'neighbour' : 'neighbours'}.`
    : n ? `Borders ${n === 1 ? neighbour.name : `${n} countries`}.` : '';
  // World Bank figures are promised only when the page has some.
  const tails = hasWorldBank
    ? [' Locator map, flag, rankings and World Bank figures, then find it on a 3D globe.', ' Map, flag, rankings and facts, then find it on a 3D globe.', ' Map, flag and rankings.']
    : [' Locator map, flag, neighbours and facts, then find it on a 3D globe.', ' Map, flag and facts, then find it on a 3D globe.', ' Map, flag and facts.'];
  const list = [];
  for (const withShape of [true, false]) for (const t of tails) list.push(`${lead}${withShape && shape ? ` ${shape}` : ''}${t}`);
  list.push(lead);
  return tierOf(tier, list);
}
// { c, hasPopulation }: what the country's share image shows, for og:image:alt. Text.
export const countryShareAlt = ({ c, hasPopulation }) => `${c.name} on a World Survey sheet: its flag, a locator map${c.capital ? `, the capital ${c.capital}` : ''}${hasPopulation ? ', population' : ''} and area`;

// ---------- Country page: title block, map and Quick facts ----------

// { n, total, place }: the sheet number in the title block ("Sheet 12 of 195 · Europe"). Text.
export const countrySheet = ({ n, total, place }) => `Sheet ${n} of ${total} · ${place.regionName}`;
// { c, inMap, tiny, hasNeighbours, centre }: the caption under the locator map (HTML). `centre` is the
// figure of the map centre, already printed.
export const countryMapCaption = ({ c, inMap, tiny, hasNeighbours, centre }) => `${c.html} ${inMap ? 'hatched' : 'ringed (too small for this map’s 1:50m outlines)'}${inMap && tiny ? ' and ringed' : ''}${c.capitalHtml ? `, ${c.capitalHtml} marked with a triangle` : ''}${hasNeighbours ? ', land neighbours shaded' : ''}. Orthographic projection centred on <b>${centre}</b>; the scale bar is true at the centre.`;
// { c }: the name of the prose section for screen readers. Text.
export const aboutLabel = ({ c }) => `About ${c.name}`;
export const quickFacts = 'Quick facts';

// ---------- Country page: the paragraphs (HTML; countries are links) ----------

// { c, place, seed }: an island country opens the page.
export const proseIsland = ({ c, place, seed }) => vary(seed, [
  `${theHtml(c, true)} is an island ${kindOf(c)} in ${esc(wherePhrase(place))}.`,
  `${theHtml(c, true)} is an island ${kindOf(c)} in ${esc(wherePhrase(place))}, with no land border.`,
  `An island ${kindOf(c)} in ${esc(wherePhrase(place))}, ${theHtml(c)} shares no land border with another country.`,
]);
// { c, near, km }: the nearest other capital to an island country's capital. `near` is that country.
export const proseNearestCapital = ({ c, near, km }) => `Of the other 194 countries in this atlas, the nearest capital to ${c.capitalHtml} is ${near.capitalHtml}, in ${theA(near)}, ${int(km)} km away.`;
// { c, place, neighbour }: a landlocked country inside one neighbour.
export const proseEnclaved = ({ c, place, neighbour }) => `${theHtml(c, true)} is a landlocked ${kindOf(c)} in ${esc(wherePhrase(place))}, entirely surrounded by ${theA(neighbour)}.`;
// { c, place, neighbours, seed }: a landlocked country and its land neighbours.
export const proseLandlocked = ({ c, place, neighbours, seed }) => vary(seed, [
  `${theHtml(c, true)} is a landlocked ${kindOf(c)} in ${esc(wherePhrase(place))}, bordered by ${and(neighbours.map((x) => theA(x)))}.`,
  `Landlocked in ${esc(wherePhrase(place))}, ${theHtml(c)} has ${count(neighbours.length)} land neighbours: ${and(neighbours.map((x) => theA(x)))}.`,
]);
// { c, place, others }: no land neighbour among the 195. `others` is true when it borders another area.
export const proseNoBorder = ({ c, place, others }) => (others
  ? `${theHtml(c, true)} is a ${kindOf(c)} in ${esc(wherePhrase(place))} with no land border with another of the 195 countries.`
  : `${theHtml(c, true)} is a ${kindOf(c)} in ${esc(wherePhrase(place))} with no land border.`);
// { c, place, neighbour, seed }: one land neighbour.
export const proseOneNeighbour = ({ c, place, neighbour, seed }) => vary(seed, [
  `${theHtml(c, true)} is a ${kindOf(c)} in ${esc(wherePhrase(place))} whose only land neighbour is ${theA(neighbour)}.`,
  `${theHtml(c, true)} lies in ${esc(wherePhrase(place))}, and its one land border is with ${theA(neighbour)}.`,
]);
// { c, place, neighbours, seed }: two or more land neighbours.
export const proseBordered = ({ c, place, neighbours, seed }) => vary(seed, [
  `${theHtml(c, true)} is a ${kindOf(c)} in ${esc(wherePhrase(place))} bordered by ${and(neighbours.map((x) => theA(x)))}.`,
  `${theHtml(c, true)} lies in ${esc(wherePhrase(place))} and shares land borders with ${and(neighbours.map((x) => theA(x)))}.`,
  `In ${esc(wherePhrase(place))}, ${theHtml(c)} has ${count(neighbours.length)} land neighbours: ${and(neighbours.map((x) => theA(x)))}.`,
]);
// { c, others, sar, subject, html }: the neighbouring areas that are not among the 195, without a claim about
// their status. `subject` is 'it' or 'name' (the sentence starts with the country); `sar` is true for China's
// two special administrative regions. Paragraphs and the note under Neighbours (html) and Questions (text).
export function alsoBorders({ c, others, sar, subject, html }) {
  const start = subject === 'name' ? nm(c, html) : 'It';
  const names = and(others.map((x) => nm(x, html)));
  return sar ? `${start} also borders ${names}, its special administrative regions.` : `${start} also borders ${names}.`;
}
// { tied }: no country has more land neighbours; `tied` are the countries with the same number.
export const proseMostNeighbours = ({ tied }) => (tied.length
  ? `No country in this atlas has more land neighbours; ${and(tied.map((x) => theA(x)))} ${tied.length === 1 ? 'has' : 'have'} the same number.`
  : 'No country in this atlas has more land neighbours.');
// { more }: how many countries have more land neighbours (for countries with seven or more).
export const proseMoreNeighbours = ({ more }) => `Only ${count(more)} ${more === 1 ? 'country has' : 'countries have'} more land neighbours.`;
// { neighbours }: borders that lie away from the country's main landmass (France and Brazil).
export const proseOutlyingBorders = ({ neighbours }) => `The ${neighbours.length === 1 ? 'border' : 'borders'} with ${and(neighbours.map((x) => theA(x)))} ${neighbours.length === 1 ? 'lies' : 'lie'} away from its main landmass.`;
// { neighbour }: a border on an outlying part of the other country.
export const proseBorderOnOutlying = ({ neighbour }) => `The border with ${theA(neighbour)} is on a part of ${theHtml(neighbour)} away from that country's main landmass.`;
// { neighbours }: land borders the 1:50m map cannot show.
export const proseUndrawnBorders = ({ neighbours }) => `The land ${neighbours.length === 1 ? 'border' : 'borders'} with ${and(neighbours.map((x) => theA(x)))} ${neighbours.length === 1 ? 'is' : 'are'} too small to draw at this map's scale.`;
// { area }: the largest country in the world.
export const proseSizeLargest = ({ area }) => `At ${figArea(area)}, it is the largest country in the world by area.`;
// { area, rank, seed }: one of the ten largest.
export const proseSizeTop = ({ area, rank, seed }) => vary(seed, [
  `Its ${figArea(area)} make it the ${nth(rank, 'largest')} country in the world.`,
  `At ${figArea(area)}, it is the ${nth(rank, 'largest')} country on Earth by area.`,
]);
// { area, fromBottom }: one of the ten smallest; fromBottom 1 is the smallest.
export const proseSizeSmallest = ({ area, fromBottom }) => (fromBottom === 1
  ? `At ${figArea(area)}, it is the smallest country in the world.`
  : `At ${figArea(area)}, it is the ${nth(fromBottom, 'smallest')} of the 195 countries by area.`);
// { area, place, close }: the largest of its region; `close` are the countries closest in area.
export const proseSizeLargestInRegion = ({ area, place, close }) => `It is the largest country in ${esc(theRegion(place))}, at ${figArea(area)}, close in size to ${and(close.map((x) => theA(x)))}.`;
// { area, place }: the smallest of its region.
export const proseSizeSmallestInRegion = ({ area, place }) => `It is the smallest country in ${esc(theRegion(place))}, at ${figArea(area)}.`;
// { area, rank, regionRank, regionOf, place, close, seed }: any other country's size and rank.
export const proseSize = ({ area, rank, regionRank, regionOf, place, close, seed }) => vary(seed, [
  `At ${figArea(area)}, it ranks ${ordinal(rank)} of 195 by area, close in size to ${and(close.map((x) => theA(x)))}.`,
  `Its area of ${figArea(area)} puts it ${ordinal(rank)} in the world and ${ordinal(regionRank)} of ${regionOf} in ${esc(theRegion(place))}.`,
  `With ${figArea(area)}, it is about the size of ${and(close.map((x) => theA(x)))} and ranks ${ordinal(rank)} of 195 by area.`,
]);
// { c }: the World Bank has no figures at all (Vatican City).
export const prosePopNone = ({ c }) => `The World Bank publishes no population or economic figures for ${theHtml(c)}, so it is left out of those rankings here.`;
// { c, rank, population, year }: one of the three most populous countries.
export const prosePopTop = ({ c, rank, population, year }) => `${theHtml(c, true)} has the ${nth(rank, 'largest')} population in the world: ${figPeople(population)} people in ${year}, according to the World Bank.`;
// { population, year, place }: the most populous of its region.
export const prosePopMostInRegion = ({ population, year, place }) => `With ${figPeople(population)} people in ${year}, it is the most populous country in ${esc(theRegion(place))}.`;
// { population, year, place }: the least populous of its region.
export const prosePopLeastInRegion = ({ population, year, place }) => `With ${figPeople(population)} people in ${year}, it has the smallest population in ${esc(theRegion(place))}.`;
// { c, population, year, fromBottom, of, seed }: a country in the smaller half; fromBottom 1 is the smallest.
export const prosePopSmall = ({ c, population, year, fromBottom, of, seed }) => vary(seed, [
  `Its population was ${figPeople(population)} in ${year} (World Bank), the ${nth(fromBottom, 'smallest')} of the ${of} countries with data.`,
  `${population >= 1e6 ? 'About ' : ''}${figPeople(population)} people lived in ${theHtml(c)} in ${year}, according to the World Bank; ${fromBottom - 1 === 0 ? 'no country has fewer' : `only ${count(fromBottom - 1)} ${fromBottom - 1 === 1 ? 'country has' : 'countries have'} fewer`}.`,
]);
// { c, population, year, rank, of, regionRank, regionOf, place, seed }: any other country's population.
export const prosePop = ({ c, population, year, rank, of, regionRank, regionOf, place, seed }) => vary(seed, [
  `${population >= 1e6 ? 'About ' : ''}${figPeople(population)} people lived in ${theHtml(c)} in ${year}, according to the World Bank, ${ordinal(rank)} of ${of} countries.`,
  `The World Bank counts ${figPeople(population)} people in ${year}: ${ordinal(rank)} of ${of} worldwide and ${ordinal(regionRank)} of ${regionOf} in ${esc(theRegion(place))}.`,
  `Its population was ${figPeople(population)} in ${year} (World Bank), the ${nth(rank, 'largest')} of ${of}.`,
]);
const densityText = (d) => (d >= 10 ? int(d) : fixed(d, 1));
// { density, rank, of }: one of the ten densest.
export const proseDensityTop = ({ density, rank, of }) => `That is ${densityText(density)} people per km², the ${nth(rank, 'highest')} density of the ${of}.`;
// { density, lower }: one of the ten most thinly populated; `lower` countries are thinner still.
export const proseDensityLow = ({ density, lower }) => (lower === 0
  ? `With ${densityText(density)} people per km², no country is more thinly populated.`
  : `With ${densityText(density)} people per km², only ${count(lower)} ${lower === 1 ? 'country is' : 'countries are'} more thinly populated.`);
// { density, seed }: any other density.
export const proseDensity = ({ density, seed }) => vary(seed, [
  `That works out at ${densityText(density)} people per km².`,
  `On average, ${densityText(density)} people live on each km².`,
  `Density is ${densityText(density)} people per km².`,
]);
// { value, year, of }: the most urban country.
export const proseUrbanTop = ({ value, year, of }) => `Its urban share, ${pct(value)} in ${year}, is the highest of the ${of}.`;
// { value, year }: under half of the people live in urban areas.
export const proseUrbanMinority = ({ value, year }) => `Most people live outside urban areas: the urban share was ${pct(value)} in ${year}.`;
// { value, year, seed }: any other urban share.
export const proseUrban = ({ value, year, seed }) => vary(seed, [
  `${pct(value)} of people lived in urban areas in ${year}.`,
  `The urban share of the population was ${pct(value)} in ${year}.`,
]);
// { value, year }: a shrinking population; `value` is the fall, a positive number.
export const proseShrinking = ({ value, year }) => `The population shrank by ${fixed(value, 2)}% in ${year}.`;
// { value, year, rank, of }: one of the fifteen fastest-growing populations.
export const proseGrowthTop = ({ value, year, rank, of }) => `It grew by ${fixed(value, 2)}% in ${year}, the ${nth(rank, 'fastest')} rate of the ${of}.`;
// { value, year, rank, of, regionRank, regionOf, place, seed }: GDP per capita with its ranks.
export function proseGdpPerCapita({ value, year, rank, of, regionRank, regionOf, place, seed }) {
  const regionTxt = regionRank === 1 ? `the highest in ${esc(theRegion(place))}` : regionRank === regionOf ? `the lowest in ${esc(theRegion(place))}` : `${ordinal(regionRank)} of ${regionOf} in ${esc(theRegion(place))}`;
  return vary(seed, [
    `GDP per capita was ${figUsd(value)} in ${year} (World Bank, current US$), ${ordinal(rank)} of ${of} and ${regionTxt}.`,
    `In ${year}, GDP per capita stood at ${figUsd(value)} in current US dollars: ${ordinal(rank)} of ${of} worldwide, ${regionTxt}.`,
  ]);
}
// { c }: a population figure but no GDP per capita.
export const proseGdpPerCapitaNone = ({ c }) => `The World Bank has no GDP per capita figure for ${theHtml(c)}.`;
// { value, year, rank, of, regionRank, place, seed }: life expectancy; the tail names an extreme rank.
export function proseLifeExpectancy({ value, year, rank, of, regionRank, place, seed }) {
  const lower = of - rank;
  const ext = rank <= 10 ? `, the ${nth(rank, 'highest')} of the ${of}` : lower < 10 ? (lower === 0 ? `, the lowest of the ${of}` : `; only ${count(lower)} ${lower === 1 ? 'country is' : 'countries are'} lower`) : regionRank === 1 ? `, the highest in ${esc(theRegion(place))}` : '';
  return vary(seed, [
    `Life expectancy at birth was ${fixed(value, 1)} years in ${year}${ext}.`,
    `Newborns in ${year} had a life expectancy of ${fixed(value, 1)} years${ext}.`,
  ]);
}
// { value, year }: a very high or very low fertility rate.
export const proseFertility = ({ value, year }) => `The fertility rate was ${fixed(value, 2)} births per woman in ${year}.`;
// { value, year }: a notable share of forest. A value of exactly 0 has its own sentence.
export const proseForest = ({ value, year }) => (value === 0 ? `The World Bank records no forest area (${year}).` : `Forest covers ${pct(value)} of its land (${year}).`);
// { value, year }: very high or very low internet use.
export const proseInternet = ({ value, year }) => `${pct(value)} of people used the internet in ${year}.`;
const STALE_LABEL = { population: 'population', gdp: 'GDP', lifeExpectancy: 'life expectancy', gdpPerCapita: 'GDP per capita', urbanPct: 'urban share', forestPct: 'forest area', popGrowthPct: 'population growth', internetPct: 'internet use', fertility: 'fertility rate' };
// { items, minYear }: World Bank figures too old to rank; each item is { key, year } with the measure's id.
export function proseStale({ items, minYear }) {
  const one = items.length === 1;
  const parts = items.map(({ key, year }) => `${STALE_LABEL[key] ?? key} (${year})`);
  return `The latest World Bank ${one ? 'figure' : 'figures'} for ${and(parts)} ${one ? 'is' : 'are'} older than ${minYear}, so ${one ? 'it appears' : 'they appear'} in the table with ${one ? 'its' : 'their'} year but ${one ? 'is' : 'are'} not ranked or compared here.`;
}
// { c, subject, ns, ew, antimeridian, html }: which hemispheres the main landmass is in. `subject` is
// 'landmass', 'it' or 'name'; `ns` and `ew` hold 'Northern'/'Southern' and 'Eastern'/'Western' (two when the
// land crosses the line); `antimeridian` says the east-west line crossed is the 180th meridian. Paragraphs and
// Questions.
export function hemispheres({ c, subject, ns, ew, antimeridian, html }) {
  const s = subject === 'landmass' ? 'Its main landmass' : subject === 'it' ? 'It' : theNm(c, html, true);
  const spans = [];
  if (ns.length === 2) spans.push('the equator');
  if (ew.length === 2) spans.push(antimeridian ? 'the 180th meridian' : 'the prime meridian');
  if (!spans.length) return `${s} lies entirely in the ${hemi(ns[0])} and ${hemi(ew[0])} hemispheres.`;
  if (spans.length === 2) return `${s} has land on both sides of ${spans[0]} and of ${spans[1]}.`;
  return `${s} has land on both sides of ${spans[0]}, in the ${hemi(ns.length === 1 ? ns[0] : ew[0])} Hemisphere.`;
}
// { extra }: hemispheres that only outlying territory reaches.
export const proseHemispheresExtra = ({ extra }) => `Territory away from the main landmass also reaches the ${and(extra.map(hemi))} ${extra.length > 1 ? 'hemispheres' : 'Hemisphere'}.`;
// { south, north, km, seed }: the north-south span of the main landmass.
export const proseSpan = ({ south, north, km, seed }) => vary(seed, [
  `From ${figLat(south)} to ${figLat(north)}, it spans about ${int(km)} km north to south.`,
  `North to south it runs about ${int(km)} km, between ${figLat(south)} and ${figLat(north)}.`,
]);
// { c, land }: the capital's antipode is on land; `land` is the country or area there.
export const proseAntipodeLand = ({ c, land }) => `Directly through the Earth from ${c.capitalHtml}, the antipode falls on land, in ${land.a === land.html ? theHtml(land) : theA(land)}.`;
// { c, water, km, land, seed }: the antipode is at sea; `water` is the sea's name or null, `land` the nearest land.
export function proseAntipodeWater({ c, water, km, land, seed }) {
  const sea = water ? `the ${esc(water)}` : 'open ocean';
  const near = land.a === land.html ? theHtml(land) : theA(land);
  return vary(seed, [
    `The point on the opposite side of the Earth from ${c.capitalHtml} lies in ${sea}, about ${int(km)} km from the nearest land, ${near}.`,
    `${c.capitalHtml}'s antipode is in ${sea}, about ${int(km)} km from ${near}, the nearest land.`,
  ]);
}

// ---------- Country page: How it compares ----------

export const compareHeading = 'How it compares';
// { place, n }: beside the heading ("Europe: 45 countries"). Text.
export const compareSub = ({ place, n }) => `${place.regionName}: ${n} countries`;
export const compareCaption = 'Ranks run from the largest value (1st) among the countries with data; equal values share a rank.';
// { year, usd, stale, minYear }: the source line under a World Bank figure.
export const srcWorldBank = ({ year, usd, stale, minYear }) => `${year}, World Bank${usd ? ', current US$' : ''}${stale ? `; older than ${minYear}, not ranked` : ''}`;
// { year }: the source line under the density.
export const srcDensity = ({ year }) => `population ${year}, World Bank; area, world-countries`;
// { others }: the source line under the neighbour count; `others` are bordering areas outside the 195.
export const srcNeighbours = ({ others }) => `world-countries; among the 195${others.length ? `; also borders ${others.map((x) => x.name).join(', ')}` : ''}`;
// figDensity(value): people per km² in the table, whole from 10 upward.
export const figDensity = (d) => `${densityText(d)} per km²`;
export const closestArea = 'Closest in area';
export const closestPopulation = 'Closest in population';

// ---------- Country page: Neighbours ----------

export const neighboursHeading = 'Neighbours';
// { n, others }: beside the heading; `n` countries and `others` areas outside the 195 share a land border.
export const neighboursSub = ({ n, others }) => (n
  ? `${n} ${n === 1 ? 'country' : 'countries'} by land${others ? ` and ${others} other ${others === 1 ? 'area' : 'areas'}` : ''}, nearest capital first`
  : others ? `${others} other ${others === 1 ? 'area' : 'areas'} by land` : 'none by land');
// { from, to, measured }: under a neighbour, the two capitals (escaped text); `measured` when a distance is shown.
export const nbCapitals = ({ from, to, measured }) => `${from} to ${to}${measured ? ', capital to capital' : ''}`;
export const nbNoSheet = 'no separate sheet: not one of the 195 countries in this atlas';
export const nbTooShort = 'border too short to draw at the 1:50m scale of this map';
// { c }: the border is away from this country's main landmass (HTML).
export const nbOutlyingSelf = ({ c }) => `the border is away from ${c.html}'s main landmass`;
// { c }: the border is with an outlying part of the neighbour `c` (HTML).
export const nbOutlyingOther = ({ c }) => `the border is with an outlying part of ${c.html}`;
// { c, others, sar }: the note under the list when it holds areas outside the 195 (HTML).
export const nbOthersNote = ({ c, others, sar }) => `${alsoBorders({ c, others, sar, subject: 'name', html: true })} ${others.length === 1 ? 'It is' : 'They are'} listed here but not counted or ranked as neighbours.`;
export const nbNone = 'No land borders. The nearest capitals:';

// ---------- Country page: Where on Earth ----------

export const whereHeading = 'Where on Earth';
export const whereSub = 'main landmass';
export const whereHemispheres = 'Hemispheres';
export const whereNorth = 'Northernmost latitude';
export const whereSouth = 'Southernmost latitude';
export const whereWest = 'Westernmost longitude';
export const whereEast = 'Easternmost longitude';
export const whereSpan = 'North to south';
// { c }: the label of the antipode row; the capital may be missing. HTML.
export const whereAntipode = ({ c }) => `Antipode of ${c.capitalHtml ? c.capitalHtml : 'the capital'}`;
// { main, extra }: the hemispheres of the main landmass and those only outlying territory reaches (HTML).
export const whereHemisphereList = ({ main, extra }) => `${and(main.map(hemi))}${extra.length ? `<br><span class="yr">outlying territory also: ${and(extra.map(hemi))}</span>` : ''}`;
// { km }: the north-south span in the table (HTML).
export const whereAbout = ({ km }) => `about <span class="num">${int(km)} km</span>`;
// { land }: the antipode is on land (HTML); `land` is the country or area.
export const whereAntipodeLand = ({ land }) => `on land, in ${land.a}`;
// { water, km, land }: the antipode is at sea (HTML); `water` is the sea's name or null.
export const whereAntipodeWater = ({ water, km, land }) => `in ${water ? `the ${esc(water)}` : 'open ocean'}, about <span class="num">${int(km)} km</span> from the nearest land (${land.a})`;

// ---------- Country page: Questions (text; the FAQPage JSON-LD repeats it word for word) ----------

export const faqHeading = 'Questions';
export const faqSub = 'answered from the figures on this sheet';
// { c }: the name of the FAQPage node.
export const faqName = ({ c }) => `Questions about ${theText(c)}`;
// "the largest", "the 19th-largest", and for the ten at the bottom "the 4th-smallest", which reads better
// than "the 192nd-largest".
const rankPhrase = (rank, fromBottom, noun) => (rank === 1 ? `the largest ${noun}` : fromBottom <= 10 ? `the ${nth(fromBottom, 'smallest')} ${noun}` : `the ${nth(rank, 'largest')} ${noun}`);
// { c }: the questions, each about the country `c`.
export const faqWhereQ = ({ c }) => `Where is ${theText(c)}?`;
// { c }: the question about the capital. Text.
export const faqCapitalQ = ({ c }) => `What is the capital of ${theText(c)}?`;
// { c }: the question about the population. Text.
export const faqPopulationQ = ({ c }) => `What is the population of ${theText(c)}?`;
// { c }: the question about the size. Text.
export const faqSizeQ = ({ c }) => `How big is ${theText(c)}?`;
// { c }: the question about the land borders. Text.
export const faqBordersQ = ({ c }) => `Which countries border ${theText(c)}?`;
// { c }: the question about the languages. Text.
export const faqLanguagesQ = ({ c }) => `What languages are spoken in ${theText(c)}?`;
// { c }: the question about the currency. Text.
export const faqCurrencyQ = ({ c }) => `What currency does ${theText(c)} use?`;
// { c, place, island, neighbours, hemispheres }: where it is. `neighbours` is the number of land neighbours and
// `hemispheres` the sentence from hemispheres() above.
export function faqWhereA({ c, place, island, neighbours: n, hemispheres: h }) {
  const where = wherePhrase(place);
  const partOf = where.includes(place.regionName) ? '' : `, part of ${theRegion(place)}`;
  const first = island ? `${theText(c, true)} is an island country in ${where}${partOf}.`
    : n ? `${theText(c, true)} is in ${where}${partOf}, and has ${count(n)} land ${n === 1 ? 'neighbour' : 'neighbours'}.`
    : `${theText(c, true)} is in ${where}${partOf}, and has no land border with another of the 195 countries in this atlas.`;
  return `${first} ${h}`;
}
// { c, at }: the capital; `at` is its position as a printed figure, or null.
export const faqCapitalA = ({ c, at }) => `The capital of ${theText(c)} is ${c.capital}${at ? `, at ${at}` : ''}.`;
// { c, population, year, rank, fromBottom, of, minYear }: the population. `rank` is null when the figure is
// not ranked; `stale` is then true when that is because the figure is older than `minYear`.
export function faqPopulationA({ c, population, year, rank, fromBottom, of, stale, minYear }) {
  const tail = rank ? ` That is ${rankPhrase(rank, fromBottom, 'population')} of the ${of} countries with data.`
    : stale ? ` The figure is older than ${minYear}, so it is not ranked here.` : '';
  return `${theText(c, true)} had ${int(population)} people in ${year}, according to the World Bank.${tail}`;
}
// { c, area, rank, fromBottom, of, near, nearArea }: the size; `near` is the country closest in area, or null.
export function faqSizeA({ c, area, rank, fromBottom, of, near, nearArea }) {
  const close = near ? ` The closest in size is ${theText(near)}, at ${figArea(nearArea)} (both areas from world-countries).` : '';
  return `${theText(c, true)} covers ${figArea(area)}, ${rankPhrase(rank, fromBottom, 'area')} of the ${of} countries in this atlas.${near ? '' : ' The area is from world-countries.'}${close}`;
}
// { c, neighbours, island, near, km, far, also }: the land borders. `neighbours` are the sovereign ones;
// without any, `near` is the country with the nearest capital and `km` the distance (or null). `far` are
// the neighbours whose border is away from the main landmass; `also` is the sentence from alsoBorders().
export function faqBordersA({ c, neighbours, island, near, km, far, also }) {
  const n = neighbours.length;
  let a;
  if (n > 1) a = `${theText(c, true)} shares land borders with ${count(n)} countries: ${and(neighbours.map((x) => theText(x)))}.`;
  else if (n === 1) a = `${theText(c, true)} has one land neighbour: ${theText(neighbours[0])}.`;
  else {
    const nearest = near ? ` The nearest capital to ${c.capital} is ${near.capital}, in ${theText(near)}, ${int(km)} km away.` : '';
    a = island ? `None: ${theText(c)} is an island country with no land border.${nearest}`
      : `None of the 195 countries in this atlas shares a land border with ${theText(c)}.${nearest}`;
  }
  const outlying = far.length ? ` The ${far.length === 1 ? 'border' : 'borders'} with ${and(far.map((x) => theText(x)))} ${far.length === 1 ? 'lies' : 'lie'} away from its main landmass.` : '';
  return `${a}${outlying}${also ? ` ${also}` : ''}`;
}
// { c, languages }: the languages, by name in the page's language.
export const faqLanguagesA = ({ c, languages }) => `The world-countries dataset lists ${count(languages.length)} ${languages.length === 1 ? 'language' : 'languages'} for ${theText(c)}: ${and(languages)}.`;
// { c, currencies }: the currencies, each { name, code, en } with `en` the English name. One currency reads
// as a sentence; several are given as the dataset lists them.
export function faqCurrencyA({ c, currencies }) {
  const cur = currencies.map((x) => `${x.en === 'Euro' ? F.lower(x.name) : x.name} (${x.code})`);
  return cur.length === 1
    ? `${theText(c, true)} uses the ${cur[0]}, according to the world-countries dataset.`
    : `The world-countries dataset lists ${count(cur.length)} currencies for ${theText(c)}: ${and(cur)}.`;
}

// ---------- Country page: More on, pager and sources ----------

// { c }: the heading of the onward links. Text.
export const moreHeading = ({ c }) => `More on ${theText(c)}`;
export const moreSub = 'compare, rank, learn, play';
export const moreCompare = 'Compare with a neighbour';
export const moreLists = 'See it in the lists';
export const moreLearn = 'Learn it';
export const moreQuiz = 'Quiz yourself';
// { c, href, number, total, lesson, classmates }: the lesson that teaches the country (HTML). `lesson` is its
// name, escaped; `classmates` are the countries taught with it.
export const moreLearnText = ({ c, href, number, total, lesson, classmates }) => `<a href="${href}">Lesson ${number} of ${total}: ${lesson}</a> in the field course teaches ${theHtml(c)}${classmates.length ? ` with ${and(classmates.map((x) => x.a))}` : ''}: where each one is, its flag and its capital.`;
export const pagerLabel = 'More countries';
export const pagerPrev = 'Previous sheet';
export const pagerNext = 'Next sheet';
// The Sources list of a country page (HTML). Links and licences stay as they are.
export const countrySrcBoundaries = 'Boundaries and map: <a href="https://www.naturalearthdata.com/">Natural Earth</a> 1:50m Admin 0 Countries via world-atlas 2.0.2 <span>(public domain; packaging ISC)</span>; sea and ocean names: Natural Earth 1:50m marine areas <span>(public domain)</span>.';
export const countrySrcNames = 'Names, official name, languages, currencies, calling code, domain, demonym, area and land borders: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>.';
// { cldr, date, peaks }: what takes the place of countrySrcNames on a page in another language, where the
// names are not world-countries' English ones. `cldr` is the CLDR version the names were taken from, `date`
// the ISO date the Wikidata labels were retrieved, `peaks` true when the highest point is named by its
// Wikidata label and false when the language names it by rule. Never printed in English; a language without
// this entry keeps countrySrcNames. HTML; links and licences stay as they are.
export const countrySrcNamesLocal = ({ cldr, date, peaks }) => `Languages, currencies, calling code, domain, area and land borders: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>. Names in this language: countries, regions, languages and currencies from <a href="https://cldr.unicode.org/">Unicode CLDR ${cldr}</a> <span>(Unicode License v3)</span>; official names from world-countries; capitals${peaks ? ' and highest points' : ''} from <a href="https://www.wikidata.org/">Wikidata</a> labels <span>(CC0 1.0)</span>, retrieved ${F.date(date)}. The demonym${peaks ? '' : ', the names of the highest points'} and a few usual names are World Survey's own.`;
// { wikidata }: where the capital's position comes from; `wikidata` when Natural Earth has no point.
export const countrySrcCapital = ({ wikidata }) => `Capital position: ${wikidata ? 'Wikidata (CC0 1.0)' : 'Natural Earth 1:10m populated places (public domain)'}.`;
// { years }: the World Bank figures of the first table; `years` is "2025" or "2011–2025".
export const countrySrcWorldBank = ({ years }) => `Population, GDP, GDP per capita, life expectancy, urban population, forest area, population growth, internet users and fertility: <a href="https://data.worldbank.org/">World Bank World Development Indicators</a>, latest value per indicator (${years}) <span>(<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</span>.`;
// { c }: the World Bank has no figure for this country.
export const countrySrcWorldBankNone = ({ c }) => `World Bank World Development Indicators: no values for ${c.html} <span>(CC BY 4.0)</span>.`;
export const countrySrcFlag = 'Flag: <a href="https://github.com/lipis/flag-icons">flag-icons 7.6.0</a> <span>(MIT)</span>.';
// { date }: when the sources were retrieved (an ISO date) and what the site computes.
export const countrySrcRetrieved = ({ date }) => `Retrieved ${F.date(date)}. Ranks, density, distances, hemispheres, extremes and the antipode are computed by World Survey from these sources; ranks compare each country's latest value, so years can differ.`;

// ---------- Region pages and the country index ----------

// { place, tier }: the title of a region page.
export const regionTitle = ({ place, tier }) => tierOf(tier, [`Countries of ${place.regionName}: map, capitals and facts · World Survey`, `${place.regionName}: countries, map and capitals · World Survey`]);
// { place, n, largest, populous }: its description, cut to 160 characters by the builder. Text.
export const regionDesc = ({ place, n, largest, populous }) => `All ${n} countries of ${theRegion(place)} on one map, with capitals, population and area. Largest: ${largest.name}; most populous: ${populous.name}. Then play the ${place.regionName} quiz.`;
// { n }: the title block of a region page.
export const regionSheet = ({ n }) => `Region sheet · ${n} countries`;
// { place, n }: the line under its h1. Text.
export const regionDeck = ({ place, n }) => `The ${n} countries of ${theRegion(place)}: map, capitals, population and area`;
// { place, n, centre }: the caption under the region map (HTML); `centre` is printed.
export const regionMapCaption = ({ place, n, centre }) => `The ${n} countries of ${esc(theRegion(place))} shaded and outlined; small states ringed. Orthographic projection centred on <b>${centre}</b>; the scale bar is true at the centre.`;
// { place, n, subregions, area }: the first paragraph (HTML). `subregions` is [{ name, a, n }], most countries
// first; `a` is the name as a link to the subregion's page.
export const regionLead = ({ place, n, subregions, area }) => `${cap(theRegion(place))} ${place.region === 'Americas' ? 'have' : 'has'} ${n} of the 195 countries in this atlas, in ${subregions.length} subregions: ${and(subregions.map((s) => `${s.a} (${s.n})`))}. Together they cover ${int(area)} km².`;
// { largest, largestArea, smallest, smallestArea, most, mostPop, mostYear, fewest, fewestPop }: the extremes (HTML).
export const regionExtremes = ({ largest, largestArea, smallest, smallestArea, most, mostPop, mostYear, fewest, fewestPop }) => `The largest by area is ${largest.a} (${figArea(largestArea)}) and the smallest is ${smallest.a} (${figArea(smallestArea)}). ${most.a} has the most people, ${figPeople(mostPop)} in ${mostYear}; ${fewest.a} has the fewest with World Bank data, ${figPeople(fewestPop)}.`;
// { n, landlocked, islands }: how many are landlocked and how many are islands (HTML). Each list is named
// when it has eight countries at most. In some subregions it is every country.
export function regionShape({ n, landlocked, islands }) {
  const every = n === 2 ? 'Both' : `All ${count(n)}`;
  if (landlocked.length === n) return `${every} are landlocked.`;
  if (islands.length === n) return `${every} are island countries with no land border.`;
  const shape = [];
  if (landlocked.length) shape.push(`${landlocked.length} ${landlocked.length === 1 ? 'is' : 'are'} landlocked${landlocked.length <= 8 ? ` (${and(landlocked.map((x) => x.a))})` : ''}`);
  if (islands.length) shape.push(`${islands.length} ${islands.length === 1 ? 'is an island country' : 'are island countries'} with no land border${islands.length <= 8 ? ` (${and(islands.map((x) => x.a))})` : ''}`);
  return `Of the ${n}, ${shape.join(', and ')}.`;
}
export const regionTableCaption = 'Population: World Bank, latest value (year under each figure), CC BY 4.0. Area and capitals: world-countries (ODbL 1.0).';
export const regionLearnHeading = 'Learn and play';
// { lessons, quizzes }: beside that heading.
export const regionLearnSub = ({ lessons, quizzes }) => `${lessons} ${be(lessons, 'lesson', 'lessons')}, ${quizzes} ${be(quizzes, 'quiz', 'quizzes')}`;
// { n }: after the link to the region's part of the course (": 6 lessons").
export const regionLessons = ({ n }) => `: ${n} lessons`;
// { number, countries }: under a lesson's name (HTML); `countries` is the printed list of its countries.
export const regionLesson = ({ number, countries }) => `Lesson ${number} · ${countries}`;
export const regionQuizzes = 'Quizzes';
export const regionRank = 'Where its countries rank';
export const regionCompare = 'Compare neighbours';
export const regionsLabel = 'Regions';
export const regionOthers = 'Other regions';
export const regionMapNames = 'Country names';
export const regionMapInfo = 'Map details';
export const regionOpenAtlas = 'Open the atlas';
// { place }: the name of a region's country list in JSON-LD and in the site map.
export const countriesOf = ({ place }) => `Countries of ${place.regionName}`;
// { place }: the same with the article English wants ("Countries of the Americas").
export const countriesOfThe = ({ place }) => `Countries of ${theRegion(place)}`;
export const indexTitle = 'Countries of the world by region and A to Z · World Survey';
// { regions }: the description of the country index; `regions` is [{ name, n }], most countries first.
export const indexDesc = ({ regions }) => `All 195 countries by region: ${regions.map((r) => `${r.name} ${r.n}`).join(', ')}. Each has a locator map, flag, capital, neighbours and facts.`;
export const indexSheet = 'Sheet index · 195 countries';
export const indexRegions = '5 regions · 24 subregions';
export const indexH1 = 'Countries of the world';
export const indexDeck = 'A survey sheet for every country: locator map, flag, capital, neighbours and how it compares';
export const indexLead = 'This atlas covers 195 countries: the 193 member states of the United Nations plus the two UN observer states, Vatican City and Palestine. Each sheet below has a locator map, the flag, quick facts, World Bank figures with their year where the World Bank publishes them, and a link to find the country on the World Survey globe.';

// The three ways into the index, as headings of its sections and as the links that jump to them.
export const indexJump = 'On this page';
export const indexByRegion = 'Countries by region';
export const indexAZ = 'Countries A to Z';
export const indexTopics = 'Countries by topic';

// ---------- Subregion pages ----------

// A subregion arrives as a place of its own, so the region entries above serve it too: regionDeck,
// regionExtremes, regionShape, countriesOfThe. These are the ones it needs besides.
// { place, tier }: the title of its page.
export const subregionTitle = ({ place, tier }) => tierOf(tier, [`Countries in ${theRegion(place)}: map and capitals · World Survey`, `${place.regionName}: countries, map and capitals · World Survey`]);
// { place, n, largest, populous, tier }: its description. Text.
export const subregionDesc = ({ place, n, largest, populous, tier }) => tierOf(tier, [
  `${n === 2 ? 'Both' : `All ${n}`} countries in ${theRegion(place)} on one map, with flags, capitals, population and area. ${largest.name === populous.name ? `Largest and most populous: ${largest.name}` : `Largest: ${largest.name}; most populous: ${populous.name}`}.`,
  `${n === 2 ? 'Both' : `All ${n}`} countries in ${theRegion(place)} on one map, with flags, capitals, population and area.`,
]);
// { place, parent, n, countries, area }: the first paragraph (HTML). `countries` are all of them; `parent` is the
// region, with `a`, its name as a link.
export const subregionLead = ({ place, parent, n, countries, area }) => `${cap(esc(theRegion(place)))} (${parent.a}) has ${n} of the 195 countries in this atlas: ${and(countries.map((c) => theA(c)))}. Together they cover ${int(area)} km².`;
export const subregionSheet = ({ n }) => `Subregion sheet · ${n} countries`;
export const subregionNote = 'Which country belongs to which subregion follows world-countries, the open country table behind this atlas. The United Nations and other sources group some countries differently.';
export const subregionLessons = 'Lessons with these countries';
// { place }: the heading over a region's subregions, and over the others of the same region on a subregion's page.
export const subregionsOf = ({ place }) => `Subregions of ${theRegion(place)}`;
export const subregionOthers = ({ place }) => `Other parts of ${theRegion(place)}`;
// { place }: the button from the page of a region or subregion to its view in the atlas. Text.
export const openOnGlobe = ({ place }) => `See ${theRegion(place)} on the globe`;

// ---------- The search in the masthead ----------

export const findLabel = 'Find a country';
export const findPlaceholder = 'Country, capital or region';
export const findNone = 'No match.';
export const findClose = 'Close';
// What a result is, beside its name. A capital names its country: { c }. Text.
export const findCapital = ({ c }) => `Capital of ${theText(c)}`;
export const findKind_region = 'Region';
export const findKind_subregion = 'Subregion';
export const findKind_list = 'List';
export const findKind_language = 'Language';
export const findKind_currency = 'Currency';
export const findKind_organisation = 'Organisation';

// ---------- Facts: groups, sources and one set of entries per fact ----------

// The groups of the Facts and figures table and of the lists; `core` heads the lists that rank the basics.
export const group_people = 'People';
export const group_economy = 'Economy';
export const group_land = 'Land and energy';
export const group_connectivity = 'Connectivity';
export const group_governance = 'Governance';
export const group_geography = 'Geography';
export const group_core = 'Countries';
// The source of a figure, as short as a table needs it.
export const srcShort_wdi = 'World Bank';
export const srcShort_wgi = 'World Bank';
export const srcShort_wikidata = 'Wikidata';
export const srcShort_encyclopedia = 'World Bank';

// Per fact (the id follows the underscore):
//   factRow_       the label of the fact on a country page
//   factListName_  the name and h1 of its ranking page         factDeck_   the line under that h1
//   factBy_        "ranked by …" in a description              factMost_   "X has … of the N countries"
//   factTh_        the column head in the ranking table        factWhat_   what the figure measures
//   factFig_(v)    a value with its unit, for sentences        factCell_(v) the bare value, for a table cell
const score = (v) => `${fixed(v, 1)} out of 100`;
const govList = (lower) => `Countries by ${lower}`;
const govBy = (lower) => `governance score for ${lower}`;
const govMost = (lower) => `the highest score for ${lower}`;
const govDeck = (lower) => `World Bank governance score for ${lower}, from 0 to 100, highest first`;

export const factRow_lifeExpectancyMale = 'Life expectancy, men';
export const factListName_lifeExpectancyMale = 'Countries by life expectancy of men';
export const factBy_lifeExpectancyMale = 'life expectancy at birth of men';
export const factMost_lifeExpectancyMale = 'the highest life expectancy for men';
export const factDeck_lifeExpectancyMale = 'Life expectancy at birth of men in years, longest first';
export const factTh_lifeExpectancyMale = 'Years';
export const factWhat_lifeExpectancyMale = 'Life expectancy at birth is the number of years a newborn boy would live if the death rates of his birth year stayed the same all his life.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_lifeExpectancyMale = (v) => `${fixed(v, 1)} years`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_lifeExpectancyMale = (v) => fixed(v, 1);

export const factRow_lifeExpectancyFemale = 'Life expectancy, women';
export const factListName_lifeExpectancyFemale = 'Countries by life expectancy of women';
export const factBy_lifeExpectancyFemale = 'life expectancy at birth of women';
export const factMost_lifeExpectancyFemale = 'the highest life expectancy for women';
export const factDeck_lifeExpectancyFemale = 'Life expectancy at birth of women in years, longest first';
export const factTh_lifeExpectancyFemale = 'Years';
export const factWhat_lifeExpectancyFemale = 'Life expectancy at birth is the number of years a newborn girl would live if the death rates of her birth year stayed the same all her life.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_lifeExpectancyFemale = (v) => `${fixed(v, 1)} years`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_lifeExpectancyFemale = (v) => fixed(v, 1);

export const factRow_birthRate = 'Birth rate';
export const factListName_birthRate = 'Countries by birth rate';
export const factBy_birthRate = 'crude birth rate';
export const factMost_birthRate = 'the highest birth rate';
export const factDeck_birthRate = 'Live births in a year per 1,000 people, highest first';
export const factTh_birthRate = 'Per 1,000 people';
export const factWhat_birthRate = 'The crude birth rate is the number of live births in a year for every 1,000 people.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_birthRate = (v) => `${fixed(v, 1)} births per 1,000 people`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_birthRate = (v) => fixed(v, 1);

export const factRow_deathRate = 'Death rate';
export const factListName_deathRate = 'Countries by death rate';
export const factBy_deathRate = 'crude death rate';
export const factMost_deathRate = 'the highest death rate';
export const factDeck_deathRate = 'Deaths in a year per 1,000 people, highest first';
export const factTh_deathRate = 'Per 1,000 people';
export const factWhat_deathRate = 'The crude death rate is the number of deaths in a year for every 1,000 people. It is not adjusted for age, so an older population has a higher rate.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_deathRate = (v) => `${fixed(v, 1)} deaths per 1,000 people`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_deathRate = (v) => fixed(v, 1);

export const factRow_femalePct = 'Women in the population';
export const factListName_femalePct = 'Countries by share of women';
export const factBy_femalePct = 'share of women in the population';
export const factMost_femalePct = 'the largest share of women';
export const factDeck_femalePct = 'Women and girls as a share of the total population, largest first';
export const factTh_femalePct = 'Women %';
export const factWhat_femalePct = 'The figure is women and girls of all ages as a share of the total population.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_femalePct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_femalePct = (v) => fixed(v, 1);

export const factRow_age0to14Pct = 'Aged under 15';
export const factListName_age0to14Pct = 'Countries by share of people under 15';
export const factBy_age0to14Pct = 'share of the population aged under 15';
export const factMost_age0to14Pct = 'the largest share of people under 15';
export const factDeck_age0to14Pct = 'People aged 0 to 14 as a share of the total population, largest first';
export const factTh_age0to14Pct = 'Under 15 %';
export const factWhat_age0to14Pct = 'The figure is people aged 0 to 14 as a share of the total population.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_age0to14Pct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_age0to14Pct = (v) => fixed(v, 1);

export const factRow_age65plusPct = 'Aged 65 and over';
export const factListName_age65plusPct = 'Countries by share of people aged 65 and over';
export const factBy_age65plusPct = 'share of the population aged 65 and over';
export const factMost_age65plusPct = 'the largest share of people aged 65 and over';
export const factDeck_age65plusPct = 'People aged 65 and over as a share of the total population, largest first';
export const factTh_age65plusPct = '65 and over %';
export const factWhat_age65plusPct = 'The figure is people aged 65 and over as a share of the total population.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_age65plusPct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_age65plusPct = (v) => fixed(v, 1);

export const factRow_unemploymentPct = 'Unemployment';
export const factListName_unemploymentPct = 'Countries by unemployment rate';
export const factBy_unemploymentPct = 'unemployment rate';
export const factMost_unemploymentPct = 'the highest unemployment rate';
export const factDeck_unemploymentPct = 'Unemployed people as a share of the labour force, highest first';
export const factTh_unemploymentPct = 'Unemployed %';
export const factWhat_unemploymentPct = 'Unemployment is the share of the labour force that is without work but available for and seeking it. The figures are estimates modelled by the International Labour Organization.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_unemploymentPct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_unemploymentPct = (v) => fixed(v, 1);

export const factRow_inflationPct = 'Inflation';
export const factListName_inflationPct = 'Countries by inflation rate';
export const factBy_inflationPct = 'consumer price inflation';
export const factMost_inflationPct = 'the highest inflation';
export const factDeck_inflationPct = 'Annual change in consumer prices, highest first';
export const factTh_inflationPct = 'Annual %';
export const factWhat_inflationPct = 'Inflation here is the change in the consumer price index over a year. A negative figure means prices fell.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_inflationPct = (v) => `${pct(v)} a year`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_inflationPct = (v) => fixed(v, 1);

// Tourism and rail figures are shown on country pages only: they have no ranking page, so no list entries.
export const factRow_tourismArrivals = 'International tourist arrivals';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_tourismArrivals = (v) => int(v);
export const factRow_tourismReceipts = 'International tourism receipts';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_tourismReceipts = (v) => figUsd(v);
// Added to the source line of the tourism receipts ("2019, World Bank, current US$").
export const factUnitNote_tourismReceipts = 'current US$';
export const factRow_railKm = 'Rail lines';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_railKm = (v) => `${int(v)} km`;

export const factRow_agriculturalLandPct = 'Agricultural land';
export const factListName_agriculturalLandPct = 'Countries by agricultural land';
export const factBy_agriculturalLandPct = 'agricultural land as a share of land area';
export const factMost_agriculturalLandPct = 'the largest share of agricultural land';
export const factDeck_agriculturalLandPct = 'Agricultural land as a share of land area, largest first';
export const factTh_agriculturalLandPct = '% of land';
export const factWhat_agriculturalLandPct = 'Agricultural land is arable land, land under permanent crops and permanent pasture.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_agriculturalLandPct = (v) => `${pct(v)} of land`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_agriculturalLandPct = (v) => fixed(v, 1);

export const factRow_arableLandPct = 'Arable land';
export const factListName_arableLandPct = 'Countries by arable land';
export const factBy_arableLandPct = 'arable land as a share of land area';
export const factMost_arableLandPct = 'the largest share of arable land';
export const factDeck_arableLandPct = 'Arable land as a share of land area, largest first';
export const factTh_arableLandPct = '% of land';
export const factWhat_arableLandPct = 'Arable land is land under temporary crops, temporary meadows, market and kitchen gardens, and land temporarily fallow.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_arableLandPct = (v) => `${pct(v)} of land`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_arableLandPct = (v) => fixed(v, 1);

export const factRow_electricityAccessPct = 'Access to electricity';
export const factListName_electricityAccessPct = 'Countries by access to electricity';
export const factBy_electricityAccessPct = 'share of the population with access to electricity';
export const factMost_electricityAccessPct = 'the widest access to electricity';
export const factDeck_electricityAccessPct = 'People with access to electricity as a share of the population, highest first';
export const factTh_electricityAccessPct = '% of people';
export const factWhat_electricityAccessPct = 'The figure is the share of the population with access to electricity, drawn from industry data, national surveys and international sources.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_electricityAccessPct = (v) => `${pct(v)} of people`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_electricityAccessPct = (v) => fixed(v, 1);

export const factRow_electricityUseKwh = 'Electricity use';
export const factListName_electricityUseKwh = 'Countries by electricity consumption';
export const factBy_electricityUseKwh = 'electricity consumption per person';
export const factMost_electricityUseKwh = 'the highest electricity consumption per person';
export const factDeck_electricityUseKwh = 'Electric power consumption per person in kilowatt-hours a year, highest first';
export const factTh_electricityUseKwh = 'kWh per person';
export const factWhat_electricityUseKwh = 'Electric power consumption is the output of power plants less the losses in transmission and distribution and the power the plants use themselves, divided by the population.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_electricityUseKwh = (v) => `${int(v)} kWh per person`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_electricityUseKwh = (v) => int(v);

export const factRow_co2PerCapita = 'CO2 emissions';
export const factListName_co2PerCapita = 'Countries by CO2 emissions per capita';
export const factBy_co2PerCapita = 'carbon dioxide emissions per person';
export const factMost_co2PerCapita = 'the highest CO2 emissions per person';
export const factDeck_co2PerCapita = 'Carbon dioxide emissions per person in tonnes a year, highest first';
export const factTh_co2PerCapita = 'Tonnes per person';
export const factWhat_co2PerCapita = 'The figure is a year of carbon dioxide emissions from energy, industry, agriculture and waste, divided by the population. Land use, land-use change and forestry are left out.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_co2PerCapita = (v) => `${fixed(v, 2)} tonnes per person`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_co2PerCapita = (v) => fixed(v, 2);

export const factRow_renewableEnergyPct = 'Renewable energy';
export const factListName_renewableEnergyPct = 'Countries by renewable energy share';
export const factBy_renewableEnergyPct = 'renewable energy as a share of final energy consumption';
export const factMost_renewableEnergyPct = 'the largest share of renewable energy';
export const factDeck_renewableEnergyPct = 'Renewable energy as a share of total final energy consumption, largest first';
export const factTh_renewableEnergyPct = '% of energy';
export const factWhat_renewableEnergyPct = 'The figure is the share of renewable energy in total final energy consumption.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_renewableEnergyPct = (v) => `${pct(v)} of energy used`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_renewableEnergyPct = (v) => fixed(v, 1);

export const factRow_mobilePer100 = 'Mobile subscriptions';
export const factListName_mobilePer100 = 'Countries by mobile subscriptions';
export const factBy_mobilePer100 = 'mobile subscriptions per 100 people';
export const factMost_mobilePer100 = 'the most mobile subscriptions per 100 people';
export const factDeck_mobilePer100 = 'Mobile cellular subscriptions per 100 people, most first';
export const factTh_mobilePer100 = 'Per 100 people';
export const factWhat_mobilePer100 = 'The figure counts subscriptions, not people: one person can hold several, so it can pass 100.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_mobilePer100 = (v) => `${fixed(v, 1)} per 100 people`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_mobilePer100 = (v) => fixed(v, 1);

export const factRow_govCorruption = 'Control of corruption';
export const factListName_govCorruption = govList('control of corruption');
export const factBy_govCorruption = govBy('control of corruption');
export const factMost_govCorruption = govMost('control of corruption');
export const factDeck_govCorruption = govDeck('control of corruption');
export const factTh_govCorruption = 'Score';
export const factWhat_govCorruption = 'Control of corruption captures perceptions of how far public power is used for private gain, from petty to grand corruption, and of the capture of the state by elites and private interests.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govCorruption = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govCorruption = (v) => fixed(v, 1);

export const factRow_govEffectiveness = 'Government effectiveness';
export const factListName_govEffectiveness = govList('government effectiveness');
export const factBy_govEffectiveness = govBy('government effectiveness');
export const factMost_govEffectiveness = govMost('government effectiveness');
export const factDeck_govEffectiveness = govDeck('government effectiveness');
export const factTh_govEffectiveness = 'Score';
export const factWhat_govEffectiveness = 'Government effectiveness captures perceptions of the quality of public services, the civil service, the making and carrying out of policy, and the credibility of what a government decides.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govEffectiveness = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govEffectiveness = (v) => fixed(v, 1);

export const factRow_govStability = 'Political stability';
export const factListName_govStability = govList('political stability');
export const factBy_govStability = govBy('political stability');
export const factMost_govStability = govMost('political stability');
export const factDeck_govStability = govDeck('political stability');
export const factTh_govStability = 'Score';
export const factWhat_govStability = 'Political stability captures perceptions of how secure political power is from destabilisation, and of how likely it is that authority will be challenged or changed by violent, coercive or unconstitutional means.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govStability = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govStability = (v) => fixed(v, 1);

export const factRow_govRuleOfLaw = 'Rule of law';
export const factListName_govRuleOfLaw = govList('rule of law');
export const factBy_govRuleOfLaw = govBy('rule of law');
export const factMost_govRuleOfLaw = govMost('rule of law');
export const factDeck_govRuleOfLaw = govDeck('rule of law');
export const factTh_govRuleOfLaw = 'Score';
export const factWhat_govRuleOfLaw = 'Rule of law captures perceptions of how far people respect and follow the rules of society, including contract enforcement, property rights, the police, the courts, and the likelihood of crime and violence.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govRuleOfLaw = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govRuleOfLaw = (v) => fixed(v, 1);

export const factRow_govRegulatory = 'Regulatory quality';
export const factListName_govRegulatory = govList('regulatory quality');
export const factBy_govRegulatory = govBy('regulatory quality');
export const factMost_govRegulatory = govMost('regulatory quality');
export const factDeck_govRegulatory = govDeck('regulatory quality');
export const factTh_govRegulatory = 'Score';
export const factWhat_govRegulatory = 'Regulatory quality captures perceptions of the ability of a government to design and carry out policies and regulations that promote private sector development.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govRegulatory = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govRegulatory = (v) => fixed(v, 1);

export const factRow_govVoice = 'Voice and accountability';
export const factListName_govVoice = govList('voice and accountability');
export const factBy_govVoice = govBy('voice and accountability');
export const factMost_govVoice = govMost('voice and accountability');
export const factDeck_govVoice = govDeck('voice and accountability');
export const factTh_govVoice = 'Score';
export const factWhat_govVoice = 'Voice and accountability captures perceptions of how far citizens can take part in choosing their government, including electoral integrity, and of how they can hold it to account through access to information, oversight bodies and the media.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govVoice = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govVoice = (v) => fixed(v, 1);

const metres = (v) => (v >= 100 ? int(v) : fixed(v, 1));
export const factRow_highestPoint = 'Highest point';
export const factListName_highestPoint = 'Countries by highest point';
export const factBy_highestPoint = 'elevation of the highest point';
export const factMost_highestPoint = 'the highest point';
export const factDeck_highestPoint = 'The highest point of each country in metres above sea level, highest first';
export const factTh_highestPoint = 'Metres';
export const factWhat_highestPoint = 'Elevations are in metres above sea level.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_highestPoint = (v) => `${metres(v)} m`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_highestPoint = (v) => metres(v);

// The driving side has two values and a list of the countries on the left instead of a ranking.
export const factRow_drivingSide = 'Driving side';
export const factListName_drivingSide = 'Countries that drive on the left';
export const drivingSide_left = 'Left';
export const drivingSide_right = 'Right';

// Figures the country pages print in "How it compares"; these entries give them a ranking page.
export const factRow_urbanPct = 'Urban population';
export const factListName_urbanPct = 'Countries by urban population';
export const factBy_urbanPct = 'urban share of the population';
export const factMost_urbanPct = 'the largest urban share of the population';
export const factDeck_urbanPct = 'People living in urban areas as a share of the population, largest first';
export const factTh_urbanPct = 'Urban %';
export const factWhat_urbanPct = 'Urban population is people living in areas that the national statistical office classes as urban, as a share of the total.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_urbanPct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_urbanPct = (v) => fixed(v, 1);

export const factRow_popGrowthPct = 'Population growth';
export const factListName_popGrowthPct = 'Countries by population growth';
export const factBy_popGrowthPct = 'annual population growth';
export const factMost_popGrowthPct = 'the fastest population growth';
export const factDeck_popGrowthPct = 'Annual change in population, fastest growth first';
export const factTh_popGrowthPct = 'Annual %';
export const factWhat_popGrowthPct = 'The figure is the change in the midyear population over a year. A negative figure is a shrinking population.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${fixed(v, 2)}% a year`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${fixed(v, 2)}`;

export const factRow_fertility = 'Fertility rate';
export const factListName_fertility = 'Countries by fertility rate';
export const factBy_fertility = 'total fertility rate';
export const factMost_fertility = 'the highest fertility rate';
export const factDeck_fertility = 'Births per woman, highest first';
export const factTh_fertility = 'Births per woman';
export const factWhat_fertility = 'The total fertility rate is the number of children a woman would have if she lived through her childbearing years at the birth rates of the year in question.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_fertility = (v) => `${fixed(v, 2)} births per woman`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_fertility = (v) => fixed(v, 2);

export const factRow_forestPct = 'Forest area';
export const factListName_forestPct = 'Countries by forest area';
export const factBy_forestPct = 'forest area as a share of land area';
export const factMost_forestPct = 'the largest share of forest';
export const factDeck_forestPct = 'Forest as a share of land area, largest first';
export const factTh_forestPct = '% of land';
export const factWhat_forestPct = 'Forest area is land under natural or planted stands of trees at least 5 metres tall, whether productive or not.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_forestPct = (v) => `${pct(v)} of land`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_forestPct = (v) => fixed(v, 1);

export const factRow_internetPct = 'Internet users';
export const factListName_internetPct = 'Countries by internet use';
export const factBy_internetPct = 'share of people using the internet';
export const factMost_internetPct = 'the highest share of people using the internet';
export const factDeck_internetPct = 'People using the internet as a share of the population, highest first';
export const factTh_internetPct = '% of people';
export const factWhat_internetPct = 'The figure is the share of people who used the internet in the last three months, from any device.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_internetPct = (v) => `${pct(v)} of people`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_internetPct = (v) => fixed(v, 1);

// ---------- Country page: Facts and figures ----------

export const factsHeading = 'Facts and figures';
export const factsSub = 'latest value per indicator, each with its year';
export const factsColRank = 'World rank';
export const factsCaption = 'Ranks run from the largest value (1st) among the countries with data; equal values share a rank, and a rank opens the full list. Under each rank are the countries just above and below in that list.';
export const factsGroupEmpty = 'No figures for this country in the source.';
// { year, source, unitNote }: the line under a figure ("2024, World Bank"); `unitNote` may be missing. Text.
export const factsDated = ({ year, source, unitNote }) => `${year}, ${source}${unitNote ? `, ${unitNote}` : ''}`;
// { source }: the same for a source that gives no year. Text.
export const factsUndated = ({ source }) => `${source}, no year given`;
// { minYear }: added to that line when the figure is too old to rank. Text.
export const factsStale = ({ minYear }) => `; older than ${minYear}, not ranked`;
// Why a figure has no rank, added to its source line.
export const factsNotRanked_tourismArrivals = 'not ranked: the latest years differ too much between countries';
export const factsNotRanked_tourismReceipts = 'not ranked: the latest years differ too much between countries';
export const factsNotRanked_railKm = 'not ranked: fewer than half of the countries have a current figure';
export const factsGovernanceNote = 'Governance scores are World Bank estimates from 0 to 100; a higher score means better governance. Each has a margin of error, so small differences between countries carry little meaning.';
// { above, below }: the nearest country with a better rank and the nearest with a worse one (links, either may
// be null). Countries that share the rank are never named: of 101 that are first, each is "first in the
// list; before" the 102nd. HTML.
export const factsBetween = ({ above, below }) => (above && below ? `after ${above.a}, before ${below.a}` : above ? `after ${above.a}; last in the list` : below ? `first in the list; before ${below.a}` : '');
// { name, fig }: the highest point, its name (the English label, escaped: see "A highest point" at the top)
// before its elevation (markup). HTML.
export const factsPeak = ({ name, fig }) => `${name}, ${fig}`;
// { n }: the link from the driving side to the list of countries on the left. Text.
export const factsLeftOf = ({ n }) => `one of ${n} on the left`;
export const factsOrgsHeading = 'International organisations';
// { c, k, total }: how many of the tracked organisations the country belongs to. HTML.
export const factsOrgsLead = ({ c, k, total }) => (k ? `${theHtml(c, true)} is a member of ${k} of the ${total} organisations this atlas tracks.` : `${theHtml(c, true)} is a member of none of the ${total} organisations this atlas tracks.`);
// { date }: where the memberships come from; `date` is an ISO date. Text.
export const factsOrgsSource = ({ date }) => `Wikidata, as retrieved on ${F.date(date)}`;
// { years, date, updated, link, licence }: the World Bank line of the Sources list; `link` and `licence` are
// markup, `date` and `updated` ISO dates, `years` "2024" or "2021–2025" or null. HTML.
export const factsSourceWb = ({ years, date, updated, link, licence }) => `Figures under Facts and figures for people, economy, land, energy and connectivity: ${link}, latest value per indicator${years ? ` (${years})` : ''} ${licence}; retrieved ${F.date(date)}${updated ? `, data as updated by the World Bank on ${F.date(updated)}` : ''}.`;
// { year, date, link, licence }: the governance line of the Sources list. HTML.
export const factsSourceWgi = ({ year, date, link, licence }) => `Governance scores: ${link}${year ? ` (${year})` : ''} ${licence}; retrieved ${F.date(date)}.`;
// { date, link, licence, peak, side, orgs }: the Wikidata line; the three flags say what the page shows from it. HTML.
export function factsSourceWikidata({ date, link, licence, peak, side, orgs }) {
  const parts = [peak ? 'highest point' : null, side ? 'driving side' : null, orgs ? 'memberships of international organisations' : null].filter(Boolean);
  const t = and(parts);
  return `${t ? t[0].toUpperCase() + t.slice(1) : ''}: ${link} ${licence}; retrieved ${F.date(date)}. Wikidata gives no year for these statements.`;
}

// ---------- Lists: what every list page shares ----------

// A list of countries as links, with their articles; the first capitalised when it starts the sentence.
const namesA = (list, start = false) => and(list.map((c, i) => theA(c, start && i === 0)));
const yearsTo = (years) => String(years).replace('–', ' to ');

// { n }: "All 195 countries", the heading of a full table and of a region's table.
export const allCountries = ({ n }) => (n === 2 ? 'Both countries' : `All ${n} countries`);
export const listsMore = 'More lists';
// { n }: how many pages a family has, in the title block of a side card.
export const sheets = ({ n }) => `${n} sheets`;
export const listsCompareTwo = 'Compare two neighbours';
export const summaryLabel = 'Summary';
// { n }: the left of a ranking's title block.
export const listHeadRanked = ({ n }) => `List · ${n} countries ranked`;
// { n, total }: the left of a membership list's title block.
export const listHeadOf = ({ n, total }) => `List · ${n} of ${total} countries`;
// { n }: beside a list on /lists/ ("194 ranked", "44 listed").
export const listFigRanked = ({ n }) => `${n} ranked`;
// { n }: beside a membership list on /lists/ ("44 listed"). Text.
export const listFigListed = ({ n }) => `${n} listed`;
// { n, total }: a count out of all countries, as markup, in a title block cell.
export const ofTotalHtml = ({ n, total }) => `${n} <small>of ${total}</small>`;
export const rankCaption = 'Ranks run from the largest value (1) among the countries with data; equal values share a rank.';
// { minYear }: under a figure that is too old to rank, in a table.
export const listStaleCell = ({ minYear }) => `older than ${minYear}, not ranked`;
// { items, minYear }: countries whose figure is too old to rank; each item is { c, year }. HTML.
export const listStale = ({ items, minYear }) => `${and(items.map(({ c, year }, i) => `${theA(c, i === 0)} (${year})`))} ${be(items.length, 'has a figure', 'have figures')} older than ${minYear}, shown below the ranking but not ranked.`;
// { measure, countries }: the World Bank has no figure for these; `measure` is 'gdp' or 'gdpPerCapita'. HTML.
export const listNoFigure = ({ measure, countries }) => `The World Bank publishes no ${measure === 'gdp' ? 'GDP figure' : 'GDP per capita figure'} for ${namesA(countries)}.`;
// { date }: when a page's sources were retrieved; `date` is an ISO date.
export const retrieved = ({ date }) => `Retrieved ${F.date(date)}.`;
// { what, link, licence }: one line of a Sources list: what comes from where (`link` and `licence` are markup).
export const sourceLine = ({ what, link, licence }) => `${what}: ${link} ${licence}.`;
// { name }: the name of a source, a data series or a licence that reaches the builders in English ("World Bank
// World Development Indicators", "Birth rate, crude (per 1,000 people)", "public domain"), in the page's
// language. Return `name` itself for one the language keeps as it is ("flag-icons", "CC BY 4.0"). The
// builders print the answer in captions and in the Dataset markup and put it in the links they hand to the
// source sentences (`link`, `sourceLink`, `indicators`), so those sentences need no table of their own. Text.
export const sourceName = ({ name }) => name;
// { link, licence }: the flags' line of a Sources list.
export const sourceFlags = ({ link, licence }) => `Flags: ${link} ${licence}.`;
// { indicators, link, licence }: the World Bank line; `indicators` are the series as links.
export const listSrcWb = ({ indicators, link, licence }) => `${and(indicators)}: ${link}, latest value per country ${licence}.`;
// The World Bank's own names of four series, as they appear in links and in the Dataset markup.
export const wbIndicator_population = 'Population, total';
export const wbIndicator_gdp = 'GDP (current US$)';
export const wbIndicator_gdpPerCapita = 'GDP per capita (current US$)';
export const wbIndicator_lifeExpectancy = 'Life expectancy at birth, total (years)';
// { label, code }: the title of a World Bank series in the Dataset markup.
export const datasetWdi = ({ label, code }) => `World Development Indicators: ${label} (${code})`;
export const datasetWcPublisher = 'world-countries contributors';
// What a list's Sources line says World Survey worked out itself.
export const listComputed_counts = 'Ranks, the median and the counts above are computed by World Survey from these figures.';
export const listComputed_shares = 'Ranks, the median and the shares above are computed by World Survey from these figures.';
export const listComputed_density = 'Density, ranks and the median are computed by World Survey from these figures.';
export const listComputed_borders = 'Counts, ranks and the median are computed by World Survey from the border lists.';
export const listComputed_squares = 'Ranks, totals and the square sides are computed by World Survey from these figures.';
export const listComputed_neighbours = 'Counts and the notes on neighbours are computed by World Survey from these lists.';
export const listComputed_densities = 'Counts and densities are computed by World Survey from these figures.';
export const listComputed_distances = 'Distances between capitals are great-circle distances computed by World Survey.';
// Labels of the cells in a list's title block.
export const cellLargest = 'Largest';
export const cellSmallest = 'Smallest';
// The same two cells on the population and the GDP list, which pair them with cellMostPeople and
// cellLargestEconomy. A language without them keeps cellLargest and cellSmallest on both lists.
export const cellFewestPeople = 'Fewest people';
export const cellSmallestEconomy = 'Smallest economy';
export const cellMedian = 'Median';
export const cellHighest = 'Highest';
export const cellLowest = 'Lowest';
export const cellMostPeople = 'Most people';
export const cellOver100Million = 'Over 100 million';
export const cellOver1MillionKm2 = 'Over 1 million km²';
export const cellOverTrillion = 'Over US$1 trillion';
export const cellOver50000 = 'Over US$50,000';
export const cellDensest = 'Densest';
export const cellThinnest = 'Most thinly populated';
export const cellOver1000PerKm2 = 'Over 1,000 per km²';
export const cell80Years = '80 years or more';
export const cellMost = 'Most';
export const cellNoNeighbour = 'No land neighbour';
export const cellExactlyOne = 'Exactly one';
export const cellSecond = 'Second';
// { n }: the cell that adds up the smallest countries.
export const cellAllTogether = ({ n }) => `All ${n} together`;
export const cellIslandCountries = 'Island countries';
export const cellLandlocked = 'Landlocked';
export const cellCapitals = 'Capitals';
export const cellNorthernmost = 'Northernmost';
export const cellSouthernmost = 'Southernmost';
export const cellSouthOfEquator = 'South of the equator';
// Units after a figure in a cell (inside <small>).
export const unitYears = 'years';
export const unitPerKm2 = 'per km²';
export const unitFlags = 'flags';
// Column heads and their small print.
export const colCapital = 'Capital';
export const colSubregion = 'Subregion';
export const colLandNeighbours = 'Land neighbours';
export const colNeighbours = 'Neighbours';
export const colYears = 'Years';
export const colPeoplePerKm2 = 'People per km²';
export const colPerKm2 = 'Per km²';
export const colSquare = 'Square';
export const colSquareSub = 'side, same area';
export const colCoordinates = 'Coordinates';
export const colCoordinatesSub = 'sorts north to south';
export const colPopulationYear = 'population year';
export const colGdpSub = 'US$ million, World Bank';
export const colGdpPerCapitaSub = 'US$, World Bank';
// Buttons under a list's summary.
export const ctaFindCountry = 'Find the country';
export const ctaFindOnGlobe = 'Find the country on the globe';
export const ctaLearnCountries = 'Learn the countries';
export const ctaHigherLower = 'Play Higher or lower';
export const ctaHigherLower_population = 'Play Higher or lower: population';
export const ctaHigherLower_area = 'Play Higher or lower: area';
export const ctaHigherLower_economy = 'Play Higher or lower: economy';
export const ctaHigherLower_density = 'Play Higher or lower: density';
export const ctaHigherLower_lifeExpectancy = 'Play Higher or lower: life expectancy';
export const ctaHigherLower_neighbours = 'Play Higher or lower: neighbours';
export const ctaHigherLowerNeighboursShort = 'Higher or lower: neighbours';
export const ctaList_density = 'Population density list';
export const ctaList_smallest = 'The 30 smallest countries';
export const ctaList_gdpPerCapita = 'GDP per capita list';
export const ctaList_gdp = 'GDP list';
export const ctaList_lifeExpectancy = 'Life expectancy list';
export const ctaList_population = 'Population list';
export const ctaList_area = 'Area list';
export const ctaList_allArea = 'All countries by area';
export const ctaList_island = 'Island countries';
export const ctaList_landlocked = 'Landlocked countries';
export const ctaOceaniaQuiz = 'Oceania map quiz';
export const ctaCapitalPin = 'Play Capital pin: drop a pin on each capital';
export const ctaFlagQuiz = 'Play the flag quiz';
export const ctaLookalikes = 'Lookalike flags';
export const ctaFlagGames = 'All flag games';

// What the script of the list pages (assets/reference.js) prints when it adds sorting and filters to a table.
export const toolsAll = 'All';
export const toolsRegion = 'Filter by region';
export const toolsName = 'Filter by name';
export const toolsCountry = 'Filter by country';
export const toolsCapital = 'Filter by country or capital';
// { shown, total }: how many rows a filter leaves ("12 of 195 shown"). The script fills the two numbers in.
export const toolsShown = ({ shown, total }) => `${shown} of ${total} shown`;

// ---------- Lists: the twelve written by hand, one set of entries each ----------
// listName_ (h1 and links), listTitle_, listDesc_ (text; tiers where there is a shorter version), listDeck_,
// listP1_ … (the summary paragraphs, HTML), listOrder_ (beside the table heading), listCaption_ (HTML),
// listDataset_ (text, for the Dataset markup), listBlurb_ (text, on /lists/). Each list's functions get the
// same object; its fields are named in the comment above the first of them.

// population: { n, total, top, second, bottom, topValue, secondValue, bottomValue, topYear, secondYear,
// bottomYear, years, median, over100, under1, missing, licence }. `n` countries are ranked of `total`;
// `missing` have no figure; `years` is "2025" or "2023–2025".
export const listName_population = 'Countries by population';
// The population list's data (named above): the page title. Text.
export const listTitle_population = ({ total }) => `Countries by population: all ${total} ranked · World Survey`;
// The population list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_population = ({ total, years, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [`All ${total} countries ranked by population (World Bank, ${years}). ${theText(top, true)} leads with ${figPeople(topValue)}, ${theText(second)} has ${figPeople(secondValue)}; the median is ${figPeople(median)}.`]);
export const listDeck_population = 'Every country by number of people, largest first, with the year of each figure';
// The population list's data (named above): the first paragraph of the summary. HTML.
export const listP1_population = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${theA(top, true)} has the largest population of the ${n} countries with World Bank data: ${figPeople(topValue)} in ${topYear}, ${figPeople(topValue - secondValue)} more than ${theA(second)} (${figPeople(secondValue)}, ${secondYear}).`;
// The population list's data (named above): the second paragraph of the summary. HTML.
export const listP2_population = ({ years, over100, under1, median, bottom, bottomValue, bottomYear }) => `In the same World Bank figures for ${years}, ${nCountries(over100)} ${be(over100, 'has', 'have')} more than 100 million people and ${under1} ${be(under1, 'has', 'have')} fewer than 1 million. The median is ${figPeople(median)}: half of the countries have more, half fewer. ${theA(bottom, true)} has the smallest population on the list, ${int(bottomValue)} (${bottomYear}).`;
// The population list's data (named above): the third paragraph of the summary. HTML.
export const listP3_population = ({ missing }) => `${namesA(missing, true)} ${be(missing.length, 'is', 'are')} listed last, without a rank: the World Bank publishes no population figure for ${be(missing.length, 'it', 'them')}.`;
export const listOrder_population = 'largest population first';
// The population list's data (named above): the caption of the table. HTML.
export const listCaption_population = ({ licence }) => `${rankCaption} Population: World Bank, latest value per country (year beside each figure), ${licence}.`;
// The population list's data (named above): the description in the Dataset markup. Text.
export const listDataset_population = ({ n, years }) => `Population of ${n} countries, latest World Bank value per country (${years}), ranked from largest to smallest.`;
// The population list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_population = ({ top, bottom, topValue, bottomValue, topYear }) => `${theText(top, true)} first with ${figPeople(topValue)} (${topYear}); ${theText(bottom)} last with ${int(bottomValue)}.`;

// area: { n, top, second, bottom, topValue, secondValue, bottomValue, ratio, median, big, share, source,
// sourceName, licence }. `ratio` is the largest area over the second; `big` countries pass 1 million km² and hold
// `share` per cent of the total; `source` is the short name of the dataset (escaped), `sourceName` its full name.
export const listName_area = 'Countries by area';
// The area list's data (named above): the page title. Text.
export const listTitle_area = () => 'Countries by area: largest to smallest · World Survey';
// The area list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_area = ({ n, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [`All ${n} countries ranked by total area. ${theText(top, true)} is largest at ${figArea(topValue)}, ${theText(second)} second at ${figArea(secondValue)}; the median is ${figArea(median)}.`]);
export const listDeck_area = 'Every country by total area in square kilometres, largest first';
// The area list's data (named above): the first paragraph of the summary. HTML.
export const listP1_area = ({ top, second, topValue, secondValue, ratio, source }) => `${theA(top, true)} is the largest country by area at ${figArea(topValue)}, ${ratio >= 1.995 ? `${figTimes(ratio)} the size of` : `${figMore(ratio)} larger than`} ${theA(second)} (${figArea(secondValue)}). Areas are total area as listed by ${source}, which gives no year for them.`;
// The area list's data (named above): the second paragraph of the summary. HTML.
export const listP2_area = ({ n, big, share, median, bottom, bottomValue }) => `${cap(nCountries(big))} cover more than 1 million km² each, and together they hold ${Math.round(share)}% of the combined area of all ${n}. The median country covers ${figArea(median)}; the smallest, ${theA(bottom)}, covers ${figArea(bottomValue)}.`;
export const listOrder_area = 'largest area first';
// The area list's data (named above): the caption of the table. HTML.
export const listCaption_area = ({ sourceName, licence }) => `${rankCaption} Area: total area from ${sourceName}, ${licence}; the source gives no year.`;
// The area list's data (named above): the description in the Dataset markup. Text.
export const listDataset_area = ({ n }) => `Total area in square kilometres of ${n} countries, ranked from largest to smallest, from the world-countries dataset.`;
export const listVariable_area = 'Total area (km²)';
// The area list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_area = ({ top, bottom, topValue, bottomValue }) => `${theText(top, true)} first at ${figArea(topValue)}; ${theText(bottom)} last at ${figArea(bottomValue)}.`;
// What the world-countries line of a Sources list covers, per list.
export const listWcWhat_area = 'Area';
export const listWcWhat_neighbours = 'Land borders';
export const listWcWhat_smallest = 'Area, landlocked status and land borders';
export const listWcWhat_landlocked = 'Landlocked status, land borders and area';
export const listWcWhat_island = 'Land borders, subregion and area';
export const listWcWhat_capitals = 'Capital names';
export const listWcWhat_flags = 'Country names and regions';
export const listWcWhat_index = 'Area, land borders, landlocked status, capitals, names and regions';

// gdp: { n, top, second, bottom, topValue, secondValue, bottomValue, topYear, secondYear, bottomYear, ratio,
// years, median, trillion, licence, minYear }. `trillion` countries pass US$1 trillion.
export const listName_gdp = 'Countries by GDP';
// The gdp list's data (named above): the page title. Text.
export const listTitle_gdp = ({ n }) => `Countries by GDP: ${n} economies ranked · World Survey`;
// The gdp list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_gdp = ({ n, top, second, topValue, secondValue, topYear, tier }) => tierOf(tier, [`${n} countries ranked by GDP in current US$ (World Bank). ${theText(top, true)} leads with ${figUsd(topValue)} (${topYear}), then ${theText(second)} with ${figUsd(secondValue)}.`]);
export const listDeck_gdp = 'Every economy by gross domestic product in current US dollars, largest first';
// The gdp list's data (named above): the first paragraph of the summary. HTML.
export const listP1_gdp = ({ n, top, second, topValue, secondValue, topYear, secondYear, ratio }) => `${theA(top, true)} has the largest economy of the ${n} ranked here: a GDP of ${figUsd(topValue)} in ${topYear} (World Bank, current US$), ${ratio >= 1.995 ? `${figTimes(ratio)} that of` : `${figMore(ratio)} more than that of`} ${theA(second)} (${figUsd(secondValue)}, ${secondYear}).`;
// The gdp list's data (named above): the second paragraph of the summary. HTML.
export const listP2_gdp = ({ trillion, median, bottom, bottomValue, bottomYear, years }) => `${cap(nCountries(trillion))} ${be(trillion, 'has', 'have')} a GDP above US$1 trillion, and the median is ${figUsd(median)}. The smallest economy on the list is ${theA(bottom)}, at ${figUsd(bottomValue)} (${bottomYear}). ${String(years).includes('–') ? `Each figure is the latest the World Bank publishes, so the years run from ${yearsTo(years)}.` : `Each figure is the latest the World Bank publishes, and every one is for ${years}.`}`;
export const listOrder_gdp = 'largest economy first';
// The gdp list's data (named above): the caption of the table. HTML.
export const listCaption_gdp = ({ licence, minYear }) => `${rankCaption} GDP: World Bank, current US$, in millions, latest value per country (year beside each figure), ${licence}. Figures older than ${minYear} are shown but not ranked.`;
// The gdp list's data (named above): the description in the Dataset markup. Text.
export const listDataset_gdp = ({ n, years }) => `Gross domestic product of ${n} countries in current US dollars, latest World Bank value per country (${years}), ranked from largest to smallest.`;
// The gdp list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_gdp = ({ top, bottom, topValue, bottomValue, topYear }) => `${theText(top, true)} first with ${figUsd(topValue)} (${topYear}); ${theText(bottom)} last with ${figUsd(bottomValue)}.`;

// gdpPerCapita: { n, top, second, bottom, topValue, secondValue, bottomValue, topYear, secondYear, bottomYear,
// years, median, rich, poor, licence, minYear }. `rich` are above US$50,000 a head, `poor` below US$1,000.
export const listName_gdpPerCapita = 'Countries by GDP per capita';
// The gdpPerCapita list's data (named above): the page title. Text.
export const listTitle_gdpPerCapita = () => 'Countries by GDP per capita, ranked · World Survey';
// The gdpPerCapita list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_gdpPerCapita = ({ n, top, topValue, topYear, median, tier }) => tierOf(tier, [`${n} countries ranked by GDP per capita in current US$ (World Bank). ${theText(top, true)} is highest at ${figUsd(topValue)} (${topYear}); the median is ${figUsd(median)}.`]);
export const listDeck_gdpPerCapita = 'Gross domestic product per person in current US dollars, highest first';
// The gdpPerCapita list's data (named above): the first paragraph of the summary. HTML.
export const listP1_gdpPerCapita = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${theA(top, true)} has the highest GDP per capita of the ${n} countries ranked here, ${figUsd(topValue)} in ${topYear} (World Bank, current US$), followed by ${theA(second)} with ${figUsd(secondValue)} (${secondYear}).`;
// The gdpPerCapita list's data (named above): the second paragraph of the summary. HTML.
export const listP2_gdpPerCapita = ({ rich, poor, median, bottom, topValue, bottomValue, bottomYear, years }) => `${cap(nCountries(rich))} ${be(rich, 'is', 'are')} above US$50,000 a head and ${poor} ${be(poor, 'is', 'are')} below US$1,000; the median is ${figUsd(median)}. At the other end of the list is ${theA(bottom)}, with ${figUsd(bottomValue)} (${bottomYear}): the top figure is ${figTimes(topValue / bottomValue)} as high. ${String(years).includes('–') ? `The years run from ${yearsTo(years)}, the latest the World Bank publishes for each country.` : `Every figure is for ${years}, the latest the World Bank publishes.`}`;
export const listOrder_gdpPerCapita = 'highest GDP per capita first';
// The gdpPerCapita list's data (named above): the caption of the table. HTML.
export const listCaption_gdpPerCapita = ({ licence, minYear }) => `${rankCaption} GDP per capita: World Bank, current US$, latest value per country (year beside each figure), ${licence}. Ranks use the unrounded values, so two countries can show the same rounded figure. Figures older than ${minYear} are shown but not ranked.`;
// The gdpPerCapita list's data (named above): the description in the Dataset markup. Text.
export const listDataset_gdpPerCapita = ({ n, years }) => `Gross domestic product per person of ${n} countries in current US dollars, latest World Bank value per country (${years}), ranked from highest to lowest.`;
// The gdpPerCapita list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_gdpPerCapita = ({ top, bottom, topValue, bottomValue, topYear }) => `${theText(top, true)} first with ${figUsd(topValue)} (${topYear}); ${theText(bottom)} last with ${figUsd(bottomValue)}.`;

// density: { n, top, second, bottom, topValue, secondValue, bottomValue, topYear, years, median, dense, thin,
// missing, source, sourceName, licence, wcLicence }. Values are people per km². `dense` countries pass 1,000
// per km², `thin` are under 10.
const dens = (d) => (d >= 100 ? int(d) : fixed(d, 1));
export const listName_density = 'Countries by population density';
// The density list's data (named above): the page title. Text.
export const listTitle_density = () => 'Countries by population density · World Survey';
// The density list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_density = ({ n, top, bottom, topValue, bottomValue, topYear, median, tier }) => tierOf(tier, [`${n} countries ranked by people per km². ${theText(top, true)} is densest at ${dens(topValue)} (${topYear} population); ${theText(bottom)} is last at ${dens(bottomValue)}. Median ${dens(median)}.`]);
export const listDeck_density = 'People per square kilometre: World Bank population divided by total area, densest first';
// The density list's data (named above): the first paragraph of the summary. HTML.
export const listP1_density = ({ top, second, topValue, secondValue, topYear, source }) => `${theA(top, true)} is the most densely populated country, with ${dens(topValue)} people per km² (population ${topYear}, World Bank; area, ${source}). ${theA(second, true)} follows with ${dens(secondValue)}.`;
// The density list's data (named above): the second paragraph of the summary. HTML.
export const listP2_density = ({ years, dense, thin, median, bottom, bottomValue }) => `On the same ${years} population figures, ${nCountries(dense)} ${be(dense, 'has', 'have')} more than 1,000 people per km² and ${thin} ${be(thin, 'has', 'have')} fewer than 10. The median is ${dens(median)} people per km². ${theA(bottom, true)} is the most thinly populated, at ${dens(bottomValue)}.`;
// The density list's data (named above): the third paragraph of the summary. HTML.
export const listP3_density = ({ missing }) => `${namesA(missing, true)} ${be(missing.length, 'has', 'have')} no World Bank population figure, so no density is given for ${be(missing.length, 'it', 'them')}.`;
export const listOrder_density = 'densest first';
// The density list's data (named above): the caption of the table. HTML.
export const listCaption_density = ({ sourceName, licence, wcLicence }) => `${rankCaption} Density is the World Bank population (year beside each figure, ${licence}) divided by the total area from ${sourceName} (${wcLicence}). Ranks use the unrounded values.`;
// The density list's data (named above): the description in the Dataset markup. Text.
export const listDataset_density = ({ n, years }) => `Population density of ${n} countries in people per square kilometre: World Bank population (${years}) divided by world-countries total area.`;
export const listVariable_density = 'Population density (people per km²)';
// The density list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_density = ({ top, bottom, topValue, bottomValue }) => `${theText(top, true)} first with ${dens(topValue)} people per km²; ${theText(bottom)} last with ${dens(bottomValue)}.`;

// lifeExpectancy: { n, tops, bottoms, top, bottom, topValue, bottomValue, topYear, bottomYear, years, median,
// eighty, sixty, missing, licence }. `tops` and `bottoms` share the first and the last place; `top` and `bottom`
// are the first of each. `eighty` countries reach 80 years, `sixty` are below 60.
export const listName_lifeExpectancy = 'Countries by life expectancy';
// The lifeExpectancy list's data (named above): the page title. Text.
export const listTitle_lifeExpectancy = () => 'Countries by life expectancy, ranked · World Survey';
// The lifeExpectancy list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_lifeExpectancy = ({ n, years, top, bottom, topValue, bottomValue, median, tier }) => tierOf(tier, [`${n} countries ranked by life expectancy at birth (World Bank, ${years}). ${theText(top, true)} is highest at ${fixed(topValue, 1)} years, ${theText(bottom)} lowest at ${fixed(bottomValue, 1)}; median ${fixed(median, 1)}.`]);
export const listDeck_lifeExpectancy = 'Life expectancy at birth in years, longest first';
// The lifeExpectancy list's data (named above): the first paragraph of the summary. HTML.
export const listP1_lifeExpectancy = ({ tops, bottoms, topValue, bottomValue, topYear, bottomYear }) => `Life expectancy at birth is highest in ${namesA(tops)}, at ${fixed(topValue, 1)} years in ${topYear} (World Bank), and lowest in ${namesA(bottoms)}, at ${fixed(bottomValue, 1)} years (${bottomYear}): a gap of ${fixed(topValue - bottomValue, 1)} years.`;
// The lifeExpectancy list's data (named above): the second paragraph of the summary. HTML.
export const listP2_lifeExpectancy = ({ n, years, eighty, sixty, median }) => `In the same ${years} figures, ${eighty} of the ${n} countries with data reach 80 years or more and ${sixty} ${be(sixty, 'is', 'are')} below 60. The median is ${fixed(median, 1)} years. The World Bank figures are rounded to one decimal here, so countries with the same value share a rank.`;
// The lifeExpectancy list's data (named above): the third paragraph of the summary. HTML.
export const listP3_lifeExpectancy = ({ missing }) => `${namesA(missing, true)} ${be(missing.length, 'is', 'are')} listed last: the World Bank publishes no life expectancy figure for ${be(missing.length, 'it', 'them')}.`;
export const listOrder_lifeExpectancy = 'longest life expectancy first';
// The lifeExpectancy list's data (named above): the caption of the table. HTML.
export const listCaption_lifeExpectancy = ({ licence }) => `${rankCaption} Life expectancy at birth: World Bank, latest value per country (year beside each figure), ${licence}.`;
// The lifeExpectancy list's data (named above): the description in the Dataset markup. Text.
export const listDataset_lifeExpectancy = ({ n, years }) => `Life expectancy at birth in years for ${n} countries, latest World Bank value per country (${years}), ranked from highest to lowest.`;
// The lifeExpectancy list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_lifeExpectancy = ({ top, bottom, topValue, bottomValue, topYear }) => `${theText(top, true)} first at ${fixed(topValue, 1)} years (${topYear}); ${theText(bottom)} last at ${fixed(bottomValue, 1)}.`;

// neighbours: { n, tops, nexts, topValue, nextValue, none, one, median, others, source, sourceName, licence }.
// `tops` border `topValue` countries, `nexts` come second with `nextValue`; `none` have no land neighbour and
// `one` exactly one; `others` are the neighbouring areas outside the list (escaped names).
// figCount(value): a median of counts, whole where it is whole.
export const figCount = (v) => (Number.isInteger(v) ? `${v}` : fixed(v, 1));
export const listName_neighbours = 'Countries by number of neighbours';
// The neighbours list's data (named above): the page title. Text.
export const listTitle_neighbours = () => 'Countries by number of neighbours · World Survey';
// The neighbours list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_neighbours = ({ n, tops, topValue, none, tier }) => tierOf(tier, [`All ${n} countries ranked by land neighbours. ${and(tops.map((c) => c.name))} border ${topValue} countries each; ${none} have none. Every neighbour links to a side-by-side comparison.`]);
// The neighbours list's data (named above): the line under the h1. Text.
export const listDeck_neighbours = ({ n }) => `How many of the other ${n - 1} countries each one touches by land, most first`;
// The neighbours list's data (named above): the first paragraph of the summary. HTML.
export const listP1_neighbours = ({ tops, nexts, topValue, nextValue }) => `${namesA(tops, true)} ${be(tops.length, 'borders', 'each border')} ${topValue} other countries by land, more than any other; ${namesA(nexts)} ${be(nexts.length, 'follows', 'follow')} with ${nextValue}.`;
// The neighbours list's data (named above): the second paragraph of the summary. HTML.
export const listP2_neighbours = ({ n, none, one, median }) => `${none} of the ${n} countries have no land neighbour at all and ${one} ${be(one, 'has', 'have')} exactly one. The median is ${figCount(median)}.`;
// The neighbours list's data (named above): the third paragraph of the summary. HTML.
export const listP3_neighbours = ({ n, others, source }) => `Counts are land borders with the other ${n - 1} countries, as listed by ${source}, which gives no year for them.${others.length ? ` Neighbouring areas outside the ${n} (${and(others)}) are not counted.` : ''}`;
export const listOrder_neighbours = 'most land neighbours first';
// The neighbours list's data (named above): the caption of the table. HTML.
export const listCaption_neighbours = ({ sourceName, licence }) => `${rankCaption} Land borders: ${sourceName}, ${licence}. Each neighbour's name opens the comparison of the two countries.`;
// The neighbours list's data (named above): the description in the Dataset markup. Text.
export const listDataset_neighbours = ({ n }) => `Number of land neighbours of each of ${n} countries, counted among the same ${n} from the border lists in the world-countries dataset.`;
export const listVariable_neighbours = 'Number of land neighbours';
// The neighbours list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_neighbours = ({ tops, topValue, none }) => `${and(tops.map((c) => c.name))} first with ${topValue} each; ${none} countries have no land neighbour.`;

// smallest: { n, total, top, second, third, last, topValue, secondValue, thirdValue, lastValue, sum, bigger,
// biggerValue, biggerFromBottom, islands, landlocked, byRegion, source, sourceName, licence, wbLicence }.
// The `n` smallest of `total` cover `sum` km² together; `bigger` is the first country larger than all of them
// together (or null) and `biggerFromBottom` its place from the smallest; `byRegion` is [{ place, n }].
export const listName_smallest = 'The smallest countries in the world';
// The smallest list's data (named above): the page title. Text.
export const listTitle_smallest = ({ n }) => `The ${n} smallest countries in the world · World Survey`;
// The smallest list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_smallest = ({ n, top, second, third, topValue, secondValue, thirdValue, tier }) => tierOf(tier, [`The ${n} smallest countries by area: ${top.name} (${figArea(topValue)}), ${second.name} (${figArea(secondValue)}), ${third.name} (${figArea(thirdValue)}) and ${n - 3} more, with population.`]);
// The smallest list's data (named above): the left of the title block. Text.
export const listHead_smallest = ({ n, total }) => `List · the ${n} smallest of ${total}`;
// The smallest list's data (named above): the line under the h1. Text.
export const listDeck_smallest = ({ n }) => `The ${n} countries with the least total area, smallest first`;
// The smallest list's data (named above): the first paragraph of the summary. HTML.
export const listP1_smallest = ({ total, top, second, topValue, secondValue, source }) => `${theA(top, true)} is the smallest of the ${total} countries at ${figArea(topValue)}; ${theA(second)}, second, is ${figTimes(secondValue / topValue)} its size at ${figArea(secondValue)}. Areas are total area as listed by ${source}, which gives no year for them.`;
// The smallest list's data (named above): the second paragraph of the summary. HTML.
export const listP2_smallest = ({ n, sum, bigger, biggerValue, biggerFromBottom, islands, landlocked, byRegion }) => `The ${n} smallest together cover ${figArea(sum)}${bigger ? `, less than ${theA(bigger)} alone (${figArea(biggerValue)}), which is ${biggerFromBottom === 1 ? 'the smallest' : `the ${ordinal(biggerFromBottom)}-smallest`} by area` : ''}. ${islands} of the ${n} are island countries with no land border and ${landlocked} ${be(landlocked, 'is', 'are')} landlocked. By region, ${inRegions(byRegion).replace(' in ', ' are in ')}.`;
// The smallest list's data (named above): the third paragraph of the summary. HTML.
export const listP3_smallest = ({ last, lastValue }) => `The largest on this list, ${theA(last)}, covers ${figArea(lastValue)}. The Square column gives the side of a square with the same area, to make the sizes easier to picture.`;
// { n }: the heading of its table.
export const listSection_smallest = ({ n }) => `The ${n} smallest`;
export const listOrder_smallest = 'smallest area first';
// The smallest list's data (named above): the caption of the table. HTML.
export const listCaption_smallest = ({ sourceName, licence, wbLicence }) => `Rank 1 is the smallest. Area: ${sourceName}, ${licence}; the source gives no year. Population: World Bank, latest value (year beside each figure), ${wbLicence}. Square: the side of a square with the same area.`;
// The smallest list's data (named above): the name in the Dataset markup. Text.
export const listDatasetName_smallest = ({ n }) => `The ${n} smallest countries by area`;
// The smallest list's data (named above): the description in the Dataset markup. Text.
export const listDataset_smallest = ({ n }) => `The ${n} countries with the smallest total area in square kilometres, from the world-countries dataset, with World Bank population.`;
// The smallest list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_smallest = ({ top, second, topValue, secondValue }) => `${theText(top, true)} at ${figArea(topValue)}, then ${theText(second)} at ${figArea(secondValue)}.`;

// How many of a list's countries are in each region: [{ place, n }], most first ("16 in Africa, 14 in Europe").
const inRegions = (byRegion) => and(byRegion.map(({ place, n }) => `${n} in ${theRegion(place)}`));
// The same without the word "in" ("Africa 16, Europe 14"), for descriptions and cells.
const regionCounts = (byRegion) => byRegion.map(({ place, n }) => `${place.regionName} ${n}`).join(', ');

// landlocked: { n, total, byRegion, absent, largest, smallest, populous, largestValue, smallestValue,
// populousValue, populousYear, double, enclaved, source, sourceName, licence, wbLicence }. `absent` are the
// regions (places) with none; `double` are bordered only by landlocked countries, `enclaved` by a single country.
export const listName_landlocked = 'Landlocked countries';
// The landlocked list's data (named above): the page title. Text.
export const listTitle_landlocked = ({ n }) => `Landlocked countries: full list of ${n} · World Survey`;
// The landlocked list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_landlocked = ({ n, largest, largestValue, double, tier }) => tierOf(tier, [
  `The ${n} landlocked countries, with neighbours, area and population. Largest: ${largest.name} (${figArea(largestValue)}). ${and(double.map((c) => c.name))} ${be(double.length, 'is', 'are')} doubly landlocked.`,
  `The ${n} landlocked countries, with neighbours, area and population. The largest is ${largest.name} at ${figArea(largestValue)}.`,
]);
export const listDeck_landlocked = 'Every landlocked country, with the neighbours that surround it';
// The landlocked list's data (named above): the first paragraph of the summary. HTML.
export const listP1_landlocked = ({ n, total, byRegion, absent }) => `${n} of the ${total} countries are landlocked: ${inRegions(byRegion)}${absent.length ? `, and none in ${and(absent.map(theRegion))}` : ''}.`;
// The landlocked list's data (named above): the second paragraph of the summary. HTML.
export const listP2_landlocked = ({ largest, smallest, populous, largestValue, smallestValue, populousValue, populousYear }) => `The largest is ${theA(largest)} (${figArea(largestValue)}) and the smallest is ${theA(smallest)} (${figArea(smallestValue)}); ${theA(populous)} has the most people, ${figPeople(populousValue)} in ${populousYear} (World Bank).`;
// The landlocked list's data (named above): the third paragraph of the summary. HTML.
export const listP3_landlocked = ({ double, enclaved }) => `${namesA(double, true)} ${be(double.length, 'is', 'are')} bordered only by other landlocked countries, so reaching the sea from ${be(double.length, 'it', 'either')} means crossing at least two borders.${enclaved.length ? ` ${namesA(enclaved, true)} ${be(enclaved.length, 'is', 'are each')} surrounded by a single country.` : ''}`;
// The landlocked list's data (named above): the last paragraph of the summary. HTML.
export const listP4_landlocked = ({ source }) => `Landlocked status, areas and borders are as listed by ${source}, which gives no year for them.`;
// The landlocked list's data (named above): the heading over the table (or over one region of the flags). Text.
export const listSection_landlocked = ({ n }) => `The ${n} landlocked countries`;
// The landlocked list's data (named above): the caption of the table. HTML.
export const listCaption_landlocked = ({ sourceName, licence, wbLicence }) => `Landlocked status, land borders and area: ${sourceName}, ${licence}; the source gives no year. Population: World Bank, latest value (year beside each figure), ${wbLicence}. Each neighbour's name opens the comparison of the two countries.`;
// The landlocked list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_landlocked = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; ${theText(largest)} is the largest.`;

// island: { n, total, byRegion, largest, smallest, populous, fewest, largestValue, smallestValue, populousValue,
// populousYear, fewestValue, examples, noBorder, source, sourceName, licence, wbLicence }. `examples` are
// countries on islands that are left out because they have a land border; `noBorder` have none either but
// are not classed as island countries.
export const listName_island = 'Island countries';
// The island list's data (named above): the page title. Text.
export const listTitle_island = ({ n }) => `Island countries: list of all ${n} · World Survey`;
// The island list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_island = ({ n, largest, populous, largestValue, populousValue, tier }) => tierOf(tier, [`The ${n} island countries with no land border, with area and population. ${theText(largest, true)} is the largest (${figArea(largestValue)}); ${theText(populous)} has the most people (${figPeople(populousValue)}).`]);
export const listDeck_island = 'Every island country that shares no land border with another';
// The island list's data (named above): the first paragraph of the summary. HTML.
export const listP1_island = ({ n, total, byRegion }) => `${n} of the ${total} countries are island countries with no land border: ${inRegions(byRegion)}.`;
// The island list's data (named above): the second paragraph of the summary. HTML.
export const listP2_island = ({ largest, smallest, populous, fewest, largestValue, smallestValue, populousValue, populousYear, fewestValue }) => `The largest by area is ${theA(largest)} (${figArea(largestValue)}) and the smallest is ${theA(smallest)} (${figArea(smallestValue)}). ${theA(populous, true)} has the most people, ${figPeople(populousValue)} in ${populousYear} (World Bank), and ${theA(fewest)} the fewest, ${int(fewestValue)}.`;
// The island list's data (named above): the third paragraph of the summary. HTML.
export const listP3_island = ({ examples, noBorder, source }) => `A country with any land border is left out, whatever its geography${examples.length ? `: ${namesA(examples)} ${be(examples.length, 'shares', 'each share')} one` : ''}.${noBorder.length ? ` ${namesA(noBorder, true)} ${be(noBorder.length, 'has', 'have')} no land border either, but the data does not class ${be(noBorder.length, 'it', 'them')} as an island country.` : ''} Borders and areas are as listed by ${source}, which gives no year for them.`;
// The island list's data (named above): the heading over the table (or over one region of the flags). Text.
export const listSection_island = ({ n }) => `The ${n} island countries`;
// The island list's data (named above): the caption of the table. HTML.
export const listCaption_island = ({ source, sourceName, licence, wbLicence }) => `Island countries here are those with no land border, derived from Natural Earth outlines and the ${source} border lists. Area: ${sourceName}, ${licence}; the source gives no year. Population: World Bank, latest value (year beside each figure), ${wbLicence}.`;
// { link, licence }: the outlines' line of its Sources list (markup).
export const listSrcOutlines = ({ link, licence }) => `Outlines used to tell islands from mainland: ${link} 1:50m <span>(${licence})</span>.`;
// The island list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_island = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; ${theText(largest)} is the largest.`;

// capitals: { n, north, south, northLat, southLat, southern, closeA, closeB, closeKm, lonely, lonelyNear,
// lonelyKm, wikidata, source, sourceName, licence }. `north` and `south` are the countries with the
// northernmost and southernmost capital; `closeA` and `closeB` have the two closest capitals; `lonely` has
// the most isolated one and `lonelyNear` the nearest to it; `wikidata` are capitals (escaped names) whose
// position comes from Wikidata. A capital is c.capitalHtml; a capital named like its country is printed once.
const capOf = (c) => (c.capitalSame ? theA(c) : `${c.capitalHtml} (${theA(c)})`);
export const listName_capitals = 'Capital cities of the world';
// The capitals list's data (named above): the page title. Text.
export const listTitle_capitals = ({ n }) => `Capital cities of the world: all ${n} · World Survey`;
// The capitals list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_capitals = ({ n, north, south, northLat, southLat, tier }) => tierOf(tier, [`The capital of each of the ${n} countries, with coordinates. Northernmost: ${north.capital} (${figLat(northLat)}); southernmost: ${south.capital} (${figLat(southLat)}). Sort by name or latitude.`]);
// The capitals list's data (named above): the left of the title block. Text.
export const listHead_capitals = ({ n }) => `List · ${n} capitals`;
export const listDeck_capitals = 'Every country with its capital city and where the capital is, by latitude and longitude';
// The capitals list's data (named above): the first paragraph of the summary. HTML.
export const listP1_capitals = ({ n, north, south, northLat, southLat, southern }) => `The northernmost of the ${n} capitals is ${capOf(north)} at ${figLat(northLat)}, and the southernmost is ${capOf(south)} at ${figLat(southLat)}. ${southern} capitals lie south of the equator.`;
// The capitals list's data (named above): the second paragraph of the summary. HTML.
export const listP2_capitals = ({ closeA, closeB, closeKm, lonely, lonelyNear, lonelyKm }) => `The two closest capitals are ${capOf(closeA)} and ${capOf(closeB)}, ${figKm1(closeKm)} apart in a straight line. The most isolated is ${capOf(lonely)}: the nearest other capital, ${lonelyNear.capitalHtml}, is ${figKm1(lonelyKm)} away.`;
// The capitals list's data (named above): the third paragraph of the summary. HTML.
export const listP3_capitals = ({ source, wikidata }) => `Each country is listed with one capital, as ${source} names it; coordinates are from Natural Earth${wikidata.length ? ` (Wikidata for ${and(wikidata)})` : ''}, and the distances are great-circle distances computed from them.`;
// The capitals list's data (named above): the heading over the table (or over one region of the flags). Text.
export const listSection_capitals = ({ n }) => `All ${n} capitals`;
export const listOrder_capitals = 'by country, A–Z';
// The capitals list's data (named above): the caption of the table. HTML.
export const listCaption_capitals = ({ sourceName, licence, wikidata }) => `Capital names: ${sourceName}, ${licence}. Coordinates: Natural Earth 1:10m populated places, public domain${wikidata.length ? `; Wikidata (CC0 1.0) for ${and(wikidata)}` : ''}.`;
// { link, wikidata }: the positions' line of its Sources list (markup).
export const listSrcPositions = ({ link, wikidata }) => `Capital positions: ${link} 1:10m populated places <span>(public domain)</span>${wikidata.length ? `; Wikidata <span>(CC0 1.0)</span> for ${and(wikidata)}` : ''}.`;
// The capitals list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_capitals = ({ north, south, northLat, southLat }) => `From ${north.capital} at ${figLat(northLat)} to ${south.capital} at ${figLat(southLat)}, with coordinates.`;

// flags: { n, byRegion, regions, sourceName }. `regions` is the number of regions.
export const listName_flags = 'Flags of the world';
// The flags list's data (named above): the page title. Text.
export const listTitle_flags = ({ n }) => `Flags of the world: all ${n} country flags · World Survey`;
// The flags list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_flags = ({ n, byRegion, tier }) => tierOf(tier, [`Flags of all ${n} countries on one page, grouped by region: ${regionCounts(byRegion)}. Each flag links to its country.`]);
// The flags list's data (named above): the left of the title block. Text.
export const listHead_flags = ({ n }) => `List · ${n} flags`;
// The flags list's data (named above): the right of the title block. Text.
export const listHeadRight_flags = ({ regions }) => `${regions} regions`;
export const listDeck_flags = 'The flag of every country, by region, each linked to its country page';
// The flags list's data (named above): the first paragraph of the summary. HTML.
export const listP1_flags = ({ n, byRegion }) => `The flags of all ${n} countries, grouped by region: ${inRegions(byRegion)}. Each flag opens its country's page, with a map, the capital and the main figures.`;
// The flags list's data (named above): the second paragraph of the summary. HTML.
export const listP2_flags = ({ sourceName }) => `Every flag here is drawn in the same 4:3 frame, from ${sourceName}, so official proportions are not shown.`;
// { place }: the heading of one region's flags.
export const listSection_flags = ({ place }) => `Flags of ${theRegion(place)}`;
// The flags list's data (named above): beside the list on /lists/. Text.
export const listFig_flags = ({ n }) => `${n} flags`;
// The flags list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_flags = ({ byRegion }) => `Every flag by region: ${regionCounts(byRegion)}.`;

// ---------- /lists/ ----------

export const listsIndexTitle = 'Lists of countries: rankings, capitals, flags · World Survey';
// { n, total }: its description: `n` lists of `total` countries.
export const listsIndexDesc = ({ n, total, tier }) => tierOf(tier, [`${n} lists covering all ${total} countries: population, area, economy, health, land, energy, governance, capitals and flags, each figure with its year and source.`]);
export const listsIndexH1 = 'Lists of countries';
// { n }: the left of the title block of /lists/. Text.
export const listsIndexHead = ({ n }) => `List index · ${n} sheets`;
// { n }: a number of countries, on the right of a title block.
export const nCountriesLabel = ({ n }) => `${n} countries`;
// { total }: the line under the h1 of /lists/. Text.
export const listsIndexDeck = ({ total }) => `Rankings and reference lists for the ${total} countries, built from the same figures as the country pages`;
// { n, total, source }: the lead paragraph (HTML); `source` is the short name of the dataset, escaped.
export const listsIndexLead = ({ n, total, source }) => `These ${n} lists rank or group all ${total} countries in this atlas: the 193 member states of the United Nations plus Vatican City and Palestine. Figures come from the World Bank and from ${source}; each one carries its year where the source gives one, and a country without a figure is listed as having no data, never as zero. ${esc(listsIndexMore)}`;
export const listsIndexMore = 'The highest points and the side of the road traffic drives on come from Wikidata, and the governance scores from the World Bank Worldwide Governance Indicators.';
// { href }: the second paragraph (HTML), with a link to the comparisons.
export const listsIndexSecond = ({ href }) => `Each list links every country to its own page, and the tables can be sorted and filtered by region. For two countries side by side, see the <a href="${href}">comparisons of neighbours</a>.`;
export const listsIndexSection = 'All lists';
export const listsIndexItemList = 'Lists of countries';
export const listsIndexComputed = 'Ranks, medians, densities and distances are computed by World Survey from these sources.';
// { link, licence }, { link, licence }, { link, licence, date }: three more lines of its Sources list (markup).
export const listsIndexSourceWgi = ({ link, licence }) => `Governance scores: ${link}, latest value per country ${licence}.`;
// { link, licence }: the Wikidata line of the Sources list of /lists/ (markup).
export const listsIndexSourceWikidata = ({ link, licence }) => `Highest points and driving side: ${link} ${licence}.`;
// { link, licence, date }: the later World Bank retrieval in that Sources list; `date` is an ISO date (markup).
export const listsIndexSourceFacts = ({ link, licence, date }) => `Figures on the lists under People, Economy, Land and energy and Connectivity: ${link}, latest value per country ${licence}; those not on the country pages before were retrieved ${F.date(date)}.`;

// ---------- Lists made from the facts: one ranking page per ranked fact ----------
// Figures arrive printed by the fact's own factFig_ entry (`fig`, `topFig` …); countries are links in the
// paragraphs (HTML) and plain names in descriptions and blurbs (text).

// { list, tier }: the page title from the list's name; a higher tier asks for a shorter one (60 characters).
export const rankingTitle = ({ list, tier }) => tierOf(tier, [`${list} · World Survey`, list]);
export const cellWithData = 'Countries with data';
// { k }: several countries share a title block cell.
export const rankingTied = ({ k }) => `${int(k)} countries`;
// { most, tops, n, fig, when, source }: the lead. `tops` share rank 1 of `n`; `most` is the fact's factMost_
// entry; `when` is their year when they share one, else null; `source` the short source name.
export function rankingLead({ most, tops, n, fig, when, source }) {
  const k = tops.length, tail = `${when ? ` in ${when}` : ''} (${source})`;
  if (k === 1) return `${namesA(tops, true)} has ${most} of the ${n} countries with data: ${fig}${tail}.`;
  if (k <= 4) return `${namesA(tops, true)} have ${most} of the ${n} countries with data: ${fig}${tail}.`;
  return `${int(k)} of the ${n} countries with data have ${most}: ${fig}${tail}.`;
}
// { second, fig, when }: the country in second place.
export const rankingFollows = ({ second, fig, when }) => `${theA(second, true)} follows with ${fig}${when ? ` (${when})` : ''}.`;
// { bottoms, fig, when }: the countries that share the last place.
export function rankingBottom({ bottoms, fig, when }) {
  const k = bottoms.length;
  if (k === 1) return `At the other end of the list is ${namesA(bottoms)}, with ${fig}${when ? ` (${when})` : ''}.`;
  if (k <= 4) return `At the other end of the list are ${namesA(bottoms)}, each with ${fig}.`;
  return `At the other end of the list are ${nCountries(k)} with ${fig}.`;
}
// { fig, split }: the median; `split` when it really divides the list in two.
export const rankingMedian = ({ fig, split }) => (split ? `The median is ${fig}: half of the countries are above it and half below.` : `The median is ${fig}.`);
// { lo, hi, source }: the years the figures are from.
export const rankingYears = ({ lo, hi, source }) => (lo == null ? '' : lo === hi ? `Every figure is for ${lo}.` : `Each figure is the latest the ${source} publishes for the country, so the years run from ${lo} to ${hi}.`);
// { date }: figures from Wikidata carry no year; `date` is the ISO date they were read.
export const rankingUndated = ({ date }) => `The figures are as recorded in Wikidata on ${F.date(date)}; the source gives no year for them.`;
export const rankingRoundedRanks = 'Ranks use the unrounded values, so two countries can show the same rounded figure with different ranks.';
// { items, minYear }: countries with a figure too old to rank; each item is { c, year }. Named when eight at most.
export const rankingStale = ({ items, minYear }) => (items.length <= 8 ? listStale({ items, minYear }) : `${nCountries(items.length)} have figures older than ${minYear}, shown below the ranking but not ranked.`);
// { countries, source }: countries without a figure. Named when eight at most.
export const rankingMissing = ({ countries, source }) => (countries.length <= 8 ? `The ${source} has no figure for ${namesA(countries)}; ${be(countries.length, 'it is', 'they are')} listed last, without a rank.` : `${nCountries(countries.length)} have no figure in the ${source} data and are listed last, without a rank.`);
// { k }: countries without a usable highest point.
export const rankingMissingPeak = ({ k }) => `${nCountries(k)} ${be(k, 'is', 'are')} listed last, without a rank: Wikidata has no highest point for ${be(k, 'it', 'them')}, or holds two different elevations for it.`;
// { deck, lead, order }: beside the table heading: the order ("highest first"). The builder cuts the fact's
// deck (factDeck_<id>) at its last comma: `lead` is what stands before it, `order` what follows, and `order`
// is '' for a deck without a comma. The whole `deck` still arrives, for a catalog that cuts it itself.
export const rankingSectionSub = ({ deck, order }) => order || deck;
// { row, source, licence, dated }: the table caption; `row` is the fact's label.
export const rankingTableCaption = ({ row, source, licence, dated }) => `${rankCaption} ${row}: ${source}${dated ? ', latest value per country (year beside each figure)' : ', as retrieved; no year given'}, ${licence}.`;
// { name }: how the highest points' source is named in that caption.
export const rankingPeakSource = ({ name }) => `${name} (statements P610 and P2044)`;
// { minYear }: added to the caption when the table holds figures too old to rank.
export const rankingStaleCaption = ({ minYear }) => `Figures older than ${minYear} are shown but not ranked.`;
// { by, n, source, years, top, k, topFig, bottom, bottomFig, medFig, tier }: the description; `by` is the fact's
// factBy_ entry, `k` how many share the top figure.
export function rankingDesc({ by, n, source, years, top, k, topFig, bottom, bottomFig, medFig, tier }) {
  const head = `${n} countries ranked by ${by} (${source}${years ? `, ${years}` : ''}).`;
  const first = k === 1 ? `${theText(top, true)} is highest at ${topFig}` : `${int(k)} countries share the top figure, ${topFig}`;
  return tierOf(tier, [
    `${head} ${first}, ${theText(bottom)} lowest at ${bottomFig}; the median is ${medFig}.`,
    `${head} ${first}; the median is ${medFig}.`,
    `${head} ${first}.`,
    `${head} Each figure carries its year and source.`,
  ]);
}
// { list, deck, lead, order, n, source, years }: the description of the Dataset markup, made from the list's
// name and the deck without its order (`lead`, see rankingSectionSub; English uses its first clause).
export const rankingDatasetDesc = ({ list, lead, n, source, years }) => `${list.replace(/^Countries by /, '')[0].toUpperCase()}${list.replace(/^Countries by /, '').slice(1)} for ${n} countries: ${lead.split(', ')[0].toLowerCase()}, ${years ? `latest ${source} value per country (${years})` : `from ${source}`}, ranked from highest to lowest.`;
// { top, k, topFig, bottom, bottomFig }: the line under the list on /lists/.
export const rankingBlurb = ({ top, k, topFig, bottom, bottomFig }) => (k === 1 ? `${theText(top, true)} first with ${topFig}; ${theText(bottom)} last with ${bottomFig}.` : `${int(k)} countries share first place with ${topFig}; ${theText(bottom)} last with ${bottomFig}.`);
export const rankingComputed = 'Ranks and the median are computed by World Survey from these figures.';
// { link, sourceLink, licence }: the World Bank line of its Sources list (markup).
export const rankingSourceWb = ({ link, sourceLink, licence }) => `${link}: ${sourceLink}, latest value per country ${licence}.`;
export const rankingGovernanceNote = 'The score runs from 0 to 100 and a higher score means better governance. It is an estimate with a margin of error, so small differences between countries carry little meaning.';
export const rankingPeakWhat = 'Highest point and elevation (statements P610 and P2044)';
// { tops, n, peak, fig }: the lead of the highest points; `peak` is the mountain's English label, escaped
// (see "A highest point" at the top).
export const rankingPeakLead = ({ tops, n, peak, fig }) => (tops.length === 1 ? `${namesA(tops, true)} has the highest point of the ${n} countries with data: ${peak}, at ${fig} (Wikidata).` : `${namesA(tops, true)} share the highest point of the ${n} countries with data: ${peak}, at ${fig} (Wikidata).`);
// { bottom, peak, fig }: the lowest of the highest points.
export const rankingPeakBottom = ({ bottom, peak, fig }) => `At the other end of the list is ${theA(bottom)}, where the highest point, ${peak}, reaches ${fig}.`;
// { over4000, under500 }: how many countries have a point above 4,000 m and how many nothing above 500 m.
export const rankingPeakCounts = ({ over4000, under500 }) => `${nCountries(over4000)} ${be(over4000, 'has', 'have')} a point above 4,000 m and ${under500} ${be(under500, 'has', 'have')} nothing higher than 500 m.`;
export const datasetWikidataPublisher = 'Wikidata contributors';
export const datasetPeakTitle = 'Wikidata: highest point (P610) and elevation above sea level (P2044)';

// ---------- The list of countries that drive on the left ----------

// { n }: its title.
export const leftTitle = ({ n }) => `Countries that drive on the left: all ${n} · World Survey`;
// { n, total, byRegion, top, tier }: its description; `top` is the most populous of them.
export const leftDesc = ({ n, total, byRegion, top, tier }) => tierOf(tier, [
  `The ${n} of the ${total} countries where traffic keeps to the left, by region: ${regionCounts(byRegion)}. The most populous is ${theText(top)}.`,
  `The ${n} of the ${total} countries where traffic keeps to the left: ${regionCounts(byRegion)}.`,
  `The ${n} of the ${total} countries where traffic keeps to the left, with capital, population and region.`,
]);
export const leftDeck = 'Every country where traffic keeps to the left side of the road';
export const leftCellLeft = 'Drive on the left';
export const leftCellRight = 'Drive on the right';
export const cellRegions = 'Regions';
// { n, total, byRegion }: the lead (HTML).
export const leftLead = ({ n, total, byRegion }) => `${n} of the ${total} countries drive on the left: ${inRegions(byRegion)}. The other ${total - n} drive on the right.`;
// { top, population, year, largest, area }: the most populous and the largest of them (HTML).
export const leftSecond = ({ top, population, year, largest, area }) => `The most populous of them is ${theA(top)}, with ${figPeople(population)} people in ${year} (World Bank); the largest by area is ${theA(largest)}, at ${figArea(area)}.`;
// { islands, n }: how many of them are island countries.
export const leftThird = ({ islands, n }) => `${islands} of the ${n} are island countries with no land border.`;
// { date }: where the side comes from; `date` is an ISO date.
export const leftSource = ({ date }) => `The side is as recorded in Wikidata on ${F.date(date)}; the source gives no year for it.`;
// { n }: the heading of its table.
export const leftSection = ({ n }) => `The ${n} countries that drive on the left`;
// { wc, wb }: its caption; `wc` names the dataset and its licence, `wb` is the World Bank licence.
export const leftCaption = ({ wc, wb }) => `Driving side: Wikidata (statement P1622), CC0 1.0, as retrieved; no year given. Capital and area: ${wc}. Population: World Bank, latest value (year beside each figure), ${wb}.`;
export const leftWhat = 'Driving side (statement P1622)';
export const leftWcWhat = 'Capitals and area';
// { byRegion, total, n }: the line under the list on /lists/.
export const leftBlurb = ({ byRegion, total, n }) => `${cap(inRegions(byRegion))}; the other ${total - n} countries drive on the right.`;
export const leftComputed = 'Counts are computed by World Survey from these statements.';

// ---------- Hubs: what the language, currency and organisation pages share ----------

export const colGdp = 'GDP';
export const hubRelatedLists = 'Related lists';
export const hubFind = 'Find these countries on the globe';
// { membership, rest }: two retrieval dates on an organisation page (ISO dates).
export const hubRetrievedTwo = ({ membership, rest }) => `Membership retrieved ${F.date(membership)}; the other figures retrieved ${F.date(rest)}.`;
export const hubComputed = 'Counts and totals are computed by World Survey from these figures.';
// { link, licence }: lines of a hub's Sources list (markup).
export const hubSourcePopulation = ({ link, licence }) => `Population: ${link}, latest value per country ${licence}.`;
// { link, licence }: the World Bank line of a currency page's Sources list (markup).
export const hubSourceGdpPopulation = ({ link, licence }) => `GDP in current US$ and population: ${link}, latest value per country ${licence}.`;
export const hubOrgWcWhat = 'Country names, capitals, regions and area';
export const hubMore_languages = 'More languages';
export const hubMore_currencies = 'More currencies';
export const hubMore_organisations = 'More organisations';
export const moreLabel = 'More';
// { names, limit }: the first countries of a list for a description: "Argentina, Bolivia, Chile and 18 more".
export const firstNames = ({ names, limit }) => (names.length <= limit + 1 ? and(names) : `${names.slice(0, limit).join(', ')} and ${names.length - limit} more`);
// { byRegion }: where a hub's countries are: "12 in Africa, 3 in Asia". Text; [{ place, n }], most first.
export const inRegionsText = ({ byRegion }) => inRegions(byRegion);
// { k, population, years, area }: the countries' populations added up, said plainly so it is not read as a
// count of speakers or users. `years` is "2025" or "2023–2025".
export const hubTogether = ({ k, population, years, area }) => `Together the ${k} countries have ${figPeople(population)} people on the latest World Bank figures (${yearsTo(years)}) and cover ${figArea(area)}.`;
// { top, population, year, largest, area }: the most populous and the largest member, which can be one and
// the same country (compare `iso3`): it is then named once (HTML).
export const hubBiggest = ({ top, population, year, largest, area }) => (top.iso3 && top.iso3 === largest.iso3
  ? `The most populous and the largest by area is ${theA(top)}, with ${figPeople(population)} people in ${year} (World Bank) and ${figArea(area)}.`
  : `The most populous is ${theA(top)}, with ${figPeople(population)} people in ${year} (World Bank); the largest by area is ${theA(largest)}, at ${figArea(area)}.`);

// ---------- Languages ----------
// `name` is the language in the page's language (data/names.json). On a page about one country, `c` is it and
// `place` where it is.

export const languagesTitle = 'Official languages of the world by country · World Survey';
export const languagesH1 = 'Languages';
// { total }: under the h1 of /languages/.
export const languagesDeck = ({ total }) => `The official languages of the ${total} countries, each with the countries that list it`;
// { n, total, top, tier }: its description; `top` is [{ name, k }], the languages most countries list.
export const languagesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} official languages of the ${total} countries, from world-countries: ${top.map(({ name, k }, i) => `${name} in ${k}${i ? '' : ' countries'}`).join(', ')}. One page each, with its countries.`]);
// { n }: the left of the title block of /languages/. Text.
export const languagesHead = ({ n }) => `Language index · ${n} sheets`;
// { n, total, href, top, topK, single, source }: the lead (HTML); `top` is listed by `topK` countries, the
// most, and `href` is its page; `single` languages are listed by one country only.
export const languagesLead = ({ n, total, href, top, topK, single, source }) => `${source} lists ${n} official languages across the ${total} countries of this atlas. <a href="${href}">${esc(top)}</a> is listed by the most countries, ${topK}; ${single} languages are listed by one country only.`;
export const languagesSecond = 'Each language opens a page with the countries that list it, their capitals, population and area. The list names official languages only and says nothing about how many people speak each one.';
export const languagesSection = 'All languages';
export const mostCountriesFirst = 'most countries first';
// { k }: beside a language or currency on its index: how many countries list it.
export const hubCountries = ({ k }) => nCountries(k);
// { name, k, c, tier }: the title of a language page.
export const languageTitle = ({ name, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${name}: official language of ${theText(c)} · World Survey` : `${name}: official language of ${k} countries · World Survey`,
  `${name}: an official language · World Survey`,
  `${name} language · World Survey`,
]);
// { name, k, total, c, first, population, year, tier }: its description; `first` names its first countries.
export const languageDesc = ({ name, k, total, c, first, population, year, tier }) => tierOf(tier, k === 1
  ? [
      `${name} is an official language of ${theText(c)}, as listed by world-countries.${c.capital ? ` Capital ${c.capital}` : ''}${population ? `${c.capital ? ',' : ''} population ${figPeople(population)} (${year})` : ''}${c.capital || population ? ',' : ''} with the country's other languages.`,
      `${name} is an official language of ${theText(c)}, as listed by world-countries, with the country's capital, population and other languages.`,
      `${name} is an official language of ${theText(c)}, as listed by world-countries.`,
    ]
  : [
      `${name} is an official language of ${k} of the ${total} countries, as listed by world-countries: ${first}. With capital, population and area of each.`,
      `${name} is an official language of ${k} of the ${total} countries, as listed by world-countries, with capital, population and area of each.`,
    ]);
// { k }: the left of its title block.
export const languageHead = ({ k }) => `Language · ${nCountries(k)}`;
// { k, c }: under its h1.
export const languageDeck = ({ k, c }) => (k === 1 ? `An official language of ${theText(c)}` : `An official language of ${k} countries`);
export const cellCountries = 'Countries';
// { name, k, total, byRegion, c, place, source }: the lead (HTML).
export const languageLead = ({ name, k, total, byRegion, c, place, source }) => (k === 1
  ? `${source} lists ${esc(name)} as an official language of one of the ${total} countries in this atlas: ${theA(c)}, in ${esc(wherePhrase(place))}.`
  : `${source} lists ${esc(name)} as an official language of ${k} of the ${total} countries in this atlas: ${inRegions(byRegion)}.`);
// { c, population, year, area, name }: the one country that lists it (HTML).
export const languageOne = ({ c, population, year, area, name }) => `${theA(c, true)} has ${figPeople(population)} people (${year}, World Bank) and covers ${figArea(area)}. That is the population of the country, not a count of ${esc(name)} speakers.`;
// { c, area }: the same when the World Bank has no population figure (HTML).
export const languageOneNoPop = ({ c, area }) => `${theA(c, true)} covers ${figArea(area)}. The World Bank publishes no population figure for it.`;
// { name }: after the countries' populations (HTML).
export const languageNotSpeakers = ({ name }) => `These are the populations of the countries, not a count of ${esc(name)} speakers.`;
// { k, links }: the country's other official languages; `links` are their names as links.
export const languageOthers = ({ k, links }) => `It lists ${k} other official ${be(k, 'language', 'languages')}: ${and(links)}.`;
export const languageLimit = 'The list follows world-countries, which names official languages only and says nothing about how many people speak each one.';
// { name, k }: the heading of its table and the name of its list in the markup.
export const languageSection = ({ name, k }) => (k === 1 ? `The country that lists ${name}` : `The ${k} countries that list ${name}`);
export const languageOtherCol = 'Other official languages';
// { wc, wb }: its table caption.
export const languageCaption = ({ wc, wb }) => `Official languages, capital and area: ${wc}; the source gives no year. Population: World Bank, latest value (year beside each figure), ${wb}.`;
// { name }: the heading over the languages that share a country with this one.
export const languageAlongside = ({ name }) => `Listed alongside ${name}`;
// { place }: the heading over more languages of a region.
export const languageMoreOf = ({ place }) => `More languages of ${theRegion(place)}`;
export const languageWcWhat = 'Official languages, country names, capitals, regions and area';

// ---------- Currencies ----------
// A currency is { name, en, code, symbol }: `name` in the page's language, `en` the English name.

// English writes "the euro" but "the Swiss franc".
const cur = (x) => (x.en === 'Euro' ? F.lower(x.name) : x.name);
export const currenciesTitle = 'Currencies of the world by country · World Survey';
export const currenciesH1 = 'Currencies';
// { total }: under the h1 of /currencies/. Text.
export const currenciesDeck = ({ total }) => `The currencies of the ${total} countries, each with the countries that list it`;
// { n, total, top, tier }: the description of /currencies/; `top` is [{ currency, k }], most countries first.
export const currenciesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} currencies of the ${total} countries, from world-countries: ${top.slice(0, 2).map(({ currency, k }, i) => `the ${cur(currency)} in ${k}${i ? '' : ' countries'}`).join(', ')}. One page each, with its countries.`]);
// { n }: the left of the title block of /currencies/. Text.
export const currenciesHead = ({ n }) => `Currency index · ${n} sheets`;
// { n, total, href, top, topK, single, source }: the lead (HTML); `top` is the currency most countries list.
export const currenciesLead = ({ n, total, href, top, topK, single, source }) => `${source} lists ${n} currencies across the ${total} countries of this atlas. The <a href="${href}">${esc(cur(top))}</a> is listed by the most countries, ${topK}; ${single} currencies are listed by one country only.`;
export const currenciesSecond = 'Each currency opens a page with the countries that list it, their capitals, GDP and population. Some countries list more than one currency, and the dataset can lag a change of currency.';
export const currenciesSection = 'All currencies';
// { currency }: a currency with its code, as a link label ("Euro (EUR)").
export const currencyLabel = ({ currency }) => `${currency.name} (${currency.code})`;
// { currency, k, c, tier }: the title of a currency page.
export const currencyTitle = ({ currency, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${currency.name} (${currency.code}): currency of ${theText(c)} · World Survey` : `${currency.name} (${currency.code}): used by ${k} countries · World Survey`,
  `${currency.name} (${currency.code}): countries that use it · World Survey`,
  `${currency.name} (${currency.code}) · World Survey`,
  `${currency.name} · World Survey`,
]);
// { currency, k, total, c, first, tier }: its description.
export const currencyDesc = ({ currency, k, total, c, first, tier }) => tierOf(tier, k === 1
  ? [
      `The ${cur(currency)} (${currency.code}) is a currency of ${theText(c)}, as listed by world-countries.${c.capital ? ` Capital ${c.capital};` : ''} with GDP, population and the country's other currencies.`,
      `The ${cur(currency)} (${currency.code}) is a currency of ${theText(c)}, as listed by world-countries, with GDP and population.`,
    ]
  : [
      `The ${cur(currency)} (${currency.code}) is a currency of ${k} of the ${total} countries, as listed by world-countries: ${first}. With GDP and population of each.`,
      `The ${cur(currency)} (${currency.code}) is a currency of ${k} of the ${total} countries, as listed by world-countries, with GDP and population of each.`,
    ]);
// { k }: the left of a currency page's title block. Text.
export const currencyHead = ({ k }) => `Currency · ${nCountries(k)}`;
// { currency, k, c }: under its h1.
export const currencyDeck = ({ currency, k, c }) => `${currency.code}${currency.symbol ? ` · ${currency.symbol}` : ''} · ${k === 1 ? `a currency of ${theText(c)}` : `a currency of ${k} countries`}`;
export const cellIsoCode = 'ISO code';
export const cellLargestEconomy = 'Largest economy';
// { currency, k, total, byRegion, c, place, source }: the lead (HTML).
export const currencyLead = ({ currency, k, total, byRegion, c, place, source }) => (k === 1
  ? `${source} lists the ${esc(cur(currency))} (${esc(currency.code)}) as a currency of one of the ${total} countries in this atlas: ${theA(c)}, in ${esc(wherePhrase(place))}.`
  : `${source} lists the ${esc(cur(currency))} (${esc(currency.code)}) as a currency of ${k} of the ${total} countries in this atlas: ${inRegions(byRegion)}.`);
// { top, gdp, year, populous, population, populationYear }: the largest economy and the most populous, which
// can be one and the same country (compare `iso3`): it is then named once (HTML).
export const currencyEconomy = ({ top, gdp, year, populous, population, populationYear }) => (top.iso3 && top.iso3 === populous.iso3
  ? `The largest economy and the most populous among them is ${theA(top)}, with a GDP of ${figUsd(gdp)} in ${year} (World Bank, current US$) and ${figPeople(population)} people in ${populationYear}.`
  : `The largest economy among them is ${theA(top)}, with a GDP of ${figUsd(gdp)} in ${year} (World Bank, current US$); the most populous is ${theA(populous)}, with ${figPeople(population)} people in ${populationYear}.`);
// { c, gdp, year, population, populationYear }: the one country that lists it (HTML).
export const currencyOne = ({ c, gdp, year, population, populationYear }) => `${theA(c, true)} had a GDP of ${figUsd(gdp)} in ${year} (World Bank, current US$) and ${figPeople(population)} people in ${populationYear}.`;
// { c, population, populationYear }: the same without a GDP figure; `population` may be missing too (HTML).
export const currencyOneNoGdp = ({ c, population, populationYear }) => (population ? `${theA(c, true)} had ${figPeople(population)} people in ${populationYear} (World Bank). The World Bank publishes no GDP figure for it.` : `The World Bank publishes no GDP or population figure for ${theA(c)}.`);
// { k, links }: the country's other currencies; `links` are their labels as links.
export const currencyOthers = ({ k, links }) => `It lists ${k} other ${be(k, 'currency', 'currencies')}: ${and(links)}.`;
export const currencyLimit = 'The list follows world-countries 5.1.0. Some countries list more than one currency, and the dataset can lag a change of currency.';
// { currency, k }: the heading of its table.
export const currencySection = ({ currency, k }) => (k === 1 ? `The country that lists the ${cur(currency)}` : `The ${k} countries that list the ${cur(currency)}`);
export const currencyOtherCol = 'Other currencies listed';
// { wc, wb }: the caption of its table; `wc` names the dataset and its licence, `wb` is the World Bank licence.
export const currencyCaption = ({ wc, wb }) => `Currencies and capitals: ${wc}; the source gives no year. GDP in current US$ and population: World Bank, latest value (year beside each figure), ${wb}.`;
// { currency }: the heading over the currencies that share a country with this one. Text.
export const currencyAlongside = ({ currency }) => `Listed alongside the ${cur(currency)}`;
// { place }: the heading over more currencies of a region. Text.
export const currencyMoreOf = ({ place }) => `More currencies of ${theRegion(place)}`;
export const currencyWcWhat = 'Currencies with their codes and symbols, country names, capitals and regions';

// ---------- International organisations ----------
// orgName_: as printed in links and headings. orgFull_: the formal name where the short one is an abbreviation.
// orgAlso_: who else the organisation counts that is not among the 195 countries, written from the
// organisation's own member list on the date in tools/facts/registry.mjs (EXPECT_AS_OF). Review when
// membership changes.
export const orgName_un = 'United Nations';
export const orgAlso_un = 'The two other countries in this atlas, Vatican City and Palestine, are observer states at the United Nations, not members.';
export const orgName_eu = 'European Union';
export const orgName_nato = 'NATO';
export const orgFull_nato = 'North Atlantic Treaty Organization';
export const orgName_au = 'African Union';
export const orgAlso_au = 'The African Union counts 55 member states. The 55th, the Sahrawi Arab Democratic Republic, is not one of the 195 countries in this atlas.';
export const orgName_oecd = 'OECD';
export const orgFull_oecd = 'Organisation for Economic Co-operation and Development';
export const orgName_g20 = 'G20';
export const orgFull_g20 = 'Group of Twenty';
export const orgAlso_g20 = 'The European Union and the African Union are members of the G20 as well. They are not countries, so they are not in this list.';
export const orgName_g7 = 'G7';
export const orgFull_g7 = 'Group of Seven';
export const orgName_arabLeague = 'Arab League';
export const orgFull_arabLeague = 'League of Arab States';
export const orgName_efta = 'EFTA';
export const orgFull_efta = 'European Free Trade Association';
export const orgName_osce = 'OSCE';
export const orgFull_osce = 'Organization for Security and Co-operation in Europe';
export const orgAlso_osce = 'The OSCE calls its members participating States. The Holy See is one of them and is shown here as Vatican City.';
export const orgName_nordicCouncil = 'Nordic Council';
export const orgAlso_nordicCouncil = 'The Faroe Islands, Greenland and Åland also send members to the Nordic Council, within the delegations of Denmark and Finland.';
export const orgName_ecowas = 'ECOWAS';
export const orgFull_ecowas = 'Economic Community of West African States';
export const orgName_apec = 'APEC';
export const orgFull_apec = 'Asia-Pacific Economic Cooperation';
export const orgAlso_apec = 'APEC has 21 member economies. Hong Kong and Chinese Taipei are the two that are not among the 195 countries in this atlas.';
export const orgName_caricom = 'CARICOM';
export const orgFull_caricom = 'Caribbean Community';
export const orgAlso_caricom = 'CARICOM has 15 full members. The 15th, Montserrat, is a British overseas territory and not one of the 195 countries in this atlas.';
// Not published while Wikidata fails their membership check; named here so they need no code change later.
export const orgName_asean = 'ASEAN';
export const orgFull_asean = 'Association of Southeast Asian Nations';
export const orgName_commonwealth = 'Commonwealth of Nations';
export const orgName_councilOfEurope = 'Council of Europe';
export const orgName_opec = 'OPEC';
export const orgFull_opec = 'Organization of the Petroleum Exporting Countries';
export const orgName_gcc = 'Gulf Cooperation Council';
export const orgName_sco = 'Shanghai Cooperation Organisation';
export const orgName_pif = 'Pacific Islands Forum';

export const organisationsTitle = 'International organisations and their members · World Survey';
export const organisationsH1 = 'International organisations';
// { n }: under the h1 of /organisations/.
export const organisationsDeck = ({ n }) => `${n} organisations and the countries that belong to each`;
// { n, names, tier }: its description; `names` are the organisations with the most members (tier 0 five, tier 1 three).
export const organisationsDesc = ({ n, names, tier }) => tierOf(tier, [5, 3].map((k) => `Member countries of ${n} international organisations: ${and(names.slice(0, k))}. Each list matches the organisation's own count.`));
// { n }: the left of the title block of /organisations/. Text.
export const organisationsHead = ({ n }) => `Organisation index · ${n} sheets`;
// { n, total, date }: the lead; `date` is the ISO date the lists were read. Text.
export const organisationsLead = ({ n, total, date }) => `This atlas tracks the membership of ${n} international organisations among its ${total} countries. The lists are as recorded in Wikidata on ${F.date(date)}, and each is published only when its count matches the organisation's own member list.`;
export const organisationsSecond = 'Each organisation opens a page with its member countries, their capitals, population and area. Organisations whose record in Wikidata does not match their own list are left out until it does.';
export const organisationsSection = 'All organisations';
export const mostMembersFirst = 'most members first';
// { k }: beside an organisation on the index.
export const organisationMembers = ({ k }) => `${k} ${be(k, 'member', 'members')}`;
// { full, regions }: under an organisation on the index: its formal name, when it has one, and where its members are.
export const organisationSub = ({ full, regions }) => (full ? `${full}: ${regions}` : regions);
// { name, k, tier }: the title of an organisation page.
export const organisationTitle = ({ name, k, tier }) => tierOf(tier, [`${name}: the ${k} member countries · World Survey`, `${name}: member countries · World Survey`, `${name} · World Survey`]);
// { name, full, k, total, byRegion, first, tier }: its description.
export const organisationDesc = ({ name, full, k, total, byRegion, first, tier }) => tierOf(tier, [
  `The ${k} member countries of ${full ? `${name}, the ${full}` : `the ${name}`}: ${first}. With capital, population and area of each.`,
  `The ${k} member countries of ${full ? `${name}, the ${full}` : `the ${name}`}, among the ${total} countries: ${regionCounts(byRegion)}.`,
  `The ${k} member countries of ${name}, with capital, population and area of each.`,
]);
// { k }: the left of an organisation page's title block. Text.
export const organisationHead = ({ k }) => `Organisation · ${k} member countries`;
// { full, k, date }: under its h1.
export const organisationDeck = ({ full, k, date }) => `${full ? `${full} · ` : ''}${k} member countries, as recorded in Wikidata on ${F.date(date)}`;
export const cellMemberCountries = 'Member countries';
// { name, full, k, total, byRegion }: the lead. Text.
export const organisationLead = ({ name, full, k, total, byRegion }) => `${full ? `${name}, the ${full},` : `The ${name}`} has ${k} member countries among the ${total} in this atlas: ${inRegions(byRegion)}.`;
// { date }: after the lead. Text.
export const organisationSource = ({ date }) => `Membership is as recorded in Wikidata on ${F.date(date)}; the count matches the organisation's own list of members.`;
// { name, k }: the heading of its table.
export const organisationSection = ({ name, k }) => `The ${k} member countries of ${name}`;
// { wc, wb }: the caption of its table.
export const organisationCaption = ({ wc, wb }) => `Membership: Wikidata (statement P463), CC0 1.0, as retrieved; no year given. Capital and area: ${wc}. Population: World Bank, latest value (year beside each figure), ${wb}.`;
// { name }: the heading over the organisations that share members with this one.
export const organisationShares = ({ name }) => `Organisations that share members with ${name}`;
export const organisationSharesNone = 'Other organisations';
// { k }: beside one of them.
export const organisationShared = ({ k }) => `${k} shared`;
// { qid }: what the Wikidata line of its Sources list covers.
export const organisationWhat = ({ qid }) => `Membership (statement P463 on item ${qid})`;
export const organisationWhatAll = 'Membership (statement P463)';

// ---------- Comparisons of two neighbours ----------
// `a` and `b` are the two countries. A comparison of one figure is { hi, lo, hv, lv, yh, yl, r, d }: the
// country with the larger figure and the other one, the two values and their years, the ratio hv / lv and the
// difference hv - lv. `scope` says what the two share: 'subregion', 'region' or null (then placeA and placeB
// differ). Sentences are HTML unless marked text.

// A ratio reads as "times" from double upward and as a percentage below that; under 0.05% it is a tie.
const ratioKind = (r) => (r >= 1.995 ? 'times' : (r - 1) * 100 >= 0.05 ? 'pct' : 'equal');
// "A against B in 2025", or "A in 2025 against B in 2023" when the two years differ.
const against = (vs, fmt) => (vs.yh === vs.yl ? `${fmt(vs.hv)} against ${fmt(vs.lv)}${vs.yh ? ` in ${vs.yh}` : ''}` : `${fmt(vs.hv)} in ${vs.yh} against ${fmt(vs.lv)} in ${vs.yl}`);
const shared = (scope, placeA) => (scope === 'subregion' ? wherePhrase(placeA) : theRegion(placeA));

// { a, b, tier }: the page title. Text.
export const compareTitle = ({ a, b, tier }) => tierOf(tier, [': size, population and economy · World Survey', ': size and population · World Survey', ' compared · World Survey', ' · World Survey', ''].map((t) => `${a.name} vs ${b.name}${t}`));
// { a, b, popA, popB, areaA, areaB, km, full, tier }: the description. `full` when the World Bank has the
// figures of both; `km` is the distance between the capitals. Text.
export function compareDesc({ a, b, popA, popB, areaA, areaB, km, full, tier }) {
  const who = `${a.name} (${popA != null ? `${figPeople(popA)} people, ` : ''}${figArea(areaA)}) and ${b.name} (${popB != null ? `${figPeople(popB)} people, ` : ''}${figArea(areaB)})`;
  return tierOf(tier, [
    ...(full ? [
      `${who} compared: GDP, density, life expectancy, capitals ${int(km)} km apart and shared neighbours.`,
      `${who} compared: GDP, density, life expectancy and capitals ${int(km)} km apart.`,
    ] : [
      `${who} compared: area, capitals ${int(km)} km apart, languages, currency and the figures the World Bank publishes.`,
      `${who} compared: area, capitals ${int(km)} km apart, languages and currency.`,
    ]),
    `${who} compared side by side, with years and sources.`,
    `${a.name} (${figArea(areaA)}) and ${b.name} (${figArea(areaB)}) compared: population, GDP and capitals ${int(km)} km apart.`,
    `${a.name} and ${b.name} compared: ${figArea(areaA)} against ${figArea(areaB)}, capitals ${int(km)} km apart.`,
  ]);
}
export const compareHead = 'Comparison · land neighbours';
// { a, b }: the h1.
export const compareH1 = ({ a, b }) => `${theHtml(a, true)} <i>and</i> ${theHtml(b)} <i>compared</i>`;
// { scope, placeA, placeB }: under the h1.
export const compareDeck = ({ scope, placeA, placeB }) => `${scope ? `Two neighbours in ${esc(shared(scope, placeA))}` : `Neighbours across ${esc(theRegion(placeA))} and ${esc(theRegion(placeB))}`}: people, land, economy and capitals side by side`;
// { c }: under a flag in the title block.
export const compareCapital = ({ c }) => `Capital: ${c.capitalHtml}`;
// { a, b, ringed, shared, centre }: the caption of the map; `ringed` are the countries too small to hatch,
// `shared` says some country borders both, `centre` is printed.
export const compareMapCaption = ({ a, b, ringed, shared: any, centre }) => `${theHtml(a, true)} and ${theHtml(b)} hatched in opposite directions${ringed.length ? `, ${and(ringed.map((c) => theHtml(c)))} ringed` : ''}; ${a.capitalHtml} and ${b.capitalHtml} marked with triangles and joined by a dashed line${any ? '; countries that border both are shaded' : ''}. Orthographic projection centred on <b>${centre}</b>; the scale bar is true at that point.`;
// { a, b, source }: world-countries lists a border the map cannot show.
export const compareNoteUndrawn = ({ a, b, source }) => `The ${source} data lists a land border between ${theHtml(a)} and ${theHtml(b)}; the 1:50m outlines drawn on this map do not show one.`;
// { c }: the border is on a part of `c` away from its main landmass.
export const compareNoteOutlying = ({ c }) => `The border lies on a part of ${theHtml(c)} away from its main landmass.`;
// { a, b, scope, placeA, placeB, km, seed }: the first sentence: the border and the two capitals.
export const compareBorder = ({ a, b, scope, placeA, placeB, km, seed }) => (scope
  ? vary(seed, [
      `${theA(a, true)} and ${theA(b)} share a land border in ${esc(shared(scope, placeA))}, and their capitals, ${a.capitalHtml} and ${b.capitalHtml}, are ${int(km)} km apart in a straight line.`,
      `${theA(a, true)} and ${theA(b)} are neighbours in ${esc(shared(scope, placeA))}; ${a.capitalHtml} and ${b.capitalHtml}, the two capitals, lie ${int(km)} km apart in a straight line.`,
      `In ${esc(shared(scope, placeA))}, ${theA(a)} and ${theA(b)} share a land border, with ${int(km)} km in a straight line between their capitals, ${a.capitalHtml} and ${b.capitalHtml}.`,
    ])
  : `${theA(a, true)}, in ${esc(theRegion(placeA))}, and ${theA(b)}, in ${esc(theRegion(placeB))}, share a land border; their capitals, ${a.capitalHtml} and ${b.capitalHtml}, are ${int(km)} km apart in a straight line.`);
const areaFig = (area, source) => `${figArea(area.hv)} against ${figArea(area.lv)}, ${source}`;
const covers = (area) => `${theHtml(area.hi, true)} covers ${ratioKind(area.r) === 'times' ? `${figTimes(area.r)} the area of ${theHtml(area.lo)}` : `${figMore(area.r)} more area than ${theHtml(area.lo)}`}`;
// { area, gone, noFigures, source }: size, when the populations cannot be compared. `gone` are the countries
// without a current population figure; `noFigures` when they have no GDP figure either.
export const compareSizeOnly = ({ area, gone, noFigures, source }) => `${covers(area)} (${areaFig(area, source)}). The World Bank publishes no population ${noFigures ? 'or GDP figures' : 'figure'} for ${and(gone.map((c) => theHtml(c)))}, so the two cannot be compared on people${noFigures ? ', density or economy' : ' or density'}.`;
// { area, pop, source, seed }: one country is larger on both counts.
export function compareLargerBoth({ area, pop, source, seed }) {
  const kA = ratioKind(area.r), kP = ratioKind(pop.r);
  const aPart = kA === 'times' ? `${figTimes(area.r)} the area` : kA === 'pct' ? `${figMore(area.r)} more area` : 'the same area';
  const pPart = kP === 'times' ? `${figTimes(pop.r)} the population` : kP === 'pct' ? `${figMore(pop.r)} more people` : 'the same population';
  const popFig = `${against(pop, figPeople)}, World Bank`;
  return vary(seed, [
    `${theHtml(area.hi, true)} is the larger of the two on both counts, with ${aPart} (${areaFig(area, source)}) and ${pPart} (${popFig}).`,
    `${theHtml(area.hi, true)} is both bigger and more populous: ${aPart} (${areaFig(area, source)}) and ${pPart} (${popFig}).`,
  ]);
}
// { area, pop, source }: one is larger, the other has more people.
export const compareLargerSplit = ({ area, pop, source }) => `${covers(area)} (${areaFig(area, source)}), but ${theHtml(pop.hi)} has ${ratioKind(pop.r) === 'times' ? `${figTimes(pop.r)} as many people` : `${figMore(pop.r)} more people`}: ${against(pop, figPeople)} (World Bank).`;
// { vs }: GDP per capita compared.
export function compareGdpPerCapita({ vs }) {
  const k = ratioKind(vs.r), fig = `${against(vs, figUsd)} (World Bank, current US$)`;
  return k === 'times' ? `GDP per capita in ${theHtml(vs.hi)} is ${figTimes(vs.r)} that of ${theHtml(vs.lo)}: ${fig}.`
    : k === 'pct' ? `GDP per capita is ${figMore(vs.r)} higher in ${theHtml(vs.hi)}: ${fig}.`
      : `GDP per capita is the same in both: ${fig}.`;
}
// { vs }: GDP compared.
export function compareGdp({ vs }) {
  const fig = `a GDP of ${against(vs, figUsd)} (World Bank, current US$)`;
  return ratioKind(vs.r) === 'times' ? `The economy of ${theHtml(vs.hi)} is ${figTimes(vs.r)} the size of that of ${theHtml(vs.lo)}: ${fig}.`
    : `${theHtml(vs.hi, true)} has the larger economy by ${figMore(vs.r)}: ${fig}.`;
}
// { c }: no GDP figure for one of them.
export const compareNoGdp = ({ c }) => `The World Bank publishes no GDP figure for ${theHtml(c)}.`;
// { c, year }: its GDP figure is too old.
export const compareOldGdp = ({ c, year }) => `The latest World Bank GDP figure for ${theHtml(c)} is from ${year}, too old to compare here.`;
// { vs }: life expectancy compared.
export const compareLife = ({ vs }) => `Life expectancy at birth is ${fixed(vs.d, 1)} years longer in ${theHtml(vs.hi)}: ${against(vs, (x) => `${fixed(x, 1)} years`)} (World Bank).`;
// { vs }: density compared.
export const compareDensity = ({ vs }) => `${theHtml(vs.hi, true)} is ${ratioKind(vs.r) === 'times' ? `${figTimes(vs.r)} as densely populated` : `${figMore(vs.r)} more densely populated`}, with ${dens(vs.hv)} people per km² against ${dens(vs.lv)}.`;
export const compareOnlyEachOther = 'Each is the only land neighbour of the other.';
// { single, other, n }: `other` is the only land neighbour of `single` and borders `n` countries itself.
export const compareOnlyNeighbour = ({ single, other, n }) => `${theHtml(other, true)} is the only land neighbour of ${theHtml(single)}; ${theHtml(other)} itself borders ${count(n)} countries.`;
const outside = (others) => `${and(others.map((c) => c.html))}, which ${be(others.length, 'is', 'are')} not among the 195 countries of this atlas`;
// { shared, others }: the countries that border both; `others` are shared neighbouring areas outside the 195.
export const compareShared = ({ shared: list, others }) => `Both also border ${and(list.map((c) => theA(c)))}${others.length ? `, and ${outside(others)}` : ''}.`;
// { a, b, na, nb, others }: no country borders both; `na` and `nb` are their other neighbours.
export const compareNoShared = ({ a, b, na, nb, others }) => (others.length
  ? `Both also border ${outside(others)}; among the 195 they have no other neighbour in common.`
  : `They have no other neighbour in common: ${theHtml(a)} also borders ${count(na)} other ${be(na, 'country', 'countries')} and ${theHtml(b)} ${count(nb)}.`);
export const compareGlance = 'At a glance';
// { c }: the button that opens a country in the atlas, with its article. HTML.
export const findTheOnGlobe = ({ c }) => `Find ${theHtml(c)} on the globe`;
export const glanceCapitalsApart = 'Capitals apart';
export const glanceShared = 'Shared neighbours';
export const glanceLargerArea = 'Larger area';
export const glanceMorePeople = 'More people';
export const glanceLargerEconomy = 'Larger economy';
export const glanceLongerLife = 'Longer life expectancy';
export const compareEqual = 'Equal';
export const compareAboutEqual = 'About equal';
export const compareNotCompared = 'not compared';
export const compareSideBySide = 'Side by side';
export const compareSideBySideSub = 'larger figure in bold';
// { minYear, source }: the caption of the table.
export const compareTableCaption = ({ minYear, source }) => `World Bank figures are the latest for each country, with the year beside each one; a figure older than ${minYear} is shown but not compared. Area, land neighbours, capitals, languages and currencies: ${source}, which gives no year. Density is population divided by area.`;
export const colDifference = 'Difference';
export const compareSrcDensity = 'population ÷ area';
export const compareSrcWbUsd = 'World Bank, current US$';
const TIMES = { population: 'as many people', area: 'the area', density: 'as dense', gdp: 'as large', gdpPerCapita: 'as high' };
const MORE = { population: 'more people', area: 'larger', density: 'denser', gdp: 'larger', gdpPerCapita: 'higher' };
// { key, vs }: by how much the larger figure leads, in the Difference column; `key` is the measure's id.
// Life expectancy and neighbours are given as a difference, the others as a ratio.
export function compareBy({ key, vs }) {
  if (key === 'lifeExpectancy') return `${fixed(vs.d, 1)} years longer`;
  if (key === 'neighbours') return `${vs.d} more`;
  return ratioKind(vs.r) === 'times' ? `${figTimes(vs.r)} ${TIMES[key]}` : `${figMore(vs.r)} ${MORE[key]}`;
}
// { countries }: one or both have no figure.
export const compareNoFigureFor = ({ countries }) => `no figure for ${and(countries.map((c) => theHtml(c)))}`;
// { items }: a figure is too old to compare; each item is { c, year }.
export const compareTooOld = ({ items }) => `not compared: the figure for ${and(items.map(({ c, year }) => `${theHtml(c)} is from ${year}`))}`;
// { a, b }: the two figures are from different years (`a` and `b` are the years).
export const compareYearsDiffer = ({ a, b }) => `years differ: ${a} and ${b}`;
export const compareApart = 'apart, in a straight line';
export const compareInCommon = 'In common';
export const compareNoneInCommon = 'none in common';
// { n }: beside "Shared neighbours".
export const compareSharedSub = ({ n }) => `${n} ${be(n, 'country borders', 'countries border')} both`;
// { hrefA, a, hrefB, b }: beside a shared neighbour, links to its comparison with each of the two.
export const compareWith = ({ hrefA, a, hrefB, b }) => `compare with <a href="${hrefA}">${a.html}</a> or <a href="${hrefB}">${b.html}</a>`;
export const compareMore = 'More comparisons';
// { n }: the link to the index beside that heading.
export const compareAllPairs = ({ n }) => `all ${n} pairs`;
// { c }: a country has no other neighbour to compare with.
export const compareNoOther = ({ c }) => `${theHtml(c, true)} has no other land neighbour`;
// { c, n }: the heading over its other comparisons.
export const compareOthers = ({ c, n }) => `${theHtml(c, true)} compared with its other ${be(n, 'neighbour', 'neighbours')}`;
// { c }: the button to a country page. Text.
export const compareFullPage = ({ c }) => `${c.name}: full country page`;
// { link }, { wikidata }, { link, licence, minYear }: lines of the Sources list (markup).
export const compareSrcMap = ({ link }) => `Boundaries and map: ${link} 1:50m Admin 0 Countries via world-atlas <span>(public domain; packaging ISC)</span>.`;
export const compareWcWhat = 'Names, area, land borders, languages, currencies and capitals';
// { wikidata }: where the capitals' positions come from; `wikidata` when one is from Wikidata (markup).
export const compareSrcPositions = ({ wikidata }) => `Capital positions: Natural Earth 1:10m populated places <span>(public domain)</span>${wikidata ? '; Wikidata <span>(CC0 1.0)</span>' : ''}.`;
// { link, licence, minYear }: the World Bank line of a comparison's Sources list (markup).
export const compareSrcWb = ({ link, licence, minYear }) => `Population, GDP, GDP per capita and life expectancy: ${link}, latest value per country, with the year beside each figure ${licence}. Figures older than ${minYear} are shown but not compared.`;
export const compareComputed = 'Density, differences, the distance between the capitals (great circle) and the shared neighbours are computed by World Survey from these sources.';

// /compare/
// { n }: its title.
export const compareIndexTitle = ({ n }) => `Compare countries: ${n} pairs of neighbours · World Survey`;
// { n, tier }: the description of /compare/. Text.
export const compareIndexDesc = ({ n, tier }) => tierOf(tier, [`Side-by-side comparisons of all ${n} pairs of countries that share a land border: population, area, GDP, life expectancy and the distance between capitals.`]);
export const compareIndexItemList = 'Comparisons of neighbouring countries';
// { a, b }: the name of one comparison in the markup. Text.
export const comparePairName = ({ a, b }) => `${a.name} and ${b.name} compared`;
// { n }: the left of the title block of /compare/. Text.
export const compareIndexHead = ({ n }) => `Comparison index · ${n} pairs`;
export const compareIndexH1 = 'Compare neighbouring countries';
export const compareIndexDeck = 'Two countries that share a border, side by side: people, land, economy and capitals';
export const cellPairs = 'Pairs';
export const cellWithNeighbour = 'Countries with a land neighbour';
export const cellClosestCapitals = 'Closest capitals';
export const cellFarthestCapitals = 'Farthest capitals';
// figKmNear(km): the distance between the two closest capitals, whole.
export const figKmNear = (km) => `${km < 10 ? fixed(km, 0) : int(km)} km`;
// { pairs, countries }: the first paragraph.
export const compareIndexP1 = ({ pairs, countries }) => `Every pair of countries that share a land border has its own comparison: ${pairs} pairs among the ${countries} countries with at least one land neighbour. Each page sets the two side by side on population, area, density, GDP, GDP per capita and life expectancy, with the year and source of every figure, a map of both and the distance between their capitals.`;
// { lopsided, pop, even, evenRatio, wide, wideRatio }: the extremes. `lopsided`, `even` and `wide` are pairs
// as { a, b, href }; `pop` is the population comparison of the first.
export function compareIndexP2({ lopsided, pop, even, evenRatio, wide, wideRatio }) {
  const pair = (p) => `<a href="${p.href}">${p.a.html} and ${p.b.html}</a>`;
  return `The most lopsided pair by population is ${pair(lopsided)}: ${theHtml(pop.hi)} has ${figTimes(pop.r)} as many people (${against(pop, figPeople)}, World Bank). The closest match is ${pair(even)}, ${ratioKind(evenRatio) === 'equal' ? 'level' : `${figMore(evenRatio)} apart`}. By area the widest gap is ${pair(wide)}, at ${figTimes(wideRatio)}.`;
}
// { near, nearKm, far, farKm }: the closest and the farthest capitals; `near` and `far` are pairs.
export function compareIndexP3({ near, nearKm, far, farKm }) {
  const pair = (p) => `<a href="${p.href}">${p.a.html} and ${p.b.html}</a>`;
  return `The two capitals closest together are ${near.a.capitalHtml} and ${near.b.capitalHtml} (${pair(near)}), ${nearKm < 10 ? fixed(nearKm, 0) : int(nearKm)} km apart; the farthest apart are ${far.a.capitalHtml} and ${far.b.capitalHtml} (${pair(far)}), at ${int(farKm)} km in a straight line.`;
}
export const compareIndexSection = 'All comparisons';
export const compareIndexOrder = 'by country, A–Z';
export const compareVs = 'vs';
export const compareIndexWcWhat = 'Land borders, names and area';
// { link, licence }: the World Bank line of its Sources list (markup).
export const compareIndexSrcWb = ({ link, licence }) => `Population, GDP, GDP per capita and life expectancy: ${link}, latest value per country ${licence}.`;
export const compareIndexComputed = 'Ratios and distances are computed by World Survey from these sources.';

// ---------- The pre-rendered shells of the game: links, lists and markup around the route's own text ----------
// A route's title, description, h1 and intro come from the game catalog (src/i18n/<code>.js, route.*). What
// is here is what the search layer adds: the list a page covers, the links under it, the lesson and atlas
// shells, and the names in the structured data. All text unless marked HTML.

// What the share image of the site shows (og:image:alt).
export const shellShareAlt = 'World Survey: a shaded relief globe of Europe and Africa beside the sheet index of game modes';
// { title }: a route's title without the site name, for the structured data.
export const shellPlainTitle = ({ title }) => title.replace(/ · World Survey$/, '');
// The labels of the link lists under a shell (aria-label of the nav).
export const shellGames = 'Games';
export const shellMoreGames = 'More games';
export const shellMeasures = 'Measures';
export const shellOtherMeasures = 'Other measures';
export const shellCourseByRegion = 'The course by region';
export const shellMoreCourse = 'More of the course';
export const shellLearn = 'Learn';
export const shellPlay = 'Play';
export const shellExplore = 'Explore';
export const shellMoreLessons = 'More lessons';
const CHOOSER = { flags: 'flag games', capitals: 'capital games', higherlower: 'Higher or lower games' };
// { which }: the games of a chooser page ('flags', 'capitals' or 'higherlower'): as a label, as "More …" and
// as the link back to the chooser.
export const shellChooserGames = ({ which }) => cap(CHOOSER[which]);
// { which }: the label of the links under one game of a chooser ("More flag games"). Text.
export const shellChooserMore = ({ which }) => `More ${CHOOSER[which]}`;
// { which }: the link back to the chooser ("All flag games"). Text.
export const shellChooserAll = ({ which }) => `All ${CHOOSER[which]}`;
// Links that appear under several shells.
export const shellAllCountries = 'All 195 countries';
export const shellListsAndRankings = 'Lists and rankings';
export const shellCompareNeighbours = 'Compare neighbouring countries';
export const shellSiteMap = 'Site map: every page';
export const shellAllGames = 'All games';
export const shellPlayWorldSurvey = 'Play World Survey';
export const homeLanguages = 'Languages by country';
export const homeCurrencies = 'Currencies by country';
export const homeOrganisations = 'International organisations';
// { place }: under a region quiz.
export const shellMoreOn = ({ place }) => `More on ${theRegion(place)}`;
// { place }: the link to a region's country pages.
export const shellRegionFacts = ({ place }) => `Countries of ${theRegion(place)}: map and facts`;
// { h1 }: the link from a region quiz back to the quiz of the whole world; `h1` is that page's heading.
export const shellAllWorld = ({ h1 }) => `${h1}: all 195 countries`;
// { total }: the link to the whole course.
export const shellWholeCourse = ({ total }) => `Field course: all ${total} lessons`;
// { n }: the heading over the home page's list of country pages.
export const shellAllCountriesAZ = ({ n }) => `All ${n} countries, A to Z`;
// { n, place }: the headings over what a region quiz covers.
export const shellCapitalsOf = ({ n, place }) => `The ${n} capitals of ${theRegion(place)}`;
// { n, place }: the heading over a region's flags in the flag quiz shell. Text.
export const shellFlagsOf = ({ n, place }) => `The ${n} flags of ${theRegion(place)}`;
// { n, place }: the heading over a region's countries in the map and name quiz shells. Text.
export const shellCountriesOf = ({ n, place }) => `The ${n} countries of ${theRegion(place)}`;
// { lessons, countries }: after a region's name in the course outline (": 6 lessons, 45 countries").
export const shellCourseRegion = ({ lessons, countries }) => `: ${lessons} lessons, ${countries} countries`;
// { n }: the heading over a region's lessons.
export const shellLessons = ({ n }) => `${n} lessons`;
// { mode }: what a quiz is about, for the structured data; `mode` is the game mode's id.
export function quizAbout({ mode }) {
  if (['find', 'name'].includes(mode)) return 'Countries of the world';
  if (['capitals', 'capitalquiz'].includes(mode)) return 'Capital cities';
  if (['flagquiz', 'lookalikes', 'flagblitz', 'flags', 'flagmatch'].includes(mode)) return 'Flags of the world';
  if (mode === 'higherlower') return 'Country statistics';
  return 'World geography';
}
export const courseAbout = 'Countries of the world';
// { lessons, countries, place }: one region's part of the course, in the structured data.
export const courseSectionDesc = ({ lessons, countries, place }) => `${lessons} lessons on the ${countries} countries of ${theRegion(place)}.`;
// The game as the structured data of the home page describes it: genres (comma-separated) and platform.
export const gameGenres = 'Educational, Quiz, Geography';
export const gamePlatform = 'Web browser';
export const gameOs = 'Any';

// A lesson's shell. `lesson` is its name; `countries` are the countries it teaches.
// { lesson, n, tier }: its title.
export const lessonTitle = ({ lesson, n, tier }) => tierOf(tier, [`${lesson}: learn ${n} countries · World Survey`, `${lesson}: ${n} countries · World Survey`]);
// { number, total, countries, tier }: its description; the last tier is the lead alone.
export function lessonDesc({ number, total, countries, tier }) {
  const lead = `Lesson ${number} of ${total}: ${and(countries.map((c) => c.name))}.`;
  return tierOf(tier, [
    ' Learn where each country is, its flag and its capital on a 3D globe, then find and name them.',
    ' Learn where each one is, its flag and its capital on a 3D globe.',
    ' Learn them on a 3D globe.',
    '',
  ].map((t) => lead + t));
}
// { number, total, countries, group, groupEn, place }: its intro. `group` is the name of the lesson's group
// in the page's language, `groupEn` in English ('Caribbean', 'More countries'), `place` the region.
export function lessonIntro({ number, total, countries, group, groupEn, place }) {
  const of = groupEn === 'Caribbean' ? `the ${group}` : groupEn === 'More countries' ? theRegion(place) : group;
  return `Lesson ${number} of ${total} in the World Survey field course teaches ${count(countries.length)} countries of ${of}: ${and(countries.map((c) => theText(c)))}. Study each one on the 3D globe with its flag and capital, then find and name them; a missed country is asked again before the lesson ends.`;
}
export const lessonCountriesHeading = 'Countries in this lesson';
// { c }: after a country in that list (HTML).
export const lessonCapital = ({ c }) => `, capital ${c.capitalHtml}`;
// { countries }: what the lesson teaches, in the structured data.
export const lessonTeaches = ({ countries }) => `Where ${and(countries.map((c) => theText(c)))} are on the globe, with their flags and capitals`;
// { lesson }: links to the lessons before and after.
export const lessonPrevious = ({ lesson }) => `Previous lesson: ${lesson}`;
// { lesson }: the link to the next lesson. Text.
export const lessonNext = ({ lesson }) => `Next lesson: ${lesson}`;
// { h1, n }: the link to the region's part of the course; `h1` is that page's heading.
export const lessonRegionAll = ({ h1, n }) => `${h1}: all ${n} lessons`;

// A country's shell in the atlas. Since 30 November 2026 it answers "where is it?" (the country page answers
// "what is it?"), so its title, heading and description lead with that question.
// The country takes its article where English wants one: "Where is the Netherlands?".
export const atlasH1 = ({ c }) => `Where is ${theText(c)}?`;
// { c, tier }: the title of a country's atlas shell; a higher tier asks for a shorter one (60 characters). Text.
export const atlasTitle = ({ c, tier }) => tierOf(tier, [
  `Where is ${theText(c)}? Map on a 3D globe · World Survey`,
  `Where is ${theText(c)}? Map on a 3D globe`,
  `Where is ${theText(c)}? · World Survey`,
  `Where is ${theText(c)}?`,
]);
// { c, tier }: its description; a higher tier asks for a shorter one (160 characters). Text.
export const atlasDesc = ({ c, tier }) => tierOf(tier, [
  `Where is ${theText(c)}? See it on a 3D relief globe with its neighbours outlined, its capital${c.capital ? ` (${c.capital})` : ''} and its flag, in the free World Survey atlas.`,
  `Where is ${theText(c)}? See it on a 3D relief globe with its neighbours, capital and flag, in the free World Survey atlas.`,
  `Where is ${theText(c)}? See it on a 3D relief globe in the free World Survey atlas.`,
]);
// { c, place }: its intro. Oceania's subregions (Micronesia, Australia and New Zealand) read badly after a
// country name, so those say "in Oceania".
export function atlasIntro({ c, place }) {
  const where = !place.subregion || place.region === 'Oceania' ? theRegion(place) : place.subregion === 'Caribbean' ? `the ${place.subregionName}` : place.subregionName;
  return `${stop(`${c.name} is in ${where}${c.capital ? `; its capital is ${c.capital}` : ''}`)} Open it in the atlas to see it on the 3D relief globe with its neighbours outlined, or read the full country sheet with a locator map, flag, quick facts and rankings.`;
}
// { c }: the label of the links under it. Text.
export const atlasMore = ({ c }) => `More about ${c.name}`;
// { c }: the link to the country page. Text.
export const atlasCountryLink = ({ c }) => `${c.name}: map, capital, flag and facts`;
// { number, lesson }: the link to the lesson that teaches the country.
export const atlasLesson = ({ number, lesson }) => `Learn it: lesson ${number}, ${lesson}`;

// ---------- The site map page ----------

export const siteMapTitle = 'Site map: every page · World Survey';
export const siteMapH1 = 'Site map';
export const siteMapDeck = 'Every page on World Survey, one link away';
// { n }: the right of its title block.
export const siteMapPages = ({ n }) => `${n} pages`;
// { lessons, countries, lists, comparisons, languages, currencies, organisations }: its description, with the
// number of pages of each kind it links.
export const siteMapDesc = ({ lessons, countries, lists, comparisons, languages, currencies, organisations }) => `Every page on World Survey: the games, ${lessons} lessons, ${countries} country pages, ${lists} lists, ${comparisons} comparisons, ${languages} languages, ${currencies} currencies and ${organisations} organisations.`;
// { lessons, countries, lists, comparisons }: the same for a build without the hubs.
export const siteMapDescShort = ({ lessons, countries, lists, comparisons }) => `Every page on World Survey in one place: the games, ${lessons} lessons, ${countries} country pages, ${lists} lists and ${comparisons} comparisons of neighbouring countries.`;
// { pages, countries, lessons }: its lead.
export const siteMapLead = ({ pages, countries, lessons }) => `This page links to all ${pages} pages of World Survey: a page for each of the ${countries} countries, the games and the quizzes by region, the ${lessons} lessons of the field course, the lists, the comparisons of neighbouring countries, and the pages for languages, currencies and international organisations.`;
// { pages, countries, lessons }: the lead for a build without the hubs. Text.
export const siteMapLeadShort = ({ pages, countries, lessons }) => `This page links to all ${pages} pages of World Survey: a page for each of the ${countries} countries, the games and the quizzes by region, the ${lessons} lessons of the field course, the lists and the comparisons of neighbouring countries.`;
// { href }: after the lead, the link to the XML file (HTML).
export const siteMapXml = ({ href }) => `Search engines read the same list from <a href="${href}">sitemap.xml</a>.`;
// The headings of its sections.
export const siteMapSection_countries = 'Countries, A to Z';
export const siteMapSection_regions = 'Countries by region';
export const siteMapSection_games = 'Games';
export const siteMapSection_regionQuizzes = 'Quizzes by region';
export const siteMapSection_course = 'Field course';
export const siteMapSection_lists = 'Lists';
export const siteMapSection_compare = 'Neighbours compared';
export const siteMapSection_languages = 'Languages';
export const siteMapSection_currencies = 'Currencies';
export const siteMapSection_organisations = 'International organisations';
// Link labels of the index pages on it.
export const siteMapHome = 'Home: all games';
export const siteMapCountries = 'All countries, by region';
export const siteMapComparisons = 'All comparisons';
export const siteMapLanguages = 'All languages, by number of countries';
export const siteMapCurrencies = 'All currencies, by number of countries';
export const siteMapOrganisations = 'All organisations and their members';
// { number, lesson }: a lesson on it.
export const siteMapLesson = ({ number, lesson }) => `Lesson ${number}: ${lesson}`;

// ---------- llms.txt and the web app manifest (published in English only; not translated) ----------

export const llmsManifestName = 'World Survey: a 3D geography game';
// The short map names the further lists and gives their address pattern; the lists index links each one.
export const llmsMoreRankings = ({ n, names, pattern, others }) => `${n} more rankings are linked from All lists, each at ${pattern} with the measure in lower case and hyphens: ${names}.${others ? ` Also: ${others}.` : ''}`;
// { label }: a list's name without "Countries by", as llms.txt names the fact lists.
export const llmsRankingName = ({ label }) => label.replace(/^Countries (by|that) /, '');
export const llmsHubsHeading = '## Languages, currencies and organisations';
// { url, n }: the Languages line of llms.txt.
export const llmsLanguages = ({ url, n }) => `- [Languages](${url}): ${n} official languages, each with a page at /languages/<language>/ listing the countries that name it (from world-countries)`;
// { url, n }: the Currencies line of llms.txt.
export const llmsCurrencies = ({ url, n }) => `- [Currencies](${url}): ${n} currencies, each with a page at /currencies/<currency>/ listing the countries that use it (from world-countries)`;
// { url, n, names }: the organisations line of llms.txt.
export const llmsOrganisations = ({ url, n, names }) => `- [International organisations](${url}): member countries of ${n} organisations, each at /organisations/<name>/ (${names}), from Wikidata and checked against the organisation's own count`;
export const llmsSourceWb = 'birth and death rates, life expectancy of men and women, age structure, unemployment, inflation, tourism, land use, electricity, CO2 emissions, renewable energy, mobile subscriptions and rail lines';
// { updated }: the governance source line of llms.txt.
export const llmsSourceWgi = ({ updated }) => `- [World Bank Worldwide Governance Indicators](https://www.worldbank.org/en/publication/worldwide-governance-indicators): six governance scores from 0 to 100, the latest value per country${updated ? ` (data as updated on ${updated})` : ''}. CC BY 4.0.`;
// { date }: what the later Wikidata retrieval added, in the Wikidata source line of llms.txt.
export const llmsWikidataExtra = ({ date }) => `; highest point, driving side and memberships of international organisations, as retrieved on ${date}`;
// The Languages section of llms.txt: the five entry points.
export const llmsLanguagesHeading = '## Languages';
export const llmsLanguagesIntro = 'Every page exists in six languages. English has no prefix; the others put their code first, so a page keeps its path: /countries/peru/ is /de/countries/peru/ in German. This file and llms-full.txt are in English only.';
// { name, prefix }: one entry point: the language's English name and its prefix (null for English).
export const llmsLanguageEntry = ({ name, prefix }) => (prefix ? `${name}, every address under ${prefix}` : `${name}, the default: addresses without a prefix`);
// { n }: a number spelled out at the start of a sentence ("Four").
export const llmsCount = ({ n }) => cap(count(n));

