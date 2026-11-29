// World Survey: Lithuanian grammar for place names. No imports, no DOM: the game (src/i18n/lt.js, in the
// browser) and the page builders (tools/i18n/lt.mjs, in Node) both load this file.
//
// Lithuanian declines names, so a sentence that names a country needs the right case of it: "Latvijos
// sostinė" (genitive), "Latvijoje" (locative: in Latvia), "ribojasi su Latvija" (instrumental), "į Latviją"
// (accusative after "į": to Latvia). Every country, territory, capital, region and subregion the data names is
// in the tables below as its nominative and its genitive, the forms VLKK lists and dictionaries give. The
// pair says which words of a name decline and how: a word that is the same in both ("Amerikos" in "Jungtinės
// Amerikos Valstijos", "Pusiaujo" in "Pusiaujo Gvinėja") is a fixed genitive and never changes; a word that
// differs declines by the paradigm its two endings show (-as/-o, -is/-io, -us/-aus, -a/-os, -ė/-ės, -ai/-ų,
// -os/-ų, -ės/-ių, -oji/-osios, -asis/-ojo, -ysis/-iojo …). The dative, accusative, instrumental and locative
// follow from that. The few cells where usage departs from the rule are written out (FORMS_OVERRIDE).
//
// Indeclinable names: VLKK leaves foreign names ending in a vowel other than -a or -ė unchanged when they
// are not adapted (Peru, Nauru, Palau, Tuvalu, Vanuatu; capitals Baku, Timpu, Maseru, Nasau, Bisau,
// Katmandu, Uagadugu). Their nominative and genitive are the same word, so every case is that word: "Peru
// sostinė", "Peru gyvena …". Names that Lithuanian has adapted decline like any other noun: Togas (Togo),
// Malis (Malio), Lesotas (Lesoto), Monakas (Monako), Burundis (Burundžio), Kiribatis (Kiribačio), Samoa
// (Samoos), Tonga (Tongos).
//
// Every helper takes the ISO 3166-1 alpha-3 code and the name as data/names.json prints it, and declines THAT
// name. A row is used only when the name it was written for arrives; any other name (an override changed, or
// the names file did not load and the English name is used) is printed unchanged in every case, and
// hasForms() tells a sentence so: it can then choose a construction that needs no case ("šalis: Kongas").
//
//   nomCountry('LVA', 'Latvija')                    Latvija
//   genCountry('LVA', 'Latvija')                    Latvijos              (Latvijos sostinė)
//   datCountry('LVA', 'Latvija')                    Latvijai
//   accCountry('LVA', 'Latvija')                    Latviją               (Rask Latviją)
//   insCountry('LVA', 'Latvija')                    Latvija               (ribojasi su Latvija)
//   inCountry('USA', 'Jungtinės Amerikos Valstijos') Jungtinėse Amerikos Valstijose   (locative)
//   toCountry('LVA', 'Latvija')                     į Latviją
//   fromCountry('LVA', 'Latvija')                   iš Latvijos
//   withCountry('LVA', 'Latvija')                   su Latvija
//   isPlural('NLD', 'Nyderlandai')                  true                  gender(): 'm' | 'f' | null
//
// An optional last argument wraps the declined name, for markup: genCountry('LVA', 'Latvija', (s) => `<b>${s}</b>`).

// ---------- The declension engine ----------

export const CASES = ['nom', 'gen', 'dat', 'acc', 'ins', 'loc'];

// One word from its nominative and genitive: the six forms, its gender ('m' | 'f') and number, or null when
// the pair does not match a paradigm (the word is then kept as it is).
function paradigm(nom, gen) {
  const cut = (w, n) => w.slice(0, w.length - n);
  const ends = (w, s) => w.endsWith(s);
  if (nom === gen) return null;
  // definite adjectives first: they end like nouns
  if (ends(nom, 'oji') && ends(gen, 'osios')) { const s = cut(nom, 3); return { f: [nom, gen, `${s}ajai`, `${s}ąją`, `${s}ąja`, `${s}ojoje`], g: 'f', pl: false }; }
  if (ends(nom, 'asis') && ends(gen, 'ojo')) { const s = cut(nom, 4); return { f: [nom, gen, `${s}ajam`, `${s}ąjį`, `${s}uoju`, `${s}ajame`], g: 'm', pl: false }; }
  if ((ends(nom, 'ysis') || ends(nom, 'usis')) && ends(gen, 'iojo')) {
    const s = cut(nom, 4), gs = cut(gen, 4), acc = ends(nom, 'ysis') ? `${s}įjį` : `${s}ųjį`;
    return { f: [nom, gen, `${gs}iajam`, acc, `${gs}iuoju`, `${gs}iajame`], g: 'm', pl: false };
  }
  if (ends(nom, 'ieji') && ends(gen, 'ųjų')) { const s = cut(nom, 4); return { f: [nom, gen, `${s}iesiems`, `${s}uosius`, `${s}aisiais`, `${s}uosiuose`], g: 'm', pl: true }; }
  // plurals
  if (ends(nom, 'iai') && ends(gen, 'ių')) { const s = cut(nom, 3); return { f: [nom, gen, `${s}iams`, `${s}ius`, `${s}iais`, `${s}iuose`], g: 'm', pl: true }; }
  if (ends(nom, 'ai') && ends(gen, 'ų')) { const s = cut(nom, 2); return { f: [nom, gen, `${s}ams`, `${s}us`, `${s}ais`, `${s}uose`], g: 'm', pl: true }; }
  if (ends(nom, 'os') && ends(gen, 'ų')) { const s = cut(nom, 2); return { f: [nom, gen, `${s}oms`, `${s}as`, `${s}omis`, `${s}ose`], g: 'f', pl: true }; }
  if (ends(nom, 'ės') && ends(gen, 'ių')) { const s = cut(nom, 2); return { f: [nom, gen, `${s}ėms`, `${s}es`, `${s}ėmis`, `${s}ėse`], g: 'f', pl: true }; }
  if (ends(nom, 'ys') && ends(gen, 'ių')) { const s = cut(nom, 2); return { f: [nom, gen, `${s}ims`, `${s}is`, `${s}imis`, `${s}yse`], g: 'f', pl: true }; }
  // singular nouns (and the indefinite adjectives that decline like them: Jungtinė, Demokratinė)
  if (ends(nom, 'ias') && ends(gen, 'io')) { const s = cut(nom, 3); return { f: [nom, gen, `${s}iui`, `${s}ią`, `${s}iu`, `${s}yje`], g: 'm', pl: false }; }
  if (ends(nom, 'as') && ends(gen, 'o')) { const s = cut(nom, 2); return { f: [nom, gen, `${s}ui`, `${s}ą`, `${s}u`, `${s}e`], g: 'm', pl: false }; }
  // -is/-ys with a genitive in -io: the genitive stem carries the č/dž of Haičio, Burundžio
  if ((ends(nom, 'is') || ends(nom, 'ys')) && ends(gen, 'io')) { const s = cut(nom, 2), gs = cut(gen, 2); return { f: [nom, gen, `${gs}iui`, `${s}į`, `${gs}iu`, `${s}yje`], g: 'm', pl: false }; }
  // feminine -is with a genitive in -ies (sritis, šalis)
  if (ends(nom, 'is') && ends(gen, 'ies')) { const s = cut(nom, 2); return { f: [nom, gen, `${palatal(s)}iai`, `${s}į`, `${s}imi`, `${s}yje`], g: 'f', pl: false }; }
  if (ends(nom, 'us') && ends(gen, 'aus')) { const s = cut(nom, 2); return { f: [nom, gen, `${s}ui`, `${s}ų`, `${s}umi`, `${s}uje`], g: 'm', pl: false }; }
  if (ends(nom, 'a') && ends(gen, 'os')) { const s = cut(nom, 1); return { f: [nom, gen, `${s}ai`, `${s}ą`, `${s}a`, `${s}oje`], g: 'f', pl: false }; }
  if (ends(nom, 'ė') && ends(gen, 'ės')) { const s = cut(nom, 1); return { f: [nom, gen, `${s}ei`, `${s}ę`, `${s}e`, `${s}ėje`], g: 'f', pl: false }; }
  return null;
}

// A whole name from its nominative and genitive: { nom, gen, dat, acc, ins, loc, g, pl, declines }. The head
// (gender and number) is the first word that declines.
function declinePair(nom, gen = nom) {
  const a = String(nom).split(' '), b = String(gen).split(' ');
  const out = { nom: String(nom), gen: String(gen), dat: String(nom), acc: String(nom), ins: String(nom), loc: String(nom), g: null, pl: false, declines: false };
  if (a.length !== b.length) return { ...out, gen: String(nom) };
  const cols = a.map((w, i) => paradigm(w, b[i]));
  const head = cols.find(Boolean);
  if (!head) return out;
  CASES.forEach((kase, k) => { out[kase] = a.map((w, i) => (cols[i] ? cols[i].f[k] : w)).join(' '); });
  return { ...out, g: head.g, pl: head.pl, declines: true };
}

