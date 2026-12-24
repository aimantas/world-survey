// World Survey: lietuviškas statinių puslapių tekstas (bendrinė kalba, kreipiamasi „tu“). Tie patys eksportai kaip
// tools/i18n/en.mjs: eilutė, kur anglų kalboje eilutė, funkcija, kur funkcija. Sutartis – tools/i18n/README.md;
// `node tools/i18n/check.mjs lt` palygina su anglišku katalogu. Eksportai, prasidedantys llms, lieka angliški ir
// čia jų nėra.
//
// ŽODYNĖLIS (galioja kartu su src/i18n/lt.js žodynėliu; vienas žodis vienai sąvokai)
//   sheet                 lapas („Lapas 12 iš 195“, „Ankstesnis lapas“); survey sheet = žvalgybos lapas.
//   Quick facts           Trumpai.               Facts and figures = Faktai ir skaičiai.
//   locator map           padėties žemėlapis.    main landmass = pagrindinė sausumos dalis.
//   landlocked            be priėjimo prie jūros. island country = salų valstybė.
//   land neighbour        kaimynė sausumoje.     land border = sausumos siena; „ribojasi su“ + įnagininkas.
//   rank                  vieta („12 vieta iš 194“; lentelės langelyje „12 iš 194“); not ranked = be vietos;
//                         ranking = reitingas; ranked by = surikiuotos pagal.
//   list                  sąrašas.               comparison = palyginimas.
//   World Bank            Pasaulio bankas.       current US$ = einamaisiais JAV doleriais; sumos – „289,0 mlrd. USD“.
//   population            gyventojai, gyventojų skaičius. density = gyventojų tankis (žm./km²).
//   GDP (per capita)      BVP (vienam gyventojui). life expectancy = (tikėtina) gyvenimo trukmė.
//   fertility rate        suminis gimstamumo rodiklis (vaiko vienai moteriai); birth / death rate = gimstamumas /
//                         mirtingumas (tūkstančiui gyventojų).
//   hemisphere            pusrutulis (Šiaurės, Pietų, Rytų, Vakarų).  antipode = antipodas; equator = pusiaujas;
//                         prime meridian = nulinis dienovidinis.
//   demonym               gyventojų pavadinimas.  calling code = telefono kodas.
//   governance score      valdymo balas.         retrieved = gauta; public domain = viešoji sritis.
//
// RAŠYBA
//   Skaičius ir vienetą skiria nepertraukiamasis tarpas (NB). Kelintiniai: vieta skaitmenimis be galūnės („12 vieta“,
//   VLKK: po skaitmens einant daiktavardžiui galūnė nerašoma), iki dešimties – žodžiais būdvardžio pozicijoje
//   („antra pagal dydį pasaulio šalis“, „trečia mažiausia“). Sakiniai, kurių veiksnys – šalis be pavadinimo, sako
//   „šalis“, o ne „ji/jis“: įvardis priklausytų nuo pavadinimo giminės (Kuba, Iranas, Peru). Dalyviai derinami su
//   daiktavardžiu „šalis“, „valstybė“, „sostinė“, o ne su pavadinimu.
//
// GRAMATIKA
//   Šalių, regionų ir sostinių linksniai, demonimai ir jūrų pavadinimai – iš src/i18n/grammar/lt.js, kurį naudoja ir
//   žaidimas; antros lentelės čia nėra. Daiktavardis po skaičiaus parenkamas pagal Intl.PluralRules('lt'):
//   1 šalis, 2–9 šalys, 10–20 šalių, 21 šalis; po trupmenos – vienaskaitos kilmininkas (2,4 karto, 81,2 metų).
import { formatters } from './format.mjs';
import {
  accCurrency, accLanguage, agree, capitalForms, capitalise, countryCase, currencyCase, currencyGender, demonymOf, genLanguage, inWater,
  languageCase, languageStem, placeCase, placeName, pluralCategory, waterName as waterLt,
} from '../../src/i18n/grammar/lt.js';

const F = formatters('lt');
const { int, fixed } = F;
const and = F.list;
// „A, B, C“: Lietuvos CLDR šablonas be jungtuko kablelių nededa, todėl jungiama ranka.
const commas = (items) => items.map(String).join(', ');
const or = (items) => new Intl.ListFormat('lt', { style: 'long', type: 'disjunction' }).format(items.map(String));
const NB = String.fromCharCode(160);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const vary = (seed, list) => list[seed % list.length];
const tierOf = (tier, list) => list[tier ?? 0] ?? '';
const cap = (t) => capitalise(t);
const pct = (v, d = 1) => F.percent(v, d);

// ---------- Lietuvių kalbos gramatika (neeksportuojama) ----------

// Kaip spausdinamas linksniuotas pavadinimas: 'text' – kaip yra, 'html' – su HTML kaitos ženklais, 'a' – kaip šalies
// nuoroda (nuoroda apima linksniuotą pavadinimą: <a href="…">Latvijos</a>).
const wrapOf = (c, kind) => (declined) => {
  if (kind === 'text') return declined;
  const safe = esc(declined);
  if (kind === 'a' && typeof c.a === 'string' && c.a.startsWith('<a ')) return c.a.replace(/>[^<]*<\/a>$/, () => `>${safe}</a>`);
  return safe;
};
const K = (html) => (html ? 'html' : 'text');
// Teritorija, kuri gali neturėti savo puslapio, spausdinama kaip nuoroda tik tada, kai ją turi.
const linkKind = (c) => (c.a === c.html ? 'html' : 'a');
// Šalis linksniu: N vardininkas, G kilmininkas, D naudininkas, A galininkas, I įnagininkas, L vietininkas.
const cs = (kase) => (c, kind = 'text', start = false) => {
  const t = countryCase(c.iso3, c.name, kase, wrapOf(c, kind));
  return start ? cap(t) : t;
};
const N = cs('nom'), G = cs('gen'), D = cs('dat'), A = cs('acc'), I = cs('ins'), L = cs('loc');
// Šalių sąrašas tuo pačiu linksniu: „Čile, Bolivija ir Brazilija“.
const list = (fn, items, kind = 'text') => and(items.map((x) => fn(x, kind)));

// Sostinė kilmininku („Limos“), su HTML kaitos ženklais; nežinoma sostinė – kaip yra.
const capG = (c) => (c.capital ? esc(capitalForms(c.capital).gen) : c.capitalHtml);

// Regionai ir subregionai. place – { region, regionName, subregion, subregionName, useRegion }.
const reg = (p, kase) => placeCase(p.region, p.regionName, kase);
// Kur šalis yra: jos subregionas, arba regionas, kai subregionas kartotų šalies pavadinimą.
const where = (p, kase) => (p.useRegion || !p.subregion ? reg(p, kase) : placeCase(p.subregion, p.subregionName, kase));
const whereName = (p) => (p.useRegion || !p.subregion ? placeName(p.region, p.regionName) : placeName(p.subregion, p.subregionName));

// Daiktavardžio formos po skaičiaus, kiekvienam linksniui: [1, 2–9, 10–20, trupmena].
const NOUNS = {
  šalis: { nom: ['šalis', 'šalys', 'šalių', 'šalies'], gen: ['šalies', 'šalių', 'šalių', 'šalies'], acc: ['šalį', 'šalis', 'šalių', 'šalies'], ins: ['šalimi', 'šalimis', 'šalių', 'šalies'], loc: ['šalyje', 'šalyse', 'šalių', 'šalies'] },
  kaimynė: { nom: ['kaimynė', 'kaimynės', 'kaimynių', 'kaimynės'], acc: ['kaimynę', 'kaimynes', 'kaimynių', 'kaimynės'], gen: ['kaimynės', 'kaimynių', 'kaimynių', 'kaimynės'] },
  teritorija: { nom: ['kita teritorija', 'kitos teritorijos', 'kitų teritorijų', 'kitos teritorijos'] },
  sostinė: { nom: ['sostinė', 'sostinės', 'sostinių', 'sostinės'], acc: ['sostinę', 'sostines', 'sostinių', 'sostinės'] },
  kalba: { nom: ['kalba', 'kalbos', 'kalbų', 'kalbos'], acc: ['kalbą', 'kalbas', 'kalbų', 'kalbos'], gen: ['kalbos', 'kalbų', 'kalbų', 'kalbos'] },
  valiuta: { nom: ['valiuta', 'valiutos', 'valiutų', 'valiutos'], acc: ['valiutą', 'valiutas', 'valiutų', 'valiutos'] },
  pamoka: { nom: ['pamoka', 'pamokos', 'pamokų', 'pamokos'], acc: ['pamoką', 'pamokas', 'pamokų', 'pamokos'], gen: ['pamokos', 'pamokų', 'pamokų', 'pamokos'] },
  viktorina: { nom: ['viktorina', 'viktorinos', 'viktorinų', 'viktorinos'] },
  puslapis: { nom: ['puslapis', 'puslapiai', 'puslapių', 'puslapio'] },
  lapas: { nom: ['lapas', 'lapai', 'lapų', 'lapo'] },
  sąrašas: { nom: ['sąrašas', 'sąrašai', 'sąrašų', 'sąrašo'] },
  pora: { nom: ['pora', 'poros', 'porų', 'poros'] },
  vėliava: { nom: ['vėliava', 'vėliavos', 'vėliavų', 'vėliavos'], acc: ['vėliavą', 'vėliavas', 'vėliavų', 'vėliavos'] },
  regionas: { nom: ['regionas', 'regionai', 'regionų', 'regiono'], acc: ['regioną', 'regionus', 'regionų', 'regiono'] },
  subregionas: { acc: ['subregioną', 'subregionus', 'subregionų', 'subregiono'] },
  organizacija: { nom: ['organizacija', 'organizacijos', 'organizacijų', 'organizacijos'], gen: ['organizacijos', 'organizacijų', 'organizacijų', 'organizacijos'] },
  narė: { nom: ['narė', 'narės', 'narių', 'narės'] },
  gyventojas: { nom: ['gyventojas', 'gyventojai', 'gyventojų', 'gyventojo'], acc: ['gyventoją', 'gyventojus', 'gyventojų', 'gyventojo'], gen: ['gyventojo', 'gyventojų', 'gyventojų', 'gyventojo'], ins: ['gyventoju', 'gyventojais', 'gyventojų', 'gyventojo'] },
  žmogus: { nom: ['žmogus', 'žmonės', 'žmonių', 'žmogaus'], acc: ['žmogų', 'žmones', 'žmonių', 'žmogaus'], gen: ['žmogaus', 'žmonių', 'žmonių', 'žmogaus'] },
  metai: { nom: ['metai', 'metai', 'metų', 'metų'], gen: ['metų', 'metų', 'metų', 'metų'] },
  kartas: { acc: ['kartą', 'kartus', 'kartų', 'karto'] },
  palyginimas: { nom: ['palyginimas', 'palyginimai', 'palyginimų', 'palyginimo'] },
  ekonomika: { nom: ['ekonomika', 'ekonomikos', 'ekonomikų', 'ekonomikos'] },
};
const IDX = { one: 0, few: 1, other: 2, many: 3 };
// Tik daiktavardis pagal skaičių ir linksnį: noun(3, 'šalis', 'ins') -> „šalimis“.
const noun = (n, word, kase = 'nom') => (NOUNS[word][kase] ?? NOUNS[word].nom)[IDX[pluralCategory(n)]];
// Skaičius ir daiktavardis: cnt(3, 'šalis') -> „3 šalys“, cnt(10, 'šalis', 'ins') -> „10 šalių“.
const cnt = (n, word, kase = 'nom') => `${int(n)} ${noun(n, word, kase)}`;
// Bet kuris žodis pagal skaičių: by(n, 'yra', 'yra', 'yra') … ir dalyviai: by(n, 'apgyvendinta', 'apgyvendintos', 'apgyvendinta').
const by = (n, one, few, other) => [one, few, other, other][IDX[pluralCategory(n)]];
// Kelintiniai skaitvardžiai būdvardžio pozicijoje: iki dešimties žodžiais, toliau skaitmenimis su galūne.
const ORD_F = ['', 'pirma', 'antra', 'trečia', 'ketvirta', 'penkta', 'šešta', 'septinta', 'aštunta', 'devinta', 'dešimta'];
const ORD_M = ['', 'pirmas', 'antras', 'trečias', 'ketvirtas', 'penktas', 'šeštas', 'septintas', 'aštuntas', 'devintas', 'dešimtas'];
const third = (n) => n % 10 === 3 && n % 100 !== 13;
const ordF = (n) => (n <= 10 ? ORD_F[n] : `${n}-${third(n) ? 'ia' : 'a'}`);
const ordM = (n) => (n <= 10 ? ORD_M[n] : `${n}-${third(n) ? 'ias' : 'as'}`);
// Žmonių skaičius su daiktavardžiu: „34,2 mln. gyventojų“, „17 663 gyventojai“; persons – „žmonių“.
const inhabitants = (n, kase = 'nom') => `${figPeople(n)} ${n >= 1e6 ? 'gyventojų' : noun(Math.round(n), 'gyventojas', kase)}`;
const persons = (n, kase = 'nom') => `${figPeople(n)} ${n >= 1e6 ? 'žmonių' : noun(Math.round(n), 'žmogus', kase)}`;
const about = (n) => (n >= 1e6 ? 'apie ' : '');
// Kalbų sąrašas, daiktavardį „kalba“ pasakant vieną kartą: „aimarų, kečujų ir ispanų“.
const languageList = (names) => {
  const stems = names.map(languageStem);
  return stems.every(Boolean) ? and(stems) : and(names);
};
const STATE = { VAT: true, PSE: true };
const kindNom = (c) => (STATE[c.iso3] ? 'valstybė' : 'šalis');
const HEMI = { Northern: 'Šiaurės', Southern: 'Pietų', Eastern: 'Rytų', Western: 'Vakarų' };
const hemi = (k) => HEMI[k] ?? k;
// Sakinys, kuris baigiasi pavadinimu su tašku („Vašingtonas, D.C.“), antro taško nededa.
const stop = (text) => (/\.$/.test(text) ? text : `${text}.`);

// ---------- Skaičiai su vienetais ----------

// figPeople(value): žmonių skaičius; nuo milijono – „mln.“ ir „mlrd.“ (po jų daiktavardis visada kilmininku).
export function figPeople(n) {
  if (n == null) return '';
  if (n >= 1e9) return `${fixed(n / 1e9, 2)}${NB}mlrd.`;
  if (n >= 1e7) return `${fixed(n / 1e6, 1)}${NB}mln.`;
  if (n >= 1e6) return `${fixed(n / 1e6, 2)}${NB}mln.`;
  return int(n);
}
// figUsd(value): suma einamaisiais JAV doleriais, kodu po skaičiaus: „289,0 mlrd. USD“.
export function figUsd(n) {
  if (n == null) return '';
  if (n >= 1e12) return `${fixed(n / 1e12, 2)}${NB}trln.${NB}USD`;
  if (n >= 1e9) return `${fixed(n / 1e9, 1)}${NB}mlrd.${NB}USD`;
  if (n >= 1e6) return `${fixed(n / 1e6, 0)}${NB}mln.${NB}USD`;
  return `${int(n)}${NB}USD`;
}
export const figArea = (a) => `${a < 10 ? fixed(a, 2) : int(a)}${NB}km²`;
export const figKm = (km) => `${int(km)}${NB}km`;
export const figKm1 = (km) => (km < 10 ? `${fixed(km, 1)}${NB}km` : `${int(km)}${NB}km`);
export const figSide = (km) => (km < 1 ? `${int(km * 1000)}${NB}m` : `${fixed(km, 1)}${NB}km`);
export const figYears = (v) => `${fixed(v, 1)}${NB}metų`;
export const figPct = (v) => pct(v);
export const figPerKm2 = (text) => `${text}${NB}žm./km²`;
// figLat, figLng: koordinatė su pusrutulio raide (Š, P, R, V), kaip žaidimo kompase.
export function figLat(lat, d = 1) {
  if (Math.abs(lat) < 0.005) return '0°';
  const dd = Math.abs(lat) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lat), dd)}°${NB}${lat >= 0 ? 'Š' : 'P'}`;
}
export function figLng(lng, d = 1) {
  if (Math.abs(lng) < 0.005) return '0°';
  const dd = Math.abs(lng) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lng), dd)}°${NB}${lng >= 0 ? 'R' : 'V'}`;
}
export const figLatLng = ([lat, lng], d = 1) => `${figLat(lat, d)} ${figLng(lng, d)}`;
// figTimes(ratio): kiek kartų: „2,4 karto“, „24 kartus“, „1 530 kartų“ (galininkas: „24 kartus didesnis“).
export function figTimes(r) {
  if (r >= 9.95) return `${int(r)} ${noun(Math.round(r), 'kartas', 'acc')}`;
  const t = fixed(r, 1).replace(/,0$/, '');
  return /,/.test(t) ? `${t} karto` : `${t} ${noun(Number(t), 'kartas', 'acc')}`;
}
// figMore(ratio): kiek procentų daugiau: „18 %“, „0,4 %“.
export const figMore = (r) => {
  const p = (r - 1) * 100;
  return p >= 0.95 ? pct(Math.round(p), 0) : pct(p, 1);
};

// ---------- Visų puslapių žodžiai ----------

export const siteName = 'World Survey';
export const wordmarkLabel = 'World Survey, žaisti žaidimą';
export const mastLabel = 'Atlasas';
export const navCountries = 'Šalys';
export const navPlay = 'Žaisti';
export const navLists = 'Sąrašai';
export const navCompare = 'Palyginimai';
export const navLanguages = 'Kalbos';
export const navCurrencies = 'Valiutos';
export const navOrganisations = 'Organizacijos';
export const navLearn = 'Mokytis';
export const navAtlas = 'Atlasas';
export const navAbout = 'Apie';
export const navSiteMap = 'Svetainės žemėlapis';
export const navContact = 'Kontaktai';
export const navPrivacy = 'Privatumas';
export const navApp = 'iPhone programėlė';
export const navAllLists = 'Visi sąrašai';
export const navAllLanguages = 'Visos kalbos';
export const navAllCurrencies = 'Visos valiutos';
export const navAllOrganisations = 'Visos organizacijos';
export const navAllCountries = ({ n }) => `Visi ${int(n)} ${by(n, 'šalies puslapis', 'šalių puslapiai', 'šalių puslapių')}`;
export const footNote = ({ maker }) => `World Survey – geografijos žaidimas 3D gaublyje. Sukūrė ${maker}.`;
export const crumbsLabel = 'Naršymo kelias';
export const sourcesHeading = 'Šaltiniai';
export const srcWb = 'Pasaulio bankas';
export const srcWc = 'world-countries';
export const noData = 'Nėra duomenų';
export const noDataLower = 'nėra duomenų';
export const noteSeparator = '; ';
export const colFlag = 'Vėliava';
export const colCountry = 'Šalis';
export const colMeasure = 'Rodiklis';
export const colFigure = 'Reikšmė';
export const colWorld = 'Pasaulis';
export const colRegion = 'Regionas';
export const colRank = 'Vieta';
export const colAreaKm2 = 'Plotas km²';
export const sortAZ = 'A–Ž';
export const labelCapital = 'Sostinė';
export const labelPopulation = 'Gyventojai';
export const labelArea = 'Plotas';
export const labelNeighbours = 'Kaimynės';
export const labelRegion = 'Regionas';
export const labelLanguages = 'Kalbos';
export const labelCurrency = 'Valiuta';
export const labelDemonym = 'Gyventojų pavadinimas';
export const labelCallingCode = 'Telefono kodas';
export const labelDomain = 'Interneto domenas';
export const labelIsoCodes = 'ISO kodai';
export const labelNativeNames = 'Oficialus pavadinimas vietinėmis kalbomis';
export const measure_population = 'Gyventojai';
export const measure_area = 'Plotas';
export const measure_gdp = 'BVP';
export const measure_gdpPerCapita = 'BVP vienam gyventojui';
export const measure_density = 'Gyventojų tankis';
export const measure_lifeExpectancy = 'Gyvenimo trukmė';
export const measure_urbanPct = 'Miestų gyventojai';
export const measure_forestPct = 'Miškų plotas';
export const measure_popGrowthPct = 'Gyventojų skaičiaus pokytis';
export const measure_internetPct = 'Interneto vartotojai';
export const measure_fertility = 'Suminis gimstamumo rodiklis';
export const measure_neighbours = 'Kaimynės sausumoje';
export const rankHtml = ({ rank, of }) => `${rank} <small>iš ${of}</small>`;
export const rankText = ({ rank, of }) => `${rank} iš ${of}`;
export const rankSmallest = ({ fromBottom }) => (fromBottom === 1 ? 'mažiausia' : `${ordF(fromBottom)} mažiausia`);
export const flagOf = ({ c }) => `${G(c)} vėliava`;
export const flagOfThe = ({ c }) => `${G(c)} vėliava`;
export const findOnGlobe = ({ c }) => `Rask ${A(c)} gaublyje`;
export const pairAnd = ({ a, b }) => `${a.name} ir ${b.name}`;
export const pairVs = ({ a, b }) => `${a.name} – ${b.name}`;
export const waterName = ({ en }) => waterLt(en);
// Lietuviški gyventojų pavadinimai iš gramatikos modulio; šalis be nusistovėjusio pavadinimo – be eilutės.
export const demonym = ({ iso3 }) => { const d = demonymOf(iso3); return d ? (d.m === d.f ? d.m : `${d.m} / ${d.f}`) : ''; };
export const mapTitleCountry = ({ c }) => `${G(c)} padėties žemėlapis`;
export const mapTitlePair = ({ a, b }) => `${G(a)} ir ${G(b)} padėties žemėlapis`;
export const mapTitleRegion = ({ n, place }) => `${int(n)} ${reg(place, 'gen')} ${by(n, 'šalies', 'šalių', 'šalių')} žemėlapis`;

// ---------- Šalies puslapis: galva ----------

export const countryTitle = ({ c, tier }) => tierOf(tier, [': žemėlapis, sostinė, vėliava ir faktai', ': žemėlapis, sostinė ir faktai', ': žemėlapis ir faktai', ' – faktai', ''].map((t) => `${c.name}${t} · World Survey`));
export function countryDesc({ c, population, year, area, island, landlocked, neighbours: n, neighbour, place, hasWorldBank, tier }) {
  const facts = [];
  if (c.capital) facts.push(`sostinė ${c.capital}`);
  if (population != null) facts.push(`${inhabitants(population)} (${year} m.)`);
  facts.push(figArea(area));
  const lead = `${c.name}: ${facts.join(', ')}.`;
  const shape = island ? `Salų valstybė ${where(place, 'loc')}.`
    : landlocked ? `Neturi priėjimo prie jūros, ribojasi su ${cnt(n, 'šalis', 'ins')}.`
      : n ? `Ribojasi su ${n === 1 ? I(neighbour) : cnt(n, 'šalis', 'ins')}.` : '';
  const tails = hasWorldBank
    ? [' Padėties žemėlapis, vėliava, reitingai ir Pasaulio banko skaičiai, tada rask šalį 3D gaublyje.', ' Žemėlapis, vėliava, reitingai ir faktai, tada rask šalį 3D gaublyje.', ' Žemėlapis, vėliava ir reitingai.']
    : [' Padėties žemėlapis, vėliava, kaimynės ir faktai, tada rask šalį 3D gaublyje.', ' Žemėlapis, vėliava ir faktai, tada rask šalį 3D gaublyje.', ' Žemėlapis, vėliava ir faktai.'];
  const out = [];
  for (const withShape of [true, false]) for (const t of tails) out.push(`${lead}${withShape && shape ? ` ${shape}` : ''}${t}`);
  out.push(lead);
  return tierOf(tier, out);
}
export const countryShareAlt = ({ c, hasPopulation }) => `${c.name} World Survey lape: vėliava, padėties žemėlapis${c.capital ? `, sostinė ${c.capital}` : ''}${hasPopulation ? ', gyventojų skaičius' : ''} ir plotas`;

// ---------- Šalies puslapis: antraštės blokas, žemėlapis, „Trumpai“ ----------

export const countrySheet = ({ n, total, place }) => `Lapas ${n} iš ${total} · ${place.regionName}`;
// Dalyviai derinami su žodžiais „šalis“ ir „sostinė“, ne su pavadinimais: Kuba, Iranas ir Nyderlandai visi tinka.
export const countryMapCaption = ({ c, inMap, tiny, hasNeighbours, centre }) => `Šalis (${c.html}) ${inMap ? 'užbrūkšniuota' : 'apibrėžta apskritimu (per maža šio žemėlapio 1:50m kontūrams)'}${inMap && tiny ? ' ir apibrėžta apskritimu' : ''}${c.capitalHtml ? `, sostinė (${c.capitalHtml}) pažymėta trikampiu` : ''}${hasNeighbours ? ', kaimynės sausumoje užtamsintos' : ''}. Ortografinė projekcija, centras – <b>${centre}</b>; mastelio liniuotė tiksli centre.`;
export const aboutLabel = ({ c }) => `Apie ${A(c)}`;
export const quickFacts = 'Trumpai';

// ---------- Šalies puslapis: pastraipos (HTML; šalys – nuorodos) ----------

export const proseIsland = ({ c, place, seed }) => vary(seed, [
  `${N(c, 'html', true)} – salų valstybė ${esc(where(place, 'loc'))}.`,
  `${N(c, 'html', true)} – salų valstybė ${esc(where(place, 'loc'))}, neturinti sausumos sienų.`,
  `${cap(esc(where(place, 'loc')))} esanti salų valstybė ${N(c, 'html')} sausuma nesiriboja nė su viena kita šalimi.`,
]);
export const proseNearestCapital = ({ c, near, km }) => `Iš kitų 194 šio atlaso šalių sostinių arčiausiai ${capG(c)} yra ${near.capitalHtml}, ${L(near, 'a')}, už ${int(km)}${NB}km.`;
export const proseEnclaved = ({ c, place, neighbour }) => `${N(c, 'html', true)} – ${esc(where(place, 'loc'))} esanti valstybė be priėjimo prie jūros, iš visų pusių apsupta ${G(neighbour, 'a')}.`;
export const proseLandlocked = ({ c, place, neighbours, seed }) => vary(seed, [
  `${N(c, 'html', true)} – ${esc(where(place, 'loc'))} esanti valstybė be priėjimo prie jūros, besiribojanti su ${list(I, neighbours, 'a')}.`,
  `${N(c, 'html', true)} – ${esc(where(place, 'loc'))} esanti valstybė be priėjimo prie jūros, turinti ${cnt(neighbours.length, 'kaimynė', 'acc')} sausumoje: ${list(A, neighbours, 'a')}.`,
]);
export const proseNoBorder = ({ c, place, others }) => (others
  ? `${N(c, 'html', true)} – ${esc(where(place, 'loc'))} esanti ${kindNom(c)}, sausuma nesiribojanti nė su viena kita iš 195 šalių.`
  : `${N(c, 'html', true)} – ${esc(where(place, 'loc'))} esanti ${kindNom(c)} be sausumos sienų.`);
