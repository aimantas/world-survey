// Portuguese grammar for sentences that name a place. No imports: the game (src/i18n/pt.js) and the page
// builders (tools/i18n/pt.mjs) both load this file.
//
// A country name in a Portuguese sentence comes with its article, or with none, and the article merges
// with the preposition: o Brasil, no Brasil, do Brasil; a França, na França, da França; os Estados Unidos,
// nos Estados Unidos; as Filipinas, das Filipinas; Portugal, em Portugal, de Portugal.
//
// The table follows Brazilian usage (the site's `pt`), which drops the article where European Portuguese
// keeps one: em Gana, em Ruanda, em Uganda, em Botsuana, em Camarões, em Serra Leoa, em Madagascar,
// em Bangladesh, em Mianmar, em Luxemburgo, em Montenegro, em Fiji. Where Brazil itself wavers (Chipre,
// Timor-Leste, Papua-Nova Guiné, Burkina Faso) the choice is the form without article, which is the one
// the country's official name uses ("República de Chipre") and is correct in both countries.
//
// Names are never written here: every helper takes the ISO 3166-1 alpha-3 code and the name as
// data/names.json gives it. A code that is not in the table gets no article ("em X", "de X").

// ---------- The article of every country ----------

const GROUPS = {
  // o Afeganistão, o Azerbaijão, o Bahrein, o Benin, o Butão, o Brasil, o Burundi, o Camboja, o Canadá,
  // o Catar, o Cazaquistão, o Chade, o Chile, o Djibuti, o Egito, o Equador, o Gabão, o Haiti, o Iêmen,
  // o Irã, o Iraque, o Japão, o Kuwait, o Laos, o Lesoto, o Líbano, o Malaui, o Mali, o Marrocos, o México,
  // o Nepal, o Níger, o Paquistão, o Panamá, o Paraguai, o Peru, o Quênia, o Quirguistão, o Reino Unido,
  // o Senegal, o Sri Lanka, o Sudão, o Sudão do Sul, o Suriname, o Tadjiquistão, o Togo, o Turcomenistão,
  // o Uruguai, o Uzbequistão, o Vietnã, o Zimbábue
  o: `AFG AZE BHR BEN BTN BRA BDI KHM CAN QAT KAZ TCD CHL DJI EGY ECU GAB HTI YEM IRN IRQ JPN KWT LAO LSO
      LBN MWI MLI MAR MEX NPL NER PAK PAN PRY PER KEN KGZ GBR SEN LKA SDN SSD SUR TJK TGO TKM URY UZB VNM ZWE`,

  // a África do Sul, a Albânia, a Alemanha, a Arábia Saudita, a Argélia, a Argentina, a Armênia,
  // a Austrália, a Áustria, a Bélgica, a Bielorrússia, a Bolívia, a Bósnia e Herzegovina, a Bulgária,
  // a China, a Cidade do Vaticano, a Colômbia, a Coreia do Norte, a Coreia do Sul, a Costa do Marfim,
  // a Costa Rica, a Croácia, a Dinamarca, a Dominica, a Eslováquia, a Eslovênia, a Espanha, a Estônia,
  // a Eritreia, a Etiópia, a Finlândia, a França, a Gâmbia, a Geórgia, a Grécia, a Guatemala, a Guiana,
  // a Guiné, a Guiné-Bissau, a Guiné Equatorial, a Hungria, a Índia, a Indonésia, a Irlanda, a Islândia,
  // a Itália, a Jamaica, a Jordânia, a Letônia, a Libéria, a Líbia, a Lituânia, a Macedônia do Norte,
  // a Malásia, a Mauritânia, a Micronésia, a Moldávia, a Mongólia, a Namíbia, a Nicarágua, a Nigéria,
  // a Noruega, a Nova Zelândia, a Palestina, a Polônia, a República Centro-Africana, a República
  // Democrática do Congo, a República do Congo, a República Dominicana, a Romênia, a Rússia, a Sérvia,
  // a Síria, a Somália, a Suécia, a Suíça, a Tailândia, a Tanzânia, a Tchéquia, a Tunísia, a Turquia,
  // a Ucrânia, a Venezuela, a Zâmbia
  a: `ZAF ALB DEU SAU DZA ARG ARM AUS AUT BEL BLR BOL BIH BGR CHN VAT COL PRK KOR CIV CRI HRV DNK DMA SVK
      SVN ESP EST ERI ETH FIN FRA GMB GEO GRC GTM GUY GIN GNB GNQ HUN IND IDN IRL ISL ITA JAM JOR LVA LBR
      LBY LTU MKD MYS MRT FSM MDA MNG NAM NIC NGA NOR NZL PSE POL CAF COD COG DOM ROU RUS SRB SYR SOM SWE
      CHE THA TZA CZE TUN TUR UKR VEN ZMB`,

  // os Emirados Árabes Unidos, os Estados Unidos, os Países Baixos
  os: 'ARE USA NLD',

  // as Bahamas, as Comores, as Filipinas, as Ilhas Marshall, as Ilhas Salomão, as Maldivas, as Seicheles
  as: 'BHS COM PHL MHL SLB MDV SYC',

  // No article: Andorra, Angola, Antígua e Barbuda, Bangladesh, Barbados, Belize, Botsuana, Brunei,
  // Burkina Faso, Cabo Verde, Camarões, Chipre, Cuba, El Salvador, Essuatíni, Fiji, Gana, Granada,
  // Honduras, Israel, Kiribati, Liechtenstein, Luxemburgo, Madagascar, Malta, Maurício, Mianmar,
  // Moçambique, Mônaco, Montenegro, Nauru, Omã, Palau, Papua-Nova Guiné, Portugal, Ruanda, Samoa,
  // San Marino, Santa Lúcia, São Cristóvão e Névis, São Tomé e Príncipe, São Vicente e Granadinas,
  // Serra Leoa, Singapura, Timor-Leste, Tonga, Trinidad e Tobago, Tuvalu, Uganda, Vanuatu
  '': `AND AGO ATG BGD BRB BLZ BWA BRN BFA CPV CMR CYP CUB SLV SWZ FJI GHA GRD HND ISR KIR LIE LUX MDG MLT
       MUS MMR MOZ MCO MNE NRU OMN PLW PNG PRT RWA WSM SMR LCA KNA STP VCT SLE SGP TLS TON TTO TUV UGA VUT`,
};

