// German grammar for sentences that name a country or a part of the world.
// No imports: the game loads this file in the browser (through src/i18n/de.js) and the page builders
// load it in Node.
//
// Most German country names are neuter and take no article: "in Lettland", "die Hauptstadt von
// Lettland", "Finde Lettland". COUNTRY_FORMS holds the others, by ISO 3166-1 alpha-3 code. All 195
// sovereign states of data/names.json were gone through one by one; a code that is not in the table was
// decided as "no article". The usage is that of everyday written German (der Iran, im Sudan), not the
// article-free style of official lists (in Iran, in Sudan).
//
// Every helper takes the ISO code and the name as data/names.json prints it, and declines THAT name. The
// forms of a row are used only when the name it was written for arrives. Any other name (an override
// changed, or the names file did not load and the English name is used) is treated as taking no
// article, which is always safe: "in Switzerland", never "in der Switzerland".
//
//   nomCountry('CHE', 'Schweiz')      die Schweiz            nomCountry('LVA', 'Lettland')   Lettland
//   accCountry('IRN', 'Iran')         den Iran               (after "Finde", "grenzt an", "gegen")
//   datCountry('NLD', 'Niederlande')  den Niederlanden       (after "mit", "neben", "zu")
//   inCountry('CHE', 'Schweiz')       in der Schweiz         im Iran · in den USA · auf den Philippinen
//   ofCountry('CHE', 'Schweiz')       der Schweiz            des Iran · der USA · von Lettland
//   toCountry('CHE', 'Schweiz')       in die Schweiz         nach Lettland · auf die Philippinen
//   fromCountry('CHE', 'Schweiz')     aus der Schweiz        aus Lettland · von den Philippinen
//   isPlural('USA', 'USA')            true                   "Die USA haben", "Lettland hat"
//
// An optional last argument wraps the declined name, so markup stays off the article:
//   ofCountry('CHE', 'Schweiz', (s) => `<b>${s}</b>`)        der <b>Schweiz</b>

const ARTICLES = {
  f: { nom: 'die', acc: 'die', dat: 'der', gen: 'der' },
  m: { nom: 'der', acc: 'den', dat: 'dem', gen: 'des' },
  n: { nom: 'das', acc: 'das', dat: 'dem', gen: 'des' },
  p: { nom: 'die', acc: 'die', dat: 'den', gen: 'der' },
};

// name  the short name the row is valid for
// g     f die · m der · n das · p plural; none for a name that takes no article but still changes
// nom, dat, gen
//       the name after the article where its ending changes: adjectives (die Vereinigten Staaten, in der
//       Dominikanischen Republik), the dative plural (den Niederlanden), a genitive -s (des Vereinigten
//       Königreichs). The accusative is the nominative form. Masculine names stay as they are; the
//       genitive is written without -s (des Iran, des Tschad), which the Duden allows after the article.
// on    island groups that take "auf": auf den Philippinen, auf den Malediven
const row = (name, g, more) => ({ name, g, ...more });

