// World Survey : le texte français des pages statiques (France, vouvoiement) : fiches pays, listes,
// comparaisons, pages des langues, des monnaies et des organisations, plan du site et pages du jeu
// pré-rendues. Same exports as tools/i18n/en.mjs; the contract is tools/i18n/README.md and
// `node tools/i18n/check.mjs fr` compares the two.
//
// GLOSSAIRE : the game catalog's glossary (src/i18n/fr.js) holds here too. Added for the pages:
//   sheet                    feuille (« Feuille 12 sur 195 », « Feuille suivante », « Index des feuilles »)
//   country page             fiche pays ; this atlas = cet atlas
//   locator map              carte de localisation
//   island country           pays insulaire (the game also says « État insulaire »)
//   landlocked               sans accès à la mer ; pays enclavé in titles ; doubly landlocked = doublement enclavé
//   land border, neighbour   frontière terrestre, voisin terrestre
//   main landmass            territoire principal ; outlying = à l’écart du territoire principal
//   area (not one of the 195) territoire
//   World Bank               Banque mondiale ; current US$ = dollars US courants
//   figure, value            chiffre, valeur ; indicator = indicateur ; rank = rang ; ranking = classement
//   latest value             dernière valeur ; retrieved = consulté le … ; the source gives no year = sans année
//   median                   médiane
//   currency                 monnaie ; demonym = gentilé ; calling code = indicatif téléphonique
//   list                     liste ; « Pays par … » names a ranking, « Classement par … » links to one
//   Mode names               as in the game: Plus ou moins, Situer la capitale, Quiz drapeaux, Drapeaux jumeaux
//
// CONVENTIONS
//   Ordinals are written « 1er », « 2e », « 12e » (plain e, no superscript) everywhere: « 12e sur 194 ».
//   Figures above a million read « 34,2 millions », « 1,44 milliard »; a trillion is « 1 000 milliards ».
//   A country in a sentence takes its article, preposition and agreement from src/i18n/grammar/fr.js:
//   « la France », « du Pérou », « aux États-Unis », « Cuba est … », « les États-Unis ont … ». Where a form
//   would be doubtful (« de » in front of a capital, an adjective agreed with an article-less name) the
//   sentence is built to need none: « sa capitale, Lima », « un pays bordé par … », « le pays ».
//   \u202f before ; ! ?, \u00a0 before : and inside « », \u00a0 between a number and its unit.
import { formatters } from './format.mjs';
import {
  nomCountry, ofCountry, inCountry, toCountry, isPluralCountry, countryGrammar, agree, ofPlace, inPlace, nomPlace, isPluralPlace, upperFirst,
  demonymOf, waterLabel, inWater, peakName, withArticle, ofNoun, elideDe,
} from '../../src/i18n/grammar/fr.js';

const F = formatters('fr');
const { int, fixed } = F;
const et = F.list;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Grammaire et petits outils (non exportés) ----------

// A country with the words French puts in front of it. `text` is what to print: c.name, c.html or c.a.
const le = (c, text = c.name) => nomCountry(c.iso3, c.name, () => text);
const Le = (c, text = c.name) => upperFirst(le(c, text));
const du = (c, text = c.name) => ofCountry(c.iso3, c.name, () => text);
const au = (c, text = c.name) => inCountry(c.iso3, c.name, () => text);
const face = (c, text = c.name) => toCountry(c.iso3, c.name, () => text);
const leA = (c) => le(c, c.a);
const LeA = (c) => Le(c, c.a);
const leH = (c) => le(c, c.html);
const LeH = (c) => Le(c, c.html);
const duA = (c) => du(c, c.a);
const duH = (c) => du(c, c.html);
const auA = (c) => au(c, c.a);
const auH = (c) => au(c, c.html);
// A country that has no page arrives with `a` equal to `html`: either way the article stays outside the link.
const nm = (c, html) => (html ? c.html : c.name);
const leNm = (c, html) => le(c, nm(c, html));
const LeNm = (c, html) => Le(c, nm(c, html));
// The verb of a country as subject (« la France est », « les États-Unis sont ») and of a list of them.
const pl = (c) => isPluralCountry(c.iso3, c.name);
const vb = (c, one, many) => (pl(c) ? many : one);
const vbs = (list, one, many) => (list.length > 1 || (list[0] && pl(list[0])) ? many : one);
// Lists of countries with their articles: « le Chili, la Bolivie et les États-Unis », as links or as text.
const lesA = (list, start = false) => et(list.map((c, i) => (start && i === 0 ? LeA(c) : leA(c))));
const lesNoms = (list, start = false) => et(list.map((c, i) => (start && i === 0 ? Le(c) : le(c))));
const desA = (list) => et(list.map((c) => duA(c)));
// « celle du Tchad », « celles du Tchad et du Niger »: the size of one or several countries.
const celleDe = (list) => `${list.length > 1 ? 'celles' : 'celle'} ${desA(list)}`;
// An adjective or a participle agreed with one country, or with several: masculine plural unless all are feminine.
const acc = (list, forms) => (list.length === 1 ? agree(list[0].iso3, list[0].name, forms) : list.every((c) => countryGrammar(c.iso3, c.name).gender === 'f') ? forms[3] : forms[2]);
// A highest point arrives escaped and under its English label: « Mount Logan » reads « mont Logan ».
const unesc = (s) => String(s).replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const sommet = (escaped) => esc(peakName(unesc(escaped)));
const kind = (c) => (c.iso3 === 'VAT' || c.iso3 === 'PSE' ? 'État' : 'pays');
const ceKind = (c) => (kind(c) === 'État' ? 'cet État' : 'ce pays');

// Where a country is: its subregion, or its region when the subregion would repeat its own name.
const ofWhere = (p) => (p.useRegion ? ofPlace(p.region, p.regionName) : ofPlace(p.subregion, p.subregionName));
const inWhere = (p) => (p.useRegion ? inPlace(p.region, p.regionName) : inPlace(p.subregion, p.subregionName));
const ofRegion = (p) => ofPlace(p.region, p.regionName);
const inRegion = (p) => inPlace(p.region, p.regionName);
const theRegion = (p) => nomPlace(p.region, p.regionName);
const manyRegion = (p) => isPluralPlace(p.region, p.regionName);

const vary = (seed, list) => list[seed % list.length];
// A unit after a decimal figure: French keeps the singular below 2 (« 0,75 enfant », « 2,10 enfants »).
const unit = (v, digits, one, many) => (Math.abs(Number(Number(v).toFixed(digits))) < 2 ? one : many);
const tierOf = (tier, list) => list[tier ?? 0] ?? '';
const WORDS = ['aucun', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];
// A small number in words; `fem` in front of a feminine noun (« une langue », « aucune frontière »).
const count = (n, fem = false) => (n >= 0 && n <= 10 ? (fem && n <= 1 ? ['aucune', 'une'][n] : WORDS[n]) : int(n));
// « 1er », « 2e », « 12e »: the one written form of an ordinal on these pages.
const ord = (n) => (n === 1 ? '1er' : `${int(n)}e`);
// « plus grand », « 2e plus grand »: a superlative with its place.
const nth = (n, word) => (n === 1 ? word : `${ord(n)} ${word}`);
const more = (n, one, many) => (n > 1 ? many : one);
const nPays = (n) => `${int(n)} pays`;
const pct = (v, d = 1) => F.percent(v, d);
// « 3 novembre 2026 », and « 1er novembre 2026 ».
const jour = (iso) => String(F.date(iso)).replace(/^1 /, '1er ');
const HEMI = { Northern: 'Nord', Southern: 'Sud', Eastern: 'Est', Western: 'Ouest' };
const hemi = (k) => HEMI[k] ?? k;
// Licences and scales arrive in English from the data.
const licence = (text) => String(text).replace(/public domain/g, 'domaine public');
// « 34,2 millions », « 1,44 milliard »: a figure in words, plural from two upward.
const mot = (value, digits, word) => `${fixed(value, digits)}\u00a0${Number(value.toFixed(digits)) >= 2 ? `${word}s` : word}`;

// ---------- Les chiffres et leur unité ----------

// figPeople(value): a count of people in words above a million, on title blocks and in sentences.
export function figPeople(n) {
  if (n == null) return '';
  if (n >= 1e9) return mot(n / 1e9, 2, 'milliard');
  if (n >= 1e7) return mot(n / 1e6, 1, 'million');
  if (n >= 1e6) return mot(n / 1e6, 2, 'million');
  return int(n);
}
// « 34,2 millions d’habitants », « 9 800 habitants ».
const habitants = (n) => `${figPeople(n)} ${n >= 1e6 ? 'd’habitants' : 'habitants'}`;
// figUsd(value): an amount in current US dollars, in words above a million. A trillion reads « 1 000 milliards ».
export function figUsd(n) {
  if (n == null) return '';
  if (n >= 1e12) return `${int(Math.round(n / 1e10) * 10)}\u00a0milliards de dollars`;
  if (n >= 1e9) return `${mot(n / 1e9, 1, 'milliard')} de dollars`;
  if (n >= 1e6) return `${mot(n / 1e6, 0, 'million')} de dollars`;
  return `${int(n)}\u00a0dollars`;
}
// figArea(km2): an area with its unit; two decimals under 10 km².
export const figArea = (a) => `${a < 10 ? fixed(a, 2) : int(a)}\u00a0km²`;
// figKm(km): a whole distance with its unit.
export const figKm = (km) => `${int(km)}\u00a0km`;
// figKm1(km): a distance between capitals; one decimal under 10 km.
export const figKm1 = (km) => (km < 10 ? `${fixed(km, 1)}\u00a0km` : `${int(km)}\u00a0km`);
// figSide(km): the side of a square, in metres under a kilometre (the smallest countries).
export const figSide = (km) => (km < 1 ? `${int(km * 1000)}\u00a0m` : `${fixed(km, 1)}\u00a0km`);
// figYears(value): years of life.
export const figYears = (v) => `${fixed(v, 1)}\u00a0ans`;
// figPct(value): a percentage with one decimal.
export const figPct = (v) => pct(v);
// figPerKm2(text): a density already printed as a number, with its unit (habitants au km²).
export const figPerKm2 = (text) => `${text}\u00a0hab./km²`;
// figLat(lat, digits) and figLng(lng, digits): a coordinate with its hemisphere letter (N, S, E, O).
export function figLat(lat, d = 1) {
  if (Math.abs(lat) < 0.005) return '0°';
  const dd = Math.abs(lat) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lat), dd)}°${lat >= 0 ? 'N' : 'S'}`;
}
// figLng(lng, digits): a longitude with E or O.
export function figLng(lng, d = 1) {
  if (Math.abs(lng) < 0.005) return '0°';
  const dd = Math.abs(lng) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lng), dd)}°${lng >= 0 ? 'E' : 'O'}`;
}
// figLatLng([lat, lng], digits): a point, latitude first.
export const figLatLng = ([lat, lng], d = 1) => `${figLat(lat, d)} ${figLng(lng, d)}`;
// figTimes(ratio): « 2,4 fois », « 24 fois », « 1 530 fois ».
export const figTimes = (r) => `${r >= 9.95 ? int(r) : fixed(r, 1).replace(/,0$/, '')}\u00a0fois`;
// figMore(ratio): how much larger as a percentage, « 18 % » or « 0,4 % ».
export const figMore = (r) => {
  const p = (r - 1) * 100;
  return p >= 0.95 ? pct(Math.round(p), 0) : pct(p, 1);
};

// ---------- Noms et mots communs à toutes les pages ----------

export const siteName = 'World Survey';
// The wordmark's label for screen readers, in the masthead of every static page.
export const wordmarkLabel = 'World Survey, accéder au jeu';
// The masthead: its name for screen readers, its first link and the button into the game.
export const mastLabel = 'Atlas';
export const navCountries = 'Pays';
export const navPlay = 'Jouer';
// The footer links of every static page, in order.
export const navLists = 'Listes';
export const navCompare = 'Comparer';
export const navLanguages = 'Langues';
export const navCurrencies = 'Monnaies';
export const navOrganisations = 'Organisations';
export const navLearn = 'Apprendre';
export const navAtlas = 'Atlas';
export const navAbout = 'À propos';
export const navSiteMap = 'Plan du site';
// The footer's contact link (an email address) and the link to /privacy/.
export const navContact = 'Contact';
export const navPrivacy = 'Confidentialité';
export const navApp = 'App iPhone';
// Buttons and links to the index pages.
export const navAllLists = 'Toutes les listes';
export const navAllLanguages = 'Toutes les langues';
export const navAllCurrencies = 'Toutes les monnaies';
export const navAllOrganisations = 'Toutes les organisations';
// { n }: the number of country pages. A button on lists and hubs.
export const navAllCountries = ({ n }) => `Les ${n} fiches pays`;
// { maker }: the maker's name as a link (HTML). The last line of every static page.
export const footNote = ({ maker }) => `World Survey, un jeu de géographie sur un globe 3D. Créé par ${maker}.`;
export const crumbsLabel = 'Fil d’Ariane';
export const sourcesHeading = 'Sources';
// Source names as the tables print them.
export const srcWb = 'Banque mondiale';
export const srcWc = 'world-countries';
export const noData = 'Pas de données';
export const noDataLower = 'pas de données';
// Between notes on one line: « Lima – Quito ; de capitale à capitale ».
export const noteSeparator = '\u202f; ';
// Column heads shared by the tables.
export const colFlag = 'Drapeau';
export const colCountry = 'Pays';
export const colMeasure = 'Indicateur';
export const colFigure = 'Valeur';
export const colWorld = 'Monde';
export const colRegion = 'Région';
export const colRank = 'Rang';
export const colAreaKm2 = 'Superficie (km²)';
// Word joiners (U+2060) keep the label on one line beside a long French heading on a phone.
export const sortAZ = 'A\u2060–\u2060Z';
// Labels of the facts on title blocks and in Quick facts.
export const labelCapital = 'Capitale';
export const labelPopulation = 'Population';
export const labelArea = 'Superficie';
export const labelNeighbours = 'Voisins';
export const labelRegion = 'Région';
export const labelLanguages = 'Langues';
export const labelCurrency = 'Monnaie';
export const labelDemonym = 'Gentilé';
export const labelCallingCode = 'Indicatif téléphonique';
export const labelDomain = 'Domaine internet';
export const labelIsoCodes = 'Codes ISO';
export const labelNativeNames = 'Nom officiel dans les langues locales';
// The measures of "How it compares", the comparison table and the list columns, one per id.
export const measure_population = 'Population';
export const measure_area = 'Superficie';
export const measure_gdp = 'PIB';
export const measure_gdpPerCapita = 'PIB par habitant';
export const measure_density = 'Densité de population';
export const measure_lifeExpectancy = 'Espérance de vie';
export const measure_urbanPct = 'Population urbaine';
export const measure_forestPct = 'Surface forestière';
export const measure_popGrowthPct = 'Croissance démographique';
export const measure_internetPct = 'Utilisateurs d’internet';
export const measure_fertility = 'Taux de fécondité';
export const measure_neighbours = 'Voisins terrestres';
// { rank, of }: a rank with the number ranked, as markup (« 12e <small>sur 194</small> »). Every ranked cell.
export const rankHtml = ({ rank, of }) => `${ord(rank)} <small>sur ${of}</small>`;
// { rank, of }: the same as plain text (« 12e sur 195 »), under the area in Quick facts.
export const rankText = ({ rank, of }) => `${ord(rank)} sur ${of}`;
// { fromBottom }: a place counted from the smallest (« le plus petit », « 3e plus petit »), beside the list of the smallest countries.
export const rankSmallest = ({ fromBottom }) => (fromBottom === 1 ? 'le plus petit' : `${ord(fromBottom)} plus petit`);
// { c }: alt text and caption of a flag. Country pages.
export const flagOf = ({ c }) => `Drapeau ${du(c)}`;
// { c }: alt text of a flag in running lists.
export const flagOfThe = ({ c }) => `Drapeau ${du(c)}`;
// { c }: the button that opens a country in the game's atlas. Text.
export const findOnGlobe = ({ c }) => `Trouver ${le(c)} sur le globe`;
// { a, b }: two countries as a link label or breadcrumb (« Pérou et Chili »). Text.
export const pairAnd = ({ a, b }) => `${a.name} et ${b.name}`;
// { a, b }: two countries as the short label of their comparison (« Pérou vs Chili »). Text.
export const pairVs = ({ a, b }) => `${a.name} vs ${b.name}`;
// { en }: a sea or ocean by its English name from Natural Earth. Map labels and antipodes. The table is in
// the grammar module; an unknown name comes back unchanged.
export const waterName = ({ en }) => waterLabel(en);
// { iso3, m, f }: the gentilé of a country, from the table of the grammar module (the data has English ones
// only). The Vatican has none in French: its row is left out. Without a code the data's own words are kept.
export function demonym({ iso3, m, f }) {
  const d = demonymOf(iso3);
  if (d) return d.m === d.f ? d.m : `${d.m} / ${d.f}`;
  if (iso3) return '';
  return m === f ? m : `${m} / ${f}`;
}
// { c }, { a, b }, { n, place }: the <title> of a locator map, read out by screen readers.
export const mapTitleCountry = ({ c }) => `Carte de localisation ${du(c)}`;
// { a, b }: the <title> of a comparison map. Text.
export const mapTitlePair = ({ a, b }) => `Carte de localisation ${du(a)} et ${du(b)}`;
// { n, place }: the <title> of a region map. Text.
export const mapTitleRegion = ({ n, place }) => `Carte des ${n} pays ${ofRegion(place)}`;

// ---------- Fiche pays : l’en-tête ----------

// { c, tier }: the page title, 60 characters at most; tiers drop facts from the tail.
export const countryTitle = ({ c, tier }) => tierOf(tier, ['\u00a0: carte, capitale, drapeau et chiffres clés', '\u00a0: carte, capitale, drapeau et chiffres', '\u00a0: carte, capitale et chiffres clés', '\u00a0: carte et chiffres clés', '\u00a0: chiffres clés', ''].map((t) => `${c.name}${t} · World Survey`));
// { c, population, year, area, island, landlocked, neighbours, neighbour, place, hasWorldBank, tier }: the meta
// description, 160 characters at most. Tiers 0 to 2 say what shape the country has and shorten the tail,
// 3 to 5 drop the shape, 6 is the lead alone. `neighbour` is the only land neighbour, when there is one.
export function countryDesc({ c, population, year, area, island, landlocked, neighbours: n, neighbour, place, hasWorldBank, tier }) {
  const facts = [];
  if (c.capital) facts.push(`capitale ${c.capital}`);
  if (population != null) facts.push(`${habitants(population)} (${year})`);
  facts.push(figArea(area));
  const lead = `${c.name}\u00a0: ${facts.join(', ')}.`;
  const shape = island ? `Pays insulaire ${ofWhere(place)}.`
    : landlocked ? `Sans accès à la mer, ${n} ${more(n, 'voisin terrestre', 'voisins terrestres')}.`
    : n ? (n === 1 ? `Frontière avec ${le(neighbour)}.` : `${n} voisins terrestres.`) : '';
  // World Bank figures are promised only when the page has some.
  const tails = hasWorldBank
    ? [' Carte de localisation, drapeau, classements et chiffres de la Banque mondiale, puis le pays à situer sur un globe 3D.', ' Carte, drapeau, classements et chiffres clés, puis le pays à situer sur un globe 3D.', ' Carte, drapeau et classements.']
    : [' Carte de localisation, drapeau, voisins et chiffres clés, puis le pays à situer sur un globe 3D.', ' Carte, drapeau et chiffres clés, puis le pays à situer sur un globe 3D.', ' Carte, drapeau et chiffres clés.'];
  const list = [];
  for (const withShape of [true, false]) for (const t of tails) list.push(`${lead}${withShape && shape ? ` ${shape}` : ''}${t}`);
  list.push(lead);
  return tierOf(tier, list);
}
// { c, hasPopulation }: what the country's share image shows, for og:image:alt. Text.
export const countryShareAlt = ({ c, hasPopulation }) => `${c.name} sur une feuille World Survey\u00a0: le drapeau, une carte de localisation${c.capital ? `, la capitale ${c.capital}` : ''}${hasPopulation ? ', la population' : ''} et la superficie`;

// ---------- Fiche pays : cartouche, carte et « En bref » ----------

// { n, total, place }: the sheet number in the title block (« Feuille 12 sur 195 · Europe »). Text.
export const countrySheet = ({ n, total, place }) => `Feuille ${n} sur ${total} · ${place.regionName}`;
// { c, inMap, tiny, hasNeighbours, centre }: the caption under the locator map (HTML). `centre` is the
// figure of the map centre, already printed. Written as a legend, so nothing agrees with the country's name.
export const countryMapCaption = ({ c, inMap, tiny, hasNeighbours, centre }) => `${inMap ? `En hachures${tiny ? ' et dans un cercle' : ''}, ${leH(c)}` : `Dans un cercle, ${leH(c)} (${kind(c)} trop petit pour les contours au 1:50\u202f000\u202f000 de cette carte)`}${c.capitalHtml ? `\u202f; le triangle indique ${c.capitalHtml}` : ''}${hasNeighbours ? '\u202f; les voisins terrestres sont en grisé' : ''}. Projection orthographique centrée sur <b>${centre}</b>\u202f; l’échelle graphique est exacte au centre.`;
// { c }: the name of the prose section for screen readers. Text.
export const aboutLabel = ({ c }) => `À propos ${du(c)}`;
export const quickFacts = 'En bref';

// ---------- Fiche pays : les paragraphes (HTML ; les pays sont des liens) ----------

// { c, place, seed }: an island country opens the page.
export const proseIsland = ({ c, place, seed }) => vary(seed, [
  `${LeH(c)} ${vb(c, 'est', 'sont')} un ${kind(c)} insulaire ${esc(ofWhere(place))}.`,
  `${LeH(c)} ${vb(c, 'est', 'sont')} un ${kind(c)} insulaire ${esc(ofWhere(place))}, sans frontière terrestre.`,
  `${upperFirst(kind(c))} insulaire ${esc(ofWhere(place))}, ${leH(c)} ne ${vb(c, 'partage', 'partagent')} aucune frontière terrestre avec un autre pays.`,
]);
// { c, near, km }: the nearest other capital to an island country's capital. `near` is that country.
export const proseNearestCapital = ({ c, near, km }) => `Parmi les capitales des 194 autres pays de cet atlas, la plus proche de ${vb(c, 'la sienne', 'la leur')}, ${c.capitalHtml}, est ${near.capitalHtml}, ${auA(near)}, à ${figKm(km)}.`;
// { c, place, neighbour }: a landlocked country inside one neighbour.
export const proseEnclaved = ({ c, place, neighbour }) => `${LeH(c)} ${vb(c, 'est', 'sont')} un ${kind(c)} ${esc(ofWhere(place))} sans accès à la mer, entièrement entouré par ${leA(neighbour)}.`;
// { c, place, neighbours, seed }: a landlocked country and its land neighbours.
export const proseLandlocked = ({ c, place, neighbours, seed }) => vary(seed, [
  `${LeH(c)} ${vb(c, 'est', 'sont')} un ${kind(c)} ${esc(ofWhere(place))} sans accès à la mer, bordé par ${lesA(neighbours)}.`,
  `${upperFirst(kind(c))} ${esc(ofWhere(place))} sans accès à la mer, ${leH(c)} ${vb(c, 'a', 'ont')} ${count(neighbours.length)} ${more(neighbours.length, 'voisin terrestre', 'voisins terrestres')}\u00a0: ${lesA(neighbours)}.`,
]);
// { c, place, others }: no land neighbour among the 195. `others` is true when it borders another area.
export const proseNoBorder = ({ c, place, others }) => (others
  ? `${LeH(c)} ${vb(c, 'est', 'sont')} un ${kind(c)} ${esc(ofWhere(place))} sans frontière terrestre avec un autre des 195 pays.`
  : `${LeH(c)} ${vb(c, 'est', 'sont')} un ${kind(c)} ${esc(ofWhere(place))} sans frontière terrestre.`);
// { c, place, neighbour, seed }: one land neighbour.
export const proseOneNeighbour = ({ c, place, neighbour, seed }) => vary(seed, [
  `${LeH(c)} ${vb(c, 'est', 'sont')} un ${kind(c)} ${esc(ofWhere(place))} qui n’a qu’un seul voisin terrestre\u00a0: ${leA(neighbour)}.`,
  `${LeH(c)} se ${vb(c, 'trouve', 'trouvent')} ${esc(inWhere(place))} et n’${vb(c, 'a', 'ont')} de frontière terrestre qu’avec ${leA(neighbour)}.`,
]);
// { c, place, neighbours, seed }: two or more land neighbours.
export const proseBordered = ({ c, place, neighbours, seed }) => vary(seed, [
  `${LeH(c)} ${vb(c, 'est', 'sont')} un ${kind(c)} ${esc(ofWhere(place))} bordé par ${lesA(neighbours)}.`,
  `${LeH(c)} se ${vb(c, 'trouve', 'trouvent')} ${esc(inWhere(place))} et ${vb(c, 'partage', 'partagent')} des frontières terrestres avec ${lesA(neighbours)}.`,
  `${upperFirst(esc(inWhere(place)))}, ${leH(c)} ${vb(c, 'a', 'ont')} ${count(neighbours.length)} voisins terrestres\u00a0: ${lesA(neighbours)}.`,
]);
// { c, others, sar, subject, html }: the neighbouring areas that are not among the 195, without a claim about
// their status. `subject` is 'it' or 'name' (the sentence starts with the country); `sar` is true for China's
// two special administrative regions. Paragraphs and the note under Neighbours (html) and Questions (text).
export function alsoBorders({ c, others, sar, subject, html }) {
  const start = subject === 'name' ? `${LeNm(c, html)} ${vb(c, 'a', 'ont')}` : `${upperFirst(ceKind(c))} a`;
  const names = et(others.map((x) => leNm(x, html)));
  return sar ? `${start} aussi une frontière avec ${names}, ses régions administratives spéciales.` : `${start} aussi une frontière avec ${names}.`;
}
// { tied }: no country has more land neighbours; `tied` are the countries with the same number.
export const proseMostNeighbours = ({ tied }) => (tied.length
  ? `Aucun pays de cet atlas n’a davantage de voisins terrestres\u202f; ${lesA(tied)} en ${vbs(tied, 'a', 'ont')} autant.`
  : 'Aucun pays de cet atlas n’a davantage de voisins terrestres.');
// { more }: how many countries have more land neighbours (for countries with seven or more).
export const proseMoreNeighbours = ({ more: k }) => (k === 1 ? 'Un seul pays a davantage de voisins terrestres.' : `Seuls ${count(k)} pays ont davantage de voisins terrestres.`);
// { neighbours }: borders that lie away from the country's main landmass (France and Brazil).
export const proseOutlyingBorders = ({ neighbours }) => `${neighbours.length === 1 ? 'La frontière' : 'Les frontières'} avec ${lesA(neighbours)} se ${neighbours.length === 1 ? 'trouve' : 'trouvent'} à l’écart du territoire principal.`;
// { neighbour }: a border on an outlying part of the other country.
export const proseBorderOnOutlying = ({ neighbour }) => `La frontière avec ${leA(neighbour)} se situe sur une partie ${duH(neighbour)} éloignée du territoire principal de ce pays.`;
// { neighbours }: land borders the 1:50m map cannot show.
export const proseUndrawnBorders = ({ neighbours }) => (neighbours.length === 1
  ? `La frontière terrestre avec ${lesA(neighbours)} est trop courte pour être tracée à l’échelle de cette carte.`
  : `Les frontières terrestres avec ${lesA(neighbours)} sont trop courtes pour être tracées à l’échelle de cette carte.`);
// { area }: the largest country in the world.
export const proseSizeLargest = ({ area }) => `Avec ${figArea(area)}, c’est le plus grand pays du monde par la superficie.`;
// { area, rank, seed }: one of the ten largest.
export const proseSizeTop = ({ area, rank, seed }) => vary(seed, [
  `Avec ${figArea(area)}, c’est le ${nth(rank, 'plus grand')} pays du monde.`,
  `Avec ${figArea(area)}, c’est le ${nth(rank, 'plus grand')} pays de la planète par la superficie.`,
]);
// { area, fromBottom }: one of the ten smallest; fromBottom 1 is the smallest.
export const proseSizeSmallest = ({ area, fromBottom }) => (fromBottom === 1
  ? `Avec ${figArea(area)}, c’est le plus petit pays du monde.`
  : `Avec ${figArea(area)}, c’est le ${nth(fromBottom, 'plus petit')} des 195 pays par la superficie.`);