// Places on the map that are not among the 195 (a wrong tap can name one of them).
const OTHER_PLACES = {
  // o Território Britânico do Oceano Índico, o Kosovo, o Chipre do Norte, o Saara Ocidental
  o: 'IOT XKX CYN ESH',
  // a Samoa Americana, a Antártida, a Polinésia Francesa, a Groenlândia, a Ilha de Man, a Nova Caledônia,
  // a Ilha Norfolk, a Geleira de Siachen, a Somalilândia
  a: 'ASM ATA PYF GRL IMN NCL NFK KAS SOL',
  // os Territórios Franceses do Sul, os Territórios do Oceano Índico
  os: 'ATF IOA',
  // as Ilhas Aland, Ashmore e Cartier, Bermudas, Virgens Britânicas, Cayman, Cook, Malvinas, Faroé,
  // Heard e McDonald, Marianas do Norte, Pitcairn, Geórgia do Sul e Sandwich do Sul, Turcas e Caicos,
  // Virgens Americanas
  as: 'ALA ATC BMU VGB CYM COK FLK FRO HMD MNP PCN SGS TCA VIR',
  // No article: Anguila, Aruba, Curaçao, Guam, Guernsey, Hong Kong, Jersey, Macau, Montserrat, Niue,
  // Porto Rico, São Bartolomeu, Santa Helena, São Martinho, São Pedro e Miquelão, Sint Maarten, Taiwan,
  // Wallis e Futuna
  '': 'AIA ABW CUW GUM GGY HKG JEY MAC MSR NIU PRI BLM SHN MAF SPM SXM TWN WLF',
};

const tableOf = (groups) => {
  const table = {};
  for (const [article, codes] of Object.entries(groups)) for (const iso of codes.split(/\s+/).filter(Boolean)) table[iso] = article;
  return table;
};

