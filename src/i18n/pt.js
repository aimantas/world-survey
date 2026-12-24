// World Survey: o texto do jogo em português. As mesmas chaves de en.js; o contrato é tools/i18n/README.md
// e `node src/i18n/check.mjs` compara os catálogos.
//
// Português do Brasil (o `pt` do CLDR), tratamento por você, ortografia do Acordo de 1990 como se usa no
// Brasil. Onde existe uma forma que também soa bem em Portugal, é ela a escolhida ("num globo", "A bússola
// aponta…", "Procurar"), desde que continue natural no Brasil.
//
// GLOSSÁRIO: uma tradução por termo, a mesma em todo lugar.
//   World Survey          nome do produto; não se traduz. Em frase leva artigo: "o World Survey".
//   survey, surveyed      mapear, mapeado. Um país que você acerta fica "mapeado" e é impresso em cores no
//                         globo. "Mapeado" é o carimbo verde; "Mapeados" é o rótulo do contador;
//                         "mapeamento" é o substantivo ("Mostrar meu mapeamento").
//   sheet, sheet index    folha, índice da folha (o jogo é uma folha de mapa; o índice é a lista de modos).
//   expedition            expedição: "Expedição diária", "Expedição 12".
//   field course          curso de campo. lesson = lição, review = revisão, quiz = quiz.
//   due (review)          a revisar: "3 a revisar", "Nada a revisar".
//   medal                 medalha. Os nomes são títulos curtos no tema da cartografia.
//   streak                sequência (de acertos ou de dias). "Sequência" também é um modo.
//   in a row              seguidas, com número fixo no plural (medalhas: "Cinco seguidas", "Quinze seguidas");
//                         ao lado de um contador que pode ser 0 ou 1, a forma que não flexiona: "sem errar"
//                         ("1 sem errar", "12 sem errar", "Três sem errar"). Para dias, "dias seguidos"
//                         ("4 dias seguidos" é a sequência de dias na faixa da semana).
//   right, miss           acerto / acertar; erro / errar. O carimbo vermelho é "Errou".
//   near miss             por pouco.
//   best, record          recorde ("Recorde 1.200", "Novo recorde", "Recordes").
//   round                 rodada. game, run = partida. score = pontos (rótulo) / pontuação (em frase).
//   pin                   alfinete; drop a pin = espetar um alfinete; o verbo do modo e do título é "Marque".
//   marked, highlighted   destacado ("o país destacado").
//   the reveal            a resposta (o cartão que aparece depois de responder).
//   hint, compass         dica, bússola. globe = globo; 3D relief globe = globo 3D em relevo.
//   facts                 dados. Country page = página do país. Atlas = Atlas.
//   Modos                 Find it = Encontre o país · Name it = Nomeie o país · Flag hunt = Caça à bandeira ·
//                         Flag quiz = Quiz de bandeiras · Flag match = Bandeira certa ·
//                         Flag blitz = Relâmpago · Lookalike flags = Bandeiras gêmeas ·
//                         Capital pin = Marque a capital · Capital quiz = Quiz de capitais ·
//                         Higher or lower = Maior ou menor (botões "Maior" e "Menor") · Streak = Sequência ·
//                         Daily expedition = Expedição diária · Lesson = Lição · Review = Revisão.
//                         Nomes de modo com até 16 letras (17 em "Quiz de bandeiras"): no celular o nome
//                         divide a linha com "Recorde 12.000", que fica sobre a faixa de bandeiras do
//                         cartão, e os dois se sobrepõem se o nome for maior. O cartão de Flag blitz tem a
//                         faixa mais larga (seis bandeiras) e só comporta umas 12 letras: daí "Relâmpago"
//                         ("Bandeiras relâmpago" ficava por baixo do recorde); o h1 da página é
//                         "Relâmpago de bandeiras".
//   Dificuldade           Easy = Fácil, Normal = Normal, Hard = Difícil; Tricky = Traiçoeiro.
//   Patentes              Aprendiz, Auxiliar de campo, Topógrafo, Topógrafo sênior, Cartógrafo-chefe.
//   Medidas               População, Área, PIB (o cartão chama-se "Economia"), Expectativa de vida (o cartão
//                         chama-se "Longevidade", que cabe ao lado do recorde), Densidade / Habitantes por
//                         km², Vizinhos, Misto.
//   Sub-regiões           como em data/names.json (IBGE/ONU): Europa Setentrional, Europa Meridional,
//                         África Setentrional, África Meridional, Ásia Meridional, Sudeste Asiático.
//   Rosa dos ventos       N, NE, L, SE, S, SO, O, NO (leste = L, oeste = O, como nos atlas brasileiros).
//   Botões                no infinitivo ("Começar", "Jogar de novo"); instruções no imperativo ("Toque…").
//   Rótulos curtos        medidos na tela do celular: "Restam" (Time left), "Seq. ×1,5" (Streak ×1.5),
//                         "tempo +194" (time bonus, como "dica −250"), "Compartilhar" (Share result),
//                         "4 dias seguidos" (4-day streak). Não alongar sem conferir a 390 px.
//
// GRAMÁTICA
//   Nomes de países pedem artigo e contração (o Brasil, no Brasil, do Brasil; Portugal, em Portugal):
//   a tabela e as funções estão em ./grammar/pt.js e são usadas aqui sempre que uma frase cita um país,
//   uma capital ou uma região. Nenhum nome de lugar é escrito neste arquivo, fora os que o inglês também
//   escreve (os microestados da medalha, os pares de bandeiras parecidas, "Os 195").
//   O zero vai para o plural ("0 bandeiras"), como se escreve em placar; de resto, Intl.PluralRules('pt').
//   Números, datas e unidades chegam formatados pelo Intl; as listas são do Intl.ListFormat('pt')
//   (ver COMMAS abaixo para as enumerações só com vírgulas).
//   Região: {region} é o id em inglês e {regionName} o nome em português; quando só o id chega (as
//   páginas de região de src/routes.js), o nome sai da tabela REGION.
import {
  articleOf, isPlural, deWord, nomCountry, ofCountry, inCountry, ofCountries,
  capitalArticle, nomCapital, ofCapital, inPlace, capitalise,
} from './grammar/pt.js';

