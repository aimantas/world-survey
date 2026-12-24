// World Survey: el texto en español de las páginas estáticas (fichas de países, listas, comparaciones, páginas
// de idiomas, monedas y organizaciones, el mapa del sitio y las versiones estáticas del juego). Exporta los
// mismos nombres que tools/i18n/en.mjs: una cadena donde el inglés tiene una cadena y una función donde tiene
// una función. El contrato está en tools/i18n/README.md y `node tools/i18n/check.mjs es` compara los catálogos.
// Español internacional neutro, tratamiento de tú.
//
// GLOSARIO: una sola traducción por término; es el mismo que el del juego (src/i18n/es.js).
//   World Survey           no se traduce.
//   country page, sheet    ficha (del país); hoja para la numeración («Hoja 12 de 195») y el mapa.
//   land neighbour         país limítrofe. land border: frontera terrestre. landlocked: sin salida al mar.
//   island country         país insular. main landmass: territorio principal.
//   area                   superficie. population: población, habitantes. density: densidad de población.
//   GDP (per capita)       PIB (per cápita), en dólares corrientes. life expectancy: esperanza de vida.
//   rank                   puesto («puesto 12 de 194»); en las celdas, «12.º de 194». ranking: clasificación.
//   list                   lista. comparison: comparación. measure: indicador. figure: cifra.
//   languages, currencies  idiomas, monedas. organisations: organizaciones. members: miembros.
//   field course, lesson   curso de campo, lección. quiz: quiz. survey, surveyed: mapear, mapeado.
//   hemisferios            norte, sur, oriental, occidental. prime meridian: meridiano de Greenwich.
//   World Bank             Banco Mundial. dataset: conjunto de datos.
//   Modos del juego        los de src/i18n/es.js: Encuéntralo, Nómbralo, Sitúa la capital, Elige la capital,
//                          Quiz de banderas, Casi gemelas, Un minuto, Caza de banderas, Elige la bandera,
//                          Mayor o menor, Racha, Expedición diaria.
//
// CÓMO SE ESCRIBE
//   Los artículos, las contracciones y la concordancia de cada país salen de src/i18n/grammar/es.js («del
//   Reino Unido», «los Países Bajos limitan», «la India está situada»); aquí no hay ninguna otra tabla.
//   Las frases sin sujeto expreso («it is the largest…») toman por sujeto «su superficie», «su población»…,
//   para no depender del número del país. Tras dos puntos o en un título el nombre va solo, sin artículo.
//   Las cifras se imprimen con F (format.mjs); los ordinales del 1 al 10 van en letra y el resto como puesto.
import { formatters } from './format.mjs';
import * as G from '../../src/i18n/grammar/es.js';

const F = formatters('es');
const { int, fixed } = F;
// «A, B y C», como Intl.ListFormat, pero la «y» pasa a «e» también cuando el último elemento es un enlace
// («España e <a …>Irlanda</a>»): Intl solo mira el primer carácter, que ahí es «<».
const and = (items) => {
  const list = items.map(String);
  if (list.length < 2) return list.join('');
  const last = list[list.length - 1];
  return `${list.slice(0, -1).join(', ')} ${G.andWord(last)} ${last}`;
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Gramática (no se exporta) ----------

const cap = (t) => t.charAt(0).toLocaleUpperCase('es') + t.slice(1);

// Nombres de fuentes, series de datos y licencias que llegan en inglés a los constructores: los devuelve
// `sourceName` (más abajo) en español. Las series llevan una traducción fiel del nombre del Banco Mundial.
const SOURCE_NAMES = {
  'World Bank World Development Indicators': 'Indicadores del desarrollo mundial del Banco Mundial',
  'World Bank World Development Indicators, API v2': 'Indicadores del desarrollo mundial del Banco Mundial, API v2',
  'World Bank Worldwide Governance Indicators': 'Indicadores mundiales de buen gobierno del Banco Mundial',
  'public domain': 'dominio público',
  'Own work': 'elaboración propia',
  'Wikidata labels': 'etiquetas de Wikidata',
  'Population, total': 'Población, total',
  'GDP (current US$)': 'PIB (US$ a precios actuales)',
  'GDP per capita (current US$)': 'PIB per cápita (US$ a precios actuales)',
  'Life expectancy at birth, total (years)': 'Esperanza de vida al nacer, total (años)',
  'Urban population (% of total population)': 'Población urbana (% de la población total)',
  'Population, female (% of total population)': 'Población, mujeres (% de la población total)',
  'Population growth (annual %)': 'Crecimiento de la población (% anual)',
  'Population ages 65 and above (% of total population)': 'Población de 65 años o más (% de la población total)',
  'Population ages 0-14 (% of total population)': 'Población de 0 a 14 años (% de la población total)',
  'Fertility rate, total (births per woman)': 'Tasa de fecundidad, total (nacimientos por mujer)',
  'Life expectancy at birth, male (years)': 'Esperanza de vida al nacer, varones (años)',
  'Life expectancy at birth, female (years)': 'Esperanza de vida al nacer, mujeres (años)',
  'Death rate, crude (per 1,000 people)': 'Tasa bruta de mortalidad (por cada 1000 personas)',
  'Birth rate, crude (per 1,000 people)': 'Tasa bruta de natalidad (por cada 1000 personas)',
  'Unemployment, total (% of total labor force) (modeled ILO estimate)': 'Desempleo, total (% de la población activa total) (estimación modelada de la OIT)',
  'Individuals using the Internet (% of population)': 'Personas que usan Internet (% de la población)',
  'Mobile cellular subscriptions (per 100 people)': 'Suscripciones a telefonía móvil (por cada 100 personas)',
  'Inflation, consumer prices (annual %)': 'Inflación, precios al consumidor (% anual)',
  'International tourism, number of arrivals': 'Turismo internacional, número de llegadas',
  'International tourism, receipts (current US$)': 'Turismo internacional, ingresos (US$ a precios actuales)',
  'Rail lines (total route-km)': 'Líneas férreas (total de km de ruta)',
  'Carbon dioxide (CO2) emissions excluding LULUCF per capita (t CO2e/capita)': 'Emisiones de dióxido de carbono (CO2) per cápita, sin incluir uso de la tierra, cambio de uso de la tierra y silvicultura (t CO2e per cápita)',
  'Electric power consumption (kWh per capita)': 'Consumo de energía eléctrica (kWh per cápita)',
  'Renewable energy consumption (% of total final energy consumption)': 'Consumo de energía renovable (% del consumo total de energía final)',
  'Access to electricity (% of population)': 'Acceso a la electricidad (% de la población)',
  'Forest area (% of land area)': 'Superficie forestal (% de la superficie terrestre)',
  'Arable land (% of land area)': 'Tierras cultivables (% de la superficie terrestre)',
  'Agricultural land (% of land area)': 'Tierras agrícolas (% de la superficie terrestre)',
  'Control of Corruption - Governance score (0-100)': 'Control de la corrupción, puntuación de gobernanza (de 0 a 100)',
  'Government Effectiveness - Governance score (0-100)': 'Eficacia gubernamental, puntuación de gobernanza (de 0 a 100)',
  'Political Stability - Governance score (0-100)': 'Estabilidad política, puntuación de gobernanza (de 0 a 100)',
  'Rule of Law - Governance score (0-100)': 'Estado de derecho, puntuación de gobernanza (de 0 a 100)',
  'Regulatory Quality - Governance score (0-100)': 'Calidad regulatoria, puntuación de gobernanza (de 0 a 100)',
  'Voice and Accountability - Governance score (0-100)': 'Voz y rendición de cuentas, puntuación de gobernanza (de 0 a 100)',
  'Highest point and its elevation': 'Punto más alto y su altitud',
  'Side of the road traffic drives on': 'Lado de la calzada por el que se circula',
};
const low = (t) => t.charAt(0).toLocaleLowerCase('es') + t.slice(1);
const art = (c) => G.article(c.iso3, c.name);
// Un país en una frase: «el Reino Unido», «Letonia». `text` es lo que se imprime: c.name, c.html o c.a.
const el = (c, text = c.name) => (art(c) ? `${art(c)} ${text}` : text);
// Lo mismo al empezar una frase: «El Reino Unido», «Los Países Bajos», «Letonia».
const El = (c, text = c.name) => (art(c) ? `${cap(art(c))} ${text}` : text);
// «del Reino Unido», «de la India», «de Letonia», «de El Salvador».
const de = (c, text = c.name) => `${G.ofArticle(c.iso3, c.name)} ${text}`;
// «al Reino Unido», «a la India», «a Letonia».
const al = (c, text = c.name) => `${G.toArticle(c.iso3, c.name)} ${text}`;
const en = (c, text = c.name) => `en ${el(c, text)}`;
// El verbo que concuerda con el país: vb(c, 'limita', 'limitan').
const vb = (c, one, many) => (G.isPlural(c.iso3, c.name) ? many : one);
const es = (c) => vb(c, 'es', 'son');
// Un adjetivo regular que concuerda con el país: adj(c, 'situad') da «situada» para Francia.
const adj = (c, stem) => G.adjective(c.iso3, c.name, stem);
const nm = (c, html) => (html ? c.html : c.name);
// Varios países con su artículo: «Bélgica, Alemania y los Países Bajos».
const los = (list, text = (x) => x.name) => and(list.map((x) => el(x, text(x))));
// «la de Francia y la del Reino Unido»: la superficie o la población de varios países.
const lasDe = (list, text = (x) => x.name) => and(list.map((x) => `la ${de(x, text(x))}`));
const vary = (seed, list) => list[seed % list.length];
const tierOf = (tier, list) => list[tier ?? 0] ?? '';
const WORDS = ['ningún', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
// Un número ante un nombre masculino: «un», «dos»… y en cifras a partir de once.
const count = (n) => (n >= 0 && n <= 10 ? WORDS[n] : int(n));
const countF = (n) => (n === 1 ? 'una' : n === 0 ? 'ninguna' : count(n));
const plural = (n, one, many) => (n === 1 ? one : many);
const nPaises = (n) => `${int(n)} ${n === 1 ? 'país' : 'países'}`;
const paises = (n) => (n === 1 ? 'un país' : `${count(n)} países`);
const limitrofes = (n) => (n === 1 ? 'un país limítrofe' : `${count(n)} países limítrofes`);
const ORD_M = ['', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];
const ORD_F = ['', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima'];
// Ordinales ante un nombre: «el tercer país», «la tercera población»; desde el 11, «el 12.º», «la 12.ª».
const ordM = (n) => ORD_M[n] ?? `${n}.º`;
const ordF = (n) => ORD_F[n] ?? `${n}.ª`;
// «la mayor», «la segunda mayor»; «la menor», «la tercera menor» (de una superficie, una población…).
const mayorF = (rank) => (rank === 1 ? 'la mayor' : `la ${ordF(rank)} mayor`);
const menorF = (fromBottom) => (fromBottom === 1 ? 'la menor' : `la ${ordF(fromBottom)} menor`);
const pct = (v, d = 1) => F.percent(v, d);
// Dónde está un país: su subregión, o su región cuando la subregión repetiría el nombre del país.
const placeId = (p) => (p.useRegion ? p.region : p.subregion);
const placeName = (p) => (p.useRegion ? p.regionName : p.subregionName);
const enLugar = (p) => G.inPlace(placeId(p), placeName(p)); // «en el Caribe», «en Europa occidental»
const deLugar = (p) => G.ofPlace(placeId(p), placeName(p)); // «del Caribe», «de Europa occidental»
const enRegion = (p) => G.inPlace(p.region, p.regionName); // «en América»
const deRegion = (p) => G.ofPlace(p.region, p.regionName); // «de América»
// La Ciudad del Vaticano y Palestina se presentan como Estados.
const STATE_WORD = { VAT: 'Estado', PSE: 'Estado' };
const kindOf = (c) => STATE_WORD[c.iso3] ?? 'país';
const HEMISPHERE = { Northern: 'norte', Southern: 'sur', Eastern: 'oriental', Western: 'occidental' };
const hemi = (k) => HEMISPHERE[k] ?? k;
// «34,2 millones de habitantes», «9500 habitantes».
const gente = (n, noun = 'habitantes') => `${figPeople(n)}${n >= 1e6 ? ' de' : ''} ${noun}`;
// «9200 dólares», «289.000 millones de dólares».
const dolares = (n) => (n >= 1e6 ? figUsd(n).replace(' USD', ' de dólares') : `${int(n)} dólares`);

// ---------- Cifras con su unidad ----------

// «1437 millones», «34,2 millones», «1,32 millones», «9500»: en español los miles de millones se cuentan en millones.
export function figPeople(n) {
  if (n == null) return '';
  if (n >= 1e9) return `${int(n / 1e6)} millones`;
  if (n >= 1e7) return `${fixed(n / 1e6, 1)} millones`;
  if (n >= 1e6) return `${fixed(n / 1e6, 2)} millones`;
  return int(n);
}
// Dólares estadounidenses corrientes. Un billón es un millón de millones; por debajo se cuenta en millones.
export function figUsd(n) {
  if (n == null) return '';
  if (n >= 1e12) return `${fixed(n / 1e12, 2)} billones USD`;
  if (n >= 1e9) return `${int(Math.round(n / 1e8) * 100)} millones USD`;
  if (n >= 1e6) return `${fixed(n / 1e6, 0)} millones USD`;
  return `${int(n)} USD`;
}
export const figArea = (a) => `${a < 10 ? fixed(a, 2) : int(a)} km²`;
export const figKm = (km) => `${int(km)} km`;
export const figKm1 = (km) => (km < 10 ? `${fixed(km, 1)} km` : `${int(km)} km`);
export const figSide = (km) => (km < 1 ? `${int(km * 1000)} m` : `${fixed(km, 1)} km`);
export const figYears = (v) => `${fixed(v, 1)} años`;
export const figPct = (v) => pct(v);
export const figPerKm2 = (text) => `${text} hab./km²`;
// Una coordenada con la letra de su hemisferio: N, S, E y O (oeste).
export function figLat(lat, d = 1) {
  if (Math.abs(lat) < 0.005) return '0°';
  const dd = Math.abs(lat) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lat), dd)}°${lat >= 0 ? 'N' : 'S'}`;
}
export function figLng(lng, d = 1) {
  if (Math.abs(lng) < 0.005) return '0°';
  const dd = Math.abs(lng) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lng), dd)}°${lng >= 0 ? 'E' : 'O'}`;
}
export const figLatLng = ([lat, lng], d = 1) => `${figLat(lat, d)} ${figLng(lng, d)}`;
// «2,4 veces», «24 veces», «1530 veces».
export const figTimes = (r) => (r >= 9.95 ? `${int(r)} veces` : `${fixed(r, 1).replace(/,0$/, '')} veces`);
// Cuánto mayor, en porcentaje: «18 %» o «0,4 %».
export const figMore = (r) => {
  const p = (r - 1) * 100;
  return p >= 0.95 ? pct(Math.round(p), 0) : pct(p, 1);
};

// ---------- Nombres y palabras de todas las páginas ----------

export const siteName = 'World Survey';
export const wordmarkLabel = 'World Survey, ir al juego';
export const mastLabel = 'Atlas';
export const navCountries = 'Países';
export const navPlay = 'Jugar';
export const navLists = 'Listas';
export const navCompare = 'Comparar';
export const navLanguages = 'Idiomas';
export const navCurrencies = 'Monedas';
export const navOrganisations = 'Organizaciones';
export const navLearn = 'Aprender';
export const navAtlas = 'Atlas';
export const navAbout = 'Acerca de';
export const navSiteMap = 'Mapa del sitio';
export const navContact = 'Contacto';
export const navPrivacy = 'Privacidad';
export const navApp = 'App para iPhone';
export const navAllLists = 'Todas las listas';
export const navAllLanguages = 'Todos los idiomas';
export const navAllCurrencies = 'Todas las monedas';
export const navAllOrganisations = 'Todas las organizaciones';
export const navAllCountries = ({ n }) => `Las ${n} fichas de países`;
export const footNote = ({ maker }) => `World Survey, un juego de geografía en un globo 3D. Hecho por ${maker}.`;
export const crumbsLabel = 'Ruta de navegación';
export const sourcesHeading = 'Fuentes';
export const srcWb = 'Banco Mundial';
export const srcWc = 'world-countries';
export const noData = 'Sin datos';
export const noDataLower = 'sin datos';
export const noteSeparator = '; ';
export const colFlag = 'Bandera';
export const colCountry = 'País';
export const colMeasure = 'Indicador';
export const colFigure = 'Cifra';
export const colWorld = 'Mundo';
export const colRegion = 'Región';
export const colRank = 'Puesto';
export const colAreaKm2 = 'Superficie (km²)';
export const sortAZ = 'A–Z';
export const labelCapital = 'Capital';
export const labelPopulation = 'Población';
export const labelArea = 'Superficie';
export const labelNeighbours = 'Vecinos';
export const labelRegion = 'Región';
export const labelLanguages = 'Idiomas';
export const labelCurrency = 'Moneda';
export const labelDemonym = 'Gentilicio';
export const labelCallingCode = 'Prefijo telefónico';
export const labelDomain = 'Dominio de internet';
export const labelIsoCodes = 'Códigos ISO';
export const labelNativeNames = 'Nombre oficial en los idiomas locales';
export const measure_population = 'Población';
export const measure_area = 'Superficie';
export const measure_gdp = 'PIB';
export const measure_gdpPerCapita = 'PIB per cápita';
export const measure_density = 'Densidad de población';
export const measure_lifeExpectancy = 'Esperanza de vida';
export const measure_urbanPct = 'Población urbana';
export const measure_forestPct = 'Superficie forestal';
export const measure_popGrowthPct = 'Crecimiento de la población';
export const measure_internetPct = 'Usuarios de internet';
export const measure_fertility = 'Tasa de fecundidad';
export const measure_neighbours = 'Países limítrofes';
export const rankHtml = ({ rank, of }) => `${rank}.º <small>de ${of}</small>`;
export const rankText = ({ rank, of }) => `puesto ${rank} de ${of}`;
export const rankSmallest = ({ fromBottom }) => (fromBottom === 1 ? 'el más pequeño' : `${fromBottom}.º más pequeño`);
// En español el pie de una bandera lleva siempre «de» con su artículo: «Bandera de los Países Bajos».
export const flagOf = ({ c }) => `Bandera ${de(c)}`;
export const flagOfThe = ({ c }) => `Bandera ${de(c)}`;
export const findOnGlobe = ({ c }) => `Encuentra ${el(c)} en el globo`;
export const pairAnd = ({ a, b }) => and([a.name, b.name]);
export const pairVs = ({ a, b }) => `${a.name} vs. ${b.name}`;
export const waterName = ({ en: name }) => G.waterName(name);
// El gentilicio sale de la tabla en español de la gramática (por código ISO), no del dato en inglés.
export const demonym = ({ iso3 }) => G.demonym(iso3) || '—';
export const mapTitleCountry = ({ c }) => `Mapa de localización ${de(c)}`;
export const mapTitlePair = ({ a, b }) => `Mapa de localización ${de(a)} y ${de(b)}`;
export const mapTitleRegion = ({ n, place }) => `Mapa de los ${n} países ${deRegion(place)}`;

// ---------- Ficha de país: cabecera ----------

export const countryTitle = ({ c, tier }) => tierOf(tier, [': mapa, capital, bandera y datos', ': mapa, capital y datos', ': mapa y datos', ': datos', ''].map((t) => `${c.name}${t} · World Survey`));
export function countryDesc({ c, population, year, area, island, landlocked, neighbours: n, neighbour, place, hasWorldBank, tier }) {
  const facts = [];
  if (c.capital) facts.push(`capital ${c.capital}`);
  if (population != null) facts.push(`${gente(population)} (${year})`);
  facts.push(figArea(area));
  const lead = `${c.name}: ${facts.join(', ')}.`;
  const shape = island ? `Un país insular ${deLugar(place)}.`
    : landlocked ? `Sin salida al mar, con ${n === 1 ? '1 país limítrofe' : `${n} países limítrofes`}.`
    : n ? `${vb(c, 'Limita', 'Limitan')} con ${n === 1 ? el(neighbour) : `${n} países`}.` : '';
  const tails = hasWorldBank
    ? [' Mapa de localización, bandera, clasificaciones y cifras del Banco Mundial; después, encuentra el país en un globo 3D.', ' Mapa, bandera, clasificaciones y datos; después, encuentra el país en un globo 3D.', ' Mapa, bandera y clasificaciones.']
    : [' Mapa de localización, bandera, vecinos y datos; después, encuentra el país en un globo 3D.', ' Mapa, bandera y datos; después, encuentra el país en un globo 3D.', ' Mapa, bandera y datos.'];
  const list = [];
  for (const withShape of [true, false]) for (const t of tails) list.push(`${lead}${withShape && shape ? ` ${shape}` : ''}${t}`);
  list.push(lead);
  return tierOf(tier, list);
}
export const countryShareAlt = ({ c, hasPopulation }) => `${c.name} en una hoja de World Survey: su bandera, un mapa de localización${c.capital ? `, la capital (${c.capital})` : ''}${hasPopulation ? ', la población' : ''} y la superficie`;

// ---------- Ficha de país: bloque de título, mapa y datos básicos ----------

export const countrySheet = ({ n, total, place }) => `Hoja ${n} de ${total} · ${place.regionName}`;
export const countryMapCaption = ({ c, inMap, tiny, hasNeighbours, centre }) => `${c.html}, ${inMap ? `${adj(c, 'rayad')}${tiny ? ` y ${adj(c, 'rodead')} con un círculo` : ''}` : `${adj(c, 'rodead')} con un círculo (demasiado ${adj(c, 'pequeñ')} para los contornos a escala 1:50m de este mapa)`}${c.capitalHtml ? `; un triángulo marca ${c.capitalHtml}` : ''}${hasNeighbours ? '; los países limítrofes, sombreados' : ''}. Proyección ortográfica centrada en <b>${centre}</b>; la escala gráfica es exacta en el centro.`;
export const aboutLabel = ({ c }) => `Acerca ${de(c)}`;
export const quickFacts = 'Datos básicos';

// ---------- Ficha de país: los párrafos (HTML; los países son enlaces) ----------

export const proseIsland = ({ c, place, seed }) => vary(seed, [
  `${El(c, c.html)} ${es(c)} un ${kindOf(c)} insular ${esc(deLugar(place))}.`,
  `${El(c, c.html)} ${es(c)} un ${kindOf(c)} insular ${esc(deLugar(place))}, sin fronteras terrestres.`,
  `${cap(kindOf(c))} insular ${esc(deLugar(place))}, ${el(c, c.html)} no ${vb(c, 'comparte', 'comparten')} frontera terrestre con ningún otro país.`,
]);
export const proseNearestCapital = ({ c, near, km }) => `De los otros 194 países de este atlas, la capital más cercana a ${c.capitalHtml} es ${near.capitalHtml}, ${en(near, near.a)}, a ${int(km)} km.`;
export const proseEnclaved = ({ c, place, neighbour }) => `${El(c, c.html)} ${es(c)} un ${kindOf(c)} sin salida al mar ${esc(deLugar(place))}, rodeado por completo por ${el(neighbour, neighbour.a)}.`;
export const proseLandlocked = ({ c, place, neighbours, seed }) => vary(seed, [
  `${El(c, c.html)} ${es(c)} un ${kindOf(c)} sin salida al mar ${esc(deLugar(place))} que limita con ${los(neighbours, (x) => x.a)}.`,
  `Sin salida al mar, ${el(c, c.html)} ${vb(c, 'está', 'están')} ${esc(enLugar(place))} y ${vb(c, 'tiene', 'tienen')} ${limitrofes(neighbours.length)}: ${los(neighbours, (x) => x.a)}.`,
]);
export const proseNoBorder = ({ c, place, others }) => (others
  ? `${El(c, c.html)} ${es(c)} un ${kindOf(c)} ${esc(deLugar(place))} sin frontera terrestre con ningún otro de los 195 países.`
  : `${El(c, c.html)} ${es(c)} un ${kindOf(c)} ${esc(deLugar(place))} sin fronteras terrestres.`);