// ISO 3166-1 alpha-3 -> 'o' | 'a' | 'os' | 'as' | '' for the 195 sovereign states.
export const ARTICLES = Object.freeze(tableOf(GROUPS));
const EVERY_PLACE = Object.freeze({ ...tableOf(OTHER_PLACES), ...ARTICLES });

// ---------- Prepositions merged with the article ----------

const DE = { o: 'do', a: 'da', os: 'dos', as: 'das', '': 'de' };
const EM = { o: 'no', a: 'na', os: 'nos', as: 'nas', '': 'em' };
const A = { o: 'ao', a: 'à', os: 'aos', as: 'às', '': 'a' };
const POR = { o: 'pelo', a: 'pela', os: 'pelos', as: 'pelas', '': 'por' };
const COM = { o: 'com o', a: 'com a', os: 'com os', as: 'com as', '': 'com' };

const withWord = (word, name) => (word ? `${word} ${name}` : String(name));

// 'o' | 'a' | 'os' | 'as' | '' ("o" in "o Brasil", nothing for Portugal).
export const articleOf = (iso3) => EVERY_PLACE[iso3] ?? '';
// "os Estados Unidos têm", "as Filipinas ficam": a name with a plural article takes a plural verb.
// A plural-looking name without article does not ("Camarões tem", "Honduras fica").
export const isPlural = (iso3) => articleOf(iso3).endsWith('s');

// The bare preposition, for a sentence whose name is printed apart from it ("Qual é a capital do" + "Peru?").
export const deWord = (iso3) => DE[articleOf(iso3)];
export const emWord = (iso3) => EM[articleOf(iso3)];

// "o Brasil", "a França", "os Estados Unidos", "as Filipinas", "Portugal"
export const nomCountry = (iso3, name) => withWord(articleOf(iso3), name);
// "do Brasil", "da França", "dos Estados Unidos", "das Filipinas", "de Portugal"
export const ofCountry = (iso3, name) => withWord(DE[articleOf(iso3)], name);
// "no Brasil", "na França", "nos Estados Unidos", "nas Filipinas", "em Portugal"
export const inCountry = (iso3, name) => withWord(EM[articleOf(iso3)], name);
// "ao Brasil", "à França", "aos Estados Unidos", "às Filipinas", "a Portugal"
export const toCountry = (iso3, name) => withWord(A[articleOf(iso3)], name);
// "pelo Brasil", "pela França", "pelos Estados Unidos", "pelas Filipinas", "por Portugal"
export const byCountry = (iso3, name) => withWord(POR[articleOf(iso3)], name);
// "com o Brasil", "com a França", "com os Estados Unidos", "com Portugal"
export const withCountry = (iso3, name) => withWord(COM[articleOf(iso3)], name);

// The same for a list that runs in step: iso3 codes and names. ["do Chile", "da Bolívia"], ready for
// Intl.ListFormat('pt'), which repeats nothing by itself: Portuguese repeats the preposition.
const each = (form) => (iso3s, names) => (names || []).map((name, i) => form(iso3s?.[i], name));
export const nomCountries = each(nomCountry);
export const ofCountries = each(ofCountry);
export const inCountries = each(inCountry);
export const withCountries = each(withCountry);

// ---------- Capitals ----------
// Cities take no article, with a handful of exceptions among the capitals: o Cairo, and the names built on
// "Cidade" (a Cidade do México, a Cidade da Guatemala, a Cidade do Panamá, a Cidade do Kuwait, a Cidade do
// Vaticano). The rule reads the name itself, so it holds whatever names.json calls the city.

const CITY_ARTICLE = { Cairo: 'o', Vaticano: 'o' };
export const capitalArticle = (name) => CITY_ARTICLE[name] ?? (/^Cidade\s/.test(String(name)) ? 'a' : '');
// "Lima", "o Cairo", "a Cidade do México"
export const nomCapital = (name) => withWord(capitalArticle(name), name);
// "de Lima", "do Cairo", "da Cidade do México"
export const ofCapital = (name) => withWord(DE[capitalArticle(name)], name);
// "em Lima", "no Cairo", "na Cidade do México"
export const inCapital = (name) => withWord(EM[capitalArticle(name)], name);