export const COUNTRY_FORMS = {
  // ---------- The 195 sovereign states: the 32 that are not plain neuter names ----------
  ARE: [row('Vereinigte Arabische Emirate', 'p', { nom: 'Vereinigten Arabischen Emirate', dat: 'Vereinigten Arabischen Emiraten', gen: 'Vereinigten Arabischen Emirate' })],
  BHS: [row('Bahamas', 'p', { on: true })],
  CAF: [row('Zentralafrikanische Republik', 'f', { dat: 'Zentralafrikanischen Republik', gen: 'Zentralafrikanischen Republik' })],
  CHE: [row('Schweiz', 'f')],
  CIV: [row('Elfenbeinküste', 'f')],
  COD: [row('Demokratische Republik Kongo', 'f', { dat: 'Demokratischen Republik Kongo', gen: 'Demokratischen Republik Kongo' })],
  COG: [row('Republik Kongo', 'f')],
  COM: [row('Komoren', 'p', { on: true })],
  DOM: [row('Dominikanische Republik', 'f', { dat: 'Dominikanischen Republik', gen: 'Dominikanischen Republik' })],
  GBR: [row('Vereinigtes Königreich', 'n', { nom: 'Vereinigte Königreich', dat: 'Vereinigten Königreich', gen: 'Vereinigten Königreichs' })],
  IRN: [row('Iran', 'm')],
  IRQ: [row('Irak', 'm')],
  LBN: [row('Libanon', 'm')],
  MDV: [row('Malediven', 'p', { on: true })],
  MHL: [row('Marshallinseln', 'p', { on: true })],
  MNG: [row('Mongolei', 'f')],
  NER: [row('Niger', 'm')],
  NLD: [row('Niederlande', 'p', { dat: 'Niederlanden' })],
  PHL: [row('Philippinen', 'p', { on: true })],
  SDN: [row('Sudan', 'm')],
  SEN: [row('Senegal', 'm')],
  SLB: [row('Salomonen', 'p', { on: true })],
  SSD: [row('Südsudan', 'm')],
  SVK: [row('Slowakei', 'f')],
  SYC: [row('Seychellen', 'p', { on: true })],
  TCD: [row('Tschad', 'm')],
  TUR: [row('Türkei', 'f')],
  UKR: [row('Ukraine', 'f')],
  USA: [
    row('USA', 'p'),
    row('Vereinigte Staaten', 'p', { nom: 'Vereinigten Staaten', dat: 'Vereinigten Staaten', gen: 'Vereinigten Staaten' }),
  ],
  VAT: [row('Vatikanstadt', 'f'), row('Vatikan', 'm')],
  // No article, but the one inside the name follows the case: in St. Vincent und den Grenadinen.
  VCT: [row('St. Vincent und die Grenadinen', null, { dat: 'St. Vincent und den Grenadinen' })],
  YEM: [row('Jemen', 'm')],

  // Other usual names of sovereign states, in case an override in tools/i18n/overrides/de.json changes.
  CPV: [row('Kapverden', 'p', { on: true })],
  CZE: [row('Tschechische Republik', 'f', { dat: 'Tschechischen Republik', gen: 'Tschechischen Republik' })],
  MDA: [row('Republik Moldau', 'f')],

  // ---------- Territories the atlas also names ----------
  ALA: [row('Ålandinseln', 'p', { on: true })],
  ATA: [row('Antarktis', 'f')],
  ATC: [row('Ashmore- und Cartierinseln', 'p', { on: true })],
  ATF: [row('Französische Süd- und Antarktisgebiete', 'p', { nom: 'Französischen Süd- und Antarktisgebiete', dat: 'Französischen Süd- und Antarktisgebieten', gen: 'Französischen Süd- und Antarktisgebiete' })],
  COK: [row('Cookinseln', 'p', { on: true })],
  CYM: [row('Kaimaninseln', 'p', { on: true })],
  ESH: [row('Westsahara', 'f')],
  FLK: [row('Falklandinseln', 'p', { on: true })],
  FRO: [row('Färöer', 'p', { on: true, dat: 'Färöern' })],
  IMN: [row('Isle of Man', 'f', { on: true })],
  IOT: [row('Britisches Territorium im Indischen Ozean', 'n', { nom: 'Britische Territorium im Indischen Ozean', dat: 'Britischen Territorium im Indischen Ozean', gen: 'Britischen Territoriums im Indischen Ozean' })],
  MNP: [row('Nördliche Marianen', 'p', { on: true, nom: 'Nördlichen Marianen', dat: 'Nördlichen Marianen', gen: 'Nördlichen Marianen' })],
  NFK: [row('Norfolkinsel', 'f', { on: true })],
  PCN: [row('Pitcairninseln', 'p', { on: true })],
  SGS: [row('Südgeorgien und die Südlichen Sandwichinseln', null, { dat: 'Südgeorgien und den Südlichen Sandwichinseln' })],
  TCA: [row('Turks- und Caicosinseln', 'p', { on: true })],
  VGB: [row('Britische Jungferninseln', 'p', { on: true, nom: 'Britischen Jungferninseln', dat: 'Britischen Jungferninseln', gen: 'Britischen Jungferninseln' })],
  VIR: [row('Amerikanische Jungferninseln', 'p', { on: true, nom: 'Amerikanischen Jungferninseln', dat: 'Amerikanischen Jungferninseln', gen: 'Amerikanischen Jungferninseln' })],
  XKX: [row('Kosovo', 'm')],
  HMD: [row('Heard und McDonaldinseln', 'p', { on: true })],
  KAS: [row('Siachen-Gletscher', 'm')],
};

// The row written for this name. Without a name the first row stands in, with its own name.
function find(table, id, name) {
  const rows = table[id];
  if (!rows) return null;
  if (name == null || name === '') return rows[0];
  return rows.find((r) => r.name === name) || null;
}