export const proseOneNeighbour = ({ c, place, neighbour, seed }) => vary(seed, [
  `${El(c, c.html)} ${es(c)} un ${kindOf(c)} ${esc(deLugar(place))} cuyo único país limítrofe es ${el(neighbour, neighbour.a)}.`,
  `${El(c, c.html)} ${vb(c, 'está', 'están')} ${esc(enLugar(place))}, y su única frontera terrestre es con ${el(neighbour, neighbour.a)}.`,
]);
export const proseBordered = ({ c, place, neighbours, seed }) => vary(seed, [
  `${El(c, c.html)} ${es(c)} un ${kindOf(c)} ${esc(deLugar(place))} que limita con ${los(neighbours, (x) => x.a)}.`,
  `${El(c, c.html)} ${vb(c, 'está', 'están')} ${esc(enLugar(place))} y ${vb(c, 'comparte', 'comparten')} fronteras terrestres con ${los(neighbours, (x) => x.a)}.`,
  `${cap(esc(enLugar(place)))}, ${el(c, c.html)} ${vb(c, 'tiene', 'tienen')} ${limitrofes(neighbours.length)}: ${los(neighbours, (x) => x.a)}.`,
]);
export function alsoBorders({ c, others, sar, subject, html }) {
  const start = subject === 'name' ? `${El(c, nm(c, html))} también ${vb(c, 'limita', 'limitan')}` : `También ${vb(c, 'limita', 'limitan')}`;
  const names = los(others, (x) => nm(x, html));
  return sar ? `${start} con ${names}, sus regiones administrativas especiales.` : `${start} con ${names}.`;
}
export const proseMostNeighbours = ({ tied }) => (tied.length
  ? `Ningún país de este atlas tiene más países limítrofes; ${los(tied, (x) => x.a)} ${tied.length === 1 ? vb(tied[0], 'tiene', 'tienen') : 'tienen'} el mismo número.`
  : 'Ningún país de este atlas tiene más países limítrofes.');
export const proseMoreNeighbours = ({ more }) => `Solo ${more === 1 ? 'un país tiene' : `${count(more)} países tienen`} más países limítrofes.`;
export const proseOutlyingBorders = ({ neighbours }) => `${neighbours.length === 1 ? 'La frontera' : 'Las fronteras'} con ${los(neighbours, (x) => x.a)} ${neighbours.length === 1 ? 'queda' : 'quedan'} lejos de su territorio principal.`;
export const proseBorderOnOutlying = ({ neighbour }) => `La frontera con ${el(neighbour, neighbour.a)} está en una parte ${de(neighbour, neighbour.html)} alejada del territorio principal de ese país.`;
export const proseUndrawnBorders = ({ neighbours }) => `${neighbours.length === 1 ? 'La frontera terrestre' : 'Las fronteras terrestres'} con ${los(neighbours, (x) => x.a)} ${neighbours.length === 1 ? 'es demasiado corta' : 'son demasiado cortas'} para dibujarse a la escala de este mapa.`;
export const proseSizeLargest = ({ area }) => `Su superficie, de ${figArea(area)}, es la mayor del mundo.`;
export const proseSizeTop = ({ area, rank, seed }) => vary(seed, [
  `Su superficie, de ${figArea(area)}, es ${mayorF(rank)} del mundo.`,
  `Con ${figArea(area)}, su superficie es ${mayorF(rank)} de la Tierra.`,
]);
export const proseSizeSmallest = ({ area, fromBottom }) => (fromBottom === 1
  ? `Su superficie, de ${figArea(area)}, es la menor del mundo.`
  : `Su superficie, de ${figArea(area)}, es ${menorF(fromBottom)} de los 195 países.`);
export const proseSizeLargestInRegion = ({ area, place, close }) => `Su superficie, de ${figArea(area)}, es la mayor ${esc(deRegion(place))} y se aproxima a ${lasDe(close, (x) => x.a)}.`;
export const proseSizeSmallestInRegion = ({ area, place }) => `Su superficie, de ${figArea(area)}, es la menor ${esc(deRegion(place))}.`;
export const proseSize = ({ area, rank, regionRank, regionOf, place, close, seed }) => vary(seed, [
  `Su superficie, de ${figArea(area)}, ocupa el puesto ${rank} de 195 y se aproxima a ${lasDe(close, (x) => x.a)}.`,
  `Su superficie, de ${figArea(area)}, ocupa el puesto ${rank} del mundo y el ${regionRank} de ${regionOf} ${esc(enRegion(place))}.`,
  `Con ${figArea(area)}, su superficie es parecida a ${lasDe(close, (x) => x.a)} y ocupa el puesto ${rank} de 195.`,
]);
export const prosePopNone = ({ c }) => `El Banco Mundial no publica cifras de población ni económicas sobre ${el(c, c.html)}, así que aquí ${vb(c, 'queda', 'quedan')} fuera de esas clasificaciones.`;
export const prosePopTop = ({ c, rank, population, year }) => `${El(c, c.html)} ${vb(c, 'tiene', 'tienen')} ${rank === 1 ? 'la mayor población' : `la ${ordF(rank)} mayor población`} del mundo: ${gente(population)} en ${year}, según el Banco Mundial.`;
export const prosePopMostInRegion = ({ population, year, place }) => `Con ${gente(population)} en ${year}, su población es la mayor ${esc(deRegion(place))}.`;
export const prosePopLeastInRegion = ({ population, year, place }) => `Con ${gente(population)} en ${year}, su población es la menor ${esc(deRegion(place))}.`;
export const prosePopSmall = ({ c, population, year, fromBottom, of, seed }) => vary(seed, [
  fromBottom <= 10
    ? `Su población era de ${gente(population)} en ${year} (Banco Mundial), ${menorF(fromBottom)} de los ${of} países con datos.`
    : `Su población era de ${gente(population)} en ${year} (Banco Mundial): solo ${fromBottom - 1} de los ${of} países con datos tienen menos.`,
  `${population >= 1e6 ? 'Unos ' : ''}${gente(population, 'personas')} vivían ${en(c, c.html)} en ${year}, según el Banco Mundial; ${fromBottom - 1 === 0 ? 'ningún país tiene menos' : `solo ${fromBottom - 1 === 1 ? 'un país tiene' : `${count(fromBottom - 1)} países tienen`} menos`}.`,
]);
export const prosePop = ({ c, population, year, rank, of, regionRank, regionOf, place, seed }) => vary(seed, [
  `${population >= 1e6 ? 'Unos ' : ''}${gente(population, 'personas')} vivían ${en(c, c.html)} en ${year}, según el Banco Mundial: puesto ${rank} de ${of} países.`,
  `El Banco Mundial cuenta ${gente(population)} en ${year}: puesto ${rank} de ${of} en el mundo y ${regionRank} de ${regionOf} ${esc(enRegion(place))}.`,
  `Su población era de ${gente(population)} en ${year} (Banco Mundial): puesto ${rank} de ${of}.`,
]);
const densityText = (d) => (d >= 10 ? int(d) : fixed(d, 1));
export const proseDensityTop = ({ density, rank, of }) => `Eso supone ${densityText(density)} habitantes por km², ${rank === 1 ? 'la densidad más alta' : `la ${ordF(rank)} densidad más alta`} de los ${of}.`;
export const proseDensityLow = ({ density, lower }) => (lower === 0
  ? `Con ${densityText(density)} habitantes por km², ningún país está menos densamente poblado.`
  : `Con ${densityText(density)} habitantes por km², solo ${lower === 1 ? 'un país está menos densamente poblado' : `${count(lower)} países están menos densamente poblados`}.`);
export const proseDensity = ({ density, seed }) => vary(seed, [
  `Eso equivale a ${densityText(density)} habitantes por km².`,
  `En promedio, en cada km² viven ${densityText(density)} personas.`,
  `La densidad es de ${densityText(density)} habitantes por km².`,
]);
export const proseUrbanTop = ({ value, year, of }) => `Su población urbana, el ${pct(value)} en ${year}, es la proporción más alta de los ${of}.`;
export const proseUrbanMinority = ({ value, year }) => `La mayoría de la población vive fuera de las zonas urbanas: la población urbana era el ${pct(value)} en ${year}.`;
export const proseUrban = ({ value, year, seed }) => vary(seed, [
  `El ${pct(value)} de la población vivía en zonas urbanas en ${year}.`,
  `La población urbana era el ${pct(value)} del total en ${year}.`,
]);
export const proseShrinking = ({ value, year }) => `La población se redujo un ${pct(value, 2)} en ${year}.`;
export const proseGrowthTop = ({ value, year, rank, of }) => `La población creció un ${pct(value, 2)} en ${year}, ${rank === 1 ? 'el mayor crecimiento' : `el ${ordM(rank)} mayor crecimiento`} de los ${of}.`;
export function proseGdpPerCapita({ value, year, rank, of, regionRank, regionOf, place, seed }) {
  const regionTxt = regionRank === 1 ? `el más alto ${esc(deRegion(place))}` : regionRank === regionOf ? `el más bajo ${esc(deRegion(place))}` : `puesto ${regionRank} de ${regionOf} ${esc(enRegion(place))}`;
  return vary(seed, [
    `El PIB per cápita fue de ${dolares(value)} en ${year} (Banco Mundial, dólares corrientes): puesto ${rank} de ${of} y ${regionTxt}.`,
    `En ${year}, el PIB per cápita se situó en ${dolares(value)} corrientes: puesto ${rank} de ${of} en el mundo, ${regionTxt}.`,
  ]);
}
export const proseGdpPerCapitaNone = ({ c }) => `El Banco Mundial no tiene cifra de PIB per cápita para ${el(c, c.html)}.`;
export function proseLifeExpectancy({ value, year, rank, of, regionRank, place, seed }) {
  const lower = of - rank;
  const ext = rank <= 10 ? `, ${rank === 1 ? 'la más alta' : `la ${ordF(rank)} más alta`} de los ${of}`
    : lower < 10 ? (lower === 0 ? `, la más baja de los ${of}` : `; solo ${lower === 1 ? 'un país la tiene' : `${count(lower)} países la tienen`} más baja`)
    : regionRank === 1 ? `, la más alta ${esc(deRegion(place))}` : '';
  return vary(seed, [
    `La esperanza de vida al nacer era de ${fixed(value, 1)} años en ${year}${ext}.`,
    `Quienes nacieron en ${year} tenían una esperanza de vida de ${fixed(value, 1)} años${ext}.`,
  ]);
}
export const proseFertility = ({ value, year }) => `La tasa de fecundidad era de ${fixed(value, 2)} hijos por mujer en ${year}.`;
export const proseForest = ({ value, year }) => (value === 0 ? `El Banco Mundial no registra superficie forestal (${year}).` : `Los bosques cubren el ${pct(value)} de su territorio (${year}).`);
export const proseInternet = ({ value, year }) => `El ${pct(value)} de la población usaba internet en ${year}.`;
const STALE_LABEL = { population: 'población', gdp: 'PIB', lifeExpectancy: 'esperanza de vida', gdpPerCapita: 'PIB per cápita', urbanPct: 'población urbana', forestPct: 'superficie forestal', popGrowthPct: 'crecimiento de la población', internetPct: 'uso de internet', fertility: 'tasa de fecundidad' };
export function proseStale({ items, minYear }) {
  const one = items.length === 1;
  const parts = items.map(({ key, year }) => `${STALE_LABEL[key] ?? key} (${year})`);
  return one
    ? `La última cifra del Banco Mundial sobre ${parts[0]} es anterior a ${minYear}, así que aparece en la tabla con su año, pero aquí no se clasifica ni se compara.`
    : `Las últimas cifras del Banco Mundial sobre ${and(parts)} son anteriores a ${minYear}, así que aparecen en la tabla con su año, pero aquí no se clasifican ni se comparan.`;
}
export function hemispheres({ c, subject, ns, ew, antimeridian, html }) {
  // El sujeto y su verbo: «Su territorio principal se extiende», «Se extienden», «Los Países Bajos se extienden».
  const s = (one, many) => (subject === 'landmass' ? `Su territorio principal ${one}` : subject === 'it' ? cap(vb(c, one, many)) : `${El(c, nm(c, html))} ${vb(c, one, many)}`);
  const spans = [];
  if (ns.length === 2) spans.push('del ecuador');
  if (ew.length === 2) spans.push(antimeridian ? 'del meridiano 180' : 'del meridiano de Greenwich');
  if (!spans.length) return `${s('se encuentra', 'se encuentran')} por completo en los hemisferios ${hemi(ns[0])} y ${hemi(ew[0])}.`;
  if (spans.length === 2) return `${s('se extiende', 'se extienden')} a ambos lados ${spans[0]} y ${spans[1]}.`;
  return `${s('se extiende', 'se extienden')} a ambos lados ${spans[0]}, en el hemisferio ${hemi(ns.length === 1 ? ns[0] : ew[0])}.`;
}
export const proseHemispheresExtra = ({ extra }) => `Sus territorios alejados alcanzan también ${extra.length > 1 ? `los hemisferios ${and(extra.map(hemi))}` : `el hemisferio ${hemi(extra[0])}`}.`;
export const proseSpan = ({ south, north, km, seed }) => vary(seed, [
  `Entre ${figLat(south)} y ${figLat(north)}, su territorio principal abarca unos ${int(km)} km de norte a sur.`,
  `De norte a sur, su territorio principal mide unos ${int(km)} km, entre ${figLat(south)} y ${figLat(north)}.`,
]);
export const proseAntipodeLand = ({ c, land }) => `El punto antípoda de ${c.capitalHtml}, justo al otro lado de la Tierra, cae en tierra firme: ${en(land, land.a)}.`;
export function proseAntipodeWater({ c, water, km, land, seed }) {
  const sea = water ? esc(G.inWater(water)) : 'en mar abierto';
  return vary(seed, [
    `El punto situado al otro lado de la Tierra desde ${c.capitalHtml} está ${sea}, a unos ${int(km)} km de la tierra más cercana: ${el(land, land.a)}.`,
    `El punto antípoda de ${c.capitalHtml} está ${sea}, a unos ${int(km)} km ${de(land, land.a)}, la tierra más cercana.`,
  ]);
}

// ---------- Ficha de país: en comparación ----------

export const compareHeading = 'En comparación';
export const compareSub = ({ place, n }) => `${place.regionName}: ${n} países`;
export const compareCaption = 'Los puestos se cuentan desde el valor más alto (1.º) entre los países con datos; los valores iguales comparten puesto.';
export const srcWorldBank = ({ year, usd, stale, minYear }) => `${year}, Banco Mundial${usd ? ', dólares corrientes' : ''}${stale ? `; anterior a ${minYear}, sin clasificar` : ''}`;
export const srcDensity = ({ year }) => `población de ${year}, Banco Mundial; superficie, world-countries`;
export const srcNeighbours = ({ others }) => `world-countries; entre los 195${others.length ? `; limita también con ${others.map((x) => x.name).join(', ')}` : ''}`;
export const figDensity = (d) => `${densityText(d)} hab./km²`;
export const closestArea = 'Superficie más parecida';
export const closestPopulation = 'Población más parecida';

// ---------- Ficha de país: vecinos ----------

export const neighboursHeading = 'Vecinos';
export const neighboursSub = ({ n, others }) => (n
  ? `${n} ${n === 1 ? 'país' : 'países'} por tierra${others ? ` y ${others === 1 ? 'otro territorio' : `otros ${others} territorios`}` : ''}, primero la capital más cercana`
  : others ? `${others === 1 ? 'un territorio' : `${others} territorios`} por tierra` : 'ninguno por tierra');
export const nbCapitals = ({ from, to, measured }) => `De ${from} a ${to}${measured ? ', de capital a capital' : ''}`;
export const nbNoSheet = 'sin hoja propia: no es uno de los 195 países de este atlas';
export const nbTooShort = 'frontera demasiado corta para dibujarla a la escala 1:50m de este mapa';
export const nbOutlyingSelf = ({ c }) => `la frontera queda lejos del territorio principal ${de(c, c.html)}`;
export const nbOutlyingOther = ({ c }) => `la frontera es con una parte alejada ${de(c, c.html)}`;
export const nbOthersNote = ({ c, others, sar }) => `${alsoBorders({ c, others, sar, subject: 'name', html: true })} ${others.length === 1 ? 'Aparece aquí, pero no se cuenta ni se clasifica como vecino' : 'Aparecen aquí, pero no se cuentan ni se clasifican como vecinos'}.`;
export const nbNone = 'Sin fronteras terrestres. Las capitales más cercanas:';

// ---------- Ficha de país: en qué lugar del mundo ----------

export const whereHeading = 'En qué lugar del mundo';
export const whereSub = 'territorio principal';
export const whereHemispheres = 'Hemisferios';
export const whereNorth = 'Latitud más al norte';
export const whereSouth = 'Latitud más al sur';
export const whereWest = 'Longitud más al oeste';
export const whereEast = 'Longitud más al este';
export const whereSpan = 'De norte a sur';
export const whereAntipode = ({ c }) => `Antípoda de ${c.capitalHtml ? c.capitalHtml : 'la capital'}`;
export const whereHemisphereList = ({ main, extra }) => `${cap(and(main.map(hemi)))}${extra.length ? `<br><span class="yr">territorios alejados, también: ${and(extra.map(hemi))}</span>` : ''}`;
export const whereAbout = ({ km }) => `unos <span class="num">${int(km)} km</span>`;
export const whereAntipodeLand = ({ land }) => `en tierra firme, ${en(land, land.a)}`;
export const whereAntipodeWater = ({ water, km, land }) => `${water ? esc(G.inWater(water)) : 'en mar abierto'}, a unos <span class="num">${int(km)} km</span> de la tierra más cercana (${land.a})`;

// ---------- Ficha de país: preguntas (texto; el JSON-LD de FAQPage lo repite palabra por palabra) ----------

export const faqHeading = 'Preguntas';
export const faqSub = 'respondidas con las cifras de esta hoja';
export const faqName = ({ c }) => `Preguntas sobre ${el(c)}`;
export const faqWhereQ = ({ c }) => `¿Dónde ${vb(c, 'está', 'están')} ${el(c)}?`;
export const faqCapitalQ = ({ c }) => `¿Cuál es la capital ${de(c)}?`;
export const faqPopulationQ = ({ c }) => `¿Cuántos habitantes ${vb(c, 'tiene', 'tienen')} ${el(c)}?`;
export const faqSizeQ = ({ c }) => `¿Qué superficie ${vb(c, 'tiene', 'tienen')} ${el(c)}?`;
export const faqBordersQ = ({ c }) => `¿Con qué países ${vb(c, 'limita', 'limitan')} ${el(c)}?`;
export const faqLanguagesQ = ({ c }) => `¿Qué idiomas se hablan ${en(c)}?`;
export const faqCurrencyQ = ({ c }) => `¿Qué moneda se usa ${en(c)}?`;
export function faqWhereA({ c, place, island, neighbours: n, hemispheres: h }) {
  const partOf = F.lower(placeName(place)).includes(F.lower(place.regionName)) ? '' : `, que forma parte ${deRegion(place)}`;
  const first = island ? `${El(c)} ${es(c)} un país insular ${deLugar(place)}${partOf}.`
    : n ? `${El(c)} ${vb(c, 'está', 'están')} ${enLugar(place)}${partOf}, y ${vb(c, 'tiene', 'tienen')} ${limitrofes(n)}.`
    : `${El(c)} ${vb(c, 'está', 'están')} ${enLugar(place)}${partOf}, y no ${vb(c, 'tiene', 'tienen')} frontera terrestre con ningún otro de los 195 países de este atlas.`;
  return `${first} ${h}`;
}
export const faqCapitalA = ({ c, at }) => `La capital ${de(c)} es ${c.capital}${at ? `, en ${at}` : ''}.`;
export function faqPopulationA({ c, population, year, rank, fromBottom, of, stale, minYear }) {
  const tail = rank
    ? (rank === 1 ? ` Es la mayor población de los ${of} países con datos.`
      : fromBottom <= 10 ? ` Es ${menorF(fromBottom)} población de los ${of} países con datos.`
      : rank <= 10 ? ` Es ${mayorF(rank)} población de los ${of} países con datos.`
      : ` Por población, ${vb(c, 'ocupa', 'ocupan')} el puesto ${rank} de los ${of} países con datos.`)
    : stale ? ` La cifra es anterior a ${minYear}, así que aquí no se clasifica.` : '';
  return `${El(c)} ${vb(c, 'tenía', 'tenían')} ${int(population)} habitantes en ${year}, según el Banco Mundial.${tail}`;
}
export function faqSizeA({ c, area, rank, fromBottom, of, near, nearArea }) {
  const place = rank === 1 ? `, la mayor de los ${of} países de este atlas`
    : fromBottom <= 10 ? `, ${menorF(fromBottom)} de los ${of} países de este atlas`
    : rank <= 10 ? `, ${mayorF(rank)} de los ${of} países de este atlas`
    : `: puesto ${rank} de los ${of} países de este atlas`;
  const close = near ? ` La superficie más parecida es la ${de(near)}, con ${figArea(nearArea)} (ambas proceden de world-countries).` : '';
  return `${El(c)} ${vb(c, 'tiene', 'tienen')} una superficie de ${figArea(area)}${place}.${near ? '' : ' La superficie procede de world-countries.'}${close}`;
}
export function faqBordersA({ c, neighbours, island, near, km, far, also }) {
  const n = neighbours.length;
  let a;
  if (n > 1) a = `${El(c)} ${vb(c, 'comparte', 'comparten')} fronteras terrestres con ${count(n)} países: ${los(neighbours)}.`;
  else if (n === 1) a = `${El(c)} ${vb(c, 'tiene', 'tienen')} un solo país limítrofe: ${el(neighbours[0])}.`;
  else {
    const nearest = near ? ` La capital más cercana a ${c.capital} es ${near.capital}, ${en(near)}, a ${int(km)} km.` : '';
    a = island ? `Con ninguno: ${el(c)} ${es(c)} un país insular sin fronteras terrestres.${nearest}`
      : `Ninguno de los 195 países de este atlas comparte frontera terrestre con ${el(c)}.${nearest}`;
  }
  const outlying = far.length ? ` ${far.length === 1 ? 'La frontera' : 'Las fronteras'} con ${los(far)} ${far.length === 1 ? 'queda' : 'quedan'} lejos de su territorio principal.` : '';
  return `${a}${outlying}${also ? ` ${also}` : ''}`;
}
export const faqLanguagesA = ({ c, languages }) => `El conjunto de datos world-countries recoge ${languages.length === 1 ? 'un idioma' : `${count(languages.length)} idiomas`} para ${el(c)}: ${and(languages)}.`;
// Una sola moneda se dice con «se llama», que no pide artículo (el euro, la libra): los nombres llegan sin género.
export function faqCurrencyA({ c, currencies }) {
  const cur = currencies.map((x) => `${x.name} (${x.code})`);
  return cur.length === 1
    ? `La moneda ${de(c)} es ${G.currencyArticle(currencies[0].name)} ${cur[0]}, según el conjunto de datos world-countries.`
    : `El conjunto de datos world-countries recoge ${count(cur.length)} monedas para ${el(c)}: ${and(cur)}.`;
}