// ---------- Regions and subregions ----------
// a Europa, a Ásia, a África, a Oceania, as Américas; a América do Sul, a Europa Ocidental, a Melanésia;
// o Caribe, o Sudeste Asiático, o Sudeste da Europa. The rule reads the Portuguese name; the English id
// (Europe, Americas, Caribbean …) settles it when the name is missing or still in English.

const PLACE_ID = { Americas: 'as', Caribbean: 'o', 'South-Eastern Asia': 'o', 'Southeast Europe': 'o', World: 'o' };
const MASCULINE_PLACE = /^(Norte|Sul|Leste|Oeste|Nordeste|Noroeste|Sudeste|Sudoeste|Centro|Caribe|Oriente|Extremo|Mundo)(\s|$)/;
export function placeArticle(name, id) {
  const text = String(name ?? '');
  if (/^Américas(\s|$)/.test(text)) return 'as';
  if (MASCULINE_PLACE.test(text)) return 'o';
  if (id && PLACE_ID[id] != null && (!text || text === id)) return PLACE_ID[id];
  if (id === 'Americas') return 'as';
  return 'a';
}
// "a Europa", "as Américas", "o Caribe"
export const nomPlace = (name, id) => withWord(placeArticle(name, id), name);
// "da Europa", "das Américas", "do Caribe", "da América do Sul"
export const ofPlace = (name, id) => withWord(DE[placeArticle(name, id)], name);
// "na Europa", "nas Américas", "no Caribe", "na América do Sul"
export const inPlace = (name, id) => withWord(EM[placeArticle(name, id)], name);

// ---------- Small tools ----------

// A sentence starts with a capital: "o Brasil fica …" -> "O Brasil fica …", "à França" -> "À França".
export const capitalise = (text) => {
  const s = String(text ?? '');
  return s ? s[0].toLocaleUpperCase('pt') + s.slice(1) : s;
};

// ---------- Demonyms ----------
// The source has English demonyms only. Brazilian forms, lower-case as Portuguese writes them, masculine and
// feminine apart by "|"; one form where the word does not change (belga, canadense, israelense).

