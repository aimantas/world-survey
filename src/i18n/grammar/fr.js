// World Survey: French grammar for place names. No imports, no DOM: the game (src/i18n/fr.js, in the
// browser) and the page builders (Node) both load this file.
//
// A French sentence that names a country needs to know four things about it: its gender, whether it is
// plural, whether its name takes an article at all, and whether that article elides. They are fixed here
// per ISO 3166-1 alpha-3 code, following the usage of the Commission nationale de toponymie (CNT) and of
// the ministère de l'Europe et des Affaires étrangères. The name itself is never written here: every
// function takes the localised name (data/names.json) and only puts the right words in front of it.
//
//   nomCountry('FRA', 'France')        la France          nomCountry('CUB', 'Cuba')      Cuba
//   ofCountry('BRA', 'Brésil')         du Brésil          ofCountry('ITA', 'Italie')     de l’Italie
//   inCountry('USA', 'États-Unis')     aux États-Unis     inCountry('IRN', 'Iran')       en Iran
//   toCountry('FRA', 'France')         à la France        thanCountry('ISR', 'Israël')   qu’Israël
//
// An optional third argument wraps the name alone, so markup never swallows the article:
//   ofCountry('PER', 'Pérou', (n) => `<b>${n}</b>`)       du <b>Pérou</b>
//
// A code that is not in the table gets the article-less forms ("X", "de X" or "d’X", "à X"): right for
// most small territories, and the reason every one of the 195 countries and 47 territories of
// data/countries.json is listed. hasCountry(iso3) tells a sentence whether it may rely on the forms.

// One row per class: the words that go in front of the name.
//   nom  subject or object          of   after "de"        in   where something is or goes ("in", "to")
//   to   after "à" ("face à")       than after "que"
const CLASSES = {
  // la France · de la France · en France
  f: { gender: 'f', plural: false, article: true, nom: 'la ', of: 'de la ', in: 'en ', to: 'à la ', than: 'que la ' },
  // l’Italie · de l’Italie · en Italie
  fv: { gender: 'f', plural: false, article: true, nom: 'l’', of: 'de l’', in: 'en ', to: 'à l’', than: 'que l’' },
  // la Barbade · de la Barbade · à la Barbade (islands that keep their article after "à")
  fa: { gender: 'f', plural: false, article: true, nom: 'la ', of: 'de la ', in: 'à la ', to: 'à la ', than: 'que la ' },
  // l’Île de Man · de l’Île de Man · à l’Île de Man
  fav: { gender: 'f', plural: false, article: true, nom: 'l’', of: 'de l’', in: 'à l’', to: 'à l’', than: 'que l’' },
  // le Brésil · du Brésil · au Brésil
  m: { gender: 'm', plural: false, article: true, nom: 'le ', of: 'du ', in: 'au ', to: 'au ', than: 'que le ' },
  // l’Iran · de l’Iran · en Iran
  mv: { gender: 'm', plural: false, article: true, nom: 'l’', of: 'de l’', in: 'en ', to: 'à l’', than: 'que l’' },
  // les États-Unis · des États-Unis · aux États-Unis
  mp: { gender: 'm', plural: true, article: true, nom: 'les ', of: 'des ', in: 'aux ', to: 'aux ', than: 'que les ' },
  // les Philippines · des Philippines · aux Philippines
  fp: { gender: 'f', plural: true, article: true, nom: 'les ', of: 'des ', in: 'aux ', to: 'aux ', than: 'que les ' },
  // No article. Monaco · de Monaco · à Monaco
  xm: { gender: 'm', plural: false, article: false, nom: '', of: 'de ', in: 'à ', to: 'à ', than: 'que ' },
  // Cuba · de Cuba · à Cuba
  xf: { gender: 'f', plural: false, article: false, nom: '', of: 'de ', in: 'à ', to: 'à ', than: 'que ' },
  // Oman · d’Oman · à Oman
  xmv: { gender: 'm', plural: false, article: false, nom: '', of: 'd’', in: 'à ', to: 'à ', than: 'qu’' },
  // Antigua-et-Barbuda · d’Antigua-et-Barbuda · à Antigua-et-Barbuda
  xfv: { gender: 'f', plural: false, article: false, nom: '', of: 'd’', in: 'à ', to: 'à ', than: 'qu’' },
  // Israël · d’Israël · en Israël; Haïti · d’Haïti · en Haïti
  xme: { gender: 'm', plural: false, article: false, nom: '', of: 'd’', in: 'en ', to: 'à ', than: 'qu’' },
};

