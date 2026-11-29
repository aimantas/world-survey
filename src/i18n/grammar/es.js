// Spanish grammar for sentences that mention a country or a part of the world.
// No imports: the game (browser) and the page builders (Node) load this same file.
//
// Usage follows the RAE (Ortografía 2010, appendix of countries and capitals; Diccionario panhispánico de
// dudas) and Fundéu:
//   - Most country names take no article in running text: «en Letonia», «de Perú», «a Japón». Where the RAE
//     gives the article as optional, (el) Perú, (el) Brasil, (la) Argentina, (la) China, (el) Japón,
//     (el) Ecuador, (el) Canadá, (el) Senegal…, it is left out here: that is the usage Spain and Latin
//     America share.
//   - A few names are not used without it: «el Reino Unido», «los Países Bajos», «la India», «el Líbano»,
//     «las Bahamas», «la República Dominicana»…
//   - de + el and a + el contract: «del Reino Unido», «al Líbano».
//   - In El Salvador the article is part of the name: capital letter and no contraction («de El Salvador»).
//   - With a plural article the verb is plural: «los Estados Unidos tienen», «las Bahamas son».
//
// Every function takes the ISO 3166-1 alpha-3 code and the name as data/names.json gives it, and returns
// the name with what Spanish puts in front of it. A code that is not in the table (a territory, a name
// that was changed in the overrides) is decided from the name itself, so nothing here ever throws.

// The 195 sovereign states, each decided once.
//   m / f            gender, for agreement («Chile está situado», «Francia está situada»)
//   el la los las    the article the name takes in running text
//   *                the article is already part of the name (El Salvador)
const FORMS = {
  // Europe
  ALB: 'f', AND: 'f', AUT: 'f', BLR: 'f', BEL: 'f', BIH: 'f', BGR: 'f', HRV: 'f', CYP: 'm', CZE: 'f',
  DNK: 'f', EST: 'f', FIN: 'f', FRA: 'f', DEU: 'f', GRC: 'f', HUN: 'f', ISL: 'f', IRL: 'f', ITA: 'f',
  LVA: 'f', LIE: 'm', LTU: 'f', LUX: 'm', MLT: 'f', MDA: 'f', MCO: 'm', MNE: 'm', NLD: 'm los', MKD: 'f',
  NOR: 'f', POL: 'f', PRT: 'm', ROU: 'f', RUS: 'f', SMR: 'm', SRB: 'f', SVK: 'f', SVN: 'f', ESP: 'f',
  SWE: 'f', CHE: 'f', UKR: 'f', GBR: 'm el', VAT: 'f la',
  // Asia
  AFG: 'm', ARM: 'f', AZE: 'm', BHR: 'm', BGD: 'm', BTN: 'm', BRN: 'm', KHM: 'f', CHN: 'f', GEO: 'f',
  IND: 'f la', IDN: 'f', IRN: 'm', IRQ: 'm', ISR: 'm', JPN: 'm', JOR: 'f', KAZ: 'm', KWT: 'm', KGZ: 'm',
  LAO: 'm', LBN: 'm el', MYS: 'f', MDV: 'f las', MNG: 'f', MMR: 'f', NPL: 'm', PRK: 'f', OMN: 'm', PAK: 'm',
  PSE: 'f', PHL: 'f', QAT: 'm', SAU: 'f', SGP: 'm', KOR: 'f', LKA: 'f', SYR: 'f', TJK: 'm', THA: 'f',
  TLS: 'm', TUR: 'f', TKM: 'm', ARE: 'm los', UZB: 'm', VNM: 'm', YEM: 'm',
  // Africa
  DZA: 'f', AGO: 'f', BEN: 'm', BWA: 'f', BFA: 'm', BDI: 'm', CPV: 'm', CMR: 'm', CAF: 'f la', TCD: 'm',
  COM: 'f las', COD: 'f la', COG: 'm el', CIV: 'f', DJI: 'm', EGY: 'm', GNQ: 'f', ERI: 'f', SWZ: 'm', ETH: 'f',
  GAB: 'm', GMB: 'f', GHA: 'f', GIN: 'f', GNB: 'f', KEN: 'f', LSO: 'm', LBR: 'f', LBY: 'f', MDG: 'm',
  MWI: 'm', MLI: 'm', MRT: 'f', MUS: 'm', MAR: 'm', MOZ: 'm', NAM: 'f', NER: 'm', NGA: 'f', RWA: 'f',
  STP: 'm', SEN: 'm', SYC: 'f las', SLE: 'f', SOM: 'f', ZAF: 'f', SSD: 'm', SDN: 'm', TZA: 'f', TGO: 'm',
  TUN: 'm', UGA: 'f', ZMB: 'f', ZWE: 'm',
  // The Americas
  ATG: 'f', ARG: 'f', BHS: 'f las', BRB: 'm', BLZ: 'm', BOL: 'f', BRA: 'm', CAN: 'm', CHL: 'm', COL: 'f',
  CRI: 'f', CUB: 'f', DMA: 'f', DOM: 'f la', ECU: 'm', SLV: 'm *', GRD: 'f', GTM: 'f', GUY: 'f', HTI: 'm',
  HND: 'f', JAM: 'f', MEX: 'm', NIC: 'f', PAN: 'm', PRY: 'm', PER: 'm', KNA: 'm', LCA: 'f', VCT: 'm',
  SUR: 'm', TTO: 'm', USA: 'm los', URY: 'm', VEN: 'f',
  // Oceania
  AUS: 'f', FJI: 'm', KIR: 'm', MHL: 'f las', FSM: 'f', NRU: 'm', NZL: 'f', PLW: 'm', PNG: 'f', WSM: 'f',
  SLB: 'f las', TON: 'f', TUV: 'm', VUT: 'm',
  // Territories the atlas names (never asked in the game) whose form the name alone does not give.
  BMU: 'f las',
};