const DEMONYM_LIST = `
AFG afegão|afegã · AGO angolano|angolana · ALB albanês|albanesa · AND andorrano|andorrana · ARE emiradense ·
ARG argentino|argentina · ARM armênio|armênia · ATG antiguano|antiguana · AUS australiano|australiana ·
AUT austríaco|austríaca · AZE azerbaijano|azerbaijana · BDI burundinês|burundinesa · BEL belga · BEN beninense ·
BFA burquinense · BGD bengalês|bengalesa · BGR búlgaro|búlgara · BHR bareinita · BHS bahamense ·
BIH bósnio|bósnia · BLR bielorrusso|bielorrussa · BLZ belizenho|belizenha · BOL boliviano|boliviana ·
BRA brasileiro|brasileira · BRB barbadiano|barbadiana · BRN bruneano|bruneana · BTN butanês|butanesa ·
BWA botsuanês|botsuanesa · CAF centro-africano|centro-africana · CAN canadense · CHE suíço|suíça ·
CHL chileno|chilena · CHN chinês|chinesa · CIV marfinense · CMR camaronês|camaronesa · COD congolês|congolesa ·
COG congolês|congolesa · COL colombiano|colombiana · COM comorense · CPV cabo-verdiano|cabo-verdiana ·
CRI costa-riquenho|costa-riquenha · CUB cubano|cubana · CYP cipriota · CZE tcheco|tcheca · DEU alemão|alemã ·
DJI djibutiano|djibutiana · DMA dominiquense · DNK dinamarquês|dinamarquesa · DOM dominicano|dominicana ·
DZA argelino|argelina · ECU equatoriano|equatoriana · EGY egípcio|egípcia · ERI eritreu|eritreia ·
ESP espanhol|espanhola · EST estoniano|estoniana · ETH etíope · FIN finlandês|finlandesa · FJI fijiano|fijiana ·
FRA francês|francesa · FSM micronésio|micronésia · GAB gabonês|gabonesa · GBR britânico|britânica ·
GEO georgiano|georgiana · GHA ganês|ganesa · GIN guineano|guineana · GMB gambiano|gambiana · GNB guineense ·
GNQ guinéu-equatoriano|guinéu-equatoriana · GRC grego|grega · GRD granadino|granadina ·
GTM guatemalteco|guatemalteca · GUY guianense · HND hondurenho|hondurenha · HRV croata · HTI haitiano|haitiana ·
HUN húngaro|húngara · IDN indonésio|indonésia · IND indiano|indiana · IRL irlandês|irlandesa ·
IRN iraniano|iraniana · IRQ iraquiano|iraquiana · ISL islandês|islandesa · ISR israelense · ITA italiano|italiana ·
JAM jamaicano|jamaicana · JOR jordaniano|jordaniana · JPN japonês|japonesa · KAZ cazaque · KEN queniano|queniana ·
KGZ quirguiz · KHM cambojano|cambojana · KIR kiribatiano|kiribatiana · KNA são-cristovense ·
KOR sul-coreano|sul-coreana · KWT kuwaitiano|kuwaitiana · LAO laosiano|laosiana · LBN libanês|libanesa ·
LBR liberiano|liberiana · LBY líbio|líbia · LCA santa-lucense · LIE liechtensteinense ·
LKA srilanquês|srilanquesa · LSO lesotiano|lesotiana · LTU lituano|lituana · LUX luxemburguês|luxemburguesa ·
LVA letão|letã · MAR marroquino|marroquina · MCO monegasco|monegasca · MDA moldávio|moldávia · MDG malgaxe ·
MDV maldivo|maldiva · MEX mexicano|mexicana · MHL marshallino|marshallina · MKD macedônio|macedônia ·
MLI malinês|malinesa · MLT maltês|maltesa · MMR birmanês|birmanesa · MNE montenegrino|montenegrina ·
MNG mongol · MOZ moçambicano|moçambicana · MRT mauritano|mauritana · MUS mauriciano|mauriciana ·
MWI malauiano|malauiana · MYS malásio|malásia · NAM namibiano|namibiana · NER nigerino|nigerina ·
NGA nigeriano|nigeriana · NIC nicaraguense · NLD holandês|holandesa · NOR norueguês|norueguesa ·
NPL nepalês|nepalesa · NRU nauruano|nauruana · NZL neozelandês|neozelandesa · OMN omani ·
PAK paquistanês|paquistanesa · PAN panamenho|panamenha · PER peruano|peruana · PHL filipino|filipina ·
PLW palauano|palauana · PNG papuásio|papuásia · POL polonês|polonesa · PRK norte-coreano|norte-coreana ·
PRT português|portuguesa · PRY paraguaio|paraguaia · PSE palestino|palestina · QAT catariano|catariana ·
ROU romeno|romena · RUS russo|russa · RWA ruandês|ruandesa · SAU saudita · SDN sudanês|sudanesa ·
SEN senegalês|senegalesa · SGP singapuriano|singapuriana · SLB salomônico|salomônica ·
SLE serra-leonês|serra-leonesa · SLV salvadorenho|salvadorenha · SMR samarinês|samarinesa · SOM somali ·
SRB sérvio|sérvia · SSD sul-sudanês|sul-sudanesa · STP são-tomense · SUR surinamês|surinamesa ·
SVK eslovaco|eslovaca · SVN esloveno|eslovena · SWE sueco|sueca · SWZ suázi · SYC seichelense · SYR sírio|síria ·
TCD chadiano|chadiana · TGO togolês|togolesa · THA tailandês|tailandesa · TJK tadjique · TKM turcomeno|turcomena ·
TLS timorense · TON tonganês|tonganesa · TTO trinitário-tobagense|trinitária-tobagense ·
TUN tunisiano|tunisiana · TUR turco|turca · TUV tuvaluano|tuvaluana · TZA tanzaniano|tanzaniana ·
UGA ugandense · UKR ucraniano|ucraniana · URY uruguaio|uruguaia · USA americano|americana · UZB uzbeque ·
VAT vaticano|vaticana · VCT são-vicentino|são-vicentina · VEN venezuelano|venezuelana · VNM vietnamita ·
VUT vanuatuense · WSM samoano|samoana · YEM iemenita · ZAF sul-africano|sul-africana · ZMB zambiano|zambiana ·
ZWE zimbabuano|zimbabuana`;