// The 195 countries of the game, each decided on its French short name.
const COUNTRIES = {
  f: 'BEL BGR BIH BLR BOL CAF CHE CHN CIV COD COG COL CZE DOM FIN FRA FSM GEO GIN GMB GNB GNQ GRC HRV HUN JAM JOR '
    + 'KOR LBY LTU LVA MDA MKD MMR MNG MRT MYS NAM NOR NZL PNG POL PRK PSE ROU RUS SLE SOM SRB SVK SVN SWE SYR THA '
    + 'TUN TUR TZA ZMB',
  fv: 'ALB AND ARG ARM AUS AUT DEU DZA EGY ERI ESP EST ETH IDN IND IRL ISL ITA SAU UKR ZAF',
  // la Barbade, la Dominique, la Grenade, la Trinité-et-Tobago
  fa: 'BRB DMA GRD TTO',
  m: 'BDI BEN BFA BGD BLZ BRA BRN BTN BWA CAN CHL CMR CPV CRI DNK GAB GBR GHA GTM GUY HND JPN KAZ KEN KGZ KHM KWT '
    + 'LAO LBN LBR LIE LKA LSO LUX MAR MEX MLI MNE MOZ MWI NER NGA NIC NPL PAK PAN PER PRT PRY QAT RWA SDN SEN SLV '
    + 'SSD SUR TCD TGO TJK TKM TLS VAT VEN VNM VUT YEM ZWE',
  mv: 'AFG AGO AZE ECU IRN IRQ SWZ UGA URY UZB',
  // les Émirats arabes unis, les Pays-Bas, les États-Unis
  mp: 'ARE NLD USA',
  // les Bahamas, les Comores, les Fidji, les Kiribati, les Maldives, les Îles Marshall, les Philippines,
  // les Palaos, les Îles Salomon, les Seychelles, les Tonga, les Tuvalu, les Samoa
  fp: 'BHS COM FJI KIR MDV MHL PHL PLW SLB SYC TON TUV WSM',
  // Bahreïn, Djibouti, Saint-Christophe-et-Niévès, Monaco, Singapour, Saint-Marin, Saint-Vincent-et-les-Grenadines
  xm: 'BHR DJI KNA MCO SGP SMR VCT',
  // Cuba, Chypre, Sainte-Lucie, Madagascar, Malte, Maurice, Nauru, Sao Tomé-et-Principe
  xf: 'CUB CYP LCA MDG MLT MUS NRU STP',
  xmv: 'OMN',
  xfv: 'ATG',
  xme: 'HTI ISR',
};

// The other places of data/countries.json: territories a player can tap in the atlas or pick by mistake.
const TERRITORIES = {
  f: 'NCL PYF SGS',
  fav: 'IMN NFK',
  m: 'ESH GRL IOT KAS SOL XKX',
  mv: 'ATA',
  mp: 'IOA',
  fp: 'ALA ASM ATC ATF BMU COK CYM FLK FRO HMD MNP PCN TCA VGB VIR',
  xm: 'BLM CUW GUM HKG MAC MAF MSR PRI SPM SXM TWN WLF',
  xf: 'CYN GGY JEY NIU SHN',
  xfv: 'ABW AIA',
};

const index = (table) => {
  const out = {};
  for (const [id, codes] of Object.entries(table)) for (const iso3 of codes.split(/\s+/).filter(Boolean)) out[iso3] = id;
  return out;
};
const COUNTRY_CLASS = index(COUNTRIES);
const PLACE_CLASS = { ...index(TERRITORIES), ...COUNTRY_CLASS };

// A country whose name in data/names.json is not the one its class was decided on (the Congo as
// "Congo" rather than "République du Congo", Birmanie as "Myanmar") still gets the right words.
const BY_NAME = {
  Congo: 'm', 'Congo-Brazzaville': 'm', 'Congo-Kinshasa': 'm', Myanmar: 'm', Centrafrique: 'f', 'Bélarus': 'm',
  Swaziland: 'm', 'Timor-Leste': 'm', Burkina: 'm', Moldova: 'f', 'Cabo Verde': 'xm', 'Saint-Siège': 'm',
  Marshall: 'fp', Salomon: 'fp', 'Sint Maarten': 'xm', 'Géorgie du Sud': 'f',
};

const VOWEL = /^[aeiouàâäéèêëîïôöùûüœæ]/i;

function classId(iso3, name) {
  const n = String(name ?? '').trim();
  if (n) {
    if (BY_NAME[n]) return BY_NAME[n];
    if (/^République\s/.test(n)) return 'f';
    if (/^Îles\s/.test(n)) return 'fp';
  }
  return PLACE_CLASS[iso3] || null;
}

// The forms of a place this file does not know: no article, "de" elided in front of a vowel.
const unknown = (name) => {
  const v = VOWEL.test(String(name ?? '').trim());
  return { gender: 'm', plural: false, article: false, nom: '', of: v ? 'd’' : 'de ', in: 'à ', to: 'à ', than: v ? 'qu’' : 'que ', known: false };
};