// The article and the declined name of a country in one case: nom, acc, dat or gen.
function decline(iso3, name, kase) {
  const r = find(COUNTRY_FORMS, iso3, name);
  if (!r) return { article: '', name: name == null ? '' : String(name), g: null, on: false };
  const form = kase === 'acc' ? r.nom : r[kase];
  return { article: r.g ? ARTICLES[r.g][kase] : '', name: form || r.name, g: r.g || null, on: Boolean(r.on) };
}

const put = (name, wrap) => (typeof wrap === 'function' ? wrap(name) : name);
const withArticle = (d, wrap) => (d.article ? `${d.article} ${put(d.name, wrap)}` : put(d.name, wrap));

// "Die Schweiz", "Im Iran": the first letter of a sentence.
export const capitalise = (text) => String(text).replace(/^\p{Ll}/u, (ch) => ch.toUpperCase());

// die Schweiz · der Iran · das Vereinigte Königreich · die USA · Lettland
export const nomCountry = (iso3, name, wrap) => withArticle(decline(iso3, name, 'nom'), wrap);
// die Schweiz · den Iran · das Vereinigte Königreich · die USA · Lettland
export const accCountry = (iso3, name, wrap) => withArticle(decline(iso3, name, 'acc'), wrap);
// der Schweiz · dem Iran · dem Vereinigten Königreich · den USA · Lettland
export const datCountry = (iso3, name, wrap) => withArticle(decline(iso3, name, 'dat'), wrap);

// in der Schweiz · im Iran · im Vereinigten Königreich · in den USA · auf den Philippinen · in Lettland
export function inCountry(iso3, name, wrap) {
  const d = decline(iso3, name, 'dat');
  const prep = d.on ? 'auf' : 'in';
  if (!d.article) return `${prep} ${put(d.name, wrap)}`;
  if (prep === 'in' && d.article === 'dem') return `im ${put(d.name, wrap)}`;
  return `${prep} ${d.article} ${put(d.name, wrap)}`;
}

// What follows a noun: "die Hauptstadt …", "die Flagge …". Names with an article take the genitive, the
// others take "von", which reads right for every name (a genitive -s does not: Belarus, Honduras, Laos).
// ['der', 'Schweiz'] · ['des', 'Iran'] · ['des', 'Vereinigten Königreichs'] · ['von', 'Lettland']
export function ofCountryParts(iso3, name) {
  const gen = decline(iso3, name, 'gen');
  if (gen.article) return [gen.article, gen.name];
  return ['von', decline(iso3, name, 'dat').name];
}
// der Schweiz · des Iran · der USA · von Lettland · von St. Vincent und den Grenadinen
export function ofCountry(iso3, name, wrap) {
  const [lead, declined] = ofCountryParts(iso3, name);
  return `${lead} ${put(declined, wrap)}`;
}

// ['die', 'Schweiz'] · ['den', 'Iran'] · ['', 'Lettland']: for a heading that prints the article apart.
export function accCountryParts(iso3, name) {
  const d = decline(iso3, name, 'acc');
  return [d.article, d.name];
}

// in die Schweiz · in den Iran · in die USA · auf die Philippinen · nach Lettland
export function toCountry(iso3, name, wrap) {
  const d = decline(iso3, name, 'acc');
  return d.article ? `${d.on ? 'auf' : 'in'} ${d.article} ${put(d.name, wrap)}` : `nach ${put(d.name, wrap)}`;
}

// aus der Schweiz · aus dem Iran · aus den USA · von den Philippinen · aus Lettland
export function fromCountry(iso3, name, wrap) {
  const d = decline(iso3, name, 'dat');
  return d.article ? `${d.on ? 'von' : 'aus'} ${d.article} ${put(d.name, wrap)}` : `aus ${put(d.name, wrap)}`;
}

// Plural names take a plural verb: "Die USA haben", "Die Niederlande sind".
export const isPlural = (iso3, name) => decline(iso3, name, 'nom').g === 'p';
// verbFor('USA', 'USA', 'hat', 'haben') -> 'haben'
export const verbFor = (iso3, name, singular, plural) => (isPlural(iso3, name) ? plural : singular);
// Whether the name takes an article at all in a sentence.
export const hasArticle = (iso3, name) => Boolean(decline(iso3, name, 'nom').article);

// ---------- Regions and subregions ----------
// The five regions by their English id, for callers that have only the id (the route texts). The names
// are the ones data/names.json carries (CLDR): "Amerika" is the Americas.
export const REGIONS = { Europe: 'Europa', Asia: 'Asien', Africa: 'Afrika', Americas: 'Amerika', Oceania: 'Ozeanien', Antarctic: 'Antarktis' };