// { area, place, close }: the largest of its region; `close` are the countries closest in area.
export const proseSizeLargestInRegion = ({ area, place, close }) => `C’est le plus grand pays ${esc(ofRegion(place))}, avec ${figArea(area)}, une superficie proche de ${celleDe(close)}.`;
// { area, place }: the smallest of its region.
export const proseSizeSmallestInRegion = ({ area, place }) => `C’est le plus petit pays ${esc(ofRegion(place))}, avec ${figArea(area)}.`;
// { area, rank, regionRank, regionOf, place, close, seed }: any other country's size and rank.
export const proseSize = ({ area, rank, regionRank, regionOf, place, close, seed }) => vary(seed, [
  `Avec ${figArea(area)}, le pays se classe ${ord(rank)} sur 195 par la superficie, proche de ${celleDe(close)}.`,
  `Avec une superficie de ${figArea(area)}, le pays occupe le ${ord(rank)} rang mondial et le ${ord(regionRank)} sur ${regionOf} ${esc(inRegion(place))}.`,
  `Avec ${figArea(area)}, le pays est à peu près de la taille ${desA(close)} et se classe ${ord(rank)} sur 195 par la superficie.`,
]);
// { c }: the World Bank has no figures at all (Vatican City).
export const prosePopNone = ({ c }) => `La Banque mondiale ne publie ni chiffre de population ni données économiques pour ${leH(c)}\u00a0: ${ceKind(c)} ne figure donc pas dans ces classements.`;
// { c, rank, population, year }: one of the three most populous countries.
export const prosePopTop = ({ c, rank, population, year }) => `${LeH(c)} ${vb(c, 'a', 'ont')} la ${nth(rank, 'plus grande')} population du monde\u00a0: ${habitants(population)} en ${year}, selon la Banque mondiale.`;
// { population, year, place }: the most populous of its region.
export const prosePopMostInRegion = ({ population, year, place }) => `Avec ${habitants(population)} en ${year}, c’est le pays le plus peuplé ${esc(ofRegion(place))}.`;
// { population, year, place }: the least populous of its region.
export const prosePopLeastInRegion = ({ population, year, place }) => `Avec ${habitants(population)} en ${year}, c’est le pays le moins peuplé ${esc(ofRegion(place))}.`;
// { c, population, year, fromBottom, of, seed }: a country in the smaller half; fromBottom 1 is the smallest.
export const prosePopSmall = ({ c, population, year, fromBottom, of, seed }) => vary(seed, [
  `${vb(c, 'Sa', 'Leur')} population était de ${habitants(population)} en ${year} (Banque mondiale), la ${nth(fromBottom, 'plus petite')} des ${of} pays disposant de données.`,
  `${LeH(c)} ${vb(c, 'comptait', 'comptaient')} ${population >= 1e6 ? 'environ ' : ''}${habitants(population)} en ${year}, selon la Banque mondiale\u202f; ${fromBottom - 1 === 0 ? 'aucun pays n’en compte moins' : fromBottom - 1 === 1 ? 'un seul pays en compte moins' : `seuls ${count(fromBottom - 1)} pays en comptent moins`}.`,
]);
// { c, population, year, rank, of, regionRank, regionOf, place, seed }: any other country's population.
export const prosePop = ({ c, population, year, rank, of, regionRank, regionOf, place, seed }) => vary(seed, [
  `${population >= 1e6 ? 'Environ ' : ''}${habitants(population)} vivaient ${auH(c)} en ${year}, selon la Banque mondiale, soit le ${ord(rank)} rang sur ${of} pays.`,
  `La Banque mondiale y recense ${habitants(population)} en ${year}\u00a0: ${ord(rank)} rang sur ${of} dans le monde et ${ord(regionRank)} sur ${regionOf} ${esc(inRegion(place))}.`,
  `${vb(c, 'Sa', 'Leur')} population était de ${habitants(population)} en ${year} (Banque mondiale), au ${ord(rank)} rang sur ${of}.`,
]);
const densityText = (d) => (d >= 10 ? int(d) : fixed(d, 1));
// { density, rank, of }: one of the ten densest.
export const proseDensityTop = ({ density, rank, of }) => `Cela représente ${densityText(density)} habitants au km², la ${nth(rank, 'plus forte')} densité des ${of} pays.`;
// { density, lower }: one of the ten most thinly populated; `lower` countries are thinner still.
export const proseDensityLow = ({ density, lower }) => (lower === 0
  ? `Avec ${densityText(density)} habitants au km², aucun pays n’est moins densément peuplé.`
  : lower === 1 ? `Avec ${densityText(density)} habitants au km², un seul pays est moins densément peuplé.`
    : `Avec ${densityText(density)} habitants au km², seuls ${count(lower)} pays sont moins densément peuplés.`);
// { density, seed }: any other density.
export const proseDensity = ({ density, seed }) => vary(seed, [
  `Cela représente ${densityText(density)} habitants au km².`,
  `En moyenne, ${densityText(density)} personnes vivent sur chaque km².`,
  `La densité est de ${densityText(density)} habitants au km².`,
]);
// { value, year, of }: the most urban country.
export const proseUrbanTop = ({ value, year, of }) => `La part de population urbaine, ${pct(value)} en ${year}, y est la plus élevée des ${of} pays.`;
// { value, year }: under half of the people live in urban areas.
export const proseUrbanMinority = ({ value, year }) => `La majorité des habitants vit hors des zones urbaines\u00a0: la part urbaine était de ${pct(value)} en ${year}.`;
// { value, year, seed }: any other urban share.
export const proseUrban = ({ value, year, seed }) => vary(seed, [
  `En ${year}, ${pct(value)} de la population vivait en zone urbaine.`,
  `La part urbaine de la population était de ${pct(value)} en ${year}.`,
]);
// { value, year }: a shrinking population; `value` is the fall, a positive number.
export const proseShrinking = ({ value, year }) => `La population a diminué de ${pct(value, 2)} en ${year}.`;
// { value, year, rank, of }: one of the fifteen fastest-growing populations.
export const proseGrowthTop = ({ value, year, rank, of }) => `La population a augmenté de ${pct(value, 2)} en ${year}, le ${nth(rank, 'plus fort')} taux des ${of} pays.`;
// { value, year, rank, of, regionRank, regionOf, place, seed }: GDP per capita with its ranks.
export function proseGdpPerCapita({ value, year, rank, of, regionRank, regionOf, place, seed }) {
  const regionTxt = regionRank === 1 ? `le plus élevé ${esc(ofRegion(place))}` : regionRank === regionOf ? `le plus bas ${esc(ofRegion(place))}` : `${ord(regionRank)} sur ${regionOf} ${esc(inRegion(place))}`;
  return vary(seed, [
    `Le PIB par habitant était de ${figUsd(value)} en ${year} (Banque mondiale, dollars US courants), ${ord(rank)} sur ${of} et ${regionTxt}.`,
    `En ${year}, le PIB par habitant s’établissait à ${figUsd(value)} en dollars US courants\u00a0: ${ord(rank)} sur ${of} dans le monde, ${regionTxt}.`,
  ]);
}
// { c }: a population figure but no GDP per capita.
export const proseGdpPerCapitaNone = ({ c }) => `La Banque mondiale ne publie pas de PIB par habitant pour ${leH(c)}.`;
// { value, year, rank, of, regionRank, place, seed }: life expectancy; the tail names an extreme rank.
export function proseLifeExpectancy({ value, year, rank, of, regionRank, place, seed }) {
  const lower = of - rank;
  const ext = rank <= 10 ? `, la ${nth(rank, 'plus élevée')} des ${of} pays`
    : lower < 10 ? (lower === 0 ? `, la plus basse des ${of} pays` : lower === 1 ? '\u202f; un seul pays affiche une valeur plus basse' : `\u202f; seuls ${count(lower)} pays affichent une valeur plus basse`)
      : regionRank === 1 ? `, la plus élevée ${esc(ofRegion(place))}` : '';
  return vary(seed, [
    `L’espérance de vie à la naissance était de ${figYears(value)} en ${year}${ext}.`,
    `Les enfants nés en ${year} avaient une espérance de vie de ${figYears(value)}${ext}.`,
  ]);
}
// { value, year }: a very high or very low fertility rate.
export const proseFertility = ({ value, year }) => `Le taux de fécondité était de ${fixed(value, 2)} ${unit(value, 2, 'enfant', 'enfants')} par femme en ${year}.`;
// { value, year }: a notable share of forest. A value of exactly 0 has its own sentence.
export const proseForest = ({ value, year }) => (value === 0 ? `La Banque mondiale n’y recense aucune surface forestière (${year}).` : `La forêt y couvre ${pct(value)} des terres (${year}).`);
// { value, year }: very high or very low internet use.
export const proseInternet = ({ value, year }) => `En ${year}, ${pct(value)} de la population utilisait internet.`;
const STALE_LABEL = { population: 'la population', gdp: 'le PIB', lifeExpectancy: 'l’espérance de vie', gdpPerCapita: 'le PIB par habitant', urbanPct: 'la part urbaine', forestPct: 'la surface forestière', popGrowthPct: 'la croissance démographique', internetPct: 'l’usage d’internet', fertility: 'le taux de fécondité' };
// { items, minYear }: World Bank figures too old to rank; each item is { key, year } with the measure's id.
export function proseStale({ items, minYear }) {
  const parts = items.map(({ key, year }) => `${STALE_LABEL[key] ?? key} (${year})`);
  return items.length === 1
    ? `Le dernier chiffre de la Banque mondiale pour ${et(parts)} est antérieur à ${minYear}\u00a0: il figure dans le tableau avec son année, mais n’est ni classé ni comparé ici.`
    : `Les derniers chiffres de la Banque mondiale pour ${et(parts)} sont antérieurs à ${minYear}\u00a0: ils figurent dans le tableau avec leur année, mais ne sont ni classés ni comparés ici.`;
}
// { c, subject, ns, ew, antimeridian, html }: which hemispheres the main landmass is in. `subject` is
// 'landmass', 'it' or 'name'; `ns` and `ew` hold 'Northern'/'Southern' and 'Eastern'/'Western' (two when the
// land crosses the line); `antimeridian` says the east-west line crossed is the 180th meridian. Paragraphs and
// Questions.
export function hemispheres({ c, subject, ns, ew, antimeridian, html }) {
  const many = subject === 'name' && pl(c);
  const s = subject === 'landmass' ? `${vb(c, 'Son', 'Leur')} territoire principal` : subject === 'it' ? upperFirst(ceKind(c)) : LeNm(c, html);
  const spans = [];
  if (ns.length === 2) spans.push('de l’équateur');
  if (ew.length === 2) spans.push(antimeridian ? 'du 180e méridien' : 'du méridien de Greenwich');
  if (!spans.length) return `${s} se ${many ? 'trouvent' : 'trouve'} entièrement dans les hémisphères ${hemi(ns[0])} et ${hemi(ew[0])}.`;
  if (spans.length === 2) return `${s} s’${many ? 'étendent' : 'étend'} de part et d’autre ${spans[0]} et ${spans[1]}.`;
  return `${s} s’${many ? 'étendent' : 'étend'} de part et d’autre ${spans[0]}, dans l’hémisphère ${hemi(ns.length === 1 ? ns[0] : ew[0])}.`;
}
// { extra }: hemispheres that only outlying territory reaches.
export const proseHemispheresExtra = ({ extra }) => `Des territoires éloignés atteignent aussi ${extra.length > 1 ? 'les hémisphères' : 'l’hémisphère'} ${et(extra.map(hemi))}.`;
// { south, north, km, seed }: the north-south span of the main landmass.
export const proseSpan = ({ south, north, km, seed }) => vary(seed, [
  `De ${figLat(south)} à ${figLat(north)}, le pays s’étend sur environ ${figKm(km)} du nord au sud.`,
  `Du nord au sud, le pays s’étend sur environ ${figKm(km)}, entre ${figLat(south)} et ${figLat(north)}.`,
]);
// { c, land }: the capital's antipode is on land; `land` is the country or area there.
export const proseAntipodeLand = ({ c, land }) => `L’antipode de ${vb(c, 'sa', 'leur')} capitale, ${c.capitalHtml}, tombe sur la terre ferme, ${au(land, land.a)}.`;
// { c, water, km, land, seed }: the antipode is at sea; `water` is the sea's name or null, `land` the nearest land.
export function proseAntipodeWater({ c, water, km, land, seed }) {
  const sea = water ? esc(inWater(water)) : 'en plein océan';
  return vary(seed, [
    `Le point du globe situé à l’opposé de ${vb(c, 'sa', 'leur')} capitale, ${c.capitalHtml}, se trouve ${sea}, à environ ${figKm(km)} de la terre la plus proche, ${le(land, land.a)}.`,
    `L’antipode de ${vb(c, 'sa', 'leur')} capitale, ${c.capitalHtml}, se trouve ${sea}, à environ ${figKm(km)} ${du(land, land.a)}, la terre la plus proche.`,
  ]);
}

// ---------- Fiche pays : sa place dans le monde ----------

export const compareHeading = 'Rangs et comparaisons';
// { place, n }: beside the heading (« Europe : 45 pays »). Text.
export const compareSub = ({ place, n }) => `${place.regionName}\u00a0: ${n} pays`;
export const compareCaption = 'Les rangs partent de la valeur la plus élevée (1er) parmi les pays disposant de données\u202f; les valeurs égales partagent le même rang.';
// { year, usd, stale, minYear }: the source line under a World Bank figure.
export const srcWorldBank = ({ year, usd, stale, minYear }) => `${year}, Banque mondiale${usd ? ', dollars US courants' : ''}${stale ? `\u202f; antérieur à ${minYear}, non classé` : ''}`;
// { year }: the source line under the density.
export const srcDensity = ({ year }) => `population ${year}, Banque mondiale\u202f; superficie, world-countries`;
// { others }: the source line under the neighbour count; `others` are bordering areas outside the 195.
export const srcNeighbours = ({ others }) => `world-countries\u202f; parmi les 195${others.length ? `\u202f; frontière aussi avec ${others.map((x) => le(x)).join(', ')}` : ''}`;
// figDensity(value): people per km² in the table, whole from 10 upward.
export const figDensity = (d) => `${densityText(d)}\u00a0hab./km²`;
export const closestArea = 'Superficie la plus proche';
export const closestPopulation = 'Population la plus proche';

// ---------- Fiche pays : voisins ----------

export const neighboursHeading = 'Voisins';
// { n, others }: beside the heading; `n` countries and `others` areas outside the 195 share a land border.
export const neighboursSub = ({ n, others }) => (n
  ? `${n} ${more(n, 'pays frontalier', 'pays frontaliers')}${others ? ` et ${others} ${more(others, 'autre territoire', 'autres territoires')}` : ''}, de la capitale la plus proche à la plus lointaine`
  : others ? `${others} ${more(others, 'autre territoire frontalier', 'autres territoires frontaliers')}` : 'aucun voisin terrestre');
// { from, to, measured }: under a neighbour, the two capitals (escaped text); `measured` when a distance is shown.
export const nbCapitals = ({ from, to, measured }) => `${from} – ${to}${measured ? ', de capitale à capitale' : ''}`;
export const nbNoSheet = 'pas de feuille à part\u00a0: ne fait pas partie des 195 pays de cet atlas';
export const nbTooShort = 'frontière trop courte pour être tracée au 1:50\u202f000\u202f000 de cette carte';
// { c }: the border is away from this country's main landmass (HTML).
export const nbOutlyingSelf = ({ c }) => `la frontière se trouve à l’écart du territoire principal ${duH(c)}`;
// { c }: the border is with an outlying part of the neighbour `c` (HTML).
export const nbOutlyingOther = ({ c }) => `la frontière touche une partie ${duH(c)} à l’écart de ${vb(c, 'son', 'leur')} territoire principal`;
// { c, others, sar }: the note under the list when it holds areas outside the 195 (HTML).
export const nbOthersNote = ({ c, others, sar }) => `${alsoBorders({ c, others, sar, subject: 'name', html: true })} ${others.length === 1 ? 'Ce territoire figure ici, mais n’est ni compté ni classé parmi les voisins.' : 'Ces territoires figurent ici, mais ne sont ni comptés ni classés parmi les voisins.'}`;
export const nbNone = 'Aucune frontière terrestre. Les capitales les plus proches\u00a0:';

// ---------- Fiche pays : situation sur le globe ----------

export const whereHeading = 'Situation sur le globe';
export const whereSub = 'territoire principal';
export const whereHemispheres = 'Hémisphères';
export const whereNorth = 'Latitude la plus au nord';
export const whereSouth = 'Latitude la plus au sud';
export const whereWest = 'Longitude la plus à l’ouest';
export const whereEast = 'Longitude la plus à l’est';
export const whereSpan = 'Du nord au sud';
// { c }: the label of the antipode row; the capital may be missing. HTML.
export const whereAntipode = ({ c }) => (c.capitalHtml ? `Antipode de la capitale, ${c.capitalHtml}` : 'Antipode de la capitale');
// { main, extra }: the hemispheres of the main landmass and those only outlying territory reaches (HTML).
export const whereHemisphereList = ({ main, extra }) => `${et(main.map(hemi))}${extra.length ? `<br><span class="yr">territoires à l’écart, aussi\u00a0: ${et(extra.map(hemi))}</span>` : ''}`;
// { km }: the north-south span in the table (HTML).
export const whereAbout = ({ km }) => `environ <span class="num">${figKm(km)}</span>`;
// { land }: the antipode is on land (HTML); `land` is the country or area.
export const whereAntipodeLand = ({ land }) => `sur la terre ferme, ${au(land, land.a)}`;
// { water, km, land }: the antipode is at sea (HTML); `water` is the sea's name or null.
export const whereAntipodeWater = ({ water, km, land }) => `${water ? esc(inWater(water)) : 'en plein océan'}, à environ <span class="num">${figKm(km)}</span> de la terre la plus proche (${land.a})`;

// ---------- Fiche pays : questions (texte ; le JSON-LD FAQPage le reprend mot pour mot) ----------

export const faqHeading = 'Questions';
export const faqSub = 'réponses tirées des chiffres de cette feuille';
// { c }: the name of the FAQPage node.
export const faqName = ({ c }) => `Questions sur ${le(c)}`;
// « la plus grande », « la 19e plus grande », and for the ten at the bottom « la 4e plus petite ».
const rankPhrase = (rank, fromBottom) => (rank === 1 ? 'la plus grande' : fromBottom <= 10 ? `la ${nth(fromBottom, 'plus petite')}` : `la ${nth(rank, 'plus grande')}`);
// { c }: the questions, each about the country `c`, as a French speaker types them.
export const faqWhereQ = ({ c }) => `Où se ${vb(c, 'trouve', 'trouvent')} ${le(c)}\u202f?`;
// { c }: the question about the capital. Text.
export const faqCapitalQ = ({ c }) => `Quelle est la capitale ${du(c)}\u202f?`;
// { c }: the question about the population. Text.
export const faqPopulationQ = ({ c }) => `Combien d’habitants ${vb(c, 'compte', 'comptent')} ${le(c)}\u202f?`;
// { c }: the question about the size. Text.
export const faqSizeQ = ({ c }) => `Quelle est la superficie ${du(c)}\u202f?`;
// { c }: the question about the land borders. Text.
export const faqBordersQ = ({ c }) => `Quels sont les pays frontaliers ${du(c)}\u202f?`;
// { c }: the question about the languages. Text.
export const faqLanguagesQ = ({ c }) => `Quelles langues parle-t-on ${au(c)}\u202f?`;
// { c }: the question about the currency. Text.
export const faqCurrencyQ = ({ c }) => `Quelle est la monnaie ${du(c)}\u202f?`;
// { c, place, island, neighbours, hemispheres }: where it is. `neighbours` is the number of land neighbours and
// `hemispheres` the sentence from hemispheres() above.
export function faqWhereA({ c, place, island, neighbours: n, hemispheres: h }) {
  // « des Caraïbes, en Amérique »: the region is added when the subregion's name does not carry it.
  const partOf = place.useRegion || String(place.subregionName).includes(place.regionName) ? '' : `, ${inRegion(place)}`;
  const first = island ? `${Le(c)} ${vb(c, 'est', 'sont')} un pays insulaire ${ofWhere(place)}${partOf}.`
    : n ? `${Le(c)} se ${vb(c, 'trouve', 'trouvent')} ${inWhere(place)}${partOf}${partOf ? ',' : ''} et ${vb(c, 'a', 'ont')} ${count(n)} ${more(n, 'voisin terrestre', 'voisins terrestres')}.`
    : `${Le(c)} se ${vb(c, 'trouve', 'trouvent')} ${inWhere(place)}${partOf}${partOf ? ',' : ''} et n’${vb(c, 'a', 'ont')} aucune frontière terrestre avec un autre des 195 pays de cet atlas.`;
  return `${first} ${h}`;
}
// { c, at }: the capital; `at` is its position as a printed figure, or null.
export const faqCapitalA = ({ c, at }) => `La capitale ${du(c)} est ${c.capital}${at ? ` (${at})` : ''}.`;
// { c, population, year, rank, fromBottom, of, minYear }: the population. `rank` is null when the figure is
// not ranked; `stale` is then true when that is because the figure is older than `minYear`.
export function faqPopulationA({ c, population, year, rank, fromBottom, of, stale, minYear }) {
  const tail = rank ? ` C’est ${rankPhrase(rank, fromBottom)} population des ${of} pays disposant de données.`
    : stale ? ` Ce chiffre est antérieur à ${minYear}\u00a0: il n’est donc pas classé ici.` : '';
  return `${Le(c)} ${vb(c, 'comptait', 'comptaient')} ${int(population)} habitants en ${year}, selon la Banque mondiale.${tail}`;
}
// { c, area, rank, fromBottom, of, near, nearArea }: the size; `near` is the country closest in area, or null.
export function faqSizeA({ c, area, rank, fromBottom, of, near, nearArea }) {
  const close = near ? ` La superficie la plus proche est celle ${du(near)}, ${figArea(nearArea)} (les deux chiffres viennent de world-countries).` : '';
  return `${Le(c)} ${vb(c, 'couvre', 'couvrent')} ${figArea(area)}, soit ${rankPhrase(rank, fromBottom)} superficie des ${of} pays de cet atlas.${near ? '' : ' La superficie vient de world-countries.'}${close}`;
}
// { c, neighbours, island, near, km, far, also }: the land borders. `neighbours` are the sovereign ones;
// without any, `near` is the country with the nearest capital and `km` the distance (or null). `far` are
// the neighbours whose border is away from the main landmass; `also` is the sentence from alsoBorders().
export function faqBordersA({ c, neighbours, island, near, km, far, also }) {
  const n = neighbours.length;
  let a;
  if (n > 1) a = `${Le(c)} ${vb(c, 'partage', 'partagent')} des frontières terrestres avec ${count(n)} pays\u00a0: ${lesNoms(neighbours)}.`;
  else if (n === 1) a = `${Le(c)} n’${vb(c, 'a', 'ont')} qu’un seul voisin terrestre\u00a0: ${le(neighbours[0])}.`;
  else {
    const nearest = near ? ` La capitale la plus proche de ${vb(c, 'la sienne', 'la leur')}, ${c.capital}, est ${near.capital}, ${au(near)}, à ${figKm(km)}.` : '';
    a = island ? `Aucun\u00a0: ${le(c)} ${vb(c, 'est', 'sont')} un pays insulaire sans frontière terrestre.${nearest}`
      : `Aucun des 195 pays de cet atlas ne partage de frontière terrestre avec ${le(c)}.${nearest}`;
  }
  const outlying = far.length ? ` ${far.length === 1 ? 'La frontière' : 'Les frontières'} avec ${lesNoms(far)} se ${far.length === 1 ? 'trouve' : 'trouvent'} à l’écart de ${vb(c, 'son', 'leur')} territoire principal.` : '';
  return `${a}${outlying}${also ? ` ${also}` : ''}`;
}
// { c, languages }: the languages, by name in the page's language.
export const faqLanguagesA = ({ c, languages }) => `Le jeu de données world-countries recense ${count(languages.length, true)} ${more(languages.length, 'langue', 'langues')} pour ${le(c)}\u00a0: ${et(languages.map((l) => leLangue(l)))}.`;
// { c, currencies }: the currencies, each { name, code, en } with `en` the English name. One currency reads
// as a sentence; several are given as the dataset lists them.
export function faqCurrencyA({ c, currencies }) {
  const cur = currencies.map((x) => `${laMonnaie(x)} (${x.code})`);
  return cur.length === 1
    ? `${Le(c)} ${vb(c, 'utilise', 'utilisent')} ${cur[0]}, selon le jeu de données world-countries.`
    : `Le jeu de données world-countries recense ${count(cur.length, true)} monnaies pour ${le(c)}\u00a0: ${et(cur)}.`;
}

// ---------- Fiche pays : pour aller plus loin, navigation et sources ----------

// { c }: the heading of the onward links. Text.
export const moreHeading = ({ c }) => `En savoir plus sur ${le(c)}`;
export const moreSub = 'comparer, classer, apprendre, jouer';
export const moreCompare = 'Comparer avec un voisin';
export const moreLists = 'Dans les listes';
export const moreLearn = 'Apprendre le pays';
export const moreQuiz = 'Testez-vous';
// { c, href, number, total, lesson, classmates }: the lesson that teaches the country (HTML). `lesson` is its
// name, escaped; `classmates` are the countries taught with it.
export const moreLearnText = ({ c, href, number, total, lesson, classmates }) => `Dans le cours de terrain, la <a href="${href}">leçon ${number} sur ${total}, ${lesson}</a>, présente ${leH(c)}${classmates.length ? ` avec ${et(classmates.map((x) => leA(x)))}` : ''}\u00a0: l’emplacement de chaque pays, son drapeau et sa capitale.`;
export const pagerLabel = 'Autres pays';
export const pagerPrev = 'Feuille précédente';
export const pagerNext = 'Feuille suivante';
// The Sources list of a country page (HTML). Links, licences and the names of datasets stay as they are.
export const countrySrcBoundaries = 'Frontières et carte\u00a0: <a href="https://www.naturalearthdata.com/">Natural Earth</a> 1:50m Admin 0 Countries via world-atlas 2.0.2 <span>(domaine public\u202f; conditionnement sous licence ISC)</span>\u202f; noms des mers et des océans\u00a0: Natural Earth 1:50m marine areas <span>(domaine public)</span>.';
export const countrySrcNames = 'Noms, nom officiel, langues, monnaies, indicatif téléphonique, domaine, gentilé, superficie et frontières terrestres\u00a0: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>.';
// { cldr, date, peaks }: the same line on a French page, where the names are not world-countries' English
// ones; `peaks` is false here, since the grammar module names the highest points by rule. HTML.
export const countrySrcNamesLocal = ({ cldr, date, peaks }) => `Langues, monnaies, indicatif téléphonique, domaine, superficie et frontières terrestres\u00a0: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>. Noms en français\u00a0: pays, régions, langues et monnaies d’après <a href="https://cldr.unicode.org/">Unicode CLDR ${cldr}</a> <span>(Unicode License v3)</span>\u202f; noms officiels d’après world-countries\u202f; capitales${peaks ? ' et points culminants' : ''} d’après les libellés de <a href="https://www.wikidata.org/">Wikidata</a> <span>(CC0 1.0)</span>, consultés le ${jour(date)}. Le gentilé${peaks ? '' : ', les noms des points culminants'} et quelques noms d’usage sont propres à World Survey.`;
// { wikidata }: where the capital's position comes from; `wikidata` when Natural Earth has no point.
export const countrySrcCapital = ({ wikidata }) => `Position de la capitale\u00a0: ${wikidata ? 'Wikidata (CC0 1.0)' : 'Natural Earth 1:10m populated places (domaine public)'}.`;
// { years }: the World Bank figures of the first table; `years` is "2025" or "2011–2025".
export const countrySrcWorldBank = ({ years }) => `Population, PIB, PIB par habitant, espérance de vie, population urbaine, surface forestière, croissance démographique, utilisateurs d’internet et fécondité\u00a0: <a href="https://data.worldbank.org/">Indicateurs du développement dans le monde de la Banque mondiale</a>, dernière valeur de chaque indicateur (${years}) <span>(<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</span>.`;
// { c }: the World Bank has no figure for this country.
export const countrySrcWorldBankNone = ({ c }) => `Indicateurs du développement dans le monde de la Banque mondiale\u00a0: aucune valeur pour ${leH(c)} <span>(CC BY 4.0)</span>.`;
export const countrySrcFlag = 'Drapeau\u00a0: <a href="https://github.com/lipis/flag-icons">flag-icons 7.6.0</a> <span>(MIT)</span>.';
// { date }: when the sources were retrieved (an ISO date) and what the site computes.
export const countrySrcRetrieved = ({ date }) => `Consulté le ${jour(date)}. Les rangs, la densité, les distances, les hémisphères, les points extrêmes et l’antipode sont calculés par World Survey à partir de ces sources\u202f; les rangs comparent la dernière valeur de chaque pays, si bien que les années peuvent différer.`;

// ---------- Pages des régions et index des pays ----------