// ---------- Ficha de país: más, paginación y fuentes ----------

export const moreHeading = ({ c }) => `Más sobre ${el(c)}`;
export const moreSub = 'comparar, clasificar, aprender, jugar';
export const moreCompare = 'Comparar con un vecino';
export const moreLists = 'Ver en las listas';
export const moreLearn = 'Aprender';
export const moreQuiz = 'Ponte a prueba';
export const moreLearnText = ({ c, href, number, total, lesson, classmates }) => `La <a href="${href}">lección ${number} de ${total}: ${lesson}</a> del curso de campo trata ${de(c, c.html)}${classmates.length ? `, junto con ${los(classmates, (x) => x.a)}` : ''}: dónde está cada país, su bandera y su capital.`;
export const pagerLabel = 'Más países';
export const pagerPrev = 'Hoja anterior';
export const pagerNext = 'Hoja siguiente';
export const countrySrcBoundaries = 'Fronteras y mapa: <a href="https://www.naturalearthdata.com/">Natural Earth</a> 1:50m Admin 0 Countries, a través de world-atlas 2.0.2 <span>(dominio público; empaquetado con licencia ISC)</span>; nombres de mares y océanos: Natural Earth 1:50m marine areas <span>(dominio público)</span>.';
export const countrySrcNames = 'Nombres, nombre oficial, idiomas, monedas, prefijo telefónico, dominio, gentilicio, superficie y fronteras terrestres: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>.';
export const countrySrcNamesLocal = ({ cldr, date, peaks }) => `Idiomas, monedas, prefijo telefónico, dominio, superficie y fronteras terrestres: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>. Nombres en español: países, regiones, idiomas y monedas de <a href="https://cldr.unicode.org/">Unicode CLDR${cldr ? ` ${cldr}` : ''}</a> <span>(Unicode License v3)</span>; nombres oficiales de world-countries; capitales${peaks ? ' y puntos más altos' : ''} de las etiquetas de <a href="https://www.wikidata.org/">Wikidata</a> <span>(CC0 1.0)</span>${date ? `, consultadas el ${F.date(date)}` : ''}. El gentilicio${peaks ? '' : ', los nombres de los puntos más altos'}, los nombres de mares y océanos en español y algunos nombres de uso corriente son de World Survey.`;
export const countrySrcCapital = ({ wikidata }) => `Posición de la capital: ${wikidata ? 'Wikidata (CC0 1.0)' : 'Natural Earth 1:10m populated places (dominio público)'}.`;
export const countrySrcWorldBank = ({ years }) => `Población, PIB, PIB per cápita, esperanza de vida, población urbana, superficie forestal, crecimiento de la población, usuarios de internet y fecundidad: <a href="https://data.worldbank.org/">Indicadores del desarrollo mundial del Banco Mundial</a>, último valor de cada indicador (${years}) <span>(<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</span>.`;
export const countrySrcWorldBankNone = ({ c }) => `Indicadores del desarrollo mundial del Banco Mundial: sin valores para ${el(c, c.html)} <span>(CC BY 4.0)</span>.`;
export const countrySrcFlag = 'Bandera: <a href="https://github.com/lipis/flag-icons">flag-icons 7.6.0</a> <span>(MIT)</span>.';
export const countrySrcRetrieved = ({ date }) => `Consultado el ${F.date(date)}. Los puestos, la densidad, las distancias, los hemisferios, los extremos y el punto antípoda los calcula World Survey a partir de estas fuentes; los puestos comparan el último valor de cada país, así que los años pueden diferir.`;

// ---------- Páginas de región e índice de países ----------

export const regionTitle = ({ place, tier }) => tierOf(tier, [`Países de ${place.regionName}: mapa, capitales y datos · World Survey`, `${place.regionName}: países, mapa y capitales · World Survey`]);
export const regionDesc = ({ place, n, largest, populous }) => `Los ${n} países ${deRegion(place)} en un solo mapa, con capitales, población y superficie. El más grande: ${largest.name}; el más poblado: ${populous.name}. Después, juega al quiz ${deRegion(place)}.`;
export const regionSheet = ({ n }) => `Hoja regional · ${n} países`;
export const regionDeck = ({ place, n }) => `Los ${n} países ${deRegion(place)}: mapa, capitales, población y superficie`;
export const regionMapCaption = ({ place, n, centre }) => `Los ${n} países ${esc(deRegion(place))}, sombreados y perfilados; los Estados pequeños, rodeados con un círculo. Proyección ortográfica centrada en <b>${centre}</b>; la escala gráfica es exacta en el centro.`;
export const regionLead = ({ place, n, subregions, area }) => `${place.regionName} tiene ${n} de los 195 países de este atlas, repartidos en ${subregions.length === 1 ? 'una subregión' : `${subregions.length} subregiones`}: ${and(subregions.map((s) => `${s.a} (${s.n})`))}. Juntos suman ${int(area)} km².`;
export const regionExtremes = ({ largest, largestArea, smallest, smallestArea, most, mostPop, mostYear, fewest, fewestPop }) => `Por superficie, el más grande ${es(largest)} ${el(largest, largest.a)} (${figArea(largestArea)}) y el más pequeño, ${el(smallest, smallest.a)} (${figArea(smallestArea)}). El más poblado ${es(most)} ${el(most, most.a)}, con ${gente(mostPop)} en ${mostYear}; el menos poblado con datos del Banco Mundial, ${el(fewest, fewest.a)}, con ${gente(fewestPop)}.`;
export function regionShape({ n, landlocked, islands }) {
  if (landlocked.length === n) return `Ninguno de los ${count(n)} países tiene salida al mar.`;
  if (islands.length === n) return `Los ${count(n)} son países insulares sin fronteras terrestres.`;
  const shape = [];
  if (landlocked.length) shape.push(`${landlocked.length} no ${landlocked.length === 1 ? 'tiene' : 'tienen'} salida al mar${landlocked.length <= 8 ? ` (${and(landlocked.map((x) => x.a))})` : ''}`);
  if (islands.length) shape.push(`${islands.length} ${islands.length === 1 ? 'es un país insular' : 'son países insulares'} sin fronteras terrestres${islands.length <= 8 ? ` (${and(islands.map((x) => x.a))})` : ''}`);
  return `De los ${n}, ${shape.join(' y ')}.`;
}
export const regionTableCaption = 'Población: Banco Mundial, último valor (el año va bajo cada cifra), CC BY 4.0. Superficie y capitales: world-countries (ODbL 1.0).';
export const regionLearnHeading = 'Aprende y juega';
export const regionLearnSub = ({ lessons, quizzes }) => `${lessons} ${plural(lessons, 'lección', 'lecciones')}, ${quizzes} ${plural(quizzes, 'juego', 'juegos')}`;
export const regionLessons = ({ n }) => `: ${n} ${plural(n, 'lección', 'lecciones')}`;
export const regionLesson = ({ number, countries }) => `Lección ${number} · ${countries}`;
export const regionQuizzes = 'Juegos';
export const regionRank = 'Qué puesto ocupan sus países';
export const regionCompare = 'Compara países vecinos';
export const regionsLabel = 'Regiones';
export const regionOthers = 'Otras regiones';
export const regionMapNames = 'Nombres de países';
export const regionMapInfo = 'Detalles del mapa';
export const regionOpenAtlas = 'Abrir el atlas';
export const countriesOf = ({ place }) => `Países ${deRegion(place)}`;
export const countriesOfThe = ({ place }) => `Países ${deRegion(place)}`;
export const indexTitle = 'Países del mundo por región y de la A a la Z · World Survey';
export const indexDesc = ({ regions }) => `Los 195 países por región: ${regions.map((r) => `${r.name} ${r.n}`).join(', ')}. Cada uno tiene mapa de localización, bandera, capital, vecinos y datos.`;
export const indexSheet = 'Índice de hojas · 195 países';
export const indexRegions = '5 regiones · 24 subregiones';
export const indexH1 = 'Países del mundo';
export const indexDeck = 'Una hoja para cada país: mapa de localización, bandera, capital, vecinos y comparación con los demás';
export const indexLead = 'Este atlas abarca 195 países: los 193 Estados miembros de las Naciones Unidas más los dos Estados observadores de la ONU, la Ciudad del Vaticano y Palestina. Cada hoja tiene un mapa de localización, la bandera, los datos básicos, las cifras del Banco Mundial con su año (cuando el Banco Mundial las publica) y un enlace para buscar el país en el globo de World Survey.';

export const indexJump = 'En esta página';
export const indexByRegion = 'Países por región';
export const indexAZ = 'Países de la A a la Z';
export const indexTopics = 'Países por tema';

// ---------- Páginas de subregión ----------

export const subregionTitle = ({ place, tier }) => tierOf(tier, [`Países ${deRegion(place)}: mapa y capitales · World Survey`, `${place.regionName}: países y capitales · World Survey`]);
export const subregionDesc = ({ place, n, largest, populous, tier }) => tierOf(tier, [
  `Los ${n} países ${deRegion(place)} en un solo mapa, con banderas, capitales, población y superficie. ${largest.name === populous.name ? `El más grande y el más poblado: ${largest.name}` : `El más grande: ${largest.name}; el más poblado: ${populous.name}`}.`,
  `Los ${n} países ${deRegion(place)} en un solo mapa, con banderas, capitales, población y superficie.`,
]);
export const subregionLead = ({ place, parent, n, countries, area }) => `${cap(esc(G.nomPlace(place.region, place.regionName)))} (${parent.a}) tiene ${n} de los 195 países de este atlas: ${los(countries, (x) => x.a)}. Juntos suman ${int(area)} km².`;
export const subregionSheet = ({ n }) => `Hoja subregional · ${n} países`;
export const subregionNote = 'El reparto de los países en subregiones sigue world-countries, la tabla abierta de países en la que se basa este atlas. Las Naciones Unidas y otras fuentes agrupan algunos países de otra manera.';
export const subregionLessons = 'Lecciones con estos países';
export const subregionsOf = ({ place }) => `Subregiones ${deRegion(place)}`;
export const subregionOthers = ({ place }) => `Otras partes ${deRegion(place)}`;
export const openOnGlobe = ({ place }) => `Ver ${G.nomPlace(place.region, place.regionName)} en el globo`;

// ---------- El buscador de la cabecera ----------

export const findLabel = 'Buscar un país';
export const findPlaceholder = 'País, capital o región';
export const findNone = 'Sin resultados.';
export const findClose = 'Cerrar';
export const findCapital = ({ c }) => `Capital ${de(c)}`;
export const findKind_region = 'Región';
export const findKind_subregion = 'Subregión';
export const findKind_list = 'Lista';
export const findKind_language = 'Idioma';
export const findKind_currency = 'Moneda';
export const findKind_organisation = 'Organización';

// ---------- Datos: grupos, fuentes y un juego de entradas por dato ----------

export const group_people = 'Población';
export const group_economy = 'Economía';
export const group_land = 'Territorio y energía';
export const group_connectivity = 'Conectividad';
export const group_governance = 'Gobernanza';
export const group_geography = 'Geografía';
export const group_core = 'Países';
export const srcShort_wdi = 'Banco Mundial';
export const srcShort_wgi = 'Banco Mundial';
export const srcShort_wikidata = 'Wikidata';
export const srcShort_encyclopedia = 'Banco Mundial';

// Por dato: factRow_ (la etiqueta en la ficha), factListName_ (nombre y h1 de su clasificación), factDeck_
// (la línea bajo ese h1), factBy_ («clasificados por…»), factMost_ («X tiene … de los N países»), factTh_
// (la cabecera de la columna), factWhat_ (qué mide), factFig_ (un valor con su unidad) y factCell_ (el valor solo).
const score = (v) => `${fixed(v, 1)} sobre 100`;
const govList = (lower) => `Países por ${lower}`;
const govBy = (lower) => `puntuación de gobernanza en ${lower}`;
const govMost = (lower) => `la puntuación más alta en ${lower}`;
const govDeck = (lower) => `Puntuación de gobernanza del Banco Mundial en ${lower}, de 0 a 100, de mayor a menor`;

export const factRow_lifeExpectancyMale = 'Esperanza de vida, hombres';
export const factListName_lifeExpectancyMale = 'Países por esperanza de vida de los hombres';
export const factBy_lifeExpectancyMale = 'esperanza de vida al nacer de los hombres';
export const factMost_lifeExpectancyMale = 'la mayor esperanza de vida de los hombres';
export const factDeck_lifeExpectancyMale = 'Esperanza de vida al nacer de los hombres, en años, de mayor a menor';
export const factTh_lifeExpectancyMale = 'Años';
export const factWhat_lifeExpectancyMale = 'La esperanza de vida al nacer es el número de años que viviría un niño recién nacido si las tasas de mortalidad de su año de nacimiento se mantuvieran iguales durante toda su vida.';
export const factFig_lifeExpectancyMale = (v) => `${fixed(v, 1)} años`;
export const factCell_lifeExpectancyMale = (v) => fixed(v, 1);

export const factRow_lifeExpectancyFemale = 'Esperanza de vida, mujeres';
export const factListName_lifeExpectancyFemale = 'Países por esperanza de vida de las mujeres';
export const factBy_lifeExpectancyFemale = 'esperanza de vida al nacer de las mujeres';
export const factMost_lifeExpectancyFemale = 'la mayor esperanza de vida de las mujeres';
export const factDeck_lifeExpectancyFemale = 'Esperanza de vida al nacer de las mujeres, en años, de mayor a menor';
export const factTh_lifeExpectancyFemale = 'Años';
export const factWhat_lifeExpectancyFemale = 'La esperanza de vida al nacer es el número de años que viviría una niña recién nacida si las tasas de mortalidad de su año de nacimiento se mantuvieran iguales durante toda su vida.';
export const factFig_lifeExpectancyFemale = (v) => `${fixed(v, 1)} años`;
export const factCell_lifeExpectancyFemale = (v) => fixed(v, 1);

export const factRow_birthRate = 'Tasa de natalidad';
export const factListName_birthRate = 'Países por tasa de natalidad';
export const factBy_birthRate = 'tasa bruta de natalidad';
export const factMost_birthRate = 'la tasa de natalidad más alta';
export const factDeck_birthRate = 'Nacidos vivos en un año por cada 1000 habitantes, de mayor a menor';
export const factTh_birthRate = 'Por 1000 hab.';
export const factWhat_birthRate = 'La tasa bruta de natalidad es el número de nacidos vivos en un año por cada 1000 habitantes.';
export const factFig_birthRate = (v) => `${fixed(v, 1)} nacimientos por cada 1000 habitantes`;
export const factCell_birthRate = (v) => fixed(v, 1);

export const factRow_deathRate = 'Tasa de mortalidad';
export const factListName_deathRate = 'Países por tasa de mortalidad';
export const factBy_deathRate = 'tasa bruta de mortalidad';
export const factMost_deathRate = 'la tasa de mortalidad más alta';
export const factDeck_deathRate = 'Defunciones en un año por cada 1000 habitantes, de mayor a menor';
export const factTh_deathRate = 'Por 1000 hab.';
export const factWhat_deathRate = 'La tasa bruta de mortalidad es el número de defunciones en un año por cada 1000 habitantes. No está ajustada por edad, así que una población más envejecida tiene una tasa más alta.';
export const factFig_deathRate = (v) => `${fixed(v, 1)} defunciones por cada 1000 habitantes`;
export const factCell_deathRate = (v) => fixed(v, 1);

export const factRow_femalePct = 'Mujeres en la población';
export const factListName_femalePct = 'Países por proporción de mujeres';
export const factBy_femalePct = 'proporción de mujeres en la población';
export const factMost_femalePct = 'la mayor proporción de mujeres';
export const factDeck_femalePct = 'Mujeres y niñas como porcentaje de la población total, de mayor a menor';
export const factTh_femalePct = '% de mujeres';
export const factWhat_femalePct = 'La cifra es el porcentaje de mujeres y niñas de todas las edades en la población total.';
export const factFig_femalePct = (v) => pct(v);
export const factCell_femalePct = (v) => fixed(v, 1);

export const factRow_age0to14Pct = 'Menores de 15 años';
export const factListName_age0to14Pct = 'Países por proporción de menores de 15 años';
export const factBy_age0to14Pct = 'proporción de la población menor de 15 años';
export const factMost_age0to14Pct = 'la mayor proporción de menores de 15 años';
export const factDeck_age0to14Pct = 'Personas de 0 a 14 años como porcentaje de la población total, de mayor a menor';
export const factTh_age0to14Pct = '% menores de 15';
export const factWhat_age0to14Pct = 'La cifra es el porcentaje de personas de 0 a 14 años en la población total.';
export const factFig_age0to14Pct = (v) => pct(v);
export const factCell_age0to14Pct = (v) => fixed(v, 1);

export const factRow_age65plusPct = 'De 65 años o más';
export const factListName_age65plusPct = 'Países por población de 65 años o más';
export const factBy_age65plusPct = 'proporción de la población de 65 años o más';
export const factMost_age65plusPct = 'la mayor proporción de personas de 65 años o más';
export const factDeck_age65plusPct = 'Personas de 65 años o más como porcentaje de la población total, de mayor a menor';
export const factTh_age65plusPct = '% de 65 o más';
export const factWhat_age65plusPct = 'La cifra es el porcentaje de personas de 65 años o más en la población total.';
export const factFig_age65plusPct = (v) => pct(v);
export const factCell_age65plusPct = (v) => fixed(v, 1);

export const factRow_unemploymentPct = 'Desempleo';
export const factListName_unemploymentPct = 'Países por tasa de desempleo';
export const factBy_unemploymentPct = 'tasa de desempleo';
export const factMost_unemploymentPct = 'la tasa de desempleo más alta';
export const factDeck_unemploymentPct = 'Personas desempleadas como porcentaje de la población activa, de mayor a menor';
export const factTh_unemploymentPct = '% de desempleo';
export const factWhat_unemploymentPct = 'El desempleo es la parte de la población activa que no tiene trabajo, pero está disponible para trabajar y lo busca. Las cifras son estimaciones modelizadas por la Organización Internacional del Trabajo.';
export const factFig_unemploymentPct = (v) => pct(v);
export const factCell_unemploymentPct = (v) => fixed(v, 1);

export const factRow_inflationPct = 'Inflación';
export const factListName_inflationPct = 'Países por tasa de inflación';
export const factBy_inflationPct = 'inflación de los precios al consumidor';
export const factMost_inflationPct = 'la inflación más alta';
export const factDeck_inflationPct = 'Variación anual de los precios al consumidor, de mayor a menor';
export const factTh_inflationPct = '% anual';
export const factWhat_inflationPct = 'La inflación es aquí la variación del índice de precios al consumidor a lo largo de un año. Una cifra negativa significa que los precios bajaron.';
export const factFig_inflationPct = (v) => `${pct(v)} anual`;
export const factCell_inflationPct = (v) => fixed(v, 1);

export const factRow_tourismArrivals = 'Llegadas de turistas internacionales';
export const factFig_tourismArrivals = (v) => int(v);
export const factRow_tourismReceipts = 'Ingresos por turismo internacional';
export const factFig_tourismReceipts = (v) => figUsd(v);
export const factUnitNote_tourismReceipts = 'dólares corrientes';
export const factRow_railKm = 'Líneas de ferrocarril';
export const factFig_railKm = (v) => `${int(v)} km`;

export const factRow_agriculturalLandPct = 'Tierras agrícolas';
export const factListName_agriculturalLandPct = 'Países por tierras agrícolas';
export const factBy_agriculturalLandPct = 'tierras agrícolas como porcentaje de la superficie terrestre';
export const factMost_agriculturalLandPct = 'la mayor proporción de tierras agrícolas';
export const factDeck_agriculturalLandPct = 'Tierras agrícolas como porcentaje de la superficie terrestre, de mayor a menor';
export const factTh_agriculturalLandPct = '% del territorio';
export const factWhat_agriculturalLandPct = 'Las tierras agrícolas son las tierras cultivables, las dedicadas a cultivos permanentes y los pastos permanentes.';
export const factFig_agriculturalLandPct = (v) => `${pct(v)} del territorio`;
export const factCell_agriculturalLandPct = (v) => fixed(v, 1);

export const factRow_arableLandPct = 'Tierras cultivables';
export const factListName_arableLandPct = 'Países por tierras cultivables';
export const factBy_arableLandPct = 'tierras cultivables como porcentaje de la superficie terrestre';
export const factMost_arableLandPct = 'la mayor proporción de tierras cultivables';
export const factDeck_arableLandPct = 'Tierras cultivables como porcentaje de la superficie terrestre, de mayor a menor';
export const factTh_arableLandPct = '% del territorio';
export const factWhat_arableLandPct = 'Las tierras cultivables son las dedicadas a cultivos temporales, las praderas temporales, las huertas y las tierras temporalmente en barbecho.';
export const factFig_arableLandPct = (v) => `${pct(v)} del territorio`;
export const factCell_arableLandPct = (v) => fixed(v, 1);

export const factRow_electricityAccessPct = 'Acceso a la electricidad';
export const factListName_electricityAccessPct = 'Países por acceso a la electricidad';
export const factBy_electricityAccessPct = 'proporción de la población con acceso a la electricidad';
export const factMost_electricityAccessPct = 'el mayor acceso a la electricidad';
export const factDeck_electricityAccessPct = 'Personas con acceso a la electricidad como porcentaje de la población, de mayor a menor';
export const factTh_electricityAccessPct = '% de la población';
export const factWhat_electricityAccessPct = 'La cifra es el porcentaje de la población con acceso a la electricidad, obtenido de datos del sector, encuestas nacionales y fuentes internacionales.';
export const factFig_electricityAccessPct = (v) => `${pct(v)} de la población`;
export const factCell_electricityAccessPct = (v) => fixed(v, 1);

export const factRow_electricityUseKwh = 'Consumo de electricidad';
export const factListName_electricityUseKwh = 'Países por consumo de electricidad';
export const factBy_electricityUseKwh = 'consumo de electricidad por persona';
export const factMost_electricityUseKwh = 'el mayor consumo de electricidad por persona';
export const factDeck_electricityUseKwh = 'Consumo de energía eléctrica por persona, en kilovatios hora al año, de mayor a menor';
export const factTh_electricityUseKwh = 'kWh por persona';
export const factWhat_electricityUseKwh = 'El consumo de energía eléctrica es la producción de las centrales menos las pérdidas de transporte y distribución y la electricidad que consumen las propias centrales, dividido entre la población.';
export const factFig_electricityUseKwh = (v) => `${int(v)} kWh por persona`;
export const factCell_electricityUseKwh = (v) => int(v);

export const factRow_co2PerCapita = 'Emisiones de CO2';
export const factListName_co2PerCapita = 'Países por emisiones de CO2 per cápita';
export const factBy_co2PerCapita = 'emisiones de dióxido de carbono por persona';
export const factMost_co2PerCapita = 'las mayores emisiones de CO2 por persona';
export const factDeck_co2PerCapita = 'Emisiones de dióxido de carbono por persona, en toneladas al año, de mayor a menor';
export const factTh_co2PerCapita = 'Toneladas por persona';
export const factWhat_co2PerCapita = 'La cifra son las emisiones de dióxido de carbono de un año procedentes de la energía, la industria, la agricultura y los residuos, divididas entre la población. No incluye el uso de la tierra, el cambio de uso de la tierra ni la silvicultura.';
export const factFig_co2PerCapita = (v) => `${fixed(v, 2)} toneladas por persona`;
export const factCell_co2PerCapita = (v) => fixed(v, 2);

