// World Survey : le texte du jeu en français (France, vouvoiement). Same keys as en.js; the contract is
// tools/i18n/README.md and `node src/i18n/check.mjs` compares the catalogs.
//
// GLOSSAIRE : one French word per term, used everywhere (the reference pages reuse it).
//   World Survey             World Survey (product name, never translated)
//   survey, to survey        arpenter : « Arpentez le monde », « Arpentez 50 pays »
//   surveyed                 arpenté : the stamp « Arpenté », the meter « Arpentés », « pays arpentés ».
//                            The stamp stays masculine singular: it agrees with « pays », not with the name.
//   my survey                mon arpentage
//   sheet                    la feuille (« Impression de la feuille », « Centre de la feuille »)
//   sheet index              Sommaire (the home list of modes, and the button that goes back to it)
//   expedition               expédition ; Daily expedition = Expédition du jour ; Expedition 12 = Expédition 12
//   field course             Cours de terrain ; lesson = leçon ; quiz = quiz
//   review                   Révision (réviser, « à revoir » for "due")
//   practice (after a game)  Rattrapage (rattraper les pays manqués)
//   medal                    médaille ; earned = obtenue
//   streak (the mode)        Série ; a streak of answers = série ; a streak of days = série de N jours
//   in a row                 d’affilée
//   round                    manche
//   game, run                partie
//   miss (noun)              erreur ; missed = manqué (the stamp « Manqué », « pays manqués »)
//   near miss                manqué de peu
//   pin (noun)               épingle ; to drop a pin = planter une épingle ; to pin a capital = situer
//   your mark                votre repère
//   tap                      toucher
//   measure (Higher or lower) indicateur
//   best (score)             record ; new best = nouveau record
//   country page             fiche pays ; lists = listes ; site map = plan du site
//   Atlas                    Atlas ; Medals = Médailles ; Learn = Apprendre ; About = À propos ; Countries = Pays
//   Mode names               Find it = Trouver le pays · Name it = Nommer le pays · Flag hunt = Chasse au drapeau
//                            Flag quiz = Quiz drapeaux · Flag match = Le bon drapeau · Flag blitz = Drapeaux éclair
//                            Lookalike flags = Drapeaux jumeaux · Capital pin = Situer la capitale
//                            Capital quiz = Quiz capitales · Higher or lower = Plus ou moins · Streak = Série
//                            Daily expedition = Expédition du jour · Lesson = Leçon · Review = Révision
//                            In a sentence a mode name goes between guillemets: « Plus ou moins ».
//   Difficulty               Easy = Facile · Normal = Normal · Hard = Difficile · Tricky = Piégeux
//   Ranks                    Apprenti · Aide de terrain · Arpenteur · Arpenteur confirmé · Cartographe en chef
//   Regions                  Monde · Europe · Asie · Afrique · Amérique · Océanie (names come from data/names.json;
//                            the continent is « l’Amérique » in French, and the word fits the region switch)
//
// TYPOGRAPHIE
//   \u202f (narrow no-break space) before ; ! ?      \u00a0 (no-break space) before : and inside « »
//   \u00a0 between a number and its unit; apostrophe ’; sentence case in headings.
//   Figures, units and dates are printed by Intl for 'fr' (5 000, 25 km), never typed by hand.
//
// GRAMMAIRE
//   A sentence that names a country takes its article and preposition from ./grammar/fr.js, by ISO code:
//   « la capitale du Pérou », « en France », « aux États-Unis », « à Cuba ». Where a form would be doubtful
//   (a capital after « de », an adjective agreed with an article-less name) the sentence is built to need none.
import {
  nomCountry, ofCountry, inCountry, toCountry, nomArticle, ofPlace, inPlace, nomPlace, isPluralPlace, isPluralCountry, upperFirst,
} from './grammar/fr.js';

// Where is France? Where are the United States? The question an atlas view answers, as people type it.
const whereIs = (iso3, country) => `Où se ${isPluralCountry(iso3, country) ? 'trouvent' : 'trouve'} ${nomCountry(iso3, country)}\u202f?`;

const PLURAL = new Intl.PluralRules('fr');
// French counts 0 and 1 as singular: « 0 erreur », « 1 erreur », « 2 erreurs ».
const many = (n) => PLURAL.select(n) !== 'one';
// « A, B et C » and « A, B ou C ». Intl has no plain « A, B, C » for French: its unit list also ends in « et ».
const AND = new Intl.ListFormat('fr', { style: 'long', type: 'conjunction' });
const OR = new Intl.ListFormat('fr', { style: 'long', type: 'disjunction' });
const COMMAS = new Intl.ListFormat('fr', { style: 'short', type: 'unit' });
const WORDS = ['', 'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix'];
// Figures written into a text below, as the game prints them: 5 000, 25 km, 60 s.
const INT = new Intl.NumberFormat('fr', { maximumFractionDigits: 0 });
const int = (n) => INT.format(n);
const unit = (n, name) => new Intl.NumberFormat('fr', { style: 'unit', unit: name, unitDisplay: 'short' }).format(n);
const km = (n) => unit(n, 'kilometer');
const sec = (n) => unit(n, 'second');
// '2026-11-03' -> « 3 novembre 2026 »; anything else is printed as it comes.
const DAY = new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const day = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(String(iso)) ? DAY.format(new Date(`${iso}T12:00:00Z`)) : iso);

const bold = (name) => `<b>${name}</b>`;
const rightAnswers = (n) => `${n} ${many(n) ? 'bonnes réponses' : 'bonne réponse'}`;
// A prompt heading: the verb and the article print lighter than the name. « Trouvez le » Pérou,
// « Trouvez l’ »Italie, « Trouvez » Cuba.
function verbHeading(verb, article, name) {
  const lead = article.trimEnd();
  const elided = lead.endsWith('’');
  return `<span class="place__verb">${verb}${lead ? ` ${lead}` : ''}</span>${elided ? '' : ' '}${name}`;
}
// A region in a sentence. `region` is the English id; the game also passes its French name, the route
// builders pass the id alone and the name then comes from the grammar table.
const ofRegion = ({ region, regionName }) => ofPlace(region, regionName);
const theRegion = ({ region, regionName }) => nomPlace(region, regionName);