// { place, tier }: the title of a region page.
export const regionTitle = ({ place, tier }) => tierOf(tier, [
  `Pays ${ofRegion(place)}\u00a0: carte, capitales et chiffres clés · World Survey`,
  `Pays ${ofRegion(place)}\u00a0: carte, capitales et chiffres · World Survey`,
  `Pays ${ofRegion(place)}\u00a0: carte et capitales · World Survey`,
]);
// { place, n, largest, populous }: its description, cut to 160 characters by the builder. Text.
export const regionDesc = ({ place, n, largest, populous }) => `Les ${n} pays ${ofRegion(place)} sur une carte\u00a0: capitales, population, superficie. Le plus grand\u00a0: ${largest.name}\u202f; le plus peuplé\u00a0: ${populous.name}. Puis jouez au quiz.`;
// { n }: the title block of a region page.
export const regionSheet = ({ n }) => `Feuille régionale · ${n} pays`;
// { place, n }: the line under its h1. Text.
export const regionDeck = ({ place, n }) => `Les ${n} pays ${ofRegion(place)}\u00a0: carte, capitales, population et superficie`;
// { place, n, centre }: the caption under the region map (HTML); `centre` is printed.
export const regionMapCaption = ({ place, n, centre }) => `Les ${n} pays ${esc(ofRegion(place))} en grisé et délimités\u202f; les petits États dans un cercle. Projection orthographique centrée sur <b>${centre}</b>\u202f; l’échelle graphique est exacte au centre.`;
// { place, n, subregions, area }: the first paragraph (HTML). `subregions` is [{ name, n }], most countries first.
export const regionLead = ({ place, n, subregions, area }) => `${upperFirst(esc(theRegion(place)))} ${manyRegion(place) ? 'comptent' : 'compte'} ${n} des 195 pays de cet atlas, répartis en ${subregions.length} sous-régions\u00a0: ${et(subregions.map((s) => `${s.a} (${s.n})`))}. Ensemble, ils couvrent ${figArea(area)}.`;
// { largest, largestArea, smallest, smallestArea, most, mostPop, mostYear, fewest, fewestPop }: the extremes (HTML).
export const regionExtremes = ({ largest, largestArea, smallest, smallestArea, most, mostPop, mostYear, fewest, fewestPop }) => `${LeA(largest)} ${vb(largest, 'est', 'sont')} le plus grand pays par la superficie (${figArea(largestArea)}) et ${leA(smallest)}, le plus petit (${figArea(smallestArea)}). ${LeA(most)} ${vb(most, 'compte', 'comptent')} le plus d’habitants, ${figPeople(mostPop)} en ${mostYear}\u202f; ${leA(fewest)} en ${vb(fewest, 'compte', 'comptent')} le moins parmi les pays disposant de données de la Banque mondiale, ${figPeople(fewestPop)}.`;
// { n, landlocked, islands }: how many are landlocked and how many are islands (HTML). Each list is named
// when it has eight countries at most.
export function regionShape({ n, landlocked, islands }) {
  if (landlocked.length === n) return `Aucun de ces ${count(n)} pays n’a d’accès à la mer.`;
  if (islands.length === n) return `Ces ${count(n)} pays sont tous insulaires, sans frontière terrestre.`;
  const shape = [];
  if (landlocked.length) shape.push(`${landlocked.length} ${landlocked.length === 1 ? 'n’a pas' : 'n’ont pas'} d’accès à la mer${landlocked.length <= 8 ? ` (${lesA(landlocked)})` : ''}`);
  if (islands.length) shape.push(`${islands.length} ${islands.length === 1 ? 'est un pays insulaire' : 'sont des pays insulaires'} sans frontière terrestre${islands.length <= 8 ? ` (${lesA(islands)})` : ''}`);
  return `Sur ces ${n} pays, ${shape.join(' et ')}.`;
}
export const regionTableCaption = 'Population\u00a0: Banque mondiale, dernière valeur (année sous chaque chiffre), CC BY 4.0. Superficie et capitales\u00a0: world-countries (ODbL 1.0).';
export const regionLearnHeading = 'Apprendre et jouer';
// { lessons, quizzes }: beside that heading.
export const regionLearnSub = ({ lessons, quizzes }) => `${lessons} ${more(lessons, 'leçon', 'leçons')}, ${quizzes} quiz`;
// { n }: after the link to the region's part of the course (« : 6 leçons »).
export const regionLessons = ({ n }) => `\u00a0: ${n} leçons`;
// { number, countries }: under a lesson's name (HTML); `countries` is the printed list of its countries.
export const regionLesson = ({ number, countries }) => `Leçon ${number} · ${countries}`;
export const regionQuizzes = 'Quiz';
export const regionRank = 'Ses pays dans les classements';
export const regionCompare = 'Comparer des voisins';
export const regionsLabel = 'Régions';
export const regionOthers = 'Autres régions';
export const regionMapNames = 'Noms des pays';
export const regionMapInfo = 'Détails de la carte';
export const regionOpenAtlas = 'Ouvrir l’atlas';
// { place }: the name of a region's country list in JSON-LD and in the site map.
export const countriesOf = ({ place }) => `Pays ${ofRegion(place)}`;
// { place }: the same where English wants an article (« Pays d’Amérique »).
export const countriesOfThe = ({ place }) => `Pays ${ofRegion(place)}`;
export const indexTitle = 'Pays du monde par région et de A à Z · World Survey';
// { regions }: the description of the country index; `regions` is [{ name, n }], most countries first.
export const indexDesc = ({ regions }) => `Les 195 pays par région\u00a0: ${regions.map((r) => `${r.name} ${r.n}`).join(', ')}. Pour chacun\u00a0: carte, drapeau, capitale, voisins et chiffres clés.`;
export const indexSheet = 'Index des feuilles · 195 pays';
export const indexRegions = '5 régions · 24 sous-régions';
export const indexH1 = 'Pays du monde';
export const indexDeck = 'Une feuille de relevé pour chaque pays\u00a0: carte de localisation, drapeau, capitale, voisins et place dans les classements';
export const indexLead = 'Cet atlas couvre 195 pays\u00a0: les 193 États membres des Nations unies et les deux États observateurs auprès de l’ONU, le Vatican et la Palestine. Chaque feuille ci-dessous comprend une carte de localisation, le drapeau, l’essentiel en bref, les chiffres de la Banque mondiale avec leur année lorsque celle-ci en publie, et un lien pour trouver le pays sur le globe de World Survey.';

export const indexJump = 'Sur cette page';
export const indexByRegion = 'Pays par région';
export const indexAZ = 'Pays de A à Z';
export const indexTopics = 'Pays par thème';

// ---------- Pages des sous-régions ----------

export const subregionTitle = ({ place, tier }) => tierOf(tier, [`Pays ${ofRegion(place)}\u00a0: carte et capitales · World Survey`, `${place.regionName}\u00a0: pays et capitales · World Survey`]);
export const subregionDesc = ({ place, n, largest, populous, tier }) => tierOf(tier, [
  `Les ${n} pays ${ofRegion(place)} sur une carte\u00a0: drapeaux, capitales, population, superficie. ${largest.name === populous.name ? `Le plus grand et le plus peuplé\u00a0: ${largest.name}` : `Le plus grand\u00a0: ${largest.name}\u202f; le plus peuplé\u00a0: ${populous.name}`}.`,
  `Les ${n} pays ${ofRegion(place)} sur une carte\u00a0: drapeaux, capitales, population et superficie.`,
]);
export const subregionLead = ({ place, parent, n, countries, area }) => `${upperFirst(esc(theRegion(place)))} (${parent.a}) ${manyRegion(place) ? 'comptent' : 'compte'} ${n} des 195 pays de cet atlas\u00a0: ${lesA(countries)}. Ensemble, ils couvrent ${figArea(area)}.`;
export const subregionSheet = ({ n }) => `Feuille sous-régionale · ${n} pays`;
export const subregionNote = 'La répartition des pays en sous-régions suit world-countries, la table de pays ouverte sur laquelle repose cet atlas. Les Nations unies et d’autres sources classent certains pays autrement.';
export const subregionLessons = 'Leçons avec ces pays';
export const subregionsOf = ({ place }) => `Sous-régions ${ofRegion(place)}`;
export const subregionOthers = ({ place }) => `Autres parties ${ofRegion(place)}`;
export const openOnGlobe = ({ place }) => `Voir ${theRegion(place)} sur le globe`;

// ---------- La recherche dans l’en-tête ----------

export const findLabel = 'Chercher un pays';
export const findPlaceholder = 'Pays, capitale ou région';
export const findNone = 'Aucun résultat.';
export const findClose = 'Fermer';
export const findCapital = ({ c }) => `Capitale ${du(c)}`;
export const findKind_region = 'Région';
export const findKind_subregion = 'Sous-région';
export const findKind_list = 'Liste';
export const findKind_language = 'Langue';
export const findKind_currency = 'Monnaie';
export const findKind_organisation = 'Organisation';

// ---------- Langues et monnaies dans une phrase (non exportés) ----------

// « le français », « l’anglais », « la langue des signes néo-zélandaise »: a language with its article.
const langueFem = (name) => /^langue\b/.test(String(name));
const leLangue = (name) => withArticle(name, langueFem(name));
const duLangue = (name) => ofNoun(name, langueFem(name));
// « l’euro », « le dollar américain », « la livre sterling »: a currency { name } with its article. The
// names of data/names.json are lower-case nouns; the feminine ones are known by their first word.
const MONNAIE_FEM = /^(couronne|livre|gourde|roupie|rufiyaa|hryvnia)\b/;
const monnaieFem = (x) => MONNAIE_FEM.test(String(x.name));
const laMonnaie = (x) => withArticle(x.name, monnaieFem(x));
const deLaMonnaie = (x) => ofNoun(x.name, monnaieFem(x));

// ---------- Faits : groupes, sources et un jeu d’entrées par fait ----------

// The groups of the Facts and figures table and of the lists; `core` heads the lists that rank the basics.
export const group_people = 'Population';
export const group_economy = 'Économie';
export const group_land = 'Territoire et énergie';
export const group_connectivity = 'Connectivité';
export const group_governance = 'Gouvernance';
export const group_geography = 'Géographie';
export const group_core = 'Pays';
// The source of a figure, as short as a table needs it.
export const srcShort_wdi = 'Banque mondiale';
export const srcShort_wgi = 'Banque mondiale';
export const srcShort_wikidata = 'Wikidata';
export const srcShort_encyclopedia = 'Banque mondiale';

// Per fact (the id follows the underscore):
//   factRow_       the label of the fact on a country page
//   factListName_  the name and h1 of its ranking page         factDeck_   the line under that h1; what follows
//                                                               its last comma is the order of the table
//   factBy_        after « classés selon »: takes its article   factMost_   after « a » or « ont »: « le taux le plus élevé »
//   factTh_        the column head in the ranking table        factWhat_   what the figure measures
//   factFig_(v)    a value with its unit, for sentences        factCell_(v) the bare value, for a table cell
const score = (v) => `${fixed(v, 1)} sur 100`;
// The six governance scores: `domaine` follows « en matière de » and brings its own « de » or « d’ ».
const govList = (nom) => `Pays par ${nom}`;
const govBy = (domaine) => `le score de gouvernance en matière ${domaine}`;
const govMost = (domaine) => `le score le plus élevé en matière ${domaine}`;
const govDeck = (domaine) => `Score de gouvernance de la Banque mondiale en matière ${domaine}, de 0 à 100, du plus élevé au plus bas`;
const mille = int(1000);

export const factRow_lifeExpectancyMale = 'Espérance de vie, hommes';
export const factListName_lifeExpectancyMale = 'Pays par espérance de vie des hommes';
export const factBy_lifeExpectancyMale = 'l’espérance de vie à la naissance des hommes';
export const factMost_lifeExpectancyMale = 'l’espérance de vie des hommes la plus élevée';
export const factDeck_lifeExpectancyMale = 'Espérance de vie à la naissance des hommes en années, de la plus longue à la plus courte';
export const factTh_lifeExpectancyMale = 'Années';
export const factWhat_lifeExpectancyMale = 'L’espérance de vie à la naissance est le nombre d’années que vivrait un garçon nouveau-né si les taux de mortalité de son année de naissance restaient les mêmes toute sa vie.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_lifeExpectancyMale = (v) => `${fixed(v, 1)}\u00a0ans`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_lifeExpectancyMale = (v) => fixed(v, 1);

export const factRow_lifeExpectancyFemale = 'Espérance de vie, femmes';
export const factListName_lifeExpectancyFemale = 'Pays par espérance de vie des femmes';
export const factBy_lifeExpectancyFemale = 'l’espérance de vie à la naissance des femmes';
export const factMost_lifeExpectancyFemale = 'l’espérance de vie des femmes la plus élevée';
export const factDeck_lifeExpectancyFemale = 'Espérance de vie à la naissance des femmes en années, de la plus longue à la plus courte';
export const factTh_lifeExpectancyFemale = 'Années';
export const factWhat_lifeExpectancyFemale = 'L’espérance de vie à la naissance est le nombre d’années que vivrait une fille nouveau-née si les taux de mortalité de son année de naissance restaient les mêmes toute sa vie.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_lifeExpectancyFemale = (v) => `${fixed(v, 1)}\u00a0ans`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_lifeExpectancyFemale = (v) => fixed(v, 1);

export const factRow_birthRate = 'Taux de natalité';
export const factListName_birthRate = 'Pays par taux de natalité';
export const factBy_birthRate = 'le taux brut de natalité';
export const factMost_birthRate = 'le taux de natalité le plus élevé';
export const factDeck_birthRate = `Naissances vivantes en un an pour ${mille} habitants, du plus élevé au plus bas`;
export const factTh_birthRate = `Pour ${mille} habitants`;
export const factWhat_birthRate = `Le taux brut de natalité est le nombre de naissances vivantes en un an pour ${mille} habitants.`;
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_birthRate = (v) => `${fixed(v, 1)} ${unit(v, 1, 'naissance', 'naissances')} pour ${mille} habitants`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_birthRate = (v) => fixed(v, 1);

export const factRow_deathRate = 'Taux de mortalité';
export const factListName_deathRate = 'Pays par taux de mortalité';
export const factBy_deathRate = 'le taux brut de mortalité';
export const factMost_deathRate = 'le taux de mortalité le plus élevé';
export const factDeck_deathRate = `Décès en un an pour ${mille} habitants, du plus élevé au plus bas`;
export const factTh_deathRate = `Pour ${mille} habitants`;
export const factWhat_deathRate = `Le taux brut de mortalité est le nombre de décès en un an pour ${mille} habitants. Il n’est pas corrigé de l’âge\u00a0: une population plus âgée a donc un taux plus élevé.`;
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_deathRate = (v) => `${fixed(v, 1)} décès pour ${mille} habitants`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_deathRate = (v) => fixed(v, 1);

export const factRow_femalePct = 'Femmes dans la population';
export const factListName_femalePct = 'Pays par part des femmes';
export const factBy_femalePct = 'la part des femmes dans la population';
export const factMost_femalePct = 'la plus grande part de femmes';
export const factDeck_femalePct = 'Femmes et filles en part de la population totale, de la plus grande à la plus petite';
export const factTh_femalePct = 'Femmes (%)';
export const factWhat_femalePct = 'Le chiffre correspond aux femmes et aux filles de tous âges, en part de la population totale.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_femalePct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_femalePct = (v) => fixed(v, 1);

export const factRow_age0to14Pct = 'Moins de 15 ans';
export const factListName_age0to14Pct = 'Pays par part des moins de 15 ans';
export const factBy_age0to14Pct = 'la part des moins de 15 ans dans la population';
export const factMost_age0to14Pct = 'la plus grande part de moins de 15 ans';
export const factDeck_age0to14Pct = 'Personnes de 0 à 14 ans en part de la population totale, de la plus grande à la plus petite';
export const factTh_age0to14Pct = 'Moins de 15 ans (%)';
export const factWhat_age0to14Pct = 'Le chiffre correspond aux personnes de 0 à 14 ans, en part de la population totale.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_age0to14Pct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_age0to14Pct = (v) => fixed(v, 1);

export const factRow_age65plusPct = '65 ans et plus';
export const factListName_age65plusPct = 'Pays par part des 65 ans et plus';
export const factBy_age65plusPct = 'la part des 65 ans et plus dans la population';
export const factMost_age65plusPct = 'la plus grande part de 65 ans et plus';
export const factDeck_age65plusPct = 'Personnes de 65 ans et plus en part de la population totale, de la plus grande à la plus petite';
export const factTh_age65plusPct = '65 ans et plus (%)';
export const factWhat_age65plusPct = 'Le chiffre correspond aux personnes de 65 ans et plus, en part de la population totale.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_age65plusPct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_age65plusPct = (v) => fixed(v, 1);

export const factRow_unemploymentPct = 'Chômage';
export const factListName_unemploymentPct = 'Pays par taux de chômage';
export const factBy_unemploymentPct = 'le taux de chômage';
export const factMost_unemploymentPct = 'le taux de chômage le plus élevé';
export const factDeck_unemploymentPct = 'Chômeurs en part de la population active, du plus élevé au plus bas';
export const factTh_unemploymentPct = 'Chômage (%)';
export const factWhat_unemploymentPct = 'Le chômage est la part de la population active qui est sans emploi, disponible pour travailler et à la recherche d’un emploi. Les chiffres sont des estimations modélisées par l’Organisation internationale du travail.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_unemploymentPct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_unemploymentPct = (v) => fixed(v, 1);

export const factRow_inflationPct = 'Inflation';
export const factListName_inflationPct = 'Pays par taux d’inflation';
export const factBy_inflationPct = 'l’inflation des prix à la consommation';
export const factMost_inflationPct = 'l’inflation la plus élevée';
export const factDeck_inflationPct = 'Variation annuelle des prix à la consommation, de la plus élevée à la plus basse';
export const factTh_inflationPct = 'Par an (%)';
export const factWhat_inflationPct = 'L’inflation est ici la variation de l’indice des prix à la consommation sur un an. Un chiffre négatif signifie que les prix ont baissé.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_inflationPct = (v) => `${pct(v)} par an`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_inflationPct = (v) => fixed(v, 1);

// Tourism and rail figures are shown on country pages only: they have no ranking page, so no list entries.
export const factRow_tourismArrivals = 'Arrivées de touristes internationaux';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_tourismArrivals = (v) => int(v);
export const factRow_tourismReceipts = 'Recettes du tourisme international';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_tourismReceipts = (v) => figUsd(v);
// Added to the source line of the tourism receipts (« 2019, Banque mondiale, dollars US courants »).
export const factUnitNote_tourismReceipts = 'dollars US courants';
export const factRow_railKm = 'Voies ferrées';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_railKm = (v) => `${int(v)}\u00a0km`;

export const factRow_agriculturalLandPct = 'Terres agricoles';
export const factListName_agriculturalLandPct = 'Pays par part de terres agricoles';
export const factBy_agriculturalLandPct = 'la part des terres agricoles dans la superficie des terres';
export const factMost_agriculturalLandPct = 'la plus grande part de terres agricoles';
export const factDeck_agriculturalLandPct = 'Terres agricoles en part de la superficie des terres, de la plus grande à la plus petite';
export const factTh_agriculturalLandPct = '% des terres';
export const factWhat_agriculturalLandPct = 'Les terres agricoles regroupent les terres arables, les cultures permanentes et les pâturages permanents.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_agriculturalLandPct = (v) => `${pct(v)} des terres`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_agriculturalLandPct = (v) => fixed(v, 1);

export const factRow_arableLandPct = 'Terres arables';
export const factListName_arableLandPct = 'Pays par part de terres arables';
export const factBy_arableLandPct = 'la part des terres arables dans la superficie des terres';
export const factMost_arableLandPct = 'la plus grande part de terres arables';
export const factDeck_arableLandPct = 'Terres arables en part de la superficie des terres, de la plus grande à la plus petite';
export const factTh_arableLandPct = '% des terres';
export const factWhat_arableLandPct = 'Les terres arables regroupent les terres consacrées aux cultures temporaires, les prairies temporaires, les jardins maraîchers et potagers et les terres temporairement en jachère.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_arableLandPct = (v) => `${pct(v)} des terres`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_arableLandPct = (v) => fixed(v, 1);

export const factRow_electricityAccessPct = 'Accès à l’électricité';
export const factListName_electricityAccessPct = 'Pays par accès à l’électricité';
export const factBy_electricityAccessPct = 'la part de la population ayant accès à l’électricité';
export const factMost_electricityAccessPct = 'le plus large accès à l’électricité';
export const factDeck_electricityAccessPct = 'Personnes ayant accès à l’électricité en part de la population, du plus élevé au plus bas';
export const factTh_electricityAccessPct = '% de la population';
export const factWhat_electricityAccessPct = 'Le chiffre est la part de la population ayant accès à l’électricité, établie à partir de données du secteur, d’enquêtes nationales et de sources internationales.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_electricityAccessPct = (v) => `${pct(v)} de la population`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_electricityAccessPct = (v) => fixed(v, 1);

export const factRow_electricityUseKwh = 'Consommation d’électricité';
export const factListName_electricityUseKwh = 'Pays par consommation d’électricité';
export const factBy_electricityUseKwh = 'la consommation d’électricité par habitant';
export const factMost_electricityUseKwh = 'la consommation d’électricité par habitant la plus élevée';
export const factDeck_electricityUseKwh = 'Consommation d’électricité par habitant en kilowattheures par an, de la plus élevée à la plus basse';
export const factTh_electricityUseKwh = 'kWh par habitant';
export const factWhat_electricityUseKwh = 'La consommation d’électricité est la production des centrales, moins les pertes de transport et de distribution et l’électricité que les centrales consomment elles-mêmes, divisée par la population.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_electricityUseKwh = (v) => `${int(v)}\u00a0kWh par habitant`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_electricityUseKwh = (v) => int(v);

export const factRow_co2PerCapita = 'Émissions de CO2';
export const factListName_co2PerCapita = 'Pays par émissions de CO2 par habitant';
export const factBy_co2PerCapita = 'les émissions de dioxyde de carbone par habitant';
export const factMost_co2PerCapita = 'les émissions de CO2 par habitant les plus élevées';
export const factDeck_co2PerCapita = 'Émissions de dioxyde de carbone par habitant en tonnes par an, des plus élevées aux plus basses';
export const factTh_co2PerCapita = 'Tonnes par habitant';
export const factWhat_co2PerCapita = 'Le chiffre correspond à une année d’émissions de dioxyde de carbone dues à l’énergie, à l’industrie, à l’agriculture et aux déchets, divisée par la population. L’utilisation des terres, le changement d’affectation des terres et la foresterie ne sont pas pris en compte.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_co2PerCapita = (v) => `${fixed(v, 2)} ${unit(v, 2, 'tonne', 'tonnes')} par habitant`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_co2PerCapita = (v) => fixed(v, 2);

export const factRow_renewableEnergyPct = 'Énergies renouvelables';
export const factListName_renewableEnergyPct = 'Pays par part des énergies renouvelables';
export const factBy_renewableEnergyPct = 'la part des énergies renouvelables dans la consommation finale d’énergie';
export const factMost_renewableEnergyPct = 'la plus grande part d’énergies renouvelables';
export const factDeck_renewableEnergyPct = 'Énergies renouvelables en part de la consommation finale totale d’énergie, de la plus grande à la plus petite';
export const factTh_renewableEnergyPct = '% de l’énergie';
export const factWhat_renewableEnergyPct = 'Le chiffre est la part des énergies renouvelables dans la consommation finale totale d’énergie.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_renewableEnergyPct = (v) => `${pct(v)} de l’énergie consommée`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_renewableEnergyPct = (v) => fixed(v, 1);

export const factRow_mobilePer100 = 'Abonnements mobiles';
export const factListName_mobilePer100 = 'Pays par abonnements mobiles';
export const factBy_mobilePer100 = 'le nombre d’abonnements mobiles pour 100 habitants';
export const factMost_mobilePer100 = 'le plus d’abonnements mobiles pour 100 habitants';
export const factDeck_mobilePer100 = 'Abonnements de téléphonie mobile pour 100 habitants, du plus grand nombre au plus petit';
export const factTh_mobilePer100 = 'Pour 100 habitants';
export const factWhat_mobilePer100 = 'Le chiffre compte des abonnements, non des personnes\u00a0: une même personne peut en détenir plusieurs, si bien qu’il peut dépasser 100.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_mobilePer100 = (v) => `${fixed(v, 1)} pour 100 habitants`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_mobilePer100 = (v) => fixed(v, 1);

export const factRow_govCorruption = 'Maîtrise de la corruption';
export const factListName_govCorruption = govList('maîtrise de la corruption');
export const factBy_govCorruption = govBy('de maîtrise de la corruption');
export const factMost_govCorruption = govMost('de maîtrise de la corruption');
export const factDeck_govCorruption = govDeck('de maîtrise de la corruption');
export const factTh_govCorruption = 'Score';
export const factWhat_govCorruption = 'La maîtrise de la corruption mesure la perception de l’usage du pouvoir public à des fins privées, de la petite à la grande corruption, ainsi que de la mainmise des élites et des intérêts privés sur l’État.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govCorruption = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govCorruption = (v) => fixed(v, 1);

export const factRow_govEffectiveness = 'Efficacité des pouvoirs publics';
export const factListName_govEffectiveness = govList('efficacité des pouvoirs publics');
export const factBy_govEffectiveness = govBy('d’efficacité des pouvoirs publics');
export const factMost_govEffectiveness = govMost('d’efficacité des pouvoirs publics');
export const factDeck_govEffectiveness = govDeck('d’efficacité des pouvoirs publics');
export const factTh_govEffectiveness = 'Score';
export const factWhat_govEffectiveness = 'L’efficacité des pouvoirs publics mesure la perception de la qualité des services publics, de la fonction publique, de l’élaboration et de l’application des politiques, et de la crédibilité des décisions d’un gouvernement.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govEffectiveness = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govEffectiveness = (v) => fixed(v, 1);

export const factRow_govStability = 'Stabilité politique';
export const factListName_govStability = govList('stabilité politique');
export const factBy_govStability = govBy('de stabilité politique');
export const factMost_govStability = govMost('de stabilité politique');
export const factDeck_govStability = govDeck('de stabilité politique');
export const factTh_govStability = 'Score';
export const factWhat_govStability = 'La stabilité politique mesure la perception de la solidité du pouvoir politique face à la déstabilisation, et de la probabilité que l’autorité soit contestée ou renversée par des moyens violents, coercitifs ou anticonstitutionnels.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govStability = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govStability = (v) => fixed(v, 1);

export const factRow_govRuleOfLaw = 'État de droit';
export const factListName_govRuleOfLaw = govList('état de droit');
export const factBy_govRuleOfLaw = govBy('d’état de droit');
export const factMost_govRuleOfLaw = govMost('d’état de droit');
export const factDeck_govRuleOfLaw = govDeck('d’état de droit');
export const factTh_govRuleOfLaw = 'Score';
export const factWhat_govRuleOfLaw = 'L’état de droit mesure la perception du respect des règles de la société, notamment l’exécution des contrats, les droits de propriété, la police et les tribunaux, ainsi que la probabilité de la criminalité et de la violence.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govRuleOfLaw = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govRuleOfLaw = (v) => fixed(v, 1);

export const factRow_govRegulatory = 'Qualité de la réglementation';
export const factListName_govRegulatory = govList('qualité de la réglementation');
export const factBy_govRegulatory = govBy('de qualité de la réglementation');
export const factMost_govRegulatory = govMost('de qualité de la réglementation');
export const factDeck_govRegulatory = govDeck('de qualité de la réglementation');
export const factTh_govRegulatory = 'Score';
export const factWhat_govRegulatory = 'La qualité de la réglementation mesure la perception de la capacité d’un gouvernement à concevoir et à appliquer des politiques et des réglementations favorables au développement du secteur privé.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govRegulatory = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govRegulatory = (v) => fixed(v, 1);

export const factRow_govVoice = 'Voix citoyenne et responsabilité';
export const factListName_govVoice = govList('voix citoyenne et responsabilité');
export const factBy_govVoice = govBy('de voix citoyenne et de responsabilité');
export const factMost_govVoice = govMost('de voix citoyenne et de responsabilité');
export const factDeck_govVoice = govDeck('de voix citoyenne et de responsabilité');
export const factTh_govVoice = 'Score';
export const factWhat_govVoice = 'Cet indicateur mesure la perception de la possibilité, pour les citoyens, de participer au choix de leur gouvernement, intégrité des élections comprise, et de lui demander des comptes grâce à l’accès à l’information, aux organes de contrôle et aux médias.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_govVoice = score;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_govVoice = (v) => fixed(v, 1);

const metres = (v) => (v >= 100 ? int(v) : fixed(v, 1));
export const factRow_highestPoint = 'Point culminant';
export const factListName_highestPoint = 'Pays par point culminant';
export const factBy_highestPoint = 'l’altitude de leur point culminant';
export const factMost_highestPoint = 'le point culminant le plus élevé';
export const factDeck_highestPoint = 'Point culminant de chaque pays en mètres au-dessus du niveau de la mer, du plus haut au plus bas';
export const factTh_highestPoint = 'Mètres';
export const factWhat_highestPoint = 'Les altitudes sont en mètres au-dessus du niveau de la mer.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_highestPoint = (v) => `${metres(v)}\u00a0m`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_highestPoint = (v) => metres(v);