// A name that begins with a common noun takes that noun's article whatever its code: «la República Checa»
// if Chequia is ever spelled out, «la República del Congo» if the Congo is, «las Islas Malvinas», «la Isla
// de Man», «el Sáhara Occidental», «la Antártida».
const HEADS = [
  [/^(República|Federación|Confederación|Mancomunidad|Ciudad|Isla|Polinesia|Antártida)(?= |$)/, 'f', 'la'],
  [/^Islas(?= |$)/, 'f', 'las'],
  [/^(Reino|Principado|Estado|Territorio|Glaciar|Sáhara)(?= |$)/, 'm', 'el'],
  [/^(Estados|Emiratos|Países|Territorios)(?= |$)/, 'm', 'los'],
];
const FIXED = /^(El|La|Los|Las) /;
const FIXED_FORM = { El: ['m', false], La: ['f', false], Los: ['m', true], Las: ['f', true] };
// Gender of a name the table does not have: an unstressed final -a (or -as) is feminine, the rest masculine.
const guessGender = (name) => (/[a]s?$/.test(name) ? 'f' : 'm');

// How a country name behaves: { article, fixed, gender, plural }.
//   article   '' | 'el' | 'la' | 'los' | 'las'   to write before the name in running text
//   fixed     true when the name already begins with its article (El Salvador)
//   gender    'm' | 'f'
//   plural    true when the verb goes in the plural («los Países Bajos son»)
export function form(iso3, name = '') {
  const text = String(name);
  const fixed = text.match(FIXED);
  if (fixed) return { article: '', fixed: true, gender: FIXED_FORM[fixed[1]][0], plural: FIXED_FORM[fixed[1]][1] };
  const head = HEADS.find(([match]) => match.test(text));
  if (head) return { article: head[2], fixed: false, gender: head[1], plural: head[2] === 'los' || head[2] === 'las' };
  const known = FORMS[iso3];
  if (!known) return { article: '', fixed: false, gender: guessGender(text), plural: false };
  const [gender, article = ''] = known.split(' ');
  if (article === '*') return { article: '', fixed: true, gender, plural: false };
  return { article, fixed: false, gender, plural: article === 'los' || article === 'las' };
}