export const proseOneNeighbour = ({ c, place, neighbour, seed }) => vary(seed, [
  `${N(c, 'html', true)} – ${esc(where(place, 'loc'))} esanti ${kindNom(c)}, kurios vienintelė kaimynė sausumoje – ${N(neighbour, 'a')}.`,
  `${N(c, 'html', true)} yra ${esc(where(place, 'loc'))} ir sausuma ribojasi tik su ${I(neighbour, 'a')}.`,
]);
export const proseBordered = ({ c, place, neighbours, seed }) => vary(seed, [
  `${N(c, 'html', true)} – ${esc(where(place, 'loc'))} esanti ${kindNom(c)}, besiribojanti su ${list(I, neighbours, 'a')}.`,
  `${N(c, 'html', true)} yra ${esc(where(place, 'loc'))} ir turi bendras sausumos sienas su ${list(I, neighbours, 'a')}.`,
  `${cap(esc(where(place, 'loc')))} ${N(c, 'html')} turi ${cnt(neighbours.length, 'kaimynė', 'acc')} sausumoje: ${list(A, neighbours, 'a')}.`,
]);
// subject 'it' – „Šalis“ (įvardis priklausytų nuo pavadinimo giminės).
export function alsoBorders({ c, others, sar, subject, html }) {
  const start = subject === 'name' ? N(c, K(html), true) : 'Šalis';
  const names = list(I, others, K(html));
  return sar ? `${start} taip pat ribojasi su ${names} – savo specialiaisiais administraciniais regionais.` : `${start} taip pat ribojasi su ${names}.`;
}
export const proseMostNeighbours = ({ tied }) => (tied.length
  ? `Nė viena šio atlaso šalis neturi daugiau kaimynių sausumoje; tiek pat jų turi ${list(N, tied, 'a')}.`
  : 'Nė viena šio atlaso šalis neturi daugiau kaimynių sausumoje.');
export const proseMoreNeighbours = ({ more }) => `Daugiau kaimynių sausumoje turi tik ${cnt(more, 'šalis')}.`;
export const proseOutlyingBorders = ({ neighbours }) => `${neighbours.length === 1 ? 'Siena' : 'Sienos'} su ${list(I, neighbours, 'a')} – ne pagrindinėje šalies sausumos dalyje.`;
export const proseBorderOnOutlying = ({ neighbour }) => `Siena su ${I(neighbour, 'a')} eina per ${G(neighbour, 'html')} teritoriją, esančią toli nuo pagrindinės tos šalies sausumos dalies.`;
export const proseUndrawnBorders = ({ neighbours }) => (neighbours.length === 1
  ? `Sausumos siena su ${list(I, neighbours, 'a')} per trumpa, kad būtų matoma šio žemėlapio mastelyje.`
  : `Sausumos sienos su ${list(I, neighbours, 'a')} per trumpos, kad būtų matomos šio žemėlapio mastelyje.`);
export const proseSizeLargest = ({ area }) => `Plotas – ${figArea(area)}: tai didžiausia pasaulio šalis.`;
export const proseSizeTop = ({ area, rank, seed }) => vary(seed, [
  `Su ${figArea(area)} plotu tai ${ordF(rank)} pagal dydį pasaulio šalis.`,
  `Plotas – ${figArea(area)}: tai ${ordF(rank)} pagal plotą šalis Žemėje.`,
]);
export const proseSizeSmallest = ({ area, fromBottom }) => (fromBottom === 1
  ? `Su ${figArea(area)} plotu tai mažiausia pasaulio šalis.`
  : `Su ${figArea(area)} plotu tai ${ordF(fromBottom)} mažiausia iš 195 šalių.`);
export const proseSizeLargestInRegion = ({ area, place, close }) => `Tai didžiausia ${esc(reg(place, 'gen'))} šalis (${figArea(area)}), dydžiu artima ${list(D, close, 'a')}.`;
export const proseSizeSmallestInRegion = ({ area, place }) => `Tai mažiausia ${esc(reg(place, 'gen'))} šalis (${figArea(area)}).`;
export const proseSize = ({ area, rank, regionRank, regionOf, place, close, seed }) => vary(seed, [
  `Pagal plotą (${figArea(area)}) šalis užima ${rank} vietą iš 195; dydžiu ji artima ${list(D, close, 'a')}.`,
  `Plotas – ${figArea(area)}: ${rank} vieta pasaulyje ir ${regionRank} vieta iš ${regionOf} ${esc(reg(place, 'gen'))} šalių.`,
  `Su ${figArea(area)} plotu šalis yra maždaug ${list(G, close, 'a')} dydžio ir pagal plotą užima ${rank} vietą iš 195.`,
]);
export const prosePopNone = ({ c }) => `Pasaulio bankas neskelbia ${G(c, 'html')} gyventojų ir ekonomikos skaičių, todėl ši šalis į tuos reitingus neįtraukta.`;
export const prosePopTop = ({ c, rank, population, year }) => `${G(c, 'html', true)} gyventojų skaičius – ${rank === 1 ? 'didžiausias' : `${ordM(rank)} pagal dydį`} pasaulyje: Pasaulio banko duomenimis, ${year} m. – ${persons(population)}.`;
export const prosePopMostInRegion = ({ population, year, place }) => `${year} m. čia gyveno ${persons(population)} – daugiausia iš visų ${esc(reg(place, 'gen'))} šalių.`;
export const prosePopLeastInRegion = ({ population, year, place }) => `${year} m. čia gyveno ${persons(population)} – mažiausiai iš visų ${esc(reg(place, 'gen'))} šalių.`;
export const prosePopSmall = ({ c, population, year, fromBottom, of, seed }) => vary(seed, [
  `${year} m. šalyje gyveno ${persons(population)} (Pasaulio bankas): tai ${fromBottom === 1 ? 'mažiausias' : `${ordM(fromBottom)} mažiausias`} gyventojų skaičius iš ${of} šalių, apie kurias yra duomenų.`,
  `Pasaulio banko duomenimis, ${year} m. ${L(c, 'html')} gyveno ${about(population)}${persons(population)}; ${fromBottom - 1 === 0 ? 'mažiau gyventojų neturi nė viena šalis' : `mažiau gyventojų turi tik ${cnt(fromBottom - 1, 'šalis')}`}.`,
]);
export const prosePop = ({ c, population, year, rank, of, regionRank, regionOf, place, seed }) => vary(seed, [
  `Pasaulio banko duomenimis, ${year} m. ${L(c, 'html')} gyveno ${about(population)}${persons(population)}: ${rank} vieta iš ${of} šalių.`,
  `Pasaulio bankas ${year} m. suskaičiavo ${persons(population, 'acc')}: ${rank} vieta iš ${of} pasaulyje ir ${regionRank} vieta iš ${regionOf} ${esc(reg(place, 'gen'))} šalių.`,
  `${year} m. gyventojų buvo ${figPeople(population)} (Pasaulio bankas) – ${rank} vieta iš ${of}.`,
]);
const densityText = (d) => (d >= 10 ? int(d) : fixed(d, 1));
export const proseDensityTop = ({ density, rank, of }) => `Gyventojų tankis – ${densityText(density)}${NB}žm./km², ${rank === 1 ? 'didžiausias' : `${ordM(rank)} didžiausias`} iš ${of} šalių.`;
export const proseDensityLow = ({ density, lower }) => (lower === 0
  ? `Gyventojų tankis – ${densityText(density)}${NB}žm./km²: nė viena šalis nėra apgyvendinta rečiau.`
  : `Gyventojų tankis – ${densityText(density)}${NB}žm./km²: rečiau ${by(lower, 'apgyvendinta', 'apgyvendintos', 'apgyvendinta')} tik ${cnt(lower, 'šalis')}.`);
export const proseDensity = ({ density, seed }) => vary(seed, [
  `Tai – ${densityText(density)}${NB}žm./km².`,
  `Vidutiniškai kiekviename kvadratiniame kilometre gyvena ${densityText(density)} ${noun(density >= 10 ? Math.round(density) : density, 'žmogus')}.`,
  `Gyventojų tankis – ${densityText(density)}${NB}žm./km².`,
]);
export const proseUrbanTop = ({ value, year, of }) => `Miestų gyventojų dalis – ${pct(value)} (${year} m.), didžiausia iš ${of} šalių.`;
export const proseUrbanMinority = ({ value, year }) => `Dauguma žmonių gyvena ne miestuose: ${year} m. miestų gyventojai sudarė ${pct(value)}.`;
export const proseUrban = ({ value, year, seed }) => vary(seed, [
  `${year} m. miestuose gyveno ${pct(value)} žmonių.`,
  `${year} m. miestų gyventojai sudarė ${pct(value)} visų gyventojų.`,
]);
export const proseShrinking = ({ value, year }) => `${year} m. gyventojų sumažėjo ${pct(value, 2)}.`;
export const proseGrowthTop = ({ value, year, rank, of }) => `${year} m. gyventojų padaugėjo ${pct(value, 2)} – ${rank === 1 ? 'sparčiausias' : `${ordM(rank)} sparčiausias`} augimas iš ${of} šalių.`;
export function proseGdpPerCapita({ value, year, rank, of, regionRank, regionOf, place, seed }) {
  const inR = esc(reg(place, 'loc'));
  const regionTxt = regionRank === 1 ? `didžiausias ${inR}` : regionRank === regionOf ? `mažiausias ${inR}` : `${regionRank} vieta iš ${regionOf} ${inR}`;
  return vary(seed, [
    `${year} m. BVP vienam gyventojui siekė ${figUsd(value)} (Pasaulio bankas, einamaisiais JAV doleriais): ${rank} vieta iš ${of}, ${regionTxt}.`,
    `${year} m. BVP vienam gyventojui einamaisiais JAV doleriais buvo ${figUsd(value)}: ${rank} vieta iš ${of} pasaulyje, ${regionTxt}.`,
  ]);
}
export const proseGdpPerCapitaNone = ({ c }) => `Pasaulio bankas neturi ${G(c, 'html')} BVP vienam gyventojui skaičiaus.`;
export function proseLifeExpectancy({ value, year, rank, of, regionRank, place, seed }) {
  const lower = of - rank;
  const ext = rank <= 10 ? `, ${rank === 1 ? 'ilgiausia' : `${ordF(rank)} ilgiausia`} iš ${of}`
    : lower < 10 ? (lower === 0 ? `, trumpiausia iš ${of}` : `; trumpesnė tik ${cnt(lower, 'šalis', 'loc')}`)
      : regionRank === 1 ? `, ilgiausia ${esc(reg(place, 'loc'))}` : '';
  return vary(seed, [
    `${year} m. tikėtina gyvenimo trukmė gimstant buvo ${fixed(value, 1)}${NB}metų${ext}.`,
    `${year} m. gimusiųjų tikėtina gyvenimo trukmė – ${fixed(value, 1)}${NB}metų${ext}.`,
  ]);
}
export const proseFertility = ({ value, year }) => `${year} m. suminis gimstamumo rodiklis buvo ${fixed(value, 2)} vaiko vienai moteriai.`;
export const proseForest = ({ value, year }) => (value === 0 ? `Pasaulio bankas miškų plotų neužfiksavo (${year} m.).` : `Miškai dengia ${pct(value)} šalies sausumos (${year} m.).`);
export const proseInternet = ({ value, year }) => `${year} m. internetu naudojosi ${pct(value)} gyventojų.`;
// Rodikliai galininku, po „apie“.
const STALE_ACC = { population: 'gyventojų skaičių', gdp: 'BVP', lifeExpectancy: 'gyvenimo trukmę', gdpPerCapita: 'BVP vienam gyventojui', urbanPct: 'miestų gyventojų dalį', forestPct: 'miškų plotą', popGrowthPct: 'gyventojų skaičiaus pokytį', internetPct: 'interneto naudojimą', fertility: 'suminį gimstamumo rodiklį' };
export function proseStale({ items, minYear }) {
  const parts = items.map(({ key, year }) => `${STALE_ACC[key] ?? key} (${year})`);
  return `Naujausi Pasaulio banko skaičiai apie ${and(parts)} senesni nei ${minYear} m., todėl lentelėje jie rodomi su metais, bet čia nereitinguojami ir nelyginami.`;
}
export function hemispheres({ c, subject, ns, ew, antimeridian, html }) {
  const s = subject === 'landmass' ? 'Pagrindinė šalies sausumos dalis' : subject === 'it' ? 'Šalis' : N(c, K(html), true);
  const spans = [];
  if (ns.length === 2) spans.push('pusiaujo');
  if (ew.length === 2) spans.push(antimeridian ? '180-ojo dienovidinio' : 'nulinio dienovidinio');
  if (!spans.length) return `${s} yra tik ${hemi(ns[0])} ir ${hemi(ew[0])} pusrutuliuose.`;
  if (spans.length === 2) return `${s} turi sausumos abipus ${spans[0]} ir abipus ${spans[1]}.`;
  return `${s} turi sausumos abipus ${spans[0]}, ${hemi(ns.length === 1 ? ns[0] : ew[0])} pusrutulyje.`;
}
export const proseHemispheresExtra = ({ extra }) => `Teritorijos už pagrindinės sausumos dalies ribų siekia ir ${and(extra.map(hemi))} ${extra.length > 1 ? 'pusrutulius' : 'pusrutulį'}.`;
export const proseSpan = ({ south, north, km, seed }) => vary(seed, [
  `Nuo ${figLat(south)} iki ${figLat(north)} šalis driekiasi apie ${int(km)}${NB}km iš šiaurės į pietus.`,
  `Iš šiaurės į pietus šalis driekiasi apie ${int(km)}${NB}km, tarp ${figLat(south)} ir ${figLat(north)}.`,
]);
// Sostinės antipodas: sostinė kilmininku („Havanos antipodas“).
export const proseAntipodeLand = ({ c, land }) => `${cap(capG(c))} antipodas, tiesiai per Žemę, yra sausumoje – ${L(land, linkKind(land))}.`;
export function proseAntipodeWater({ c, water, km, land, seed }) {
  const sea = water ? esc(inWater(water) ?? water) : 'atvirame vandenyne';
  return vary(seed, [
    `Taškas priešingoje Žemės pusėje nei ${c.capitalHtml} yra ${sea}, maždaug ${int(km)}${NB}km nuo artimiausios sausumos – ${N(land, linkKind(land))}.`,
    `${cap(capG(c))} antipodas yra ${sea}, maždaug ${int(km)}${NB}km nuo ${G(land, linkKind(land))}, artimiausios sausumos.`,
  ]);
}

// ---------- Šalies puslapis: palyginimas ----------

export const compareHeading = 'Palyginimas';
export const compareSub = ({ place, n }) => `${place.regionName}: ${cnt(n, 'šalis')}`;
export const compareCaption = 'Vietos skaičiuojamos nuo didžiausios reikšmės (1 vieta) tarp šalių, apie kurias yra duomenų; vienodos reikšmės dalijasi vieta.';
export const srcWorldBank = ({ year, usd, stale, minYear }) => `${year} m., Pasaulio bankas${usd ? ', einamaisiais JAV doleriais' : ''}${stale ? `; senesnis nei ${minYear} m., be vietos` : ''}`;
export const srcDensity = ({ year }) => `gyventojai – ${year} m., Pasaulio bankas; plotas – world-countries`;
export const srcNeighbours = ({ others }) => `world-countries; iš 195${others.length ? `; taip pat ribojasi su ${others.map((x) => I(x)).join(', ')}` : ''}`;
export const figDensity = (d) => `${densityText(d)}${NB}žm./km²`;
export const closestArea = 'Artimiausios pagal plotą';
export const closestPopulation = 'Artimiausios pagal gyventojų skaičių';

// ---------- Šalies puslapis: kaimynės ----------

export const neighboursHeading = 'Kaimynės';
export const neighboursSub = ({ n, others }) => (n
  ? `${cnt(n, 'šalis')} sausumoje${others ? ` ir ${cnt(others, 'teritorija')}` : ''}, pirmiau – artimiausios sostinės`
  : others ? `${cnt(others, 'teritorija')} sausumoje` : 'sausumoje nėra');
export const nbCapitals = ({ from, to, measured }) => `${from} – ${to}${measured ? ', tarp sostinių' : ''}`;
export const nbNoSheet = 'atskiro lapo nėra: tai ne viena iš 195 šio atlaso šalių';
export const nbTooShort = 'siena per trumpa, kad būtų nubrėžta šio žemėlapio 1:50m mastelyje';
export const nbOutlyingSelf = ({ c }) => `siena eina ne pagrindinėje ${G(c, 'html')} sausumos dalyje`;
export const nbOutlyingOther = ({ c }) => `siena eina su nutolusia ${G(c, 'html')} dalimi`;
export const nbOthersNote = ({ c, others, sar }) => `${alsoBorders({ c, others, sar, subject: 'name', html: true })} ${others.length === 1 ? 'Ji nurodyta čia, bet nelaikoma kaimyne ir neįtraukiama į reitingus.' : 'Jos nurodytos čia, bet nelaikomos kaimynėmis ir neįtraukiamos į reitingus.'}`;
export const nbNone = 'Sausumos sienų nėra. Artimiausios sostinės:';

// ---------- Šalies puslapis: kur Žemėje ----------

export const whereHeading = 'Kur Žemėje';
export const whereSub = 'pagrindinė sausumos dalis';
export const whereHemispheres = 'Pusrutuliai';
export const whereNorth = 'Šiauriausia platuma';
export const whereSouth = 'Piečiausia platuma';
export const whereWest = 'Vakariausia ilguma';
export const whereEast = 'Rytiausia ilguma';
export const whereSpan = 'Iš šiaurės į pietus';
export const whereAntipode = ({ c }) => `${c.capitalHtml ? cap(capG(c)) : 'Sostinės'} antipodas`;
export const whereHemisphereList = ({ main, extra }) => `${and(main.map(hemi))}${extra.length ? `<br><span class="yr">nutolusios teritorijos – ir ${and(extra.map(hemi))}</span>` : ''}`;
export const whereAbout = ({ km }) => `apie <span class="num">${int(km)}${NB}km</span>`;
export const whereAntipodeLand = ({ land }) => `sausumoje, ${L(land, 'a')}`;
export const whereAntipodeWater = ({ water, km, land }) => `${water ? esc(inWater(water) ?? water) : 'atvirame vandenyne'}, apie <span class="num">${int(km)}${NB}km</span> nuo artimiausios sausumos (${land.a})`;

// ---------- Šalies puslapis: klausimai (tekstas; FAQPage JSON-LD jį kartoja pažodžiui) ----------

export const faqHeading = 'Klausimai';
export const faqSub = 'atsakymai pagal šio lapo skaičius';
export const faqName = ({ c }) => `Klausimai apie ${A(c)}`;
export const faqWhereQ = ({ c }) => `Kur yra ${N(c)}?`;
export const faqCapitalQ = ({ c }) => `Kokia ${G(c)} sostinė?`;
export const faqPopulationQ = ({ c }) => `Kiek gyventojų turi ${N(c)}?`;
export const faqSizeQ = ({ c }) => `Koks ${G(c)} plotas?`;
export const faqBordersQ = ({ c }) => `Su kokiomis šalimis ribojasi ${N(c)}?`;
export const faqLanguagesQ = ({ c }) => `Kokiomis kalbomis kalbama ${L(c)}?`;
export const faqCurrencyQ = ({ c }) => `Kokia ${G(c)} valiuta?`;
export function faqWhereA({ c, place, island, neighbours: n, hemispheres: h }) {
  const w = where(place, 'loc');
  const partOf = whereName(place).includes(placeName(place.region, place.regionName)) ? '' : `, ${reg(place, 'loc')}`;
  const first = island ? `${N(c, 'text', true)} – salų valstybė ${w}${partOf}.`
    : n ? `${N(c, 'text', true)} yra ${w}${partOf} ir turi ${cnt(n, 'kaimynė', 'acc')} sausumoje.`
      : `${N(c, 'text', true)} yra ${w}${partOf} ir sausuma nesiriboja nė su viena kita iš 195 šio atlaso šalių.`;
  return `${first} ${h}`;
}
export const faqCapitalA = ({ c, at }) => stop(`${G(c, 'text', true)} sostinė – ${c.capital}${at ? ` (${at})` : ''}`);
export function faqPopulationA({ c, population, year, rank, fromBottom, of, stale, minYear }) {
  const tail = rank
    ? (rank === 1 ? ` Tai didžiausias gyventojų skaičius iš ${of} šalių, apie kurias yra duomenų.`
      : fromBottom <= 10 ? ` Tai ${fromBottom === 1 ? 'mažiausias' : `${ordM(fromBottom)} mažiausias`} gyventojų skaičius iš ${of} šalių, apie kurias yra duomenų.`
        : ` Pagal gyventojų skaičių tai ${rank} vieta iš ${of} šalių, apie kurias yra duomenų.`)
    : stale ? ` Šis skaičius senesnis nei ${minYear} m., todėl čia nereitinguojamas.` : '';
  return `Pasaulio banko duomenimis, ${year} m. ${L(c)} gyveno ${int(population)} ${noun(population, 'gyventojas')}.${tail}`;
}
export function faqSizeA({ c, area, rank, fromBottom, of, near, nearArea }) {
  const place = rank === 1 ? 'didžiausias plotas' : fromBottom <= 10 ? (fromBottom === 1 ? 'mažiausias plotas' : `${ordM(fromBottom)} mažiausias plotas`) : `${rank} vieta pagal plotą`;
  const close = near ? ` Artimiausia pagal plotą – ${N(near)} (${figArea(nearArea)}; abu plotai – pagal world-countries).` : '';
  return `${G(c, 'text', true)} plotas – ${figArea(area)}: ${place} iš ${of} šio atlaso šalių.${near ? '' : ' Plotas – pagal world-countries.'}${close}`;
}
export function faqBordersA({ c, neighbours, island, near, km, far, also }) {
  const n = neighbours.length;
  let a;
  if (n > 1) a = `${N(c, 'text', true)} sausuma ribojasi su ${cnt(n, 'šalis', 'ins')}: ${list(I, neighbours)}.`;
  else if (n === 1) a = `${N(c, 'text', true)} sausuma ribojasi tik su viena šalimi – ${I(neighbours[0])}.`;
  else {
    const nearest = near ? ` Arčiausiai ${c.capital ? capitalForms(c.capital).gen : 'jos sostinės'} esanti kitos šalies sostinė – ${near.capital} (${L(near)}), už ${int(km)}${NB}km.` : '';
    a = island ? `Nė su viena: ${N(c)} – salų valstybė be sausumos sienų.${nearest}`
      : `Nė viena iš 195 šio atlaso šalių sausuma nesiriboja su ${I(c)}.${nearest}`;
  }
  const outlying = far.length ? ` ${far.length === 1 ? 'Siena' : 'Sienos'} su ${list(I, far)} – ne pagrindinėje šalies sausumos dalyje.` : '';
  return `${a}${outlying}${also ? ` ${also}` : ''}`;
}
export const faqLanguagesA = ({ c, languages }) => `Pagal duomenų rinkinį world-countries, ${L(c)} ${by(languages.length, 'vartojama', 'vartojamos', 'vartojama')} ${languages.length === 1 ? 'viena kalba' : cnt(languages.length, 'kalba')}: ${languageList(languages)}.`;
export function faqCurrencyA({ c, currencies }) {
  const cur = currencies.map((x) => `${x.name} (${x.code})`);
  return cur.length === 1
    ? `Pagal duomenų rinkinį world-countries, ${G(c)} valiuta – ${cur[0]}.`
    : `Duomenų rinkinyje world-countries ${G(c)} valiutų nurodyta ${cur.length}: ${and(cur)}.`;
}

// ---------- Šalies puslapis: daugiau, puslapiai ir šaltiniai ----------

export const moreHeading = ({ c }) => `Daugiau apie ${A(c)}`;
export const moreSub = 'palygink, reitinguok, mokykis, žaisk';
export const moreCompare = 'Palygink su kaimyne';
export const moreLists = 'Žiūrėk sąrašuose';
export const moreLearn = 'Išmok';
export const moreQuiz = 'Pasitikrink';
export const moreLearnText = ({ c, href, number, total, lesson, classmates }) => `<a href="${href}">${number} pamoka iš ${total}: ${lesson}</a> lauko kurse moko pažinti ${A(c, 'html')}${classmates.length ? ` kartu su ${list(I, classmates, 'a')}` : ''}: kur yra kiekviena šalis, kokia jos vėliava ir sostinė.`;
export const pagerLabel = 'Daugiau šalių';
export const pagerPrev = 'Ankstesnis lapas';
export const pagerNext = 'Kitas lapas';
export const countrySrcBoundaries = 'Sienos ir žemėlapis: <a href="https://www.naturalearthdata.com/">Natural Earth</a> 1:50m Admin 0 Countries per world-atlas 2.0.2 <span>(viešoji sritis; paketas – ISC)</span>; jūrų ir vandenynų pavadinimai: Natural Earth 1:50m jūrų sritys <span>(viešoji sritis)</span>.';
export const countrySrcNames = 'Pavadinimai, oficialus pavadinimas, kalbos, valiutos, telefono kodas, domenas, gyventojų pavadinimas, plotas ir sausumos sienos: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>.';
// world-countries lietuviškų oficialiųjų pavadinimų neturi: juos, kaip ir linksnius, parašė World Survey.
export const countrySrcNamesLocal = ({ cldr, date, peaks }) => `Kalbos, valiutos, telefono kodas, domenas, plotas ir sausumos sienos: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>. Lietuviški pavadinimai: šalių, regionų, kalbų ir valiutų – pagal <a href="https://cldr.unicode.org/">Unicode CLDR ${cldr}</a> <span>(Unicode License v3)</span>; sostinių${peaks ? ' ir aukščiausių taškų' : ''} – pagal <a href="https://www.wikidata.org/">Wikidata</a> žymes <span>(CC0 1.0)</span>, gauta ${F.date(date)}. Oficialieji pavadinimai, gyventojų pavadinimai${peaks ? '' : ', aukščiausių taškų pavadinimai'}, linksniai ir kai kurie įprasti pavadinimai – World Survey.`;
export const countrySrcCapital = ({ wikidata }) => `Sostinės padėtis: ${wikidata ? 'Wikidata (CC0 1.0)' : 'Natural Earth 1:10m gyvenvietės (viešoji sritis)'}.`;
export const countrySrcWorldBank = ({ years }) => `Gyventojų skaičius, BVP, BVP vienam gyventojui, gyvenimo trukmė, miestų gyventojai, miškų plotas, gyventojų skaičiaus pokytis, interneto vartotojai ir suminis gimstamumo rodiklis: <a href="https://data.worldbank.org/">Pasaulio banko „World Development Indicators“</a>, naujausia kiekvieno rodiklio reikšmė (${years}) <span>(<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</span>.`;
export const countrySrcWorldBankNone = ({ c }) => `Pasaulio banko „World Development Indicators“: ${G(c, 'html')} reikšmių nėra <span>(CC BY 4.0)</span>.`;
export const countrySrcFlag = 'Vėliava: <a href="https://github.com/lipis/flag-icons">flag-icons 7.6.0</a> <span>(MIT)</span>.';
export const countrySrcRetrieved = ({ date }) => `Gauta ${F.date(date)}. Vietas, tankį, atstumus, pusrutulius, kraštinius taškus ir antipodą World Survey apskaičiuoja iš šių šaltinių; vietos lyginamos pagal naujausią kiekvienos šalies reikšmę, todėl metai gali skirtis.`;