// The driving side has two values and a list of the countries on the left instead of a ranking.
export const factRow_drivingSide = 'Sens de circulation';
export const factListName_drivingSide = 'Pays où l’on roule à gauche';
export const drivingSide_left = 'À gauche';
export const drivingSide_right = 'À droite';

// Figures the country pages print in "How it compares"; these entries give them a ranking page.
export const factRow_urbanPct = 'Population urbaine';
export const factListName_urbanPct = 'Pays par population urbaine';
export const factBy_urbanPct = 'la part urbaine de la population';
export const factMost_urbanPct = 'la plus grande part de population urbaine';
export const factDeck_urbanPct = 'Personnes vivant en zone urbaine en part de la population, de la plus grande à la plus petite';
export const factTh_urbanPct = 'Urbaine (%)';
export const factWhat_urbanPct = 'La population urbaine regroupe les personnes vivant dans des zones que l’institut national de statistique classe comme urbaines, en part du total.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_urbanPct = (v) => pct(v);
// (value): the bare figure, for a cell of its ranking table.
export const factCell_urbanPct = (v) => fixed(v, 1);

export const factRow_popGrowthPct = 'Croissance démographique';
export const factListName_popGrowthPct = 'Pays par croissance démographique';
export const factBy_popGrowthPct = 'la croissance démographique annuelle';
export const factMost_popGrowthPct = 'la croissance démographique la plus rapide';
export const factDeck_popGrowthPct = 'Variation annuelle de la population, de la croissance la plus rapide à la plus lente';
export const factTh_popGrowthPct = 'Par an (%)';
export const factWhat_popGrowthPct = 'Le chiffre est la variation de la population en milieu d’année sur un an. Un chiffre négatif indique une population en baisse.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${pct(v, 2)} par an`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${fixed(v, 2)}`;

export const factRow_fertility = 'Taux de fécondité';
export const factListName_fertility = 'Pays par taux de fécondité';
export const factBy_fertility = 'l’indice synthétique de fécondité';
export const factMost_fertility = 'le taux de fécondité le plus élevé';
export const factDeck_fertility = 'Enfants par femme, du plus élevé au plus bas';
export const factTh_fertility = 'Enfants par femme';
export const factWhat_fertility = 'L’indice synthétique de fécondité est le nombre d’enfants qu’aurait une femme si elle traversait ses années de fécondité avec les taux de natalité de l’année considérée.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_fertility = (v) => `${fixed(v, 2)} ${unit(v, 2, 'enfant', 'enfants')} par femme`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_fertility = (v) => fixed(v, 2);

export const factRow_forestPct = 'Surface forestière';
export const factListName_forestPct = 'Pays par surface forestière';
export const factBy_forestPct = 'la part de la forêt dans la superficie des terres';
export const factMost_forestPct = 'la plus grande part de forêt';
export const factDeck_forestPct = 'Forêt en part de la superficie des terres, de la plus grande à la plus petite';
export const factTh_forestPct = '% des terres';
export const factWhat_forestPct = 'La surface forestière regroupe les terres portant des peuplements d’arbres naturels ou plantés d’au moins 5 mètres de haut, qu’ils soient exploités ou non.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_forestPct = (v) => `${pct(v)} des terres`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_forestPct = (v) => fixed(v, 1);

export const factRow_internetPct = 'Utilisateurs d’internet';
export const factListName_internetPct = 'Pays par utilisation d’internet';
export const factBy_internetPct = 'la part de la population utilisant internet';
export const factMost_internetPct = 'la plus grande part d’utilisateurs d’internet';
export const factDeck_internetPct = 'Personnes utilisant internet en part de la population, du plus élevé au plus bas';
export const factTh_internetPct = '% de la population';
export const factWhat_internetPct = 'Le chiffre est la part des personnes ayant utilisé internet au cours des trois derniers mois, quel que soit l’appareil.';
// (value): the figure with its unit, on the country page and in sentences.
export const factFig_internetPct = (v) => `${pct(v)} de la population`;
// (value): the bare figure, for a cell of its ranking table.
export const factCell_internetPct = (v) => fixed(v, 1);

// ---------- Fiche pays : chiffres clés ----------

export const factsHeading = 'Chiffres clés';
export const factsSub = 'dernière valeur de chaque indicateur, avec son année';
export const factsColRank = 'Rang mondial';
export const factsCaption = 'Les rangs partent de la valeur la plus élevée (1er) parmi les pays disposant de données\u202f; les valeurs égales partagent le même rang, et chaque rang ouvre la liste complète. Sous chaque rang figurent les pays placés juste avant et juste après dans cette liste.';
export const factsGroupEmpty = 'Aucun chiffre pour ce pays dans la source.';
// { year, source, unitNote }: the line under a figure (« 2024, Banque mondiale »); `unitNote` may be missing. Text.
export const factsDated = ({ year, source, unitNote }) => `${year}, ${source}${unitNote ? `, ${unitNote}` : ''}`;
// { source }: the same for a source that gives no year. Text.
export const factsUndated = ({ source }) => `${source}, sans année`;
// { minYear }: added to that line when the figure is too old to rank. Text.
export const factsStale = ({ minYear }) => `\u202f; antérieur à ${minYear}, non classé`;
// Why a figure has no rank, added to its source line.
export const factsNotRanked_tourismArrivals = 'non classé\u00a0: les dernières années diffèrent trop d’un pays à l’autre';
export const factsNotRanked_tourismReceipts = 'non classé\u00a0: les dernières années diffèrent trop d’un pays à l’autre';
export const factsNotRanked_railKm = 'non classé\u00a0: moins de la moitié des pays ont un chiffre récent';
export const factsGovernanceNote = 'Les scores de gouvernance sont des estimations de la Banque mondiale, de 0 à 100\u202f; un score plus élevé indique une meilleure gouvernance. Chacun comporte une marge d’erreur\u00a0: les petits écarts entre pays ont donc peu de sens.';
// { above, below }: the countries one place above and one place below in a ranking (links, either may be null). HTML.
export const factsBetween = ({ above, below }) => (above && below ? `après ${leA(above)}, avant ${leA(below)}` : above ? `après ${leA(above)}\u202f; en fin de liste` : below ? `en tête de liste\u202f; avant ${leA(below)}` : '');
// { name, fig }: the highest point, its name (escaped) before its elevation (markup). HTML.
export const factsPeak = ({ name, fig }) => `${upperFirst(sommet(name))}, ${fig}`;
// { n }: the link from the driving side to the list of countries on the left. Text.
export const factsLeftOf = ({ n }) => `l’un des ${n} pays à gauche`;
export const factsOrgsHeading = 'Organisations internationales';
// { c, k, total }: how many of the tracked organisations the country belongs to. HTML.
export const factsOrgsLead = ({ c, k, total }) => (k
  ? `${LeH(c)} ${vb(c, 'est membre', 'sont membres')} ${k === 1 ? 'd’une seule' : `de ${k}`} des ${total} organisations que suit cet atlas.`
  : `${LeH(c)} n’${vb(c, 'est membre', 'sont membres')} d’aucune des ${total} organisations que suit cet atlas.`);
// { date }: where the memberships come from; `date` is an ISO date. Text.
export const factsOrgsSource = ({ date }) => `Wikidata, consulté le ${jour(date)}`;
// { years, date, updated, link, licence }: the World Bank line of the Sources list; `link` and `licence` are
// markup, `date` and `updated` ISO dates, `years` "2024" or "2021–2025" or null. HTML.
export const factsSourceWb = ({ years, date, updated, link, licence: lic }) => `Chiffres clés sur la population, l’économie, le territoire, l’énergie et la connectivité\u00a0: ${link}, dernière valeur de chaque indicateur${years ? ` (${years})` : ''} ${licence(lic)}\u202f; consulté le ${jour(date)}${updated ? `, données mises à jour par la Banque mondiale le ${jour(updated)}` : ''}.`;
// { year, date, link, licence }: the governance line of the Sources list. HTML.
export const factsSourceWgi = ({ year, date, link, licence: lic }) => `Scores de gouvernance\u00a0: ${link}${year ? ` (${year})` : ''} ${licence(lic)}\u202f; consulté le ${jour(date)}.`;
// { date, link, licence, peak, side, orgs }: the Wikidata line; the three flags say what the page shows from it. HTML.
export function factsSourceWikidata({ date, link, licence: lic, peak, side, orgs }) {
  const parts = [peak ? 'point culminant' : null, side ? 'sens de circulation' : null, orgs ? 'appartenance aux organisations internationales' : null].filter(Boolean);
  return `${upperFirst(et(parts))}\u00a0: ${link} ${licence(lic)}\u202f; consulté le ${jour(date)}. Wikidata n’indique pas d’année pour ces déclarations.`;
}

// ---------- Listes : ce que toutes les pages de liste partagent ----------

const yearsTo = (years) => String(years).replace('–', ' à ');
// « de 2021 à 2025 », or « de 2025 » for a single year.
const yearsFromTo = (years) => (String(years).includes('–') ? `de ${yearsTo(years)}` : `de ${years}`);

// { n }: « Les 195 pays », the heading of a full table and of a region's table.
export const allCountries = ({ n }) => `Les ${n} pays`;
export const listsMore = 'Autres listes';
// { n }: how many pages a family has, in the title block of a side card.
export const sheets = ({ n }) => `${n} feuilles`;
export const listsCompareTwo = 'Comparer deux voisins';
export const summaryLabel = 'Résumé';
// { n }: the left of a ranking's title block.
export const listHeadRanked = ({ n }) => `Liste · ${n} pays classés`;
// { n, total }: the left of a membership list's title block.
export const listHeadOf = ({ n, total }) => `Liste · ${n} pays sur ${total}`;
// { n }: beside a list on /lists/ (« 194 classés », « 44 pays »).
export const listFigRanked = ({ n }) => `${n} classés`;
// { n }: beside a membership list on /lists/ (« 44 pays »). Text.
export const listFigListed = ({ n }) => `${n} pays`;
// { n, total }: a count out of all countries, as markup, in a title block cell.
export const ofTotalHtml = ({ n, total }) => `${n} <small>sur ${total}</small>`;
export const rankCaption = 'Les rangs partent de la valeur la plus élevée (1) parmi les pays disposant de données\u202f; les valeurs égales partagent le même rang.';
// { minYear }: under a figure that is too old to rank, in a table.
export const listStaleCell = ({ minYear }) => `antérieur à ${minYear}, non classé`;
// { items, minYear }: countries whose figure is too old to rank; each item is { c, year }. HTML.
export const listStale = ({ items, minYear }) => `${et(items.map(({ c, year }, i) => `${i === 0 ? LeA(c) : leA(c)} (${year})`))} ${items.length === 1 ? `${vb(items[0].c, 'a', 'ont')} un chiffre antérieur à ${minYear}, affiché sous le classement mais non classé` : `ont des chiffres antérieurs à ${minYear}, affichés sous le classement mais non classés`}.`;
// { measure, countries }: the World Bank has no figure for these; `measure` is 'gdp' or 'gdpPerCapita'. HTML.
export const listNoFigure = ({ measure, countries }) => `La Banque mondiale ne publie pas de ${measure === 'gdp' ? 'PIB' : 'PIB par habitant'} pour ${lesA(countries)}.`;
// { date }: when a page's sources were retrieved; `date` is an ISO date.
export const retrieved = ({ date }) => `Consulté le ${jour(date)}.`;
// { what, link, licence }: one line of a Sources list: what comes from where (`link` and `licence` are markup).
// { name }: a source, a data series or a licence as the builders hold it in English, in French. The World
// Bank's series keep the build of their titles (« Indicateur, précision (unité) »); proper names and licence
// names stay as they are.
const SOURCES = {
  'World Bank': 'Banque mondiale',
  'World Bank World Development Indicators': 'Indicateurs du développement dans le monde de la Banque mondiale',
  'World Bank Worldwide Governance Indicators': 'Indicateurs mondiaux de gouvernance de la Banque mondiale',
  'public domain': 'domaine public',
  'Public domain': 'Domaine public',
  'Population, total': 'Population, total',
  'GDP (current US$)': 'PIB ($ US courants)',
  'GDP per capita (current US$)': 'PIB par habitant ($ US courants)',
  'Life expectancy at birth, total (years)': 'Espérance de vie à la naissance, total (années)',
  'Urban population (% of total population)': 'Population urbaine (% de la population totale)',
  'Population growth (annual %)': 'Croissance de la population (% annuel)',
  'Fertility rate, total (births per woman)': 'Taux de fécondité, total (naissances par femme)',
  'Forest area (% of land area)': 'Surface forestière (% de la superficie des terres)',
  'Individuals using the Internet (% of population)': 'Utilisateurs d’internet (% de la population)',
  'Life expectancy at birth, male (years)': 'Espérance de vie à la naissance, hommes (années)',
  'Life expectancy at birth, female (years)': 'Espérance de vie à la naissance, femmes (années)',
  'Birth rate, crude (per 1,000 people)': `Taux de natalité, brut (pour ${mille} personnes)`,
  'Death rate, crude (per 1,000 people)': `Taux de mortalité, brut (pour ${mille} personnes)`,
  'Population, female (% of total population)': 'Population, femmes (% de la population totale)',
  'Population ages 0-14 (% of total population)': 'Population âgée de 0 à 14 ans (% de la population totale)',
  'Population ages 65 and above (% of total population)': 'Population âgée de 65 ans et plus (% de la population totale)',
  'Unemployment, total (% of total labor force) (modeled ILO estimate)': 'Chômage, total (% de la population active) (estimation modélisée de l’OIT)',
  'Inflation, consumer prices (annual %)': 'Inflation, prix à la consommation (% annuel)',
  'Agricultural land (% of land area)': 'Terres agricoles (% de la superficie des terres)',
  'Arable land (% of land area)': 'Terres arables (% de la superficie des terres)',
  'Access to electricity (% of population)': 'Accès à l’électricité (% de la population)',
  'Electric power consumption (kWh per capita)': 'Consommation d’électricité (kWh par habitant)',
  'Carbon dioxide (CO2) emissions excluding LULUCF per capita (t CO2e/capita)': 'Émissions de dioxyde de carbone (CO2) hors UTCATF par habitant (t éq. CO2 par habitant)',
  'Renewable energy consumption (% of total final energy consumption)': 'Consommation d’énergies renouvelables (% de la consommation finale totale d’énergie)',
  'Mobile cellular subscriptions (per 100 people)': 'Abonnements à la téléphonie mobile (pour 100 personnes)',
  'Control of Corruption - Governance score (0-100)': 'Maîtrise de la corruption – score de gouvernance (0 à 100)',
  'Government Effectiveness - Governance score (0-100)': 'Efficacité des pouvoirs publics – score de gouvernance (0 à 100)',
  'Political Stability - Governance score (0-100)': 'Stabilité politique – score de gouvernance (0 à 100)',
  'Rule of Law - Governance score (0-100)': 'État de droit – score de gouvernance (0 à 100)',
  'Regulatory Quality - Governance score (0-100)': 'Qualité de la réglementation – score de gouvernance (0 à 100)',
  'Voice and Accountability - Governance score (0-100)': 'Voix citoyenne et responsabilité – score de gouvernance (0 à 100)',
};
export const sourceName = ({ name }) => SOURCES[name] ?? name;
export const sourceLine = ({ what, link, licence: lic }) => `${what}\u00a0: ${link} ${licence(lic)}.`;
// { link, licence }: the flags' line of a Sources list.
export const sourceFlags = ({ link, licence: lic }) => `Drapeaux\u00a0: ${link} ${licence(lic)}.`;
// { indicators, link, licence }: the World Bank line; `indicators` are the series as links.
export const listSrcWb = ({ indicators, link, licence: lic }) => `${et(indicators)}\u00a0: ${link}, dernière valeur par pays ${licence(lic)}.`;
// The World Bank's own French names of four series, as they appear in links and in the Dataset markup.
export const wbIndicator_population = 'Population, total';
export const wbIndicator_gdp = 'PIB ($ US courants)';
export const wbIndicator_gdpPerCapita = 'PIB par habitant ($ US courants)';
export const wbIndicator_lifeExpectancy = 'Espérance de vie à la naissance, total (années)';
// { label, code }: the title of a World Bank series in the Dataset markup.
export const datasetWdi = ({ label, code }) => `Indicateurs du développement dans le monde\u00a0: ${label} (${code})`;
export const datasetWcPublisher = 'contributeurs de world-countries';
// What a list's Sources line says World Survey worked out itself.
export const listComputed_counts = 'Les rangs, la médiane et les décomptes ci-dessus sont calculés par World Survey à partir de ces chiffres.';
export const listComputed_shares = 'Les rangs, la médiane et les parts ci-dessus sont calculés par World Survey à partir de ces chiffres.';
export const listComputed_density = 'La densité, les rangs et la médiane sont calculés par World Survey à partir de ces chiffres.';
export const listComputed_borders = 'Les décomptes, les rangs et la médiane sont calculés par World Survey à partir des listes de frontières.';
export const listComputed_squares = 'Les rangs, les totaux et les côtés des carrés sont calculés par World Survey à partir de ces chiffres.';
export const listComputed_neighbours = 'Les décomptes et les notes sur les voisins sont calculés par World Survey à partir de ces listes.';
export const listComputed_densities = 'Les décomptes et les densités sont calculés par World Survey à partir de ces chiffres.';
export const listComputed_distances = 'Les distances entre capitales sont des distances à vol d’oiseau (orthodromiques) calculées par World Survey.';
// Labels of the cells in a list's title block.
export const cellLargest = 'Le plus grand';
export const cellSmallest = 'Le plus petit';
// The same two cells on the population and the GDP list, beside cellMostPeople and cellLargestEconomy.
export const cellFewestPeople = 'Le moins peuplé';
export const cellSmallestEconomy = 'Plus petite économie';
export const cellMedian = 'Médiane';
export const cellHighest = 'Maximum';
export const cellLowest = 'Minimum';
export const cellMostPeople = 'Le plus peuplé';
export const cellOver100Million = 'Plus de 100 millions';
export const cellOver1MillionKm2 = 'Plus de 1 million de km²';
export const cellOverTrillion = `Plus de ${mille} milliards de dollars`;
export const cellOver50000 = `Plus de ${int(50000)} dollars`;
export const cellDensest = 'Le plus dense';
export const cellThinnest = 'Le moins dense';
export const cellOver1000PerKm2 = `Plus de ${mille} hab./km²`;
export const cell80Years = '80 ans ou plus';
export const cellMost = 'Maximum';
export const cellNoNeighbour = 'Aucun voisin terrestre';
export const cellExactlyOne = 'Un seul voisin';
export const cellSecond = 'Deuxième';
// { n }: the cell that adds up the smallest countries.
export const cellAllTogether = ({ n }) => `Les ${n} réunis`;
export const cellIslandCountries = 'Pays insulaires';
export const cellLandlocked = 'Sans accès à la mer';
export const cellCapitals = 'Capitales';
export const cellNorthernmost = 'La plus au nord';
export const cellSouthernmost = 'La plus au sud';
export const cellSouthOfEquator = 'Au sud de l’équateur';
// Units after a figure in a cell (inside <small>).
export const unitYears = 'ans';
export const unitPerKm2 = 'hab./km²';
export const unitFlags = 'drapeaux';
// Column heads and their small print.
export const colCapital = 'Capitale';
export const colSubregion = 'Sous-région';
export const colLandNeighbours = 'Voisins terrestres';
export const colNeighbours = 'Voisins';
export const colYears = 'Années';
export const colPeoplePerKm2 = 'Habitants au km²';
export const colPerKm2 = 'Hab./km²';
export const colSquare = 'Carré';
export const colSquareSub = 'côté, même superficie';
export const colCoordinates = 'Coordonnées';
export const colCoordinatesSub = 'tri du nord au sud';
export const colPopulationYear = 'année de la population';
export const colGdpSub = 'millions de dollars US, Banque mondiale';
export const colGdpPerCapitaSub = 'dollars US, Banque mondiale';
// Buttons under a list's summary.
export const ctaFindCountry = 'Trouver le pays';
export const ctaFindOnGlobe = 'Trouver le pays sur le globe';
export const ctaLearnCountries = 'Apprendre les pays';
export const ctaHigherLower = 'Jouer à Plus ou moins';
export const ctaHigherLower_population = 'Jouer à Plus ou moins\u00a0: population';
export const ctaHigherLower_area = 'Jouer à Plus ou moins\u00a0: superficie';
export const ctaHigherLower_economy = 'Jouer à Plus ou moins\u00a0: économie';
export const ctaHigherLower_density = 'Jouer à Plus ou moins\u00a0: densité';
export const ctaHigherLower_lifeExpectancy = 'Jouer à Plus ou moins\u00a0: espérance de vie';
export const ctaHigherLower_neighbours = 'Jouer à Plus ou moins\u00a0: voisins';
export const ctaHigherLowerNeighboursShort = 'Plus ou moins\u00a0: voisins';
export const ctaList_density = 'Classement par densité de population';
export const ctaList_smallest = 'Les 30 plus petits pays';
export const ctaList_gdpPerCapita = 'Classement par PIB par habitant';
export const ctaList_gdp = 'Classement par PIB';
export const ctaList_lifeExpectancy = 'Classement par espérance de vie';
export const ctaList_population = 'Classement par population';
export const ctaList_area = 'Classement par superficie';
export const ctaList_allArea = 'Tous les pays par superficie';
export const ctaList_island = 'Pays insulaires';
export const ctaList_landlocked = 'Pays sans accès à la mer';
export const ctaOceaniaQuiz = 'Quiz carte d’Océanie';
export const ctaCapitalPin = 'Jouer à «\u00a0Situer la capitale\u00a0»\u00a0: une épingle sur chaque capitale';
export const ctaFlagQuiz = 'Jouer au quiz drapeaux';
export const ctaLookalikes = 'Drapeaux jumeaux';
export const ctaFlagGames = 'Tous les jeux de drapeaux';

// What the script of the list pages (assets/reference.js) prints when it adds sorting and filters to a table.
export const toolsAll = 'Toutes';
export const toolsRegion = 'Filtrer par région';
export const toolsName = 'Filtrer par nom';
export const toolsCountry = 'Filtrer par pays';
export const toolsCapital = 'Filtrer par pays ou capitale';
// { shown, total }: how many rows a filter leaves (« 12 sur 195 affichés »). The script fills the two numbers in.
export const toolsShown = ({ shown, total }) => `${shown} sur ${total} affichés`;

// ---------- Listes : les douze écrites à la main, un jeu d’entrées chacune ----------
// listName_ (h1 and links), listTitle_, listDesc_ (text; tiers where there is a shorter version), listDeck_,
// listP1_ … (the summary paragraphs, HTML), listOrder_ (beside the table heading), listCaption_ (HTML),
// listDataset_ (text, for the Dataset markup), listBlurb_ (text, on /lists/). Each list's functions get the
// same object; its fields are named in the comment above the first of them.

// How many of a list's countries are in each region: [{ place, n }], most first (« 16 en Afrique, 14 en Europe »).
const inRegions = (byRegion) => et(byRegion.map(({ place, n }) => `${n} ${inRegion(place)}`));
// The same without a preposition (« Afrique 16, Europe 14 »), for descriptions and cells.
const regionCounts = (byRegion) => byRegion.map(({ place, n }) => `${place.regionName} ${n}`).join(', ');
// « ce pays » or « ces pays », « cet État » for the Vatican or Palestine alone.
const cesPays = (list) => (list.length === 1 ? ceKind(list[0]) : 'ces pays');
// A source with its article: « la Banque mondiale », « Wikidata ».
const laSource = (s) => (/^Banque/.test(String(s)) ? `la ${s}` : String(s));
const deLaSource = (s) => (/^Banque/.test(String(s)) ? `de la ${s}` : `de ${s}`);
// An amount without its unit, where the sentence has just named it: « 18 740 milliards ».
const usdBare = (n) => figUsd(n).replace(/\u00a0dollars$| de dollars$/, '');

