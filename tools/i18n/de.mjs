// World Survey: der deutsche Text der statischen Seiten (Deutschland, Anrede: du). Dieselben Exporte wie
// tools/i18n/en.mjs: ein String, wo das Englische einen String hat, eine Funktion, wo es eine Funktion hat.
// Der Vertrag steht in tools/i18n/README.md; `node tools/i18n/check.mjs de` vergleicht mit dem Englischen.
// Die Exporte, die mit llms beginnen, bleiben englisch und fehlen hier.
//
// GLOSSAR (gilt mit dem Glossar in src/i18n/de.js; ein Wort je Begriff)
//   sheet                 Blatt („Blatt 12 von 195“, „Vorheriges Blatt“); survey sheet = Vermessungsblatt.
//   Quick facts           Steckbrief.            Facts and figures = Zahlen und Fakten.
//   locator map           Lagekarte.             main landmass = Hauptlandmasse.
//   landlocked country    Binnenstaat.           island country = Inselstaat.
//   land neighbour        Landnachbar.           land border = Landgrenze.
//   rank, ranked          Rang, Platz („Platz 12 von 194“; in Tabellenzellen „12. von 194“);
//                         not ranked = ohne Rang; ranking = Rangliste.
//   list                  Liste.                 comparison = Vergleich.
//   World Bank            Weltbank.              current US$ = laufende US-$.
//   population            Bevölkerung, in Sätzen „Einwohner“.   density = Bevölkerungsdichte.
//   GDP (per capita)      BIP (pro Kopf).        life expectancy = Lebenserwartung.
//   urban population      Stadtbevölkerung.      fertility rate = Fertilitätsrate (Kinder je Frau).
//   birth / death rate    Geburtenrate / Sterberate.
//   hemisphere            Halbkugel (Nord-, Süd-, Ost-, Westhalbkugel).
//   antipode              Antipode.              equator = Äquator; prime meridian = Nullmeridian.
//   demonym               Einwohnerbezeichnung.  calling code = Telefonvorwahl.
//   governance score      Governance-Wert.
//   retrieved             abgerufen.             public domain = gemeinfrei.
//
// SCHREIBWEISE
//   Zahl und Einheit trennt ein geschütztes Leerzeichen (NB). Ordnungszahlen: bis zwölf als Wort im
//   Superlativ („das drittgrößte Land“), darüber „Platz 19 von 195“. Sätze, die kein Land bekommen, sagen
//   „das Land“ statt „es/sie/er“: das Pronomen hinge vom Genus des Ländernamens ab.
//
// GRAMMATIK
//   Artikel, Fälle und Präpositionen der Länder und Regionen kommen aus src/i18n/grammar/de.js, das auch das
//   Spiel benutzt; hier steht keine zweite Tabelle. Ebenso die Einwohnerbezeichnungen und die deutschen Namen
//   der Meere, die in den Daten nur englisch vorliegen.
import { formatters } from './format.mjs';
import {
  nomCountry, accCountry, datCountry, inCountry, ofCountry, zuCountry, vonCountry, isPlural, possessive, capitalise,
  inPlace, ofPlace, nomPlace, demonymOf, waterName as waterDe, inWater,
} from '../../src/i18n/grammar/de.js';

const F = formatters('de');
const { int, fixed } = F;
const and = F.list;
// Das geschützte Leerzeichen zwischen Zahl und Einheit.
const NB = String.fromCharCode(160);
// Weiches Trennzeichen: unsichtbar, solange das Wort in die Zeile passt. Nur für Überschriften, die sonst nirgends stehen.
const SHY = String.fromCharCode(173);
// „A–Z“ darf nach dem Strich nicht umbrechen (sonst steht in schmalen Abschnittsköpfen „A–“ über „Z“).
const AZ = `A–${String.fromCharCode(8288)}Z`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Deutsche Grammatik (nicht exportiert) ----------

// Wie der gebeugte Name gedruckt wird: 'text' roh, 'html' maskiert, 'a' als Link des Landes. Der Link
// umschließt nur den Namen, der Artikel steht davor: der <a href="…">Schweiz</a>.
const wrapOf = (c, kind) => (declined) => {
  if (kind === 'text') return declined;
  const safe = esc(declined);
  if (kind === 'a' && typeof c.a === 'string' && c.a.startsWith('<a ')) return c.a.replace(/>[^<]*<\/a>$/, () => `>${safe}</a>`);
  return safe;
};
// html (true/false) der Funktionsdaten als Druckart.
const K = (html) => (html ? 'html' : 'text');
// Wie ein Gebiet zu drucken ist, das vielleicht keine eigene Seite hat.
const linkKind = (c) => (c.a === c.html ? 'html' : 'a');
const up = (text, start) => (start ? capitalise(text) : text);
// die Schweiz · der Iran · Lettland (Nominativ); start: am Satzanfang großgeschrieben.
const nom = (c, kind = 'text', start = false) => up(nomCountry(c.iso3, c.name, wrapOf(c, kind)), start);
// die Schweiz · den Iran (Akkusativ): nach „an“, „über“, „für“.
const acc = (c, kind = 'text') => accCountry(c.iso3, c.name, wrapOf(c, kind));
// der Schweiz · dem Iran (Dativ): nach „mit“.
const dat = (c, kind = 'text') => datCountry(c.iso3, c.name, wrapOf(c, kind));
// in der Schweiz · im Iran · auf den Philippinen.
const inC = (c, kind = 'text', start = false) => up(inCountry(c.iso3, c.name, wrapOf(c, kind)), start);
// der Schweiz · des Iran · von Lettland (nach einem Substantiv).
const ofC = (c, kind = 'text') => ofCountry(c.iso3, c.name, wrapOf(c, kind));
// zur Schweiz · zum Iran · zu Lettland.
const zuC = (c, kind = 'text') => zuCountry(c.iso3, c.name, wrapOf(c, kind));
// von der Schweiz · vom Iran · von Lettland.
const vonC = (c, kind = 'text') => vonCountry(c.iso3, c.name, wrapOf(c, kind));
// Pluralnamen verlangen das Verb im Plural: „Die Niederlande grenzen“.
const plural = (c) => isPlural(c.iso3, c.name);
const vb = (c, singular, pluralForm) => (plural(c) ? pluralForm : singular);
// Dasselbe für eine Aufzählung als Subjekt.
const vbList = (list, singular, pluralForm) => (list.length > 1 || (list[0] && plural(list[0])) ? pluralForm : singular);
const nomList = (list, kind = 'text', start = false) => and(list.map((x, i) => nom(x, kind, start && i === 0)));
const accList = (list, kind = 'text') => and(list.map((x) => acc(x, kind)));
const datList = (list, kind = 'text') => and(list.map((x) => dat(x, kind)));
const zuList = (list, kind = 'text') => and(list.map((x) => zuC(x, kind)));
// sein · ihr, bezogen auf das Land.
const poss = (c) => possessive(c.iso3, c.name);

const be = (n, one, many) => (n === 1 ? one : many);
const vary = (seed, list) => list[seed % list.length];
const tierOf = (tier, list) => list[tier ?? 0] ?? '';
const cap = (t) => capitalise(t);
const WORDS = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
// Zwei bis zwölf als Wort, sonst die Zahl. Die Eins beugt jeder Satz selbst (ein, eine, einen).
const zahl = (n) => (n >= 2 && n <= 12 ? WORDS[n] : int(n));
const ORD = [null, '', 'zweit', 'dritt', 'viert', 'fünft', 'sechst', 'siebt', 'acht', 'neunt', 'zehnt', 'elft', 'zwölft'];
// „größte“, „zweitgrößte“ … „zwölftgrößte“; darüber null: der Satz nennt dann den Platz.
const sup = (n, adjective) => (n >= 1 && n <= 12 ? `${ORD[n]}${adjective}` : null);
const platz = (rank, of) => `Platz${NB}${rank}${of != null ? ` von ${of}` : ''}`;
const nCountries = (n) => `${int(n)} ${n === 1 ? 'Land' : 'Länder'}`;
const pct = (v, d = 1) => F.percent(v, d);
const km = (n) => `${int(n)}${NB}km`;
// Der Schlusspunkt nach einem Namen: keiner, wenn der Name selbst mit einem Punkt endet („Washington, D.C.“).
const stop = (name) => (String(name ?? '').endsWith('.') ? '' : '.');
// Europa, Amerika (Nominativ) · in Europa · Europas.
const regionNom = (p) => nomPlace(p.region, p.regionName);
const inRegion = (p) => inPlace(p.region, p.regionName);
const ofRegion = (p) => ofPlace(p.region, p.regionName);
// Wo ein Land liegt: „in der Karibik“, „in Westeuropa“, „in Amerika“.
const inWhere = (p) => (p.useRegion ? inRegion(p) : inPlace(p.subregion, p.subregionName));
// Vatikanstadt und Palästina nennt der Atlas Staat, alle anderen Land.
const STATE_WORD = { VAT: 'Staat', PSE: 'Staat' };
const kindOf = (c) => STATE_WORD[c.iso3] ?? 'Land';
const HEMISPHERE = { Northern: 'Nordhalbkugel', Southern: 'Südhalbkugel', Eastern: 'Osthalbkugel', Western: 'Westhalbkugel' };
const hemi = (k) => HEMISPHERE[k] ?? k;
// Ein Rang als Satzteil: „die drittgrößte Bevölkerung“, bei den zehn Letzten „die viertkleinste Bevölkerung“,
// sonst der Platz.
const rankPhrase = (rank, fromBottom, noun) => (rank === 1 ? `die größte ${noun}`
  : fromBottom <= 10 ? `die ${sup(fromBottom, 'kleinste')} ${noun}`
    : rank <= 12 ? `die ${sup(rank, 'größte')} ${noun}` : null);

// ---------- Zahlen mit ihrer Einheit ----------

export function figPeople(n) {
  if (n == null) return '';
  if (n >= 1e9) return `${fixed(n / 1e9, 2)}${NB}Milliarden`;
  if (n >= 1e7) return `${fixed(n / 1e6, 1)}${NB}Millionen`;
  if (n >= 1e6) return `${fixed(n / 1e6, 2)}${NB}Millionen`;
  return int(n);
}
export function figUsd(n) {
  if (n == null) return '';
  if (n >= 1e12) return `${fixed(n / 1e12, 2)}${NB}Billionen${NB}US-$`;
  if (n >= 1e9) return `${fixed(n / 1e9, 1)}${NB}Milliarden${NB}US-$`;
  if (n >= 1e6) return `${fixed(n / 1e6, 0)}${NB}Millionen${NB}US-$`;
  return `${int(n)}${NB}US-$`;
}
export const figArea = (a) => `${a < 10 ? fixed(a, 2) : int(a)}${NB}km²`;
export const figKm = (v) => km(v);
export const figKm1 = (v) => (v < 10 ? `${fixed(v, 1)}${NB}km` : km(v));
export const figSide = (v) => (v < 1 ? `${int(v * 1000)}${NB}m` : `${fixed(v, 1)}${NB}km`);
export const figYears = (v) => `${fixed(v, 1)}${NB}Jahre`;
export const figPct = (v) => pct(v);
export const figPerKm2 = (text) => `${text} pro${NB}km²`;
// Breite und Länge mit dem Buchstaben der Halbkugel; O steht für Ost.
export function figLat(lat, d = 1) {
  if (Math.abs(lat) < 0.005) return '0°';
  const dd = Math.abs(lat) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lat), dd)}°${lat >= 0 ? 'N' : 'S'}`;
}
export function figLng(lng, d = 1) {
  if (Math.abs(lng) < 0.005) return '0°';
  const dd = Math.abs(lng) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lng), dd)}°${lng >= 0 ? 'O' : 'W'}`;
}
export const figLatLng = ([lat, lng], d = 1) => `${figLat(lat, d)} ${figLng(lng, d)}`;
// Steht immer vor „so …“: „doppelt so groß“, „dreimal so groß“, „2,4-mal“, „24-mal“, „1.530-mal“.
const TIMES_WORDS = { 2: 'doppelt', 3: 'dreimal', 4: 'viermal', 5: 'fünfmal', 6: 'sechsmal', 7: 'siebenmal', 8: 'achtmal', 9: 'neunmal', 10: 'zehnmal', 11: 'elfmal', 12: 'zwölfmal' };
export const figTimes = (r) => {
  const whole = r >= 9.95 ? Math.round(r) : (Math.abs(Math.round(r * 10) / 10 - Math.round(r)) < 1e-9 ? Math.round(r) : null);
  if (whole != null && TIMES_WORDS[whole]) return TIMES_WORDS[whole];
  return r >= 9.95 ? `${int(r)}-mal` : `${fixed(r, 1).replace(/,0$/, '')}-mal`;
};
export const figMore = (r) => {
  const p = (r - 1) * 100;
  return p >= 0.95 ? `${Math.round(p)}${NB}%` : `${fixed(p, 1)}${NB}%`;
};

// ---------- Namen und Wörter auf jeder Seite ----------

export const siteName = 'World Survey';
export const wordmarkLabel = 'World Survey, zum Spiel';
export const mastLabel = 'Atlas';
export const navCountries = 'Länder';
export const navPlay = 'Spielen';
export const navLists = 'Listen';
export const navCompare = 'Vergleiche';
export const navLanguages = 'Sprachen';
export const navCurrencies = 'Währungen';
export const navOrganisations = 'Organisationen';
export const navLearn = 'Lernen';
export const navAtlas = 'Atlas';
export const navAbout = 'Info';
export const navSiteMap = 'Sitemap';
// Im Seitenfuß: der Kontakt-Link (eine E-Mail-Adresse) und der Link zu /privacy/.
export const navContact = 'Kontakt';
export const navPrivacy = 'Datenschutz';
export const navApp = 'iPhone-App';
export const navAllLists = 'Alle Listen';
export const navAllLanguages = 'Alle Sprachen';
export const navAllCurrencies = 'Alle Währungen';
export const navAllOrganisations = 'Alle Organisationen';
export const navAllCountries = ({ n }) => `Alle ${n} Länderseiten`;
export const footNote = ({ maker }) => `World Survey, ein Geografie-Spiel auf einem 3D-Globus. Gemacht von ${maker}.`;
export const crumbsLabel = 'Navigationspfad';
export const sourcesHeading = 'Quellen';
export const srcWb = 'Weltbank';
export const srcWc = 'world-countries';
export const noData = 'Keine Daten';
export const noDataLower = 'keine Daten';
export const noteSeparator = '; ';
export const colFlag = 'Flagge';
export const colCountry = 'Land';
export const colMeasure = 'Kennzahl';
export const colFigure = 'Wert';
export const colWorld = 'Welt';
export const colRegion = 'Region';
export const colRank = 'Rang';
export const colAreaKm2 = 'Fläche km²';
export const sortAZ = AZ;
export const labelCapital = 'Hauptstadt';
export const labelPopulation = 'Bevölkerung';
export const labelArea = 'Fläche';
export const labelNeighbours = 'Nachbarn';
export const labelRegion = 'Region';
export const labelLanguages = 'Sprachen';
export const labelCurrency = 'Währung';
export const labelDemonym = 'Einwohnerbezeichnung';
export const labelCallingCode = 'Telefonvorwahl';
export const labelDomain = 'Internetdomain';
export const labelIsoCodes = 'ISO-Codes';
export const labelNativeNames = 'Amtlicher Name in den Landessprachen';
export const measure_population = 'Bevölkerung';
export const measure_area = 'Fläche';
export const measure_gdp = 'BIP';
export const measure_gdpPerCapita = 'BIP pro Kopf';
export const measure_density = 'Bevölkerungsdichte';
export const measure_lifeExpectancy = 'Lebenserwartung';
export const measure_urbanPct = 'Stadtbevölkerung';
export const measure_forestPct = 'Waldfläche';
export const measure_popGrowthPct = 'Bevölkerungswachstum';
export const measure_internetPct = 'Internetnutzer';
export const measure_fertility = 'Fertilitätsrate';
export const measure_neighbours = 'Landnachbarn';
// In der Tabellenzelle die Ordnungszahl mit Punkt, im Fließtext „Platz 12 von 195“.
export const rankHtml = ({ rank, of }) => `${rank}. <small>von ${of}</small>`;
export const rankText = ({ rank, of }) => platz(rank, of);
export const rankSmallest = ({ fromBottom }) => (sup(fromBottom, 'kleinstes') ? `${sup(fromBottom, 'kleinstes')} Land` : `${platz(fromBottom)} der kleinsten`);
// Beide mit dem Genitiv oder „von“: „Flagge der Niederlande“, „Flagge von Kuba“.
export const flagOf = ({ c }) => `Flagge ${ofC(c)}`;
export const flagOfThe = ({ c }) => `Flagge ${ofC(c)}`;
// Führt zum Atlasblatt des Landes („Wo liegt …?“); mit „finden“ bricht die Schaltfläche fast immer um.
export const findOnGlobe = ({ c }) => `${c.name} auf dem Globus`;
export const pairAnd = ({ a, b }) => `${a.name} und ${b.name}`;
export const pairVs = ({ a, b }) => `${a.name} vs. ${b.name}`;
// Die deutschen Namen stehen im Grammatikmodul (WATERS), nach dem englischen Namen von Natural Earth.
export const waterName = ({ en }) => waterDe(en);
// Deutsche Einwohnerbezeichnungen nach ISO-Code aus dem Grammatikmodul; die englischen der Daten werden nie
// gedruckt. Ohne übliche deutsche Form bleibt die Zeile weg.
export const demonym = ({ iso3, c }) => {
  const d = demonymOf(iso3 ?? c?.iso3);
  return d ? (d.m === d.f ? d.m : `${d.m} / ${d.f}`) : '';
};
export const mapTitleCountry = ({ c }) => `Lagekarte ${ofC(c)}`;
export const mapTitlePair = ({ a, b }) => `Lagekarte: ${a.name} und ${b.name}`;
export const mapTitleRegion = ({ n, place }) => `Karte der ${n} Länder ${ofRegion(place)}`;

// ---------- Länderseite: Kopf ----------

export const countryTitle = ({ c, tier }) => tierOf(tier, [': Karte, Hauptstadt, Flagge und Fakten', ': Karte, Hauptstadt und Fakten', ': Karte und Fakten', ': Fakten', ''].map((t) => `${c.name}${t} · World Survey`));
export function countryDesc({ c, population, year, area, island, landlocked, neighbours: n, neighbour, place, hasWorldBank, tier }) {
  const facts = [];
  if (c.capital) facts.push(`Hauptstadt ${c.capital}`);
  if (population != null) facts.push(`${figPeople(population)} Einwohner (${year})`);
  facts.push(figArea(area));
  const lead = `${c.name}: ${facts.join(', ')}.`;
  const shape = island ? `Ein Inselstaat ${inWhere(place)}.`
    : landlocked ? `Binnenstaat mit ${n === 1 ? 'einem Landnachbarn' : `${n} Landnachbarn`}.`
      : n ? `Grenzt an ${n === 1 ? acc(neighbour) : `${n} Länder`}.` : '';
  const tails = hasWorldBank
    ? [' Lagekarte, Flagge, Ranglisten und Zahlen der Weltbank, dazu die Suche auf dem 3D-Globus.', ' Karte, Flagge, Ranglisten und Fakten, dazu die Suche auf dem 3D-Globus.', ' Karte, Flagge, Ranglisten und 3D-Globus.', ' Karte, Flagge und Ranglisten.']
    : [' Lagekarte, Flagge, Nachbarn und Fakten, dazu die Suche auf dem 3D-Globus.', ' Karte, Flagge und Fakten, dazu die Suche auf dem 3D-Globus.', ' Karte, Flagge, Fakten und 3D-Globus.', ' Karte, Flagge und Fakten.'];
  const list = [];
  for (const withShape of [true, false]) for (const t of tails) list.push(`${lead}${withShape && shape ? ` ${shape}` : ''}${t}`);
  list.push(lead);
  return tierOf(tier, list);
}
export const countryShareAlt = ({ c, hasPopulation }) => `${c.name} auf einem Blatt von World Survey: Flagge, Lagekarte${c.capital ? `, die Hauptstadt ${c.capital}` : ''}${hasPopulation ? ', Bevölkerung' : ''} und Fläche`;

// ---------- Länderseite: Titelfeld, Karte und Steckbrief ----------

export const countrySheet = ({ n, total, place }) => `Blatt ${n} von ${total} · ${place.regionName}`;
export const countryMapCaption = ({ c, inMap, tiny, hasNeighbours, centre }) => `${c.html} ${inMap ? 'schraffiert' : 'eingekreist (zu klein für die Umrisse dieser Karte im Maßstab 1:50 Mio.)'}${inMap && tiny ? ' und eingekreist' : ''}${c.capitalHtml ? `, ${c.capitalHtml} mit einem Dreieck markiert` : ''}${hasNeighbours ? ', Landnachbarn getönt' : ''}. Orthografische Projektion, zentriert auf <b>${centre}</b>; die Maßstabsleiste gilt für die Kartenmitte.`;
export const aboutLabel = ({ c }) => `Über ${acc(c)}`;
export const quickFacts = 'Steckbrief';

// ---------- Länderseite: die Absätze (HTML; Länder sind Links) ----------

export const proseIsland = ({ c, place, seed }) => vary(seed, [
  `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} ein Inselstaat ${esc(inWhere(place))}.`,
  `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} ein Inselstaat ${esc(inWhere(place))} ohne Landgrenze.`,
  `Als Inselstaat ${esc(inWhere(place))} ${vb(c, 'teilt', 'teilen')} ${nom(c, 'html')} mit keinem anderen Land eine Landgrenze.`,
]);
export const proseNearestCapital = ({ c, near, km: d }) => `Unter den Hauptstädten der anderen 194 Länder dieses Atlas liegt ${near.capitalHtml} ${inC(near, 'a')} am nächsten: ${km(d)} von ${c.capitalHtml} entfernt.`;
export const proseEnclaved = ({ c, place, neighbour }) => `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} ein Binnenstaat ${esc(inWhere(place))}, vollständig umgeben ${vonC(neighbour, 'a')}.`;
export const proseLandlocked = ({ c, place, neighbours, seed }) => vary(seed, [
  `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} ein Binnenstaat ${esc(inWhere(place))} und ${vb(c, 'grenzt', 'grenzen')} an ${accList(neighbours, 'a')}.`,
  `Als Binnenstaat ${esc(inWhere(place))} ${vb(c, 'hat', 'haben')} ${nom(c, 'html')} ${zahl(neighbours.length)} Landnachbarn: ${nomList(neighbours, 'a')}.`,
]);
export const proseNoBorder = ({ c, place, others }) => (others
  ? `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} ein ${kindOf(c)} ${esc(inWhere(place))} ohne Landgrenze zu einem anderen der 195 Länder.`
  : `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} ein ${kindOf(c)} ${esc(inWhere(place))} ohne Landgrenze.`);
export const proseOneNeighbour = ({ c, place, neighbour, seed }) => vary(seed, [
  `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} ein ${kindOf(c)} ${esc(inWhere(place))}, dessen einziger Landnachbar ${nom(neighbour, 'a')} ${vb(neighbour, 'ist', 'sind')}.`,
  `${nom(c, 'html', true)} ${vb(c, 'liegt', 'liegen')} ${esc(inWhere(place))}; die einzige Landgrenze ist die ${zuC(neighbour, 'a')}.`,
]);
export const proseBordered = ({ c, place, neighbours, seed }) => vary(seed, [
  `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} ein ${kindOf(c)} ${esc(inWhere(place))} und ${vb(c, 'grenzt', 'grenzen')} an ${accList(neighbours, 'a')}.`,
  `${nom(c, 'html', true)} ${vb(c, 'liegt', 'liegen')} ${esc(inWhere(place))} und ${vb(c, 'teilt', 'teilen')} sich Landgrenzen mit ${datList(neighbours, 'a')}.`,
  `${cap(esc(inWhere(place)))} gelegen, ${vb(c, 'hat', 'haben')} ${nom(c, 'html')} ${zahl(neighbours.length)} Landnachbarn: ${nomList(neighbours, 'a')}.`,
]);
// Die Nachbargebiete außerhalb der 195, ohne Aussage über ihren Status. subject 'it' wird „Das Land“.
export function alsoBorders({ c, others, sar, subject, html }) {
  const named = subject === 'name';
  const start = named ? nom(c, K(html), true) : 'Das Land';
  const verb = named ? vb(c, 'grenzt', 'grenzen') : 'grenzt';
  const names = accList(others, K(html));
  return sar ? `${start} ${verb} außerdem an ${names}, ${named ? poss(c) : 'sein'}e Sonderverwaltungsregionen.` : `${start} ${verb} außerdem an ${names}.`;
}
export const proseMostNeighbours = ({ tied }) => (tied.length
  ? `Kein Land in diesem Atlas hat mehr Landnachbarn; ${nomList(tied, 'a')} ${vbList(tied, 'hat', 'haben')} ebenso viele.`
  : 'Kein Land in diesem Atlas hat mehr Landnachbarn.');
export const proseMoreNeighbours = ({ more }) => `Nur ${more === 1 ? 'ein Land hat' : `${zahl(more)} Länder haben`} mehr Landnachbarn.`;
export const proseOutlyingBorders = ({ neighbours }) => `Die ${be(neighbours.length, 'Grenze', 'Grenzen')} ${zuList(neighbours, 'a')} ${be(neighbours.length, 'liegt', 'liegen')} abseits der Hauptlandmasse.`;
export const proseBorderOnOutlying = ({ neighbour }) => `Die Grenze ${zuC(neighbour, 'a')} verläuft an einem Teil ${ofC(neighbour, 'html')}, der abseits der Hauptlandmasse dieses Landes liegt.`;
export const proseUndrawnBorders = ({ neighbours }) => `Die ${be(neighbours.length, 'Landgrenze', 'Landgrenzen')} ${zuList(neighbours, 'a')} ${be(neighbours.length, 'ist', 'sind')} zu kurz, um im Maßstab dieser Karte gezeichnet zu werden.`;
export const proseSizeLargest = ({ area }) => `Mit ${figArea(area)} ist das Land das flächengrößte der Welt.`;
export const proseSizeTop = ({ area, rank, seed }) => vary(seed, [
  `Mit ${figArea(area)} ist das Land das ${sup(rank, 'größte')} der Welt.`,
  `Nach Fläche ist das Land mit ${figArea(area)} das ${sup(rank, 'größte')} der Erde.`,
]);
export const proseSizeSmallest = ({ area, fromBottom }) => (fromBottom === 1
  ? `Mit ${figArea(area)} ist das Land das kleinste der Welt.`
  : `Mit ${figArea(area)} ist das Land nach Fläche das ${sup(fromBottom, 'kleinste')} der 195 Länder.`);