// The same for a word or name that has no row: the genitive is guessed from the nominative ending, and every
// word declines. Only for common nouns of the catalogs (currency and language names), never for an unknown
// country: there a wrong guess would print a word that does not exist.
const palatal = (stem) => stem.replace(/t$/, 'č').replace(/d$/, 'dž');
const GUESS = [
  [/oji$/, (w) => w.replace(/oji$/, 'osios')], [/asis$/, (w) => w.replace(/asis$/, 'ojo')],
  [/[yu]sis$/, (w) => `${palatal(w.slice(0, -4))}iojo`],
  [/iai$/, (w) => w.replace(/iai$/, 'ių')], [/ai$/, (w) => w.replace(/ai$/, 'ų')], [/os$/, (w) => w.replace(/os$/, 'ų')],
  [/ės$/, (w) => w.replace(/ės$/, 'ių')], [/ias$/, (w) => w.replace(/ias$/, 'io')], [/as$/, (w) => w.replace(/as$/, 'o')],
  [/[iy]s$/, (w) => `${palatal(w.slice(0, -2))}io`], [/us$/, (w) => w.replace(/us$/, 'aus')],
  [/a$/, (w) => w.replace(/a$/, 'os')], [/ė$/, (w) => w.replace(/ė$/, 'ės')],
];
function guessGen(word) {
  const w = String(word);
  const rule = GUESS.find(([re]) => re.test(w));
  return rule ? rule[1](w) : w;
}