export const factRow_renewableEnergyPct = 'Energías renovables';
export const factListName_renewableEnergyPct = 'Países por proporción de energías renovables';
export const factBy_renewableEnergyPct = 'energías renovables como porcentaje del consumo final de energía';
export const factMost_renewableEnergyPct = 'la mayor proporción de energías renovables';
export const factDeck_renewableEnergyPct = 'Energías renovables como porcentaje del consumo final total de energía, de mayor a menor';
export const factTh_renewableEnergyPct = '% de la energía';
export const factWhat_renewableEnergyPct = 'La cifra es la proporción de energías renovables en el consumo final total de energía.';
export const factFig_renewableEnergyPct = (v) => `${pct(v)} de la energía consumida`;
export const factCell_renewableEnergyPct = (v) => fixed(v, 1);

export const factRow_mobilePer100 = 'Líneas de telefonía móvil';
export const factListName_mobilePer100 = 'Países por líneas de telefonía móvil';
export const factBy_mobilePer100 = 'líneas de telefonía móvil por cada 100 habitantes';
export const factMost_mobilePer100 = 'el mayor número de líneas de telefonía móvil por cada 100 habitantes';
export const factDeck_mobilePer100 = 'Líneas de telefonía móvil por cada 100 habitantes, de mayor a menor';
export const factTh_mobilePer100 = 'Por 100 hab.';
export const factWhat_mobilePer100 = 'La cifra cuenta líneas, no personas: una persona puede tener varias, así que puede superar las 100.';
export const factFig_mobilePer100 = (v) => `${fixed(v, 1)} por cada 100 habitantes`;
export const factCell_mobilePer100 = (v) => fixed(v, 1);

export const factRow_govCorruption = 'Control de la corrupción';
export const factListName_govCorruption = govList('control de la corrupción');
export const factBy_govCorruption = govBy('control de la corrupción');
export const factMost_govCorruption = govMost('control de la corrupción');
export const factDeck_govCorruption = govDeck('control de la corrupción');
export const factTh_govCorruption = 'Puntuación';
export const factWhat_govCorruption = 'El control de la corrupción recoge la percepción de hasta qué punto el poder público se ejerce en beneficio privado, desde la pequeña hasta la gran corrupción, y de la captura del Estado por élites e intereses privados.';
export const factFig_govCorruption = score;
export const factCell_govCorruption = (v) => fixed(v, 1);

export const factRow_govEffectiveness = 'Eficacia gubernamental';
export const factListName_govEffectiveness = govList('eficacia gubernamental');
export const factBy_govEffectiveness = govBy('eficacia gubernamental');
export const factMost_govEffectiveness = govMost('eficacia gubernamental');
export const factDeck_govEffectiveness = govDeck('eficacia gubernamental');
export const factTh_govEffectiveness = 'Puntuación';
export const factWhat_govEffectiveness = 'La eficacia gubernamental recoge la percepción de la calidad de los servicios públicos, de la administración pública, de la elaboración y la aplicación de las políticas, y de la credibilidad de lo que decide un Gobierno.';
export const factFig_govEffectiveness = score;
export const factCell_govEffectiveness = (v) => fixed(v, 1);

export const factRow_govStability = 'Estabilidad política';
export const factListName_govStability = govList('estabilidad política');
export const factBy_govStability = govBy('estabilidad política');
export const factMost_govStability = govMost('estabilidad política');
export const factDeck_govStability = govDeck('estabilidad política');
export const factTh_govStability = 'Puntuación';
export const factWhat_govStability = 'La estabilidad política recoge la percepción de hasta qué punto el poder político está a salvo de la desestabilización, y de la probabilidad de que la autoridad sea cuestionada o cambiada por medios violentos, coercitivos o inconstitucionales.';
export const factFig_govStability = score;
export const factCell_govStability = (v) => fixed(v, 1);

export const factRow_govRuleOfLaw = 'Estado de derecho';
export const factListName_govRuleOfLaw = govList('Estado de derecho');
export const factBy_govRuleOfLaw = govBy('Estado de derecho');
export const factMost_govRuleOfLaw = govMost('Estado de derecho');
export const factDeck_govRuleOfLaw = govDeck('Estado de derecho');
export const factTh_govRuleOfLaw = 'Puntuación';
export const factWhat_govRuleOfLaw = 'El Estado de derecho recoge la percepción de hasta qué punto la gente respeta y cumple las normas de la sociedad, incluidos el cumplimiento de los contratos, los derechos de propiedad, la policía, los tribunales y la probabilidad de delitos y violencia.';
export const factFig_govRuleOfLaw = score;
export const factCell_govRuleOfLaw = (v) => fixed(v, 1);

export const factRow_govRegulatory = 'Calidad regulatoria';
export const factListName_govRegulatory = govList('calidad regulatoria');
export const factBy_govRegulatory = govBy('calidad regulatoria');
export const factMost_govRegulatory = govMost('calidad regulatoria');
export const factDeck_govRegulatory = govDeck('calidad regulatoria');
export const factTh_govRegulatory = 'Puntuación';
export const factWhat_govRegulatory = 'La calidad regulatoria recoge la percepción de la capacidad de un Gobierno para diseñar y aplicar políticas y normas que promuevan el desarrollo del sector privado.';
export const factFig_govRegulatory = score;
export const factCell_govRegulatory = (v) => fixed(v, 1);

export const factRow_govVoice = 'Voz y rendición de cuentas';
export const factListName_govVoice = govList('voz y rendición de cuentas');
export const factBy_govVoice = govBy('voz y rendición de cuentas');
export const factMost_govVoice = govMost('voz y rendición de cuentas');
export const factDeck_govVoice = govDeck('voz y rendición de cuentas');
export const factTh_govVoice = 'Puntuación';
export const factWhat_govVoice = 'La voz y rendición de cuentas recoge la percepción de hasta qué punto los ciudadanos pueden participar en la elección de su Gobierno, incluida la integridad electoral, y de cómo pueden exigirle cuentas mediante el acceso a la información, los órganos de control y los medios de comunicación.';
export const factFig_govVoice = score;
export const factCell_govVoice = (v) => fixed(v, 1);

const metres = (v) => (v >= 100 ? int(v) : fixed(v, 1));
export const factRow_highestPoint = 'Punto más alto';
export const factListName_highestPoint = 'Países por punto más alto';
export const factBy_highestPoint = 'altitud del punto más alto';
export const factMost_highestPoint = 'el punto más alto';
export const factDeck_highestPoint = 'El punto más alto de cada país, en metros sobre el nivel del mar, de mayor a menor';
export const factTh_highestPoint = 'Metros';
export const factWhat_highestPoint = 'Las altitudes están en metros sobre el nivel del mar.';
export const factFig_highestPoint = (v) => `${metres(v)} m`;
export const factCell_highestPoint = (v) => metres(v);

export const factRow_drivingSide = 'Lado de circulación';
export const factListName_drivingSide = 'Países donde se conduce por la izquierda';
export const drivingSide_left = 'Izquierda';
export const drivingSide_right = 'Derecha';

export const factRow_urbanPct = 'Población urbana';
export const factListName_urbanPct = 'Países por población urbana';
export const factBy_urbanPct = 'proporción de población urbana';
export const factMost_urbanPct = 'la mayor proporción de población urbana';
export const factDeck_urbanPct = 'Personas que viven en zonas urbanas como porcentaje de la población, de mayor a menor';
export const factTh_urbanPct = '% urbana';
export const factWhat_urbanPct = 'La población urbana son las personas que viven en zonas que la oficina nacional de estadística clasifica como urbanas, como porcentaje del total.';
export const factFig_urbanPct = (v) => pct(v);
export const factCell_urbanPct = (v) => fixed(v, 1);

export const factRow_popGrowthPct = 'Crecimiento de la población';
export const factListName_popGrowthPct = 'Países por crecimiento de la población';
export const factBy_popGrowthPct = 'crecimiento anual de la población';
export const factMost_popGrowthPct = 'el crecimiento de población más rápido';
export const factDeck_popGrowthPct = 'Variación anual de la población, primero el crecimiento más rápido';
export const factTh_popGrowthPct = '% anual';
export const factWhat_popGrowthPct = 'La cifra es la variación de la población a mitad de año a lo largo de un año. Una cifra negativa indica una población que disminuye.';
export const factFig_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${pct(v, 2)} anual`;
export const factCell_popGrowthPct = (v) => `${v > 0 ? '+' : ''}${fixed(v, 2)}`;

export const factRow_fertility = 'Tasa de fecundidad';
export const factListName_fertility = 'Países por tasa de fecundidad';
export const factBy_fertility = 'tasa global de fecundidad';
export const factMost_fertility = 'la tasa de fecundidad más alta';
export const factDeck_fertility = 'Hijos por mujer, de mayor a menor';
export const factTh_fertility = 'Hijos por mujer';
export const factWhat_fertility = 'La tasa global de fecundidad es el número de hijos que tendría una mujer si viviera todos sus años fértiles con las tasas de natalidad del año en cuestión.';
export const factFig_fertility = (v) => `${fixed(v, 2)} hijos por mujer`;
export const factCell_fertility = (v) => fixed(v, 2);

export const factRow_forestPct = 'Superficie forestal';
export const factListName_forestPct = 'Países por superficie forestal';
export const factBy_forestPct = 'superficie forestal como porcentaje de la superficie terrestre';
export const factMost_forestPct = 'la mayor proporción de bosque';
export const factDeck_forestPct = 'Bosque como porcentaje de la superficie terrestre, de mayor a menor';
export const factTh_forestPct = '% del territorio';
export const factWhat_forestPct = 'La superficie forestal es la tierra cubierta por masas de árboles, naturales o plantadas, de al menos 5 metros de altura, sean productivas o no.';
export const factFig_forestPct = (v) => `${pct(v)} del territorio`;
export const factCell_forestPct = (v) => fixed(v, 1);

export const factRow_internetPct = 'Usuarios de internet';
export const factListName_internetPct = 'Países por uso de internet';
export const factBy_internetPct = 'proporción de personas que usan internet';
export const factMost_internetPct = 'la mayor proporción de personas que usan internet';
export const factDeck_internetPct = 'Personas que usan internet como porcentaje de la población, de mayor a menor';
export const factTh_internetPct = '% de la población';
export const factWhat_internetPct = 'La cifra es el porcentaje de personas que usaron internet en los últimos tres meses, desde cualquier dispositivo.';
export const factFig_internetPct = (v) => `${pct(v)} de la población`;
export const factCell_internetPct = (v) => fixed(v, 1);

// ---------- Ficha de país: datos y cifras ----------

export const factsHeading = 'Datos y cifras';
export const factsSub = 'último valor de cada indicador, con su año';
export const factsColRank = 'Puesto mundial';
export const factsCaption = 'Los puestos se cuentan desde el valor más alto (1.º) entre los países con datos; los valores iguales comparten puesto, y cada puesto abre la lista completa. Bajo cada puesto están los países situados justo por encima y por debajo en esa lista.';
export const factsGroupEmpty = 'La fuente no tiene cifras de este país.';
export const factsDated = ({ year, source, unitNote }) => `${year}, ${source}${unitNote ? `, ${unitNote}` : ''}`;
export const factsUndated = ({ source }) => `${source}, sin año`;
export const factsStale = ({ minYear }) => `; anterior a ${minYear}, sin clasificar`;
export const factsNotRanked_tourismArrivals = 'sin clasificar: los últimos años disponibles difieren demasiado entre países';
export const factsNotRanked_tourismReceipts = 'sin clasificar: los últimos años disponibles difieren demasiado entre países';
export const factsNotRanked_railKm = 'sin clasificar: menos de la mitad de los países tienen una cifra actual';
export const factsGovernanceNote = 'Las puntuaciones de gobernanza son estimaciones del Banco Mundial de 0 a 100; una puntuación más alta indica mejor gobernanza. Cada una tiene un margen de error, así que las diferencias pequeñas entre países significan poco.';
export const factsBetween = ({ above, below }) => (above && below ? `después ${de(above, above.a)}, antes ${de(below, below.a)}` : above ? `después ${de(above, above.a)}; último de la lista` : below ? `primero de la lista; antes ${de(below, below.a)}` : '');
export const factsPeak = ({ name, fig }) => `${name}, ${fig}`;
export const factsLeftOf = ({ n }) => `uno de ${n} por la izquierda`;
export const factsOrgsHeading = 'Organizaciones internacionales';
export const factsOrgsLead = ({ c, k, total }) => (k
  ? `${El(c, c.html)} ${vb(c, 'es miembro', 'son miembros')} de ${k === 1 ? 'una' : k} de las ${total} organizaciones que sigue este atlas.`
  : `${El(c, c.html)} no ${vb(c, 'es miembro', 'son miembros')} de ninguna de las ${total} organizaciones que sigue este atlas.`);
export const factsOrgsSource = ({ date }) => `Wikidata, consultado el ${F.date(date)}`;
export const factsSourceWb = ({ years, date, updated, link, licence }) => `Cifras de «Datos y cifras» sobre población, economía, territorio, energía y conectividad: ${link}, último valor de cada indicador${years ? ` (${years})` : ''} ${licence}; consultado el ${F.date(date)}${updated ? `, con los datos actualizados por el Banco Mundial el ${F.date(updated)}` : ''}.`;
export const factsSourceWgi = ({ year, date, link, licence }) => `Puntuaciones de gobernanza: ${link}${year ? ` (${year})` : ''} ${licence}; consultado el ${F.date(date)}.`;
export function factsSourceWikidata({ date, link, licence, peak, side, orgs }) {
  const parts = [peak ? 'punto más alto' : null, side ? 'lado de circulación' : null, orgs ? 'pertenencia a organizaciones internacionales' : null].filter(Boolean);
  const t = and(parts);
  return `${t ? cap(t) : ''}: ${link} ${licence}; consultado el ${F.date(date)}. Wikidata no da año para estos datos.`;
}

// ---------- Listas: lo que comparten todas ----------

// Varios países como enlaces, con su artículo; el primero en mayúscula cuando abre la frase.
const namesA = (list, start = false) => and(list.map((c, i) => (start && i === 0 ? El(c, c.a) : el(c, c.a))));
const yearsTo = (years) => String(years).replace('–', ' a ');

export const allCountries = ({ n }) => `Los ${n} países`;
export const listsMore = 'Más listas';
export const sheets = ({ n }) => `${n} hojas`;
export const listsCompareTwo = 'Compara dos países vecinos';
export const summaryLabel = 'Resumen';
export const listHeadRanked = ({ n }) => `Lista · ${n} países clasificados`;
export const listHeadOf = ({ n, total }) => `Lista · ${n} de ${total} países`;
export const listFigRanked = ({ n }) => `${n} clasificados`;
export const listFigListed = ({ n }) => `${n} en la lista`;
export const ofTotalHtml = ({ n, total }) => `${n} <small>de ${total}</small>`;
export const rankCaption = 'Los puestos se cuentan desde el valor más alto (1) entre los países con datos; los valores iguales comparten puesto.';
export const listStaleCell = ({ minYear }) => `anterior a ${minYear}, sin clasificar`;
export function listStale({ items, minYear }) {
  const names = and(items.map(({ c, year }, i) => `${i === 0 ? El(c, c.a) : el(c, c.a)} (${year})`));
  const many = items.length > 1 || G.isPlural(items[0].c.iso3, items[0].c.name);
  return `${names} ${items.length > 1 ? 'tienen cifras anteriores' : many ? 'tienen una cifra anterior' : 'tiene una cifra anterior'} a ${minYear}: ${many ? 'aparecen' : 'aparece'} bajo la clasificación, pero sin puesto.`;
}
export const listNoFigure = ({ measure, countries }) => `El Banco Mundial no publica ninguna cifra de ${measure === 'gdp' ? 'PIB' : 'PIB per cápita'} para ${namesA(countries)}.`;
export const retrieved = ({ date }) => `Consultado el ${F.date(date)}.`;
export const sourceLine = ({ what, link, licence }) => `${what}: ${link} ${licence}.`;
// El nombre en español de una fuente, una serie de datos o una licencia; el que no está en la tabla
// («Wikidata», «flag-icons», «CC BY 4.0») se queda como llega.
export const sourceName = ({ name }) => SOURCE_NAMES[name] ?? name;
export const sourceFlags = ({ link, licence }) => `Banderas: ${link} ${licence}.`;
export const listSrcWb = ({ indicators, link, licence }) => `${and(indicators)}: ${link}, último valor de cada país ${licence}.`;
// Los nombres que el propio Banco Mundial da a estas cuatro series en español.
export const wbIndicator_population = 'Población, total';
export const wbIndicator_gdp = 'PIB (US$ a precios actuales)';
export const wbIndicator_gdpPerCapita = 'PIB per cápita (US$ a precios actuales)';
export const wbIndicator_lifeExpectancy = 'Esperanza de vida al nacer, total (años)';
export const datasetWdi = ({ label, code }) => `Indicadores del desarrollo mundial: ${label} (${code})`;
export const datasetWcPublisher = 'colaboradores de world-countries';
export const listComputed_counts = 'Los puestos, la mediana y los recuentos anteriores los calcula World Survey a partir de estas cifras.';
export const listComputed_shares = 'Los puestos, la mediana y los porcentajes anteriores los calcula World Survey a partir de estas cifras.';
export const listComputed_density = 'La densidad, los puestos y la mediana los calcula World Survey a partir de estas cifras.';
export const listComputed_borders = 'Los recuentos, los puestos y la mediana los calcula World Survey a partir de las listas de fronteras.';
export const listComputed_squares = 'Los puestos, los totales y los lados de los cuadrados los calcula World Survey a partir de estas cifras.';
export const listComputed_neighbours = 'Los recuentos y las notas sobre los vecinos los calcula World Survey a partir de estas listas.';
export const listComputed_densities = 'Los recuentos y las densidades los calcula World Survey a partir de estas cifras.';
export const listComputed_distances = 'Las distancias entre capitales son distancias ortodrómicas (sobre el círculo máximo) calculadas por World Survey.';
export const cellLargest = 'Mayor';
export const cellSmallest = 'Menor';
export const cellFewestPeople = 'Menos habitantes';
export const cellSmallestEconomy = 'Menor economía';
export const cellMedian = 'Mediana';
export const cellHighest = 'Máximo';
export const cellLowest = 'Mínimo';
export const cellMostPeople = 'Más habitantes';
export const cellOver100Million = 'Más de 100 millones';
export const cellOver1MillionKm2 = 'Más de 1 millón de km²';
export const cellOverTrillion = 'Más de 1 billón USD';
export const cellOver50000 = `Más de ${int(50000)} USD`;
export const cellDensest = 'Más denso';
export const cellThinnest = 'Menos denso';
export const cellOver1000PerKm2 = 'Más de 1000 hab./km²';
export const cell80Years = '80 años o más';
export const cellMost = 'Máximo';
export const cellNoNeighbour = 'Sin países limítrofes';
export const cellExactlyOne = 'Solo uno';
export const cellSecond = 'Segundo';
export const cellAllTogether = ({ n }) => `Los ${n} juntos`;
export const cellIslandCountries = 'Países insulares';
export const cellLandlocked = 'Sin salida al mar';
export const cellCapitals = 'Capitales';
export const cellNorthernmost = 'Más al norte';
export const cellSouthernmost = 'Más al sur';
export const cellSouthOfEquator = 'Al sur del ecuador';
export const unitYears = 'años';
export const unitPerKm2 = 'hab./km²';
export const unitFlags = 'banderas';
export const colCapital = 'Capital';
export const colSubregion = 'Subregión';
export const colLandNeighbours = 'Países limítrofes';
export const colNeighbours = 'Vecinos';
export const colYears = 'Años';
export const colPeoplePerKm2 = 'Habitantes por km²';
export const colPerKm2 = 'Por km²';
export const colSquare = 'Cuadrado';
export const colSquareSub = 'lado, misma superficie';
export const colCoordinates = 'Coordenadas';
export const colCoordinatesSub = 'ordena de norte a sur';
export const colPopulationYear = 'año de la población';
export const colGdpSub = 'millones USD, Banco Mundial';
export const colGdpPerCapitaSub = 'USD, Banco Mundial';
export const ctaFindCountry = 'Encuentra el país';
export const ctaFindOnGlobe = 'Encuentra el país en el globo';
export const ctaLearnCountries = 'Aprende los países';
export const ctaHigherLower = 'Jugar a Mayor o menor';
export const ctaHigherLower_population = 'Jugar a Mayor o menor: población';
export const ctaHigherLower_area = 'Jugar a Mayor o menor: superficie';
export const ctaHigherLower_economy = 'Jugar a Mayor o menor: economía';
export const ctaHigherLower_density = 'Jugar a Mayor o menor: densidad';
export const ctaHigherLower_lifeExpectancy = 'Jugar a Mayor o menor: esperanza de vida';
export const ctaHigherLower_neighbours = 'Jugar a Mayor o menor: vecinos';
export const ctaHigherLowerNeighboursShort = 'Mayor o menor: vecinos';
export const ctaList_density = 'Lista de densidad de población';
export const ctaList_smallest = 'Los 30 países más pequeños';
export const ctaList_gdpPerCapita = 'Lista de PIB per cápita';
export const ctaList_gdp = 'Lista de PIB';
export const ctaList_lifeExpectancy = 'Lista de esperanza de vida';
export const ctaList_population = 'Lista de población';
export const ctaList_area = 'Lista de superficie';
export const ctaList_allArea = 'Todos los países por superficie';
export const ctaList_island = 'Países insulares';
export const ctaList_landlocked = 'Países sin salida al mar';
export const ctaOceaniaQuiz = 'Quiz del mapa de Oceanía';
export const ctaCapitalPin = 'Jugar a Sitúa la capital: marca cada capital en el globo';
export const ctaFlagQuiz = 'Jugar al quiz de banderas';
export const ctaLookalikes = 'Banderas casi gemelas';
export const ctaFlagGames = 'Todos los juegos de banderas';

export const toolsAll = 'Todos';
export const toolsRegion = 'Filtrar por región';
export const toolsName = 'Filtrar por nombre';
export const toolsCountry = 'Filtrar por país';
export const toolsCapital = 'Filtrar por país o capital';
export const toolsShown = ({ shown, total }) => `Se muestran ${shown} de ${total}`;

// ---------- Listas: las doce escritas a mano, un juego de entradas cada una ----------

// El verbo que concuerda con una lista de países: plural si son varios o si el único lleva artículo plural.
const vbL = (list, one, many) => (list.length > 1 || (list[0] && G.isPlural(list[0].iso3, list[0].name)) ? many : one);
// Cuántos países de una lista hay en cada región: «16 en África, 14 en Europa y 2 en Asia».
const inRegions = (byRegion) => and(byRegion.map(({ place, n }) => `${n} ${enRegion(place)}`));

export const listName_population = 'Países por población';
export const listTitle_population = ({ total }) => `Países por población: lista de los ${total} · World Survey`;
export const listDesc_population = ({ total, years, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [`Los ${total} países clasificados por población (Banco Mundial, ${years}). ${El(top)} ${vb(top, 'encabeza', 'encabezan')} la lista con ${gente(topValue)}; ${el(second)} ${vb(second, 'tiene', 'tienen')} ${figPeople(secondValue)}, y la mediana es de ${figPeople(median)}.`,
  `Los ${total} países por población (Banco Mundial, ${years}). ${El(top)} ${vb(top, 'encabeza', 'encabezan')} la lista con ${figPeople(topValue)}; la mediana es de ${figPeople(median)}.`,
]);
export const listDeck_population = 'Todos los países por número de habitantes, de mayor a menor, con el año de cada cifra';
export const listP1_population = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${El(top, top.a)} ${vb(top, 'tiene', 'tienen')} la mayor población de los ${n} países con datos del Banco Mundial: ${gente(topValue)} en ${topYear}, ${figPeople(topValue - secondValue)} más que ${el(second, second.a)} (${figPeople(secondValue)}, ${secondYear}).`;
export const listP2_population = ({ years, over100, under1, median, bottom, bottomValue, bottomYear }) => `En las mismas cifras del Banco Mundial de ${years}, ${nPaises(over100)} ${plural(over100, 'tiene', 'tienen')} más de 100 millones de habitantes y ${under1} ${plural(under1, 'tiene', 'tienen')} menos de 1 millón. La mediana es de ${figPeople(median)}: la mitad de los países tiene más y la otra mitad, menos. ${El(bottom, bottom.a)} ${vb(bottom, 'tiene', 'tienen')} la menor población de la lista, ${int(bottomValue)} habitantes (${bottomYear}).`;
export const listP3_population = ({ missing }) => `${namesA(missing, true)} ${vbL(missing, 'aparece', 'aparecen')} al final, sin puesto: el Banco Mundial no publica su cifra de población.`;
export const listOrder_population = 'primero la mayor población';
export const listCaption_population = ({ licence }) => `${rankCaption} Población: Banco Mundial, último valor de cada país (el año va junto a cada cifra), ${licence}.`;
export const listDataset_population = ({ n, years }) => `Población de ${n} países, último valor del Banco Mundial para cada país (${years}), ordenada de mayor a menor.`;
export const listBlurb_population = ({ top, bottom, topValue, bottomValue, topYear }) => `Primer puesto: ${top.name}, con ${figPeople(topValue)} (${topYear}); último: ${bottom.name}, con ${int(bottomValue)}.`;