export const proseSizeLargestInRegion = ({ area, place, close }) => `Mit ${figArea(area)} ist das Land das größte ${esc(inRegion(place))}, ähnlich groß wie ${nomList(close, 'a')}.`;
export const proseSizeSmallestInRegion = ({ area, place }) => `Mit ${figArea(area)} ist das Land das kleinste ${esc(inRegion(place))}.`;
export const proseSize = ({ area, rank, regionRank, regionOf, place, close, seed }) => vary(seed, [
  `Mit ${figArea(area)} liegt das Land nach Fläche auf ${platz(rank, 195)}, ähnlich groß wie ${nomList(close, 'a')}.`,
  `Mit einer Fläche von ${figArea(area)} liegt das Land weltweit auf ${platz(rank)} und ${esc(inRegion(place))} auf ${platz(regionRank, regionOf)}.`,
  `Mit ${figArea(area)} ist das Land etwa so groß wie ${nomList(close, 'a')} und liegt nach Fläche auf ${platz(rank, 195)}.`,
]);
export const prosePopNone = ({ c }) => `Für ${acc(c, 'html')} veröffentlicht die Weltbank keine Bevölkerungs- oder Wirtschaftszahlen; deshalb ${vb(c, 'fehlt', 'fehlen')} ${nom(c, 'html')} hier in diesen Ranglisten.`;
export const prosePopTop = ({ c, rank, population, year }) => `${nom(c, 'html', true)} ${vb(c, 'hat', 'haben')} die ${sup(rank, 'größte')} Bevölkerung der Welt: laut Weltbank ${figPeople(population)} Menschen im Jahr ${year}.`;
export const prosePopMostInRegion = ({ population, year, place }) => `Mit ${figPeople(population)} Einwohnern (${year}) ist das Land das bevölkerungsreichste ${esc(inRegion(place))}.`;
export const prosePopLeastInRegion = ({ population, year, place }) => `Mit ${figPeople(population)} Einwohnern (${year}) hat das Land die kleinste Bevölkerung ${esc(inRegion(place))}.`;
export const prosePopSmall = ({ c, population, year, fromBottom, of, seed }) => vary(seed, [
  `Die Bevölkerung lag ${year} bei ${figPeople(population)} (Weltbank)${sup(fromBottom, 'kleinste') != null ? `, die ${sup(fromBottom, 'kleinste')} der ${of} Länder mit Daten` : `; ${fromBottom - 1} der ${of} Länder mit Daten haben weniger Einwohner`}.`,
  `${population >= 1e6 ? 'Rund ' : ''}${figPeople(population)} Menschen lebten ${year} laut Weltbank ${inC(c, 'html')}; ${fromBottom - 1 === 0 ? 'kein Land hat weniger' : `nur ${fromBottom - 1 === 1 ? 'ein Land hat' : `${zahl(fromBottom - 1)} Länder haben`} weniger`}.`,
]);
export const prosePop = ({ c, population, year, rank, of, regionRank, regionOf, place, seed }) => vary(seed, [
  `${population >= 1e6 ? 'Rund ' : ''}${figPeople(population)} Menschen lebten ${year} laut Weltbank ${inC(c, 'html')}, ${platz(rank)} von ${of} Ländern.`,
  `Die Weltbank zählt für ${year} ${figPeople(population)} Einwohner: weltweit ${platz(rank, of)}, ${esc(inRegion(place))} ${platz(regionRank, regionOf)}.`,
  `Die Bevölkerung lag ${year} bei ${figPeople(population)} (Weltbank), ${platz(rank, of)}.`,
]);
const densityText = (d) => (d >= 10 ? int(d) : fixed(d, 1));
export const proseDensityTop = ({ density, rank, of }) => `Das sind ${densityText(density)} Einwohner pro${NB}km², die ${sup(rank, 'höchste')} Dichte unter den ${of} Ländern.`;
export const proseDensityLow = ({ density, lower }) => (lower === 0
  ? `Mit ${densityText(density)} Einwohnern pro${NB}km² ist kein Land dünner besiedelt.`
  : `Mit ${densityText(density)} Einwohnern pro${NB}km² ${lower === 1 ? 'ist nur ein Land' : `sind nur ${zahl(lower)} Länder`} dünner besiedelt.`);
export const proseDensity = ({ density, seed }) => vary(seed, [
  `Das entspricht ${densityText(density)} Einwohnern pro${NB}km².`,
  `Im Schnitt leben ${densityText(density)} Menschen auf einem Quadratkilometer.`,
  `Die Bevölkerungsdichte beträgt ${densityText(density)} Einwohner pro${NB}km².`,
]);
export const proseUrbanTop = ({ value, year, of }) => `Der Anteil der Stadtbevölkerung, ${pct(value)} im Jahr ${year}, ist der höchste der ${of} Länder.`;
export const proseUrbanMinority = ({ value, year }) => `Die meisten Menschen leben außerhalb städtischer Gebiete: ${year} lag der Anteil der Stadtbevölkerung bei ${pct(value)}.`;
export const proseUrban = ({ value, year, seed }) => vary(seed, [
  `${pct(value)} der Menschen lebten ${year} in städtischen Gebieten.`,
  `Der Anteil der Stadtbevölkerung lag ${year} bei ${pct(value)}.`,
]);
export const proseShrinking = ({ value, year }) => `Die Bevölkerung schrumpfte ${year} um ${fixed(value, 2)}${NB}%.`;
export const proseGrowthTop = ({ value, year, rank, of }) => `Die Bevölkerung wuchs ${year} um ${fixed(value, 2)}${NB}%, ${sup(rank, 'höchste') != null ? `die ${sup(rank, 'höchste')} Wachstumsrate der ${of} Länder` : `${platz(rank, of)} bei der Wachstumsrate`}.`;
export function proseGdpPerCapita({ value, year, rank, of, regionRank, regionOf, place, seed }) {
  const regionTxt = regionRank === 1 ? `der höchste Wert ${esc(inRegion(place))}` : regionRank === regionOf ? `der niedrigste Wert ${esc(inRegion(place))}` : `${esc(inRegion(place))} ${platz(regionRank, regionOf)}`;
  return vary(seed, [
    `Das BIP pro Kopf lag ${year} bei ${figUsd(value)} (Weltbank, laufende US-$): ${platz(rank, of)} und ${regionTxt}.`,
    `${year} betrug das BIP pro Kopf ${figUsd(value)} in laufenden US-Dollar: weltweit ${platz(rank, of)}, ${regionTxt}.`,
  ]);
}
export const proseGdpPerCapitaNone = ({ c }) => `Für ${acc(c, 'html')} hat die Weltbank keinen Wert für das BIP pro Kopf.`;
export function proseLifeExpectancy({ value, year, rank, of, regionRank, place, seed }) {
  const lower = of - rank;
  const ext = rank <= 10 ? `, die ${sup(rank, 'höchste')} der ${of} Länder`
    : lower < 10 ? (lower === 0 ? `, die niedrigste der ${of} Länder` : `; nur in ${lower === 1 ? 'einem Land' : `${zahl(lower)} Ländern`} ist sie niedriger`)
      : regionRank === 1 ? `, die höchste ${esc(inRegion(place))}` : '';
  return vary(seed, [
    `Die Lebenserwartung bei der Geburt lag ${year} bei ${fixed(value, 1)}${NB}Jahren${ext}.`,
    `Neugeborene hatten ${year} eine Lebenserwartung von ${fixed(value, 1)}${NB}Jahren${ext}.`,
  ]);
}
export const proseFertility = ({ value, year }) => `Die Fertilitätsrate lag ${year} bei ${fixed(value, 2)} Kindern je Frau.`;
export const proseForest = ({ value, year }) => (value === 0 ? `Die Weltbank verzeichnet keine Waldfläche (${year}).` : `Wald bedeckt ${pct(value)} der Landfläche (${year}).`);
export const proseInternet = ({ value, year }) => `${pct(value)} der Menschen nutzten ${year} das Internet.`;
const STALE_LABEL = { population: 'Bevölkerung', gdp: 'BIP', lifeExpectancy: 'Lebenserwartung', gdpPerCapita: 'BIP pro Kopf', urbanPct: 'Stadtbevölkerung', forestPct: 'Waldfläche', popGrowthPct: 'Bevölkerungswachstum', internetPct: 'Internetnutzung', fertility: 'Fertilitätsrate' };
export function proseStale({ items, minYear }) {
  const parts = items.map(({ key, year }) => `${STALE_LABEL[key] ?? key} (${year})`);
  return items.length === 1
    ? `Der neueste Weltbank-Wert für ${parts[0]} ist älter als ${minYear}; er steht mit seinem Jahr in der Tabelle, erhält hier aber keinen Rang und wird nicht verglichen.`
    : `Die neuesten Weltbank-Werte für ${and(parts)} sind älter als ${minYear}; sie stehen mit ihrem Jahr in der Tabelle, erhalten hier aber keinen Rang und werden nicht verglichen.`;
}
// Auf welchen Halbkugeln die Hauptlandmasse liegt. subject: 'landmass', 'it' (hier „Das Land“) oder 'name'.
export function hemispheres({ c, subject, ns, ew, antimeridian, html }) {
  const named = subject !== 'landmass' && subject !== 'it';
  const s = subject === 'landmass' ? 'Die Hauptlandmasse' : subject === 'it' ? 'Das Land' : nom(c, K(html), true);
  const liegt = named ? vb(c, 'liegt', 'liegen') : 'liegt';
  const spans = [];
  if (ns.length === 2) spans.push('des Äquators');
  if (ew.length === 2) spans.push(antimeridian ? `des 180.${NB}Längengrads` : 'des Nullmeridians');
  if (!spans.length) return `${s} ${liegt} vollständig auf der ${hemi(ns[0])} und der ${hemi(ew[0])}.`;
  if (spans.length === 2) return `${s} ${liegt} beiderseits ${spans[0]} und ${spans[1]}.`;
  return `${s} ${liegt} beiderseits ${spans[0]}, auf der ${hemi(ns.length === 1 ? ns[0] : ew[0])}.`;
}
export const proseHemispheresExtra = ({ extra }) => `Gebiete abseits der Hauptlandmasse reichen außerdem auf die ${and(extra.map(hemi))}.`;
export const proseSpan = ({ south, north, km: d, seed }) => vary(seed, [
  `Von ${figLat(south)} bis ${figLat(north)} erstreckt sich die Hauptlandmasse über rund ${km(d)} in Nord-Süd-Richtung.`,
  `In Nord-Süd-Richtung misst die Hauptlandmasse rund ${km(d)}, zwischen ${figLat(south)} und ${figLat(north)}.`,
]);
export const proseAntipodeLand = ({ c, land }) => `Der Antipode von ${c.capitalHtml}, der Punkt genau auf der anderen Seite der Erde, liegt an Land: ${inC(land, linkKind(land))}.`;
export function proseAntipodeWater({ c, water, km: d, land, seed }) {
  const sea = water ? esc(inWater(water)) : 'im offenen Ozean';
  const near = vonC(land, linkKind(land));
  return vary(seed, [
    `Der Punkt, der ${c.capitalHtml} auf der Erde genau gegenüberliegt, liegt ${sea}, rund ${km(d)} ${near} entfernt, dem nächstgelegenen Land.`,
    `Der Antipode von ${c.capitalHtml} liegt ${sea}, rund ${km(d)} ${near} entfernt, dem nächstgelegenen Land.`,
  ]);
}

// ---------- Länderseite: Im Vergleich ----------

export const compareHeading = 'Im Vergleich';
export const compareSub = ({ place, n }) => `${place.regionName}: ${n} Länder`;
export const compareCaption = 'Die Ränge beginnen beim größten Wert (Platz 1) unter den Ländern mit Daten; gleiche Werte teilen sich einen Rang.';
export const srcWorldBank = ({ year, usd, stale, minYear }) => `${year}, Weltbank${usd ? ', laufende US-$' : ''}${stale ? `; älter als ${minYear}, ohne Rang` : ''}`;
export const srcDensity = ({ year }) => `Bevölkerung ${year}, Weltbank; Fläche, world-countries`;
export const srcNeighbours = ({ others }) => `world-countries; unter den 195 Ländern${others.length ? `; grenzt außerdem an ${others.map((x) => acc(x)).join(', ')}` : ''}`;
export const figDensity = (d) => `${densityText(d)} pro${NB}km²`;
export const closestArea = 'Ähnlich groß';
export const closestPopulation = 'Ähnlich viele Einwohner';

// ---------- Länderseite: Nachbarn ----------

export const neighboursHeading = 'Nachbarn';
export const neighboursSub = ({ n, others }) => (n
  ? `${n} mit Landgrenze${others ? ` und ${others} ${others === 1 ? 'weiteres Gebiet' : 'weitere Gebiete'}` : ''}, nächste Hauptstadt zuerst`
  : others ? `${others} ${others === 1 ? 'weiteres Gebiet' : 'weitere Gebiete'} mit Landgrenze` : 'keine mit Landgrenze');
export const nbCapitals = ({ from, to, measured }) => `${from} – ${to}${measured ? ', von Hauptstadt zu Hauptstadt' : ''}`;
export const nbNoSheet = 'kein eigenes Blatt: keines der 195 Länder in diesem Atlas';
export const nbTooShort = 'Grenze zu kurz für den Maßstab 1:50 Mio. dieser Karte';
export const nbOutlyingSelf = ({ c }) => `die Grenze liegt abseits der Hauptlandmasse ${ofC(c, 'html')}`;
export const nbOutlyingOther = ({ c }) => `die Grenze verläuft an einem abgelegenen Teil ${ofC(c, 'html')}`;
export const nbOthersNote = ({ c, others, sar }) => `${alsoBorders({ c, others, sar, subject: 'name', html: true })} ${others.length === 1 ? 'Dieses Gebiet ist hier aufgeführt, wird aber nicht als Nachbar gezählt und erhält keinen Rang.' : 'Diese Gebiete sind hier aufgeführt, werden aber nicht als Nachbarn gezählt und erhalten keinen Rang.'}`;
export const nbNone = 'Keine Landgrenzen. Die nächstgelegenen Hauptstädte:';

// ---------- Länderseite: Lage auf der Erde ----------

export const whereHeading = 'Lage';
export const whereSub = 'Hauptlandmasse';
export const whereHemispheres = 'Halbkugeln';
export const whereNorth = 'Nördlichste Breite';
export const whereSouth = 'Südlichste Breite';
export const whereWest = 'Westlichste Länge';
export const whereEast = 'Östlichste Länge';
export const whereSpan = 'Nord-Süd-Ausdehnung';
export const whereAntipode = ({ c }) => `Antipode ${c.capitalHtml ? `von ${c.capitalHtml}` : 'der Hauptstadt'}`;
export const whereHemisphereList = ({ main, extra }) => `${and(main.map(hemi))}${extra.length ? `<br><span class="yr">abgelegene Gebiete auch: ${and(extra.map(hemi))}</span>` : ''}`;
export const whereAbout = ({ km: d }) => `rund <span class="num">${km(d)}</span>`;
export const whereAntipodeLand = ({ land }) => `an Land, ${inC(land, linkKind(land))}`;
export const whereAntipodeWater = ({ water, km: d, land }) => `${water ? esc(inWater(water)) : 'im offenen Ozean'}, rund <span class="num">${km(d)}</span> vom nächstgelegenen Land entfernt (${land.a})`;

// ---------- Länderseite: Fragen (Text; das FAQPage-JSON-LD wiederholt ihn wörtlich) ----------

export const faqHeading = 'Fragen';
export const faqSub = 'Antworten aus den Zahlen dieses Blatts';
export const faqName = ({ c }) => `Fragen ${zuC(c)}`;
export const faqWhereQ = ({ c }) => `Wo ${vb(c, 'liegt', 'liegen')} ${nom(c)}?`;
export const faqCapitalQ = ({ c }) => `Was ist die Hauptstadt ${ofC(c)}?`;
export const faqPopulationQ = ({ c }) => `Wie viele Einwohner ${vb(c, 'hat', 'haben')} ${nom(c)}?`;
export const faqSizeQ = ({ c }) => `Wie groß ${vb(c, 'ist', 'sind')} ${nom(c)}?`;
export const faqBordersQ = ({ c }) => `Welche Länder grenzen an ${acc(c)}?`;
export const faqLanguagesQ = ({ c }) => `Welche Sprachen werden ${inC(c)} gesprochen?`;
export const faqCurrencyQ = ({ c }) => `Welche Währung ${vb(c, 'hat', 'haben')} ${nom(c)}?`;
export function faqWhereA({ c, place, island, neighbours: n, hemispheres: h }) {
  const where = inWhere(place);
  // „in Westeuropa“ nennt die Region schon; „in der Karibik“ nicht.
  const partOf = where.toLowerCase().includes(String(place.regionName).toLowerCase()) ? '' : `, einem Teil ${ofRegion(place)}`;
  const first = island ? `${nom(c, 'text', true)} ${vb(c, 'ist', 'sind')} ein Inselstaat ${where}${partOf}.`
    : n ? `${nom(c, 'text', true)} ${vb(c, 'liegt', 'liegen')} ${where}${partOf} und ${vb(c, 'hat', 'haben')} ${n === 1 ? 'einen Landnachbarn' : `${zahl(n)} Landnachbarn`}.`
      : `${nom(c, 'text', true)} ${vb(c, 'liegt', 'liegen')} ${where}${partOf} und ${vb(c, 'hat', 'haben')} keine Landgrenze zu einem anderen der 195 Länder in diesem Atlas.`;
  return `${first} ${h}`;
}
export const faqCapitalA = ({ c, at }) => `Die Hauptstadt ${ofC(c)} ist ${c.capital}${at ? `, bei ${at}.` : stop(c.capital)}`;
export function faqPopulationA({ c, population, year, rank, fromBottom, of, stale, minYear }) {
  const phrase = rank ? rankPhrase(rank, fromBottom, 'Bevölkerung') : null;
  const tail = rank ? (phrase ? ` Das ist ${phrase} der ${of} Länder mit Daten.` : ` Das ist ${platz(rank)} der ${of} Länder mit Daten.`)
    : stale ? ` Der Wert ist älter als ${minYear} und erhält hier deshalb keinen Rang.` : '';
  return `${nom(c, 'text', true)} ${vb(c, 'hatte', 'hatten')} ${year} laut Weltbank ${int(population)} Einwohner.${tail}`;
}
export function faqSizeA({ c, area, rank, fromBottom, of, near, nearArea }) {
  const close = near ? ` Dieser Größe am nächsten ${vb(near, 'kommt', 'kommen')} ${nom(near)} mit ${figArea(nearArea)} (beide Flächen aus world-countries).` : '';
  const phrase = rankPhrase(rank, fromBottom, 'Fläche');
  return `${nom(c, 'text', true)} ${vb(c, 'ist', 'sind')} ${figArea(area)} groß, ${phrase ?? platz(rank)} der ${of} Länder in diesem Atlas.${near ? '' : ' Die Fläche stammt aus world-countries.'}${close}`;
}
export function faqBordersA({ c, neighbours, island, near, km: d, far, also }) {
  const n = neighbours.length;
  let a;
  if (n > 1) a = `${nom(c, 'text', true)} ${vb(c, 'grenzt', 'grenzen')} an ${zahl(n)} Länder: ${accList(neighbours)}.`;
  else if (n === 1) a = `${nom(c, 'text', true)} ${vb(c, 'hat', 'haben')} einen Landnachbarn: ${acc(neighbours[0])}.`;
  else {
    const nearest = near ? ` Die ${c.capital} nächstgelegene Hauptstadt ist ${near.capital} ${inC(near)}, ${km(d)} entfernt.` : '';
    a = island ? `Keine: ${nom(c, 'text', true)} ${vb(c, 'ist', 'sind')} ein Inselstaat ohne Landgrenze.${nearest}`
      : `Keines der 195 Länder in diesem Atlas hat eine Landgrenze ${zuC(c)}.${nearest}`;
  }
  const outlying = far.length ? ` Die ${be(far.length, 'Grenze', 'Grenzen')} ${zuList(far)} ${be(far.length, 'liegt', 'liegen')} abseits der Hauptlandmasse.` : '';
  return `${a}${outlying}${also ? ` ${also}` : ''}`;
}
export const faqLanguagesA = ({ c, languages }) => `Der Datensatz world-countries führt für ${acc(c)} ${languages.length === 1 ? 'eine Sprache' : `${zahl(languages.length)} Sprachen`} auf: ${and(languages)}.`;
// Das Genus einer Währung kennt der Satz nicht, deshalb „die Währung …“.
export function faqCurrencyA({ c, currencies }) {
  const cur = currencies.map((x) => `${x.name} (${x.code})`);
  return cur.length === 1
    ? `${nom(c, 'text', true)} ${vb(c, 'verwendet', 'verwenden')} laut dem Datensatz world-countries die Währung ${cur[0]}.`
    : `Der Datensatz world-countries führt für ${acc(c)} ${zahl(cur.length)} Währungen auf: ${and(cur)}.`;
}

// ---------- Länderseite: Mehr, Blättern und Quellen ----------

export const moreHeading = ({ c }) => `Mehr über ${acc(c)}`;
export const moreSub = 'vergleichen, einordnen, lernen, spielen';
export const moreCompare = 'Mit einem Nachbarn vergleichen';
export const moreLists = 'In den Listen ansehen';
export const moreLearn = 'Lernen';
export const moreQuiz = 'Teste dich selbst';
export const moreLearnText = ({ c, href, number, total, lesson, classmates }) => `<a href="${href}">Lektion ${number} von ${total}: ${lesson}</a> im Feldkurs behandelt ${acc(c, 'html')}${classmates.length ? ` zusammen mit ${and(classmates.map((x) => dat(x, 'a')))}` : ''}: wo jedes Land liegt, seine Flagge und seine Hauptstadt.`;
export const pagerLabel = 'Weitere Länder';
export const pagerPrev = 'Vorheriges Blatt';
export const pagerNext = 'Nächstes Blatt';
export const countrySrcBoundaries = 'Grenzen und Karte: <a href="https://www.naturalearthdata.com/">Natural Earth</a> 1:50m Admin 0 Countries über world-atlas 2.0.2 <span>(gemeinfrei; Paketierung ISC)</span>; Namen der Meere und Ozeane: Natural Earth 1:50m marine areas <span>(gemeinfrei)</span>, hier ins Deutsche übertragen.';
// Ohne die Einwohnerbezeichnung: Die deutsche stammt nicht aus world-countries.
export const countrySrcNames = 'Namen, amtlicher Name, Sprachen, Währungen, Telefonvorwahl, Domain, Fläche und Landgrenzen: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>.';
// Auf den deutschen Seiten statt countrySrcNames: Die Namen sind nicht die englischen aus world-countries.
export const countrySrcNamesLocal = ({ cldr, date, peaks }) => `Sprachen, Währungen, Telefonvorwahl, Domain, Fläche und Landgrenzen: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>. Deutsche Namen: Länder, Regionen, Sprachen und Währungen aus <a href="https://cldr.unicode.org/">Unicode CLDR ${cldr}</a> <span>(Unicode License v3)</span>; amtliche Namen aus world-countries; Hauptstädte${peaks ? ' und höchste Punkte' : ''} nach den Bezeichnungen in <a href="https://www.wikidata.org/">Wikidata</a> <span>(CC0 1.0)</span>, abgerufen am ${F.date(date)}. Die Einwohnerbezeichnung${peaks ? '' : ', die Namen der höchsten Punkte'} und einige gebräuchliche Namen stammen von World Survey selbst.`;
export const countrySrcCapital = ({ wikidata }) => `Lage der Hauptstadt: ${wikidata ? 'Wikidata (CC0 1.0)' : 'Natural Earth 1:10m populated places (gemeinfrei)'}.`;
export const countrySrcWorldBank = ({ years }) => `Bevölkerung, BIP, BIP pro Kopf, Lebenserwartung, Stadtbevölkerung, Waldfläche, Bevölkerungswachstum, Internetnutzer und Fertilitätsrate: <a href="https://data.worldbank.org/">World Development Indicators der Weltbank</a>, neuester Wert je Indikator (${years}) <span>(<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</span>.`;
export const countrySrcWorldBankNone = ({ c }) => `World Development Indicators der Weltbank: keine Werte für ${acc(c, 'html')} <span>(CC BY 4.0)</span>.`;
export const countrySrcFlag = 'Flagge: <a href="https://github.com/lipis/flag-icons">flag-icons 7.6.0</a> <span>(MIT)</span>.';
export const countrySrcRetrieved = ({ date }) => `Abgerufen am ${F.date(date)}. Ränge, Dichte, Entfernungen, Halbkugeln, Extrempunkte und den Antipoden berechnet World Survey aus diesen Quellen; die Ränge vergleichen den jeweils neuesten Wert jedes Landes, die Jahre können sich also unterscheiden.`;

// ---------- Regionsseiten und das Länderverzeichnis ----------