// Everything French needs to know about a country: { gender: 'm' | 'f', plural, article, known } plus the
// words that go in front of the name for each use (nom, of, in, to, than).
export function countryGrammar(iso3, name) {
  const id = classId(iso3, name);
  return id ? { ...CLASSES[id], known: true } : unknown(name);
}

// True when the code is in the table, so the forms are decided rather than guessed.
export const hasCountry = (iso3) => Boolean(PLACE_CLASS[iso3]);

const form = (use) => (iso3, name, wrap) => `${countryGrammar(iso3, name)[use]}${wrap ? wrap(name) : name}`;

// "la France", "le Brésil", "l’Italie", "les États-Unis", "Cuba": the name as a subject or an object.
export const nomCountry = form('nom');
// "de la France", "du Brésil", "de l’Italie", "des États-Unis", "de Cuba", "d’Israël": after "de".
export const ofCountry = form('of');
// "en France", "au Brésil", "en Iran", "aux États-Unis", "à Cuba", "en Israël", "à la Barbade": in or to.
export const inCountry = form('in');
// "à la France", "au Brésil", "à l’Italie", "aux États-Unis", "à Cuba": after "à" ("face à", "comparé à").
export const toCountry = form('to');
// "que la France", "que le Brésil", "que l’Italie", "qu’Israël": the second half of a comparison.
export const thanCountry = form('than');

// The words in front of the name alone, for a sentence that sets them apart from it:
// nomArticle('ITA', 'Italie') is "l’", nomArticle('PER', 'Pérou') is "le ", nomArticle('CUB', 'Cuba') is "".
export const nomArticle = (iso3, name) => countryGrammar(iso3, name).nom;

// True for "les États-Unis", "les Philippines": the verb takes the plural.
export const isPluralCountry = (iso3, name) => countryGrammar(iso3, name).plural;

// An adjective or a participle agreed with the country: agree('FRA', 'France', ['situé', 'située',
// 'situés', 'situées']) is "située". The forms are masculine, feminine, masculine plural, feminine plural.
export function agree(iso3, name, [m, f, mp, fp]) {
  const g = countryGrammar(iso3, name);
  if (g.plural) return g.gender === 'f' ? fp : mp;
  return g.gender === 'f' ? f : m;
}

// ---------- Regions and subregions ----------
// Keyed by the English id of data/countries.json. `of` is the "de" of "les pays d’Europe", without an
// article; `in` is where a country lies ("en Europe", "dans les Caraïbes"); `nom` is the name as a subject.
// The names are the ones of data/names.json after tools/i18n/overrides/fr.json; they serve a caller that
// has the id alone (the route texts).

const V = { nom: 'l’', of: 'd’', in: 'en ', plural: false };
const C = { nom: 'la ', of: 'de ', in: 'en ', plural: false };
const P = { nom: 'les ', of: 'des ', in: 'dans les ', plural: true };
const PLACES = {
  World: { name: 'Monde', nom: 'le ', of: 'du ', in: 'dans le ', plural: false },
  Europe: { name: 'Europe', ...V },
  Asia: { name: 'Asie', ...V },
  Africa: { name: 'Afrique', ...V },
  // « l’Amérique » is the continent in French. A caller that still passes « Amériques » gets the plural forms.
  Americas: { name: 'Amérique', ...V },
  Oceania: { name: 'Océanie', ...V },
  Antarctic: { name: 'Antarctique', nom: 'l’', of: 'de l’', in: 'en ', plural: false },
  'Western Europe': { name: 'Europe de l’Ouest', ...V },
  'Northern Europe': { name: 'Europe du Nord', ...V },
  'Southern Europe': { name: 'Europe du Sud', ...V },
  'Central Europe': { name: 'Europe centrale', ...V },
  'Southeast Europe': { name: 'Europe du Sud-Est', ...V },
  'Eastern Europe': { name: 'Europe de l’Est', ...V },
  'Eastern Asia': { name: 'Asie de l’Est', ...V },
  'South-Eastern Asia': { name: 'Asie du Sud-Est', ...V },
  'Southern Asia': { name: 'Asie du Sud', ...V },
  'Central Asia': { name: 'Asie centrale', ...V },
  'Western Asia': { name: 'Asie de l’Ouest', ...V },
  'Northern Africa': { name: 'Afrique du Nord', ...V },
  'Western Africa': { name: 'Afrique de l’Ouest', ...V },
  'Middle Africa': { name: 'Afrique centrale', ...V },
  'Eastern Africa': { name: 'Afrique de l’Est', ...V },
  'Southern Africa': { name: 'Afrique australe', ...V },
  'North America': { name: 'Amérique du Nord', ...V },
  'Central America': { name: 'Amérique centrale', ...V },
  'South America': { name: 'Amérique du Sud', ...V },
  Caribbean: { name: 'Caraïbes', ...P },
  'Australia and New Zealand': { name: 'Australasie', ...V },
  Melanesia: { name: 'Mélanésie', ...C },
  Micronesia: { name: 'Micronésie', ...C },
  Polynesia: { name: 'Polynésie', ...C },
};