// ---------- Regionų puslapiai ir šalių rodyklė ----------

export const regionTitle = ({ place, tier }) => tierOf(tier, [`${reg(place, 'gen')} šalys: žemėlapis, sostinės ir faktai · World Survey`, `${place.regionName}: šalys, žemėlapis ir sostinės · World Survey`]);
// Kūrėjas aprašą kerpa ties 160 ženklų, todėl sakinys apie viktoriną pridedamas tik tada, kai telpa.
export function regionDesc({ place, n, largest, populous }) {
  const most = largest.name === populous.name ? `Didžiausia ir gausiausia gyventojų – ${largest.name}.` : `Didžiausia – ${largest.name}, daugiausia gyventojų – ${populous.name}.`;
  const base = `Visos ${int(n)} ${reg(place, 'gen')} ${noun(n, 'šalis')} viename žemėlapyje: sostinės, gyventojai ir plotas. ${most}`;
  const quiz = ` Žaisk ir ${reg(place, 'gen')} viktoriną.`;
  return base.length + quiz.length <= 160 ? base + quiz : base;
}
export const regionSheet = ({ n }) => `Regiono lapas · ${cnt(n, 'šalis')}`;
export const regionDeck = ({ place, n }) => `${int(n)} ${reg(place, 'gen')} ${noun(n, 'šalis')}: žemėlapis, sostinės, gyventojai ir plotas`;
export const regionMapCaption = ({ place, n, centre }) => `${int(n)} ${esc(reg(place, 'gen'))} ${noun(n, 'šalis')} ${by(n, 'užtamsinta ir apvesta', 'užtamsintos ir apvestos', 'užtamsinta ir apvesta')}; mažos valstybės apibrėžtos apskritimu. Ortografinė projekcija, centras – <b>${centre}</b>; mastelio liniuotė tiksli centre.`;
export const regionLead = ({ place, n, subregions, area }) => `${cap(esc(reg(place, 'loc')))} yra ${int(n)} iš 195 šio atlaso šalių, suskirstytų į ${cnt(subregions.length, 'subregionas', 'acc')}: ${and(subregions.map((s) => `${s.a} (${s.n})`))}. Kartu jų plotas – ${int(area)}${NB}km².`;
export const regionExtremes = ({ largest, largestArea, smallest, smallestArea, most, mostPop, mostYear, fewest, fewestPop }) => `Didžiausia pagal plotą – ${N(largest, 'a')} (${figArea(largestArea)}), mažiausia – ${N(smallest, 'a')} (${figArea(smallestArea)}). Daugiausia gyventojų turi ${N(most, 'a')} (${figPeople(mostPop)}, ${mostYear} m.), mažiausiai iš šalių, apie kurias Pasaulio bankas turi duomenų, – ${N(fewest, 'a')} (${figPeople(fewestPop)}).`;
export function regionShape({ n, landlocked, islands }) {
  if (landlocked.length === n) return `Nė viena iš ${int(n)} šalių neturi priėjimo prie jūros.`;
  if (islands.length === n) return `${n === 2 ? 'Abi šalys' : `Visos ${cnt(n, 'šalis')}`} yra salų valstybės be sausumos sienų.`;
  const shape = [];
  if (landlocked.length) shape.push(`${int(landlocked.length)} neturi priėjimo prie jūros${landlocked.length <= 8 ? ` (${list(N, landlocked, 'a')})` : ''}`);
  if (islands.length) shape.push(`${int(islands.length)} ${by(islands.length, 'yra salų valstybė', 'yra salų valstybės', 'yra salų valstybių')} be sausumos sienų${islands.length <= 8 ? ` (${list(N, islands, 'a')})` : ''}`);
  return `Iš ${int(n)} šalių ${shape.join(', o ')}.`;
}
export const regionTableCaption = 'Gyventojai: Pasaulio bankas, naujausia reikšmė (metai – po kiekvienu skaičiumi), CC BY 4.0. Plotas ir sostinės: world-countries (ODbL 1.0).';
export const regionLearnHeading = 'Mokykis ir žaisk';
export const regionLearnSub = ({ lessons, quizzes }) => `${cnt(lessons, 'pamoka')}, ${cnt(quizzes, 'viktorina')}`;
export const regionLessons = ({ n }) => `: ${cnt(n, 'pamoka')}`;
export const regionLesson = ({ number, countries }) => `${number} pamoka · ${countries}`;
export const regionQuizzes = 'Viktorinos';
export const regionRank = 'Šalių vietos reitinguose';
export const regionCompare = 'Palygink kaimynes';
export const regionsLabel = 'Regionai';
export const regionOthers = 'Kiti regionai';
export const regionMapNames = 'Šalių pavadinimai';
export const regionMapInfo = 'Apie žemėlapį';
export const regionOpenAtlas = 'Atidaryk atlasą';
export const countriesOf = ({ place }) => `${reg(place, 'gen')} šalys`;
export const countriesOfThe = ({ place }) => `${reg(place, 'gen')} šalys`;
export const indexTitle = 'Pasaulio šalys pagal regioną ir nuo A iki Ž · World Survey';
export const indexDesc = ({ regions }) => `Visos 195 šalys pagal regionus: ${regions.map((r) => `${r.name} ${r.n}`).join(', ')}. Kiekviena turi padėties žemėlapį, vėliavą, sostinę, kaimynes ir faktus.`;
export const indexSheet = 'Lapų rodyklė · 195 šalys';
export const indexRegions = '5 regionai · 24 subregionai';
export const indexH1 = 'Pasaulio šalys';
export const indexDeck = 'Kiekvienos šalies žvalgybos lapas: padėties žemėlapis, vėliava, sostinė, kaimynės ir palyginimas';
export const indexLead = 'Šiame atlase – 195 šalys: 193 Jungtinių Tautų valstybės narės ir dvi JT valstybės stebėtojos – Vatikanas ir Palestina. Kiekviename lape žemiau – padėties žemėlapis, vėliava, trumpi faktai, Pasaulio banko skaičiai su metais (jei Pasaulio bankas juos skelbia) ir nuoroda, kaip rasti šalį World Survey gaublyje.';

export const indexJump = 'Šiame puslapyje';
export const indexByRegion = 'Šalys pagal regioną';
export const indexAZ = 'Šalys nuo A iki Ž';
export const indexTopics = 'Šalys pagal temą';

// ---------- Subregionų puslapiai ----------

export const subregionTitle = ({ place, tier }) => tierOf(tier, [`${reg(place, 'gen')} šalys: žemėlapis ir sostinės · World Survey`, `${place.regionName}: šalys ir sostinės · World Survey`]);
export const subregionDesc = ({ place, n, largest, populous, tier }) => tierOf(tier, [
  `${n === 2 ? 'Abi' : `Visos ${int(n)}`} ${reg(place, 'gen')} ${n === 2 ? 'šalys' : noun(n, 'šalis')} viename žemėlapyje: vėliavos, sostinės, gyventojai ir plotas. ${largest.name === populous.name ? `Didžiausia ir gausiausia gyventojų – ${largest.name}.` : `Didžiausia – ${largest.name}, daugiausia gyventojų – ${populous.name}.`}`,
  `${n === 2 ? 'Abi' : `Visos ${int(n)}`} ${reg(place, 'gen')} ${n === 2 ? 'šalys' : noun(n, 'šalis')} viename žemėlapyje: vėliavos, sostinės, gyventojai ir plotas.`,
]);
export const subregionLead = ({ place, parent, n, countries, area }) => `${cap(esc(reg(place, 'loc')))} (${parent.a}) yra ${int(n)} iš 195 šio atlaso šalių: ${list(N, countries, 'a')}. Kartu jų plotas – ${int(area)}${NB}km².`;
export const subregionSheet = ({ n }) => `Subregiono lapas · ${cnt(n, 'šalis')}`;
export const subregionNote = 'Šalys subregionams priskirtos pagal „world-countries“ – atvirą šalių lentelę, kuria remiasi šis atlasas. Jungtinės Tautos ir kiti šaltiniai kai kurias šalis grupuoja kitaip.';
export const subregionLessons = 'Pamokos su šiomis šalimis';
export const subregionsOf = ({ place }) => `${reg(place, 'gen')} subregionai`;
export const subregionOthers = ({ place }) => `Kitos ${reg(place, 'gen')} dalys`;
export const openOnGlobe = ({ place }) => `Rodyk ${reg(place, 'acc')} gaublyje`;

// ---------- Paieška puslapio viršuje ----------

export const findLabel = 'Ieškok šalies';
export const findPlaceholder = 'Šalis, sostinė ar regionas';
export const findNone = 'Nieko nerasta.';
export const findClose = 'Uždaryk';
export const findCapital = ({ c }) => `${G(c)} sostinė`;
export const findKind_region = 'Regionas';
export const findKind_subregion = 'Subregionas';
export const findKind_list = 'Sąrašas';
export const findKind_language = 'Kalba';
export const findKind_currency = 'Valiuta';
export const findKind_organisation = 'Organizacija';

// ---------- Faktai: grupės, šaltiniai ir kiekvieno fakto įrašai ----------

export const group_people = 'Gyventojai';
export const group_economy = 'Ekonomika';
export const group_land = 'Žemė ir energetika';
export const group_connectivity = 'Ryšiai';
export const group_governance = 'Valdymas';
export const group_geography = 'Geografija';
export const group_core = 'Šalys';
export const srcShort_wdi = 'Pasaulio bankas';
export const srcShort_wgi = 'Pasaulio bankas';
export const srcShort_wikidata = 'Wikidata';
export const srcShort_encyclopedia = 'Pasaulio bankas';

// Kiekvienam faktui (id po pabraukimo):
//   factRow_      rodiklio pavadinimas šalies puslapyje      factListName_  reitingo puslapio pavadinimas ir h1
//   factBy_       galininkas po „surikiuotos pagal …“          factMost_      vardininkas: „Didžiausias gimstamumas … – X“
//   factDeck_     eilutė po h1; po paskutinio kablelio – tvarka („…, nuo didžiausio“)
//   factTh_       lentelės stulpelio antraštė                 factWhat_      ką rodiklis matuoja
//   factFig_(v)   reikšmė su vienetu sakiniams                factCell_(v)   reikšmė be vieneto lentelei
const score = (v) => `${fixed(v, 1)} iš 100`;
// Valdymo rodikliai: pavadinimas kilmininku („korupcijos kontrolės“).
const govList = (gen) => `Šalys pagal ${gen} balą`;
const govBy = (gen) => `${gen} balą`;
const govMost = (gen) => `aukščiausias ${gen} balas`;
const govDeck = (gen) => `Pasaulio banko ${gen} balas nuo 0 iki 100, nuo aukščiausio`;

export const factRow_lifeExpectancyMale = 'Vyrų gyvenimo trukmė';
export const factListName_lifeExpectancyMale = 'Šalys pagal vyrų gyvenimo trukmę';
export const factBy_lifeExpectancyMale = 'tikėtiną vyrų gyvenimo trukmę gimstant';
export const factMost_lifeExpectancyMale = 'ilgiausia tikėtina vyrų gyvenimo trukmė';
export const factDeck_lifeExpectancyMale = 'Tikėtina vyrų gyvenimo trukmė gimstant metais, nuo ilgiausios';
export const factTh_lifeExpectancyMale = 'Metai';
export const factWhat_lifeExpectancyMale = 'Tikėtina gyvenimo trukmė gimstant – tai metų skaičius, kurį išgyventų naujagimis berniukas, jei jo gimimo metų mirtingumas nesikeistų visą gyvenimą.';
export const factFig_lifeExpectancyMale = (v) => `${fixed(v, 1)}${NB}metų`;
export const factCell_lifeExpectancyMale = (v) => fixed(v, 1);

export const factRow_lifeExpectancyFemale = 'Moterų gyvenimo trukmė';
export const factListName_lifeExpectancyFemale = 'Šalys pagal moterų gyvenimo trukmę';
export const factBy_lifeExpectancyFemale = 'tikėtiną moterų gyvenimo trukmę gimstant';
export const factMost_lifeExpectancyFemale = 'ilgiausia tikėtina moterų gyvenimo trukmė';
export const factDeck_lifeExpectancyFemale = 'Tikėtina moterų gyvenimo trukmė gimstant metais, nuo ilgiausios';
export const factTh_lifeExpectancyFemale = 'Metai';
export const factWhat_lifeExpectancyFemale = 'Tikėtina gyvenimo trukmė gimstant – tai metų skaičius, kurį išgyventų naujagimė mergaitė, jei jos gimimo metų mirtingumas nesikeistų visą gyvenimą.';
export const factFig_lifeExpectancyFemale = (v) => `${fixed(v, 1)}${NB}metų`;
export const factCell_lifeExpectancyFemale = (v) => fixed(v, 1);

export const factRow_birthRate = 'Gimstamumas';
export const factListName_birthRate = 'Šalys pagal gimstamumą';
export const factBy_birthRate = 'gimstamumą';
export const factMost_birthRate = 'didžiausias gimstamumas';
export const factDeck_birthRate = 'Gyvų gimusiųjų per metus skaičius tūkstančiui gyventojų, nuo didžiausio';
export const factTh_birthRate = '1 000 gyventojų';
export const factWhat_birthRate = 'Bendrasis gimstamumo rodiklis – per metus gyvų gimusiųjų skaičius kiekvienam 1 000 gyventojų.';
export const factFig_birthRate = (v) => `${fixed(v, 1)} gimusiojo tūkstančiui gyventojų`;
export const factCell_birthRate = (v) => fixed(v, 1);

export const factRow_deathRate = 'Mirtingumas';
export const factListName_deathRate = 'Šalys pagal mirtingumą';
export const factBy_deathRate = 'mirtingumą';
export const factMost_deathRate = 'didžiausias mirtingumas';
export const factDeck_deathRate = 'Mirusiųjų per metus skaičius tūkstančiui gyventojų, nuo didžiausio';
export const factTh_deathRate = '1 000 gyventojų';
export const factWhat_deathRate = 'Bendrasis mirtingumo rodiklis – per metus mirusiųjų skaičius kiekvienam 1 000 gyventojų. Jis nekoreguojamas pagal amžių, todėl senesnės visuomenės rodiklis didesnis.';
export const factFig_deathRate = (v) => `${fixed(v, 1)} mirusiojo tūkstančiui gyventojų`;
export const factCell_deathRate = (v) => fixed(v, 1);

export const factRow_femalePct = 'Moterų dalis';
export const factListName_femalePct = 'Šalys pagal moterų dalį';
export const factBy_femalePct = 'moterų dalį tarp gyventojų';
export const factMost_femalePct = 'didžiausia moterų dalis';
export const factDeck_femalePct = 'Moterų ir mergaičių dalis tarp visų gyventojų, nuo didžiausios';
export const factTh_femalePct = 'Moterų %';
export const factWhat_femalePct = 'Tai visų amžiaus grupių moterų ir mergaičių dalis tarp visų gyventojų.';
export const factFig_femalePct = (v) => pct(v);
export const factCell_femalePct = (v) => fixed(v, 1);

export const factRow_age0to14Pct = 'Jaunesni nei 15 metų';
export const factListName_age0to14Pct = 'Šalys pagal jaunesnių nei 15 metų žmonių dalį';
export const factBy_age0to14Pct = 'jaunesnių nei 15 metų gyventojų dalį';
export const factMost_age0to14Pct = 'didžiausia jaunesnių nei 15 metų žmonių dalis';
export const factDeck_age0to14Pct = '0–14 metų žmonių dalis tarp visų gyventojų, nuo didžiausios';
export const factTh_age0to14Pct = 'Iki 15 m. %';
export const factWhat_age0to14Pct = 'Tai 0–14 metų žmonių dalis tarp visų gyventojų.';
export const factFig_age0to14Pct = (v) => pct(v);
export const factCell_age0to14Pct = (v) => fixed(v, 1);

export const factRow_age65plusPct = '65 metų ir vyresni';
export const factListName_age65plusPct = 'Šalys pagal 65 metų ir vyresnių žmonių dalį';
export const factBy_age65plusPct = '65 metų ir vyresnių gyventojų dalį';
export const factMost_age65plusPct = 'didžiausia 65 metų ir vyresnių žmonių dalis';
export const factDeck_age65plusPct = '65 metų ir vyresnių žmonių dalis tarp visų gyventojų, nuo didžiausios';
export const factTh_age65plusPct = '65+ %';
export const factWhat_age65plusPct = 'Tai 65 metų ir vyresnių žmonių dalis tarp visų gyventojų.';
export const factFig_age65plusPct = (v) => pct(v);
export const factCell_age65plusPct = (v) => fixed(v, 1);

export const factRow_unemploymentPct = 'Nedarbas';
export const factListName_unemploymentPct = 'Šalys pagal nedarbo lygį';
export const factBy_unemploymentPct = 'nedarbo lygį';
export const factMost_unemploymentPct = 'didžiausias nedarbo lygis';
export const factDeck_unemploymentPct = 'Bedarbių dalis darbo jėgoje, nuo didžiausios';
export const factTh_unemploymentPct = 'Bedarbių %';
export const factWhat_unemploymentPct = 'Nedarbas – darbo jėgos dalis, kuri neturi darbo, bet gali dirbti ir jo ieško. Skaičiai – Tarptautinės darbo organizacijos modeliu paremti įverčiai.';
export const factFig_unemploymentPct = (v) => pct(v);
export const factCell_unemploymentPct = (v) => fixed(v, 1);

export const factRow_inflationPct = 'Infliacija';
export const factListName_inflationPct = 'Šalys pagal infliaciją';
export const factBy_inflationPct = 'vartotojų kainų infliaciją';
export const factMost_inflationPct = 'didžiausia infliacija';
export const factDeck_inflationPct = 'Metinis vartotojų kainų pokytis, nuo didžiausio';
export const factTh_inflationPct = 'Per metus %';
export const factWhat_inflationPct = 'Infliacija čia – vartotojų kainų indekso pokytis per metus. Neigiamas skaičius reiškia, kad kainos sumažėjo.';
export const factFig_inflationPct = (v) => `${pct(v)} per metus`;
export const factCell_inflationPct = (v) => fixed(v, 1);

// Turizmo ir geležinkelių skaičiai rodomi tik šalių puslapiuose: reitingo puslapio jie neturi.
export const factRow_tourismArrivals = 'Tarptautinių turistų atvykimai';
export const factFig_tourismArrivals = (v) => int(v);
export const factRow_tourismReceipts = 'Pajamos iš tarptautinio turizmo';
export const factFig_tourismReceipts = (v) => figUsd(v);
export const factUnitNote_tourismReceipts = 'einamaisiais JAV doleriais';
export const factRow_railKm = 'Geležinkelio linijos';
export const factFig_railKm = (v) => `${int(v)}${NB}km`;

export const factRow_agriculturalLandPct = 'Žemės ūkio paskirties žemė';
export const factListName_agriculturalLandPct = 'Šalys pagal žemės ūkio paskirties žemę';
export const factBy_agriculturalLandPct = 'žemės ūkio paskirties žemės dalį sausumos plote';
export const factMost_agriculturalLandPct = 'didžiausia žemės ūkio paskirties žemės dalis';
export const factDeck_agriculturalLandPct = 'Žemės ūkio paskirties žemės dalis sausumos plote, nuo didžiausios';
export const factTh_agriculturalLandPct = '% sausumos';
export const factWhat_agriculturalLandPct = 'Žemės ūkio paskirties žemė – tai ariamoji žemė, daugiamečių pasėlių plotai ir nuolatinės ganyklos.';
export const factFig_agriculturalLandPct = (v) => `${pct(v)} sausumos`;
export const factCell_agriculturalLandPct = (v) => fixed(v, 1);

export const factRow_arableLandPct = 'Ariamoji žemė';
export const factListName_arableLandPct = 'Šalys pagal ariamąją žemę';
export const factBy_arableLandPct = 'ariamosios žemės dalį sausumos plote';
export const factMost_arableLandPct = 'didžiausia ariamosios žemės dalis';
export const factDeck_arableLandPct = 'Ariamosios žemės dalis sausumos plote, nuo didžiausios';
export const factTh_arableLandPct = '% sausumos';
export const factWhat_arableLandPct = 'Ariamoji žemė – vienmečių pasėlių ir laikinų pievų plotai, daržai ir laikinai pūdymuojama žemė.';
export const factFig_arableLandPct = (v) => `${pct(v)} sausumos`;
export const factCell_arableLandPct = (v) => fixed(v, 1);

export const factRow_electricityAccessPct = 'Prieiga prie elektros';
export const factListName_electricityAccessPct = 'Šalys pagal prieigą prie elektros';
export const factBy_electricityAccessPct = 'gyventojų, turinčių prieigą prie elektros, dalį';
export const factMost_electricityAccessPct = 'plačiausia prieiga prie elektros';
export const factDeck_electricityAccessPct = 'Gyventojų, turinčių prieigą prie elektros, dalis, nuo didžiausios';
export const factTh_electricityAccessPct = '% gyventojų';
export const factWhat_electricityAccessPct = 'Tai gyventojų, turinčių prieigą prie elektros, dalis pagal pramonės duomenis, nacionalines apklausas ir tarptautinius šaltinius.';
export const factFig_electricityAccessPct = (v) => `${pct(v)} gyventojų`;
export const factCell_electricityAccessPct = (v) => fixed(v, 1);

export const factRow_electricityUseKwh = 'Elektros suvartojimas';
export const factListName_electricityUseKwh = 'Šalys pagal elektros suvartojimą';
export const factBy_electricityUseKwh = 'elektros suvartojimą vienam gyventojui';
export const factMost_electricityUseKwh = 'didžiausias elektros suvartojimas vienam gyventojui';
export const factDeck_electricityUseKwh = 'Elektros energijos suvartojimas vienam gyventojui kilovatvalandėmis per metus, nuo didžiausio';
export const factTh_electricityUseKwh = 'kWh vienam gyv.';
export const factWhat_electricityUseKwh = 'Elektros energijos suvartojimas – elektrinių pagaminta energija, atėmus perdavimo ir skirstymo nuostolius bei pačių elektrinių suvartotą energiją, padalyta iš gyventojų skaičiaus.';
export const factFig_electricityUseKwh = (v) => `${int(v)}${NB}kWh vienam gyventojui`;
export const factCell_electricityUseKwh = (v) => int(v);

export const factRow_co2PerCapita = 'CO2 išmetimai';
export const factListName_co2PerCapita = 'Šalys pagal CO2 išmetimus vienam gyventojui';
export const factBy_co2PerCapita = 'anglies dioksido išmetimus vienam gyventojui';
export const factMost_co2PerCapita = 'didžiausi CO2 išmetimai vienam gyventojui';
export const factDeck_co2PerCapita = 'Anglies dioksido išmetimai vienam gyventojui tonomis per metus, nuo didžiausių';
export const factTh_co2PerCapita = 'Tonų vienam gyv.';
export const factWhat_co2PerCapita = 'Tai metiniai anglies dioksido išmetimai iš energetikos, pramonės, žemės ūkio ir atliekų, padalyti iš gyventojų skaičiaus. Žemės naudojimas, jo keitimas ir miškininkystė neįskaičiuoti.';
export const factFig_co2PerCapita = (v) => `${fixed(v, 2)}${NB}t vienam gyventojui`;
export const factCell_co2PerCapita = (v) => fixed(v, 2);

export const factRow_renewableEnergyPct = 'Atsinaujinanti energija';
// „Žalioji energija“, nes „atsinaujinančios“ netelpa siaurame sąrašo stulpelyje ir lūžta žodžio viduryje.
export const factListName_renewableEnergyPct = 'Šalys pagal žaliosios energijos dalį';
export const factBy_renewableEnergyPct = 'atsinaujinančios energijos dalį galutiniame energijos suvartojime';
export const factMost_renewableEnergyPct = 'didžiausia atsinaujinančios energijos dalis';
export const factDeck_renewableEnergyPct = 'Atsinaujinančios energijos dalis bendrame galutiniame energijos suvartojime, nuo didžiausios';
export const factTh_renewableEnergyPct = '% energijos';
export const factWhat_renewableEnergyPct = 'Tai atsinaujinančios (žaliosios) energijos dalis bendrame galutiniame energijos suvartojime.';
export const factFig_renewableEnergyPct = (v) => `${pct(v)} suvartojamos energijos`;
export const factCell_renewableEnergyPct = (v) => fixed(v, 1);

export const factRow_mobilePer100 = 'Mobiliojo ryšio abonementai';
export const factListName_mobilePer100 = 'Šalys pagal mobiliojo ryšio abonementus';
export const factBy_mobilePer100 = 'mobiliojo ryšio abonementų skaičių šimtui gyventojų';
export const factMost_mobilePer100 = 'daugiausia mobiliojo ryšio abonementų šimtui gyventojų';
export const factDeck_mobilePer100 = 'Mobiliojo ryšio abonementų skaičius šimtui gyventojų, nuo didžiausio';
export const factTh_mobilePer100 = '100 gyventojų';
export const factWhat_mobilePer100 = 'Skaičiuojami abonementai, o ne žmonės: vienas žmogus gali turėti kelis, todėl skaičius gali viršyti 100.';
export const factFig_mobilePer100 = (v) => `${fixed(v, 1)} abonemento šimtui gyventojų`;
export const factCell_mobilePer100 = (v) => fixed(v, 1);

export const factRow_govCorruption = 'Korupcijos kontrolė';
export const factListName_govCorruption = govList('korupcijos kontrolės');
export const factBy_govCorruption = govBy('korupcijos kontrolės');
export const factMost_govCorruption = govMost('korupcijos kontrolės');
export const factDeck_govCorruption = govDeck('korupcijos kontrolės');
export const factTh_govCorruption = 'Balas';
export const factWhat_govCorruption = 'Korupcijos kontrolė parodo, kaip vertinama, kiek viešoji valdžia naudojama asmeninei naudai – nuo smulkios iki stambios korupcijos – ir kiek valstybę yra užvaldžiusios elitas ir privatūs interesai.';
export const factFig_govCorruption = score;
export const factCell_govCorruption = (v) => fixed(v, 1);