// population: { n, total, top, second, bottom, topValue, secondValue, bottomValue, topYear, secondYear,
// bottomYear, years, median, over100, under1, missing, licence }. `n` countries are ranked of `total`;
// `missing` have no figure; `years` is "2025" or "2023–2025".
export const listName_population = 'Pays par population';
// The population list's data (named above): the page title. Text.
export const listTitle_population = ({ total }) => `Pays par population\u00a0: classement des ${total} pays · World Survey`;
// The population list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_population = ({ total, years, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [
  `Les ${total} pays par population (Banque mondiale, ${years}). En tête\u00a0: ${le(top)} (${habitants(topValue)}), puis ${le(second)} (${figPeople(secondValue)}). Médiane\u00a0: ${figPeople(median)}.`,
  `Les ${total} pays par population (Banque mondiale, ${years}). En tête\u00a0: ${le(top)} (${habitants(topValue)}), puis ${le(second)} (${figPeople(secondValue)}).`,
]);
export const listDeck_population = 'Tous les pays par nombre d’habitants, du plus peuplé au moins peuplé, avec l’année de chaque chiffre';
// The population list's data (named above): the first paragraph of the summary. HTML.
export const listP1_population = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${LeA(top)} ${vb(top, 'a', 'ont')} la plus grande population des ${n} pays disposant de données de la Banque mondiale\u00a0: ${habitants(topValue)} en ${topYear}, soit ${figPeople(topValue - secondValue)} de plus que ${leA(second)} (${figPeople(secondValue)}, ${secondYear}).`;
// The population list's data (named above): the second paragraph of the summary. HTML.
export const listP2_population = ({ years, over100, under1, median, bottom, bottomValue, bottomYear }) => `D’après ces mêmes chiffres de la Banque mondiale (${years}), ${nPays(over100)} ${more(over100, 'compte', 'comptent')} plus de 100 millions d’habitants et ${under1} en ${more(under1, 'compte', 'comptent')} moins d’un million. La médiane est de ${habitants(median)}\u00a0: la moitié des pays en ont davantage, l’autre moitié moins. ${LeA(bottom)} ${vb(bottom, 'a', 'ont')} la plus petite population de la liste, ${int(bottomValue)} habitants (${bottomYear}).`;
// The population list's data (named above): the third paragraph of the summary. HTML.
export const listP3_population = ({ missing }) => `${lesA(missing, true)} ${vbs(missing, 'figure', 'figurent')} en fin de liste, sans rang\u00a0: la Banque mondiale ne publie pas de chiffre de population pour ${cesPays(missing)}.`;
export const listOrder_population = 'du plus peuplé au moins peuplé';
// The population list's data (named above): the caption of the table. HTML.
export const listCaption_population = ({ licence: lic }) => `${rankCaption} Population\u00a0: Banque mondiale, dernière valeur par pays (année à côté de chaque chiffre), ${lic}.`;
// The population list's data (named above): the description in the Dataset markup. Text.
export const listDataset_population = ({ n, years }) => `Population de ${n} pays, dernière valeur de la Banque mondiale par pays (${years}), classée de la plus grande à la plus petite.`;
// The population list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_population = ({ top, bottom, topValue, bottomValue, topYear }) => `${Le(top)} en tête avec ${figPeople(topValue)} (${topYear})\u202f; ${le(bottom)} en dernier avec ${int(bottomValue)}.`;

// area: { n, top, second, bottom, topValue, secondValue, bottomValue, ratio, median, big, share, source,
// sourceName, licence }. `ratio` is the largest area over the second; `big` countries pass 1 million km² and hold
// `share` per cent of the total; `source` is the short name of the dataset (escaped), `sourceName` its full name.
export const listName_area = 'Pays par superficie';
// The area list's data (named above): the page title. Text.
export const listTitle_area = () => 'Pays par superficie\u00a0: le classement mondial · World Survey';
// The area list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_area = ({ n, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [
  `Les ${n} pays classés par superficie totale. En tête\u00a0: ${le(top)} (${figArea(topValue)}), puis ${le(second)} (${figArea(secondValue)}). Médiane\u00a0: ${figArea(median)}.`,
  `Les ${n} pays classés par superficie totale. En tête\u00a0: ${le(top)} (${figArea(topValue)}), puis ${le(second)} (${figArea(secondValue)}).`,
]);
export const listDeck_area = 'Tous les pays par superficie totale en kilomètres carrés, du plus grand au plus petit';
// The area list's data (named above): the first paragraph of the summary. HTML.
export const listP1_area = ({ top, second, topValue, secondValue, ratio, source }) => `${LeA(top)} ${vb(top, 'est', 'sont')} le plus grand pays par la superficie, avec ${figArea(topValue)}, soit ${ratio >= 1.995 ? `${figTimes(ratio)} la taille ${duA(second)}` : `${figMore(ratio)} de plus que ${leA(second)}`} (${figArea(secondValue)}). Les superficies sont les superficies totales qu’indique ${source}, qui ne leur donne pas d’année.`;
// The area list's data (named above): the second paragraph of the summary. HTML.
export const listP2_area = ({ n, big, share, median, bottom, bottomValue }) => `${upperFirst(nPays(big))} ${more(big, 'dépasse', 'dépassent chacun')} 1 million de km² et ${more(big, 'représente', 'représentent ensemble')} ${pct(Math.round(share), 0)} de la superficie cumulée des ${n} pays. Le pays médian couvre ${figArea(median)}\u202f; le plus petit, ${leA(bottom)}, ${figArea(bottomValue)}.`;
export const listOrder_area = 'du plus grand au plus petit';
// The area list's data (named above): the caption of the table. HTML.
export const listCaption_area = ({ sourceName, licence: lic }) => `${rankCaption} Superficie\u00a0: superficie totale d’après ${sourceName}, ${lic}\u202f; la source ne donne pas d’année.`;
// The area list's data (named above): the description in the Dataset markup. Text.
export const listDataset_area = ({ n }) => `Superficie totale en kilomètres carrés de ${n} pays, classée de la plus grande à la plus petite, d’après le jeu de données world-countries.`;
export const listVariable_area = 'Superficie totale (km²)';
// The area list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_area = ({ top, bottom, topValue, bottomValue }) => `${Le(top)} en tête avec ${figArea(topValue)}\u202f; ${le(bottom)} en dernier avec ${figArea(bottomValue)}.`;
// What the world-countries line of a Sources list covers, per list.
export const listWcWhat_area = 'Superficie';
export const listWcWhat_neighbours = 'Frontières terrestres';
export const listWcWhat_smallest = 'Superficie, absence d’accès à la mer et frontières terrestres';
export const listWcWhat_landlocked = 'Absence d’accès à la mer, frontières terrestres et superficie';
export const listWcWhat_island = 'Frontières terrestres, sous-région et superficie';
export const listWcWhat_capitals = 'Noms des capitales';
export const listWcWhat_flags = 'Noms des pays et régions';
export const listWcWhat_index = 'Superficie, frontières terrestres, absence d’accès à la mer, capitales, noms et régions';

// gdp: { n, top, second, bottom, topValue, secondValue, bottomValue, topYear, secondYear, bottomYear, ratio,
// years, median, trillion, licence, minYear }. `trillion` countries pass US$1 trillion.
export const listName_gdp = 'Pays par PIB';
// The gdp list's data (named above): the page title. Text.
export const listTitle_gdp = ({ n }) => `Pays par PIB\u00a0: classement de ${n} économies · World Survey`;
// The gdp list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_gdp = ({ n, top, second, topValue, secondValue, topYear, tier }) => tierOf(tier, [
  `${n} pays classés par PIB (Banque mondiale, dollars US courants). En tête\u00a0: ${le(top)} (${figUsd(topValue)} en ${topYear}), puis ${le(second)} (${usdBare(secondValue)}).`,
  `${n} pays classés par PIB (Banque mondiale, dollars US courants). En tête\u00a0: ${le(top)}, ${figUsd(topValue)} (${topYear}).`,
]);
export const listDeck_gdp = 'Toutes les économies par produit intérieur brut en dollars US courants, de la plus grande à la plus petite';
// The gdp list's data (named above): the first paragraph of the summary. HTML.
export const listP1_gdp = ({ n, top, second, topValue, secondValue, topYear, secondYear, ratio }) => `${LeA(top)} ${vb(top, 'a', 'ont')} la plus grande économie des ${n} pays classés ici\u00a0: un PIB de ${figUsd(topValue)} en ${topYear} (Banque mondiale, dollars US courants), soit ${ratio >= 1.995 ? `${figTimes(ratio)} celui ${duA(second)}` : `${figMore(ratio)} de plus que celui ${duA(second)}`} (${figUsd(secondValue)}, ${secondYear}).`;
// The gdp list's data (named above): the second paragraph of the summary. HTML.
export const listP2_gdp = ({ trillion, median, bottom, bottomValue, bottomYear, years }) => `${upperFirst(nPays(trillion))} ${more(trillion, 'a', 'ont')} un PIB supérieur à ${mille} milliards de dollars, et la médiane est de ${figUsd(median)}. La plus petite économie de la liste est celle ${duA(bottom)}, avec ${figUsd(bottomValue)} (${bottomYear}). Chaque chiffre est le dernier que publie la Banque mondiale\u00a0: ${String(years).includes('–') ? `les années vont donc de ${yearsTo(years)}` : `tous portent sur ${years}`}.`;
export const listOrder_gdp = 'de la plus grande économie à la plus petite';
// The gdp list's data (named above): the caption of the table. HTML.
export const listCaption_gdp = ({ licence: lic, minYear }) => `${rankCaption} PIB\u00a0: Banque mondiale, dollars US courants, en millions, dernière valeur par pays (année à côté de chaque chiffre), ${lic}. Les chiffres antérieurs à ${minYear} sont affichés mais non classés.`;
// The gdp list's data (named above): the description in the Dataset markup. Text.
export const listDataset_gdp = ({ n, years }) => `Produit intérieur brut de ${n} pays en dollars US courants, dernière valeur de la Banque mondiale par pays (${years}), classé du plus grand au plus petit.`;
// The gdp list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_gdp = ({ top, bottom, topValue, bottomValue, topYear }) => `${Le(top)} en tête avec ${figUsd(topValue)} (${topYear})\u202f; ${le(bottom)} en dernier avec ${figUsd(bottomValue)}.`;

// gdpPerCapita: { n, top, second, bottom, topValue, secondValue, bottomValue, topYear, secondYear, bottomYear,
// years, median, rich, poor, licence, minYear }. `rich` are above US$50,000 a head, `poor` below US$1,000.
export const listName_gdpPerCapita = 'Pays par PIB par habitant';
// The gdpPerCapita list's data (named above): the page title. Text.
export const listTitle_gdpPerCapita = () => 'Pays par PIB par habitant\u00a0: le classement · World Survey';
// The gdpPerCapita list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_gdpPerCapita = ({ n, top, topValue, topYear, median, tier }) => tierOf(tier, [
  `${n} pays classés par PIB par habitant (Banque mondiale, dollars US courants). En tête\u00a0: ${le(top)}, ${figUsd(topValue)} (${topYear}). Médiane\u00a0: ${figUsd(median)}.`,
  `${n} pays classés par PIB par habitant (Banque mondiale, dollars US courants). En tête\u00a0: ${le(top)}, ${figUsd(topValue)} (${topYear}).`,
]);
export const listDeck_gdpPerCapita = 'Produit intérieur brut par habitant en dollars US courants, du plus élevé au plus bas';
// The gdpPerCapita list's data (named above): the first paragraph of the summary. HTML.
export const listP1_gdpPerCapita = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${LeA(top)} ${vb(top, 'a', 'ont')} le PIB par habitant le plus élevé des ${n} pays classés ici, ${figUsd(topValue)} en ${topYear} (Banque mondiale, dollars US courants), devant ${leA(second)}, ${figUsd(secondValue)} (${secondYear}).`;
// The gdpPerCapita list's data (named above): the second paragraph of the summary. HTML.
export const listP2_gdpPerCapita = ({ rich, poor, median, bottom, topValue, bottomValue, bottomYear, years }) => `${upperFirst(nPays(rich))} ${more(rich, 'dépasse', 'dépassent')} ${int(50000)} dollars par habitant et ${poor} ${more(poor, 'reste', 'restent')} sous ${mille} dollars\u202f; la médiane est de ${figUsd(median)}. À l’autre bout de la liste, ${leA(bottom)} ${vb(bottom, 'affiche', 'affichent')} ${figUsd(bottomValue)} (${bottomYear})\u00a0: le chiffre le plus élevé vaut ${figTimes(topValue / bottomValue)} celui-ci. ${String(years).includes('–') ? `Les années vont de ${yearsTo(years)}\u00a0: ce sont les dernières que publie la Banque mondiale pour chaque pays.` : `Tous les chiffres portent sur ${years}, la dernière année que publie la Banque mondiale.`}`;
export const listOrder_gdpPerCapita = 'du PIB par habitant le plus élevé au plus bas';
// The gdpPerCapita list's data (named above): the caption of the table. HTML.
export const listCaption_gdpPerCapita = ({ licence: lic, minYear }) => `${rankCaption} PIB par habitant\u00a0: Banque mondiale, dollars US courants, dernière valeur par pays (année à côté de chaque chiffre), ${lic}. Les rangs reposent sur les valeurs non arrondies\u00a0: deux pays peuvent donc afficher le même chiffre arrondi. Les chiffres antérieurs à ${minYear} sont affichés mais non classés.`;
// The gdpPerCapita list's data (named above): the description in the Dataset markup. Text.
export const listDataset_gdpPerCapita = ({ n, years }) => `Produit intérieur brut par habitant de ${n} pays en dollars US courants, dernière valeur de la Banque mondiale par pays (${years}), classé du plus élevé au plus bas.`;
// The gdpPerCapita list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_gdpPerCapita = ({ top, bottom, topValue, bottomValue, topYear }) => `${Le(top)} en tête avec ${figUsd(topValue)} (${topYear})\u202f; ${le(bottom)} en dernier avec ${figUsd(bottomValue)}.`;

// density: { n, top, second, bottom, topValue, secondValue, bottomValue, topYear, years, median, dense, thin,
// missing, source, sourceName, licence, wcLicence }. Values are people per km². `dense` countries pass 1,000
// per km², `thin` are under 10.
const dens = (d) => (d >= 100 ? int(d) : fixed(d, 1));
export const listName_density = 'Pays par densité de population';
// The density list's data (named above): the page title. Text.
export const listTitle_density = () => 'Pays par densité de population\u00a0: classement · World Survey';
// The density list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_density = ({ n, top, bottom, topValue, bottomValue, topYear, median, tier }) => tierOf(tier, [
  `${n} pays classés par habitants au km². En tête\u00a0: ${le(top)}, ${dens(topValue)} hab./km² (population ${topYear})\u202f; en dernier\u00a0: ${le(bottom)}, ${dens(bottomValue)}. Médiane\u00a0: ${dens(median)}.`,
  `${n} pays classés par habitants au km². En tête\u00a0: ${le(top)}, ${dens(topValue)} hab./km² (population ${topYear})\u202f; en dernier\u00a0: ${le(bottom)}, ${dens(bottomValue)}.`,
]);
export const listDeck_density = 'Habitants au kilomètre carré, soit la population de la Banque mondiale divisée par la superficie totale, du plus dense au moins dense';
// The density list's data (named above): the first paragraph of the summary. HTML.
export const listP1_density = ({ top, second, topValue, secondValue, topYear, source }) => `${LeA(top)} ${vb(top, 'est', 'sont')} le pays le plus densément peuplé, avec ${dens(topValue)} habitants au km² (population ${topYear}, Banque mondiale\u202f; superficie, ${source}). ${LeA(second)} ${vb(second, 'suit', 'suivent')} avec ${dens(secondValue)}.`;
// The density list's data (named above): the second paragraph of the summary. HTML.
export const listP2_density = ({ years, dense, thin, median, bottom, bottomValue }) => `Avec ces mêmes chiffres de population (${years}), ${nPays(dense)} ${more(dense, 'compte', 'comptent')} plus de ${mille} habitants au km² et ${thin} en ${more(thin, 'compte', 'comptent')} moins de 10. La médiane est de ${dens(median)} habitants au km². ${LeA(bottom)} ${vb(bottom, 'est', 'sont')} le pays le moins densément peuplé, avec ${dens(bottomValue)}.`;
// The density list's data (named above): the third paragraph of the summary. HTML.
export const listP3_density = ({ missing }) => `${lesA(missing, true)} n’${vbs(missing, 'a', 'ont')} pas de chiffre de population de la Banque mondiale\u00a0: aucune densité n’est donc indiquée pour ${cesPays(missing)}.`;
export const listOrder_density = 'du plus dense au moins dense';
// The density list's data (named above): the caption of the table. HTML.
export const listCaption_density = ({ sourceName, licence: lic, wcLicence }) => `${rankCaption} La densité est la population de la Banque mondiale (année à côté de chaque chiffre, ${lic}) divisée par la superficie totale d’après ${sourceName} (${wcLicence}). Les rangs reposent sur les valeurs non arrondies.`;
// The density list's data (named above): the description in the Dataset markup. Text.
export const listDataset_density = ({ n, years }) => `Densité de population de ${n} pays en habitants au kilomètre carré\u00a0: population de la Banque mondiale (${years}) divisée par la superficie totale de world-countries.`;
export const listVariable_density = 'Densité de population (habitants au km²)';
// The density list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_density = ({ top, bottom, topValue, bottomValue }) => `${Le(top)} en tête avec ${dens(topValue)} habitants au km²\u202f; ${le(bottom)} en dernier avec ${dens(bottomValue)}.`;

// lifeExpectancy: { n, tops, bottoms, top, bottom, topValue, bottomValue, topYear, bottomYear, years, median,
// eighty, sixty, missing, licence }. `tops` and `bottoms` share the first and the last place; `top` and `bottom`
// are the first of each. `eighty` countries reach 80 years, `sixty` are below 60.
export const listName_lifeExpectancy = 'Pays par espérance de vie';
// The lifeExpectancy list's data (named above): the page title. Text.
export const listTitle_lifeExpectancy = () => 'Pays par espérance de vie\u00a0: le classement · World Survey';
// The lifeExpectancy list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_lifeExpectancy = ({ n, years, top, bottom, topValue, bottomValue, median, tier }) => tierOf(tier, [
  `${n} pays classés par espérance de vie à la naissance (Banque mondiale, ${years}). En tête\u00a0: ${le(top)}, ${figYears(topValue)}\u202f; en dernier\u00a0: ${le(bottom)}, ${fixed(bottomValue, 1)}. Médiane\u00a0: ${fixed(median, 1)}.`,
  `${n} pays classés par espérance de vie à la naissance (Banque mondiale, ${years}). En tête\u00a0: ${le(top)}, ${figYears(topValue)}\u202f; en dernier\u00a0: ${le(bottom)}, ${fixed(bottomValue, 1)}.`,
]);
export const listDeck_lifeExpectancy = 'Espérance de vie à la naissance en années, de la plus longue à la plus courte';
// The lifeExpectancy list's data (named above): the first paragraph of the summary. HTML.
export const listP1_lifeExpectancy = ({ tops, bottoms, topValue, bottomValue, topYear, bottomYear }) => `L’espérance de vie à la naissance est la plus élevée ${et(tops.map((c) => auA(c)))}, avec ${figYears(topValue)} en ${topYear} (Banque mondiale), et la plus basse ${et(bottoms.map((c) => auA(c)))}, avec ${figYears(bottomValue)} (${bottomYear})\u00a0: un écart de ${figYears(topValue - bottomValue)}.`;
// The lifeExpectancy list's data (named above): the second paragraph of the summary. HTML.
export const listP2_lifeExpectancy = ({ n, years, eighty, sixty, median }) => `D’après ces mêmes chiffres (${years}), ${eighty} des ${n} pays disposant de données atteignent 80 ans ou plus et ${sixty} ${more(sixty, 'reste', 'restent')} sous les 60 ans. La médiane est de ${figYears(median)}. Les chiffres de la Banque mondiale sont arrondis ici à une décimale\u00a0: les pays de même valeur partagent donc le même rang.`;
// The lifeExpectancy list's data (named above): the third paragraph of the summary. HTML.
export const listP3_lifeExpectancy = ({ missing }) => `${lesA(missing, true)} ${vbs(missing, 'figure', 'figurent')} en fin de liste\u00a0: la Banque mondiale ne publie pas d’espérance de vie pour ${cesPays(missing)}.`;
export const listOrder_lifeExpectancy = 'de l’espérance de vie la plus longue à la plus courte';
// The lifeExpectancy list's data (named above): the caption of the table. HTML.
export const listCaption_lifeExpectancy = ({ licence: lic }) => `${rankCaption} Espérance de vie à la naissance\u00a0: Banque mondiale, dernière valeur par pays (année à côté de chaque chiffre), ${lic}.`;
// The lifeExpectancy list's data (named above): the description in the Dataset markup. Text.
export const listDataset_lifeExpectancy = ({ n, years }) => `Espérance de vie à la naissance en années pour ${n} pays, dernière valeur de la Banque mondiale par pays (${years}), classée de la plus élevée à la plus basse.`;
// The lifeExpectancy list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_lifeExpectancy = ({ top, bottom, topValue, bottomValue, topYear }) => `${Le(top)} en tête avec ${figYears(topValue)} (${topYear})\u202f; ${le(bottom)} en dernier avec ${fixed(bottomValue, 1)}.`;

// neighbours: { n, tops, nexts, topValue, nextValue, none, one, median, others, source, sourceName, licence }.
// `tops` border `topValue` countries, `nexts` come second with `nextValue`; `none` have no land neighbour and
// `one` exactly one; `others` are the neighbouring areas outside the list (escaped names).
// figCount(value): a median of counts, whole where it is whole.
export const figCount = (v) => (Number.isInteger(v) ? `${v}` : fixed(v, 1));
export const listName_neighbours = 'Pays par nombre de voisins';
// The neighbours list's data (named above): the page title. Text.
export const listTitle_neighbours = () => 'Pays par nombre de voisins\u00a0: le classement · World Survey';
// The neighbours list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_neighbours = ({ n, tops, topValue, none, tier }) => tierOf(tier, [
  `Les ${n} pays classés par nombre de voisins terrestres. En tête\u00a0: ${lesNoms(tops)}, ${topValue} voisins\u202f; ${none} pays n’en ont aucun. Chaque voisin mène à une comparaison côte à côte.`,
  `Les ${n} pays classés par nombre de voisins terrestres. En tête\u00a0: ${lesNoms(tops)}, ${topValue} voisins\u202f; ${none} pays n’en ont aucun.`,
]);
// The neighbours list's data (named above): the line under the h1. Text.
export const listDeck_neighbours = ({ n }) => `Le nombre de pays, parmi les ${n - 1} autres, que chacun touche par voie terrestre, du plus grand au plus petit`;
// The neighbours list's data (named above): the first paragraph of the summary. HTML.
export const listP1_neighbours = ({ tops, nexts, topValue, nextValue }) => `${tops.length === 1 ? `${lesA(tops, true)} ${vbs(tops, 'a', 'ont')} ${topValue} voisins terrestres` : `${lesA(tops, true)} partagent le record\u00a0: ${topValue} voisins terrestres`}, plus que tout autre pays\u202f; ${lesA(nexts)} ${vbs(nexts, 'suit', 'suivent')} avec ${nextValue}.`;
// The neighbours list's data (named above): the second paragraph of the summary. HTML.
export const listP2_neighbours = ({ n, none, one, median }) => `${none} des ${n} pays n’ont aucun voisin terrestre et ${one} n’en ${more(one, 'a', 'ont')} qu’un seul. La médiane est de ${figCount(median)}.`;
// The neighbours list's data (named above): the third paragraph of the summary. HTML.
export const listP3_neighbours = ({ n, others, source }) => `Les décomptes portent sur les frontières terrestres avec les ${n - 1} autres pays, telles que les indique ${source}, qui ne leur donne pas d’année.${others.length ? ` Les territoires voisins extérieurs à ces ${n} pays (${et(others)}) ne sont pas comptés.` : ''}`;
export const listOrder_neighbours = 'du plus grand nombre de voisins terrestres au plus petit';
// The neighbours list's data (named above): the caption of the table. HTML.
export const listCaption_neighbours = ({ sourceName, licence: lic }) => `${rankCaption} Frontières terrestres\u00a0: ${sourceName}, ${lic}. Le nom de chaque voisin ouvre la comparaison des deux pays.`;
// The neighbours list's data (named above): the description in the Dataset markup. Text.
export const listDataset_neighbours = ({ n }) => `Nombre de voisins terrestres de chacun des ${n} pays, comptés parmi ces mêmes ${n} pays à partir des listes de frontières du jeu de données world-countries.`;
export const listVariable_neighbours = 'Nombre de voisins terrestres';
// The neighbours list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_neighbours = ({ tops, topValue, none }) => `${lesNoms(tops, true)} en tête avec ${topValue} voisins\u202f; ${none} pays n’ont aucun voisin terrestre.`;

// smallest: { n, total, top, second, third, last, topValue, secondValue, thirdValue, lastValue, sum, bigger,
// biggerValue, biggerFromBottom, islands, landlocked, byRegion, source, sourceName, licence, wbLicence }.
// The `n` smallest of `total` cover `sum` km² together; `bigger` is the first country larger than all of them
// together (or null) and `biggerFromBottom` its place from the smallest; `byRegion` is [{ place, n }].
export const listName_smallest = 'Les plus petits pays du monde';
// The smallest list's data (named above): the page title. Text.
export const listTitle_smallest = ({ n }) => `Les ${n} plus petits pays du monde · World Survey`;
// The smallest list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_smallest = ({ n, top, second, third, topValue, secondValue, thirdValue, tier }) => tierOf(tier, [`Les ${n} plus petits pays par la superficie\u00a0: ${top.name} (${figArea(topValue)}), ${second.name} (${figArea(secondValue)}), ${third.name} (${figArea(thirdValue)}) et ${n - 3} autres, avec leur population.`]);
// The smallest list's data (named above): the left of the title block. Text.
export const listHead_smallest = ({ n, total }) => `Liste · les ${n} plus petits sur ${total}`;
// The smallest list's data (named above): the line under the h1. Text.
export const listDeck_smallest = ({ n }) => `Les ${n} pays à la plus petite superficie totale, du plus petit au plus grand`;
// The smallest list's data (named above): the first paragraph of the summary. HTML.
export const listP1_smallest = ({ total, top, second, topValue, secondValue, source }) => `${LeA(top)} ${vb(top, 'est', 'sont')} le plus petit des ${total} pays, avec ${figArea(topValue)}\u202f; ${leA(second)}, au deuxième rang, ${vb(second, 'couvre', 'couvrent')} ${figTimes(secondValue / topValue)} cette superficie, soit ${figArea(secondValue)}. Les superficies sont les superficies totales qu’indique ${source}, qui ne leur donne pas d’année.`;
// The smallest list's data (named above): the second paragraph of the summary. HTML.
export const listP2_smallest = ({ n, sum, bigger, biggerValue, biggerFromBottom, islands, landlocked, byRegion }) => `Réunis, les ${n} plus petits couvrent ${figArea(sum)}${bigger ? `, soit moins que la superficie ${duA(bigger)} (${figArea(biggerValue)}), ${biggerFromBottom === 1 ? 'le plus petit pays' : `${ord(biggerFromBottom)} plus petit pays`} par la superficie` : ''}. ${islands} des ${n} sont des pays insulaires sans frontière terrestre et ${landlocked} ${more(landlocked, 'n’a pas', 'n’ont pas')} d’accès à la mer. Par région\u00a0: ${inRegions(byRegion)}.`;
// The smallest list's data (named above): the third paragraph of the summary. HTML.
export const listP3_smallest = ({ last, lastValue }) => `Le plus grand pays de cette liste, ${leA(last)}, couvre ${figArea(lastValue)}. La colonne «\u00a0Carré\u00a0» donne le côté d’un carré de même superficie, pour mieux se représenter les tailles.`;
// { n }: the heading of its table.
export const listSection_smallest = ({ n }) => `Les ${n} plus petits`;
export const listOrder_smallest = 'du plus petit au plus grand';
// The smallest list's data (named above): the caption of the table. HTML.
export const listCaption_smallest = ({ sourceName, licence: lic, wbLicence }) => `Le rang 1 est le plus petit. Superficie\u00a0: ${sourceName}, ${lic}\u202f; la source ne donne pas d’année. Population\u00a0: Banque mondiale, dernière valeur (année à côté de chaque chiffre), ${wbLicence}. Carré\u00a0: le côté d’un carré de même superficie.`;
// The smallest list's data (named above): the name in the Dataset markup. Text.
export const listDatasetName_smallest = ({ n }) => `Les ${n} plus petits pays par la superficie`;
// The smallest list's data (named above): the description in the Dataset markup. Text.
export const listDataset_smallest = ({ n }) => `Les ${n} pays à la plus petite superficie totale en kilomètres carrés, d’après le jeu de données world-countries, avec la population de la Banque mondiale.`;
// The smallest list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_smallest = ({ top, second, topValue, secondValue }) => `${Le(top)} avec ${figArea(topValue)}, puis ${le(second)} avec ${figArea(secondValue)}.`;

// landlocked: { n, total, byRegion, absent, largest, smallest, populous, largestValue, smallestValue,
// populousValue, populousYear, double, enclaved, source, sourceName, licence, wbLicence }. `absent` are the
// regions (places) with none; `double` are bordered only by landlocked countries, `enclaved` by a single country.
export const listName_landlocked = 'Pays sans accès à la mer';
// The landlocked list's data (named above): the page title. Text.
export const listTitle_landlocked = ({ n }) => `Pays sans accès à la mer\u00a0: la liste des ${n} · World Survey`;
// The landlocked list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_landlocked = ({ n, largest, largestValue, double, tier }) => tierOf(tier, [
  `Les ${n} pays sans accès à la mer (pays enclavés), avec voisins, superficie et population. Le plus grand\u00a0: ${le(largest)} (${figArea(largestValue)}). Doublement ${more(double.length, 'enclavé', 'enclavés')}\u00a0: ${lesNoms(double)}.`,
  `Les ${n} pays sans accès à la mer (pays enclavés), avec voisins, superficie et population. Le plus grand\u00a0: ${le(largest)}, ${figArea(largestValue)}.`,
]);
export const listDeck_landlocked = 'Tous les pays sans accès à la mer, avec les voisins qui les entourent';
// The landlocked list's data (named above): the first paragraph of the summary. HTML.
export const listP1_landlocked = ({ n, total, byRegion, absent }) => `${n} des ${total} pays n’ont pas d’accès à la mer\u00a0: ${inRegions(byRegion)}${absent.length ? `, et aucun ${et(absent.map((p) => inRegion(p)))}` : ''}.`;
// The landlocked list's data (named above): the second paragraph of the summary. HTML.
export const listP2_landlocked = ({ largest, smallest, populous, largestValue, smallestValue, populousValue, populousYear }) => `Le plus grand est ${leA(largest)} (${figArea(largestValue)}) et le plus petit, ${leA(smallest)} (${figArea(smallestValue)})\u202f; ${leA(populous)} ${vb(populous, 'compte', 'comptent')} le plus d’habitants, ${figPeople(populousValue)} en ${populousYear} (Banque mondiale).`;
// The landlocked list's data (named above): the third paragraph of the summary. HTML.
export const listP3_landlocked = ({ double, enclaved }) => `${lesA(double, true)} n’${vbs(double, 'a', 'ont')} pour voisins que des pays eux-mêmes sans accès à la mer\u00a0: pour atteindre la mer depuis ${double.length === 1 ? ceKind(double[0]) : 'l’un ou l’autre'}, il faut franchir au moins deux frontières.${enclaved.length ? ` ${lesA(enclaved, true)} ${vbs(enclaved, 'est', 'sont')} ${enclaved.length > 1 ? `${acc(enclaved, ['chacun', 'chacune', 'chacun', 'chacune'])} ` : ''}${acc(enclaved, ['entouré', 'entourée', 'entourés', 'entourées'])} par un seul pays.` : ''}`;
// The landlocked list's data (named above): the last paragraph of the summary. HTML.
export const listP4_landlocked = ({ source }) => `L’absence d’accès à la mer, les superficies et les frontières sont celles qu’indique ${source}, qui ne leur donne pas d’année.`;
// The landlocked list's data (named above): the heading over the table (or over one region of the flags). Text.
export const listSection_landlocked = ({ n }) => `Les ${n} pays sans accès à la mer`;
// The landlocked list's data (named above): the caption of the table. HTML.
export const listCaption_landlocked = ({ sourceName, licence: lic, wbLicence }) => `Absence d’accès à la mer, frontières terrestres et superficie\u00a0: ${sourceName}, ${lic}\u202f; la source ne donne pas d’année. Population\u00a0: Banque mondiale, dernière valeur (année à côté de chaque chiffre), ${wbLicence}. Le nom de chaque voisin ouvre la comparaison des deux pays.`;
// The landlocked list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_landlocked = ({ byRegion, largest }) => `${upperFirst(inRegions(byRegion))}\u202f; le plus grand\u00a0: ${le(largest)}.`;

