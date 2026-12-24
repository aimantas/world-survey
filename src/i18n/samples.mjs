// Sample values for the catalog check (check.mjs). An entry is rendered with these in English and in each
// language, and the two results are compared: a name, a link or a formatted number that English prints
// has to be printed by the translation too.
//
// Values are what the game passes: names and formatted figures are strings, counts are numbers.

// By variable name. Every entry gets all of them, so a function may use any it needs.
export const DEFAULTS = {
  // places
  country: 'Peru', iso3: 'PER', capital: 'Lima',
  picked: 'Chile', pickedCountry: 'Chile', pickedCapital: 'Santiago', pickedIso3: 'CHL',
  a: 'Peru', aIso3: 'PER', b: 'Chile', bIso3: 'CHL',
  region: 'Americas', regionName: 'Americas', where: 'South America', whereId: 'South America',
  countries: ['Peru', 'Chile', 'Bolivia'], neighbours: ['Chile', 'Bolivia'], neighbourIso3: ['CHL', 'BOL'], more: 2,
  groups: ['South America', 'Caribbean'], group: 'South America', name: 'South America 2',
  // figures that arrive formatted
  score: '1,200', max: '5,000', points: '340', distance: '1,240 km', percent: '12%', ratio: '3.4',
  seconds: '2.4', value: '51.2', multiplier: '1.5', date: 'Sun 22 Nov', coords: '54.69°N 25.28°E', unit: 'km',
  streak: '12', direction: 'NE',
  // counts that arrive as numbers
  count: 3, days: 4, number: 7, total: 39, done: 12, right: 8, earned: 5, step: 2, part: 2,
  named: 14, missed: 2, lessons: 6, answered: 4, year: 2023, cost: 250,
  surveyed: true,
  // words from other entries
  measure: 'Population', mode: 'Find it', blurb: 'Which country has more people?', licence: 'ODbL 1.0',
  grid: '🟩🟨🟧⬛🟩',
  // links
  url: 'https://geography.aimantas.com/daily/',
  learnUrl: '/learn/', reviewUrl: '/review/', countriesUrl: '/countries/', listsUrl: '/lists/', sitemapUrl: '/sitemap/', repoUrl: 'https://github.com/aimantas/world-survey', privacyUrl: '/privacy/',
  findUrl: '/play/find/americas/', flagquizUrl: '/play/flagquiz/americas/',
};

const REGIONS = { Europe: 45, Asia: 47, Africa: 54, Americas: 35, Oceania: 14 };
const perRegion = Object.entries(REGIONS).map(([region, count]) => ({ region, regionName: region, count }));
const oneAndMany = [{ count: 1 }, { count: 5 }];

// Extra cases for entries whose wording depends on a value: each is tried on top of the defaults.
export const CASES = [
  [/^route\.(region|learnRegion)\./, perRegion],
  [/^learn\.region\.(hint|try)$/, perRegion.map((v) => ({ ...v, lessons: 6 }))],
  [/^route\.hl\.(title|h1)$/, [{ name: 'Population' }, { name: 'Life expectancy' }]],
  [/^(home\.review\.label|results\.newCountries|results\.practise|results\.practise\.short|learn\.review|blitz\.newOnMap)$/, oneAndMany],
  [/^results\.challenge\.link$/, [{ count: 10 }, { count: 7 }]],
  [/^challenge\.share$/, [{ region: 'Europe', regionName: 'Europe', count: 10 }, { region: 'World', regionName: '', count: 10 }]],
  [/^streak\.banner$/, [{ count: 3 }, { count: 5 }, { count: 10 }, { count: 25 }]],
  [/^blitz\.score$/, [{ count: 1, score: '1' }, { count: 14, score: '14' }]],
  [/^blitz\.line$/, [{ named: 14, missed: 0, seconds: 0 }, { named: 9, missed: 2, seconds: 6 }]],
  [/^lesson\.hint$/, [{ count: 4 }, { count: 5 }, { count: 6 }]],
  [/^lesson\.where\.next$/, [{ neighbours: ['Chile'], neighbourIso3: ['CHL'], more: 0 }, { neighbours: ['Chile', 'Bolivia', 'Brazil', 'Ecuador'], neighbourIso3: ['CHL', 'BOL', 'BRA', 'ECU'], more: 1 }]],
  [/^atlas\.topics$/, [{ listsUrl: '/lists/', languagesUrl: '/languages/', currenciesUrl: '/currencies/', organisationsUrl: '/organisations/', compareUrl: '/compare/' }]],
  [/^atlas\.countries$/, [{ count: 2 }, { count: 17 }, { count: 195 }]],
  [/^atlas\.record$/, [{ answered: 1, right: 1, surveyed: true }, { answered: 4, right: 2, surveyed: false }]],
  [/^facts\.borders$/, [{ countries: 0, territories: 0 }, { countries: 1, territories: 0 }, { countries: 5, territories: 0 }, { countries: 0, territories: 1 }, { countries: 2, territories: 3 }]],
  [/^home\.week\.(days|keep)$/, [{ days: 1 }, { days: 4 }]],
];

// The variable sets an entry is rendered with.
export function samples(key) {
  const extra = CASES.filter(([match]) => match.test(key)).flatMap(([, cases]) => cases);
  return (extra.length ? extra : [{}]).map((vars) => ({ ...DEFAULTS, ...vars }));
}