export const regionTitle = ({ place, tier }) => tierOf(tier, [`Länder ${ofRegion(place)}: Karte, Hauptstädte und Fakten · World Survey`, `${place.regionName}: Länder, Karte und Hauptstädte · World Survey`]);
export const regionDesc = ({ place, n, largest, populous }) => `Alle ${n} Länder ${ofRegion(place)} auf einer Karte, mit Hauptstädten, Bevölkerung und Fläche. Größtes Land: ${largest.name}; bevölkerungsreichstes: ${populous.name}. Spiele danach das Karten-Quiz ${place.regionName}.`;
export const regionSheet = ({ n }) => `Regionsblatt · ${n} Länder`;
export const regionDeck = ({ place, n }) => `Die ${n} Länder ${ofRegion(place)}: Karte, Hauptstädte, Bevölkerung und Fläche`;
export const regionMapCaption = ({ place, n, centre }) => `Die ${n} Länder ${esc(ofRegion(place))} getönt und umrandet; kleine Staaten eingekreist. Orthografische Projektion, zentriert auf <b>${centre}</b>; die Maßstabsleiste gilt für die Kartenmitte.`;
export const regionLead = ({ place, n, subregions, area }) => `${cap(esc(inRegion(place)))} liegen ${n} der 195 Länder dieses Atlas, verteilt auf ${subregions.length} Subregionen: ${and(subregions.map((s) => `${s.a} (${s.n})`))}. Zusammen bedecken sie ${int(area)}${NB}km².`;
export const regionExtremes = ({ largest, largestArea, smallest, smallestArea, most, mostPop, mostYear, fewest, fewestPop }) => `Das flächengrößte Land ${vb(largest, 'ist', 'sind')} ${nom(largest, 'a')} (${figArea(largestArea)}), das kleinste ${nom(smallest, 'a')} (${figArea(smallestArea)}). Die meisten Einwohner ${vb(most, 'hat', 'haben')} ${nom(most, 'a')}, ${figPeople(mostPop)} im Jahr ${mostYear}; die wenigsten unter den Ländern mit Weltbank-Daten ${vb(fewest, 'hat', 'haben')} ${nom(fewest, 'a')}, ${figPeople(fewestPop)}.`;
export function regionShape({ n, landlocked, islands }) {
  const every = n === 2 ? 'Beide Länder' : `Alle ${zahl(n)} Länder`;
  if (landlocked.length === n) return `${every} sind Binnenstaaten.`;
  if (islands.length === n) return `${every} sind Inselstaaten ohne Landgrenze.`;
  const named = (list) => (list.length <= 8 ? ` (${nomList(list, 'a')})` : '');
  const l = landlocked.length, i = islands.length;
  const parts = [];
  if (l) parts.push([l === 1 ? 'ist eines ein Binnenstaat' : `sind ${l} Binnenstaaten`, l === 1 ? 'eines ist ein Binnenstaat' : `${l} sind Binnenstaaten`, named(landlocked)]);
  if (i) parts.push([i === 1 ? 'ist eines ein Inselstaat ohne Landgrenze' : `sind ${i} Inselstaaten ohne Landgrenze`, i === 1 ? 'eines ist ein Inselstaat ohne Landgrenze' : `${i} sind Inselstaaten ohne Landgrenze`, named(islands)]);
  return `Von den ${n} Ländern ${parts.map(([first, later, names], k) => `${k === 0 ? first : later}${names}`).join('; ')}.`;
}
export const regionTableCaption = 'Bevölkerung: Weltbank, neuester Wert (Jahr unter jeder Zahl), CC BY 4.0. Fläche und Hauptstädte: world-countries (ODbL 1.0).';
export const regionLearnHeading = 'Lernen und spielen';
export const regionLearnSub = ({ lessons, quizzes }) => `${lessons} ${be(lessons, 'Lektion', 'Lektionen')}, ${quizzes} Quiz`;
export const regionLessons = ({ n }) => `: ${n} Lektionen`;
export const regionLesson = ({ number, countries }) => `Lektion ${number} · ${countries}`;
export const regionQuizzes = 'Quiz';
export const regionRank = 'Die Länder in den Ranglisten';
export const regionCompare = 'Nachbarn vergleichen';
export const regionsLabel = 'Regionen';
export const regionOthers = 'Andere Regionen';
export const regionMapNames = 'Ländernamen';
export const regionMapInfo = 'Kartendetails';
export const regionOpenAtlas = 'Atlas öffnen';
export const countriesOf = ({ place }) => `Länder ${ofRegion(place)}`;
export const countriesOfThe = ({ place }) => `Länder ${ofRegion(place)}`;
export const indexTitle = 'Länder der Welt nach Region und von A bis Z · World Survey';
export const indexDesc = ({ regions }) => `Alle 195 Länder nach Region: ${regions.map((r) => `${r.name} ${r.n}`).join(', ')}. Zu jedem gibt es Lagekarte, Flagge, Hauptstadt, Nachbarn und Fakten.`;
export const indexSheet = 'Blattübersicht · 195 Länder';
export const indexRegions = '5 Regionen · 24 Subregionen';
export const indexH1 = 'Länder der Welt';
export const indexDeck = 'Ein Vermessungsblatt für jedes Land: Lagekarte, Flagge, Hauptstadt, Nachbarn und Vergleichswerte';
export const indexLead = 'Dieser Atlas umfasst 195 Länder: die 193 Mitgliedstaaten der Vereinten Nationen und die beiden Beobachterstaaten der UN, die Vatikanstadt und Palästina. Jedes Blatt unten zeigt eine Lagekarte, die Flagge, einen Steckbrief, Zahlen der Weltbank mit ihrem Jahr, soweit die Weltbank sie veröffentlicht, und einen Link, um das Land auf dem Globus von World Survey zu finden.';

export const indexJump = 'Auf dieser Seite';
export const indexByRegion = 'Länder nach Region';
export const indexAZ = 'Länder von A bis Z';
export const indexTopics = 'Länder nach Thema';

// ---------- Seiten der Subregionen ----------

export const subregionTitle = ({ place, tier }) => tierOf(tier, [`Länder ${inRegion(place)}: Karte und Hauptstädte · World Survey`, `${place.regionName}: Länder und Hauptstädte · World Survey`]);
export const subregionDesc = ({ place, n, largest, populous, tier }) => tierOf(tier, [
  `${n === 2 ? 'Beide' : `Alle ${n}`} Länder ${inRegion(place)} auf einer Karte, mit Flaggen, Hauptstädten, Bevölkerung und Fläche. ${largest.name === populous.name ? `Größtes und bevölkerungsreichstes Land: ${largest.name}` : `Größtes Land: ${largest.name}; bevölkerungsreichstes: ${populous.name}`}.`,
  `${n === 2 ? 'Beide' : `Alle ${n}`} Länder ${inRegion(place)} auf einer Karte, mit Flaggen, Hauptstädten, Bevölkerung und Fläche.`,
]);
export const subregionLead = ({ place, parent, n, countries, area }) => `${cap(esc(inRegion(place)))} (${parent.a}) liegen ${n} der 195 Länder dieses Atlas: ${nomList(countries, 'a')}. Zusammen bedecken sie ${int(area)}${NB}km².`;
export const subregionSheet = ({ n }) => `Subregionsblatt · ${n} Länder`;
export const subregionNote = 'Die Zuordnung der Länder zu den Subregionen folgt world-countries, der offenen Ländertabelle hinter diesem Atlas. Die Vereinten Nationen und andere Quellen ordnen einige Länder anders zu.';
export const subregionLessons = 'Lektionen mit diesen Ländern';
export const subregionsOf = ({ place }) => `Subregionen ${ofRegion(place)}`;
export const subregionOthers = ({ place }) => `Andere Teile ${ofRegion(place)}`;
export const openOnGlobe = ({ place }) => `${cap(regionNom(place))} auf dem Globus ansehen`;

// ---------- Die Suche in der Kopfzeile ----------

export const findLabel = 'Land suchen';
export const findPlaceholder = 'Land, Hauptstadt oder Region';
export const findNone = 'Kein Treffer.';
export const findClose = 'Schließen';
export const findCapital = ({ c }) => `Hauptstadt ${ofC(c)}`;
export const findKind_region = 'Region';
export const findKind_subregion = 'Subregion';
export const findKind_list = 'Liste';
export const findKind_language = 'Sprache';
export const findKind_currency = 'Währung';
export const findKind_organisation = 'Organisation';

// ---------- Fakten: Gruppen, Quellen und ein Satz Einträge je Fakt ----------

export const group_people = 'Bevölkerung';
export const group_economy = 'Wirtschaft';
export const group_land = 'Land und Energie';
export const group_connectivity = 'Vernetzung';
export const group_governance = 'Regierungsführung';
export const group_geography = 'Geografie';
export const group_core = 'Länder';
export const srcShort_wdi = 'Weltbank';
export const srcShort_wgi = 'Weltbank';
export const srcShort_wikidata = 'Wikidata';
export const srcShort_encyclopedia = 'Weltbank';

// Je Fakt (die Kennung steht hinter dem Unterstrich):
//   factRow_       das Etikett auf der Länderseite
//   factListName_  Name und h1 der Rangliste          factDeck_   die Zeile darunter. Ihr letzter Teil nach
//                                                                 dem Komma ist die Reihenfolge („höchste
//                                                                 zuerst“); davor steht kein weiteres Komma
//   factBy_        steht hinter „geordnet nach“, also im Dativ („roher Geburtenrate“)
//   factMost_      steht hinter „hat“, also im Akkusativ („den höchsten Stromverbrauch pro Kopf“)
//   factTh_        der Spaltenkopf                    factWhat_   was die Zahl misst
//   factFig_(v)    der Wert mit Einheit               factCell_(v) der bloße Wert für die Tabellenzelle
const score = (v) => `${fixed(v, 1)} von 100`;
const govList = (dative) => `Länder nach ${dative}`;
const govBy = (accusative) => `Wert für ${accusative}`;
const govMost = (accusative) => `den höchsten Wert für ${accusative}`;
const govDeck = (accusative) => `Wert der Weltbank für ${accusative}, von 0 bis 100, höchster Wert zuerst`;

export const factRow_lifeExpectancyMale = 'Lebenserwartung, Männer';
export const factListName_lifeExpectancyMale = 'Länder nach Lebenserwartung der Männer';
export const factBy_lifeExpectancyMale = 'Lebenserwartung der Männer bei der Geburt';
export const factMost_lifeExpectancyMale = 'die höchste Lebenserwartung der Männer';
export const factDeck_lifeExpectancyMale = 'Lebenserwartung der Männer bei der Geburt in Jahren, höchste zuerst';
export const factTh_lifeExpectancyMale = 'Jahre';
export const factWhat_lifeExpectancyMale = 'Die Lebenserwartung bei der Geburt gibt an, wie viele Jahre ein neugeborener Junge leben würde, wenn die Sterberaten seines Geburtsjahres sein Leben lang gleich blieben.';
export const factFig_lifeExpectancyMale = (v) => `${fixed(v, 1)}${NB}Jahre`;
export const factCell_lifeExpectancyMale = (v) => fixed(v, 1);

export const factRow_lifeExpectancyFemale = 'Lebenserwartung, Frauen';
export const factListName_lifeExpectancyFemale = 'Länder nach Lebenserwartung der Frauen';
export const factBy_lifeExpectancyFemale = 'Lebenserwartung der Frauen bei der Geburt';
export const factMost_lifeExpectancyFemale = 'die höchste Lebenserwartung der Frauen';
export const factDeck_lifeExpectancyFemale = 'Lebenserwartung der Frauen bei der Geburt in Jahren, höchste zuerst';
export const factTh_lifeExpectancyFemale = 'Jahre';
export const factWhat_lifeExpectancyFemale = 'Die Lebenserwartung bei der Geburt gibt an, wie viele Jahre ein neugeborenes Mädchen leben würde, wenn die Sterberaten seines Geburtsjahres sein Leben lang gleich blieben.';
export const factFig_lifeExpectancyFemale = (v) => `${fixed(v, 1)}${NB}Jahre`;
export const factCell_lifeExpectancyFemale = (v) => fixed(v, 1);

export const factRow_birthRate = 'Geburtenrate';
export const factListName_birthRate = 'Länder nach Geburtenrate';
export const factBy_birthRate = 'roher Geburtenrate';
export const factMost_birthRate = 'die höchste Geburtenrate';
export const factDeck_birthRate = 'Lebendgeburten pro Jahr je 1.000 Einwohner, höchste Rate zuerst';
export const factTh_birthRate = 'Je 1.000 Einwohner';
export const factWhat_birthRate = 'Die rohe Geburtenrate ist die Zahl der Lebendgeburten eines Jahres je 1.000 Einwohner.';
export const factFig_birthRate = (v) => `${fixed(v, 1)} Geburten je 1.000 Einwohner`;
export const factCell_birthRate = (v) => fixed(v, 1);

export const factRow_deathRate = 'Sterberate';
export const factListName_deathRate = 'Länder nach Sterberate';
export const factBy_deathRate = 'roher Sterberate';
export const factMost_deathRate = 'die höchste Sterberate';
export const factDeck_deathRate = 'Todesfälle pro Jahr je 1.000 Einwohner, höchste Rate zuerst';
export const factTh_deathRate = 'Je 1.000 Einwohner';
export const factWhat_deathRate = 'Die rohe Sterberate ist die Zahl der Todesfälle eines Jahres je 1.000 Einwohner. Sie ist nicht altersbereinigt, eine ältere Bevölkerung hat also eine höhere Rate.';
export const factFig_deathRate = (v) => `${fixed(v, 1)} Todesfälle je 1.000 Einwohner`;
export const factCell_deathRate = (v) => fixed(v, 1);

export const factRow_femalePct = 'Frauenanteil';
export const factListName_femalePct = 'Länder nach Frauenanteil';
export const factBy_femalePct = 'Frauenanteil an der Bevölkerung';
export const factMost_femalePct = 'den höchsten Frauenanteil';
export const factDeck_femalePct = 'Frauen und Mädchen als Anteil an der Gesamtbevölkerung, größter Anteil zuerst';
export const factTh_femalePct = 'Frauen %';
export const factWhat_femalePct = 'Die Zahl ist der Anteil der Frauen und Mädchen aller Altersgruppen an der Gesamtbevölkerung.';
export const factFig_femalePct = (v) => pct(v);
export const factCell_femalePct = (v) => fixed(v, 1);

export const factRow_age0to14Pct = 'Unter 15 Jahren';
export const factListName_age0to14Pct = 'Länder nach Anteil der unter 15-Jährigen';
export const factBy_age0to14Pct = 'Anteil der unter 15-Jährigen an der Bevölkerung';
export const factMost_age0to14Pct = 'den größten Anteil der unter 15-Jährigen';
export const factDeck_age0to14Pct = 'Menschen im Alter von 0 bis 14 Jahren als Anteil an der Gesamtbevölkerung, größter Anteil zuerst';
export const factTh_age0to14Pct = 'Unter 15 %';
export const factWhat_age0to14Pct = 'Die Zahl ist der Anteil der Menschen im Alter von 0 bis 14 Jahren an der Gesamtbevölkerung.';
export const factFig_age0to14Pct = (v) => pct(v);
export const factCell_age0to14Pct = (v) => fixed(v, 1);

export const factRow_age65plusPct = '65 Jahre und älter';
export const factListName_age65plusPct = 'Länder nach Anteil der Menschen ab 65 Jahren';
export const factBy_age65plusPct = 'Anteil der Menschen ab 65 Jahren an der Bevölkerung';
export const factMost_age65plusPct = 'den größten Anteil der Menschen ab 65 Jahren';
export const factDeck_age65plusPct = 'Menschen ab 65 Jahren als Anteil an der Gesamtbevölkerung, größter Anteil zuerst';
export const factTh_age65plusPct = 'Ab 65 %';
export const factWhat_age65plusPct = 'Die Zahl ist der Anteil der Menschen ab 65 Jahren an der Gesamtbevölkerung.';
export const factFig_age65plusPct = (v) => pct(v);
export const factCell_age65plusPct = (v) => fixed(v, 1);

export const factRow_unemploymentPct = 'Arbeitslosigkeit';
export const factListName_unemploymentPct = 'Länder nach Arbeitslosenquote';
export const factBy_unemploymentPct = 'Arbeitslosenquote';
export const factMost_unemploymentPct = 'die höchste Arbeitslosenquote';
export const factDeck_unemploymentPct = 'Arbeitslose als Anteil an der Erwerbsbevölkerung, höchste Quote zuerst';
export const factTh_unemploymentPct = 'Arbeitslose %';
export const factWhat_unemploymentPct = 'Die Arbeitslosenquote ist der Anteil der Erwerbsbevölkerung, der keine Arbeit hat, aber für Arbeit verfügbar ist und danach sucht. Die Zahlen sind Modellschätzungen der Internationalen Arbeitsorganisation.';
export const factFig_unemploymentPct = (v) => pct(v);
export const factCell_unemploymentPct = (v) => fixed(v, 1);

export const factRow_inflationPct = 'Inflation';
export const factListName_inflationPct = 'Länder nach Inflationsrate';
export const factBy_inflationPct = 'Inflation der Verbraucherpreise';
export const factMost_inflationPct = 'die höchste Inflation';
export const factDeck_inflationPct = 'Jährliche Veränderung der Verbraucherpreise, höchste Inflation zuerst';
export const factTh_inflationPct = 'Jährlich %';
export const factWhat_inflationPct = 'Inflation ist hier die Veränderung des Verbraucherpreisindex innerhalb eines Jahres. Ein negativer Wert bedeutet, dass die Preise gefallen sind.';
export const factFig_inflationPct = (v) => `${pct(v)} pro Jahr`;
export const factCell_inflationPct = (v) => fixed(v, 1);

// Tourismus und Eisenbahn stehen nur auf den Länderseiten: ohne Rangliste, also ohne Listeneinträge.
export const factRow_tourismArrivals = 'Internationale Touristenankünfte';
export const factFig_tourismArrivals = (v) => int(v);
export const factRow_tourismReceipts = 'Internationale Tourismuseinnahmen';
export const factFig_tourismReceipts = (v) => figUsd(v);
export const factUnitNote_tourismReceipts = 'laufende US-$';
export const factRow_railKm = 'Eisenbahnstrecken';
export const factFig_railKm = (v) => `${int(v)}${NB}km`;

export const factRow_agriculturalLandPct = 'Agrarfläche';
export const factListName_agriculturalLandPct = 'Länder nach Agrarfläche';
export const factBy_agriculturalLandPct = 'Agrarfläche als Anteil an der Landfläche';
export const factMost_agriculturalLandPct = 'den größten Anteil an Agrarfläche';
export const factDeck_agriculturalLandPct = 'Agrarfläche als Anteil an der Landfläche, größter Anteil zuerst';
export const factTh_agriculturalLandPct = '% der Landfläche';
export const factWhat_agriculturalLandPct = 'Agrarfläche umfasst Ackerland, Dauerkulturen und Dauergrünland.';
export const factFig_agriculturalLandPct = (v) => `${pct(v)} der Landfläche`;
export const factCell_agriculturalLandPct = (v) => fixed(v, 1);

export const factRow_arableLandPct = 'Ackerland';
export const factListName_arableLandPct = 'Länder nach Ackerland';
export const factBy_arableLandPct = 'Ackerland als Anteil an der Landfläche';
export const factMost_arableLandPct = 'den größten Anteil an Ackerland';
export const factDeck_arableLandPct = 'Ackerland als Anteil an der Landfläche, größter Anteil zuerst';
export const factTh_arableLandPct = '% der Landfläche';
export const factWhat_arableLandPct = 'Ackerland umfasst Flächen mit einjährigen Kulturen, zeitweilige Wiesen, Erwerbs- und Hausgärten sowie vorübergehend brachliegendes Land.';
export const factFig_arableLandPct = (v) => `${pct(v)} der Landfläche`;
export const factCell_arableLandPct = (v) => fixed(v, 1);

export const factRow_electricityAccessPct = 'Zugang zu Strom';
export const factListName_electricityAccessPct = 'Länder nach Zugang zu Strom';
export const factBy_electricityAccessPct = 'Anteil der Bevölkerung mit Zugang zu Strom';
export const factMost_electricityAccessPct = 'den größten Anteil der Bevölkerung mit Zugang zu Strom';
export const factDeck_electricityAccessPct = 'Menschen mit Zugang zu Strom als Anteil an der Bevölkerung, höchster Anteil zuerst';
export const factTh_electricityAccessPct = '% der Bevölkerung';
export const factWhat_electricityAccessPct = 'Die Zahl ist der Anteil der Bevölkerung mit Zugang zu Strom, ermittelt aus Branchendaten, nationalen Erhebungen und internationalen Quellen.';
export const factFig_electricityAccessPct = (v) => `${pct(v)} der Bevölkerung`;
export const factCell_electricityAccessPct = (v) => fixed(v, 1);

export const factRow_electricityUseKwh = 'Stromverbrauch';
export const factListName_electricityUseKwh = 'Länder nach Stromverbrauch';
export const factBy_electricityUseKwh = 'Stromverbrauch pro Kopf';
export const factMost_electricityUseKwh = 'den höchsten Stromverbrauch pro Kopf';
export const factDeck_electricityUseKwh = 'Stromverbrauch pro Kopf in Kilowattstunden pro Jahr, höchster Verbrauch zuerst';
export const factTh_electricityUseKwh = 'kWh pro Kopf';
export const factWhat_electricityUseKwh = 'Der Stromverbrauch ist die Erzeugung der Kraftwerke abzüglich der Übertragungs- und Verteilungsverluste und des Eigenverbrauchs der Kraftwerke, geteilt durch die Bevölkerung.';
export const factFig_electricityUseKwh = (v) => `${int(v)}${NB}kWh pro Kopf`;
export const factCell_electricityUseKwh = (v) => int(v);

export const factRow_co2PerCapita = 'CO2-Emissionen';
export const factListName_co2PerCapita = 'Länder nach CO2-Emissionen pro Kopf';
export const factBy_co2PerCapita = 'Kohlendioxid-Emissionen pro Kopf';
export const factMost_co2PerCapita = 'die höchsten CO2-Emissionen pro Kopf';
export const factDeck_co2PerCapita = 'Kohlendioxid-Emissionen pro Kopf in Tonnen pro Jahr, höchste zuerst';
export const factTh_co2PerCapita = 'Tonnen pro Kopf';
export const factWhat_co2PerCapita = 'Die Zahl ist der Kohlendioxid-Ausstoß eines Jahres aus Energie, Industrie, Landwirtschaft und Abfall, geteilt durch die Bevölkerung. Landnutzung, Landnutzungsänderungen und Forstwirtschaft bleiben außen vor.';
export const factFig_co2PerCapita = (v) => `${fixed(v, 2)}${NB}Tonnen pro Kopf`;
export const factCell_co2PerCapita = (v) => fixed(v, 2);

export const factRow_renewableEnergyPct = 'Erneuerbare Energien';
export const factListName_renewableEnergyPct = 'Länder nach Anteil erneuerbarer Energien';
export const factBy_renewableEnergyPct = 'Anteil erneuerbarer Energien am Endenergieverbrauch';
export const factMost_renewableEnergyPct = 'den größten Anteil erneuerbarer Energien';
export const factDeck_renewableEnergyPct = 'Erneuerbare Energien als Anteil am gesamten Endenergieverbrauch, größter Anteil zuerst';
export const factTh_renewableEnergyPct = '% der Energie';
export const factWhat_renewableEnergyPct = 'Die Zahl ist der Anteil erneuerbarer Energien am gesamten Endenergieverbrauch.';
export const factFig_renewableEnergyPct = (v) => `${pct(v)} der verbrauchten Energie`;
export const factCell_renewableEnergyPct = (v) => fixed(v, 1);

export const factRow_mobilePer100 = 'Mobilfunkverträge';
export const factListName_mobilePer100 = 'Länder nach Mobilfunkverträgen';
export const factBy_mobilePer100 = 'Mobilfunkverträgen je 100 Einwohner';
export const factMost_mobilePer100 = 'die meisten Mobilfunkverträge je 100 Einwohner';
export const factDeck_mobilePer100 = 'Mobilfunkverträge je 100 Einwohner, die meisten zuerst';
export const factTh_mobilePer100 = 'Je 100 Einwohner';
export const factWhat_mobilePer100 = 'Gezählt werden Verträge, nicht Menschen: Eine Person kann mehrere haben, der Wert kann also über 100 liegen.';
export const factFig_mobilePer100 = (v) => `${fixed(v, 1)} je 100 Einwohner`;
export const factCell_mobilePer100 = (v) => fixed(v, 1);

export const factRow_govCorruption = 'Korruptionskontrolle';
export const factListName_govCorruption = govList('Korruptionskontrolle');
export const factBy_govCorruption = govBy('Korruptionskontrolle');
export const factMost_govCorruption = govMost('Korruptionskontrolle');
export const factDeck_govCorruption = govDeck('Korruptionskontrolle');
export const factTh_govCorruption = 'Wert';
export const factWhat_govCorruption = 'Korruptionskontrolle erfasst Einschätzungen dazu, wie weit öffentliche Macht zum privaten Vorteil genutzt wird, von kleiner bis zu großer Korruption, und wie weit Eliten und private Interessen den Staat vereinnahmen.';
export const factFig_govCorruption = score;
export const factCell_govCorruption = (v) => fixed(v, 1);

export const factRow_govEffectiveness = 'Leistungsfähigkeit der Regierung';
export const factListName_govEffectiveness = govList('Leistungsfähigkeit der Regierung');
export const factBy_govEffectiveness = govBy('Leistungsfähigkeit der Regierung');
export const factMost_govEffectiveness = govMost('Leistungsfähigkeit der Regierung');
export const factDeck_govEffectiveness = govDeck('Leistungsfähigkeit der Regierung');
export const factTh_govEffectiveness = 'Wert';
export const factWhat_govEffectiveness = 'Leistungsfähigkeit der Regierung erfasst Einschätzungen zur Qualität der öffentlichen Dienstleistungen und des öffentlichen Dienstes, zur Ausarbeitung und Umsetzung von Politik und zur Glaubwürdigkeit dessen, was eine Regierung beschließt.';
export const factFig_govEffectiveness = score;
export const factCell_govEffectiveness = (v) => fixed(v, 1);

export const factRow_govStability = 'Politische Stabilität';
export const factListName_govStability = govList('politischer Stabilität');
export const factBy_govStability = govBy('politische Stabilität');
export const factMost_govStability = govMost('politische Stabilität');
export const factDeck_govStability = govDeck('politische Stabilität');
export const factTh_govStability = 'Wert';
export const factWhat_govStability = 'Politische Stabilität erfasst Einschätzungen dazu, wie sicher die politische Macht vor Destabilisierung ist und wie wahrscheinlich es ist, dass die Staatsgewalt mit gewaltsamen, erzwungenen oder verfassungswidrigen Mitteln angefochten oder gewechselt wird.';
export const factFig_govStability = score;
export const factCell_govStability = (v) => fixed(v, 1);

export const factRow_govRuleOfLaw = 'Rechtsstaatlichkeit';
export const factListName_govRuleOfLaw = govList('Rechtsstaatlichkeit');
export const factBy_govRuleOfLaw = govBy('Rechtsstaatlichkeit');
export const factMost_govRuleOfLaw = govMost('Rechtsstaatlichkeit');
export const factDeck_govRuleOfLaw = govDeck('Rechtsstaatlichkeit');
export const factTh_govRuleOfLaw = 'Wert';
export const factWhat_govRuleOfLaw = 'Rechtsstaatlichkeit erfasst Einschätzungen dazu, wie weit die Menschen die Regeln der Gesellschaft achten und befolgen, darunter die Durchsetzung von Verträgen, Eigentumsrechte, Polizei und Gerichte sowie die Wahrscheinlichkeit von Kriminalität und Gewalt.';
export const factFig_govRuleOfLaw = score;
export const factCell_govRuleOfLaw = (v) => fixed(v, 1);