// ---------- Countries and territories ----------
// [nominative, genitive], by ISO code. The names are the ones data/names.json carries for Lithuanian (CLDR with
// the corrections of tools/i18n/overrides/lt.json, which follow VLKK); a second pair is another usual name of
// the same place, kept so a sentence stays right if an override changes. All 195 sovereign states and the 47
// territories of data/countries.json were gone through one by one.
const COUNTRIES = {
  AFG: [['Afganistanas', 'Afganistano']], ALB: [['Albanija', 'Albanijos']], DZA: [['Alžyras', 'Alžyro']], AND: [['Andora', 'Andoros']],
  AGO: [['Angola', 'Angolos']], ATG: [['Antigva ir Barbuda', 'Antigvos ir Barbudos']], ARG: [['Argentina', 'Argentinos']],
  ARM: [['Armėnija', 'Armėnijos']], AUS: [['Australija', 'Australijos']], AUT: [['Austrija', 'Austrijos']],
  AZE: [['Azerbaidžanas', 'Azerbaidžano']], BHS: [['Bahamos', 'Bahamų']], BHR: [['Bahreinas', 'Bahreino']],
  BGD: [['Bangladešas', 'Bangladešo']], BRB: [['Barbadosas', 'Barbadoso']], BLR: [['Baltarusija', 'Baltarusijos']],
  BEL: [['Belgija', 'Belgijos']], BLZ: [['Belizas', 'Belizo']], BEN: [['Beninas', 'Benino']], BTN: [['Butanas', 'Butano']],
  BOL: [['Bolivija', 'Bolivijos']], BIH: [['Bosnija ir Hercegovina', 'Bosnijos ir Hercegovinos']], BWA: [['Botsvana', 'Botsvanos']],
  BRA: [['Brazilija', 'Brazilijos']], BRN: [['Brunėjus', 'Brunėjaus']], BGR: [['Bulgarija', 'Bulgarijos']],
  BFA: [['Burkina Fasas', 'Burkina Faso']], BDI: [['Burundis', 'Burundžio']], KHM: [['Kambodža', 'Kambodžos']],
  CMR: [['Kamerūnas', 'Kamerūno']], CAN: [['Kanada', 'Kanados']], CPV: [['Žaliasis Kyšulys', 'Žaliojo Kyšulio']],
  CAF: [['Centrinės Afrikos Respublika', 'Centrinės Afrikos Respublikos']], TCD: [['Čadas', 'Čado']], CHL: [['Čilė', 'Čilės']],
  CHN: [['Kinija', 'Kinijos']], COL: [['Kolumbija', 'Kolumbijos']], COM: [['Komorai', 'Komorų']], CRI: [['Kosta Rika', 'Kosta Rikos']],
  HRV: [['Kroatija', 'Kroatijos']], CUB: [['Kuba', 'Kubos']], CYP: [['Kipras', 'Kipro']], CZE: [['Čekija', 'Čekijos']],
  DNK: [['Danija', 'Danijos']], DJI: [['Džibutis', 'Džibučio']], DMA: [['Dominika', 'Dominikos']],
  DOM: [['Dominikos Respublika', 'Dominikos Respublikos']],
  COD: [['Kongo Demokratinė Respublika', 'Kongo Demokratinės Respublikos'], ['Kongas-Kinšasa', 'Kongo-Kinšasos']],
  ECU: [['Ekvadoras', 'Ekvadoro']], EGY: [['Egiptas', 'Egipto']], SLV: [['Salvadoras', 'Salvadoro']], GNQ: [['Pusiaujo Gvinėja', 'Pusiaujo Gvinėjos']],
  ERI: [['Eritrėja', 'Eritrėjos']], EST: [['Estija', 'Estijos']], SWZ: [['Esvatinis', 'Esvatinio'], ['Svazilandas', 'Svazilando']],
  ETH: [['Etiopija', 'Etiopijos']], FJI: [['Fidžis', 'Fidžio']], FIN: [['Suomija', 'Suomijos']], FRA: [['Prancūzija', 'Prancūzijos']],
  GAB: [['Gabonas', 'Gabono']], GMB: [['Gambija', 'Gambijos']], GEO: [['Gruzija', 'Gruzijos'], ['Sakartvelas', 'Sakartvelo']],
  DEU: [['Vokietija', 'Vokietijos']], GHA: [['Gana', 'Ganos']], GRC: [['Graikija', 'Graikijos']], GRD: [['Grenada', 'Grenados']],
  GTM: [['Gvatemala', 'Gvatemalos']], GIN: [['Gvinėja', 'Gvinėjos']], GNB: [['Bisau Gvinėja', 'Bisau Gvinėjos']], GUY: [['Gajana', 'Gajanos']],
  HTI: [['Haitis', 'Haičio']], HND: [['Hondūras', 'Hondūro']], HUN: [['Vengrija', 'Vengrijos']], ISL: [['Islandija', 'Islandijos']],
  IND: [['Indija', 'Indijos']], IDN: [['Indonezija', 'Indonezijos']], IRN: [['Iranas', 'Irano']], IRQ: [['Irakas', 'Irako']],
  IRL: [['Airija', 'Airijos']], ISR: [['Izraelis', 'Izraelio']], ITA: [['Italija', 'Italijos']], CIV: [['Dramblio Kaulo Krantas', 'Dramblio Kaulo Kranto']],
  JAM: [['Jamaika', 'Jamaikos']], JPN: [['Japonija', 'Japonijos']], JOR: [['Jordanija', 'Jordanijos']], KAZ: [['Kazachstanas', 'Kazachstano']],
  KEN: [['Kenija', 'Kenijos']], KIR: [['Kiribatis', 'Kiribačio']], KWT: [['Kuveitas', 'Kuveito']], KGZ: [['Kirgizija', 'Kirgizijos']],
  LAO: [['Laosas', 'Laoso']], LVA: [['Latvija', 'Latvijos']], LBN: [['Libanas', 'Libano']], LSO: [['Lesotas', 'Lesoto']],
  LBR: [['Liberija', 'Liberijos']], LBY: [['Libija', 'Libijos']], LIE: [['Lichtenšteinas', 'Lichtenšteino']], LTU: [['Lietuva', 'Lietuvos']],
  LUX: [['Liuksemburgas', 'Liuksemburgo']], MDG: [['Madagaskaras', 'Madagaskaro']], MWI: [['Malavis', 'Malavio']],
  MYS: [['Malaizija', 'Malaizijos']], MDV: [['Maldyvai', 'Maldyvų']], MLI: [['Malis', 'Malio']], MLT: [['Malta', 'Maltos']],
  MHL: [['Maršalo Salos', 'Maršalo Salų']], MRT: [['Mauritanija', 'Mauritanijos']], MUS: [['Mauricijus', 'Mauricijaus']],
  MEX: [['Meksika', 'Meksikos']], FSM: [['Mikronezija', 'Mikronezijos']], MDA: [['Moldova', 'Moldovos']], MCO: [['Monakas', 'Monako']],
  MNG: [['Mongolija', 'Mongolijos']], MNE: [['Juodkalnija', 'Juodkalnijos']], MAR: [['Marokas', 'Maroko']], MOZ: [['Mozambikas', 'Mozambiko']],
  MMR: [['Mianmaras', 'Mianmaro']], NAM: [['Namibija', 'Namibijos']], NRU: [['Nauru', 'Nauru']], NPL: [['Nepalas', 'Nepalo']],
  NLD: [['Nyderlandai', 'Nyderlandų']], NZL: [['Naujoji Zelandija', 'Naujosios Zelandijos']], NIC: [['Nikaragva', 'Nikaragvos']],
  NER: [['Nigeris', 'Nigerio']], NGA: [['Nigerija', 'Nigerijos']], PRK: [['Šiaurės Korėja', 'Šiaurės Korėjos']],
  MKD: [['Šiaurės Makedonija', 'Šiaurės Makedonijos']], NOR: [['Norvegija', 'Norvegijos']], OMN: [['Omanas', 'Omano']],
  PAK: [['Pakistanas', 'Pakistano']], PLW: [['Palau', 'Palau']], PSE: [['Palestina', 'Palestinos']], PAN: [['Panama', 'Panamos']],
  PNG: [['Papua Naujoji Gvinėja', 'Papua Naujosios Gvinėjos']], PRY: [['Paragvajus', 'Paragvajaus']], PER: [['Peru', 'Peru']],
  PHL: [['Filipinai', 'Filipinų']], POL: [['Lenkija', 'Lenkijos']], PRT: [['Portugalija', 'Portugalijos']], QAT: [['Kataras', 'Kataro']],
  COG: [['Kongo Respublika', 'Kongo Respublikos'], ['Kongas-Brazavilis', 'Kongo-Brazavilio']], ROU: [['Rumunija', 'Rumunijos']],
  RUS: [['Rusija', 'Rusijos']], RWA: [['Ruanda', 'Ruandos']], KNA: [['Sent Kitsas ir Nevis', 'Sent Kitso ir Nevio']],
  LCA: [['Sent Lusija', 'Sent Lusijos']], VCT: [['Sent Vinsentas ir Grenadinai', 'Sent Vinsento ir Grenadinų']],
  WSM: [['Samoa', 'Samoos']], SMR: [['San Marinas', 'San Marino']], STP: [['San Tomė ir Prinsipė', 'San Tomės ir Prinsipės']],
  SAU: [['Saudo Arabija', 'Saudo Arabijos']], SEN: [['Senegalas', 'Senegalo']], SRB: [['Serbija', 'Serbijos']], SYC: [['Seišeliai', 'Seišelių']],
  SLE: [['Siera Leonė', 'Siera Leonės']], SGP: [['Singapūras', 'Singapūro']], SVK: [['Slovakija', 'Slovakijos']], SVN: [['Slovėnija', 'Slovėnijos']],
  SLB: [['Saliamono Salos', 'Saliamono Salų']], SOM: [['Somalis', 'Somalio']], ZAF: [['Pietų Afrikos Respublika', 'Pietų Afrikos Respublikos']],
  KOR: [['Pietų Korėja', 'Pietų Korėjos']], SSD: [['Pietų Sudanas', 'Pietų Sudano']], ESP: [['Ispanija', 'Ispanijos']], LKA: [['Šri Lanka', 'Šri Lankos']],
  SDN: [['Sudanas', 'Sudano']], SUR: [['Surinamas', 'Surinamo']], SWE: [['Švedija', 'Švedijos']], CHE: [['Šveicarija', 'Šveicarijos']],
  SYR: [['Sirija', 'Sirijos']], TJK: [['Tadžikija', 'Tadžikijos']], TZA: [['Tanzanija', 'Tanzanijos']], THA: [['Tailandas', 'Tailando']],
  TLS: [['Rytų Timoras', 'Rytų Timoro']], TGO: [['Togas', 'Togo']], TON: [['Tonga', 'Tongos']], TTO: [['Trinidadas ir Tobagas', 'Trinidado ir Tobago']],
  TUN: [['Tunisas', 'Tuniso']], TUR: [['Turkija', 'Turkijos']], TKM: [['Turkmėnistanas', 'Turkmėnistano']], TUV: [['Tuvalu', 'Tuvalu']],
  UGA: [['Uganda', 'Ugandos']], UKR: [['Ukraina', 'Ukrainos']], ARE: [['Jungtiniai Arabų Emyratai', 'Jungtinių Arabų Emyratų']],
  GBR: [['Jungtinė Karalystė', 'Jungtinės Karalystės']],
  USA: [['Jungtinės Amerikos Valstijos', 'Jungtinių Amerikos Valstijų'], ['JAV', 'JAV'], ['Jungtinės Valstijos', 'Jungtinių Valstijų']],
  URY: [['Urugvajus', 'Urugvajaus']], UZB: [['Uzbekistanas', 'Uzbekistano']], VUT: [['Vanuatu', 'Vanuatu']],
  VAT: [['Vatikanas', 'Vatikano'], ['Vatikano Miesto Valstybė', 'Vatikano Miesto Valstybės']], VEN: [['Venesuela', 'Venesuelos']],
  VNM: [['Vietnamas', 'Vietnamo']], YEM: [['Jemenas', 'Jemeno']], ZMB: [['Zambija', 'Zambijos']], ZWE: [['Zimbabvė', 'Zimbabvės']],

  // ---------- Territories the atlas also names ----------
  ALA: [['Alandų Salos', 'Alandų Salų']], ASM: [['Amerikos Samoa', 'Amerikos Samoos']], AIA: [['Angilija', 'Angilijos']],
  ATA: [['Antarktida', 'Antarktidos']], ABW: [['Aruba', 'Arubos']], ATC: [['Ašmoro ir Kartjė Salos', 'Ašmoro ir Kartjė Salų']],
  BMU: [['Bermuda', 'Bermudos']], IOT: [['Indijos Vandenyno Britų Sritis', 'Indijos Vandenyno Britų Srities']],
  VGB: [['Didžiosios Britanijos Mergelių Salos', 'Didžiosios Britanijos Mergelių Salų']], CYM: [['Kaimanų Salos', 'Kaimanų Salų']],
  COK: [['Kuko Salos', 'Kuko Salų']], CUW: [['Kiurasao', 'Kiurasao']], FLK: [['Folklando Salos', 'Folklando Salų']],
  FRO: [['Farerų Salos', 'Farerų Salų']], PYF: [['Prancūzijos Polinezija', 'Prancūzijos Polinezijos']],
  ATF: [['Prancūzijos Pietų Sritys', 'Prancūzijos Pietų Sričių']], GRL: [['Grenlandija', 'Grenlandijos']], GUM: [['Guamas', 'Guamo']],
  GGY: [['Gernsis', 'Gernsio']], HMD: [['Herdo ir Makdonaldo Salos', 'Herdo ir Makdonaldo Salų']], HKG: [['Honkongas', 'Honkongo']],
  IOA: [['Australijos Indijos vandenyno teritorijos', 'Australijos Indijos vandenyno teritorijų']], IMN: [['Meno Sala', 'Meno Salos']],
  JEY: [['Džersis', 'Džersio']], XKX: [['Kosovas', 'Kosovo']], MAC: [['Makao', 'Makao']], MSR: [['Montseratas', 'Montserato']],
  NCL: [['Naujoji Kaledonija', 'Naujosios Kaledonijos']], NIU: [['Niujė', 'Niujės']], NFK: [['Norfolko Sala', 'Norfolko Salos']],
  CYN: [['Šiaurės Kipras', 'Šiaurės Kipro']], MNP: [['Šiaurės Marianų Salos', 'Šiaurės Marianų Salų']], PCN: [['Pitkerno Salos', 'Pitkerno Salų']],
  PRI: [['Puerto Rikas', 'Puerto Riko']], BLM: [['Sen Bartelemi', 'Sen Bartelemi']], SHN: [['Šv. Elenos Sala', 'Šv. Elenos Salos']],
  MAF: [['Sen Martenas', 'Sen Marteno']], SPM: [['Sen Pjeras ir Mikelonas', 'Sen Pjero ir Mikelono']], KAS: [['Siačeno ledynas', 'Siačeno ledyno']],
  SXM: [['Sint Martenas', 'Sint Marteno']], SOL: [['Somalilandas', 'Somalilando']],
  SGS: [['Pietų Džordžija ir Pietų Sandvičo Salos', 'Pietų Džordžijos ir Pietų Sandvičo Salų']], TWN: [['Taivanas', 'Taivano']],
  TCA: [['Terkso ir Kaikoso Salos', 'Terkso ir Kaikoso Salų']], VIR: [['JAV Mergelių Salos', 'JAV Mergelių Salų']],
  WLF: [['Volisas ir Futūna', 'Voliso ir Futūnos']], ESH: [['Vakarų Sachara', 'Vakarų Sacharos']],
};