export const listName_area = 'Países por superficie';
export const listTitle_area = () => 'Países por superficie: de mayor a menor · World Survey';
export const listDesc_area = ({ n, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [`Los ${n} países clasificados por superficie total. ${El(top)} ${es(top)} el más grande, con ${figArea(topValue)}; ${el(second)}, el segundo, con ${figArea(secondValue)}; la mediana es de ${figArea(median)}.`,
  `Los ${n} países por superficie total. ${El(top)} ${es(top)} el más grande, con ${figArea(topValue)}; la mediana es de ${figArea(median)}.`,
]);
export const listDeck_area = 'Todos los países por superficie total en kilómetros cuadrados, de mayor a menor';
export const listP1_area = ({ top, second, topValue, secondValue, ratio, source }) => `${El(top, top.a)} ${es(top)} el país más grande por superficie, con ${figArea(topValue)}: ${ratio >= 1.995 ? `${figTimes(ratio)} la superficie ${de(second, second.a)}` : `un ${figMore(ratio)} más que ${el(second, second.a)}`} (${figArea(secondValue)}). Las cifras son la superficie total que recoge ${source}, que no indica año.`;
export const listP2_area = ({ n, big, share, median, bottom, bottomValue }) => `${cap(nPaises(big))} ${plural(big, 'supera', 'superan')} el millón de km², y juntos reúnen el ${pct(Math.round(share), 0)} de la superficie conjunta de los ${n}. El país mediano tiene ${figArea(median)}; el más pequeño, ${el(bottom, bottom.a)}, ${figArea(bottomValue)}.`;
export const listOrder_area = 'primero la mayor superficie';
export const listCaption_area = ({ sourceName, licence }) => `${rankCaption} Superficie: superficie total según ${sourceName}, ${licence}; la fuente no indica año.`;
export const listDataset_area = ({ n }) => `Superficie total en kilómetros cuadrados de ${n} países, ordenada de mayor a menor, del conjunto de datos world-countries.`;
export const listVariable_area = 'Superficie total (km²)';
export const listBlurb_area = ({ top, bottom, topValue, bottomValue }) => `Primer puesto: ${top.name}, con ${figArea(topValue)}; último: ${bottom.name}, con ${figArea(bottomValue)}.`;
export const listWcWhat_area = 'Superficie';
export const listWcWhat_neighbours = 'Fronteras terrestres';
export const listWcWhat_smallest = 'Superficie, condición de país sin salida al mar y fronteras terrestres';
export const listWcWhat_landlocked = 'Condición de país sin salida al mar, fronteras terrestres y superficie';
export const listWcWhat_island = 'Fronteras terrestres, subregión y superficie';
export const listWcWhat_capitals = 'Nombres de las capitales';
export const listWcWhat_flags = 'Nombres de los países y regiones';
export const listWcWhat_index = 'Superficie, fronteras terrestres, condición de país sin salida al mar, capitales, nombres y regiones';

export const listName_gdp = 'Países por PIB';
export const listTitle_gdp = ({ n }) => `Países por PIB: lista de ${n} economías · World Survey`;
export const listDesc_gdp = ({ n, top, second, topValue, secondValue, topYear, tier }) => tierOf(tier, [`${n} países clasificados por PIB en dólares corrientes (Banco Mundial). ${El(top)} ${vb(top, 'encabeza', 'encabezan')} la lista con ${figUsd(topValue)} (${topYear}); después, ${el(second)}, con ${figUsd(secondValue)}.`,
  `${n} países por PIB en dólares corrientes (Banco Mundial). ${El(top)} ${vb(top, 'encabeza', 'encabezan')} la lista con ${figUsd(topValue)} (${topYear}); después, ${el(second)}.`,
]);
export const listDeck_gdp = 'Todas las economías por producto interno bruto en dólares estadounidenses corrientes, de mayor a menor';
export const listP1_gdp = ({ n, top, second, topValue, secondValue, topYear, secondYear, ratio }) => `${El(top, top.a)} ${vb(top, 'tiene', 'tienen')} la mayor economía de las ${n} clasificadas aquí: un PIB de ${dolares(topValue)} en ${topYear} (Banco Mundial, dólares corrientes), ${ratio >= 1.995 ? `${figTimes(ratio)} el` : `un ${figMore(ratio)} más que el`} ${de(second, second.a)} (${figUsd(secondValue)}, ${secondYear}).`;
export const listP2_gdp = ({ trillion, median, bottom, bottomValue, bottomYear, years }) => `${cap(nPaises(trillion))} ${plural(trillion, 'tiene', 'tienen')} un PIB superior a 1 billón de dólares, y la mediana es de ${dolares(median)}. La economía más pequeña de la lista es la ${de(bottom, bottom.a)}, con ${dolares(bottomValue)} (${bottomYear}). ${String(years).includes('–') ? `Cada cifra es la última que publica el Banco Mundial, así que los años van de ${yearsTo(years)}.` : `Cada cifra es la última que publica el Banco Mundial, y todas son de ${years}.`}`;
export const listOrder_gdp = 'primero la mayor economía';
export const listCaption_gdp = ({ licence, minYear }) => `${rankCaption} PIB: Banco Mundial, dólares corrientes, en millones, último valor de cada país (el año va junto a cada cifra), ${licence}. Las cifras anteriores a ${minYear} se muestran, pero no se clasifican.`;
export const listDataset_gdp = ({ n, years }) => `Producto interno bruto de ${n} países en dólares estadounidenses corrientes, último valor del Banco Mundial para cada país (${years}), ordenado de mayor a menor.`;
export const listBlurb_gdp = ({ top, bottom, topValue, bottomValue, topYear }) => `Primer puesto: ${top.name}, con ${figUsd(topValue)} (${topYear}); último: ${bottom.name}, con ${figUsd(bottomValue)}.`;

export const listName_gdpPerCapita = 'Países por PIB per cápita';
export const listTitle_gdpPerCapita = () => 'Países por PIB per cápita: clasificación · World Survey';
export const listDesc_gdpPerCapita = ({ n, top, topValue, topYear, median, tier }) => tierOf(tier, [`${n} países clasificados por PIB per cápita en dólares corrientes (Banco Mundial). El más alto es el ${de(top)}, con ${figUsd(topValue)} (${topYear}); la mediana es de ${figUsd(median)}.`,
  `${n} países por PIB per cápita en dólares corrientes (Banco Mundial). El más alto: ${top.name}, ${figUsd(topValue)} (${topYear}); mediana: ${figUsd(median)}.`,
]);
export const listDeck_gdpPerCapita = 'Producto interno bruto por persona en dólares estadounidenses corrientes, de mayor a menor';
export const listP1_gdpPerCapita = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${El(top, top.a)} ${vb(top, 'tiene', 'tienen')} el PIB per cápita más alto de los ${n} países clasificados aquí, ${dolares(topValue)} en ${topYear} (Banco Mundial, dólares corrientes); después ${vb(second, 'viene', 'vienen')} ${el(second, second.a)}, con ${dolares(secondValue)} (${secondYear}).`;
export const listP2_gdpPerCapita = ({ rich, poor, median, bottom, topValue, bottomValue, bottomYear, years }) => `${cap(nPaises(rich))} ${plural(rich, 'supera', 'superan')} los ${int(50000)} dólares por habitante y ${poor} ${plural(poor, 'queda', 'quedan')} por debajo de los 1000; la mediana es de ${dolares(median)}. En el otro extremo de la lista ${vb(bottom, 'está', 'están')} ${el(bottom, bottom.a)}, con ${dolares(bottomValue)} (${bottomYear}): la cifra más alta es ${figTimes(topValue / bottomValue)} mayor. ${String(years).includes('–') ? `Los años van de ${yearsTo(years)}, los últimos que publica el Banco Mundial para cada país.` : `Todas las cifras son de ${years}, el último año que publica el Banco Mundial.`}`;
export const listOrder_gdpPerCapita = 'primero el PIB per cápita más alto';
export const listCaption_gdpPerCapita = ({ licence, minYear }) => `${rankCaption} PIB per cápita: Banco Mundial, dólares corrientes, último valor de cada país (el año va junto a cada cifra), ${licence}. Los puestos usan los valores sin redondear, así que dos países pueden mostrar la misma cifra redondeada. Las cifras anteriores a ${minYear} se muestran, pero no se clasifican.`;
export const listDataset_gdpPerCapita = ({ n, years }) => `Producto interno bruto por persona de ${n} países en dólares estadounidenses corrientes, último valor del Banco Mundial para cada país (${years}), ordenado de mayor a menor.`;
export const listBlurb_gdpPerCapita = ({ top, bottom, topValue, bottomValue, topYear }) => `Primer puesto: ${top.name}, con ${figUsd(topValue)} (${topYear}); último: ${bottom.name}, con ${figUsd(bottomValue)}.`;

const dens = (d) => (d >= 100 ? int(d) : fixed(d, 1));
export const listName_density = 'Países por densidad de población';
export const listTitle_density = () => 'Países por densidad de población · World Survey';
export const listDesc_density = ({ n, top, bottom, topValue, bottomValue, topYear, median, tier }) => tierOf(tier, [`${n} países clasificados por habitantes por km². El más denso ${es(top)} ${el(top)}, con ${dens(topValue)} (población de ${topYear}); el último, ${el(bottom)}, con ${dens(bottomValue)}. Mediana: ${dens(median)}.`]);
export const listDeck_density = 'Habitantes por kilómetro cuadrado: la población del Banco Mundial dividida entre la superficie total, de mayor a menor densidad';
export const listP1_density = ({ top, second, topValue, secondValue, topYear, source }) => `${El(top, top.a)} ${es(top)} el país más densamente poblado, con ${dens(topValue)} habitantes por km² (población de ${topYear}, Banco Mundial; superficie, ${source}). Después ${vb(second, 'viene', 'vienen')} ${el(second, second.a)}, con ${dens(secondValue)}.`;
export const listP2_density = ({ years, dense, thin, median, bottom, bottomValue }) => `Con las mismas cifras de población de ${years}, ${nPaises(dense)} ${plural(dense, 'tiene', 'tienen')} más de 1000 habitantes por km² y ${thin} ${plural(thin, 'tiene', 'tienen')} menos de 10. La mediana es de ${dens(median)} habitantes por km². ${El(bottom, bottom.a)} ${es(bottom)} el país menos densamente poblado, con ${dens(bottomValue)}.`;
export const listP3_density = ({ missing }) => `${namesA(missing, true)} no ${vbL(missing, 'tiene', 'tienen')} cifra de población del Banco Mundial, así que no se da su densidad.`;
export const listOrder_density = 'primero el más denso';
export const listCaption_density = ({ sourceName, licence, wcLicence }) => `${rankCaption} La densidad es la población del Banco Mundial (el año va junto a cada cifra, ${licence}) dividida entre la superficie total de ${sourceName} (${wcLicence}). Los puestos usan los valores sin redondear.`;
export const listDataset_density = ({ n, years }) => `Densidad de población de ${n} países en habitantes por kilómetro cuadrado: población del Banco Mundial (${years}) dividida entre la superficie total de world-countries.`;
export const listVariable_density = 'Densidad de población (habitantes por km²)';
export const listBlurb_density = ({ top, bottom, topValue, bottomValue }) => `Primer puesto: ${top.name}, con ${dens(topValue)} habitantes por km²; último: ${bottom.name}, con ${dens(bottomValue)}.`;

export const listName_lifeExpectancy = 'Países por esperanza de vida';
export const listTitle_lifeExpectancy = () => 'Países por esperanza de vida: clasificación · World Survey';
export const listDesc_lifeExpectancy = ({ n, years, top, bottom, topValue, bottomValue, median, tier }) => tierOf(tier, [`${n} países clasificados por esperanza de vida al nacer (Banco Mundial, ${years}). La más alta es la ${de(top)}, con ${fixed(topValue, 1)} años; la más baja, la ${de(bottom)}, con ${fixed(bottomValue, 1)}; mediana: ${fixed(median, 1)}.`,
  `${n} países por esperanza de vida al nacer (Banco Mundial, ${years}). La más alta: ${top.name}, ${fixed(topValue, 1)} años; la más baja: ${bottom.name}, ${fixed(bottomValue, 1)}; mediana: ${fixed(median, 1)}.`,
]);
export const listDeck_lifeExpectancy = 'Esperanza de vida al nacer, en años, de mayor a menor';
export const listP1_lifeExpectancy = ({ tops, bottoms, topValue, bottomValue, topYear, bottomYear }) => `La esperanza de vida al nacer es más alta en ${namesA(tops)}, con ${fixed(topValue, 1)} años en ${topYear} (Banco Mundial), y más baja en ${namesA(bottoms)}, con ${fixed(bottomValue, 1)} años (${bottomYear}): una diferencia de ${fixed(topValue - bottomValue, 1)} años.`;
export const listP2_lifeExpectancy = ({ n, years, eighty, sixty, median }) => `En las mismas cifras de ${years}, ${eighty} de los ${n} países con datos alcanzan los 80 años o más y ${sixty} ${plural(sixty, 'queda', 'quedan')} por debajo de 60. La mediana es de ${fixed(median, 1)} años. Las cifras del Banco Mundial se redondean aquí a un decimal, así que los países con el mismo valor comparten puesto.`;
export const listP3_lifeExpectancy = ({ missing }) => `${namesA(missing, true)} ${vbL(missing, 'aparece', 'aparecen')} al final: el Banco Mundial no publica su esperanza de vida.`;
export const listOrder_lifeExpectancy = 'primero la mayor esperanza de vida';
export const listCaption_lifeExpectancy = ({ licence }) => `${rankCaption} Esperanza de vida al nacer: Banco Mundial, último valor de cada país (el año va junto a cada cifra), ${licence}.`;
export const listDataset_lifeExpectancy = ({ n, years }) => `Esperanza de vida al nacer, en años, de ${n} países, último valor del Banco Mundial para cada país (${years}), ordenada de mayor a menor.`;
export const listBlurb_lifeExpectancy = ({ top, bottom, topValue, bottomValue, topYear }) => `Primer puesto: ${top.name}, con ${fixed(topValue, 1)} años (${topYear}); último: ${bottom.name}, con ${fixed(bottomValue, 1)}.`;

export const figCount = (v) => (Number.isInteger(v) ? `${v}` : fixed(v, 1));
export const listName_neighbours = 'Países por número de vecinos';
export const listTitle_neighbours = () => 'Países por número de vecinos · World Survey';
export const listDesc_neighbours = ({ n, tops, topValue, none, tier }) => tierOf(tier, [`Los ${n} países clasificados por número de países limítrofes. ${and(tops.map((c, i) => (i === 0 ? El(c) : el(c))))} ${vbL(tops, 'limita', 'limitan')} con ${topValue} países${tops.length > 1 ? ' cada uno' : ''}; ${none} no tienen ninguno. Cada vecino enlaza a una comparación de los dos países.`,
  `Los ${n} países por número de países limítrofes. ${and(tops.map((c, i) => (i === 0 ? El(c) : el(c))))} ${vbL(tops, 'limita', 'limitan')} con ${topValue}${tops.length > 1 ? ' cada uno' : ''}; ${none} no tienen ninguno. Cada vecino enlaza a una comparación.`,
]);
export const listDeck_neighbours = ({ n }) => `Con cuántos de los otros ${n - 1} países limita cada uno por tierra, de más a menos`;
export const listP1_neighbours = ({ tops, nexts, topValue, nextValue }) => `${namesA(tops, true)} ${vbL(tops, 'limita', 'limitan')} por tierra con otros ${topValue} países${tops.length > 1 ? ' cada uno' : ''}, más que ningún otro; después ${vbL(nexts, 'viene', 'vienen')} ${namesA(nexts)}, con ${nextValue}.`;
export const listP2_neighbours = ({ n, none, one, median }) => `${none} de los ${n} países no tienen ningún país limítrofe y ${one} ${plural(one, 'tiene', 'tienen')} solo uno. La mediana es de ${figCount(median)}.`;
export const listP3_neighbours = ({ n, others, source }) => `Los recuentos son las fronteras terrestres con los otros ${n - 1} países, tal como las recoge ${source}, que no indica año.${others.length ? ` Los territorios vecinos que no están entre los ${n} (${and(others)}) no se cuentan.` : ''}`;
export const listOrder_neighbours = 'primero los que tienen más países limítrofes';
export const listCaption_neighbours = ({ sourceName, licence }) => `${rankCaption} Fronteras terrestres: ${sourceName}, ${licence}. El nombre de cada vecino abre la comparación de los dos países.`;
export const listDataset_neighbours = ({ n }) => `Número de países limítrofes de cada uno de ${n} países, contados entre esos mismos ${n} a partir de las listas de fronteras del conjunto de datos world-countries.`;
export const listVariable_neighbours = 'Número de países limítrofes';
export const listBlurb_neighbours = ({ tops, topValue, none }) => `Primer puesto: ${and(tops.map((c) => c.name))}, con ${topValue}${tops.length > 1 ? ' cada uno' : ''}; ${none} países no tienen ningún país limítrofe.`;

export const listName_smallest = 'Los países más pequeños del mundo';
export const listTitle_smallest = ({ n }) => `Los ${n} países más pequeños del mundo · World Survey`;
export const listDesc_smallest = ({ n, top, second, third, topValue, secondValue, thirdValue, tier }) => tierOf(tier, [`Los ${n} países más pequeños por superficie: ${top.name} (${figArea(topValue)}), ${second.name} (${figArea(secondValue)}), ${third.name} (${figArea(thirdValue)}) y ${n - 3} más, con su población.`]);
export const listHead_smallest = ({ n, total }) => `Lista · los ${n} más pequeños de ${total}`;
export const listDeck_smallest = ({ n }) => `Los ${n} países con menor superficie total, del más pequeño al más grande`;
export const listP1_smallest = ({ total, top, second, topValue, secondValue, source }) => `${El(top, top.a)} ${es(top)} el más pequeño de los ${total} países, con ${figArea(topValue)}; ${el(second, second.a)}, el segundo, ${vb(second, 'tiene', 'tienen')} ${figTimes(secondValue / topValue)} su superficie: ${figArea(secondValue)}. Las cifras son la superficie total que recoge ${source}, que no indica año.`;
export const listP2_smallest = ({ n, sum, bigger, biggerValue, biggerFromBottom, islands, landlocked, byRegion }) => `Los ${n} más pequeños suman ${figArea(sum)}${bigger ? `, menos que ${el(bigger, bigger.a)} por sí ${adj(bigger, 'sol')} (${figArea(biggerValue)}), que ${es(bigger)} ${biggerFromBottom === 1 ? 'el más pequeño' : `el ${biggerFromBottom}.º más pequeño`} por superficie` : ''}. ${islands} de los ${n} son países insulares sin fronteras terrestres y ${landlocked} no ${plural(landlocked, 'tiene', 'tienen')} salida al mar. Por regiones, hay ${inRegions(byRegion)}.`;
export const listP3_smallest = ({ last, lastValue }) => `El mayor de esta lista, ${el(last, last.a)}, tiene ${figArea(lastValue)}. La columna «Cuadrado» da el lado de un cuadrado de la misma superficie, para que los tamaños sean más fáciles de imaginar.`;
export const listSection_smallest = ({ n }) => `Los ${n} más pequeños`;
export const listOrder_smallest = 'primero la menor superficie';
export const listCaption_smallest = ({ sourceName, licence, wbLicence }) => `El puesto 1 es el más pequeño. Superficie: ${sourceName}, ${licence}; la fuente no indica año. Población: Banco Mundial, último valor (el año va junto a cada cifra), ${wbLicence}. Cuadrado: el lado de un cuadrado de la misma superficie.`;
export const listDatasetName_smallest = ({ n }) => `Los ${n} países más pequeños por superficie`;
export const listDataset_smallest = ({ n }) => `Los ${n} países con menor superficie total en kilómetros cuadrados, del conjunto de datos world-countries, con la población del Banco Mundial.`;
export const listBlurb_smallest = ({ top, second, topValue, secondValue }) => `${top.name}, con ${figArea(topValue)}; después, ${second.name}, con ${figArea(secondValue)}.`;

// Lo mismo sin «en» («África 16, Europa 14»), para descripciones y celdas.
const regionCounts = (byRegion) => byRegion.map(({ place, n }) => `${place.regionName} ${n}`).join(', ');

export const listName_landlocked = 'Países sin salida al mar';
export const listTitle_landlocked = ({ n }) => `Países sin salida al mar: lista de los ${n} · World Survey`;
export const listDesc_landlocked = ({ n, largest, largestValue, double, tier }) => tierOf(tier, [
  `Los ${n} países sin salida al mar, con sus vecinos, superficie y población. El más grande: ${largest.name} (${figArea(largestValue)}). ${and(double.map((c, i) => (i === 0 ? El(c) : el(c))))} no ${vbL(double, 'tiene', 'tienen')} salida al mar por partida doble.`,
  `Los ${n} países sin salida al mar, con sus vecinos, superficie y población. El más grande es ${largest.name}, con ${figArea(largestValue)}.`,
]);
export const listDeck_landlocked = 'Todos los países sin salida al mar, con los vecinos que los rodean';
export const listP1_landlocked = ({ n, total, byRegion, absent }) => `${n} de los ${total} países no tienen salida al mar: ${inRegions(byRegion)}${absent.length ? `, y ninguno ${absent.map(enRegion).join(' ni ')}` : ''}.`;
export const listP2_landlocked = ({ largest, smallest, populous, largestValue, smallestValue, populousValue, populousYear }) => `El más grande ${es(largest)} ${el(largest, largest.a)} (${figArea(largestValue)}) y el más pequeño, ${el(smallest, smallest.a)} (${figArea(smallestValue)}); el más poblado ${es(populous)} ${el(populous, populous.a)}, con ${gente(populousValue)} en ${populousYear} (Banco Mundial).`;
export const listP3_landlocked = ({ double, enclaved }) => `${namesA(double, true)} solo ${vbL(double, 'limita', 'limitan')} con otros países sin salida al mar, así que para llegar al mar hay que cruzar al menos dos fronteras.${enclaved.length ? ` ${namesA(enclaved, true)} ${enclaved.length === 1 ? `${vb(enclaved[0], 'está', 'están')} ${adj(enclaved[0], 'rodead')}` : 'están rodeados cada uno'} por un solo país.` : ''}`;
export const listP4_landlocked = ({ source }) => `La condición de país sin salida al mar, las superficies y las fronteras son las que recoge ${source}, que no indica año.`;
export const listSection_landlocked = ({ n }) => `Los ${n} países sin salida al mar`;
export const listCaption_landlocked = ({ sourceName, licence, wbLicence }) => `Condición de país sin salida al mar, fronteras terrestres y superficie: ${sourceName}, ${licence}; la fuente no indica año. Población: Banco Mundial, último valor (el año va junto a cada cifra), ${wbLicence}. El nombre de cada vecino abre la comparación de los dos países.`;
export const listBlurb_landlocked = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; el más grande es ${largest.name}.`;

export const listName_island = 'Países insulares';
export const listTitle_island = ({ n }) => `Países insulares: lista de los ${n} · World Survey`;
export const listDesc_island = ({ n, largest, populous, largestValue, populousValue, tier }) => tierOf(tier, [`Los ${n} países insulares sin fronteras terrestres, con superficie y población. El más grande ${es(largest)} ${el(largest)} (${figArea(largestValue)}); el más poblado, ${el(populous)} (${figPeople(populousValue)}).`]);
export const listDeck_island = 'Todos los países insulares que no comparten frontera terrestre con ningún otro';
export const listP1_island = ({ n, total, byRegion }) => `${n} de los ${total} países son insulares y no tienen fronteras terrestres: ${inRegions(byRegion)}.`;
export const listP2_island = ({ largest, smallest, populous, fewest, largestValue, smallestValue, populousValue, populousYear, fewestValue }) => `Por superficie, el más grande ${es(largest)} ${el(largest, largest.a)} (${figArea(largestValue)}) y el más pequeño, ${el(smallest, smallest.a)} (${figArea(smallestValue)}). El más poblado ${es(populous)} ${el(populous, populous.a)}, con ${gente(populousValue)} en ${populousYear} (Banco Mundial), y el menos poblado, ${el(fewest, fewest.a)}, con ${int(fewestValue)}.`;
export const listP3_island = ({ examples, noBorder, source }) => `Un país con alguna frontera terrestre queda fuera, sea cual sea su geografía${examples.length ? `: ${namesA(examples)} ${vbL(examples, 'tiene', 'tienen')} una${examples.length > 1 ? ' cada uno' : ''}` : ''}.${noBorder.length ? ` ${namesA(noBorder, true)} tampoco ${vbL(noBorder, 'tiene', 'tienen')} fronteras terrestres, pero en los datos no ${vbL(noBorder, 'figura', 'figuran')} como ${noBorder.length === 1 ? 'país insular' : 'países insulares'}.` : ''} Las fronteras y las superficies son las que recoge ${source}, que no indica año.`;
export const listSection_island = ({ n }) => `Los ${n} países insulares`;
export const listCaption_island = ({ source, sourceName, licence, wbLicence }) => `Aquí son países insulares los que no tienen ninguna frontera terrestre, según los contornos de Natural Earth y las listas de fronteras de ${source}. Superficie: ${sourceName}, ${licence}; la fuente no indica año. Población: Banco Mundial, último valor (el año va junto a cada cifra), ${wbLicence}.`;
export const listSrcOutlines = ({ link, licence }) => `Contornos usados para distinguir las islas del continente: ${link} 1:50m <span>(${licence})</span>.`;
export const listBlurb_island = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; el más grande es ${largest.name}.`;

// Una capital con su país; la que se llama como su país se imprime una sola vez.
const capOf = (c) => (c.capitalSame ? el(c, c.a) : `${c.capitalHtml} (${c.a})`);
export const listName_capitals = 'Capitales del mundo';
export const listTitle_capitals = ({ n }) => `Capitales del mundo: lista de las ${n} · World Survey`;
export const listDesc_capitals = ({ n, north, south, northLat, southLat, tier }) => tierOf(tier, [`La capital de cada uno de los ${n} países, con sus coordenadas. La más al norte: ${north.capital} (${figLat(northLat)}); la más al sur: ${south.capital} (${figLat(southLat)}). Ordena por nombre o por latitud.`,
  `La capital de cada uno de los ${n} países, con coordenadas. Más al norte: ${north.capital} (${figLat(northLat)}); más al sur: ${south.capital} (${figLat(southLat)}). Ordena por nombre o latitud.`,
]);
export const listHead_capitals = ({ n }) => `Lista · ${n} capitales`;
export const listDeck_capitals = 'Cada país con su capital y la posición de esta, en latitud y longitud';
export const listP1_capitals = ({ n, north, south, northLat, southLat, southern }) => `De las ${n} capitales, la situada más al norte es ${capOf(north)}, a ${figLat(northLat)}, y la situada más al sur, ${capOf(south)}, a ${figLat(southLat)}. ${southern} capitales están al sur del ecuador.`;
export const listP2_capitals = ({ closeA, closeB, closeKm, lonely, lonelyNear, lonelyKm }) => `Las dos capitales más cercanas entre sí son ${capOf(closeA)} y ${capOf(closeB)}, separadas por ${figKm1(closeKm)} en línea recta. La más aislada es ${capOf(lonely)}: la capital más cercana, ${lonelyNear.capitalHtml}, está a ${figKm1(lonelyKm)}.`;
export const listP3_capitals = ({ source, wikidata }) => `Cada país aparece con una sola capital, la que nombra ${source}; las coordenadas son de Natural Earth${wikidata.length ? ` (de Wikidata para ${and(wikidata)})` : ''}, y las distancias son distancias ortodrómicas calculadas a partir de ellas.`;
export const listSection_capitals = ({ n }) => `Las ${n} capitales`;
export const listOrder_capitals = 'por país, A–Z';
export const listCaption_capitals = ({ sourceName, licence, wikidata }) => `Nombres de las capitales: ${sourceName}, ${licence}. Coordenadas: Natural Earth 1:10m populated places, dominio público${wikidata.length ? `; Wikidata (CC0 1.0) para ${and(wikidata)}` : ''}.`;
export const listSrcPositions = ({ link, wikidata }) => `Posición de las capitales: ${link} 1:10m populated places <span>(dominio público)</span>${wikidata.length ? `; Wikidata <span>(CC0 1.0)</span> para ${and(wikidata)}` : ''}.`;
export const listBlurb_capitals = ({ north, south, northLat, southLat }) => `Desde ${north.capital} (${figLat(northLat)}) hasta ${south.capital} (${figLat(southLat)}), con sus coordenadas.`;

export const listName_flags = 'Banderas del mundo';
export const listTitle_flags = ({ n }) => `Banderas del mundo: los ${n} países · World Survey`;
export const listDesc_flags = ({ n, byRegion, tier }) => tierOf(tier, [`Las banderas de los ${n} países en una sola página, agrupadas por región: ${regionCounts(byRegion)}. Cada bandera enlaza a su país.`]);
export const listHead_flags = ({ n }) => `Lista · ${n} banderas`;
export const listHeadRight_flags = ({ regions }) => `${regions} regiones`;
export const listDeck_flags = 'La bandera de cada país, por regiones, con enlace a la ficha del país';
export const listP1_flags = ({ n, byRegion }) => `Las banderas de los ${n} países, agrupadas por región: ${inRegions(byRegion)}. Cada bandera abre la ficha de su país, con un mapa, la capital y las cifras principales.`;
export const listP2_flags = ({ sourceName }) => `Todas las banderas están dibujadas aquí en el mismo marco de 4:3, a partir de ${sourceName}, así que no se muestran las proporciones oficiales.`;
export const listSection_flags = ({ place }) => `Banderas ${deRegion(place)}`;
export const listFig_flags = ({ n }) => `${n} banderas`;
export const listBlurb_flags = ({ byRegion }) => `Todas las banderas por región: ${regionCounts(byRegion)}.`;

// ---------- /lists/ ----------

export const listsIndexTitle = 'Listas de países: clasificaciones y capitales · World Survey';
export const listsIndexDesc = ({ n, total, tier }) => tierOf(tier, [`${n} listas que abarcan los ${total} países: población, superficie, economía, salud, territorio, energía, gobernanza, capitales y banderas; cada cifra, con su año y su fuente.`,
  `${n} listas de los ${total} países: población, superficie, economía, salud, territorio, energía, gobernanza, capitales y banderas, con año y fuente.`,
]);
export const listsIndexH1 = 'Listas de países';
export const listsIndexHead = ({ n }) => `Índice de listas · ${n} hojas`;
export const nCountriesLabel = ({ n }) => `${n} países`;
export const listsIndexDeck = ({ total }) => `Clasificaciones y listas de referencia de los ${total} países, elaboradas con las mismas cifras que las fichas de países`;
export const listsIndexMore = 'Los puntos más altos y el lado de la carretera por el que se circula proceden de Wikidata, y las puntuaciones de gobernanza, de los Indicadores mundiales de gobernanza del Banco Mundial.';
export const listsIndexLead = ({ n, total, source }) => `Estas ${n} listas clasifican o agrupan los ${total} países de este atlas: los 193 Estados miembros de las Naciones Unidas más la Ciudad del Vaticano y Palestina. Las cifras proceden del Banco Mundial y de ${source}; cada una lleva su año cuando la fuente lo da, y un país sin cifra aparece como «sin datos», nunca como cero. ${esc(listsIndexMore)}`;
export const listsIndexSecond = ({ href }) => `Cada lista enlaza cada país con su ficha, y las tablas se pueden ordenar y filtrar por región. Para ver dos países lado a lado, consulta las <a href="${href}">comparaciones entre vecinos</a>.`;
export const listsIndexSection = 'Todas las listas';
export const listsIndexItemList = 'Listas de países';
export const listsIndexComputed = 'Los puestos, las medianas, las densidades y las distancias los calcula World Survey a partir de estas fuentes.';
export const listsIndexSourceWgi = ({ link, licence }) => `Puntuaciones de gobernanza: ${link}, último valor de cada país ${licence}.`;
export const listsIndexSourceWikidata = ({ link, licence }) => `Puntos más altos y lado de circulación: ${link} ${licence}.`;
export const listsIndexSourceFacts = ({ link, licence, date }) => `Cifras de las listas de Población, Economía, Territorio y energía, y Conectividad: ${link}, último valor de cada país ${licence}; las que antes no estaban en las fichas de países se consultaron el ${F.date(date)}.`;

// ---------- Listas hechas con los datos: una clasificación por dato ----------

// El nombre corto de una fuente dentro de una frase: «el Banco Mundial», «Wikidata».
const laFuente = (source) => (source === srcWb ? 'el Banco Mundial' : source);
const deFuente = (source) => (source === srcWb ? 'del Banco Mundial' : `de ${source}`);

export const rankingTitle = ({ list, tier }) => tierOf(tier, [`${list} · World Survey`, list]);
export const cellWithData = 'Países con datos';
export const rankingTied = ({ k }) => `${int(k)} países`;
export function rankingLead({ most, tops, n, fig, when, source }) {
  const k = tops.length, tail = `${when ? ` en ${when}` : ''} (${source})`;
  if (k <= 4) return `${namesA(tops, true)} ${vbL(tops, 'tiene', 'tienen')} ${most} de los ${n} países con datos: ${fig}${tail}.`;
  return `${int(k)} de los ${n} países con datos tienen ${most}: ${fig}${tail}.`;
}
export const rankingFollows = ({ second, fig, when }) => `Después ${vb(second, 'viene', 'vienen')} ${el(second, second.a)}, con ${fig}${when ? ` (${when})` : ''}.`;
export function rankingBottom({ bottoms, fig, when }) {
  const k = bottoms.length;
  if (k === 1) return `En el otro extremo de la lista ${vbL(bottoms, 'está', 'están')} ${namesA(bottoms)}, con ${fig}${when ? ` (${when})` : ''}.`;
  if (k <= 4) return `En el otro extremo de la lista están ${namesA(bottoms)}, cada uno con ${fig}.`;
  return `En el otro extremo de la lista hay ${nPaises(k)} con ${fig}.`;
}
export const rankingMedian = ({ fig, split }) => (split ? `La mediana es de ${fig}: la mitad de los países está por encima y la otra mitad, por debajo.` : `La mediana es de ${fig}.`);
export const rankingYears = ({ lo, hi, source }) => (lo == null ? '' : lo === hi ? `Todas las cifras son de ${lo}.` : `Cada cifra es la última que publica ${laFuente(source)} para el país, así que los años van de ${lo} a ${hi}.`);
export const rankingUndated = ({ date }) => `Las cifras son las que constaban en Wikidata el ${F.date(date)}; la fuente no indica año.`;
export const rankingRoundedRanks = 'Los puestos usan los valores sin redondear, así que dos países pueden mostrar la misma cifra redondeada con puestos distintos.';
export const rankingStale = ({ items, minYear }) => (items.length <= 8 ? listStale({ items, minYear }) : `${nPaises(items.length)} tienen cifras anteriores a ${minYear}: aparecen bajo la clasificación, pero sin puesto.`);
export const rankingMissing = ({ countries, source }) => (countries.length <= 8
  ? `${cap(laFuente(source))} no tiene cifra para ${namesA(countries)}; ${vbL(countries, 'aparece', 'aparecen')} al final, sin puesto.`
  : `${nPaises(countries.length)} no tienen cifra en los datos ${deFuente(source)} y aparecen al final, sin puesto.`);
export const rankingMissingPeak = ({ k }) => `${nPaises(k)} ${plural(k, 'aparece', 'aparecen')} al final, sin puesto: Wikidata no tiene su punto más alto, o recoge dos altitudes distintas para él.`;
// El orden, tomado del final de la línea del dato («de mayor a menor»).
export const rankingSectionSub = ({ deck, order }) => order || deck;
export const rankingTableCaption = ({ row, source, licence, dated }) => `${rankCaption} ${row}: ${source}${dated ? ', último valor de cada país (el año va junto a cada cifra)' : ', tal como se consultó; sin año'}, ${licence}.`;
export const rankingPeakSource = ({ name }) => `${name} (declaraciones P610 y P2044)`;
export const rankingStaleCaption = ({ minYear }) => `Las cifras anteriores a ${minYear} se muestran, pero no se clasifican.`;
export function rankingDesc({ by, n, source, years, top, k, topFig, bottom, bottomFig, medFig, tier }) {
  const head = `${n} países por ${by} (${source}${years ? `, ${years}` : ''}).`;
  const first = k === 1 ? `La cifra más alta: ${top.name}, ${topFig}` : `${int(k)} países comparten la cifra más alta, ${topFig}`;
  return tierOf(tier, [
    `${head} ${first}; la más baja: ${bottom.name}, ${bottomFig}; mediana: ${medFig}.`,
    `${head} ${first}; mediana: ${medFig}.`,
    `${head} ${first}.`,
    `${head} Cada cifra lleva su año y su fuente.`,
  ]);
}
export const rankingDatasetDesc = ({ list, deck, lead, order, n, source, years }) => `${cap(list.replace(/^Países por /, ''))} de ${n} países: ${low(lead || deck)}, ${years ? `último valor ${deFuente(source)} para cada país (${years})` : `según ${source}`}, ${order || 'de mayor a menor'}.`;
export const rankingBlurb = ({ top, k, topFig, bottom, bottomFig }) => (k === 1 ? `Primer puesto: ${top.name}, con ${topFig}; último: ${bottom.name}, con ${bottomFig}.` : `${int(k)} países comparten el primer puesto, con ${topFig}; último: ${bottom.name}, con ${bottomFig}.`);
export const rankingComputed = 'Los puestos y la mediana los calcula World Survey a partir de estas cifras.';
export const rankingSourceWb = ({ link, sourceLink, licence }) => `${link}: ${sourceLink}, último valor de cada país ${licence}.`;
export const rankingGovernanceNote = 'La puntuación va de 0 a 100, y una puntuación más alta indica mejor gobernanza. Es una estimación con un margen de error, así que las diferencias pequeñas entre países significan poco.';
export const rankingPeakWhat = 'Punto más alto y altitud (declaraciones P610 y P2044)';
export const rankingPeakLead = ({ tops, n, peak, fig }) => (tops.length === 1
  ? `${namesA(tops, true)} ${vbL(tops, 'tiene', 'tienen')} el punto más alto de los ${n} países con datos: ${peak}, con ${fig} (Wikidata).`
  : `${namesA(tops, true)} comparten el punto más alto de los ${n} países con datos: ${peak}, con ${fig} (Wikidata).`);
export const rankingPeakBottom = ({ bottom, peak, fig }) => `En el otro extremo de la lista ${vb(bottom, 'está', 'están')} ${el(bottom, bottom.a)}, donde el punto más alto (${peak}) alcanza ${fig}.`;
export const rankingPeakCounts = ({ over4000, under500 }) => `${cap(nPaises(over4000))} ${plural(over4000, 'tiene', 'tienen')} algún punto por encima de los 4000 m y ${under500} no ${plural(under500, 'tiene', 'tienen')} nada por encima de los 500 m.`;
export const datasetWikidataPublisher = 'colaboradores de Wikidata';
export const datasetPeakTitle = 'Wikidata: punto más alto (P610) y altitud sobre el nivel del mar (P2044)';

// ---------- La lista de los países donde se conduce por la izquierda ----------

export const leftTitle = ({ n }) => `Países donde se conduce por la izquierda (${n}) · World Survey`;
export const leftDesc = ({ n, total, byRegion, top, tier }) => tierOf(tier, [
  `Los ${n} países (de ${total}) donde se circula por la izquierda, por región: ${regionCounts(byRegion)}. El más poblado ${es(top)} ${el(top)}.`,
  `Los ${n} países (de ${total}) donde se circula por la izquierda: ${regionCounts(byRegion)}.`,
  `Los ${n} países (de ${total}) donde se circula por la izquierda, con capital, población y región.`,
]);
export const leftDeck = 'Todos los países donde se circula por el lado izquierdo de la carretera';
export const leftCellLeft = 'Por la izquierda';
export const leftCellRight = 'Por la derecha';
export const cellRegions = 'Regiones';
export const leftLead = ({ n, total, byRegion }) => `En ${n} de los ${total} países se conduce por la izquierda: ${inRegions(byRegion)}. En los otros ${total - n} se conduce por la derecha.`;
export const leftSecond = ({ top, population, year, largest, area }) => `El más poblado de ellos ${es(top)} ${el(top, top.a)}, con ${gente(population)} en ${year} (Banco Mundial); el más grande por superficie, ${el(largest, largest.a)}, con ${figArea(area)}.`;
export const leftThird = ({ islands, n }) => `${islands} de los ${n} son países insulares sin fronteras terrestres.`;
export const leftSource = ({ date }) => `El lado es el que constaba en Wikidata el ${F.date(date)}; la fuente no indica año.`;
export const leftSection = ({ n }) => `Los ${n} países donde se conduce por la izquierda`;
export const leftCaption = ({ wc, wb }) => `Lado de circulación: Wikidata (declaración P1622), CC0 1.0, tal como se consultó; sin año. Capital y superficie: ${wc}. Población: Banco Mundial, último valor (el año va junto a cada cifra), ${wb}.`;
export const leftWhat = 'Lado de circulación (declaración P1622)';
export const leftWcWhat = 'Capitales y superficie';
export const leftBlurb = ({ byRegion, total, n }) => `${cap(inRegions(byRegion))}; en los otros ${total - n} países se conduce por la derecha.`;
export const leftComputed = 'Los recuentos los calcula World Survey a partir de estas declaraciones.';

// ---------- Páginas de idiomas, monedas y organizaciones: lo que comparten ----------

export const colGdp = 'PIB';
export const hubRelatedLists = 'Listas relacionadas';
export const hubFind = 'Encuentra estos países en el globo';
export const hubRetrievedTwo = ({ membership, rest }) => `Pertenencia consultada el ${F.date(membership)}; las demás cifras, el ${F.date(rest)}.`;
export const hubComputed = 'Los recuentos y los totales los calcula World Survey a partir de estas cifras.';
export const hubSourcePopulation = ({ link, licence }) => `Población: ${link}, último valor de cada país ${licence}.`;
export const hubSourceGdpPopulation = ({ link, licence }) => `PIB en dólares corrientes y población: ${link}, último valor de cada país ${licence}.`;
export const hubOrgWcWhat = 'Nombres de los países, capitales, regiones y superficie';
export const hubMore_languages = 'Más idiomas';
export const hubMore_currencies = 'Más monedas';
export const hubMore_organisations = 'Más organizaciones';
export const moreLabel = 'Más';
export const firstNames = ({ names, limit }) => (names.length <= limit + 1 ? and(names) : `${names.slice(0, limit).join(', ')} y ${names.length - limit} más`);
export const inRegionsText = ({ byRegion }) => inRegions(byRegion);
export const hubTogether = ({ k, population, years, area }) => `Juntos, los ${k} países suman ${gente(population)} según las últimas cifras del Banco Mundial (${yearsTo(years)}) y ocupan ${figArea(area)}.`;
export const hubBiggest = ({ top, population, year, largest, area }) => (top.iso3 && top.iso3 === largest.iso3
  ? `${El(top, top.a)} ${es(top)} a la vez el más poblado y el más grande por superficie, con ${gente(population)} en ${year} (Banco Mundial) y ${figArea(area)}.`
  : `El más poblado ${es(top)} ${el(top, top.a)}, con ${gente(population)} en ${year} (Banco Mundial); el más grande por superficie, ${el(largest, largest.a)}, con ${figArea(area)}.`);

// ---------- Idiomas ----------
// `name` es el idioma en español y en minúscula (data/names.json). Su artículo («el español», «la lengua de
// señas de Nueva Zelanda») sale de la gramática.

const elIdioma = (name) => G.nomLanguage(name);
const esIdioma = (name) => (G.languageForm(name).plural ? 'son' : 'es');

export const languagesTitle = 'Idiomas oficiales del mundo por país · World Survey';
export const languagesH1 = 'Idiomas';
export const languagesDeck = ({ total }) => `Los idiomas oficiales de los ${total} países, cada uno con los países donde es oficial`;
export const languagesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} idiomas oficiales de los ${total} países, según world-countries: ${top.map(({ name, k }, i) => `${name} en ${k}${i ? '' : ' países'}`).join(', ')}. Una página por idioma, con sus países.`]);
export const languagesHead = ({ n }) => `Índice de idiomas · ${n} hojas`;
export const languagesLead = ({ n, total, href, top, topK, single, source }) => `${source} recoge ${n} idiomas oficiales en los ${total} países de este atlas. El que figura en más países es ${G.languageForm(top).article} <a href="${href}">${esc(top)}</a>, en ${topK}; ${single} idiomas figuran en un solo país.`;
export const languagesSecond = 'Cada idioma abre una página con los países donde es oficial, sus capitales, su población y su superficie. La lista solo recoge idiomas oficiales y no dice nada sobre cuántas personas hablan cada uno.';
export const languagesSection = 'Todos los idiomas';
export const mostCountriesFirst = 'primero los de más países';
export const hubCountries = ({ k }) => nPaises(k);
export const languageTitle = ({ name, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${cap(name)}: idioma oficial ${de(c)} · World Survey` : `${cap(name)}: idioma oficial de ${k} países · World Survey`,
  `${cap(name)}: un idioma oficial · World Survey`,
  `Idioma ${name} · World Survey`,
]);
export function languageDesc({ name, k, total, c, first, population, year, tier }) {
  const is = `${cap(elIdioma(name))} ${esIdioma(name)} idioma oficial`;
  if (k === 1) {
    const extras = [c.capital ? `la capital (${c.capital})` : null, population ? `la población (${figPeople(population)} en ${year})` : null, 'los demás idiomas del país'].filter(Boolean);
    return tierOf(tier, [
      `${is} ${de(c)}, según world-countries. Con ${and(extras)}.`,
      `${is} ${de(c)}, según world-countries, con la capital, la población y los demás idiomas del país.`,
      `${is} ${de(c)}, según world-countries.`,
    ]);
  }
  return tierOf(tier, [
    `${is} de ${k} de los ${total} países, según world-countries: ${first}. Con la capital, la población y la superficie de cada uno.`,
    `${is} de ${k} de los ${total} países, según world-countries, con la capital, la población y la superficie de cada uno.`,
  ]);
}
export const languageHead = ({ k }) => `Idioma · ${nPaises(k)}`;
export const languageDeck = ({ k, c }) => (k === 1 ? `Idioma oficial ${de(c)}` : `Idioma oficial de ${k} países`);
export const cellCountries = 'Países';
export const languageLead = ({ name, k, total, byRegion, c, place, source }) => (k === 1
  ? `${source} recoge ${esc(elIdioma(name))} como idioma oficial de uno de los ${total} países de este atlas: ${el(c, c.a)}, ${esc(enLugar(place))}.`
  : `${source} recoge ${esc(elIdioma(name))} como idioma oficial de ${k} de los ${total} países de este atlas: ${inRegions(byRegion)}.`);
export const languageOne = ({ c, population, year, area, name }) => `${El(c, c.a)} ${vb(c, 'tiene', 'tienen')} ${gente(population)} (${year}, Banco Mundial) y una superficie de ${figArea(area)}. Esa es la población del país, no el número de hablantes de ${esc(name)}.`;
export const languageOneNoPop = ({ c, area }) => `${El(c, c.a)} ${vb(c, 'tiene', 'tienen')} una superficie de ${figArea(area)}. El Banco Mundial no publica su cifra de población.`;
export const languageNotSpeakers = ({ name }) => `Estas son las poblaciones de los países, no el número de hablantes de ${esc(name)}.`;
export const languageOthers = ({ k, links }) => `El país tiene ${k === 1 ? 'otro idioma oficial' : `otros ${k} idiomas oficiales`}: ${and(links)}.`;
export const languageLimit = 'La lista sigue a world-countries, que solo recoge idiomas oficiales y no dice nada sobre cuántas personas hablan cada uno.';
export const languageSection = ({ name, k }) => (k === 1 ? `El país con ${name} como idioma oficial` : `Los ${k} países con ${name} como idioma oficial`);
export const languageOtherCol = 'Otros idiomas oficiales';
export const languageCaption = ({ wc, wb }) => `Idiomas oficiales, capital y superficie: ${wc}; la fuente no indica año. Población: Banco Mundial, último valor (el año va junto a cada cifra), ${wb}.`;
export const languageAlongside = ({ name }) => `Comparten país con ${elIdioma(name)}`;
export const languageMoreOf = ({ place }) => `Más idiomas ${deRegion(place)}`;
export const languageWcWhat = 'Idiomas oficiales, nombres de los países, capitales, regiones y superficie';

// ---------- Monedas ----------
// Una moneda es { name, en, code, symbol }: `name` llega en español y en minúscula. Su artículo («el euro»,
// «la libra esterlina») sale de la gramática.

const laMoneda = (x) => G.nomCurrency(x.name);
export const currenciesTitle = 'Monedas del mundo por país · World Survey';
export const currenciesH1 = 'Monedas';
export const currenciesDeck = ({ total }) => `Las monedas de los ${total} países, cada una con los países donde figura`;
export const currenciesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} monedas de los ${total} países, según world-countries: ${top.slice(0, 2).map(({ currency, k }, i) => `${laMoneda(currency)} en ${k}${i ? '' : ' países'}`).join(', ')}. Una página por moneda, con sus países.`]);
export const currenciesHead = ({ n }) => `Índice de monedas · ${n} hojas`;
export const currenciesLead = ({ n, total, href, top, topK, single, source }) => `${source} recoge ${n} monedas en los ${total} países de este atlas. La que figura en más países es ${G.currencyArticle(top.name)} <a href="${href}">${esc(top.name)}</a>, en ${topK}; ${single} monedas figuran en un solo país.`;
export const currenciesSecond = 'Cada moneda abre una página con los países donde figura, sus capitales, su PIB y su población. Algunos países tienen más de una moneda, y el conjunto de datos puede tardar en reflejar un cambio de moneda.';
export const currenciesSection = 'Todas las monedas';
export const currencyLabel = ({ currency }) => `${cap(currency.name)} (${currency.code})`;
export const currencyTitle = ({ currency, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${cap(currency.name)} (${currency.code}): moneda ${de(c)} · World Survey` : `${cap(currency.name)} (${currency.code}): moneda de ${k} países · World Survey`,
  `${cap(currency.name)} (${currency.code}): países donde se usa · World Survey`,
  `${cap(currency.name)} (${currency.code}) · World Survey`,
  `${cap(currency.name)} · World Survey`,
]);
export function currencyDesc({ currency, k, total, c, first, tier }) {
  const is = `${cap(laMoneda(currency))} (${currency.code}) es moneda`;
  return tierOf(tier, k === 1
    ? [
        `${is} ${de(c)}, según world-countries. Con ${c.capital ? `la capital (${c.capital}), ` : ''}el PIB, la población y las demás monedas del país.`,
        `${is} ${de(c)}, según world-countries, con el PIB y la población.`,
      ]
    : [
        `${is} de ${k} de los ${total} países, según world-countries: ${first}. Con el PIB y la población de cada uno.`,
        `${is} de ${k} de los ${total} países, según world-countries, con el PIB y la población de cada uno.`,
      ]);
}
export const currencyHead = ({ k }) => `Moneda · ${nPaises(k)}`;
export const currencyDeck = ({ currency, k, c }) => `${currency.code}${currency.symbol ? ` · ${currency.symbol}` : ''} · ${k === 1 ? `moneda ${de(c)}` : `moneda de ${k} países`}`;
export const cellIsoCode = 'Código ISO';
export const cellLargestEconomy = 'Mayor economía';
export const currencyLead = ({ currency, k, total, byRegion, c, place, source }) => (k === 1
  ? `${source} recoge ${esc(laMoneda(currency))} (${esc(currency.code)}) como moneda de uno de los ${total} países de este atlas: ${el(c, c.a)}, ${esc(enLugar(place))}.`
  : `${source} recoge ${esc(laMoneda(currency))} (${esc(currency.code)}) como moneda de ${k} de los ${total} países de este atlas: ${inRegions(byRegion)}.`);
export const currencyEconomy = ({ top, gdp, year, populous, population, populationYear }) => (top.iso3 && top.iso3 === populous.iso3
  ? `${El(top, top.a)} ${es(top)} a la vez la mayor economía y el país más poblado entre ellos, con un PIB de ${dolares(gdp)} en ${year} (Banco Mundial, dólares corrientes) y ${gente(population)} en ${populationYear}.`
  : `La mayor economía entre ellos es la ${de(top, top.a)}, con un PIB de ${dolares(gdp)} en ${year} (Banco Mundial, dólares corrientes); el más poblado ${es(populous)} ${el(populous, populous.a)}, con ${gente(population)} en ${populationYear}.`);
export const currencyOne = ({ c, gdp, year, population, populationYear }) => `${El(c, c.a)} ${vb(c, 'tuvo', 'tuvieron')} un PIB de ${dolares(gdp)} en ${year} (Banco Mundial, dólares corrientes) y ${gente(population)} en ${populationYear}.`;
export const currencyOneNoGdp = ({ c, population, populationYear }) => (population
  ? `${El(c, c.a)} ${vb(c, 'tenía', 'tenían')} ${gente(population)} en ${populationYear} (Banco Mundial). El Banco Mundial no publica su PIB.`
  : `El Banco Mundial no publica cifras de PIB ni de población sobre ${el(c, c.a)}.`);
export const currencyOthers = ({ k, links }) => `El país tiene ${k === 1 ? 'otra moneda' : `otras ${k} monedas`}: ${and(links)}.`;
export const currencyLimit = 'La lista sigue a world-countries 5.1.0. Algunos países tienen más de una moneda, y el conjunto de datos puede tardar en reflejar un cambio de moneda.';
export const currencySection = ({ currency, k }) => (k === 1 ? `El país con ${laMoneda(currency)} como moneda` : `Los ${k} países con ${laMoneda(currency)} como moneda`);
export const currencyOtherCol = 'Otras monedas';
export const currencyCaption = ({ wc, wb }) => `Monedas y capitales: ${wc}; la fuente no indica año. PIB en dólares corrientes y población: Banco Mundial, último valor (el año va junto a cada cifra), ${wb}.`;
export const currencyAlongside = ({ currency }) => `Comparten país con ${laMoneda(currency)}`;
export const currencyMoreOf = ({ place }) => `Más monedas ${deRegion(place)}`;
export const currencyWcWhat = 'Monedas con sus códigos y símbolos, nombres de los países, capitales y regiones';

// ---------- Organizaciones internacionales ----------
// orgName_: como se imprime en enlaces y títulos, con la sigla española cuando la hay (OTAN, OCDE, AELC,
// CEDEAO, OPEP). orgFull_: el nombre formal. orgAlso_: a quién más cuenta la organización fuera de los 195.

// El artículo de una organización por su primera palabra: «la OTAN», «el G20», «las Naciones Unidas».
const orgArt = (name) => (/^Naciones(?= |$)/.test(name) ? 'las' : /^(Unión|Liga|Organización|Asociación|Comunidad|Mancomunidad|OTAN|OCDE|AELC|OSCE|CEDEAO|CARICOM|ASEAN|OPEP)(?= |$)/.test(name) ? 'la' : 'el');
const laOrg = (name) => `${orgArt(name)} ${name}`;
const deOrg = (name) => (orgArt(name) === 'el' ? `del ${name}` : `de ${orgArt(name)} ${name}`);

export const orgName_un = 'Naciones Unidas';
export const orgAlso_un = 'Los otros dos países de este atlas, la Ciudad del Vaticano y Palestina, son Estados observadores en las Naciones Unidas, no miembros.';
export const orgName_eu = 'Unión Europea';
export const orgName_nato = 'OTAN';
export const orgFull_nato = 'Organización del Tratado del Atlántico Norte';
export const orgName_au = 'Unión Africana';
export const orgAlso_au = 'La Unión Africana cuenta 55 Estados miembros. El número 55, la República Árabe Saharaui Democrática, no es uno de los 195 países de este atlas.';
export const orgName_oecd = 'OCDE';
export const orgFull_oecd = 'Organización para la Cooperación y el Desarrollo Económicos';
export const orgName_g20 = 'G20';
export const orgFull_g20 = 'Grupo de los Veinte';
export const orgAlso_g20 = 'La Unión Europea y la Unión Africana también son miembros del G20. No son países, así que no están en esta lista.';
export const orgName_g7 = 'G7';
export const orgFull_g7 = 'Grupo de los Siete';
export const orgName_arabLeague = 'Liga Árabe';
export const orgFull_arabLeague = 'Liga de los Estados Árabes';
export const orgName_efta = 'AELC';
export const orgFull_efta = 'Asociación Europea de Libre Comercio';
export const orgName_osce = 'OSCE';
export const orgFull_osce = 'Organización para la Seguridad y la Cooperación en Europa';
export const orgAlso_osce = 'La OSCE llama Estados participantes a sus miembros. La Santa Sede es uno de ellos y aparece aquí como Ciudad del Vaticano.';
export const orgName_nordicCouncil = 'Consejo Nórdico';
export const orgAlso_nordicCouncil = 'Las Islas Feroe, Groenlandia y Åland también envían miembros al Consejo Nórdico, dentro de las delegaciones de Dinamarca y Finlandia.';
export const orgName_ecowas = 'CEDEAO';
export const orgFull_ecowas = 'Comunidad Económica de Estados de África Occidental';
export const orgName_apec = 'APEC';
export const orgFull_apec = 'Foro de Cooperación Económica Asia-Pacífico';
export const orgAlso_apec = 'El APEC tiene 21 economías miembros. Hong Kong y China Taipéi son las dos que no están entre los 195 países de este atlas.';
export const orgName_caricom = 'CARICOM';
export const orgFull_caricom = 'Comunidad del Caribe';
export const orgAlso_caricom = 'La CARICOM tiene 15 miembros de pleno derecho. El número 15, Montserrat, es un territorio británico de ultramar y no uno de los 195 países de este atlas.';
export const orgName_asean = 'ASEAN';
export const orgFull_asean = 'Asociación de Naciones del Sudeste Asiático';
export const orgName_commonwealth = 'Mancomunidad de Naciones';
export const orgName_councilOfEurope = 'Consejo de Europa';
export const orgName_opec = 'OPEP';
export const orgFull_opec = 'Organización de Países Exportadores de Petróleo';
export const orgName_gcc = 'Consejo de Cooperación del Golfo';
export const orgName_sco = 'Organización de Cooperación de Shanghái';
export const orgName_pif = 'Foro de las Islas del Pacífico';

export const organisationsTitle = 'Organizaciones internacionales y sus miembros · World Survey';
export const organisationsH1 = 'Organizaciones internacionales';
export const organisationsDeck = ({ n }) => `${n} organizaciones y los países que pertenecen a cada una`;
export const organisationsDesc = ({ n, names, tier }) => tierOf(tier, [5, 3].map((k) => `Países miembros de ${n} organizaciones internacionales: ${and(names.slice(0, k))}. Cada lista coincide con el recuento de la propia organización.`));
export const organisationsHead = ({ n }) => `Índice de organizaciones · ${n} hojas`;
export const organisationsLead = ({ n, total, date }) => `Este atlas sigue la pertenencia de sus ${total} países a ${n} organizaciones internacionales. Las listas son las que constaban en Wikidata el ${F.date(date)}, y cada una se publica solo cuando su recuento coincide con la lista de miembros de la propia organización.`;
export const organisationsSecond = 'Cada organización abre una página con sus países miembros, sus capitales, su población y su superficie. Las organizaciones cuyo registro en Wikidata no coincide con su propia lista quedan fuera hasta que coincida.';
export const organisationsSection = 'Todas las organizaciones';
export const mostMembersFirst = 'primero las de más miembros';
export const organisationMembers = ({ k }) => `${k} ${plural(k, 'miembro', 'miembros')}`;
export const organisationSub = ({ full, regions }) => (full ? `${full}: ${regions}` : regions);
export const organisationTitle = ({ name, k, tier }) => tierOf(tier, [`${name}: los ${k} países miembros · World Survey`, `${name}: países miembros · World Survey`, `${name} · World Survey`]);
export const organisationDesc = ({ name, full, k, total, byRegion, first, tier }) => tierOf(tier, [
  `Los ${k} países miembros ${deOrg(name)}${full ? ` (${full})` : ''}: ${first}. Con la capital, la población y la superficie de cada uno.`,
  `Los ${k} países miembros ${deOrg(name)}${full ? ` (${full})` : ''}, entre los ${total} países: ${regionCounts(byRegion)}.`,
  `Los ${k} países miembros ${deOrg(name)}, con la capital, la población y la superficie de cada uno.`,
]);
export const organisationHead = ({ k }) => `Organización · ${k} países miembros`;
export const organisationDeck = ({ full, k, date }) => `${full ? `${full} · ` : ''}${k} países miembros, según constaba en Wikidata el ${F.date(date)}`;
export const cellMemberCountries = 'Países miembros';
export const organisationLead = ({ name, full, k, total, byRegion }) => `${cap(laOrg(name))}${full ? ` (${full})` : ''} ${orgArt(name) === 'las' ? 'tienen' : 'tiene'} ${k} países miembros entre los ${total} de este atlas: ${inRegions(byRegion)}.`;
export const organisationSource = ({ date }) => `La pertenencia es la que constaba en Wikidata el ${F.date(date)}; el recuento coincide con la lista de miembros de la propia organización.`;
export const organisationSection = ({ name, k }) => `Los ${k} países miembros ${deOrg(name)}`;
export const organisationCaption = ({ wc, wb }) => `Pertenencia: Wikidata (declaración P463), CC0 1.0, tal como se consultó; sin año. Capital y superficie: ${wc}. Población: Banco Mundial, último valor (el año va junto a cada cifra), ${wb}.`;
export const organisationShares = ({ name }) => `Organizaciones que comparten miembros con ${laOrg(name)}`;
export const organisationSharesNone = 'Otras organizaciones';
export const organisationShared = ({ k }) => `${k} en común`;
export const organisationWhat = ({ qid }) => `Pertenencia (declaración P463 del elemento ${qid})`;
export const organisationWhatAll = 'Pertenencia (declaración P463)';

// ---------- Comparaciones de dos países vecinos ----------

const ratioKind = (r) => (r >= 1.995 ? 'times' : (r - 1) * 100 >= 0.05 ? 'pct' : 'equal');
// «A frente a B en 2025», o «A en 2025 frente a B en 2023» cuando los años difieren.
const against = (vs, fmt) => (vs.yh === vs.yl ? `${fmt(vs.hv)} frente a ${fmt(vs.lv)}${vs.yh ? ` en ${vs.yh}` : ''}` : `${fmt(vs.hv)} en ${vs.yh} frente a ${fmt(vs.lv)} en ${vs.yl}`);
// Lo que comparten los dos: «en Europa occidental», «en América».
const sharedIn = (scope, placeA) => (scope === 'subregion' ? enLugar(placeA) : enRegion(placeA));
const sharedOf = (scope, placeA) => (scope === 'subregion' ? deLugar(placeA) : deRegion(placeA));
// Dos nombres unidos por «y» o «e»: «Perú y Chile», «Irán e Irak», «China y la India».
const yDe = (text) => G.andWord(text);
const pairText = (a, b) => `${a.name} ${yDe(b.name)} ${b.name}`;

export const compareTitle = ({ a, b, tier }) => tierOf(tier, [': comparación de tamaño, población y economía · World Survey', ': comparación de tamaño y población · World Survey', ': comparación · World Survey', ' · World Survey', ''].map((t) => `${pairText(a, b)}${t}`));
export function compareDesc({ a, b, popA, popB, areaA, areaB, km, full, tier }) {
  const who = `${a.name} (${popA != null ? `${figPeople(popA)} hab., ` : ''}${figArea(areaA)}) ${yDe(b.name)} ${b.name} (${popB != null ? `${figPeople(popB)} hab., ` : ''}${figArea(areaB)})`;
  return tierOf(tier, [
    ...(full ? [
      `${who}: comparación de PIB, densidad, esperanza de vida, capitales a ${int(km)} km y vecinos comunes.`,
      `${who}: comparación de PIB, densidad, esperanza de vida y capitales a ${int(km)} km.`,
    ] : [
      `${who}: comparación de superficie, capitales a ${int(km)} km, idiomas, moneda y las cifras que publica el Banco Mundial.`,
      `${who}: comparación de superficie, capitales a ${int(km)} km, idiomas y moneda.`,
    ]),
    `${who}: comparación lado a lado, con años y fuentes.`,
    `${a.name} (${figArea(areaA)}) ${yDe(b.name)} ${b.name} (${figArea(areaB)}): comparación de población, PIB y capitales a ${int(km)} km.`,
    `${pairText(a, b)}: ${figArea(areaA)} frente a ${figArea(areaB)}, capitales a ${int(km)} km.`,
  ]);
}
export const compareHead = 'Comparación · países limítrofes';
export const compareH1 = ({ a, b }) => `${a.html} <i>${yDe(b.name)}</i> ${b.html}<i>: comparación</i>`;
export const compareDeck = ({ scope, placeA, placeB }) => `${scope ? `Dos países vecinos ${esc(sharedOf(scope, placeA))}` : `Vecinos entre ${esc(placeA.regionName)} ${yDe(placeB.regionName)} ${esc(placeB.regionName)}`}: población, territorio, economía y capitales, lado a lado`;
export const compareCapital = ({ c }) => `Capital: ${c.capitalHtml}`;
export const compareMapCaption = ({ a, b, ringed, shared: any, centre }) => `${El(a, a.html)} ${yDe(el(b))} ${el(b, b.html)}, con rayados en sentidos opuestos${ringed.length ? `; ${los(ringed, (c) => c.html)}, ${ringed.length === 1 ? adj(ringed[0], 'rodead') : 'rodeados'} con un círculo` : ''}; las capitales, ${a.capitalHtml} ${yDe(b.capital)} ${b.capitalHtml}, marcadas con triángulos y unidas por una línea discontinua${any ? '; los países que limitan con ambos, sombreados' : ''}. Proyección ortográfica centrada en <b>${centre}</b>; la escala gráfica es exacta en ese punto.`;
export const compareNoteUndrawn = ({ a, b, source }) => `Los datos de ${source} recogen una frontera terrestre entre ${el(a, a.html)} ${yDe(el(b))} ${el(b, b.html)}; los contornos a escala 1:50m dibujados en este mapa no la muestran.`;
export const compareNoteOutlying = ({ c }) => `La frontera está en una parte ${de(c, c.html)} alejada de su territorio principal.`;
export const compareBorder = ({ a, b, scope, placeA, placeB, km, seed }) => {
  const both = `${el(a, a.a)} ${yDe(el(b))} ${el(b, b.a)}`;
  const capitals = `${a.capitalHtml} ${yDe(b.capital)} ${b.capitalHtml}`;
  return scope
    ? vary(seed, [
        `${cap(both)} comparten frontera terrestre ${esc(sharedIn(scope, placeA))}, y sus capitales, ${capitals}, están a ${int(km)} km en línea recta.`,
        `${cap(both)} son países vecinos ${esc(sharedIn(scope, placeA))}; ${capitals}, las dos capitales, están a ${int(km)} km en línea recta.`,
        `${cap(esc(sharedIn(scope, placeA)))}, ${both} comparten frontera terrestre, con ${int(km)} km en línea recta entre sus capitales, ${capitals}.`,
      ])
    : `${El(a, a.a)}, ${esc(enRegion(placeA))}, ${yDe(el(b))} ${el(b, b.a)}, ${esc(enRegion(placeB))}, comparten frontera terrestre; sus capitales, ${capitals}, están a ${int(km)} km en línea recta.`;
};
const areaFig = (area, source) => `${figArea(area.hv)} frente a ${figArea(area.lv)}, ${source}`;
const covers = (area) => `${El(area.hi, area.hi.html)} ${vb(area.hi, 'tiene', 'tienen')} ${ratioKind(area.r) === 'times' ? `${figTimes(area.r)} la superficie ${de(area.lo, area.lo.html)}` : `un ${figMore(area.r)} más de superficie que ${el(area.lo, area.lo.html)}`}`;
export const compareSizeOnly = ({ area, gone, noFigures, source }) => `${covers(area)} (${areaFig(area, source)}). El Banco Mundial no publica ${noFigures ? 'cifras de población ni de PIB' : 'cifra de población'} para ${los(gone, (c) => c.html)}, así que los dos países no se pueden comparar en población${noFigures ? ', densidad ni economía' : ' ni densidad'}.`;
export function compareLargerBoth({ area, pop, source, seed }) {
  const kA = ratioKind(area.r), kP = ratioKind(pop.r);
  const aPart = kA === 'times' ? `${figTimes(area.r)} la superficie` : kA === 'pct' ? `un ${figMore(area.r)} más de superficie` : 'la misma superficie';
  const pPart = kP === 'times' ? `${figTimes(pop.r)} la población` : kP === 'pct' ? `un ${figMore(pop.r)} más de habitantes` : 'la misma población';
  const popFig = `${against(pop, figPeople)}, Banco Mundial`;
  return vary(seed, [
    `${El(area.hi, area.hi.html)} ${es(area.hi)} el mayor de los dos en ambos aspectos, con ${aPart} (${areaFig(area, source)}) y ${pPart} (${popFig}).`,
    `${El(area.hi, area.hi.html)} ${es(area.hi)} a la vez más ${vb(area.hi, 'grande', 'grandes')} y más ${adj(area.hi, 'poblad')}: ${aPart} (${areaFig(area, source)}) y ${pPart} (${popFig}).`,
  ]);
}
export const compareLargerSplit = ({ area, pop, source }) => `${covers(area)} (${areaFig(area, source)}), pero ${el(pop.hi, pop.hi.html)} ${vb(pop.hi, 'tiene', 'tienen')} ${ratioKind(pop.r) === 'times' ? `${figTimes(pop.r)} su población` : `un ${figMore(pop.r)} más de habitantes`}: ${against(pop, figPeople)} (Banco Mundial).`;
export function compareGdpPerCapita({ vs }) {
  const k = ratioKind(vs.r), fig = `${against(vs, figUsd)} (Banco Mundial, dólares corrientes)`;
  return k === 'times' ? `El PIB per cápita ${de(vs.hi, vs.hi.html)} es ${figTimes(vs.r)} el ${de(vs.lo, vs.lo.html)}: ${fig}.`
    : k === 'pct' ? `El PIB per cápita es un ${figMore(vs.r)} más alto ${en(vs.hi, vs.hi.html)}: ${fig}.`
      : `El PIB per cápita es igual en los dos países: ${fig}.`;
}
export function compareGdp({ vs }) {
  const fig = `un PIB de ${against(vs, figUsd)} (Banco Mundial, dólares corrientes)`;
  return ratioKind(vs.r) === 'times' ? `La economía ${de(vs.hi, vs.hi.html)} es ${figTimes(vs.r)} la ${de(vs.lo, vs.lo.html)}: ${fig}.`
    : `${El(vs.hi, vs.hi.html)} ${vb(vs.hi, 'tiene', 'tienen')} la mayor economía de los dos, por un ${figMore(vs.r)}: ${fig}.`;
}
export const compareNoGdp = ({ c }) => `El Banco Mundial no publica cifra de PIB para ${el(c, c.html)}.`;
export const compareOldGdp = ({ c, year }) => `La última cifra de PIB del Banco Mundial para ${el(c, c.html)} es de ${year}, demasiado antigua para compararla aquí.`;
export const compareLife = ({ vs }) => `La esperanza de vida al nacer es ${fixed(vs.d, 1)} años mayor ${en(vs.hi, vs.hi.html)}: ${against(vs, (x) => `${fixed(x, 1)} años`)} (Banco Mundial).`;
export const compareDensity = ({ vs }) => `${El(vs.hi, vs.hi.html)} ${vb(vs.hi, 'tiene', 'tienen')} ${ratioKind(vs.r) === 'times' ? `${figTimes(vs.r)} la densidad de población ${de(vs.lo, vs.lo.html)}` : `una densidad de población un ${figMore(vs.r)} mayor`}, con ${dens(vs.hv)} habitantes por km² frente a ${dens(vs.lv)}.`;
export const compareOnlyEachOther = 'Cada uno es el único país limítrofe del otro.';
export const compareOnlyNeighbour = ({ single, other, n }) => `${El(other, other.html)} ${es(other)} el único país limítrofe ${de(single, single.html)}; ${el(other, other.html)}, por su parte, ${vb(other, 'limita', 'limitan')} con ${paises(n)}.`;
const outside = (others) => `${and(others.map((c) => c.html))}, que no ${others.length === 1 ? 'está' : 'están'} entre los 195 países de este atlas`;
export const compareShared = ({ shared: list, others }) => `Los dos limitan también con ${los(list, (c) => c.a)}${others.length ? `, y con ${outside(others)}` : ''}.`;
export const compareNoShared = ({ a, b, na, nb, others }) => (others.length
  ? `Los dos limitan también con ${outside(others)}; entre los 195 no tienen ningún otro vecino en común.`
  : `No tienen ningún otro vecino en común: ${el(a, a.html)} ${vb(a, 'limita', 'limitan')} además con ${na === 1 ? 'otro país' : `otros ${count(na)} países`} y ${el(b, b.html)}, con ${nb === 1 ? 'uno' : nb === 0 ? 'ninguno' : count(nb)}.`);
export const compareGlance = 'De un vistazo';
export const findTheOnGlobe = ({ c }) => `Encuentra ${el(c, c.html)} en el globo`;
export const glanceCapitalsApart = 'Entre capitales';
export const glanceShared = 'Vecinos comunes';
export const glanceLargerArea = 'Mayor superficie';
export const glanceMorePeople = 'Más habitantes';
export const glanceLargerEconomy = 'Mayor economía';
export const glanceLongerLife = 'Mayor esperanza de vida';
export const compareEqual = 'Igual';
export const compareAboutEqual = 'Casi igual';
export const compareNotCompared = 'sin comparar';
export const compareSideBySide = 'Lado a lado';
export const compareSideBySideSub = 'la cifra mayor, en negrita';
export const compareTableCaption = ({ minYear, source }) => `Las cifras del Banco Mundial son las últimas de cada país, con el año junto a cada una; una cifra anterior a ${minYear} se muestra, pero no se compara. Superficie, países limítrofes, capitales, idiomas y monedas: ${source}, que no indica año. La densidad es la población dividida entre la superficie.`;
export const colDifference = 'Diferencia';
export const compareSrcDensity = 'población ÷ superficie';
export const compareSrcWbUsd = 'Banco Mundial, dólares corrientes';
const TIMES = { population: 'la población', area: 'la superficie', density: 'la densidad', gdp: 'el PIB', gdpPerCapita: 'el PIB per cápita' };
const MORE = { population: 'más de habitantes', area: 'más de superficie', density: 'más de densidad', gdp: 'más de PIB', gdpPerCapita: 'más de PIB per cápita' };
export function compareBy({ key, vs }) {
  if (key === 'lifeExpectancy') return `${fixed(vs.d, 1)} años más`;
  if (key === 'neighbours') return `${vs.d} más`;
  return ratioKind(vs.r) === 'times' ? `${figTimes(vs.r)} ${TIMES[key]}` : `un ${figMore(vs.r)} ${MORE[key]}`;
}
export const compareNoFigureFor = ({ countries }) => `sin cifra para ${los(countries, (c) => c.html)}`;
export const compareTooOld = ({ items }) => `sin comparar: ${and(items.map(({ c, year }, i) => `${i === 0 ? 'la cifra' : 'la'} ${de(c, c.html)} es de ${year}`))}`;
export const compareYearsDiffer = ({ a, b }) => `años distintos: ${a} y ${b}`;
export const compareApart = 'de distancia, en línea recta';
export const compareInCommon = 'En común';
export const compareNoneInCommon = 'ninguno en común';
export const compareSharedSub = ({ n }) => `${n} ${n === 1 ? 'país limita' : 'países limitan'} con ambos`;
export const compareWith = ({ hrefA, a, hrefB, b }) => `comparar con ${art(a) ? `${art(a)} ` : ''}<a href="${hrefA}">${a.html}</a> ${G.orWord(el(b))} ${art(b) ? `${art(b)} ` : ''}<a href="${hrefB}">${b.html}</a>`;
export const compareMore = 'Más comparaciones';
export const compareAllPairs = ({ n }) => `las ${n} parejas`;
export const compareNoOther = ({ c }) => `${El(c, c.html)} no ${vb(c, 'tiene', 'tienen')} ningún otro país limítrofe`;
export const compareOthers = ({ c, n }) => `${El(c, c.html)}, en comparación con ${n === 1 ? 'su otro vecino' : 'sus otros vecinos'}`;
export const compareFullPage = ({ c }) => `${c.name}: ficha completa del país`;
export const compareSrcMap = ({ link }) => `Fronteras y mapa: ${link} 1:50m Admin 0 Countries, a través de world-atlas <span>(dominio público; empaquetado con licencia ISC)</span>.`;
export const compareWcWhat = 'Nombres, superficie, fronteras terrestres, idiomas, monedas y capitales';
export const compareSrcPositions = ({ wikidata }) => `Posición de las capitales: Natural Earth 1:10m populated places <span>(dominio público)</span>${wikidata ? '; Wikidata <span>(CC0 1.0)</span>' : ''}.`;
export const compareSrcWb = ({ link, licence, minYear }) => `Población, PIB, PIB per cápita y esperanza de vida: ${link}, último valor de cada país, con el año junto a cada cifra ${licence}. Las cifras anteriores a ${minYear} se muestran, pero no se comparan.`;
export const compareComputed = 'La densidad, las diferencias, la distancia entre las capitales (sobre el círculo máximo) y los vecinos comunes los calcula World Survey a partir de estas fuentes.';

export const compareIndexTitle = ({ n }) => `Comparar países: ${n} parejas de vecinos · World Survey`;
export const compareIndexDesc = ({ n, tier }) => tierOf(tier, [`Comparaciones lado a lado de las ${n} parejas de países que comparten frontera terrestre: población, superficie, PIB, esperanza de vida y distancia entre capitales.`,
  `Comparaciones de las ${n} parejas de países con frontera terrestre común: población, superficie, PIB, esperanza de vida y distancia entre capitales.`,
]);
export const compareIndexItemList = 'Comparaciones de países vecinos';
export const comparePairName = ({ a, b }) => `${pairText(a, b)}: comparación`;
export const compareIndexHead = ({ n }) => `Índice de comparaciones · ${n} parejas`;
export const compareIndexH1 = 'Compara países vecinos';
export const compareIndexDeck = 'Dos países que comparten frontera, lado a lado: población, territorio, economía y capitales';
export const cellPairs = 'Parejas';
export const cellWithNeighbour = 'Países con algún país limítrofe';
export const cellClosestCapitals = 'Capitales más cercanas';
export const cellFarthestCapitals = 'Capitales más lejanas';
export const figKmNear = (km) => `${km < 10 ? fixed(km, 0) : int(km)} km`;
export const compareIndexP1 = ({ pairs, countries }) => `Cada pareja de países que comparten frontera terrestre tiene su propia comparación: ${pairs} parejas entre los ${countries} países con al menos un país limítrofe. Cada página pone a los dos lado a lado en población, superficie, densidad, PIB, PIB per cápita y esperanza de vida, con el año y la fuente de cada cifra, un mapa de ambos y la distancia entre sus capitales.`;
const pairLink = (p) => `<a href="${p.href}">${p.a.html} ${yDe(p.b.name)} ${p.b.html}</a>`;
export const compareIndexP2 = ({ lopsided, pop, even, evenRatio, wide, wideRatio }) => `La pareja más desigual por población es ${pairLink(lopsided)}: ${el(pop.hi, pop.hi.html)} ${vb(pop.hi, 'tiene', 'tienen')} ${figTimes(pop.r)} la población de su vecino (${against(pop, figPeople)}, Banco Mundial). La más igualada es ${pairLink(even)}, ${ratioKind(evenRatio) === 'equal' ? 'con la misma población' : `con un ${figMore(evenRatio)} de diferencia`}. Por superficie, la mayor diferencia es la de ${pairLink(wide)}: ${figTimes(wideRatio)}.`;
export const compareIndexP3 = ({ near, nearKm, far, farKm }) => `Las dos capitales más cercanas entre sí son ${near.a.capitalHtml} ${yDe(near.b.capital)} ${near.b.capitalHtml} (${pairLink(near)}), a ${nearKm < 10 ? fixed(nearKm, 0) : int(nearKm)} km; las más alejadas, ${far.a.capitalHtml} ${yDe(far.b.capital)} ${far.b.capitalHtml} (${pairLink(far)}), a ${int(farKm)} km en línea recta.`;
export const compareIndexSection = 'Todas las comparaciones';
export const compareIndexOrder = 'por país, A–Z';
export const compareVs = 'vs.';
export const compareIndexWcWhat = 'Fronteras terrestres, nombres y superficie';
export const compareIndexSrcWb = ({ link, licence }) => `Población, PIB, PIB per cápita y esperanza de vida: ${link}, último valor de cada país ${licence}.`;
export const compareIndexComputed = 'Las proporciones y las distancias las calcula World Survey a partir de estas fuentes.';

// ---------- Las versiones estáticas del juego: enlaces, listas y marcado alrededor del texto de cada ruta ----------

export const shellShareAlt = 'World Survey: un globo con relieve sombreado de Europa y África junto al índice de modos de juego';
export const shellPlainTitle = ({ title }) => title.replace(/ · World Survey$/, '');
export const shellGames = 'Juegos';
export const shellMoreGames = 'Más juegos';
export const shellMeasures = 'Indicadores';
export const shellOtherMeasures = 'Otros indicadores';
export const shellCourseByRegion = 'El curso por regiones';
export const shellMoreCourse = 'Más del curso';
export const shellLearn = 'Aprender';
export const shellPlay = 'Jugar';
export const shellExplore = 'Explorar';
export const shellMoreLessons = 'Más lecciones';
const CHOOSER = { flags: 'juegos de banderas', capitals: 'juegos de capitales', higherlower: 'juegos de Mayor o menor' };
export const shellChooserGames = ({ which }) => cap(CHOOSER[which]);
export const shellChooserMore = ({ which }) => `Más ${CHOOSER[which]}`;
export const shellChooserAll = ({ which }) => `Todos los ${CHOOSER[which]}`;
export const shellAllCountries = 'Los 195 países';
export const shellListsAndRankings = 'Listas y clasificaciones';
export const shellCompareNeighbours = 'Compara países vecinos';
export const shellSiteMap = 'Mapa del sitio: todas las páginas';
export const shellAllGames = 'Todos los juegos';
export const shellPlayWorldSurvey = 'Jugar a World Survey';
export const homeLanguages = 'Idiomas por país';
export const homeCurrencies = 'Monedas por país';
export const homeOrganisations = 'Organizaciones internacionales';
export const shellMoreOn = ({ place }) => `Más sobre ${place.regionName}`;
export const shellRegionFacts = ({ place }) => `Países ${deRegion(place)}: mapa y datos`;
export const shellAllWorld = ({ h1 }) => `${h1}: los 195 países`;
export const shellWholeCourse = ({ total }) => `Curso de campo: las ${total} lecciones`;
export const shellAllCountriesAZ = ({ n }) => `Los ${n} países, de la A a la Z`;
export const shellCapitalsOf = ({ n, place }) => `Las ${n} capitales ${deRegion(place)}`;
export const shellFlagsOf = ({ n, place }) => `Las ${n} banderas ${deRegion(place)}`;
export const shellCountriesOf = ({ n, place }) => `Los ${n} países ${deRegion(place)}`;
export const shellCourseRegion = ({ lessons, countries }) => `: ${lessons} ${plural(lessons, 'lección', 'lecciones')}, ${countries} países`;
export const shellLessons = ({ n }) => `${n} ${plural(n, 'lección', 'lecciones')}`;
export function quizAbout({ mode }) {
  if (['find', 'name'].includes(mode)) return 'Países del mundo';
  if (['capitals', 'capitalquiz'].includes(mode)) return 'Capitales';
  if (['flagquiz', 'lookalikes', 'flagblitz', 'flags', 'flagmatch'].includes(mode)) return 'Banderas del mundo';
  if (mode === 'higherlower') return 'Estadísticas de países';
  return 'Geografía mundial';
}
export const courseAbout = 'Países del mundo';
export const courseSectionDesc = ({ lessons, countries, place }) => `${lessons} ${plural(lessons, 'lección', 'lecciones')} sobre los ${countries} países ${deRegion(place)}.`;
export const gameGenres = 'Educativo, Quiz, Geografía';
export const gamePlatform = 'Navegador web';
export const gameOs = 'Cualquiera';

export const lessonTitle = ({ lesson, n, tier }) => tierOf(tier, [`${lesson}: aprende ${n} países · World Survey`, `${lesson}: ${n} países · World Survey`]);
export function lessonDesc({ number, total, countries, tier }) {
  const lead = `Lección ${number} de ${total}: ${and(countries.map((c) => c.name))}.`;
  return tierOf(tier, [
    ' Aprende dónde está cada país, su bandera y su capital en un globo 3D, y luego encuéntralos y nómbralos.',
    ' Aprende dónde está cada uno, su bandera y su capital en un globo 3D.',
    ' Apréndetelos en un globo 3D.',
    '',
  ].map((t) => lead + t));
}
export function lessonIntro({ number, total, countries, group, groupEn, place }) {
  const of = groupEn === 'More countries' ? deRegion(place) : G.ofPlace(groupEn, group);
  return `La lección ${number} de ${total} del curso de campo de World Survey enseña ${paises(countries.length)} ${of}: ${los(countries)}. Estudia cada uno en el globo 3D, con su bandera y su capital, y luego encuéntralos y nómbralos; si fallas un país, se te vuelve a preguntar antes de que acabe la lección.`;
}
export const lessonCountriesHeading = 'Países de esta lección';
export const lessonCapital = ({ c }) => `, capital: ${c.capitalHtml}`;
export const lessonTeaches = ({ countries }) => `Dónde están ${los(countries)} en el globo, con sus banderas y capitales`;
export const lessonPrevious = ({ lesson }) => `Lección anterior: ${lesson}`;
export const lessonNext = ({ lesson }) => `Lección siguiente: ${lesson}`;
export const lessonRegionAll = ({ h1, n }) => `${h1}: las ${n} lecciones`;

// La vista del atlas responde a «¿Dónde está …?» (la ficha del país responde a «¿qué es?»): así lo escribe
// quien busca. El país lleva su artículo y el verbo concuerda: «¿Dónde están los Países Bajos?».
const dondeEsta = (c) => `¿Dónde ${vb(c, 'está', 'están')} ${el(c)}?`;
export const atlasH1 = ({ c }) => dondeEsta(c);
export const atlasTitle = ({ c, tier }) => tierOf(tier, [
  `${dondeEsta(c)} Mapa en un globo 3D · World Survey`,
  `${dondeEsta(c)} Mapa en un globo 3D`,
  `${dondeEsta(c)} · World Survey`,
  dondeEsta(c),
]);
export const atlasDesc = ({ c, tier }) => tierOf(tier, [
  `${dondeEsta(c)} Mira el país en un globo 3D con relieve, con sus vecinos perfilados, su capital${c.capital ? ` (${c.capital})` : ''} y su bandera, en el atlas gratuito de World Survey.`,
  `${dondeEsta(c)} Mira el país en un globo 3D con relieve, con sus vecinos, su capital${c.capital ? ` (${c.capital})` : ''} y su bandera, en el atlas gratuito de World Survey.`,
  `${dondeEsta(c)} Mira el país en un globo 3D con relieve, con sus vecinos, su capital y su bandera, en el atlas gratuito de World Survey.`,
  `${dondeEsta(c)} Mira el país en un globo 3D con relieve, en el atlas gratuito de World Survey.`,
]);
// Las subregiones de Oceanía (Micronesia, Australasia) se leen mal tras el nombre del país: ahí, «en Oceanía».
export function atlasIntro({ c, place }) {
  const where = !place.subregion || place.region === 'Oceania' ? enRegion(place) : G.inPlace(place.subregion, place.subregionName);
  return `${El(c)} ${vb(c, 'está', 'están')} ${where}${c.capital ? `; su capital es ${c.capital}` : ''}. Abre el atlas para ver el país en el globo 3D con relieve, con sus vecinos perfilados, o lee su hoja completa, con mapa de localización, bandera, datos básicos y clasificaciones.`;
}
export const atlasMore = ({ c }) => `Más sobre ${el(c)}`;
export const atlasCountryLink = ({ c }) => `${c.name}: mapa, capital, bandera y datos`;
export const atlasLesson = ({ number, lesson }) => `Aprender: lección ${number}, ${lesson}`;

// ---------- La página del mapa del sitio ----------

export const siteMapTitle = 'Mapa del sitio: todas las páginas · World Survey';
export const siteMapH1 = 'Mapa del sitio';
export const siteMapDeck = 'Todas las páginas de World Survey, a un enlace de distancia';
export const siteMapPages = ({ n }) => `${n} páginas`;
export const siteMapDesc = ({ lessons, countries, lists, comparisons, languages, currencies, organisations }) => `Todas las páginas de World Survey: los juegos, ${lessons} lecciones, ${countries} fichas de países, ${lists} listas, ${comparisons} comparaciones, ${languages} idiomas, ${currencies} monedas y ${organisations} organizaciones.`;
export const siteMapDescShort = ({ lessons, countries, lists, comparisons }) => `Todas las páginas de World Survey en un solo lugar: los juegos, ${lessons} lecciones, ${countries} fichas de países, ${lists} listas y ${comparisons} comparaciones de países vecinos.`;
export const siteMapLead = ({ pages, countries, lessons }) => `Esta página enlaza a las ${pages} páginas de World Survey: una ficha para cada uno de los ${countries} países, los juegos y sus versiones por región, las ${lessons} lecciones del curso de campo, las listas, las comparaciones de países vecinos y las páginas de idiomas, monedas y organizaciones internacionales.`;
export const siteMapLeadShort = ({ pages, countries, lessons }) => `Esta página enlaza a las ${pages} páginas de World Survey: una ficha para cada uno de los ${countries} países, los juegos y sus versiones por región, las ${lessons} lecciones del curso de campo, las listas y las comparaciones de países vecinos.`;
export const siteMapXml = ({ href }) => `Los buscadores leen la misma lista en <a href="${href}">sitemap.xml</a>.`;
export const siteMapSection_countries = 'Países, de la A a la Z';
export const siteMapSection_regions = 'Países por región';
export const siteMapSection_games = 'Juegos';
export const siteMapSection_regionQuizzes = 'Juegos por región';
export const siteMapSection_course = 'Curso de campo';
export const siteMapSection_lists = 'Listas';
export const siteMapSection_compare = 'Comparaciones de vecinos';
export const siteMapSection_languages = 'Idiomas';
export const siteMapSection_currencies = 'Monedas';
export const siteMapSection_organisations = 'Organizaciones internacionales';
export const siteMapHome = 'Inicio: todos los juegos';
export const siteMapCountries = 'Todos los países, por región';
export const siteMapComparisons = 'Todas las comparaciones';
export const siteMapLanguages = 'Todos los idiomas, por número de países';
export const siteMapCurrencies = 'Todas las monedas, por número de países';
export const siteMapOrganisations = 'Todas las organizaciones y sus miembros';
export const siteMapLesson = ({ number, lesson }) => `Lección ${number}: ${lesson}`;