export const factRow_govRegulatory = 'Regulierungsqualität';
export const factListName_govRegulatory = govList('Regulierungsqualität');
export const factBy_govRegulatory = govBy('Regulierungsqualität');
export const factMost_govRegulatory = govMost('Regulierungsqualität');
export const factDeck_govRegulatory = govDeck('Regulierungsqualität');
export const factTh_govRegulatory = 'Wert';
export const factWhat_govRegulatory = 'Regulierungsqualität erfasst Einschätzungen zur Fähigkeit einer Regierung, Politik und Vorschriften zu entwerfen und umzusetzen, die die Entwicklung der Privatwirtschaft fördern.';
export const factFig_govRegulatory = score;
export const factCell_govRegulatory = (v) => fixed(v, 1);

export const factRow_govVoice = 'Mitsprache und Rechenschaftspflicht';
export const factListName_govVoice = govList('Mitsprache und Rechenschaftspflicht');
export const factBy_govVoice = govBy('Mitsprache und Rechenschaftspflicht');
export const factMost_govVoice = govMost('Mitsprache und Rechenschaftspflicht');
export const factDeck_govVoice = govDeck('Mitsprache und Rechenschaftspflicht');
export const factTh_govVoice = 'Wert';
export const factWhat_govVoice = 'Mitsprache und Rechenschaftspflicht erfasst Einschätzungen dazu, wie weit die Bürger an der Wahl ihrer Regierung mitwirken können, einschließlich der Integrität von Wahlen, und wie sie die Regierung über den Zugang zu Informationen, Kontrollorgane und Medien zur Rechenschaft ziehen können.';
export const factFig_govVoice = score;
export const factCell_govVoice = (v) => fixed(v, 1);

const metres = (v) => (v >= 100 ? int(v) : fixed(v, 1));
export const factRow_highestPoint = 'Höchster Punkt';
export const factListName_highestPoint = 'Länder nach höchstem Punkt';
export const factBy_highestPoint = 'Höhe des höchsten Punktes';
export const factMost_highestPoint = 'den höchsten Punkt';
export const factDeck_highestPoint = 'Der höchste Punkt jedes Landes in Metern über dem Meeresspiegel, höchster zuerst';
export const factTh_highestPoint = 'Meter';
export const factWhat_highestPoint = 'Die Höhen sind in Metern über dem Meeresspiegel angegeben.';
export const factFig_highestPoint = (v) => `${metres(v)}${NB}m`;
export const factCell_highestPoint = (v) => metres(v);

// Der Straßenverkehr hat zwei Werte und statt einer Rangliste die Liste der Länder mit Linksverkehr.
export const factRow_drivingSide = 'Straßenverkehr';
export const factListName_drivingSide = 'Länder mit Linksverkehr';
export const drivingSide_left = 'Linksverkehr';
export const drivingSide_right = 'Rechtsverkehr';

export const factRow_urbanPct = 'Stadtbevölkerung';
export const factListName_urbanPct = 'Länder nach Stadtbevölkerung';
export const factBy_urbanPct = 'Anteil der Stadtbevölkerung';
export const factMost_urbanPct = 'den größten Anteil an Stadtbevölkerung';
export const factDeck_urbanPct = 'Menschen in städtischen Gebieten als Anteil an der Bevölkerung, größter Anteil zuerst';
export const factTh_urbanPct = 'Stadt %';
export const factWhat_urbanPct = 'Zur Stadtbevölkerung zählen Menschen in Gebieten, die das nationale Statistikamt als städtisch einstuft; die Zahl ist ihr Anteil an der Gesamtbevölkerung.';
export const factFig_urbanPct = (v) => pct(v);
export const factCell_urbanPct = (v) => fixed(v, 1);

export const factRow_popGrowthPct = 'Bevölkerungswachstum';
export const factListName_popGrowthPct = 'Länder nach Bevölkerungswachstum';
export const factBy_popGrowthPct = 'jährlichem Bevölkerungswachstum';
export const factMost_popGrowthPct = 'das schnellste Bevölkerungswachstum';
export const factDeck_popGrowthPct = 'Jährliche Veränderung der Bevölkerung, schnellstes Wachstum zuerst';
export const factTh_popGrowthPct = 'Jährlich %';
export const factWhat_popGrowthPct = 'Die Zahl ist die Veränderung der Bevölkerung zur Jahresmitte innerhalb eines Jahres. Ein negativer Wert steht für eine schrumpfende Bevölkerung.';
export const factFig_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${fixed(v, 2)}${NB}% pro Jahr`;
export const factCell_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${fixed(v, 2)}`;

export const factRow_fertility = 'Fertilitätsrate';
export const factListName_fertility = 'Länder nach Fertilitätsrate';
export const factBy_fertility = 'Gesamtfertilitätsrate';
export const factMost_fertility = 'die höchste Fertilitätsrate';
export const factDeck_fertility = 'Kinder je Frau, höchste Rate zuerst';
export const factTh_fertility = 'Kinder je Frau';
export const factWhat_fertility = 'Die Gesamtfertilitätsrate ist die Zahl der Kinder, die eine Frau bekäme, wenn sie ihre gebärfähigen Jahre mit den Geburtenraten des betreffenden Jahres durchlebte.';
export const factFig_fertility = (v) => `${fixed(v, 2)} Kinder je Frau`;
export const factCell_fertility = (v) => fixed(v, 2);

export const factRow_forestPct = 'Waldfläche';
export const factListName_forestPct = 'Länder nach Waldfläche';
export const factBy_forestPct = 'Waldfläche als Anteil an der Landfläche';
export const factMost_forestPct = 'den größten Waldanteil';
export const factDeck_forestPct = 'Wald als Anteil an der Landfläche, größter Anteil zuerst';
export const factTh_forestPct = '% der Landfläche';
export const factWhat_forestPct = 'Waldfläche ist Land mit natürlichen oder gepflanzten Baumbeständen von mindestens 5 Metern Höhe, ob wirtschaftlich genutzt oder nicht.';
export const factFig_forestPct = (v) => `${pct(v)} der Landfläche`;
export const factCell_forestPct = (v) => fixed(v, 1);

export const factRow_internetPct = 'Internetnutzer';
export const factListName_internetPct = 'Länder nach Internetnutzung';
export const factBy_internetPct = 'Anteil der Internetnutzer';
export const factMost_internetPct = 'den höchsten Anteil an Internetnutzern';
export const factDeck_internetPct = 'Internetnutzer als Anteil an der Bevölkerung, höchster Anteil zuerst';
export const factTh_internetPct = '% der Bevölkerung';
export const factWhat_internetPct = 'Die Zahl ist der Anteil der Menschen, die das Internet in den letzten drei Monaten genutzt haben, egal mit welchem Gerät.';
export const factFig_internetPct = (v) => `${pct(v)} der Bevölkerung`;
export const factCell_internetPct = (v) => fixed(v, 1);

// ---------- Länderseite: Zahlen und Fakten ----------

export const factsHeading = 'Zahlen und Fakten';
export const factsSub = 'neuester Wert je Indikator, jeweils mit Jahr';
export const factsColRank = 'Weltrang';
export const factsCaption = 'Die Ränge beginnen beim größten Wert (Platz 1) unter den Ländern mit Daten; gleiche Werte teilen sich einen Rang, und ein Rang öffnet die ganze Liste. Unter jedem Rang stehen die Länder direkt davor und dahinter in dieser Liste.';
export const factsGroupEmpty = 'Für dieses Land gibt es in der Quelle keine Zahlen.';
export const factsDated = ({ year, source, unitNote }) => `${year}, ${source}${unitNote ? `, ${unitNote}` : ''}`;
export const factsUndated = ({ source }) => `${source}, ohne Jahresangabe`;
export const factsStale = ({ minYear }) => `; älter als ${minYear}, ohne Rang`;
export const factsNotRanked_tourismArrivals = 'ohne Rang: Die neuesten Jahre unterscheiden sich zwischen den Ländern zu stark';
export const factsNotRanked_tourismReceipts = 'ohne Rang: Die neuesten Jahre unterscheiden sich zwischen den Ländern zu stark';
export const factsNotRanked_railKm = 'ohne Rang: Weniger als die Hälfte der Länder hat einen aktuellen Wert';
export const factsGovernanceNote = 'Die Werte zur Regierungsführung sind Schätzungen der Weltbank von 0 bis 100; ein höherer Wert steht für bessere Regierungsführung. Jeder hat eine Fehlermarge, kleine Unterschiede zwischen Ländern sagen deshalb wenig aus.';
export const factsBetween = ({ above, below }) => (above && below ? `hinter ${dat(above, 'a')}, vor ${dat(below, 'a')}` : above ? `hinter ${dat(above, 'a')}; letzter Platz der Liste` : below ? `erster Platz der Liste; vor ${dat(below, 'a')}` : '');
export const factsPeak = ({ name, fig }) => `${name}, ${fig}`;
export const factsLeftOf = ({ n }) => `eines von ${n} Ländern mit Linksverkehr`;
export const factsOrgsHeading = 'Internationale Organisationen';
export const factsOrgsLead = ({ c, k, total }) => (k
  ? `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} Mitglied in ${k === 1 ? 'einer' : k} der ${total} Organisationen, die dieser Atlas erfasst.`
  : `${nom(c, 'html', true)} ${vb(c, 'ist', 'sind')} in keiner der ${total} Organisationen Mitglied, die dieser Atlas erfasst.`);
export const factsOrgsSource = ({ date }) => `Wikidata, abgerufen am ${F.date(date)}`;
export const factsSourceWb = ({ years, date, updated, link, licence }) => `Zahlen unter „Zahlen und Fakten“ zu Bevölkerung, Wirtschaft, Land, Energie und Vernetzung: ${link}, neuester Wert je Indikator${years ? ` (${years})` : ''} ${licence}; abgerufen am ${F.date(date)}${updated ? `, Datenstand der Weltbank vom ${F.date(updated)}` : ''}.`;
export const factsSourceWgi = ({ year, date, link, licence }) => `Werte zur Regierungsführung: ${link}${year ? ` (${year})` : ''} ${licence}; abgerufen am ${F.date(date)}.`;
export function factsSourceWikidata({ date, link, licence, peak, side, orgs }) {
  const parts = [peak ? 'höchster Punkt' : null, side ? 'Links- oder Rechtsverkehr' : null, orgs ? 'Mitgliedschaften in internationalen Organisationen' : null].filter(Boolean);
  const t = and(parts);
  return `${t ? cap(t) : ''}: ${link} ${licence}; abgerufen am ${F.date(date)}. Wikidata nennt für diese Angaben kein Jahr.`;
}

// ---------- Listen: was jede Listenseite teilt ----------

const yearsTo = (years) => String(years).replace('–', ' bis ');
// Wie viele Länder einer Liste in jeder Region liegen: „16 in Afrika, 14 in Europa und 2 in Asien“.
const inRegions = (byRegion) => and(byRegion.map(({ place, n }) => `${n} ${inRegion(place)}`));
// Dasselbe ohne „in“ („Afrika 16, Europa 14“), für Beschreibungen und Zellen.
// Hinter einer Gesamtzahl: „: 19 in Amerika, 1 in Europa und 1 in Afrika“, bei nur einer Region „, alle in Europa“.
const spread = (byRegion) => (byRegion.length === 1 ? `, ${byRegion[0].n === 2 ? 'beide' : 'alle'} ${inRegion(byRegion[0].place)}` : `: ${inRegions(byRegion)}`);
const regionCounts = (byRegion) => byRegion.map(({ place, n }) => `${place.regionName} ${n}`).join(', ');
// „in Japan und in der Schweiz“.
const inList = (list, kind = 'text') => and(list.map((x) => inC(x, kind)));
// „für dieses Land“ / „für diese Länder“, wenn ein Satz auf seine Aufzählung zurückweist.
const forThem = (k) => be(k, 'für dieses Land', 'für diese Länder');

export const allCountries = ({ n }) => (n === 2 ? 'Beide Länder' : `Alle ${n} Länder`);
export const listsMore = 'Weitere Listen';
export const sheets = ({ n }) => `${n} Blätter`;
export const listsCompareTwo = 'Zwei Nachbarn vergleichen';
export const summaryLabel = 'Zusammenfassung';
export const listHeadRanked = ({ n }) => `Liste · ${n} Länder mit Rang`;
export const listHeadOf = ({ n, total }) => `Liste · ${n} von ${total} Ländern`;
// Neben einer Liste auf /lists/. Bei den Ranglisten steht nur die Zahl: Neben einem langen Kompositum in
// Versalien („BEVÖLKERUNGSWACHSTUM“) hat auf dem Handy kein weiteres Wort Platz, und die Zeile liefe aus der
// Seite. Mit Silbentrennung im CSS (hyphens: auto) könnte hier wieder „194 Plätze“ stehen.
export const listFigRanked = ({ n }) => `${n}`;
export const listFigListed = ({ n }) => `${n} Länder`;
export const ofTotalHtml = ({ n, total }) => `${n} <small>von ${total}</small>`;
export const rankCaption = 'Die Ränge beginnen beim größten Wert (1) unter den Ländern mit Daten; gleiche Werte teilen sich einen Rang.';
export const listStaleCell = ({ minYear }) => `älter als ${minYear}, ohne Rang`;
export const listStale = ({ items, minYear }) => (items.length === 1
  ? `${nom(items[0].c, 'a', true)} (${items[0].year}) ${vb(items[0].c, 'hat', 'haben')} einen Wert, der älter als ${minYear} ist; er steht unter der Rangliste, aber ohne Rang.`
  : `${and(items.map(({ c, year }, i) => `${nom(c, 'a', i === 0)} (${year})`))} haben Werte, die älter als ${minYear} sind; sie stehen unter der Rangliste, aber ohne Rang.`);
export const listNoFigure = ({ measure, countries }) => `Für ${accList(countries, 'a')} veröffentlicht die Weltbank ${measure === 'gdp' ? 'keinen BIP-Wert' : 'keinen Wert für das BIP pro Kopf'}.`;
export const retrieved = ({ date }) => `Abgerufen am ${F.date(date)}.`;
export const sourceLine = ({ what, link, licence }) => `${what}: ${link} ${licence}.`;
export const sourceFlags = ({ link, licence }) => `Flaggen: ${link} ${licence}.`;
export const listSrcWb = ({ indicators, link, licence }) => `${and(indicators)}: ${link}, neuester Wert je Land ${licence}.`;
export const wbIndicator_population = 'Bevölkerung, gesamt';
export const wbIndicator_gdp = 'BIP (laufende US-$)';
export const wbIndicator_gdpPerCapita = 'BIP pro Kopf (laufende US-$)';
export const wbIndicator_lifeExpectancy = 'Lebenserwartung bei der Geburt, gesamt (Jahre)';
export const datasetWdi = ({ label, code }) => `World Development Indicators der Weltbank: ${label} (${code})`;
// Quellen, Datenreihen und Lizenzen, wie die Builder sie auf Englisch übergeben. Eigennamen der Datensätze
// bleiben stehen („World Development Indicators“), der Herausgeber und die Reihentitel stehen auf Deutsch.
// Was hier fehlt, bleibt, wie es kommt („Wikidata“, „CC BY 4.0“).
const GOV_SCORE = 'Wert zur Regierungsführung (0 bis 100)';
const SOURCE_NAMES = {
  'World Bank World Development Indicators': 'World Development Indicators der Weltbank',
  'World Bank World Development Indicators, API v2': 'World Development Indicators der Weltbank, API v2',
  'World Bank Worldwide Governance Indicators': 'Worldwide Governance Indicators der Weltbank',
  'World Bank': 'Weltbank',
  'public domain': 'gemeinfrei',
  'Population, total': wbIndicator_population,
  'GDP (current US$)': wbIndicator_gdp,
  'GDP per capita (current US$)': wbIndicator_gdpPerCapita,
  'Life expectancy at birth, total (years)': wbIndicator_lifeExpectancy,
  'Urban population (% of total population)': 'Stadtbevölkerung (% der Gesamtbevölkerung)',
  'Population growth (annual %)': 'Bevölkerungswachstum (% pro Jahr)',
  'Fertility rate, total (births per woman)': 'Fertilitätsrate, gesamt (Geburten je Frau)',
  'Forest area (% of land area)': 'Waldfläche (% der Landfläche)',
  'Individuals using the Internet (% of population)': 'Internetnutzer (% der Bevölkerung)',
  'Life expectancy at birth, male (years)': 'Lebenserwartung bei der Geburt, Männer (Jahre)',
  'Life expectancy at birth, female (years)': 'Lebenserwartung bei der Geburt, Frauen (Jahre)',
  'Birth rate, crude (per 1,000 people)': 'Rohe Geburtenrate (je 1.000 Einwohner)',
  'Death rate, crude (per 1,000 people)': 'Rohe Sterberate (je 1.000 Einwohner)',
  'Population, female (% of total population)': 'Weibliche Bevölkerung (% der Gesamtbevölkerung)',
  'Population ages 0-14 (% of total population)': 'Bevölkerung im Alter von 0 bis 14 Jahren (% der Gesamtbevölkerung)',
  'Population ages 65 and above (% of total population)': 'Bevölkerung ab 65 Jahren (% der Gesamtbevölkerung)',
  'Unemployment, total (% of total labor force) (modeled ILO estimate)': 'Arbeitslosigkeit, gesamt (% der Erwerbsbevölkerung, modellierte ILO-Schätzung)',
  'Inflation, consumer prices (annual %)': 'Inflation, Verbraucherpreise (% pro Jahr)',
  'International tourism, number of arrivals': 'Internationaler Tourismus, Zahl der Ankünfte',
  'International tourism, receipts (current US$)': 'Internationaler Tourismus, Einnahmen (laufende US-$)',
  'Agricultural land (% of land area)': 'Agrarfläche (% der Landfläche)',
  'Arable land (% of land area)': 'Ackerland (% der Landfläche)',
  'Access to electricity (% of population)': 'Zugang zu Strom (% der Bevölkerung)',
  'Electric power consumption (kWh per capita)': 'Stromverbrauch (kWh pro Kopf)',
  'Carbon dioxide (CO2) emissions excluding LULUCF per capita (t CO2e/capita)': 'Kohlendioxid-Emissionen (CO2) ohne LULUCF pro Kopf (t CO2e pro Kopf)',
  'Renewable energy consumption (% of total final energy consumption)': 'Verbrauch erneuerbarer Energien (% des gesamten Endenergieverbrauchs)',
  'Mobile cellular subscriptions (per 100 people)': 'Mobilfunkverträge (je 100 Einwohner)',
  'Rail lines (total route-km)': 'Eisenbahnstrecken (Streckenkilometer gesamt)',
  'Control of Corruption - Governance score (0-100)': `Korruptionskontrolle: ${GOV_SCORE}`,
  'Government Effectiveness - Governance score (0-100)': `Leistungsfähigkeit der Regierung: ${GOV_SCORE}`,
  'Political Stability - Governance score (0-100)': `Politische Stabilität: ${GOV_SCORE}`,
  'Rule of Law - Governance score (0-100)': `Rechtsstaatlichkeit: ${GOV_SCORE}`,
  'Regulatory Quality - Governance score (0-100)': `Regulierungsqualität: ${GOV_SCORE}`,
  'Voice and Accountability - Governance score (0-100)': `Mitsprache und Rechenschaftspflicht: ${GOV_SCORE}`,
};
export const sourceName = ({ name }) => SOURCE_NAMES[name] ?? name;
export const datasetWcPublisher = 'Mitwirkende von world-countries';
export const listComputed_counts = 'Ränge, den Median und die Zählungen oben berechnet World Survey aus diesen Zahlen.';
export const listComputed_shares = 'Ränge, den Median und die Anteile oben berechnet World Survey aus diesen Zahlen.';
export const listComputed_density = 'Dichte, Ränge und den Median berechnet World Survey aus diesen Zahlen.';
export const listComputed_borders = 'Zählungen, Ränge und den Median berechnet World Survey aus den Grenzlisten.';
export const listComputed_squares = 'Ränge, Summen und die Seitenlängen der Quadrate berechnet World Survey aus diesen Zahlen.';
export const listComputed_neighbours = 'Zählungen und die Hinweise zu den Nachbarn leitet World Survey aus diesen Listen ab.';
export const listComputed_densities = 'Zählungen und Dichten berechnet World Survey aus diesen Zahlen.';
export const listComputed_distances = 'Die Entfernungen zwischen den Hauptstädten sind Großkreisentfernungen, berechnet von World Survey.';
export const cellLargest = 'Am größten';
export const cellSmallest = 'Am kleinsten';
export const cellMedian = 'Median';
export const cellHighest = 'Am höchsten';
export const cellLowest = 'Am niedrigsten';
export const cellMostPeople = 'Meiste Einwohner';
export const cellFewestPeople = 'Wenigste Einwohner';
export const cellOver100Million = 'Über 100 Millionen';
export const cellOver1MillionKm2 = `Über 1 Million${NB}km²`;
export const cellOverTrillion = `Über 1 Billion${NB}US-$`;
export const cellOver50000 = `Über 50.000${NB}US-$`;
export const cellDensest = 'Am dichtesten';
export const cellThinnest = 'Am dünnsten besiedelt';
export const cellOver1000PerKm2 = `Über 1.000 pro${NB}km²`;
export const cell80Years = '80 Jahre oder mehr';
export const cellMost = 'Die meisten';
export const cellNoNeighbour = 'Kein Landnachbar';
export const cellExactlyOne = 'Genau einer';
export const cellSecond = 'Zweiter Platz';
export const cellAllTogether = ({ n }) => `Alle ${n} zusammen`;
export const cellIslandCountries = 'Inselstaaten';
export const cellLandlocked = 'Binnenstaaten';
export const cellCapitals = 'Hauptstädte';
export const cellNorthernmost = 'Nördlichste';
export const cellSouthernmost = 'Südlichste';
export const cellSouthOfEquator = 'Südlich des Äquators';
export const unitYears = 'Jahre';
export const unitPerKm2 = `pro${NB}km²`;
export const unitFlags = 'Flaggen';
export const colCapital = 'Hauptstadt';
export const colSubregion = 'Subregion';
export const colLandNeighbours = 'Landnachbarn';
export const colNeighbours = 'Nachbarn';
export const colYears = 'Jahre';
export const colPeoplePerKm2 = 'Einwohner pro km²';
export const colPerKm2 = 'Pro km²';
export const colSquare = 'Quadrat';
export const colSquareSub = 'Seitenlänge bei gleicher Fläche';
export const colCoordinates = 'Koordinaten';
export const colCoordinatesSub = 'sortiert von Nord nach Süd';
export const colPopulationYear = 'Jahr der Bevölkerungszahl';
export const colGdpSub = 'Mio. US-$, Weltbank';
export const colGdpPerCapitaSub = 'US-$, Weltbank';
export const ctaFindCountry = 'Land finden';
export const ctaFindOnGlobe = 'Das Land auf dem Globus finden';
export const ctaLearnCountries = 'Die Länder lernen';
export const ctaHigherLower = '„Höher oder niedriger“ spielen';
export const ctaHigherLower_population = 'Höher oder niedriger spielen: Bevölkerung';
export const ctaHigherLower_area = 'Höher oder niedriger spielen: Fläche';
export const ctaHigherLower_economy = 'Höher oder niedriger spielen: Wirtschaft';
export const ctaHigherLower_density = 'Höher oder niedriger spielen: Dichte';
export const ctaHigherLower_lifeExpectancy = 'Höher oder niedriger spielen: Lebenserwartung';
export const ctaHigherLower_neighbours = 'Höher oder niedriger spielen: Nachbarn';
export const ctaHigherLowerNeighboursShort = 'Höher oder niedriger: Nachbarn';
export const ctaList_density = 'Liste zur Bevölkerungsdichte';
export const ctaList_smallest = 'Die 30 kleinsten Länder';
export const ctaList_gdpPerCapita = 'Liste zum BIP pro Kopf';
export const ctaList_gdp = 'Liste zum BIP';
export const ctaList_lifeExpectancy = 'Liste zur Lebenserwartung';
export const ctaList_population = 'Liste zur Einwohnerzahl';
export const ctaList_area = 'Liste zur Fläche';
export const ctaList_allArea = 'Alle Länder nach Fläche';
export const ctaList_island = 'Inselstaaten';
export const ctaList_landlocked = 'Binnenstaaten';
export const ctaOceaniaQuiz = 'Karten-Quiz Ozeanien';
export const ctaCapitalPin = '„Hauptstadt markieren“ spielen: jede Hauptstadt auf dem Globus markieren';
export const ctaFlagQuiz = 'Das Flaggen-Quiz spielen';
export const ctaLookalikes = 'Ähnliche Flaggen';
export const ctaFlagGames = 'Alle Flaggenspiele';

export const toolsAll = 'Alle';
export const toolsRegion = 'Nach Region filtern';
export const toolsName = 'Nach Name filtern';
export const toolsCountry = 'Nach Land filtern';
export const toolsCapital = 'Nach Land oder Hauptstadt filtern';
export const toolsShown = ({ shown, total }) => `${shown} von ${total} angezeigt`;

// ---------- Listen: die zwölf von Hand geschriebenen ----------