// Cells where usage departs from the paradigm: "Samoje", not "Samooje".
const FORMS_OVERRIDE = {
  Samoa: { loc: 'Samoje' },
  'Amerikos Samoa': { loc: 'Amerikos Samoje' },
};

// The codes the tables decide, for the checks: every sovereign state and every territory of the data.
export const LT_COUNTRY_CODES = Object.keys(COUNTRIES);

const built = new Map();
const formsOf = (nom, gen) => {
  const key = `${nom}|${gen}`;
  if (!built.has(key)) built.set(key, { ...declinePair(nom, gen), ...(FORMS_OVERRIDE[nom] || {}) });
  return built.get(key);
};
const unchanged = (name) => { const n = String(name ?? ''); return { nom: n, gen: n, dat: n, acc: n, ins: n, loc: n, g: null, pl: false, declines: false, known: false }; };

// Everything Lithuanian needs to know about a country name: its six cases, gender ('m' | 'f' | null for an
// indeclinable name) and number, `declines` (false for Peru, Tuvalu …) and `known` (false when no row was
// written for this name: the name is then printed unchanged).
export function countryForms(iso3, name) {
  const rows = COUNTRIES[iso3];
  const n = name == null || name === '' ? (rows ? rows[0][0] : '') : String(name);
  const row = rows?.find(([nom]) => nom === n);
  return row ? { ...formsOf(row[0], row[1]), known: true } : unchanged(n);
}

const put = (text, wrap) => (typeof wrap === 'function' ? wrap(text) : text);
const caseOf = (kase) => (iso3, name, wrap) => put(countryForms(iso3, name)[kase], wrap);

// Latvija · Jungtinės Amerikos Valstijos · Peru
export const nomCountry = caseOf('nom');
// Latvijos · Jungtinių Amerikos Valstijų · Peru: "Latvijos sostinė", "Peru vėliava"
export const genCountry = caseOf('gen');
// Latvijai · Jungtinėms Amerikos Valstijoms
export const datCountry = caseOf('dat');
// Latviją · Jungtines Amerikos Valstijas: "Rask Latviją", "pasirinkai Latviją"
export const accCountry = caseOf('acc');
// Latvija · Jungtinėmis Amerikos Valstijomis: "ribojasi su Latvija"
export const insCountry = caseOf('ins');
// Latvijoje · Jungtinėse Amerikos Valstijose · Peru: where something is (the locative, no preposition)
export const locCountry = caseOf('loc');
export const inCountry = locCountry;
// į Latviją · į Jungtines Amerikos Valstijas · į Peru
export const toCountry = (iso3, name, wrap) => `į ${accCountry(iso3, name, wrap)}`;
// iš Latvijos · iš Jungtinių Amerikos Valstijų
export const fromCountry = (iso3, name, wrap) => `iš ${genCountry(iso3, name, wrap)}`;
// su Latvija · su Jungtinėmis Amerikos Valstijomis
export const withCountry = (iso3, name, wrap) => `su ${insCountry(iso3, name, wrap)}`;
// Any case by name: countryCase('LVA', 'Latvija', 'loc') -> 'Latvijoje'.
export const countryCase = (iso3, name, kase, wrap) => put(countryForms(iso3, name)[kase] ?? String(name ?? ''), wrap);

// True for Nyderlandai, Bahamos, Jungtinės Amerikos Valstijos: an adjective or a pronoun takes the plural.
export const isPlural = (iso3, name) => countryForms(iso3, name).pl;
// 'm' (Iranas, Nyderlandai), 'f' (Latvija, Bahamos) or null (Peru, an unknown name).
export const gender = (iso3, name) => countryForms(iso3, name).g;
// False for an indeclinable name and for a name the table does not know.
export const declines = (iso3, name) => countryForms(iso3, name).declines;
// True when the forms were decided for this name, so a sentence may rely on them.
export const hasForms = (iso3, name) => countryForms(iso3, name).known;
// An adjective or participle agreed with a country: agree('LVA', 'Latvija', ['apsuptas', 'apsupta', 'apsupti',
// 'apsuptos']) is "apsupta". An indeclinable or unknown name agrees as a feminine "šalis" (valstybė) would,
// which is how Lithuanian treats Peru, Tuvalu: "Peru – Pietų Amerikos valstybė, apsupta …".
export function agree(iso3, name, [m, f, mp, fp]) {
  const c = countryForms(iso3, name);
  if (c.pl) return c.g === 'f' ? fp : mp;
  return c.g === 'm' ? m : f;
}
// jo · jos · jų: the pronoun that refers back to a country ("jos sostinė"). Null for an indeclinable or unknown
// name, where a sentence repeats the name or says "šios šalies".
export function pronounGen(iso3, name) {
  const c = countryForms(iso3, name);
  if (!c.declines) return null;
  return c.pl ? 'jų' : c.g === 'm' ? 'jo' : 'jos';
}