export default {
  // ---------- La feuille : en-tête, marges, chargement ----------
  'shell.wordmark': 'World Survey',
  'page.about': 'À propos de cette page',
  'shell.home': 'Accueil de World Survey',
  'shell.globe': 'Globe interactif',
  'shell.webgl': 'Ce jeu a besoin de WebGL pour dessiner le globe. Essayez un autre navigateur ou activez l’accélération matérielle.',
  'shell.noscript': 'World Survey est un jeu et ne fonctionne pas sans JavaScript.',
  'nav.label': 'Rubriques',
  'nav.learn': 'Apprendre',
  'nav.atlas': 'Atlas',
  'nav.countries': 'Pays',
  'nav.medals': 'Médailles',
  'nav.about': 'À propos',
  'lang.label': 'Langue',
  'meter.label': 'Pays arpentés',
  'meter.title': 'Arpentés',
  'sound.on': 'Son activé',
  'sound.off': 'Son coupé',
  'margin.label': 'Marge de la carte',
  'margin.centre': 'Centre de la feuille · {coords}',
  'legend.mark': 'Votre repère',
  'legend.capital': 'Capitale',
  'legend.answer': 'Réponse',
  'legend.boundary': 'Frontière',
  'units.km': 'Distances en kilomètres. Appuyez pour changer.',
  'units.mi': 'Distances en miles. Appuyez pour changer.',
  'units.under': '<\u00a01\u00a0{unit}',
  'compass.label': 'Boussole. Appuyez pour remettre le nord en haut.',
  'compass.hinting': 'La boussole pointe vers la réponse',
  'compass.here': 'ici',
  // « 1 240 km NE »
  'compass.readout': '{distance} {direction}',
  // Points cardinaux : la rose, l’indice (« 1 240 km NE ») et les coordonnées (« 54,69°N »). Ouest = O.
  'compass.n': 'N',
  'compass.ne': 'NE',
  'compass.e': 'E',
  'compass.se': 'SE',
  'compass.s': 'S',
  'compass.sw': 'SO',
  'compass.w': 'O',
  'compass.nw': 'NO',
  'globe.label': 'Globe interactif. Faites glisser pour le déplacer, utilisez la molette ou pincez pour zoomer, les flèches pour le parcourir, Q et E ou un glisser avec le bouton droit pour faire pivoter la carte.',
  'ocean.pacific': 'Océan Pacifique',
  'ocean.atlantic': 'Océan Atlantique',
  'ocean.indian': 'Océan Indien',
  'ocean.arctic': 'Océan Arctique',
  'ocean.southern': 'Océan Austral',
  'boot.right': 'Impression de la feuille',
  'boot.loading': 'Chargement du relief, des frontières et de 195 pays…',
  'boot.failed.right': 'Démarrage impossible',
  'boot.failed.globe': 'Le globe n’a pas pu démarrer dans ce navigateur.',
  'boot.failed.data': 'Le globe n’a pas pu démarrer dans ce navigateur, car les données de la carte ne se sont pas chargées.',
  'boot.failed.hint': 'Rechargez la page. Si le problème persiste, essayez une version récente de Chrome, Safari ou Firefox avec l’accélération matérielle activée.',
  'toast.medal': 'Médaille obtenue',
  'toast.copied': 'Copié',
  'toast.resultCopied': 'Résultat copié dans le presse-papiers',
  'toast.linkCopied': 'Lien copié',
  'toast.challengeCopied': 'Lien du défi copié',

  // ---------- Mots communs ----------
  'common.sheetIndex': 'Sommaire',
  'common.best': 'Record {score}',
  'common.shareResult': 'Partager le résultat',
  'common.start': 'Commencer',
  'common.next': 'Suivant',
  'common.inARow': 'd’affilée',
  'common.flagOf': ({ iso3, country }) => `Drapeau ${ofCountry(iso3, country)}`,
  'common.otherModes': 'Autres modes',
  'quit.title': 'Quitter la partie\u202f?',
  'quit.body': 'Vous ne pourrez pas reprendre cette partie.',
  'quit.stay': 'Continuer',
  'quit.leave': 'Quitter',
  'stamp.surveyed': 'Arpenté',
  'stamp.new': 'Nouveau',
  'stamp.time': 'Trop tard',
  'stamp.missed': 'Manqué',
  'tag.next': 'À suivre',
  'tag.startHere': 'Commencez ici',
  'tag.seconds': sec(60),
  'tag.tricky': 'Piégeux',
  'tag.globe': 'Sur le globe',
  // « Monde » est le choix du globe entier ; les cinq régions viennent de data/names.json.
  'region.World': 'Monde',
  'difficulty.easy': 'Facile',
  'difficulty.normal': 'Normal',
  'difficulty.hard': 'Difficile',

  // ---------- Modes (src/game/modes.js) ----------
  'mode.find.name': 'Trouver le pays',
  'mode.find.blurb': 'Un nom de pays. Trouvez-le sur le globe.',
  'mode.flags.name': 'Chasse au drapeau',
  'mode.flags.blurb': 'Un drapeau. Posez le doigt sur son pays.',
  'mode.capitals.name': 'Situer la capitale',
  'mode.capitals.blurb': 'Une capitale. Plantez votre épingle le plus près possible.',
  'mode.capitalquiz.name': 'Quiz capitales',
  'mode.capitalquiz.blurb': 'Un pays et quatre capitales. Choisissez la bonne.',
  'mode.name.name': 'Nommer le pays',
  'mode.name.blurb': 'Le globe indique un pays. Dites lequel.',
  'mode.flagmatch.name': 'Le bon drapeau',
  'mode.flagmatch.blurb': 'Le globe indique un pays. Choisissez son drapeau.',
  'mode.flagquiz.name': 'Quiz drapeaux',
  'mode.flagquiz.blurb': 'Un drapeau et quatre noms. Choisissez le bon.',
  'mode.lookalikes.name': 'Drapeaux jumeaux',
  'mode.lookalikes.blurb': 'Chaque mauvaise réponse est un drapeau presque identique.',
  'mode.flagblitz.name': 'Drapeaux éclair',
  'mode.flagblitz.blurb': 'Soixante secondes. Nommez un maximum de drapeaux.',
  'mode.higherlower.name': 'Plus ou moins',
  'mode.higherlower.blurb': 'Deux pays, un chiffre. À la première erreur, c’est fini.',
  'mode.streak.name': 'Série',
  'mode.streak.blurb': 'Manches variées, multiplicateur croissant, une seule vie.',
  'mode.daily.name': 'Expédition du jour',
  'mode.daily.blurb': 'Cinq manches, les mêmes pour tous aujourd’hui.',
  'mode.lesson.name': 'Leçon',
  'mode.lesson.blurb': 'Étudiez quelques pays voisins, puis trouvez-les et nommez-les.',
  'mode.review.name': 'Révision',
  'mode.review.blurb': 'Les pays que vous avez manqués, espacés dans le temps pour bien les retenir.',
  // Lignes du sommaire qui ouvrent une feuille de variantes.
  'index.capsets.name': 'Capitales',
  'index.capsets.blurb': 'Choisissez la capitale parmi quatre, ou plantez-y une épingle.',
  'index.flagsets.name': 'Drapeaux',
  'index.flagsets.blurb': 'Quiz, drapeaux jumeaux, 60 secondes chrono, ou le pays du drapeau à trouver sur le globe.',
  'index.hlsets.name': 'Plus ou moins',
  'index.hlsets.blurb': 'Population, superficie, PIB, espérance de vie, densité ou pays voisins.',
  // Indicateurs de « Plus ou moins ».
  'hl.mixed.name': 'Mixte',
  'hl.mixed.blurb': 'Un indicateur différent à chaque manche.',
  'hl.population.name': 'Population',
  'hl.population.blurb': 'Qui compte le plus d’habitants\u202f?',
  'hl.area.name': 'Superficie',
  'hl.area.blurb': 'Lequel est le plus étendu\u202f?',
  'hl.gdp.name': 'Économie',
  'hl.gdp.blurb': 'Lequel a le PIB le plus élevé, en dollars américains\u202f?',
  'hl.lifeExpectancy.name': 'Espérance de vie',
  'hl.lifeExpectancy.blurb': 'Où vit-on le plus longtemps\u202f?',
  'hl.density.name': 'Densité',
  'hl.density.blurb': 'Où vit-on le plus à l’étroit\u202f?',
  'hl.neighbours.name': 'Voisins',
  'hl.neighbours.blurb': 'Uniquement des pays frontaliers, indicateurs variés.',
  // Le chiffre comparé et l’écriture de sa valeur. {value} est un nombre déjà mis en forme.
  'stat.population.label': 'Population',
  'stat.area.label': 'Superficie',
  'stat.area.value': '{value}\u00a0km²',
  'stat.gdp.label': 'PIB',
  'stat.gdp.value': '{value}\u00a0$',
  'stat.lifeExpectancy.label': 'Espérance de vie',
  'stat.lifeExpectancy.value': '{value}\u00a0ans',
  'stat.density.label': 'Habitants au km²',
  'stat.density.value': '{value}\u00a0hab./km²',

  // ---------- Accueil : le sommaire ----------
  'home.right': '{date} · nº {number}',
  'home.h1': 'Jeu de géographie\u00a0: arpentez le monde',
  'home.daily.done': 'Fait aujourd’hui\u00a0: {score} / {max}',
  'home.daily.blurb': 'Cinq manches sur les pays, les drapeaux et les capitales.',
  'home.week.none': 'Pas encore de série',
  'home.week.days': ({ days }) => `Série de ${days} ${many(days) ? 'jours' : 'jour'}`,
  'home.week.keep': ({ days }) => `Série de ${days} ${many(days) ? 'jours' : 'jour'} · jouez aujourd’hui pour la garder`,
  'home.week.start': 'Jouez aujourd’hui pour lancer une série',
  'home.learn.label': 'Apprendre',
  'home.course.name': 'Cours de terrain',
  'home.course.next': ({ number, name, countries }) => `Leçon ${number} · ${name}\u00a0: ${COMMAS.format(countries)}`,
  'home.course.done': 'Toutes les leçons sont faites. Ouvrez le cours pour en refaire une.',
  'home.review.label': ({ count }) => `Révision\u00a0: ${count} pays à revoir`,
  'home.review.title': 'Révision',
  'home.review.due': '{count} à revoir',
  'home.region': 'Région',
  'home.difficulty': 'Difficulté',
  'home.modes.label': 'Modes de jeu',
  'home.hint.find': 'Touchez le pays',
  'home.hint.name': 'Quel est ce pays ?',
  'home.hint.capsets': 'Choix ou épingle',
  'home.hint.flagsets': '{count} jeux',
  'home.hint.hlsets': 'Comparez les pays',
  'home.hint.streak': 'Une vie, défis variés',
  'home.motion.pause': 'Mettre le globe et les drapeaux en pause',
  'home.motion.resume': 'Relancer l’animation du globe et des drapeaux',
  'home.countries.label': 'Fiches pays',
  'home.countries.name': 'Pays de A à Z',
  'home.countries.pages': '{count} fiches',
  'home.more.label': 'Plus',
  'home.more.course': 'Cours',
  'home.more.atlas': 'Atlas',
  'home.more.countries': 'Pays',
  'home.more.lists': 'Listes',
  'home.more.medals': 'Médailles',
  'home.more.about': 'À propos',
  'home.more.sitemap': 'Plan du site',
  'home.more.install': 'Installer',
  'home.more.iphone': 'App iPhone',
  'appBanner.label': 'App iPhone',
  'appBanner.kicker': 'Disponible sur l’App Store',
  'appBanner.title': 'World Survey sur iPhone : le même globe, dans votre poche.',
  'appBanner.cta': 'Télécharger l’app',
  'appBanner.badge': 'Télécharger dans l’',
  'appBanner.close': 'Fermer',

  // ---------- Feuilles de variantes : Drapeaux, Capitales, Plus ou moins ----------
  'chooser.flags.left': 'Drapeaux',
  'chooser.capitals.left': 'Capitales',
  'chooser.higherlower.left': 'Plus ou moins',
  'chooser.higherlower.right': 'Une erreur, et c’est fini',
  'chooser.bestFlags': 'Record {score} drapeaux',
  'chooser.bestInARow': 'Record {score} d’affilée',
  'chooser.flags.note': 'La région et la difficulté se règlent dans le sommaire. Les drapeaux jumeaux portent toujours sur le monde entier.',
  'chooser.capitals.note': ({ learnUrl }) => `La région et la difficulté se règlent dans le sommaire. Vous les découvrez\u202f? Le <a href="${learnUrl}">cours de terrain</a> enseigne chaque capitale avec son pays.`,
  'chooser.higherlower.note': 'Les chiffres sont les plus récents publiés par la Banque mondiale\u00a0: l’année peut donc différer d’un pays à l’autre, et elle figure sous chaque valeur.',

  // ---------- Une manche ----------
  'play.title.expedition': 'Expédition {number}',
  'play.title.higherlower': 'Plus ou moins · {measure}',
  'play.cell.round': 'Manche',
  'play.cell.score': 'Score',
  'play.cell.inARow': 'D’affilée',
  'play.cell.streak': 'Série',
  'play.cell.streakTimes': 'Série ×{multiplier}',
  'play.cell.timeLeft': 'Chrono',
  'play.cell.time': 'Temps',
  'play.streak.label': 'Série de {count}',
  'play.flag.alt': 'Un drapeau national',
  // Les deux titres de question : le verbe et l’article s’impriment plus clair que le nom du lieu.
  'play.find.heading': ({ iso3, country }) => verbHeading('Trouvez', nomArticle(iso3, country), country),
  'play.find.hint': 'Touchez ce pays sur le globe. Glissez pour tourner, pincez ou faites défiler pour zoomer.',
  'play.flags.lede': 'À quel pays appartient ce drapeau\u202f?',
  'play.flags.hint': 'Touchez son pays sur le globe.',
  'play.lookalikes.lede': 'Attention\u00a0: les autres sont presque identiques.',
  'play.capitals.heading': '<span class="place__verb">Situez</span> {capital}',
  'play.capitals.hint': 'Touchez l’endroit exact\u00a0: plus vous êtes près, plus vous marquez.',
  'play.capitals.hintCountry': ({ iso3, country }) => `Capitale ${ofCountry(iso3, country)}. Touchez l’endroit exact\u00a0: plus vous êtes près, plus vous marquez.`,
  // La question tient sur deux lignes : l’amorce, puis le pays en titre (« du Pérou ? », « de la France ? »).
  'play.capitalquiz.lede': 'Quelle est la capitale',
  'play.capitalquiz.heading': ({ iso3, country }) => `${ofCountry(iso3, country)}\u202f?`,
  'play.name.lede': 'Quel est le pays indiqué\u202f?',
  'play.name.placeholder': 'Saisissez un pays',
  'play.name.inputLabel': 'Nom du pays',
  'play.name.typedHint': 'Choisissez dans la liste ou appuyez sur <kbd>Entrée</kbd>.',
  'play.flagmatch.lede': 'Choisissez le drapeau du pays indiqué.',
  'play.flagmatch.option': 'Drapeau {number}',
  'play.hl.question': ({ measure, iso3, country }) => `${measure}\u00a0: plus ou moins ${inCountry(iso3, country)}\u202f?`,
  'play.hl.vs': 'vs',
  'play.hl.more': 'Plus',
  'play.hl.less': 'Moins',
  'play.hl.totalArea': 'superficie totale',
  'play.hl.yearSource': '{year}, Banque mondiale',
  'play.hl.right': 'Exact.',
  'play.hl.wrong': 'Pas cette fois.',
  // {a} et {b} sont des pays, {ratio} un nombre comme 3,4, {percent} un pourcentage comme 12 %.
  'play.hl.times': ({ a, aIso3, b, bIso3, ratio }) => `${upperFirst(inCountry(aIso3, a))}, c’est ${ratio}\u00a0fois plus qu’${inCountry(bIso3, b)}.`,
  'play.hl.higher': ({ a, aIso3, b, bIso3, percent }) => `${upperFirst(inCountry(aIso3, a))}, c’est ${percent} de plus qu’${inCountry(bIso3, b)}.`,
  'play.hl.lower': ({ a, aIso3, b, bIso3, percent }) => `${upperFirst(inCountry(aIso3, a))}, c’est ${percent} de moins qu’${inCountry(bIso3, b)}.`,
  'play.hint.button': 'Indice boussole',
  'play.hint.used': 'La boussole indique la direction',
  'play.seeResults': 'Voir les résultats',
  // Verdicts après une réponse. {distance} est une distance avec son unité, par exemple « 1 240 km ».
  'play.verdict.capitalquiz.right': ({ capital, iso3, country }) => `<b>${capital}</b> est la capitale ${ofCountry(iso3, country)}.`,
  'play.verdict.capitalquiz.timeout': ({ capital, iso3, country }) => `Temps écoulé. La capitale ${ofCountry(iso3, country)} est <b>${capital}</b>.`,
  'play.verdict.capitalquiz.wrong': ({ pickedCapital, pickedCountry, pickedIso3, capital, iso3, country }) =>
    `${pickedCapital} est la capitale ${ofCountry(pickedIso3, pickedCountry)}. La capitale ${ofCountry(iso3, country)} est <b>${capital}</b>.`,
  'play.verdict.capitalquiz.answer': ({ capital, iso3, country }) => `La capitale ${ofCountry(iso3, country)} est <b>${capital}</b>.`,
  'play.verdict.capitals.timeout': 'Temps écoulé. Le triangle indique {capital}.',
  'play.verdict.capitals.landed': 'Votre épingle est tombée à <span class="off">{distance}</span> de la capitale, {capital}.',
  'play.verdict.flag': ({ iso3, country }) => `C’est le drapeau ${ofCountry(iso3, country, bold)}.`,
  'play.verdict.right': '<b>{country}</b>\u00a0: bonne réponse du premier coup.',
  'play.verdict.timeout': 'Temps écoulé. Voici où se trouve ce pays.',
  'play.verdict.pickedOff': ({ picked, pickedIso3, distance }) => `Vous avez choisi ${nomCountry(pickedIso3, picked, bold)}, <span class="off">à ${distance}</span> de la cible.`,
  'play.verdict.picked': ({ picked, pickedIso3, iso3, country }) => `Vous avez choisi ${nomCountry(pickedIso3, picked, bold)}. Il s’agit ${ofCountry(iso3, country)}.`,
  'play.verdict.water': 'En pleine mer, <span class="off">à {distance}</span> de la cible.',
  'play.compare.answer': 'la réponse',
  'play.compare.pick': 'votre choix',
  // La petite note sous les points d’une manche ; les éléments sont joints par « · ».
  'play.points.noAnswer': 'pas de réponse',
  'play.points.none': 'aucun point',
  'play.points.streak': 'série ×{multiplier}',
  'play.points.timeBonus': 'bonus rapidité {points}',
  'play.points.nearMiss': 'manqué de peu',
  'play.points.hint': 'indice −{cost}',

  // ---------- Résultats ----------
  'rank.0': 'Apprenti',
  'rank.1': 'Aide de terrain',
  'rank.2': 'Arpenteur',
  'rank.3': 'Arpenteur confirmé',
  'rank.4': 'Cartographe en chef',
  // Le bilan est une suite de phrases courtes, jointes par une espace.
  'results.rightBeforeMiss': ({ right }) => `${rightAnswers(right)} avant la première erreur.`,
  'results.rightFirstTime': ({ right, total }) => `${rightAnswers(right)} sur ${total} du premier coup.`,
  'results.right': ({ right, total }) => `${rightAnswers(right)} sur ${total}.`,
  'results.challenge.beat': 'Vous battez le défi de {points}\u00a0points.',
  'results.challenge.level': 'À égalité avec le défi, à {points}\u00a0points.',
  'results.challenge.short': 'À {points}\u00a0points du défi.',
  'results.newCountries': ({ count }) => `${count} ${many(count) ? 'nouveaux pays imprimés' : 'nouveau pays imprimé'} sur votre carte.`,
  'results.previousBest': 'Ancien record\u00a0: {score}.',
  'results.lessonAdded': 'Leçon ajoutée à votre cours.',
  'results.avgDistance': 'Distance moyenne\u00a0: {distance}.',
  'results.avgMiss': 'Écart moyen\u00a0: {distance}.',
  'results.avgAnswer': 'Temps de réponse moyen\u00a0: {seconds}\u00a0s.',
  'results.bestStreak': 'Meilleure série\u00a0: {streak}.',
  'results.newBest': 'Nouveau record',
  'results.complete': 'Terminée',
  'results.score.inARow': '{score} <small>d’affilée</small>',
  'results.score.daily': '{score} <small>/ {max}</small>',
  'results.row.higherlower': ({ measure, iso3, country }) => `${measure} face ${toCountry(iso3, country)}`,
  'results.row.secondTry': 'deuxième essai',
  'results.playAgain': 'Rejouer',
  'results.repeatLesson': 'Refaire la leçon',
  'results.repeat': 'Refaire',
  'results.practise': ({ count }) => (many(count) ? `Rattraper les ${count} pays manqués` : 'Rattraper le pays manqué'),
  'results.practise.short': ({ count }) => `${count} à rattraper`,
  'results.challenge.link': ({ count }) => `Défiez vos amis avec ces ${count === 10 ? 'dix' : count} pays`,
  'practice.title': 'Rattrapage',
  'practice.side': ({ count }) => `${count} ${many(count) ? 'manqués' : 'manqué'}`,
  'practice.done': 'Terminé',
  'challenge.beat': 'À battre\u00a0: {score}',
  // Le texte du lien de défi quand on le partage ; le lien suit. Pour une partie sur le monde entier,
  // {region} vaut World et {regionName} est vide.
  'challenge.share': ({ score, mode, regionName, count }) => `J’ai fait ${score} en mode «\u00a0${mode}\u00a0»${regionName ? ` · ${regionName}` : ''} sur World Survey. Les mêmes ${count} pays vous attendent\u00a0:`,
  // Le résultat du jour tel qu’il est partagé : quatre lignes, la grille de carrés en troisième.
  'daily.share': 'World Survey · Expédition {number}\n{score} / {max}\n{grid}\n{url}',
  'streak.banner': ({ count }) => (count <= 10 ? WORDS[count] : String(count)),

  // ---------- Drapeaux éclair ----------
  'blitz.hint': 'Nommez un maximum de drapeaux. Chaque bonne réponse allume son pays sur le globe\u202f; une mauvaise coûte trois secondes. Les touches <kbd>1</kbd> à <kbd>4</kbd> fonctionnent aussi.',
  'blitz.best': 'Votre record ici\u00a0: {score} drapeaux.',
  'blitz.noRecord': 'Pas encore de record ici.',
  'blitz.start': 'Lancer le chrono',
  'blitz.ready': 'À vos marques',
  'blitz.cell.named': 'Nommés',
  'blitz.cell.streak': 'Série',
  'blitz.cell.missed': 'Manqués',
  'blitz.penalty': `−${sec(3)}`,
  'blitz.timesUp': '{regionName} · temps écoulé',
  'blitz.score': ({ count, score }) => `${score} <small>${many(count) ? 'drapeaux' : 'drapeau'}</small>`,
  'blitz.line': ({ named, missed, seconds }) =>
    `${named} ${many(named) ? 'nommés' : 'nommé'}, ${missed} ${many(missed) ? 'manqués' : 'manqué'}${missed ? ` (${seconds} ${many(seconds) ? 'secondes perdues' : 'seconde perdue'})` : ''}.`,
  'blitz.newOnMap': ({ count }) => `${count} ${many(count) ? 'nouveaux' : 'nouveau'} sur votre carte.`,
  'blitz.again': 'Recommencer',

  // ---------- Cours de terrain, leçons, révision ----------
  'learn.left': 'Cours de terrain',
  'learn.right': '{done} / {total} leçons',
  'learn.h2': 'Apprenez le monde',
  'learn.hint': 'Les 195 pays en {total} courtes leçons. Étudiez quelques pays voisins avec leurs drapeaux et leurs capitales, puis trouvez-les et nommez-les sur le globe.',
  'learn.continue': 'Continuer · Leçon {number}',
  'learn.start': 'Commencer · Leçon {number}',
  'learn.complete': 'Cours terminé\u00a0: toutes les leçons sont faites.',
  'learn.region.blurb': ({ count, groups }) => `${count} pays · ${groups.join(', ')}`,
  'learn.review': ({ count, reviewUrl }) => `<a href="${reviewUrl}">Révisez ${count} pays</a> que vous avez ${many(count) ? 'manqués' : 'manqué'} avant la prochaine leçon.`,
  'learn.region.hint': ({ count, lessons, ...v }) => `Les ${count} pays ${ofRegion(v)} en ${lessons} leçons. Suivez-les dans l’ordre, ou commencez où vous voulez.`,
  'learn.region.try': ({ findUrl, flagquizUrl, ...v }) => `Vous les connaissez déjà\u202f? Essayez le <a href="${findUrl}">quiz carte ${ofRegion(v)}</a> ou le <a href="${flagquizUrl}">quiz drapeaux</a>.`,
  'lesson.left': 'Leçon {number} sur {total}',
  'lesson.hint': ({ count }) => `${(count <= 8 && WORDS[count]) || count} pays, environ deux minutes. Étudiez-les un par un, puis trouvez-les et nommez-les. Un pays manqué est redemandé avant la fin de la leçon.`,
  'lesson.best': 'Votre record\u00a0: {right} sur {total} du premier coup.',
  'lesson.skip': 'Passer au quiz',
  'lesson.study': 'Étude {step} / {total}',
  'lesson.back': 'Retour',
  'lesson.startQuiz': 'Lancer le quiz',
  'lesson.announce': '{country}. Capitale\u00a0: {capital}.',
  'lesson.capitalUnknown': 'inconnue',
  'lesson.quiz': 'Quiz',
  'lesson.complete': 'Leçon terminée',
  'lesson.nextLesson': 'Leçon suivante',
  'lesson.course': 'Cours',
  'lesson.number': 'Leçon {number}',
  // Une phrase qui situe un pays. {where} est sa sous-région ou sa région (et {whereId} son identifiant
  // anglais), {neighbours} une liste de pays (quatre au plus), {more} le nombre de voisins restants.
  'lesson.where.island': ({ where, whereId, capital }) => `Un pays insulaire ${ofPlace(whereId, where)}. Sa capitale est ${capital}.`,
  'lesson.where.noBorders': ({ where, whereId, capital }) => `Un pays ${ofPlace(whereId, where)} sans frontière terrestre. Sa capitale est ${capital}.`,
  'lesson.where.next': ({ where, whereId, neighbours, neighbourIso3, more, capital }) => {
    const names = neighbours.map((name, i) => nomCountry(neighbourIso3?.[i], name));
    if (more > 0) names.push(`${more} ${many(more) ? 'autres pays' : 'autre pays'}`);
    return `${upperFirst(inPlace(whereId, where))}, avec pour ${neighbours.length + more > 1 ? 'voisins' : 'voisin'} ${AND.format(names)}. Sa capitale est ${capital}.`;
  },
  'review.left': 'Révision',
  'review.nothingDue': 'Rien à revoir',
  'review.h2': 'Vous êtes à jour',
  'review.empty.due': 'Rien à revoir pour l’instant.',
  'review.empty.none': 'Encore rien à réviser.',
  'review.empty.rule': 'Un pays manqué revient ici aussitôt, puis après un jour, trois jours et deux semaines, jusqu’à ce qu’il soit retenu.',
  'review.side': '{count} à revoir',
  'review.done': 'Révision faite',
  'review.more': 'Encore {count} à réviser',
  // Groupes de leçons (src/game/course.js). Un groupe étalé sur plusieurs leçons les numérote : « Europe de l’Ouest 2 ».
  'course.lesson': '{group} {part}',
  'course.group.western-europe': 'Europe de l’Ouest',
  'course.group.northern-europe': 'Europe du Nord',
  'course.group.southern-europe': 'Europe du Sud',
  'course.group.central-europe': 'Europe centrale',
  'course.group.southeast-europe': 'Europe du Sud-Est',
  'course.group.eastern-europe': 'Europe de l’Est',
  'course.group.eastern-asia': 'Asie de l’Est',
  'course.group.south-eastern-asia': 'Asie du Sud-Est',
  'course.group.southern-asia': 'Asie du Sud',
  'course.group.central-asia': 'Asie centrale',
  'course.group.western-asia': 'Asie de l’Ouest',
  'course.group.northern-africa': 'Afrique du Nord',
  'course.group.western-africa': 'Afrique de l’Ouest',
  'course.group.middle-africa': 'Afrique centrale',
  'course.group.eastern-africa': 'Afrique de l’Est',
  'course.group.southern-africa': 'Afrique australe',
  'course.group.north-and-central-america': 'Amérique du Nord et centrale',
  'course.group.caribbean': 'Caraïbes',
  'course.group.south-america': 'Amérique du Sud',
  'course.group.australia-and-melanesia': 'Australie et Mélanésie',
  'course.group.polynesia-and-micronesia': 'Polynésie et Micronésie',
  'course.group.more-countries': 'Autres pays',

  // ---------- Atlas ----------
  'atlas.left': 'Atlas',
  'atlas.visited': ({ count }) => `${count} ${many(count) ? 'visités' : 'visité'}`,
  'atlas.h2': 'Atlas du monde',
  'atlas.hint': 'Touchez un pays sur le globe, cherchez-le ou parcourez les régions.',
  'atlas.search': 'Pays, capitale ou région',
  'atlas.tabs': 'Parcourir les pays',
  'atlas.tab.regions': 'Par région',
  'atlas.tab.az': 'De A à Z',
  'atlas.countries': '{count} pays',
  'atlas.kind.region': 'Région',
  'atlas.kind.subregion': 'Sous-région',
  'atlas.topics': ({ listsUrl, languagesUrl, currenciesUrl, organisationsUrl, compareUrl }) => `Par thème\u00a0: <a href="${listsUrl}">listes et classements</a>, <a href="${languagesUrl}">langues</a>, <a href="${currenciesUrl}">monnaies</a>, <a href="${organisationsUrl}">organisations</a> et <a href="${compareUrl}">comparaisons</a>.`,
  'atlas.page.index': 'Tous les pays sur une page',
  'atlas.page.area': 'Carte, tableau et chiffres',
  'atlas.page.country': 'Lire la fiche du pays',
  'atlas.row.page': 'Fiche',
  'atlas.row.pageOf': 'Fiche\u00a0: {country}',
  'atlas.previous': 'Précédent\u00a0: {country}',
  'atlas.following': 'Suivant\u00a0: {country}',
  'atlas.showAll': 'Afficher tous les pays en couleur',
  'atlas.showSurvey': 'Afficher mon arpentage',
  // The question people type: « Où se trouve la France », « Où se trouvent les États-Unis », « Où se trouve Cuba ».
  'atlas.title': ({ country, iso3 }) => `${whereIs(iso3, country)} Carte sur un globe 3D · World Survey`,
  // The heading of a country's card in the atlas, a small line above its name.
  'atlas.where': ({ country, iso3 }) => whereIs(iso3, country),
  'atlas.territory': 'Territoire',
  'atlas.record': ({ answered, right, surveyed }) => `Demandé ${answered} fois\u00a0: ${rightAnswers(right)}. ${surveyed ? 'Pays arpenté.' : 'Pas encore arpenté.'}`,
  'atlas.notAsked': 'Pas encore demandé.',
  'atlas.notInGame': 'Ne figure pas parmi les 195 pays du jeu\u00a0: aucune question ne porte dessus.',

  // ---------- La fiche de données ----------
  'facts.capital': 'Capitale',
  'facts.population': 'Population',
  'facts.area': 'Superficie',
  'facts.area.value': '{value}\u00a0km²',
  'facts.lifeExpectancy': 'Espérance de vie',
  'facts.lifeExpectancy.value': '{value}\u00a0ans',
  'facts.gdp': 'PIB',
  'facts.gdp.value': '{value}\u00a0$',
  'facts.languages': 'Langues',
  'facts.yearSource': '{year}, Banque mondiale',
  // Le titre au-dessus des voisins d’un pays : les pays souverains sont comptés, les territoires à part.
  'facts.borders': ({ countries, territories }) => {
    const parts = [];
    if (countries) parts.push(countries === 1 ? 'un pays' : `${countries} pays`);
    if (territories) parts.push(territories === 1 ? 'un territoire' : `${territories} territoires`);
    if (!parts.length) return 'Frontières';
    return `${countries + territories === 1 ? 'Frontière' : 'Frontières'} avec ${parts.join(' et ')}`;
  },
  'facts.borders.islandNation': 'Aucune. C’est un pays insulaire.',
  'facts.borders.island': 'Aucune. C’est une île.',
  'facts.borders.none': 'Aucune frontière terrestre.',
  'facts.more': 'Plus d’infos',
  'facts.fewer': 'Moins d’infos',
  'facts.entry': 'Fiche pays',
  'facts.entry.title': ({ iso3, country }) => `Lire la fiche ${ofCountry(iso3, country)}`,

  // ---------- Page des médailles ----------
  'medals.left': 'Médailles',
  'medals.right': '{earned} / {total} obtenues',
  'medals.h2': '{done} / {total} arpentés',
  'medals.hint': 'Les pays auxquels vous avez bien répondu s’impriment en couleur sur votre globe. Chaque erreur fait baisser la maîtrise d’un pays, qui revient alors plus souvent.',
  'medals.games': 'Parties',
  'medals.accuracy': 'Précision',
  'medals.bestStreak': 'Meilleure série',
  'medals.course': 'Cours de terrain',
  'medals.course.value': '<span class="num">{done} / {total}</span> leçons',
  'medals.days': 'Jours d’affilée',
  'medals.fastest': 'Bonne réponse la plus rapide',
  'medals.fastest.value': '{seconds}\u00a0s',
  'medals.bestScores': 'Meilleurs scores',
  'medals.units.km': 'Les distances sont affichées en kilomètres.',
  'medals.units.mi': 'Les distances sont affichées en miles.',
  'medals.units.toKm': 'Passer aux kilomètres',
  'medals.units.toMi': 'Passer aux miles',
  'medals.saved': 'La progression est enregistrée uniquement dans ce navigateur.',
  'medals.erase': 'Effacer ma progression',
  'medals.erase.confirm': 'Touchez de nouveau pour tout effacer',
  // Le nom de l’indicateur d’un record de « Plus ou moins » dans la liste des meilleurs scores.
  'medals.record.mixed': 'mixte',
  'medals.record.population': 'population',
  'medals.record.area': 'superficie',
  'medals.record.gdp': 'PIB',
  'medals.record.lifeExpectancy': 'espérance de vie',
  'medals.record.density': 'densité',
  'medals.record.neighbours': 'voisins',
  // Les médailles (src/game/achievements.js) : des titres courts, dans le vocabulaire de l’arpentage.
  'medal.first.name': 'Premier repère',
  'medal.first.text': 'Donnez votre première bonne réponse.',
  'medal.streak5.name': 'Cinq d’affilée',
  'medal.streak5.text': 'Cinq bonnes réponses d’affilée.',
  'medal.streak10.name': 'Dix d’affilée',
  'medal.streak10.text': 'Dix bonnes réponses d’affilée.',
  'medal.streak25.name': 'Long cheminement',
  'medal.streak25.text': 'Vingt-cinq bonnes réponses d’affilée.',
  'medal.quick.name': 'Plus vite que son ombre',
  'medal.quick.text': 'Une bonne réponse en moins de deux secondes.',
  'medal.perfect.name': 'Feuille impeccable',
  'medal.perfect.text': 'Terminez une partie de dix manches sans erreur.',
  'medal.pin25.name': 'À l’estime',
  'medal.pin25.text': `Situez une capitale à moins de ${km(25)}.`,
  'medal.micro.name': 'Chasse aux micro-États',
  // Les noms de data/names.json, avec leur article : « le Vatican, Monaco, … ou les Tuvalu ».
  'medal.micro.text': `Trouvez ${OR.format([['VAT', 'Vatican'], ['MCO', 'Monaco'], ['SMR', 'Saint-Marin'], ['LIE', 'Liechtenstein'], ['AND', 'Andorre'], ['MLT', 'Malte'], ['NRU', 'Nauru'], ['TUV', 'Tuvalu']].map(([iso3, name]) => nomCountry(iso3, name)))}.`,
  'medal.island10.name': 'D’île en île',
  'medal.island10.text': 'Arpentez dix pays insulaires.',
  'medal.hl15.name': 'As des chiffres',
  'medal.hl15.text': 'Quinze bonnes réponses d’affilée dans «\u00a0Plus ou moins\u00a0».',
  'medal.survey50.name': 'Cinquante arpentés',
  'medal.survey50.text': 'Arpentez 50 pays.',
  'medal.survey100.name': 'Cent arpentés',
  'medal.survey100.text': 'Arpentez 100 pays.',
  'medal.survey195.name': 'Le monde entier',
  'medal.survey195.text': 'Arpentez les 195 pays.',
  'medal.region.name': 'Région complète',
  'medal.region.text': 'Arpentez tous les pays d’une région.',
  'medal.daily7.name': 'Sept expéditions',
  'medal.daily7.text': 'Jouez l’expédition du jour sept jours différents.',
  'medal.days3.name': 'Trois jours de suite',
  'medal.days3.text': 'Jouez trois jours d’affilée.',
  'medal.days7.name': 'Une semaine sur le terrain',
  'medal.days7.text': 'Jouez sept jours d’affilée.',
  'medal.lesson1.name': 'Première leçon',
  'medal.lesson1.text': 'Terminez une leçon du cours de terrain.',
  'medal.lesson10.name': 'Dix leçons',
  'medal.lesson10.text': 'Terminez dix leçons du cours de terrain.',
  'medal.course.name': 'Cours terminé',
  'medal.course.text': 'Terminez toutes les leçons du cours de terrain.',

  // ---------- À propos ----------
  'about.left': 'À propos',
  'about.intro': 'Chaque réponse se donne sur le globe\u00a0: trouver le pays, situer la capitale, reconnaître le drapeau, deviner quel pays compte le plus d’habitants. Après chaque réponse, le globe vous emmène au bon endroit et montre votre écart, avec les voisins du pays et quelques données.',
  'about.review': ({ reviewUrl }) => `Les pays auxquels vous répondez juste s’impriment en couleur sur votre propre globe. Ceux que vous manquez reviennent plus souvent, jusqu’à ce que vous les reteniez, et la <a href="${reviewUrl}">révision</a> les redemande après un jour, trois jours et deux semaines.`,
  'about.course': ({ learnUrl }) => `Vous découvrez la carte\u202f? Le <a href="${learnUrl}">cours de terrain</a> enseigne les 195 pays en courtes leçons de pays voisins, avec leurs drapeaux et leurs capitales.`,
  'about.pages': ({ countriesUrl, listsUrl, sitemapUrl }) => `Chaque pays a aussi sa fiche, avec sa carte, ses chiffres et ses voisins\u00a0: <a href="${countriesUrl}">parcourez les 195 fiches</a>, ou retrouvez les pays classés dans les <a href="${listsUrl}">listes</a>. Le <a href="${sitemapUrl}">plan du site</a> mène à toutes les pages.`,
  'about.the195.h': 'Les 195',
  'about.the195': 'Le jeu porte sur les 193 États membres de l’ONU, plus le Vatican et la Palestine. D’autres lieux de la carte, comme le Groenland ou Taïwan, peuvent être touchés et nommés, mais ne sont jamais demandés.',
  'about.data.h': 'Vos données',
  'about.data': 'Pas de compte, pas de publicité, pas de cookies. Les scores et la progression restent dans le stockage local de ce navigateur.',
  'about.analytics': 'Le site compte les pages vues et les parties terminées avec Plausible, un outil de mesure d’audience sans cookies, pour savoir quels modes sont joués. Il n’enregistre aucune donnée personnelle et reste inactif lorsque votre navigateur envoie le signal Do Not Track ou Global Privacy Control.',
  'about.sources.h': 'Sources',
  // Après le nom d’une source : sa licence et le jour où les données ont été récupérées.
  'about.source': ({ licence, date }) => `· ${licence} · consulté le ${day(date)}`,
  'about.licences': 'Les données sur les pays sont dérivées de world-countries, sous licence <a href="https://opendatacommons.org/licenses/odbl/1-0/" rel="noopener" target="_blank">Open Database License</a>\u202f; les chiffres de la Banque mondiale sont utilisés sous licence <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener" target="_blank">CC BY 4.0</a>.',
  'about.years': 'La population, le PIB et l’espérance de vie sont les valeurs les plus récentes publiées par la Banque mondiale\u202f; les années diffèrent donc d’un pays à l’autre. Les frontières suivent Natural Earth, qui représente les frontières de fait\u202f; elles ne constituent pas une prise de position sur un quelconque différend.',
  'about.type': 'Dessiné avec three.js (MIT). Polices\u00a0: Archivo, Source Serif 4 et JetBrains Mono, sous licence SIL Open Font License.',
  'about.madeBy': 'Créé par <a href="https://aimantas.com/" rel="noopener">Aimantas</a>.',
  'about.open': ({ repoUrl }) => `Le code est open source sur <a href="${repoUrl}" rel="noopener">GitHub</a>, avec la chaîne de traitement des données. Lorsqu’une source est erronée, la correction est datée, assortie de son motif et conservée à côté des données.`,
  'about.contact': ({ privacyUrl }) => `Questions, corrections ou idées\u00a0: <a href="mailto:hello@aimantas.com">hello@aimantas.com</a>. Comment le site traite les données\u00a0: <a href="${privacyUrl}">confidentialité</a>.`,

  // ---------- La page qui n’est pas sur la carte (404.html) ----------
  'notfound.title': 'Hors carte · World Survey',
  'notfound.lede': 'Cette page n’est pas sur la carte',
  'notfound.h1': 'Hors de la feuille',
  'notfound.text': 'Cette adresse ne correspond à aucune page du site. Le jeu et les fiches pays sont à un clic.',
  'notfound.play': 'Jouer à World Survey',
  'notfound.learn': 'Apprendre',
  'notfound.countries': 'Pays',
  'notfound.lists': 'Listes',
  'notfound.sitemap': 'Plan du site',

  // ---------- Routes (src/routes.js) : le titre, la description, le h1 et l’introduction de chaque page du jeu ----------
  'route.home.title': 'Jeu de géographie\u00a0: pays, drapeaux et capitales · World Survey',
  'route.home.description': 'Pays, capitales, drapeaux\u00a0: trouvez-les sur un globe 3D en relief. Gratuit, sans inscription, et votre carte du monde se remplit à mesure que vous l’apprenez.',
  'route.home.h1': 'Jeu de géographie\u00a0: arpentez le monde',
  'route.home.intro': 'Un jeu de géographie qui se joue sur un globe 3D en relief. Chaque réponse se donne sur le globe\u00a0: trouver le pays, planter une épingle sur la capitale, reconnaître le drapeau. Après chaque réponse, le globe vous emmène au bon endroit et montre votre écart. Les pays auxquels vous répondez juste s’impriment en couleur sur votre propre carte.',
  'route.daily.title': 'Expédition du jour · World Survey',
  'route.daily.description': 'Cinq manches de géographie sur un globe 3D, les mêmes pour tous aujourd’hui\u00a0: un pays, un drapeau, une capitale et plus encore. Partagez votre grille de score.',
  'route.daily.h1': 'Expédition du jour',
  'route.daily.intro': `Cinq manches par jour, les mêmes pour tous les joueurs\u00a0: trouver un pays, placer un drapeau, situer une capitale, nommer un pays indiqué, puis trouver un pays plus difficile. Le score est sur ${int(5000)} et vous pouvez partager la grille de résultats.`,
  'route.find.title': 'Trouver le pays\u00a0: quiz carte du monde en 3D · World Survey',
  'route.find.description': 'Un nom de pays s’affiche\u00a0: touchez ce pays sur le globe. Une erreur est notée selon la distance, et le globe montre où il est vraiment. 195 pays, cinq régions.',
  'route.find.h1': 'Trouver le pays',
  'route.find.intro': `Un nom de pays s’affiche et vous touchez ce pays sur un globe 3D en relief. Une bonne réponse rapporte ${int(1000)} points plus un bonus de rapidité\u202f; une réponse manquée de peu rapporte des points selon la distance à la frontière, et le globe vous emmène à la réponse en traçant votre écart en kilomètres.`,
  'route.capitals.title': 'Quiz capitales du monde sur un globe 3D · World Survey',
  'route.capitals.description': `Plantez une épingle sur chaque capitale. ${int(1000)} points à moins de ${km(25)}, puis de moins en moins. Apprenez les capitales du monde sur un globe 3D.`,
  'route.capitals.h1': 'Situer la capitale',
  'route.capitals.intro': `Une capitale s’affiche et vous plantez une épingle là où vous pensez qu’elle se trouve. À moins de ${km(25)}, vous marquez les ${int(1000)} points\u202f; le score baisse avec la distance jusqu’à zéro à ${km(2500)}, puis le globe montre l’emplacement réel et l’écart.`,
  'route.capitalsHub.title': 'Jeux de capitales\u00a0: quiz et épingle · World Survey',
  'route.capitalsHub.description': 'Deux façons d’apprendre les capitales du monde\u00a0: choisir la capitale parmi quatre noms, ou planter une épingle sur un globe 3D et voir votre écart.',
  'route.capitalsHub.h1': 'Capitales',
  'route.capitalsHub.intro': 'Deux jeux de capitales. Dans le quiz capitales, un pays est nommé et vous choisissez sa capitale parmi quatre. Dans «\u00a0Situer la capitale\u00a0», la ville est nommée et vous plantez une épingle là où vous pensez qu’elle se trouve.',
  'route.capitalquiz.title': 'Quiz capitales\u00a0: choisissez la bonne capitale · World Survey',
  'route.capitalquiz.description': 'Un pays est nommé\u00a0: choisissez sa capitale parmi quatre. Les autres sont des capitales de la même partie du monde, et le globe vous emmène à la réponse.',
  'route.capitalquiz.h1': 'Quiz capitales',
  'route.capitalquiz.intro': 'Un pays et quatre capitales. Choisissez la bonne, et le globe vous emmène dans le pays et marque sa capitale. Les 195 capitales, du niveau facile au niveau difficile.',
  'route.name.title': 'Nommer le pays\u00a0: quiz de géographie · World Survey',
  'route.name.description': 'Le globe indique un pays\u00a0: choisissez son nom parmi quatre, ou tapez-le en mode Difficile. Un moyen rapide d’apprendre la forme et la position de chaque pays.',
  'route.name.h1': 'Nommer le pays',
  'route.name.intro': 'Le globe vous emmène vers un pays mis en évidence et vous le nommez\u00a0: quatre propositions en Facile et en Normal, saisie avec suggestions en Difficile.',
  'route.streak.title': 'Série géo\u00a0: une vie, multiplicateur croissant · World Survey',
  'route.streak.description': 'Des manches de géographie variées, avec un multiplicateur jusqu’à ×5. Une seule erreur met fin à la partie. Combien de pays arpenterez-vous d’affilée\u202f?',
  'route.streak.h1': 'Série',
  'route.streak.intro': 'Des manches variées\u00a0: trouver un pays, le nommer, reconnaître un drapeau. Chaque suite de bonnes réponses fait monter le multiplicateur jusqu’à ×5\u202f; une erreur met fin à la partie.',
  'route.flagsHub.title': 'Quiz drapeaux\u00a0: jumeaux, éclair et plus · World Survey',
  'route.flagsHub.description': 'Cinq façons d’apprendre les drapeaux du monde\u00a0: quiz classique, drapeaux jumeaux, 60 secondes chrono, et le pays de chaque drapeau à trouver sur un globe.',
  'route.flagsHub.h1': 'Drapeaux',
  'route.flagsHub.intro': 'Cinq jeux de drapeaux\u00a0: un quiz classique avec quatre noms, les drapeaux jumeaux où chaque mauvaise réponse est un faux jumeau, une partie éclair de 60 secondes, et deux modes qui se jouent sur le globe.',
  'route.flagquiz.title': 'Quiz drapeaux\u00a0: devinez le pays à son drapeau · World Survey',
  'route.flagquiz.description': 'Regardez un drapeau, choisissez le pays parmi quatre noms, puis laissez le globe vous y emmener. Les drapeaux de tous les pays, de facile à difficile.',
  'route.flagquiz.h1': 'Quiz drapeaux',
  'route.flagquiz.intro': 'Un drapeau et quatre noms de pays. Choisissez le bon, et le globe vous emmène dans ce pays, avec sa capitale, ses voisins et quelques données.',
  'route.lookalikes.title': 'Drapeaux jumeaux\u00a0: Tchad ou Roumanie\u202f? · World Survey',
  'route.lookalikes.description': 'Les drapeaux qu’on confond\u00a0: Tchad et Roumanie, Indonésie et Monaco, Irlande et Côte d’Ivoire. Chaque mauvaise réponse est un faux jumeau, montré côte à côte.',
  'route.lookalikes.h1': 'Drapeaux jumeaux',
  'route.lookalikes.intro': 'Vingt-cinq groupes de drapeaux faciles à confondre. Chaque mauvaise proposition est un faux jumeau, et une erreur affiche les deux drapeaux côte à côte pour que vous voyiez la différence.',
  'route.flagblitz.title': 'Quiz drapeaux éclair\u00a0: 60 secondes chrono · World Survey',
  'route.flagblitz.description': 'Nommez un maximum de drapeaux en 60 secondes. Une mauvaise réponse coûte trois secondes, et chaque bonne réponse allume son pays sur le globe.',
  'route.flagblitz.h1': 'Drapeaux éclair',
  'route.flagblitz.intro': 'Soixante secondes au chrono. Nommez un maximum de drapeaux parmi quatre propositions\u202f; une mauvaise réponse coûte trois secondes et chaque bonne réponse allume son pays sur le globe.',
  'route.flags.title': 'Chasse au drapeau\u00a0: le bon pays sur le globe · World Survey',
  'route.flags.description': 'Un drapeau s’affiche\u00a0: posez le doigt sur son pays, sur un globe 3D. En cas d’erreur, vous voyez la distance jusqu’à la bonne réponse.',
  'route.flags.h1': 'Chasse au drapeau',
  'route.flags.intro': 'Un drapeau s’affiche et vous touchez son pays sur le globe. Une réponse manquée de peu rapporte des points selon la distance, puis le globe montre où le pays se trouve vraiment.',
  'route.flagmatch.title': 'Le bon drapeau\u00a0: celui du pays indiqué · World Survey',
  'route.flagmatch.description': 'Le globe indique un pays et vous choisissez son drapeau parmi quatre. Apprenez les drapeaux et leur position en même temps.',
  'route.flagmatch.h1': 'Le bon drapeau',
  'route.flagmatch.intro': 'Le globe vous emmène vers un pays indiqué et vous choisissez son drapeau parmi quatre propositions.',
  'route.hlHub.title': 'Plus ou moins\u00a0: jeu de statistiques des pays · World Survey',
  'route.hlHub.description': 'Quel pays a le plus d’habitants, de terres, le plus grand PIB, la vie la plus longue\u202f? Plus ou moins avec les chiffres de la Banque mondiale, sur un globe 3D.',
  'route.hlHub.h1': 'Plus ou moins',
  'route.hlHub.intro': 'Deux pays, un chiffre. Choisissez un indicateur\u00a0: population, superficie, PIB, espérance de vie, densité, ou pays voisins uniquement. Une seule erreur met fin à la partie, et chaque valeur indique son année et sa source.',
  // Une page par indicateur de « Plus ou moins » : un nom et une accroche, placés dans les quatre gabarits ci-dessous.
  'route.hl.mixed.name': 'Indicateurs variés',
  'route.hl.mixed.blurb': 'Un indicateur différent à chaque manche\u00a0: population, superficie, PIB, espérance de vie ou densité.',
  'route.hl.population.name': 'Population',
  'route.hl.population.blurb': 'Quel pays compte le plus d’habitants\u202f? Les chiffres de population de la Banque mondiale, comparés sur un globe.',
  'route.hl.area.name': 'Superficie',
  'route.hl.area.blurb': 'Quel pays est le plus étendu\u202f? La superficie totale en kilomètres carrés, comparée sur un globe.',
  'route.hl.economy.name': 'Économie',
  'route.hl.economy.blurb': 'Quel pays a le PIB le plus élevé en dollars américains\u202f? Les chiffres de la Banque mondiale, comparés sur un globe.',
  'route.hl.life-expectancy.name': 'Espérance de vie',
  'route.hl.life-expectancy.blurb': 'Où vit-on le plus longtemps\u202f? L’espérance de vie à la naissance selon la Banque mondiale, comparée sur un globe.',
  'route.hl.density.name': 'Densité',
  'route.hl.density.blurb': 'Où vit-on le plus à l’étroit\u202f? Le nombre d’habitants au kilomètre carré, comparé sur un globe.',
  'route.hl.neighbours.name': 'Voisins',
  'route.hl.neighbours.blurb': 'Uniquement des pays qui partagent une frontière, avec des indicateurs variés. Apprenez à comparer les pays voisins.',
  'route.hl.title': ({ name }) => `Plus ou moins\u00a0: ${name.toLocaleLowerCase('fr')} · World Survey`,
  'route.hl.description': '{blurb} Une seule erreur met fin à la partie.',
  'route.hl.h1': 'Plus ou moins · {name}',
  'route.hl.intro': '{blurb} Après chaque réponse, le jeu indique combien de fois le chiffre du second pays est plus élevé ou plus bas.',
  // Les quiz qui ont une page par région. {region} est l’identifiant anglais (Europe, Asia, Africa, Americas,
  // Oceania) ; {count} est le nombre de pays de la région.
  'route.region.find.title': (v) => `Quiz carte ${ofRegion(v)}\u00a0: trouvez les pays · World Survey`,
  'route.region.find.description': (v) => `Trouvez les ${v.count} pays ${ofRegion(v)} sur un globe 3D en relief. Touchez chaque pays\u00a0: une erreur montre votre écart en kilomètres et où il se trouve vraiment.`,
  'route.region.find.h1': (v) => `Quiz carte ${ofRegion(v)}`,
  'route.region.find.intro': (v) => `Un pays ${ofRegion(v)} est nommé et vous le touchez sur un globe 3D en relief. ${upperFirst(theRegion(v))} ${isPluralPlace(v.region, v.regionName) ? 'comptent' : 'compte'} ${v.count} pays\u202f; une partie en demande dix, et ceux que vous manquez reviennent plus souvent.`,
  'route.region.capitals.title': (v) => `Quiz capitales ${ofRegion(v)} sur un globe 3D · World Survey`,
  'route.region.capitals.description': (v) => `Plantez une épingle sur les capitales ${ofRegion(v)}\u00a0: ${v.count} capitales, notées selon votre précision. Le globe montre l’emplacement réel et l’écart en kilomètres.`,
  'route.region.capitals.h1': (v) => `Capitales ${ofRegion(v)}`,
  'route.region.capitals.intro': (v) => `Une capitale ${ofRegion(v)} s’affiche et vous plantez une épingle là où vous pensez qu’elle se trouve. À moins de ${km(25)}, vous marquez les ${int(1000)} points, puis le globe trace la distance entre votre épingle et la ville.`,
  'route.region.name.title': (v) => `Quiz pays ${ofRegion(v)} · World Survey`,
  'route.region.name.description': (v) => `Le globe indique l’un des ${v.count} pays ${ofRegion(v)}\u00a0: choisissez son nom parmi quatre, ou saisissez-le en mode Difficile. Apprenez chaque forme et sa position.`,
  'route.region.name.h1': (v) => `Quiz pays ${ofRegion(v)}`,
  'route.region.name.intro': (v) => `Le globe vous emmène vers un pays ${ofRegion(v)} mis en évidence et vous le nommez. Les mauvaises propositions sont ses voisins\u00a0: chaque manche vous apprend ainsi qui est voisin de qui.`,
  'route.region.flagquiz.title': (v) => `Quiz drapeaux ${ofRegion(v)} · World Survey`,
  'route.region.flagquiz.description': (v) => `Nommez les ${v.count} drapeaux ${ofRegion(v)}\u00a0: un drapeau, quatre pays, puis le globe vous emmène dans le bon. Les mauvaises réponses viennent de la même partie du monde.`,
  'route.region.flagquiz.h1': (v) => `Quiz drapeaux ${ofRegion(v)}`,
  'route.region.flagquiz.intro': (v) => `Un drapeau ${ofRegion(v)} et quatre noms de pays. Choisissez le bon et le globe vous y emmène, avec la capitale, les voisins et quelques données.`,
  'route.learn.title': 'Apprendre les pays du monde\u00a0: 39 leçons · World Survey',
  'route.learn.description': 'Un cours gratuit sur un globe 3D\u00a0: 39 courtes leçons de pays voisins, avec drapeaux et capitales. Étudiez-en quelques-uns, puis faites vos preuves sur la carte.',
  'route.learn.h1': 'Cours de terrain',
  'route.learn.intro': 'Les 195 pays en 39 courtes leçons. Chaque leçon montre quatre à six pays voisins sur le globe, avec leurs drapeaux et leurs capitales, puis vous demande de les trouver et de les nommer. Un pays manqué est redemandé avant la fin de la leçon.',
  'route.learnRegion.title': (v) => `Apprendre les pays ${ofRegion(v)} · World Survey`,
  'route.learnRegion.description': (v) => `Apprenez les ${v.count} pays ${ofRegion(v)} en courtes leçons sur un globe 3D\u00a0: où se trouve chacun, son drapeau et sa capitale, quelques voisins à la fois.`,
  'route.learnRegion.h1': (v) => `Apprendre ${theRegion(v)}`,
  'route.learnRegion.intro': (v) => `Les ${v.count} pays ${ofRegion(v)}, quelques voisins à la fois. Chaque leçon montre les pays sur le globe avec leurs drapeaux et leurs capitales, puis vérifie que vous savez les trouver et les nommer.`,
  // La page d’une leçon : son nom, le nombre de pays qu’elle enseigne, leurs noms.
  'route.lesson.title': ({ name, count }) => `${name}\u00a0: apprendre ${count} pays · World Survey`,
  'route.lesson.description': ({ number, countries }) => `Leçon ${number} du cours de terrain de World Survey\u00a0: ${COMMAS.format(countries)}. Étudiez ces pays sur un globe 3D, puis trouvez-les et nommez-les.`,
  'route.review.title': 'Révisez vos points faibles · World Survey',
  'route.review.description': 'Une courte révision des pays que vous avez manqués, espacés dans le temps pour bien les retenir. La progression reste dans ce navigateur.',
  'route.review.h1': 'Révision',
  'route.review.intro': 'Les pays que vous avez manqués reviennent ici après un jour, puis trois jours, puis deux semaines. Chaque révision en demande jusqu’à dix.',
  'route.atlas.title': 'Atlas du monde\u00a0: 195 pays sur un globe 3D · World Survey',
  'route.atlas.description': 'Parcourez les 195 pays par région, par sous-région ou de A à Z sur un globe 3D, et ouvrez la fiche de chacun\u00a0: carte, drapeau, capitale et chiffres.',
  'route.atlas.h1': 'Atlas du monde',
  'route.atlas.intro': 'Les 195 pays, classés par région et sous-région. Chacun a une fiche avec sa carte, son drapeau, sa capitale, sa population, sa superficie et ses voisins, et sa place sur le globe 3D.',
  'route.medals.title': 'Votre arpentage et vos médailles · World Survey',
  'route.medals.description': 'Les pays que vous avez arpentés, vos records et les médailles que vous avez obtenues. La progression reste dans ce navigateur.',
  'route.medals.h1': 'Médailles',
  'route.medals.intro': 'Votre progression\u00a0: pays arpentés par région, leçons terminées, meilleurs scores, précision et médailles. Tout est enregistré dans ce navigateur uniquement.',
  'route.about.title': 'À propos de World Survey · sources et crédits',
  'route.about.description': 'Le fonctionnement de World Survey, ses sources (Natural Earth, Banque mondiale, world-countries, flag-icons) et la conservation de votre progression.',
  'route.about.h1': 'À propos de World Survey',
  'route.about.intro': 'World Survey est un jeu de géographie sur un globe 3D en relief, créé par Aimantas. Données\u00a0: Natural Earth, la Banque mondiale, world-countries, Wikidata, flag-icons et AWS Terrain Tiles\u202f; chaque chiffre indique son année et sa source. Pas de compte, pas de publicité, pas de cookies\u202f; la progression reste dans votre navigateur. Le code est open source sur GitHub. Questions et corrections\u00a0: hello@aimantas.com.',
};