// population
export const listName_population = 'Länder nach Einwohnerzahl';
export const listTitle_population = ({ total }) => `Länder nach Einwohnerzahl: Liste aller ${total} · World Survey`;
export const listDesc_population = ({ total, years, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [`Alle ${total} Länder nach Einwohnerzahl geordnet (Weltbank, ${years}). ${nom(top, 'text', true)} ${vb(top, 'führt', 'führen')} mit ${figPeople(topValue)}, ${nom(second)} ${vb(second, 'hat', 'haben')} ${figPeople(secondValue)}; der Median liegt bei ${figPeople(median)}.`]);
export const listDeck_population = 'Alle Länder nach Einwohnerzahl, das größte zuerst, mit dem Jahr jeder Zahl';
export const listP1_population = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${nom(top, 'a', true)} ${vb(top, 'hat', 'haben')} die größte Bevölkerung der ${n} Länder mit Weltbank-Daten: ${figPeople(topValue)} im Jahr ${topYear}, ${figPeople(topValue - secondValue)} mehr als ${nom(second, 'a')} (${figPeople(secondValue)}, ${secondYear}).`;
export const listP2_population = ({ years, over100, under1, median, bottom, bottomValue, bottomYear }) => `In denselben Weltbank-Zahlen für ${years} ${be(over100, 'hat', 'haben')} ${nCountries(over100)} mehr als 100${NB}Millionen Einwohner und ${under1} weniger als 1${NB}Million. Der Median liegt bei ${figPeople(median)}: Die Hälfte der Länder hat mehr, die andere Hälfte weniger. Die kleinste Bevölkerung der Liste ${vb(bottom, 'hat', 'haben')} ${nom(bottom, 'a')}: ${int(bottomValue)} (${bottomYear}).`;
export const listP3_population = ({ missing }) => `${nomList(missing, 'a', true)} ${vbList(missing, 'steht', 'stehen')} ohne Rang am Ende der Liste: Die Weltbank veröffentlicht ${forThem(missing.length)} keine Bevölkerungszahl.`;
export const listOrder_population = 'größte Bevölkerung zuerst';
export const listCaption_population = ({ licence }) => `${rankCaption} Bevölkerung: Weltbank, neuester Wert je Land (Jahr neben jeder Zahl), ${licence}.`;
export const listDataset_population = ({ n, years }) => `Bevölkerung von ${n} Ländern, neuester Wert der Weltbank je Land (${years}), vom größten zum kleinsten Wert geordnet.`;
export const listBlurb_population = ({ top, bottom, topValue, bottomValue, topYear }) => `${nom(top, 'text', true)} vorn mit ${figPeople(topValue)} (${topYear}); ${nom(bottom)} am Ende mit ${int(bottomValue)}.`;

// area
export const listName_area = 'Länder nach Fläche';
export const listTitle_area = () => 'Länder nach Fläche: vom größten zum kleinsten · World Survey';
export const listDesc_area = ({ n, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [`Alle ${n} Länder nach Gesamtfläche geordnet. ${nom(top, 'text', true)} ${vb(top, 'ist', 'sind')} mit ${figArea(topValue)} das größte, ${nom(second)} mit ${figArea(secondValue)} das zweitgrößte; der Median liegt bei ${figArea(median)}.`,
  `Alle ${n} Länder nach Fläche: ${top.name} (${figArea(topValue)}) vor ${second.name} (${figArea(secondValue)}); der Median liegt bei ${figArea(median)}.`,
]);
export const listDeck_area = 'Alle Länder nach Gesamtfläche in Quadratkilometern, das größte zuerst';
export const listP1_area = ({ top, second, topValue, secondValue, ratio, source }) => `${nom(top, 'a', true)} ${vb(top, 'ist', 'sind')} mit ${figArea(topValue)} das flächengrößte Land, ${ratio >= 1.995 ? `${figTimes(ratio)} so groß wie` : `${figMore(ratio)} größer als`} ${nom(second, 'a')} (${figArea(secondValue)}). Die Flächen sind Gesamtflächen laut ${source}; ein Jahr nennt die Quelle dafür nicht.`;
export const listP2_area = ({ n, big, share, median, bottom, bottomValue }) => `${cap(nCountries(big))} ${be(big, 'ist', 'sind')} jeweils größer als 1${NB}Million${NB}km², zusammen nehmen sie ${Math.round(share)}${NB}% der Gesamtfläche aller ${n} ein. Das Land in der Mitte der Liste misst ${figArea(median)}; das kleinste, ${nom(bottom, 'a')}, ${figArea(bottomValue)}.`;
export const listOrder_area = 'größte Fläche zuerst';
export const listCaption_area = ({ sourceName, licence }) => `${rankCaption} Fläche: Gesamtfläche laut ${sourceName}, ${licence}; die Quelle nennt kein Jahr.`;
export const listDataset_area = ({ n }) => `Gesamtfläche von ${n} Ländern in Quadratkilometern, vom größten zum kleinsten Wert geordnet, aus dem Datensatz world-countries.`;
export const listVariable_area = 'Gesamtfläche (km²)';
export const listBlurb_area = ({ top, bottom, topValue, bottomValue }) => `${nom(top, 'text', true)} vorn mit ${figArea(topValue)}; ${nom(bottom)} am Ende mit ${figArea(bottomValue)}.`;
export const listWcWhat_area = 'Fläche';
export const listWcWhat_neighbours = 'Landgrenzen';
export const listWcWhat_smallest = 'Fläche, Binnenlage und Landgrenzen';
export const listWcWhat_landlocked = 'Binnenlage, Landgrenzen und Fläche';
export const listWcWhat_island = 'Landgrenzen, Subregion und Fläche';
export const listWcWhat_capitals = 'Namen der Hauptstädte';
export const listWcWhat_flags = 'Ländernamen und Regionen';
export const listWcWhat_index = 'Fläche, Landgrenzen, Binnenlage, Hauptstädte, Namen und Regionen';

// gdp
export const listName_gdp = 'Länder nach BIP';
export const listTitle_gdp = ({ n }) => `Länder nach BIP: ${n} Volkswirtschaften · World Survey`;
export const listDesc_gdp = ({ n, top, second, topValue, secondValue, topYear, tier }) => tierOf(tier, [`${n} Länder nach BIP in laufenden US-$ geordnet (Weltbank). ${nom(top, 'text', true)} ${vb(top, 'führt', 'führen')} mit ${figUsd(topValue)} (${topYear}), dahinter ${vb(second, 'folgt', 'folgen')} ${nom(second)} mit ${figUsd(secondValue)}.`]);
export const listDeck_gdp = 'Alle Volkswirtschaften nach Bruttoinlandsprodukt in laufenden US-Dollar, die größte zuerst';
export const listP1_gdp = ({ n, top, second, topValue, secondValue, topYear, secondYear, ratio }) => `${nom(top, 'a', true)} ${vb(top, 'hat', 'haben')} die größte Volkswirtschaft der ${n} Länder dieser Rangliste: ein BIP von ${figUsd(topValue)} im Jahr ${topYear} (Weltbank, laufende US-$), ${ratio >= 1.995 ? `${figTimes(ratio)} so viel wie` : `${figMore(ratio)} mehr als`} ${nom(second, 'a')} (${figUsd(secondValue)}, ${secondYear}).`;
export const listP2_gdp = ({ trillion, median, bottom, bottomValue, bottomYear, years }) => `${cap(nCountries(trillion))} ${be(trillion, 'hat', 'haben')} ein BIP von mehr als 1${NB}Billion${NB}US-$, der Median liegt bei ${figUsd(median)}. Die kleinste Volkswirtschaft der Liste ${vb(bottom, 'hat', 'haben')} ${nom(bottom, 'a')} mit ${figUsd(bottomValue)} (${bottomYear}). ${String(years).includes('–') ? `Jede Zahl ist die neueste, die die Weltbank veröffentlicht, die Jahre reichen deshalb von ${yearsTo(years)}.` : `Jede Zahl ist die neueste, die die Weltbank veröffentlicht, und alle gelten für ${years}.`}`;
export const listOrder_gdp = 'größte Volkswirtschaft zuerst';
export const listCaption_gdp = ({ licence, minYear }) => `${rankCaption} BIP: Weltbank, laufende US-$, in Millionen, neuester Wert je Land (Jahr neben jeder Zahl), ${licence}. Werte, die älter als ${minYear} sind, werden gezeigt, erhalten aber keinen Rang.`;
export const listDataset_gdp = ({ n, years }) => `Bruttoinlandsprodukt von ${n} Ländern in laufenden US-Dollar, neuester Wert der Weltbank je Land (${years}), vom größten zum kleinsten Wert geordnet.`;
export const listBlurb_gdp = ({ top, bottom, topValue, bottomValue, topYear }) => `${nom(top, 'text', true)} vorn mit ${figUsd(topValue)} (${topYear}); ${nom(bottom)} am Ende mit ${figUsd(bottomValue)}.`;

// gdpPerCapita
export const listName_gdpPerCapita = 'Länder nach BIP pro Kopf';
export const listTitle_gdpPerCapita = () => 'Länder nach BIP pro Kopf: die Rangliste · World Survey';
export const listDesc_gdpPerCapita = ({ n, top, topValue, topYear, median, tier }) => tierOf(tier, [`${n} Länder nach BIP pro Kopf in laufenden US-$ geordnet (Weltbank). ${nom(top, 'text', true)} ${vb(top, 'liegt', 'liegen')} mit ${figUsd(topValue)} (${topYear}) vorn; der Median liegt bei ${figUsd(median)}.`]);
export const listDeck_gdpPerCapita = 'Bruttoinlandsprodukt pro Kopf in laufenden US-Dollar, höchster Wert zuerst';
export const listP1_gdpPerCapita = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${nom(top, 'a', true)} ${vb(top, 'hat', 'haben')} das höchste BIP pro Kopf der ${n} Länder dieser Rangliste, ${figUsd(topValue)} im Jahr ${topYear} (Weltbank, laufende US-$), gefolgt ${vonC(second, 'a')} mit ${figUsd(secondValue)} (${secondYear}).`;
export const listP2_gdpPerCapita = ({ rich, poor, median, bottom, topValue, bottomValue, bottomYear, years }) => `${cap(nCountries(rich))} ${be(rich, 'liegt', 'liegen')} über 50.000${NB}US-$ pro Kopf und ${poor} unter 1.000${NB}US-$; der Median liegt bei ${figUsd(median)}. Am anderen Ende der Liste ${vb(bottom, 'steht', 'stehen')} ${nom(bottom, 'a')} mit ${figUsd(bottomValue)} (${bottomYear}): Der höchste Wert ist ${figTimes(topValue / bottomValue)} so hoch. ${String(years).includes('–') ? `Die Jahre reichen von ${yearsTo(years)}, jeweils das neueste, das die Weltbank für ein Land veröffentlicht.` : `Jede Zahl gilt für ${years}, das neueste Jahr, das die Weltbank veröffentlicht.`}`;
export const listOrder_gdpPerCapita = 'höchstes BIP pro Kopf zuerst';
export const listCaption_gdpPerCapita = ({ licence, minYear }) => `${rankCaption} BIP pro Kopf: Weltbank, laufende US-$, neuester Wert je Land (Jahr neben jeder Zahl), ${licence}. Die Ränge beruhen auf den ungerundeten Werten, zwei Länder können also denselben gerundeten Wert zeigen. Werte, die älter als ${minYear} sind, werden gezeigt, erhalten aber keinen Rang.`;
export const listDataset_gdpPerCapita = ({ n, years }) => `Bruttoinlandsprodukt pro Kopf von ${n} Ländern in laufenden US-Dollar, neuester Wert der Weltbank je Land (${years}), vom höchsten zum niedrigsten Wert geordnet.`;
export const listBlurb_gdpPerCapita = ({ top, bottom, topValue, bottomValue, topYear }) => `${nom(top, 'text', true)} vorn mit ${figUsd(topValue)} (${topYear}); ${nom(bottom)} am Ende mit ${figUsd(bottomValue)}.`;

// density
const dens = (d) => (d >= 100 ? int(d) : fixed(d, 1));
export const listName_density = 'Länder nach Bevölkerungsdichte';
export const listTitle_density = () => 'Länder nach Bevölkerungsdichte: die Rangliste · World Survey';
export const listDesc_density = ({ n, top, bottom, topValue, bottomValue, topYear, median, tier }) => tierOf(tier, [`${n} Länder nach Einwohnern pro km² geordnet. ${nom(top, 'text', true)} ${vb(top, 'ist', 'sind')} mit ${dens(topValue)} am dichtesten besiedelt (Bevölkerung ${topYear}); ${nom(bottom)} ${vb(bottom, 'steht', 'stehen')} mit ${dens(bottomValue)} am Ende. Median: ${dens(median)}.`]);
export const listDeck_density = 'Einwohner pro Quadratkilometer: Bevölkerung laut Weltbank geteilt durch die Gesamtfläche, größte Dichte zuerst';
export const listP1_density = ({ top, second, topValue, secondValue, topYear, source }) => `${nom(top, 'a', true)} ${vb(top, 'ist', 'sind')} das am dichtesten besiedelte Land, mit ${dens(topValue)} Einwohnern pro${NB}km² (Bevölkerung ${topYear}, Weltbank; Fläche, ${source}). ${vb(second, 'Es folgt', 'Es folgen')} ${nom(second, 'a')} mit ${dens(secondValue)}.`;
export const listP2_density = ({ years, dense, thin, median, bottom, bottomValue }) => `Mit denselben Bevölkerungszahlen für ${years} ${be(dense, 'hat', 'haben')} ${nCountries(dense)} mehr als 1.000 Einwohner pro${NB}km² und ${thin} weniger als 10. Der Median liegt bei ${dens(median)} Einwohnern pro${NB}km². Am dünnsten besiedelt ${vb(bottom, 'ist', 'sind')} ${nom(bottom, 'a')} mit ${dens(bottomValue)}.`;
export const listP3_density = ({ missing }) => `${nomList(missing, 'a', true)} ${vbList(missing, 'hat', 'haben')} keine Bevölkerungszahl der Weltbank, deshalb wird ${forThem(missing.length)} keine Dichte angegeben.`;
export const listOrder_density = 'größte Dichte zuerst';
export const listCaption_density = ({ sourceName, licence, wcLicence }) => `${rankCaption} Die Dichte ist die Bevölkerung laut Weltbank (Jahr neben jeder Zahl, ${licence}) geteilt durch die Gesamtfläche laut ${sourceName} (${wcLicence}). Die Ränge beruhen auf den ungerundeten Werten.`;
export const listDataset_density = ({ n, years }) => `Bevölkerungsdichte von ${n} Ländern in Einwohnern pro Quadratkilometer: Bevölkerung laut Weltbank (${years}) geteilt durch die Gesamtfläche aus world-countries.`;
export const listVariable_density = 'Bevölkerungsdichte (Einwohner pro km²)';
export const listBlurb_density = ({ top, bottom, topValue, bottomValue }) => `${nom(top, 'text', true)} vorn mit ${dens(topValue)} Einwohnern pro${NB}km²; ${nom(bottom)} am Ende mit ${dens(bottomValue)}.`;

// lifeExpectancy
export const listName_lifeExpectancy = 'Länder nach Lebenserwartung';
export const listTitle_lifeExpectancy = () => 'Länder nach Lebenserwartung: die Rangliste · World Survey';
export const listDesc_lifeExpectancy = ({ n, years, top, bottom, topValue, bottomValue, median, tier }) => tierOf(tier, [`${n} Länder nach Lebenserwartung bei der Geburt geordnet (Weltbank, ${years}). Am höchsten ist sie ${inC(top)} mit ${fixed(topValue, 1)} Jahren, am niedrigsten ${inC(bottom)} mit ${fixed(bottomValue, 1)}; Median ${fixed(median, 1)}.`,
  `${n} Länder nach Lebenserwartung (Weltbank, ${years}): ${top.name} vorn mit ${fixed(topValue, 1)} Jahren, ${bottom.name} am Ende mit ${fixed(bottomValue, 1)}; Median ${fixed(median, 1)}.`,
]);
export const listDeck_lifeExpectancy = 'Lebenserwartung bei der Geburt in Jahren, höchste zuerst';
export const listP1_lifeExpectancy = ({ tops, bottoms, topValue, bottomValue, topYear, bottomYear }) => `Die Lebenserwartung bei der Geburt ist ${inList(tops, 'a')} am höchsten, mit ${fixed(topValue, 1)}${NB}Jahren im Jahr ${topYear} (Weltbank), und ${inList(bottoms, 'a')} am niedrigsten, mit ${fixed(bottomValue, 1)}${NB}Jahren (${bottomYear}): ein Abstand von ${fixed(topValue - bottomValue, 1)}${NB}Jahren.`;
export const listP2_lifeExpectancy = ({ n, years, eighty, sixty, median }) => `In denselben Zahlen für ${years} erreichen ${eighty} der ${n} Länder mit Daten 80 Jahre oder mehr, ${sixty} ${be(sixty, 'liegt', 'liegen')} unter 60. Der Median liegt bei ${fixed(median, 1)}${NB}Jahren. Die Weltbank-Werte sind hier auf eine Nachkommastelle gerundet, Länder mit demselben Wert teilen sich also einen Rang.`;
export const listP3_lifeExpectancy = ({ missing }) => `${nomList(missing, 'a', true)} ${vbList(missing, 'steht', 'stehen')} am Ende der Liste: Die Weltbank veröffentlicht ${forThem(missing.length)} keinen Wert zur Lebenserwartung.`;
export const listOrder_lifeExpectancy = 'höchste Lebenserwartung zuerst';
export const listCaption_lifeExpectancy = ({ licence }) => `${rankCaption} Lebenserwartung bei der Geburt: Weltbank, neuester Wert je Land (Jahr neben jeder Zahl), ${licence}.`;
export const listDataset_lifeExpectancy = ({ n, years }) => `Lebenserwartung bei der Geburt in Jahren für ${n} Länder, neuester Wert der Weltbank je Land (${years}), vom höchsten zum niedrigsten Wert geordnet.`;
export const listBlurb_lifeExpectancy = ({ top, bottom, topValue, bottomValue, topYear }) => `${nom(top, 'text', true)} vorn mit ${fixed(topValue, 1)} Jahren (${topYear}); ${nom(bottom)} am Ende mit ${fixed(bottomValue, 1)}.`;

// neighbours
export const figCount = (v) => (Number.isInteger(v) ? `${v}` : fixed(v, 1));
export const listName_neighbours = 'Länder nach Zahl der Nachbarländer';
export const listTitle_neighbours = () => 'Länder nach Zahl der Nachbarländer · World Survey';
export const listDesc_neighbours = ({ n, tops, topValue, none, tier }) => tierOf(tier, [`Alle ${n} Länder nach Zahl der Landnachbarn geordnet. ${nomList(tops, 'text', true)} ${vbList(tops, 'grenzt', 'grenzen')} an ${tops.length > 1 ? 'je ' : ''}${topValue} Länder; ${none} haben keinen Landnachbarn. Jeder Nachbar führt zu einem direkten Vergleich.`,
  `Alle ${n} Länder nach Zahl der Landnachbarn: ${and(tops.map((c) => c.name))} vorn mit ${tops.length > 1 ? 'je ' : ''}${topValue}, ${none} ohne. Jeder Nachbar führt zum direkten Vergleich.`,
]);
export const listDeck_neighbours = ({ n }) => `An wie viele der anderen ${n - 1} Länder jedes Land über Land grenzt, die meisten zuerst`;
export const listP1_neighbours = ({ tops, nexts, topValue, nextValue }) => `${nomList(tops, 'a', true)} ${vbList(tops, 'grenzt', 'grenzen')} über Land an ${tops.length > 1 ? 'jeweils ' : ''}${topValue} andere Länder, mehr als jedes andere; ${vbList(nexts, 'es folgt', 'es folgen')} ${nomList(nexts, 'a')} mit ${nextValue}.`;
export const listP2_neighbours = ({ n, none, one, median }) => `${none} der ${n} Länder haben überhaupt keinen Landnachbarn, ${one} ${be(one, 'hat', 'haben')} genau einen. Der Median liegt bei ${figCount(median)}.`;
export const listP3_neighbours = ({ n, others, source }) => `Gezählt sind die Landgrenzen zu den anderen ${n - 1} Ländern laut ${source}; ein Jahr nennt die Quelle dafür nicht.${others.length ? ` Nachbargebiete außerhalb der ${n} (${and(others)}) werden nicht mitgezählt.` : ''}`;
export const listOrder_neighbours = 'die meisten Landnachbarn zuerst';
export const listCaption_neighbours = ({ sourceName, licence }) => `${rankCaption} Landgrenzen: ${sourceName}, ${licence}. Der Name jedes Nachbarn öffnet den Vergleich der beiden Länder.`;
export const listDataset_neighbours = ({ n }) => `Zahl der Landnachbarn von ${n} Ländern, gezählt unter denselben ${n} anhand der Grenzlisten im Datensatz world-countries.`;
export const listVariable_neighbours = 'Zahl der Landnachbarn';
export const listBlurb_neighbours = ({ tops, topValue, none }) => `${nomList(tops, 'text', true)} vorn mit ${tops.length > 1 ? 'je ' : ''}${topValue}; ${none} Länder haben keinen Landnachbarn.`;

// smallest
export const listName_smallest = 'Die kleinsten Länder der Welt';
export const listTitle_smallest = ({ n }) => `Die ${n} kleinsten Länder der Welt · World Survey`;
export const listDesc_smallest = ({ n, top, second, third, topValue, secondValue, thirdValue, tier }) => tierOf(tier, [`Die ${n} kleinsten Länder nach Fläche: ${top.name} (${figArea(topValue)}), ${second.name} (${figArea(secondValue)}), ${third.name} (${figArea(thirdValue)}) und ${n - 3} weitere, mit Bevölkerung.`]);
export const listHead_smallest = ({ n, total }) => `Liste · die ${n} kleinsten von ${total}`;
export const listDeck_smallest = ({ n }) => `Die ${n} Länder mit der geringsten Gesamtfläche, das kleinste zuerst`;
export const listP1_smallest = ({ total, top, second, topValue, secondValue, source }) => `${nom(top, 'a', true)} ${vb(top, 'ist', 'sind')} mit ${figArea(topValue)} das kleinste der ${total} Länder; ${nom(second, 'a')}, auf Platz zwei, ${vb(second, 'ist', 'sind')} mit ${figArea(secondValue)} ${figTimes(secondValue / topValue)} so groß. Die Flächen sind Gesamtflächen laut ${source}; ein Jahr nennt die Quelle dafür nicht.`;
export const listP2_smallest = ({ n, sum, bigger, biggerValue, biggerFromBottom, islands, landlocked, byRegion }) => `Die ${n} kleinsten bedecken zusammen ${figArea(sum)}${bigger ? `, weniger als ${nom(bigger, 'a')} allein (${figArea(biggerValue)}), nach Fläche ${biggerFromBottom === 1 ? 'das kleinste Land' : `die Nummer${NB}${biggerFromBottom} von unten`}` : ''}. ${islands} der ${n} sind Inselstaaten ohne Landgrenze, ${landlocked} ${be(landlocked, 'ist ein Binnenstaat', 'sind Binnenstaaten')}. Nach Region: ${inRegions(byRegion)}.`;
export const listP3_smallest = ({ last, lastValue }) => `Das größte Land dieser Liste, ${nom(last, 'a')}, misst ${figArea(lastValue)}. Die Spalte „Quadrat“ nennt die Seitenlänge eines Quadrats mit derselben Fläche, damit sich die Größen leichter vorstellen lassen.`;
export const listSection_smallest = ({ n }) => `Die ${n} kleinsten`;
export const listOrder_smallest = 'kleinste Fläche zuerst';
export const listCaption_smallest = ({ sourceName, licence, wbLicence }) => `Rang 1 ist das kleinste Land. Fläche: ${sourceName}, ${licence}; die Quelle nennt kein Jahr. Bevölkerung: Weltbank, neuester Wert (Jahr neben jeder Zahl), ${wbLicence}. Quadrat: die Seitenlänge eines Quadrats mit derselben Fläche.`;
export const listDatasetName_smallest = ({ n }) => `Die ${n} kleinsten Länder nach Fläche`;
export const listDataset_smallest = ({ n }) => `Die ${n} Länder mit der kleinsten Gesamtfläche in Quadratkilometern, aus dem Datensatz world-countries, mit Bevölkerung laut Weltbank.`;
export const listBlurb_smallest = ({ top, second, topValue, secondValue }) => `${nom(top, 'text', true)} mit ${figArea(topValue)}, dann ${nom(second)} mit ${figArea(secondValue)}.`;

// landlocked
export const listName_landlocked = 'Binnenstaaten';
export const listTitle_landlocked = ({ n }) => `Binnenstaaten: Liste aller ${n} Länder · World Survey`;
export const listDesc_landlocked = ({ n, largest, largestValue, double, tier }) => tierOf(tier, [
  `Die ${n} Binnenstaaten mit Nachbarn, Fläche und Bevölkerung. Größter: ${largest.name} (${figArea(largestValue)}). ${nomList(double, 'text', true)} ${vbList(double, 'grenzt', 'grenzen')} nur an Binnenstaaten.`,
  `Die ${n} Binnenstaaten mit Nachbarn, Fläche und Bevölkerung. Der größte ${vb(largest, 'ist', 'sind')} ${nom(largest)} mit ${figArea(largestValue)}.`,
]);
export const listDeck_landlocked = 'Alle Binnenstaaten mit den Nachbarn, die sie umgeben';
export const listP1_landlocked = ({ n, total, byRegion, absent }) => `${n} der ${total} Länder sind Binnenstaaten: ${inRegions(byRegion)}${absent.length ? `; ${and(absent.map(inRegion))} gibt es keinen` : ''}.`;
export const listP2_landlocked = ({ largest, smallest, populous, largestValue, smallestValue, populousValue, populousYear }) => `Der größte ${vb(largest, 'ist', 'sind')} ${nom(largest, 'a')} (${figArea(largestValue)}), der kleinste ${nom(smallest, 'a')} (${figArea(smallestValue)}); die meisten Einwohner ${vb(populous, 'hat', 'haben')} ${nom(populous, 'a')}, ${figPeople(populousValue)} im Jahr ${populousYear} (Weltbank).`;
export const listP3_landlocked = ({ double, enclaved }) => `${nomList(double, 'a', true)} ${vbList(double, 'grenzt', 'grenzen')} nur an andere Binnenstaaten; wer von dort ans Meer will, muss also mindestens zwei Grenzen überqueren.${enclaved.length ? ` ${nomList(enclaved, 'a', true)} ${vbList(enclaved, 'ist', 'sind')} ${enclaved.length === 1 ? '' : 'jeweils '}von einem einzigen Land umgeben.` : ''}`;
export const listP4_landlocked = ({ source }) => `Binnenlage, Flächen und Grenzen folgen ${source}; ein Jahr nennt die Quelle dafür nicht.`;
export const listSection_landlocked = ({ n }) => `Die ${n} Binnenstaaten`;
export const listCaption_landlocked = ({ sourceName, licence, wbLicence }) => `Binnenlage, Landgrenzen und Fläche: ${sourceName}, ${licence}; die Quelle nennt kein Jahr. Bevölkerung: Weltbank, neuester Wert (Jahr neben jeder Zahl), ${wbLicence}. Der Name jedes Nachbarn öffnet den Vergleich der beiden Länder.`;
export const listBlurb_landlocked = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; der größte ${vb(largest, 'ist', 'sind')} ${nom(largest)}.`;

// island
export const listName_island = 'Inselstaaten';
export const listTitle_island = ({ n }) => `Inselstaaten: Liste aller ${n} Länder · World Survey`;
export const listDesc_island = ({ n, largest, populous, largestValue, populousValue, tier }) => tierOf(tier, [`Die ${n} Inselstaaten ohne Landgrenze, mit Fläche und Bevölkerung. Der größte ${vb(largest, 'ist', 'sind')} ${nom(largest)} (${figArea(largestValue)}); die meisten Einwohner ${vb(populous, 'hat', 'haben')} ${nom(populous)} (${figPeople(populousValue)}).`]);
export const listDeck_island = 'Alle Inselstaaten, die mit keinem anderen Land eine Landgrenze teilen';
export const listP1_island = ({ n, total, byRegion }) => `${n} der ${total} Länder sind Inselstaaten ohne Landgrenze: ${inRegions(byRegion)}.`;
export const listP2_island = ({ largest, smallest, populous, fewest, largestValue, smallestValue, populousValue, populousYear, fewestValue }) => `Der flächengrößte ${vb(largest, 'ist', 'sind')} ${nom(largest, 'a')} (${figArea(largestValue)}), der kleinste ${nom(smallest, 'a')} (${figArea(smallestValue)}). Die meisten Einwohner ${vb(populous, 'hat', 'haben')} ${nom(populous, 'a')}, ${figPeople(populousValue)} im Jahr ${populousYear} (Weltbank), die wenigsten ${nom(fewest, 'a')}, ${int(fewestValue)}.`;
export const listP3_island = ({ examples, noBorder, source }) => `Ein Land mit irgendeiner Landgrenze bleibt außen vor, wie auch immer seine Geografie aussieht${examples.length ? `: ${nomList(examples, 'a')} ${vbList(examples, 'hat', 'haben')} ${examples.length === 1 ? '' : 'jeweils '}eine` : ''}.${noBorder.length ? ` ${nomList(noBorder, 'a', true)} ${vbList(noBorder, 'hat', 'haben')} ebenfalls keine Landgrenze, ${be(noBorder.length, 'wird in den Daten aber nicht als Inselstaat', 'werden in den Daten aber nicht als Inselstaaten')} geführt.` : ''} Grenzen und Flächen folgen ${source}; ein Jahr nennt die Quelle dafür nicht.`;
export const listSection_island = ({ n }) => `Die ${n} Inselstaaten`;
export const listCaption_island = ({ source, sourceName, licence, wbLicence }) => `Inselstaaten sind hier Länder ohne Landgrenze, abgeleitet aus den Umrissen von Natural Earth und den Grenzlisten von ${source}. Fläche: ${sourceName}, ${licence}; die Quelle nennt kein Jahr. Bevölkerung: Weltbank, neuester Wert (Jahr neben jeder Zahl), ${wbLicence}.`;
export const listSrcOutlines = ({ link, licence }) => `Umrisse zur Unterscheidung von Inseln und Festland: ${link} 1:50m <span>(${licence})</span>.`;
export const listBlurb_island = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; der größte ${vb(largest, 'ist', 'sind')} ${nom(largest)}.`;

// capitals. Eine Hauptstadt, die wie ihr Land heißt, wird einmal gedruckt; sonst folgt das Land in Klammern.
const capOf = (c) => (c.capitalSame ? c.a : `${c.capitalHtml} (${c.a})`);
export const listName_capitals = 'Hauptstädte der Welt';
export const listTitle_capitals = ({ n }) => `Hauptstädte der Welt: Liste aller ${n} · World Survey`;
export const listDesc_capitals = ({ n, north, south, northLat, southLat, tier }) => tierOf(tier, [`Die Hauptstadt jedes der ${n} Länder, mit Koordinaten. Nördlichste: ${north.capital} (${figLat(northLat)}); südlichste: ${south.capital} (${figLat(southLat)}). Sortierbar nach Name oder Breitengrad.`]);
export const listHead_capitals = ({ n }) => `Liste · ${n} Hauptstädte`;
export const listDeck_capitals = 'Jedes Land mit seiner Hauptstadt und ihrer Lage nach Breiten- und Längengrad';
export const listP1_capitals = ({ n, north, south, northLat, southLat, southern }) => `Die nördlichste der ${n} Hauptstädte ist ${capOf(north)} auf ${figLat(northLat)}, die südlichste ${capOf(south)} auf ${figLat(southLat)}. ${southern} Hauptstädte liegen südlich des Äquators.`;
export const listP2_capitals = ({ closeA, closeB, closeKm, lonely, lonelyNear, lonelyKm }) => `Am nächsten beieinander liegen ${capOf(closeA)} und ${capOf(closeB)}, ${figKm1(closeKm)} Luftlinie voneinander entfernt. Am abgelegensten ist ${capOf(lonely)}: Die nächste andere Hauptstadt, ${lonelyNear.capitalHtml}, ist ${figKm1(lonelyKm)} entfernt.`;
export const listP3_capitals = ({ source, wikidata }) => `Jedes Land ist mit einer Hauptstadt aufgeführt, so wie ${source} sie nennt; die Koordinaten stammen von Natural Earth${wikidata.length ? ` (für ${and(wikidata)} von Wikidata)` : ''}, und die Entfernungen sind daraus berechnete Großkreisentfernungen.`;
export const listSection_capitals = ({ n }) => `Alle ${n} Hauptstädte`;
export const listOrder_capitals = `nach Land, ${AZ}`;
export const listCaption_capitals = ({ sourceName, licence, wikidata }) => `Namen der Hauptstädte: ${sourceName}, ${licence}. Koordinaten: Natural Earth 1:10m populated places, gemeinfrei${wikidata.length ? `; für ${and(wikidata)} Wikidata (CC0 1.0)` : ''}.`;
export const listSrcPositions = ({ link, wikidata }) => `Lage der Hauptstädte: ${link} 1:10m populated places <span>(gemeinfrei)</span>${wikidata.length ? `; für ${and(wikidata)} Wikidata <span>(CC0 1.0)</span>` : ''}.`;
export const listBlurb_capitals = ({ north, south, northLat, southLat }) => `Von ${north.capital} auf ${figLat(northLat)} bis ${south.capital} auf ${figLat(southLat)}, mit Koordinaten.`;

// flags
export const listName_flags = 'Flaggen der Welt';
export const listTitle_flags = ({ n }) => `Flaggen der Welt: alle ${n} Länderflaggen · World Survey`;
export const listDesc_flags = ({ n, byRegion, tier }) => tierOf(tier, [`Die Flaggen aller ${n} Länder auf einer Seite, nach Region geordnet: ${regionCounts(byRegion)}. Jede Flagge führt zu ihrem Land.`]);
export const listHead_flags = ({ n }) => `Liste · ${n} Flaggen`;
export const listHeadRight_flags = ({ regions }) => `${regions} Regionen`;
export const listDeck_flags = 'Die Flagge jedes Landes, nach Region, jeweils mit Link zur Länderseite';
export const listP1_flags = ({ n, byRegion }) => `Die Flaggen aller ${n} Länder, nach Region geordnet: ${inRegions(byRegion)}. Jede Flagge öffnet die Seite ihres Landes, mit Karte, Hauptstadt und den wichtigsten Zahlen.`;
export const listP2_flags = ({ sourceName }) => `Jede Flagge ist hier im selben 4:3-Rahmen gezeichnet, nach ${sourceName}; die offiziellen Seitenverhältnisse sind also nicht zu sehen.`;
export const listSection_flags = ({ place }) => `Flaggen ${ofRegion(place)}`;
export const listFig_flags = ({ n }) => `${n} Flaggen`;
export const listBlurb_flags = ({ byRegion }) => `Alle Flaggen nach Region: ${regionCounts(byRegion)}.`;

// ---------- /lists/ ----------

export const listsIndexTitle = 'Länder-Ranglisten, Hauptstädte und Flaggen · World Survey';
export const listsIndexDesc = ({ n, total, tier }) => tierOf(tier, [`${n} Listen zu allen ${total} Ländern: Bevölkerung, Fläche, Wirtschaft, Gesundheit, Land, Energie, Regierungsführung, Hauptstädte und Flaggen, jede Zahl mit Jahr und Quelle.`,
  `${n} Listen zu allen ${total} Ländern: Bevölkerung, Fläche, Wirtschaft, Gesundheit, Land, Energie, Regierungsführung, Hauptstädte und Flaggen.`,
]);
export const listsIndexH1 = 'Länderlisten';
export const listsIndexHead = ({ n }) => `Listenübersicht · ${n} Blätter`;
export const nCountriesLabel = ({ n }) => `${n} Länder`;
export const listsIndexDeck = ({ total }) => `Ranglisten und Nachschlagelisten zu den ${total} Ländern, aus denselben Zahlen wie die Länderseiten`;
export const listsIndexMore = 'Die höchsten Punkte und die Angaben zum Links- oder Rechtsverkehr stammen aus Wikidata, die Werte zur Regierungsführung aus den Worldwide Governance Indicators der Weltbank.';
export const listsIndexLead = ({ n, total, source }) => `Diese ${n} Listen ordnen oder gruppieren alle ${total} Länder dieses Atlas: die 193 Mitgliedstaaten der Vereinten Nationen sowie die Vatikanstadt und Palästina. Die Zahlen stammen von der Weltbank und aus ${source}; jede trägt ihr Jahr, wo die Quelle eines nennt, und ein Land ohne Wert wird mit „keine Daten“ geführt, nie mit null. ${esc(listsIndexMore)}`;
export const listsIndexSecond = ({ href }) => `Jede Liste verlinkt jedes Land mit seiner eigenen Seite, und die Tabellen lassen sich sortieren und nach Region filtern. Zwei Länder nebeneinander zeigen die <a href="${href}">Vergleiche von Nachbarn</a>.`;
export const listsIndexSection = 'Alle Listen';
export const listsIndexItemList = 'Länderlisten';
export const listsIndexComputed = 'Ränge, Mediane, Dichten und Entfernungen berechnet World Survey aus diesen Quellen.';
export const listsIndexSourceWgi = ({ link, licence }) => `Werte zur Regierungsführung: ${link}, neuester Wert je Land ${licence}.`;
export const listsIndexSourceWikidata = ({ link, licence }) => `Höchste Punkte und Links- oder Rechtsverkehr: ${link} ${licence}.`;
export const listsIndexSourceFacts = ({ link, licence, date }) => `Zahlen der Listen unter Bevölkerung, Wirtschaft, Land und Energie sowie Vernetzung: ${link}, neuester Wert je Land ${licence}; was vorher nicht auf den Länderseiten stand, wurde am ${F.date(date)} abgerufen.`;

// ---------- Listen aus den Fakten: eine Rangliste je Fakt mit Rang ----------

// „bei der Weltbank“, sonst „bei Wikidata“.
const atSource = (source) => (source === 'Weltbank' ? 'bei der Weltbank' : `bei ${source}`);
// Eine Zahl mit Einheit hinter „mit“ oder „bei“: Die Einheiten, die sich im Dativ Plural beugen, bekommen ihr -n
// („mit 84,6 Jahren“, „bei 7,2 Todesfällen je 1.000 Einwohner“, „mit 6,03 Kindern je Frau“).
const datFig = (fig) => String(fig).replace(/Jahre(?![a-zäöüß])/, 'Jahren').replace(/Todesfälle(?![a-zäöüß])/, 'Todesfällen').replace(/Kinder(?![a-zäöüß])/, 'Kindern');
export const rankingTitle = ({ list, tier }) => tierOf(tier, [`${list} · World Survey`, list]);
export const cellWithData = 'Länder mit Daten';
export const rankingTied = ({ k }) => `${int(k)} Länder`;
export function rankingLead({ most, tops, n, fig, when, source }) {
  const k = tops.length, tail = `${when ? ` im Jahr ${when}` : ''} (${source})`;
  if (k === 1) return `${nom(tops[0], 'a', true)} ${vb(tops[0], 'hat', 'haben')} ${most} der ${n} Länder mit Daten: ${fig}${tail}.`;
  if (k <= 4) return `${nomList(tops, 'a', true)} haben ${most} der ${n} Länder mit Daten: ${fig}${tail}.`;
  return `${int(k)} der ${n} Länder mit Daten haben ${most}: ${fig}${tail}.`;
}
export const rankingFollows = ({ second, fig, when }) => `${vb(second, 'Es folgt', 'Es folgen')} ${nom(second, 'a')} mit ${datFig(fig)}${when ? ` (${when})` : ''}.`;
export function rankingBottom({ bottoms, fig, when }) {
  const k = bottoms.length;
  if (k === 1) return `Am anderen Ende der Liste ${vb(bottoms[0], 'steht', 'stehen')} ${nom(bottoms[0], 'a')} mit ${datFig(fig)}${when ? ` (${when})` : ''}.`;
  if (k <= 4) return `Am anderen Ende der Liste stehen ${nomList(bottoms, 'a')} mit jeweils ${datFig(fig)}.`;
  return `Am anderen Ende der Liste stehen ${nCountries(k)} mit ${datFig(fig)}.`;
}
export const rankingMedian = ({ fig, split }) => (split ? `Der Median liegt bei ${datFig(fig)}: Die Hälfte der Länder liegt darüber, die andere Hälfte darunter.` : `Der Median liegt bei ${datFig(fig)}.`);
export const rankingYears = ({ lo, hi, source }) => (lo == null ? '' : lo === hi ? `Jede Zahl gilt für ${lo}.` : `Jede Zahl ist die neueste, die es ${atSource(source)} für das Land gibt, die Jahre reichen deshalb von ${lo} bis ${hi}.`);
export const rankingUndated = ({ date }) => `Die Zahlen sind so wiedergegeben, wie sie am ${F.date(date)} in Wikidata standen; ein Jahr nennt die Quelle dafür nicht.`;
export const rankingRoundedRanks = 'Die Ränge beruhen auf den ungerundeten Werten, zwei Länder können also denselben gerundeten Wert mit unterschiedlichem Rang zeigen.';
export const rankingStale = ({ items, minYear }) => (items.length <= 8 ? listStale({ items, minYear }) : `${nCountries(items.length)} haben Werte, die älter als ${minYear} sind; sie stehen unter der Rangliste, aber ohne Rang.`);
export const rankingMissing = ({ countries, source }) => (countries.length <= 8
  ? `Für ${accList(countries, 'a')} gibt es ${atSource(source)} keinen Wert; ${be(countries.length, 'das Land steht', 'diese Länder stehen')} ohne Rang am Ende der Liste.`
  : `Für ${nCountries(countries.length)} gibt es ${atSource(source)} keinen Wert; sie stehen ohne Rang am Ende der Liste.`);
export const rankingMissingPeak = ({ k }) => `${cap(nCountries(k))} ${be(k, 'steht', 'stehen')} ohne Rang am Ende der Liste: Wikidata hat ${be(k, 'für dieses Land', 'für sie')} keinen höchsten Punkt oder führt dafür zwei verschiedene Höhen.`;
// Die Reihenfolge steht am Ende der Zeile unter dem h1 („höchste zuerst“); der Builder schneidet sie am letzten Komma ab.
export const rankingSectionSub = ({ deck, order }) => order || deck;
export const rankingTableCaption = ({ row, source, licence, dated }) => `${rankCaption} ${row}: ${source}${dated ? ', neuester Wert je Land (Jahr neben jeder Zahl)' : ', Stand des Abrufs; ohne Jahresangabe'}, ${licence}.`;
export const rankingPeakSource = ({ name }) => `${name} (Aussagen P610 und P2044)`;
export const rankingStaleCaption = ({ minYear }) => `Werte, die älter als ${minYear} sind, werden gezeigt, erhalten aber keinen Rang.`;
export function rankingDesc({ by, n, source, years, top, k, topFig, bottom, bottomFig, medFig, tier }) {
  const head = `${n} Länder, geordnet nach ${by} (${source}${years ? `, ${years}` : ''}).`;
  const first = k === 1 ? `${nom(top, 'text', true)} ${vb(top, 'liegt', 'liegen')} mit ${datFig(topFig)} vorn` : `${int(k)} Länder teilen sich den höchsten Wert, ${topFig}`;
  return tierOf(tier, [
    `${head} ${first}, ${nom(bottom)} mit ${datFig(bottomFig)} am Ende; der Median liegt bei ${datFig(medFig)}.`,
    `${head} ${first}; der Median liegt bei ${datFig(medFig)}.`,
    `${head} ${first}.`,
    `${head} Jede Zahl mit Jahr und Quelle.`,
  ]);
}
// Deutsche Substantive bleiben groß: Der Anfang der Zeile unter dem h1 wird nicht kleingeschrieben.
export const rankingDatasetDesc = ({ list, deck, lead, n, source, years }) => `${list} (${n} Länder): ${lead || deck}, ${years ? `neuester Wert je Land laut ${source} (${years})` : `aus ${source}`}, vom höchsten zum niedrigsten Wert geordnet.`;
export const rankingBlurb = ({ top, k, topFig, bottom, bottomFig }) => (k === 1 ? `${nom(top, 'text', true)} vorn mit ${datFig(topFig)}; ${nom(bottom)} am Ende mit ${datFig(bottomFig)}.` : `${int(k)} Länder teilen sich Platz${NB}1 mit ${datFig(topFig)}; ${nom(bottom)} am Ende mit ${datFig(bottomFig)}.`);
export const rankingComputed = 'Ränge und den Median berechnet World Survey aus diesen Zahlen.';
export const rankingSourceWb = ({ link, sourceLink, licence }) => `${link}: ${sourceLink}, neuester Wert je Land ${licence}.`;
export const rankingGovernanceNote = 'Der Wert reicht von 0 bis 100, und ein höherer Wert steht für bessere Regierungsführung. Er ist eine Schätzung mit Fehlermarge, kleine Unterschiede zwischen Ländern sagen deshalb wenig aus.';
export const rankingPeakWhat = 'Höchster Punkt und Höhe (Aussagen P610 und P2044)';
export const rankingPeakLead = ({ tops, n, peak, fig }) => (tops.length === 1
  ? `${nom(tops[0], 'a', true)} ${vb(tops[0], 'hat', 'haben')} den höchsten Punkt der ${n} Länder mit Daten: ${peak}, ${fig} (Wikidata).`
  : `${nomList(tops, 'a', true)} teilen sich den höchsten Punkt der ${n} Länder mit Daten: ${peak}, ${fig} (Wikidata).`);
export const rankingPeakBottom = ({ bottom, peak, fig }) => `Am anderen Ende der Liste ${vb(bottom, 'steht', 'stehen')} ${nom(bottom, 'a')}: Der höchste Punkt dort, ${peak}, erreicht ${fig}.`;
export const rankingPeakCounts = ({ over4000, under500 }) => `${cap(nCountries(over4000))} ${be(over4000, 'hat', 'haben')} einen Punkt über 4.000${NB}m, ${under500} ${be(under500, 'hat', 'haben')} nichts Höheres als 500${NB}m.`;
export const datasetWikidataPublisher = 'Mitwirkende von Wikidata';
export const datasetPeakTitle = 'Wikidata: höchster Punkt (P610) und Höhe über dem Meeresspiegel (P2044)';

// ---------- Die Liste der Länder mit Linksverkehr ----------

export const leftTitle = ({ n }) => `Länder mit Linksverkehr: Liste aller ${n} · World Survey`;
export const leftDesc = ({ n, total, byRegion, top, tier }) => tierOf(tier, [
  `Die ${n} der ${total} Länder, in denen links gefahren wird, nach Region: ${regionCounts(byRegion)}. Das bevölkerungsreichste ${vb(top, 'ist', 'sind')} ${nom(top)}.`,
  `Die ${n} der ${total} Länder, in denen links gefahren wird: ${regionCounts(byRegion)}.`,
  `Die ${n} der ${total} Länder, in denen links gefahren wird, mit Hauptstadt, Bevölkerung und Region.`,
]);
export const leftDeck = 'Alle Länder, in denen der Verkehr auf der linken Straßenseite fährt';
export const leftCellLeft = 'Linksverkehr';
export const leftCellRight = 'Rechtsverkehr';
export const cellRegions = 'Regionen';
export const leftLead = ({ n, total, byRegion }) => `In ${n} der ${total} Länder gilt Linksverkehr: ${inRegions(byRegion)}. In den übrigen ${total - n} wird rechts gefahren.`;
export const leftSecond = ({ top, population, year, largest, area }) => `Das bevölkerungsreichste von ihnen ${vb(top, 'ist', 'sind')} ${nom(top, 'a')} mit ${figPeople(population)} Einwohnern im Jahr ${year} (Weltbank); das flächengrößte ${vb(largest, 'ist', 'sind')} ${nom(largest, 'a')} mit ${figArea(area)}.`;
export const leftThird = ({ islands, n }) => `${islands} der ${n} sind Inselstaaten ohne Landgrenze.`;
export const leftSource = ({ date }) => `Die Angabe ist so wiedergegeben, wie sie am ${F.date(date)} in Wikidata stand; ein Jahr nennt die Quelle dafür nicht.`;
export const leftSection = ({ n }) => `Die ${n} Länder mit Linksverkehr`;
export const leftCaption = ({ wc, wb }) => `Links- oder Rechtsverkehr: Wikidata (Aussage P1622), CC0 1.0, Stand des Abrufs; ohne Jahresangabe. Hauptstadt und Fläche: ${wc}. Bevölkerung: Weltbank, neuester Wert (Jahr neben jeder Zahl), ${wb}.`;
export const leftWhat = 'Links- oder Rechtsverkehr (Aussage P1622)';
export const leftWcWhat = 'Hauptstädte und Fläche';
export const leftBlurb = ({ byRegion, total, n }) => `${cap(inRegions(byRegion))}; in den übrigen ${total - n} Ländern wird rechts gefahren.`;
export const leftComputed = 'Die Zählungen berechnet World Survey aus diesen Aussagen.';

// ---------- Übersichten: was die Seiten zu Sprachen, Währungen und Organisationen teilen ----------

export const colGdp = 'BIP';
export const hubRelatedLists = 'Verwandte Listen';
export const hubFind = 'Länder auf dem Globus finden';
export const hubRetrievedTwo = ({ membership, rest }) => `Mitgliedschaft abgerufen am ${F.date(membership)}; die übrigen Zahlen abgerufen am ${F.date(rest)}.`;
export const hubComputed = 'Zählungen und Summen berechnet World Survey aus diesen Zahlen.';
export const hubSourcePopulation = ({ link, licence }) => `Bevölkerung: ${link}, neuester Wert je Land ${licence}.`;
export const hubSourceGdpPopulation = ({ link, licence }) => `BIP in laufenden US-$ und Bevölkerung: ${link}, neuester Wert je Land ${licence}.`;
export const hubOrgWcWhat = 'Ländernamen, Hauptstädte, Regionen und Fläche';
export const hubMore_languages = 'Weitere Sprachen';
export const hubMore_currencies = 'Weitere Währungen';
export const hubMore_organisations = 'Weitere Organisationen';
export const moreLabel = 'Mehr';
export const firstNames = ({ names, limit }) => (names.length <= limit + 1 ? and(names) : `${names.slice(0, limit).join(', ')} und ${names.length - limit} weitere`);
export const inRegionsText = ({ byRegion }) => inRegions(byRegion);
export const hubTogether = ({ k, population, years, area }) => `Zusammen haben die ${k} Länder nach den neuesten Zahlen der Weltbank (${yearsTo(years)}) ${figPeople(population)} Einwohner und eine Fläche von ${figArea(area)}.`;
export const hubBiggest = ({ top, population, year, largest, area }) => (top.iso3 && top.iso3 === largest.iso3
  ? `Das bevölkerungsreichste und zugleich flächengrößte ${vb(top, 'ist', 'sind')} ${nom(top, 'a')}, mit ${figPeople(population)} Einwohnern im Jahr ${year} (Weltbank) und ${figArea(area)}.`
  : `Das bevölkerungsreichste ${vb(top, 'ist', 'sind')} ${nom(top, 'a')} mit ${figPeople(population)} Einwohnern im Jahr ${year} (Weltbank); das flächengrößte ${vb(largest, 'ist', 'sind')} ${nom(largest, 'a')} mit ${figArea(area)}.`);

// ---------- Sprachen ----------

export const languagesTitle = 'Amtssprachen der Welt nach Land · World Survey';
export const languagesH1 = 'Sprachen';
export const languagesDeck = ({ total }) => `Die Amtssprachen der ${total} Länder, jede mit den Ländern, die sie führen`;
export const languagesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} Amtssprachen der ${total} Länder, aus world-countries: ${top.map(({ name, k }, i) => `${name} in ${k}${i ? '' : ' Ländern'}`).join(', ')}. Je eine Seite mit den zugehörigen Ländern.`]);
export const languagesHead = ({ n }) => `Sprachenübersicht · ${n} Blätter`;
export const languagesLead = ({ n, total, href, top, topK, single, source }) => `${source} führt für die ${total} Länder dieses Atlas ${n} Amtssprachen. <a href="${href}">${esc(top)}</a> wird von den meisten Ländern genannt, nämlich von ${topK}; ${single} Sprachen nennt jeweils nur ein Land.`;
export const languagesSecond = 'Jede Sprache öffnet eine Seite mit den Ländern, die sie führen, ihren Hauptstädten, ihrer Bevölkerung und Fläche. Die Liste nennt nur Amtssprachen und sagt nichts darüber, wie viele Menschen eine Sprache sprechen.';
export const languagesSection = 'Alle Sprachen';
export const mostCountriesFirst = 'nach Länderzahl';
export const hubCountries = ({ k }) => nCountries(k);
export const languageTitle = ({ name, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${name}: Amtssprache ${ofC(c)} · World Survey` : `${name}: Amtssprache in ${k} Ländern · World Survey`,
  `${name}: eine Amtssprache · World Survey`,
  `${name} (Sprache) · World Survey`,
]);
export function languageDesc({ name, k, total, c, first, population, year, tier }) {
  if (k !== 1) {
    return tierOf(tier, [
      `${name} ist laut world-countries Amtssprache in ${k} der ${total} Länder: ${first}. Mit Hauptstadt, Bevölkerung und Fläche jedes Landes.`,
      `${name} ist laut world-countries Amtssprache in ${k} der ${total} Länder, mit Hauptstadt, Bevölkerung und Fläche jedes Landes.`,
    ]);
  }
  const facts = [];
  if (c.capital) facts.push(`Hauptstadt ${c.capital}`);
  if (population) facts.push(`Bevölkerung ${figPeople(population)} (${year})`);
  return tierOf(tier, [
    `${name} ist laut world-countries eine Amtssprache ${ofC(c)}.${facts.length ? ` ${facts.join(', ')}, dazu` : ' Dazu'} die weiteren Sprachen des Landes.`,
    `${name} ist laut world-countries eine Amtssprache ${ofC(c)}, mit Hauptstadt, Bevölkerung und den weiteren Sprachen des Landes.`,
    `${name} ist laut world-countries eine Amtssprache ${ofC(c)}.`,
  ]);
}
export const languageHead = ({ k }) => `Sprache · ${nCountries(k)}`;
export const languageDeck = ({ k, c }) => (k === 1 ? `Eine Amtssprache ${ofC(c)}` : `Eine Amtssprache in ${k} Ländern`);
export const cellCountries = 'Länder';
export const languageLead = ({ name, k, total, byRegion, c, place, source }) => (k === 1
  ? `${source} führt ${esc(name)} als Amtssprache für eines der ${total} Länder dieses Atlas: ${nom(c, 'a')} ${esc(inWhere(place))}.`
  : `${source} führt ${esc(name)} als Amtssprache für ${k} der ${total} Länder dieses Atlas${spread(byRegion)}.`);
