// The declarative registry behind data/facts.json: which facts are collected, from where, how the year is
// picked and whether the fact ranks. tools/facts/collect.mjs reads nothing else to decide what to fetch.
//
// Labels here are the data dictionary (README, data/facts.json). Text that appears on pages lives in
// the page catalog (tools/i18n/en.mjs: factRow_<id>, factListName_<id> …), keyed by the same ids.
//
// Every World Bank code below was looked up in the API on 21 November 2026 (UTC) (definition, series licence and
// values); the collector repeats those three checks on every fetch and drops a field that fails one.

export const USER_AGENT = 'world-survey-data-build/0.2 (static geography site; open data collector)';

export const SOURCES = {
  wdi: {
    name: 'World Bank World Development Indicators',
    short: 'World Bank',
    url: 'https://data.worldbank.org/',
    api: 'https://api.worldbank.org/v2/',
    apiSource: '2',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: 'World Bank, World Development Indicators, CC BY 4.0',
  },
  wgi: {
    name: 'World Bank Worldwide Governance Indicators',
    short: 'World Bank',
    url: 'https://www.worldbank.org/en/publication/worldwide-governance-indicators',
    api: 'https://api.worldbank.org/v2/',
    apiSource: '3',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: 'World Bank, Worldwide Governance Indicators, CC BY 4.0',
  },
  wikidata: {
    name: 'Wikidata',
    short: 'Wikidata',
    url: 'https://www.wikidata.org/',
    api: 'https://query.wikidata.org/sparql',
    licence: 'CC0 1.0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    attribution: 'Wikidata, CC0 1.0 (no attribution required; named as the source)',
  },
};

// World Bank values are read from a year range, never from `mrnev=1`: on 21 November 2026 (UTC) that parameter
// answered IT.CEL.SETS.P2 with an empty 2025 row for every country although 2024 values exist. `pick: 'latest'`
// means the latest year in the window with a value for that country.
export const WB_WINDOW_FROM = 2000;
// Series licences the collector accepts, as the API states them (sources/<id>/series/<code>/metadata).
export const WB_LICENCE_OK = /^CC BY-?\s?4\.0$/i;
// A field with fewer current values than this among the 195 is dropped, unless the entry sets its own floor.
export const MIN_COVERAGE = 140;