// ---------- Capitals ----------
// [nominative, genitive] of the capitals data/names.json names in Lithuanian (Wikidata labels and the
// overrides), for the sentences that put a capital in a case: "už 240 km nuo Limos", "Limos antipodas".
const CAPITALS = [
  ['Kabulas', 'Kabulo'], ['Tirana', 'Tiranos'], ['Alžyras', 'Alžyro'], ['Andora la Velja', 'Andoros la Veljos'], ['Luanda', 'Luandos'],
  ['Sent Džonsas', 'Sent Džonso'], ['Buenos Airės', 'Buenos Airių'], ['Jerevanas', 'Jerevano'], ['Kanbera', 'Kanberos'], ['Viena', 'Vienos'],
  ['Baku', 'Baku'], ['Nasau', 'Nasau'], ['Manama', 'Manamos'], ['Daka', 'Dakos'], ['Bridžtaunas', 'Bridžtauno'], ['Minskas', 'Minsko'],
  ['Briuselis', 'Briuselio'], ['Belmopanas', 'Belmopano'], ['Porto Novas', 'Porto Novo'], ['Timpu', 'Timpu'], ['Sukrė', 'Sukrės'],
  ['Sarajevas', 'Sarajevo'], ['Gaboronas', 'Gaborono'], ['Brazilija', 'Brazilijos'], ['Bandar Seri Begavanas', 'Bandar Seri Begavano'],
  ['Sofija', 'Sofijos'], ['Uagadugu', 'Uagadugu'], ['Gitega', 'Gitegos'], ['Pnompenis', 'Pnompenio'], ['Jaundė', 'Jaundės'], ['Otava', 'Otavos'],
  ['Praja', 'Prajos'], ['Bangis', 'Bangio'], ['Ndžamena', 'Ndžamenos'], ['Santjagas', 'Santjago'], ['Pekinas', 'Pekino'], ['Bogota', 'Bogotos'],
  ['Moronis', 'Moronio'], ['San Chosė', 'San Chosės'], ['Zagrebas', 'Zagrebo'], ['Havana', 'Havanos'], ['Nikosija', 'Nikosijos'], ['Praha', 'Prahos'],
  ['Kopenhaga', 'Kopenhagos'], ['Džibutis', 'Džibučio'], ['Rozo', 'Rozo'], ['Santo Domingas', 'Santo Domingo'], ['Kinšasa', 'Kinšasos'],
  ['Kitas', 'Kito'], ['Kairas', 'Kairo'], ['San Salvadoras', 'San Salvadoro'], ['Malabas', 'Malabo'], ['Asmara', 'Asmaros'], ['Talinas', 'Talino'],
  ['Lobamba', 'Lobambos'], ['Adis Abeba', 'Adis Abebos'], ['Suva', 'Suvos'], ['Helsinkis', 'Helsinkio'], ['Paryžius', 'Paryžiaus'],
  ['Librevilis', 'Librevilio'], ['Bandžulis', 'Bandžulio'], ['Tbilisis', 'Tbilisio'], ['Berlynas', 'Berlyno'], ['Akra', 'Akros'], ['Atėnai', 'Atėnų'],
  ['Sent Džordžesas', 'Sent Džordžeso'], ['Gvatemala', 'Gvatemalos'], ['Konakris', 'Konakrio'], ['Bisau', 'Bisau'], ['Džordžtaunas', 'Džordžtauno'],
  ['Port o Prensas', 'Port o Prenso'], ['Tegusigalpa', 'Tegusigalpos'], ['Budapeštas', 'Budapešto'], ['Reikjavikas', 'Reikjaviko'],
  ['Naujasis Delis', 'Naujojo Delio'], ['Džakarta', 'Džakartos'], ['Teheranas', 'Teherano'], ['Bagdadas', 'Bagdado'], ['Dublinas', 'Dublino'],
  ['Jeruzalė', 'Jeruzalės'], ['Roma', 'Romos'], ['Jamusukras', 'Jamusukro'], ['Kingstonas', 'Kingstono'], ['Tokijas', 'Tokijo'], ['Amanas', 'Amano'],
  ['Astana', 'Astanos'], ['Nairobis', 'Nairobio'], ['Pietų Tarava', 'Pietų Taravos'], ['Kuveitas', 'Kuveito'], ['Biškekas', 'Biškeko'],
  ['Vientianas', 'Vientiano'], ['Ryga', 'Rygos'], ['Beirutas', 'Beiruto'], ['Maseru', 'Maseru'], ['Monrovija', 'Monrovijos'], ['Tripolis', 'Tripolio'],
  ['Vaducas', 'Vaduco'], ['Vilnius', 'Vilniaus'], ['Liuksemburgas', 'Liuksemburgo'], ['Antananaryvas', 'Antananaryvo'], ['Lilongvė', 'Lilongvės'],
  ['Kvala Lumpūras', 'Kvala Lumpūro'], ['Malė', 'Malės'], ['Bamakas', 'Bamako'], ['Valeta', 'Valetos'], ['Madžūras', 'Madžūro'],
  ['Nuakšotas', 'Nuakšoto'], ['Port Luisas', 'Port Luiso'], ['Meksikas', 'Meksiko'], ['Palikyras', 'Palikyro'], ['Kišiniovas', 'Kišiniovo'],
  ['Monakas', 'Monako'], ['Ulan Batoras', 'Ulan Batoro'], ['Podgorica', 'Podgoricos'], ['Rabatas', 'Rabato'], ['Maputas', 'Maputo'],
  ['Neipidas', 'Neipido'], ['Vindhukas', 'Vindhuko'], ['Jarenas', 'Jareno'], ['Katmandu', 'Katmandu'], ['Amsterdamas', 'Amsterdamo'],
  ['Velingtonas', 'Velingtono'], ['Managva', 'Managvos'], ['Niamėjus', 'Niamėjaus'], ['Abudža', 'Abudžos'], ['Pchenjanas', 'Pchenjano'],
  ['Skopjė', 'Skopjės'], ['Oslas', 'Oslo'], ['Maskatas', 'Maskato'], ['Islamabadas', 'Islamabado'], ['Ngerulmudas', 'Ngerulmudo'],
  ['Ramala', 'Ramalos'], ['Panama', 'Panamos'], ['Port Morsbis', 'Port Morsbio'], ['Asunsjonas', 'Asunsjono'], ['Lima', 'Limos'],
  ['Manila', 'Manilos'], ['Varšuva', 'Varšuvos'], ['Lisabona', 'Lisabonos'], ['Doha', 'Dohos'], ['Brazavilis', 'Brazavilio'],
  ['Bukareštas', 'Bukarešto'], ['Maskva', 'Maskvos'], ['Kigalis', 'Kigalio'], ['Basteras', 'Bastero'], ['Kastris', 'Kastrio'],
  ['Kingstaunas', 'Kingstauno'], ['Apija', 'Apijos'], ['San Marinas', 'San Marino'], ['San Tomė', 'San Tomės'], ['Rijadas', 'Rijado'],
  ['Dakaras', 'Dakaro'], ['Belgradas', 'Belgrado'], ['Viktorija', 'Viktorijos'], ['Fritaunas', 'Fritauno'], ['Singapūras', 'Singapūro'],
  ['Bratislava', 'Bratislavos'], ['Liubliana', 'Liublianos'], ['Honiara', 'Honiaros'], ['Mogadišas', 'Mogadišo'], ['Pretorija', 'Pretorijos'],
  ['Seulas', 'Seulo'], ['Džuba', 'Džubos'], ['Madridas', 'Madrido'], ['Kolombas', 'Kolombo'], ['Chartumas', 'Chartumo'], ['Paramaribas', 'Paramaribo'],
  ['Stokholmas', 'Stokholmo'], ['Bernas', 'Berno'], ['Damaskas', 'Damasko'], ['Dušanbė', 'Dušanbės'], ['Dodoma', 'Dodomos'], ['Bankokas', 'Bankoko'],
  ['Dilis', 'Dilio'], ['Lomė', 'Lomės'], ['Nukualofa', 'Nukualofos'], ['Port of Speinas', 'Port of Speino'], ['Tunisas', 'Tuniso'], ['Ankara', 'Ankaros'],
  ['Ašchabadas', 'Ašchabado'], ['Funafutis', 'Funafučio'], ['Kampala', 'Kampalos'], ['Kyjivas', 'Kyjivo'], ['Kijevas', 'Kijevo'], ['Abu Dabis', 'Abu Dabio'],
  ['Londonas', 'Londono'], ['Vašingtonas', 'Vašingtono'], ['Montevidėjas', 'Montevidėjo'], ['Taškentas', 'Taškento'], ['Port Vila', 'Port Vilos'],
  ['Vatikanas', 'Vatikano'], ['Karakasas', 'Karakaso'], ['Hanojus', 'Hanojaus'], ['Sana', 'Sanos'], ['Lusaka', 'Lusakos'], ['Hararė', 'Hararės'],
];
const CAPITAL_GEN = new Map(CAPITALS);

// The forms of a capital; a name the table does not hold is printed unchanged (known: false).
export function capitalForms(name) {
  const n = String(name ?? '');
  return CAPITAL_GEN.has(n) ? { ...formsOf(n, CAPITAL_GEN.get(n)), known: true } : unchanged(n);
}
// Limos · Vilniaus · Baku: "nuo Limos", "Limos antipodas"
export const genCapital = (name, wrap) => put(capitalForms(name).gen, wrap);
// Limoje · Vilniuje
export const locCapital = (name, wrap) => put(capitalForms(name).loc, wrap);
export const capitalCase = (name, kase, wrap) => put(capitalForms(name)[kase], wrap);
export const hasCapitalForms = (name) => capitalForms(name).known;

// ---------- Regions, subregions and the course's groups ----------
// By the English id of data/countries.json (and of src/game/course.js), [nominative, genitive]. The names are
// the ones data/names.json carries after tools/i18n/overrides/lt.json; they also serve a caller that has the
// id alone (the route texts).
const PLACES = {
  World: ['Pasaulis', 'Pasaulio'],
  Europe: ['Europa', 'Europos'], Asia: ['Azija', 'Azijos'], Africa: ['Afrika', 'Afrikos'], Americas: ['Amerika', 'Amerikos'],
  Oceania: ['Okeanija', 'Okeanijos'], Antarctic: ['Antarktida', 'Antarktidos'],
  'Western Europe': ['Vakarų Europa', 'Vakarų Europos'], 'Northern Europe': ['Šiaurės Europa', 'Šiaurės Europos'],
  'Southern Europe': ['Pietų Europa', 'Pietų Europos'], 'Central Europe': ['Vidurio Europa', 'Vidurio Europos'],
  'Southeast Europe': ['Pietryčių Europa', 'Pietryčių Europos'], 'Eastern Europe': ['Rytų Europa', 'Rytų Europos'],
  'Eastern Asia': ['Rytų Azija', 'Rytų Azijos'], 'South-Eastern Asia': ['Pietryčių Azija', 'Pietryčių Azijos'],
  'Southern Asia': ['Pietų Azija', 'Pietų Azijos'], 'Central Asia': ['Centrinė Azija', 'Centrinės Azijos'], 'Western Asia': ['Vakarų Azija', 'Vakarų Azijos'],
  'Northern Africa': ['Šiaurės Afrika', 'Šiaurės Afrikos'], 'Western Africa': ['Vakarų Afrika', 'Vakarų Afrikos'],
  'Middle Africa': ['Centrinė Afrika', 'Centrinės Afrikos'], 'Eastern Africa': ['Rytų Afrika', 'Rytų Afrikos'],
  'Southern Africa': ['Pietinė Afrika', 'Pietinės Afrikos'], 'North America': ['Šiaurės Amerika', 'Šiaurės Amerikos'],
  'Central America': ['Centrinė Amerika', 'Centrinės Amerikos'], Caribbean: ['Karibai', 'Karibų'], 'South America': ['Pietų Amerika', 'Pietų Amerikos'],
  'Australia and New Zealand': ['Australazija', 'Australazijos'], Melanesia: ['Melanezija', 'Melanezijos'], Micronesia: ['Mikronezija', 'Mikronezijos'],
  Polynesia: ['Polinezija', 'Polinezijos'],
  // the course's groups that are not subregions
  'North and Central America': ['Šiaurės ir Centrinė Amerika', 'Šiaurės ir Centrinės Amerikos'],
  'Australia and Melanesia': ['Australija ir Melanezija', 'Australijos ir Melanezijos'],
  'Polynesia and Micronesia': ['Polinezija ir Mikronezija', 'Polinezijos ir Mikronezijos'],
};
// Other names a caller may pass for the same places (CLDR before the overrides).
const PLACE_ALIASES = {
  'Vidurio Afrika': 'Vidurio Afrikos', 'Šiaurinė Amerika': 'Šiaurinės Amerikos', 'Mikronezijos regionas': 'Mikronezijos regiono',
  'Australija ir Naujoji Zelandija': 'Australijos ir Naujosios Zelandijos',
};
const PLACE_GEN = new Map([...Object.values(PLACES), ...Object.entries(PLACE_ALIASES)]);