// ISO 3166-1 alpha-3 -> { m, f } for the 195 sovereign states.
export const DEMONYMS = Object.freeze(Object.fromEntries(DEMONYM_LIST.split('·').map((item) => {
  const text = item.trim();
  const iso = text.slice(0, 3);
  const [m, f = m] = text.slice(4).split('|');
  return [iso, Object.freeze({ m, f })];
})));
// "peruano / peruana", "belga"; '' for a place without an entry.
export const demonymOf = (iso3) => {
  const d = DEMONYMS[iso3];
  return d ? (d.m === d.f ? d.m : `${d.m} / ${d.f}`) : '';
};

// ---------- Seas and oceans ----------
// Natural Earth names its marine areas in English. The Portuguese names of all of them (map labels use any;
// the antipodes fall in fourteen), keyed by the English name in lower case. An unknown name comes back as given.

const WATERS = {
  'arctic ocean': 'Oceano Ártico', 'southern ocean': 'Oceano Antártico', 'north atlantic ocean': 'Oceano Atlântico Norte',
  'south atlantic ocean': 'Oceano Atlântico Sul', 'north pacific ocean': 'Oceano Pacífico Norte', 'south pacific ocean': 'Oceano Pacífico Sul',
  'indian ocean': 'Oceano Índico', 'black sea': 'Mar Negro', 'philippine sea': 'Mar das Filipinas', 'tasman sea': 'Mar da Tasmânia',
  'bay of bengal': 'Golfo de Bengala', 'south china sea': 'Mar da China Meridional', 'arabian sea': 'Mar Arábico',
  'beaufort sea': 'Mar de Beaufort', 'caribbean sea': 'Mar do Caribe', 'gulf of mexico': 'Golfo do México',
  'labrador sea': 'Mar do Labrador', 'hudson bay': 'Baía de Hudson', 'caspian sea': 'Mar Cáspio', 'baffin bay': 'Baía de Baffin',
  'gulf of alaska': 'Golfo do Alasca', 'red sea': 'Mar Vermelho', 'sea of okhotsk': 'Mar de Okhotsk', 'weddell sea': 'Mar de Weddell',
  'persian gulf': 'Golfo Pérsico', 'mediterranean sea': 'Mar Mediterrâneo', 'ross sea': 'Mar de Ross', 'coral sea': 'Mar de Coral',
  'sea of japan': 'Mar do Japão', 'celebes sea': 'Mar de Celebes', 'sulu sea': 'Mar de Sulu', 'norwegian sea': 'Mar da Noruega',
  'greenland sea': 'Mar da Groenlândia', 'banda sea': 'Mar de Banda', 'luzon strait': 'Estreito de Luzon',
  'bay of biscay': 'Golfo da Biscaia', 'mozambique channel': 'Canal de Moçambique', 'gulf of guinea': 'Golfo da Guiné',
  'scotia sea': 'Mar de Scotia', 'baltic sea': 'Mar Báltico', 'barents sea': 'Mar de Barents', 'north sea': 'Mar do Norte',
  'irish sea': 'Mar da Irlanda', 'java sea': 'Mar de Java', 'andaman sea': 'Mar de Andamã', 'yellow sea': 'Mar Amarelo',
  'east china sea': 'Mar da China Oriental', 'chukchi sea': 'Mar de Chukchi', 'bahía de campeche': 'Baía de Campeche',
  'arafura sea': 'Mar de Arafura', 'timor sea': 'Mar de Timor', 'gulf of thailand': 'Golfo da Tailândia',
  'laccadive sea': 'Mar das Laquedivas', 'bellingshausen sea': 'Mar de Bellingshausen', 'amundsen sea': 'Mar de Amundsen',
  'davis strait': 'Estreito de Davis', 'kara sea': 'Mar de Kara', 'laptev sea': 'Mar de Laptev', 'drake passage': 'Passagem de Drake',
  'bering sea': 'Mar de Bering', 'sargasso sea': 'Mar dos Sargaços', 'great australian bight': 'Grande Baía Australiana',
  'gulf of aden': 'Golfo de Áden', 'gulf of oman': 'Golfo de Omã', 'tyrrhenian sea': 'Mar Tirreno', 'white sea': 'Mar Branco',
  'james bay': 'Baía de James', 'gulf of carpentaria': 'Golfo de Carpentária', 'golfo de california': 'Golfo da Califórnia',
  'hudson strait': 'Estreito de Hudson', 'english channel': 'Canal da Mancha', 'gulf of honduras': 'Golfo de Honduras',
  'gulf of bothnia': 'Golfo de Bótnia', 'adriatic sea': 'Mar Adriático', 'great barrier reef': 'Grande Barreira de Corais',
  'bristol channel': 'Canal de Bristol', 'inner seas': 'Mar das Hébridas', 'gulf of finland': 'Golfo da Finlândia',
  'golfe du lion': 'Golfo do Leão', 'straits of florida': 'Estreito da Flórida', 'bay of plenty': 'Baía de Plenty',
  'the north western passages': 'Passagem do Noroeste', 'ionian sea': 'Mar Jônico', 'gulf of saint lawrence': 'Golfo de São Lourenço',
  'molucca sea': 'Mar das Molucas', 'bismarck sea': 'Mar de Bismarck', 'solomon sea': 'Mar de Salomão', 'gulf of tonkin': 'Golfo de Tonquim',
  'bay of fundy': 'Baía de Fundy', 'río de la plata': 'Rio da Prata', 'strait of malacca': 'Estreito de Malaca',
  'strait of singapore': 'Estreito de Singapura', 'makassar strait': 'Estreito de Macassar', 'ceram sea': 'Mar de Ceram',
  'inner sea': 'Mar Interior de Seto', 'taiwan strait': 'Estreito de Taiwan', 'cook inlet': 'Enseada de Cook',
  'bristol bay': 'Baía de Bristol', 'melville bay': 'Baía de Melville', 'gulf of maine': 'Golfo do Maine',
  'chesapeake bay': 'Baía de Chesapeake', 'strait of gibraltar': 'Estreito de Gibraltar', 'golfo san jorge': 'Golfo San Jorge',
  'balearic sea': 'Mar das Baleares', 'aegean sea': 'Mar Egeu', 'gulf of mannar': 'Golfo de Mannar', 'shelikhova gulf': 'Golfo de Shelikhov',
  'bo hai': 'Mar de Bohai', 'gulf of kutch': 'Golfo de Kutch', 'golfo de panamá': 'Golfo do Panamá', 'amundsen gulf': 'Golfo de Amundsen',
  'viscount melville sound': 'Estreito do Visconde de Melville', 'ungava bay': 'Baía de Ungava', 'amazon river': 'Rio Amazonas',
  'yangtze river': 'Rio Yangtzé', 'columbia river': 'Rio Columbia', 'korea strait': 'Estreito da Coreia',
};
// "North Pacific Ocean" -> "Oceano Pacífico Norte"
export const waterName = (en) => WATERS[String(en ?? '').trim().toLowerCase()] ?? en;
// o Oceano Índico, o Mar de Coral, o Golfo de Bengala, o Estreito de Luzon; a Baía de Hudson, a Grande Barreira
// de Corais, a Passagem de Drake, a Enseada de Cook. Read from the Portuguese name.
export const waterArticle = (name) => (/^(Baía|Grande Baía|Grande Barreira|Passagem|Enseada)(\s|$)/.test(String(name)) ? 'a' : 'o');
// "no Oceano Pacífico Sul", "na Baía de Hudson"
export const inWater = (name) => `${EM[waterArticle(name)]} ${name}`;
// "o Oceano Pacífico Sul", "a Baía de Hudson"
export const nomWater = (name) => `${waterArticle(name)} ${name}`;