const place = (id, name) => {
  const p = PLACES[id];
  const text = name || p?.name || id || '';
  if (id === 'Americas' && /s$/.test(String(text).trim())) return { ...P, name: text };
  if (p) return { ...p, name: text };
  const v = VOWEL.test(String(text).trim());
  return { name: text, nom: '', of: v ? 'd’' : 'de ', in: 'en ', plural: false };
};

// The French name of a region or a subregion, for a caller that only has the English id.
export const placeName = (id, name) => place(id, name).name;
// "d’Europe", "d’Asie", "d’Amérique", "de Mélanésie", "des Caraïbes": "les pays d’Europe".
export const ofPlace = (id, name) => { const p = place(id, name); return `${p.of}${p.name}`; };
// "en Europe", "en Amérique", "en Amérique du Sud", "dans les Caraïbes".
export const inPlace = (id, name) => { const p = place(id, name); return `${p.in}${p.name}`; };
// "l’Europe", "l’Amérique", "la Mélanésie", "les Caraïbes": the region as a subject.
export const nomPlace = (id, name) => { const p = place(id, name); return `${p.nom}${p.name}`; };
// True for "les Caraïbes" (and for "les Amériques", should the region be named so): the verb takes the plural.
export const isPluralPlace = (id, name) => Boolean(place(id, name).plural);

// ---------- Small tools ----------

// "au Pérou" -> "Au Pérou", "à Cuba" -> "À Cuba": a form that opens a sentence.
export const upperFirst = (text) => {
  const s = String(text ?? '');
  return s ? s.charAt(0).toLocaleUpperCase('fr') + s.slice(1) : s;
};

// The classes and their codes, for the checks: FR_COUNTRY_CLASSES.fp is 'BHS COM FJI …'.
export const FR_COUNTRY_CLASSES = COUNTRIES;
export const FR_TERRITORY_CLASSES = TERRITORIES;