const PLURAL = new Intl.PluralRules('pt');
const one = (n) => n !== 0 && PLURAL.select(n) === 'one';
// "A, B e C"
const AND = new Intl.ListFormat('pt', { style: 'long', type: 'conjunction' });
// "A, B, C": uma enumeração só com vírgulas. Em português o Intl fecha também as listas de unidades com
// "e", o que se confunde com os nomes que já têm "e" ("Trinidad e Tobago e São Vicente e Granadinas",
// "Austrália e Melanésia e Polinésia e Micronésia"); por isso os separadores do Intl viram vírgulas.
const UNITS = new Intl.ListFormat('pt', { style: 'short', type: 'unit' });
const COMMAS = { format: (items) => UNITS.formatToParts(items.map(String)).map((part) => (part.type === 'literal' ? ', ' : part.value)).join('') };
// Países (masculino) e respostas certas (feminino): "Quatro países", "Três sem errar".
const WORDS_M = ['', 'Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez'];
const WORDS_F = ['', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez'];

// As cinco regiões. Onde o jogo manda {regionName}, é esse o nome; as páginas de região só mandam o id
// em inglês, e o nome sai desta tabela.
const REGION = { Europe: 'Europa', Asia: 'Ásia', Africa: 'África', Americas: 'Américas', Oceania: 'Oceania' };
const regionLabel = ({ region, regionName }) => regionName || REGION[region] || region;
const regionPlural = ({ region }) => region === 'Americas';
// "da Europa", "das Américas"
const ofRegion = (v) => `${regionPlural(v) ? 'das' : 'da'} ${regionLabel(v)}`;
// "a Europa", "as Américas"
const theRegion = (v) => `${regionPlural(v) ? 'as' : 'a'} ${regionLabel(v)}`;

// Um recorde chega já formatado ("14", "1"): "1 bandeira", "14 bandeiras".
const flagsWord = (score) => (String(score) === '1' ? 'bandeira' : 'bandeiras');

// O artigo fica fora do negrito e do nome: "do <b>Peru</b>", "o <b>Cairo</b>", "<b>Lima</b>".
const spaced = (word) => (word ? `${word} ` : '');
const boldCapital = (capital) => `${spaced(capitalArticle(capital))}<b>${capital}</b>`;
const capitalOf = ({ country, iso3, capital }) => `A capital ${ofCountry(iso3, country)} é ${boldCapital(capital)}.`;
// O título de uma rodada: o verbo (com o artigo do nome) em tom mais leve, depois o lugar.
const verbHeading = (verb, article, place) => `<span class="place__verb">${verb}${article ? ` ${article}` : ''}</span> ${place}`;

export default {
  // ---------- A folha: cabeçalho, margens, carregamento ----------
  'shell.wordmark': 'World Survey',
  'page.about': 'Sobre esta página',
  'shell.home': 'Página inicial do World Survey',
  'shell.globe': 'Globo interativo',
  'shell.webgl': 'Este jogo precisa do WebGL para desenhar o globo. Tente outro navegador ou ative a aceleração de hardware.',
  'shell.noscript': 'O World Survey é um jogo e precisa de JavaScript.',
  'nav.label': 'Seções',
  'nav.learn': 'Aprender',
  'nav.atlas': 'Atlas',
  'nav.countries': 'Países',
  'nav.medals': 'Medalhas',
  'nav.about': 'Sobre',
  'lang.label': 'Idioma',
  'meter.label': 'Países mapeados',
  'meter.title': 'Mapeados',
  'sound.on': 'Som ligado',
  'sound.off': 'Som desligado',
  'margin.label': 'Margem do mapa',
  'margin.centre': 'Centro da folha · {coords}',
  'legend.mark': 'Sua marca',
  'legend.capital': 'Capital',
  'legend.answer': 'Resposta',
  'legend.boundary': 'Fronteira',
  'units.km': 'Distâncias em quilômetros. Pressione para trocar.',
  'units.mi': 'Distâncias em milhas. Pressione para trocar.',
  'units.under': '< 1 {unit}',
  'compass.label': 'Bússola. Pressione para virar o mapa com o norte para cima.',
  'compass.hinting': 'A bússola aponta para a resposta',
  'compass.here': 'aqui',
  // A leitura da dica sob a bússola: a distância e o rumo, por exemplo "1.240 km NE".
  'compass.readout': '{distance} {direction}',
  // Pontos cardeais: as letras da rosa dos ventos, a leitura da dica e as coordenadas ("54,69°N").
  'compass.n': 'N',
  'compass.ne': 'NE',
  'compass.e': 'L',
  'compass.se': 'SE',
  'compass.s': 'S',
  'compass.sw': 'SO',
  'compass.w': 'O',
  'compass.nw': 'NO',
  'globe.label': 'Globo interativo. Arraste para mover, role ou pince para aproximar, use as setas para deslocar o mapa e as teclas Q e E, ou arraste com o botão direito, para girá-lo.',
  'ocean.pacific': 'Oceano Pacífico',
  'ocean.atlantic': 'Oceano Atlântico',
  'ocean.indian': 'Oceano Índico',
  'ocean.arctic': 'Oceano Ártico',
  'ocean.southern': 'Oceano Antártico',
  'boot.right': 'Folha em impressão',
  'boot.loading': 'Carregando o relevo, as fronteiras e 195 países…',
  'boot.failed.right': 'Falha ao iniciar',
  'boot.failed.globe': 'O globo não conseguiu iniciar neste navegador.',
  'boot.failed.data': 'O globo não conseguiu iniciar neste navegador porque os dados do mapa não foram carregados.',
  'boot.failed.hint': 'Recarregue a página. Se o problema continuar, tente uma versão atual do Chrome, do Safari ou do Firefox com a aceleração de hardware ativada.',
  'toast.medal': 'Medalha conquistada',
  'toast.copied': 'Copiado',
  'toast.resultCopied': 'Resultado copiado para a área de transferência',
  'toast.linkCopied': 'Link copiado',
  'toast.challengeCopied': 'Link do desafio copiado',

  // ---------- Palavras comuns ----------
  'common.sheetIndex': 'Índice da folha',
  'common.best': 'Recorde {score}',
  'common.shareResult': 'Compartilhar',
  'common.start': 'Começar',
  'common.next': 'Avançar',
  // Vem depois de um número que a entrada não vê ("1", "12") e da palavra do aviso de sequência ("Três"):
  // "sem errar" não flexiona, ao contrário de "seguidas" ("1 seguidas").
  'common.inARow': 'sem errar',
  'common.flagOf': ({ country, iso3 }) => `Bandeira ${ofCountry(iso3, country)}`,
  'common.otherModes': 'Outros modos',
  'quit.title': 'Sair da partida?',
  'quit.body': 'Você não poderá retomar esta partida.',
  'quit.stay': 'Continuar',
  'quit.leave': 'Sair',
  'stamp.surveyed': 'Mapeado',
  'stamp.new': 'Novo',
  'stamp.time': 'Tempo',
  'stamp.missed': 'Errou',
  'tag.next': 'A seguir',
  'tag.startHere': 'Comece aqui',
  'tag.seconds': '60 s',
  'tag.tricky': 'Traiçoeiro',
  'tag.globe': 'No globo',
  // "Mundo" é a opção do globo inteiro no seletor de região; as cinco regiões vêm de data/names.json.
  'region.World': 'Mundo',
  'difficulty.easy': 'Fácil',
  'difficulty.normal': 'Normal',
  'difficulty.hard': 'Difícil',

  // ---------- Modos (src/game/modes.js) ----------
  'mode.find.name': 'Encontre o país',
  'mode.find.blurb': 'O nome de um país. Encontre-o no globo.',
  'mode.flags.name': 'Caça à bandeira',
  'mode.flags.blurb': 'Uma bandeira. Ponha o dedo no país dela.',
  'mode.capitals.name': 'Marque a capital',
  'mode.capitals.blurb': 'Uma capital. Espete um alfinete o mais perto que puder.',
  'mode.capitalquiz.name': 'Quiz de capitais',
  'mode.capitalquiz.blurb': 'Um país e quatro capitais. Escolha a certa.',
  'mode.name.name': 'Nomeie o país',
  'mode.name.blurb': 'O globo destaca um país. Diga qual é.',
  'mode.flagmatch.name': 'Bandeira certa',
  'mode.flagmatch.blurb': 'O globo destaca um país. Escolha a bandeira dele.',
  'mode.flagquiz.name': 'Quiz de bandeiras',
  'mode.flagquiz.blurb': 'Uma bandeira e quatro nomes. Escolha o certo.',
  'mode.lookalikes.name': 'Bandeiras gêmeas',
  'mode.lookalikes.blurb': 'Cada resposta errada é uma bandeira quase igual.',
  'mode.flagblitz.name': 'Relâmpago',
  'mode.flagblitz.blurb': 'Sessenta segundos. Nomeie o máximo de bandeiras.',
  'mode.higherlower.name': 'Maior ou menor',
  'mode.higherlower.blurb': 'Dois países, um número. Um palpite errado e acabou.',
  'mode.streak.name': 'Sequência',
  'mode.streak.blurb': 'Rodadas variadas, multiplicador crescente, uma vida só.',
  'mode.daily.name': 'Expedição diária',
  'mode.daily.blurb': 'Cinco rodadas, as mesmas para todos hoje.',
  'mode.lesson.name': 'Lição',
  'mode.lesson.blurb': 'Estude alguns países vizinhos e depois encontre e nomeie cada um.',
  'mode.review.name': 'Revisão',
  'mode.review.blurb': 'Os países que você errou, espaçados para fixar na memória.',
  // Linhas do índice da folha que abrem uma folha de opções.
  'index.capsets.name': 'Capitais',
  'index.capsets.blurb': 'Escolha a capital entre quatro ou espete um alfinete nela.',
  'index.flagsets.name': 'Bandeiras',
  'index.flagsets.blurb': 'Quiz de bandeiras, bandeiras gêmeas, rodada relâmpago de 60 segundos ou caça à bandeira no globo.',
  'index.hlsets.name': 'Maior ou menor',
  'index.hlsets.blurb': 'População, área, PIB, expectativa de vida, densidade ou vizinhos.',
  // Medidas de Maior ou menor.
  'hl.mixed.name': 'Misto',
  'hl.mixed.blurb': 'Uma medida diferente a cada rodada.',
  'hl.population.name': 'População',
  'hl.population.blurb': 'Quem tem mais habitantes?',
  'hl.area.name': 'Área',
  'hl.area.blurb': 'Qual é maior em território?',
  'hl.gdp.name': 'Economia',
  'hl.gdp.blurb': 'Qual tem o maior PIB, em dólares americanos?',
  'hl.lifeExpectancy.name': 'Longevidade',
  'hl.lifeExpectancy.blurb': 'Onde se vive mais tempo?',
  'hl.density.name': 'Densidade',
  'hl.density.blurb': 'Onde as pessoas vivem mais apertadas?',
  'hl.neighbours.name': 'Vizinhos',
  'hl.neighbours.blurb': 'Só países que fazem fronteira, com medidas variadas.',
  // O número comparado e como o valor é impresso. {value} é um número formatado. No PIB, "US$" vem antes
  // do valor, com espaço inseparável (\u00a0), como se escreve o dólar americano no Brasil; fica entre
  // aspas simples, não em `template`.
  'stat.population.label': 'População',
  'stat.area.label': 'Área',
  'stat.area.value': '{value} km²',
  'stat.gdp.label': 'PIB',
  'stat.gdp.value': 'US$\u00a0{value}',
  'stat.lifeExpectancy.label': 'Expectativa de vida',
  'stat.lifeExpectancy.value': '{value} anos',
  'stat.density.label': 'Habitantes por km²',
  'stat.density.value': '{value} hab./km²',

  // ---------- Início: o índice da folha ----------
  'home.right': '{date} · nº {number}',
  'home.h1': 'Jogo de geografia: mapeie o mundo',
  'home.daily.done': 'Feita hoje: {score} / {max}',
  'home.daily.blurb': 'Cinco rodadas de países, bandeiras e capitais.',
  'home.week.none': 'Ainda sem sequência',
  // Ao lado da faixa da semana cabem uns 16 caracteres: "4 dias seguidos", não "Sequência de 4 dias".
  'home.week.days': ({ days }) => (one(days) ? `${days} dia seguido` : `${days} dias seguidos`),
  'home.week.keep': ({ days }) => `${one(days) ? `${days} dia seguido` : `${days} dias seguidos`} · jogue hoje para manter`,
  'home.week.start': 'Jogue hoje para começar uma sequência',
  'home.learn.label': 'Aprender',
  'home.course.name': 'Curso de campo',
  'home.course.next': ({ number, name, countries }) => `Lição ${number} · ${name}: ${COMMAS.format(countries)}`,
  'home.course.done': 'Todas as lições concluídas. Abra o curso para repetir alguma.',
  'home.review.label': ({ count }) => `Revisar ${count} ${one(count) ? 'país pendente' : 'países pendentes'}`,
  'home.review.title': 'Revisão',
  'home.review.due': '{count} a revisar',
  'home.region': 'Região',
  'home.difficulty': 'Dificuldade',
  'home.modes.label': 'Modos de jogo',
  'home.hint.find': 'Toque no país',
  'home.hint.name': 'Que país é esse?',
  'home.hint.capsets': 'Escolha ou marque',
  'home.hint.flagsets': '{count} jogos',
  'home.hint.hlsets': 'Compare os países',
  'home.hint.streak': 'Uma vida, jogos mistos',
  'home.motion.pause': 'Pausar o globo e as bandeiras',
  'home.motion.resume': 'Retomar a animação do globo e das bandeiras',
  'home.countries.label': 'Páginas dos países',
  'home.countries.name': 'Países de A a Z',
  'home.countries.pages': '{count} páginas',
  'home.more.label': 'Mais',
  'home.more.course': 'Curso',
  'home.more.atlas': 'Atlas',
  'home.more.countries': 'Países',
  'home.more.lists': 'Listas',
  'home.more.medals': 'Medalhas',
  'home.more.about': 'Sobre',
  'home.more.sitemap': 'Mapa do site',
  'home.more.install': 'Instalar',
  'home.more.iphone': 'App para iPhone',
  'appBanner.label': 'App para iPhone',
  'appBanner.kicker': 'Já na App Store',
  'appBanner.title': 'World Survey para iPhone: o mesmo globo, no seu bolso.',
  'appBanner.cta': 'Baixar o app',
  'appBanner.badge': 'Baixar na',
  'appBanner.close': 'Fechar',

  // ---------- Folhas de opções: Bandeiras, Capitais, Maior ou menor ----------
  'chooser.flags.left': 'Bandeiras',
  'chooser.capitals.left': 'Capitais',
  'chooser.higherlower.left': 'Maior ou menor',
  'chooser.higherlower.right': 'Um erro encerra a partida',
  'chooser.bestFlags': ({ score }) => `Recorde ${score} ${flagsWord(score)}`,
  'chooser.bestInARow': 'Recorde {score} sem errar',
  'chooser.flags.note': 'A região e a dificuldade vêm do índice da folha. Bandeiras gêmeas usa sempre o mundo inteiro.',
  'chooser.capitals.note': ({ learnUrl }) => `A região e a dificuldade vêm do índice da folha. Ainda não conhece as capitais? O <a href="${learnUrl}">curso de campo</a> ensina cada capital junto com o país.`,
  'chooser.higherlower.note': 'Os números são os mais recentes publicados pelo Banco Mundial, por isso os anos podem ser diferentes entre dois países; o ano aparece abaixo de cada valor.',

  // ---------- Durante a rodada ----------
  'play.title.expedition': 'Expedição {number}',
  'play.title.higherlower': 'Maior ou menor · {measure}',
  'play.cell.round': 'Rodada',
  'play.cell.score': 'Pontos',
  'play.cell.inARow': 'Seguidas',
  'play.cell.streak': 'Sequência',
  // Rótulos de células estreitas: "Sequência ×1,5" e "Tempo restante" quebravam em duas linhas no celular.
  // "Restam" lê-se com o número abaixo: "Restam 13,8".
  'play.cell.streakTimes': 'Seq. ×{multiplier}',
  'play.cell.timeLeft': 'Restam',
  'play.cell.time': 'Tempo',
  'play.streak.label': 'Sequência de {count}',
  'play.flag.alt': 'Uma bandeira nacional',
  // Os dois títulos de pergunta: o span é o verbo, impresso mais leve que o nome do lugar. O artigo do
  // nome fica junto do verbo: "Encontre o" + "Peru", "Encontre" + "Portugal".
  'play.find.heading': ({ country, iso3 }) => verbHeading('Encontre', articleOf(iso3), country),
  'play.find.hint': 'Toque no país no globo. Arraste para girar, pince ou role para aproximar.',
  'play.flags.lede': 'De que país é esta bandeira?',
  'play.flags.hint': 'Toque no país dela no globo.',
  'play.lookalikes.lede': 'Cuidado: as outras são quase iguais.',
  'play.capitals.heading': ({ capital }) => verbHeading('Marque', capitalArticle(capital), capital),
  'play.capitals.hint': 'Toque no ponto exato; quanto mais perto, mais pontos.',
  'play.capitals.hintCountry': ({ country, iso3 }) => `Capital ${ofCountry(iso3, country)}. Toque no ponto exato; quanto mais perto, mais pontos.`,
  // A pergunta ocupa duas linhas: a frase e, como título, o país. A preposição já sai com o artigo do
  // país: "Qual é a capital do" + "Peru?", "Qual é a capital de" + "Portugal?".
  'play.capitalquiz.lede': ({ iso3 }) => `Qual é a capital ${deWord(iso3)}`,
  'play.capitalquiz.heading': '{country}?',
  'play.name.lede': 'Que país está destacado?',
  'play.name.placeholder': 'Digite um país',
  'play.name.inputLabel': 'Nome do país',
  'play.name.typedHint': 'Escolha na lista ou pressione <kbd>Enter</kbd>.',
  'play.flagmatch.lede': 'Escolha a bandeira do país destacado.',
  'play.flagmatch.option': 'Bandeira {number}',
  'play.hl.question': ({ measure, country, iso3 }) => `${measure}: maior ou menor ${inCountry(iso3, country)}?`,
  'play.hl.vs': 'vs',
  'play.hl.more': 'Maior',
  'play.hl.less': 'Menor',
  'play.hl.totalArea': 'área total',
  'play.hl.yearSource': '{year}, Banco Mundial',
  'play.hl.right': 'Acertou.',
  'play.hl.wrong': 'Desta vez, não.',
  // {a} e {b} são países, {ratio} um número como 3,4, {percent} uma porcentagem formatada como 12%.
  'play.hl.times': ({ a, aIso3, b, bIso3, ratio }) => `${capitalise(inCountry(aIso3, a))}, o valor é ${ratio}× o ${ofCountry(bIso3, b)}.`,
  'play.hl.higher': ({ a, aIso3, b, bIso3, percent }) => `${capitalise(inCountry(aIso3, a))}, o valor é ${percent} maior que ${inCountry(bIso3, b)}.`,
  'play.hl.lower': ({ a, aIso3, b, bIso3, percent }) => `${capitalise(inCountry(aIso3, a))}, o valor é ${percent} menor que ${inCountry(bIso3, b)}.`,
  'play.hint.button': 'Dica da bússola',
  'play.hint.used': 'A bússola indica o caminho',
  'play.seeResults': 'Ver resultados',
  // Veredictos depois de uma resposta. {distance} é uma distância formatada com a unidade, como "1.240 km".
  'play.verdict.capitalquiz.right': ({ capital, country, iso3 }) => `${capitalise(boldCapital(capital))} é a capital ${ofCountry(iso3, country)}.`,
  'play.verdict.capitalquiz.timeout': (v) => `O tempo acabou. ${capitalOf(v)}`,
  'play.verdict.capitalquiz.wrong': (v) => `${capitalise(nomCapital(v.pickedCapital))} é a capital ${ofCountry(v.pickedIso3, v.pickedCountry)}. ${capitalOf(v)}`,
  'play.verdict.capitalquiz.answer': (v) => capitalOf(v),
  'play.verdict.capitals.timeout': ({ capital }) => `O tempo acabou. O triângulo marca ${nomCapital(capital)}.`,
  'play.verdict.capitals.landed': ({ distance, capital }) => `Seu alfinete caiu a <span class="off">${distance}</span> ${ofCapital(capital)}.`,
  'play.verdict.flag': ({ country, iso3 }) => `É a bandeira ${deWord(iso3)} <b>${country}</b>.`,
  'play.verdict.right': '<b>{country}</b>: acertou de primeira.',
  'play.verdict.timeout': 'O tempo acabou. Veja onde fica.',
  'play.verdict.pickedOff': ({ picked, pickedIso3, distance }) => `Você escolheu ${spaced(articleOf(pickedIso3))}<b>${picked}</b>, a <span class="off">${distance} de distância</span>.`,
  'play.verdict.picked': ({ picked, pickedIso3, country, iso3 }) => `Você escolheu ${spaced(articleOf(pickedIso3))}<b>${picked}</b>. ${isPlural(iso3) ? 'Eram' : 'Era'} ${nomCountry(iso3, country)}.`,
  'play.verdict.water': 'Você tocou em mar aberto, a <span class="off">{distance} de distância</span>.',
  'play.compare.answer': 'a resposta',
  'play.compare.pick': 'sua escolha',
  // A nota sob os pontos de uma rodada; as partes são unidas por " · ".
  'play.points.noAnswer': 'sem resposta',
  'play.points.none': 'sem pontos',
  'play.points.streak': 'sequência ×{multiplier}',
  'play.points.timeBonus': 'tempo +{points}',
  'play.points.nearMiss': 'por pouco',
  'play.points.hint': 'dica −{cost}',

  // ---------- Resultados ----------
  'rank.0': 'Aprendiz',
  'rank.1': 'Auxiliar de campo',
  'rank.2': 'Topógrafo',
  'rank.3': 'Topógrafo sênior',
  'rank.4': 'Cartógrafo-chefe',
  // O resumo é uma série de frases curtas, unidas por um espaço.
  'results.rightBeforeMiss': ({ right }) => `${right} ${one(right) ? 'acerto' : 'acertos'} antes do primeiro erro.`,
  'results.rightFirstTime': 'Acertou {right} de {total} de primeira.',
  'results.right': 'Acertou {right} de {total}.',
  'results.challenge.beat': ({ points }) => `Você superou o desafio por ${points} ${points === '1' ? 'ponto' : 'pontos'}.`,
  'results.challenge.level': 'Empate com o desafio: {points} pontos.',
  'results.challenge.short': ({ points }) => (points === '1' ? 'Faltou 1 ponto para alcançar o desafio.' : `Faltaram ${points} pontos para alcançar o desafio.`),
  'results.newCountries': ({ count }) => (one(count) ? `${count} novo país impresso no seu mapa.` : `${count} novos países impressos no seu mapa.`),
  'results.previousBest': 'Recorde anterior: {score}.',
  'results.lessonAdded': 'Lição adicionada ao seu curso.',
  'results.avgDistance': 'Distância média: {distance}.',
  'results.avgMiss': 'Erro médio: {distance}.',
  'results.avgAnswer': 'Tempo médio de resposta: {seconds} s.',
  'results.bestStreak': 'Melhor sequência: {streak}.',
  'results.newBest': 'Novo recorde',
  'results.complete': 'Concluída',
  'results.score.inARow': '{score} <small>sem errar</small>',
  'results.score.daily': '{score} <small>/ {max}</small>',
  'results.row.higherlower': '{measure} vs {country}',
  'results.row.secondTry': 'segunda tentativa',
  'results.playAgain': 'Jogar de novo',
  'results.repeatLesson': 'Repetir lição',
  'results.repeat': 'Repetir',
  'results.practise': ({ count }) => (one(count) ? 'Praticar o que você errou' : `Praticar os ${count} que você errou`),
  'results.practise.short': ({ count }) => (one(count) ? 'Praticar o erro' : `Praticar ${count} erros`),
  'results.challenge.link': ({ count }) => `Desafiar um amigo com estes ${count === 10 ? 'dez' : count} países`,
  'practice.title': 'Prática',
  'practice.side': ({ count }) => `${count} ${one(count) ? 'erro' : 'erros'}`,
  'practice.done': 'Concluída',
  'challenge.beat': 'Supere {score}',
  // O que o link de desafio diz ao ser compartilhado; o link vem depois do texto. Num jogo no mundo
  // inteiro, {region} é World e {regionName} vem vazio.
  'challenge.share': ({ score, mode, regionName, count }) => `Fiz ${score} pontos em ${mode}${regionName ? ` · ${regionName}` : ''} no World Survey. Os mesmos ${count} países para você:`,
  // O resultado diário como é compartilhado: quatro linhas, a grade de quadrados coloridos na terceira.
  'daily.share': 'World Survey · Expedição {number}\n{score} / {max}\n{grid}\n{url}',
  'streak.banner': ({ count }) => (count <= 10 ? WORDS_F[count] : String(count)),

  // ---------- Relâmpago (Flag blitz) ----------
  'blitz.hint': 'Nomeie o máximo de bandeiras que conseguir. Cada acerto acende o país no globo; cada erro custa três segundos. As teclas <kbd>1</kbd>–<kbd>4</kbd> também funcionam.',
  'blitz.best': ({ score }) => `Seu recorde aqui: ${score} ${flagsWord(score)}.`,
  'blitz.noRecord': 'Ainda não há recorde aqui.',
  'blitz.start': 'Iniciar o cronômetro',
  'blitz.ready': 'Prepare-se',
  'blitz.cell.named': 'Acertos',
  'blitz.cell.streak': 'Sequência',
  'blitz.cell.missed': 'Erros',
  'blitz.penalty': '−3 s',
  'blitz.timesUp': '{regionName} · tempo esgotado',
  'blitz.score': ({ count, score }) => `${score} <small>${one(count) ? 'bandeira' : 'bandeiras'}</small>`,
  'blitz.line': ({ named, missed, seconds }) => `Acertos: ${named}; erros: ${missed}${missed ? ` (${seconds} segundos perdidos)` : ''}.`,
  'blitz.newOnMap': ({ count }) => (one(count) ? `${count} novo no seu mapa.` : `${count} novos no seu mapa.`),
  'blitz.again': 'Mais uma vez',

  // ---------- Curso de campo, lições, revisão ----------
  'learn.left': 'Curso de campo',
  'learn.right': '{done} / {total} lições',
  'learn.h2': 'Conheça o mundo',
  'learn.hint': 'Os 195 países em {total} lições curtas. Estude alguns vizinhos com suas bandeiras e capitais e depois encontre e nomeie cada um no globo.',
  'learn.continue': 'Continuar · Lição {number}',
  'learn.start': 'Começar · Lição {number}',
  'learn.complete': 'Curso concluído: todas as lições feitas.',
  'learn.region.blurb': ({ count, groups }) => `${count} países · ${COMMAS.format(groups)}`,
  'learn.review': ({ count, reviewUrl }) => `Antes da próxima lição, <a href="${reviewUrl}">revise ${count} ${one(count) ? 'país' : 'países'}</a> que você errou.`,
  'learn.region.hint': (v) => `Os ${v.count} países ${ofRegion(v)} em ${v.lessons} lições. Siga a ordem ou comece por onde quiser.`,
  'learn.region.try': (v) => `Já conhece todos? Experimente o <a href="${v.findUrl}">quiz do mapa ${ofRegion(v)}</a> ou o <a href="${v.flagquizUrl}">quiz de bandeiras</a>.`,
  'lesson.left': 'Lição {number} de {total}',
  'lesson.hint': ({ count }) => `${(count <= 8 && WORDS_M[count]) || count} países, cerca de dois minutos. Estude cada um e depois encontre e nomeie todos. O país que você errar é perguntado de novo antes do fim da lição.`,
  'lesson.best': 'Seu recorde: {right} de {total} de primeira.',
  'lesson.skip': 'Ir direto ao quiz',
  'lesson.study': 'Estudo {step} / {total}',
  'lesson.back': 'Voltar',
  'lesson.startQuiz': 'Começar o quiz',
  'lesson.announce': '{country}. Capital: {capital}.',
  'lesson.capitalUnknown': 'desconhecida',
  'lesson.quiz': 'Quiz',
  'lesson.complete': 'Lição concluída',
  'lesson.nextLesson': 'Próxima lição',
  'lesson.course': 'Curso',
  'lesson.number': 'Lição {number}',
  // Uma frase que situa o país. {where} é a sub-região ou a região, {neighbours} uma lista de nomes de
  // países (no máximo quatro), {more} quantos vizinhos faltam na lista.
  'lesson.where.island': ({ where, whereId, capital }) => `Um país insular ${inPlace(where, whereId)}. A capital é ${nomCapital(capital)}.`,
  'lesson.where.noBorders': ({ where, whereId, capital }) => `Um país ${inPlace(where, whereId)} sem fronteiras terrestres. A capital é ${nomCapital(capital)}.`,
  'lesson.where.next': ({ where, whereId, neighbours, neighbourIso3, more, capital }) =>
    `${capitalise(inPlace(where, whereId))}, ao lado ${AND.format([...ofCountries(neighbourIso3, neighbours), ...(more > 0 ? [`de mais ${more} ${one(more) ? 'país' : 'países'}`] : [])])}. A capital é ${nomCapital(capital)}.`,
  'review.left': 'Revisão',
  'review.nothingDue': 'Nada a revisar',
  'review.h2': 'Tudo em dia',
  'review.empty.due': 'Não há nada a revisar agora.',
  'review.empty.none': 'Ainda não há nada a revisar.',
  'review.empty.rule': 'Um país que você erra volta para cá na hora, e de novo depois de um dia, de três dias e de duas semanas, até ficar na memória.',
  'review.side': '{count} a revisar',
  'review.done': 'Revisão feita',
  'review.more': 'Revisar mais {count}',
  // Grupos de lições (src/game/course.js). Um grupo ensinado em várias lições é numerado: "Europa Ocidental 2".
  'course.lesson': '{group} {part}',
  'course.group.western-europe': 'Europa Ocidental',
  'course.group.northern-europe': 'Europa Setentrional',
  'course.group.southern-europe': 'Europa Meridional',
  'course.group.central-europe': 'Europa Central',
  'course.group.southeast-europe': 'Sudeste da Europa',
  'course.group.eastern-europe': 'Europa Oriental',
  'course.group.eastern-asia': 'Ásia Oriental',
  'course.group.south-eastern-asia': 'Sudeste Asiático',
  'course.group.southern-asia': 'Ásia Meridional',
  'course.group.central-asia': 'Ásia Central',
  'course.group.western-asia': 'Ásia Ocidental',
  'course.group.northern-africa': 'África Setentrional',
  'course.group.western-africa': 'África Ocidental',
  'course.group.middle-africa': 'África Central',
  'course.group.eastern-africa': 'África Oriental',
  'course.group.southern-africa': 'África Meridional',
  'course.group.north-and-central-america': 'América do Norte e Central',
  'course.group.caribbean': 'Caribe',
  'course.group.south-america': 'América do Sul',
  'course.group.australia-and-melanesia': 'Austrália e Melanésia',
  'course.group.polynesia-and-micronesia': 'Polinésia e Micronésia',
  'course.group.more-countries': 'Mais países',

  // ---------- Atlas ----------
  'atlas.left': 'Atlas',
  'atlas.visited': ({ count }) => `${count} ${one(count) ? 'visitado' : 'visitados'}`,
  'atlas.h2': 'Atlas do mundo',
  'atlas.hint': 'Toque num país no globo, procure-o ou explore por região.',
  'atlas.search': 'País, capital ou região',
  'atlas.tabs': 'Explorar os países',
  'atlas.tab.regions': 'Por região',
  'atlas.tab.az': 'De A a Z',
  'atlas.countries': '{count} países',
  'atlas.kind.region': 'Região',
  'atlas.kind.subregion': 'Sub-região',
  'atlas.topics': ({ listsUrl, languagesUrl, currenciesUrl, organisationsUrl, compareUrl }) => `Por tema: <a href="${listsUrl}">listas e rankings</a>, <a href="${languagesUrl}">idiomas</a>, <a href="${currenciesUrl}">moedas</a>, <a href="${organisationsUrl}">organizações</a> e <a href="${compareUrl}">comparações</a>.`,
  'atlas.page.index': 'Todos os países numa página',
  'atlas.page.area': 'Mapa, tabela e dados',
  'atlas.page.country': 'Ler a página do país',
  'atlas.row.page': 'Página',
  'atlas.row.pageOf': 'Página do país: {country}',
  'atlas.previous': 'Anterior: {country}',
  'atlas.following': 'Próximo: {country}',
  'atlas.showAll': 'Mostrar todos os países em cores',
  'atlas.showSurvey': 'Mostrar meu mapeamento',
  // O título e a linha acima do nome no cartão do atlas fazem a pergunta que se digita na busca:
  // "Onde fica o Brasil?", "Onde fica Portugal?", "Onde ficam os Estados Unidos?".
  'atlas.title': ({ country, iso3 }) => `Onde ${isPlural(iso3) ? 'ficam' : 'fica'} ${nomCountry(iso3, country)}? Mapa num globo 3D · World Survey`,
  'atlas.where': ({ country, iso3 }) => `Onde ${isPlural(iso3) ? 'ficam' : 'fica'} ${nomCountry(iso3, country)}?`,
  'atlas.territory': 'Território',
  'atlas.record': ({ answered, right, surveyed }) => `Você já respondeu ${answered} ${one(answered) ? 'vez' : 'vezes'}: ${right} ${one(right) ? 'acerto' : 'acertos'}. ${surveyed ? 'Mapeado.' : 'Ainda não mapeado.'}`,
  'atlas.notAsked': 'Ainda não foi perguntado.',
  'atlas.notInGame': 'Não é um dos 195 países do jogo, por isso nunca é perguntado.',

  // ---------- O cartão de dados ----------
  'facts.capital': 'Capital',
  'facts.population': 'População',
  'facts.area': 'Área',
  'facts.area.value': '{value} km²',
  'facts.lifeExpectancy': 'Expectativa de vida',
  'facts.lifeExpectancy.value': '{value} anos',
  'facts.gdp': 'PIB',
  'facts.gdp.value': 'US$\u00a0{value}',
  'facts.languages': 'Idiomas',
  'facts.yearSource': '{year}, Banco Mundial',
  // O título sobre os vizinhos de um país: contam-se os países soberanos e, à parte, os territórios.
  'facts.borders': ({ countries, territories }) => {
    const parts = [];
    if (countries) parts.push(countries === 1 ? 'um país' : `${countries} países`);
    if (territories) parts.push(territories === 1 ? 'um território' : `${territories} territórios`);
    return parts.length ? `Fronteiras: ${parts.join(' e ')}` : 'Fronteiras';
  },
  'facts.borders.islandNation': 'Nenhuma. É um país insular.',
  'facts.borders.island': 'Nenhuma. É uma ilha.',
  'facts.borders.none': 'Sem fronteiras terrestres.',
  'facts.more': 'Mais dados',
  'facts.fewer': 'Menos dados',
  'facts.entry': 'Página do país',
  'facts.entry.title': ({ country, iso3 }) => `Ler a página ${ofCountry(iso3, country)}`,

  // ---------- Página de medalhas ----------
  'medals.left': 'Medalhas',
  'medals.right': '{earned} / {total} conquistadas',
  'medals.h2': '{done} de {total} mapeados',
  'medals.hint': 'Os países que você acertou são impressos em cores no seu globo. Cada erro reduz o domínio de um país, e ele volta a aparecer com mais frequência.',
  'medals.games': 'Partidas',
  'medals.accuracy': 'Precisão',
  'medals.bestStreak': 'Melhor sequência',
  'medals.course': 'Curso de campo',
  'medals.course.value': '<span class="num">{done} / {total}</span> lições',
  'medals.days': 'Dias seguidos',
  'medals.fastest': 'Acerto mais rápido',
  'medals.fastest.value': '{seconds} s',
  'medals.bestScores': 'Recordes',
  'medals.units.km': 'As distâncias aparecem em quilômetros.',
  'medals.units.mi': 'As distâncias aparecem em milhas.',
  'medals.units.toKm': 'Mudar para quilômetros',
  'medals.units.toMi': 'Mudar para milhas',
  'medals.saved': 'O progresso fica salvo apenas neste navegador.',
  'medals.erase': 'Apagar meu progresso',
  'medals.erase.confirm': 'Toque de novo para apagar tudo',
  // Como um recorde de Maior ou menor nomeia a medida na lista de recordes.
  'medals.record.mixed': 'misto',
  'medals.record.population': 'população',
  'medals.record.area': 'área',
  'medals.record.gdp': 'PIB',
  'medals.record.lifeExpectancy': 'expectativa de vida',
  'medals.record.density': 'densidade',
  'medals.record.neighbours': 'vizinhos',
  // As medalhas (src/game/achievements.js).
  'medal.first.name': 'Primeiro marco',
  'medal.first.text': 'Acerte sua primeira resposta.',
  'medal.streak5.name': 'Cinco seguidas',
  'medal.streak5.text': 'Cinco respostas certas seguidas.',
  'medal.streak10.name': 'Dez seguidas',
  'medal.streak10.text': 'Dez respostas certas seguidas.',
  'medal.streak25.name': 'Longa travessia',
  'medal.streak25.text': 'Vinte e cinco respostas certas seguidas.',
  'medal.quick.name': 'Gatilho rápido',
  'medal.quick.text': 'Uma resposta certa em menos de dois segundos.',
  'medal.perfect.name': 'Folha limpa',
  'medal.perfect.text': 'Termine uma partida de dez rodadas sem errar.',
  'medal.pin25.name': 'Ponto estimado',
  'medal.pin25.text': 'Marque uma capital com erro de até 25 km.',
  'medal.micro.name': 'Caça-microestados',
  'medal.micro.text': 'Encontre a Cidade do Vaticano, Mônaco, San Marino, Liechtenstein, Andorra, Malta, Nauru ou Tuvalu.',
  'medal.island10.name': 'De ilha em ilha',
  'medal.island10.text': 'Mapeie dez países insulares.',
  'medal.hl15.name': 'Estatístico',
  'medal.hl15.text': 'Quinze seguidas em Maior ou menor.',
  'medal.survey50.name': 'Cinquenta mapeados',
  'medal.survey50.text': 'Mapeie 50 países.',
  'medal.survey100.name': 'Cem mapeados',
  'medal.survey100.text': 'Mapeie 100 países.',
  'medal.survey195.name': 'O mundo inteiro',
  'medal.survey195.text': 'Mapeie todos os 195 países.',
  'medal.region.name': 'Região completa',
  'medal.region.text': 'Mapeie todos os países de uma região.',
  'medal.daily7.name': 'Sete expedições',
  'medal.daily7.text': 'Jogue a expedição diária em sete dias diferentes.',
  'medal.days3.name': 'Três dias seguidos',
  'medal.days3.text': 'Jogue três dias seguidos.',
  'medal.days7.name': 'Uma semana em campo',
  'medal.days7.text': 'Jogue sete dias seguidos.',
  'medal.lesson1.name': 'Primeira lição',
  'medal.lesson1.text': 'Conclua uma lição do curso de campo.',
  'medal.lesson10.name': 'Dez lições',
  'medal.lesson10.text': 'Conclua dez lições do curso de campo.',
  'medal.course.name': 'Curso concluído',
  'medal.course.text': 'Conclua todas as lições do curso de campo.',

  // ---------- Sobre ----------
  'about.left': 'Sobre',
  'about.intro': 'Todas as perguntas são respondidas no globo: encontre o país, marque a capital, escolha a bandeira, adivinhe qual país tem mais habitantes. Depois de cada resposta, o globo voa até o lugar certo e mostra a que distância você ficou, com os vizinhos do país e alguns dados.',
  'about.review': ({ reviewUrl }) => `Os países que você acerta são impressos em cores no seu próprio globo. Os erros voltam com mais frequência até ficarem na memória, e a <a href="${reviewUrl}">revisão</a> pergunta de novo depois de um dia, de três dias e de duas semanas.`,
  'about.course': ({ learnUrl }) => `Ainda não conhece o mapa? O <a href="${learnUrl}">curso de campo</a> ensina os 195 países em lições curtas de países vizinhos, com suas bandeiras e capitais.`,
  'about.pages': ({ countriesUrl, listsUrl, sitemapUrl }) => `Cada país também tem uma página de referência com mapa, números e vizinhos: <a href="${countriesUrl}">veja os 195</a> ou confira as classificações nas <a href="${listsUrl}">listas</a>. O <a href="${sitemapUrl}">mapa do site</a> leva a todas as páginas.`,
  'about.the195.h': 'Os 195',
  'about.the195': 'O jogo pergunta sobre os 193 Estados-membros da ONU, mais a Cidade do Vaticano e a Palestina. Outros lugares do mapa, como a Groenlândia ou Taiwan, podem ser tocados e têm nome, mas nunca são perguntados.',
  'about.data.h': 'Seus dados',
  'about.data': 'Sem conta, sem anúncios e sem cookies. As pontuações e o progresso ficam no armazenamento local deste navegador.',
  'about.analytics': 'O site conta as visitas às páginas e as partidas concluídas com o Plausible, uma ferramenta de análise sem cookies, para saber quais modos são jogados. Nenhum dado pessoal é registrado, e a contagem é desativada quando seu navegador envia Do Not Track ou Global Privacy Control.',
  'about.sources.h': 'Fontes',
  // Depois do nome de uma fonte: a licença e o dia em que os dados foram obtidos.
  'about.source': '· {licence} · dados obtidos em {date}',
  'about.licences': 'Os dados dos países são derivados do world-countries, sob a <a href="https://opendatacommons.org/licenses/odbl/1-0/" rel="noopener" target="_blank">Open Database License</a>; os números do Banco Mundial são usados sob a licença <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener" target="_blank">CC BY 4.0</a>.',
  'about.years': 'População, PIB e expectativa de vida são os valores mais recentes publicados pelo Banco Mundial, por isso os anos variam de um país para outro. As fronteiras seguem o Natural Earth, que mostra os limites de fato; elas não representam uma posição sobre nenhuma disputa.',
  'about.type': 'Desenhado com three.js (MIT). Tipografia: Archivo, Source Serif 4 e JetBrains Mono, sob a SIL Open Font License.',
  'about.madeBy': 'Feito por <a href="https://aimantas.com/" rel="noopener">Aimantas</a>.',
  'about.open': ({ repoUrl }) => `O código-fonte é aberto e está no <a href="${repoUrl}" rel="noopener">GitHub</a>, junto com o pipeline de dados. Quando uma fonte está errada, a correção é registrada com data e motivo e fica guardada ao lado dos dados.`,
  'about.contact': ({ privacyUrl }) => `Dúvidas, correções ou ideias: <a href="mailto:hello@aimantas.com">hello@aimantas.com</a>. Como o site trata os dados: <a href="${privacyUrl}">privacidade</a>.`,

  // ---------- A página que não está no mapa (404.html) ----------
  'notfound.title': 'Fora do mapa · World Survey',
  'notfound.lede': 'Esta página não está no mapa',
  'notfound.h1': 'Fora da folha',
  'notfound.text': 'O endereço não corresponde a nenhuma página daqui. O jogo e as páginas dos países estão a um toque de distância.',
  'notfound.play': 'Jogar World Survey',
  'notfound.learn': 'Aprender',
  'notfound.countries': 'Países',
  'notfound.lists': 'Listas',
  'notfound.sitemap': 'Mapa do site',

  // ---------- Rotas (src/routes.js): título, descrição, h1 e introdução de cada página do jogo ----------
  'route.home.title': 'Jogo de geografia: países, bandeiras e capitais · World Survey',
  'route.home.description': 'Encontre países, marque capitais e reconheça bandeiras num globo 3D em relevo. Grátis, sem cadastro, e seu mapa do mundo se completa conforme você aprende.',
  'route.home.h1': 'Jogo de geografia: mapeie o mundo',
  'route.home.intro': 'Um jogo de geografia jogado num globo 3D em relevo. Todas as respostas são dadas no globo: encontre o país, espete um alfinete na capital, escolha a bandeira. Depois de cada resposta, o globo voa até o lugar certo e mostra a que distância você ficou. Os países que você acerta são impressos em cores no seu próprio mapa.',
  'route.daily.title': 'Expedição diária · World Survey',
  'route.daily.description': 'Cinco rodadas de geografia num globo 3D, as mesmas para todos hoje: encontre um país, uma bandeira, uma capital e mais. Compartilhe a grade do seu resultado.',
  'route.daily.h1': 'Expedição diária',
  'route.daily.intro': 'Cinco rodadas por dia, as mesmas para todos os jogadores: encontrar um país, localizar uma bandeira, marcar uma capital, nomear um país destacado e encontrar um país mais difícil. A pontuação máxima é 5.000, e você pode compartilhar a grade do resultado.',
  'route.find.title': 'Encontre o país: quiz de países num globo 3D · World Survey',
  'route.find.description': 'Aparece o nome de um país; toque nele no globo. Os erros pontuam pela distância, e o globo mostra onde o país fica de verdade. 195 países, cinco regiões.',
  'route.find.h1': 'Encontre o país',
  'route.find.intro': 'Aparece o nome de um país e você toca nele num globo 3D em relevo. Cada acerto vale 1.000 pontos mais um bônus de tempo; quem erra por pouco pontua pela distância até a fronteira, e o globo voa até a resposta com o erro traçado em quilômetros.',
  'route.capitals.title': 'Quiz de capitais do mundo num globo 3D · World Survey',
  'route.capitals.description': 'Espete um alfinete em cada capital. Até 25 km de distância valem 1.000 pontos; quanto mais longe, menos pontos. Aprenda as capitais do mundo num globo 3D.',
  'route.capitals.h1': 'Marque a capital',
  'route.capitals.intro': 'Aparece o nome de uma capital e você espeta um alfinete onde acha que ela fica. Até 25 km de distância valem os 1.000 pontos; a pontuação cai com a distância até zerar aos 2.500 km, e a resposta mostra o ponto exato e a diferença.',
  'route.capitalsHub.title': 'Jogos de capitais do mundo: quiz e alfinete · World Survey',
  'route.capitalsHub.description': 'Duas maneiras de aprender as capitais do mundo: escolha a capital entre quatro nomes ou espete um alfinete nela num globo 3D e veja a que distância ficou.',
  'route.capitalsHub.h1': 'Capitais',
  'route.capitalsHub.intro': 'Dois jogos de capitais. No quiz de capitais, aparece um país e você escolhe a capital dele entre quatro. Em Marque a capital, aparece a cidade e você espeta um alfinete onde acha que ela fica.',
  'route.capitalquiz.title': 'Quiz de capitais: escolha a capital · World Survey',
  'route.capitalquiz.description': 'Aparece um país; escolha a capital dele entre quatro. As opções erradas são capitais da mesma parte do mundo, e o globo voa até a resposta.',
  'route.capitalquiz.h1': 'Quiz de capitais',
  'route.capitalquiz.intro': 'Um país e quatro capitais. Escolha a certa, e o globo voa até o país e marca a capital. Todas as 195 capitais, do fácil ao difícil.',
  'route.name.title': 'Nomeie o país: quiz de geografia · World Survey',
  'route.name.description': 'O globo destaca um país; escolha o nome entre quatro ou digite-o no Difícil. Um jeito rápido de aprender o formato e a posição de cada país.',
  'route.name.h1': 'Nomeie o país',
  'route.name.intro': 'O globo voa até um país destacado e você diz o nome: quatro opções no Fácil e no Normal, digitação com sugestões no Difícil.',
  'route.streak.title': 'Sequência: uma vida e multiplicador crescente · World Survey',
  'route.streak.description': 'Rodadas variadas de geografia com multiplicador de até ×5. Uma resposta errada encerra a partida. Até onde vai a sua sequência?',
  'route.streak.h1': 'Sequência',
  'route.streak.intro': 'Rodadas variadas de encontrar, nomear e reconhecer bandeiras. Cada série de acertos aumenta o multiplicador até ×5; um erro encerra a partida.',
  'route.flagsHub.title': 'Quiz de bandeiras: gêmeas, relâmpago e mais · World Survey',
  'route.flagsHub.description': 'Cinco maneiras de aprender as bandeiras do mundo: quiz clássico, bandeiras gêmeas, rodada relâmpago de 60 segundos e a busca do país de cada bandeira no globo.',
  'route.flagsHub.h1': 'Bandeiras',
  'route.flagsHub.intro': 'Cinco jogos de bandeiras: um quiz clássico com quatro nomes, bandeiras gêmeas, em que cada resposta errada é quase igual à certa, uma rodada relâmpago de 60 segundos e dois modos jogados no globo.',
  'route.flagquiz.title': 'Quiz de bandeiras: adivinhe o país · World Survey',
  'route.flagquiz.description': 'Veja uma bandeira, escolha o país entre quatro nomes e acompanhe o globo voar até ele. As bandeiras de todos os países, do fácil ao difícil.',
  'route.flagquiz.h1': 'Quiz de bandeiras',
  'route.flagquiz.intro': 'Uma bandeira e quatro nomes de países. Escolha o certo, e o globo voa até esse país, com a capital, os vizinhos e os dados dele.',
  'route.lookalikes.title': 'Quiz de bandeiras gêmeas: Chade ou Romênia? · World Survey',
  'route.lookalikes.description': 'Bandeiras que muita gente confunde: Chade e Romênia, Indonésia e Mônaco, Irlanda e Costa do Marfim. Cada resposta errada é quase gêmea, mostrada lado a lado.',
  'route.lookalikes.h1': 'Bandeiras gêmeas',
  'route.lookalikes.intro': 'Vinte e cinco grupos de bandeiras fáceis de confundir. Cada opção errada é uma bandeira parecida, e um erro mostra as duas lado a lado para você aprender a diferença.',
  'route.flagblitz.title': 'Relâmpago de bandeiras: quiz de 60 segundos · World Survey',
  'route.flagblitz.description': 'Nomeie o máximo de bandeiras que conseguir em 60 segundos. Uma resposta errada custa três segundos, e cada acerto acende o país no globo.',
  'route.flagblitz.h1': 'Relâmpago de bandeiras',
  'route.flagblitz.intro': 'Sessenta segundos no cronômetro. Nomeie o máximo de bandeiras que conseguir, escolhendo entre quatro opções; uma resposta errada custa três segundos, e cada acerto acende o país no globo.',
  'route.flags.title': 'Caça à bandeira: encontre o país no globo · World Survey',
  'route.flags.description': 'Aparece uma bandeira; ponha o dedo no país dela num globo 3D. Os erros mostram a distância até a resposta certa.',
  'route.flags.h1': 'Caça à bandeira',
  'route.flags.intro': 'Aparece uma bandeira e você toca no país dela no globo. Quem erra por pouco pontua pela distância, e a resposta mostra onde o país fica de verdade.',
  'route.flagmatch.title': 'Bandeira certa: escolha a do país destacado · World Survey',
  'route.flagmatch.description': 'O globo destaca um país e você escolhe a bandeira dele entre quatro. Aprenda bandeiras e localizações ao mesmo tempo.',
  'route.flagmatch.h1': 'Bandeira certa',
  'route.flagmatch.intro': 'O globo voa até um país destacado e você escolhe a bandeira dele entre quatro opções.',
  'route.hlHub.title': 'Jogo Maior ou menor: estatísticas dos países · World Survey',
  'route.hlHub.description': 'Qual país tem mais habitantes, mais território, uma economia maior ou uma vida mais longa? Maior ou menor com números do Banco Mundial, num globo 3D.',
  'route.hlHub.h1': 'Maior ou menor',
  'route.hlHub.intro': 'Dois países, um número. Escolha uma medida: população, área, PIB, expectativa de vida, densidade ou só países vizinhos. Um palpite errado encerra a partida, e cada valor mostra o ano e a fonte.',
  // Uma página por medida de Maior ou menor: um nome e uma frase para cada, encaixados nos quatro modelos abaixo.
  'route.hl.mixed.name': 'Medidas variadas',
  'route.hl.mixed.blurb': 'Uma medida diferente a cada rodada: população, área, PIB, expectativa de vida ou densidade.',
  'route.hl.population.name': 'População',
  'route.hl.population.blurb': 'Qual país tem mais habitantes? Números de população do Banco Mundial, comparados num globo.',
  'route.hl.area.name': 'Área',
  'route.hl.area.blurb': 'Qual país é maior em território? Área total em quilômetros quadrados, comparada num globo.',
  'route.hl.economy.name': 'Economia',
  'route.hl.economy.blurb': 'Qual país tem o maior PIB em dólares americanos? Números do Banco Mundial, comparados num globo.',
  'route.hl.life-expectancy.name': 'Expectativa de vida',
  'route.hl.life-expectancy.blurb': 'Onde se vive mais tempo? Expectativa de vida ao nascer, segundo o Banco Mundial, comparada num globo.',
  'route.hl.density.name': 'Densidade',
  'route.hl.density.blurb': 'Onde as pessoas vivem mais apertadas? Habitantes por quilômetro quadrado, comparados num globo.',
  'route.hl.neighbours.name': 'Vizinhos',
  'route.hl.neighbours.blurb': 'Só países que fazem fronteira, com medidas variadas. Descubra como os vizinhos se comparam.',
  'route.hl.title': ({ name }) => `Maior ou menor: ${String(name).toLocaleLowerCase('pt')} · World Survey`,
  'route.hl.description': '{blurb} Um palpite errado encerra a partida.',
  'route.hl.h1': 'Maior ou menor: {name}',
  'route.hl.intro': '{blurb} Depois de cada resposta, o jogo mostra quantas vezes o valor do segundo país é maior ou menor.',
  // Quizzes com uma página por região. {region} é o id em inglês (Europe, Asia, Africa, Americas,
  // Oceania), trocado pelo nome em português na tabela REGION; {count} é o número de países da região.
  'route.region.find.title': (v) => `Quiz do mapa ${ofRegion(v)}: encontre os países · World Survey`,
  'route.region.find.description': (v) => `Encontre os ${v.count} países ${ofRegion(v)} num globo 3D em relevo. Toque em cada um; se errar, você vê por quantos quilômetros errou e onde o país fica de verdade.`,
  'route.region.find.h1': (v) => `Quiz do mapa ${ofRegion(v)}`,
  'route.region.find.intro': (v) => `Aparece o nome de um país ${ofRegion(v)} e você toca nele num globo 3D em relevo. A região tem ${v.count} países; cada partida pergunta dez deles, e os que você erra voltam com mais frequência.`,
  'route.region.capitals.title': (v) => `Quiz das capitais ${ofRegion(v)} num globo 3D · World Survey`,
  'route.region.capitals.description': (v) => `Espete um alfinete nas capitais ${ofRegion(v)}: ${v.count} capitais, com pontos conforme a proximidade. O globo mostra o ponto exato e a diferença em quilômetros.`,
  'route.region.capitals.h1': (v) => `Capitais ${ofRegion(v)}`,
  'route.region.capitals.intro': (v) => `Aparece o nome de uma capital ${ofRegion(v)} e você espeta um alfinete onde acha que ela fica. Até 25 km de distância valem os 1.000 pontos, e a resposta traça a distância entre o seu alfinete e a cidade.`,
  'route.region.name.title': (v) => `Quiz de países ${ofRegion(v)} · World Survey`,
  'route.region.name.description': (v) => `O globo destaca um dos ${v.count} países ${ofRegion(v)}; escolha o nome entre quatro ou digite-o no Difícil. Aprenda o formato de cada país e onde ele fica.`,
  'route.region.name.h1': (v) => `Quiz de países ${ofRegion(v)}`,
  'route.region.name.intro': (v) => `O globo voa até um país destacado ${ofRegion(v)} e você diz o nome. As opções erradas são os vizinhos dele, e assim cada rodada ensina quem fica ao lado de quem.`,
  'route.region.flagquiz.title': (v) => `Quiz de bandeiras ${ofRegion(v)} · World Survey`,
  'route.region.flagquiz.description': (v) => `Nomeie as ${v.count} bandeiras ${ofRegion(v)}: uma bandeira e quatro países, e depois o globo voa até o certo. As opções erradas vêm da mesma parte do mundo.`,
  'route.region.flagquiz.h1': (v) => `Quiz de bandeiras ${ofRegion(v)}`,
  'route.region.flagquiz.intro': (v) => `Uma bandeira ${ofRegion(v)} e quatro nomes de países. Escolha o certo e o globo voa até lá, com a capital, os vizinhos e alguns dados.`,
  'route.learn.title': 'Aprenda os países do mundo: 39 lições · World Survey',
  'route.learn.description': 'Um curso gratuito num globo 3D: 39 lições curtas de países vizinhos, com suas bandeiras e capitais. Estude alguns e depois prove no mapa o que aprendeu.',
  'route.learn.h1': 'Curso de campo',
  'route.learn.intro': 'Os 195 países em 39 lições curtas. Cada lição mostra de quatro a seis países vizinhos no globo, com suas bandeiras e capitais, e depois pede que você os encontre e diga os nomes. Um país errado é perguntado de novo antes do fim da lição.',
  'route.learnRegion.title': (v) => `Aprenda os países ${ofRegion(v)} · World Survey`,
  'route.learnRegion.description': (v) => `Aprenda os ${v.count} países ${ofRegion(v)} em lições curtas num globo 3D: onde fica cada um, a bandeira e a capital, alguns vizinhos de cada vez.`,
  'route.learnRegion.h1': (v) => `Conheça ${theRegion(v)}`,
  'route.learnRegion.intro': (v) => `Os ${v.count} países ${ofRegion(v)}, alguns vizinhos de cada vez. Cada lição mostra os países no globo, com suas bandeiras e capitais, e depois confere se você consegue encontrá-los e nomeá-los.`,
  // A página de uma lição: o nome, quantos países ela ensina, os nomes deles.
  'route.lesson.title': ({ name, count }) => `${name}: aprenda ${count} países · World Survey`,
  'route.lesson.description': ({ number, countries }) => `Lição ${number} do curso de campo do World Survey: ${COMMAS.format(countries)}. Estude os países num globo 3D e depois encontre e nomeie cada um.`,
  'route.review.title': 'Revise seus pontos fracos · World Survey',
  'route.review.description': 'Uma revisão curta dos países que você errou, espaçada para fixar na memória. O progresso fica neste navegador.',
  'route.review.h1': 'Revisão',
  'route.review.intro': 'Os países que você errou voltam para cá depois de um dia, depois de três dias e depois de duas semanas. Cada revisão pergunta até dez deles.',
  'route.atlas.title': 'Atlas do mundo: 195 países num globo 3D · World Survey',
  'route.atlas.description': 'Explore os 195 países por região, por sub-região ou de A a Z num globo 3D e abra a página de cada um: mapa, bandeira, capital e dados.',
  'route.atlas.h1': 'Atlas do mundo',
  'route.atlas.intro': 'Os 195 países, agrupados por região e sub-região. Cada um tem uma página com mapa, bandeira, capital, população, área e vizinhos, e o seu lugar no globo 3D.',
  'route.medals.title': 'Seu mapeamento e suas medalhas · World Survey',
  'route.medals.description': 'Os países que você mapeou, seus recordes e as medalhas que conquistou. O progresso fica neste navegador.',
  'route.medals.h1': 'Medalhas',
  'route.medals.intro': 'Seu progresso: países mapeados por região, lições concluídas, recordes, precisão e medalhas. Tudo fica guardado apenas neste navegador.',
  'route.about.title': 'Sobre o World Survey · fontes e créditos',
  'route.about.description': 'Como o World Survey funciona, de onde vêm os dados (Natural Earth, Banco Mundial, world-countries, flag-icons) e como seu progresso é guardado.',
  'route.about.h1': 'Sobre o World Survey',
  'route.about.intro': 'O World Survey é um jogo de geografia num globo 3D em relevo, feito por Aimantas. Dados: Natural Earth, Banco Mundial, world-countries, Wikidata, flag-icons e AWS Terrain Tiles; cada número traz seu ano e sua fonte. Sem conta, sem anúncios, sem cookies; o progresso fica no seu navegador. O código-fonte é aberto e está no GitHub. Dúvidas e correções: hello@aimantas.com.',
};