// island: { n, total, byRegion, largest, smallest, populous, fewest, largestValue, smallestValue, populousValue,
// populousYear, fewestValue, examples, noBorder, source, sourceName, licence, wbLicence }. `examples` are
// countries on islands that are left out because they have a land border; `noBorder` have none either but
// are not classed as island countries.
export const listName_island = 'Pays insulaires';
// The island list's data (named above): the page title. Text.
export const listTitle_island = ({ n }) => `Pays insulaires\u00a0: la liste des ${n} · World Survey`;
// The island list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_island = ({ n, largest, populous, largestValue, populousValue, tier }) => tierOf(tier, [
  `Les ${n} pays insulaires sans frontière terrestre, avec superficie et population. Le plus grand\u00a0: ${le(largest)} (${figArea(largestValue)})\u202f; le plus peuplé\u00a0: ${le(populous)} (${figPeople(populousValue)}).`,
  `Les ${n} pays insulaires sans frontière terrestre, avec superficie et population. Le plus grand\u00a0: ${le(largest)} (${figArea(largestValue)}).`,
]);
export const listDeck_island = 'Tous les pays insulaires qui ne partagent aucune frontière terrestre';
// The island list's data (named above): the first paragraph of the summary. HTML.
export const listP1_island = ({ n, total, byRegion }) => `${n} des ${total} pays sont des pays insulaires sans frontière terrestre\u00a0: ${inRegions(byRegion)}.`;
// The island list's data (named above): the second paragraph of the summary. HTML.
export const listP2_island = ({ largest, smallest, populous, fewest, largestValue, smallestValue, populousValue, populousYear, fewestValue }) => `Le plus grand par la superficie est ${leA(largest)} (${figArea(largestValue)}) et le plus petit, ${leA(smallest)} (${figArea(smallestValue)}). ${LeA(populous)} ${vb(populous, 'compte', 'comptent')} le plus d’habitants, ${figPeople(populousValue)} en ${populousYear} (Banque mondiale), et ${leA(fewest)}, le moins\u00a0: ${int(fewestValue)}.`;
// The island list's data (named above): the third paragraph of the summary. HTML.
export const listP3_island = ({ examples, noBorder, source }) => `Un pays qui a la moindre frontière terrestre est écarté, quelle que soit sa géographie${examples.length ? `\u00a0: ${lesA(examples)} en ${vbs(examples, 'a', 'ont')} une` : ''}.${noBorder.length ? ` ${lesA(noBorder, true)} n’${vbs(noBorder, 'a', 'ont')} pas non plus de frontière terrestre, mais les données ne classent pas ${cesPays(noBorder)} parmi les pays insulaires.` : ''} Les frontières et les superficies sont celles qu’indique ${source}, qui ne leur donne pas d’année.`;
// The island list's data (named above): the heading over the table (or over one region of the flags). Text.
export const listSection_island = ({ n }) => `Les ${n} pays insulaires`;
// The island list's data (named above): the caption of the table. HTML.
export const listCaption_island = ({ source, sourceName, licence: lic, wbLicence }) => `Les pays insulaires sont ici ceux qui n’ont aucune frontière terrestre, d’après les contours de Natural Earth et les listes de frontières de ${source}. Superficie\u00a0: ${sourceName}, ${lic}\u202f; la source ne donne pas d’année. Population\u00a0: Banque mondiale, dernière valeur (année à côté de chaque chiffre), ${wbLicence}.`;
// { link, licence }: the outlines' line of its Sources list (markup).
export const listSrcOutlines = ({ link, licence: lic }) => `Contours servant à distinguer les îles du continent\u00a0: ${link} 1:50m <span>(${licence(lic)})</span>.`;
// The island list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_island = ({ byRegion, largest }) => `${upperFirst(inRegions(byRegion))}\u202f; le plus grand\u00a0: ${le(largest)}.`;

// capitals: { n, north, south, northLat, southLat, southern, closeA, closeB, closeKm, lonely, lonelyNear,
// lonelyKm, wikidata, source, sourceName, licence }. `north` and `south` are the countries with the
// northernmost and southernmost capital; `closeA` and `closeB` have the two closest capitals; `lonely` has
// the most isolated one and `lonelyNear` the nearest to it; `wikidata` are capitals (escaped names) whose
// position comes from Wikidata. A capital is c.capitalHtml; a capital named like its country is printed once.
// « Monaco », « Rome (Italie) »; « Cité du Vatican (Vatican) » where only the English names are the same.
const capOf = (c) => (c.capitalSame && c.capital === c.name ? c.a : `${c.capitalHtml} (${c.a})`);
export const listName_capitals = 'Capitales du monde';
// The capitals list's data (named above): the page title. Text.
export const listTitle_capitals = ({ n }) => `Capitales du monde\u00a0: la liste des ${n} · World Survey`;
// The capitals list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_capitals = ({ n, north, south, northLat, southLat, tier }) => tierOf(tier, [' Tri par nom ou par latitude.', ''].map((end) => `Les capitales des ${n} pays et leurs coordonnées. La plus au nord\u00a0: ${north.capital} (${figLat(northLat)})\u202f; la plus au sud\u00a0: ${south.capital} (${figLat(southLat)}).${end}`));
// The capitals list's data (named above): the left of the title block. Text.
export const listHead_capitals = ({ n }) => `Liste · ${n} capitales`;
export const listDeck_capitals = 'Chaque pays avec sa capitale et la position de celle-ci, en latitude et en longitude';
// The capitals list's data (named above): the first paragraph of the summary. HTML.
export const listP1_capitals = ({ n, north, south, northLat, southLat, southern }) => `La plus au nord des ${n} capitales est ${capOf(north)}, à ${figLat(northLat)}, et la plus au sud, ${capOf(south)}, à ${figLat(southLat)}. ${southern} capitales se trouvent au sud de l’équateur.`;
// The capitals list's data (named above): the second paragraph of the summary. HTML.
export const listP2_capitals = ({ closeA, closeB, closeKm, lonely, lonelyNear, lonelyKm }) => `Les deux capitales les plus proches l’une de l’autre sont ${capOf(closeA)} et ${capOf(closeB)}, à ${figKm1(closeKm)} à vol d’oiseau. La plus isolée est ${capOf(lonely)}\u00a0: la capitale la plus proche, ${lonelyNear.capitalHtml}, est à ${figKm1(lonelyKm)}.`;
// The capitals list's data (named above): the third paragraph of the summary. HTML.
export const listP3_capitals = ({ source, wikidata }) => `Chaque pays figure avec une seule capitale, celle que retient ${source}\u202f; les coordonnées viennent de Natural Earth${wikidata.length ? ` (de Wikidata pour ${et(wikidata)})` : ''}, et les distances sont des distances à vol d’oiseau calculées à partir d’elles.`;
// The capitals list's data (named above): the heading over the table (or over one region of the flags). Text.
export const listSection_capitals = ({ n }) => `Les ${n} capitales`;
export const listOrder_capitals = 'par pays, A–Z';
// The capitals list's data (named above): the caption of the table. HTML.
export const listCaption_capitals = ({ sourceName, licence: lic, wikidata }) => `Noms des capitales\u00a0: ${sourceName}, ${lic}. Coordonnées\u00a0: Natural Earth 1:10m populated places, domaine public${wikidata.length ? `\u202f; Wikidata (CC0 1.0) pour ${et(wikidata)}` : ''}.`;
// { link, wikidata }: the positions' line of its Sources list (markup).
export const listSrcPositions = ({ link, wikidata }) => `Positions des capitales\u00a0: ${link} 1:10m populated places <span>(domaine public)</span>${wikidata.length ? `\u202f; Wikidata <span>(CC0 1.0)</span> pour ${et(wikidata)}` : ''}.`;
// The capitals list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_capitals = ({ north, south, northLat, southLat }) => `Du nord (${north.capital}, ${figLat(northLat)}) au sud (${south.capital}, ${figLat(southLat)}), avec leurs coordonnées.`;

// flags: { n, byRegion, regions, sourceName }. `regions` is the number of regions.
export const listName_flags = 'Drapeaux du monde';
// The flags list's data (named above): the page title. Text.
export const listTitle_flags = ({ n }) => `Drapeaux du monde\u00a0: les ${n} drapeaux de pays · World Survey`;
// The flags list's data (named above): the meta description; a higher tier asks for a shorter one. Text.
export const listDesc_flags = ({ n, byRegion, tier }) => tierOf(tier, [' Chaque drapeau mène à la fiche du pays.', ''].map((end) => `Les drapeaux des ${n} pays sur une page, par région\u00a0: ${regionCounts(byRegion)}.${end}`));
// The flags list's data (named above): the left of the title block. Text.
export const listHead_flags = ({ n }) => `Liste · ${n} drapeaux`;
// The flags list's data (named above): the right of the title block. Text.
export const listHeadRight_flags = ({ regions }) => `${regions} régions`;
export const listDeck_flags = 'Le drapeau de chaque pays, par région, avec un lien vers sa fiche';
// The flags list's data (named above): the first paragraph of the summary. HTML.
export const listP1_flags = ({ n, byRegion }) => `Les drapeaux des ${n} pays, regroupés par région\u00a0: ${inRegions(byRegion)}. Chaque drapeau ouvre la fiche de son pays, avec une carte, la capitale et les principaux chiffres.`;
// The flags list's data (named above): the second paragraph of the summary. HTML.
export const listP2_flags = ({ sourceName }) => `Tous les drapeaux sont dessinés ici dans le même cadre 4:3, d’après ${sourceName}\u00a0: les proportions officielles ne sont donc pas respectées.`;
// { place }: the heading of one region's flags.
export const listSection_flags = ({ place }) => `Drapeaux ${ofRegion(place)}`;
// The flags list's data (named above): beside the list on /lists/. Text.
export const listFig_flags = ({ n }) => `${n} drapeaux`;
// The flags list's data (named above): the line under the list on /lists/. Text.
export const listBlurb_flags = ({ byRegion }) => `Tous les drapeaux par région\u00a0: ${regionCounts(byRegion)}.`;

// ---------- /lists/ ----------

export const listsIndexTitle = 'Listes de pays\u00a0: classements et capitales · World Survey';
// { n, total }: its description: `n` lists of `total` countries.
export const listsIndexDesc = ({ n, total, tier }) => tierOf(tier, [' Chiffres avec année et source.', ''].map((end) => `${n} listes sur les ${total} pays\u00a0: population, superficie, économie, santé, territoire, énergie, gouvernance, capitales et drapeaux.${end}`));
export const listsIndexH1 = 'Listes de pays';
// { n }: the left of the title block of /lists/. Text.
export const listsIndexHead = ({ n }) => `Index des listes · ${n} feuilles`;
// { n }: a number of countries, on the right of a title block.
export const nCountriesLabel = ({ n }) => `${n} pays`;
// { total }: the line under the h1 of /lists/. Text.
export const listsIndexDeck = ({ total }) => `Classements et listes de référence pour les ${total} pays, établis à partir des mêmes chiffres que les fiches pays`;
export const listsIndexMore = 'Les points culminants et le sens de circulation viennent de Wikidata, et les scores de gouvernance des Indicateurs mondiaux de gouvernance de la Banque mondiale.';
// { n, total, source }: the lead paragraph (HTML); `source` is the short name of the dataset, escaped.
export const listsIndexLead = ({ n, total, source }) => `Ces ${n} listes classent ou regroupent les ${total} pays de cet atlas\u00a0: les 193 États membres des Nations unies, plus le Vatican et la Palestine. Les chiffres viennent de la Banque mondiale et de ${source}\u202f; chacun porte son année lorsque la source en donne une, et un pays sans chiffre est signalé comme n’ayant pas de données, jamais comme valant zéro. ${esc(listsIndexMore)}`;
// { href }: the second paragraph (HTML), with a link to the comparisons.
export const listsIndexSecond = ({ href }) => `Chaque liste relie chaque pays à sa propre fiche, et les tableaux peuvent être triés et filtrés par région. Pour mettre deux pays côte à côte, voyez les <a href="${href}">comparaisons de voisins</a>.`;
export const listsIndexSection = 'Toutes les listes';
export const listsIndexItemList = 'Listes de pays';
export const listsIndexComputed = 'Les rangs, les médianes, les densités et les distances sont calculés par World Survey à partir de ces sources.';
// { link, licence }, { link, licence }, { link, licence, date }: three more lines of its Sources list (markup).
export const listsIndexSourceWgi = ({ link, licence: lic }) => `Scores de gouvernance\u00a0: ${link}, dernière valeur par pays ${licence(lic)}.`;
// { link, licence }: the Wikidata line of the Sources list of /lists/ (markup).
export const listsIndexSourceWikidata = ({ link, licence: lic }) => `Points culminants et sens de circulation\u00a0: ${link} ${licence(lic)}.`;
// { link, licence, date }: the later World Bank retrieval in that Sources list; `date` is an ISO date (markup).
export const listsIndexSourceFacts = ({ link, licence: lic, date }) => `Chiffres des listes des rubriques Population, Économie, Territoire et énergie, et Connectivité\u00a0: ${link}, dernière valeur par pays ${licence(lic)}\u202f; ceux qui ne figuraient pas encore sur les fiches pays ont été consultés le ${jour(date)}.`;

// ---------- Listes tirées des faits : une page de classement par fait classé ----------
// Figures arrive printed by the fact's own factFig_ entry (`fig`, `topFig` …); countries are links in the
// paragraphs (HTML) and plain names in descriptions and blurbs (text).

// { list }: the page title from the list's name.
export const rankingTitle = ({ list, tier }) => tierOf(tier, [`${list} · World Survey`, list]);
export const cellWithData = 'Pays avec données';
// { k }: several countries share a title block cell.
export const rankingTied = ({ k }) => `${int(k)} pays`;
// { most, tops, n, fig, when, source }: the lead. `tops` share rank 1 of `n`; `most` is the fact's factMost_
// entry; `when` is their year when they share one, else null; `source` the short source name.
export function rankingLead({ most, tops, n, fig, when, source }) {
  const k = tops.length, tail = `${when ? ` en ${when}` : ''} (${source})`;
  if (k <= 4) return `${lesA(tops, true)} ${vbs(tops, 'a', 'ont')} ${most} des ${n} pays disposant de données\u00a0: ${fig}${tail}.`;
  return `${int(k)} des ${n} pays disposant de données ont ${most}\u00a0: ${fig}${tail}.`;
}
// { second, fig, when }: the country in second place.
export const rankingFollows = ({ second, fig, when }) => `${LeA(second)} ${vb(second, 'suit', 'suivent')} avec ${fig}${when ? ` (${when})` : ''}.`;
// { bottoms, fig, when }: the countries that share the last place.
export function rankingBottom({ bottoms, fig, when }) {
  const k = bottoms.length;
  if (k === 1) return `À l’autre bout de la liste, ${lesA(bottoms)} ${vbs(bottoms, 'affiche', 'affichent')} ${fig}${when ? ` (${when})` : ''}.`;
  if (k <= 4) return `À l’autre bout de la liste, ${lesA(bottoms)} affichent le même chiffre\u00a0: ${fig}.`;
  return `À l’autre bout de la liste, ${nPays(k)} affichent ${fig}.`;
}
// { fig, split }: the median; `split` when it really divides the list in two.
export const rankingMedian = ({ fig, split }) => (split ? `La médiane est de ${fig}\u00a0: la moitié des pays se situent au-dessus, l’autre moitié en dessous.` : `La médiane est de ${fig}.`);
// { lo, hi, source }: the years the figures are from.
export const rankingYears = ({ lo, hi, source }) => (lo == null ? '' : lo === hi ? `Tous les chiffres portent sur ${lo}.` : `Chaque chiffre est le dernier que publie ${laSource(source)} pour le pays\u00a0: les années vont donc de ${lo} à ${hi}.`);
// { date }: figures from Wikidata carry no year; `date` is the ISO date they were read.
export const rankingUndated = ({ date }) => `Les chiffres sont ceux que Wikidata indiquait le ${jour(date)}\u202f; la source ne leur donne pas d’année.`;
export const rankingRoundedRanks = 'Les rangs reposent sur les valeurs non arrondies\u00a0: deux pays peuvent donc afficher le même chiffre arrondi avec des rangs différents.';
// { items, minYear }: countries with a figure too old to rank; each item is { c, year }. Named when eight at most.
export const rankingStale = ({ items, minYear }) => (items.length <= 8 ? listStale({ items, minYear }) : `${upperFirst(nPays(items.length))} ont des chiffres antérieurs à ${minYear}, affichés sous le classement mais non classés.`);
// { countries, source }: countries without a figure. Named when eight at most.
export const rankingMissing = ({ countries, source }) => (countries.length <= 8
  ? `${upperFirst(laSource(source))} n’a pas de chiffre pour ${lesA(countries)}\u202f; ${countries.length === 1 ? `${ceKind(countries[0])} figure` : 'ces pays figurent'} en fin de liste, sans rang.`
  : `${upperFirst(nPays(countries.length))} n’ont pas de chiffre dans les données ${deLaSource(source)} et figurent en fin de liste, sans rang.`);
// { k }: countries without a usable highest point.
export const rankingMissingPeak = ({ k }) => `${upperFirst(nPays(k))} ${more(k, 'figure', 'figurent')} en fin de liste, sans rang\u00a0: Wikidata n’indique pas de point culminant pour ${more(k, 'ce pays', 'ces pays')}, ou lui donne deux altitudes différentes.`;
// { deck }: beside the table heading: the order, which is what follows the last comma of the fact's deck.
export const rankingSectionSub = ({ deck, order }) => order || deck;
// { row, source, licence, dated }: the table caption; `row` is the fact's label.
export const rankingTableCaption = ({ row, source, licence: lic, dated }) => `${rankCaption} ${row}\u00a0: ${source}${dated ? ', dernière valeur par pays (année à côté de chaque chiffre)' : ', tel que consulté\u202f; sans année'}, ${lic}.`;
// { name }: how the highest points' source is named in that caption.
export const rankingPeakSource = ({ name }) => `${name} (déclarations P610 et P2044)`;
// { minYear }: added to the caption when the table holds figures too old to rank.
export const rankingStaleCaption = ({ minYear }) => `Les chiffres antérieurs à ${minYear} sont affichés mais non classés.`;
// { by, n, source, years, top, k, topFig, bottom, bottomFig, medFig, tier }: the description; `by` is the fact's
// factBy_ entry, `k` how many share the top figure.
export function rankingDesc({ by, n, source, years, top, k, topFig, bottom, bottomFig, medFig, tier }) {
  const head = `${n} pays classés selon ${by} (${source}${years ? `, ${years}` : ''}).`;
  const first = k === 1 ? `En tête\u00a0: ${le(top)}, ${topFig}` : `${int(k)} pays partagent la première place\u00a0: ${topFig}`;
  return tierOf(tier, [
    `${head} ${first}\u202f; en dernier\u00a0: ${le(bottom)}, ${bottomFig}. Médiane\u00a0: ${medFig}.`,
    `${head} ${first}. Médiane\u00a0: ${medFig}.`,
    `${head} ${first}.`,
    `${head} Chaque chiffre porte son année et sa source.`,
    head,
  ]);
}
// { list, deck, n, source, years }: the description of the Dataset markup, made from the fact's deck without its order.
export const rankingDatasetDesc = ({ deck, lead, n, source, years }) => `${lead || deck} pour ${n} pays\u00a0: ${years ? `dernière valeur ${deLaSource(source)} par pays (${years})` : `d’après ${source}`}, de la valeur la plus élevée à la plus basse.`;
// { top, k, topFig, bottom, bottomFig }: the line under the list on /lists/.
export const rankingBlurb = ({ top, k, topFig, bottom, bottomFig }) => (k === 1 ? `${Le(top)} en tête avec ${topFig}\u202f; ${le(bottom)} en dernier avec ${bottomFig}.` : `${int(k)} pays partagent la première place avec ${topFig}\u202f; ${le(bottom)} en dernier avec ${bottomFig}.`);
export const rankingComputed = 'Les rangs et la médiane sont calculés par World Survey à partir de ces chiffres.';
// { link, sourceLink, licence }: the World Bank line of its Sources list (markup).
export const rankingSourceWb = ({ link, sourceLink, licence: lic }) => `${link}\u00a0: ${sourceLink}, dernière valeur par pays ${licence(lic)}.`;
export const rankingGovernanceNote = 'Le score va de 0 à 100 et un score plus élevé indique une meilleure gouvernance. C’est une estimation assortie d’une marge d’erreur\u00a0: les petits écarts entre pays ont donc peu de sens.';
export const rankingPeakWhat = 'Point culminant et altitude (déclarations P610 et P2044)';
// { tops, n, peak, fig }: the lead of the highest points; `peak` is the mountain's name, escaped.
export const rankingPeakLead = ({ tops, n, peak, fig }) => `${lesA(tops, true)} ${tops.length === 1 ? vbs(tops, 'a', 'ont') : 'partagent'} le point culminant le plus élevé des ${n} pays disposant de données\u00a0: ${sommet(peak)}, à ${fig} (Wikidata).`;
// { bottom, peak, fig }: the lowest of the highest points.
export const rankingPeakBottom = ({ bottom, peak, fig }) => `À l’autre bout de la liste ${vb(bottom, 'figure', 'figurent')} ${leA(bottom)}, dont le point culminant, ${sommet(peak)}, atteint ${fig}.`;
// { over4000, under500 }: how many countries have a point above 4,000 m and how many nothing above 500 m.
export const rankingPeakCounts = ({ over4000, under500 }) => `${upperFirst(nPays(over4000))} ${more(over4000, 'a', 'ont')} un sommet au-dessus de ${int(4000)}\u00a0m et ${under500} n’${more(under500, 'a', 'ont')} rien de plus haut que 500\u00a0m.`;
export const datasetWikidataPublisher = 'contributeurs de Wikidata';
export const datasetPeakTitle = 'Wikidata\u00a0: point culminant (P610) et altitude au-dessus du niveau de la mer (P2044)';

// ---------- La liste des pays où l’on roule à gauche ----------

// { n }: its title.
export const leftTitle = ({ n }) => `Pays où l’on roule à gauche\u00a0: la liste des ${n} · World Survey`;
// { n, total, byRegion, top, tier }: its description; `top` is the most populous of them.
export const leftDesc = ({ n, total, byRegion, top, tier }) => tierOf(tier, [
  `Les ${n} pays sur ${total} où l’on roule à gauche, par région\u00a0: ${regionCounts(byRegion)}. Le plus peuplé\u00a0: ${le(top)}.`,
  `Les ${n} pays sur ${total} où l’on roule à gauche\u00a0: ${regionCounts(byRegion)}.`,
  `Les ${n} pays sur ${total} où l’on roule à gauche, avec capitale, population et région.`,
]);
export const leftDeck = 'Tous les pays où la circulation se fait à gauche';
export const leftCellLeft = 'Conduite à gauche';
export const leftCellRight = 'Conduite à droite';
export const cellRegions = 'Régions';
// { n, total, byRegion }: the lead (HTML).
export const leftLead = ({ n, total, byRegion }) => `On roule à gauche dans ${n} des ${total} pays\u00a0: ${inRegions(byRegion)}. Dans les ${total - n} autres, on roule à droite.`;
// { top, population, year, largest, area }: the most populous and the largest of them (HTML).
export const leftSecond = ({ top, population, year, largest, area }) => `Le plus peuplé de ces pays est ${leA(top)}, avec ${habitants(population)} en ${year} (Banque mondiale)\u202f; le plus grand par la superficie est ${leA(largest)}, avec ${figArea(area)}.`;
// { islands, n }: how many of them are island countries.
export const leftThird = ({ islands, n }) => `${islands} des ${n} sont des pays insulaires sans frontière terrestre.`;
// { date }: where the side comes from; `date` is an ISO date.
export const leftSource = ({ date }) => `Le sens de circulation est celui que Wikidata indiquait le ${jour(date)}\u202f; la source ne lui donne pas d’année.`;
// { n }: the heading of its table.
export const leftSection = ({ n }) => `Les ${n} pays où l’on roule à gauche`;
// { wc, wb }: its caption; `wc` names the dataset and its licence, `wb` is the World Bank licence.
export const leftCaption = ({ wc, wb }) => `Sens de circulation\u00a0: Wikidata (déclaration P1622), CC0 1.0, tel que consulté\u202f; sans année. Capitale et superficie\u00a0: ${wc}. Population\u00a0: Banque mondiale, dernière valeur (année à côté de chaque chiffre), ${wb}.`;
export const leftWhat = 'Sens de circulation (déclaration P1622)';
export const leftWcWhat = 'Capitales et superficie';
// { byRegion, total, n }: the line under the list on /lists/.
export const leftBlurb = ({ byRegion, total, n }) => `${upperFirst(inRegions(byRegion))}\u202f; dans les ${total - n} autres pays, on roule à droite.`;
export const leftComputed = 'Les décomptes sont calculés par World Survey à partir de ces déclarations.';

// ---------- Pages des langues, des monnaies et des organisations : ce qu’elles partagent ----------

export const colGdp = 'PIB';
export const hubRelatedLists = 'Listes associées';
export const hubFind = 'Trouver ces pays sur le globe';
// { membership, rest }: two retrieval dates on an organisation page (ISO dates).
export const hubRetrievedTwo = ({ membership, rest }) => `Composition consultée le ${jour(membership)}\u202f; autres chiffres consultés le ${jour(rest)}.`;
export const hubComputed = 'Les décomptes et les totaux sont calculés par World Survey à partir de ces chiffres.';
// { link, licence }: lines of a hub's Sources list (markup).
export const hubSourcePopulation = ({ link, licence: lic }) => `Population\u00a0: ${link}, dernière valeur par pays ${licence(lic)}.`;
// { link, licence }: the World Bank line of a currency page's Sources list (markup).
export const hubSourceGdpPopulation = ({ link, licence: lic }) => `PIB en dollars US courants et population\u00a0: ${link}, dernière valeur par pays ${licence(lic)}.`;
export const hubOrgWcWhat = 'Noms des pays, capitales, régions et superficie';
export const hubMore_languages = 'Autres langues';
export const hubMore_currencies = 'Autres monnaies';
export const hubMore_organisations = 'Autres organisations';
export const moreLabel = 'Plus';
// { names, limit }: the first countries of a list for a description: « Argentine, Bolivie, Chili et 18 autres ».
export const firstNames = ({ names, limit }) => (names.length <= limit + 1 ? et(names) : `${names.slice(0, limit).join(', ')} et ${names.length - limit} autres`);
// { byRegion }: where a hub's countries are: « 12 en Afrique et 3 en Asie ». Text; [{ place, n }], most first.
export const inRegionsText = ({ byRegion }) => inRegions(byRegion);
// { k, population, years, area }: the countries' populations added up, said plainly so it is not read as a
// count of speakers or users. `years` is "2025" or "2023–2025".
export const hubTogether = ({ k, population, years, area }) => `Ensemble, les ${k} pays comptent ${habitants(population)} selon les derniers chiffres de la Banque mondiale (${years}) et couvrent ${figArea(area)}.`;
// { top, population, year, largest, area }: the most populous and the largest member (HTML).
export const hubBiggest = ({ top, population, year, largest, area }) => `Le plus peuplé est ${leA(top)}, avec ${habitants(population)} en ${year} (Banque mondiale)\u202f; ${top.iso3 && largest.iso3 === top.iso3 ? 'c’est aussi le plus grand par la superficie' : `le plus grand par la superficie est ${leA(largest)}`}, avec ${figArea(area)}.`;

// ---------- Langues ----------
// `name` is the language in the page's language (data/names.json): a lower-case noun in French. On a page
// about one country, `c` is it and `place` where it is.

export const languagesTitle = 'Langues officielles du monde par pays · World Survey';
export const languagesH1 = 'Langues';
// { total }: under the h1 of /languages/.
export const languagesDeck = ({ total }) => `Les langues officielles des ${total} pays, chacune avec les pays dont elle est langue officielle`;
// { n, total, top, tier }: its description; `top` is [{ name, k }], the languages most countries list.
export const languagesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} langues officielles des ${total} pays, d’après world-countries\u00a0: ${top.map(({ name, k }, i) => `${name} dans ${k}${i ? '' : ' pays'}`).join(', ')}. Une page par langue, avec ses pays.`]);
// { n }: the left of the title block of /languages/. Text.
export const languagesHead = ({ n }) => `Index des langues · ${n} feuilles`;
// { n, total, href, top, topK, single, source }: the lead (HTML); `top` is listed by `topK` countries, the
// most, and `href` is its page; `single` languages are listed by one country only.
export const languagesLead = ({ n, total, href, top, topK, single, source }) => `Le jeu de données ${source} recense ${n} langues officielles dans les ${total} pays de cet atlas. <a href="${href}">${esc(upperFirst(leLangue(top)))}</a> est langue officielle du plus grand nombre de pays, ${topK}\u202f; ${single} langues ne le sont que dans un seul pays.`;
export const languagesSecond = 'Chaque langue ouvre une page avec les pays dont elle est langue officielle, leurs capitales, leur population et leur superficie. La liste ne recense que les langues officielles et ne dit rien du nombre de personnes qui parlent chacune.';
export const languagesSection = 'Toutes les langues';
export const mostCountriesFirst = 'du plus grand nombre de pays au plus petit';
// { k }: beside a language or currency on its index: how many countries list it.
export const hubCountries = ({ k }) => nPays(k);
// { name, k, c, tier }: the title of a language page.
export const languageTitle = ({ name, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${upperFirst(name)}\u00a0: langue officielle ${du(c)} · World Survey` : `${upperFirst(name)}\u00a0: langue officielle de ${k} pays · World Survey`,
  `${upperFirst(name)}\u00a0: une langue officielle · World Survey`,
  `${upperFirst(name)} (langue) · World Survey`,
]);
// { name, k, total, c, first, population, year, tier }: its description; `first` names its first countries.
export const languageDesc = ({ name, k, total, c, first, population, year, tier }) => tierOf(tier, k === 1
  ? [
      `${upperFirst(leLangue(name))} est une langue officielle ${du(c)}, d’après world-countries.${c.capital ? ` Capitale\u00a0: ${c.capital}` : ''}${population ? `${c.capital ? ',' : ''} population\u00a0: ${figPeople(population)} (${year})` : ''}${c.capital || population ? '. Avec' : ' Avec'} les autres langues du pays.`,
      `${upperFirst(leLangue(name))} est une langue officielle ${du(c)}, d’après world-countries, avec la capitale, la population et les autres langues du pays.`,
      `${upperFirst(leLangue(name))} est une langue officielle ${du(c)}, d’après world-countries.`,
    ]
  : [
      `${upperFirst(leLangue(name))} est une langue officielle de ${k} des ${total} pays, d’après world-countries\u00a0: ${first}. Avec la capitale, la population et la superficie de chacun.`,
      `${upperFirst(leLangue(name))} est une langue officielle de ${k} des ${total} pays, d’après world-countries, avec la capitale, la population et la superficie de chacun.`,
    ]);