// ---------- Gentilés ----------
// The name of a country's inhabitants, masculine then feminine after "|" (one form when both are the same),
// from the French entries of world-countries, corrected against the official French list (arrêté du
// 4 novembre 1993 and the CNT). Written as nouns, so capitalised: « un Péruvien », « une Suissesse ».
// The Vatican has no gentilé in French and is left out.
const DEMONYMS = {
  AFG: 'Afghan|Afghane', AGO: 'Angolais|Angolaise', ALB: 'Albanais|Albanaise', AND: 'Andorran|Andorrane', ARE: 'Émirien|Émirienne',
  ARG: 'Argentin|Argentine', ARM: 'Arménien|Arménienne', ATG: 'Antiguais-et-Barbudien|Antiguaise-et-Barbudienne', AUS: 'Australien|Australienne',
  AUT: 'Autrichien|Autrichienne', AZE: 'Azerbaïdjanais|Azerbaïdjanaise', BDI: 'Burundais|Burundaise', BEL: 'Belge', BEN: 'Béninois|Béninoise',
  BFA: 'Burkinabè', BGD: 'Bangladais|Bangladaise', BGR: 'Bulgare', BHR: 'Bahreïnien|Bahreïnienne', BHS: 'Bahamien|Bahamienne',
  BIH: 'Bosnien|Bosnienne', BLR: 'Biélorusse', BLZ: 'Bélizien|Bélizienne', BOL: 'Bolivien|Bolivienne', BRA: 'Brésilien|Brésilienne',
  BRB: 'Barbadien|Barbadienne', BRN: 'Brunéien|Brunéienne', BTN: 'Bhoutanais|Bhoutanaise', BWA: 'Botswanais|Botswanaise',
  CAF: 'Centrafricain|Centrafricaine', CAN: 'Canadien|Canadienne', CHE: 'Suisse|Suissesse', CHL: 'Chilien|Chilienne', CHN: 'Chinois|Chinoise',
  CIV: 'Ivoirien|Ivoirienne', CMR: 'Camerounais|Camerounaise', COD: 'Congolais|Congolaise', COG: 'Congolais|Congolaise', COL: 'Colombien|Colombienne',
  COM: 'Comorien|Comorienne', CPV: 'Cap-Verdien|Cap-Verdienne', CRI: 'Costaricien|Costaricienne', CUB: 'Cubain|Cubaine', CYP: 'Chypriote',
  CZE: 'Tchèque', DEU: 'Allemand|Allemande', DJI: 'Djiboutien|Djiboutienne', DMA: 'Dominiquais|Dominiquaise', DNK: 'Danois|Danoise',
  DOM: 'Dominicain|Dominicaine', DZA: 'Algérien|Algérienne', ECU: 'Équatorien|Équatorienne', EGY: 'Égyptien|Égyptienne', ERI: 'Érythréen|Érythréenne',
  ESP: 'Espagnol|Espagnole', EST: 'Estonien|Estonienne', ETH: 'Éthiopien|Éthiopienne', FIN: 'Finlandais|Finlandaise', FJI: 'Fidjien|Fidjienne',
  FRA: 'Français|Française', FSM: 'Micronésien|Micronésienne', GAB: 'Gabonais|Gabonaise', GBR: 'Britannique', GEO: 'Géorgien|Géorgienne',
  GHA: 'Ghanéen|Ghanéenne', GIN: 'Guinéen|Guinéenne', GMB: 'Gambien|Gambienne', GNB: 'Bissau-Guinéen|Bissau-Guinéenne',
  GNQ: 'Équato-Guinéen|Équato-Guinéenne', GRC: 'Grec|Grecque', GRD: 'Grenadin|Grenadine', GTM: 'Guatémaltèque', GUY: 'Guyanien|Guyanienne',
  HND: 'Hondurien|Hondurienne', HRV: 'Croate', HTI: 'Haïtien|Haïtienne', HUN: 'Hongrois|Hongroise', IDN: 'Indonésien|Indonésienne',
  IND: 'Indien|Indienne', IRL: 'Irlandais|Irlandaise', IRN: 'Iranien|Iranienne', IRQ: 'Irakien|Irakienne', ISL: 'Islandais|Islandaise',
  ISR: 'Israélien|Israélienne', ITA: 'Italien|Italienne', JAM: 'Jamaïcain|Jamaïcaine', JOR: 'Jordanien|Jordanienne', JPN: 'Japonais|Japonaise',
  KAZ: 'Kazakhstanais|Kazakhstanaise', KEN: 'Kényan|Kényane', KGZ: 'Kirghiz|Kirghize', KHM: 'Cambodgien|Cambodgienne', KIR: 'Kiribatien|Kiribatienne',
  KNA: 'Kittitien-et-Névicien|Kittitienne-et-Névicienne', KOR: 'Sud-Coréen|Sud-Coréenne', KWT: 'Koweïtien|Koweïtienne', LAO: 'Laotien|Laotienne',
  LBN: 'Libanais|Libanaise', LBR: 'Libérien|Libérienne', LBY: 'Libyen|Libyenne', LCA: 'Saint-Lucien|Saint-Lucienne',
  LIE: 'Liechtensteinois|Liechtensteinoise', LKA: 'Sri-Lankais|Sri-Lankaise', LSO: 'Lesothan|Lesothane', LTU: 'Lituanien|Lituanienne',
  LUX: 'Luxembourgeois|Luxembourgeoise', LVA: 'Letton|Lettone', MAR: 'Marocain|Marocaine', MCO: 'Monégasque', MDA: 'Moldave', MDG: 'Malgache',
  MDV: 'Maldivien|Maldivienne', MEX: 'Mexicain|Mexicaine', MHL: 'Marshallais|Marshallaise', MKD: 'Macédonien|Macédonienne', MLI: 'Malien|Malienne',
  MLT: 'Maltais|Maltaise', MMR: 'Birman|Birmane', MNE: 'Monténégrin|Monténégrine', MNG: 'Mongol|Mongole', MOZ: 'Mozambicain|Mozambicaine',
  MRT: 'Mauritanien|Mauritanienne', MUS: 'Mauricien|Mauricienne', MWI: 'Malawien|Malawienne', MYS: 'Malaisien|Malaisienne', NAM: 'Namibien|Namibienne',
  NER: 'Nigérien|Nigérienne', NGA: 'Nigérian|Nigériane', NIC: 'Nicaraguayen|Nicaraguayenne', NLD: 'Néerlandais|Néerlandaise', NOR: 'Norvégien|Norvégienne',
  NPL: 'Népalais|Népalaise', NRU: 'Nauruan|Nauruane', NZL: 'Néo-Zélandais|Néo-Zélandaise', OMN: 'Omanais|Omanaise', PAK: 'Pakistanais|Pakistanaise',
  PAN: 'Panaméen|Panaméenne', PER: 'Péruvien|Péruvienne', PHL: 'Philippin|Philippine', PLW: 'Palaosien|Palaosienne',
  PNG: 'Papouan-Néo-Guinéen|Papouane-Néo-Guinéenne', POL: 'Polonais|Polonaise', PRK: 'Nord-Coréen|Nord-Coréenne', PRT: 'Portugais|Portugaise',
  PRY: 'Paraguayen|Paraguayenne', PSE: 'Palestinien|Palestinienne', QAT: 'Qatarien|Qatarienne', ROU: 'Roumain|Roumaine', RUS: 'Russe',
  RWA: 'Rwandais|Rwandaise', SAU: 'Saoudien|Saoudienne', SDN: 'Soudanais|Soudanaise', SEN: 'Sénégalais|Sénégalaise', SGP: 'Singapourien|Singapourienne',
  SLB: 'Salomonais|Salomonaise', SLE: 'Sierra-Léonais|Sierra-Léonaise', SLV: 'Salvadorien|Salvadorienne', SMR: 'Saint-Marinais|Saint-Marinaise',
  SOM: 'Somalien|Somalienne', SRB: 'Serbe', SSD: 'Sud-Soudanais|Sud-Soudanaise', STP: 'Santoméen|Santoméenne', SUR: 'Surinamien|Surinamienne',
  SVK: 'Slovaque', SVN: 'Slovène', SWE: 'Suédois|Suédoise', SWZ: 'Swazi|Swazie', SYC: 'Seychellois|Seychelloise', SYR: 'Syrien|Syrienne',
  TCD: 'Tchadien|Tchadienne', TGO: 'Togolais|Togolaise', THA: 'Thaïlandais|Thaïlandaise', TJK: 'Tadjik|Tadjike', TKM: 'Turkmène',
  TLS: 'Est-Timorais|Est-Timoraise', TON: 'Tongien|Tongienne', TTO: 'Trinidadien|Trinidadienne', TUN: 'Tunisien|Tunisienne', TUR: 'Turc|Turque',
  TUV: 'Tuvaluan|Tuvaluane', TZA: 'Tanzanien|Tanzanienne', UGA: 'Ougandais|Ougandaise', UKR: 'Ukrainien|Ukrainienne', URY: 'Uruguayen|Uruguayenne',
  USA: 'Américain|Américaine', UZB: 'Ouzbek|Ouzbèke', VCT: 'Saint-Vincentais-et-Grenadin|Saint-Vincentaise-et-Grenadine',
  VEN: 'Vénézuélien|Vénézuélienne', VNM: 'Vietnamien|Vietnamienne', VUT: 'Vanuatuan|Vanuatuane', WSM: 'Samoan|Samoane', YEM: 'Yéménite',
  ZAF: 'Sud-Africain|Sud-Africaine', ZMB: 'Zambien|Zambienne', ZWE: 'Zimbabwéen|Zimbabwéenne',
};

