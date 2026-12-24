// Sample data for the page catalog check (check.mjs). Every function of tools/i18n/en.mjs is called with
// these, in English and in each language: it must not throw and must print something.
//
// Values are what the page builders pass: a country as { iso3, en, name, html, a, capital, capitalHtml }, a
// place as { region, regionName, subregion, subregionName, useRegion }, numbers raw, dates as ISO strings.
// The names are the English ones here; a real page passes the names of its language.

const country = (iso3, en, capital, linked = true) => ({
  iso3, en, name: en, html: en,
  a: linked ? `<a href="/countries/${en.toLowerCase().replace(/[^a-z]+/g, '-')}/">${en}</a>` : en,
  capital, capitalHtml: capital, capitalSame: en === capital,
});
export const PERU = country('PER', 'Peru', 'Lima');
export const CHILE = country('CHL', 'Chile', 'Santiago');
export const BOLIVIA = country('BOL', 'Bolivia', 'Sucre');
export const NETHERLANDS = country('NLD', 'Netherlands', 'Amsterdam');
export const CUBA = country('CUB', 'Cuba', 'Havana');
const KOSOVO = country('XKX', 'Kosovo', 'Pristina', false);
const SOUTH_AMERICA = { region: 'Americas', regionName: 'Americas', subregion: 'South America', subregionName: 'South America', useRegion: false };
const CARIBBEAN = { region: 'Americas', regionName: 'Americas', subregion: 'Caribbean', subregionName: 'Caribbean', useRegion: false };
const EUROPE = { region: 'Europe', regionName: 'Europe', subregion: null, subregionName: null, useRegion: true };
// A subregion as its own page gets it (subregionPlace in data.mjs): its key where a region has its own.
const AS_PLACE = ['Caribbean', 'South America', 'South-Eastern Asia'].map((key) => ({ region: key, regionName: key, subregion: null, subregionName: null, useRegion: true }));
const PARENT = { region: 'Americas', regionName: 'Americas', subregion: null, subregionName: null, useRegion: true, a: '<a href="/countries/americas/">Americas</a>' };
const versus = { hi: PERU, lo: CHILE, hv: 34000000, lv: 19600000, yh: 2025, yl: 2024, r: 1.73, d: 14400000 };
const pair = { a: PERU, b: CHILE, href: '/compare/chile-vs-peru/' };
const EURO = { name: 'Euro', en: 'Euro', code: 'EUR', symbol: '€' };
const SOL = { name: 'Peruvian sol', en: 'Peruvian sol', code: 'PEN', symbol: 'S/' };

// Every name the builders hand to sourceName({ name }) today: the sources and licences of data/countries.json
// and data/facts.json, and the titles of the World Bank series behind the fact lists (data/facts.json,
// `indicatorName`; the five older ones from data/encyclopedia.json). `translate` are English words a language
// will want to put in its own; `keep` are proper names and licence names that stay. check.mjs lists, for a
// catalog that has sourceName, which of `translate` it still returns unchanged.
export const SOURCE_NAMES = {
  translate: [
    'World Bank World Development Indicators', 'World Bank Worldwide Governance Indicators', 'public domain',
    'Urban population (% of total population)', 'Population growth (annual %)', 'Fertility rate, total (births per woman)', 'Forest area (% of land area)',
    'Individuals using the Internet (% of population)', 'Life expectancy at birth, male (years)', 'Life expectancy at birth, female (years)',
    'Birth rate, crude (per 1,000 people)', 'Death rate, crude (per 1,000 people)', 'Population, female (% of total population)',
    'Population ages 0-14 (% of total population)', 'Population ages 65 and above (% of total population)',
    'Unemployment, total (% of total labor force) (modeled ILO estimate)', 'Inflation, consumer prices (annual %)', 'Agricultural land (% of land area)',
    'Arable land (% of land area)', 'Access to electricity (% of population)', 'Electric power consumption (kWh per capita)',
    'Carbon dioxide (CO2) emissions excluding LULUCF per capita (t CO2e/capita)', 'Renewable energy consumption (% of total final energy consumption)',
    'Mobile cellular subscriptions (per 100 people)', 'Control of Corruption - Governance score (0-100)', 'Government Effectiveness - Governance score (0-100)',
    'Political Stability - Governance score (0-100)', 'Rule of Law - Governance score (0-100)', 'Regulatory Quality - Governance score (0-100)',
    'Voice and Accountability - Governance score (0-100)',
  ],
  keep: ['Wikidata', 'world-countries 5.1.0 (mledoze/countries)', 'Natural Earth', 'flag-icons 7.6.0', 'CC BY 4.0', 'CC0 1.0', 'ODbL 1.0', 'MIT'],
};