// { k }: the left of its title block.
export const languageHead = ({ k }) => `Langue · ${nPays(k)}`;
// { k, c }: under its h1.
export const languageDeck = ({ k, c }) => (k === 1 ? `Une langue officielle ${du(c)}` : `Une langue officielle de ${k} pays`);
export const cellCountries = 'Pays';
// { name, k, total, byRegion, c, place, source }: the lead (HTML).
export const languageLead = ({ name, k, total, byRegion, c, place, source }) => (k === 1
  ? `Le jeu de données ${source} recense ${esc(leLangue(name))} comme langue officielle de l’un des ${total} pays de cet atlas\u00a0: ${leA(c)}, ${esc(inWhere(place))}.`
  : `Le jeu de données ${source} recense ${esc(leLangue(name))} comme langue officielle de ${k} des ${total} pays de cet atlas\u00a0: ${inRegions(byRegion)}.`);
// { c, population, year, area, name }: the one country that lists it (HTML).
export const languageOne = ({ c, population, year, area, name }) => `${LeA(c)} ${vb(c, 'compte', 'comptent')} ${habitants(population)} (${year}, Banque mondiale) et ${vb(c, 'couvre', 'couvrent')} ${figArea(area)}. C’est la population du pays, non le nombre de personnes qui parlent ${esc(leLangue(name))}.`;
// { c, area }: the same when the World Bank has no population figure (HTML).
export const languageOneNoPop = ({ c, area }) => `${LeA(c)} ${vb(c, 'couvre', 'couvrent')} ${figArea(area)}. La Banque mondiale ne publie pas de chiffre de population pour ${ceKind(c)}.`;
// { name }: after the countries' populations (HTML).
export const languageNotSpeakers = ({ name }) => `Ce sont les populations des pays, non le nombre de personnes qui parlent ${esc(leLangue(name))}.`;
// { k, links }: the country's other official languages; `links` are their names as links.
export const languageOthers = ({ k, links }) => `Le pays a ${count(k, true)} ${more(k, 'autre langue officielle', 'autres langues officielles')}\u00a0: ${et(links)}.`;
export const languageLimit = 'La liste suit world-countries, qui ne recense que les langues officielles et ne dit rien du nombre de personnes qui parlent chacune.';
// { name, k }: the heading of its table and the name of its list in the markup.
export const languageSection = ({ name, k }) => (k === 1 ? `Le pays dont ${leLangue(name)} est langue officielle` : `Les ${k} pays dont ${leLangue(name)} est langue officielle`);
export const languageOtherCol = 'Autres langues officielles';
// { wc, wb }: its table caption.
export const languageCaption = ({ wc, wb }) => `Langues officielles, capitale et superficie\u00a0: ${wc}\u202f; la source ne donne pas d’année. Population\u00a0: Banque mondiale, dernière valeur (année à côté de chaque chiffre), ${wb}.`;
// { name }: the heading over the languages that share a country with this one.
export const languageAlongside = ({ name }) => `Langues officielles aux côtés ${duLangue(name)}`;
// { place }: the heading over more languages of a region.
export const languageMoreOf = ({ place }) => `Autres langues ${ofRegion(place)}`;
export const languageWcWhat = 'Langues officielles, noms des pays, capitales, régions et superficie';

// ---------- Monnaies ----------
// A currency is { name, en, code, symbol }: `name` in the page's language (a lower-case noun in French),
// `en` the English name.

export const currenciesTitle = 'Monnaies du monde par pays · World Survey';
export const currenciesH1 = 'Monnaies';
// { total }: under the h1 of /currencies/. Text.
export const currenciesDeck = ({ total }) => `Les monnaies des ${total} pays, chacune avec les pays où elle a cours`;
// { n, total, top, tier }: the description of /currencies/; `top` is [{ currency, k }], most countries first.
export const currenciesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} monnaies des ${total} pays, d’après world-countries\u00a0: ${top.slice(0, 2).map(({ currency, k }, i) => `${laMonnaie(currency)} dans ${k}${i ? '' : ' pays'}`).join(', ')}. Une page par monnaie, avec ses pays.`]);
// { n }: the left of the title block of /currencies/. Text.
export const currenciesHead = ({ n }) => `Index des monnaies · ${n} feuilles`;
// { n, total, href, top, topK, single, source }: the lead (HTML); `top` is the currency most countries list.
export const currenciesLead = ({ n, total, href, top, topK, single, source }) => `Le jeu de données ${source} recense ${n} monnaies dans les ${total} pays de cet atlas. <a href="${href}">${esc(upperFirst(laMonnaie(top)))}</a> est la monnaie du plus grand nombre de pays, ${topK}\u202f; ${single} monnaies n’ont cours que dans un seul pays.`;
export const currenciesSecond = 'Chaque monnaie ouvre une page avec les pays où elle a cours, leurs capitales, leur PIB et leur population. Certains pays ont plus d’une monnaie, et le jeu de données peut tarder à refléter un changement de monnaie.';
export const currenciesSection = 'Toutes les monnaies';
// { currency }: a currency with its code, as a link label (« euro (EUR) »).
export const currencyLabel = ({ currency }) => `${currency.name} (${currency.code})`;
// { currency, k, c, tier }: the title of a currency page.
export const currencyTitle = ({ currency, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${upperFirst(currency.name)} (${currency.code})\u00a0: monnaie ${du(c)} · World Survey` : `${upperFirst(currency.name)} (${currency.code})\u00a0: monnaie de ${k} pays · World Survey`,
  `${upperFirst(currency.name)} (${currency.code})\u00a0: les pays qui l’utilisent · World Survey`,
  `${upperFirst(currency.name)} (${currency.code}) · World Survey`,
  `${upperFirst(currency.name)} · World Survey`,
]);
// { currency, k, total, c, first, tier }: its description.
export const currencyDesc = ({ currency, k, total, c, first, tier }) => tierOf(tier, k === 1
  ? [
      `${upperFirst(laMonnaie(currency))} (${currency.code}) est une monnaie ${du(c)}, d’après world-countries.${c.capital ? ` Capitale\u00a0: ${c.capital}.` : ''} Avec le PIB, la population et les autres monnaies du pays.`,
      `${upperFirst(laMonnaie(currency))} (${currency.code}) est une monnaie ${du(c)}, d’après world-countries, avec le PIB et la population.`,
    ]
  : [
      `${upperFirst(laMonnaie(currency))} (${currency.code}) est une monnaie de ${k} des ${total} pays, d’après world-countries\u00a0: ${first}. Avec le PIB et la population de chacun.`,
      `${upperFirst(laMonnaie(currency))} (${currency.code}) est une monnaie de ${k} des ${total} pays, d’après world-countries, avec le PIB et la population de chacun.`,
    ]);
// { k }: the left of a currency page's title block. Text.
export const currencyHead = ({ k }) => `Monnaie · ${nPays(k)}`;
// { currency, k, c }: under its h1.
export const currencyDeck = ({ currency, k, c }) => `${currency.code}${currency.symbol ? ` · ${currency.symbol}` : ''} · ${k === 1 ? `une monnaie ${du(c)}` : `une monnaie de ${k} pays`}`;
export const cellIsoCode = 'Code ISO';
export const cellLargestEconomy = 'Première économie';
// { currency, k, total, byRegion, c, place, source }: the lead (HTML).
export const currencyLead = ({ currency, k, total, byRegion, c, place, source }) => (k === 1
  ? `Le jeu de données ${source} recense ${esc(laMonnaie(currency))} (${esc(currency.code)}) comme monnaie de l’un des ${total} pays de cet atlas\u00a0: ${leA(c)}, ${esc(inWhere(place))}.`
  : `Le jeu de données ${source} recense ${esc(laMonnaie(currency))} (${esc(currency.code)}) comme monnaie de ${k} des ${total} pays de cet atlas\u00a0: ${inRegions(byRegion)}.`);
// { top, gdp, year, populous, population, populationYear }: the largest economy and the most populous (HTML).
export const currencyEconomy = ({ top, gdp, year, populous, population, populationYear }) => `Parmi eux, la plus grande économie est celle ${duA(top)}, avec un PIB de ${figUsd(gdp)} en ${year} (Banque mondiale, dollars US courants)\u202f; ${top.iso3 && populous.iso3 === top.iso3 ? 'c’est aussi le pays le plus peuplé' : `le plus peuplé est ${leA(populous)}`}, avec ${habitants(population)} en ${populationYear}.`;
// { c, gdp, year, population, populationYear }: the one country that lists it (HTML).
export const currencyOne = ({ c, gdp, year, population, populationYear }) => `${LeA(c)} ${vb(c, 'avait', 'avaient')} un PIB de ${figUsd(gdp)} en ${year} (Banque mondiale, dollars US courants) et ${habitants(population)} en ${populationYear}.`;
// { c, population, populationYear }: the same without a GDP figure; `population` may be missing too (HTML).
export const currencyOneNoGdp = ({ c, population, populationYear }) => (population
  ? `${LeA(c)} ${vb(c, 'comptait', 'comptaient')} ${habitants(population)} en ${populationYear} (Banque mondiale). La Banque mondiale ne publie pas de PIB pour ${ceKind(c)}.`
  : `La Banque mondiale ne publie ni PIB ni chiffre de population pour ${leA(c)}.`);
// { k, links }: the country's other currencies; `links` are their labels as links.
export const currencyOthers = ({ k, links }) => `Le pays a ${count(k, true)} ${more(k, 'autre monnaie', 'autres monnaies')}\u00a0: ${et(links)}.`;
export const currencyLimit = 'La liste suit world-countries 5.1.0. Certains pays ont plus d’une monnaie, et le jeu de données peut tarder à refléter un changement de monnaie.';
// { currency, k }: the heading of its table.
export const currencySection = ({ currency, k }) => (k === 1 ? `Le pays qui utilise ${laMonnaie(currency)}` : `Les ${k} pays qui utilisent ${laMonnaie(currency)}`);
export const currencyOtherCol = 'Autres monnaies';
// { wc, wb }: the caption of its table; `wc` names the dataset and its licence, `wb` is the World Bank licence.
export const currencyCaption = ({ wc, wb }) => `Monnaies et capitales\u00a0: ${wc}\u202f; la source ne donne pas d’année. PIB en dollars US courants et population\u00a0: Banque mondiale, dernière valeur (année à côté de chaque chiffre), ${wb}.`;
// { currency }: the heading over the currencies that share a country with this one. Text.
export const currencyAlongside = ({ currency }) => `Monnaies utilisées aux côtés ${deLaMonnaie(currency)}`;
// { place }: the heading over more currencies of a region. Text.
export const currencyMoreOf = ({ place }) => `Autres monnaies ${ofRegion(place)}`;
export const currencyWcWhat = 'Monnaies avec leurs codes et symboles, noms des pays, capitales et régions';

// ---------- Organisations internationales ----------
// orgName_: as printed in links and headings. orgFull_: the formal name where the short one is an abbreviation.
// orgAlso_: who else the organisation counts that is not among the 195 countries, written from the
// organisation's own member list on the date in tools/facts/registry.mjs (EXPECT_AS_OF). Review when
// membership changes.
export const orgName_un = 'Nations unies';
export const orgAlso_un = 'Les deux autres pays de cet atlas, le Vatican et la Palestine, sont des États observateurs auprès des Nations unies, et non des membres.';
export const orgName_eu = 'Union européenne';
export const orgName_nato = 'OTAN';
export const orgFull_nato = 'Organisation du traité de l’Atlantique nord';
export const orgName_au = 'Union africaine';
export const orgAlso_au = 'L’Union africaine compte 55 États membres. Le 55e, la République arabe sahraouie démocratique, ne fait pas partie des 195 pays de cet atlas.';
export const orgName_oecd = 'OCDE';
export const orgFull_oecd = 'Organisation de coopération et de développement économiques';
export const orgName_g20 = 'G20';
export const orgFull_g20 = 'Groupe des vingt';
export const orgAlso_g20 = 'L’Union européenne et l’Union africaine sont également membres du G20. Ce ne sont pas des pays\u00a0: elles ne figurent donc pas dans cette liste.';
export const orgName_g7 = 'G7';
export const orgFull_g7 = 'Groupe des sept';
export const orgName_arabLeague = 'Ligue arabe';
export const orgFull_arabLeague = 'Ligue des États arabes';
export const orgName_efta = 'AELE';
export const orgFull_efta = 'Association européenne de libre-échange';
export const orgName_osce = 'OSCE';
export const orgFull_osce = 'Organisation pour la sécurité et la coopération en Europe';
export const orgAlso_osce = 'L’OSCE appelle ses membres des États participants. Le Saint-Siège en fait partie\u202f; il figure ici sous le nom de Vatican.';
export const orgName_nordicCouncil = 'Conseil nordique';
export const orgAlso_nordicCouncil = 'Les îles Féroé, le Groenland et Åland envoient aussi des membres au Conseil nordique, au sein des délégations du Danemark et de la Finlande.';
export const orgName_ecowas = 'CEDEAO';
export const orgFull_ecowas = 'Communauté économique des États de l’Afrique de l’Ouest';
export const orgName_apec = 'APEC';
export const orgFull_apec = 'Coopération économique pour l’Asie-Pacifique';
export const orgAlso_apec = 'L’APEC compte 21 économies membres. Hong Kong et le Taipei chinois sont les deux qui ne font pas partie des 195 pays de cet atlas.';
export const orgName_caricom = 'CARICOM';
export const orgFull_caricom = 'Communauté caribéenne';
export const orgAlso_caricom = 'La CARICOM compte 15 membres à part entière. Le 15e, Montserrat, est un territoire britannique d’outre-mer et ne fait pas partie des 195 pays de cet atlas.';
// Not published while Wikidata fails their membership check; named here so they need no code change later.
export const orgName_asean = 'ASEAN';
export const orgFull_asean = 'Association des nations de l’Asie du Sud-Est';
export const orgName_commonwealth = 'Commonwealth';
export const orgName_councilOfEurope = 'Conseil de l’Europe';
export const orgName_opec = 'OPEP';
export const orgFull_opec = 'Organisation des pays exportateurs de pétrole';
export const orgName_gcc = 'Conseil de coopération du Golfe';
export const orgName_sco = 'Organisation de coopération de Shanghai';
export const orgName_pif = 'Forum des îles du Pacifique';

// An organisation in a sentence, by the name printed above: its article, « de » in front of it, and whether
// its verb is plural (« les Nations unies comptent »). A name the table lacks is printed as it comes.
const ORGS = {
  [orgName_un]: ['les ', 'des ', true], [orgName_eu]: ['l’', 'de l’'], [orgName_nato]: ['l’', 'de l’'], [orgName_au]: ['l’', 'de l’'],
  [orgName_oecd]: ['l’', 'de l’'], [orgName_g20]: ['le ', 'du '], [orgName_g7]: ['le ', 'du '], [orgName_arabLeague]: ['la ', 'de la '],
  [orgName_efta]: ['l’', 'de l’'], [orgName_osce]: ['l’', 'de l’'], [orgName_nordicCouncil]: ['le ', 'du '], [orgName_ecowas]: ['la ', 'de la '],
  [orgName_apec]: ['l’', 'de l’'], [orgName_caricom]: ['la ', 'de la '], [orgName_asean]: ['l’', 'de l’'], [orgName_commonwealth]: ['le ', 'du '],
  [orgName_councilOfEurope]: ['le ', 'du '], [orgName_opec]: ['l’', 'de l’'], [orgName_gcc]: ['le ', 'du '], [orgName_sco]: ['l’', 'de l’'],
  [orgName_pif]: ['le ', 'du '],
};
const leOrg = (name) => `${ORGS[name]?.[0] ?? ''}${name}`;
const deOrg = (name) => `${ORGS[name]?.[1] ?? 'de '}${name}`;
const orgPlural = (name) => Boolean(ORGS[name]?.[2]);

export const organisationsTitle = 'Organisations internationales et pays membres · World Survey';
export const organisationsH1 = 'Organisations internationales';
// { n }: under the h1 of /organisations/.
export const organisationsDeck = ({ n }) => `${n} organisations et les pays qui en sont membres`;
// { n, names, tier }: its description; `names` are the organisations with the most members (tier 0 five, tier 1 three).
export const organisationsDesc = ({ n, names, tier }) => tierOf(tier, [5, 3].map((k) => `Les pays membres de ${n} organisations internationales\u00a0: ${et(names.slice(0, k))}. Chaque liste correspond au décompte de l’organisation elle-même.`));
// { n }: the left of the title block of /organisations/. Text.
export const organisationsHead = ({ n }) => `Index des organisations · ${n} feuilles`;
// { n, total, date }: the lead; `date` is the ISO date the lists were read. Text.
export const organisationsLead = ({ n, total, date }) => `Cet atlas suit la composition de ${n} organisations internationales parmi ses ${total} pays. Les listes sont celles que Wikidata indiquait le ${jour(date)}, et chacune n’est publiée que si son décompte correspond à la liste des membres de l’organisation elle-même.`;
export const organisationsSecond = 'Chaque organisation ouvre une page avec ses pays membres, leurs capitales, leur population et leur superficie. Les organisations dont la fiche Wikidata ne correspond pas à leur propre liste sont laissées de côté tant que c’est le cas.';
export const organisationsSection = 'Toutes les organisations';
export const mostMembersFirst = 'du plus grand nombre de membres au plus petit';
// { k }: beside an organisation on the index.
export const organisationMembers = ({ k }) => `${k} ${more(k, 'membre', 'membres')}`;
// { full, regions }: under an organisation on the index: its formal name, when it has one, and where its members are.
export const organisationSub = ({ full, regions }) => (full ? `${full}\u00a0: ${regions}` : regions);
// { name, k, tier }: the title of an organisation page.
export const organisationTitle = ({ name, k, tier }) => tierOf(tier, [`${name}\u00a0: les ${k} pays membres · World Survey`, `${name}\u00a0: pays membres · World Survey`, `${name} · World Survey`]);
// { name, full, k, total, byRegion, first, tier }: its description.
export const organisationDesc = ({ name, full, k, total, byRegion, first, tier }) => tierOf(tier, [
  `Les ${k} pays membres ${deOrg(name)}${full ? ` (${full})` : ''}\u00a0: ${first}. Avec la capitale, la population et la superficie de chacun.`,
  `Les ${k} pays membres ${deOrg(name)}${full ? ` (${full})` : ''}, parmi les ${total} pays\u00a0: ${regionCounts(byRegion)}.`,
  `Les ${k} pays membres ${deOrg(name)}, avec la capitale, la population et la superficie de chacun.`,
]);
// { k }: the left of an organisation page's title block. Text.
export const organisationHead = ({ k }) => `Organisation · ${k} pays membres`;
// { full, k, date }: under its h1.
export const organisationDeck = ({ full, k, date }) => `${full ? `${full} · ` : ''}${k} pays membres, d’après Wikidata au ${jour(date)}`;
export const cellMemberCountries = 'Pays membres';
// { name, full, k, total, byRegion }: the lead. Text.
export const organisationLead = ({ name, full, k, total, byRegion }) => `${upperFirst(leOrg(name))}${full ? ` (${full})` : ''} ${orgPlural(name) ? 'comptent' : 'compte'} ${k} pays membres parmi les ${total} de cet atlas\u00a0: ${byRegion.length === 1 ? `tous ${inRegion(byRegion[0].place)}` : inRegions(byRegion)}.`;
// { date }: after the lead. Text.
export const organisationSource = ({ date }) => `La composition est celle que Wikidata indiquait le ${jour(date)}\u202f; le décompte correspond à la liste des membres de l’organisation elle-même.`;
// { name, k }: the heading of its table.
export const organisationSection = ({ name, k }) => `Les ${k} pays membres ${deOrg(name)}`;
// { wc, wb }: the caption of its table.
export const organisationCaption = ({ wc, wb }) => `Composition\u00a0: Wikidata (déclaration P463), CC0 1.0, telle que consultée\u202f; sans année. Capitale et superficie\u00a0: ${wc}. Population\u00a0: Banque mondiale, dernière valeur (année à côté de chaque chiffre), ${wb}.`;
// { name }: the heading over the organisations that share members with this one.
export const organisationShares = ({ name }) => `Organisations qui ont des membres en commun avec ${leOrg(name)}`;
export const organisationSharesNone = 'Autres organisations';
// { k }: beside one of them.
export const organisationShared = ({ k }) => `${k} en commun`;
// { qid }: what the Wikidata line of its Sources list covers.
export const organisationWhat = ({ qid }) => `Composition (déclaration P463 de l’élément ${qid})`;
export const organisationWhatAll = 'Composition (déclaration P463)';

// ---------- Comparaisons de deux voisins ----------
// `a` and `b` are the two countries. A comparison of one figure is { hi, lo, hv, lv, yh, yl, r, d }: the
// country with the larger figure and the other one, the two values and their years, the ratio hv / lv and the
// difference hv - lv. `scope` says what the two share: 'subregion', 'region' or null (then placeA and placeB
// differ). Sentences are HTML unless marked text.

// A ratio reads as « fois » from double upward and as a percentage below that; under 0.05 % it is a tie.
const ratioKind = (r) => (r >= 1.995 ? 'times' : (r - 1) * 100 >= 0.05 ? 'pct' : 'equal');
// « A contre B en 2025 », or « A en 2025 contre B en 2023 » when the two years differ.
const against = (vs, fmt) => (vs.yh === vs.yl ? `${fmt(vs.hv)} contre ${fmt(vs.lv)}${vs.yh ? ` en ${vs.yh}` : ''}` : `${fmt(vs.hv)} en ${vs.yh} contre ${fmt(vs.lv)} en ${vs.yl}`);
// What two neighbours share: « d’Amérique du Sud », « en Amérique du Sud ».
const ofShared = (scope, placeA) => (scope === 'subregion' ? ofWhere(placeA) : ofRegion(placeA));
const inShared = (scope, placeA) => (scope === 'subregion' ? inWhere(placeA) : inRegion(placeA));

// { a, b, tier }: the page title. Text.
export const compareTitle = ({ a, b, tier }) => tierOf(tier, ['\u00a0: superficie, population, économie · World Survey', '\u00a0: superficie et population · World Survey', '\u00a0: comparaison en chiffres · World Survey', '\u00a0: comparaison · World Survey', ' · World Survey', ''].map((t) => `${a.name} et ${b.name}${t}`).concat(`${a.name} – ${b.name}`));
// { a, b, popA, popB, areaA, areaB, km, full, tier }: the description. `full` when the World Bank has the
// figures of both; `km` is the distance between the capitals. Text.
export function compareDesc({ a, b, popA, popB, areaA, areaB, km, full, tier }) {
  const who = `${a.name} (${popA != null ? `${habitants(popA)}, ` : ''}${figArea(areaA)}) et ${b.name} (${popB != null ? `${habitants(popB)}, ` : ''}${figArea(areaB)})`;
  return tierOf(tier, [
    ...(full ? [
      `${who}\u00a0: PIB, densité, espérance de vie, capitales distantes de ${figKm(km)} et voisins communs.`,
      `${who}\u00a0: PIB, densité, espérance de vie et capitales distantes de ${figKm(km)}.`,
    ] : [
      `${who}\u00a0: superficie, capitales distantes de ${figKm(km)}, langues, monnaie et chiffres que publie la Banque mondiale.`,
      `${who}\u00a0: superficie, capitales distantes de ${figKm(km)}, langues et monnaie.`,
    ]),
    `${who}\u00a0: comparaison côte à côte, avec années et sources.`,
    `${a.name} (${figArea(areaA)}) et ${b.name} (${figArea(areaB)})\u00a0: population, PIB et capitales distantes de ${figKm(km)}.`,
    `${a.name} et ${b.name}\u00a0: ${figArea(areaA)} contre ${figArea(areaB)}, capitales distantes de ${figKm(km)}.`,
  ]);
}
export const compareHead = 'Comparaison · voisins terrestres';
// { a, b }: the h1.
export const compareH1 = ({ a, b }) => `${LeH(a)} <i>et</i> ${leH(b)} <i>${acc([a, b], ['comparés', 'comparées', 'comparés', 'comparées'])}</i>`;
// { scope, placeA, placeB }: under the h1.
export const compareDeck = ({ scope, placeA, placeB }) => `${scope ? `Deux voisins ${esc(ofShared(scope, placeA))}` : `Deux voisins, entre ${esc(placeA.regionName)} et ${esc(placeB.regionName)}`}\u00a0: population, territoire, économie et capitales côte à côte`;
// { c }: under a flag in the title block.
export const compareCapital = ({ c }) => `Capitale\u00a0: ${c.capitalHtml}`;
// { a, b, ringed, shared, centre }: the caption of the map; `ringed` are the countries too small to hatch,
// `shared` says some country borders both, `centre` is printed.
export const compareMapCaption = ({ a, b, ringed, shared: any, centre }) => `${LeH(a)} et ${leH(b)} en hachures de sens opposés${ringed.length ? `, ${et(ringed.map((c) => leH(c)))} dans un cercle` : ''}\u202f; les triangles indiquent ${a.capitalHtml} et ${b.capitalHtml}, qu’un tireté relie${any ? '\u202f; les pays voisins des deux sont en grisé' : ''}. Projection orthographique centrée sur <b>${centre}</b>\u202f; l’échelle graphique est exacte en ce point.`;
// { a, b, source }: world-countries lists a border the map cannot show.
export const compareNoteUndrawn = ({ a, b, source }) => `Les données de ${source} indiquent une frontière terrestre entre ${leH(a)} et ${leH(b)}\u202f; les contours au 1:50\u202f000\u202f000 tracés sur cette carte n’en montrent pas.`;
// { c }: the border is on a part of `c` away from its main landmass.
export const compareNoteOutlying = ({ c }) => `La frontière se trouve sur une partie ${duH(c)} à l’écart de ${vb(c, 'son', 'leur')} territoire principal.`;
// { a, b, scope, placeA, placeB, km, seed }: the first sentence: the border and the two capitals.
export const compareBorder = ({ a, b, scope, placeA, placeB, km, seed }) => (scope
  ? vary(seed, [
      `${LeA(a)} et ${leA(b)} partagent une frontière terrestre ${esc(inShared(scope, placeA))}, et leurs capitales, ${a.capitalHtml} et ${b.capitalHtml}, sont distantes de ${figKm(km)} à vol d’oiseau.`,
      `${LeA(a)} et ${leA(b)} sont ${acc([a, b], ['voisins', 'voisines', 'voisins', 'voisines'])} ${esc(inShared(scope, placeA))}\u202f; ${a.capitalHtml} et ${b.capitalHtml}, les deux capitales, se trouvent à ${figKm(km)} l’une de l’autre à vol d’oiseau.`,
      `${upperFirst(esc(inShared(scope, placeA)))}, ${leA(a)} et ${leA(b)} partagent une frontière terrestre, avec ${figKm(km)} à vol d’oiseau entre leurs capitales, ${a.capitalHtml} et ${b.capitalHtml}.`,
    ])
  : `${LeA(a)}, ${esc(inRegion(placeA))}, et ${leA(b)}, ${esc(inRegion(placeB))}, partagent une frontière terrestre\u202f; leurs capitales, ${a.capitalHtml} et ${b.capitalHtml}, sont distantes de ${figKm(km)} à vol d’oiseau.`);