export const article = (iso3, name) => form(iso3, name).article;
export const gender = (iso3, name) => form(iso3, name).gender;
export const isPlural = (iso3, name) => form(iso3, name).plural;

// «el Reino Unido», «la India», «los Estados Unidos», «Letonia», «El Salvador»: the name as it stands in
// a sentence, after a verb or a preposition that does not contract (con, en, por, sobre, entre, hasta).
export function nomCountry(iso3, name) {
  const a = article(iso3, name);
  return a ? `${a} ${name}` : String(name);
}
// The same at the start of a sentence: «El Reino Unido», «Los Países Bajos», «Letonia».
export function startCountry(iso3, name) {
  const text = nomCountry(iso3, name);
  return text.charAt(0).toLocaleUpperCase('es') + text.slice(1);
}

// de + article without the name, for a sentence that is set in two pieces («¿Cuál es la capital del» /
// «Reino Unido?»): 'de' | 'del' | 'de la' | 'de los' | 'de las'.
export function ofArticle(iso3, name) {
  const a = article(iso3, name);
  return a === 'el' ? 'del' : a ? `de ${a}` : 'de';
}
// a + article without the name: 'a' | 'al' | 'a la' | 'a los' | 'a las'.
export function toArticle(iso3, name) {
  const a = article(iso3, name);
  return a === 'el' ? 'al' : a ? `a ${a}` : 'a';
}

// «del Reino Unido», «de la India», «de los Países Bajos», «de Letonia», «de El Salvador».
export const ofCountry = (iso3, name) => `${ofArticle(iso3, name)} ${name}`;
// «al Reino Unido», «a la India», «a Letonia», «a El Salvador».
export const toCountry = (iso3, name) => `${toArticle(iso3, name)} ${name}`;
// «en el Reino Unido», «en los Estados Unidos», «en Letonia».
export const inCountry = (iso3, name) => `en ${nomCountry(iso3, name)}`;
// «con el Reino Unido», «con Letonia».
export const withCountry = (iso3, name) => `con ${nomCountry(iso3, name)}`;

// A verb that agrees with the country as subject: verb('USA', 'Estados Unidos', 'tiene', 'tienen').
export const verb = (iso3, name, singular, plural) => (isPlural(iso3, name) ? plural : singular);
// A regular adjective in -o that agrees with the country: adjective('FRA', 'Francia', 'situad') gives
// «situada»; for the Netherlands «situados», for the Bahamas «situadas».
export function adjective(iso3, name, stem) {
  const f = form(iso3, name);
  return `${stem}${f.gender === 'f' ? 'a' : 'o'}${f.plural ? 's' : ''}`;
}

const AND = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' });
// «Chile, Bolivia y el Reino Unido»: names as they stand in a sentence, joined as Spanish joins them
// (y becomes e before i-: «Francia e Italia»). `first` puts a contracting preposition before the list:
// listCountries(codes, names, 'a') gives «al Reino Unido, Francia y la India».
export function listCountries(iso3s = [], names = [], first = '') {
  const items = names.map((name, i) => {
    if (i === 0 && first === 'a') return toCountry(iso3s[i], name);
    if (i === 0 && first === 'de') return ofCountry(iso3s[i], name);
    return nomCountry(iso3s[i], name);
  });
  return AND.format(items);
}

// ---------- Regions and subregions ----------
// Keyed by the English id of data/countries.json. Only two take an article: «el Caribe» and «el Sudeste
// Asiático» («en el Caribe», «del Sudeste Asiático»); the Antarctic is «la Antártida». The continents take
// none: «de Europa», «de África», «de América».
const PLACE_ARTICLE = { Caribbean: 'el', 'South-Eastern Asia': 'el', Antarctic: 'la' };