// { m, f } for a country, or null when French has no gentilé for it (the Vatican) or the code is unknown.
export function demonymOf(iso3) {
  const entry = DEMONYMS[iso3];
  if (!entry) return null;
  const [m, f = m] = entry.split('|');
  return { m, f };
}
// The codes that have a gentilé, for the checks.
export const FR_DEMONYM_CODES = Object.keys(DEMONYMS);

// ---------- Seas and oceans ----------
// Keyed by the English name Natural Earth gives (the 1:50m marine polygons the maps label, which include the
// seas an antipode can fall in). The French name is written as it stands inside a sentence; a map label
// capitalises its first letter. The article follows from the first word: « la mer », « l’océan », « le golfe ».
const WATERS = {
  'Adriatic Sea': 'mer Adriatique', 'Aegean Sea': 'mer Égée', 'Amazon River': 'Amazone', 'Amundsen Gulf': 'golfe d’Amundsen',
  'Amundsen Sea': 'mer d’Amundsen', 'Andaman Sea': 'mer d’Andaman', 'Arabian Sea': 'mer d’Arabie', 'Arafura Sea': 'mer d’Arafura',
  'Arctic Ocean': 'océan Arctique', 'Baffin Bay': 'baie de Baffin', 'Bahía de Campeche': 'baie de Campêche', 'Balearic Sea': 'mer des Baléares',
  'Baltic Sea': 'mer Baltique', 'Banda Sea': 'mer de Banda', 'Barents Sea': 'mer de Barents', 'Bay of Bengal': 'golfe du Bengale',
  'Bay of Biscay': 'golfe de Gascogne', 'Bay of Fundy': 'baie de Fundy', 'Bay of Plenty': 'baie de l’Abondance', 'Beaufort Sea': 'mer de Beaufort',
  'Bellingshausen Sea': 'mer de Bellingshausen', 'Bering Sea': 'mer de Béring', 'Bismarck Sea': 'mer de Bismarck', 'Black Sea': 'mer Noire',
  'Bo Hai': 'mer de Bohai', 'Bristol Bay': 'baie de Bristol', 'Bristol Channel': 'canal de Bristol', 'Caribbean Sea': 'mer des Caraïbes',
  'Caspian Sea': 'mer Caspienne', 'Celebes Sea': 'mer de Célèbes', 'Ceram Sea': 'mer de Céram', 'Chesapeake Bay': 'baie de Chesapeake',
  'Chukchi Sea': 'mer des Tchouktches', 'Columbia River': 'Columbia', 'Cook Inlet': 'golfe de Cook', 'Coral Sea': 'mer de Corail',
  'Davis Strait': 'détroit de Davis', 'Drake Passage': 'passage de Drake', 'East China Sea': 'mer de Chine orientale', 'English Channel': 'Manche',
  'Golfe du Lion': 'golfe du Lion', 'Golfo San Jorge': 'golfe San Jorge', 'Golfo de California': 'golfe de Californie', 'Golfo de Panamá': 'golfe de Panama',
  'Great Australian Bight': 'Grande Baie australienne', 'Great Barrier Reef': 'Grande Barrière de corail', 'Greenland Sea': 'mer du Groenland',
  'Gulf of Aden': 'golfe d’Aden', 'Gulf of Alaska': 'golfe d’Alaska', 'Gulf of Bothnia': 'golfe de Botnie', 'Gulf of Carpentaria': 'golfe de Carpentarie',
  'Gulf of Finland': 'golfe de Finlande', 'Gulf of Guinea': 'golfe de Guinée', 'Gulf of Honduras': 'golfe du Honduras', 'Gulf of Kutch': 'golfe de Kutch',
  'Gulf of Maine': 'golfe du Maine', 'Gulf of Mannar': 'golfe de Mannar', 'Gulf of Mexico': 'golfe du Mexique', 'Gulf of Oman': 'golfe d’Oman',
  'Gulf of Saint Lawrence': 'golfe du Saint-Laurent', 'Gulf of Thailand': 'golfe de Thaïlande', 'Gulf of Tonkin': 'golfe du Tonkin',
  'Hudson Bay': 'baie d’Hudson', 'Hudson Strait': 'détroit d’Hudson', 'Indian Ocean': 'océan Indien', 'Inner Sea': 'mer Intérieure',
  'Inner Seas': 'mers intérieures', 'Ionian Sea': 'mer Ionienne', 'Irish Sea': 'mer d’Irlande', 'James Bay': 'baie James', 'Java Sea': 'mer de Java',
  'Kara Sea': 'mer de Kara', 'Korea Strait': 'détroit de Corée', 'Labrador Sea': 'mer du Labrador', 'Laccadive Sea': 'mer des Laquedives',
  'Laptev Sea': 'mer de Laptev', 'Luzon Strait': 'détroit de Luçon', 'Makassar Strait': 'détroit de Makassar', 'Mediterranean Sea': 'mer Méditerranée',
  'Melville Bay': 'baie de Melville', 'Molucca Sea': 'mer des Moluques', 'Mozambique Channel': 'canal du Mozambique',
  'North Atlantic Ocean': 'océan Atlantique Nord', 'North Pacific Ocean': 'océan Pacifique Nord', 'North Sea': 'mer du Nord',
  'Norwegian Sea': 'mer de Norvège', 'Persian Gulf': 'golfe Persique', 'Philippine Sea': 'mer des Philippines', 'Red Sea': 'mer Rouge',
  'Ross Sea': 'mer de Ross', 'Río de la Plata': 'Río de la Plata', 'Southern Ocean': 'océan Austral', 'Sargasso Sea': 'mer des Sargasses',
  'Scotia Sea': 'mer de Scotia', 'Sea of Japan': 'mer du Japon', 'Sea of Okhotsk': 'mer d’Okhotsk', 'Shelikhova Gulf': 'golfe de Chelikhov',
  'Solomon Sea': 'mer des Salomon', 'South Atlantic Ocean': 'océan Atlantique Sud', 'South China Sea': 'mer de Chine méridionale',
  'South Pacific Ocean': 'océan Pacifique Sud', 'Strait of Gibraltar': 'détroit de Gibraltar', 'Strait of Malacca': 'détroit de Malacca',
  'Strait of Singapore': 'détroit de Singapour', 'Straits of Florida': 'détroit de Floride', 'Sulu Sea': 'mer de Sulu', 'Taiwan Strait': 'détroit de Taïwan',
  'Tasman Sea': 'mer de Tasman', 'The North Western Passages': 'passages du Nord-Ouest', 'Timor Sea': 'mer de Timor', 'Tyrrhenian Sea': 'mer Tyrrhénienne',
  'Ungava Bay': 'baie d’Ungava', 'Viscount Melville Sound': 'détroit du Vicomte-Melville', 'Weddell Sea': 'mer de Weddell', 'White Sea': 'mer Blanche',
  'Yangtze River': 'Yangtsé', 'Yellow Sea': 'mer Jaune',
};
const WATER_BY_KEY = new Map();
for (const [en, fr] of Object.entries(WATERS)) {
  WATER_BY_KEY.set(en.toLowerCase(), fr);
  WATER_BY_KEY.set(fr.toLowerCase(), fr);
}
// The article of a sea by the first word of its French name.
const WATER_ARTICLE = { mer: 'la ', mers: 'les ', baie: 'la ', manche: 'la ', grande: 'la ', 'océan': 'l’', amazone: 'l’', passages: 'les ' };
const waterArticle = (name) => WATER_ARTICLE[String(name).split(/\s+/)[0].toLowerCase()] ?? 'le ';