// By field name. Every function gets all of them, so it may use any it needs.
export const DEFAULTS = {
  // countries
  c: PERU, a: PERU, b: CHILE, top: PERU, second: CHILE, third: BOLIVIA, bottom: CUBA, last: BOLIVIA, near: CHILE, neighbour: CHILE, land: CHILE,
  largest: PERU, smallest: CUBA, populous: PERU, fewest: CUBA, most: PERU, north: NETHERLANDS, south: CHILE, closeA: PERU, closeB: BOLIVIA,
  lonely: CUBA, lonelyNear: NETHERLANDS, bigger: BOLIVIA, single: CUBA, other: PERU, above: CHILE, below: BOLIVIA,
  neighbours: [CHILE, BOLIVIA], others: [KOSOVO], tied: [CHILE], close: [CHILE, BOLIVIA], countries: [PERU, CHILE, NETHERLANDS], classmates: [CHILE, BOLIVIA],
  tops: [PERU], nexts: [CHILE, BOLIVIA], bottoms: [CUBA], missing: [CUBA], double: [BOLIVIA], enclaved: [CUBA], examples: [NETHERLANDS, CHILE], noBorder: [CUBA],
  gone: [CUBA], ringed: [CUBA], far: [CHILE], shared: [BOLIVIA], landlocked: [BOLIVIA], islands: [CUBA],
  // places
  place: SOUTH_AMERICA, placeA: SOUTH_AMERICA, placeB: CARIBBEAN, scope: 'subregion',
  byRegion: [{ place: SOUTH_AMERICA, n: 12 }, { place: EUROPE, n: 3 }], absent: [EUROPE], subregions: [{ name: 'South America', a: '<a href="/countries/americas/south-america/">South America</a>', n: 12 }, { name: 'Caribbean', a: '<a href="/countries/americas/caribbean/">Caribbean</a>', n: 13 }], parent: PARENT,
  regions: [{ name: 'Americas', n: 35 }, { name: 'Europe', n: 45 }],
  // numbers
  n: 12, total: 195, k: 3, km: 2468, nearKm: 4.2, farKm: 6420, closeKm: 4.2, lonelyKm: 2330, area: 1285216, areaA: 1285216, areaB: 756102, nearArea: 1284000,
  population: 34217848, popA: 34217848, popB: 19629590, year: 2025, populationYear: 2025, value: 51.2, rank: 12, of: 194, regionRank: 4, regionOf: 35,
  fromBottom: 3, density: 26.6, lower: 4, more: 2, seed: 7, tier: 0, median: 8700000, minYear: 2018, number: 7, lessons: 6, quizzes: 5, pages: 716, lists: 41,
  comparisons: 314, languages: 34, currencies: 17, organisations: 14, over100: 16, under1: 30, big: 30, share: 71.4, ratio: 2.4, trillion: 19, rich: 20, poor: 12,
  dense: 9, thin: 14, eighty: 40, sixty: 9, none: 39, one: 14, topValue: 1437000000, secondValue: 1416000000, thirdValue: 347000000, bottomValue: 9500, lastValue: 430,
  topYear: 2025, secondYear: 2025, bottomYear: 2024, nextValue: 10, sum: 5400, biggerValue: 5765, biggerFromBottom: 31, largestValue: 2724900, smallestValue: 0.44,
  populousValue: 135000000, populousYear: 2025, fewestValue: 9800, largestArea: 2724900, smallestArea: 0.44, mostPop: 216000000, mostYear: 2025, fewestPop: 9800,
  northLat: 64.15, southLat: -41.29, southern: 32, wideRatio: 5210, evenRatio: 1.004, na: 4, nb: 2, gdp: 289000000000, lo: 2021, hi: 2025, over4000: 31, under500: 19,
  topK: 59, shown: 12, code: 'SP.POP.TOTL', updated: '2026-11-11', rest: '2026-11-03', membership: '2026-11-21', date: '2026-11-03',
  // flags and choices
  island: false, isLandlocked: false, inMap: true, tiny: false, hasNeighbours: true, hasWorldBank: true, hasPopulation: true, sar: false, html: true, measured: true,
  stale: false, usd: true, noFigures: false, full: true, dated: true, split: true, peak: 'Huascarán', side: true, orgs: true, antimeridian: false,
  subject: 'name', ns: ['Southern'], ew: ['Western'], main: ['Southern', 'Western'], extra: ['Northern'], mode: 'find', which: 'flags', key: 'population', measure: 'gdp',
  // words and markup that arrive ready
  fig: '51.2 years', topFig: '84.9 years', bottomFig: '54.7 years', medFig: '73.1 years', by: 'life expectancy at birth of men', row: 'Life expectancy, men',
  deck: 'Life expectancy at birth of men in years, longest first', list: 'Countries by life expectancy of men', source: 'World Bank', sourceName: 'world-countries (mledoze/countries)',
  licence: 'CC BY 4.0', wbLicence: 'CC BY 4.0', wcLicence: 'ODbL 1.0', link: '<a href="https://data.worldbank.org/">World Bank World Development Indicators</a>',
  sourceLink: '<a href="https://data.worldbank.org/">World Bank World Development Indicators</a>', indicators: ['<a href="https://data.worldbank.org/indicator/SP.POP.TOTL">Population, total</a>'],
  links: ['<a href="/languages/quechua/">Quechua</a>', '<a href="/languages/aymara/">Aymara</a>'], href: '/learn/south-america-1/', hrefA: '/compare/bolivia-vs-peru/', hrefB: '/compare/bolivia-vs-chile/',
  name: 'Spanish', full: 'North Atlantic Treaty Organization', first: 'Argentina, Bolivia, Chile and 18 more', lesson: 'South America 1', group: 'South America', groupEn: 'South America',
  title: 'Find it on a 3D globe · World Survey', h1: 'Find it', label: 'Countries by birth rate', centre: '9.2°S 75.0°W', water: 'South Pacific Ocean', years: '2021–2025', maker: '<a href="https://aimantas.com/">Aimantas</a>',
  what: 'Area', wc: 'world-countries (mledoze/countries), ODbL 1.0', wb: 'CC BY 4.0', en: 'South Pacific Ocean', m: 'Peruvian', f: 'Peruvian', from: 'Lima', to: 'Santiago', at: '12.05°S 77.04°W',
  also: 'It also borders Kosovo.', hemispheres: 'Its main landmass lies entirely in the Southern and Western hemispheres.', unitNote: 'current US$', pattern: 'https://geography.aimantas.com/lists/countries-by-<measure>/',
  names: ['United Nations', 'OSCE', 'African Union', 'OECD', 'NATO'], url: 'https://geography.aimantas.com/languages/', prefix: '/de/', qid: 'Q1065', wikidata: ['Yaren'], when: 2025,
  currency: EURO, items: [{ c: CUBA, year: 2015 }], vs: versus, pop: versus, lopsided: pair, even: pair, wide: pair,
  // the code of the country a figure belongs to (demonym), the two parts of `deck`, the CLDR version of the names
  iso3: 'PER', lead: 'Life expectancy at birth of men in years', order: 'longest first', cldr: '46', peaks: true,
};