export function nomPlace(id, name) {
  const a = PLACE_ARTICLE[id];
  return a ? `${a} ${name}` : String(name);
}
export function ofPlace(id, name) {
  const a = PLACE_ARTICLE[id];
  return a === 'el' ? `del ${name}` : a ? `de ${a} ${name}` : `de ${name}`;
}
export const inPlace = (id, name) => `en ${nomPlace(id, name)}`;

// The five regions and the whole world, for the text that gets only the English id (the route titles).
// They match data/names.json; a name handed in by the caller wins.
export const REGION_NAMES = { Europe: 'Europa', Asia: 'Asia', Africa: 'África', Americas: 'América', Oceania: 'Oceanía', World: 'Mundo' };
export const regionName = (region, given) => given || REGION_NAMES[region] || String(region || '');

// ---------- Gentilicios ----------
// The demonym of each of the 195, as the RAE's list of countries gives it (Ortografía 2010, appendix), with
// Fundéu for the names that list does not have. 'masculine|feminine', or one form when both are the same.
// Lower case, as Spanish writes them.
const DEMONYMS = {
  AFG: 'afgano|afgana', ALB: 'albanés|albanesa', DZA: 'argelino|argelina', AND: 'andorrano|andorrana', AGO: 'angoleño|angoleña',
  ATG: 'antiguano|antiguana', ARG: 'argentino|argentina', ARM: 'armenio|armenia', AUS: 'australiano|australiana', AUT: 'austriaco|austriaca',
  AZE: 'azerbaiyano|azerbaiyana', BHS: 'bahameño|bahameña', BHR: 'bareiní', BGD: 'bangladesí', BRB: 'barbadense',
  BLR: 'bielorruso|bielorrusa', BEL: 'belga', BLZ: 'beliceño|beliceña', BEN: 'beninés|beninesa', BTN: 'butanés|butanesa',
  BOL: 'boliviano|boliviana', BIH: 'bosnio|bosnia', BWA: 'botsuano|botsuana', BRA: 'brasileño|brasileña', BRN: 'bruneano|bruneana',
  BGR: 'búlgaro|búlgara', BFA: 'burkinés|burkinesa', BDI: 'burundés|burundesa', KHM: 'camboyano|camboyana', CMR: 'camerunés|camerunesa',
  CAN: 'canadiense', CPV: 'caboverdiano|caboverdiana', CAF: 'centroafricano|centroafricana', TCD: 'chadiano|chadiana', CHL: 'chileno|chilena',
  CHN: 'chino|china', COL: 'colombiano|colombiana', COM: 'comorense', CRI: 'costarricense', HRV: 'croata',
  CUB: 'cubano|cubana', CYP: 'chipriota', CZE: 'checo|checa', DNK: 'danés|danesa', DJI: 'yibutiano|yibutiana',
  DMA: 'dominiqués|dominiquesa', DOM: 'dominicano|dominicana', COD: 'congoleño|congoleña', ECU: 'ecuatoriano|ecuatoriana', EGY: 'egipcio|egipcia',
  SLV: 'salvadoreño|salvadoreña', GNQ: 'ecuatoguineano|ecuatoguineana', ERI: 'eritreo|eritrea', EST: 'estonio|estonia', SWZ: 'suazi',
  ETH: 'etíope', FJI: 'fiyiano|fiyiana', FIN: 'finlandés|finlandesa', FRA: 'francés|francesa', GAB: 'gabonés|gabonesa',
  GMB: 'gambiano|gambiana', GEO: 'georgiano|georgiana', DEU: 'alemán|alemana', GHA: 'ghanés|ghanesa', GRC: 'griego|griega',
  GRD: 'granadino|granadina', GTM: 'guatemalteco|guatemalteca', GIN: 'guineano|guineana', GNB: 'guineano|guineana', GUY: 'guyanés|guyanesa',
  HTI: 'haitiano|haitiana', HND: 'hondureño|hondureña', HUN: 'húngaro|húngara', ISL: 'islandés|islandesa', IND: 'indio|india',
  IDN: 'indonesio|indonesia', IRN: 'iraní', IRQ: 'iraquí', IRL: 'irlandés|irlandesa', ISR: 'israelí',
  ITA: 'italiano|italiana', CIV: 'marfileño|marfileña', JAM: 'jamaicano|jamaicana', JPN: 'japonés|japonesa', JOR: 'jordano|jordana',
  KAZ: 'kazajo|kazaja', KEN: 'keniano|keniana', KIR: 'kiribatiano|kiribatiana', KWT: 'kuwaití', KGZ: 'kirguís',
  LAO: 'laosiano|laosiana', LVA: 'letón|letona', LBN: 'libanés|libanesa', LSO: 'lesotense', LBR: 'liberiano|liberiana',
  LBY: 'libio|libia', LIE: 'liechtensteiniano|liechtensteiniana', LTU: 'lituano|lituana', LUX: 'luxemburgués|luxemburguesa', MDG: 'malgache',
  MWI: 'malauí', MYS: 'malasio|malasia', MDV: 'maldivo|maldiva', MLI: 'maliense', MLT: 'maltés|maltesa',
  MHL: 'marshalés|marshalesa', MRT: 'mauritano|mauritana', MUS: 'mauriciano|mauriciana', MEX: 'mexicano|mexicana', FSM: 'micronesio|micronesia',
  MDA: 'moldavo|moldava', MCO: 'monegasco|monegasca', MNG: 'mongol|mongola', MNE: 'montenegrino|montenegrina', MAR: 'marroquí',
  MOZ: 'mozambiqueño|mozambiqueña', MMR: 'birmano|birmana', NAM: 'namibio|namibia', NRU: 'nauruano|nauruana', NPL: 'nepalí',
  NLD: 'neerlandés|neerlandesa', NZL: 'neozelandés|neozelandesa', NIC: 'nicaragüense', NER: 'nigerino|nigerina', NGA: 'nigeriano|nigeriana',
  PRK: 'norcoreano|norcoreana', MKD: 'macedonio|macedonia', NOR: 'noruego|noruega', OMN: 'omaní', PAK: 'pakistaní',
  PLW: 'palauano|palauana', PSE: 'palestino|palestina', PAN: 'panameño|panameña', PNG: 'papú', PRY: 'paraguayo|paraguaya',
  PER: 'peruano|peruana', PHL: 'filipino|filipina', POL: 'polaco|polaca', PRT: 'portugués|portuguesa', QAT: 'catarí',
  COG: 'congoleño|congoleña', ROU: 'rumano|rumana', RUS: 'ruso|rusa', RWA: 'ruandés|ruandesa', KNA: 'sancristobaleño|sancristobaleña',
  LCA: 'santalucense', VCT: 'sanvicentino|sanvicentina', WSM: 'samoano|samoana', SMR: 'sanmarinense', STP: 'santotomense',
  SAU: 'saudí', SEN: 'senegalés|senegalesa', SRB: 'serbio|serbia', SYC: 'seychellense', SLE: 'sierraleonés|sierraleonesa',
  SGP: 'singapurense', SVK: 'eslovaco|eslovaca', SVN: 'esloveno|eslovena', SLB: 'salomonense', SOM: 'somalí',
  ZAF: 'sudafricano|sudafricana', KOR: 'surcoreano|surcoreana', SSD: 'sursudanés|sursudanesa', ESP: 'español|española', LKA: 'esrilanqués|esrilanquesa',
  SDN: 'sudanés|sudanesa', SUR: 'surinamés|surinamesa', SWE: 'sueco|sueca', CHE: 'suizo|suiza', SYR: 'sirio|siria',
  TJK: 'tayiko|tayika', TZA: 'tanzano|tanzana', THA: 'tailandés|tailandesa', TLS: 'timorense', TGO: 'togolés|togolesa',
  TON: 'tongano|tongana', TTO: 'trinitense', TUN: 'tunecino|tunecina', TUR: 'turco|turca', TKM: 'turcomano|turcomana',
  TUV: 'tuvaluano|tuvaluana', UGA: 'ugandés|ugandesa', UKR: 'ucraniano|ucraniana', ARE: 'emiratí', GBR: 'británico|británica',
  USA: 'estadounidense', URY: 'uruguayo|uruguaya', UZB: 'uzbeko|uzbeka', VUT: 'vanuatuense', VAT: 'vaticano|vaticana',
  VEN: 'venezolano|venezolana', VNM: 'vietnamita', YEM: 'yemení', ZMB: 'zambiano|zambiana', ZWE: 'zimbabuense',
};
// { m, f } for one country, or null when the table has none (a territory).
export function demonymForms(iso3) {
  const row = DEMONYMS[iso3];
  if (!row) return null;
  const [m, f = m] = row.split('|');
  return { m, f };
}
// «cubano / cubana», «canadiense»: the demonym as a fact row prints it, or '' when unknown.
export function demonym(iso3) {
  const d = demonymForms(iso3);
  return d ? (d.m === d.f ? d.m : `${d.m} / ${d.f}`) : '';
}

