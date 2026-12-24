// World Survey: o texto das páginas estáticas em português (páginas dos países, listas, comparações, páginas
// de idiomas, moedas e organizações, mapa do site e as cascas pré-renderizadas do jogo). Exporta os mesmos
// nomes de tools/i18n/en.mjs; o contrato é tools/i18n/README.md e `node tools/i18n/check.mjs pt` compara.
//
// Português do Brasil, tratamento por você, texto de obra de referência: frases completas, artigo e contração
// certos em cada país, gentílicos e idiomas em minúscula, títulos só com a inicial maiúscula.
//
// GLOSSÁRIO (o do jogo, src/i18n/pt.js, vale aqui; estes são os termos das páginas)
//   sheet                 folha ("Folha 12 de 195", "Próxima folha"). atlas = atlas.
//   country page          página do país. Quick facts = Dados rápidos. Facts and figures = Dados e números.
//   rank                  posição ("12º de 194"; em frase, "ocupa o 12º lugar entre 194"). ranking = ranking.
//                         ranked = classificado; "not ranked" = sem posição. Ordinais sempre com º/ª.
//   figure                dado (um valor da fonte) / número. median = mediana.
//   landlocked            sem litoral (rótulos e títulos: "Países sem litoral"); em frase, "não tem saída
//                         para o mar". doubly landlocked = duplamente sem litoral.
//   island country        país insular. land border = fronteira terrestre. land neighbour = vizinho terrestre.
//   main landmass         território principal. antipode = antípoda (o antípoda de um ponto).
//   population            população; "N people" = N habitantes (N pessoas quando "viviam").
//   density               densidade demográfica; unidade "hab./km²", por extenso "habitantes por km²".
//   GDP                   PIB; GDP per capita = PIB per capita; current US$ = US$ correntes (dólares correntes).
//   life expectancy       expectativa de vida (ao nascer). fertility rate = taxa de fecundidade (filhos por mulher).
//   urban share           parcela urbana da população. forest area = área de floresta.
//   official language     idioma oficial (sempre "idioma", como no jogo). currency = moeda.
//   member countries      países-membros. membership = participação / lista de membros.
//   driving side          mão de direção; drive on the left = dirigir pela esquerda.
//   highest point         ponto mais alto; elevation = altitude.
//   hatched, ringed       em hachura; dentro de um círculo. shaded = sombreado.
//   retrieved             (dados) obtidos em. the source gives no year = a fonte não indica o ano.
//   World Bank            Banco Mundial. world-countries, Wikidata, Natural Earth: como estão.
//   comparison            comparação; "A vs B" nos rótulos, "A e B" nos títulos.
//   Hemisférios           Norte, Sul, Oriental, Ocidental. Coordenadas: N, S, L (leste), O (oeste), como no jogo.
//
// GRAMÁTICA
//   Artigos, contrações, gentílicos e nomes de mares vêm de src/i18n/grammar/pt.js (o mesmo módulo do jogo):
//   nenhuma tabela de países fica aqui. O verbo concorda com o país ("os Estados Unidos fazem", "a Índia faz",
//   "Portugal faz"); adjetivos e particípios se apoiam em "o país" ("um país sem litoral, cercado por…"), de
//   modo que nenhuma frase depende do gênero de um país sem artigo. Onde o inglês diz "it", a frase traz
//   "o país" ou um verbo que concorda com o país da página.
import { formatters } from './format.mjs';
import {
  articleOf, isPlural, nomCountry, ofCountry, inCountry, byCountry, withCountry,
  nomCapital, ofCapital, nomPlace, ofPlace, inPlace, capitalise,
  demonymOf, waterName as waterNamePt, inWater, languageArticle, currencyArticle, peakName,
} from '../../src/i18n/grammar/pt.js';

const F = formatters('pt');
const { int, fixed } = F;
// "A, B e C"
const e = F.list;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Gramática do português (não exportada) ----------