export const languageOne = ({ c, population, year, area, name }) => `${nom(c, 'a', true)} ${vb(c, 'hat', 'haben')} ${figPeople(population)} Einwohner (${year}, Weltbank) und eine Fläche von ${figArea(area)}. Das ist die Bevölkerung des Landes, nicht die Zahl der Menschen, die ${esc(name)} sprechen.`;
export const languageOneNoPop = ({ c, area }) => `${nom(c, 'a', true)} ${vb(c, 'hat', 'haben')} eine Fläche von ${figArea(area)}. Eine Bevölkerungszahl veröffentlicht die Weltbank für das Land nicht.`;
export const languageNotSpeakers = ({ name }) => `Das sind die Bevölkerungszahlen der Länder, nicht die Zahl der Menschen, die ${esc(name)} sprechen.`;
export const languageOthers = ({ k, links }) => `Das Land führt ${k === 1 ? 'eine weitere Amtssprache' : `${k} weitere Amtssprachen`}: ${and(links)}.`;
export const languageLimit = 'Die Liste folgt world-countries, das nur Amtssprachen nennt und nichts darüber sagt, wie viele Menschen eine Sprache sprechen.';
export const languageSection = ({ name, k }) => (k === 1 ? `Das Land mit ${name} als Amtssprache` : `Die ${k} Länder mit ${name} als Amtssprache`);
export const languageOtherCol = 'Weitere Amtssprachen';
export const languageCaption = ({ wc, wb }) => `Amtssprachen, Hauptstadt und Fläche: ${wc}; die Quelle nennt kein Jahr. Bevölkerung: Weltbank, neuester Wert (Jahr neben jeder Zahl), ${wb}.`;
export const languageAlongside = ({ name }) => `Neben ${name} geführt`;
export const languageMoreOf = ({ place }) => `Weitere Sprachen ${ofRegion(place)}`;
export const languageWcWhat = 'Amtssprachen, Ländernamen, Hauptstädte, Regionen und Fläche';