// Parts of the world that are not plain "in X" and "Xs", by the English id of data/countries.json.
const PLACE_FORMS = {
  Antarctic: [{ name: 'Antarktis', in: 'in der Antarktis', of: 'der Antarktis' }],
  Caribbean: [{ name: 'Karibik', in: 'in der Karibik', of: 'der Karibik' }],
  'Southern Africa': [{ name: 'Südliches Afrika', in: 'im südlichen Afrika', of: 'des südlichen Afrikas' }],
  // CLDR names that an override replaces today; kept so the sentences stay right if it goes.
  Micronesia: [{ name: 'Mikronesisches Inselgebiet', in: 'im Mikronesischen Inselgebiet', of: 'des Mikronesischen Inselgebiets' }],
  'North America': [{ name: 'Nördliches Amerika', in: 'im nördlichen Amerika', of: 'des nördlichen Amerikas' }],
};

// The name of a region or subregion: the localised one when the caller has it, else the table above.
export const placeName = (id, name) => name || REGIONS[id] || id || '';

// in Europa · in Südamerika · in der Karibik · im südlichen Afrika
export function inPlace(id, name) {
  const label = placeName(id, name);
  const r = find(PLACE_FORMS, id, label);
  return r ? r.in : `in ${label}`;
}

// Europas · Südamerikas · der Karibik · des südlichen Afrikas: "die Länder Europas"
export function ofPlace(id, name) {
  const label = placeName(id, name);
  const r = find(PLACE_FORMS, id, label);
  if (r) return r.of;
  // A genitive -s needs a single name that can carry it.
  return /[sßxz]$/i.test(label) || /\s/.test(label) ? `von ${label}` : `${label}s`;
}

export const inRegion = inPlace;
export const ofRegion = ofPlace;

// ---------- More cases and phrases for the reference pages ----------

// IOA is Natural Earth's grouping of Christmas Island and the Cocos Islands (see tools/i18n/overrides/de.json).
COUNTRY_FORMS.IOA = [row('Australische Territorien im Indischen Ozean', 'p', { nom: 'Australischen Territorien im Indischen Ozean', dat: 'Australischen Territorien im Indischen Ozean', gen: 'Australischen Territorien im Indischen Ozean' })];
COUNTRY_FORMS.SLB.push(row('Salomon-Inseln', 'p', { on: true }));

// der Schweiz · des Iran · der USA · Lettlands: a real genitive, for the few places where "von" would be
// clumsy. Names that cannot carry an -s (Belarus, Honduras, Laos, names of several words) come back as null,
// so the caller falls back to ofCountry().
export function genCountry(iso3, name, wrap) {
  const d = decline(iso3, name, 'gen');
  if (d.article) return `${d.article} ${put(d.name, wrap)}`;
  if (!d.name || /[sßxz]$/i.test(d.name) || /[\s-]/.test(d.name) || find(COUNTRY_FORMS, iso3, name)) return null;
  return put(`${d.name}s`, wrap);
}

// sein · ihr: the possessive that refers back to a country ("die Schweiz und ihre Nachbarn").
export const possessive = (iso3, name) => { const g = decline(iso3, name, 'nom').g; return g === 'f' || g === 'p' ? 'ihr' : 'sein'; };

// die Karibik · das südliche Afrika · Europa: a region or subregion as the subject of a sentence.
const PLACE_NOM = { Antarktis: 'die Antarktis', Karibik: 'die Karibik', 'Südliches Afrika': 'das südliche Afrika', 'Mikronesisches Inselgebiet': 'das Mikronesische Inselgebiet', 'Nördliches Amerika': 'das nördliche Amerika' };
export function nomPlace(id, name) {
  const label = placeName(id, name);
  return PLACE_NOM[label] || label;
}