// The five regions by their English id, for callers that have only the id.
export const REGIONS = { Europe: 'Europa', Asia: 'Azija', Africa: 'Afrika', Americas: 'Amerika', Oceania: 'Okeanija', Antarctic: 'Antarktida', World: 'Pasaulis' };

// The name of a region or subregion: the localised one when the caller has it, else the table.
export const placeName = (id, name) => name || PLACES[id]?.[0] || id || '';
export function placeForms(id, name) {
  const label = placeName(id, name);
  return PLACE_GEN.has(label) ? { ...formsOf(label, PLACE_GEN.get(label)), known: true } : unchanged(label);
}
// Europa · Karibai
export const nomPlace = (id, name) => placeForms(id, name).nom;
// Europos · Karibų · Pietų Amerikos: "Europos šalys"
export const genPlace = (id, name) => placeForms(id, name).gen;
export const ofPlace = genPlace;
// Europoje · Karibuose · Pietų Amerikoje: where a country lies
export const inPlace = (id, name) => placeForms(id, name).loc;
export const locPlace = inPlace;
// Europą · Karibus: "Mokykis Europą" is not said; "pažink Europą" is.
export const accPlace = (id, name) => placeForms(id, name).acc;
export const placeCase = (id, name, kase) => placeForms(id, name)[kase];
export const isPluralPlace = (id, name) => placeForms(id, name).pl;

// ---------- Demonyms ----------
// The name of a country's inhabitants, man|woman, written as Lithuanian writes common nouns (lower case). The
// forms follow the usage of VLE and the dictionaries; a country without a settled form (Antigva ir Barbuda,
// Kiribatis, Vatikanas …) is left out, and the page leaves the row out.
const DEMONYMS = {
  AFG: 'afganas|afganė', ALB: 'albanas|albanė', DZA: 'alžyrietis|alžyrietė', AND: 'andorietis|andorietė', AGO: 'angolietis|angolietė',
  ARG: 'argentinietis|argentinietė', ARM: 'armėnas|armėnė', AUS: 'australas|australė', AUT: 'austras|austrė', AZE: 'azerbaidžanietis|azerbaidžanietė',
  BHS: 'bahamietis|bahamietė', BHR: 'bahreinietis|bahreinietė', BGD: 'bangladešietis|bangladešietė', BRB: 'barbadosietis|barbadosietė',
  BLR: 'baltarusis|baltarusė', BEL: 'belgas|belgė', BLZ: 'belizietis|belizietė', BEN: 'beninietis|beninietė', BTN: 'butanietis|butanietė',
  BOL: 'bolivietis|bolivietė', BWA: 'botsvanietis|botsvanietė', BRA: 'brazilas|brazilė', BRN: 'brunėjietis|brunėjietė', BGR: 'bulgaras|bulgarė',
  BDI: 'burundietis|burundietė', KHM: 'kambodžietis|kambodžietė', CMR: 'kamerūnietis|kamerūnietė', CAN: 'kanadietis|kanadietė',
  TCD: 'čadietis|čadietė', CHL: 'čilietis|čilietė', CHN: 'kinas|kinė', COL: 'kolumbietis|kolumbietė', COM: 'komorietis|komorietė',
  COD: 'kongietis|kongietė', COG: 'kongietis|kongietė', CRI: 'kostarikietis|kostarikietė', HRV: 'kroatas|kroatė', CUB: 'kubietis|kubietė',
  CYP: 'kiprietis|kiprietė', CZE: 'čekas|čekė', DNK: 'danas|danė', DJI: 'džibutietis|džibutietė', DMA: 'dominikietis|dominikietė',
  DOM: 'dominikietis|dominikietė', ECU: 'ekvadorietis|ekvadorietė', EGY: 'egiptietis|egiptietė', SLV: 'salvadorietis|salvadorietė',
  ERI: 'eritrėjietis|eritrėjietė', EST: 'estas|estė', ETH: 'etiopas|etiopė', FJI: 'fidžietis|fidžietė', FIN: 'suomis|suomė', FRA: 'prancūzas|prancūzė',
  GAB: 'gabonietis|gabonietė', GMB: 'gambietis|gambietė', GEO: 'gruzinas|gruzinė', DEU: 'vokietis|vokietė', GHA: 'ganietis|ganietė',
  GRC: 'graikas|graikė', GTM: 'gvatemalietis|gvatemalietė', GIN: 'gvinėjietis|gvinėjietė', GUY: 'gajanietis|gajanietė', HTI: 'haitietis|haitietė',
  HND: 'hondūrietis|hondūrietė', HUN: 'vengras|vengrė', ISL: 'islandas|islandė', IND: 'indas|indė', IDN: 'indonezietis|indonezietė',
  IRN: 'iranietis|iranietė', IRQ: 'irakietis|irakietė', IRL: 'airis|airė', ISR: 'izraelietis|izraelietė', ITA: 'italas|italė',
  JAM: 'jamaikietis|jamaikietė', JPN: 'japonas|japonė', JOR: 'jordanietis|jordanietė', KAZ: 'kazachas|kazachė', KEN: 'kenietis|kenietė',
  KWT: 'kuveitietis|kuveitietė', KGZ: 'kirgizas|kirgizė', LAO: 'laosietis|laosietė', LVA: 'latvis|latvė', LBN: 'libanietis|libanietė',
  LBR: 'liberietis|liberietė', LBY: 'libietis|libietė', LIE: 'lichtenšteinietis|lichtenšteinietė', LTU: 'lietuvis|lietuvė',
  LUX: 'liuksemburgietis|liuksemburgietė', MDG: 'madagaskarietis|madagaskarietė', MWI: 'malavietis|malavietė', MYS: 'malaizietis|malaizietė',
  MDV: 'maldyvietis|maldyvietė', MLI: 'malietis|malietė', MLT: 'maltietis|maltietė', MRT: 'mauritanietis|mauritanietė',
  MUS: 'mauricijietis|mauricijietė', MEX: 'meksikietis|meksikietė', MDA: 'moldavas|moldavė', MCO: 'monakietis|monakietė', MNG: 'mongolas|mongolė',
  MNE: 'juodkalnietis|juodkalnietė', MAR: 'marokietis|marokietė', MOZ: 'mozambikietis|mozambikietė', MMR: 'mianmarietis|mianmarietė',
  NAM: 'namibietis|namibietė', NPL: 'nepalietis|nepalietė', NLD: 'nyderlandietis|nyderlandietė', NZL: 'naujazelandietis|naujazelandietė',
  NIC: 'nikaragvietis|nikaragvietė', NGA: 'nigerietis|nigerietė', MKD: 'makedonas|makedonė', NOR: 'norvegas|norvegė', OMN: 'omanietis|omanietė',
  PAK: 'pakistanietis|pakistanietė', PSE: 'palestinietis|palestinietė', PAN: 'panamietis|panamietė', PRY: 'paragvajietis|paragvajietė',
  PER: 'perujietis|perujietė', PHL: 'filipinietis|filipinietė', POL: 'lenkas|lenkė', PRT: 'portugalas|portugalė', QAT: 'katarietis|katarietė',
  ROU: 'rumunas|rumunė', RUS: 'rusas|rusė', RWA: 'ruandietis|ruandietė', WSM: 'samojietis|samojietė', SMR: 'sanmarinietis|sanmarinietė',
  SEN: 'senegalietis|senegalietė', SRB: 'serbas|serbė', SYC: 'seišelietis|seišelietė', SGP: 'singapūrietis|singapūrietė', SVK: 'slovakas|slovakė',
  SVN: 'slovėnas|slovėnė', SOM: 'somalis|somalė', KOR: 'pietų korėjietis|pietų korėjietė', PRK: 'šiaurės korėjietis|šiaurės korėjietė',
  SSD: 'pietų sudanietis|pietų sudanietė', ESP: 'ispanas|ispanė', LKA: 'šrilankietis|šrilankietė', SDN: 'sudanietis|sudanietė',
  SUR: 'surinamietis|surinamietė', SWE: 'švedas|švedė', CHE: 'šveicaras|šveicarė', SYR: 'siras|sirė', TJK: 'tadžikas|tadžikė',
  TZA: 'tanzanietis|tanzanietė', THA: 'tailandietis|tailandietė', TGO: 'togietis|togietė', TON: 'tongietis|tongietė', TUN: 'tunisietis|tunisietė',
  TUR: 'turkas|turkė', TKM: 'turkmėnas|turkmėnė', UGA: 'ugandietis|ugandietė', UKR: 'ukrainietis|ukrainietė', GBR: 'britas|britė',
  USA: 'amerikietis|amerikietė', URY: 'urugvajietis|urugvajietė', UZB: 'uzbekas|uzbekė', VEN: 'venesuelietis|venesuelietė',
  VNM: 'vietnamietis|vietnamietė', YEM: 'jemenietis|jemenietė', ZMB: 'zambietis|zambietė', ZWE: 'zimbabvietis|zimbabvietė',
  ZAF: 'pietų afrikietis|pietų afrikietė',
};
// { m, f } for a country, or null when Lithuanian has no settled demonym for it.
export function demonymOf(iso3) {
  const row = DEMONYMS[iso3];
  if (!row) return null;
  const [m, f = m] = row.split('|');
  return { m, f };
}
export const LT_DEMONYM_CODES = Object.keys(DEMONYMS);