// The French name of a sea inside a sentence ("mer de Corail"), from its English name or from the French
// name itself (a label that went through waterLabel). Null when the table does not have it.
export const waterName = (name) => WATER_BY_KEY.get(String(name ?? '').trim().toLowerCase()) ?? null;
// The name as a map prints it: "Mer de Corail", "Océan Pacifique Sud". An unknown name comes back unchanged.
export const waterLabel = (name) => { const fr = waterName(name); return fr ? upperFirst(fr) : String(name ?? ''); };
// "la mer de Corail", "l’océan Indien", "le golfe du Bengale", "la Manche".
export const nomWater = (name) => { const fr = waterName(name); return fr ? `${waterArticle(fr)}${fr}` : String(name ?? ''); };
// "dans la mer de Corail", "dans l’océan Indien": where a point at sea lies.
export const inWater = (name) => `dans ${nomWater(name)}`;
// The English names the table knows, for the checks.
export const FR_WATER_NAMES = Object.keys(WATERS);

// ---------- Common nouns ----------

// "le " or "l’" in front of a masculine common noun, "la " or "l’" in front of a feminine one: the elision
// of « le français », « l’anglais », « l’euro », « la livre sterling ». An h is aspirate (« le hindi », « le hongrois »,
// « la hryvnia ») unless the word is listed in MUTE_H (« l’hébreu »).
const MUTE_H = /^hébreu/i;
export function withArticle(noun, feminine = false) {
  const n = String(noun ?? '');
  if (VOWEL.test(n) || MUTE_H.test(n)) return `l’${n}`;
  return `${feminine ? 'la' : 'le'} ${n}`;
}
// "du français", "de l’anglais", "de la livre sterling": the same after "de".
export function ofNoun(noun, feminine = false) {
  const n = String(noun ?? '');
  if (VOWEL.test(n) || MUTE_H.test(n)) return `de l’${n}`;
  return feminine ? `de la ${n}` : `du ${n}`;
}
// "de " or "d’" in front of a word, with no article: « d’anglais », « de français ».
export const elideDe = (word) => (VOWEL.test(String(word ?? '')) || MUTE_H.test(String(word ?? '')) ? `d’${word}` : `de ${word}`);