// ---------- Demonyms ----------
// World-countries has English demonyms only. The German ones, masculine|feminine, by ISO code; the forms follow
// the list of state names of the Auswärtiges Amt where it has one. A country without a usual German form is
// left out, and the page leaves the row out.
const DEMONYMS = {
  AFG: 'Afghane|Afghanin', AGO: 'Angolaner|Angolanerin', ALB: 'Albaner|Albanerin', AND: 'Andorraner|Andorranerin', ARE: 'Emirati|Emirati',
  ARG: 'Argentinier|Argentinierin', ARM: 'Armenier|Armenierin', ATG: 'Antiguaner|Antiguanerin', AUS: 'Australier|Australierin',
  AUT: 'Österreicher|Österreicherin', AZE: 'Aserbaidschaner|Aserbaidschanerin', BDI: 'Burundier|Burundierin', BEL: 'Belgier|Belgierin',
  BEN: 'Beniner|Beninerin', BFA: 'Burkiner|Burkinerin', BGD: 'Bangladescher|Bangladescherin', BGR: 'Bulgare|Bulgarin',
  BHR: 'Bahrainer|Bahrainerin', BHS: 'Bahamaer|Bahamaerin', BIH: 'Bosnier|Bosnierin', BLR: 'Belarusse|Belarussin', BLZ: 'Belizer|Belizerin',
  BOL: 'Bolivianer|Bolivianerin', BRA: 'Brasilianer|Brasilianerin', BRB: 'Barbadier|Barbadierin', BRN: 'Bruneier|Bruneierin',
  BTN: 'Bhutaner|Bhutanerin', BWA: 'Botsuaner|Botsuanerin', CAF: 'Zentralafrikaner|Zentralafrikanerin', CAN: 'Kanadier|Kanadierin',
  CHE: 'Schweizer|Schweizerin', CHL: 'Chilene|Chilenin', CHN: 'Chinese|Chinesin', CIV: 'Ivorer|Ivorerin', CMR: 'Kameruner|Kamerunerin',
  COD: 'Kongolese|Kongolesin', COG: 'Kongolese|Kongolesin', COL: 'Kolumbianer|Kolumbianerin', COM: 'Komorer|Komorerin',
  CPV: 'Kapverdier|Kapverdierin', CRI: 'Costa-Ricaner|Costa-Ricanerin', CUB: 'Kubaner|Kubanerin', CYP: 'Zyprer|Zyprerin', CZE: 'Tscheche|Tschechin',
  DEU: 'Deutscher|Deutsche', DJI: 'Dschibutier|Dschibutierin', DMA: 'Dominicaner|Dominicanerin', DNK: 'Däne|Dänin',
  DOM: 'Dominikaner|Dominikanerin', DZA: 'Algerier|Algerierin', ECU: 'Ecuadorianer|Ecuadorianerin', EGY: 'Ägypter|Ägypterin',
  ERI: 'Eritreer|Eritreerin', ESP: 'Spanier|Spanierin', EST: 'Este|Estin', ETH: 'Äthiopier|Äthiopierin', FIN: 'Finne|Finnin',
  FJI: 'Fidschianer|Fidschianerin', FRA: 'Franzose|Französin', FSM: 'Mikronesier|Mikronesierin', GAB: 'Gabuner|Gabunerin', GBR: 'Brite|Britin',
  GEO: 'Georgier|Georgierin', GHA: 'Ghanaer|Ghanaerin', GIN: 'Guineer|Guineerin', GMB: 'Gambier|Gambierin',
  GNB: 'Guinea-Bissauer|Guinea-Bissauerin', GNQ: 'Äquatorialguineer|Äquatorialguineerin', GRC: 'Grieche|Griechin', GRD: 'Grenader|Grenaderin',
  GTM: 'Guatemalteke|Guatemaltekin', GUY: 'Guyaner|Guyanerin', HND: 'Honduraner|Honduranerin', HRV: 'Kroate|Kroatin',
  HTI: 'Haitianer|Haitianerin', HUN: 'Ungar|Ungarin', IDN: 'Indonesier|Indonesierin', IND: 'Inder|Inderin', IRL: 'Ire|Irin',
  IRN: 'Iraner|Iranerin', IRQ: 'Iraker|Irakerin', ISL: 'Isländer|Isländerin', ISR: 'Israeli|Israelin', ITA: 'Italiener|Italienerin',
  JAM: 'Jamaikaner|Jamaikanerin', JOR: 'Jordanier|Jordanierin', JPN: 'Japaner|Japanerin', KAZ: 'Kasache|Kasachin', KEN: 'Kenianer|Kenianerin',
  KGZ: 'Kirgise|Kirgisin', KHM: 'Kambodschaner|Kambodschanerin', KIR: 'Kiribatier|Kiribatierin', KOR: 'Südkoreaner|Südkoreanerin',
  KWT: 'Kuwaiter|Kuwaiterin', LAO: 'Laote|Laotin', LBN: 'Libanese|Libanesin', LBR: 'Liberianer|Liberianerin', LBY: 'Libyer|Libyerin',
  LCA: 'Lucianer|Lucianerin', LIE: 'Liechtensteiner|Liechtensteinerin', LKA: 'Sri-Lanker|Sri-Lankerin', LSO: 'Lesother|Lesotherin',
  LTU: 'Litauer|Litauerin', LUX: 'Luxemburger|Luxemburgerin', LVA: 'Lette|Lettin', MAR: 'Marokkaner|Marokkanerin', MCO: 'Monegasse|Monegassin',
  MDA: 'Moldauer|Moldauerin', MDG: 'Madagasse|Madagassin', MDV: 'Malediver|Malediverin', MEX: 'Mexikaner|Mexikanerin',
  MHL: 'Marshaller|Marshallerin', MKD: 'Mazedonier|Mazedonierin', MLI: 'Malier|Malierin', MLT: 'Malteser|Malteserin', MMR: 'Myanmare|Myanmarin',
  MNE: 'Montenegriner|Montenegrinerin', MNG: 'Mongole|Mongolin', MOZ: 'Mosambikaner|Mosambikanerin', MRT: 'Mauretanier|Mauretanierin',
  MUS: 'Mauritier|Mauritierin', MWI: 'Malawier|Malawierin', MYS: 'Malaysier|Malaysierin', NAM: 'Namibier|Namibierin', NER: 'Nigrer|Nigrerin',
  NGA: 'Nigerianer|Nigerianerin', NIC: 'Nicaraguaner|Nicaraguanerin', NLD: 'Niederländer|Niederländerin', NOR: 'Norweger|Norwegerin',
  NPL: 'Nepalese|Nepalesin', NRU: 'Nauruer|Nauruerin', NZL: 'Neuseeländer|Neuseeländerin', OMN: 'Omaner|Omanerin', PAK: 'Pakistaner|Pakistanerin',
  PAN: 'Panamaer|Panamaerin', PER: 'Peruaner|Peruanerin', PHL: 'Philippiner|Philippinerin', PLW: 'Palauer|Palauerin',
  PNG: 'Papua-Neuguineer|Papua-Neuguineerin', POL: 'Pole|Polin', PRK: 'Nordkoreaner|Nordkoreanerin', PRT: 'Portugiese|Portugiesin',
  PRY: 'Paraguayer|Paraguayerin', PSE: 'Palästinenser|Palästinenserin', QAT: 'Katarer|Katarerin', ROU: 'Rumäne|Rumänin', RUS: 'Russe|Russin',
  RWA: 'Ruander|Ruanderin', SAU: 'Saudi-Araber|Saudi-Araberin', SDN: 'Sudanese|Sudanesin', SEN: 'Senegalese|Senegalesin',
  SGP: 'Singapurer|Singapurerin', SLB: 'Salomoner|Salomonerin', SLE: 'Sierra-Leoner|Sierra-Leonerin', SLV: 'Salvadorianer|Salvadorianerin',
  SMR: 'San-Marinese|San-Marinesin', SOM: 'Somalier|Somalierin', SRB: 'Serbe|Serbin', SSD: 'Südsudanese|Südsudanesin',
  STP: 'São-Toméer|São-Toméerin', SUR: 'Surinamer|Surinamerin', SVK: 'Slowake|Slowakin', SVN: 'Slowene|Slowenin', SWE: 'Schwede|Schwedin',
  SWZ: 'Swasi|Swasi', SYC: 'Seycheller|Seychellerin', SYR: 'Syrer|Syrerin', TCD: 'Tschader|Tschaderin', TGO: 'Togoer|Togoerin',
  THA: 'Thailänder|Thailänderin', TJK: 'Tadschike|Tadschikin', TKM: 'Turkmene|Turkmenin', TLS: 'Timorer|Timorerin', TON: 'Tongaer|Tongaerin',
  TUN: 'Tunesier|Tunesierin', TUR: 'Türke|Türkin', TUV: 'Tuvaluer|Tuvaluerin', TZA: 'Tansanier|Tansanierin', UGA: 'Ugander|Uganderin',
  UKR: 'Ukrainer|Ukrainerin', URY: 'Uruguayer|Uruguayerin', USA: 'US-Amerikaner|US-Amerikanerin', UZB: 'Usbeke|Usbekin',
  VCT: 'Vincenter|Vincenterin', VEN: 'Venezolaner|Venezolanerin', VNM: 'Vietnamese|Vietnamesin', VUT: 'Vanuatuer|Vanuatuerin',
  WSM: 'Samoaner|Samoanerin', YEM: 'Jemenit|Jemenitin', ZAF: 'Südafrikaner|Südafrikanerin', ZMB: 'Sambier|Sambierin', ZWE: 'Simbabwer|Simbabwerin',
};
// { m, f } for a country, or null: KNA, TTO and VAT have no usual German demonym.
export function demonymOf(iso3) {
  const row = DEMONYMS[iso3];
  if (!row) return null;
  const [m, f] = row.split('|');
  return { m, f };
}