export const factRow_govEffectiveness = 'Vyriausybės veiksmingumas';
export const factListName_govEffectiveness = govList('vyriausybės veiksmingumo');
export const factBy_govEffectiveness = govBy('vyriausybės veiksmingumo');
export const factMost_govEffectiveness = govMost('vyriausybės veiksmingumo');
export const factDeck_govEffectiveness = govDeck('vyriausybės veiksmingumo');
export const factTh_govEffectiveness = 'Balas';
export const factWhat_govEffectiveness = 'Vyriausybės veiksmingumas parodo, kaip vertinama viešųjų paslaugų ir valstybės tarnybos kokybė, politikos rengimas ir įgyvendinimas bei vyriausybės sprendimų patikimumas.';
export const factFig_govEffectiveness = score;
export const factCell_govEffectiveness = (v) => fixed(v, 1);

export const factRow_govStability = 'Politinis stabilumas';
export const factListName_govStability = govList('politinio stabilumo');
export const factBy_govStability = govBy('politinio stabilumo');
export const factMost_govStability = govMost('politinio stabilumo');
export const factDeck_govStability = govDeck('politinio stabilumo');
export const factTh_govStability = 'Balas';
export const factWhat_govStability = 'Politinis stabilumas parodo, kaip vertinama, kiek politinė valdžia apsaugota nuo destabilizavimo ir kokia tikimybė, kad valdžia bus užginčyta ar pakeista smurtu, prievarta ar nekonstituciniais būdais.';
export const factFig_govStability = score;
export const factCell_govStability = (v) => fixed(v, 1);

export const factRow_govRuleOfLaw = 'Teisės viršenybė';
export const factListName_govRuleOfLaw = govList('teisės viršenybės');
export const factBy_govRuleOfLaw = govBy('teisės viršenybės');
export const factMost_govRuleOfLaw = govMost('teisės viršenybės');
export const factDeck_govRuleOfLaw = govDeck('teisės viršenybės');
export const factTh_govRuleOfLaw = 'Balas';
export const factWhat_govRuleOfLaw = 'Teisės viršenybė parodo, kaip vertinama, kiek žmonės gerbia visuomenės taisykles ir jų laikosi, įskaitant sutarčių vykdymą, nuosavybės teises, policiją, teismus ir nusikalstamumo bei smurto tikimybę.';
export const factFig_govRuleOfLaw = score;
export const factCell_govRuleOfLaw = (v) => fixed(v, 1);

export const factRow_govRegulatory = 'Reguliavimo kokybė';
export const factListName_govRegulatory = govList('reguliavimo kokybės');
export const factBy_govRegulatory = govBy('reguliavimo kokybės');
export const factMost_govRegulatory = govMost('reguliavimo kokybės');
export const factDeck_govRegulatory = govDeck('reguliavimo kokybės');
export const factTh_govRegulatory = 'Balas';
export const factWhat_govRegulatory = 'Reguliavimo kokybė parodo, kaip vertinamas vyriausybės gebėjimas rengti ir įgyvendinti politiką bei taisykles, skatinančias privataus sektoriaus plėtrą.';
export const factFig_govRegulatory = score;
export const factCell_govRegulatory = (v) => fixed(v, 1);

export const factRow_govVoice = 'Pilietinė raiška ir atskaitomybė';
export const factListName_govVoice = govList('pilietinės raiškos ir atskaitomybės');
export const factBy_govVoice = govBy('pilietinės raiškos ir atskaitomybės');
export const factMost_govVoice = govMost('pilietinės raiškos ir atskaitomybės');
export const factDeck_govVoice = govDeck('pilietinės raiškos ir atskaitomybės');
export const factTh_govVoice = 'Balas';
export const factWhat_govVoice = 'Pilietinė raiška ir atskaitomybė parodo, kaip vertinama, kiek piliečiai gali dalyvauti renkant savo vyriausybę, įskaitant rinkimų sąžiningumą, ir kaip jie gali reikalauti iš jos atskaitomybės per prieigą prie informacijos, priežiūros institucijas ir žiniasklaidą.';
export const factFig_govVoice = score;
export const factCell_govVoice = (v) => fixed(v, 1);

const metres = (v) => (v >= 100 ? int(v) : fixed(v, 1));
export const factRow_highestPoint = 'Aukščiausias taškas';
export const factListName_highestPoint = 'Šalys pagal aukščiausią tašką';
export const factBy_highestPoint = 'aukščiausio taško aukštį';
export const factMost_highestPoint = 'aukščiausias taškas';
export const factDeck_highestPoint = 'Kiekvienos šalies aukščiausias taškas metrais virš jūros lygio, nuo aukščiausio';
export const factTh_highestPoint = 'Metrai';
export const factWhat_highestPoint = 'Aukštis nurodytas metrais virš jūros lygio.';
export const factFig_highestPoint = (v) => `${metres(v)}${NB}m`;
export const factCell_highestPoint = (v) => metres(v);

export const factRow_drivingSide = 'Eismo pusė';
export const factListName_drivingSide = 'Šalys, kuriose eismas kairiąja puse';
export const drivingSide_left = 'Kairė';
export const drivingSide_right = 'Dešinė';

export const factRow_urbanPct = 'Miestų gyventojai';
export const factListName_urbanPct = 'Šalys pagal miestų gyventojų dalį';
export const factBy_urbanPct = 'miestų gyventojų dalį';
export const factMost_urbanPct = 'didžiausia miestų gyventojų dalis';
export const factDeck_urbanPct = 'Miestuose gyvenančių žmonių dalis tarp visų gyventojų, nuo didžiausios';
export const factTh_urbanPct = 'Miestuose %';
export const factWhat_urbanPct = 'Miestų gyventojai – žmonės, gyvenantys vietovėse, kurias nacionalinė statistikos tarnyba priskiria miestams, kaip visų gyventojų dalis.';
export const factFig_urbanPct = (v) => pct(v);
export const factCell_urbanPct = (v) => fixed(v, 1);

export const factRow_popGrowthPct = 'Gyventojų skaičiaus pokytis';
export const factListName_popGrowthPct = 'Šalys pagal gyventojų skaičiaus augimą';
export const factBy_popGrowthPct = 'metinį gyventojų skaičiaus pokytį';
export const factMost_popGrowthPct = 'sparčiausias gyventojų skaičiaus augimas';
export const factDeck_popGrowthPct = 'Metinis gyventojų skaičiaus pokytis, nuo sparčiausio augimo';
export const factTh_popGrowthPct = 'Per metus %';
export const factWhat_popGrowthPct = 'Tai gyventojų skaičiaus metų viduryje pokytis per metus. Neigiamas skaičius reiškia, kad gyventojų mažėja.';
export const factFig_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${pct(v, 2)} per metus`;
export const factCell_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${fixed(v, 2)}`;

export const factRow_fertility = 'Suminis gimstamumo rodiklis';
export const factListName_fertility = 'Šalys pagal suminį gimstamumo rodiklį';
export const factBy_fertility = 'suminį gimstamumo rodiklį';
export const factMost_fertility = 'didžiausias suminis gimstamumo rodiklis';
export const factDeck_fertility = 'Vaikų skaičius vienai moteriai, nuo didžiausio';
export const factTh_fertility = 'Vaikų vienai moteriai';
export const factWhat_fertility = 'Suminis gimstamumo rodiklis – vaikų skaičius, kurį pagimdytų moteris, jei per visą vaisingą amžių gimdytų pagal tų metų gimstamumo rodiklius.';
export const factFig_fertility = (v) => `${fixed(v, 2)} vaiko vienai moteriai`;
export const factCell_fertility = (v) => fixed(v, 2);

export const factRow_forestPct = 'Miškų plotas';
export const factListName_forestPct = 'Šalys pagal miškų plotą';
export const factBy_forestPct = 'miškų dalį sausumos plote';
export const factMost_forestPct = 'didžiausia miškų dalis';
export const factDeck_forestPct = 'Miškų dalis sausumos plote, nuo didžiausios';
export const factTh_forestPct = '% sausumos';
export const factWhat_forestPct = 'Miškų plotas – žemė, apaugusi natūraliais ar pasodintais bent 5 metrų aukščio medžiais, nesvarbu, ar miškai naudojami ūkiškai.';
export const factFig_forestPct = (v) => `${pct(v)} sausumos`;
export const factCell_forestPct = (v) => fixed(v, 1);

export const factRow_internetPct = 'Interneto vartotojai';
export const factListName_internetPct = 'Šalys pagal interneto naudojimą';
export const factBy_internetPct = 'internetu besinaudojančių žmonių dalį';
export const factMost_internetPct = 'didžiausia internetu besinaudojančių žmonių dalis';
export const factDeck_internetPct = 'Internetu besinaudojančių žmonių dalis tarp gyventojų, nuo didžiausios';
export const factTh_internetPct = '% gyventojų';
export const factWhat_internetPct = 'Tai žmonių, per pastaruosius tris mėnesius bet kuriuo įrenginiu naudojusiųsi internetu, dalis.';
export const factFig_internetPct = (v) => `${pct(v)} gyventojų`;
export const factCell_internetPct = (v) => fixed(v, 1);

// ---------- Šalies puslapis: faktai ir skaičiai ----------

export const factsHeading = 'Faktai ir skaičiai';
export const factsSub = 'naujausia kiekvieno rodiklio reikšmė su metais';
export const factsColRank = 'Vieta pasaulyje';
export const factsCaption = 'Vietos skaičiuojamos nuo didžiausios reikšmės (1 vieta) tarp šalių, apie kurias yra duomenų; vienodos reikšmės dalijasi vieta, o vieta atveria visą sąrašą. Po kiekviena vieta – šalys, esančios sąraše tiesiai virš jos ir po ja.';
export const factsGroupEmpty = 'Šaltinyje šios šalies skaičių nėra.';
export const factsDated = ({ year, source, unitNote }) => `${year} m., ${source}${unitNote ? `, ${unitNote}` : ''}`;
export const factsUndated = ({ source }) => `${source}, metai nenurodyti`;
export const factsStale = ({ minYear }) => `; senesnis nei ${minYear} m., be vietos`;
export const factsNotRanked_tourismArrivals = 'be vietos: naujausi šalių metai per daug skiriasi';
export const factsNotRanked_tourismReceipts = 'be vietos: naujausi šalių metai per daug skiriasi';
export const factsNotRanked_railKm = 'be vietos: dabartinį skaičių turi mažiau nei pusė šalių';
export const factsGovernanceNote = 'Valdymo balai – Pasaulio banko įverčiai nuo 0 iki 100; didesnis balas reiškia geresnį valdymą. Kiekvienas turi paklaidą, todėl nedideli šalių skirtumai mažai ką reiškia.';
// „po Kubos“ (kilmininkas), „prieš Čilę“ (galininkas).
export const factsBetween = ({ above, below }) => (above && below ? `po ${G(above, 'a')}, prieš ${A(below, 'a')}` : above ? `po ${G(above, 'a')}; paskutinė sąraše` : below ? `pirma sąraše; prieš ${A(below, 'a')}` : '');
export const factsPeak = ({ name, fig }) => `${name}, ${fig}`;
export const factsLeftOf = ({ n }) => `viena iš ${int(n)} šalių, kuriose važiuojama kaire`;
export const factsOrgsHeading = 'Tarptautinės organizacijos';
export const factsOrgsLead = ({ c, k, total }) => (k ? `${N(c, 'html', true)} priklauso ${k} iš ${total} šiame atlase stebimų organizacijų.` : `${N(c, 'html', true)} nepriklauso nė vienai iš ${total} šiame atlase stebimų organizacijų.`);
// Data baigiasi „d.“, o kūrėjas po šios eilutės deda tašką: data – skliaustuose.
export const factsOrgsSource = ({ date }) => `Wikidata (gauta ${F.date(date)})`;
export const factsSourceWb = ({ years, date, updated, link, licence }) => `Skiltyje „Faktai ir skaičiai“ pateikiami gyventojų, ekonomikos, žemės, energetikos ir ryšių skaičiai: ${link}, naujausia kiekvieno rodiklio reikšmė${years ? ` (${years})` : ''} ${licence}; gauta ${F.date(date)}${updated ? `, Pasaulio banko duomenys atnaujinti ${F.date(updated)}` : ''}.`;
export const factsSourceWgi = ({ year, date, link, licence }) => `Valdymo balai: ${link}${year ? ` (${year})` : ''} ${licence}; gauta ${F.date(date)}.`;
export function factsSourceWikidata({ date, link, licence, peak, side, orgs }) {
  const parts = [peak ? 'aukščiausias taškas' : null, side ? 'eismo pusė' : null, orgs ? 'narystė tarptautinėse organizacijose' : null].filter(Boolean);
  const t = and(parts);
  return `${t ? cap(t) : ''}: ${link} ${licence}; gauta ${F.date(date)}. Wikidata šiems teiginiams metų nenurodo.`;
}

// ---------- Sąrašai: kas bendra visiems sąrašų puslapiams ----------

// Šalių sąrašas vardininku kaip nuorodos; pirmoji – didžiąja raide, kai pradeda sakinį.
const namesN = (items, start = false) => and(items.map((c, i) => N(c, 'a', start && i === 0)));
// „2021–2025“ -> „nuo 2021 iki 2025 m.“; vieneri metai – „2025 m.“
const yearsSpan = (years) => { const [a, b] = String(years).split('–'); return b ? `nuo ${a} iki ${b} m.` : `${a} m.`; };
// Kiek sąrašo šalių kiekviename regione: „16 Afrikoje, 14 Europoje ir 3 Okeanijoje“.
const inRegions = (byRegion) => and(byRegion.map(({ place, n }) => `${n} ${reg(place, 'loc')}`));
// Tas pats be vietininko: „Afrika 16, Europa 14“, aprašams ir langeliams.
const regionCounts = (byRegion) => byRegion.map(({ place, n }) => `${place.regionName} ${n}`).join(', ');
const ranked = (n) => by(n, 'surikiuota', 'surikiuotos', 'surikiuotų');

export const allCountries = ({ n }) => (n === 2 ? 'Abi šalys' : `Visos ${int(n)} ${noun(n, 'šalis')}`);
export const listsMore = 'Daugiau sąrašų';
export const sheets = ({ n }) => cnt(n, 'lapas');
export const listsCompareTwo = 'Palygink dvi kaimynes';
export const summaryLabel = 'Santrauka';
export const listHeadRanked = ({ n }) => `Sąrašas · ${int(n)} ${by(n, 'šalis surikiuota', 'šalys surikiuotos', 'šalių surikiuota')}`;
export const listHeadOf = ({ n, total }) => `Sąrašas · ${n} iš ${total} šalių`;
export const listFigRanked = ({ n }) => `${int(n)} ${by(n, 'surikiuota', 'surikiuotos', 'surikiuota')}`;
export const listFigListed = ({ n }) => `${int(n)} ${by(n, 'nurodyta', 'nurodytos', 'nurodyta')}`;
export const ofTotalHtml = ({ n, total }) => `${n} <small>iš ${total}</small>`;
export const rankCaption = 'Vietos skaičiuojamos nuo didžiausios reikšmės (1) tarp šalių, apie kurias yra duomenų; vienodos reikšmės dalijasi vieta.';
export const listStaleCell = ({ minYear }) => `senesnis nei ${minYear} m., be vietos`;
export const listStale = ({ items, minYear }) => `${items.length === 1 ? 'Skaičius' : 'Skaičiai'} apie ${and(items.map(({ c, year }) => `${A(c, 'a')} (${year})`))} ${items.length === 1 ? 'senesnis' : 'senesni'} nei ${minYear} m.: ${items.length === 1 ? 'jis rodomas' : 'jie rodomi'} po reitingu, bet vietos neturi.`;
export const listNoFigure = ({ measure, countries }) => `Pasaulio bankas neskelbia ${list(G, countries, 'a')} ${measure === 'gdp' ? 'BVP' : 'BVP vienam gyventojui'} skaičiaus.`;
export const retrieved = ({ date }) => `Gauta ${F.date(date)}.`;
export const sourceLine = ({ what, link, licence }) => `${what}: ${link} ${licence}.`;
// Šaltinių, duomenų eilučių ir licencijų pavadinimai lietuviškai. Duomenų bazių vardai lieka kabutėse, kad
// pavadinimas tiktų bet kuriame sakinio linksnyje.
const GOV_SCORE = 'valdymo balas (0–100)';
const SOURCES = {
  'World Bank World Development Indicators': 'Pasaulio banko „World Development Indicators“',
  'World Bank World Development Indicators, API v2': 'Pasaulio banko „World Development Indicators“, API v2',
  'World Bank Worldwide Governance Indicators': 'Pasaulio banko „Worldwide Governance Indicators“',
  'World Bank': 'Pasaulio bankas',
  'public domain': 'viešoji sritis',
  'world-countries contributors': 'world-countries bendraautoriai',
  'Population, total': 'Gyventojų skaičius, iš viso',
  'GDP (current US$)': 'BVP (einamaisiais JAV doleriais)',
  'GDP per capita (current US$)': 'BVP vienam gyventojui (einamaisiais JAV doleriais)',
  'Life expectancy at birth, total (years)': 'Tikėtina gyvenimo trukmė gimstant, iš viso (metais)',
  'Urban population (% of total population)': 'Miestų gyventojai (% visų gyventojų)',
  'Population growth (annual %)': 'Gyventojų skaičiaus pokytis (% per metus)',
  'Fertility rate, total (births per woman)': 'Suminis gimstamumo rodiklis (vaikų vienai moteriai)',
  'Forest area (% of land area)': 'Miškų plotas (% sausumos ploto)',
  'Individuals using the Internet (% of population)': 'Internetu besinaudojantys asmenys (% gyventojų)',
  'Life expectancy at birth, male (years)': 'Tikėtina vyrų gyvenimo trukmė gimstant (metais)',
  'Life expectancy at birth, female (years)': 'Tikėtina moterų gyvenimo trukmė gimstant (metais)',
  'Birth rate, crude (per 1,000 people)': 'Bendrasis gimstamumo rodiklis (1 000 gyventojų)',
  'Death rate, crude (per 1,000 people)': 'Bendrasis mirtingumo rodiklis (1 000 gyventojų)',
  'Population, female (% of total population)': 'Moterys (% visų gyventojų)',
  'Population ages 0-14 (% of total population)': '0–14 metų gyventojai (% visų gyventojų)',
  'Population ages 65 and above (% of total population)': '65 metų ir vyresni gyventojai (% visų gyventojų)',
  'Unemployment, total (% of total labor force) (modeled ILO estimate)': 'Nedarbas, iš viso (% darbo jėgos, TDO modelio įvertis)',
  'Inflation, consumer prices (annual %)': 'Infliacija, vartotojų kainos (% per metus)',
  'International tourism, number of arrivals': 'Tarptautinis turizmas, atvykimų skaičius',
  'International tourism, receipts (current US$)': 'Tarptautinis turizmas, pajamos (einamaisiais JAV doleriais)',
  'Agricultural land (% of land area)': 'Žemės ūkio paskirties žemė (% sausumos ploto)',
  'Arable land (% of land area)': 'Ariamoji žemė (% sausumos ploto)',
  'Access to electricity (% of population)': 'Prieiga prie elektros (% gyventojų)',
  'Electric power consumption (kWh per capita)': 'Elektros energijos suvartojimas (kWh vienam gyventojui)',
  'Carbon dioxide (CO2) emissions excluding LULUCF per capita (t CO2e/capita)': 'Anglies dioksido (CO2) išmetimai be LULUCF vienam gyventojui (t CO2e vienam gyventojui)',
  'Renewable energy consumption (% of total final energy consumption)': 'Atsinaujinančios energijos suvartojimas (% galutinio energijos suvartojimo)',
  'Mobile cellular subscriptions (per 100 people)': 'Mobiliojo ryšio abonementai (100 gyventojų)',
  'Rail lines (total route-km)': 'Geležinkelio linijos (iš viso maršruto km)',
  'Control of Corruption - Governance score (0-100)': `Korupcijos kontrolė: ${GOV_SCORE}`,
  'Government Effectiveness - Governance score (0-100)': `Vyriausybės veiksmingumas: ${GOV_SCORE}`,
  'Political Stability - Governance score (0-100)': `Politinis stabilumas: ${GOV_SCORE}`,
  'Rule of Law - Governance score (0-100)': `Teisės viršenybė: ${GOV_SCORE}`,
  'Regulatory Quality - Governance score (0-100)': `Reguliavimo kokybė: ${GOV_SCORE}`,
  'Voice and Accountability - Governance score (0-100)': `Pilietinė raiška ir atskaitomybė: ${GOV_SCORE}`,
};
export const sourceName = ({ name }) => SOURCES[name] ?? name;
export const sourceFlags = ({ link, licence }) => `Vėliavos: ${link} ${licence}.`;
export const listSrcWb = ({ indicators, link, licence }) => `${and(indicators)}: ${link}, naujausia kiekvienos šalies reikšmė ${licence}.`;
export const wbIndicator_population = 'Gyventojų skaičius, iš viso';
export const wbIndicator_gdp = 'BVP (einamaisiais JAV doleriais)';
export const wbIndicator_gdpPerCapita = 'BVP vienam gyventojui (einamaisiais JAV doleriais)';
export const wbIndicator_lifeExpectancy = 'Tikėtina gyvenimo trukmė gimstant, iš viso (metais)';
export const datasetWdi = ({ label, code }) => `World Development Indicators: ${label} (${code})`;
export const datasetWcPublisher = 'world-countries bendraautoriai';
export const listComputed_counts = 'Vietas, medianą ir aukščiau pateiktus skaičius World Survey apskaičiuoja iš šių duomenų.';
export const listComputed_shares = 'Vietas, medianą ir aukščiau pateiktas dalis World Survey apskaičiuoja iš šių duomenų.';
export const listComputed_density = 'Tankį, vietas ir medianą World Survey apskaičiuoja iš šių duomenų.';
export const listComputed_borders = 'Skaičius, vietas ir medianą World Survey apskaičiuoja iš sienų sąrašų.';
export const listComputed_squares = 'Vietas, sumas ir kvadratų kraštines World Survey apskaičiuoja iš šių duomenų.';
export const listComputed_neighbours = 'Skaičius ir pastabas apie kaimynes World Survey apskaičiuoja iš šių sąrašų.';
export const listComputed_densities = 'Skaičius ir tankius World Survey apskaičiuoja iš šių duomenų.';
export const listComputed_distances = 'Atstumai tarp sostinių – World Survey apskaičiuoti didžiojo apskritimo (ortodromijos) atstumai.';
export const cellLargest = 'Didžiausia';
export const cellSmallest = 'Mažiausia';
export const cellFewestPeople = 'Mažiausiai gyventojų';
export const cellSmallestEconomy = 'Mažiausia ekonomika';
export const cellMedian = 'Mediana';
export const cellHighest = 'Didžiausia reikšmė';
export const cellLowest = 'Mažiausia reikšmė';
export const cellMostPeople = 'Daugiausia gyventojų';
export const cellOver100Million = `Daugiau nei 100${NB}mln.`;
export const cellOver1MillionKm2 = `Daugiau nei 1${NB}mln. km²`;
export const cellOverTrillion = `Daugiau nei 1${NB}trln. USD`;
export const cellOver50000 = `Daugiau nei ${int(50000)}${NB}USD`;
export const cellDensest = 'Tankiausiai apgyvendinta';
export const cellThinnest = 'Rečiausiai apgyvendinta';
export const cellOver1000PerKm2 = `Daugiau nei ${int(1000)}${NB}žm./km²`;
export const cell80Years = '80 metų ir daugiau';
export const cellMost = 'Daugiausia';
export const cellNoNeighbour = 'Be kaimynių sausumoje';
export const cellExactlyOne = 'Lygiai viena';
export const cellSecond = 'Antra';
export const cellAllTogether = ({ n }) => `Visos ${int(n)} kartu`;
export const cellIslandCountries = 'Salų valstybės';
export const cellLandlocked = 'Be priėjimo prie jūros';
export const cellCapitals = 'Sostinės';
export const cellNorthernmost = 'Šiauriausia';
export const cellSouthernmost = 'Piečiausia';
export const cellSouthOfEquator = 'Į pietus nuo pusiaujo';
export const unitYears = 'metų';
export const unitPerKm2 = 'žm./km²';
export const unitFlags = 'vėliavos';
export const colCapital = 'Sostinė';
export const colSubregion = 'Subregionas';
export const colLandNeighbours = 'Kaimynės sausumoje';
export const colNeighbours = 'Kaimynės';
export const colYears = 'Metai';
export const colPeoplePerKm2 = 'Žm./km²';
export const colPerKm2 = '1 km²';
export const colSquare = 'Kvadratas';
export const colSquareSub = 'kraštinė, tas pats plotas';
export const colCoordinates = 'Koordinatės';
export const colCoordinatesSub = 'rikiuojama iš šiaurės į pietus';
export const colPopulationYear = 'gyventojų skaičiaus metai';
export const colGdpSub = 'mln. USD, Pasaulio bankas';
export const colGdpPerCapitaSub = 'USD, Pasaulio bankas';
export const ctaFindCountry = 'Rask šalį';
export const ctaFindOnGlobe = 'Rask šalį gaublyje';
export const ctaLearnCountries = 'Išmok šalis';
export const ctaHigherLower = 'Žaisk „Daugiau ar mažiau“';
export const ctaHigherLower_population = 'Žaisk „Daugiau ar mažiau“: gyventojai';
export const ctaHigherLower_area = 'Žaisk „Daugiau ar mažiau“: plotas';
export const ctaHigherLower_economy = 'Žaisk „Daugiau ar mažiau“: ekonomika';
export const ctaHigherLower_density = 'Žaisk „Daugiau ar mažiau“: tankis';
export const ctaHigherLower_lifeExpectancy = 'Žaisk „Daugiau ar mažiau“: gyvenimo trukmė';
export const ctaHigherLower_neighbours = 'Žaisk „Daugiau ar mažiau“: kaimynės';
export const ctaHigherLowerNeighboursShort = '„Daugiau ar mažiau“: kaimynės';
export const ctaList_density = 'Gyventojų tankio sąrašas';
export const ctaList_smallest = '30 mažiausių šalių';
export const ctaList_gdpPerCapita = 'BVP vienam gyventojui sąrašas';
export const ctaList_gdp = 'BVP sąrašas';
export const ctaList_lifeExpectancy = 'Gyvenimo trukmės sąrašas';
export const ctaList_population = 'Gyventojų skaičiaus sąrašas';
export const ctaList_area = 'Ploto sąrašas';
export const ctaList_allArea = 'Visos šalys pagal plotą';
export const ctaList_island = 'Salų valstybės';
export const ctaList_landlocked = 'Šalys be priėjimo prie jūros';
export const ctaOceaniaQuiz = 'Okeanijos žemėlapio viktorina';
export const ctaCapitalPin = 'Žaisk „Sostinės smeigtuką“: įsmeik smeigtuką į kiekvieną sostinę';
export const ctaFlagQuiz = 'Žaisk vėliavų viktoriną';
export const ctaLookalikes = 'Panašios vėliavos';
export const ctaFlagGames = 'Visi vėliavų žaidimai';