// ---------- Points culminants ----------
// The highest points arrive under their English Wikidata label ("Mount Logan", "Otse Hill"). A name in the
// country's own language is kept (Pico Duarte, Jebel Toubkal, Zugspitze); an English generic is put in French,
// by rule or, where French has a name of its own, by the table. Written as inside a sentence: « mont Logan ».
const PEAKS = {
  'Mount Everest': 'mont Everest', 'Mount Elbrus': 'mont Elbrouz', 'Mount Cameroon': 'mont Cameroun', 'Mount Olympus': 'mont Olympe',
  'Mount Saint Catherine': 'mont Sainte-Catherine', 'Mountain of Smoke': 'Djebel ad-Dukhan', 'Baekdu Mountain': 'mont Paektu', 'Mount Kibo': 'Kibo',
  'Mount Karthala': 'Karthala', 'Mount Afadja': 'mont Afadjato', 'Aoraki / Mount Cook': 'Aoraki / mont Cook', 'Ismoil Somoni Peak': 'pic Ismaïl-Samani',
  'Hüiten Peak': 'pic Khüiten', 'Peak la Selle': 'pic la Selle', 'Blue Mountain Peak': 'Blue Mountain Peak', 'Vatican Hill': 'colline du Vatican',
  'Mulanje Massif': 'massif du Mulanje', 'Népin Cliff': 'falaise de Népin', 'Command Ridge': 'Command Ridge',
};
const PEAK_RULES = [
  [/^Mount (.+)$/, (m) => `mont ${m[1]}`], [/^Mont (.+)$/, (m) => `mont ${m[1]}`], [/^(.+) Peak$/, (m) => `pic ${m[1]}`],
  [/^(.+) Hill$/, (m) => `colline ${elideDe(m[1])}`], [/^(.+) Atoll$/, (m) => `atoll ${elideDe(m[1])}`], [/^(.+) Island$/, (m) => `île ${elideDe(m[1])}`],
  [/^(.+) Ridge$/, (m) => `crête ${elideDe(m[1])}`], [/^(.+) Caldera$/, (m) => `caldeira ${elideDe(m[1])}`], [/^(.+) Massif$/, (m) => `massif ${elideDe(m[1])}`],
];
// "Mount Logan" -> "mont Logan", "Otse Hill" -> "colline d’Otse", "Zugspitze" -> "Zugspitze".
export function peakName(en) {
  const name = String(en ?? '').trim();
  let fr = PEAKS[name];
  if (!fr) for (const [match, make] of PEAK_RULES) { const m = name.match(match); if (m) { fr = make(m); break; } }
  return (fr ?? name).replace(/'/g, '’');
}