// ---------- Seas and oceans ----------
// Natural Earth names its marine areas in English. German name by English name, and for the waters a sentence
// places something in (the antipodes) the phrase with its preposition.
const WATERS = {
  'Adriatic Sea': 'Adriatisches Meer', 'Aegean Sea': 'Ägäisches Meer', 'Amazon River': 'Amazonas', 'Amundsen Gulf': 'Amundsen-Golf',
  'Amundsen Sea': 'Amundsensee', 'Andaman Sea': 'Andamanensee', 'Arabian Sea': 'Arabisches Meer', 'Arafura Sea': 'Arafurasee',
  'Arctic Ocean': 'Arktischer Ozean', 'Baffin Bay': 'Baffin-Bucht', 'Bahía de Campeche': 'Golf von Campeche', 'Balearic Sea': 'Balearen-Meer',
  'Baltic Sea': 'Ostsee', 'Banda Sea': 'Bandasee', 'Barents Sea': 'Barentssee', 'Bay of Bengal': 'Golf von Bengalen',
  'Bay of Biscay': 'Golf von Biskaya', 'Bay of Fundy': 'Bay of Fundy', 'Bay of Plenty': 'Bay of Plenty', 'Beaufort Sea': 'Beaufortsee',
  'Bellingshausen Sea': 'Bellingshausen-See', 'Bering Sea': 'Beringmeer', 'Bismarck Sea': 'Bismarcksee', 'Black Sea': 'Schwarzes Meer',
  'Bo Hai': 'Golf von Bohai', 'Bristol Bay': 'Bristol Bay', 'Bristol Channel': 'Bristolkanal', 'Caribbean Sea': 'Karibisches Meer',
  'Caspian Sea': 'Kaspisches Meer', 'Celebes Sea': 'Celebessee', 'Ceram Sea': 'Seramsee', 'Chesapeake Bay': 'Chesapeake Bay',
  'Chukchi Sea': 'Tschuktschensee', 'Columbia River': 'Columbia River', 'Cook Inlet': 'Cook Inlet', 'Coral Sea': 'Korallenmeer',
  'Davis Strait': 'Davisstraße', 'Drake Passage': 'Drakestraße', 'East China Sea': 'Ostchinesisches Meer', 'English Channel': 'Ärmelkanal',
  'Golfe du Lion': 'Golfe du Lion', 'Golfo San Jorge': 'Golfo San Jorge', 'Golfo de California': 'Golf von Kalifornien',
  'Golfo de Panamá': 'Golf von Panama', 'Great Australian Bight': 'Große Australische Bucht', 'Great Barrier Reef': 'Great Barrier Reef',
  'Greenland Sea': 'Grönlandsee', 'Gulf of Aden': 'Golf von Aden', 'Gulf of Alaska': 'Golf von Alaska', 'Gulf of Bothnia': 'Bottnischer Meerbusen',
  'Gulf of Carpentaria': 'Golf von Carpentaria', 'Gulf of Finland': 'Finnischer Meerbusen', 'Gulf of Guinea': 'Golf von Guinea',
  'Gulf of Honduras': 'Golf von Honduras', 'Gulf of Kutch': 'Golf von Kachchh', 'Gulf of Maine': 'Golf von Maine', 'Gulf of Mannar': 'Golf von Mannar',
  'Gulf of Mexico': 'Golf von Mexiko', 'Gulf of Oman': 'Golf von Oman', 'Gulf of Saint Lawrence': 'Sankt-Lorenz-Golf',
  'Gulf of Thailand': 'Golf von Thailand', 'Gulf of Tonkin': 'Golf von Tonkin', 'Hudson Bay': 'Hudson Bay', 'Hudson Strait': 'Hudsonstraße',
  'Indian Ocean': 'Indischer Ozean', 'Inner Sea': 'Seto-Inlandsee', 'Inner Seas': 'Schottische See', 'Ionian Sea': 'Ionisches Meer',
  'Irish Sea': 'Irische See', 'James Bay': 'James Bay', 'Java Sea': 'Javasee', 'Kara Sea': 'Karasee', 'Korea Strait': 'Koreastraße',
  'Labrador Sea': 'Labradorsee', 'Laccadive Sea': 'Lakkadivensee', 'Laptev Sea': 'Laptewsee', 'Luzon Strait': 'Luzonstraße',
  'Makassar Strait': 'Straße von Makassar', 'Mediterranean Sea': 'Mittelmeer', 'Melville Bay': 'Melville-Bucht', 'Molucca Sea': 'Molukkensee',
  'Mozambique Channel': 'Straße von Mosambik', 'North Atlantic Ocean': 'Nordatlantik', 'North Pacific Ocean': 'Nordpazifik', 'North Sea': 'Nordsee',
  'Norwegian Sea': 'Europäisches Nordmeer', 'Persian Gulf': 'Persischer Golf', 'Philippine Sea': 'Philippinensee', 'Red Sea': 'Rotes Meer',
  'Ross Sea': 'Rossmeer', 'Río de la Plata': 'Río de la Plata', 'Sargasso Sea': 'Sargassosee', 'Scotia Sea': 'Scotiasee',
  'Sea of Japan': 'Japanisches Meer', 'Sea of Okhotsk': 'Ochotskisches Meer', 'Shelikhova Gulf': 'Schelichow-Golf', 'Solomon Sea': 'Salomonensee',
  'South Atlantic Ocean': 'Südatlantik', 'South China Sea': 'Südchinesisches Meer', 'South Pacific Ocean': 'Südpazifik',
  'Southern Ocean': 'Südlicher Ozean', 'Strait of Gibraltar': 'Straße von Gibraltar', 'Strait of Malacca': 'Straße von Malakka',
  'Strait of Singapore': 'Straße von Singapur', 'Straits of Florida': 'Floridastraße', 'Sulu Sea': 'Sulusee', 'Taiwan Strait': 'Taiwanstraße',
  'Tasman Sea': 'Tasmansee', 'The North Western Passages': 'Nordwestpassage', 'Timor Sea': 'Timorsee', 'Tyrrhenian Sea': 'Tyrrhenisches Meer',
  'Ungava Bay': 'Ungava-Bucht', 'Viscount Melville Sound': 'Viscount-Melville-Sund', 'Weddell Sea': 'Weddellmeer', 'White Sea': 'Weißes Meer',
  'Yangtze River': 'Jangtsekiang', 'Yellow Sea': 'Gelbes Meer',
};
// A sea or ocean by its English name; an unknown name comes back unchanged.
export const waterName = (en) => WATERS[en] || en;