const cap = capitalise;
const lowerFirst = (s) => { const t = String(s ?? ''); return t ? t[0].toLocaleLowerCase('pt') + t.slice(1) : t; };
const vary = (seed, list) => list[seed % list.length];
const tierOf = (tier, list) => list[tier ?? 0] ?? '';
const one = (n) => n === 1;
// Fecha a frase com ponto final, sem dobrá-lo depois de um nome que já termina em ponto ("Washington, D.C.").
const dot = (text) => (text.endsWith('.') ? text : `${text}.`);
// Um país numa frase: `text` é o que se imprime (c.name, c.html ou c.a); o artigo e a contração ficam fora
// do link. o(c) "o Brasil" · de(c) "do Brasil" · em(c) "no Brasil" · com(c) "com o Brasil" · por(c) "pelo Brasil"
const o = (c, text = c.name) => nomCountry(c.iso3, text);
const O = (c, text = c.name) => cap(o(c, text));
const de = (c, text = c.name) => ofCountry(c.iso3, text);
const em = (c, text = c.name) => inCountry(c.iso3, text);
const com = (c, text = c.name) => withCountry(c.iso3, text);
const por = (c, text = c.name) => byCountry(c.iso3, text);
const oh = (c) => o(c, c.html);
const Oh = (c) => O(c, c.html);
const oa = (c) => o(c, c.a);
const Oa = (c) => O(c, c.a);
const nm = (c, html) => (html ? c.html : c.name);
// O verbo concorda com o país: v(c, 'tem', 'têm').
const v = (c, sing, plur) => (isPlural(c.iso3) ? plur : sing);
// O mesmo para uma lista: um país só segue a regra acima, dois ou mais vão para o plural.
const vAll = (list, sing, plur) => (list.length === 1 ? v(list[0], sing, plur) : plur);
// "o Chile, a Bolívia e Portugal" como links, o primeiro em maiúscula no começo da frase.
const namesA = (list, start = false) => e(list.map((c, i) => (start && i === 0 ? Oa(c) : oa(c))));
const WORDS_M = ['nenhum', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
const WORDS_F = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
const count = (n, feminine = false) => (n >= 0 && n <= 10 ? (feminine ? WORDS_F : WORDS_M)[n] : int(n));
// "12º", "3ª"
const ord = (n, feminine = false) => `${int(n)}${feminine ? 'ª' : 'º'}`;
// "maior", "2º maior", "3ª menor"
const nth = (n, word, feminine = false) => (n === 1 ? word : `${ord(n, feminine)} ${word}`);
const nPaises = (n) => `${int(n)} ${one(n) ? 'país' : 'países'}`;
const pct = (v1, d = 1) => `${fixed(v1, d)}%`;
// Uma região ou sub-região numa frase: "da Europa", "das Américas", "no Caribe", "a Ásia".
const ofR = (p) => ofPlace(p.regionName, p.region);
const inR = (p) => inPlace(p.regionName, p.region);
const nomR = (p) => nomPlace(p.regionName, p.region);
// Onde fica um país: a sub-região, ou a região quando a sub-região repetiria o nome do país.
const ofWhere = (p) => (p.useRegion ? ofR(p) : ofPlace(p.subregionName, p.subregion));
const inWhere = (p) => (p.useRegion ? inR(p) : inPlace(p.subregionName, p.subregion));
const whereName = (p) => (p.useRegion ? p.regionName : p.subregionName);
const STATE_WORD = { VAT: 'Estado', PSE: 'Estado' };
const kindOf = (c) => STATE_WORD[c.iso3] ?? 'país';
const HEMISPHERE = { Northern: 'Norte', Southern: 'Sul', Eastern: 'Oriental', Western: 'Ocidental' };
const hemi = (k) => HEMISPHERE[k] ?? k;
// "83,2 milhões de habitantes", "56.831 habitantes"; o mesmo com "pessoas" para "N people lived".
const withNoun = (n, noun) => (n >= 1e6 ? `${figPeople(n)} de ${noun}s` : `${int(n)} ${one(n) ? noun : `${noun}s`}`);
const hab = (n) => withNoun(n, 'habitante');
const pessoas = (n) => withNoun(n, 'pessoa');
// "bilhão" até 1,99, "bilhões" de 2 em diante, pelo valor já arredondado.
const scaled = (value, digits, sing, plur) => `${fixed(value, digits)} ${Number(value.toFixed(digits)) < 2 ? sing : plur}`;
// Um número decimal com sua unidade: singular abaixo de 2 ("0,75 filho por mulher", "1,5 ano"), plural daí em diante.
const unit = (value, digits, sing, plur) => `${fixed(value, digits)} ${Math.abs(Number(value.toFixed(digits))) < 2 ? sing : plur}`;
// "de 2011 a 2025" ou "de 2025"
const yearsOf = (years) => (/–/.test(String(years)) ? `de ${String(years).replace('–', ' a ')}` : `de ${years}`);
// "o tamanho do Chile e o da Bolívia": de quem um país se aproxima em área.
const sizeOf = (close) => e(close.map((x) => `o ${de(x, x.a)}`));

// ---------- Números com a unidade ----------

// figPeople(value): um número de pessoas, por extenso acima de um milhão, nos blocos de título e nas frases.
export function figPeople(n) {
  if (n == null) return '';
  if (n >= 1e9) return scaled(n / 1e9, 2, 'bilhão', 'bilhões');
  if (n >= 1e7) return `${fixed(n / 1e6, 1)} milhões`;
  if (n >= 1e6) return scaled(n / 1e6, 2, 'milhão', 'milhões');
  return int(n);
}
// figUsd(value): um valor em dólares correntes, por extenso acima de um milhão.
export function figUsd(n) {
  if (n == null) return '';
  if (n >= 1e12) return `US$ ${scaled(n / 1e12, 2, 'trilhão', 'trilhões')}`;
  if (n >= 1e9) return `US$ ${scaled(n / 1e9, 1, 'bilhão', 'bilhões')}`;
  if (n >= 1e6) return `US$ ${scaled(n / 1e6, 0, 'milhão', 'milhões')}`;
  return `US$ ${int(n)}`;
}
// figArea(km2): uma área com a unidade; duas casas decimais abaixo de 10 km².
export const figArea = (a) => `${a < 10 ? fixed(a, 2) : int(a)} km²`;
// figKm(km): uma distância inteira com a unidade.
export const figKm = (km) => `${int(km)} km`;
// figKm1(km): a distância entre capitais; uma casa decimal abaixo de 10 km.
export const figKm1 = (km) => (km < 10 ? `${fixed(km, 1)} km` : `${int(km)} km`);
// figSide(km): o lado de um quadrado, em metros abaixo de um quilômetro (os menores países).
export const figSide = (km) => (km < 1 ? `${int(km * 1000)} m` : `${fixed(km, 1)} km`);
// figYears(value): anos de vida.
export const figYears = (v1) => `${fixed(v1, 1)} anos`;
// figPct(value): uma porcentagem com uma casa decimal.
export const figPct = (v1) => pct(v1);
// figPerKm2(text): uma densidade já impressa como número, com a unidade (habitantes por km²).
export const figPerKm2 = (text) => `${text} hab./km²`;
// figLat(lat, digits) e figLng(lng, digits): uma coordenada com a letra do hemisfério.
export function figLat(lat, d = 1) {
  if (Math.abs(lat) < 0.005) return '0°';
  const dd = Math.abs(lat) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lat), dd)}°${lat >= 0 ? 'N' : 'S'}`;
}
// figLng(lng, digits): uma longitude com L (leste) ou O (oeste), como na rosa dos ventos do jogo.
export function figLng(lng, d = 1) {
  if (Math.abs(lng) < 0.005) return '0°';
  const dd = Math.abs(lng) < 1 ? Math.max(d, 2) : d;
  return `${fixed(Math.abs(lng), dd)}°${lng >= 0 ? 'L' : 'O'}`;
}
// figLatLng([lat, lng], digits): um ponto, a latitude primeiro.
export const figLatLng = ([lat, lng], d = 1) => `${figLat(lat, d)} ${figLng(lng, d)}`;
// figTimes(ratio): "2,4 vezes", "24 vezes", "1.530 vezes" nas comparações e nas listas.
export const figTimes = (r) => (r >= 9.95 ? `${int(r)} vezes` : `${fixed(r, 1).replace(/,0$/, '')} vezes`);
// figMore(ratio): quanto maior, em porcentagem: "18%" ou "0,4%".
export const figMore = (r) => {
  const p = (r - 1) * 100;
  return p >= 0.95 ? `${Math.round(p)}%` : `${fixed(p, 1)}%`;
};

// ---------- Nomes e palavras de todas as páginas ----------

export const siteName = 'World Survey';
export const wordmarkLabel = 'World Survey: jogue o jogo';
export const mastLabel = 'Atlas';
export const navCountries = 'Países';
export const navPlay = 'Jogar';
export const navLists = 'Listas';
export const navCompare = 'Comparar';
export const navLanguages = 'Idiomas';
export const navCurrencies = 'Moedas';
export const navOrganisations = 'Organizações';
export const navLearn = 'Aprender';
export const navAtlas = 'Atlas';
export const navAbout = 'Sobre';
export const navSiteMap = 'Mapa do site';
// O link de contato do rodapé (um endereço de e-mail) e o link para /privacy/.
export const navContact = 'Contato';
export const navPrivacy = 'Privacidade';
export const navApp = 'App para iPhone';
export const navAllLists = 'Todas as listas';
export const navAllLanguages = 'Todos os idiomas';
export const navAllCurrencies = 'Todas as moedas';
export const navAllOrganisations = 'Todas as organizações';
export const navAllCountries = ({ n }) => `As ${n} páginas de países`;
export const footNote = ({ maker }) => `World Survey, um jogo de geografia num globo 3D. Feito por ${maker}.`;
export const crumbsLabel = 'Trilha de navegação';
export const sourcesHeading = 'Fontes';
export const srcWb = 'Banco Mundial';
export const srcWc = 'world-countries';
export const noData = 'Sem dados';
export const noDataLower = 'sem dados';
export const noteSeparator = '; ';
export const colFlag = 'Bandeira';
export const colCountry = 'País';
export const colMeasure = 'Medida';
export const colFigure = 'Valor';
export const colWorld = 'Mundo';
export const colRegion = 'Região';
export const colRank = 'Posição';
export const colAreaKm2 = 'Área km²';
export const sortAZ = 'A–Z';
export const labelCapital = 'Capital';
export const labelPopulation = 'População';
export const labelArea = 'Área';
export const labelNeighbours = 'Vizinhos';
export const labelRegion = 'Região';
export const labelLanguages = 'Idiomas';
export const labelCurrency = 'Moeda';
export const labelDemonym = 'Gentílico';
export const labelCallingCode = 'Código telefônico';
export const labelDomain = 'Domínio de internet';
export const labelIsoCodes = 'Códigos ISO';
export const labelNativeNames = 'Nome oficial nos idiomas locais';
export const measure_population = 'População';
export const measure_area = 'Área';
export const measure_gdp = 'PIB';
export const measure_gdpPerCapita = 'PIB per capita';
export const measure_density = 'Densidade demográfica';
export const measure_lifeExpectancy = 'Expectativa de vida';
export const measure_urbanPct = 'População urbana';
export const measure_forestPct = 'Área de floresta';
export const measure_popGrowthPct = 'Crescimento da população';
export const measure_internetPct = 'Usuários de internet';
export const measure_fertility = 'Taxa de fecundidade';
export const measure_neighbours = 'Vizinhos terrestres';
// { rank, of }: uma posição com o total classificado, como marcação ("12º <small>de 194</small>").
export const rankHtml = ({ rank, of }) => `${ord(rank)} <small>de ${of}</small>`;
// { rank, of }: o mesmo em texto ("12º de 195").
export const rankText = ({ rank, of }) => `${ord(rank)} de ${of}`;
// { fromBottom }: um lugar contado a partir do menor ("menor", "3º menor").
export const rankSmallest = ({ fromBottom }) => nth(fromBottom, 'menor');
// { c }: texto alternativo e legenda de uma bandeira. Em português o nome vem sempre com a contração.
export const flagOf = ({ c }) => `Bandeira ${de(c)}`;
export const flagOfThe = ({ c }) => `Bandeira ${de(c)}`;
// { c }: o botão que abre um país no atlas do jogo. Texto.
export const findOnGlobe = ({ c }) => `Encontre ${o(c)} no globo`;
export const pairAnd = ({ a, b }) => `${a.name} e ${b.name}`;
export const pairVs = ({ a, b }) => `${a.name} vs ${b.name}`;
// { en }: um mar ou oceano pelo nome em inglês do Natural Earth; a tabela está no módulo de gramática.
export const waterName = ({ en }) => waterNamePt(en);
// { iso3, m, f }: o gentílico em português, da tabela do módulo de gramática (a fonte só tem os ingleses,
// `m` e `f`, que nunca são impressos aqui). Um lugar sem entrada na tabela fica com um travessão.
export const demonym = ({ iso3 }) => demonymOf(iso3) || '—';
export const mapTitleCountry = ({ c }) => `Mapa de localização ${de(c)}`;
export const mapTitlePair = ({ a, b }) => `Mapa de localização ${de(a)} e ${de(b)}`;
export const mapTitleRegion = ({ n, place }) => `Mapa dos ${n} países ${ofR(place)}`;

// ---------- Página do país: cabeçalho ----------

// { c, tier }: o título da página, 60 caracteres no máximo; cada nível corta fatos do fim.
export const countryTitle = ({ c, tier }) => tierOf(tier, [': mapa, capital, bandeira e dados', ': mapa, capital e dados', ': mapa e dados', ': dados', ''].map((t) => `${c.name}${t} · World Survey`));
// { c, population, year, area, island, landlocked, neighbours, neighbour, place, hasWorldBank, tier }: a
// descrição, 160 caracteres no máximo.
export function countryDesc({ c, population, year, area, island, landlocked, neighbours: n, neighbour, place, hasWorldBank, tier }) {
  const facts = [];
  if (c.capital) facts.push(`capital ${c.capital}`);
  if (population != null) facts.push(`${hab(population)} (${year})`);
  facts.push(figArea(area));
  const lead = `${c.name}: ${facts.join(', ')}.`;
  const shape = island ? `País insular ${ofWhere(place)}.`
    : landlocked ? `Sem litoral, com ${n} ${one(n) ? 'vizinho terrestre' : 'vizinhos terrestres'}.`
    : n ? `${v(c, 'Faz', 'Fazem')} fronteira com ${one(n) ? o(neighbour) : `${n} países`}.` : '';
  const tails = hasWorldBank
    ? [' Mapa de localização, bandeira, rankings e dados do Banco Mundial; depois, encontre o país no globo 3D.', ' Mapa, bandeira, rankings e dados; depois, encontre o país no globo 3D.', ' Mapa, bandeira e rankings.']
    : [' Mapa de localização, bandeira, vizinhos e dados; depois, encontre o país no globo 3D.', ' Mapa, bandeira e dados; depois, encontre o país no globo 3D.', ' Mapa, bandeira e dados.'];
  const list = [];
  for (const withShape of [true, false]) for (const t of tails) list.push(`${lead}${withShape && shape ? ` ${shape}` : ''}${t}`);
  list.push(lead);
  return tierOf(tier, list);
}
// { c, hasPopulation }: o que a imagem de compartilhamento do país mostra. Texto.
export const countryShareAlt = ({ c, hasPopulation }) => `${c.name} numa folha do World Survey: a bandeira, um mapa de localização${c.capital ? `, a capital ${c.capital}` : ''}${hasPopulation ? ', a população' : ''} e a área`;

// ---------- Página do país: bloco de título, mapa e Dados rápidos ----------

export const countrySheet = ({ n, total, place }) => `Folha ${n} de ${total} · ${place.regionName}`;
// { c, inMap, tiny, hasNeighbours, centre }: a legenda sob o mapa de localização (HTML).
export const countryMapCaption = ({ c, inMap, tiny, hasNeighbours, centre }) => `${c.html} ${inMap ? 'em hachura' : 'dentro de um círculo (pequeno demais para os contornos 1:50m deste mapa)'}${inMap && tiny ? ' e dentro de um círculo' : ''}${c.capitalHtml ? `; um triângulo marca ${nomCapital(c.capitalHtml)}` : ''}${hasNeighbours ? '; os vizinhos terrestres aparecem sombreados' : ''}. Projeção ortográfica centrada em <b>${centre}</b>; a barra de escala vale para o centro.`;
export const aboutLabel = ({ c }) => `Sobre ${o(c)}`;
export const quickFacts = 'Dados rápidos';

// ---------- Página do país: os parágrafos (HTML; os países são links) ----------

// { c, place, seed }: um país insular abre a página.
export const proseIsland = ({ c, place, seed }) => vary(seed, [
  `${Oh(c)} ${v(c, 'é', 'são')} um ${kindOf(c)} insular ${esc(ofWhere(place))}.`,
  `${Oh(c)} ${v(c, 'é', 'são')} um ${kindOf(c)} insular ${esc(ofWhere(place))}, sem fronteiras terrestres.`,
  `${cap(kindOf(c))} insular ${esc(ofWhere(place))}, ${oh(c)} não ${v(c, 'faz', 'fazem')} fronteira terrestre com nenhum outro país.`,
]);
// { c, near, km }: a capital mais próxima da capital de um país insular.
export const proseNearestCapital = ({ c, near, km }) => `Entre os outros 194 países deste atlas, a capital mais próxima ${ofCapital(c.capitalHtml)} é ${nomCapital(near.capitalHtml)}, ${em(near, near.a)}, a ${int(km)} km.`;
// { c, place, neighbour }: um país sem litoral dentro de um único vizinho.
export const proseEnclaved = ({ c, place, neighbour }) => `${Oh(c)} ${v(c, 'é', 'são')} um ${kindOf(c)} sem litoral ${esc(ofWhere(place))}, totalmente cercado ${por(neighbour, neighbour.a)}.`;
// { c, place, neighbours, seed }: um país sem litoral e seus vizinhos terrestres.
export const proseLandlocked = ({ c, place, neighbours, seed }) => vary(seed, [
  `${Oh(c)} ${v(c, 'é', 'são')} um ${kindOf(c)} sem litoral ${esc(ofWhere(place))}, que faz fronteira com ${namesA(neighbours)}.`,
  `Sem saída para o mar, ${oh(c)} ${v(c, 'fica', 'ficam')} ${esc(inWhere(place))} e ${v(c, 'tem', 'têm')} ${count(neighbours.length)} vizinhos terrestres: ${namesA(neighbours)}.`,
]);
// { c, place, others }: nenhum vizinho terrestre entre os 195.
export const proseNoBorder = ({ c, place, others }) => (others
  ? `${Oh(c)} ${v(c, 'é', 'são')} um ${kindOf(c)} ${esc(ofWhere(place))} sem fronteira terrestre com nenhum outro dos 195 países.`
  : `${Oh(c)} ${v(c, 'é', 'são')} um ${kindOf(c)} ${esc(ofWhere(place))} sem fronteiras terrestres.`);
// { c, place, neighbour, seed }: um único vizinho terrestre.
export const proseOneNeighbour = ({ c, place, neighbour, seed }) => vary(seed, [
  `${Oh(c)} ${v(c, 'é', 'são')} um ${kindOf(c)} ${esc(ofWhere(place))} cujo único vizinho terrestre ${v(neighbour, 'é', 'são')} ${oa(neighbour)}.`,
  `${Oh(c)} ${v(c, 'fica', 'ficam')} ${esc(inWhere(place))}, e sua única fronteira terrestre é com ${oa(neighbour)}.`,
]);
// { c, place, neighbours, seed }: dois ou mais vizinhos terrestres.
export const proseBordered = ({ c, place, neighbours, seed }) => vary(seed, [
  `${Oh(c)} ${v(c, 'é', 'são')} um ${kindOf(c)} ${esc(ofWhere(place))} que faz fronteira com ${namesA(neighbours)}.`,
  `${Oh(c)} ${v(c, 'fica', 'ficam')} ${esc(inWhere(place))} e ${v(c, 'faz', 'fazem')} fronteira terrestre com ${namesA(neighbours)}.`,
  `${cap(esc(inWhere(place)))}, ${oh(c)} ${v(c, 'tem', 'têm')} ${count(neighbours.length)} vizinhos terrestres: ${namesA(neighbours)}.`,
]);
// { c, others, sar, subject, html }: as áreas vizinhas que não estão entre os 195, sem afirmar nada sobre seu
// status. `subject` é 'it' ou 'name'; `sar` vale para as duas regiões administrativas especiais da China.
export function alsoBorders({ c, others, sar, subject, html }) {
  const start = subject === 'name' ? `${O(c, nm(c, html))} ${v(c, 'faz', 'fazem')}` : v(c, 'Faz', 'Fazem');
  const names = e(others.map((x) => o(x, nm(x, html))));
  return `${start} fronteira também com ${names}${sar ? ', suas regiões administrativas especiais' : ''}.`;
}
// { tied }: nenhum país tem mais vizinhos terrestres; `tied` são os que têm o mesmo número.
export const proseMostNeighbours = ({ tied }) => (tied.length
  ? `Nenhum país deste atlas tem mais vizinhos terrestres; ${namesA(tied)} ${vAll(tied, 'tem', 'têm')} o mesmo número.`
  : 'Nenhum país deste atlas tem mais vizinhos terrestres.');
// { more }: quantos países têm mais vizinhos terrestres.
export const proseMoreNeighbours = ({ more }) => `Apenas ${count(more)} ${one(more) ? 'país tem' : 'países têm'} mais vizinhos terrestres.`;
// { neighbours }: fronteiras longe do território principal do país (França e Brasil).
export const proseOutlyingBorders = ({ neighbours }) => `${one(neighbours.length) ? 'A fronteira' : 'As fronteiras'} com ${namesA(neighbours)} ${one(neighbours.length) ? 'fica' : 'ficam'} longe do território principal do país.`;
// { neighbour }: uma fronteira numa parte afastada do outro país.
export const proseBorderOnOutlying = ({ neighbour }) => `A fronteira com ${oa(neighbour)} fica numa parte ${de(neighbour, neighbour.html)} afastada do território principal desse país.`;
// { neighbours }: fronteiras terrestres que o mapa 1:50m não consegue mostrar.
export const proseUndrawnBorders = ({ neighbours }) => `${one(neighbours.length) ? 'A fronteira terrestre' : 'As fronteiras terrestres'} com ${namesA(neighbours)} ${one(neighbours.length) ? 'é curta' : 'são curtas'} demais para aparecer na escala deste mapa.`;
// { area }: o maior país do mundo.
export const proseSizeLargest = ({ area }) => `Com ${figArea(area)}, o país é o maior do mundo em área.`;
// { area, rank, seed }: um dos dez maiores.
export const proseSizeTop = ({ area, rank, seed }) => vary(seed, [
  `Com ${figArea(area)}, o país é o ${nth(rank, 'maior')} do mundo.`,
  `Com ${figArea(area)}, o país é o ${nth(rank, 'maior')} do planeta em área.`,
]);
// { area, fromBottom }: um dos dez menores; fromBottom 1 é o menor.
export const proseSizeSmallest = ({ area, fromBottom }) => (fromBottom === 1
  ? `Com ${figArea(area)}, o país é o menor do mundo.`
  : `Com ${figArea(area)}, o país é o ${nth(fromBottom, 'menor')} dos 195 em área.`);
// { area, place, close }: o maior da região; `close` são os países de área mais próxima.
export const proseSizeLargestInRegion = ({ area, place, close }) => `O país é o maior ${esc(ofR(place))}, com ${figArea(area)}, de tamanho parecido com ${sizeOf(close)}.`;
// { area, place }: o menor da região.
export const proseSizeSmallestInRegion = ({ area, place }) => `O país é o menor ${esc(ofR(place))}, com ${figArea(area)}.`;
// { area, rank, regionRank, regionOf, place, close, seed }: o tamanho e a posição de qualquer outro país.
export const proseSize = ({ area, rank, regionRank, regionOf, place, close, seed }) => vary(seed, [
  `Com ${figArea(area)}, o país ocupa o ${ord(rank)} lugar entre os 195 em área, com tamanho parecido com ${sizeOf(close)}.`,
  `Com uma área de ${figArea(area)}, o país fica em ${ord(rank)} lugar no mundo e em ${ord(regionRank)} entre os ${regionOf} ${esc(ofR(place))}.`,
  `Com ${figArea(area)}, o país tem mais ou menos o tamanho ${e(close.map((x) => de(x, x.a)))} e ocupa o ${ord(rank)} lugar entre os 195 em área.`,
]);
// { c }: o Banco Mundial não tem nenhum dado (Cidade do Vaticano).
export const prosePopNone = ({ c }) => `O Banco Mundial não publica dados de população nem de economia para ${oh(c)}, que por isso ${v(c, 'fica', 'ficam')} fora desses rankings aqui.`;
// { c, rank, population, year }: um dos três países mais populosos.
export const prosePopTop = ({ c, rank, population, year }) => `${Oh(c)} ${v(c, 'tem', 'têm')} a ${nth(rank, 'maior', true)} população do mundo: ${hab(population)} em ${year}, segundo o Banco Mundial.`;
// { population, year, place }: o mais populoso da região.
export const prosePopMostInRegion = ({ population, year, place }) => `Com ${hab(population)} em ${year}, o país é o mais populoso ${esc(ofR(place))}.`;
// { population, year, place }: o menos populoso da região.
export const prosePopLeastInRegion = ({ population, year, place }) => `Com ${hab(population)} em ${year}, o país é o menos populoso ${esc(ofR(place))}.`;
// { c, population, year, fromBottom, of, seed }: um país da metade menor; fromBottom 1 é o menor.
export const prosePopSmall = ({ c, population, year, fromBottom, of, seed }) => vary(seed, [
  `A população era de ${hab(population)} em ${year} (Banco Mundial), a ${nth(fromBottom, 'menor', true)} entre os ${of} países com dados.`,
  `${population >= 1e6 ? 'Cerca de ' : ''}${pessoas(population)} viviam ${em(c, c.html)} em ${year}, segundo o Banco Mundial; ${fromBottom - 1 === 0 ? 'nenhum país tem menos' : `apenas ${count(fromBottom - 1)} ${one(fromBottom - 1) ? 'país tem' : 'países têm'} menos`}.`,
]);
// { c, population, year, rank, of, regionRank, regionOf, place, seed }: a população de qualquer outro país.
export const prosePop = ({ c, population, year, rank, of, regionRank, regionOf, place, seed }) => vary(seed, [
  `${population >= 1e6 ? 'Cerca de ' : ''}${pessoas(population)} viviam ${em(c, c.html)} em ${year}, segundo o Banco Mundial: é o ${ord(rank)} lugar entre ${of} países.`,
  `O Banco Mundial registra ${hab(population)} em ${year}: ${ord(rank)} lugar entre ${of} no mundo e ${ord(regionRank)} entre os ${regionOf} ${esc(ofR(place))}.`,
  `A população era de ${hab(population)} em ${year} (Banco Mundial), a ${nth(rank, 'maior', true)} entre ${of}.`,
]);
const densityText = (d) => (d >= 10 ? int(d) : fixed(d, 1));
// { density, rank, of }: uma das dez maiores densidades.
export const proseDensityTop = ({ density, rank, of }) => `São ${densityText(density)} habitantes por km², a ${nth(rank, 'maior', true)} densidade entre os ${of}.`;
// { density, lower }: um dos dez países menos povoados; `lower` países têm densidade ainda menor.
export const proseDensityLow = ({ density, lower }) => (lower === 0
  ? `Com ${densityText(density)} habitantes por km², nenhum país tem densidade menor.`
  : `Com ${densityText(density)} habitantes por km², apenas ${count(lower)} ${one(lower) ? 'país tem' : 'países têm'} densidade menor.`);
// { density, seed }: qualquer outra densidade.
export const proseDensity = ({ density, seed }) => vary(seed, [
  `Isso dá ${densityText(density)} habitantes por km².`,
  `Em média, vivem ${densityText(density)} pessoas em cada km².`,
  `A densidade é de ${densityText(density)} habitantes por km².`,
]);
// { value, year, of }: o país mais urbano.
export const proseUrbanTop = ({ value, year, of }) => `A parcela urbana da população, ${pct(value)} em ${year}, é a mais alta entre os ${of}.`;
// { value, year }: menos da metade vive em áreas urbanas.
export const proseUrbanMinority = ({ value, year }) => `A maioria das pessoas vive fora das áreas urbanas: a parcela urbana era de ${pct(value)} em ${year}.`;
// { value, year, seed }: qualquer outra parcela urbana.
export const proseUrban = ({ value, year, seed }) => vary(seed, [
  `Em ${year}, ${pct(value)} da população vivia em áreas urbanas.`,
  `A parcela urbana da população era de ${pct(value)} em ${year}.`,
]);
// { value, year }: uma população que encolhe; `value` é a queda, um número positivo.
export const proseShrinking = ({ value, year }) => `A população diminuiu ${fixed(value, 2)}% em ${year}.`;
// { value, year, rank, of }: uma das quinze populações que mais crescem.
export const proseGrowthTop = ({ value, year, rank, of }) => `A população cresceu ${fixed(value, 2)}% em ${year}, a ${nth(rank, 'maior', true)} taxa entre os ${of}.`;
// { value, year, rank, of, regionRank, regionOf, place, seed }: o PIB per capita com suas posições.
export function proseGdpPerCapita({ value, year, rank, of, regionRank, regionOf, place, seed }) {
  const regionTxt = regionRank === 1 ? `o mais alto ${esc(ofR(place))}` : regionRank === regionOf ? `o mais baixo ${esc(ofR(place))}` : `${ord(regionRank)} entre os ${regionOf} ${esc(ofR(place))}`;
  return vary(seed, [
    `O PIB per capita era de ${figUsd(value)} em ${year} (Banco Mundial, US$ correntes): ${ord(rank)} lugar entre ${of} e ${regionTxt}.`,
    `Em ${year}, o PIB per capita era de ${figUsd(value)} em dólares correntes: ${ord(rank)} lugar entre ${of} no mundo, ${regionTxt}.`,
  ]);
}
// { c }: há dado de população, mas não de PIB per capita.
export const proseGdpPerCapitaNone = ({ c }) => `O Banco Mundial não tem dado de PIB per capita para ${oh(c)}.`;
// { value, year, rank, of, regionRank, place, seed }: a expectativa de vida; o fim da frase nomeia uma posição extrema.
export function proseLifeExpectancy({ value, year, rank, of, regionRank, place, seed }) {
  const lower = of - rank;
  const ext = rank <= 10 ? `, a ${nth(rank, 'mais alta', true)} entre os ${of}` : lower < 10 ? (lower === 0 ? `, a mais baixa entre os ${of}` : `; apenas ${count(lower)} ${one(lower) ? 'país tem' : 'países têm'} um valor menor`) : regionRank === 1 ? `, a mais alta ${esc(ofR(place))}` : '';
  return vary(seed, [
    `A expectativa de vida ao nascer era de ${fixed(value, 1)} anos em ${year}${ext}.`,
    `Quem nasceu em ${year} tinha uma expectativa de vida de ${fixed(value, 1)} anos${ext}.`,
  ]);
}
// { value, year }: uma taxa de fecundidade muito alta ou muito baixa.
export const proseFertility = ({ value, year }) => `A taxa de fecundidade era de ${unit(value, 2, 'filho', 'filhos')} por mulher em ${year}.`;
// { value, year }: uma parcela notável de floresta. O valor exato 0 tem frase própria.
export const proseForest = ({ value, year }) => (value === 0 ? `O Banco Mundial não registra área de floresta (${year}).` : `As florestas cobrem ${pct(value)} do território (${year}).`);
// { value, year }: uso da internet muito alto ou muito baixo.
export const proseInternet = ({ value, year }) => `Em ${year}, ${pct(value)} da população usava a internet.`;
const STALE_LABEL = { population: 'população', gdp: 'PIB', lifeExpectancy: 'expectativa de vida', gdpPerCapita: 'PIB per capita', urbanPct: 'população urbana', forestPct: 'área de floresta', popGrowthPct: 'crescimento da população', internetPct: 'uso da internet', fertility: 'taxa de fecundidade' };
// { items, minYear }: dados do Banco Mundial antigos demais para o ranking; cada item é { key, year }.
export function proseStale({ items, minYear }) {
  const parts = e(items.map(({ key, year }) => `${STALE_LABEL[key] ?? key} (${year})`));
  return one(items.length)
    ? `O dado mais recente do Banco Mundial para ${parts} é anterior a ${minYear}; por isso aparece na tabela com o ano, mas não entra nos rankings nem nas comparações aqui.`
    : `Os dados mais recentes do Banco Mundial para ${parts} são anteriores a ${minYear}; por isso aparecem na tabela com o ano, mas não entram nos rankings nem nas comparações aqui.`;
}
// { c, subject, ns, ew, antimeridian, html }: em que hemisférios está o território principal. `subject` é
// 'landmass', 'it' ou 'name'. Parágrafos e Perguntas.
export function hemispheres({ c, subject, ns, ew, antimeridian, html }) {
  const plural = subject !== 'landmass' && isPlural(c.iso3);
  const verb = (sing, plur) => (plural ? plur : sing);
  const s = subject === 'landmass' ? 'O território principal ' : subject === 'it' ? '' : `${O(c, nm(c, html))} `;
  const say = (text) => (s ? `${s}${text}` : cap(text));
  const spans = [];
  if (ns.length === 2) spans.push('da linha do equador');
  if (ew.length === 2) spans.push(antimeridian ? 'do meridiano de 180°' : 'do meridiano de Greenwich');
  if (!spans.length) return say(`${verb('fica', 'ficam')} inteiramente nos hemisférios ${hemi(ns[0])} e ${hemi(ew[0])}.`);
  if (spans.length === 2) return say(`${verb('tem', 'têm')} terras dos dois lados ${spans[0]} e ${spans[1]}.`);
  return say(`${verb('tem', 'têm')} terras dos dois lados ${spans[0]}, no hemisfério ${hemi(ns.length === 1 ? ns[0] : ew[0])}.`);
}
// { extra }: hemisférios que só áreas afastadas alcançam.
export const proseHemispheresExtra = ({ extra }) => `Áreas afastadas do território principal alcançam também ${extra.length > 1 ? `os hemisférios ${e(extra.map(hemi))}` : `o hemisfério ${hemi(extra[0])}`}.`;
// { south, north, km, seed }: a extensão norte-sul do território principal.
export const proseSpan = ({ south, north, km, seed }) => vary(seed, [
  `De ${figLat(south)} a ${figLat(north)}, o território se estende por cerca de ${int(km)} km de norte a sul.`,
  `De norte a sul são cerca de ${int(km)} km, entre ${figLat(south)} e ${figLat(north)}.`,
]);
// { c, land }: o antípoda da capital cai em terra firme; `land` é o país ou a área que fica lá.
export const proseAntipodeLand = ({ c, land }) => `Atravessando a Terra em linha reta a partir ${ofCapital(c.capitalHtml)}, chega-se ao antípoda em terra firme, ${em(land, land.a)}.`;
// { c, water, km, land, seed }: o antípoda fica no mar; `water` é o nome do mar ou null, `land` a terra mais próxima.
export function proseAntipodeWater({ c, water, km, land, seed }) {
  const sea = water ? inWater(esc(water)) : 'em mar aberto';
  return vary(seed, [
    `O antípoda ${ofCapital(c.capitalHtml)}, o ponto do lado oposto da Terra, fica ${sea}, a cerca de ${int(km)} km da terra mais próxima, ${oa(land)}.`,
    `O antípoda ${ofCapital(c.capitalHtml)} fica ${sea}, a cerca de ${int(km)} km ${de(land, land.a)}, a terra mais próxima.`,
  ]);
}

// ---------- Página do país: Como se compara ----------

export const compareHeading = 'Como se compara';
export const compareSub = ({ place, n }) => `${place.regionName}: ${n} países`;
export const compareCaption = 'As posições partem do maior valor (1º) entre os países com dados; valores iguais dividem a mesma posição.';
// { year, usd, stale, minYear }: a linha de fonte sob um dado do Banco Mundial.
export const srcWorldBank = ({ year, usd, stale, minYear }) => `${year}, Banco Mundial${usd ? ', US$ correntes' : ''}${stale ? `; anterior a ${minYear}, sem posição` : ''}`;
export const srcDensity = ({ year }) => `população de ${year}, Banco Mundial; área, world-countries`;
// { others }: a linha de fonte sob o número de vizinhos; `others` são áreas vizinhas fora dos 195.
export const srcNeighbours = ({ others }) => `world-countries; entre os 195${others.length ? `; outras fronteiras: ${others.map((x) => x.name).join(', ')}` : ''}`;
// figDensity(value): habitantes por km² na tabela, inteiro a partir de 10.
export const figDensity = (d) => `${densityText(d)} hab./km²`;
export const closestArea = 'Área mais próxima';
export const closestPopulation = 'População mais próxima';

// ---------- Página do país: Vizinhos ----------

export const neighboursHeading = 'Vizinhos';
// { n, others }: ao lado do título; `n` países e `others` áreas fora dos 195 têm fronteira terrestre.
export const neighboursSub = ({ n, others }) => (n
  ? `${n} ${one(n) ? 'país' : 'países'} por terra${others ? ` e ${others} ${one(others) ? 'outra área' : 'outras áreas'}` : ''}${n + (others || 0) > 1 ? ', da capital mais próxima para a mais distante' : ''}`
  : others ? `${others} ${one(others) ? 'outra área' : 'outras áreas'} por terra` : 'nenhum por terra');
// { from, to, measured }: sob um vizinho, as duas capitais (texto já escapado).
export const nbCapitals = ({ from, to, measured }) => `${from} – ${to}${measured ? ', de capital a capital' : ''}`;
export const nbNoSheet = 'sem folha própria: não é um dos 195 países deste atlas';
export const nbTooShort = 'fronteira curta demais para ser desenhada na escala 1:50m deste mapa';
// { c }: a fronteira fica longe do território principal deste país (HTML).
export const nbOutlyingSelf = ({ c }) => `a fronteira fica longe do território principal ${de(c, c.html)}`;
// { c }: a fronteira é com uma parte afastada do vizinho `c` (HTML).
export const nbOutlyingOther = ({ c }) => `a fronteira é com uma parte ${de(c, c.html)} afastada do território principal`;
// { c, others, sar }: a nota sob a lista quando ela traz áreas fora dos 195 (HTML).
export const nbOthersNote = ({ c, others, sar }) => `${alsoBorders({ c, others, sar, subject: 'name', html: true })} ${one(others.length) ? 'Essa área aparece aqui, mas não é contada nem classificada como vizinho.' : 'Essas áreas aparecem aqui, mas não são contadas nem classificadas como vizinhos.'}`;
export const nbNone = 'Sem fronteiras terrestres. As capitais mais próximas:';

// ---------- Página do país: Onde fica na Terra ----------

export const whereHeading = 'Onde fica na Terra';
export const whereSub = 'território principal';
export const whereHemispheres = 'Hemisférios';
export const whereNorth = 'Latitude mais ao norte';
export const whereSouth = 'Latitude mais ao sul';
export const whereWest = 'Longitude mais a oeste';
export const whereEast = 'Longitude mais a leste';
export const whereSpan = 'De norte a sul';
// { c }: o rótulo da linha do antípoda; a capital pode faltar. HTML.
export const whereAntipode = ({ c }) => `Antípoda ${c.capitalHtml ? ofCapital(c.capitalHtml) : 'da capital'}`;
// { main, extra }: os hemisférios do território principal e os que só áreas afastadas alcançam (HTML).
export const whereHemisphereList = ({ main, extra }) => `${e(main.map(hemi))}${extra.length ? `<br><span class="yr">áreas afastadas também: ${e(extra.map(hemi))}</span>` : ''}`;
export const whereAbout = ({ km }) => `cerca de <span class="num">${int(km)} km</span>`;
// { land }: o antípoda fica em terra firme (HTML).
export const whereAntipodeLand = ({ land }) => `em terra firme, ${em(land, land.a)}`;
// { water, km, land }: o antípoda fica no mar (HTML); `water` é o nome do mar ou null.
export const whereAntipodeWater = ({ water, km, land }) => `${water ? inWater(esc(water)) : 'em mar aberto'}, a cerca de <span class="num">${int(km)} km</span> da terra mais próxima (${land.a})`;

// ---------- Página do país: Perguntas (texto; o JSON-LD FAQPage repete palavra por palavra) ----------

export const faqHeading = 'Perguntas';
export const faqSub = 'respondidas com os dados desta folha';
export const faqName = ({ c }) => `Perguntas sobre ${o(c)}`;
// "a maior população", "a 19ª maior área" e, para os dez do fim, "a 4ª menor".
const rankPhrase = (rank, fromBottom, noun) => (rank === 1 ? `a maior ${noun}` : fromBottom <= 10 ? `a ${nth(fromBottom, 'menor', true)} ${noun}` : `a ${nth(rank, 'maior', true)} ${noun}`);
export const faqWhereQ = ({ c }) => `Onde ${v(c, 'fica', 'ficam')} ${o(c)}?`;
export const faqCapitalQ = ({ c }) => `Qual é a capital ${de(c)}?`;
export const faqPopulationQ = ({ c }) => `Quantos habitantes ${v(c, 'tem', 'têm')} ${o(c)}?`;
export const faqSizeQ = ({ c }) => `Qual é o tamanho ${de(c)}?`;
export const faqBordersQ = ({ c }) => `Quais países fazem fronteira com ${o(c)}?`;
export const faqLanguagesQ = ({ c }) => `Quais idiomas são falados ${em(c)}?`;
export const faqCurrencyQ = ({ c }) => `Qual é a moeda ${de(c)}?`;
// { c, place, island, neighbours, hemispheres }: onde fica. `hemispheres` é a frase de hemispheres() acima.
export function faqWhereA({ c, place, island, neighbours: n, hemispheres: h }) {
  const partOf = whereName(place).includes(place.regionName) ? '' : `, parte ${ofR(place)},`;
  const first = island ? `${O(c)} ${v(c, 'é', 'são')} um país insular ${ofWhere(place)}${partOf.replace(/,$/, '')}.`
    : n ? `${O(c)} ${v(c, 'fica', 'ficam')} ${inWhere(place)}${partOf} e ${v(c, 'tem', 'têm')} ${count(n)} ${one(n) ? 'vizinho terrestre' : 'vizinhos terrestres'}.`
    : `${O(c)} ${v(c, 'fica', 'ficam')} ${inWhere(place)}${partOf} e não ${v(c, 'tem', 'têm')} fronteira terrestre com nenhum outro dos 195 países deste atlas.`;
  return `${first} ${h}`;
}
// { c, at }: a capital; `at` é a posição dela já impressa, ou null.
export const faqCapitalA = ({ c, at }) => dot(`A capital ${de(c)} é ${nomCapital(c.capital)}${at ? `, nas coordenadas ${at}` : ''}`);
// { c, population, year, rank, fromBottom, of, stale, minYear }: a população.
export function faqPopulationA({ c, population, year, rank, fromBottom, of, stale, minYear }) {
  const tail = rank ? ` É ${rankPhrase(rank, fromBottom, 'população')} entre os ${of} países com dados.`
    : stale ? ` O dado é anterior a ${minYear} e por isso não entra no ranking aqui.` : '';
  return `${O(c)} ${v(c, 'tinha', 'tinham')} ${int(population)} habitantes em ${year}, segundo o Banco Mundial.${tail}`;
}
// { c, area, rank, fromBottom, of, near, nearArea }: o tamanho; `near` é o país de área mais próxima, ou null.
export function faqSizeA({ c, area, rank, fromBottom, of, near, nearArea }) {
  const close = near ? ` O país de tamanho mais próximo ${v(near, 'é', 'são')} ${o(near)}, com ${figArea(nearArea)} (as duas áreas são do world-countries).` : '';
  return `${O(c)} ${v(c, 'tem', 'têm')} ${figArea(area)}, ${rankPhrase(rank, fromBottom, 'área')} entre os ${of} países deste atlas.${near ? '' : ' A área é do world-countries.'}${close}`;
}
// { c, neighbours, island, near, km, far, also }: as fronteiras terrestres.
export function faqBordersA({ c, neighbours, island, near, km, far, also }) {
  const n = neighbours.length;
  let a;
  if (n > 1) a = `${O(c)} ${v(c, 'faz', 'fazem')} fronteira terrestre com ${count(n)} países: ${e(neighbours.map((x) => o(x)))}.`;
  else if (n === 1) a = `${O(c)} ${v(c, 'tem', 'têm')} um único vizinho terrestre: ${o(neighbours[0])}.`;
  else {
    const nearest = near ? ` A capital mais próxima ${ofCapital(c.capital)} é ${nomCapital(near.capital)}, ${em(near)}, a ${int(km)} km.` : '';
    a = island ? `Nenhum: ${o(c)} ${v(c, 'é', 'são')} um país insular sem fronteiras terrestres.${nearest}`
      : `Nenhum dos 195 países deste atlas faz fronteira terrestre com ${o(c)}.${nearest}`;
  }
  const outlying = far.length ? ` ${one(far.length) ? 'A fronteira' : 'As fronteiras'} com ${e(far.map((x) => o(x)))} ${one(far.length) ? 'fica' : 'ficam'} longe do território principal do país.` : '';
  return `${a}${outlying}${also ? ` ${also}` : ''}`;
}
// { c, languages }: os idiomas, pelo nome em português.
export const faqLanguagesA = ({ c, languages }) => `O conjunto de dados world-countries lista ${count(languages.length)} ${one(languages.length) ? 'idioma' : 'idiomas'} para ${o(c)}: ${e(languages)}.`;
// Uma moeda numa frase: "o peso cubano", "a libra esterlina".
const curName = (x) => lowerFirst(x.name);
const cur = (x) => `${currencyArticle(x.name)} ${curName(x)}`;
// { c, currencies }: as moedas, cada uma { name, code, en }.
export function faqCurrencyA({ c, currencies }) {
  return currencies.length === 1
    ? `${O(c)} ${v(c, 'usa', 'usam')} ${cur(currencies[0])} (${currencies[0].code}), segundo o conjunto de dados world-countries.`
    : `O conjunto de dados world-countries lista ${count(currencies.length, true)} moedas para ${o(c)}: ${e(currencies.map((x) => `${curName(x)} (${x.code})`))}.`;
}

// ---------- Página do país: Mais sobre, paginação e fontes ----------

export const moreHeading = ({ c }) => `Mais sobre ${o(c)}`;
export const moreSub = 'comparar, classificar, aprender, jogar';
export const moreCompare = 'Compare com um vizinho';
export const moreLists = 'Veja o país nas listas';
export const moreLearn = 'Aprenda o país';
export const moreQuiz = 'Teste seus conhecimentos';
// { c, href, number, total, lesson, classmates }: a lição que ensina o país (HTML).
export const moreLearnText = ({ c, href, number, total, lesson, classmates }) => `A <a href="${href}">lição ${number} de ${total}: ${lesson}</a> do curso de campo ensina ${oh(c)}${classmates.length ? `, junto com ${namesA(classmates)}` : ''}: onde fica cada país, a bandeira e a capital.`;
export const pagerLabel = 'Mais países';
export const pagerPrev = 'Folha anterior';
export const pagerNext = 'Próxima folha';
export const countrySrcBoundaries = 'Fronteiras e mapa: <a href="https://www.naturalearthdata.com/">Natural Earth</a> 1:50m, países (Admin 0), via world-atlas 2.0.2 <span>(domínio público; empacotamento sob licença ISC)</span>; nomes de mares e oceanos: Natural Earth 1:50m, áreas marinhas <span>(domínio público)</span>.';
export const countrySrcNames = 'Nomes, nome oficial, idiomas, moedas, código telefônico, domínio, gentílico, área e fronteiras terrestres: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>.';
// { cldr, date, peaks }: o que ocupa o lugar de countrySrcNames nas páginas em português, em que os nomes não são
// os do world-countries em inglês. `peaks` é false aqui: os pontos mais altos são nomeados por peakName().
export const countrySrcNamesLocal = ({ cldr, date, peaks }) => `Idiomas, moedas, código telefônico, domínio, área e fronteiras terrestres: <a href="https://github.com/mledoze/countries">world-countries 5.1.0 (mledoze/countries)</a> <span>(<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>)</span>. Nomes em português: países, regiões, idiomas e moedas do <a href="https://cldr.unicode.org/">Unicode CLDR ${cldr}</a> <span>(Unicode License v3)</span>; nomes oficiais do world-countries; capitais${peaks ? ' e pontos mais altos' : ''} conforme os rótulos do <a href="https://www.wikidata.org/">Wikidata</a> <span>(CC0 1.0)</span>, obtidos em ${F.date(date)}. O gentílico${peaks ? '' : ', os nomes dos pontos mais altos'} e alguns nomes usuais são do próprio World Survey.`;
export const countrySrcCapital = ({ wikidata }) => `Posição da capital: ${wikidata ? 'Wikidata (CC0 1.0)' : 'Natural Earth 1:10m, lugares povoados (domínio público)'}.`;
export const countrySrcWorldBank = ({ years }) => `População, PIB, PIB per capita, expectativa de vida, população urbana, área de floresta, crescimento da população, usuários de internet e fecundidade: <a href="https://data.worldbank.org/">Indicadores do Desenvolvimento Mundial do Banco Mundial</a>, valor mais recente de cada indicador (${years}) <span>(<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</span>.`;
export const countrySrcWorldBankNone = ({ c }) => `Indicadores do Desenvolvimento Mundial do Banco Mundial: sem valores para ${oh(c)} <span>(CC BY 4.0)</span>.`;
export const countrySrcFlag = 'Bandeira: <a href="https://github.com/lipis/flag-icons">flag-icons 7.6.0</a> <span>(MIT)</span>.';
export const countrySrcRetrieved = ({ date }) => `Dados obtidos em ${F.date(date)}. Posições, densidade, distâncias, hemisférios, extremos e o antípoda são calculados pelo World Survey a partir dessas fontes; as posições comparam o valor mais recente de cada país, e por isso os anos podem ser diferentes.`;

// ---------- Páginas de região e o índice de países ----------

export const regionTitle = ({ place, tier }) => tierOf(tier, [`Países ${ofR(place)}: mapa, capitais e dados · World Survey`, `${place.regionName}: países, mapa e capitais · World Survey`]);
// { place, n, largest, populous }: a descrição, cortada em 160 caracteres pelo construtor. Texto.
export const regionDesc = ({ place, n, largest, populous }) => `Os ${n} países ${ofR(place)} num só mapa, com capitais, população e área. Maior: ${largest.name}; mais populoso: ${populous.name}. Depois, jogue o quiz ${ofR(place)}.`;
export const regionSheet = ({ n }) => `Folha da região · ${n} países`;
export const regionDeck = ({ place, n }) => `Os ${n} países ${ofR(place)}: mapa, capitais, população e área`;
// { place, n, centre }: a legenda sob o mapa da região (HTML).
export const regionMapCaption = ({ place, n, centre }) => `Os ${n} países ${esc(ofR(place))} sombreados e contornados; os pequenos Estados, dentro de círculos. Projeção ortográfica centrada em <b>${centre}</b>; a barra de escala vale para o centro.`;
// { place, n, subregions, area }: o primeiro parágrafo (HTML).
export const regionLead = ({ place, n, subregions, area }) => `${cap(esc(nomR(place)))} ${place.region === 'Americas' ? 'têm' : 'tem'} ${n} dos 195 países deste atlas, em ${subregions.length} sub-regiões: ${e(subregions.map((s) => `${s.a} (${s.n})`))}. Juntos, eles ocupam ${int(area)} km².`;
// { largest, largestArea, smallest, smallestArea, most, mostPop, mostYear, fewest, fewestPop }: os extremos (HTML).
export const regionExtremes = ({ largest, largestArea, smallest, smallestArea, most, mostPop, mostYear, fewest, fewestPop }) => `O maior em área ${v(largest, 'é', 'são')} ${oa(largest)} (${figArea(largestArea)}) e o menor ${v(smallest, 'é', 'são')} ${oa(smallest)} (${figArea(smallestArea)}). ${Oa(most)} ${v(most, 'tem', 'têm')} a maior população, ${hab(mostPop)} em ${mostYear}; ${oa(fewest)} ${v(fewest, 'tem', 'têm')} a menor entre os países com dados do Banco Mundial, ${hab(fewestPop)}.`;
// { n, landlocked, islands }: quantos não têm litoral e quantos são insulares (HTML).
export function regionShape({ n, landlocked, islands }) {
  if (landlocked.length === n) return `Nenhum dos ${count(n)} países tem saída para o mar.`;
  if (islands.length === n) return `Os ${count(n)} são países insulares sem fronteiras terrestres.`;
  const shape = [];
  if (landlocked.length) shape.push(`${landlocked.length} ${one(landlocked.length) ? 'não tem' : 'não têm'} saída para o mar${landlocked.length <= 8 ? ` (${e(landlocked.map((x) => x.a))})` : ''}`);
  if (islands.length) shape.push(`${islands.length} ${one(islands.length) ? 'é um país insular' : 'são países insulares'} sem fronteiras terrestres${islands.length <= 8 ? ` (${e(islands.map((x) => x.a))})` : ''}`);
  return `Dos ${n}, ${shape.join(' e ')}.`;
}
export const regionTableCaption = 'População: Banco Mundial, valor mais recente (o ano aparece abaixo de cada número), CC BY 4.0. Área e capitais: world-countries (ODbL 1.0).';
export const regionLearnHeading = 'Aprenda e jogue';
export const regionLearnSub = ({ lessons, quizzes }) => `${lessons} ${one(lessons) ? 'lição' : 'lições'}, ${quizzes} quizzes`;
export const regionLessons = ({ n }) => `: ${n} lições`;
export const regionLesson = ({ number, countries }) => `Lição ${number} · ${countries}`;
export const regionQuizzes = 'Quizzes';
export const regionRank = 'Seus países nos rankings';
export const regionCompare = 'Compare vizinhos';
export const regionsLabel = 'Regiões';
export const regionOthers = 'Outras regiões';
export const regionMapNames = 'Nomes dos países';
export const regionMapInfo = 'Detalhes do mapa';
export const regionOpenAtlas = 'Abrir o atlas';
export const countriesOf = ({ place }) => `Países ${ofR(place)}`;
export const countriesOfThe = ({ place }) => `Países ${ofR(place)}`;
export const indexTitle = 'Países do mundo por região e de A a Z · World Survey';
export const indexDesc = ({ regions }) => `Todos os 195 países por região: ${regions.map((r) => `${r.name} ${r.n}`).join(', ')}. Cada um com mapa de localização, bandeira, capital, vizinhos e dados.`;
export const indexSheet = 'Índice das folhas · 195 países';
export const indexRegions = '5 regiões · 24 sub-regiões';
export const indexH1 = 'Países do mundo';
export const indexDeck = 'Uma folha para cada país: mapa de localização, bandeira, capital, vizinhos e como ele se compara';
export const indexLead = 'Este atlas abrange 195 países: os 193 Estados-membros das Nações Unidas mais os dois Estados observadores da ONU, a Cidade do Vaticano e a Palestina. Cada folha abaixo traz um mapa de localização, a bandeira, dados rápidos, números do Banco Mundial com o ano, quando o Banco Mundial os publica, e um link para encontrar o país no globo do World Survey.';

export const indexJump = 'Nesta página';
export const indexByRegion = 'Países por região';
export const indexAZ = 'Países de A a Z';
export const indexTopics = 'Países por tema';

// ---------- Páginas de sub-região ----------

export const subregionTitle = ({ place, tier }) => tierOf(tier, [`Países ${ofR(place)}: mapa e capitais · World Survey`, `${place.regionName}: países e capitais · World Survey`]);
export const subregionDesc = ({ place, n, largest, populous, tier }) => tierOf(tier, [
  `Os ${n} países ${ofR(place)} num só mapa, com bandeiras, capitais, população e área. ${largest.name === populous.name ? `Maior e mais populoso: ${largest.name}` : `Maior: ${largest.name}; mais populoso: ${populous.name}`}.`,
  `Os ${n} países ${ofR(place)} num só mapa, com bandeiras, capitais, população e área.`,
]);
export const subregionLead = ({ place, parent, n, countries, area }) => `${cap(esc(nomR(place)))} (${parent.a}) tem ${n} dos 195 países deste atlas: ${namesA(countries)}. Juntos, eles ocupam ${int(area)} km².`;
export const subregionSheet = ({ n }) => `Folha da sub-região · ${n} países`;
export const subregionNote = 'A divisão dos países em sub-regiões segue o world-countries, a tabela aberta de países em que este atlas se baseia. As Nações Unidas e outras fontes agrupam alguns países de outra forma.';
export const subregionLessons = 'Lições com estes países';
export const subregionsOf = ({ place }) => `Sub-regiões ${ofR(place)}`;
export const subregionOthers = ({ place }) => `Outras partes ${ofR(place)}`;
export const openOnGlobe = ({ place }) => `Ver ${nomR(place)} no globo`;

// ---------- A busca no cabeçalho ----------

export const findLabel = 'Buscar um país';
export const findPlaceholder = 'País, capital ou região';
export const findNone = 'Nada encontrado.';
export const findClose = 'Fechar';
export const findCapital = ({ c }) => `Capital ${de(c)}`;
export const findKind_region = 'Região';
export const findKind_subregion = 'Sub-região';
export const findKind_list = 'Lista';
export const findKind_language = 'Idioma';
export const findKind_currency = 'Moeda';
export const findKind_organisation = 'Organização';

// ---------- Dados: grupos, fontes e um conjunto de entradas por dado ----------

export const group_people = 'População';
export const group_economy = 'Economia';
export const group_land = 'Território e energia';
export const group_connectivity = 'Conectividade';
export const group_governance = 'Governança';
export const group_geography = 'Geografia';
export const group_core = 'Países';
export const srcShort_wdi = 'Banco Mundial';
export const srcShort_wgi = 'Banco Mundial';
export const srcShort_wikidata = 'Wikidata';
export const srcShort_encyclopedia = 'Banco Mundial';

// Por dado (o id vem depois do sublinhado):
//   factRow_       o rótulo do dado na página do país
//   factListName_  o nome e o h1 da página de ranking          factDeck_   a linha sob esse h1
//   factBy_        "classificados por …" numa descrição        factMost_   "X tem … entre os N países"
//   factTh_        o cabeçalho da coluna na tabela do ranking  factWhat_   o que o dado mede
//   factFig_(v)    um valor com a unidade, para frases         factCell_(v) o valor puro, para uma célula
// A ordem vem sempre no fim do factDeck_, depois da última vírgula ("…, da maior para a menor"): é esse
// trecho que rankingSectionSub imprime ao lado do título da tabela.
const score = (v1) => `${fixed(v1, 1)} de 100`;
const f1 = (v1) => fixed(v1, 1);
const govList = (lower) => `Países por ${lower}`;
const govBy = (lower) => `pontuação de governança em ${lower}`;
const govMost = (lower) => `a maior pontuação em ${lower}`;
const govDeck = (lower) => `Pontuação de governança do Banco Mundial em ${lower}, de 0 a 100, da maior para a menor`;

export const factRow_lifeExpectancyMale = 'Expectativa de vida, homens';
export const factListName_lifeExpectancyMale = 'Países por expectativa de vida dos homens';
export const factBy_lifeExpectancyMale = 'expectativa de vida ao nascer dos homens';
export const factMost_lifeExpectancyMale = 'a maior expectativa de vida dos homens';
export const factDeck_lifeExpectancyMale = 'Expectativa de vida ao nascer dos homens em anos, da maior para a menor';
export const factTh_lifeExpectancyMale = 'Anos';
export const factWhat_lifeExpectancyMale = 'A expectativa de vida ao nascer é o número de anos que um menino recém-nascido viveria se as taxas de mortalidade do ano de seu nascimento se mantivessem por toda a sua vida.';
export const factFig_lifeExpectancyMale = (v1) => `${fixed(v1, 1)} anos`;
export const factCell_lifeExpectancyMale = f1;

export const factRow_lifeExpectancyFemale = 'Expectativa de vida, mulheres';
export const factListName_lifeExpectancyFemale = 'Países por expectativa de vida das mulheres';
export const factBy_lifeExpectancyFemale = 'expectativa de vida ao nascer das mulheres';
export const factMost_lifeExpectancyFemale = 'a maior expectativa de vida das mulheres';
export const factDeck_lifeExpectancyFemale = 'Expectativa de vida ao nascer das mulheres em anos, da maior para a menor';
export const factTh_lifeExpectancyFemale = 'Anos';
export const factWhat_lifeExpectancyFemale = 'A expectativa de vida ao nascer é o número de anos que uma menina recém-nascida viveria se as taxas de mortalidade do ano de seu nascimento se mantivessem por toda a sua vida.';
export const factFig_lifeExpectancyFemale = (v1) => `${fixed(v1, 1)} anos`;
export const factCell_lifeExpectancyFemale = f1;

export const factRow_birthRate = 'Taxa de natalidade';
export const factListName_birthRate = 'Países por taxa de natalidade';
export const factBy_birthRate = 'taxa bruta de natalidade';
export const factMost_birthRate = 'a maior taxa de natalidade';
export const factDeck_birthRate = 'Nascidos vivos em um ano por 1.000 habitantes, da maior taxa para a menor';
export const factTh_birthRate = 'Por 1.000 habitantes';
export const factWhat_birthRate = 'A taxa bruta de natalidade é o número de nascidos vivos em um ano para cada 1.000 habitantes.';
export const factFig_birthRate = (v1) => `${unit(v1, 1, 'nascimento', 'nascimentos')} por 1.000 habitantes`;
export const factCell_birthRate = f1;

export const factRow_deathRate = 'Taxa de mortalidade';
export const factListName_deathRate = 'Países por taxa de mortalidade';
export const factBy_deathRate = 'taxa bruta de mortalidade';
export const factMost_deathRate = 'a maior taxa de mortalidade';
export const factDeck_deathRate = 'Mortes em um ano por 1.000 habitantes, da maior taxa para a menor';
export const factTh_deathRate = 'Por 1.000 habitantes';
export const factWhat_deathRate = 'A taxa bruta de mortalidade é o número de mortes em um ano para cada 1.000 habitantes. Ela não é ajustada por idade, de modo que uma população mais velha tem uma taxa mais alta.';
export const factFig_deathRate = (v1) => `${unit(v1, 1, 'morte', 'mortes')} por 1.000 habitantes`;
export const factCell_deathRate = f1;

export const factRow_femalePct = 'Mulheres na população';
export const factListName_femalePct = 'Países por proporção de mulheres';
export const factBy_femalePct = 'proporção de mulheres na população';
export const factMost_femalePct = 'a maior proporção de mulheres';
export const factDeck_femalePct = 'Mulheres e meninas como proporção da população total, da maior para a menor';
export const factTh_femalePct = 'Mulheres %';
export const factWhat_femalePct = 'O número é o de mulheres e meninas de todas as idades como proporção da população total.';
export const factFig_femalePct = (v1) => pct(v1);
export const factCell_femalePct = f1;

export const factRow_age0to14Pct = 'Menores de 15 anos';
export const factListName_age0to14Pct = 'Países por proporção de menores de 15 anos';
export const factBy_age0to14Pct = 'proporção da população com menos de 15 anos';
export const factMost_age0to14Pct = 'a maior proporção de menores de 15 anos';
export const factDeck_age0to14Pct = 'Pessoas de 0 a 14 anos como proporção da população total, da maior para a menor';
export const factTh_age0to14Pct = 'Menores de 15 %';
export const factWhat_age0to14Pct = 'O número é o de pessoas de 0 a 14 anos como proporção da população total.';
export const factFig_age0to14Pct = (v1) => pct(v1);
export const factCell_age0to14Pct = f1;

export const factRow_age65plusPct = '65 anos ou mais';
export const factListName_age65plusPct = 'Países por proporção de pessoas com 65 anos ou mais';
export const factBy_age65plusPct = 'proporção da população com 65 anos ou mais';
export const factMost_age65plusPct = 'a maior proporção de pessoas com 65 anos ou mais';
export const factDeck_age65plusPct = 'Pessoas com 65 anos ou mais como proporção da população total, da maior para a menor';
export const factTh_age65plusPct = '65 ou mais %';
export const factWhat_age65plusPct = 'O número é o de pessoas com 65 anos ou mais como proporção da população total.';
export const factFig_age65plusPct = (v1) => pct(v1);
export const factCell_age65plusPct = f1;

export const factRow_unemploymentPct = 'Desemprego';
export const factListName_unemploymentPct = 'Países por taxa de desemprego';
export const factBy_unemploymentPct = 'taxa de desemprego';
export const factMost_unemploymentPct = 'a maior taxa de desemprego';
export const factDeck_unemploymentPct = 'Pessoas desempregadas como proporção da força de trabalho, da maior taxa para a menor';
export const factTh_unemploymentPct = 'Desempregados %';
export const factWhat_unemploymentPct = 'O desemprego é a parcela da força de trabalho que está sem trabalho, mas disponível e à procura de um. Os números são estimativas modeladas pela Organização Internacional do Trabalho.';
export const factFig_unemploymentPct = (v1) => pct(v1);
export const factCell_unemploymentPct = f1;

export const factRow_inflationPct = 'Inflação';
export const factListName_inflationPct = 'Países por taxa de inflação';
export const factBy_inflationPct = 'inflação de preços ao consumidor';
export const factMost_inflationPct = 'a maior inflação';
export const factDeck_inflationPct = 'Variação anual dos preços ao consumidor, da maior para a menor';
export const factTh_inflationPct = '% ao ano';
export const factWhat_inflationPct = 'A inflação aqui é a variação do índice de preços ao consumidor em um ano. Um número negativo significa que os preços caíram.';
export const factFig_inflationPct = (v1) => `${pct(v1)} ao ano`;
export const factCell_inflationPct = f1;

// Turismo e ferrovias aparecem só nas páginas dos países: não têm página de ranking nem entradas de lista.
export const factRow_tourismArrivals = 'Chegadas de turistas internacionais';
export const factFig_tourismArrivals = (v1) => int(v1);
export const factRow_tourismReceipts = 'Receitas do turismo internacional';
export const factFig_tourismReceipts = (v1) => figUsd(v1);
export const factUnitNote_tourismReceipts = 'US$ correntes';
export const factRow_railKm = 'Linhas ferroviárias';
export const factFig_railKm = (v1) => `${int(v1)} km`;

export const factRow_agriculturalLandPct = 'Terras agrícolas';
export const factListName_agriculturalLandPct = 'Países por terras agrícolas';
export const factBy_agriculturalLandPct = 'terras agrícolas como proporção da área terrestre';
export const factMost_agriculturalLandPct = 'a maior proporção de terras agrícolas';
export const factDeck_agriculturalLandPct = 'Terras agrícolas como proporção da área terrestre, da maior para a menor';
export const factTh_agriculturalLandPct = '% do território';
export const factWhat_agriculturalLandPct = 'Terras agrícolas são as terras aráveis, as de culturas permanentes e as pastagens permanentes.';
export const factFig_agriculturalLandPct = (v1) => `${pct(v1)} do território`;
export const factCell_agriculturalLandPct = f1;

export const factRow_arableLandPct = 'Terras aráveis';
export const factListName_arableLandPct = 'Países por terras aráveis';
export const factBy_arableLandPct = 'terras aráveis como proporção da área terrestre';
export const factMost_arableLandPct = 'a maior proporção de terras aráveis';
export const factDeck_arableLandPct = 'Terras aráveis como proporção da área terrestre, da maior para a menor';
export const factTh_arableLandPct = '% do território';
export const factWhat_arableLandPct = 'Terras aráveis são as terras com culturas temporárias, prados temporários, hortas comerciais e domésticas e as terras temporariamente em pousio.';
export const factFig_arableLandPct = (v1) => `${pct(v1)} do território`;
export const factCell_arableLandPct = f1;

export const factRow_electricityAccessPct = 'Acesso à eletricidade';
export const factListName_electricityAccessPct = 'Países por acesso à eletricidade';
export const factBy_electricityAccessPct = 'proporção da população com acesso à eletricidade';
export const factMost_electricityAccessPct = 'o maior acesso à eletricidade';
export const factDeck_electricityAccessPct = 'Pessoas com acesso à eletricidade como proporção da população, da maior para a menor';
export const factTh_electricityAccessPct = '% da população';
export const factWhat_electricityAccessPct = 'O número é a parcela da população com acesso à eletricidade, obtida de dados do setor, pesquisas nacionais e fontes internacionais.';
export const factFig_electricityAccessPct = (v1) => `${pct(v1)} da população`;
export const factCell_electricityAccessPct = f1;

export const factRow_electricityUseKwh = 'Consumo de eletricidade';
export const factListName_electricityUseKwh = 'Países por consumo de eletricidade';
export const factBy_electricityUseKwh = 'consumo de eletricidade por pessoa';
export const factMost_electricityUseKwh = 'o maior consumo de eletricidade por pessoa';
export const factDeck_electricityUseKwh = 'Consumo de energia elétrica por pessoa em quilowatts-hora por ano, do maior para o menor';
export const factTh_electricityUseKwh = 'kWh por pessoa';
export const factWhat_electricityUseKwh = 'O consumo de energia elétrica é a produção das usinas menos as perdas na transmissão e na distribuição e a energia que as próprias usinas consomem, dividida pela população.';
export const factFig_electricityUseKwh = (v1) => `${int(v1)} kWh por pessoa`;
export const factCell_electricityUseKwh = (v1) => int(v1);

export const factRow_co2PerCapita = 'Emissões de CO2';
export const factListName_co2PerCapita = 'Países por emissões de CO2 per capita';
export const factBy_co2PerCapita = 'emissões de dióxido de carbono por pessoa';
export const factMost_co2PerCapita = 'as maiores emissões de CO2 por pessoa';
export const factDeck_co2PerCapita = 'Emissões de dióxido de carbono por pessoa em toneladas por ano, das maiores para as menores';
export const factTh_co2PerCapita = 'Toneladas por pessoa';
export const factWhat_co2PerCapita = 'O número é um ano de emissões de dióxido de carbono da energia, da indústria, da agricultura e dos resíduos, dividido pela população. O uso da terra, a mudança no uso da terra e a silvicultura ficam de fora.';
export const factFig_co2PerCapita = (v1) => `${unit(v1, 2, 'tonelada', 'toneladas')} por pessoa`;
export const factCell_co2PerCapita = (v1) => fixed(v1, 2);

export const factRow_renewableEnergyPct = 'Energia renovável';
export const factListName_renewableEnergyPct = 'Países por participação da energia renovável';
export const factBy_renewableEnergyPct = 'energia renovável como proporção do consumo final de energia';
export const factMost_renewableEnergyPct = 'a maior participação de energia renovável';
export const factDeck_renewableEnergyPct = 'Energia renovável como proporção do consumo final total de energia, da maior para a menor';
export const factTh_renewableEnergyPct = '% da energia';
export const factWhat_renewableEnergyPct = 'O número é a participação da energia renovável no consumo final total de energia.';
export const factFig_renewableEnergyPct = (v1) => `${pct(v1)} da energia consumida`;
export const factCell_renewableEnergyPct = f1;

export const factRow_mobilePer100 = 'Assinaturas de celular';
export const factListName_mobilePer100 = 'Países por assinaturas de celular';
export const factBy_mobilePer100 = 'assinaturas de celular por 100 habitantes';
export const factMost_mobilePer100 = 'o maior número de assinaturas de celular por 100 habitantes';
export const factDeck_mobilePer100 = 'Assinaturas de telefonia móvel por 100 habitantes, do maior número para o menor';
export const factTh_mobilePer100 = 'Por 100 habitantes';
export const factWhat_mobilePer100 = 'O número conta assinaturas, não pessoas: uma pessoa pode ter várias, e por isso ele pode passar de 100.';
export const factFig_mobilePer100 = (v1) => `${fixed(v1, 1)} por 100 habitantes`;
export const factCell_mobilePer100 = f1;

export const factRow_govCorruption = 'Controle da corrupção';
export const factListName_govCorruption = govList('controle da corrupção');
export const factBy_govCorruption = govBy('controle da corrupção');
export const factMost_govCorruption = govMost('controle da corrupção');
export const factDeck_govCorruption = govDeck('controle da corrupção');
export const factTh_govCorruption = 'Pontuação';
export const factWhat_govCorruption = 'O controle da corrupção reflete percepções sobre até que ponto o poder público é usado para ganho privado, da pequena à grande corrupção, e sobre a captura do Estado por elites e interesses privados.';
export const factFig_govCorruption = score;
export const factCell_govCorruption = f1;

export const factRow_govEffectiveness = 'Eficácia do governo';
export const factListName_govEffectiveness = govList('eficácia do governo');
export const factBy_govEffectiveness = govBy('eficácia do governo');
export const factMost_govEffectiveness = govMost('eficácia do governo');
export const factDeck_govEffectiveness = govDeck('eficácia do governo');
export const factTh_govEffectiveness = 'Pontuação';
export const factWhat_govEffectiveness = 'A eficácia do governo reflete percepções sobre a qualidade dos serviços públicos, do funcionalismo, da formulação e da execução de políticas, e sobre a credibilidade do que um governo decide.';
export const factFig_govEffectiveness = score;
export const factCell_govEffectiveness = f1;

export const factRow_govStability = 'Estabilidade política';
export const factListName_govStability = govList('estabilidade política');
export const factBy_govStability = govBy('estabilidade política');
export const factMost_govStability = govMost('estabilidade política');
export const factDeck_govStability = govDeck('estabilidade política');
export const factTh_govStability = 'Pontuação';
export const factWhat_govStability = 'A estabilidade política reflete percepções sobre a segurança do poder político diante da desestabilização e sobre a probabilidade de a autoridade ser contestada ou trocada por meios violentos, coercitivos ou inconstitucionais.';
export const factFig_govStability = score;
export const factCell_govStability = f1;

export const factRow_govRuleOfLaw = 'Estado de direito';
export const factListName_govRuleOfLaw = govList('Estado de direito');
export const factBy_govRuleOfLaw = govBy('Estado de direito');
export const factMost_govRuleOfLaw = govMost('Estado de direito');
export const factDeck_govRuleOfLaw = govDeck('Estado de direito');
export const factTh_govRuleOfLaw = 'Pontuação';
export const factWhat_govRuleOfLaw = 'O Estado de direito reflete percepções sobre até que ponto as pessoas respeitam e seguem as regras da sociedade, incluindo o cumprimento de contratos, os direitos de propriedade, a polícia, os tribunais e a probabilidade de crime e violência.';
export const factFig_govRuleOfLaw = score;
export const factCell_govRuleOfLaw = f1;

export const factRow_govRegulatory = 'Qualidade regulatória';
export const factListName_govRegulatory = govList('qualidade regulatória');
export const factBy_govRegulatory = govBy('qualidade regulatória');
export const factMost_govRegulatory = govMost('qualidade regulatória');
export const factDeck_govRegulatory = govDeck('qualidade regulatória');
export const factTh_govRegulatory = 'Pontuação';
export const factWhat_govRegulatory = 'A qualidade regulatória reflete percepções sobre a capacidade de um governo de formular e executar políticas e regulamentos que promovam o desenvolvimento do setor privado.';
export const factFig_govRegulatory = score;
export const factCell_govRegulatory = f1;

export const factRow_govVoice = 'Voz e prestação de contas';
export const factListName_govVoice = govList('voz e prestação de contas');
export const factBy_govVoice = govBy('voz e prestação de contas');
export const factMost_govVoice = govMost('voz e prestação de contas');
export const factDeck_govVoice = govDeck('voz e prestação de contas');
export const factTh_govVoice = 'Pontuação';
export const factWhat_govVoice = 'Voz e prestação de contas reflete percepções sobre até que ponto os cidadãos podem participar da escolha de seu governo, incluindo a integridade eleitoral, e sobre como podem cobrá-lo por meio do acesso à informação, dos órgãos de controle e da imprensa.';
export const factFig_govVoice = score;
export const factCell_govVoice = f1;

const metres = (v1) => (v1 >= 100 ? int(v1) : fixed(v1, 1));
export const factRow_highestPoint = 'Ponto mais alto';
export const factListName_highestPoint = 'Países por ponto mais alto';
export const factBy_highestPoint = 'altitude do ponto mais alto';
export const factMost_highestPoint = 'o ponto mais alto';
export const factDeck_highestPoint = 'O ponto mais alto de cada país em metros acima do nível do mar, do mais alto para o mais baixo';
export const factTh_highestPoint = 'Metros';
export const factWhat_highestPoint = 'As altitudes estão em metros acima do nível do mar.';
export const factFig_highestPoint = (v1) => `${metres(v1)} m`;
export const factCell_highestPoint = (v1) => metres(v1);

// A mão de direção tem dois valores e, em vez de um ranking, uma lista dos países que dirigem pela esquerda.
export const factRow_drivingSide = 'Mão de direção';
export const factListName_drivingSide = 'Países que dirigem pela esquerda';
export const drivingSide_left = 'Esquerda';
export const drivingSide_right = 'Direita';

export const factRow_urbanPct = 'População urbana';
export const factListName_urbanPct = 'Países por população urbana';
export const factBy_urbanPct = 'parcela urbana da população';
export const factMost_urbanPct = 'a maior parcela urbana da população';
export const factDeck_urbanPct = 'Pessoas que vivem em áreas urbanas como proporção da população, da maior para a menor';
export const factTh_urbanPct = 'Urbana %';
export const factWhat_urbanPct = 'População urbana é a que vive em áreas que o órgão nacional de estatística classifica como urbanas, como proporção do total.';
export const factFig_urbanPct = (v1) => pct(v1);
export const factCell_urbanPct = f1;

export const factRow_popGrowthPct = 'Crescimento da população';
export const factListName_popGrowthPct = 'Países por crescimento da população';
export const factBy_popGrowthPct = 'crescimento anual da população';
export const factMost_popGrowthPct = 'o crescimento mais rápido da população';
export const factDeck_popGrowthPct = 'Variação anual da população, do maior crescimento para o menor';
export const factTh_popGrowthPct = '% ao ano';
export const factWhat_popGrowthPct = 'O número é a variação da população de meio de ano ao longo de um ano. Um número negativo indica uma população que diminui.';
export const factFig_popGrowthPct = (v1) => `${v1 > 0 ? '+' : ''}${fixed(v1, 2)}% ao ano`;
export const factCell_popGrowthPct = (v1) => `${v1 > 0 ? '+' : ''}${fixed(v1, 2)}`;

export const factRow_fertility = 'Taxa de fecundidade';
export const factListName_fertility = 'Países por taxa de fecundidade';
export const factBy_fertility = 'taxa de fecundidade total';
export const factMost_fertility = 'a maior taxa de fecundidade';
export const factDeck_fertility = 'Filhos por mulher, da maior taxa para a menor';
export const factTh_fertility = 'Filhos por mulher';
export const factWhat_fertility = 'A taxa de fecundidade total é o número de filhos que uma mulher teria se vivesse todo o seu período fértil com as taxas de natalidade do ano em questão.';
export const factFig_fertility = (v1) => `${unit(v1, 2, 'filho', 'filhos')} por mulher`;
export const factCell_fertility = (v1) => fixed(v1, 2);

export const factRow_forestPct = 'Área de floresta';
export const factListName_forestPct = 'Países por área de floresta';
export const factBy_forestPct = 'área de floresta como proporção da área terrestre';
export const factMost_forestPct = 'a maior proporção de floresta';
export const factDeck_forestPct = 'Floresta como proporção da área terrestre, da maior para a menor';
export const factTh_forestPct = '% do território';
export const factWhat_forestPct = 'Área de floresta é a terra coberta por árvores, naturais ou plantadas, de pelo menos 5 metros de altura, produtivas ou não.';
export const factFig_forestPct = (v1) => `${pct(v1)} do território`;
export const factCell_forestPct = f1;

export const factRow_internetPct = 'Usuários de internet';
export const factListName_internetPct = 'Países por uso da internet';
export const factBy_internetPct = 'proporção de pessoas que usam a internet';
export const factMost_internetPct = 'a maior proporção de pessoas que usam a internet';
export const factDeck_internetPct = 'Pessoas que usam a internet como proporção da população, da maior para a menor';
export const factTh_internetPct = '% da população';
export const factWhat_internetPct = 'O número é a parcela de pessoas que usaram a internet nos últimos três meses, em qualquer dispositivo.';
export const factFig_internetPct = (v1) => `${pct(v1)} da população`;
export const factCell_internetPct = f1;

// ---------- Página do país: Dados e números ----------

export const factsHeading = 'Dados e números';
export const factsSub = 'valor mais recente de cada indicador, sempre com o ano';
export const factsColRank = 'Posição no mundo';
export const factsCaption = 'As posições partem do maior valor (1º) entre os países com dados; valores iguais dividem a mesma posição, e cada posição abre a lista completa. Abaixo de cada posição estão os países logo acima e logo abaixo nessa lista.';
export const factsGroupEmpty = 'Sem dados para este país na fonte.';
export const factsDated = ({ year, source, unitNote }) => `${year}, ${source}${unitNote ? `, ${unitNote}` : ''}`;
export const factsUndated = ({ source }) => `${source}, sem indicação de ano`;
export const factsStale = ({ minYear }) => `; anterior a ${minYear}, sem posição`;
export const factsNotRanked_tourismArrivals = 'sem posição: os anos mais recentes variam demais de um país para outro';
export const factsNotRanked_tourismReceipts = 'sem posição: os anos mais recentes variam demais de um país para outro';
export const factsNotRanked_railKm = 'sem posição: menos da metade dos países tem um dado atual';
export const factsGovernanceNote = 'As pontuações de governança são estimativas do Banco Mundial de 0 a 100; quanto maior a pontuação, melhor a governança. Cada uma tem margem de erro, de modo que pequenas diferenças entre países significam pouco.';
// { above, below }: os países logo acima e logo abaixo num ranking (links; um deles pode ser null). HTML.
export const factsBetween = ({ above, below }) => (above && below ? `depois ${de(above, above.a)}, antes ${de(below, below.a)}` : above ? `depois ${de(above, above.a)}; último lugar da lista` : below ? `primeiro lugar da lista; antes ${de(below, below.a)}` : '');
// O nome fica como vem dos dados (rótulo do Wikidata em inglês): tools/encyclopedia/verify.mjs confere o texto
// da linha com esse rótulo. As frases dos rankings usam peakName() da gramática ("Monte Everest").
export const factsPeak = ({ name, fig }) => `${name}, ${fig}`;
// { n }: o link da mão de direção para a lista dos países que dirigem pela esquerda. Texto.
export const factsLeftOf = ({ n }) => `um dos ${n} que dirigem pela esquerda`;
export const factsOrgsHeading = 'Organizações internacionais';
// { c, k, total }: de quantas das organizações acompanhadas o país é membro. HTML.
export const factsOrgsLead = ({ c, k, total }) => (k ? `${Oh(c)} ${v(c, 'é membro', 'são membros')} de ${one(k) ? 'uma' : k} das ${total} organizações que este atlas acompanha.` : `${Oh(c)} não ${v(c, 'é membro', 'são membros')} de nenhuma das ${total} organizações que este atlas acompanha.`);
export const factsOrgsSource = ({ date }) => `Wikidata, dados obtidos em ${F.date(date)}`;
// { years, date, updated, link, licence }: a linha do Banco Mundial na lista de Fontes. HTML.
export const factsSourceWb = ({ years, date, updated, link, licence }) => `Números de Dados e números sobre população, economia, território, energia e conectividade: ${link}, valor mais recente de cada indicador${years ? ` (${years})` : ''} ${licence}; obtidos em ${F.date(date)}${updated ? `, com os dados atualizados pelo Banco Mundial em ${F.date(updated)}` : ''}.`;
export const factsSourceWgi = ({ year, date, link, licence }) => `Pontuações de governança: ${link}${year ? ` (${year})` : ''} ${licence}; obtidas em ${F.date(date)}.`;
// { date, link, licence, peak, side, orgs }: a linha do Wikidata; os três sinais dizem o que a página mostra dele. HTML.
export function factsSourceWikidata({ date, link, licence, peak, side, orgs }) {
  const parts = [peak ? 'ponto mais alto' : null, side ? 'mão de direção' : null, orgs ? 'participação em organizações internacionais' : null].filter(Boolean);
  return `${cap(e(parts))}: ${link} ${licence}; dados obtidos em ${F.date(date)}. O Wikidata não indica o ano dessas informações.`;
}

// ---------- Listas: o que todas as páginas de lista têm em comum ----------

// "de 2011 a 2025" numa frase sobre os anos dos dados; um ano só vira "todos são de 2025".

export const allCountries = ({ n }) => (n === 2 ? 'Os dois países' : `Todos os ${n} países`);
export const listsMore = 'Mais listas';
export const sheets = ({ n }) => `${n} folhas`;
export const listsCompareTwo = 'Compare dois vizinhos';
export const summaryLabel = 'Resumo';
export const listHeadRanked = ({ n }) => `Lista · ${n} países classificados`;
export const listHeadOf = ({ n, total }) => `Lista · ${n} de ${total} países`;
export const listFigRanked = ({ n }) => `${n} classificados`;
export const listFigListed = ({ n }) => `${n} listados`;
export const ofTotalHtml = ({ n, total }) => `${n} <small>de ${total}</small>`;
export const rankCaption = 'As posições partem do maior valor (1) entre os países com dados; valores iguais dividem a mesma posição.';
export const listStaleCell = ({ minYear }) => `anterior a ${minYear}, sem posição`;
// { items, minYear }: países cujo dado é antigo demais para o ranking; cada item é { c, year }. HTML.
export const listStale = ({ items, minYear }) => `${e(items.map(({ c, year }, i) => `${i === 0 ? Oa(c) : oa(c)} (${year})`))} ${one(items.length) ? `${v(items[0].c, 'tem', 'têm')} um dado anterior a ${minYear}, mostrado` : `têm dados anteriores a ${minYear}, mostrados`} abaixo do ranking, mas sem posição.`;
// { measure, countries }: o Banco Mundial não tem dado para estes; `measure` é 'gdp' ou 'gdpPerCapita'. HTML.
export const listNoFigure = ({ measure, countries }) => `O Banco Mundial não publica dado de ${measure === 'gdp' ? 'PIB' : 'PIB per capita'} para ${namesA(countries)}.`;
export const retrieved = ({ date }) => `Dados obtidos em ${F.date(date)}.`;
export const sourceLine = ({ what, link, licence }) => `${what}: ${link} ${licence}.`;
export const sourceFlags = ({ link, licence }) => `Bandeiras: ${link} ${licence}.`;
export const listSrcWb = ({ indicators, link, licence }) => `${e(indicators)}: ${link}, valor mais recente de cada país ${licence}.`;
// Os nomes que o próprio Banco Mundial dá a quatro séries em seu site em português.
export const wbIndicator_population = 'População, total';
export const wbIndicator_gdp = 'PIB (US$ a preços atuais)';
export const wbIndicator_gdpPerCapita = 'PIB per capita (US$ a preços atuais)';
export const wbIndicator_lifeExpectancy = 'Expectativa de vida ao nascer, total (anos)';
export const datasetWdi = ({ label, code }) => `Indicadores do Desenvolvimento Mundial: ${label} (${code})`;
// { name }: o nome de uma fonte, de uma série de dados ou de uma licença que chega em inglês aos construtores.
// As séries do Banco Mundial são tradução do título de cada série, com os termos usados nas páginas (o código
// da série aparece ao lado e a identifica sem dúvida). Nomes próprios e licenças voltam como vieram
// (Wikidata, Natural Earth, flag-icons, CC BY 4.0, ODbL 1.0, MIT).
const SOURCE_NAMES = {
  'World Bank': 'Banco Mundial',
  'World Bank World Development Indicators': 'Indicadores do Desenvolvimento Mundial do Banco Mundial',
  'World Bank World Development Indicators, API v2': 'Indicadores do Desenvolvimento Mundial do Banco Mundial, API v2',
  'World Bank Worldwide Governance Indicators': 'Indicadores Mundiais de Governança do Banco Mundial',
  'public domain': 'domínio público',
  'Public domain': 'Domínio público',
  'Public domain (Natural Earth); world-atlas packaging ISC': 'Domínio público (Natural Earth); empacotamento do world-atlas sob licença ISC',
  'Population, total': wbIndicator_population,
  'GDP (current US$)': wbIndicator_gdp,
  'GDP per capita (current US$)': wbIndicator_gdpPerCapita,
  'Life expectancy at birth, total (years)': wbIndicator_lifeExpectancy,
  'Urban population (% of total population)': 'População urbana (% da população total)',
  'Population growth (annual %)': 'Crescimento da população (% anual)',
  'Fertility rate, total (births per woman)': 'Taxa de fecundidade total (nascimentos por mulher)',
  'Forest area (% of land area)': 'Área de floresta (% da área terrestre)',
  'Individuals using the Internet (% of population)': 'Pessoas que usam a internet (% da população)',
  'Life expectancy at birth, male (years)': 'Expectativa de vida ao nascer, homens (anos)',
  'Life expectancy at birth, female (years)': 'Expectativa de vida ao nascer, mulheres (anos)',
  'Birth rate, crude (per 1,000 people)': 'Taxa bruta de natalidade (por 1.000 habitantes)',
  'Death rate, crude (per 1,000 people)': 'Taxa bruta de mortalidade (por 1.000 habitantes)',
  'Population, female (% of total population)': 'População feminina (% da população total)',
  'Population ages 0-14 (% of total population)': 'População de 0 a 14 anos (% da população total)',
  'Population ages 65 and above (% of total population)': 'População de 65 anos ou mais (% da população total)',
  'Unemployment, total (% of total labor force) (modeled ILO estimate)': 'Desemprego total (% da força de trabalho total) (estimativa modelada da OIT)',
  'Inflation, consumer prices (annual %)': 'Inflação, preços ao consumidor (% anual)',
  'International tourism, number of arrivals': 'Turismo internacional, número de chegadas',
  'International tourism, receipts (current US$)': 'Turismo internacional, receitas (US$ a preços atuais)',
  'Agricultural land (% of land area)': 'Terras agrícolas (% da área terrestre)',
  'Arable land (% of land area)': 'Terras aráveis (% da área terrestre)',
  'Access to electricity (% of population)': 'Acesso à eletricidade (% da população)',
  'Electric power consumption (kWh per capita)': 'Consumo de energia elétrica (kWh per capita)',
  'Carbon dioxide (CO2) emissions excluding LULUCF per capita (t CO2e/capita)': 'Emissões de dióxido de carbono (CO2) per capita, excluindo LULUCF (t CO2e per capita)',
  'Renewable energy consumption (% of total final energy consumption)': 'Consumo de energia renovável (% do consumo final total de energia)',
  'Mobile cellular subscriptions (per 100 people)': 'Assinaturas de telefonia móvel (por 100 habitantes)',
  'Rail lines (total route-km)': 'Linhas ferroviárias (total em km de rota)',
};
// "Control of Corruption - Governance score (0-100)" → "Controle da corrupção – pontuação de governança (0 a 100)".
const GOVERNANCE_NAMES = {
  'Control of Corruption': 'Controle da corrupção',
  'Government Effectiveness': 'Eficácia do governo',
  'Political Stability': 'Estabilidade política',
  'Rule of Law': 'Estado de direito',
  'Regulatory Quality': 'Qualidade regulatória',
  'Voice and Accountability': 'Voz e prestação de contas',
};
export function sourceName({ name }) {
  const text = String(name ?? '');
  if (SOURCE_NAMES[text]) return SOURCE_NAMES[text];
  const score = text.match(/^(.+?) - Governance score \(0-100\)$/);
  if (score && GOVERNANCE_NAMES[score[1]]) return `${GOVERNANCE_NAMES[score[1]]} – pontuação de governança (0 a 100)`;
  return name;
}
export const datasetWcPublisher = 'colaboradores do world-countries';
export const listComputed_counts = 'As posições, a mediana e as contagens acima são calculadas pelo World Survey a partir desses números.';
export const listComputed_shares = 'As posições, a mediana e as proporções acima são calculadas pelo World Survey a partir desses números.';
export const listComputed_density = 'A densidade, as posições e a mediana são calculadas pelo World Survey a partir desses números.';
export const listComputed_borders = 'As contagens, as posições e a mediana são calculadas pelo World Survey a partir das listas de fronteiras.';
export const listComputed_squares = 'As posições, os totais e os lados dos quadrados são calculados pelo World Survey a partir desses números.';
export const listComputed_neighbours = 'As contagens e as notas sobre os vizinhos são calculadas pelo World Survey a partir dessas listas.';
export const listComputed_densities = 'As contagens e as densidades são calculadas pelo World Survey a partir desses números.';
export const listComputed_distances = 'As distâncias entre capitais são distâncias de círculo máximo calculadas pelo World Survey.';
export const cellLargest = 'Maior';
export const cellSmallest = 'Menor';
export const cellMedian = 'Mediana';
export const cellHighest = 'Mais alto';
export const cellLowest = 'Mais baixo';
export const cellMostPeople = 'Mais populoso';
export const cellFewestPeople = 'Menos populoso';
export const cellOver100Million = 'Mais de 100 milhões';
export const cellOver1MillionKm2 = 'Mais de 1 milhão de km²';
export const cellOverTrillion = 'Mais de US$ 1 trilhão';
export const cellOver50000 = 'Mais de US$ 50.000';
export const cellDensest = 'Mais denso';
export const cellThinnest = 'Menos denso';
export const cellOver1000PerKm2 = 'Mais de 1.000 por km²';
export const cell80Years = '80 anos ou mais';
export const cellMost = 'Máximo';
export const cellNoNeighbour = 'Sem vizinho terrestre';
export const cellExactlyOne = 'Exatamente um';
export const cellSecond = 'Segundo';
export const cellAllTogether = ({ n }) => `Os ${n} juntos`;
export const cellIslandCountries = 'Países insulares';
export const cellLandlocked = 'Sem litoral';
export const cellCapitals = 'Capitais';
export const cellNorthernmost = 'Mais ao norte';
export const cellSouthernmost = 'Mais ao sul';
export const cellSouthOfEquator = 'Ao sul do equador';
export const unitYears = 'anos';
export const unitPerKm2 = 'por km²';
export const unitFlags = 'bandeiras';
export const colCapital = 'Capital';
export const colSubregion = 'Sub-região';
export const colLandNeighbours = 'Vizinhos terrestres';
export const colNeighbours = 'Vizinhos';
export const colYears = 'Anos';
export const colPeoplePerKm2 = 'Habitantes por km²';
export const colPerKm2 = 'Por km²';
export const colSquare = 'Quadrado';
export const colSquareSub = 'lado, mesma área';
export const colCoordinates = 'Coordenadas';
export const colCoordinatesSub = 'ordena de norte a sul';
export const colPopulationYear = 'ano da população';
export const colGdpSub = 'US$ milhões, Banco Mundial';
export const colGdpPerCapitaSub = 'US$, Banco Mundial';
export const ctaFindCountry = 'Encontre o país';
export const ctaFindOnGlobe = 'Encontre o país no globo';
export const ctaLearnCountries = 'Aprenda os países';
export const ctaHigherLower = 'Jogue Maior ou menor';
export const ctaHigherLower_population = 'Jogue Maior ou menor: população';
export const ctaHigherLower_area = 'Jogue Maior ou menor: área';
export const ctaHigherLower_economy = 'Jogue Maior ou menor: economia';
export const ctaHigherLower_density = 'Jogue Maior ou menor: densidade';
export const ctaHigherLower_lifeExpectancy = 'Jogue Maior ou menor: expectativa de vida';
export const ctaHigherLower_neighbours = 'Jogue Maior ou menor: vizinhos';
export const ctaHigherLowerNeighboursShort = 'Maior ou menor: vizinhos';
export const ctaList_density = 'Lista de densidade demográfica';
export const ctaList_smallest = 'Os 30 menores países';
export const ctaList_gdpPerCapita = 'Lista de PIB per capita';
export const ctaList_gdp = 'Lista de PIB';
export const ctaList_lifeExpectancy = 'Lista de expectativa de vida';
export const ctaList_population = 'Lista de população';
export const ctaList_area = 'Lista de área';
export const ctaList_allArea = 'Todos os países por área';
export const ctaList_island = 'Países insulares';
export const ctaList_landlocked = 'Países sem litoral';
export const ctaOceaniaQuiz = 'Quiz do mapa da Oceania';
export const ctaCapitalPin = 'Jogue Marque a capital: espete um alfinete em cada capital';
export const ctaFlagQuiz = 'Jogue o quiz de bandeiras';
export const ctaLookalikes = 'Bandeiras gêmeas';
export const ctaFlagGames = 'Todos os jogos de bandeiras';

// O que o script das páginas de lista (assets/reference.js) imprime ao pôr ordenação e filtros numa tabela.
export const toolsAll = 'Todas';
export const toolsRegion = 'Filtrar por região';
export const toolsName = 'Filtrar por nome';
export const toolsCountry = 'Filtrar por país';
export const toolsCapital = 'Filtrar por país ou capital';
export const toolsShown = ({ shown, total }) => `${shown} de ${total} exibidos`;

// ---------- Listas: as doze escritas à mão, um conjunto de entradas para cada ----------

// Quantos países de uma lista ficam em cada região: "16 na África, 14 na Europa e 2 nas Américas".
const inRegions = (byRegion) => e(byRegion.map(({ place, n }) => `${n} ${inR(place)}`));
// O mesmo sem a preposição ("África 16, Europa 14"), para descrições e células.
const regionCounts = (byRegion) => byRegion.map(({ place, n }) => `${place.regionName} ${n}`).join(', ');
// "em primeiro … em último": a linha de uma lista em /lists/.
const firstLast = (top, topFig, bottom, bottomFig) => `${O(top)} em primeiro, com ${topFig}; ${o(bottom)} em último, com ${bottomFig}.`;

// population
export const listName_population = 'Países por população';
export const listTitle_population = ({ total }) => `Países por população: ranking dos ${total} · World Survey`;
export const listDesc_population = ({ total, years, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [
  `Os ${total} países classificados por população (Banco Mundial, ${years}). ${O(top)} ${v(top, 'lidera', 'lideram')} com ${figPeople(topValue)}, ${o(second)} ${v(second, 'tem', 'têm')} ${figPeople(secondValue)}; a mediana é de ${figPeople(median)}.`,
  `Os ${total} países classificados por população (Banco Mundial, ${years}). ${O(top)} ${v(top, 'lidera', 'lideram')} com ${figPeople(topValue)}; a mediana é de ${figPeople(median)}.`,
]);
export const listDeck_population = 'Todos os países por número de habitantes, do maior para o menor, com o ano de cada dado';
export const listP1_population = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${Oa(top)} ${v(top, 'tem', 'têm')} a maior população entre os ${n} países com dados do Banco Mundial: ${hab(topValue)} em ${topYear}, ${figPeople(topValue - secondValue)} a mais que ${oa(second)} (${figPeople(secondValue)}, ${secondYear}).`;
export const listP2_population = ({ years, over100, under1, median, bottom, bottomValue, bottomYear }) => `Nos mesmos dados do Banco Mundial ${yearsOf(years)}, ${nPaises(over100)} ${one(over100) ? 'tem' : 'têm'} mais de 100 milhões de habitantes e ${under1} ${one(under1) ? 'tem' : 'têm'} menos de 1 milhão. A mediana é de ${figPeople(median)}: metade dos países tem mais, metade tem menos. ${Oa(bottom)} ${v(bottom, 'tem', 'têm')} a menor população da lista, ${int(bottomValue)} (${bottomYear}).`;
export const listP3_population = ({ missing }) => `${namesA(missing, true)} ${vAll(missing, 'aparece', 'aparecem')} por último, sem posição: o Banco Mundial não publica dado de população para ${one(missing.length) ? 'esse país' : 'esses países'}.`;
export const listOrder_population = 'da maior população para a menor';
export const listCaption_population = ({ licence }) => `${rankCaption} População: Banco Mundial, valor mais recente de cada país (o ano aparece ao lado de cada número), ${licence}.`;
export const listDataset_population = ({ n, years }) => `População de ${n} países, valor mais recente do Banco Mundial para cada país (${years}), da maior para a menor.`;
export const listBlurb_population = ({ top, bottom, topValue, bottomValue, topYear }) => firstLast(top, `${figPeople(topValue)} (${topYear})`, bottom, int(bottomValue));

// area
export const listName_area = 'Países por área';
export const listTitle_area = () => 'Países por área: do maior ao menor · World Survey';
export const listDesc_area = ({ n, top, second, topValue, secondValue, median, tier }) => tierOf(tier, [
  `Os ${n} países classificados por área total. ${O(top)} ${v(top, 'é', 'são')} o maior, com ${figArea(topValue)}; ${o(second)} ${v(second, 'vem', 'vêm')} em segundo, com ${figArea(secondValue)}; a mediana é de ${figArea(median)}.`,
  `Os ${n} países classificados por área total. ${O(top)} ${v(top, 'é', 'são')} o maior, com ${figArea(topValue)}; a mediana é de ${figArea(median)}.`,
]);
export const listDeck_area = 'Todos os países por área total em quilômetros quadrados, do maior para o menor';
export const listP1_area = ({ top, second, topValue, secondValue, ratio, source }) => `${Oa(top)} ${v(top, 'é', 'são')} o maior país em área, com ${figArea(topValue)}, ${ratio >= 1.995 ? `${figTimes(ratio)} o tamanho ${de(second, second.a)}` : `${figMore(ratio)} maior que ${oa(second)}`} (${figArea(secondValue)}). As áreas são as totais, como constam em ${source}, que não indica o ano delas.`;
export const listP2_area = ({ n, big, share, median, bottom, bottomValue }) => `${cap(nPaises(big))} ${one(big) ? 'tem' : 'têm'} mais de 1 milhão de km²${one(big) ? '' : ' cada'}, e juntos somam ${Math.round(share)}% da área total dos ${n}. O país mediano tem ${figArea(median)}; o menor, ${oa(bottom)}, tem ${figArea(bottomValue)}.`;
export const listOrder_area = 'da maior área para a menor';
export const listCaption_area = ({ sourceName, licence }) => `${rankCaption} Área: área total de ${sourceName}, ${licence}; a fonte não indica o ano.`;
export const listDataset_area = ({ n }) => `Área total em quilômetros quadrados de ${n} países, da maior para a menor, do conjunto de dados world-countries.`;
export const listVariable_area = 'Área total (km²)';
export const listBlurb_area = ({ top, bottom, topValue, bottomValue }) => firstLast(top, figArea(topValue), bottom, figArea(bottomValue));
export const listWcWhat_area = 'Área';
export const listWcWhat_neighbours = 'Fronteiras terrestres';
export const listWcWhat_smallest = 'Área, condição de país sem litoral e fronteiras terrestres';
export const listWcWhat_landlocked = 'Condição de país sem litoral, fronteiras terrestres e área';
export const listWcWhat_island = 'Fronteiras terrestres, sub-região e área';
export const listWcWhat_capitals = 'Nomes das capitais';
export const listWcWhat_flags = 'Nomes dos países e regiões';
export const listWcWhat_index = 'Área, fronteiras terrestres, condição de país sem litoral, capitais, nomes e regiões';

// gdp
export const listName_gdp = 'Países por PIB';
export const listTitle_gdp = ({ n }) => `Países por PIB: ranking de ${n} economias · World Survey`;
export const listDesc_gdp = ({ n, top, second, topValue, secondValue, topYear, tier }) => tierOf(tier, [
  `${n} países classificados pelo PIB em US$ correntes (Banco Mundial). ${O(top)} ${v(top, 'lidera', 'lideram')} com ${figUsd(topValue)} (${topYear}); depois ${v(second, 'vem', 'vêm')} ${o(second)}, com ${figUsd(secondValue)}.`,
  `${n} países classificados pelo PIB em US$ correntes (Banco Mundial). ${O(top)} ${v(top, 'lidera', 'lideram')} com ${figUsd(topValue)} (${topYear}).`,
]);
export const listDeck_gdp = 'Todas as economias pelo produto interno bruto em dólares correntes, da maior para a menor';
export const listP1_gdp = ({ n, top, second, topValue, secondValue, topYear, secondYear, ratio }) => `${Oa(top)} ${v(top, 'tem', 'têm')} a maior economia entre as ${n} classificadas aqui: um PIB de ${figUsd(topValue)} em ${topYear} (Banco Mundial, US$ correntes), ${ratio >= 1.995 ? `${figTimes(ratio)} o ${de(second, second.a)}` : `${figMore(ratio)} maior que o ${de(second, second.a)}`} (${figUsd(secondValue)}, ${secondYear}).`;
export const listP2_gdp = ({ trillion, median, bottom, bottomValue, bottomYear, years }) => `${cap(nPaises(trillion))} ${one(trillion) ? 'tem' : 'têm'} PIB acima de US$ 1 trilhão, e a mediana é de ${figUsd(median)}. A menor economia da lista é a ${de(bottom, bottom.a)}, com ${figUsd(bottomValue)} (${bottomYear}). ${/–/.test(String(years)) ? `Cada dado é o mais recente publicado pelo Banco Mundial, por isso os anos vão ${yearsOf(years)}.` : `Cada dado é o mais recente publicado pelo Banco Mundial, e todos são de ${years}.`}`;
export const listOrder_gdp = 'da maior economia para a menor';
export const listCaption_gdp = ({ licence, minYear }) => `${rankCaption} PIB: Banco Mundial, US$ correntes, em milhões, valor mais recente de cada país (o ano aparece ao lado de cada número), ${licence}. Dados anteriores a ${minYear} aparecem, mas sem posição.`;
export const listDataset_gdp = ({ n, years }) => `Produto interno bruto de ${n} países em dólares correntes, valor mais recente do Banco Mundial para cada país (${years}), do maior para o menor.`;
export const listBlurb_gdp = ({ top, bottom, topValue, bottomValue, topYear }) => firstLast(top, `${figUsd(topValue)} (${topYear})`, bottom, figUsd(bottomValue));

// gdpPerCapita
export const listName_gdpPerCapita = 'Países por PIB per capita';
export const listTitle_gdpPerCapita = () => 'Países por PIB per capita: ranking · World Survey';
export const listDesc_gdpPerCapita = ({ n, top, topValue, topYear, median, tier }) => tierOf(tier, [`${n} países classificados pelo PIB per capita em US$ correntes (Banco Mundial). ${O(top)} ${v(top, 'tem', 'têm')} o mais alto, ${figUsd(topValue)} (${topYear}); a mediana é de ${figUsd(median)}.`]);
export const listDeck_gdpPerCapita = 'Produto interno bruto por pessoa em dólares correntes, do maior para o menor';
export const listP1_gdpPerCapita = ({ n, top, second, topValue, secondValue, topYear, secondYear }) => `${Oa(top)} ${v(top, 'tem', 'têm')} o maior PIB per capita entre os ${n} países classificados aqui, ${figUsd(topValue)} em ${topYear} (Banco Mundial, US$ correntes); em seguida ${v(second, 'vem', 'vêm')} ${oa(second)}, com ${figUsd(secondValue)} (${secondYear}).`;
export const listP2_gdpPerCapita = ({ rich, poor, median, bottom, topValue, bottomValue, bottomYear, years }) => `${cap(nPaises(rich))} ${one(rich) ? 'está' : 'estão'} acima de US$ 50.000 por pessoa e ${poor} ${one(poor) ? 'está' : 'estão'} abaixo de US$ 1.000; a mediana é de ${figUsd(median)}. Na outra ponta da lista ${v(bottom, 'está', 'estão')} ${oa(bottom)}, com ${figUsd(bottomValue)} (${bottomYear}): o maior valor da lista equivale a ${figTimes(topValue / bottomValue)} esse. ${/–/.test(String(years)) ? `Os anos vão ${yearsOf(years)}: cada dado é o mais recente publicado pelo Banco Mundial para o país.` : `Todos os dados são de ${years}, o ano mais recente publicado pelo Banco Mundial.`}`;
export const listOrder_gdpPerCapita = 'do maior PIB per capita para o menor';
export const listCaption_gdpPerCapita = ({ licence, minYear }) => `${rankCaption} PIB per capita: Banco Mundial, US$ correntes, valor mais recente de cada país (o ano aparece ao lado de cada número), ${licence}. As posições usam os valores sem arredondamento, por isso dois países podem mostrar o mesmo número arredondado. Dados anteriores a ${minYear} aparecem, mas sem posição.`;
export const listDataset_gdpPerCapita = ({ n, years }) => `Produto interno bruto por pessoa de ${n} países em dólares correntes, valor mais recente do Banco Mundial para cada país (${years}), do maior para o menor.`;
export const listBlurb_gdpPerCapita = ({ top, bottom, topValue, bottomValue, topYear }) => firstLast(top, `${figUsd(topValue)} (${topYear})`, bottom, figUsd(bottomValue));

// density
const dens = (d) => (d >= 100 ? int(d) : fixed(d, 1));
export const listName_density = 'Países por densidade demográfica';
export const listTitle_density = () => 'Países por densidade demográfica · World Survey';
export const listDesc_density = ({ n, top, bottom, topValue, bottomValue, topYear, median, tier }) => tierOf(tier, [
  `${n} países classificados por habitantes por km². ${O(top)} ${v(top, 'é', 'são')} o mais denso, com ${dens(topValue)} (população de ${topYear}); ${o(bottom)} ${v(bottom, 'fica', 'ficam')} em último, com ${dens(bottomValue)}. Mediana: ${dens(median)}.`,
  `${n} países classificados por habitantes por km². ${O(top)} ${v(top, 'é', 'são')} o mais denso, com ${dens(topValue)} (população de ${topYear}). Mediana: ${dens(median)}.`,
]);
export const listDeck_density = 'Habitantes por quilômetro quadrado: população do Banco Mundial dividida pela área total, do mais denso para o menos denso';
export const listP1_density = ({ top, second, topValue, secondValue, topYear, source }) => `${Oa(top)} ${v(top, 'é', 'são')} o país mais densamente povoado, com ${dens(topValue)} habitantes por km² (população de ${topYear}, Banco Mundial; área, ${source}). Em seguida ${v(second, 'vem', 'vêm')} ${oa(second)}, com ${dens(secondValue)}.`;
export const listP2_density = ({ years, dense, thin, median, bottom, bottomValue }) => `Com os mesmos dados de população ${yearsOf(years)}, ${nPaises(dense)} ${one(dense) ? 'tem' : 'têm'} mais de 1.000 habitantes por km² e ${thin} ${one(thin) ? 'tem' : 'têm'} menos de 10. A mediana é de ${dens(median)} habitantes por km². ${Oa(bottom)} ${v(bottom, 'é', 'são')} o país menos densamente povoado, com ${dens(bottomValue)}.`;
export const listP3_density = ({ missing }) => `${namesA(missing, true)} não ${vAll(missing, 'tem', 'têm')} dado de população do Banco Mundial, e por isso não há densidade para ${one(missing.length) ? 'esse país' : 'esses países'}.`;
export const listOrder_density = 'do mais denso para o menos denso';
export const listCaption_density = ({ sourceName, licence, wcLicence }) => `${rankCaption} A densidade é a população do Banco Mundial (o ano aparece ao lado de cada número, ${licence}) dividida pela área total de ${sourceName} (${wcLicence}). As posições usam os valores sem arredondamento.`;
export const listDataset_density = ({ n, years }) => `Densidade demográfica de ${n} países em habitantes por quilômetro quadrado: população do Banco Mundial (${years}) dividida pela área total do world-countries.`;
export const listVariable_density = 'Densidade demográfica (habitantes por km²)';
export const listBlurb_density = ({ top, bottom, topValue, bottomValue }) => firstLast(top, `${dens(topValue)} habitantes por km²`, bottom, dens(bottomValue));

// lifeExpectancy
export const listName_lifeExpectancy = 'Países por expectativa de vida';
export const listTitle_lifeExpectancy = () => 'Países por expectativa de vida: ranking · World Survey';
export const listDesc_lifeExpectancy = ({ n, years, top, bottom, topValue, bottomValue, median, tier }) => tierOf(tier, [
  `${n} países classificados pela expectativa de vida ao nascer (Banco Mundial, ${years}). ${O(top)} ${v(top, 'tem', 'têm')} a mais alta, ${fixed(topValue, 1)} anos; ${o(bottom)}, a mais baixa, ${fixed(bottomValue, 1)}; mediana: ${fixed(median, 1)}.`,
  `${n} países classificados pela expectativa de vida ao nascer (Banco Mundial, ${years}). ${O(top)} ${v(top, 'tem', 'têm')} a mais alta, ${fixed(topValue, 1)} anos; mediana: ${fixed(median, 1)}.`,
]);
export const listDeck_lifeExpectancy = 'Expectativa de vida ao nascer em anos, da maior para a menor';
export const listP1_lifeExpectancy = ({ tops, bottoms, topValue, bottomValue, topYear, bottomYear }) => `A expectativa de vida ao nascer é mais alta ${e(tops.map((c) => em(c, c.a)))}, com ${fixed(topValue, 1)} anos em ${topYear} (Banco Mundial), e mais baixa ${e(bottoms.map((c) => em(c, c.a)))}, com ${fixed(bottomValue, 1)} anos (${bottomYear}): uma diferença de ${fixed(topValue - bottomValue, 1)} anos.`;
export const listP2_lifeExpectancy = ({ n, years, eighty, sixty, median }) => `Nos mesmos dados ${yearsOf(years)}, ${eighty} dos ${n} países com dados chegam a 80 anos ou mais e ${sixty} ${one(sixty) ? 'fica' : 'ficam'} abaixo de 60. A mediana é de ${fixed(median, 1)} anos. Os números do Banco Mundial estão arredondados aqui para uma casa decimal, de modo que países com o mesmo valor dividem a posição.`;
export const listP3_lifeExpectancy = ({ missing }) => `${namesA(missing, true)} ${vAll(missing, 'aparece', 'aparecem')} por último: o Banco Mundial não publica dado de expectativa de vida para ${one(missing.length) ? 'esse país' : 'esses países'}.`;
export const listOrder_lifeExpectancy = 'da maior expectativa de vida para a menor';
export const listCaption_lifeExpectancy = ({ licence }) => `${rankCaption} Expectativa de vida ao nascer: Banco Mundial, valor mais recente de cada país (o ano aparece ao lado de cada número), ${licence}.`;
export const listDataset_lifeExpectancy = ({ n, years }) => `Expectativa de vida ao nascer em anos de ${n} países, valor mais recente do Banco Mundial para cada país (${years}), da maior para a menor.`;
export const listBlurb_lifeExpectancy = ({ top, bottom, topValue, bottomValue, topYear }) => firstLast(top, `${fixed(topValue, 1)} anos (${topYear})`, bottom, fixed(bottomValue, 1));

// neighbours
// figCount(value): uma mediana de contagens, inteira quando é inteira.
export const figCount = (v1) => (Number.isInteger(v1) ? `${v1}` : fixed(v1, 1));
export const listName_neighbours = 'Países por número de vizinhos';
export const listTitle_neighbours = () => 'Países por número de vizinhos · World Survey';
export const listDesc_neighbours = ({ n, tops, topValue, none, tier }) => tierOf(tier, ['. Cada vizinho leva a uma comparação lado a lado.', '. Cada vizinho leva a uma comparação.', '.'].map((t) => `Os ${n} países pelo número de vizinhos terrestres. ${e(tops.map((c, i) => (i ? o(c) : O(c))))} ${vAll(tops, 'faz', 'fazem')} fronteira com ${topValue} países${one(tops.length) ? '' : ' cada'}; ${none} não têm nenhum${t}`));
export const listDeck_neighbours = ({ n }) => `Com quantos dos outros ${n - 1} países cada um faz fronteira por terra, do maior número para o menor`;
export const listP1_neighbours = ({ tops, nexts, topValue, nextValue }) => `${namesA(tops, true)} ${vAll(tops, 'faz', 'fazem')} fronteira terrestre com ${topValue} outros países${one(tops.length) ? '' : ' cada'}, mais que qualquer outro; ${namesA(nexts)} ${vAll(nexts, 'vem', 'vêm')} em seguida, com ${nextValue}.`;
export const listP2_neighbours = ({ n, none, one: single, median }) => `${none} dos ${n} países não têm nenhum vizinho terrestre e ${single} ${one(single) ? 'tem' : 'têm'} exatamente um. A mediana é ${figCount(median)}.`;
export const listP3_neighbours = ({ n, others, source }) => `As contagens são de fronteiras terrestres com os outros ${n - 1} países, como constam em ${source}, que não indica o ano delas.${others.length ? ` As áreas vizinhas fora dos ${n} (${e(others)}) não são contadas.` : ''}`;
export const listOrder_neighbours = 'do maior número de vizinhos terrestres para o menor';
export const listCaption_neighbours = ({ sourceName, licence }) => `${rankCaption} Fronteiras terrestres: ${sourceName}, ${licence}. O nome de cada vizinho abre a comparação entre os dois países.`;
export const listDataset_neighbours = ({ n }) => `Número de vizinhos terrestres de cada um de ${n} países, contados entre os mesmos ${n} a partir das listas de fronteiras do conjunto de dados world-countries.`;
export const listVariable_neighbours = 'Número de vizinhos terrestres';
export const listBlurb_neighbours = ({ tops, topValue, none }) => `${e(tops.map((c, i) => (i ? o(c) : O(c))))} em primeiro, com ${topValue}${one(tops.length) ? '' : ' cada'}; ${none} países não têm vizinho terrestre.`;

// smallest
export const listName_smallest = 'Os menores países do mundo';
export const listTitle_smallest = ({ n }) => `Os ${n} menores países do mundo · World Survey`;
export const listDesc_smallest = ({ n, top, second, third, topValue, secondValue, thirdValue, tier }) => tierOf(tier, [`Os ${n} menores países em área: ${top.name} (${figArea(topValue)}), ${second.name} (${figArea(secondValue)}), ${third.name} (${figArea(thirdValue)}) e mais ${n - 3}, com a população.`]);
export const listHead_smallest = ({ n, total }) => `Lista · os ${n} menores de ${total}`;
export const listDeck_smallest = ({ n }) => `Os ${n} países com a menor área total, do menor para o maior`;
export const listP1_smallest = ({ total, top, second, topValue, secondValue, source }) => `${Oa(top)} ${v(top, 'é', 'são')} o menor dos ${total} países, com ${figArea(topValue)}; ${oa(second)}, em segundo, ${v(second, 'tem', 'têm')} ${figTimes(secondValue / topValue)} esse tamanho, com ${figArea(secondValue)}. As áreas são as totais, como constam em ${source}, que não indica o ano delas.`;
export const listP2_smallest = ({ n, sum, bigger, biggerValue, biggerFromBottom, islands, landlocked, byRegion }) => `Juntos, os ${n} menores ocupam ${figArea(sum)}${bigger ? `, menos que ${oa(bigger)} por si só (${figArea(biggerValue)}), que ${v(bigger, 'é', 'são')} o ${nth(biggerFromBottom, 'menor')} em área` : ''}. ${islands} dos ${n} são países insulares sem fronteiras terrestres e ${landlocked} ${one(landlocked) ? 'não tem' : 'não têm'} saída para o mar. Por região, são ${inRegions(byRegion)}.`;
export const listP3_smallest = ({ last, lastValue }) => `O maior desta lista, ${oa(last)}, tem ${figArea(lastValue)}. A coluna Quadrado dá o lado de um quadrado com a mesma área, para facilitar a visualização dos tamanhos.`;
export const listSection_smallest = ({ n }) => `Os ${n} menores`;
export const listOrder_smallest = 'da menor área para a maior';
export const listCaption_smallest = ({ sourceName, licence, wbLicence }) => `A posição 1 é a do menor. Área: ${sourceName}, ${licence}; a fonte não indica o ano. População: Banco Mundial, valor mais recente (o ano aparece ao lado de cada número), ${wbLicence}. Quadrado: o lado de um quadrado com a mesma área.`;
export const listDatasetName_smallest = ({ n }) => `Os ${n} menores países em área`;
export const listDataset_smallest = ({ n }) => `Os ${n} países com a menor área total em quilômetros quadrados, do conjunto de dados world-countries, com a população do Banco Mundial.`;
export const listBlurb_smallest = ({ top, second, topValue, secondValue }) => `${O(top)}, com ${figArea(topValue)}; depois ${o(second)}, com ${figArea(secondValue)}.`;

// landlocked
export const listName_landlocked = 'Países sem litoral';
export const listTitle_landlocked = ({ n }) => `Países sem litoral: lista completa dos ${n} · World Survey`;
export const listDesc_landlocked = ({ n, largest, largestValue, double, tier }) => tierOf(tier, [
  `Os ${n} países sem litoral, com vizinhos, área e população. Maior: ${largest.name} (${figArea(largestValue)}). ${e(double.map((c, i) => (i ? o(c) : O(c))))} ${one(double.length) ? `${v(double[0], 'é', 'são')} um país` : 'são países'} duplamente sem litoral.`,
  `Os ${n} países sem litoral, com vizinhos, área e população. O maior ${v(largest, 'é', 'são')} ${o(largest)}, com ${figArea(largestValue)}.`,
]);
export const listDeck_landlocked = 'Todos os países sem litoral, com os vizinhos que os cercam';
export const listP1_landlocked = ({ n, total, byRegion, absent }) => `${n} dos ${total} países não têm saída para o mar: ${inRegions(byRegion)}${absent.length ? `, e nenhum ${e(absent.map(inR))}` : ''}.`;
export const listP2_landlocked = ({ largest, smallest, populous, largestValue, smallestValue, populousValue, populousYear }) => `O maior ${v(largest, 'é', 'são')} ${oa(largest)} (${figArea(largestValue)}) e o menor ${v(smallest, 'é', 'são')} ${oa(smallest)} (${figArea(smallestValue)}); ${oa(populous)} ${v(populous, 'tem', 'têm')} a maior população, ${hab(populousValue)} em ${populousYear} (Banco Mundial).`;
export const listP3_landlocked = ({ double, enclaved }) => `${namesA(double, true)} ${vAll(double, 'faz', 'fazem')} fronteira apenas com outros países sem litoral, de modo que chegar ao mar a partir ${one(double.length) ? 'desse país' : 'de qualquer um deles'} exige cruzar pelo menos duas fronteiras.${enclaved.length ? ` ${namesA(enclaved, true)} ${vAll(enclaved, 'fica', 'ficam')} inteiramente dentro de um único país${one(enclaved.length) ? '' : ' cada'}.` : ''}`;
export const listP4_landlocked = ({ source }) => `A condição de país sem litoral, as áreas e as fronteiras são as que constam em ${source}, que não indica o ano delas.`;
export const listSection_landlocked = ({ n }) => `Os ${n} países sem litoral`;
export const listCaption_landlocked = ({ sourceName, licence, wbLicence }) => `Condição de país sem litoral, fronteiras terrestres e área: ${sourceName}, ${licence}; a fonte não indica o ano. População: Banco Mundial, valor mais recente (o ano aparece ao lado de cada número), ${wbLicence}. O nome de cada vizinho abre a comparação entre os dois países.`;
export const listBlurb_landlocked = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; ${o(largest)} ${v(largest, 'é', 'são')} o maior.`;

// island
export const listName_island = 'Países insulares';
export const listTitle_island = ({ n }) => `Países insulares: lista dos ${n} · World Survey`;
export const listDesc_island = ({ n, largest, populous, largestValue, populousValue, tier }) => tierOf(tier, [
  `Os ${n} países insulares sem fronteiras terrestres, com área e população. ${O(largest)} ${v(largest, 'é', 'são')} o maior (${figArea(largestValue)}); ${o(populous)} ${v(populous, 'tem', 'têm')} a maior população (${figPeople(populousValue)}).`,
  `Os ${n} países insulares sem fronteiras terrestres, com área e população. ${O(largest)} ${v(largest, 'é', 'são')} o maior (${figArea(largestValue)}).`,
]);
export const listDeck_island = 'Todos os países insulares que não fazem fronteira terrestre com nenhum outro';
export const listP1_island = ({ n, total, byRegion }) => `${n} dos ${total} países são insulares e não têm fronteiras terrestres: ${inRegions(byRegion)}.`;
export const listP2_island = ({ largest, smallest, populous, fewest, largestValue, smallestValue, populousValue, populousYear, fewestValue }) => `O maior em área ${v(largest, 'é', 'são')} ${oa(largest)} (${figArea(largestValue)}) e o menor ${v(smallest, 'é', 'são')} ${oa(smallest)} (${figArea(smallestValue)}). ${Oa(populous)} ${v(populous, 'tem', 'têm')} a maior população, ${hab(populousValue)} em ${populousYear} (Banco Mundial), e ${oa(fewest)}, a menor, ${int(fewestValue)}.`;
export const listP3_island = ({ examples, noBorder, source }) => `Um país com qualquer fronteira terrestre fica de fora, seja qual for sua geografia${examples.length ? `: ${namesA(examples)} ${vAll(examples, 'tem', 'têm')} uma${one(examples.length) ? '' : ' cada'}` : ''}.${noBorder.length ? ` ${namesA(noBorder, true)} também não ${vAll(noBorder, 'tem', 'têm')} fronteira terrestre, mas os dados não ${one(noBorder.length) ? 'classificam esse país como insular' : 'classificam esses países como insulares'}.` : ''} As fronteiras e as áreas são as que constam em ${source}, que não indica o ano delas.`;
export const listSection_island = ({ n }) => `Os ${n} países insulares`;
export const listCaption_island = ({ source, sourceName, licence, wbLicence }) => `Países insulares aqui são os que não têm fronteira terrestre, a partir dos contornos do Natural Earth e das listas de fronteiras de ${source}. Área: ${sourceName}, ${licence}; a fonte não indica o ano. População: Banco Mundial, valor mais recente (o ano aparece ao lado de cada número), ${wbLicence}.`;
export const listSrcOutlines = ({ link, licence }) => `Contornos usados para distinguir ilhas de continente: ${link} 1:50m <span>(${licence})</span>.`;
export const listBlurb_island = ({ byRegion, largest }) => `${cap(inRegions(byRegion))}; ${o(largest)} ${v(largest, 'é', 'são')} o maior.`;

// capitals
// Uma capital com seu país; a que tem o nome do país aparece uma vez só.
const capOf = (c) => (c.capitalSame ? oa(c) : `${nomCapital(c.capitalHtml)} (${c.a})`);
export const listName_capitals = 'Capitais do mundo';
export const listTitle_capitals = ({ n }) => `Capitais do mundo: lista das ${n} · World Survey`;
export const listDesc_capitals = ({ n, north, south, northLat, southLat, tier }) => tierOf(tier, [`A capital de cada um dos ${n} países, com coordenadas. Mais ao norte: ${north.capital} (${figLat(northLat)}); mais ao sul: ${south.capital} (${figLat(southLat)}). Ordene por nome ou por latitude.`]);
export const listHead_capitals = ({ n }) => `Lista · ${n} capitais`;
export const listDeck_capitals = 'Todos os países com sua capital e a posição dela, em latitude e longitude';
export const listP1_capitals = ({ n, north, south, northLat, southLat, southern }) => `A capital mais ao norte entre as ${n} é ${capOf(north)}, a ${figLat(northLat)}, e a mais ao sul é ${capOf(south)}, a ${figLat(southLat)}. ${southern} capitais ficam ao sul do equador.`;
export const listP2_capitals = ({ closeA, closeB, closeKm, lonely, lonelyNear, lonelyKm }) => `As duas capitais mais próximas são ${capOf(closeA)} e ${capOf(closeB)}, a ${figKm1(closeKm)} uma da outra em linha reta. A mais isolada é ${capOf(lonely)}: a outra capital mais próxima, ${nomCapital(lonelyNear.capitalHtml)}, fica a ${figKm1(lonelyKm)}.`;
export const listP3_capitals = ({ source, wikidata }) => `Cada país aparece com uma capital, a que consta em ${source}; as coordenadas são do Natural Earth${wikidata.length ? ` (do Wikidata no caso de ${e(wikidata)})` : ''}, e as distâncias são de círculo máximo, calculadas a partir delas.`;
export const listSection_capitals = ({ n }) => `As ${n} capitais`;
export const listOrder_capitals = 'por país, A–Z';
export const listCaption_capitals = ({ sourceName, licence, wikidata }) => `Nomes das capitais: ${sourceName}, ${licence}. Coordenadas: Natural Earth 1:10m (lugares povoados), domínio público${wikidata.length ? `; Wikidata (CC0 1.0) para ${e(wikidata)}` : ''}.`;
export const listSrcPositions = ({ link, wikidata }) => `Posição das capitais: ${link} 1:10m, lugares povoados <span>(domínio público)</span>${wikidata.length ? `; Wikidata <span>(CC0 1.0)</span> para ${e(wikidata)}` : ''}.`;
export const listBlurb_capitals = ({ north, south, northLat, southLat }) => `De ${north.capital}, a ${figLat(northLat)}, até ${south.capital}, a ${figLat(southLat)}, com coordenadas.`;

// flags
export const listName_flags = 'Bandeiras do mundo';
export const listTitle_flags = ({ n }) => `Bandeiras do mundo: os ${n} países · World Survey`;
export const listDesc_flags = ({ n, byRegion, tier }) => tierOf(tier, [`As bandeiras dos ${n} países numa só página, agrupadas por região: ${regionCounts(byRegion)}. Cada bandeira leva ao seu país.`]);
export const listHead_flags = ({ n }) => `Lista · ${n} bandeiras`;
export const listHeadRight_flags = ({ regions }) => `${regions} regiões`;
export const listDeck_flags = 'A bandeira de cada país, por região, com link para a página do país';
export const listP1_flags = ({ n, byRegion }) => `As bandeiras dos ${n} países, agrupadas por região: ${inRegions(byRegion)}. Cada bandeira abre a página do seu país, com mapa, capital e os principais números.`;
export const listP2_flags = ({ sourceName }) => `Todas as bandeiras aqui estão desenhadas no mesmo quadro 4:3, a partir de ${sourceName}, de modo que as proporções oficiais não aparecem.`;
export const listSection_flags = ({ place }) => `Bandeiras ${ofR(place)}`;
export const listFig_flags = ({ n }) => `${n} bandeiras`;
export const listBlurb_flags = ({ byRegion }) => `Todas as bandeiras por região: ${regionCounts(byRegion)}.`;

// ---------- /lists/ ----------

export const listsIndexTitle = 'Rankings de países, capitais e bandeiras · World Survey';
export const listsIndexDesc = ({ n, total, tier }) => tierOf(tier, [
  `${n} listas dos ${total} países: população, área, economia, saúde, território, energia, governança, capitais e bandeiras, cada número com ano e fonte.`,
  `${n} listas dos ${total} países: população, área, economia, capitais e bandeiras, cada número com ano e fonte.`,
]);
export const listsIndexH1 = 'Listas de países';
export const listsIndexHead = ({ n }) => `Índice de listas · ${n} folhas`;
export const nCountriesLabel = ({ n }) => `${n} países`;
export const listsIndexDeck = ({ total }) => `Rankings e listas de referência dos ${total} países, feitos com os mesmos números das páginas dos países`;
export const listsIndexMore = 'Os pontos mais altos e a mão de direção vêm do Wikidata, e as pontuações de governança, dos Indicadores Mundiais de Governança do Banco Mundial.';
export const listsIndexLead = ({ n, total, source }) => `Estas ${n} listas classificam ou agrupam os ${total} países deste atlas: os 193 Estados-membros das Nações Unidas mais a Cidade do Vaticano e a Palestina. Os números vêm do Banco Mundial e de ${source}; cada um traz o ano, quando a fonte o indica, e um país sem dado aparece como sem dados, nunca como zero. ${esc(listsIndexMore)}`;
export const listsIndexSecond = ({ href }) => `Cada lista leva de cada país à sua página, e as tabelas podem ser ordenadas e filtradas por região. Para ver dois países lado a lado, consulte as <a href="${href}">comparações entre vizinhos</a>.`;
export const listsIndexSection = 'Todas as listas';
export const listsIndexItemList = 'Listas de países';
export const listsIndexComputed = 'Posições, medianas, densidades e distâncias são calculadas pelo World Survey a partir dessas fontes.';
export const listsIndexSourceWgi = ({ link, licence }) => `Pontuações de governança: ${link}, valor mais recente de cada país ${licence}.`;
export const listsIndexSourceWikidata = ({ link, licence }) => `Pontos mais altos e mão de direção: ${link} ${licence}.`;
export const listsIndexSourceFacts = ({ link, licence, date }) => `Números das listas de População, Economia, Território e energia e Conectividade: ${link}, valor mais recente de cada país ${licence}; os que antes não estavam nas páginas dos países foram obtidos em ${F.date(date)}.`;

// ---------- Listas feitas a partir dos dados: uma página de ranking por dado classificado ----------

// { list, tier }: o título da página; cada `tier` pede um mais curto (60 caracteres). O do meio troca
// "proporção de" por "% de" e mantém o nome do site (a lista de 65 anos ou mais só cabe assim).
export function rankingTitle({ list, tier }) {
  const short = list.replace(' por proporção de ', ' por % de ');
  return tierOf(tier, [`${list} · World Survey`, ...(short !== list ? [`${short} · World Survey`] : []), list]);
}
export const cellWithData = 'Países com dados';
export const rankingTied = ({ k }) => `${int(k)} países`;
// { most, tops, n, fig, when, source }: a abertura. `most` é a entrada factMost_ do dado.
export function rankingLead({ most, tops, n, fig, when, source }) {
  const k = tops.length, tail = `${when ? ` em ${when}` : ''} (${source})`;
  if (k <= 4) return `${namesA(tops, true)} ${vAll(tops, 'tem', 'têm')} ${most} entre os ${n} países com dados: ${fig}${tail}.`;
  return `${int(k)} dos ${n} países com dados têm ${most}: ${fig}${tail}.`;
}
export const rankingFollows = ({ second, fig, when }) => `Em seguida ${v(second, 'vem', 'vêm')} ${oa(second)}, com ${fig}${when ? ` (${when})` : ''}.`;
// { bottoms, fig, when }: os países que dividem o último lugar.
export function rankingBottom({ bottoms, fig, when }) {
  const k = bottoms.length;
  if (k === 1) return `Na outra ponta da lista ${v(bottoms[0], 'está', 'estão')} ${namesA(bottoms)}, com ${fig}${when ? ` (${when})` : ''}.`;
  if (k <= 4) return `Na outra ponta da lista estão ${namesA(bottoms)}, cada um com ${fig}.`;
  return `Na outra ponta da lista estão ${nPaises(k)} com ${fig}.`;
}
export const rankingMedian = ({ fig, split }) => (split ? `A mediana é ${fig}: metade dos países está acima e metade abaixo.` : `A mediana é ${fig}.`);
export const rankingYears = ({ lo, hi, source }) => (lo == null ? '' : lo === hi ? `Todos os dados são de ${lo}.` : `Cada dado é o mais recente publicado pelo ${source} para o país, por isso os anos vão de ${lo} a ${hi}.`);
export const rankingUndated = ({ date }) => `Os dados são os registrados no Wikidata em ${F.date(date)}; a fonte não indica o ano deles.`;
export const rankingRoundedRanks = 'As posições usam os valores sem arredondamento, por isso dois países podem mostrar o mesmo número arredondado em posições diferentes.';
export const rankingStale = ({ items, minYear }) => (items.length <= 8 ? listStale({ items, minYear }) : `${cap(nPaises(items.length))} têm dados anteriores a ${minYear}, mostrados abaixo do ranking, mas sem posição.`);
export const rankingMissing = ({ countries, source }) => (countries.length <= 8 ? `O ${source} não tem dado para ${namesA(countries)}; ${one(countries.length) ? 'o país aparece' : 'esses países aparecem'} por último, sem posição.` : `${cap(nPaises(countries.length))} não têm dado na base do ${source} e aparecem por último, sem posição.`);
export const rankingMissingPeak = ({ k }) => `${cap(nPaises(k))} ${one(k) ? 'aparece' : 'aparecem'} por último, sem posição: o Wikidata não tem ponto mais alto para ${one(k) ? 'esse país' : 'esses países'}, ou traz duas altitudes diferentes.`;
// { deck, lead, order }: ao lado do título da tabela: a ordem ("da maior para a menor"). O construtor corta o
// factDeck_ na última vírgula: `lead` é o que vem antes e `order` o que vem depois ('' num deck sem vírgula).
export const rankingSectionSub = ({ deck, order }) => order || deck;
export const rankingTableCaption = ({ row, source, licence, dated }) => `${rankCaption} ${row}: ${source}${dated ? ', valor mais recente de cada país (o ano aparece ao lado de cada número)' : ', conforme obtido; sem indicação de ano'}, ${licence}.`;
export const rankingPeakSource = ({ name }) => `${name} (declarações P610 e P2044)`;
export const rankingStaleCaption = ({ minYear }) => `Dados anteriores a ${minYear} aparecem, mas sem posição.`;
// { by, n, source, years, top, k, topFig, bottom, bottomFig, medFig, tier }: a descrição; `by` é a entrada
// factBy_ do dado, `k` quantos dividem o maior valor.
export function rankingDesc({ by, n, source, years, top, k, topFig, bottom, bottomFig, medFig, tier }) {
  const head = `${n} países por ${by} (${source}${years ? `, ${years}` : ''}).`;
  const first = k === 1 ? `${O(top)} ${v(top, 'lidera', 'lideram')} com ${topFig}` : `${int(k)} países dividem o maior valor, ${topFig}`;
  return tierOf(tier, [
    `${head} ${first}; ${o(bottom)} ${v(bottom, 'fica', 'ficam')} em último, com ${bottomFig}; a mediana é ${medFig}.`,
    `${head} ${first}; a mediana é ${medFig}.`,
    `${head} ${first}.`,
    `${head} Cada dado traz seu ano e sua fonte.`,
  ]);
}
// { list, deck, lead, order, n, source, years }: a descrição do Dataset, feita do nome da lista, da primeira
// oração do factDeck_ (`lead`) e da ordem (`order`).
export const rankingDatasetDesc = ({ list, deck, lead, order, n, source, years }) => `${cap(list.replace(/^Países por /, ''))} de ${n} países: ${lowerFirst((lead || deck).split(', ')[0])}, ${years ? `valor mais recente do ${source} para cada país (${years})` : `do ${source}`}, ${order || 'do maior para o menor'}.`;
export const rankingBlurb = ({ top, k, topFig, bottom, bottomFig }) => (k === 1 ? firstLast(top, topFig, bottom, bottomFig) : `${int(k)} países dividem o primeiro lugar, com ${topFig}; ${o(bottom)} em último, com ${bottomFig}.`);
export const rankingComputed = 'As posições e a mediana são calculadas pelo World Survey a partir desses números.';
export const rankingSourceWb = ({ link, sourceLink, licence }) => `${link}: ${sourceLink}, valor mais recente de cada país ${licence}.`;
export const rankingGovernanceNote = 'A pontuação vai de 0 a 100 e, quanto maior, melhor a governança. É uma estimativa com margem de erro, de modo que pequenas diferenças entre países significam pouco.';
export const rankingPeakWhat = 'Ponto mais alto e altitude (declarações P610 e P2044)';
export const rankingPeakLead = ({ tops, n, peak, fig }) => (tops.length === 1 ? `${namesA(tops, true)} ${v(tops[0], 'tem', 'têm')} o ponto mais alto entre os ${n} países com dados: ${peakName(peak)}, com ${fig} (Wikidata).` : `${namesA(tops, true)} dividem o ponto mais alto entre os ${n} países com dados: ${peakName(peak)}, com ${fig} (Wikidata).`);
export const rankingPeakBottom = ({ bottom, peak, fig }) => `Na outra ponta da lista ${v(bottom, 'está', 'estão')} ${oa(bottom)}, onde o ponto mais alto, ${peakName(peak)}, chega a ${fig}.`;
export const rankingPeakCounts = ({ over4000, under500 }) => `${cap(nPaises(over4000))} ${one(over4000) ? 'tem' : 'têm'} um ponto acima de 4.000 m e ${under500} não ${one(under500) ? 'tem' : 'têm'} nada acima de 500 m.`;
export const datasetWikidataPublisher = 'colaboradores do Wikidata';
export const datasetPeakTitle = 'Wikidata: ponto mais alto (P610) e altitude acima do nível do mar (P2044)';

// ---------- A lista dos países que dirigem pela esquerda ----------

export const leftTitle = ({ n }) => `Países que dirigem pela esquerda: os ${n} · World Survey`;
export const leftDesc = ({ n, total, byRegion, top, tier }) => tierOf(tier, [
  `Os ${n} dos ${total} países em que o trânsito segue pela esquerda, por região: ${regionCounts(byRegion)}. O mais populoso ${v(top, 'é', 'são')} ${o(top)}.`,
  `Os ${n} dos ${total} países em que o trânsito segue pela esquerda: ${regionCounts(byRegion)}.`,
  `Os ${n} dos ${total} países em que o trânsito segue pela esquerda, com capital, população e região.`,
]);
export const leftDeck = 'Todos os países em que o trânsito segue pelo lado esquerdo da via';
export const leftCellLeft = 'Dirigem pela esquerda';
export const leftCellRight = 'Dirigem pela direita';
export const cellRegions = 'Regiões';
export const leftLead = ({ n, total, byRegion }) => `${n} dos ${total} países dirigem pela esquerda: ${inRegions(byRegion)}. Os outros ${total - n} dirigem pela direita.`;
export const leftSecond = ({ top, population, year, largest, area }) => `O mais populoso deles ${v(top, 'é', 'são')} ${oa(top)}, com ${hab(population)} em ${year} (Banco Mundial); o maior em área ${v(largest, 'é', 'são')} ${oa(largest)}, com ${figArea(area)}.`;
export const leftThird = ({ islands, n }) => `${islands} dos ${n} são países insulares sem fronteiras terrestres.`;
export const leftSource = ({ date }) => `A mão de direção é a registrada no Wikidata em ${F.date(date)}; a fonte não indica o ano.`;
export const leftSection = ({ n }) => `Os ${n} países que dirigem pela esquerda`;
export const leftCaption = ({ wc, wb }) => `Mão de direção: Wikidata (declaração P1622), CC0 1.0, conforme obtido; sem indicação de ano. Capital e área: ${wc}. População: Banco Mundial, valor mais recente (o ano aparece ao lado de cada número), ${wb}.`;
export const leftWhat = 'Mão de direção (declaração P1622)';
export const leftWcWhat = 'Capitais e área';
export const leftBlurb = ({ byRegion, total, n }) => `${cap(inRegions(byRegion))}; os outros ${total - n} países dirigem pela direita.`;
export const leftComputed = 'As contagens são calculadas pelo World Survey a partir dessas declarações.';

// ---------- Páginas de idiomas, moedas e organizações: o que têm em comum ----------

export const colGdp = 'PIB';
export const hubRelatedLists = 'Listas relacionadas';
export const hubFind = 'Encontre esses países no globo';
export const hubRetrievedTwo = ({ membership, rest }) => `Lista de membros obtida em ${F.date(membership)}; os demais números, em ${F.date(rest)}.`;
export const hubComputed = 'As contagens e os totais são calculados pelo World Survey a partir desses números.';
export const hubSourcePopulation = ({ link, licence }) => `População: ${link}, valor mais recente de cada país ${licence}.`;
export const hubSourceGdpPopulation = ({ link, licence }) => `PIB em US$ correntes e população: ${link}, valor mais recente de cada país ${licence}.`;
export const hubOrgWcWhat = 'Nomes dos países, capitais, regiões e área';
export const hubMore_languages = 'Mais idiomas';
export const hubMore_currencies = 'Mais moedas';
export const hubMore_organisations = 'Mais organizações';
export const moreLabel = 'Mais';
// { names, limit }: os primeiros países de uma lista numa descrição: "Argentina, Bolívia, Chile e mais 18".
export const firstNames = ({ names, limit }) => (names.length <= limit + 1 ? e(names) : `${names.slice(0, limit).join(', ')} e mais ${names.length - limit}`);
// { byRegion }: onde ficam os países de uma página: "12 na África, 3 na Ásia". Texto.
export const inRegionsText = ({ byRegion }) => inRegions(byRegion);
// { k, population, years, area }: as populações dos países somadas, dito de modo que não pareça um número de
// falantes ou de usuários.
export const hubTogether = ({ k, population, years, area }) => `Juntos, os ${k} países têm ${hab(population)}, segundo os dados mais recentes do Banco Mundial (${yearsOf(years)}), e ocupam ${figArea(area)}.`;
// { top, population, year, largest, area }: o mais populoso e o maior (HTML).
export const hubBiggest = ({ top, population, year, largest, area }) => (top.iso3 && top.iso3 === largest.iso3
  ? `${Oa(top)} ${v(top, 'é', 'são')} ao mesmo tempo o mais populoso e o maior em área, com ${hab(population)} em ${year} (Banco Mundial) e ${figArea(area)}.`
  : `O mais populoso ${v(top, 'é', 'são')} ${oa(top)}, com ${hab(population)} em ${year} (Banco Mundial); o maior em área ${v(largest, 'é', 'são')} ${oa(largest)}, com ${figArea(area)}.`);

// ---------- Idiomas ----------
// `name` é o idioma em português (data/names.json), em minúscula. Numa frase ele leva artigo: "o português".

const lang = (name) => `${languageArticle(name)} ${name}`;
export const languagesTitle = 'Idiomas oficiais do mundo por país · World Survey';
export const languagesH1 = 'Idiomas';
export const languagesDeck = ({ total }) => `Os idiomas oficiais dos ${total} países, cada um com os países que o listam`;
export const languagesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} idiomas oficiais dos ${total} países, segundo o world-countries: ${top.map(({ name, k }, i) => `${name} em ${k}${i ? '' : ' países'}`).join(', ')}. Uma página para cada um, com seus países.`]);
export const languagesHead = ({ n }) => `Índice de idiomas · ${n} folhas`;
// { n, total, href, top, topK, single, source }: a abertura (HTML).
export const languagesLead = ({ n, total, href, top, topK, single, source }) => `O conjunto de dados ${source} lista ${n} idiomas oficiais nos ${total} países deste atlas. ${cap(languageArticle(top))} <a href="${href}">${esc(top)}</a> é o idioma listado por mais países, ${topK}; ${single} idiomas são listados por um só país.`;
export const languagesSecond = 'Cada idioma abre uma página com os países que o listam, suas capitais, população e área. A lista traz apenas idiomas oficiais e não diz nada sobre quantas pessoas falam cada um.';
export const languagesSection = 'Todos os idiomas';
export const mostCountriesFirst = 'do maior número de países para o menor';
export const hubCountries = ({ k }) => nPaises(k);
// { name, k, c, tier }: o título de uma página de idioma.
export const languageTitle = ({ name, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${cap(name)}: idioma oficial ${de(c)} · World Survey` : `${cap(name)}: idioma oficial de ${k} países · World Survey`,
  `${cap(name)}: um idioma oficial · World Survey`,
  `Idioma ${name} · World Survey`,
]);
// { name, k, total, c, first, population, year, tier }: a descrição.
export const languageDesc = ({ name, k, total, c, first, population, year, tier }) => tierOf(tier, k === 1
  ? [
      `${cap(lang(name))} é idioma oficial ${de(c)}, segundo o world-countries. Veja ${c.capital ? `a capital (${c.capital}), ` : ''}${population ? `a população (${figPeople(population)} em ${year}) e ` : ''}os outros idiomas do país.`,
      `${cap(lang(name))} é idioma oficial ${de(c)}, segundo o world-countries, com a capital, a população e os outros idiomas do país.`,
      `${cap(lang(name))} é idioma oficial ${de(c)}, segundo o world-countries.`,
    ]
  : [
      `${cap(lang(name))} é idioma oficial de ${k} dos ${total} países, segundo o world-countries: ${first}. Com capital, população e área de cada um.`,
      `${cap(lang(name))} é idioma oficial de ${k} dos ${total} países, segundo o world-countries, com capital, população e área de cada um.`,
    ]);
export const languageHead = ({ k }) => `Idioma · ${nPaises(k)}`;
export const languageDeck = ({ k, c }) => (k === 1 ? `Um idioma oficial ${de(c)}` : `Um idioma oficial de ${k} países`);
export const cellCountries = 'Países';
// { name, k, total, byRegion, c, place, source }: a abertura (HTML).
export const languageLead = ({ name, k, total, byRegion, c, place, source }) => (k === 1
  ? `O conjunto de dados ${source} lista ${esc(lang(name))} como idioma oficial de um dos ${total} países deste atlas: ${oa(c)}, ${esc(inWhere(place))}.`
  : `O conjunto de dados ${source} lista ${esc(lang(name))} como idioma oficial de ${k} dos ${total} países deste atlas: ${inRegions(byRegion)}.`);
// { c, population, year, area, name }: o único país que o lista (HTML).
export const languageOne = ({ c, population, year, area, name }) => `${Oa(c)} ${v(c, 'tem', 'têm')} ${hab(population)} (${year}, Banco Mundial) e ${figArea(area)} de área. Essa é a população do país, não o número de falantes de ${esc(name)}.`;
export const languageOneNoPop = ({ c, area }) => `${Oa(c)} ${v(c, 'tem', 'têm')} ${figArea(area)} de área. O Banco Mundial não publica dado de população para o país.`;
export const languageNotSpeakers = ({ name }) => `Essas são as populações dos países, não o número de falantes de ${esc(name)}.`;
// { k, links }: os outros idiomas oficiais do país; `links` são os nomes como links.
export const languageOthers = ({ k, links }) => `O país lista ${one(k) ? 'outro idioma oficial' : `outros ${k} idiomas oficiais`}: ${e(links)}.`;
export const languageLimit = 'A lista segue o world-countries, que traz apenas idiomas oficiais e não diz nada sobre quantas pessoas falam cada um.';
export const languageSection = ({ name, k }) => (k === 1 ? `O país que lista ${lang(name)}` : `Os ${k} países que listam ${lang(name)}`);
export const languageOtherCol = 'Outros idiomas oficiais';
export const languageCaption = ({ wc, wb }) => `Idiomas oficiais, capital e área: ${wc}; a fonte não indica o ano. População: Banco Mundial, valor mais recente (o ano aparece ao lado de cada número), ${wb}.`;
export const languageAlongside = ({ name }) => `Listados junto com ${lang(name)}`;
export const languageMoreOf = ({ place }) => `Mais idiomas ${ofR(place)}`;
export const languageWcWhat = 'Idiomas oficiais, nomes dos países, capitais, regiões e área';

// ---------- Moedas ----------
// Uma moeda é { name, en, code, symbol }. Numa frase vai em minúscula e com o artigo do seu substantivo
// ("o euro", "a libra esterlina"): cur() e curName(), definidas acima, perto das Perguntas.

export const currenciesTitle = 'Moedas do mundo por país · World Survey';
export const currenciesH1 = 'Moedas';
export const currenciesDeck = ({ total }) => `As moedas dos ${total} países, cada uma com os países que a listam`;
export const currenciesDesc = ({ n, total, top, tier }) => tierOf(tier, [`${n} moedas dos ${total} países, segundo o world-countries: ${top.slice(0, 2).map(({ currency, k }, i) => `${cur(currency)} em ${k}${i ? '' : ' países'}`).join(', ')}. Uma página para cada uma, com seus países.`]);
export const currenciesHead = ({ n }) => `Índice de moedas · ${n} folhas`;
// { n, total, href, top, topK, single, source }: a abertura (HTML); `top` é a moeda que mais países listam.
export const currenciesLead = ({ n, total, href, top, topK, single, source }) => `O conjunto de dados ${source} lista ${n} moedas nos ${total} países deste atlas. ${cap(currencyArticle(top.name))} <a href="${href}">${esc(curName(top))}</a> é a moeda listada por mais países, ${topK}; ${single} moedas são listadas por um só país.`;
export const currenciesSecond = 'Cada moeda abre uma página com os países que a listam, suas capitais, PIB e população. Alguns países listam mais de uma moeda, e o conjunto de dados pode demorar a refletir uma troca de moeda.';
export const currenciesSection = 'Todas as moedas';
export const currencyLabel = ({ currency }) => `${currency.name} (${currency.code})`;
// { currency, k, c, tier }: o título de uma página de moeda.
export const currencyTitle = ({ currency, k, c, tier }) => tierOf(tier, [
  k === 1 ? `${currency.name} (${currency.code}): moeda ${de(c)} · World Survey` : `${currency.name} (${currency.code}): moeda de ${k} países · World Survey`,
  `${currency.name} (${currency.code}): países que usam a moeda · World Survey`,
  `${currency.name} (${currency.code}) · World Survey`,
  `${currency.name} · World Survey`,
]);
// { currency, k, total, c, first, tier }: a descrição.
export const currencyDesc = ({ currency, k, total, c, first, tier }) => tierOf(tier, k === 1
  ? [
      `${cap(cur(currency))} (${currency.code}) é uma moeda ${de(c)}, segundo o world-countries.${c.capital ? ` ${dot(`Capital: ${c.capital}`)}` : ''} Com o PIB, a população e as outras moedas do país.`,
      `${cap(cur(currency))} (${currency.code}) é uma moeda ${de(c)}, segundo o world-countries, com o PIB e a população do país.`,
    ]
  : [
      `${cap(cur(currency))} (${currency.code}) é uma moeda de ${k} dos ${total} países, segundo o world-countries: ${first}. Com PIB e população de cada um.`,
      `${cap(cur(currency))} (${currency.code}) é uma moeda de ${k} dos ${total} países, segundo o world-countries, com PIB e população de cada um.`,
    ]);
export const currencyHead = ({ k }) => `Moeda · ${nPaises(k)}`;
export const currencyDeck = ({ currency, k, c }) => `${currency.code}${currency.symbol ? ` · ${currency.symbol}` : ''} · ${k === 1 ? `uma moeda ${de(c)}` : `uma moeda de ${k} países`}`;
export const cellIsoCode = 'Código ISO';
export const cellLargestEconomy = 'Maior economia';
export const cellSmallestEconomy = 'Menor economia';
// { currency, k, total, byRegion, c, place, source }: a abertura (HTML).
export const currencyLead = ({ currency, k, total, byRegion, c, place, source }) => (k === 1
  ? `O conjunto de dados ${source} lista ${esc(cur(currency))} (${esc(currency.code)}) como moeda de um dos ${total} países deste atlas: ${oa(c)}, ${esc(inWhere(place))}.`
  : `O conjunto de dados ${source} lista ${esc(cur(currency))} (${esc(currency.code)}) como moeda de ${k} dos ${total} países deste atlas: ${inRegions(byRegion)}.`);
// { top, gdp, year, populous, population, populationYear }: a maior economia e o mais populoso (HTML).
export const currencyEconomy = ({ top, gdp, year, populous, population, populationYear }) => (top.iso3 && top.iso3 === populous.iso3
  ? `${Oa(top)} ${v(top, 'é', 'são')} ao mesmo tempo a maior economia e o país mais populoso entre eles, com um PIB de ${figUsd(gdp)} em ${year} (Banco Mundial, US$ correntes) e ${hab(population)} em ${populationYear}.`
  : `A maior economia entre eles é a ${de(top, top.a)}, com um PIB de ${figUsd(gdp)} em ${year} (Banco Mundial, US$ correntes); o mais populoso ${v(populous, 'é', 'são')} ${oa(populous)}, com ${hab(population)} em ${populationYear}.`);
// { c, gdp, year, population, populationYear }: o único país que a lista (HTML).
export const currencyOne = ({ c, gdp, year, population, populationYear }) => `${Oa(c)} ${v(c, 'tinha', 'tinham')} um PIB de ${figUsd(gdp)} em ${year} (Banco Mundial, US$ correntes) e ${hab(population)} em ${populationYear}.`;
export const currencyOneNoGdp = ({ c, population, populationYear }) => (population ? `${Oa(c)} ${v(c, 'tinha', 'tinham')} ${hab(population)} em ${populationYear} (Banco Mundial). O Banco Mundial não publica dado de PIB para o país.` : `O Banco Mundial não publica dado de PIB nem de população para ${oa(c)}.`);
// { k, links }: as outras moedas do país; `links` são seus rótulos como links.
export const currencyOthers = ({ k, links }) => `O país lista ${one(k) ? 'outra moeda' : `outras ${k} moedas`}: ${e(links)}.`;
export const currencyLimit = 'A lista segue o world-countries 5.1.0. Alguns países listam mais de uma moeda, e o conjunto de dados pode demorar a refletir uma troca de moeda.';
export const currencySection = ({ currency, k }) => (k === 1 ? `O país que lista ${cur(currency)}` : `Os ${k} países que listam ${cur(currency)}`);
export const currencyOtherCol = 'Outras moedas listadas';
export const currencyCaption = ({ wc, wb }) => `Moedas e capitais: ${wc}; a fonte não indica o ano. PIB em US$ correntes e população: Banco Mundial, valor mais recente (o ano aparece ao lado de cada número), ${wb}.`;
export const currencyAlongside = ({ currency }) => `Listadas junto com ${cur(currency)}`;
export const currencyMoreOf = ({ place }) => `Mais moedas ${ofR(place)}`;
export const currencyWcWhat = 'Moedas com seus códigos e símbolos, nomes dos países, capitais e regiões';

// ---------- Organizações internacionais ----------
// orgName_: como aparece em links e títulos. orgFull_: o nome por extenso quando o curto é uma sigla.
// orgAlso_: quem mais a organização conta além dos 195 países, segundo a lista de membros dela mesma na
// data de tools/facts/registry.mjs (EXPECT_AS_OF). Rever quando a lista de membros mudar.
export const orgName_un = 'Nações Unidas';
export const orgAlso_un = 'Os outros dois países deste atlas, a Cidade do Vaticano e a Palestina, são Estados observadores nas Nações Unidas, não membros.';
export const orgName_eu = 'União Europeia';
export const orgName_nato = 'OTAN';
export const orgFull_nato = 'Organização do Tratado do Atlântico Norte';
export const orgName_au = 'União Africana';
export const orgAlso_au = 'A União Africana tem 55 Estados-membros. O 55º, a República Árabe Saaraui Democrática, não é um dos 195 países deste atlas.';
export const orgName_oecd = 'OCDE';
export const orgFull_oecd = 'Organização para a Cooperação e Desenvolvimento Econômico';
export const orgName_g20 = 'G20';
export const orgFull_g20 = 'Grupo dos Vinte';
export const orgAlso_g20 = 'A União Europeia e a União Africana também são membros do G20. Não são países e por isso não estão nesta lista.';
export const orgName_g7 = 'G7';
export const orgFull_g7 = 'Grupo dos Sete';
export const orgName_arabLeague = 'Liga Árabe';
export const orgFull_arabLeague = 'Liga dos Estados Árabes';
export const orgName_efta = 'EFTA';
export const orgFull_efta = 'Associação Europeia de Livre Comércio';
export const orgName_osce = 'OSCE';
export const orgFull_osce = 'Organização para a Segurança e Cooperação na Europa';
export const orgAlso_osce = 'A OSCE chama seus membros de Estados participantes. A Santa Sé é um deles e aparece aqui como Cidade do Vaticano.';
export const orgName_nordicCouncil = 'Conselho Nórdico';
export const orgAlso_nordicCouncil = 'As Ilhas Faroé, a Groenlândia e Åland também enviam membros ao Conselho Nórdico, dentro das delegações da Dinamarca e da Finlândia.';
export const orgName_ecowas = 'CEDEAO';
export const orgFull_ecowas = 'Comunidade Econômica dos Estados da África Ocidental';
export const orgName_apec = 'APEC';
export const orgFull_apec = 'Cooperação Econômica Ásia-Pacífico';
export const orgAlso_apec = 'A APEC tem 21 economias-membros. Hong Kong e Taipé Chinês são as duas que não estão entre os 195 países deste atlas.';
export const orgName_caricom = 'CARICOM';
export const orgFull_caricom = 'Comunidade do Caribe';
export const orgAlso_caricom = 'A CARICOM tem 15 membros plenos. O 15º, Montserrat, é um território ultramarino britânico e não é um dos 195 países deste atlas.';
// Ainda não publicadas, enquanto o Wikidata não passa na verificação de membros; já nomeadas aqui.
export const orgName_asean = 'ASEAN';
export const orgFull_asean = 'Associação de Nações do Sudeste Asiático';
export const orgName_commonwealth = 'Commonwealth';
export const orgName_councilOfEurope = 'Conselho da Europa';
export const orgName_opec = 'OPEP';
export const orgFull_opec = 'Organização dos Países Exportadores de Petróleo';
export const orgName_gcc = 'Conselho de Cooperação do Golfo';
export const orgName_sco = 'Organização para Cooperação de Xangai';
export const orgName_pif = 'Fórum das Ilhas do Pacífico';

// O artigo de cada organização pelo nome acima: "as Nações Unidas têm", "a OTAN tem", "o G20 tem".
const ORG_ARTICLE = {
  [orgName_un]: 'as', [orgName_eu]: 'a', [orgName_nato]: 'a', [orgName_au]: 'a', [orgName_oecd]: 'a', [orgName_g20]: 'o', [orgName_g7]: 'o',
  [orgName_arabLeague]: 'a', [orgName_efta]: 'a', [orgName_osce]: 'a', [orgName_nordicCouncil]: 'o', [orgName_ecowas]: 'a', [orgName_apec]: 'a',
  [orgName_caricom]: 'a', [orgName_asean]: 'a', [orgName_commonwealth]: 'a', [orgName_councilOfEurope]: 'o', [orgName_opec]: 'a', [orgName_gcc]: 'o',
  [orgName_sco]: 'a', [orgName_pif]: 'o',
};
const orgArt = (name) => ORG_ARTICLE[name] ?? 'a';
const theOrg = (name) => `${orgArt(name)} ${name}`;
const ofOrg = (name) => `${{ o: 'do', a: 'da', os: 'dos', as: 'das' }[orgArt(name)]} ${name}`;
const orgFullNote = (full) => (full ? ` (${full})` : '');

export const organisationsTitle = 'Organizações internacionais e seus membros · World Survey';
export const organisationsH1 = 'Organizações internacionais';
export const organisationsDeck = ({ n }) => `${n} organizações e os países que pertencem a cada uma`;
export const organisationsDesc = ({ n, names, tier }) => tierOf(tier, [5, 3].map((k) => `Países-membros de ${n} organizações internacionais: ${e(names.slice(0, k))}. Cada lista confere com a contagem da própria organização.`));
export const organisationsHead = ({ n }) => `Índice de organizações · ${n} folhas`;
export const organisationsLead = ({ n, total, date }) => `Este atlas acompanha a participação de seus ${total} países em ${n} organizações internacionais. As listas são as registradas no Wikidata em ${F.date(date)}, e cada uma só é publicada quando sua contagem confere com a lista de membros da própria organização.`;
export const organisationsSecond = 'Cada organização abre uma página com seus países-membros, suas capitais, população e área. As organizações cujo registro no Wikidata não confere com a lista delas ficam de fora até que confira.';
export const organisationsSection = 'Todas as organizações';
export const mostMembersFirst = 'do maior número de membros para o menor';
export const organisationMembers = ({ k }) => `${k} ${one(k) ? 'membro' : 'membros'}`;
export const organisationSub = ({ full, regions }) => (full ? `${full}: ${regions}` : regions);
// { name, k, tier }: o título de uma página de organização.
export const organisationTitle = ({ name, k, tier }) => tierOf(tier, [`${name}: os ${k} países-membros · World Survey`, `${name}: países-membros · World Survey`, `${name} · World Survey`]);
// { name, full, k, total, byRegion, first, tier }: a descrição.
export const organisationDesc = ({ name, full, k, total, byRegion, first, tier }) => tierOf(tier, [
  `Os ${k} países-membros ${ofOrg(name)}${orgFullNote(full)}: ${first}. Com capital, população e área de cada um.`,
  `Os ${k} países-membros ${ofOrg(name)}${orgFullNote(full)}, entre os ${total} países: ${regionCounts(byRegion)}.`,
  `Os ${k} países-membros ${ofOrg(name)}, com capital, população e área de cada um.`,
]);
export const organisationHead = ({ k }) => `Organização · ${k} países-membros`;
export const organisationDeck = ({ full, k, date }) => `${full ? `${full} · ` : ''}${k} países-membros, segundo o registro do Wikidata em ${F.date(date)}`;
export const cellMemberCountries = 'Países-membros';
// { name, full, k, total, byRegion }: a abertura. Texto.
export const organisationLead = ({ name, full, k, total, byRegion }) => `${cap(theOrg(name))}${orgFullNote(full)} ${orgArt(name).endsWith('s') ? 'têm' : 'tem'} ${k} países-membros entre os ${total} deste atlas: ${inRegions(byRegion)}.`;
export const organisationSource = ({ date }) => `A lista de membros é a registrada no Wikidata em ${F.date(date)}; a contagem confere com a lista de membros da própria organização.`;
export const organisationSection = ({ name, k }) => `Os ${k} países-membros ${ofOrg(name)}`;
export const organisationCaption = ({ wc, wb }) => `Participação: Wikidata (declaração P463), CC0 1.0, conforme obtido; sem indicação de ano. Capital e área: ${wc}. População: Banco Mundial, valor mais recente (o ano aparece ao lado de cada número), ${wb}.`;
export const organisationShares = ({ name }) => `Organizações com membros em comum com ${theOrg(name)}`;
export const organisationSharesNone = 'Outras organizações';
export const organisationShared = ({ k }) => `${k} em comum`;
export const organisationWhat = ({ qid }) => `Participação (declaração P463 no item ${qid})`;
export const organisationWhatAll = 'Participação (declaração P463)';

// ---------- Comparações entre dois vizinhos ----------
// `a` e `b` são os dois países. A comparação de um dado é { hi, lo, hv, lv, yh, yl, r, d }: o país com o
// maior valor e o outro, os dois valores e seus anos, a razão hv / lv e a diferença hv - lv. As frases são
// HTML, salvo indicação de texto.

// Uma razão se lê em "vezes" do dobro para cima e em porcentagem abaixo disso; abaixo de 0,05% é empate.
const ratioKind = (r) => (r >= 1.995 ? 'times' : (r - 1) * 100 >= 0.05 ? 'pct' : 'equal');
// "A contra B em 2025", ou "A em 2025 contra B em 2023" quando os anos são diferentes.
const against = (x, fmt) => (x.yh === x.yl ? `${fmt(x.hv)} contra ${fmt(x.lv)}${x.yh ? ` em ${x.yh}` : ''}` : `${fmt(x.hv)} em ${x.yh} contra ${fmt(x.lv)} em ${x.yl}`);
// O que os dois têm em comum: a sub-região ou a região.
const inShared = (scope, placeA) => (scope === 'subregion' ? inWhere(placeA) : inR(placeA));

export const compareTitle = ({ a, b, tier }) => tierOf(tier, [': tamanho, população e economia · World Survey', ': tamanho e população · World Survey', ': comparação · World Survey', ' · World Survey', ''].map((t) => `${a.name} e ${b.name}${t}`));
// { a, b, popA, popB, areaA, areaB, km, full, tier }: a descrição. Texto.
export function compareDesc({ a, b, popA, popB, areaA, areaB, km, full, tier }) {
  const who = `${a.name} (${popA != null ? `${hab(popA)}, ` : ''}${figArea(areaA)}) e ${b.name} (${popB != null ? `${hab(popB)}, ` : ''}${figArea(areaB)})`;
  return tierOf(tier, [
    ...(full ? [
      `Comparação entre ${who}: PIB, densidade, expectativa de vida, capitais a ${int(km)} km de distância e vizinhos em comum.`,
      `${who}: comparação de PIB, densidade, expectativa de vida e capitais a ${int(km)} km de distância.`,
      `${who}: PIB, densidade, expectativa de vida e capitais a ${int(km)} km.`,
    ] : [
      `Comparação entre ${who}: área, capitais a ${int(km)} km de distância, idiomas, moeda e os dados que o Banco Mundial publica.`,
      `${who}: comparação de área, capitais a ${int(km)} km de distância, idiomas e moeda.`,
      `${who}: área, capitais a ${int(km)} km, idiomas e moeda.`,
    ]),
    `Comparação lado a lado entre ${who}, com anos e fontes.`,
    `Comparação entre ${a.name} (${figArea(areaA)}) e ${b.name} (${figArea(areaB)}): população, PIB e capitais a ${int(km)} km de distância.`,
    `Comparação entre ${a.name} e ${b.name}: ${figArea(areaA)} contra ${figArea(areaB)}, capitais a ${int(km)} km de distância.`,
  ]);
}
export const compareHead = 'Comparação · vizinhos terrestres';
// { a, b }: o h1.
export const compareH1 = ({ a, b }) => `${Oh(a)} <i>e</i> ${oh(b)}<i>: comparação</i>`;
// { scope, placeA, placeB }: sob o h1.
export const compareDeck = ({ scope, placeA, placeB }) => `${scope ? `Dois vizinhos ${esc(inShared(scope, placeA))}` : `Vizinhos entre ${esc(nomR(placeA))} e ${esc(nomR(placeB))}`}: população, território, economia e capitais lado a lado`;
export const compareCapital = ({ c }) => `Capital: ${c.capitalHtml}`;
// { a, b, ringed, shared, centre }: a legenda do mapa.
export const compareMapCaption = ({ a, b, ringed, shared: any, centre }) => `${Oh(a)} e ${oh(b)} em hachuras de direções opostas${ringed.length ? `; ${e(ringed.map((c) => oh(c)))} dentro de ${one(ringed.length) ? 'um círculo' : 'círculos'}` : ''}; triângulos marcam as capitais, ${a.capitalHtml} e ${b.capitalHtml}, ligadas por uma linha tracejada${any ? '; os países que fazem fronteira com os dois aparecem sombreados' : ''}. Projeção ortográfica centrada em <b>${centre}</b>; a barra de escala vale para esse ponto.`;
// { a, b, source }: o world-countries lista uma fronteira que o mapa não consegue mostrar.
export const compareNoteUndrawn = ({ a, b, source }) => `Os dados de ${source} listam uma fronteira terrestre entre ${oh(a)} e ${oh(b)}; os contornos 1:50m desenhados neste mapa não mostram nenhuma.`;
// { c }: a fronteira fica numa parte de `c` afastada do território principal.
export const compareNoteOutlying = ({ c }) => `A fronteira fica numa parte ${de(c, c.html)} afastada do território principal do país.`;
// { a, b, scope, placeA, placeB, km, seed }: a primeira frase: a fronteira e as duas capitais.
export const compareBorder = ({ a, b, scope, placeA, placeB, km, seed }) => (scope
  ? vary(seed, [
      `${Oa(a)} e ${oa(b)} fazem fronteira terrestre ${esc(inShared(scope, placeA))}, e suas capitais, ${nomCapital(a.capitalHtml)} e ${nomCapital(b.capitalHtml)}, ficam a ${int(km)} km uma da outra em linha reta.`,
      `${Oa(a)} e ${oa(b)} são países vizinhos ${esc(inShared(scope, placeA))}; ${nomCapital(a.capitalHtml)} e ${nomCapital(b.capitalHtml)}, as duas capitais, ficam a ${int(km)} km uma da outra em linha reta.`,
      dot(`${cap(esc(inShared(scope, placeA)))}, ${oa(a)} e ${oa(b)} fazem fronteira terrestre, com ${int(km)} km em linha reta entre suas capitais, ${nomCapital(a.capitalHtml)} e ${nomCapital(b.capitalHtml)}`),
    ])
  : `${Oa(a)}, ${esc(inR(placeA))}, e ${oa(b)}, ${esc(inR(placeB))}, fazem fronteira terrestre; suas capitais, ${nomCapital(a.capitalHtml)} e ${nomCapital(b.capitalHtml)}, ficam a ${int(km)} km uma da outra em linha reta.`);
const areaFig = (area, source) => `${figArea(area.hv)} contra ${figArea(area.lv)}, ${source}`;
const covers = (area) => `${Oh(area.hi)} ${v(area.hi, 'tem', 'têm')} ${ratioKind(area.r) === 'times' ? `${figTimes(area.r)} a área ${de(area.lo, area.lo.html)}` : `${figMore(area.r)} mais área que ${oh(area.lo)}`}`;
// { area, gone, noFigures, source }: o tamanho, quando as populações não podem ser comparadas.
export const compareSizeOnly = ({ area, gone, noFigures, source }) => `${covers(area)} (${areaFig(area, source)}). O Banco Mundial não publica ${noFigures ? 'dados de população nem de PIB' : 'dado de população'} para ${e(gone.map((c) => oh(c)))}, e por isso os dois não podem ser comparados em população${noFigures ? ', densidade ou economia' : ' ou densidade'}.`;
// { area, pop, source, seed }: um dos países é maior nos dois quesitos.
export function compareLargerBoth({ area, pop, source, seed }) {
  const kA = ratioKind(area.r), kP = ratioKind(pop.r);
  const aPart = kA === 'times' ? `${figTimes(area.r)} a área` : kA === 'pct' ? `${figMore(area.r)} mais área` : 'a mesma área';
  const pPart = kP === 'times' ? `${figTimes(pop.r)} a população` : kP === 'pct' ? `${figMore(pop.r)} mais habitantes` : 'a mesma população';
  const popFig = `${against(pop, figPeople)}, Banco Mundial`;
  return vary(seed, [
    `${Oh(area.hi)} ${v(area.hi, 'é', 'são')} o maior dos dois países nos dois quesitos, com ${aPart} (${areaFig(area, source)}) e ${pPart} (${popFig}).`,
    `${Oh(area.hi)} ${v(area.hi, 'é', 'são')} ao mesmo tempo o país maior e o mais populoso: ${aPart} (${areaFig(area, source)}) e ${pPart} (${popFig}).`,
  ]);
}
// { area, pop, source }: um é maior, o outro tem mais habitantes.
export const compareLargerSplit = ({ area, pop, source }) => `${covers(area)} (${areaFig(area, source)}), mas ${oh(pop.hi)} ${v(pop.hi, 'tem', 'têm')} ${ratioKind(pop.r) === 'times' ? `${figTimes(pop.r)} o número de habitantes` : `${figMore(pop.r)} mais habitantes`}: ${against(pop, figPeople)} (Banco Mundial).`;
// { vs }: o PIB per capita comparado.
export function compareGdpPerCapita({ vs }) {
  const k = ratioKind(vs.r), fig = `${against(vs, figUsd)} (Banco Mundial, US$ correntes)`;
  return k === 'times' ? `O PIB per capita ${de(vs.hi, vs.hi.html)} é ${figTimes(vs.r)} o ${de(vs.lo, vs.lo.html)}: ${fig}.`
    : k === 'pct' ? `O PIB per capita é ${figMore(vs.r)} maior ${em(vs.hi, vs.hi.html)}: ${fig}.`
      : `O PIB per capita é igual nos dois países: ${fig}.`;
}
// { vs }: o PIB comparado.
export function compareGdp({ vs }) {
  const fig = `um PIB de ${against(vs, figUsd)} (Banco Mundial, US$ correntes)`;
  return ratioKind(vs.r) === 'times' ? `A economia ${de(vs.hi, vs.hi.html)} equivale a ${figTimes(vs.r)} a ${de(vs.lo, vs.lo.html)}: ${fig}.`
    : `${Oh(vs.hi)} ${v(vs.hi, 'tem', 'têm')} a economia ${figMore(vs.r)} maior: ${fig}.`;
}
export const compareNoGdp = ({ c }) => `O Banco Mundial não publica dado de PIB para ${oh(c)}.`;
export const compareOldGdp = ({ c, year }) => `O dado de PIB mais recente do Banco Mundial para ${oh(c)} é de ${year}, antigo demais para ser comparado aqui.`;
// { vs }: a expectativa de vida comparada.
export const compareLife = ({ vs }) => `A expectativa de vida ao nascer é ${unit(vs.d, 1, 'ano', 'anos')} maior ${em(vs.hi, vs.hi.html)}: ${against(vs, (x) => `${fixed(x, 1)} anos`)} (Banco Mundial).`;
// { vs }: a densidade comparada.
export const compareDensity = ({ vs }) => `${Oh(vs.hi)} ${v(vs.hi, 'tem', 'têm')} ${ratioKind(vs.r) === 'times' ? `${figTimes(vs.r)} a densidade demográfica ${de(vs.lo, vs.lo.html)}` : `uma densidade demográfica ${figMore(vs.r)} maior que a ${de(vs.lo, vs.lo.html)}`}, com ${dens(vs.hv)} habitantes por km² contra ${dens(vs.lv)}.`;
export const compareOnlyEachOther = 'Cada um é o único vizinho terrestre do outro.';
// { single, other, n }: `other` é o único vizinho terrestre de `single` e faz fronteira com `n` países.
export const compareOnlyNeighbour = ({ single, other, n }) => `${Oh(other)} ${v(other, 'é', 'são')} o único vizinho terrestre ${de(single, single.html)} e, por sua vez, ${v(other, 'faz', 'fazem')} fronteira com ${count(n)} países.`;
const outside = (others) => `${e(others.map((c) => oh(c)))}, que não ${one(others.length) ? 'está' : 'estão'} entre os 195 países deste atlas`;
// { shared, others }: os países que fazem fronteira com os dois; `others` são áreas vizinhas fora dos 195.
export const compareShared = ({ shared: list, others }) => `Os dois fazem fronteira também com ${namesA(list)}${others.length ? `, e com ${outside(others)}` : ''}.`;
const moreCountries = (n) => (n === 0 ? 'nenhum outro país' : one(n) ? 'mais um país' : `mais ${count(n)} países`);
// { a, b, na, nb, others }: nenhum país faz fronteira com os dois; `na` e `nb` são seus outros vizinhos.
export const compareNoShared = ({ a, b, na, nb, others }) => (others.length
  ? `Os dois fazem fronteira também com ${outside(others)}; entre os 195, não têm nenhum outro vizinho em comum.`
  : `Os dois não têm nenhum outro vizinho em comum: ${oh(a)} ${v(a, 'faz', 'fazem')} fronteira com ${moreCountries(na)} e ${oh(b)}, com ${moreCountries(nb)}.`);
export const compareGlance = 'Em resumo';
// { c }: o botão que abre um país no atlas, com o artigo. HTML.
export const findTheOnGlobe = ({ c }) => `Encontre ${oh(c)} no globo`;
export const glanceCapitalsApart = 'Distância entre as capitais';
export const glanceShared = 'Vizinhos em comum';
export const glanceLargerArea = 'Maior área';
export const glanceMorePeople = 'Mais habitantes';
export const glanceLargerEconomy = 'Maior economia';
export const glanceLongerLife = 'Maior expectativa de vida';
export const compareEqual = 'Iguais';
export const compareAboutEqual = 'Praticamente iguais';
export const compareNotCompared = 'sem comparação';
export const compareSideBySide = 'Lado a lado';
export const compareSideBySideSub = 'o maior valor em negrito';
export const compareTableCaption = ({ minYear, source }) => `Os números do Banco Mundial são os mais recentes de cada país, com o ano ao lado; um dado anterior a ${minYear} aparece, mas não é comparado. Área, vizinhos terrestres, capitais, idiomas e moedas: ${source}, que não indica o ano. A densidade é a população dividida pela área.`;
export const colDifference = 'Diferença';
export const compareSrcDensity = 'população ÷ área';
export const compareSrcWbUsd = 'Banco Mundial, US$ correntes';
const TIMES = { population: 'a população', area: 'a área', density: 'a densidade', gdp: 'o PIB', gdpPerCapita: 'o PIB per capita' };
const MORE = { population: 'mais habitantes', area: 'maior', density: 'maior', gdp: 'maior', gdpPerCapita: 'maior' };
// { key, vs }: por quanto o maior valor está à frente, na coluna Diferença; `key` é o id da medida.
export function compareBy({ key, vs }) {
  if (key === 'lifeExpectancy') return `${unit(vs.d, 1, 'ano', 'anos')} a mais`;
  if (key === 'neighbours') return `${vs.d} a mais`;
  return ratioKind(vs.r) === 'times' ? `${figTimes(vs.r)} ${TIMES[key]}` : `${figMore(vs.r)} ${MORE[key]}`;
}
export const compareNoFigureFor = ({ countries }) => `sem dado para ${e(countries.map((c) => oh(c)))}`;
// { items }: um dado é antigo demais para comparar; cada item é { c, year }.
export const compareTooOld = ({ items }) => `sem comparação: o dado ${e(items.map(({ c, year }) => `${de(c, c.html)} é de ${year}`))}`;
export const compareYearsDiffer = ({ a, b }) => `anos diferentes: ${a} e ${b}`;
export const compareApart = 'de distância, em linha reta';
export const compareInCommon = 'Em comum';
export const compareNoneInCommon = 'nenhum em comum';
export const compareSharedSub = ({ n }) => `${n} ${one(n) ? 'país faz' : 'países fazem'} fronteira com os dois`;
// { hrefA, a, hrefB, b }: ao lado de um vizinho em comum, links para a comparação dele com cada um dos dois.
export const compareWith = ({ hrefA, a, hrefB, b }) => `compare com ${o(a, `<a href="${hrefA}">${a.html}</a>`)} ou ${o(b, `<a href="${hrefB}">${b.html}</a>`)}`;
export const compareMore = 'Mais comparações';
export const compareAllPairs = ({ n }) => `todos os ${n} pares`;
export const compareNoOther = ({ c }) => `${Oh(c)} não ${v(c, 'tem', 'têm')} outro vizinho terrestre`;
// { c, n }: o título sobre as outras comparações do país.
export const compareOthers = ({ c, n }) => `${Oh(c)} e ${one(n) ? 'seu outro vizinho' : 'seus outros vizinhos'}`;
export const compareFullPage = ({ c }) => `${c.name}: página completa do país`;
export const compareSrcMap = ({ link }) => `Fronteiras e mapa: ${link} 1:50m, países (Admin 0), via world-atlas <span>(domínio público; empacotamento sob licença ISC)</span>.`;
export const compareWcWhat = 'Nomes, área, fronteiras terrestres, idiomas, moedas e capitais';
export const compareSrcPositions = ({ wikidata }) => `Posição das capitais: Natural Earth 1:10m, lugares povoados <span>(domínio público)</span>${wikidata ? '; Wikidata <span>(CC0 1.0)</span>' : ''}.`;
export const compareSrcWb = ({ link, licence, minYear }) => `População, PIB, PIB per capita e expectativa de vida: ${link}, valor mais recente de cada país, com o ano ao lado de cada número ${licence}. Dados anteriores a ${minYear} aparecem, mas não são comparados.`;
export const compareComputed = 'A densidade, as diferenças, a distância entre as capitais (círculo máximo) e os vizinhos em comum são calculados pelo World Survey a partir dessas fontes.';

// /compare/
export const compareIndexTitle = ({ n }) => `Compare países: ${n} pares de vizinhos · World Survey`;
export const compareIndexDesc = ({ n, tier }) => tierOf(tier, [`Comparações lado a lado dos ${n} pares de países que têm fronteira terrestre: população, área, PIB, expectativa de vida e distância entre as capitais.`]);
export const compareIndexItemList = 'Comparações entre países vizinhos';
export const comparePairName = ({ a, b }) => `Comparação entre ${a.name} e ${b.name}`;
export const compareIndexHead = ({ n }) => `Índice de comparações · ${n} pares`;
export const compareIndexH1 = 'Compare países vizinhos';
export const compareIndexDeck = 'Dois países que fazem fronteira, lado a lado: população, território, economia e capitais';
export const cellPairs = 'Pares';
export const cellWithNeighbour = 'Países com vizinho terrestre';
export const cellClosestCapitals = 'Capitais mais próximas';
export const cellFarthestCapitals = 'Capitais mais distantes';
// figKmNear(km): a distância entre as duas capitais mais próximas, inteira.
export const figKmNear = (km) => `${km < 10 ? fixed(km, 0) : int(km)} km`;
export const compareIndexP1 = ({ pairs, countries }) => `Cada par de países com fronteira terrestre tem sua própria comparação: ${pairs} pares entre os ${countries} países com pelo menos um vizinho terrestre. Cada página põe os dois lado a lado em população, área, densidade, PIB, PIB per capita e expectativa de vida, com o ano e a fonte de cada número, um mapa dos dois e a distância entre suas capitais.`;
const pairLink = (p) => `<a href="${p.href}">${p.a.html} e ${p.b.html}</a>`;
// { lopsided, pop, even, evenRatio, wide, wideRatio }: os extremos.
export function compareIndexP2({ lopsided, pop, even, evenRatio, wide, wideRatio }) {
  return `O par mais desigual em população é ${pairLink(lopsided)}: ${oh(pop.hi)} ${v(pop.hi, 'tem', 'têm')} ${figTimes(pop.r)} o número de habitantes (${against(pop, figPeople)}, Banco Mundial). O mais equilibrado é ${pairLink(even)}, ${ratioKind(evenRatio) === 'equal' ? 'em igualdade' : `com ${figMore(evenRatio)} de diferença`}. Em área, a maior diferença é a de ${pairLink(wide)}, de ${figTimes(wideRatio)}.`;
}
// { near, nearKm, far, farKm }: as capitais mais próximas e as mais distantes.
export function compareIndexP3({ near, nearKm, far, farKm }) {
  return `As duas capitais mais próximas uma da outra são ${nomCapital(near.a.capitalHtml)} e ${nomCapital(near.b.capitalHtml)} (${pairLink(near)}), a ${nearKm < 10 ? fixed(nearKm, 0) : int(nearKm)} km; as mais distantes são ${nomCapital(far.a.capitalHtml)} e ${nomCapital(far.b.capitalHtml)} (${pairLink(far)}), a ${int(farKm)} km em linha reta.`;
}
export const compareIndexSection = 'Todas as comparações';
export const compareIndexOrder = 'por país, A–Z';
export const compareVs = 'vs';
export const compareIndexWcWhat = 'Fronteiras terrestres, nomes e área';
export const compareIndexSrcWb = ({ link, licence }) => `População, PIB, PIB per capita e expectativa de vida: ${link}, valor mais recente de cada país ${licence}.`;
export const compareIndexComputed = 'As razões e as distâncias são calculadas pelo World Survey a partir dessas fontes.';

// ---------- As cascas pré-renderizadas do jogo: links, listas e marcação em volta do texto da rota ----------

export const shellShareAlt = 'World Survey: um globo em relevo sombreado da Europa e da África ao lado do índice da folha com os modos de jogo';
export const shellPlainTitle = ({ title }) => title.replace(/ · World Survey$/, '');
export const shellGames = 'Jogos';
export const shellMoreGames = 'Mais jogos';
export const shellMeasures = 'Medidas';
export const shellOtherMeasures = 'Outras medidas';
export const shellCourseByRegion = 'O curso por região';
export const shellMoreCourse = 'Mais do curso';
export const shellLearn = 'Aprender';
export const shellPlay = 'Jogar';
export const shellExplore = 'Explorar';
export const shellMoreLessons = 'Mais lições';
const CHOOSER = { flags: 'jogos de bandeiras', capitals: 'jogos de capitais', higherlower: 'jogos de Maior ou menor' };
export const shellChooserGames = ({ which }) => cap(CHOOSER[which]);
export const shellChooserMore = ({ which }) => `Mais ${CHOOSER[which]}`;
export const shellChooserAll = ({ which }) => `Todos os ${CHOOSER[which]}`;
export const shellAllCountries = 'Todos os 195 países';
export const shellListsAndRankings = 'Listas e rankings';
export const shellCompareNeighbours = 'Compare países vizinhos';
export const shellSiteMap = 'Mapa do site: todas as páginas';
export const shellAllGames = 'Todos os jogos';
export const shellPlayWorldSurvey = 'Jogar World Survey';
export const homeLanguages = 'Idiomas por país';
export const homeCurrencies = 'Moedas por país';
export const homeOrganisations = 'Organizações internacionais';
export const shellMoreOn = ({ place }) => `Mais sobre ${nomR(place)}`;
export const shellRegionFacts = ({ place }) => `Países ${ofR(place)}: mapa e dados`;
export const shellAllWorld = ({ h1 }) => `${h1}: todos os 195 países`;
export const shellWholeCourse = ({ total }) => `Curso de campo: as ${total} lições`;
export const shellAllCountriesAZ = ({ n }) => `Todos os ${n} países, de A a Z`;
export const shellCapitalsOf = ({ n, place }) => `As ${n} capitais ${ofR(place)}`;
export const shellFlagsOf = ({ n, place }) => `As ${n} bandeiras ${ofR(place)}`;
export const shellCountriesOf = ({ n, place }) => `Os ${n} países ${ofR(place)}`;
export const shellCourseRegion = ({ lessons, countries }) => `: ${lessons} lições, ${countries} países`;
export const shellLessons = ({ n }) => `${n} lições`;
// { mode }: do que trata um quiz, para os dados estruturados.
export function quizAbout({ mode }) {
  if (['find', 'name'].includes(mode)) return 'Países do mundo';
  if (['capitals', 'capitalquiz'].includes(mode)) return 'Capitais';
  if (['flagquiz', 'lookalikes', 'flagblitz', 'flags', 'flagmatch'].includes(mode)) return 'Bandeiras do mundo';
  if (mode === 'higherlower') return 'Estatísticas dos países';
  return 'Geografia mundial';
}
export const courseAbout = 'Países do mundo';
export const courseSectionDesc = ({ lessons, countries, place }) => `${lessons} lições sobre os ${countries} países ${ofR(place)}.`;
export const gameGenres = 'Educativo, Quiz, Geografia';
export const gamePlatform = 'Navegador web';
export const gameOs = 'Qualquer';

// A casca de uma lição. `lesson` é o nome dela; `countries` são os países que ela ensina.
export const lessonTitle = ({ lesson, n, tier }) => tierOf(tier, [`${lesson}: aprenda ${n} países · World Survey`, `${lesson}: ${n} países · World Survey`]);
export function lessonDesc({ number, total, countries, tier }) {
  const lead = `Lição ${number} de ${total}: ${e(countries.map((c) => c.name))}.`;
  return tierOf(tier, [
    ' Aprenda onde fica cada país, a bandeira e a capital num globo 3D e depois encontre e nomeie cada um.',
    ' Aprenda onde fica cada um, a bandeira e a capital num globo 3D.',
    ' Aprenda os países num globo 3D.',
    '',
  ].map((t) => lead + t));
}
// { number, total, countries, group, groupEn, place }: a introdução. `group` é o nome do grupo da lição em
// português (o do jogo), `groupEn` em inglês ('Caribbean', 'More countries'), `place` a região.
export function lessonIntro({ number, total, countries, group, groupEn, place }) {
  const of = groupEn === 'More countries' ? ofR(place) : ofPlace(group, groupEn);
  return `A lição ${number} de ${total} do curso de campo do World Survey ensina ${count(countries.length)} países ${of}: ${e(countries.map((c) => o(c)))}. Estude cada um no globo 3D, com a bandeira e a capital, e depois encontre e nomeie todos; um país errado é perguntado de novo antes do fim da lição.`;
}
export const lessonCountriesHeading = 'Países desta lição';
export const lessonCapital = ({ c }) => `, capital ${c.capitalHtml}`;
export const lessonTeaches = ({ countries }) => `Onde ficam ${e(countries.map((c) => o(c)))} no globo, com suas bandeiras e capitais`;
export const lessonPrevious = ({ lesson }) => `Lição anterior: ${lesson}`;
export const lessonNext = ({ lesson }) => `Próxima lição: ${lesson}`;
export const lessonRegionAll = ({ h1, n }) => `${h1}: as ${n} lições`;

// A casca de um país no atlas. Desde 30 de novembro de 2026 ela responde "onde fica?" (a página do país
// responde "o que é?"): título, cabeçalho e descrição começam pela pergunta, como se digita na busca
// ("onde fica o Brasil", "onde fica Portugal", "onde ficam os Estados Unidos").
const ondeFica = (c) => `Onde ${v(c, 'fica', 'ficam')} ${o(c)}?`;
export const atlasH1 = ({ c }) => ondeFica(c);
// { c, tier }: o título; cada `tier` pede um mais curto (60 caracteres).
export const atlasTitle = ({ c, tier }) => tierOf(tier, [
  `${ondeFica(c)} Mapa num globo 3D · World Survey`,
  `${ondeFica(c)} Mapa num globo 3D`,
  `${ondeFica(c)} · World Survey`,
  ondeFica(c),
]);
// { c, tier }: a descrição; cada `tier` pede uma versão mais curta (160 caracteres).
export function atlasDesc({ c, tier }) {
  const capital = c.capital ? ` (${c.capital})` : '';
  const see = `${ondeFica(c)} Veja o ${kindOf(c)} num globo 3D em relevo`;
  return tierOf(tier, [
    `${see}, com os vizinhos contornados, a capital${capital} e a bandeira, no atlas gratuito do World Survey.`,
    `${see}, com os vizinhos, a capital${capital} e a bandeira, no atlas gratuito do World Survey.`,
    `${see}, com os vizinhos, a capital e a bandeira, no atlas gratuito do World Survey.`,
    `${see}, no atlas gratuito do World Survey.`,
  ]);
}
// { c, place }: a introdução. As sub-regiões da Oceania ficam mal depois do nome de um país, por isso
// esses dizem "na Oceania".
export function atlasIntro({ c, place }) {
  const where = !place.subregion || place.region === 'Oceania' ? inR(place) : inPlace(place.subregionName, place.subregion);
  return `${dot(`${O(c)} ${v(c, 'fica', 'ficam')} ${where}${c.capital ? `; a capital é ${nomCapital(c.capital)}` : ''}`)} Abra o país no atlas para vê-lo no globo 3D em relevo, com os vizinhos contornados, ou leia a folha completa do país, com mapa de localização, bandeira, dados rápidos e rankings.`;
}
export const atlasMore = ({ c }) => `Mais sobre ${o(c)}`;
export const atlasCountryLink = ({ c }) => `${c.name}: mapa, capital, bandeira e dados`;
export const atlasLesson = ({ number, lesson }) => `Aprenda: lição ${number}, ${lesson}`;

// ---------- A página do mapa do site ----------

export const siteMapTitle = 'Mapa do site: todas as páginas · World Survey';
export const siteMapH1 = 'Mapa do site';
export const siteMapDeck = 'Todas as páginas do World Survey, a um link de distância';
export const siteMapPages = ({ n }) => `${n} páginas`;
export const siteMapDesc = ({ lessons, countries, lists, comparisons, languages, currencies, organisations }) => `Todas as páginas do World Survey: os jogos, ${lessons} lições, ${countries} páginas de países, ${lists} listas, ${comparisons} comparações, ${languages} idiomas, ${currencies} moedas e ${organisations} organizações.`;
export const siteMapDescShort = ({ lessons, countries, lists, comparisons }) => `Todas as páginas do World Survey num só lugar: os jogos, ${lessons} lições, ${countries} páginas de países, ${lists} listas e ${comparisons} comparações entre países vizinhos.`;
export const siteMapLead = ({ pages, countries, lessons }) => `Esta página leva a todas as ${pages} páginas do World Survey: uma página para cada um dos ${countries} países, os jogos e os quizzes por região, as ${lessons} lições do curso de campo, as listas, as comparações entre países vizinhos e as páginas de idiomas, moedas e organizações internacionais.`;
export const siteMapLeadShort = ({ pages, countries, lessons }) => `Esta página leva a todas as ${pages} páginas do World Survey: uma página para cada um dos ${countries} países, os jogos e os quizzes por região, as ${lessons} lições do curso de campo, as listas e as comparações entre países vizinhos.`;
export const siteMapXml = ({ href }) => `Os mecanismos de busca leem a mesma lista em <a href="${href}">sitemap.xml</a>.`;
export const siteMapSection_countries = 'Países, de A a Z';
export const siteMapSection_regions = 'Países por região';
export const siteMapSection_games = 'Jogos';
export const siteMapSection_regionQuizzes = 'Quizzes por região';
export const siteMapSection_course = 'Curso de campo';
export const siteMapSection_lists = 'Listas';
export const siteMapSection_compare = 'Vizinhos comparados';
export const siteMapSection_languages = 'Idiomas';
export const siteMapSection_currencies = 'Moedas';
export const siteMapSection_organisations = 'Organizações internacionais';
export const siteMapHome = 'Início: todos os jogos';
export const siteMapCountries = 'Todos os países, por região';
export const siteMapComparisons = 'Todas as comparações';
export const siteMapLanguages = 'Todos os idiomas, por número de países';
export const siteMapCurrencies = 'Todas as moedas, por número de países';
export const siteMapOrganisations = 'Todas as organizações e seus membros';
export const siteMapLesson = ({ number, lesson }) => `Lição ${number}: ${lesson}`;