// ---------- Seas and oceans ----------
// The names of Natural Earth's 1:50m marine areas (the labels on the maps and the water at an antipode), by
// their English name. A label starts with a capital («Mar Caribe»); in a sentence the common noun goes in
// lower case with its article («en el mar Caribe»): inWater() and nomWater() do that.
const WATERS = {
  'Adriatic Sea': 'Mar Adriático', 'Aegean Sea': 'Mar Egeo', 'Amazon River': 'Río Amazonas', 'Amundsen Gulf': 'Golfo de Amundsen',
  'Amundsen Sea': 'Mar de Amundsen', 'Andaman Sea': 'Mar de Andamán', 'Arabian Sea': 'Mar Arábigo', 'Arafura Sea': 'Mar de Arafura',
  'Arctic Ocean': 'Océano Ártico', 'Baffin Bay': 'Bahía de Baffin', 'Bahía de Campeche': 'Bahía de Campeche', 'Balearic Sea': 'Mar Balear',
  'Baltic Sea': 'Mar Báltico', 'Banda Sea': 'Mar de Banda', 'Barents Sea': 'Mar de Barents', 'Bay of Bengal': 'Golfo de Bengala',
  'Bay of Biscay': 'Golfo de Vizcaya', 'Bay of Fundy': 'Bahía de Fundy', 'Bay of Plenty': 'Bahía de Plenty', 'Beaufort Sea': 'Mar de Beaufort',
  'Bellingshausen Sea': 'Mar de Bellingshausen', 'Bering Sea': 'Mar de Bering', 'Bismarck Sea': 'Mar de Bismarck', 'Black Sea': 'Mar Negro',
  'Bo Hai': 'Mar de Bohai', 'Bristol Bay': 'Bahía de Bristol', 'Bristol Channel': 'Canal de Bristol', 'Caribbean Sea': 'Mar Caribe',
  'Caspian Sea': 'Mar Caspio', 'Celebes Sea': 'Mar de Célebes', 'Ceram Sea': 'Mar de Ceram', 'Chesapeake Bay': 'Bahía de Chesapeake',
  'Chukchi Sea': 'Mar de Chukotka', 'Columbia River': 'Río Columbia', 'Cook Inlet': 'Ensenada de Cook', 'Coral Sea': 'Mar del Coral',
  'Davis Strait': 'Estrecho de Davis', 'Drake Passage': 'Pasaje de Drake', 'East China Sea': 'Mar de la China Oriental', 'English Channel': 'Canal de la Mancha',
  'Golfe du Lion': 'Golfo de León', 'Golfo San Jorge': 'Golfo San Jorge', 'Golfo de California': 'Golfo de California', 'Golfo de Panamá': 'Golfo de Panamá',
  'Great Australian Bight': 'Gran Bahía Australiana', 'Great Barrier Reef': 'Gran Barrera de Coral', 'Greenland Sea': 'Mar de Groenlandia', 'Gulf of Aden': 'Golfo de Adén',
  'Gulf of Alaska': 'Golfo de Alaska', 'Gulf of Bothnia': 'Golfo de Botnia', 'Gulf of Carpentaria': 'Golfo de Carpentaria', 'Gulf of Finland': 'Golfo de Finlandia',
  'Gulf of Guinea': 'Golfo de Guinea', 'Gulf of Honduras': 'Golfo de Honduras', 'Gulf of Kutch': 'Golfo de Kutch', 'Gulf of Maine': 'Golfo de Maine',
  'Gulf of Mannar': 'Golfo de Mannar', 'Gulf of Mexico': 'Golfo de México', 'Gulf of Oman': 'Golfo de Omán', 'Gulf of Saint Lawrence': 'Golfo de San Lorenzo',
  'Gulf of Thailand': 'Golfo de Tailandia', 'Gulf of Tonkin': 'Golfo de Tonkín', 'Hudson Bay': 'Bahía de Hudson', 'Hudson Strait': 'Estrecho de Hudson',
  'Indian Ocean': 'Océano Índico', 'Inner Sea': 'Mar Interior', 'Inner Seas': 'Mares Interiores', 'Ionian Sea': 'Mar Jónico',
  'Irish Sea': 'Mar de Irlanda', 'James Bay': 'Bahía de James', 'Java Sea': 'Mar de Java', 'Kara Sea': 'Mar de Kara',
  'Korea Strait': 'Estrecho de Corea', 'Labrador Sea': 'Mar del Labrador', 'Laccadive Sea': 'Mar de Laquedivas', 'Laptev Sea': 'Mar de Láptev',
  'Luzon Strait': 'Estrecho de Luzón', 'Makassar Strait': 'Estrecho de Macasar', 'Mediterranean Sea': 'Mar Mediterráneo', 'Melville Bay': 'Bahía de Melville',
  'Molucca Sea': 'Mar de las Molucas', 'Mozambique Channel': 'Canal de Mozambique', 'North Atlantic Ocean': 'Océano Atlántico Norte', 'North Pacific Ocean': 'Océano Pacífico Norte',
  'North Sea': 'Mar del Norte', 'Norwegian Sea': 'Mar de Noruega', 'Persian Gulf': 'Golfo Pérsico', 'Philippine Sea': 'Mar de Filipinas',
  'Red Sea': 'Mar Rojo', 'Ross Sea': 'Mar de Ross', 'Río de la Plata': 'Río de la Plata', 'Southern Ocean': 'Océano Antártico',
  'Sargasso Sea': 'Mar de los Sargazos', 'Scotia Sea': 'Mar de Scotia', 'Sea of Japan': 'Mar del Japón', 'Sea of Okhotsk': 'Mar de Ojotsk',
  'Shelikhova Gulf': 'Golfo de Shelijov', 'Solomon Sea': 'Mar de Salomón', 'South Atlantic Ocean': 'Océano Atlántico Sur', 'South China Sea': 'Mar de la China Meridional',
  'South Pacific Ocean': 'Océano Pacífico Sur', 'Strait of Gibraltar': 'Estrecho de Gibraltar', 'Strait of Malacca': 'Estrecho de Malaca', 'Strait of Singapore': 'Estrecho de Singapur',
  'Straits of Florida': 'Estrecho de Florida', 'Sulu Sea': 'Mar de Joló', 'Taiwan Strait': 'Estrecho de Taiwán', 'Tasman Sea': 'Mar de Tasmania',
  'The North Western Passages': 'Paso del Noroeste', 'Timor Sea': 'Mar de Timor', 'Tyrrhenian Sea': 'Mar Tirreno', 'Ungava Bay': 'Bahía de Ungava',
  'Viscount Melville Sound': 'Estrecho del Vizconde Melville', 'Weddell Sea': 'Mar de Weddell', 'White Sea': 'Mar Blanco', 'Yangtze River': 'Río Yangtsé',
  'Yellow Sea': 'Mar Amarillo',
};
const WATERS_BY_KEY = new Map(Object.entries(WATERS).map(([en, es]) => [en.toLowerCase(), es]));
// The Spanish label of a sea or ocean by its English name; a name the table does not have comes back as given.
export const waterName = (en) => WATERS_BY_KEY.get(String(en ?? '').toLowerCase()) ?? String(en ?? '');
// A label inside a sentence: «el océano Pacífico Sur», «la bahía de Hudson», «los mares Interiores».
export function nomWater(label) {
  const text = String(label);
  const a = /^(Bahía|Gran Bahía|Gran Barrera|Ensenada)(?= |$)/.test(text) ? 'la' : /^Mares(?= |$)/.test(text) ? 'los' : 'el';
  const known = /^(Océano|Mar|Mares|Golfo|Bahía|Gran|Estrecho|Canal|Pasaje|Paso|Río|Ensenada)(?= |$)/.test(text);
  return `${a} ${known ? text.charAt(0).toLocaleLowerCase('es') + text.slice(1) : text}`;
}
// «en el océano Pacífico Sur», «en la bahía de Hudson».
export const inWater = (label) => `en ${nomWater(label)}`;