// ---------- Seas and oceans ----------
// Natural Earth names its marine areas in English (the 1:50m polygons the maps label and an antipode can fall
// in). By English name: [the Lithuanian name as a map prints it, the locative a sentence places a point in].
// Lithuanian maps name an ocean once, without north and south; the halves are said as "Ramiojo vandenyno
// pietūs" (the south of the Pacific), "Atlanto vandenyno šiaurė".
const WATERS = {
  'Adriatic Sea': ['Adrijos jūra', 'Adrijos jūroje'], 'Aegean Sea': ['Egėjo jūra', 'Egėjo jūroje'], 'Amazon River': ['Amazonė', 'Amazonėje'],
  'Amundsen Gulf': ['Amundseno įlanka', 'Amundseno įlankoje'], 'Amundsen Sea': ['Amundseno jūra', 'Amundseno jūroje'],
  'Andaman Sea': ['Andamanų jūra', 'Andamanų jūroje'], 'Arabian Sea': ['Arabijos jūra', 'Arabijos jūroje'], 'Arafura Sea': ['Arafūros jūra', 'Arafūros jūroje'],
  'Arctic Ocean': ['Arkties vandenynas', 'Arkties vandenyne'], 'Baffin Bay': ['Bafino jūra', 'Bafino jūroje'],
  'Bahía de Campeche': ['Kampečės įlanka', 'Kampečės įlankoje'], 'Balearic Sea': ['Balearų jūra', 'Balearų jūroje'], 'Baltic Sea': ['Baltijos jūra', 'Baltijos jūroje'],
  'Banda Sea': ['Bandos jūra', 'Bandos jūroje'], 'Barents Sea': ['Barenco jūra', 'Barenco jūroje'], 'Bay of Bengal': ['Bengalijos įlanka', 'Bengalijos įlankoje'],
  'Bay of Biscay': ['Biskajos įlanka', 'Biskajos įlankoje'], 'Bay of Fundy': ['Fandžio įlanka', 'Fandžio įlankoje'], 'Bay of Plenty': ['Plentio įlanka', 'Plentio įlankoje'],
  'Beaufort Sea': ['Boforto jūra', 'Boforto jūroje'], 'Bellingshausen Sea': ['Belinshauzeno jūra', 'Belinshauzeno jūroje'], 'Bering Sea': ['Beringo jūra', 'Beringo jūroje'],
  'Bismarck Sea': ['Bismarko jūra', 'Bismarko jūroje'], 'Black Sea': ['Juodoji jūra', 'Juodojoje jūroje'], 'Bo Hai': ['Bohajaus įlanka', 'Bohajaus įlankoje'],
  'Bristol Bay': ['Bristolio įlanka', 'Bristolio įlankoje'], 'Bristol Channel': ['Bristolio kanalas', 'Bristolio kanale'], 'Caribbean Sea': ['Karibų jūra', 'Karibų jūroje'],
  'Caspian Sea': ['Kaspijos jūra', 'Kaspijos jūroje'], 'Celebes Sea': ['Sulavesio jūra', 'Sulavesio jūroje'], 'Ceram Sea': ['Seramo jūra', 'Seramo jūroje'],
  'Chesapeake Bay': ['Česapiko įlanka', 'Česapiko įlankoje'], 'Chukchi Sea': ['Čiukčių jūra', 'Čiukčių jūroje'], 'Columbia River': ['Kolumbijos upė', 'Kolumbijos upėje'],
  'Cook Inlet': ['Kuko įlanka', 'Kuko įlankoje'], 'Coral Sea': ['Koralų jūra', 'Koralų jūroje'], 'Davis Strait': ['Deiviso sąsiauris', 'Deiviso sąsiauryje'],
  'Drake Passage': ['Dreiko sąsiauris', 'Dreiko sąsiauryje'], 'East China Sea': ['Rytų Kinijos jūra', 'Rytų Kinijos jūroje'], 'English Channel': ['Lamanšas', 'Lamanše'],
  'Golfe du Lion': ['Liono įlanka', 'Liono įlankoje'], 'Golfo San Jorge': ['San Chorchės įlanka', 'San Chorchės įlankoje'],
  'Golfo de California': ['Kalifornijos įlanka', 'Kalifornijos įlankoje'], 'Golfo de Panamá': ['Panamos įlanka', 'Panamos įlankoje'],
  'Great Australian Bight': ['Didžioji Australijos įlanka', 'Didžiojoje Australijos įlankoje'], 'Great Barrier Reef': ['Didysis Barjerinis rifas', 'Didžiajame Barjeriniame rife'],
  'Greenland Sea': ['Grenlandijos jūra', 'Grenlandijos jūroje'], 'Gulf of Aden': ['Adeno įlanka', 'Adeno įlankoje'], 'Gulf of Alaska': ['Aliaskos įlanka', 'Aliaskos įlankoje'],
  'Gulf of Bothnia': ['Botnijos įlanka', 'Botnijos įlankoje'], 'Gulf of Carpentaria': ['Karpentarijos įlanka', 'Karpentarijos įlankoje'],
  'Gulf of Finland': ['Suomių įlanka', 'Suomių įlankoje'], 'Gulf of Guinea': ['Gvinėjos įlanka', 'Gvinėjos įlankoje'], 'Gulf of Honduras': ['Hondūro įlanka', 'Hondūro įlankoje'],
  'Gulf of Kutch': ['Kačo įlanka', 'Kačo įlankoje'], 'Gulf of Maine': ['Meino įlanka', 'Meino įlankoje'], 'Gulf of Mannar': ['Manaro įlanka', 'Manaro įlankoje'],
  'Gulf of Mexico': ['Meksikos įlanka', 'Meksikos įlankoje'], 'Gulf of Oman': ['Omano įlanka', 'Omano įlankoje'],
  'Gulf of Saint Lawrence': ['Šv. Lauryno įlanka', 'Šv. Lauryno įlankoje'], 'Gulf of Thailand': ['Tailando įlanka', 'Tailando įlankoje'],
  'Gulf of Tonkin': ['Tonkino įlanka', 'Tonkino įlankoje'], 'Hudson Bay': ['Hudsono įlanka', 'Hudsono įlankoje'], 'Hudson Strait': ['Hudsono sąsiauris', 'Hudsono sąsiauryje'],
  'Indian Ocean': ['Indijos vandenynas', 'Indijos vandenyne'], 'Inner Sea': ['Seto vidaus jūra', 'Seto vidaus jūroje'],
  'Inner Seas': ['Škotijos vidaus jūros', 'Škotijos vidaus jūrose'], 'Ionian Sea': ['Jonijos jūra', 'Jonijos jūroje'], 'Irish Sea': ['Airijos jūra', 'Airijos jūroje'],
  'James Bay': ['Džeimso įlanka', 'Džeimso įlankoje'], 'Java Sea': ['Javos jūra', 'Javos jūroje'], 'Kara Sea': ['Karos jūra', 'Karos jūroje'],
  'Korea Strait': ['Korėjos sąsiauris', 'Korėjos sąsiauryje'], 'Labrador Sea': ['Labradoro jūra', 'Labradoro jūroje'], 'Laccadive Sea': ['Lakadyvų jūra', 'Lakadyvų jūroje'],
  'Laptev Sea': ['Laptevų jūra', 'Laptevų jūroje'], 'Luzon Strait': ['Lusono sąsiauris', 'Lusono sąsiauryje'], 'Makassar Strait': ['Makasaro sąsiauris', 'Makasaro sąsiauryje'],
  'Mediterranean Sea': ['Viduržemio jūra', 'Viduržemio jūroje'], 'Melville Bay': ['Melvilio įlanka', 'Melvilio įlankoje'], 'Molucca Sea': ['Molukų jūra', 'Molukų jūroje'],
  'Mozambique Channel': ['Mozambiko sąsiauris', 'Mozambiko sąsiauryje'], 'North Atlantic Ocean': ['Atlanto vandenyno šiaurė', 'Atlanto vandenyno šiaurėje'],
  'North Pacific Ocean': ['Ramiojo vandenyno šiaurė', 'Ramiojo vandenyno šiaurėje'], 'North Sea': ['Šiaurės jūra', 'Šiaurės jūroje'],
  'Norwegian Sea': ['Norvegijos jūra', 'Norvegijos jūroje'], 'Persian Gulf': ['Persijos įlanka', 'Persijos įlankoje'], 'Philippine Sea': ['Filipinų jūra', 'Filipinų jūroje'],
  'Red Sea': ['Raudonoji jūra', 'Raudonojoje jūroje'], 'Ross Sea': ['Roso jūra', 'Roso jūroje'], 'Río de la Plata': ['La Platos įlanka', 'La Platos įlankoje'],
  'Sargasso Sea': ['Sargasų jūra', 'Sargasų jūroje'], 'Scotia Sea': ['Skotijos jūra', 'Skotijos jūroje'], 'Sea of Japan': ['Japonijos jūra', 'Japonijos jūroje'],
  'Sea of Okhotsk': ['Ochotsko jūra', 'Ochotsko jūroje'], 'Shelikhova Gulf': ['Šelichovo įlanka', 'Šelichovo įlankoje'], 'Solomon Sea': ['Saliamono jūra', 'Saliamono jūroje'],
  'South Atlantic Ocean': ['Atlanto vandenyno pietūs', 'Atlanto vandenyno pietuose'], 'South China Sea': ['Pietų Kinijos jūra', 'Pietų Kinijos jūroje'],
  'South Pacific Ocean': ['Ramiojo vandenyno pietūs', 'Ramiojo vandenyno pietuose'], 'Southern Ocean': ['Pietų vandenynas', 'Pietų vandenyne'],
  'Strait of Gibraltar': ['Gibraltaro sąsiauris', 'Gibraltaro sąsiauryje'], 'Strait of Malacca': ['Malakos sąsiauris', 'Malakos sąsiauryje'],
  'Strait of Singapore': ['Singapūro sąsiauris', 'Singapūro sąsiauryje'], 'Straits of Florida': ['Floridos sąsiauris', 'Floridos sąsiauryje'],
  'Sulu Sea': ['Sulu jūra', 'Sulu jūroje'], 'Taiwan Strait': ['Taivano sąsiauris', 'Taivano sąsiauryje'], 'Tasman Sea': ['Tasmano jūra', 'Tasmano jūroje'],
  'The North Western Passages': ['Šiaurės vakarų perėja', 'Šiaurės vakarų perėjoje'], 'Timor Sea': ['Timoro jūra', 'Timoro jūroje'],
  'Tyrrhenian Sea': ['Tirėnų jūra', 'Tirėnų jūroje'], 'Ungava Bay': ['Ungavos įlanka', 'Ungavos įlankoje'],
  'Viscount Melville Sound': ['Vikonto Melvilio sąsiauris', 'Vikonto Melvilio sąsiauryje'], 'Weddell Sea': ['Vedelio jūra', 'Vedelio jūroje'],
  'White Sea': ['Baltoji jūra', 'Baltojoje jūroje'], 'Yangtze River': ['Jangdzė', 'Jangdzėje'], 'Yellow Sea': ['Geltonoji jūra', 'Geltonojoje jūroje'],
  // the five oceans as the game's map labels them
  'Pacific Ocean': ['Ramusis vandenynas', 'Ramiajame vandenyne'], 'Atlantic Ocean': ['Atlanto vandenynas', 'Atlanto vandenyne'],
};
const WATER_BY_NAME = new Map();
for (const [en, [lt, loc]] of Object.entries(WATERS)) { WATER_BY_NAME.set(en.toLowerCase(), [lt, loc]); WATER_BY_NAME.set(lt.toLowerCase(), [lt, loc]); }
const waterRow = (name) => WATER_BY_NAME.get(String(name ?? '').trim().toLowerCase()) ?? null;