// group: where the fact sits on a country page. decimals: rounding of the stored value (ranks use the stored
// value, so equal printed figures share a rank). rank: whether the fact gets a world rank and a list page.
export const FIELDS = [
  // ---------- People ----------
  { id: 'lifeExpectancyMale', group: 'people', label: 'Life expectancy at birth, male', unit: 'years', source: 'wdi', indicator: 'SP.DYN.LE00.MA.IN', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-life-expectancy-of-men' },
  { id: 'lifeExpectancyFemale', group: 'people', label: 'Life expectancy at birth, female', unit: 'years', source: 'wdi', indicator: 'SP.DYN.LE00.FE.IN', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-life-expectancy-of-women' },
  { id: 'birthRate', group: 'people', label: 'Birth rate, crude', unit: 'per 1,000 people', source: 'wdi', indicator: 'SP.DYN.CBRT.IN', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-birth-rate' },
  { id: 'deathRate', group: 'people', label: 'Death rate, crude', unit: 'per 1,000 people', source: 'wdi', indicator: 'SP.DYN.CDRT.IN', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-death-rate' },
  { id: 'femalePct', group: 'people', label: 'Population, female', unit: '% of total population', source: 'wdi', indicator: 'SP.POP.TOTL.FE.ZS', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-share-of-women', range: [0, 100] },
  { id: 'age0to14Pct', group: 'people', label: 'Population ages 0-14', unit: '% of total population', source: 'wdi', indicator: 'SP.POP.0014.TO.ZS', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-share-of-people-under-15', range: [0, 100] },
  { id: 'age65plusPct', group: 'people', label: 'Population ages 65 and above', unit: '% of total population', source: 'wdi', indicator: 'SP.POP.65UP.TO.ZS', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-share-of-people-aged-65-and-over', range: [0, 100] },

  // ---------- Economy ----------
  { id: 'unemploymentPct', group: 'economy', label: 'Unemployment, total (modelled ILO estimate)', unit: '% of total labour force', source: 'wdi', indicator: 'SL.UEM.TOTL.ZS', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-unemployment-rate', range: [0, 100] },
  { id: 'inflationPct', group: 'economy', label: 'Inflation, consumer prices', unit: 'annual %', source: 'wdi', indicator: 'FP.CPI.TOTL.ZG', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-inflation-rate' },
  // Not ranked: the latest values are 2020 for most countries and 2018 or 2019 for many others, so a ranking
  // would set pandemic-year figures against the years before it.
  { id: 'tourismArrivals', group: 'economy', label: 'International tourism, number of arrivals', unit: 'arrivals', source: 'wdi', indicator: 'ST.INT.ARVL', pick: 'latest', decimals: 0, rank: false, noRankReason: 'latest values mix 2020 with earlier years', minCoverage: 0 },
  { id: 'tourismReceipts', group: 'economy', label: 'International tourism, receipts', unit: 'current US$', source: 'wdi', indicator: 'ST.INT.RCPT.CD', pick: 'latest', decimals: 0, rank: false, noRankReason: 'latest values mix 2020 with earlier years', minCoverage: 0 },

  // ---------- Land and energy ----------
  { id: 'agriculturalLandPct', group: 'land', label: 'Agricultural land', unit: '% of land area', source: 'wdi', indicator: 'AG.LND.AGRI.ZS', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-agricultural-land', range: [0, 100] },
  { id: 'arableLandPct', group: 'land', label: 'Arable land', unit: '% of land area', source: 'wdi', indicator: 'AG.LND.ARBL.ZS', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-arable-land', range: [0, 100] },
  { id: 'electricityAccessPct', group: 'land', label: 'Access to electricity', unit: '% of population', source: 'wdi', indicator: 'EG.ELC.ACCS.ZS', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-access-to-electricity', range: [0, 100] },
  { id: 'electricityUseKwh', group: 'land', label: 'Electric power consumption', unit: 'kWh per person', source: 'wdi', indicator: 'EG.USE.ELEC.KH.PC', pick: 'latest', decimals: 0, rank: true, list: 'countries-by-electricity-consumption' },
  // The older code EN.ATM.CO2E.PC now sits in "WDI Database Archives" under CC BY-NC 4.0 and returns nothing.
  // zeroIsMissing: the series holds an exact 0 for Nauru and Tuvalu in every year, which reads as "not estimated"
  // rather than as a measurement, so an exact zero is treated as no value and recorded as a gap.
  { id: 'co2PerCapita', group: 'land', label: 'Carbon dioxide emissions excluding LULUCF, per person', unit: 't CO2e per person', source: 'wdi', indicator: 'EN.GHG.CO2.PC.CE.AR5', pick: 'latest', decimals: 2, zeroIsMissing: true, rank: true, list: 'countries-by-co2-emissions-per-capita' },
  { id: 'renewableEnergyPct', group: 'land', label: 'Renewable energy consumption', unit: '% of total final energy consumption', source: 'wdi', indicator: 'EG.FEC.RNEW.ZS', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-renewable-energy-share', range: [0, 100] },

  // ---------- Connectivity ----------
  { id: 'mobilePer100', group: 'connectivity', label: 'Mobile cellular subscriptions', unit: 'per 100 people', source: 'wdi', indicator: 'IT.CEL.SETS.P2', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-mobile-subscriptions' },
  // Not ranked: 78 of the 195 have a value from 2018 or later; many of the rest have no railway to report.
  { id: 'railKm', group: 'connectivity', label: 'Rail lines, total route', unit: 'km', source: 'wdi', indicator: 'IS.RRS.TOTL.KM', pick: 'latest', decimals: 0, rank: false, noRankReason: 'fewer than half of the countries have a current value', minCoverage: 0 },

  // ---------- Governance ----------
  // The percentile-rank codes (CC.PER.RNK and the other five) now sit in "WDI Database Archives" and return
  // nothing. The current Worldwide Governance Indicators publish a governance score from 0 to 100 per dimension.
  { id: 'govCorruption', group: 'governance', label: 'Control of Corruption, governance score', unit: 'score 0-100', source: 'wgi', indicator: 'GOV_WGI_CC.SC', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-control-of-corruption', range: [0, 100] },
  { id: 'govEffectiveness', group: 'governance', label: 'Government Effectiveness, governance score', unit: 'score 0-100', source: 'wgi', indicator: 'GOV_WGI_GE.SC', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-government-effectiveness', range: [0, 100] },
  { id: 'govStability', group: 'governance', label: 'Political Stability, governance score', unit: 'score 0-100', source: 'wgi', indicator: 'GOV_WGI_PV.SC', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-political-stability', range: [0, 100] },
  { id: 'govRuleOfLaw', group: 'governance', label: 'Rule of Law, governance score', unit: 'score 0-100', source: 'wgi', indicator: 'GOV_WGI_RL.SC', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-rule-of-law', range: [0, 100] },
  { id: 'govRegulatory', group: 'governance', label: 'Regulatory Quality, governance score', unit: 'score 0-100', source: 'wgi', indicator: 'GOV_WGI_RQ.SC', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-regulatory-quality', range: [0, 100] },
  { id: 'govVoice', group: 'governance', label: 'Voice and Accountability, governance score', unit: 'score 0-100', source: 'wgi', indicator: 'GOV_WGI_VA.SC', pick: 'latest', decimals: 1, rank: true, list: 'countries-by-voice-and-accountability', range: [0, 100] },

  // ---------- Geography (Wikidata) ----------
  { id: 'highestPoint', group: 'geography', label: 'Highest point and its elevation', unit: 'm above sea level', source: 'wikidata', query: 'highestPoint', pick: 'undated', decimals: 1, rank: true, list: 'countries-by-highest-point', minCoverage: 170 },
  { id: 'drivingSide', group: 'geography', label: 'Side of the road traffic drives on', unit: 'left or right', source: 'wikidata', query: 'drivingSide', pick: 'undated', rank: false, list: 'countries-that-drive-on-the-left', minCoverage: 195 },
];

// Ranked figures that data/encyclopedia.json already holds (tools/encyclopedia/fetch.mjs). They are not collected
// again; they are listed here so that each gets the ranking page its rank on the country pages can link to.
export const EXISTING_STAT_LISTS = [
  { id: 'urbanPct', group: 'people', indicator: 'SP.URB.TOTL.IN.ZS', list: 'countries-by-urban-population' },
  { id: 'popGrowthPct', group: 'people', indicator: 'SP.POP.GROW', list: 'countries-by-population-growth' },
  { id: 'fertility', group: 'people', indicator: 'SP.DYN.TFRT.IN', list: 'countries-by-fertility-rate' },
  { id: 'forestPct', group: 'land', indicator: 'AG.LND.FRST.ZS', list: 'countries-by-forest-area' },
  { id: 'internetPct', group: 'connectivity', indicator: 'IT.NET.USER.ZS', list: 'countries-by-internet-use' },
];

export const GROUPS = ['people', 'economy', 'land', 'connectivity', 'governance', 'geography'];

// ---------- Wikidata ----------

// Items that hold a country's memberships but not its ISO code, checked by label on 21 November 2026 (UTC):
// Q55 "Netherlands" (the code is on Q29999, "Kingdom of the Netherlands"), Q756617 "Kingdom of Denmark" (the code
// is on Q35, "Denmark") and Q159583 "Holy See", which this atlas shows on its Vatican City sheet.
export const WIKIDATA_ALIASES = { Q55: 'NLD', Q756617: 'DNK', Q159583: 'VAT' };

// The fixed allowlist of organisations. `expect` is the number of the 195 countries that are members according
// to the organisation's own list (`official`), typed in on the date in EXPECT_AS_OF. Wikidata must give exactly
// that number, include every code in `must` and none in `mustNot`; otherwise the organisation is left out of
// data/facts.json with the reason. `expect: null` marks a candidate whose membership has no single checkable
// count, so it is never published.
export const EXPECT_AS_OF = '2026-11-21';
export const ORGANISATIONS = [
  { id: 'un', qid: 'Q1065', slug: 'united-nations', expect: 193, must: ['LVA', 'CUB', 'BRA', 'NGA', 'TUV', 'SSD'], mustNot: ['VAT', 'PSE'], official: 'https://www.un.org/en/about-us/member-states' },
  { id: 'eu', qid: 'Q458', slug: 'european-union', expect: 27, must: ['LVA', 'HRV', 'NLD', 'DNK'], mustNot: ['GBR', 'NOR', 'CHE'], official: 'https://european-union.europa.eu/principles-countries-history/eu-countries_en' },
  { id: 'nato', qid: 'Q7184', slug: 'nato', expect: 32, must: ['LVA', 'FIN', 'SWE', 'NLD', 'DNK', 'USA'], mustNot: ['AUT', 'IRL', 'UKR'], official: 'https://www.nato.int/cps/en/natohq/topics_52044.htm' },
  { id: 'au', qid: 'Q7159', slug: 'african-union', expect: 54, must: ['NGA', 'MAR', 'SSD'], mustNot: ['YEM'], official: 'https://au.int/en/member_states/countryprofiles2' },
  { id: 'asean', qid: 'Q7768', slug: 'asean', expect: 11, must: ['IDN', 'TLS'], mustNot: ['AUS', 'PNG'], official: 'https://asean.org/member-states/' },
  { id: 'commonwealth', qid: 'Q7785', slug: 'commonwealth-of-nations', expect: 56, must: ['NGA', 'TUV', 'GBR', 'GAB', 'TGO'], mustNot: ['IRL', 'ZWE'], official: 'https://thecommonwealth.org/our-member-countries' },
  { id: 'oecd', qid: 'Q41550', slug: 'oecd', expect: 38, must: ['LVA', 'CRI', 'COL'], mustNot: ['BRA', 'CUB'], official: 'https://www.oecd.org/en/about/members-partners.html' },
  { id: 'g20', qid: 'Q19771', slug: 'g20', expect: 19, must: ['BRA', 'ZAF', 'IDN'], mustNot: ['ESP', 'NGA'], official: 'https://g20.org/' },
  { id: 'g7', qid: 'Q1764511', slug: 'g7', expect: 7, must: ['CAN', 'JPN', 'ITA'], mustNot: ['RUS'], official: 'https://www.g7italy.it/en/' },
  { id: 'arabLeague', qid: 'Q7172', slug: 'arab-league', expect: 22, must: ['EGY', 'PSE', 'SYR'], mustNot: ['IRN', 'TUR'], official: 'https://www.lasportal.org/' },
  { id: 'councilOfEurope', qid: 'Q8908', slug: 'council-of-europe', expect: 46, must: ['LVA', 'TUR', 'GBR', 'NLD', 'DNK'], mustNot: ['RUS', 'BLR'], official: 'https://www.coe.int/en/web/portal/members-states' },
  { id: 'efta', qid: 'Q166546', slug: 'efta', expect: 4, must: ['CHE', 'ISL', 'LIE', 'NOR'], mustNot: ['SWE'], official: 'https://www.efta.int/about-efta/the-efta-states' },
  { id: 'osce', qid: 'Q81299', slug: 'osce', expect: 57, must: ['LVA', 'USA', 'CAN', 'MNG', 'VAT'], mustNot: ['CUB'], official: 'https://www.osce.org/participating-states' },
  { id: 'nordicCouncil', qid: 'Q146165', slug: 'nordic-council', expect: 5, must: ['DNK', 'FIN', 'ISL', 'NOR', 'SWE'], mustNot: ['EST'], official: 'https://www.norden.org/en/information/nordic-council' },
  { id: 'ecowas', qid: 'Q193272', slug: 'ecowas', expect: 12, must: ['NGA', 'GHA', 'SEN'], mustNot: ['MLI', 'BFA', 'NER'], official: 'https://www.ecowas.int/member-states/' },
  { id: 'apec', qid: 'Q170481', slug: 'apec', expect: 19, must: ['USA', 'CHN', 'PER', 'PNG'], mustNot: ['IND'], official: 'https://www.apec.org/about-us/about-apec/member-economies' },
  { id: 'caricom', qid: 'Q205995', slug: 'caricom', expect: 14, must: ['JAM', 'HTI', 'SUR', 'GUY'], mustNot: ['CUB', 'DOM'], official: 'https://caricom.org/member-states-and-associate-members/' },
  { id: 'opec', qid: 'Q7795', slug: 'opec', expect: 12, must: ['NGA', 'SAU', 'VEN'], mustNot: ['AGO', 'QAT', 'ECU'], official: 'https://www.opec.org/member-countries.html' },
  { id: 'gcc', qid: 'Q217172', slug: 'gulf-cooperation-council', expect: 6, must: ['SAU', 'ARE', 'QAT', 'KWT', 'BHR', 'OMN'], mustNot: ['YEM'], official: 'https://www.gcc-sg.org/en/AboutGCC/MemberStates/Pages/Home.aspx' },
  { id: 'sco', qid: 'Q485207', slug: 'shanghai-cooperation-organisation', expect: 10, must: ['CHN', 'RUS', 'IND', 'IRN', 'BLR'], mustNot: ['MNG'], official: 'https://eng.sectsco.org/' },
  { id: 'pif', qid: 'Q757276', slug: 'pacific-islands-forum', expect: 14, must: ['TUV', 'FJI', 'AUS', 'NZL'], mustNot: ['IDN'], official: 'https://forumsec.org/who-we-are' },
  // Candidates named in the brief that have no single checkable member count.
  { id: 'brics', qid: 'Q243630', slug: 'brics', expect: null, why: 'whether Saudi Arabia is a member is stated differently by BRICS chairs and by Saudi officials, so there is no count to check against', official: 'https://brics.br/en/about-the-brics' },
  { id: 'mercosur', qid: 'Q4264', slug: 'mercosur', expect: null, why: 'Venezuela is suspended and Bolivia is in accession, so "member" has no single checkable count', official: 'https://www.mercosur.int/en/about-mercosur/mercosur-countries/' },
];

// Facts that were looked at and left out, with the reason. Nothing is fetched for these.
export const DROPPED = [
  { id: 'timeZones', what: 'Time zones or UTC offsets', source: 'Wikidata P421', reason: 'Country statements mix standard and daylight-saving offsets, named zones and offsets of single regions, 53 of the 195 have a zone without a UTC offset, and Brazil still lists daylight-saving offsets it abolished in 2019. Not checkable as it stands. The IANA time zone database (public domain) would be the dependable source.' },
  { id: 'populationDensityWb', what: 'Population density per km² of land area', source: 'World Bank EN.POP.DNST', reason: 'The pages already print density as population divided by total area (world-countries). A second density on another base would put two different figures on one sheet.' },
  { id: 'co2Old', what: 'CO2 emissions per capita, old series', source: 'World Bank EN.ATM.CO2E.PC', reason: 'Moved to "WDI Database Archives" (CC BY-NC 4.0) and returns no values. Replaced by EN.GHG.CO2.PC.CE.AR5.' },
  { id: 'wgiPercentile', what: 'Worldwide Governance Indicators, percentile rank', source: 'World Bank CC.PER.RNK and five more', reason: 'Moved to "WDI Database Archives" and returns no values. Replaced by the governance scores GOV_WGI_*.SC.' },
  { id: 'vehicles', what: 'Motor vehicles per 1,000 people', source: 'World Bank IS.VEH.NVEH.P3', reason: 'Only in "Africa Development Indicators" (last updated 2013): 47 of the 195 have a value and none is later than 2010.' },
  { id: 'roads', what: 'Road network length', source: 'World Bank IS.ROD.TOTL.KM', reason: 'Only in "Africa Development Indicators" (last updated 2013): 56 of the 195 have a value and none is later than 2010.' },
  { id: 'coastline', what: 'Coastline length', source: 'Wikidata P5141', reason: 'On 11 country items only. The figure also depends on the scale it is measured at.' },
  { id: 'averageElevation', what: 'Average elevation', source: 'Wikidata P2044', reason: 'On 25 country items only, and not marked as an average.' },
  { id: 'religion', what: 'Religions with shares', source: 'not looked up', reason: 'Not a World Bank indicator. No other source was evaluated in this pass.' },
  { id: 'airports', what: 'Airports', source: 'not looked up', reason: 'Not a World Bank indicator. No other source was evaluated in this pass.' },
  { id: 'climate', what: 'Climate normals', source: 'not looked up', reason: 'Country averages need gridded climate data and a method of their own. Not attempted in this pass.' },
];