// Where a field means something else for one function, or the wording depends on a value: each set is tried
// on top of the defaults. A function not named here is called once, with the defaults.
const tiersOf = (n) => Array.from({ length: n }, (_, tier) => ({ tier }));
export const CASES = [
  [/^(countryDesc|faqWhereA)$/, [{ neighbours: 2 }, { neighbours: 1 }, { neighbours: 0, island: true, place: CARIBBEAN }]],
  [/^countryDesc$/, [{ neighbours: 2, landlocked: true }, { neighbours: 5, landlocked: false, hasWorldBank: false }]],
  [/^(countryTitle)$/, tiersOf(5)],
  [/^neighboursSub$/, [{ n: 5, others: 0 }, { n: 1, others: 2 }, { n: 0, others: 1 }, { n: 0, others: 0 }]],
  [/^alsoBorders$/, [{ subject: 'it', html: false }, { subject: 'name', html: true, sar: true }]],
  [/^hemispheres$/, [{ subject: 'landmass' }, { subject: 'it', ns: ['Northern', 'Southern'] }, { subject: 'name', ns: ['Northern', 'Southern'], ew: ['Eastern', 'Western'], antimeridian: true }]],
  [/^prose(MostNeighbours)$/, [{ tied: [] }, { tied: [CHILE] }]],
  [/^proseStale$/, [{ items: [{ key: 'gdp', year: 2015 }] }, { items: [{ key: 'gdp', year: 2015 }, { key: 'internetPct', year: 2017 }] }]],
  [/^prose(Antipode(Land|Water)|NearestCapital)$/, [{ land: CHILE }, { land: KOSOVO, water: null }]],
  [/^where(AntipodeWater)$/, [{ water: null }, { water: 'Coral Sea' }]],
  [/^faqPopulationA$/, [{ rank: 44 }, { rank: null, stale: true }, { rank: 190, fromBottom: 5 }]],
  [/^faqSizeA$/, [{ near: CHILE }, { near: null }]],
  [/^faqBordersA$/, [{ neighbours: [CHILE, BOLIVIA], far: [] }, { neighbours: [CHILE], far: [CHILE] }, { neighbours: [], island: true, near: CHILE, far: [] }, { neighbours: [], island: false, near: null, far: [], also: '' }]],
  [/^faqLanguagesA$/, [{ languages: ['Spanish'] }, { languages: ['Aymara', 'Quechua', 'Spanish'] }]],
  [/^faqCurrencyA$/, [{ currencies: [{ name: 'Euro', code: 'EUR', en: 'Euro' }] }, { currencies: [{ name: 'Panamanian balboa', code: 'PAB', en: 'Panamanian balboa' }, { name: 'United States dollar', code: 'USD', en: 'United States dollar' }] }]],
  [/^regionShape$/, [{ landlocked: [BOLIVIA], islands: [] }, { landlocked: [], islands: [CUBA, NETHERLANDS] }, { n: 1, landlocked: [BOLIVIA], islands: [] }, { n: 2, landlocked: [], islands: [CUBA, NETHERLANDS] }]],
  [/^regionLearnSub$/, [{ lessons: 1 }, { lessons: 6 }]],
  [/^subregionTitle$/, AS_PLACE.flatMap((place) => tiersOf(2).map((t) => ({ ...t, place })))],
  [/^subregionDesc$/, AS_PLACE.flatMap((place) => [{ place }, { place, tier: 1 }, { place, n: 2, largest: PERU, populous: CHILE }])],
  [/^(subregionLead|openOnGlobe)$/, AS_PLACE.map((place) => ({ place }))],
  [/^(subregionsOf|subregionOthers)$/, [{ place: PARENT }, { place: EUROPE }]],
  [/^(regionTitle|lessonTitle)$/, tiersOf(2)],
  [/^factsBetween$/, [{}, { above: null }, { below: null }]],
  [/^sourceName$/, [...SOURCE_NAMES.translate, ...SOURCE_NAMES.keep].map((name) => ({ name }))],
  [/^countrySrcNamesLocal$/, [{ peaks: true }, { peaks: false }]],
  [/^(atlasDesc)$/, tiersOf(3)],
  [/^(rankingTitle)$/, tiersOf(2)],
  [/^(listP2_gdp|listP2_gdpPerCapita)$/, [{}, { years: '2024' }]],
  [/^hubBiggest$/, [{}, { largest: BOLIVIA }]],
  [/^currencyEconomy$/, [{}, { populous: CHILE }]],
  [/^rankingSectionSub$/, [{}, { deck: 'Countries in order of their highest point', lead: 'Countries in order of their highest point', order: '' }]],
  [/^factsOrgsLead$/, [{ k: 3 }, { k: 0 }]],
  [/^listP2_smallest$/, [{ islands: 21, landlocked: 5 }, { islands: 21, landlocked: 1, bigger: null }]],
  [/^listP3_neighbours$/, [{ others: ['Kosovo', 'Western Sahara'] }, { others: [] }]],
  [/^listDesc_landlocked$/, tiersOf(2)],
  [/^listHeadRight_flags$/, [{ regions: 5 }]],
  [/^(listP1_capitals|listP2_capitals)$/, [{}, { north: { ...NETHERLANDS, capitalSame: true } }]],
  [/^ranking(Lead|Bottom|PeakLead)$/, [{ tops: [PERU], bottoms: [CUBA] }, { tops: [PERU, CHILE], bottoms: [CUBA, BOLIVIA] }, { tops: [PERU, CHILE, BOLIVIA, CUBA, NETHERLANDS], bottoms: [PERU, CHILE, BOLIVIA, CUBA, NETHERLANDS] }].map((v) => ({ ...v, most: 'the highest life expectancy for men' }))],
  [/^(courseSectionDesc|shellCourseRegion)$/, [{ countries: 45 }]],
  [/^regionLesson$/, [{ countries: 'Peru, Chile and Bolivia' }]],
  [/^leftThird$/, [{ islands: 21 }]],
  [/^proseSpan$/, [{ south: -18.35, north: -0.04 }]],
  [/^rankingStale$/, [{}, { items: Array.from({ length: 9 }, () => ({ c: CUBA, year: 2015 })) }]],
  [/^rankingMissing$/, [{ countries: [CUBA] }, { countries: Array.from({ length: 9 }, () => CUBA) }]],
  [/^rankingDesc$/, [...tiersOf(4), { k: 3 }]],
  [/^rankingBlurb$/, [{ k: 1 }, { k: 3 }]],
  [/^rankingYears$/, [{ lo: 2021, hi: 2025 }, { lo: 2024, hi: 2024 }]],
  [/^leftDesc$/, tiersOf(3)],
  [/^firstNames$/, [{ names: ['Argentina', 'Bolivia', 'Chile', 'Peru', 'Uruguay'], limit: 3 }, { names: ['Peru', 'Chile'], limit: 3 }]],
  [/^languagesDesc$/, [{ top: [{ name: 'English', k: 59 }, { name: 'French', k: 31 }, { name: 'Arabic', k: 25 }] }]],
  [/^languagesLead$/, [{ top: 'English', single: 107 }]],
  [/^language(Title|Desc)$/, [{ k: 1, tier: 0 }, { k: 1, tier: 1 }, { k: 1, tier: 2 }, { k: 20, tier: 0 }, { k: 20, tier: 1 }]],
  [/^(languageDeck|languageLead|languageSection|currencyDeck|currencyLead|currencySection)$/, [{ k: 1 }, { k: 20 }]],
  [/^currenciesDesc$/, [{ top: [{ currency: EURO, k: 26 }, { currency: SOL, k: 1 }] }]],
  [/^currenciesLead$/, [{ top: EURO, single: 127 }]],
  [/^currency(Title|Desc)$/, [{ k: 1, tier: 0 }, { k: 1, tier: 1 }, { k: 26, tier: 0 }, { k: 26, tier: 1, currency: SOL }]],
  [/^currencyOneNoGdp$/, [{}, { population: null }]],
  [/^organisationsDesc$/, tiersOf(2)],
  [/^organisation(Title|Desc)$/, [...tiersOf(3), { full: null }]],
  [/^organisation(Lead|Deck|Sub)$/, [{ regions: '12 in the Americas and 3 in Europe' }, { regions: '12 in the Americas and 3 in Europe', full: null }]],
  [/^compare(Title)$/, tiersOf(5)],
  [/^compareDesc$/, [...tiersOf(5), { full: false, tier: 0 }, { full: false, tier: 1, popB: null }]],
  [/^compare(Deck|Border)$/, [{ scope: 'subregion' }, { scope: 'region' }, { scope: null }]],
  [/^compareMapCaption$/, [{ shared: true }, { shared: false, ringed: [] }]],
  [/^compare(SizeOnly|LargerBoth|LargerSplit)$/, [{ area: { ...versus, hv: 1285216, lv: 756102, r: 1.7 } }, { area: { ...versus, hv: 1285216, lv: 56102, r: 22.9 }, pop: { ...versus, r: 3.1 }, noFigures: true }]],
  [/^compare(GdpPerCapita|Gdp|Density)$/, [{ vs: { ...versus, hv: 9200, lv: 7400, r: 1.24 } }, { vs: { ...versus, hv: 92000, lv: 7400, r: 12.4 } }]],
  [/^compareLife$/, [{ vs: { ...versus, hv: 81.2, lv: 77.9, d: 3.3 } }]],
  [/^compareBy$/, [{ key: 'population' }, { key: 'area', vs: { ...versus, r: 22.9 } }, { key: 'lifeExpectancy', vs: { ...versus, d: 3.3 } }, { key: 'neighbours', vs: { ...versus, d: 2 } }]],
  [/^compare(Shared|NoShared)$/, [{ shared: [BOLIVIA], others: [] }, { shared: [BOLIVIA, NETHERLANDS], others: [KOSOVO] }]],
  [/^compareYearsDiffer$/, [{ a: 2025, b: 2023 }]],
  [/^compareOthers$/, [{ n: 1 }, { n: 4 }]],
  [/^compareSharedSub$/, [{ n: 1 }, { n: 3 }]],
  [/^compareIndexP1$/, [{ pairs: 314, countries: 155 }]],
  [/^compareIndexP3$/, [{ near: pair, far: pair }]],
  [/^indexDesc$/, [{ regions: [{ name: 'Africa', n: 54 }, { name: 'Asia', n: 47 }] }]],
  [/^listsIndexDesc|compareIndexDesc$/, [{ tier: 0 }]],
  [/^lessonDesc$/, tiersOf(4)],
  [/^lessonIntro$/, [{}, { group: 'Caribbean', groupEn: 'Caribbean', place: CARIBBEAN }, { group: 'More countries', groupEn: 'More countries' }]],
  [/^atlasIntro$/, [{}, { place: CARIBBEAN }, { place: EUROPE }]],
  [/^shellChooser/, [{ which: 'flags' }, { which: 'capitals' }, { which: 'higherlower' }]],
  [/^quizAbout$/, [{ mode: 'find' }, { mode: 'capitals' }, { mode: 'flagquiz' }, { mode: 'higherlower' }, { mode: 'streak' }]],
  [/^siteMapDesc/, [{ countries: 195 }]],
  [/^siteMapLead/, [{ countries: 195 }]],
  [/^listNoFigure$/, [{ measure: 'gdp' }, { measure: 'gdpPerCapita' }]],
  [/^proseForest$/, [{ value: 68.2 }, { value: 0 }]],
  [/^prosePopSmall$/, [{ fromBottom: 1 }, { fromBottom: 2 }, { fromBottom: 9 }]],
  [/^proseDensityLow$/, [{ lower: 0 }, { lower: 1 }, { lower: 6 }]],
  [/^proseSizeSmallest$/, [{ fromBottom: 1 }, { fromBottom: 4 }]],
  [/^proseLifeExpectancy$/, [{ rank: 3 }, { rank: 190 }, { rank: 194 }, { rank: 80, regionRank: 1 }, { rank: 80 }]],
  [/^proseGdpPerCapita$/, [{ regionRank: 1 }, { regionRank: 35 }, { regionRank: 9 }]],
  [/^llms(MoreRankings|Organisations)$/, [{ names: 'birth rate, death rate', others: '' }]],
  [/^llmsLanguageEntry$/, [{ name: 'German', prefix: '/de/' }, { name: 'English', prefix: null }]],
  [/^llms(Languages|Currencies)$/, [{ n: 141 }]],
];

// Functions that take bare values, not an object: fig*, factFig_* and factCell_* (a value, sometimes digits).
export const POSITIONAL = [
  [/^fig(People|Usd)$/, [[34217848], [1437000000], [9500], [2.9e13]]],
  [/^fig(Area|Density|Years|Pct|Km|Km1|KmNear|Side|Times|Count)$/, [[1234.5], [0.44], [7]]],
  [/^figMore$/, [[1.18], [1.004]]],
  [/^figPerKm2$/, [['26.6']]],
  [/^fig(Lat|Lng)$/, [[54.69, 1], [-0.42, 1], [0, 2]]],
  [/^figLatLng$/, [[[54.69, 25.28], 2], [[-12.05, -77.04], 1]]],
  [/^(factFig|factCell)_/, [[51.2], [0.4], [8848]]],
];

// The argument lists a function is called with: one list per case.
export function samples(name) {
  const positional = POSITIONAL.find(([match]) => match.test(name));
  if (positional) return positional[1];
  const extra = CASES.filter(([match]) => match.test(name)).flatMap(([, cases]) => cases);
  return (extra.length ? extra : [{}]).map((vars) => [{ ...DEFAULTS, ...vars }]);
}