// ---------- Languages and currencies in a sentence ----------
// A language is masculine (o português, o crioulo haitiano) unless its name starts with "língua" (a língua de
// sinais da Nova Zelândia).
export const languageArticle = (name) => (/^língua(\s|$)/i.test(String(name)) ? 'a' : 'o');
// A currency takes the gender of its noun: o euro, o peso cubano, o dólar americano; a libra esterlina, a coroa
// sueca, a rupia indiana, a lira turca, a naira nigeriana. "Kwacha" is read from its adjective (a kwacha
// malauiana, o kwacha zambiano).
const FEMININE_CURRENCY = new Set(['libra', 'coroa', 'rupia', 'lira', 'naira', 'kina', 'lempira', 'dobra', 'nakfa', 'grívnia', 'pula', 'ouguiya', 'paʻanga', 'pa’anga', "pa'anga"]);
export function currencyArticle(name) {
  const [first = '', second = ''] = String(name ?? '').trim().toLowerCase().split(/\s+/);
  if (FEMININE_CURRENCY.has(first)) return 'a';
  if (first === 'kwacha') return /a$/.test(second) ? 'a' : 'o';
  return 'o';
}

// ---------- Highest points ----------
// The data names a country's highest point by its English Wikidata label ("Mount Everest", "Ismoil Somoni Peak").
// peakName gives the name a Brazilian reference text uses: from this table when the mountain has its own
// Portuguese name or spelling (Monte Branco, Aconcágua, Pico de Orizaba), otherwise by turning the generic word
// ("Mount X" and French "Mont X" → "Monte X", "X Peak" → "Pico X", "Volcán X" → "Vulcão X", "X Hill" → "Colina
// X"). A name with no English word in it (K2, Denali, Pico da Neblina, Zugspitze, Jebel Shams) is returned as it
// is, and so is a proper name that is English in every language (Command Ridge, Doyle's Delight).
const PEAKS = {
  Aconcagua: 'Aconcágua',
  'Mont Blanc': 'Monte Branco',
  Dufourspitze: 'Pico Dufour',
  Citlaltepetl: 'Pico de Orizaba',
  Korab: 'Monte Korab',
  Meron: 'Monte Meron',
  'Mount Kenya': 'Monte Quênia',
  'Mount Olympus': 'Monte Olimpo',
  'Mount Cameroon': 'Monte Camarões',
  'Mount Pico': 'Montanha do Pico',
  'Mount Moco': 'Morro do Moco',
  'Aoraki / Mount Cook': 'Aoraki / Monte Cook',
  'Baekdu Mountain': 'Monte Paektu',
  'Blue Mountain Peak': 'Pico Blue Mountain',
  'Mountain of Smoke': 'Montanha da Fumaça',
  'Ismoil Somoni Peak': 'Pico Ismail Samani',
  'Peak la Selle': 'Pico la Selle',
  'Volcan Baru': 'Vulcão Barú',
  'Otse Hill': 'Monte Otse',
  'Vatican Hill': 'Colina do Vaticano',
  'Banaba Island': 'Ilha Banaba',
  'Mulanje Massif': 'Maciço de Mulanje',
  'Deriba Caldera': 'Caldeira de Deriba',
  'Mutla Ridge': 'Crista de Mutla',
  'Command Ridge': 'Command Ridge',
  'Népin Cliff': 'Falésia de Népin',
};
const PEAK_RULES = [
  [/^Mount (.+)$/, 'Monte $1'],
  [/^Mont (.+)$/, 'Monte $1'],
  [/^(.+) Mountain$/, 'Monte $1'],
  [/^(.+) Peak$/, 'Pico $1'],
  [/^Volc[aá]n (.+)$/, 'Vulcão $1'],
  [/^(.+) Hill$/, 'Colina $1'],
  [/^(.+) Island$/, 'Ilha $1'],
  [/^(.+) Atoll$/, 'Atol de $1'],
];
export function peakName(en) {
  const name = String(en ?? '').trim();
  if (PEAKS[name]) return PEAKS[name];
  for (const [pattern, to] of PEAK_RULES) if (pattern.test(name)) return name.replace(pattern, to);
  return en;
}