// im Südpazifik · im Indischen Ozean · in der Tasmansee: where something lies, from the German name.
export function inWater(name) {
  const n = String(name);
  let m;
  if ((m = n.match(/^(.+)es Meer$/))) return `im ${m[1]}en Meer`;
  if ((m = n.match(/^(.+)er (Ozean|Golf|Meerbusen)$/))) return `im ${m[1]}en ${m[2]}`;
  if ((m = n.match(/^(.+)e (See|Bucht)$/))) return `in der ${m[1].replace(/e /g, 'en ')}en ${m[2]}`;
  if (/(see|See|straße|bucht|Bucht|passage)$/.test(n) || /^Straße /.test(n)) return `in der ${n}`;
  if (/(meer|Meer|atlantik|pazifik|Golf|golf|kanal|Sund)$/.test(n) || /^Golf /.test(n)) return `im ${n}`;
  return `im Seegebiet ${n}`;
}

// zu Lettland · zur Schweiz · zum Iran · zu den USA: "die Grenze zur Schweiz", "Fragen zum Iran".
export function zuCountry(iso3, name, wrap) {
  const d = decline(iso3, name, 'dat');
  const lead = { der: 'zur', dem: 'zum', den: 'zu den' }[d.article] || 'zu';
  return `${lead} ${put(d.name, wrap)}`;
}
// von Lettland · von der Schweiz · vom Iran · von den USA: "umgeben von der Schweiz", "entfernt vom Iran".
export function vonCountry(iso3, name, wrap) {
  const d = decline(iso3, name, 'dat');
  const lead = { der: 'von der', dem: 'vom', den: 'von den' }[d.article] || 'von';
  return `${lead} ${put(d.name, wrap)}`;
}