// Ką spausdina sąrašų puslapių skriptas (assets/reference.js), pridėdamas lentelei rikiavimą ir filtrus.
export const toolsAll = 'Visi';
export const toolsRegion = 'Filtruoti pagal regioną';
export const toolsName = 'Filtruoti pagal pavadinimą';
export const toolsCountry = 'Filtruoti pagal šalį';
export const toolsCapital = 'Filtruoti pagal šalį ar sostinę';
export const toolsShown = ({ shown, total }) => `Rodoma ${shown} iš ${total}`;

// ---------- Dvylika ranka rašytų sąrašų ----------

// gyventojai
export const listName_population = 'Šalys pagal gyventojų skaičių';
export const listTitle_population = ({ total }) => `Šalys pagal gyventojų skaičių: visos ${int(total)} · World Survey`;
export const listDesc_population = ({ total, years, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [`Visos ${int(total)} ${noun(total, 'šalis')}, ${ranked(total)} pagal gyventojų skaičių (Pasaulio bankas, ${years}). Pirmauja ${N(top)} (${figPeople(topValue)}), antra – ${N(second)} (${figPeople(secondValue)}); mediana – ${figPeople(median)}.`]);
export const listDeck_population = 'Visos šalys pagal gyventojų skaičių, su kiekvieno skaičiaus metais, nuo didžiausio';
export const listP1_population = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${N(top, 'a', true)} turi daugiausia gyventojų iš ${n} šalių, apie kurias Pasaulio bankas turi duomenų: ${topYear} m. – ${figPeople(topValue)}, ${figPeople(topValue - secondValue)} daugiau nei ${N(second, 'a')} (${figPeople(secondValue)}, ${secondYear} m.).`;
export const listP2_population = ({ years, over100, under1, median, bottom, bottomValue, bottomYear }) => `Pagal tuos pačius ${years} m. Pasaulio banko duomenis ${cnt(over100, 'šalis')} turi daugiau nei 100${NB}mln. gyventojų, o ${under1} – mažiau nei 1${NB}mln. Mediana – ${figPeople(median)}: pusė šalių turi daugiau gyventojų, pusė – mažiau. Mažiausiai gyventojų sąraše turi ${N(bottom, 'a')}: ${int(bottomValue)} (${bottomYear} m.).`;
export const listP3_population = ({ missing }) => `${namesN(missing, true)} – sąrašo gale, be vietos: Pasaulio bankas ${missing.length === 1 ? 'šios šalies' : 'šių šalių'} gyventojų skaičiaus neskelbia.`;
export const listOrder_population = 'nuo daugiausia gyventojų';
export const listCaption_population = ({ licence }) => `${rankCaption} Gyventojai: Pasaulio bankas, naujausia kiekvienos šalies reikšmė (metai – prie kiekvieno skaičiaus), ${licence}.`;
export const listDataset_population = ({ n, years }) => `${int(n)} ${noun(n, 'šalis', 'gen')} gyventojų skaičius – naujausia Pasaulio banko reikšmė kiekvienai šaliai (${years}), nuo didžiausio iki mažiausio.`;
export const listBlurb_population = ({ top, bottom, topValue, bottomValue, topYear }) => `Pirma – ${N(top)} (${figPeople(topValue)}, ${topYear} m.), paskutinė – ${N(bottom)} (${int(bottomValue)}).`;

// plotas
export const listName_area = 'Šalys pagal plotą';
export const listTitle_area = () => 'Šalys pagal plotą: visų šalių reitingas · World Survey';
export const listDesc_area = ({ n, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [`Visos ${int(n)} ${noun(n, 'šalis')}, ${ranked(n)} pagal bendrą plotą. Didžiausia – ${N(top)} (${figArea(topValue)}), antra – ${N(second)} (${figArea(secondValue)}); mediana – ${figArea(median)}.`]);
export const listDeck_area = 'Visos šalys pagal bendrą plotą kvadratiniais kilometrais, nuo didžiausios';
export const listP1_area = ({ top, second, topValue, secondValue, ratio, source }) => `${N(top, 'a', true)} – didžiausia šalis pagal plotą: ${figArea(topValue)}, ${ratio >= 1.995 ? `${figTimes(ratio)} daugiau nei` : `${figMore(ratio)} daugiau nei`} ${N(second, 'a')} (${figArea(secondValue)}). Plotai – bendri, kaip juos nurodo ${source}; metų šaltinis nenurodo.`;
export const listP2_area = ({ n, big, share, median, bottom, bottomValue }) => `${cnt(big, 'šalis')} užima daugiau nei po 1${NB}mln. km², o kartu jos apima ${pct(Math.round(share), 0)} visų ${n} šalių bendro ploto. Medianinės šalies plotas – ${figArea(median)}; mažiausia – ${N(bottom, 'a')} (${figArea(bottomValue)}).`;
export const listOrder_area = 'nuo didžiausio ploto';
export const listCaption_area = ({ sourceName, licence }) => `${rankCaption} Plotas: bendras plotas pagal ${sourceName}, ${licence}; metų šaltinis nenurodo.`;
export const listDataset_area = ({ n }) => `${int(n)} ${noun(n, 'šalis', 'gen')} bendras plotas kvadratiniais kilometrais, nuo didžiausio iki mažiausio, pagal duomenų rinkinį world-countries.`;
export const listVariable_area = 'Bendras plotas (km²)';
export const listBlurb_area = ({ top, bottom, topValue, bottomValue }) => `Pirma – ${N(top)} (${figArea(topValue)}), paskutinė – ${N(bottom)} (${figArea(bottomValue)}).`;
export const listWcWhat_area = 'Plotas';
export const listWcWhat_neighbours = 'Sausumos sienos';
export const listWcWhat_smallest = 'Plotas, priėjimas prie jūros ir sausumos sienos';
export const listWcWhat_landlocked = 'Priėjimas prie jūros, sausumos sienos ir plotas';
export const listWcWhat_island = 'Sausumos sienos, subregionas ir plotas';
export const listWcWhat_capitals = 'Sostinių pavadinimai';
export const listWcWhat_flags = 'Šalių pavadinimai ir regionai';
export const listWcWhat_index = 'Plotas, sausumos sienos, priėjimas prie jūros, sostinės, pavadinimai ir regionai';

// BVP
export const listName_gdp = 'Šalys pagal BVP';
export const listTitle_gdp = ({ n }) => `Šalys pagal BVP: ${int(n)} ${noun(n, 'šalis', 'gen')} reitingas · World Survey`;
export const listDesc_gdp = ({ n, top, second, topValue, secondValue, topYear, tier }) => tierOf(tier, [`${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal BVP einamaisiais JAV doleriais (Pasaulio bankas). Pirmauja ${N(top)} – ${figUsd(topValue)} (${topYear} m.), toliau ${N(second)} – ${figUsd(secondValue)}.`,
  `${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal BVP einamaisiais JAV doleriais (Pasaulio bankas). Pirmauja ${N(top)} – ${figUsd(topValue)} (${topYear} m.).`,
  `${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal BVP einamaisiais JAV doleriais, Pasaulio banko duomenimis.`]);
export const listDeck_gdp = 'Visų šalių bendrasis vidaus produktas einamaisiais JAV doleriais, nuo didžiausio';
export const listP1_gdp = ({ n, top, second, topValue, secondValue, topYear, secondYear, ratio }) => `${N(top, 'a', true)} – didžiausia ekonomika iš ${n} čia surikiuotų: ${topYear} m. BVP siekė ${figUsd(topValue)} (Pasaulio bankas, einamaisiais JAV doleriais), ${ratio >= 1.995 ? `${figTimes(ratio)} daugiau nei` : `${figMore(ratio)} daugiau nei`} ${G(second, 'a')} (${figUsd(secondValue)}, ${secondYear} m.).`;
export const listP2_gdp = ({ trillion, median, bottom, bottomValue, bottomYear, years }) => `${cnt(trillion, 'šalis')} turi didesnį nei 1${NB}trln. USD BVP, o mediana – ${figUsd(median)}. Mažiausia ekonomika sąraše – ${N(bottom, 'a')}: ${figUsd(bottomValue)} (${bottomYear} m.). ${String(years).includes('–') ? `Kiekvienas skaičius – naujausias, kurį skelbia Pasaulio bankas, todėl metai skiriasi: ${yearsSpan(years)}` : `Kiekvienas skaičius – naujausias, kurį skelbia Pasaulio bankas, ir visi jie – ${years} m.`}`;
export const listOrder_gdp = 'nuo didžiausios ekonomikos';
export const listCaption_gdp = ({ licence, minYear }) => `${rankCaption} BVP: Pasaulio bankas, einamaisiais JAV doleriais, milijonais, naujausia kiekvienos šalies reikšmė (metai – prie kiekvieno skaičiaus), ${licence}. Skaičiai, senesni nei ${minYear} m., rodomi, bet vietos neturi.`;
export const listDataset_gdp = ({ n, years }) => `${int(n)} ${noun(n, 'šalis', 'gen')} bendrasis vidaus produktas einamaisiais JAV doleriais – naujausia Pasaulio banko reikšmė kiekvienai šaliai (${years}), nuo didžiausio iki mažiausio.`;
export const listBlurb_gdp = ({ top, bottom, topValue, bottomValue, topYear }) => `Pirma – ${N(top)} (${figUsd(topValue)}, ${topYear} m.), paskutinė – ${N(bottom)} (${figUsd(bottomValue)}).`;

// BVP vienam gyventojui
export const listName_gdpPerCapita = 'Šalys pagal BVP vienam gyventojui';
export const listTitle_gdpPerCapita = () => 'Šalys pagal BVP vienam gyventojui · World Survey';
export const listDesc_gdpPerCapita = ({ n, top, topValue, topYear, median, tier }) => tierOf(tier, [`${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal BVP vienam gyventojui einamaisiais JAV doleriais (Pasaulio bankas). Didžiausias – ${L(top)}: ${figUsd(topValue)} (${topYear} m.); mediana – ${figUsd(median)}.`]);
export const listDeck_gdpPerCapita = 'Bendrasis vidaus produktas vienam gyventojui einamaisiais JAV doleriais, nuo didžiausio';
export const listP1_gdpPerCapita = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `Didžiausias BVP vienam gyventojui iš ${n} čia surikiuotų šalių – ${L(top, 'a')}: ${figUsd(topValue)} ${topYear} m. (Pasaulio bankas, einamaisiais JAV doleriais); antroje vietoje – ${N(second, 'a')} su ${figUsd(secondValue)} (${secondYear} m.).`;
export const listP2_gdpPerCapita = ({ rich, poor, median, bottom, topValue, bottomValue, bottomYear, years }) => `Daugiau nei ${int(50000)}${NB}USD vienam gyventojui turi ${cnt(rich, 'šalis')}, mažiau nei ${int(1000)}${NB}USD – ${poor}; mediana – ${figUsd(median)}. Kitame sąrašo gale – ${N(bottom, 'a')} su ${figUsd(bottomValue)} (${bottomYear} m.): didžiausias skaičius už jį ${figTimes(topValue / bottomValue)} didesnis. ${String(years).includes('–') ? `Metai skiriasi, ${yearsSpan(years)}: tai naujausi Pasaulio banko kiekvienai šaliai paskelbti skaičiai.` : `Visi skaičiai – ${years} m., naujausi, kuriuos skelbia Pasaulio bankas.`}`;
export const listOrder_gdpPerCapita = 'nuo didžiausio BVP vienam gyventojui';
export const listCaption_gdpPerCapita = ({ licence, minYear }) => `${rankCaption} BVP vienam gyventojui: Pasaulio bankas, einamaisiais JAV doleriais, naujausia kiekvienos šalies reikšmė (metai – prie kiekvieno skaičiaus), ${licence}. Vietos skaičiuojamos pagal neapvalintas reikšmes, todėl dvi šalys gali rodyti tą patį suapvalintą skaičių. Skaičiai, senesni nei ${minYear} m., rodomi, bet vietos neturi.`;
export const listDataset_gdpPerCapita = ({ n, years }) => `${int(n)} ${noun(n, 'šalis', 'gen')} BVP vienam gyventojui einamaisiais JAV doleriais – naujausia Pasaulio banko reikšmė kiekvienai šaliai (${years}), nuo didžiausio iki mažiausio.`;
export const listBlurb_gdpPerCapita = ({ top, bottom, topValue, bottomValue, topYear }) => `Pirma – ${N(top)} (${figUsd(topValue)}, ${topYear} m.), paskutinė – ${N(bottom)} (${figUsd(bottomValue)}).`;

// gyventojų tankis
const dens = (d) => (d >= 100 ? int(d) : fixed(d, 1));
export const listName_density = 'Šalys pagal gyventojų tankį';
export const listTitle_density = () => 'Šalys pagal gyventojų tankį · World Survey';
export const listDesc_density = ({ n, top, bottom, topValue, bottomValue, topYear, median, tier }) => tierOf(tier, [`${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal gyventojų skaičių kvadratiniame kilometre. Tankiausiai apgyvendinta – ${N(top)}: ${dens(topValue)} (${topYear} m. gyventojai); paskutinė – ${N(bottom)}: ${dens(bottomValue)}. Mediana – ${dens(median)}.`,
  `${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal gyventojų tankį. Tankiausiai apgyvendinta – ${N(top)} (${dens(topValue)}${NB}žm./km²), rečiausiai – ${N(bottom)} (${dens(bottomValue)}).`,
  `${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal gyventojų skaičių kvadratiniame kilometre, Pasaulio banko ir world-countries duomenimis.`]);
export const listDeck_density = 'Gyventojų skaičius kvadratiniame kilometre: Pasaulio banko gyventojų skaičius, padalytas iš bendro ploto, nuo tankiausio';
export const listP1_density = ({ top, second, topValue, secondValue, topYear, source }) => `${N(top, 'a', true)} – tankiausiai apgyvendinta šalis: ${dens(topValue)}${NB}žm./km² (gyventojai – ${topYear} m., Pasaulio bankas; plotas – ${source}). Toliau – ${N(second, 'a')} su ${dens(secondValue)}.`;
export const listP2_density = ({ years, dense, thin, median, bottom, bottomValue }) => `Pagal tuos pačius ${years} m. gyventojų skaičius ${cnt(dense, 'šalis')} turi daugiau nei ${int(1000)} gyventojų kvadratiniame kilometre, o ${thin} – mažiau nei 10. Mediana – ${dens(median)}${NB}žm./km². Rečiausiai apgyvendinta – ${N(bottom, 'a')}: ${dens(bottomValue)}.`;
export const listP3_density = ({ missing }) => `${namesN(missing, true)} – be Pasaulio banko gyventojų skaičiaus, todėl ${missing.length === 1 ? 'šios šalies' : 'šių šalių'} tankis nenurodytas.`;
export const listOrder_density = 'nuo tankiausiai apgyvendintos';
export const listCaption_density = ({ sourceName, licence, wcLicence }) => `${rankCaption} Tankis – Pasaulio banko gyventojų skaičius (metai – prie kiekvieno skaičiaus, ${licence}), padalytas iš bendro ploto pagal ${sourceName} (${wcLicence}). Vietos skaičiuojamos pagal neapvalintas reikšmes.`;
export const listDataset_density = ({ n, years }) => `${int(n)} ${noun(n, 'šalis', 'gen')} gyventojų tankis (žmonių kvadratiniame kilometre): Pasaulio banko gyventojų skaičius (${years}), padalytas iš world-countries bendro ploto.`;
export const listVariable_density = 'Gyventojų tankis (žm./km²)';
export const listBlurb_density = ({ top, bottom, topValue, bottomValue }) => `Pirma – ${N(top)} (${dens(topValue)}${NB}žm./km²), paskutinė – ${N(bottom)} (${dens(bottomValue)}).`;

// gyvenimo trukmė
export const listName_lifeExpectancy = 'Šalys pagal gyvenimo trukmę';
export const listTitle_lifeExpectancy = () => 'Šalys pagal gyvenimo trukmę · World Survey';
export const listDesc_lifeExpectancy = ({ n, years, top, bottom, topValue, bottomValue, median, tier }) => tierOf(tier, [`${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal tikėtiną gyvenimo trukmę gimstant (Pasaulio bankas, ${years}). Ilgiausia – ${L(top)}: ${fixed(topValue, 1)} metų, trumpiausia – ${L(bottom)}: ${fixed(bottomValue, 1)}; mediana – ${fixed(median, 1)}.`,
  `${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal tikėtiną gyvenimo trukmę (Pasaulio bankas). Ilgiausia – ${L(top)} (${fixed(topValue, 1)}${NB}metų), trumpiausia – ${L(bottom)} (${fixed(bottomValue, 1)}).`,
  `${int(n)} ${noun(n, 'šalis', 'gen')} reitingas pagal tikėtiną gyvenimo trukmę gimstant, Pasaulio banko duomenimis.`]);
export const listDeck_lifeExpectancy = 'Tikėtina gyvenimo trukmė gimstant metais, nuo ilgiausios';
export const listP1_lifeExpectancy = ({ tops, bottoms, topValue, bottomValue, topYear, bottomYear }) => `Tikėtina gyvenimo trukmė gimstant ilgiausia ${list(L, tops, 'a')} – ${fixed(topValue, 1)}${NB}metų ${topYear} m. (Pasaulio bankas), o trumpiausia ${list(L, bottoms, 'a')} – ${fixed(bottomValue, 1)}${NB}metų (${bottomYear} m.): skirtumas – ${fixed(topValue - bottomValue, 1)}${NB}metų.`;
export const listP2_lifeExpectancy = ({ n, years, eighty, sixty, median }) => `Pagal tuos pačius ${years} m. duomenis ${eighty} iš ${n} šalių, apie kurias yra duomenų, pasiekia 80 metų ar daugiau, o ${sixty} – nesiekia 60. Mediana – ${fixed(median, 1)}${NB}metų. Pasaulio banko skaičiai čia suapvalinti iki vieno skaitmens po kablelio, todėl tos pačios reikšmės šalys dalijasi vieta.`;
export const listP3_lifeExpectancy = ({ missing }) => `${namesN(missing, true)} – sąrašo gale: Pasaulio bankas ${missing.length === 1 ? 'šios šalies' : 'šių šalių'} gyvenimo trukmės neskelbia.`;
export const listOrder_lifeExpectancy = 'nuo ilgiausios gyvenimo trukmės';
export const listCaption_lifeExpectancy = ({ licence }) => `${rankCaption} Tikėtina gyvenimo trukmė gimstant: Pasaulio bankas, naujausia kiekvienos šalies reikšmė (metai – prie kiekvieno skaičiaus), ${licence}.`;
export const listDataset_lifeExpectancy = ({ n, years }) => `${int(n)} ${noun(n, 'šalis', 'gen')} tikėtina gyvenimo trukmė gimstant metais – naujausia Pasaulio banko reikšmė kiekvienai šaliai (${years}), nuo ilgiausios iki trumpiausios.`;
export const listBlurb_lifeExpectancy = ({ top, bottom, topValue, bottomValue, topYear }) => `Pirma – ${N(top)} (${fixed(topValue, 1)}${NB}metų, ${topYear} m.), paskutinė – ${N(bottom)} (${fixed(bottomValue, 1)}).`;

// kaimynės
export const figCount = (v) => (Number.isInteger(v) ? `${v}` : fixed(v, 1));
export const listName_neighbours = 'Šalys pagal kaimynių skaičių';
export const listTitle_neighbours = () => 'Šalys pagal kaimynių skaičių · World Survey';
export const listDesc_neighbours = ({ n, tops, topValue, none, tier }) => tierOf(tier, [`Visos ${int(n)} ${noun(n, 'šalis')}, ${ranked(n)} pagal kaimynių sausumoje skaičių. ${and(tops.map((c) => c.name))} ${tops.length === 1 ? 'ribojasi' : 'kiekviena ribojasi'} su ${cnt(topValue, 'šalis', 'ins')}; ${none} kaimynių neturi. Kiekviena kaimynė veda į palyginimą.`,
  `Visos ${int(n)} ${noun(n, 'šalis')}, ${ranked(n)} pagal kaimynių sausumoje skaičių. ${and(tops.map((c) => c.name))} ${tops.length === 1 ? 'ribojasi' : 'kiekviena ribojasi'} su ${cnt(topValue, 'šalis', 'ins')}; ${none} kaimynių neturi.`,
  `Visos ${int(n)} ${noun(n, 'šalis')}, ${ranked(n)} pagal kaimynių sausumoje skaičių, su nuorodomis į palyginimus.`]);
export const listDeck_neighbours = ({ n }) => `Su kiek iš kitų ${n - 1} šalių kiekviena šalis ribojasi sausuma, nuo daugiausia kaimynių`;
export const listP1_neighbours = ({ tops, nexts, topValue, nextValue }) => `${namesN(tops, true)} sausuma ${tops.length === 1 ? 'ribojasi' : 'kiekviena ribojasi'} su ${cnt(topValue, 'šalis', 'ins')} – daugiau nei bet kuri kita; toliau – ${namesN(nexts)} (${nexts.length === 1 ? '' : 'po '}${nextValue}).`;
export const listP2_neighbours = ({ n, none, one, median }) => `${none} iš ${n} šalių neturi nė vienos kaimynės sausumoje, o ${one} turi lygiai vieną. Mediana – ${figCount(median)}.`;
export const listP3_neighbours = ({ n, others, source }) => `Skaičiuojamos sausumos sienos su kitomis ${n - 1} šalimis, kaip jas nurodo ${source}; metų šaltinis nenurodo.${others.length ? ` Kaimyninės teritorijos už šių ${n} šalių ribų (${and(others)}) neskaičiuojamos.` : ''}`;
export const listOrder_neighbours = 'nuo daugiausia kaimynių sausumoje';
export const listCaption_neighbours = ({ sourceName, licence }) => `${rankCaption} Sausumos sienos: ${sourceName}, ${licence}. Kiekvienos kaimynės pavadinimas atveria abiejų šalių palyginimą.`;
export const listDataset_neighbours = ({ n }) => `Kiekvienos iš ${n} šalių kaimynių sausumoje skaičius, skaičiuojant tarp tų pačių ${n} šalių pagal world-countries sienų sąrašus.`;
export const listVariable_neighbours = 'Kaimynių sausumoje skaičius';
export const listBlurb_neighbours = ({ tops, topValue, none }) => `Pirmos – ${and(tops.map((c) => c.name))} (po ${topValue}); ${cnt(none, 'šalis')} neturi kaimynių sausumoje.`;

// mažiausios šalys
export const listName_smallest = 'Mažiausios pasaulio šalys';
export const listTitle_smallest = ({ n }) => `${int(n)} ${by(n, 'mažiausia pasaulio šalis', 'mažiausios pasaulio šalys', 'mažiausių pasaulio šalių')} · World Survey`;
export const listDesc_smallest = ({ n, top, second, third, topValue, secondValue, thirdValue, tier }) => tierOf(tier, [`${int(n)} ${by(n, 'mažiausia šalis', 'mažiausios šalys', 'mažiausių šalių')} pagal plotą: ${top.name} (${figArea(topValue)}), ${second.name} (${figArea(secondValue)}), ${third.name} (${figArea(thirdValue)}) ir dar ${n - 3}, su gyventojų skaičiumi.`]);
export const listHead_smallest = ({ n, total }) => `Sąrašas · ${n} ${by(n, 'mažiausia', 'mažiausios', 'mažiausių')} iš ${total}`;
export const listDeck_smallest = ({ n }) => `${int(n)} ${noun(n, 'šalis', 'gen')} su mažiausiu bendru plotu, nuo mažiausios`;
export const listP1_smallest = ({ total, top, second, topValue, secondValue, source }) => `${N(top, 'a', true)} – mažiausia iš ${total} šalių: ${figArea(topValue)}; antra – ${N(second, 'a')}, ${figTimes(secondValue / topValue)} didesnė (${figArea(secondValue)}). Plotai – bendri, kaip juos nurodo ${source}; metų šaltinis nenurodo.`;
export const listP2_smallest = ({ n, sum, bigger, biggerValue, biggerFromBottom, islands, landlocked, byRegion }) => `${int(n)} ${by(n, 'mažiausia šalis', 'mažiausios šalys', 'mažiausių šalių')} kartu užima ${figArea(sum)}${bigger ? ` – mažiau nei vien ${N(bigger, 'a')} (${figArea(biggerValue)}), kuri pagal plotą yra ${biggerFromBottom === 1 ? 'mažiausia' : `${ordF(biggerFromBottom)} mažiausia`}` : ''}. ${islands} iš ${n} – salų valstybės be sausumos sienų, o ${landlocked} – be priėjimo prie jūros. Pagal regionus: ${inRegions(byRegion)}.`;
export const listP3_smallest = ({ last, lastValue }) => `Didžiausia šiame sąraše – ${N(last, 'a')} (${figArea(lastValue)}). Stulpelis „Kvadratas“ rodo tokio pat ploto kvadrato kraštinę, kad dydžius būtų lengviau įsivaizduoti.`;
export const listSection_smallest = ({ n }) => `${int(n)} ${by(n, 'mažiausia', 'mažiausios', 'mažiausių')}`;
export const listOrder_smallest = 'nuo mažiausio ploto';
export const listCaption_smallest = ({ sourceName, licence, wbLicence }) => `1 vieta – mažiausia. Plotas: ${sourceName}, ${licence}; metų šaltinis nenurodo. Gyventojai: Pasaulio bankas, naujausia reikšmė (metai – prie kiekvieno skaičiaus), ${wbLicence}. Kvadratas: tokio pat ploto kvadrato kraštinė.`;
export const listDatasetName_smallest = ({ n }) => `${int(n)} ${by(n, 'mažiausia šalis', 'mažiausios šalys', 'mažiausių šalių')} pagal plotą`;
export const listDataset_smallest = ({ n }) => `${int(n)} ${noun(n, 'šalis', 'gen')} su mažiausiu bendru plotu kvadratiniais kilometrais pagal duomenų rinkinį world-countries, su Pasaulio banko gyventojų skaičiumi.`;
export const listBlurb_smallest = ({ top, second, topValue, secondValue }) => `${N(top, 'text', true)} – ${figArea(topValue)}, toliau ${N(second)} – ${figArea(secondValue)}.`;

// šalys be priėjimo prie jūros
export const listName_landlocked = 'Šalys be priėjimo prie jūros';
export const listTitle_landlocked = ({ n }) => `Šalys be priėjimo prie jūros: visos ${int(n)} · World Survey`;
export const listDesc_landlocked = ({ n, largest, largestValue, double, tier }) => tierOf(tier, [
  `${cnt(n, 'šalis')} be priėjimo prie jūros, su kaimynėmis, plotu ir gyventojų skaičiumi. Didžiausia – ${largest.name} (${figArea(largestValue)}). ${and(double.map((c) => c.name))} nuo jūros ${double.length === 1 ? 'atskirta' : 'atskirtos'} bent dviem sienomis.`,
  `${cnt(n, 'šalis')} be priėjimo prie jūros, su kaimynėmis, plotu ir gyventojų skaičiumi. Didžiausia – ${largest.name}, ${figArea(largestValue)}.`,
]);
export const listDeck_landlocked = 'Visos šalys be priėjimo prie jūros ir jas supančios kaimynės';
export const listP1_landlocked = ({ n, total, byRegion, absent }) => `${n} iš ${total} šalių neturi priėjimo prie jūros: ${inRegions(byRegion)}${absent.length ? `, o ${and(absent.map((p) => reg(p, 'loc')))} – nė vienos` : ''}.`;
export const listP2_landlocked = ({ largest, smallest, populous, largestValue, smallestValue, populousValue, populousYear }) => `Didžiausia – ${N(largest, 'a')} (${figArea(largestValue)}), mažiausia – ${N(smallest, 'a')} (${figArea(smallestValue)}); daugiausia gyventojų turi ${N(populous, 'a')}: ${inhabitants(populousValue, 'acc')} ${populousYear} m. (Pasaulio bankas).`;
export const listP3_landlocked = ({ double, enclaved }) => `${namesN(double, true)} ribojasi tik su kitomis šalimis be priėjimo prie jūros, todėl norint iš ${double.length === 1 ? 'šios šalies' : 'bet kurios iš jų'} pasiekti jūrą reikia kirsti bent dvi sienas.${enclaved.length ? ` ${and(enclaved.map((c, i) => A(c, 'a', i === 0)))} iš visų pusių ${enclaved.length === 1 ? 'supa viena šalis' : 'supa po vieną šalį'}.` : ''}`;
export const listP4_landlocked = ({ source }) => `Priėjimas prie jūros, plotai ir sienos – kaip juos nurodo ${source}; metų šaltinis nenurodo.`;
export const listSection_landlocked = ({ n }) => `${cnt(n, 'šalis')} be priėjimo prie jūros`;
export const listCaption_landlocked = ({ sourceName, licence, wbLicence }) => `Priėjimas prie jūros, sausumos sienos ir plotas: ${sourceName}, ${licence}; metų šaltinis nenurodo. Gyventojai: Pasaulio bankas, naujausia reikšmė (metai – prie kiekvieno skaičiaus), ${wbLicence}. Kiekvienos kaimynės pavadinimas atveria abiejų šalių palyginimą.`;
export const listBlurb_landlocked = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; didžiausia – ${N(largest)}.`;

// salų valstybės
export const listName_island = 'Salų valstybės';
export const listTitle_island = ({ n }) => `Salų valstybės: visų ${int(n)} sąrašas · World Survey`;
export const listDesc_island = ({ n, largest, populous, largestValue, populousValue, tier }) => tierOf(tier, [`${int(n)} ${by(n, 'salų valstybė', 'salų valstybės', 'salų valstybių')} be sausumos sienų, su plotu ir gyventojų skaičiumi. Didžiausia – ${N(largest)} (${figArea(largestValue)}), daugiausia gyventojų turi ${N(populous)} (${figPeople(populousValue)}).`]);
export const listDeck_island = 'Visos salų valstybės, neturinčios sausumos sienos su kita šalimi';
export const listP1_island = ({ n, total, byRegion }) => `${n} iš ${total} šalių – salų valstybės be sausumos sienų: ${inRegions(byRegion)}.`;
export const listP2_island = ({ largest, smallest, populous, fewest, largestValue, smallestValue, populousValue, populousYear, fewestValue }) => `Didžiausia pagal plotą – ${N(largest, 'a')} (${figArea(largestValue)}), mažiausia – ${N(smallest, 'a')} (${figArea(smallestValue)}). Daugiausia gyventojų turi ${N(populous, 'a')} – ${inhabitants(populousValue, 'acc')} ${populousYear} m. (Pasaulio bankas), mažiausiai – ${N(fewest, 'a')}: ${int(fewestValue)}.`;
export const listP3_island = ({ examples, noBorder, source }) => `Šalis, turinti bent vieną sausumos sieną, neįtraukiama, kad ir kokia būtų jos geografija${examples.length ? `: ${namesN(examples)} ${examples.length === 1 ? 'tokią sieną turi' : 'turi po vieną tokią sieną'}` : ''}.${noBorder.length ? ` ${namesN(noBorder, true)} taip pat neturi sausumos sienų, bet duomenys ${noBorder.length === 1 ? 'šios šalies' : 'šių šalių'} salų valstybe nelaiko.` : ''} Sienos ir plotai – kaip juos nurodo ${source}; metų šaltinis nenurodo.`;
export const listSection_island = ({ n }) => `${int(n)} ${by(n, 'salų valstybė', 'salų valstybės', 'salų valstybių')}`;
export const listCaption_island = ({ source, sourceName, licence, wbLicence }) => `Salų valstybės čia – šalys be sausumos sienų, nustatytos pagal Natural Earth kontūrus ir ${source} sienų sąrašus. Plotas: ${sourceName}, ${licence}; metų šaltinis nenurodo. Gyventojai: Pasaulio bankas, naujausia reikšmė (metai – prie kiekvieno skaičiaus), ${wbLicence}.`;
export const listSrcOutlines = ({ link, licence }) => `Kontūrai, pagal kuriuos salos atskiriamos nuo žemyno: ${link} 1:50m <span>(${licence})</span>.`;
export const listBlurb_island = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; didžiausia – ${N(largest)}.`;

// sostinės. Sostinė, pavadinta taip pat kaip šalis, spausdinama vieną kartą.
const capOf = (c) => (c.capitalSame ? N(c, 'a') : `${c.capitalHtml} (${N(c, 'a')})`);
const capGenText = (c) => (c.capital ? capitalForms(c.capital).gen : c.name);
export const listName_capitals = 'Pasaulio sostinės';
export const listTitle_capitals = ({ n }) => `Pasaulio sostinės: visos ${int(n)} · World Survey`;
export const listDesc_capitals = ({ n, north, south, northLat, southLat, tier }) => tierOf(tier, [`Kiekvienos iš ${n} šalių sostinė su koordinatėmis. Šiauriausia – ${north.capital} (${figLat(northLat)}), piečiausia – ${south.capital} (${figLat(southLat)}). Rikiuok pagal pavadinimą ar platumą.`]);
export const listHead_capitals = ({ n }) => `Sąrašas · ${cnt(n, 'sostinė')}`;
export const listDeck_capitals = 'Kiekviena šalis su savo sostine ir sostinės padėtimi pagal platumą ir ilgumą';
export const listP1_capitals = ({ n, north, south, northLat, southLat, southern }) => `Šiauriausia iš ${n} sostinių – ${capOf(north)} (${figLat(northLat)}), piečiausia – ${capOf(south)} (${figLat(southLat)}). Į pietus nuo pusiaujo yra ${cnt(southern, 'sostinė')}.`;
export const listP2_capitals = ({ closeA, closeB, closeKm, lonely, lonelyNear, lonelyKm }) => `Arčiausiai viena kitos yra ${capOf(closeA)} ir ${capOf(closeB)}: ${figKm1(closeKm)} tiesia linija. Labiausiai nutolusi – ${capOf(lonely)}: artimiausia kita sostinė, ${lonelyNear.capitalHtml}, yra už ${figKm1(lonelyKm)}.`;
export const listP3_capitals = ({ source, wikidata }) => `Kiekviena šalis pateikiama su viena sostine, kaip ją nurodo ${source}; koordinatės – iš Natural Earth${wikidata.length ? ` (${and(wikidata)} – iš Wikidata)` : ''}, o atstumai – iš jų apskaičiuoti didžiojo apskritimo atstumai.`;
export const listSection_capitals = ({ n }) => `Visos ${int(n)} ${noun(n, 'sostinė')}`;
export const listOrder_capitals = 'pagal šalį, A–Ž';
export const listCaption_capitals = ({ sourceName, licence, wikidata }) => `Sostinių pavadinimai: ${sourceName}, ${licence}. Koordinatės: Natural Earth 1:10m gyvenvietės, viešoji sritis${wikidata.length ? `; ${and(wikidata)} – Wikidata (CC0 1.0)` : ''}.`;
export const listSrcPositions = ({ link, wikidata }) => `Sostinių padėtys: ${link} 1:10m gyvenvietės <span>(viešoji sritis)</span>${wikidata.length ? `; ${and(wikidata)} – Wikidata <span>(CC0 1.0)</span>` : ''}.`;
export const listBlurb_capitals = ({ north, south, northLat, southLat }) => `Nuo ${capGenText(north)} (${figLat(northLat)}) iki ${capGenText(south)} (${figLat(southLat)}), su koordinatėmis.`;

// vėliavos
export const listName_flags = 'Pasaulio vėliavos';
export const listTitle_flags = ({ n }) => `Pasaulio vėliavos: visų ${int(n)} šalių vėliavos · World Survey`;
export const listDesc_flags = ({ n, byRegion, tier }) => tierOf(tier, [`Visų ${int(n)} šalių vėliavos viename puslapyje, pagal regionus: ${regionCounts(byRegion)}. Kiekviena vėliava veda į savo šalies puslapį.`,
  `Visų ${int(n)} šalių vėliavos viename puslapyje, pagal regionus: ${regionCounts(byRegion)}.`]);
export const listHead_flags = ({ n }) => `Sąrašas · ${cnt(n, 'vėliava')}`;
export const listHeadRight_flags = ({ regions }) => cnt(regions, 'regionas');
export const listDeck_flags = 'Kiekvienos šalies vėliava pagal regionus, su nuoroda į šalies puslapį';
export const listP1_flags = ({ n, byRegion }) => `Visų ${int(n)} šalių vėliavos pagal regionus: ${inRegions(byRegion)}. Kiekviena vėliava atveria savo šalies puslapį su žemėlapiu, sostine ir pagrindiniais skaičiais.`;
export const listP2_flags = ({ sourceName }) => `Visos vėliavos čia nupieštos vienodame 4:3 rėmelyje pagal ${sourceName}, todėl oficialios proporcijos nerodomos.`;
export const listSection_flags = ({ place }) => `${reg(place, 'gen')} vėliavos`;
export const listFig_flags = ({ n }) => cnt(n, 'vėliava');
export const listBlurb_flags = ({ byRegion }) => `Visos vėliavos pagal regionus: ${regionCounts(byRegion)}.`;

// ---------- /lists/ ----------

export const listsIndexTitle = 'Šalių sąrašai: reitingai, sostinės, vėliavos · World Survey';
export const listsIndexDesc = ({ n, total, tier }) => tierOf(tier, [`${cnt(n, 'sąrašas')} apie visas ${total} šalis: gyventojai, plotas, ekonomika, sveikata, žemė, energetika, valdymas, sostinės ir vėliavos – kiekvienas skaičius su metais ir šaltiniu.`,
  `${cnt(n, 'sąrašas')} apie visas ${total} šalis: gyventojai, plotas, ekonomika, sveikata, energetika, valdymas, sostinės ir vėliavos.`]);
export const listsIndexH1 = 'Šalių sąrašai';
export const listsIndexHead = ({ n }) => `Sąrašų rodyklė · ${cnt(n, 'lapas')}`;
export const nCountriesLabel = ({ n }) => cnt(n, 'šalis');
export const listsIndexDeck = ({ total }) => `Reitingai ir informaciniai sąrašai apie ${total} šalis, sudaryti iš tų pačių skaičių kaip ir šalių puslapiai`;
export const listsIndexLead = ({ n, total, source }) => `${cnt(n, 'sąrašas')} reitinguoja arba grupuoja visas ${total} šio atlaso šalis: 193 Jungtinių Tautų valstybes nares, Vatikaną ir Palestiną. Skaičiai – iš Pasaulio banko ir ${source}; kiekvienas pateikiamas su metais, jei šaltinis juos nurodo, o šalis be skaičiaus žymima kaip neturinti duomenų, niekada – kaip nulis. ${esc(listsIndexMore)}`;
export const listsIndexMore = 'Aukščiausi taškai ir eismo pusė paimti iš Wikidata, o valdymo balai – iš Pasaulio banko „Worldwide Governance Indicators“.';
export const listsIndexSecond = ({ href }) => `Kiekviename sąraše kiekviena šalis veda į savo puslapį, o lenteles galima rikiuoti ir filtruoti pagal regioną. Dvi šalis greta rasi <a href="${href}">kaimynių palyginimuose</a>.`;
export const listsIndexSection = 'Visi sąrašai';
export const listsIndexItemList = 'Šalių sąrašai';
export const listsIndexComputed = 'Vietas, medianas, tankius ir atstumus World Survey apskaičiuoja iš šių šaltinių.';
export const listsIndexSourceWgi = ({ link, licence }) => `Valdymo balai: ${link}, naujausia kiekvienos šalies reikšmė ${licence}.`;
export const listsIndexSourceWikidata = ({ link, licence }) => `Aukščiausi taškai ir eismo pusė: ${link} ${licence}.`;
export const listsIndexSourceFacts = ({ link, licence, date }) => `Sąrašų skaičiai skyriuose „Gyventojai“, „Ekonomika“, „Žemė ir energetika“ ir „Ryšiai“: ${link}, naujausia kiekvienos šalies reikšmė ${licence}; tie, kurių anksčiau šalių puslapiuose nebuvo, gauti ${F.date(date)}.`;

// ---------- Faktų reitingų puslapiai: po vieną kiekvienam reitinguojamam faktui ----------

export const rankingTitle = ({ list: name, tier }) => tierOf(tier, [`${name} · World Survey`, name]);
export const cellWithData = 'Šalys su duomenimis';
export const rankingTied = ({ k }) => cnt(k, 'šalis');
// most – fakto factMost_ įrašas vardininku; pirmaujančios šalys – vietininku: „Didžiausias gimstamumas … – Nigeryje“.
export function rankingLead({ most, tops, n, fig, when, source }) {
  const k = tops.length, tail = when ? ` (${when} m., ${source})` : ` (${source})`;
  if (k <= 4) return `${cap(most)} iš ${n} šalių, apie kurias yra duomenų, – ${list(L, tops, 'a')}: ${fig}${tail}.`;
  return `${cap(most)} iš ${n} šalių, apie kurias yra duomenų, – ${cnt(k, 'šalis', 'loc')}: ${fig}${tail}.`;
}
export const rankingFollows = ({ second, fig, when }) => `Antra – ${N(second, 'a')}: ${fig}${when ? ` (${when} m.)` : ''}.`;
export function rankingBottom({ bottoms, fig, when }) {
  const k = bottoms.length;
  if (k === 1) return `Kitame sąrašo gale – ${namesN(bottoms)}: ${fig}${when ? ` (${when} m.)` : ''}.`;
  if (k <= 4) return `Kitame sąrašo gale – ${namesN(bottoms)} (po ${fig}).`;
  return `Kitame sąrašo gale – ${cnt(k, 'šalis')} (po ${fig}).`;
}
export const rankingMedian = ({ fig, split }) => (split ? `Mediana – ${fig}: pusė šalių virš jos, pusė – žemiau.` : `Mediana – ${fig}.`);
export const rankingYears = ({ lo, hi, source }) => (lo == null ? '' : lo === hi ? `Visi skaičiai – ${lo} m.` : `Kiekvienas skaičius – naujausias, kurį apie šalį skelbia ${source}, todėl metai skiriasi: nuo ${lo} iki ${hi} m.`);
export const rankingUndated = ({ date }) => `Skaičiai – kaip jie įrašyti Wikidata ${F.date(date)}; metų šaltinis nenurodo.`;
export const rankingRoundedRanks = 'Vietos skaičiuojamos pagal neapvalintas reikšmes, todėl dvi šalys gali rodyti tą patį suapvalintą skaičių, bet turėti skirtingas vietas.';
export const rankingStale = ({ items, minYear }) => (items.length <= 8 ? listStale({ items, minYear }) : `${cnt(items.length, 'šalis')} turi senesnius nei ${minYear} m. skaičius: jie rodomi po reitingu, bet vietos neturi.`);
export const rankingMissing = ({ countries, source }) => (countries.length <= 8
  ? `Šaltinyje (${source}) nėra ${list(G, countries, 'a')} skaičiaus; ${countries.length === 1 ? 'ši šalis pateikiama' : 'šios šalys pateikiamos'} sąrašo gale, be vietos.`
  : `${int(countries.length)} ${noun(countries.length, 'šalis', 'gen')} skaičių šaltinyje (${source}) nėra, todėl jos pateikiamos sąrašo gale, be vietos.`);
export const rankingMissingPeak = ({ k }) => `${cnt(k, 'šalis')} ${by(k, 'pateikiama', 'pateikiamos', 'pateikiama')} sąrašo gale, be vietos: Wikidata neturi ${k === 1 ? 'jos' : 'jų'} aukščiausio taško arba nurodo du skirtingus aukščius.`;
export const rankingSectionSub = ({ deck, order }) => order || deck;
export const rankingTableCaption = ({ row, source, licence, dated }) => `${rankCaption} ${row}: ${source}${dated ? ', naujausia kiekvienos šalies reikšmė (metai – prie kiekvieno skaičiaus)' : ', kaip gauta; metai nenurodyti'}, ${licence}.`;
export const rankingPeakSource = ({ name }) => `${name} (teiginiai P610 ir P2044)`;
export const rankingStaleCaption = ({ minYear }) => `Skaičiai, senesni nei ${minYear} m., rodomi, bet vietos neturi.`;
// what – fakto factBy_ įrašas galininku, po „pagal“.
export function rankingDesc({ by: what, n, source, years, top, k, topFig, bottom, bottomFig, medFig, tier }) {
  const head = `${int(n)} ${noun(n, 'šalis')}, ${ranked(n)} pagal ${what} (${source}${years ? `, ${years}` : ''}).`;
  const first = k === 1 ? `Didžiausia reikšmė – ${L(top)}: ${topFig}` : `${cnt(k, 'šalis')} dalijasi didžiausia reikšme – ${topFig}`;
  return tierOf(tier, [
    `${head} ${first}, mažiausia – ${L(bottom)}: ${bottomFig}; mediana – ${medFig}.`,
    `${head} ${first}; mediana – ${medFig}.`,
    `${head} ${first}.`,
    `${head} Kiekvienas skaičius – su metais ir šaltiniu.`,
    head,
  ]);
}
export const rankingDatasetDesc = ({ lead, n, source, years }) => `${lead} – ${int(n)} ${noun(n, 'šalis', 'gen')} duomenys, ${years ? `naujausia šaltinio (${source}) reikšmė kiekvienai šaliai (${years})` : `šaltinis – ${source}`}, nuo didžiausios reikšmės iki mažiausios.`;
export const rankingBlurb = ({ top, k, topFig, bottom, bottomFig }) => (k === 1 ? `Pirma – ${N(top)} (${topFig}), paskutinė – ${N(bottom)} (${bottomFig}).` : `${cnt(k, 'šalis')} dalijasi pirma vieta (${topFig}); paskutinė – ${N(bottom)} (${bottomFig}).`);
export const rankingComputed = 'Vietas ir medianą World Survey apskaičiuoja iš šių skaičių.';
export const rankingSourceWb = ({ link, sourceLink, licence }) => `${link}: ${sourceLink}, naujausia kiekvienos šalies reikšmė ${licence}.`;
export const rankingGovernanceNote = 'Balas – nuo 0 iki 100; didesnis balas reiškia geresnį valdymą. Tai įvertis su paklaida, todėl nedideli šalių skirtumai mažai ką reiškia.';
export const rankingPeakWhat = 'Aukščiausias taškas ir aukštis (teiginiai P610 ir P2044)';
// Aukščiausias taškas – vardininku: kūrėjas pakeičia anglišką pavadinimą lietuvišku (L.peakIn).
export const rankingPeakLead = ({ tops, n, peak, fig }) => `Aukščiausias taškas iš ${n} šalių, apie kurias yra duomenų, – ${list(L, tops, 'a')}: ${peak}, ${fig} (Wikidata).`;
export const rankingPeakBottom = ({ bottom, peak, fig }) => `Kitame sąrašo gale – ${N(bottom, 'a')}: aukščiausias taškas, ${peak}, siekia ${fig}.`;
export const rankingPeakCounts = ({ over4000, under500 }) => `${cnt(over4000, 'šalis')} turi aukštesnį nei ${int(4000)}${NB}m tašką, o ${under500} neturi nė vieno aukštesnio nei 500${NB}m.`;
export const datasetWikidataPublisher = 'Wikidata bendraautoriai';
export const datasetPeakTitle = 'Wikidata: aukščiausias taškas (P610) ir aukštis virš jūros lygio (P2044)';

// ---------- Šalys, kuriose važiuojama kaire ----------

export const leftTitle = ({ n }) => `Šalys, kuriose važiuojama kaire: ${int(n)} · World Survey`;
export const leftDesc = ({ n, total, byRegion, top, tier }) => tierOf(tier, [
  `${n} iš ${total} šalių, kuriose eismas vyksta kairiąja kelio puse, pagal regionus: ${regionCounts(byRegion)}. Daugiausia gyventojų turi ${N(top)}.`,
  `${n} iš ${total} šalių, kuriose eismas vyksta kairiąja kelio puse: ${regionCounts(byRegion)}.`,
  `${n} iš ${total} šalių, kuriose eismas vyksta kairiąja kelio puse, su sostine, gyventojų skaičiumi ir regionu.`,
]);
export const leftDeck = 'Visos šalys, kuriose eismas vyksta kairiąja kelio puse';
export const leftCellLeft = 'Kairiąja puse';
export const leftCellRight = 'Dešiniąja puse';
export const cellRegions = 'Regionai';
export const leftLead = ({ n, total, byRegion }) => `${n} iš ${total} šalių važiuoja kaire: ${inRegions(byRegion)}. Kitose ${total - n} važiuojama dešine.`;
export const leftSecond = ({ top, population, year, largest, area }) => `Daugiausia gyventojų iš jų turi ${N(top, 'a')} – ${inhabitants(population, 'acc')} ${year} m. (Pasaulio bankas); didžiausia pagal plotą – ${N(largest, 'a')} (${figArea(area)}).`;
export const leftThird = ({ islands, n }) => `${islands} iš ${n} – salų valstybės be sausumos sienų.`;
export const leftSource = ({ date }) => `Eismo pusė – kaip įrašyta Wikidata ${F.date(date)}; metų šaltinis nenurodo.`;
export const leftSection = ({ n }) => `${cnt(n, 'šalis')}, kuriose važiuojama kaire`;
export const leftCaption = ({ wc, wb }) => `Eismo pusė: Wikidata (teiginys P1622), CC0 1.0, kaip gauta; metai nenurodyti. Sostinė ir plotas: ${wc}. Gyventojai: Pasaulio bankas, naujausia reikšmė (metai – prie kiekvieno skaičiaus), ${wb}.`;
export const leftWhat = 'Eismo pusė (teiginys P1622)';
export const leftWcWhat = 'Sostinės ir plotas';
export const leftBlurb = ({ byRegion, total, n }) => `${cap(inRegions(byRegion))}; kitose ${total - n} šalyse važiuojama dešine.`;
export const leftComputed = 'Skaičius World Survey apskaičiuoja iš šių teiginių.';

// ---------- Centrai: kas bendra kalbų, valiutų ir organizacijų puslapiams ----------

export const colGdp = 'BVP';
export const hubRelatedLists = 'Susiję sąrašai';
export const hubFind = 'Rask šias šalis gaublyje';
export const hubRetrievedTwo = ({ membership, rest }) => `Narystė gauta ${F.date(membership)}; kiti skaičiai gauti ${F.date(rest)}.`;
export const hubComputed = 'Skaičius ir sumas World Survey apskaičiuoja iš šių duomenų.';
export const hubSourcePopulation = ({ link, licence }) => `Gyventojai: ${link}, naujausia kiekvienos šalies reikšmė ${licence}.`;
export const hubSourceGdpPopulation = ({ link, licence }) => `BVP einamaisiais JAV doleriais ir gyventojai: ${link}, naujausia kiekvienos šalies reikšmė ${licence}.`;
export const hubOrgWcWhat = 'Šalių pavadinimai, sostinės, regionai ir plotas';
export const hubMore_languages = 'Daugiau kalbų';
export const hubMore_currencies = 'Daugiau valiutų';
export const hubMore_organisations = 'Daugiau organizacijų';
export const moreLabel = 'Daugiau';
export const firstNames = ({ names, limit }) => (names.length <= limit + 1 ? and(names) : `${commas(names.slice(0, limit))} ir dar ${names.length - limit}`);
export const inRegionsText = ({ byRegion }) => inRegions(byRegion);
// Šalių gyventojų skaičiai, sudėti kartu: pasakyta paprastai, kad nebūtų palaikyta kalbėtojų ar vartotojų skaičiumi.
export const hubTogether = ({ k, population, years, area }) => `Kartu ${by(k, 'ši', 'šios', 'šios')} ${cnt(k, 'šalis')} pagal naujausius Pasaulio banko duomenis (${yearsSpan(years)}) turi ${inhabitants(population, 'acc')} ir užima ${figArea(area)}.`;
export const hubBiggest = ({ top, population, year, largest, area }) => (top.iso3 && top.iso3 === largest.iso3
  ? `Daugiausia gyventojų ir didžiausias plotas – ${L(top, 'a')}: ${inhabitants(population)} ${year} m. (Pasaulio bankas) ir ${figArea(area)}.`
  : `Daugiausia gyventojų turi ${N(top, 'a')} – ${inhabitants(population, 'acc')} ${year} m. (Pasaulio bankas); didžiausia pagal plotą – ${N(largest, 'a')} (${figArea(area)}).`);

// ---------- Kalbos ----------
// name – kalba lietuviškai („anglų kalba“, data/names.json), rašoma mažąja raide; antraštėse ją didina kūrėjas.

const oficialioji = (n, kase = 'nom') => by(n, ...{ nom: ['oficialioji kalba', 'oficialiosios kalbos', 'oficialiųjų kalbų'], acc: ['oficialiąją kalbą', 'oficialiąsias kalbas', 'oficialiųjų kalbų'] }[kase]);
export const languagesTitle = 'Pasaulio oficialiosios kalbos pagal šalis · World Survey';
export const languagesH1 = 'Kalbos';
export const languagesDeck = ({ total }) => `${total} šalių oficialiosios kalbos, prie kiekvienos – šalys, kurios ją nurodo`;
export const languagesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${int(n)} ${oficialioji(n)} ${total} ${noun(total, 'šalis', 'loc')} pagal world-countries: ${top.map(({ name, k }, i) => `${name} – ${k}${i ? '' : ` ${noun(k, 'šalis', 'loc')}`}`).join(', ')}. Kiekviena turi puslapį su savo šalimis.`,
  `${int(n)} ${oficialioji(n)} ${total} ${noun(total, 'šalis', 'loc')} pagal world-countries: ${top.map(({ name, k }, i) => `${name} – ${k}${i ? '' : ` ${noun(k, 'šalis', 'loc')}`}`).join(', ')}.`]);
export const languagesHead = ({ n }) => `Kalbų rodyklė · ${cnt(n, 'lapas')}`;
export const languagesLead = ({ n, total, href, top, topK, single, source }) => `${source} nurodo ${int(n)} ${oficialioji(n, 'acc')} ${total} šio atlaso šalyse. <a href="${href}">${esc(cap(accLanguage(top)))}</a> nurodo daugiausia šalių – ${topK}; ${single} ${by(single, 'kalba nurodyta', 'kalbos nurodytos', 'kalbų nurodyta')} tik vienos šalies.`;
export const languagesSecond = 'Kiekviena kalba atveria puslapį su ją nurodančiomis šalimis, jų sostinėmis, gyventojų skaičiumi ir plotu. Sąraše – tik oficialiosios kalbos; jis nieko nesako apie tai, kiek žmonių kiekviena kalba kalba.';
export const languagesSection = 'Visos kalbos';
export const mostCountriesFirst = 'nuo daugiausia šalių';
export const hubCountries = ({ k }) => cnt(k, 'šalis');
export const languageTitle = ({ name, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${cap(name)}: oficialioji ${G(c)} kalba · World Survey` : `${cap(name)}: oficialioji ${int(k)} ${noun(k, 'šalis', 'gen')} kalba · World Survey`,
  `${cap(name)}: oficialioji kalba · World Survey`,
  `${cap(name)} · World Survey`,
]);
export function languageDesc({ name, k, total, c, first, population, year, tier }) {
  if (k === 1) {
    const facts = [c.capital ? `sostinė – ${c.capital}` : null, population ? `gyventojų – ${figPeople(population)} (${year} m.)` : null].filter(Boolean);
    return tierOf(tier, [
      `${cap(name)} – oficialioji ${G(c)} kalba pagal world-countries.${facts.length ? ` ${cap(facts.join(', '))}. Puslapyje – ir kitos šalies kalbos.` : ' Puslapyje – ir kitos šalies kalbos.'}`,
      `${cap(name)} – oficialioji ${G(c)} kalba pagal world-countries, su šalies sostine, gyventojų skaičiumi ir kitomis kalbomis.`,
      `${cap(name)} – oficialioji ${G(c)} kalba pagal world-countries.`,
    ]);
  }
  return tierOf(tier, [
    `${cap(name)} – oficialioji ${k} iš ${total} šalių kalba pagal world-countries: ${first}. Su kiekvienos šalies sostine, gyventojų skaičiumi ir plotu.`,
    `${cap(name)} – oficialioji ${k} iš ${total} šalių kalba pagal world-countries, su kiekvienos šalies sostine, gyventojų skaičiumi ir plotu.`,
  ]);
}
export const languageHead = ({ k }) => `Kalba · ${cnt(k, 'šalis')}`;
export const languageDeck = ({ k, c }) => (k === 1 ? `Oficialioji ${G(c)} kalba` : `Oficialioji ${int(k)} ${noun(k, 'šalis', 'gen')} kalba`);
export const cellCountries = 'Šalys';
export const languageLead = ({ name, k, total, byRegion, c, place, source }) => (k === 1
  ? `${source} nurodo, kad ${esc(name)} – oficialioji vienos iš ${total} šio atlaso šalių kalba: ${N(c, 'a')} (${esc(where(place, 'loc'))}).`
  : `${source} nurodo, kad ${esc(name)} – oficialioji ${k} iš ${total} šio atlaso šalių kalba: ${inRegions(byRegion)}.`);
export const languageOne = ({ c, population, year, area, name }) => `${N(c, 'a', true)} turi ${inhabitants(population, 'acc')} (${year} m., Pasaulio bankas) ir užima ${figArea(area)}. Tai šalies gyventojų skaičius, o ne ${esc(genLanguage(name))} vartotojų skaičius.`;
export const languageOneNoPop = ({ c, area }) => `${N(c, 'a', true)} užima ${figArea(area)}. Pasaulio bankas šios šalies gyventojų skaičiaus neskelbia.`;
export const languageNotSpeakers = ({ name }) => `Tai šalių gyventojų skaičiai, o ne ${esc(genLanguage(name))} vartotojų skaičius.`;
export const languageOthers = ({ k, links }) => `Šalyje nurodyta dar ${k} ${oficialioji(k)}: ${and(links)}.`;
export const languageLimit = 'Sąrašas sudarytas pagal world-countries, kuris nurodo tik oficialiąsias kalbas ir nieko nesako apie tai, kiek žmonių kiekviena kalba kalba.';
export const languageSection = ({ name, k }) => (k === 1 ? `Šalis, nurodanti ${accLanguage(name)}` : `${int(k)} ${by(k, 'šalis, nurodanti', 'šalys, nurodančios', 'šalių, nurodančių')} ${accLanguage(name)}`);
export const languageOtherCol = 'Kitos oficialiosios kalbos';
export const languageCaption = ({ wc, wb }) => `Oficialiosios kalbos, sostinė ir plotas: ${wc}; metų šaltinis nenurodo. Gyventojai: Pasaulio bankas, naujausia reikšmė (metai – prie kiekvieno skaičiaus), ${wb}.`;
export const languageAlongside = ({ name }) => `Nurodomos kartu su ${languageCase(name, 'ins')}`;
export const languageMoreOf = ({ place }) => `Daugiau ${reg(place, 'gen')} kalbų`;
export const languageWcWhat = 'Oficialiosios kalbos, šalių pavadinimai, sostinės, regionai ir plotas';

// ---------- Valiutos ----------
// Valiuta – { name, en, code, symbol }: name lietuviškai („euras“, „JAV doleris“).

export const currenciesTitle = 'Pasaulio valiutos pagal šalis · World Survey';
export const currenciesH1 = 'Valiutos';
export const currenciesDeck = ({ total }) => `${total} šalių valiutos, prie kiekvienos – šalys, kurios ją nurodo`;
export const currenciesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${cnt(n, 'valiuta')} ${total} ${noun(total, 'šalis', 'loc')} pagal world-countries: ${top.slice(0, 2).map(({ currency, k }, i) => `${currency.name} – ${k}${i ? '' : ` ${noun(k, 'šalis', 'loc')}`}`).join(', ')}. Kiekviena turi puslapį su savo šalimis.`]);
export const currenciesHead = ({ n }) => `Valiutų rodyklė · ${cnt(n, 'lapas')}`;
export const currenciesLead = ({ n, total, href, top, topK, single, source }) => `${source} nurodo ${cnt(n, 'valiuta', 'acc')} ${total} šio atlaso šalyse. <a href="${href}">${esc(cap(accCurrency(top.name)))}</a> nurodo daugiausia šalių – ${topK}; ${single} ${by(single, 'valiuta nurodyta', 'valiutos nurodytos', 'valiutų nurodyta')} tik vienos šalies.`;
export const currenciesSecond = 'Kiekviena valiuta atveria puslapį su ją nurodančiomis šalimis, jų sostinėmis, BVP ir gyventojų skaičiumi. Kai kurios šalys nurodo daugiau nei vieną valiutą, o duomenų rinkinys gali vėluoti po valiutos pakeitimo.';
export const currenciesSection = 'Visos valiutos';
export const currencyLabel = ({ currency }) => `${currency.name} (${currency.code})`;
export const currencyTitle = ({ currency, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${cap(currency.name)} (${currency.code}): ${G(c)} valiuta · World Survey` : `${cap(currency.name)} (${currency.code}): naudoja ${cnt(k, 'šalis')} · World Survey`,
  `${cap(currency.name)} (${currency.code}): šalys, kurios ${currencyGender(currency.name) === 'm' ? 'jį' : 'ją'} naudoja · World Survey`,
  `${cap(currency.name)} (${currency.code}) · World Survey`,
  `${cap(currency.name)} · World Survey`,
  // Ilgiems pavadinimams (Bosnijos ir Hercegovinos konvertuojamoji markė) – be svetainės vardo.
  `${cap(currency.name)} (${currency.code})`,
  cap(currency.name),
]);
export const currencyDesc = ({ currency, k, total, c, first, tier }) => tierOf(tier, k === 1
  ? [
      `${cap(currency.name)} (${currency.code}) – ${G(c)} valiuta pagal world-countries. Su sostine${c.capital ? ` (${c.capital})` : ''}, BVP, gyventojų skaičiumi ir kitomis šalies valiutomis.`,
      `${cap(currency.name)} (${currency.code}) – ${G(c)} valiuta pagal world-countries, su BVP ir gyventojų skaičiumi.`,
    ]
  : [
      `${cap(currency.name)} (${currency.code}) – ${k} iš ${total} šalių valiuta pagal world-countries: ${first}. Su kiekvienos šalies BVP ir gyventojų skaičiumi.`,
      `${cap(currency.name)} (${currency.code}) – ${k} iš ${total} šalių valiuta pagal world-countries, su kiekvienos šalies BVP ir gyventojų skaičiumi.`,
    ]);
export const currencyHead = ({ k }) => `Valiuta · ${cnt(k, 'šalis')}`;
export const currencyDeck = ({ currency, k, c }) => `${currency.code}${currency.symbol ? ` · ${currency.symbol}` : ''} · ${k === 1 ? `${G(c)} valiuta` : `${int(k)} ${noun(k, 'šalis', 'gen')} valiuta`}`;
export const cellIsoCode = 'ISO kodas';
export const cellLargestEconomy = 'Didžiausia ekonomika';
export const currencyLead = ({ currency, k, total, byRegion, c, place, source }) => (k === 1
  ? `${source} nurodo, kad ${esc(currency.name)} (${esc(currency.code)}) – vienos iš ${total} šio atlaso šalių valiuta: ${N(c, 'a')} (${esc(where(place, 'loc'))}).`
  : `${source} nurodo, kad ${esc(currency.name)} (${esc(currency.code)}) – ${k} iš ${total} šio atlaso šalių valiuta: ${inRegions(byRegion)}.`);
export const currencyEconomy = ({ top, gdp, year, populous, population, populationYear }) => (top.iso3 && top.iso3 === populous.iso3
  ? `Didžiausia ekonomika ir daugiausia gyventojų iš jų – ${N(top, 'a')}: BVP ${figUsd(gdp)} ${year} m. (Pasaulio bankas, einamaisiais JAV doleriais) ir ${inhabitants(population)} ${populationYear} m.`
  : `Didžiausia ekonomika iš jų – ${N(top, 'a')}: BVP ${figUsd(gdp)} ${year} m. (Pasaulio bankas, einamaisiais JAV doleriais); daugiausia gyventojų turi ${N(populous, 'a')} – ${inhabitants(population, 'acc')} ${populationYear} m.`);
export const currencyOne = ({ c, gdp, year, population, populationYear }) => `${year} m. ${G(c, 'a')} BVP siekė ${figUsd(gdp)} (Pasaulio bankas, einamaisiais JAV doleriais), o ${populationYear} m. šalyje gyveno ${persons(population)}.`;
export const currencyOneNoGdp = ({ c, population, populationYear }) => (population ? `${populationYear} m. ${L(c, 'a')} gyveno ${persons(population)} (Pasaulio bankas). Pasaulio bankas šios šalies BVP neskelbia.` : `Pasaulio bankas neskelbia ${G(c, 'a')} BVP ir gyventojų skaičiaus.`);
export const currencyOthers = ({ k, links }) => `Šalyje nurodyta dar ${k} ${by(k, 'valiuta', 'valiutos', 'valiutų')}: ${and(links)}.`;
export const currencyLimit = 'Sąrašas sudarytas pagal world-countries 5.1.0. Kai kurios šalys nurodo daugiau nei vieną valiutą, o duomenų rinkinys gali vėluoti po valiutos pakeitimo.';
export const currencySection = ({ currency, k }) => (k === 1 ? `Šalis, kurios valiuta – ${currency.name}` : `${int(k)} ${by(k, 'šalis, kurios', 'šalys, kurių', 'šalių, kurių')} valiuta – ${currency.name}`);
export const currencyOtherCol = 'Kitos nurodytos valiutos';
export const currencyCaption = ({ wc, wb }) => `Valiutos ir sostinės: ${wc}; metų šaltinis nenurodo. BVP einamaisiais JAV doleriais ir gyventojai: Pasaulio bankas, naujausia reikšmė (metai – prie kiekvieno skaičiaus), ${wb}.`;
export const currencyAlongside = ({ currency }) => `Nurodomos kartu su ${currencyCase(currency.name, 'ins')}`;
export const currencyMoreOf = ({ place }) => `Daugiau ${reg(place, 'gen')} valiutų`;
export const currencyWcWhat = 'Valiutos su kodais ir simboliais, šalių pavadinimai, sostinės ir regionai';

// ---------- Tarptautinės organizacijos ----------
// orgName_ – nuorodose ir antraštėse; orgFull_ – pilnas pavadinimas, kai trumpasis yra santrumpa. Kilmininkai
// sakiniams – ORG_GEN; santrumpos nelinksniuojamos.
export const orgName_un = 'Jungtinės Tautos';
export const orgAlso_un = 'Kitos dvi šio atlaso šalys – Vatikanas ir Palestina – yra Jungtinių Tautų valstybės stebėtojos, o ne narės.';
export const orgName_eu = 'Europos Sąjunga';
export const orgName_nato = 'NATO';
export const orgFull_nato = 'Šiaurės Atlanto sutarties organizacija';
export const orgName_au = 'Afrikos Sąjunga';
export const orgAlso_au = 'Afrikos Sąjunga turi 55 valstybes nares. 55-oji, Sacharos Arabų Demokratinė Respublika, nėra viena iš 195 šio atlaso šalių.';
export const orgName_oecd = 'EBPO';
export const orgFull_oecd = 'Ekonominio bendradarbiavimo ir plėtros organizacija';
export const orgName_g20 = 'G20';
export const orgFull_g20 = 'Didysis dvidešimtukas';
export const orgAlso_g20 = 'G20 narės taip pat yra Europos Sąjunga ir Afrikos Sąjunga. Jos nėra šalys, todėl šiame sąraše jų nėra.';
export const orgName_g7 = 'G7';
export const orgFull_g7 = 'Didysis septynetas';
export const orgName_arabLeague = 'Arabų lyga';
export const orgFull_arabLeague = 'Arabų valstybių lyga';
export const orgName_efta = 'ELPA';
export const orgFull_efta = 'Europos laisvosios prekybos asociacija';
export const orgName_osce = 'ESBO';
export const orgFull_osce = 'Europos saugumo ir bendradarbiavimo organizacija';
export const orgAlso_osce = 'ESBO savo nares vadina dalyvaujančiomis valstybėmis. Viena iš jų – Šventasis Sostas, čia rodomas kaip Vatikanas.';
export const orgName_nordicCouncil = 'Šiaurės Taryba';
export const orgAlso_nordicCouncil = 'Farerų Salos, Grenlandija ir Alandų Salos taip pat siunčia narius į Šiaurės Tarybą – Danijos ir Suomijos delegacijų sudėtyje.';
export const orgName_ecowas = 'ECOWAS';
export const orgFull_ecowas = 'Vakarų Afrikos valstybių ekonominė bendrija';
export const orgName_apec = 'APEC';
export const orgFull_apec = 'Azijos ir Ramiojo vandenyno ekonominis bendradarbiavimas';
export const orgAlso_apec = 'APEC turi 21 narę ekonomiką. Honkongas ir Kinijos Taipėjus – dvi iš jų, kurių nėra tarp 195 šio atlaso šalių.';
export const orgName_caricom = 'CARICOM';
export const orgFull_caricom = 'Karibų bendrija';
export const orgAlso_caricom = 'CARICOM turi 15 visateisių narių. 15-oji, Montseratas, yra Didžiosios Britanijos užjūrio teritorija ir nėra viena iš 195 šio atlaso šalių.';
export const orgName_asean = 'ASEAN';
export const orgFull_asean = 'Pietryčių Azijos valstybių asociacija';
export const orgName_commonwealth = 'Tautų Sandrauga';
export const orgName_councilOfEurope = 'Europos Taryba';
export const orgName_opec = 'OPEC';
export const orgFull_opec = 'Naftą eksportuojančių šalių organizacija';
export const orgName_gcc = 'Persijos įlankos bendradarbiavimo taryba';
export const orgName_sco = 'Šanchajaus bendradarbiavimo organizacija';
export const orgName_pif = 'Ramiojo vandenyno salų forumas';
const ORG_GEN = {
  'Jungtinės Tautos': 'Jungtinių Tautų', 'Europos Sąjunga': 'Europos Sąjungos', 'Afrikos Sąjunga': 'Afrikos Sąjungos', 'Arabų lyga': 'Arabų lygos',
  'Šiaurės Taryba': 'Šiaurės Tarybos', 'Tautų Sandrauga': 'Tautų Sandraugos', 'Europos Taryba': 'Europos Tarybos',
  'Persijos įlankos bendradarbiavimo taryba': 'Persijos įlankos bendradarbiavimo tarybos', 'Šanchajaus bendradarbiavimo organizacija': 'Šanchajaus bendradarbiavimo organizacijos',
  'Ramiojo vandenyno salų forumas': 'Ramiojo vandenyno salų forumo',
};
const orgGen = (name) => ORG_GEN[name] ?? name;
// „šalis narė“ pagal skaičių ir linksnį.
const members = (k, kase = 'nom') => by(k, ...{ nom: ['šalis narė', 'šalys narės', 'šalių narių'], acc: ['šalį narę', 'šalis nares', 'šalių narių'] }[kase]);

export const organisationsTitle = 'Tarptautinės organizacijos ir jų narės · World Survey';
export const organisationsH1 = 'Tarptautinės organizacijos';
export const organisationsDeck = ({ n }) => `${cnt(n, 'organizacija')} ir joms priklausančios šalys`;
export const organisationsDesc = ({ n, names, tier }) => tierOf(tier, [5, 3].map((k) => `${int(n)} ${by(n, 'tarptautinės organizacijos', 'tarptautinių organizacijų', 'tarptautinių organizacijų')} šalys narės: ${and(names.slice(0, k))}. Kiekvienas sąrašas atitinka pačios organizacijos narių skaičių.`));
export const organisationsHead = ({ n }) => `Organizacijų rodyklė · ${cnt(n, 'lapas')}`;
export const organisationsLead = ({ n, total, date }) => `Šis atlasas stebi narystę ${int(n)} ${by(n, 'tarptautinėje organizacijoje', 'tarptautinėse organizacijose', 'tarptautinių organizacijų')} tarp savo ${total} šalių. Sąrašai – kaip jie įrašyti Wikidata ${F.date(date)}, ir kiekvienas skelbiamas tik tada, kai narių skaičius sutampa su pačios organizacijos narių sąrašu.`;
export const organisationsSecond = 'Kiekviena organizacija atveria puslapį su jos šalimis narėmis, jų sostinėmis, gyventojų skaičiumi ir plotu. Organizacijos, kurių įrašas Wikidata nesutampa su jų pačių sąrašu, nerodomos, kol jis nesutaps.';
export const organisationsSection = 'Visos organizacijos';
export const mostMembersFirst = 'nuo daugiausia narių';
export const organisationMembers = ({ k }) => cnt(k, 'narė');
export const organisationSub = ({ full, regions }) => (full ? `${full}: ${regions}` : regions);
export const organisationTitle = ({ name, k, tier }) => tierOf(tier, [`${name}: ${int(k)} ${members(k)} · World Survey`, `${name}: šalys narės · World Survey`, `${name} · World Survey`]);
export const organisationDesc = ({ name, full, k, total, byRegion, first, tier }) => tierOf(tier, [
  `${full ? `${orgGen(name)} (${full})` : orgGen(name)} šalys narės (${k}): ${first}. Su kiekvienos šalies sostine, gyventojų skaičiumi ir plotu.`,
  `${full ? `${orgGen(name)} (${full})` : orgGen(name)} šalys narės (${k}) tarp ${total} šalių: ${regionCounts(byRegion)}.`,
  `${orgGen(name)} šalys narės (${k}), su kiekvienos sostine, gyventojų skaičiumi ir plotu.`,
]);
export const organisationHead = ({ k }) => `Organizacija · ${int(k)} ${members(k)}`;
export const organisationDeck = ({ full, k, date }) => `${full ? `${full} · ` : ''}${int(k)} ${members(k)}, kaip įrašyta Wikidata ${F.date(date)}`;
export const cellMemberCountries = 'Šalys narės';
export const organisationLead = ({ name, full, k, total, byRegion }) => `${full ? `${name} (${full})` : name} turi ${int(k)} ${members(k, 'acc')} iš ${total} šio atlaso šalių: ${inRegions(byRegion)}.`;
export const organisationSource = ({ date }) => `Narystė – kaip įrašyta Wikidata ${F.date(date)}; skaičius sutampa su pačios organizacijos narių sąrašu.`;
export const organisationSection = ({ name, k }) => `${int(k)} ${orgGen(name)} ${members(k)}`;
export const organisationCaption = ({ wc, wb }) => `Narystė: Wikidata (teiginys P463), CC0 1.0, kaip gauta; metai nenurodyti. Sostinė ir plotas: ${wc}. Gyventojai: Pasaulio bankas, naujausia reikšmė (metai – prie kiekvieno skaičiaus), ${wb}.`;
export const organisationShares = ({ name }) => `Organizacijos, kurių narės sutampa su ${orgGen(name)} narėmis`;
export const organisationSharesNone = 'Kitos organizacijos';
export const organisationShared = ({ k }) => `${int(k)} ${by(k, 'bendra', 'bendros', 'bendrų')}`;
export const organisationWhat = ({ qid }) => `Narystė (teiginys P463, elementas ${qid})`;
export const organisationWhatAll = 'Narystė (teiginys P463)';

// ---------- Dviejų kaimynių palyginimai ----------
// a ir b – dvi šalys; vienas rodiklis – { hi, lo, hv, lv, yh, yl, r, d }. Būdvardžiai derinami su rodikliu
// („plotas … didesnis“, „ekonomika … didesnė“), ne su šalies pavadinimu.

const ratioKind = (r) => (r >= 1.995 ? 'times' : (r - 1) * 100 >= 0.05 ? 'pct' : 'equal');
// „34,2 mln. prieš 19,6 mln., 2025 m.“ arba „34,2 mln. 2025 m. prieš 19,6 mln. 2023 m.“, kai metai skiriasi (sakiniai jau
// deda skliaustus aplink).
const against = (vs, fmt) => (vs.yh === vs.yl ? `${fmt(vs.hv)} prieš ${fmt(vs.lv)}${vs.yh ? `, ${vs.yh} m.` : ''}` : `${fmt(vs.hv)} ${vs.yh} m. prieš ${fmt(vs.lv)} ${vs.yl} m.`);
const shared = (scope, placeA) => (scope === 'subregion' ? where(placeA, 'loc') : reg(placeA, 'loc'));

export const compareTitle = ({ a, b, tier }) => tierOf(tier, [': plotas, gyventojai ir ekonomika · World Survey', ': plotas ir gyventojai · World Survey', ' – palyginimas · World Survey', ' · World Survey', ''].map((t) => `${a.name} ir ${b.name}${t}`));
export function compareDesc({ a, b, popA, popB, areaA, areaB, km, full, tier }) {
  const who = `${a.name} (${popA != null ? `${figPeople(popA)} gyv., ` : ''}${figArea(areaA)}) ir ${b.name} (${popB != null ? `${figPeople(popB)} gyv., ` : ''}${figArea(areaB)})`;
  return tierOf(tier, [
    ...(full ? [
      `${who}: BVP, tankis, gyvenimo trukmė, ${int(km)}${NB}km tarp sostinių ir bendros kaimynės.`,
      `${who}: BVP, tankis, gyvenimo trukmė ir ${int(km)}${NB}km tarp sostinių.`,
    ] : [
      `${who}: plotas, ${int(km)}${NB}km tarp sostinių, kalbos, valiuta ir Pasaulio banko skaičiai.`,
      `${who}: plotas, ${int(km)}${NB}km tarp sostinių, kalbos ir valiuta.`,
    ]),
    `${who} greta, su metais ir šaltiniais.`,
    `${a.name} (${figArea(areaA)}) ir ${b.name} (${figArea(areaB)}): gyventojai, BVP ir ${int(km)}${NB}km tarp sostinių.`,
    `${a.name} ir ${b.name}: ${figArea(areaA)} prieš ${figArea(areaB)}, ${int(km)}${NB}km tarp sostinių.`,
  ]);
}
export const compareHead = 'Palyginimas · kaimynės sausumoje';
export const compareH1 = ({ a, b }) => `${G(a, 'html', true)} <i>ir</i> ${G(b, 'html')} <i>palyginimas</i>`;
export const compareDeck = ({ scope, placeA, placeB }) => `${scope ? `Dvi kaimynės ${esc(shared(scope, placeA))}` : `Kaimynės ${esc(reg(placeA, 'loc'))} ir ${esc(reg(placeB, 'loc'))}`}: gyventojai, žemė, ekonomika ir sostinės greta`;
export const compareCapital = ({ c }) => `Sostinė: ${c.capitalHtml}`;
export const compareMapCaption = ({ a, b, ringed, shared: any, centre }) => `Šalys (${a.html} ir ${b.html}) užbrūkšniuotos priešingomis kryptimis${ringed.length ? `, apskritimu apibrėžta: ${and(ringed.map((c) => c.html))}` : ''}; sostinės (${a.capitalHtml} ir ${b.capitalHtml}) pažymėtos trikampiais ir sujungtos punktyrine linija${any ? '; šalys, besiribojančios su abiem, užtamsintos' : ''}. Ortografinė projekcija, centras – <b>${centre}</b>; mastelio liniuotė tiksli šiame taške.`;
export const compareNoteUndrawn = ({ a, b, source }) => `${source} duomenyse nurodyta sausumos siena tarp ${G(a, 'html')} ir ${G(b, 'html')}; šiame žemėlapyje nubrėžti 1:50m kontūrai jos nerodo.`;
export const compareNoteOutlying = ({ c }) => `Siena eina ${G(c, 'html')} teritorijoje, nutolusioje nuo pagrindinės šalies sausumos dalies.`;
export const compareBorder = ({ a, b, scope, placeA, placeB, km, seed }) => (scope
  ? vary(seed, [
      `${N(a, 'a', true)} ir ${N(b, 'a')} ${esc(shared(scope, placeA))} turi bendrą sausumos sieną, o atstumas tarp jų sostinių (${a.capitalHtml} ir ${b.capitalHtml}) – ${int(km)}${NB}km tiesia linija.`,
      `${N(a, 'a', true)} ir ${N(b, 'a')} – kaimynės ${esc(shared(scope, placeA))}; jų sostinės, ${a.capitalHtml} ir ${b.capitalHtml}, nutolusios viena nuo kitos ${int(km)}${NB}km tiesia linija.`,
      `${cap(esc(shared(scope, placeA)))} ${N(a, 'a')} ir ${N(b, 'a')} turi bendrą sausumos sieną; tiesia linija tarp jų sostinių – ${int(km)}${NB}km (${a.capitalHtml} ir ${b.capitalHtml}).`,
    ])
  : `${N(a, 'a', true)} (${esc(reg(placeA, 'loc'))}) ir ${N(b, 'a')} (${esc(reg(placeB, 'loc'))}) turi bendrą sausumos sieną; jų sostinės, ${a.capitalHtml} ir ${b.capitalHtml}, nutolusios viena nuo kitos ${int(km)}${NB}km tiesia linija.`);
const areaFig = (area, source) => `${figArea(area.hv)} prieš ${figArea(area.lv)}, ${source}`;
const covers = (area) => `${N(area.hi, 'html', true)} užima ${ratioKind(area.r) === 'times' ? figTimes(area.r) : figMore(area.r)} didesnį plotą nei ${N(area.lo, 'html')}`;
export const compareSizeOnly = ({ area, gone, noFigures, source }) => `${covers(area)} (${areaFig(area, source)}). Pasaulio bankas neskelbia ${list(G, gone, 'html')} gyventojų skaičiaus${noFigures ? ' ir BVP' : ''}, todėl šalių negalima palyginti pagal gyventojus${noFigures ? ', tankį ar ekonomiką' : ' ar tankį'}.`;
export function compareLargerBoth({ area, pop, source, seed }) {
  const kA = ratioKind(area.r), kP = ratioKind(pop.r);
  const aPart = kA === 'times' ? `${figTimes(area.r)} didesnis plotas` : kA === 'pct' ? `${figMore(area.r)} didesnis plotas` : 'toks pat plotas';
  const pPart = kP === 'times' ? `${figTimes(pop.r)} daugiau gyventojų` : kP === 'pct' ? `${figMore(pop.r)} daugiau gyventojų` : 'tiek pat gyventojų';
  const popFig = `${against(pop, figPeople)}, Pasaulio bankas`;
  const both = agree(area.hi.iso3, area.hi.name, ['ir didesnis, ir gausesnis gyventojų', 'ir didesnė, ir gausesnė gyventojų', 'ir didesni, ir gausesni gyventojų', 'ir didesnės, ir gausesnės gyventojų']);
  return vary(seed, [
    `${N(area.hi, 'html', true)} pranoksta kaimynę abiem atžvilgiais: ${aPart} (${areaFig(area, source)}) ir ${pPart} (${popFig}).`,
    `${N(area.hi, 'html', true)} – ${both}: ${aPart} (${areaFig(area, source)}) ir ${pPart} (${popFig}).`,
  ]);
}
export const compareLargerSplit = ({ area, pop, source }) => `${covers(area)} (${areaFig(area, source)}), bet ${N(pop.hi, 'html')} turi ${ratioKind(pop.r) === 'times' ? figTimes(pop.r) : figMore(pop.r)} daugiau gyventojų: ${against(pop, figPeople)} (Pasaulio bankas).`;
export function compareGdpPerCapita({ vs }) {
  const k = ratioKind(vs.r), fig = `${against(vs, figUsd)} (Pasaulio bankas, einamaisiais JAV doleriais)`;
  return k === 'times' ? `${G(vs.hi, 'html', true)} BVP vienam gyventojui ${figTimes(vs.r)} didesnis nei ${G(vs.lo, 'html')}: ${fig}.`
    : k === 'pct' ? `BVP vienam gyventojui ${figMore(vs.r)} didesnis ${L(vs.hi, 'html')}: ${fig}.`
      : `BVP vienam gyventojui abiejose šalyse vienodas: ${fig}.`;
}
export function compareGdp({ vs }) {
  const fig = `BVP ${against(vs, figUsd)} (Pasaulio bankas, einamaisiais JAV doleriais)`;
  return ratioKind(vs.r) === 'times' ? `${G(vs.hi, 'html', true)} ekonomika ${figTimes(vs.r)} didesnė nei ${G(vs.lo, 'html')}: ${fig}.`
    : `${G(vs.hi, 'html', true)} ekonomika didesnė ${figMore(vs.r)}: ${fig}.`;
}
export const compareNoGdp = ({ c }) => `Pasaulio bankas neskelbia ${G(c, 'html')} BVP.`;
export const compareOldGdp = ({ c, year }) => `Naujausias Pasaulio banko ${G(c, 'html')} BVP skaičius – ${year} m., per senas, kad būtų lyginamas.`;
export const compareLife = ({ vs }) => `Tikėtina gyvenimo trukmė gimstant ${L(vs.hi, 'html')} ${fixed(vs.d, 1)}${NB}metų ilgesnė: ${against(vs, (x) => `${fixed(x, 1)}${NB}metų`)} (Pasaulio bankas).`;
export const compareDensity = ({ vs }) => `${L(vs.hi, 'html', true)} gyventojų tankis ${ratioKind(vs.r) === 'times' ? figTimes(vs.r) : figMore(vs.r)} didesnis: ${dens(vs.hv)} prieš ${dens(vs.lv)}${NB}žm./km².`;
export const compareOnlyEachOther = 'Kiekviena jų – vienintelė kitos kaimynė sausumoje.';
export const compareOnlyNeighbour = ({ single, other, n }) => `${N(other, 'html', true)} – vienintelė ${G(single, 'html')} kaimynė sausumoje; ${N(other, 'html')} ribojasi su ${cnt(n, 'šalis', 'ins')}.`;
const outside = (others) => `${and(others.map((c) => I(c, 'html')))}, ${others.length === 1 ? 'kurios' : 'kurių'} nėra tarp 195 šio atlaso šalių`;
export const compareShared = ({ shared: items, others }) => `Abi taip pat ribojasi su ${list(I, items, 'a')}${others.length ? `, taip pat su ${outside(others)}` : ''}.`;
export const compareNoShared = ({ a, b, na, nb, others }) => (others.length
  ? `Abi taip pat ribojasi su ${outside(others)}; tarp 195 šalių kitų bendrų kaimynių jos neturi.`
  : `Kitų bendrų kaimynių jos neturi: ${N(a, 'html')} dar ribojasi su ${cnt(na, 'šalis', 'ins')}, o ${N(b, 'html')} – su ${int(nb)}.`);
export const compareGlance = 'Trumpai';
export const findTheOnGlobe = ({ c }) => `Rask ${A(c, 'html')} gaublyje`;
export const glanceCapitalsApart = 'Atstumas tarp sostinių';
export const glanceShared = 'Bendros kaimynės';
export const glanceLargerArea = 'Didesnis plotas';
export const glanceMorePeople = 'Daugiau gyventojų';
export const glanceLargerEconomy = 'Didesnė ekonomika';
export const glanceLongerLife = 'Ilgesnė gyvenimo trukmė';
export const compareEqual = 'Vienodai';
export const compareAboutEqual = 'Maždaug vienodai';
export const compareNotCompared = 'nelyginama';
export const compareSideBySide = 'Greta';
export const compareSideBySideSub = 'didesnis skaičius paryškintas';
export const compareTableCaption = ({ minYear, source }) => `Pasaulio banko skaičiai – naujausi kiekvienos šalies, metai nurodyti prie kiekvieno; senesnis nei ${minYear} m. skaičius rodomas, bet nelyginamas. Plotas, kaimynės sausumoje, sostinės, kalbos ir valiutos: ${source}, metų nenurodo. Tankis – gyventojų skaičius, padalytas iš ploto.`;
export const colDifference = 'Skirtumas';
export const compareSrcDensity = 'gyventojai ÷ plotas';
export const compareSrcWbUsd = 'Pasaulio bankas, einamaisiais JAV doleriais';
const TIMES = { population: 'daugiau gyventojų', area: 'didesnis', density: 'tankiau', gdp: 'didesnis', gdpPerCapita: 'didesnis' };
export function compareBy({ key, vs }) {
  if (key === 'lifeExpectancy') return `${fixed(vs.d, 1)}${NB}metų ilgesnė`;
  if (key === 'neighbours') return `${vs.d} daugiau`;
  return `${ratioKind(vs.r) === 'times' ? figTimes(vs.r) : figMore(vs.r)} ${TIMES[key]}`;
}
export const compareNoFigureFor = ({ countries }) => `nėra ${list(G, countries, 'html')} skaičiaus`;
export const compareTooOld = ({ items }) => `nelyginama: ${and(items.map(({ c, year }) => `${G(c, 'html')} skaičius – ${year} m.`))}`;
export const compareYearsDiffer = ({ a, b }) => `metai skiriasi: ${a} ir ${b}`;
export const compareApart = 'atstumas tiesia linija';
export const compareInCommon = 'Bendra';
export const compareNoneInCommon = 'bendrų nėra';
export const compareSharedSub = ({ n }) => `${cnt(n, 'šalis')} ribojasi su abiem`;
export const compareWith = ({ hrefA, a, hrefB, b }) => `palygink su <a href="${hrefA}">${I(a, 'html')}</a> arba <a href="${hrefB}">${I(b, 'html')}</a>`;
export const compareMore = 'Daugiau palyginimų';
export const compareAllPairs = ({ n }) => `visos ${int(n)} ${noun(n, 'pora')}`;
export const compareNoOther = ({ c }) => `${N(c, 'html', true)} kitų kaimynių sausumoje neturi`;
export const compareOthers = ({ c, n }) => `${G(c, 'html', true)} palyginimai su ${n === 1 ? 'kita kaimyne' : 'kitomis kaimynėmis'}`;
export const compareFullPage = ({ c }) => `${c.name}: visas šalies puslapis`;
export const compareSrcMap = ({ link }) => `Sienos ir žemėlapis: ${link} 1:50m Admin 0 Countries per world-atlas <span>(viešoji sritis; paketas – ISC)</span>.`;
export const compareWcWhat = 'Pavadinimai, plotas, sausumos sienos, kalbos, valiutos ir sostinės';
export const compareSrcPositions = ({ wikidata }) => `Sostinių padėtys: Natural Earth 1:10m gyvenvietės <span>(viešoji sritis)</span>${wikidata ? '; Wikidata <span>(CC0 1.0)</span>' : ''}.`;
export const compareSrcWb = ({ link, licence, minYear }) => `Gyventojai, BVP, BVP vienam gyventojui ir gyvenimo trukmė: ${link}, naujausia kiekvienos šalies reikšmė su metais prie kiekvieno skaičiaus ${licence}. Skaičiai, senesni nei ${minYear} m., rodomi, bet nelyginami.`;
export const compareComputed = 'Tankį, skirtumus, atstumą tarp sostinių (didžiuoju apskritimu) ir bendras kaimynes World Survey apskaičiuoja iš šių šaltinių.';

// /compare/
export const compareIndexTitle = ({ n }) => `Šalių palyginimai: ${int(n)} ${noun(n, 'pora')} kaimynių · World Survey`;
export const compareIndexDesc = ({ n, tier }) => tierOf(tier, [`Visų ${int(n)} sausuma besiribojančių šalių porų palyginimai greta: gyventojai, plotas, BVP, gyvenimo trukmė ir atstumas tarp sostinių.`]);
export const compareIndexItemList = 'Kaimyninių šalių palyginimai';
export const comparePairName = ({ a, b }) => `${a.name} ir ${b.name}: palyginimas`;
export const compareIndexHead = ({ n }) => `Palyginimų rodyklė · ${cnt(n, 'pora')}`;
export const compareIndexH1 = 'Palygink kaimynines šalis';
export const compareIndexDeck = 'Dvi bendrą sieną turinčios šalys greta: gyventojai, žemė, ekonomika ir sostinės';
export const cellPairs = 'Poros';
export const cellWithNeighbour = 'Šalys su kaimyne sausumoje';
export const cellClosestCapitals = 'Artimiausios sostinės';
export const cellFarthestCapitals = 'Toliausios sostinės';
export const figKmNear = (km) => `${km < 10 ? fixed(km, 0) : int(km)}${NB}km`;
export const compareIndexP1 = ({ pairs, countries }) => `Kiekviena sausuma besiribojančių šalių pora turi savo palyginimą: ${cnt(pairs, 'pora')} tarp ${countries} šalių, turinčių bent vieną kaimynę sausumoje. Kiekviename puslapyje dvi šalys palyginamos pagal gyventojų skaičių, plotą, tankį, BVP, BVP vienam gyventojui ir gyvenimo trukmę, su kiekvieno skaičiaus metais ir šaltiniu, abiejų šalių žemėlapiu ir atstumu tarp sostinių.`;
export function compareIndexP2({ lopsided, pop, even, evenRatio, wide, wideRatio }) {
  const pair = (p) => `<a href="${p.href}">${p.a.html} ir ${p.b.html}</a>`;
  return `Pagal gyventojų skaičių labiausiai nelygi pora – ${pair(lopsided)}: ${L(pop.hi, 'html')} gyvena ${figTimes(pop.r)} daugiau žmonių (${against(pop, figPeople)}, Pasaulio bankas). Panašiausia pora – ${pair(even)}: ${ratioKind(evenRatio) === 'equal' ? 'lygiosios' : `skirtumas – ${figMore(evenRatio)}`}. Pagal plotą didžiausias skirtumas – ${pair(wide)}: ${figTimes(wideRatio)}.`;
}
export function compareIndexP3({ near, nearKm, far, farKm }) {
  const pair = (p) => `<a href="${p.href}">${p.a.html} ir ${p.b.html}</a>`;
  return `Arčiausiai viena kitos yra sostinės ${near.a.capitalHtml} ir ${near.b.capitalHtml} (${pair(near)}) – ${nearKm < 10 ? fixed(nearKm, 0) : int(nearKm)}${NB}km; toliausiai – ${far.a.capitalHtml} ir ${far.b.capitalHtml} (${pair(far)}), ${int(farKm)}${NB}km tiesia linija.`;
}
export const compareIndexSection = 'Visi palyginimai';
export const compareIndexOrder = 'pagal šalį, A–Ž';
export const compareVs = 'ir';
export const compareIndexWcWhat = 'Sausumos sienos, pavadinimai ir plotas';
export const compareIndexSrcWb = ({ link, licence }) => `Gyventojai, BVP, BVP vienam gyventojui ir gyvenimo trukmė: ${link}, naujausia kiekvienos šalies reikšmė ${licence}.`;
export const compareIndexComputed = 'Santykius ir atstumus World Survey apskaičiuoja iš šių šaltinių.';

// ---------- Iš anksto sugeneruoti žaidimo puslapiai: nuorodos, sąrašai ir žymėjimas apie maršruto tekstą ----------

export const shellShareAlt = 'World Survey: šešėliuotas Europos ir Afrikos reljefo gaublys šalia žaidimo režimų lapų rodyklės';
export const shellPlainTitle = ({ title }) => title.replace(/ · World Survey$/, '');
export const shellGames = 'Žaidimai';
export const shellMoreGames = 'Daugiau žaidimų';
export const shellMeasures = 'Rodikliai';
export const shellOtherMeasures = 'Kiti rodikliai';
export const shellCourseByRegion = 'Kursas pagal regionus';
export const shellMoreCourse = 'Daugiau kurso';
export const shellLearn = 'Mokytis';
export const shellPlay = 'Žaisti';
export const shellExplore = 'Tyrinėti';
export const shellMoreLessons = 'Daugiau pamokų';
const CHOOSER = { flags: 'vėliavų žaidimai', capitals: 'sostinių žaidimai', higherlower: '„Daugiau ar mažiau“ žaidimai' };
const CHOOSER_GEN = { flags: 'vėliavų žaidimų', capitals: 'sostinių žaidimų', higherlower: '„Daugiau ar mažiau“ žaidimų' };
export const shellChooserGames = ({ which }) => cap(CHOOSER[which]);
export const shellChooserMore = ({ which }) => `Daugiau ${CHOOSER_GEN[which]}`;
export const shellChooserAll = ({ which }) => `Visi ${CHOOSER[which]}`;
export const shellAllCountries = 'Visos 195 šalys';
export const shellListsAndRankings = 'Sąrašai ir reitingai';
export const shellCompareNeighbours = 'Palygink kaimynines šalis';
export const shellSiteMap = 'Svetainės žemėlapis: visi puslapiai';
export const shellAllGames = 'Visi žaidimai';
export const shellPlayWorldSurvey = 'Žaisti World Survey';
export const homeLanguages = 'Kalbos pagal šalis';
export const homeCurrencies = 'Valiutos pagal šalis';
export const homeOrganisations = 'Tarptautinės organizacijos';
export const shellMoreOn = ({ place }) => `Daugiau apie ${reg(place, 'acc')}`;
export const shellRegionFacts = ({ place }) => `${reg(place, 'gen')} šalys: žemėlapis ir faktai`;
export const shellAllWorld = ({ h1 }) => `${h1}: visos 195 šalys`;
export const shellWholeCourse = ({ total }) => `Lauko kursas: visos ${int(total)} ${noun(total, 'pamoka')}`;
export const shellAllCountriesAZ = ({ n }) => `Visos ${int(n)} ${noun(n, 'šalis')} nuo A iki Ž`;
export const shellCapitalsOf = ({ n, place }) => `${int(n)} ${reg(place, 'gen')} ${noun(n, 'sostinė')}`;
export const shellFlagsOf = ({ n, place }) => `${int(n)} ${reg(place, 'gen')} ${noun(n, 'vėliava')}`;
export const shellCountriesOf = ({ n, place }) => `${int(n)} ${reg(place, 'gen')} ${noun(n, 'šalis')}`;
export const shellCourseRegion = ({ lessons, countries }) => `: ${cnt(lessons, 'pamoka')}, ${cnt(countries, 'šalis')}`;
export const shellLessons = ({ n }) => cnt(n, 'pamoka');
export function quizAbout({ mode }) {
  if (['find', 'name'].includes(mode)) return 'Pasaulio šalys';
  if (['capitals', 'capitalquiz'].includes(mode)) return 'Sostinės';
  if (['flagquiz', 'lookalikes', 'flagblitz', 'flags', 'flagmatch'].includes(mode)) return 'Pasaulio vėliavos';
  if (mode === 'higherlower') return 'Šalių statistika';
  return 'Pasaulio geografija';
}
export const courseAbout = 'Pasaulio šalys';
export const courseSectionDesc = ({ lessons, countries, place }) => `${cnt(lessons, 'pamoka')} apie ${int(countries)} ${reg(place, 'gen')} ${noun(countries, 'šalis', 'acc')}.`;
export const gameGenres = 'Mokomasis, viktorina, geografija';
export const gamePlatform = 'Interneto naršyklė';
export const gameOs = 'Bet kuri';

// Pamokos puslapis. lesson – jos pavadinimas, countries – šalys, kurias ji moko.
export const lessonTitle = ({ lesson, n, tier }) => tierOf(tier, [`${lesson}: išmok ${cnt(n, 'šalis', 'acc')} · World Survey`, `${lesson}: ${cnt(n, 'šalis')} · World Survey`]);
export function lessonDesc({ number, total, countries, tier }) {
  const lead = `${number} pamoka iš ${total}: ${and(countries.map((c) => c.name))}.`;
  return tierOf(tier, [
    ' Išmok, kur yra kiekviena šalis, kokia jos vėliava ir sostinė, 3D gaublyje, tada rask ir įvardyk jas.',
    ' Išmok, kur yra kiekviena šalis, kokia jos vėliava ir sostinė, 3D gaublyje.',
    ' Išmok jas 3D gaublyje.',
    '',
  ].map((t) => lead + t));
}
// group – pamokos grupės pavadinimas lietuviškai, groupEn – angliškai; „More countries“ – regiono šalys.
export function lessonIntro({ number, total, countries, group, groupEn, place }) {
  const of = groupEn === 'More countries' ? reg(place, 'gen') : placeCase(groupEn, group, 'gen');
  const k = countries.length;
  return `World Survey lauko kurso ${number} pamoka iš ${total} supažindina su ${int(k)} ${of} ${noun(k, 'šalis', 'ins')}: ${and(countries.map((c) => I(c)))}. Susipažink su kiekviena 3D gaublyje kartu su jos vėliava ir sostine, tada rask ir įvardyk jas; neatspėtos šalies paklausiama dar kartą, kol pamoka nesibaigė.`;
}
export const lessonCountriesHeading = 'Šios pamokos šalys';
export const lessonCapital = ({ c }) => `, sostinė ${c.capitalHtml}`;
export const lessonTeaches = ({ countries }) => `Kur gaublyje yra ${and(countries.map((c) => N(c)))}, kartu su jų vėliavomis ir sostinėmis`;
export const lessonPrevious = ({ lesson }) => `Ankstesnė pamoka: ${lesson}`;
export const lessonNext = ({ lesson }) => `Kita pamoka: ${lesson}`;
export const lessonRegionAll = ({ h1, n }) => `${h1}: visos ${int(n)} ${noun(n, 'pamoka')}`;

// Šalies puslapis atlase atsako į klausimą, kurį lietuviškai rašo ieškantis: „Kur yra Kuba?“ (vardininkas).
export const atlasH1 = ({ c }) => `Kur yra ${c.name}?`;
export const atlasTitle = ({ c, tier }) => tierOf(tier, [
  `Kur yra ${c.name}? Žemėlapis 3D gaublyje · World Survey`,
  `Kur yra ${c.name}? Žemėlapis 3D gaublyje`,
  `Kur yra ${c.name}? · World Survey`,
  `Kur yra ${c.name}?`,
]);
export const atlasDesc = ({ c, tier }) => tierOf(tier, [
  `Kur yra ${c.name}? Pamatyk šalį 3D reljefo gaublyje su apvestomis kaimynėmis, sostine${c.capital ? ` (${c.capital})` : ''} ir vėliava nemokamame World Survey atlase.`,
  `Kur yra ${c.name}? Pamatyk šalį 3D reljefo gaublyje su kaimynėmis, sostine ir vėliava nemokamame World Survey atlase.`,
  `Kur yra ${c.name}? Pamatyk šalį 3D reljefo gaublyje nemokamame World Survey atlase.`,
]);
// Okeanijos subregionai (Mikronezija, Australazija) po šalies pavadinimo skamba blogai, todėl sakoma „Okeanijoje“.
export function atlasIntro({ c, place }) {
  const w = !place.subregion || place.region === 'Oceania' ? reg(place, 'loc') : placeCase(place.subregion, place.subregionName, 'loc');
  return `${stop(`${N(c, 'text', true)} yra ${w}${c.capital ? `; sostinė – ${c.capital}` : ''}`)} Atidaryk šalį atlase ir pamatyk ją 3D reljefo gaublyje su apvestomis kaimynėmis arba skaityk visą šalies lapą su padėties žemėlapiu, vėliava, trumpais faktais ir reitingais.`;
}
export const atlasMore = ({ c }) => `Daugiau apie ${A(c)}`;
export const atlasCountryLink = ({ c }) => `${c.name}: žemėlapis, sostinė, vėliava ir faktai`;
export const atlasLesson = ({ number, lesson }) => `Išmok: ${number} pamoka, ${lesson}`;

// ---------- Svetainės žemėlapis ----------

export const siteMapTitle = 'Svetainės žemėlapis: visi puslapiai · World Survey';
export const siteMapH1 = 'Svetainės žemėlapis';
export const siteMapDeck = 'Visi World Survey puslapiai – vienos nuorodos atstumu';
export const siteMapPages = ({ n }) => cnt(n, 'puslapis');
const countryPages = (n) => `${int(n)} ${by(n, 'šalies puslapis', 'šalių puslapiai', 'šalių puslapių')}`;
export const siteMapDesc = ({ lessons, countries, lists, comparisons, languages, currencies, organisations }) => `Visi World Survey puslapiai: žaidimai, ${cnt(lessons, 'pamoka')}, ${countryPages(countries)}, ${cnt(lists, 'sąrašas')}, ${cnt(comparisons, 'palyginimas')}, ${cnt(languages, 'kalba')}, ${cnt(currencies, 'valiuta')} ir ${cnt(organisations, 'organizacija')}.`;
export const siteMapDescShort = ({ lessons, countries, lists, comparisons }) => `Visi World Survey puslapiai vienoje vietoje: žaidimai, ${cnt(lessons, 'pamoka')}, ${countryPages(countries)}, ${cnt(lists, 'sąrašas')} ir ${int(comparisons)} kaimyninių šalių ${noun(comparisons, 'palyginimas')}.`;
// „į visus World Survey puslapius (1 141)“: skaičius skliaustuose, nes „visus“ nesiderina su 1, 21, 1 141.
const allPages = (n) => `visus World Survey puslapius (${int(n)})`;
export const siteMapLead = ({ pages, countries, lessons }) => `Šiame puslapyje – nuorodos į ${allPages(pages)}: į kiekvienos iš ${countries} šalių puslapį, žaidimus ir viktorinas pagal regionus, ${int(lessons)} lauko kurso ${noun(lessons, 'pamoka', 'acc')}, sąrašus, kaimyninių šalių palyginimus ir kalbų, valiutų bei tarptautinių organizacijų puslapius.`;
export const siteMapLeadShort = ({ pages, countries, lessons }) => `Šiame puslapyje – nuorodos į ${allPages(pages)}: į kiekvienos iš ${countries} šalių puslapį, žaidimus ir viktorinas pagal regionus, ${int(lessons)} lauko kurso ${noun(lessons, 'pamoka', 'acc')}, sąrašus ir kaimyninių šalių palyginimus.`;
export const siteMapXml = ({ href }) => `Paieškos sistemos tą patį sąrašą skaito iš <a href="${href}">sitemap.xml</a>.`;
export const siteMapSection_countries = 'Šalys nuo A iki Ž';
export const siteMapSection_regions = 'Šalys pagal regionus';
export const siteMapSection_games = 'Žaidimai';
export const siteMapSection_regionQuizzes = 'Viktorinos pagal regionus';
export const siteMapSection_course = 'Lauko kursas';
export const siteMapSection_lists = 'Sąrašai';
export const siteMapSection_compare = 'Kaimynių palyginimai';
export const siteMapSection_languages = 'Kalbos';
export const siteMapSection_currencies = 'Valiutos';
export const siteMapSection_organisations = 'Tarptautinės organizacijos';
export const siteMapHome = 'Pradžia: visi žaidimai';
export const siteMapCountries = 'Visos šalys pagal regionus';
export const siteMapComparisons = 'Visi palyginimai';
export const siteMapLanguages = 'Visos kalbos pagal šalių skaičių';
export const siteMapCurrencies = 'Visos valiutos pagal šalių skaičių';
export const siteMapOrganisations = 'Visos organizacijos ir jų narės';
export const siteMapLesson = ({ number, lesson }) => `${number} pamoka: ${lesson}`;