// ---------- Idiomas ----------
// Language names are masculine and take «el» («el español», «el quechua»), except the few that are named
// with «lengua» or «lenguas» («la lengua de señas de Nueva Zelanda», «las lenguas joisanas»).
export function languageForm(name) {
  const text = String(name);
  if (/^lenguas /i.test(text)) return { article: 'las', plural: true };
  if (/^lengua /i.test(text)) return { article: 'la', plural: false };
  return { article: 'el', plural: false };
}
// «el español», «la lengua de señas de Nueva Zelanda».
export const nomLanguage = (name) => `${languageForm(name).article} ${name}`;
// «del español», «de la lengua de señas de Nueva Zelanda».
export const ofLanguage = (name) => (languageForm(name).article === 'el' ? `del ${name}` : `de ${languageForm(name).article} ${name}`);

// ---------- Monedas ----------
// Currency names are masculine («el euro», «el dólar estadounidense», «el peso») except those whose first
// word is one of these: «la libra esterlina», «la corona danesa», «la rupia india», «la lira turca»…
const FEMININE_CURRENCY = /^(libra|corona|rupia|lira|leva|grivna|leona|rufiya|dobra|peseta)(?= |$)/i;
export const currencyArticle = (name) => (FEMININE_CURRENCY.test(String(name)) ? 'la' : 'el');
// «el euro», «la libra esterlina».
export const nomCurrency = (name) => `${currencyArticle(name)} ${name}`;

// ---------- y / e ----------
// The conjunction before a name: «e» when the next word starts with the sound i («Francia e Italia», «Irán e
// Irak»), «y» otherwise, also before a diphthong («y Hierro») and before an article («y la India»).
export const andWord = (next) => (/^(hi|i)(?![aeoáéó])/i.test(String(next).replace(/<[^>]*>/g, '').trim()) ? 'e' : 'y');
// «u» before a name that starts with the sound o («Catar u Omán»), «o» otherwise.
export const orWord = (next) => (/^h?o/i.test(String(next).replace(/<[^>]*>/g, '').trim()) ? 'u' : 'o');