const areaFig = (area, source) => `${figArea(area.hv)} contre ${figArea(area.lv)}, ${source}`;
// « La superficie du Pérou vaut 1,7 fois celle du Chili », « … dépasse de 18 % celle du Chili ».
const covers = (area) => `La superficie ${duH(area.hi)} ${ratioKind(area.r) === 'times' ? `vaut ${figTimes(area.r)} celle` : `dépasse de ${figMore(area.r)} celle`} ${duH(area.lo)}`;
// { area, gone, noFigures, source }: size, when the populations cannot be compared. `gone` are the countries
// without a current population figure; `noFigures` when they have no GDP figure either.
export const compareSizeOnly = ({ area, gone, noFigures, source }) => `${covers(area)} (${areaFig(area, source)}). La Banque mondiale ne publie pas de chiffre de population${noFigures ? ' ni de PIB' : ''} pour ${et(gone.map((c) => leH(c)))}\u00a0: les deux pays ne peuvent donc pas être comparés sur la population${noFigures ? ', la densité ni l’économie' : ' ni la densité'}.`;
// { area, pop, source, seed }: one country is larger on both counts.
export function compareLargerBoth({ area, pop, source, seed }) {
  const kA = ratioKind(area.r), kP = ratioKind(pop.r);
  const aPart = kA === 'times' ? `${figTimes(area.r)} la superficie` : kA === 'pct' ? `${figMore(area.r)} de superficie en plus` : 'la même superficie';
  const pPart = kP === 'times' ? `${figTimes(pop.r)} la population` : kP === 'pct' ? `${figMore(pop.r)} d’habitants en plus` : 'la même population';
  const popFig = `${against(pop, figPeople)}, Banque mondiale`;
  const hi = area.hi;
  return vary(seed, [
    `${LeH(hi)} l’${vb(hi, 'emporte', 'emportent')} sur les deux plans\u00a0: ${aPart} (${areaFig(area, source)}) et ${pPart} (${popFig}).`,
    `${LeH(hi)} ${vb(hi, 'est', 'sont')} à la fois plus ${acc([hi], ['vaste', 'vaste', 'vastes', 'vastes'])} et plus ${acc([hi], ['peuplé', 'peuplée', 'peuplés', 'peuplées'])}\u00a0: ${aPart} (${areaFig(area, source)}) et ${pPart} (${popFig}).`,
  ]);
}
// { area, pop, source }: one is larger, the other has more people.
export const compareLargerSplit = ({ area, pop, source }) => `${covers(area)} (${areaFig(area, source)}), mais ${leH(pop.hi)} ${vb(pop.hi, 'compte', 'comptent')} ${ratioKind(pop.r) === 'times' ? `${figTimes(pop.r)} plus d’habitants` : `${figMore(pop.r)} d’habitants en plus`}\u00a0: ${against(pop, figPeople)} (Banque mondiale).`;
// { vs }: GDP per capita compared.
export function compareGdpPerCapita({ vs }) {
  const k = ratioKind(vs.r), fig = `${against(vs, figUsd)} (Banque mondiale, dollars US courants)`;
  return k === 'times' ? `Le PIB par habitant ${duH(vs.hi)} vaut ${figTimes(vs.r)} celui ${duH(vs.lo)}\u00a0: ${fig}.`
    : k === 'pct' ? `Le PIB par habitant est supérieur de ${figMore(vs.r)} ${auH(vs.hi)}\u00a0: ${fig}.`
      : `Le PIB par habitant est le même dans les deux pays\u00a0: ${fig}.`;
}
// { vs }: GDP compared.
export function compareGdp({ vs }) {
  const fig = `un PIB de ${against(vs, figUsd)} (Banque mondiale, dollars US courants)`;
  return ratioKind(vs.r) === 'times' ? `L’économie ${duH(vs.hi)} vaut ${figTimes(vs.r)} celle ${duH(vs.lo)}\u00a0: ${fig}.`
    : `L’économie ${duH(vs.hi)} dépasse de ${figMore(vs.r)} celle ${duH(vs.lo)}\u00a0: ${fig}.`;
}
// { c }: no GDP figure for one of them.
export const compareNoGdp = ({ c }) => `La Banque mondiale ne publie pas de PIB pour ${leH(c)}.`;
// { c, year }: its GDP figure is too old.
export const compareOldGdp = ({ c, year }) => `Le dernier PIB que publie la Banque mondiale pour ${leH(c)} date de ${year}\u00a0: il est trop ancien pour être comparé ici.`;
// { vs }: life expectancy compared.
export const compareLife = ({ vs }) => `L’espérance de vie à la naissance est plus longue de ${figYears(vs.d)} ${auH(vs.hi)}\u00a0: ${against(vs, figYears)} (Banque mondiale).`;
// { vs }: density compared.
export const compareDensity = ({ vs }) => `La densité de population ${duH(vs.hi)} ${ratioKind(vs.r) === 'times' ? `vaut ${figTimes(vs.r)} celle` : `dépasse de ${figMore(vs.r)} celle`} ${duH(vs.lo)}\u00a0: ${dens(vs.hv)} habitants au km² contre ${dens(vs.lv)}.`;
export const compareOnlyEachOther = 'Chacun est le seul voisin terrestre de l’autre.';
// { single, other, n }: `other` is the only land neighbour of `single` and borders `n` countries itself.
export const compareOnlyNeighbour = ({ single, other, n }) => `${LeH(other)} ${vb(other, 'est', 'sont')} le seul voisin terrestre ${duH(single)}\u202f; ${leH(other)} ${vb(other, 'a', 'ont')} pour ${vb(other, 'sa', 'leur')} part des frontières avec ${count(n)} pays.`;
const outside = (others) => `${et(others.map((c) => leH(c)))}, qui ne ${others.length === 1 ? 'fait' : 'font'} pas partie des 195 pays de cet atlas`;
// { shared, others }: the countries that border both; `others` are shared neighbouring areas outside the 195.
export const compareShared = ({ shared: list, others }) => `Les deux pays ont aussi une frontière avec ${et(list.map((c) => leA(c)))}${others.length ? `, ainsi qu’avec ${outside(others)}` : ''}.`;
// { a, b, na, nb, others }: no country borders both; `na` and `nb` are their other neighbours.
export const compareNoShared = ({ a, b, na, nb, others }) => (others.length
  ? `Les deux pays ont aussi une frontière avec ${outside(others)}\u202f; parmi les 195, ils n’ont aucun autre voisin commun.`
  : `Les deux pays n’ont aucun autre voisin commun\u00a0: ${leH(a)} ${vb(a, 'a', 'ont')} une frontière avec ${count(na)} ${more(na, 'autre pays', 'autres pays')} et ${leH(b)}, avec ${count(nb)}.`);
export const compareGlance = 'En un coup d’œil';
// { c }: the button that opens a country in the atlas, with its article. HTML.
export const findTheOnGlobe = ({ c }) => `Trouver ${leH(c)} sur le globe`;
export const glanceCapitalsApart = 'Distance entre les capitales';
export const glanceShared = 'Voisins communs';
export const glanceLargerArea = 'Le plus grand';
export const glanceMorePeople = 'Le plus peuplé';
export const glanceLargerEconomy = 'La plus grande économie';
export const glanceLongerLife = 'La plus longue espérance de vie';
export const compareEqual = 'Égalité';
export const compareAboutEqual = 'À peu près égal';
export const compareNotCompared = 'non comparé';
export const compareSideBySide = 'Côte à côte';
export const compareSideBySideSub = 'chiffre le plus élevé en gras';
// { minYear, source }: the caption of the table.
export const compareTableCaption = ({ minYear, source }) => `Les chiffres de la Banque mondiale sont les derniers disponibles pour chaque pays, avec l’année à côté de chacun\u202f; un chiffre antérieur à ${minYear} est affiché mais non comparé. Superficie, voisins terrestres, capitales, langues et monnaies\u00a0: ${source}, qui ne donne pas d’année. La densité est la population divisée par la superficie.`;
export const colDifference = 'Écart';
export const compareSrcDensity = 'population ÷ superficie';
export const compareSrcWbUsd = 'Banque mondiale, dollars US courants';
const TIMES = { population: 'plus d’habitants', area: 'la superficie', density: 'la densité', gdp: 'le PIB', gdpPerCapita: 'le PIB par habitant' };
const MORE = { population: 'd’habitants en plus', area: 'de superficie en plus', density: 'de densité en plus', gdp: 'de PIB en plus', gdpPerCapita: 'de PIB par habitant en plus' };
// { key, vs }: by how much the larger figure leads, in the Difference column; `key` is the measure's id.
// Life expectancy and neighbours are given as a difference, the others as a ratio.
export function compareBy({ key, vs }) {
  if (key === 'lifeExpectancy') return `${figYears(vs.d)} de plus`;
  if (key === 'neighbours') return `${vs.d} de plus`;
  return ratioKind(vs.r) === 'times' ? `${figTimes(vs.r)} ${TIMES[key]}` : `${figMore(vs.r)} ${MORE[key]}`;
}
// { countries }: one or both have no figure.
export const compareNoFigureFor = ({ countries }) => `pas de chiffre pour ${et(countries.map((c) => leH(c)))}`;
// { items }: a figure is too old to compare; each item is { c, year }.
export const compareTooOld = ({ items }) => (items.length === 1
  ? `non comparé\u00a0: le chiffre ${duH(items[0].c)} date de ${items[0].year}`
  : `non comparé\u00a0: chiffres trop anciens (${items.map(({ c, year }) => `${c.html}, ${year}`).join('\u202f; ')})`);
// { a, b }: the two figures are from different years (`a` and `b` are the years).
export const compareYearsDiffer = ({ a, b }) => `années différentes\u00a0: ${a} et ${b}`;
export const compareApart = 'à vol d’oiseau';
export const compareInCommon = 'En commun';
export const compareNoneInCommon = 'aucune en commun';
// { n }: beside "Shared neighbours".
export const compareSharedSub = ({ n }) => `${n} ${more(n, 'pays voisin', 'pays voisins')} des deux`;
// { hrefA, a, hrefB, b }: beside a shared neighbour, links to its comparison with each of the two.
export const compareWith = ({ hrefA, a, hrefB, b }) => `comparer avec ${le(a, `<a href="${hrefA}">${a.html}</a>`)} ou ${le(b, `<a href="${hrefB}">${b.html}</a>`)}`;
export const compareMore = 'Autres comparaisons';
// { n }: the link to the index beside that heading.
export const compareAllPairs = ({ n }) => `les ${n} paires`;
// { c }: a country has no other neighbour to compare with.
export const compareNoOther = ({ c }) => `${LeH(c)} n’${vb(c, 'a', 'ont')} pas d’autre voisin terrestre`;
// { c, n }: the heading over its other comparisons.
export const compareOthers = ({ c, n }) => `${LeH(c)} face à ${more(n, vb(c, 'son autre voisin', 'leur autre voisin'), vb(c, 'ses autres voisins', 'leurs autres voisins'))}`;
// { c }: the button to a country page. Text.
export const compareFullPage = ({ c }) => `${c.name}\u00a0: la fiche pays complète`;
// { link }, { wikidata }, { link, licence, minYear }: lines of the Sources list (markup).
export const compareSrcMap = ({ link }) => `Frontières et carte\u00a0: ${link} 1:50m Admin 0 Countries via world-atlas <span>(domaine public\u202f; conditionnement sous licence ISC)</span>.`;
export const compareWcWhat = 'Noms, superficie, frontières terrestres, langues, monnaies et capitales';
// { wikidata }: where the capitals' positions come from; `wikidata` when one is from Wikidata (markup).
export const compareSrcPositions = ({ wikidata }) => `Positions des capitales\u00a0: Natural Earth 1:10m populated places <span>(domaine public)</span>${wikidata ? '\u202f; Wikidata <span>(CC0 1.0)</span>' : ''}.`;
// { link, licence, minYear }: the World Bank line of a comparison's Sources list (markup).
export const compareSrcWb = ({ link, licence: lic, minYear }) => `Population, PIB, PIB par habitant et espérance de vie\u00a0: ${link}, dernière valeur par pays, avec l’année à côté de chaque chiffre ${licence(lic)}. Les chiffres antérieurs à ${minYear} sont affichés mais non comparés.`;
export const compareComputed = 'La densité, les écarts, la distance entre les capitales (à vol d’oiseau) et les voisins communs sont calculés par World Survey à partir de ces sources.';

// /compare/
// { n }: its title.
export const compareIndexTitle = ({ n }) => `Comparer des pays\u00a0: ${n} paires de voisins · World Survey`;
// { n, tier }: the description of /compare/. Text.
export const compareIndexDesc = ({ n, tier }) => tierOf(tier, [`Les ${n} paires de pays qui partagent une frontière terrestre, côte à côte\u00a0: population, superficie, PIB, espérance de vie et distance entre les capitales.`]);
export const compareIndexItemList = 'Comparaisons de pays voisins';
// { a, b }: the name of one comparison in the markup. Text.
export const comparePairName = ({ a, b }) => `${a.name} et ${b.name}\u00a0: comparaison`;
// { n }: the left of the title block of /compare/. Text.
export const compareIndexHead = ({ n }) => `Index des comparaisons · ${n} paires`;
export const compareIndexH1 = 'Comparer des pays voisins';
export const compareIndexDeck = 'Deux pays qui partagent une frontière, côte à côte\u00a0: population, territoire, économie et capitales';
export const cellPairs = 'Paires';
export const cellWithNeighbour = 'Pays ayant un voisin terrestre';
export const cellClosestCapitals = 'Capitales les plus proches';
export const cellFarthestCapitals = 'Capitales les plus éloignées';
// figKmNear(km): the distance between the two closest capitals, whole.
export const figKmNear = (km) => `${km < 10 ? fixed(km, 0) : int(km)}\u00a0km`;
// { pairs, countries }: the first paragraph.
export const compareIndexP1 = ({ pairs, countries }) => `Chaque paire de pays qui partagent une frontière terrestre a sa propre comparaison\u00a0: ${pairs} paires parmi les ${countries} pays ayant au moins un voisin terrestre. Chaque page met les deux pays côte à côte pour la population, la superficie, la densité, le PIB, le PIB par habitant et l’espérance de vie, avec l’année et la source de chaque chiffre, une carte des deux pays et la distance entre leurs capitales.`;
// { lopsided, pop, even, evenRatio, wide, wideRatio }: the extremes. `lopsided`, `even` and `wide` are pairs
// as { a, b, href }; `pop` is the population comparison of the first.
export function compareIndexP2({ lopsided, pop, even, evenRatio, wide, wideRatio }) {
  const pair = (p) => `<a href="${p.href}">${p.a.html} et ${p.b.html}</a>`;
  return `La paire la plus déséquilibrée par la population est ${pair(lopsided)}\u00a0: ${leH(pop.hi)} ${vb(pop.hi, 'compte', 'comptent')} ${figTimes(pop.r)} plus d’habitants (${against(pop, figPeople)}, Banque mondiale). La plus équilibrée est ${pair(even)}, ${ratioKind(evenRatio) === 'equal' ? 'à égalité' : `avec ${figMore(evenRatio)} d’écart`}. Par la superficie, le plus grand écart concerne ${pair(wide)}\u00a0: ${figTimes(wideRatio)}.`;
}
// { near, nearKm, far, farKm }: the closest and the farthest capitals; `near` and `far` are pairs.
export function compareIndexP3({ near, nearKm, far, farKm }) {
  const pair = (p) => `<a href="${p.href}">${p.a.html} et ${p.b.html}</a>`;
  return `Les deux capitales les plus proches sont ${near.a.capitalHtml} et ${near.b.capitalHtml} (${pair(near)}), à ${figKmNear(nearKm)} l’une de l’autre\u202f; les plus éloignées, ${far.a.capitalHtml} et ${far.b.capitalHtml} (${pair(far)}), à ${figKm(farKm)} à vol d’oiseau.`;
}
export const compareIndexSection = 'Toutes les comparaisons';
export const compareIndexOrder = 'par pays, A–Z';
export const compareVs = 'vs';
export const compareIndexWcWhat = 'Frontières terrestres, noms et superficie';
// { link, licence }: the World Bank line of its Sources list (markup).
export const compareIndexSrcWb = ({ link, licence: lic }) => `Population, PIB, PIB par habitant et espérance de vie\u00a0: ${link}, dernière valeur par pays ${licence(lic)}.`;
export const compareIndexComputed = 'Les rapports et les distances sont calculés par World Survey à partir de ces sources.';

// ---------- Les pages du jeu pré-rendues : liens, listes et balisage autour du texte de la route ----------
// A route's title, description, h1 and intro come from the game catalog (src/i18n/fr.js, route.*). What
// is here is what the search layer adds: the list a page covers, the links under it, the lesson and atlas
// shells, and the names in the structured data. All text unless marked HTML.

// What the share image of the site shows (og:image:alt).
export const shellShareAlt = 'World Survey\u00a0: un globe en relief de l’Europe et de l’Afrique à côté du sommaire des modes de jeu';
// { title }: a route's title without the site name, for the structured data.
export const shellPlainTitle = ({ title }) => title.replace(/ · World Survey$/, '');
// The labels of the link lists under a shell (aria-label of the nav).
export const shellGames = 'Jeux';
export const shellMoreGames = 'Autres jeux';
export const shellMeasures = 'Indicateurs';
export const shellOtherMeasures = 'Autres indicateurs';
export const shellCourseByRegion = 'Le cours par région';
export const shellMoreCourse = 'Suite du cours';
export const shellLearn = 'Apprendre';
export const shellPlay = 'Jouer';
export const shellExplore = 'Explorer';
export const shellMoreLessons = 'Autres leçons';
const CHOOSER = { flags: 'jeux de drapeaux', capitals: 'jeux de capitales', higherlower: 'jeux «\u00a0Plus ou moins\u00a0»' };
// { which }: the games of a chooser page ('flags', 'capitals' or 'higherlower'): as a label, as « Autres … » and
// as the link back to the chooser.
export const shellChooserGames = ({ which }) => upperFirst(CHOOSER[which]);
// { which }: the label of the links under one game of a chooser (« Autres jeux de drapeaux »). Text.
export const shellChooserMore = ({ which }) => `Autres ${CHOOSER[which]}`;
// { which }: the link back to the chooser (« Tous les jeux de drapeaux »). Text.
export const shellChooserAll = ({ which }) => `Tous les ${CHOOSER[which]}`;
// Links that appear under several shells.
export const shellAllCountries = 'Les 195 pays';
export const shellListsAndRankings = 'Listes et classements';
export const shellCompareNeighbours = 'Comparer des pays voisins';
export const shellSiteMap = 'Plan du site\u00a0: toutes les pages';
export const shellAllGames = 'Tous les jeux';
export const shellPlayWorldSurvey = 'Jouer à World Survey';
export const homeLanguages = 'Langues par pays';
export const homeCurrencies = 'Monnaies par pays';
export const homeOrganisations = 'Organisations internationales';
// { place }: under a region quiz.
export const shellMoreOn = ({ place }) => `En savoir plus sur ${theRegion(place)}`;
// { place }: the link to a region's country pages.
export const shellRegionFacts = ({ place }) => `Pays ${ofRegion(place)}\u00a0: carte et chiffres clés`;
// { h1 }: the link from a region quiz back to the quiz of the whole world; `h1` is that page's heading.
export const shellAllWorld = ({ h1 }) => `${h1}\u00a0: les 195 pays`;
// { total }: the link to the whole course.
export const shellWholeCourse = ({ total }) => `Cours de terrain\u00a0: les ${total} leçons`;
// { n }: the heading over the home page's list of country pages.
export const shellAllCountriesAZ = ({ n }) => `Les ${n} pays, de A à Z`;
// { n, place }: the headings over what a region quiz covers.
export const shellCapitalsOf = ({ n, place }) => `Les ${n} capitales ${ofRegion(place)}`;
// { n, place }: the heading over a region's flags in the flag quiz shell. Text.
export const shellFlagsOf = ({ n, place }) => `Les ${n} drapeaux ${ofRegion(place)}`;
// { n, place }: the heading over a region's countries in the map and name quiz shells. Text.
export const shellCountriesOf = ({ n, place }) => `Les ${n} pays ${ofRegion(place)}`;
// { lessons, countries }: after a region's name in the course outline (« : 6 leçons, 45 pays »).
export const shellCourseRegion = ({ lessons, countries }) => `\u00a0: ${lessons} leçons, ${countries} pays`;
// { n }: the heading over a region's lessons.
export const shellLessons = ({ n }) => `${n} leçons`;
// { mode }: what a quiz is about, for the structured data; `mode` is the game mode's id.
export function quizAbout({ mode }) {
  if (['find', 'name'].includes(mode)) return 'Pays du monde';
  if (['capitals', 'capitalquiz'].includes(mode)) return 'Capitales';
  if (['flagquiz', 'lookalikes', 'flagblitz', 'flags', 'flagmatch'].includes(mode)) return 'Drapeaux du monde';
  if (mode === 'higherlower') return 'Statistiques des pays';
  return 'Géographie du monde';
}
export const courseAbout = 'Pays du monde';
// { lessons, countries, place }: one region's part of the course, in the structured data.
export const courseSectionDesc = ({ lessons, countries, place }) => `${lessons} leçons sur les ${countries} pays ${ofRegion(place)}.`;
// The game as the structured data of the home page describes it: genres (comma-separated) and platform.
export const gameGenres = 'Éducatif, Quiz, Géographie';
export const gamePlatform = 'Navigateur web';
export const gameOs = 'Tous';

// A lesson's shell. `lesson` is its name; `countries` are the countries it teaches.
// { lesson, n, tier }: its title.
export const lessonTitle = ({ lesson, n, tier }) => tierOf(tier, [`${lesson}\u00a0: apprendre ${n} pays · World Survey`, `${lesson}\u00a0: ${n} pays · World Survey`]);
// { number, total, countries, tier }: its description; the last tier is the lead alone.
export function lessonDesc({ number, total, countries, tier }) {
  const lead = `Leçon ${number} sur ${total}\u00a0: ${et(countries.map((c) => c.name))}.`;
  return tierOf(tier, [
    ' Apprenez où se trouve chaque pays, son drapeau et sa capitale sur un globe 3D, puis trouvez-les et nommez-les.',
    ' Apprenez où se trouve chaque pays, son drapeau et sa capitale sur un globe 3D.',
    ' Apprenez ces pays sur un globe 3D.',
    '',
  ].map((t) => lead + t));
}
// { number, total, countries, group, groupEn, place }: its intro. `group` is the name of the lesson's group
// in the page's language, `groupEn` in English ('Caribbean', 'More countries'), `place` the region.
export function lessonIntro({ number, total, countries, group, groupEn, place }) {
  const of = groupEn === 'Caribbean' ? `des ${group}` : groupEn === 'More countries' ? ofRegion(place) : elideDe(group);
  return `La leçon ${number} sur ${total} du cours de terrain de World Survey présente ${count(countries.length)} pays ${of}\u00a0: ${lesNoms(countries)}. Étudiez les pays un à un sur le globe 3D, chacun avec son drapeau et sa capitale, puis trouvez-les et nommez-les\u202f; un pays manqué est redemandé avant la fin de la leçon.`;
}
export const lessonCountriesHeading = 'Pays de cette leçon';
// { c }: after a country in that list (HTML).
export const lessonCapital = ({ c }) => `, capitale ${c.capitalHtml}`;
// { countries }: what the lesson teaches, in the structured data.
export const lessonTeaches = ({ countries }) => `Où se trouvent ${lesNoms(countries)} sur le globe, avec leurs drapeaux et leurs capitales`;
// { lesson }: links to the lessons before and after.
export const lessonPrevious = ({ lesson }) => `Leçon précédente\u00a0: ${lesson}`;
// { lesson }: the link to the next lesson. Text.
export const lessonNext = ({ lesson }) => `Leçon suivante\u00a0: ${lesson}`;
// { h1, n }: the link to the region's part of the course; `h1` is that page's heading.
export const lessonRegionAll = ({ h1, n }) => `${h1}\u00a0: les ${n} leçons`;

// A country's shell in the atlas.
// Since 30 November 2026 the shell answers the question people type: where is France? (« Où se trouve … »).
const ouSeTrouve = (c) => `Où se ${vb(c, 'trouve', 'trouvent')} ${le(c)}\u202f?`;
export const atlasH1 = ({ c }) => ouSeTrouve(c);
// { c }: the title of a country's atlas shell. Text.
export const atlasTitle = ({ c, tier }) => tierOf(tier, [
  `${ouSeTrouve(c)} Carte sur un globe 3D · World Survey`,
  `${ouSeTrouve(c)} Carte sur globe 3D · World Survey`,
  `${ouSeTrouve(c)} Carte sur un globe 3D`,
  `${ouSeTrouve(c)} · World Survey`,
  ouSeTrouve(c),
]);
// { c }: its description. Text.
export const atlasDesc = ({ c, tier }) => tierOf(tier, [
  `${ouSeTrouve(c)} Voyez ${ceKind(c)} sur un globe 3D en relief\u00a0: contour des voisins, capitale${c.capital ? ` (${c.capital})` : ''} et drapeau, dans l’atlas gratuit de World Survey.`,
  `${ouSeTrouve(c)} Voyez ${ceKind(c)} sur un globe 3D en relief, avec ses voisins, sa capitale et son drapeau, dans l’atlas gratuit de World Survey.`,
  `${ouSeTrouve(c)} Voyez ${ceKind(c)} sur un globe 3D en relief, dans l’atlas gratuit de World Survey.`,
]);
// { c, place }: its intro. Oceania's subregions (Micronesia, Australasia) read badly after a country name,
// so those say « en Océanie ».
export function atlasIntro({ c, place }) {
  const where = !place.subregion || place.region === 'Oceania' ? inRegion(place) : inPlace(place.subregion, place.subregionName);
  return `${Le(c)} se ${vb(c, 'trouve', 'trouvent')} ${where}${c.capital ? `\u202f; ${vb(c, 'sa', 'leur')} capitale est ${c.capital}` : ''}. Ouvrez l’atlas pour voir ce pays sur le globe 3D en relief, avec le contour de ses voisins, ou lisez sa fiche complète, avec carte de localisation, drapeau, données en bref et classements.`;
}
// { c }: the label of the links under it. Text.
export const atlasMore = ({ c }) => `En savoir plus sur ${le(c)}`;
// { c }: the link to the country page. Text.
export const atlasCountryLink = ({ c }) => `${c.name}\u00a0: carte, capitale, drapeau et chiffres clés`;
// { number, lesson }: the link to the lesson that teaches the country.
export const atlasLesson = ({ number, lesson }) => `Pour l’apprendre\u00a0: leçon ${number}, ${lesson}`;

// ---------- La page du plan du site ----------

export const siteMapTitle = 'Plan du site\u00a0: toutes les pages · World Survey';
export const siteMapH1 = 'Plan du site';
export const siteMapDeck = 'Toutes les pages de World Survey, à un lien d’ici';
// { n }: the right of its title block.
export const siteMapPages = ({ n }) => `${n} pages`;
// { lessons, countries, lists, comparisons, languages, currencies, organisations }: its description, with the
// number of pages of each kind it links.
export const siteMapDesc = ({ lessons, countries, lists, comparisons, languages, currencies, organisations }) => `Toutes les pages de World Survey\u00a0: les jeux, ${lessons} leçons, ${countries} fiches pays, ${lists} listes, ${comparisons} comparaisons, ${languages} langues, ${currencies} monnaies et ${organisations} organisations.`;
// { lessons, countries, lists, comparisons }: the same for a build without the hubs.
export const siteMapDescShort = ({ lessons, countries, lists, comparisons }) => `Toutes les pages de World Survey au même endroit\u00a0: les jeux, ${lessons} leçons, ${countries} fiches pays, ${lists} listes et ${comparisons} comparaisons de pays voisins.`;
// { pages, countries, lessons }: its lead.
export const siteMapLead = ({ pages, countries, lessons }) => `Cette page mène aux ${pages} pages de World Survey\u00a0: une fiche pour chacun des ${countries} pays, les jeux et les quiz par région, les ${lessons} leçons du cours de terrain, les listes, les comparaisons de pays voisins, et les pages des langues, des monnaies et des organisations internationales.`;
// { pages, countries, lessons }: the lead for a build without the hubs. Text.
export const siteMapLeadShort = ({ pages, countries, lessons }) => `Cette page mène aux ${pages} pages de World Survey\u00a0: une fiche pour chacun des ${countries} pays, les jeux et les quiz par région, les ${lessons} leçons du cours de terrain, les listes et les comparaisons de pays voisins.`;
// { href }: after the lead, the link to the XML file (HTML).
export const siteMapXml = ({ href }) => `Les moteurs de recherche lisent la même liste dans <a href="${href}">sitemap.xml</a>.`;
// The headings of its sections.
export const siteMapSection_countries = 'Pays, de A à Z';
export const siteMapSection_regions = 'Pays par région';
export const siteMapSection_games = 'Jeux';
export const siteMapSection_regionQuizzes = 'Quiz par région';
export const siteMapSection_course = 'Cours de terrain';
export const siteMapSection_lists = 'Listes';
export const siteMapSection_compare = 'Voisins comparés';
export const siteMapSection_languages = 'Langues';
export const siteMapSection_currencies = 'Monnaies';
export const siteMapSection_organisations = 'Organisations internationales';
// Link labels of the index pages on it.
export const siteMapHome = 'Accueil\u00a0: tous les jeux';
export const siteMapCountries = 'Tous les pays, par région';
export const siteMapComparisons = 'Toutes les comparaisons';
export const siteMapLanguages = 'Toutes les langues, par nombre de pays';
export const siteMapCurrencies = 'Toutes les monnaies, par nombre de pays';
export const siteMapOrganisations = 'Toutes les organisations et leurs membres';
// { number, lesson }: a lesson on it.
export const siteMapLesson = ({ number, lesson }) => `Leçon ${number}\u00a0: ${lesson}`;