// ---------- Währungen ----------
// Eine Währung ist { name, en, code, symbol }. Ihr Genus kennt der Satz nicht, deshalb „die Währung Euro“.

export const currenciesTitle = 'Währungen der Welt nach Land · World Survey';
export const currenciesH1 = 'Währungen';
export const currenciesDeck = ({ total }) => `Die Währungen der ${total} Länder, jede mit den Ländern, die sie führen`;
export const currenciesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} Währungen der ${total} Länder, aus world-countries: ${top.slice(0, 2).map(({ currency, k }, i) => `${currency.name} in ${k}${i ? '' : ' Ländern'}`).join(', ')}. Je eine Seite mit den zugehörigen Ländern.`]);
export const currenciesHead = ({ n }) => `Währungsübersicht · ${n} Blätter`;
export const currenciesLead = ({ n, total, href, top, topK, single, source }) => `${source} führt für die ${total} Länder dieses Atlas ${n} Währungen. Die Währung <a href="${href}">${esc(top.name)}</a> wird von den meisten Ländern genannt, nämlich von ${topK}; ${single} Währungen nennt jeweils nur ein Land.`;
export const currenciesSecond = 'Jede Währung öffnet eine Seite mit den Ländern, die sie führen, ihren Hauptstädten, ihrem BIP und ihrer Bevölkerung. Manche Länder führen mehr als eine Währung, und der Datensatz kann einem Währungswechsel hinterherhinken.';
export const currenciesSection = 'Alle Währungen';
export const currencyLabel = ({ currency }) => `${currency.name} (${currency.code})`;
export const currencyTitle = ({ currency, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${currency.name} (${currency.code}): Währung ${ofC(c)} · World Survey` : `${currency.name} (${currency.code}): Währung in ${k} Ländern · World Survey`,
  `${currency.name} (${currency.code}): Länder mit dieser Währung · World Survey`,
  `${currency.name} (${currency.code}) · World Survey`,
  `${currency.name} · World Survey`,
]);
export const currencyDesc = ({ currency, k, total, c, first, tier }) => tierOf(tier, k === 1
  ? [
      `${currency.name} (${currency.code}) ist laut world-countries eine Währung ${ofC(c)}.${c.capital ? ` Hauptstadt ${c.capital}, dazu` : ' Dazu'} BIP, Bevölkerung und die weiteren Währungen des Landes.`,
      `${currency.name} (${currency.code}) ist laut world-countries eine Währung ${ofC(c)}, mit BIP und Bevölkerung.`,
    ]
  : [
      `${currency.name} (${currency.code}) ist laut world-countries eine Währung in ${k} der ${total} Länder: ${first}. Mit BIP und Bevölkerung jedes Landes.`,
      `${currency.name} (${currency.code}) ist laut world-countries eine Währung in ${k} der ${total} Länder, mit BIP und Bevölkerung jedes Landes.`,
    ]);
export const currencyHead = ({ k }) => `Währung · ${nCountries(k)}`;
export const currencyDeck = ({ currency, k, c }) => `${currency.code}${currency.symbol ? ` · ${currency.symbol}` : ''} · ${k === 1 ? `eine Währung ${ofC(c)}` : `eine Währung in ${k} Ländern`}`;
export const cellIsoCode = 'ISO-Code';
export const cellLargestEconomy = 'Größtes BIP';
export const cellSmallestEconomy = 'Kleinstes BIP';
export const currencyLead = ({ currency, k, total, byRegion, c, place, source }) => (k === 1
  ? `${source} führt die Währung ${esc(currency.name)} (${esc(currency.code)}) für eines der ${total} Länder dieses Atlas: ${nom(c, 'a')} ${esc(inWhere(place))}.`
  : `${source} führt die Währung ${esc(currency.name)} (${esc(currency.code)}) für ${k} der ${total} Länder dieses Atlas${spread(byRegion)}.`);
export const currencyEconomy = ({ top, gdp, year, populous, population, populationYear }) => (top.iso3 && top.iso3 === populous.iso3
  ? `Die größte Volkswirtschaft und die meisten Einwohner unter ihnen ${vb(top, 'hat', 'haben')} ${nom(top, 'a')}: ein BIP von ${figUsd(gdp)} im Jahr ${year} (Weltbank, laufende US-$) und ${figPeople(population)} Einwohner im Jahr ${populationYear}.`
  : `Die größte Volkswirtschaft unter ihnen ${vb(top, 'hat', 'haben')} ${nom(top, 'a')}, mit einem BIP von ${figUsd(gdp)} im Jahr ${year} (Weltbank, laufende US-$); das bevölkerungsreichste Land ${vb(populous, 'ist', 'sind')} ${nom(populous, 'a')} mit ${figPeople(population)} Einwohnern im Jahr ${populationYear}.`);
export const currencyOne = ({ c, gdp, year, population, populationYear }) => `${nom(c, 'a', true)} ${vb(c, 'hatte', 'hatten')} ${year} ein BIP von ${figUsd(gdp)} (Weltbank, laufende US-$) und ${populationYear} ${figPeople(population)} Einwohner.`;
export const currencyOneNoGdp = ({ c, population, populationYear }) => (population
  ? `${nom(c, 'a', true)} ${vb(c, 'hatte', 'hatten')} ${populationYear} ${figPeople(population)} Einwohner (Weltbank). Einen BIP-Wert veröffentlicht die Weltbank für das Land nicht.`
  : `Für ${acc(c, 'a')} veröffentlicht die Weltbank weder einen BIP-Wert noch eine Bevölkerungszahl.`);
export const currencyOthers = ({ k, links }) => `Das Land führt ${k === 1 ? 'eine weitere Währung' : `${k} weitere Währungen`}: ${and(links)}.`;
export const currencyLimit = 'Die Liste folgt world-countries 5.1.0. Manche Länder führen mehr als eine Währung, und der Datensatz kann einem Währungswechsel hinterherhinken.';
export const currencySection = ({ currency, k }) => (k === 1 ? `Das Land mit der Währung ${currency.name}` : `Die ${k} Länder mit der Währung ${currency.name}`);
export const currencyOtherCol = 'Weitere geführte Währungen';
export const currencyCaption = ({ wc, wb }) => `Währungen und Hauptstädte: ${wc}; die Quelle nennt kein Jahr. BIP in laufenden US-$ und Bevölkerung: Weltbank, neuester Wert (Jahr neben jeder Zahl), ${wb}.`;
export const currencyAlongside = ({ currency }) => `Neben der Währung ${currency.name} geführt`;
export const currencyMoreOf = ({ place }) => `Weitere Währungen ${ofRegion(place)}`;
export const currencyWcWhat = 'Währungen mit Codes und Symbolen, Ländernamen, Hauptstädte und Regionen';

// ---------- Internationale Organisationen ----------
// orgName_: wie in Links und Überschriften gedruckt. orgFull_: der förmliche Name, wo der kurze eine Abkürzung
// ist. orgAlso_: wen die Organisation sonst noch zählt, der nicht zu den 195 Ländern gehört.

export const orgName_un = 'Vereinte Nationen';
export const orgAlso_un = 'Die beiden anderen Länder dieses Atlas, die Vatikanstadt und Palästina, sind bei den Vereinten Nationen Beobachterstaaten, keine Mitglieder.';
export const orgName_eu = 'Europäische Union';
export const orgName_nato = 'NATO';
export const orgFull_nato = 'Nordatlantikpakt-Organisation';
export const orgName_au = 'Afrikanische Union';
export const orgAlso_au = 'Die Afrikanische Union zählt 55 Mitgliedstaaten. Der 55., die Demokratische Arabische Republik Sahara, gehört nicht zu den 195 Ländern dieses Atlas.';
export const orgName_oecd = 'OECD';
export const orgFull_oecd = 'Organisation für wirtschaftliche Zusammenarbeit und Entwicklung';
export const orgName_g20 = 'G20';
export const orgFull_g20 = 'Gruppe der Zwanzig';
export const orgAlso_g20 = 'Auch die Europäische Union und die Afrikanische Union sind Mitglieder der G20. Sie sind keine Länder und stehen deshalb nicht in dieser Liste.';
export const orgName_g7 = 'G7';
export const orgFull_g7 = 'Gruppe der Sieben';
export const orgName_arabLeague = 'Arabische Liga';
export const orgFull_arabLeague = 'Liga der Arabischen Staaten';
export const orgName_efta = 'EFTA';
export const orgFull_efta = 'Europäische Freihandelsassoziation';
export const orgName_osce = 'OSZE';
export const orgFull_osce = 'Organisation für Sicherheit und Zusammenarbeit in Europa';
export const orgAlso_osce = 'Die OSZE nennt ihre Mitglieder Teilnehmerstaaten. Der Heilige Stuhl ist einer von ihnen und erscheint hier als Vatikanstadt.';
export const orgName_nordicCouncil = 'Nordischer Rat';
export const orgAlso_nordicCouncil = 'Auch die Färöer, Grönland und Åland entsenden Mitglieder in den Nordischen Rat, innerhalb der Delegationen Dänemarks und Finnlands.';
export const orgName_ecowas = 'ECOWAS';
export const orgFull_ecowas = 'Westafrikanische Wirtschaftsgemeinschaft';
export const orgName_apec = 'APEC';
export const orgFull_apec = 'Asiatisch-Pazifische Wirtschaftsgemeinschaft';
export const orgAlso_apec = 'Die APEC hat 21 Mitglieder, die sie Volkswirtschaften nennt. Hongkong und Chinesisch-Taipeh sind die beiden, die nicht zu den 195 Ländern dieses Atlas gehören.';
export const orgName_caricom = 'CARICOM';
export const orgFull_caricom = 'Karibische Gemeinschaft';
export const orgAlso_caricom = 'Die CARICOM hat 15 Vollmitglieder. Das 15., Montserrat, ist ein britisches Überseegebiet und keines der 195 Länder dieses Atlas.';
export const orgName_asean = 'ASEAN';
export const orgFull_asean = 'Verband Südostasiatischer Nationen';
export const orgName_commonwealth = 'Commonwealth of Nations';
export const orgName_councilOfEurope = 'Europarat';
export const orgName_opec = 'OPEC';
export const orgFull_opec = 'Organisation erdölexportierender Länder';
export const orgName_gcc = 'Golf-Kooperationsrat';
export const orgName_sco = 'Shanghaier Organisation für Zusammenarbeit';
export const orgName_pif = 'Pazifisches Inselforum';

// Die Organisationen im Satz, nach ihrem Namen aus orgName_: mit Artikel im Nominativ, Genitiv und Dativ.
// Das ist Grammatik von Katalogeinträgen, nicht von Ländern, und steht deshalb hier.
const feminine = (name) => ({ nom: `die ${name}`, gen: `der ${name}`, dat: `der ${name}` });
const ORG_FORMS = {
  'Vereinte Nationen': { nom: 'die Vereinten Nationen', gen: 'der Vereinten Nationen', dat: 'den Vereinten Nationen', plural: true },
  'Europäische Union': { nom: 'die Europäische Union', gen: 'der Europäischen Union', dat: 'der Europäischen Union' },
  'Afrikanische Union': { nom: 'die Afrikanische Union', gen: 'der Afrikanischen Union', dat: 'der Afrikanischen Union' },
  'Arabische Liga': { nom: 'die Arabische Liga', gen: 'der Arabischen Liga', dat: 'der Arabischen Liga' },
  'Nordischer Rat': { nom: 'der Nordische Rat', gen: 'des Nordischen Rates', dat: 'dem Nordischen Rat' },
  'Commonwealth of Nations': { nom: 'das Commonwealth of Nations', gen: 'des Commonwealth of Nations', dat: 'dem Commonwealth of Nations' },
  Europarat: { nom: 'der Europarat', gen: 'des Europarats', dat: 'dem Europarat' },
  'Golf-Kooperationsrat': { nom: 'der Golf-Kooperationsrat', gen: 'des Golf-Kooperationsrats', dat: 'dem Golf-Kooperationsrat' },
  'Shanghaier Organisation für Zusammenarbeit': feminine('Shanghaier Organisation für Zusammenarbeit'),
  'Pazifisches Inselforum': { nom: 'das Pazifische Inselforum', gen: 'des Pazifischen Inselforums', dat: 'dem Pazifischen Inselforum' },
  NATO: feminine('NATO'), OECD: feminine('OECD'), G20: feminine('G20'), G7: feminine('G7'), EFTA: feminine('EFTA'), OSZE: feminine('OSZE'),
  ECOWAS: feminine('ECOWAS'), APEC: feminine('APEC'), CARICOM: feminine('CARICOM'), ASEAN: feminine('ASEAN'), OPEC: feminine('OPEC'),
};
const org = (name) => ORG_FORMS[name] ?? { nom: name, gen: `von ${name}`, dat: name };
// Der förmliche Name steht in Klammern hinter dem kurzen: „der NATO (Nordatlantikpakt-Organisation)“.
const withFull = (text, full) => (full ? `${text} (${full})` : text);

export const organisationsTitle = 'Internationale Organisationen und Mitglieder · World Survey';
// 14 Versalien passen auf dem Telefon nicht in eine Zeile der Überschrift; mit Trennstelle bricht das Wort sauber.
export const organisationsH1 = `Organisa${SHY}tionen`;
export const organisationsDeck = ({ n }) => `${n} Organisationen und die Länder, die ihnen angehören`;
export const organisationsDesc = ({ n, names, tier }) => tierOf(tier, [
  `Mitgliedstaaten von ${n} internationalen Organisationen: ${and(names.slice(0, 5))}. Jede Liste stimmt mit der eigenen Zählung der Organisation überein.`,
  `Mitgliedstaaten von ${n} internationalen Organisationen: ${and(names.slice(0, 3))}. Jede Liste stimmt mit der Zählung der Organisation überein.`,
  `Mitgliedstaaten von ${n} internationalen Organisationen: ${and(names.slice(0, 3))} und weitere, geprüft gegen deren eigene Zählung.`,
]);
export const organisationsHead = ({ n }) => `Organisationen · ${n} Blätter`;
export const organisationsLead = ({ n, total, date }) => `Dieser Atlas erfasst für seine ${total} Länder die Mitgliedschaft in ${n} internationalen Organisationen. Die Listen sind so wiedergegeben, wie sie am ${F.date(date)} in Wikidata standen, und jede wird nur veröffentlicht, wenn ihre Zahl mit der Mitgliederliste der Organisation selbst übereinstimmt.`;
export const organisationsSecond = 'Jede Organisation öffnet eine Seite mit ihren Mitgliedstaaten, deren Hauptstädten, Bevölkerung und Fläche. Organisationen, deren Eintrag in Wikidata nicht zu ihrer eigenen Liste passt, bleiben weg, bis er es tut.';
export const organisationsSection = 'Alle Organisationen';
export const mostMembersFirst = 'die größten zuerst';
// Gezählt werden die Länder dieses Atlas, die Mitglied sind (die G20 hat daneben zwei Staatenbünde als Mitglieder).
export const organisationMembers = ({ k }) => `${k} ${be(k, 'Land', 'Länder')}`;
export const organisationSub = ({ full, regions }) => (full ? `${full}: ${regions}` : regions);
export const organisationTitle = ({ name, k, tier }) => tierOf(tier, [`${name}: die ${k} Mitgliedstaaten · World Survey`, `${name}: Mitgliedstaaten · World Survey`, `${name} · World Survey`]);
export const organisationDesc = ({ name, full, k, total, byRegion, first, tier }) => tierOf(tier, [
  `Die ${k} Mitgliedstaaten ${withFull(org(name).gen, full)}: ${first}. Mit Hauptstadt, Bevölkerung und Fläche jedes Landes.`,
  `Die ${k} Mitgliedstaaten ${withFull(org(name).gen, full)} unter den ${total} Ländern: ${regionCounts(byRegion)}.`,
  `Die ${k} Mitgliedstaaten ${org(name).gen}, mit Hauptstadt, Bevölkerung und Fläche jedes Landes.`,
]);
export const organisationHead = ({ k }) => `Organisation · ${k} Mitgliedstaaten`;
export const organisationDeck = ({ full, k, date }) => `${full ? `${full} · ` : ''}${k} Mitgliedstaaten, Stand in Wikidata am ${F.date(date)}`;
export const cellMemberCountries = 'Mitgliedstaaten';
export const organisationLead = ({ name, full, k, total, byRegion }) => `${withFull(cap(org(name).nom), full)} ${org(name).plural ? 'haben' : 'hat'} unter den ${total} Ländern dieses Atlas ${k} Mitgliedstaaten${spread(byRegion)}.`;
export const organisationSource = ({ date }) => `Die Mitgliedschaft ist so wiedergegeben, wie sie am ${F.date(date)} in Wikidata stand; die Zahl stimmt mit der Mitgliederliste der Organisation selbst überein.`;
export const organisationSection = ({ name, k }) => `Die ${k} Mitgliedstaaten ${org(name).gen}`;
export const organisationCaption = ({ wc, wb }) => `Mitgliedschaft: Wikidata (Aussage P463), CC0 1.0, Stand des Abrufs; ohne Jahresangabe. Hauptstadt und Fläche: ${wc}. Bevölkerung: Weltbank, neuester Wert (Jahr neben jeder Zahl), ${wb}.`;
export const organisationShares = ({ name }) => `Organisationen, die Mitglieder mit ${org(name).dat} teilen`;
export const organisationSharesNone = 'Andere Organisationen';
export const organisationShared = ({ k }) => `${k} gemeinsam`;
export const organisationWhat = ({ qid }) => `Mitgliedschaft (Aussage P463 am Datenobjekt ${qid})`;
export const organisationWhatAll = 'Mitgliedschaft (Aussage P463)';

// ---------- Vergleiche zweier Nachbarn ----------
// `a` und `b` sind die beiden Länder. Der Vergleich einer Zahl ist { hi, lo, hv, lv, yh, yl, r, d }.

const ratioKind = (r) => (r >= 1.995 ? 'times' : (r - 1) * 100 >= 0.05 ? 'pct' : 'equal');
// „A gegenüber B im Jahr 2025“, bei verschiedenen Jahren „A im Jahr 2025 gegenüber B im Jahr 2023“. Hinter
// „gegenüber“ steht der Dativ: `fmtLo` druckt den kleineren Wert, wo die Einheit sich beugt („Jahren“).
const against = (vs, fmt, fmtLo = fmt) => (vs.yh === vs.yl ? `${fmt(vs.hv)} gegenüber ${fmtLo(vs.lv)}${vs.yh ? ` im Jahr ${vs.yh}` : ''}` : `${fmt(vs.hv)} im Jahr ${vs.yh} gegenüber ${fmtLo(vs.lv)} im Jahr ${vs.yl}`);
// Was die beiden teilen, als Ortsangabe: „in Südamerika“, „in Europa“.
const sharedIn = (scope, placeA) => (scope === 'subregion' ? inWhere(placeA) : inRegion(placeA));
// Der Dativ eines Landes als Link auf eine andere Seite als seine eigene.
const datLink = (c, href) => datCountry(c.iso3, c.name, (d) => `<a href="${href}">${esc(d)}</a>`);

export const compareTitle = ({ a, b, tier }) => tierOf(tier, [
  `${a.name} und ${b.name} im Vergleich: Größe, Bevölkerung, Wirtschaft · World Survey`,
  `${a.name} und ${b.name} im Vergleich: Größe und Bevölkerung · World Survey`,
  `${a.name} und ${b.name} im Vergleich · World Survey`,
  `${a.name} vs. ${b.name} · World Survey`,
  `${a.name} vs. ${b.name}`,
  `${a.name} – ${b.name}`,
]);
export function compareDesc({ a, b, popA, popB, areaA, areaB, km: d, full, tier }) {
  const who = `${a.name} (${popA != null ? `${figPeople(popA)} Einwohner, ` : ''}${figArea(areaA)}) und ${b.name} (${popB != null ? `${figPeople(popB)} Einwohner, ` : ''}${figArea(areaB)})`;
  return tierOf(tier, [
    ...(full ? [
      `${who} im Vergleich: BIP, Dichte, Lebenserwartung, ${km(d)} zwischen den Hauptstädten und gemeinsame Nachbarn.`,
      `${who} im Vergleich: BIP, Dichte, Lebenserwartung und ${km(d)} zwischen den Hauptstädten.`,
    ] : [
      `${who} im Vergleich: Fläche, ${km(d)} zwischen den Hauptstädten, Sprachen, Währung und die Zahlen, die die Weltbank veröffentlicht.`,
      `${who} im Vergleich: Fläche, ${km(d)} zwischen den Hauptstädten, Sprachen und Währung.`,
    ]),
    `${who} im direkten Vergleich, mit Jahren und Quellen.`,
    `${a.name} (${figArea(areaA)}) und ${b.name} (${figArea(areaB)}) im Vergleich: Bevölkerung, BIP und ${km(d)} zwischen den Hauptstädten.`,
    `${a.name} und ${b.name} im Vergleich: ${figArea(areaA)} gegenüber ${figArea(areaB)}, ${km(d)} zwischen den Hauptstädten.`,
  ]);
}
export const compareHead = 'Vergleich · Landnachbarn';
export const compareH1 = ({ a, b }) => `${nom(a, 'html', true)} <i>und</i> ${nom(b, 'html')} <i>im Vergleich</i>`;
export const compareDeck = ({ scope, placeA, placeB }) => `${scope ? `Zwei Nachbarn ${esc(sharedIn(scope, placeA))}` : `Nachbarn über die Grenze zwischen ${esc(regionNom(placeA))} und ${esc(regionNom(placeB))} hinweg`}: Bevölkerung, Land, Wirtschaft und Hauptstädte nebeneinander`;
export const compareCapital = ({ c }) => `Hauptstadt: ${c.capitalHtml}`;
export const compareMapCaption = ({ a, b, ringed, shared: any, centre }) => `${nom(a, 'html', true)} und ${nom(b, 'html')} gegenläufig schraffiert${ringed.length ? `, ${and(ringed.map((c) => nom(c, 'html')))} eingekreist` : ''}; ${a.capitalHtml} und ${b.capitalHtml} mit Dreiecken markiert und durch eine gestrichelte Linie verbunden${any ? '; Länder, die an beide grenzen, sind getönt' : ''}. Orthografische Projektion, zentriert auf <b>${centre}</b>; die Maßstabsleiste gilt für diesen Punkt.`;
export const compareNoteUndrawn = ({ a, b, source }) => `Die Daten von ${source} führen eine Landgrenze zwischen ${dat(a, 'html')} und ${dat(b, 'html')}; die Umrisse dieser Karte im Maßstab 1:50 Mio. zeigen keine.`;
export const compareNoteOutlying = ({ c }) => `Die Grenze liegt an einem Teil ${ofC(c, 'html')} abseits der Hauptlandmasse.`;
export const compareBorder = ({ a, b, scope, placeA, placeB, km: d, seed }) => (scope
  ? vary(seed, [
      `${nom(a, 'a', true)} und ${nom(b, 'a')} haben ${esc(sharedIn(scope, placeA))} eine gemeinsame Landgrenze, und ihre Hauptstädte ${a.capitalHtml} und ${b.capitalHtml} liegen ${km(d)} Luftlinie auseinander.`,
      `${nom(a, 'a', true)} und ${nom(b, 'a')} sind Nachbarn ${esc(sharedIn(scope, placeA))}; die beiden Hauptstädte, ${a.capitalHtml} und ${b.capitalHtml}, liegen ${km(d)} Luftlinie auseinander.`,
      `${cap(esc(sharedIn(scope, placeA)))} haben ${nom(a, 'a')} und ${nom(b, 'a')} eine gemeinsame Landgrenze; zwischen ihren Hauptstädten ${a.capitalHtml} und ${b.capitalHtml} liegen ${km(d)} Luftlinie.`,
    ])
  : `${nom(a, 'a', true)} ${esc(inRegion(placeA))} und ${nom(b, 'a')} ${esc(inRegion(placeB))} haben eine gemeinsame Landgrenze; ihre Hauptstädte ${a.capitalHtml} und ${b.capitalHtml} liegen ${km(d)} Luftlinie auseinander.`);