// The Lithuanian name of a sea from its English name (or from the Lithuanian name itself); an unknown name
// comes back unchanged.
export const waterName = (name) => waterRow(name)?.[0] ?? String(name ?? '');
// Koralų jūroje · Ramiojo vandenyno pietuose: where a point at sea lies. Null for a sea the table does not
// know, so a sentence can say "atvirame vandenyne" instead.
export const inWater = (name) => waterRow(name)?.[1] ?? null;
export const LT_WATER_NAMES = Object.keys(WATERS);

// ---------- Languages and currencies ----------
// A language is named as Lithuanian names it: the people's name in the genitive plural and "kalba"
// (anglų kalba, ispanų kalba), written in lower case; norvegų bukmolas and norvegų nynorskas are nouns of
// their own. All are feminine except those two. Only the last word declines.
function lastWordForms(name, gen) {
  const words = String(name ?? '').split(' ');
  const last = words.pop();
  const f = paradigm(last, gen ?? guessGen(last));
  const lead = words.length ? `${words.join(' ')} ` : '';
  if (!f) return { ...unchanged(name), known: false };
  const out = { g: f.g, pl: f.pl, declines: true, known: true };
  CASES.forEach((kase, k) => { out[kase] = lead + f.f[k]; });
  return out;
}
export const languageForms = (name) => lastWordForms(name);
// anglų kalbos · norvegų bukmolo: "anglų kalbos vartotojai"
export const genLanguage = (name) => languageForms(name).gen;
// anglų kalbą
export const accLanguage = (name) => languageForms(name).acc;
export const languageCase = (name, kase) => languageForms(name)[kase];
export const languageGender = (name) => languageForms(name).g;
// "anglų kalba" -> "anglų": the part before "kalba", for a list that names the noun once ("anglų, prancūzų
// ir ispanų kalbos"). Null for a name that does not end in "kalba".
export function languageStem(name) {
  const m = String(name ?? '').match(/^(.+) kalba$/);
  return m ? m[1] : null;
}

// A currency name declines its head noun, and a definite adjective before it agrees ("Izraelio naujasis
// šekelis", "Bosnijos ir Hercegovinos konvertuojamoji markė"). "svaras sterlingų" puts the noun first.
const CURRENCY_HEAD_FIRST = /^(svaras) (sterlingų)$/;
export function currencyForms(name) {
  const n = String(name ?? '');
  const first = n.match(CURRENCY_HEAD_FIRST);
  if (first) {
    const f = paradigm(first[1], 'svaro');
    const out = { g: 'm', pl: false, declines: true, known: true };
    CASES.forEach((kase, k) => { out[kase] = `${f.f[k]} ${first[2]}`; });
    return out;
  }
  const words = n.split(' ');
  const last = words.pop();
  const head = paradigm(last, guessGen(last));
  if (!head) return { ...unchanged(n), known: false };
  const prev = words.length && /(oji|asis|ysis|usis)$/.test(words[words.length - 1]) ? words.pop() : null;
  const adj = prev ? paradigm(prev, guessGen(prev)) : null;
  const out = { g: head.g, pl: head.pl, declines: true, known: true };
  CASES.forEach((kase, k) => { out[kase] = [...words, ...(adj ? [adj.f[k]] : prev ? [prev] : []), head.f[k]].join(' '); });
  return out;
}
// euro · JAV dolerio · Indijos rupijos
export const genCurrency = (name) => currencyForms(name).gen;
// eurą · JAV dolerį
export const accCurrency = (name) => currencyForms(name).acc;
export const currencyCase = (name, kase) => currencyForms(name)[kase];
// 'm' (euras, JAV doleris) or 'f' (Indijos rupija, Japonijos jena)
export const currencyGender = (name) => currencyForms(name).g;

// ---------- Numbers and nouns ----------
// Lithuanian counts take one of three noun forms after a whole number, by its last digits: 1, 21, 31 … take
// the nominative singular (one), 2–9, 22–29 … the nominative plural (few), 0 and 10–20, 30, 40 … the
// genitive plural (other); a fraction takes the genitive singular (many). Intl.PluralRules('lt') gives the
// category. The forms are passed in the case the sentence needs: plural(3, 'šalis', 'šalys', 'šalių') is
// "šalys", plural(3, 'šalį', 'šalis', 'šalių') (accusative) is "šalis".
const LT_PLURAL = new Intl.PluralRules('lt');
export const pluralCategory = (n) => LT_PLURAL.select(Number(n));
export function plural(n, one, few, other, many = other) {
  const c = pluralCategory(n);
  return c === 'one' ? one : c === 'few' ? few : c === 'many' ? many : other;
}
// The number and the noun: count(3, 'šalis', 'šalys', 'šalių') -> "3 šalys". `fmt` prints the number.
export const count = (n, one, few, other, fmt = String) => `${fmt(n)} ${plural(n, one, few, other)}`;

// "nuo Limos" -> "Nuo Limos": the first letter of a sentence.
export const capitalise = (text) => String(text ?? '').replace(/^\p{Ll}/u, (ch) => ch.toLocaleUpperCase('lt'));