const areaFig = (area, source) => `${figArea(area.hv)} gegenüber ${figArea(area.lv)}, ${source}`;
const covers = (area) => `${nom(area.hi, 'html', true)} ${vb(area.hi, 'ist', 'sind')} ${ratioKind(area.r) === 'times' ? `${figTimes(area.r)} so groß wie ${nom(area.lo, 'html')}` : `${figMore(area.r)} größer als ${nom(area.lo, 'html')}`}`;
export const compareSizeOnly = ({ area, gone, noFigures, source }) => `${covers(area)} (${areaFig(area, source)}). Für ${accList(gone, 'html')} veröffentlicht die Weltbank ${noFigures ? 'weder Bevölkerungs- noch BIP-Zahlen' : 'keine Bevölkerungszahl'}; bei Bevölkerung${noFigures ? ', Dichte und Wirtschaft' : ' und Dichte'} lassen sich die beiden deshalb nicht vergleichen.`;
export function compareLargerBoth({ area, pop, source, seed }) {
  const kA = ratioKind(area.r), kP = ratioKind(pop.r);
  const aPart = kA === 'times' ? `${figTimes(area.r)} so viel Fläche` : kA === 'pct' ? `${figMore(area.r)} mehr Fläche` : 'gleich viel Fläche';
  const pPart = kP === 'times' ? `${figTimes(pop.r)} so viele Einwohner` : kP === 'pct' ? `${figMore(pop.r)} mehr Einwohner` : 'gleich viele Einwohner';
  const popFig = `${against(pop, figPeople)}, Weltbank`;
  return vary(seed, [
    `${nom(area.hi, 'html', true)} ${vb(area.hi, 'ist', 'sind')} in beiderlei Hinsicht das größere der beiden Länder: ${aPart} (${areaFig(area, source)}) und ${pPart} (${popFig}).`,
    `${nom(area.hi, 'html', true)} ${vb(area.hi, 'ist', 'sind')} sowohl größer als auch bevölkerungsreicher: ${aPart} (${areaFig(area, source)}) und ${pPart} (${popFig}).`,
  ]);
}
export const compareLargerSplit = ({ area, pop, source }) => `${covers(area)} (${areaFig(area, source)}), aber ${nom(pop.hi, 'html')} ${vb(pop.hi, 'hat', 'haben')} ${ratioKind(pop.r) === 'times' ? `${figTimes(pop.r)} so viele Einwohner` : `${figMore(pop.r)} mehr Einwohner`}: ${against(pop, figPeople)} (Weltbank).`;
export function compareGdpPerCapita({ vs }) {
  const k = ratioKind(vs.r), fig = `${against(vs, figUsd)} (Weltbank, laufende US-$)`;
  return k === 'times' ? `Das BIP pro Kopf ist ${inC(vs.hi, 'html')} ${figTimes(vs.r)} so hoch wie ${inC(vs.lo, 'html')}: ${fig}.`
    : k === 'pct' ? `Das BIP pro Kopf ist ${inC(vs.hi, 'html')} um ${figMore(vs.r)} höher: ${fig}.`
      : `Das BIP pro Kopf ist in beiden Ländern gleich: ${fig}.`;
}
export function compareGdp({ vs }) {
  const fig = `ein BIP von ${against(vs, figUsd)} (Weltbank, laufende US-$)`;
  return ratioKind(vs.r) === 'times' ? `Die Volkswirtschaft ${ofC(vs.hi, 'html')} ist ${figTimes(vs.r)} so groß wie die ${ofC(vs.lo, 'html')}: ${fig}.`
    : `${nom(vs.hi, 'html', true)} ${vb(vs.hi, 'hat', 'haben')} die um ${figMore(vs.r)} größere Volkswirtschaft: ${fig}.`;
}
export const compareNoGdp = ({ c }) => `Für ${acc(c, 'html')} veröffentlicht die Weltbank keinen BIP-Wert.`;
export const compareOldGdp = ({ c, year }) => `Der neueste BIP-Wert der Weltbank für ${acc(c, 'html')} stammt von ${year} und ist zu alt für einen Vergleich.`;
export const compareLife = ({ vs }) => `Die Lebenserwartung bei der Geburt ist ${inC(vs.hi, 'html')} um ${fixed(vs.d, 1)}${NB}Jahre höher: ${against(vs, (x) => `${fixed(x, 1)}${NB}Jahre`, (x) => `${fixed(x, 1)}${NB}Jahren`)} (Weltbank).`;
export const compareDensity = ({ vs }) => `${nom(vs.hi, 'html', true)} ${vb(vs.hi, 'ist', 'sind')} ${ratioKind(vs.r) === 'times' ? `${figTimes(vs.r)} so dicht besiedelt` : `um ${figMore(vs.r)} dichter besiedelt`}, mit ${dens(vs.hv)} Einwohnern pro${NB}km² gegenüber ${dens(vs.lv)}.`;
export const compareOnlyEachOther = 'Jedes der beiden Länder ist der einzige Landnachbar des anderen.';
export const compareOnlyNeighbour = ({ single, other, n }) => `${nom(other, 'html', true)} ${vb(other, 'ist', 'sind')} der einzige Landnachbar ${ofC(single, 'html')}; ${nom(other, 'html')} selbst ${vb(other, 'grenzt', 'grenzen')} an ${n === 1 ? 'ein Land' : `${zahl(n)} Länder`}.`;
const outside = (others) => `${and(others.map((c) => c.html))}, ${be(others.length, 'das nicht zu den 195 Ländern dieses Atlas gehört', 'die nicht zu den 195 Ländern dieses Atlas gehören')}`;
export const compareShared = ({ shared: list, others }) => `Beide grenzen außerdem an ${accList(list, 'a')}${others.length ? ` sowie an ${outside(others)}` : ''}.`;
const moreCountries = (n) => (n === 0 ? 'kein weiteres Land' : n === 1 ? 'ein weiteres Land' : `${zahl(n)} weitere Länder`);
export const compareNoShared = ({ a, b, na, nb, others }) => (others.length
  ? `Beide grenzen außerdem an ${outside(others)}; unter den 195 Ländern haben sie keinen weiteren gemeinsamen Nachbarn.`
  : `Einen weiteren gemeinsamen Nachbarn haben sie nicht: ${nom(a, 'html', true)} ${vb(a, 'grenzt', 'grenzen')} außerdem an ${moreCountries(na)}, ${nom(b, 'html')} an ${nb === 0 ? 'keines' : nb === 1 ? 'eines' : zahl(nb)}.`);
export const compareGlance = 'Auf einen Blick';
export const findTheOnGlobe = ({ c }) => `${c.html ?? esc(c.name)} auf dem Globus`;
export const glanceCapitalsApart = 'Abstand Hauptstädte';
export const glanceShared = 'Gemeinsame Nachbarn';
export const glanceLargerArea = 'Größere Fläche';
export const glanceMorePeople = 'Mehr Einwohner';
export const glanceLargerEconomy = 'Größere Volkswirtschaft';
export const glanceLongerLife = 'Höhere Lebenserwartung';
export const compareEqual = 'Gleich';
export const compareAboutEqual = 'Etwa gleich';
export const compareNotCompared = 'nicht verglichen';
export const compareSideBySide = 'Nebeneinander';
export const compareSideBySideSub = 'größerer Wert fett';
export const compareTableCaption = ({ minYear, source }) => `Die Weltbank-Zahlen sind die neuesten für jedes Land, mit dem Jahr daneben; ein Wert, der älter als ${minYear} ist, wird gezeigt, aber nicht verglichen. Fläche, Landnachbarn, Hauptstädte, Sprachen und Währungen: ${source}, ohne Jahresangabe. Die Dichte ist die Bevölkerung geteilt durch die Fläche.`;
export const colDifference = 'Unterschied';
export const compareSrcDensity = 'Bevölkerung ÷ Fläche';
export const compareSrcWbUsd = 'Weltbank, laufende US-$';
const TIMES = { population: 'so viele Einwohner', area: 'so groß', density: 'so dicht besiedelt', gdp: 'so groß', gdpPerCapita: 'so hoch' };
const MORE = { population: 'mehr Einwohner', area: 'größer', density: 'dichter besiedelt', gdp: 'größer', gdpPerCapita: 'höher' };
export function compareBy({ key, vs }) {
  if (key === 'lifeExpectancy') return `${fixed(vs.d, 1)}${NB}Jahre höher`;
  if (key === 'neighbours') return `${vs.d} mehr`;
  return ratioKind(vs.r) === 'times' ? `${figTimes(vs.r)} ${TIMES[key]}` : `${figMore(vs.r)} ${MORE[key]}`;
}
export const compareNoFigureFor = ({ countries }) => `kein Wert für ${accList(countries, 'html')}`;
export const compareTooOld = ({ items }) => `nicht verglichen: ${and(items.map(({ c, year }) => `der Wert für ${acc(c, 'html')} ist von ${year}`))}`;
export const compareYearsDiffer = ({ a, b }) => `unterschiedliche Jahre: ${a} und ${b}`;
export const compareApart = 'Luftlinie';
export const compareInCommon = 'Gemeinsam';
export const compareNoneInCommon = 'keine gemeinsam';
export const compareSharedSub = ({ n }) => `${n} ${be(n, 'Land grenzt', 'Länder grenzen')} an beide`;
export const compareWith = ({ hrefA, a, hrefB, b }) => `vergleichen mit ${datLink(a, hrefA)} oder ${datLink(b, hrefB)}`;
export const compareMore = 'Mehr Vergleiche';
export const compareAllPairs = ({ n }) => `alle ${n} Paare`;
export const compareNoOther = ({ c }) => `${nom(c, 'html', true)} ${vb(c, 'hat', 'haben')} keinen weiteren Landnachbarn`;
export const compareOthers = ({ c, n }) => `${nom(c, 'html', true)} im Vergleich mit ${poss(c)}${be(n, 'em anderen Nachbarn', 'en anderen Nachbarn')}`;
export const compareFullPage = ({ c }) => `Länderseite ${c.name}`;
export const compareSrcMap = ({ link }) => `Grenzen und Karte: ${link} 1:50m Admin 0 Countries über world-atlas <span>(gemeinfrei; Paketierung ISC)</span>.`;
export const compareWcWhat = 'Namen, Fläche, Landgrenzen, Sprachen, Währungen und Hauptstädte';
export const compareSrcPositions = ({ wikidata }) => `Lage der Hauptstädte: Natural Earth 1:10m populated places <span>(gemeinfrei)</span>${wikidata ? '; Wikidata <span>(CC0 1.0)</span>' : ''}.`;
export const compareSrcWb = ({ link, licence, minYear }) => `Bevölkerung, BIP, BIP pro Kopf und Lebenserwartung: ${link}, neuester Wert je Land, mit dem Jahr neben jeder Zahl ${licence}. Werte, die älter als ${minYear} sind, werden gezeigt, aber nicht verglichen.`;
export const compareComputed = 'Dichte, Unterschiede, die Entfernung zwischen den Hauptstädten (Großkreis) und die gemeinsamen Nachbarn berechnet World Survey aus diesen Quellen.';

// /compare/
export const compareIndexTitle = ({ n }) => `Länder vergleichen: ${n} Nachbarpaare · World Survey`;
export const compareIndexDesc = ({ n, tier }) => tierOf(tier, [`Direkte Vergleiche aller ${n} Länderpaare mit gemeinsamer Landgrenze: Bevölkerung, Fläche, BIP, Lebenserwartung und die Entfernung zwischen den Hauptstädten.`]);
export const compareIndexItemList = 'Vergleiche benachbarter Länder';
export const comparePairName = ({ a, b }) => `${a.name} und ${b.name} im Vergleich`;
export const compareIndexHead = ({ n }) => `Vergleichsübersicht · ${n} Paare`;
export const compareIndexH1 = 'Nachbarn vergleichen';
export const compareIndexDeck = 'Zwei Länder mit gemeinsamer Grenze nebeneinander: Bevölkerung, Land, Wirtschaft und Hauptstädte';
export const cellPairs = 'Paare';
export const cellWithNeighbour = 'Länder mit Landnachbar';
export const cellClosestCapitals = 'Hauptstädte am nächsten';
export const cellFarthestCapitals = 'Hauptstädte am weitesten';
export const figKmNear = (v) => `${v < 10 ? fixed(v, 0) : int(v)}${NB}km`;
export const compareIndexP1 = ({ pairs, countries }) => `Jedes Länderpaar mit gemeinsamer Landgrenze hat einen eigenen Vergleich: ${pairs} Paare unter den ${countries} Ländern mit mindestens einem Landnachbarn. Jede Seite stellt die beiden nebeneinander, mit Bevölkerung, Fläche, Dichte, BIP, BIP pro Kopf und Lebenserwartung, dem Jahr und der Quelle jeder Zahl, einer Karte beider Länder und der Entfernung zwischen ihren Hauptstädten.`;
export function compareIndexP2({ lopsided, pop, even, evenRatio, wide, wideRatio }) {
  const pair = (p) => `<a href="${p.href}">${p.a.html} und ${p.b.html}</a>`;
  return `Das ungleichste Paar nach Bevölkerung ist ${pair(lopsided)}: ${nom(pop.hi, 'html', true)} ${vb(pop.hi, 'hat', 'haben')} ${figTimes(pop.r)} so viele Einwohner (${against(pop, figPeople)}, Weltbank). Am ähnlichsten sind ${pair(even)}, ${ratioKind(evenRatio) === 'equal' ? 'gleichauf' : `${figMore(evenRatio)} auseinander`}. Bei der Fläche ist der Unterschied bei ${pair(wide)} am größten: ${figTimes(wideRatio)} so groß.`;
}
export function compareIndexP3({ near, nearKm, far, farKm }) {
  const pair = (p) => `<a href="${p.href}">${p.a.html} und ${p.b.html}</a>`;
  return `Am nächsten beieinander liegen die Hauptstädte ${near.a.capitalHtml} und ${near.b.capitalHtml} (${pair(near)}), ${figKmNear(nearKm)} voneinander entfernt; am weitesten auseinander liegen ${far.a.capitalHtml} und ${far.b.capitalHtml} (${pair(far)}), ${km(farKm)} Luftlinie.`;
}
export const compareIndexSection = 'Alle Vergleiche';
export const compareIndexOrder = `nach Land, ${AZ}`;
export const compareVs = 'vs.';
export const compareIndexWcWhat = 'Landgrenzen, Namen und Fläche';
export const compareIndexSrcWb = ({ link, licence }) => `Bevölkerung, BIP, BIP pro Kopf und Lebenserwartung: ${link}, neuester Wert je Land ${licence}.`;
export const compareIndexComputed = 'Verhältnisse und Entfernungen berechnet World Survey aus diesen Quellen.';

// ---------- Die vorgerenderten Hüllen des Spiels: Links, Listen und Markup um den Text der Route ----------

export const shellShareAlt = 'World Survey: ein Reliefglobus mit Europa und Afrika neben der Blattübersicht der Spielmodi';
export const shellPlainTitle = ({ title }) => title.replace(/ · World Survey$/, '');
export const shellGames = 'Spiele';
export const shellMoreGames = 'Weitere Spiele';
export const shellMeasures = 'Kennzahlen';
export const shellOtherMeasures = 'Andere Kennzahlen';
export const shellCourseByRegion = 'Der Kurs nach Region';
export const shellMoreCourse = 'Mehr vom Kurs';
export const shellLearn = 'Lernen';
export const shellPlay = 'Spielen';
export const shellExplore = 'Erkunden';
export const shellMoreLessons = 'Weitere Lektionen';
const CHOOSER = { flags: 'Flaggenspiele', capitals: 'Hauptstadt-Spiele', higherlower: 'Spiele „Höher oder niedriger“' };
export const shellChooserGames = ({ which }) => CHOOSER[which];
export const shellChooserMore = ({ which }) => `Weitere ${CHOOSER[which]}`;
export const shellChooserAll = ({ which }) => `Alle ${CHOOSER[which]}`;
export const shellAllCountries = 'Alle 195 Länder';
export const shellListsAndRankings = 'Listen und Ranglisten';
export const shellCompareNeighbours = 'Nachbarländer vergleichen';
export const shellSiteMap = 'Sitemap: alle Seiten';
export const shellAllGames = 'Alle Spiele';
export const shellPlayWorldSurvey = 'World Survey spielen';
export const homeLanguages = 'Sprachen nach Land';
export const homeCurrencies = 'Währungen nach Land';
export const homeOrganisations = 'Internationale Organisationen';
export const shellMoreOn = ({ place }) => `Mehr über ${regionNom(place)}`;
export const shellRegionFacts = ({ place }) => `Länder ${ofRegion(place)}: Karte und Fakten`;
export const shellAllWorld = ({ h1 }) => `${h1}: alle 195 Länder`;
export const shellWholeCourse = ({ total }) => `Feldkurs: alle ${total} Lektionen`;
export const shellAllCountriesAZ = ({ n }) => `Alle ${n} Länder von A bis Z`;
export const shellCapitalsOf = ({ n, place }) => `Die ${n} Hauptstädte ${ofRegion(place)}`;
export const shellFlagsOf = ({ n, place }) => `Die ${n} Flaggen ${ofRegion(place)}`;
export const shellCountriesOf = ({ n, place }) => `Die ${n} Länder ${ofRegion(place)}`;
export const shellCourseRegion = ({ lessons, countries }) => `: ${lessons} Lektionen, ${countries} Länder`;
export const shellLessons = ({ n }) => `${n} Lektionen`;
export function quizAbout({ mode }) {
  if (['find', 'name'].includes(mode)) return 'Länder der Welt';
  if (['capitals', 'capitalquiz'].includes(mode)) return 'Hauptstädte';
  if (['flagquiz', 'lookalikes', 'flagblitz', 'flags', 'flagmatch'].includes(mode)) return 'Flaggen der Welt';
  if (mode === 'higherlower') return 'Länderstatistik';
  return 'Geografie der Welt';
}
export const courseAbout = 'Länder der Welt';
export const courseSectionDesc = ({ lessons, countries, place }) => `${lessons} Lektionen zu den ${countries} Ländern ${ofRegion(place)}.`;
export const gameGenres = 'Lernspiel, Quiz, Geografie';
export const gamePlatform = 'Webbrowser';
export const gameOs = 'Beliebig';

export const lessonTitle = ({ lesson, n, tier }) => tierOf(tier, [`${lesson}: ${n} Länder lernen · World Survey`, `${lesson}: ${n} Länder · World Survey`]);
export function lessonDesc({ number, total, countries, tier }) {
  const lead = `Lektion ${number} von ${total}: ${and(countries.map((c) => c.name))}.`;
  return tierOf(tier, [
    ' Lerne auf dem 3D-Globus, wo jedes Land liegt, seine Flagge und seine Hauptstadt, dann finde und benenne sie.',
    ' Lerne auf dem 3D-Globus, wo jedes liegt, seine Flagge und seine Hauptstadt.',
    ' Lerne sie auf dem 3D-Globus kennen.',
    '',
  ].map((t) => lead + t));
}
// Woher die Länder einer Lektion stammen, mit „aus“: So braucht der Gruppenname keinen Genitiv.
export function lessonIntro({ number, total, countries, group, groupEn, place }) {
  const from = groupEn === 'Caribbean' ? 'aus der Karibik' : groupEn === 'Southern Africa' ? 'aus dem südlichen Afrika' : groupEn === 'More countries' ? `aus ${regionNom(place)}` : `aus ${group}`;
  const n = countries.length;
  return `Lektion ${number} von ${total} im Feldkurs von World Survey behandelt ${n === 1 ? 'ein Land' : `${zahl(n)} Länder`} ${from}: ${nomList(countries)}. Sieh dir jedes auf dem 3D-Globus mit Flagge und Hauptstadt an, dann finde und benenne sie; ein Land, bei dem du danebenliegst, wird noch einmal abgefragt, bevor die Lektion endet.`;
}
export const lessonCountriesHeading = 'Länder dieser Lektion';
export const lessonCapital = ({ c }) => `, Hauptstadt ${c.capitalHtml}`;
export const lessonTeaches = ({ countries }) => `Wo ${nomList(countries)} auf dem Globus liegen, mit Flaggen und Hauptstädten`;
export const lessonPrevious = ({ lesson }) => `Vorherige Lektion: ${lesson}`;
export const lessonNext = ({ lesson }) => `Nächste Lektion: ${lesson}`;
export const lessonRegionAll = ({ h1, n }) => `${h1}: alle ${n} Lektionen`;

// Das Atlasblatt eines Landes beantwortet seit dem 30. November 2026 die Frage „Wo liegt es?“ (die Länderseite
// beantwortet „Was ist es?“). So wird auch gesucht: „wo liegt kuba“, mit Artikel und Mehrzahl, wo der Name sie hat
// („Wo liegt die Schweiz?“, „Wo liegen die USA?“).
const whereIs = (c) => `Wo ${vb(c, 'liegt', 'liegen')} ${nom(c)}?`;
export const atlasH1 = ({ c }) => whereIs(c);
export const atlasTitle = ({ c, tier }) => tierOf(tier, [
  `${whereIs(c)} Karte auf dem 3D-Globus · World Survey`,
  `${whereIs(c)} Karte auf dem 3D-Globus`,
  `${whereIs(c)} · World Survey`,
  whereIs(c),
]);
export const atlasDesc = ({ c, tier }) => tierOf(tier, [
  `${whereIs(c)} Sieh dir das Land auf dem 3D-Reliefglobus an: mit umrandeten Nachbarn, Hauptstadt${c.capital ? ` (${c.capital})` : ''} und Flagge, im kostenlosen Atlas von World Survey.`,
  `${whereIs(c)} Sieh dir das Land auf dem 3D-Reliefglobus an: mit Nachbarn, Hauptstadt und Flagge, im kostenlosen Atlas von World Survey.`,
  `${whereIs(c)} Sieh dir das Land auf dem 3D-Reliefglobus an, im kostenlosen Atlas von World Survey.`,
]);
// Ozeaniens Subregionen lesen sich hinter einem Ländernamen schlecht, deshalb dort „in Ozeanien“.
export function atlasIntro({ c, place }) {
  const where = !place.subregion || place.region === 'Oceania' ? inRegion(place) : inPlace(place.subregion, place.subregionName);
  return `${nom(c, 'text', true)} ${vb(c, 'liegt', 'liegen')} ${where}${c.capital ? `; die Hauptstadt ist ${c.capital}` : ''}${stop(c.capital)} Öffne das Land im Atlas und sieh es auf dem 3D-Reliefglobus mit umrandeten Nachbarn, oder lies das ganze Länderblatt mit Lagekarte, Flagge, Steckbrief und Ranglisten.`;
}
export const atlasMore = ({ c }) => `Mehr über ${acc(c)}`;
export const atlasCountryLink = ({ c }) => `${c.name}: Karte, Hauptstadt, Flagge und Fakten`;
export const atlasLesson = ({ number, lesson }) => `Lernen: Lektion ${number}, ${lesson}`;

// ---------- Die Sitemap-Seite ----------

export const siteMapTitle = 'Sitemap: alle Seiten · World Survey';
export const siteMapH1 = 'Sitemap';
export const siteMapDeck = 'Jede Seite von World Survey, nur einen Link entfernt';
export const siteMapPages = ({ n }) => `${n} Seiten`;
export const siteMapDesc = ({ lessons, countries, lists, comparisons, languages, currencies, organisations }) => `Alle Seiten von World Survey: die Spiele, ${lessons} Lektionen, ${countries} Länderseiten, ${lists} Listen, ${comparisons} Vergleiche, ${languages} Sprachen, ${currencies} Währungen und ${organisations} Organisationen.`;
export const siteMapDescShort = ({ lessons, countries, lists, comparisons }) => `Alle Seiten von World Survey an einem Ort: die Spiele, ${lessons} Lektionen, ${countries} Länderseiten, ${lists} Listen und ${comparisons} Vergleiche von Nachbarländern.`;
export const siteMapLead = ({ pages, countries, lessons }) => `Diese Seite verlinkt alle ${pages} Seiten von World Survey: eine Seite für jedes der ${countries} Länder, die Spiele und die Quiz nach Region, die ${lessons} Lektionen des Feldkurses, die Listen, die Vergleiche von Nachbarländern und die Seiten zu Sprachen, Währungen und internationalen Organisationen.`;
export const siteMapLeadShort = ({ pages, countries, lessons }) => `Diese Seite verlinkt alle ${pages} Seiten von World Survey: eine Seite für jedes der ${countries} Länder, die Spiele und die Quiz nach Region, die ${lessons} Lektionen des Feldkurses, die Listen und die Vergleiche von Nachbarländern.`;
export const siteMapXml = ({ href }) => `Suchmaschinen lesen dieselbe Liste aus der <a href="${href}">sitemap.xml</a>.`;
export const siteMapSection_countries = 'Länder von A bis Z';
export const siteMapSection_regions = 'Länder nach Region';
export const siteMapSection_games = 'Spiele';
export const siteMapSection_regionQuizzes = 'Quiz nach Region';
export const siteMapSection_course = 'Feldkurs';
export const siteMapSection_lists = 'Listen';
export const siteMapSection_compare = 'Nachbarn im Vergleich';
export const siteMapSection_languages = 'Sprachen';
export const siteMapSection_currencies = 'Währungen';
export const siteMapSection_organisations = 'Internationale Organisationen';
export const siteMapHome = 'Startseite: alle Spiele';
export const siteMapCountries = 'Alle Länder nach Region';
export const siteMapComparisons = 'Alle Vergleiche';
export const siteMapLanguages = 'Alle Sprachen, nach Zahl der Länder';
export const siteMapCurrencies = 'Alle Währungen, nach Zahl der Länder';
export const siteMapOrganisations = 'Alle Organisationen und ihre Mitglieder';
export const siteMapLesson = ({ number, lesson }) => `Lektion ${number}: ${lesson}`;
