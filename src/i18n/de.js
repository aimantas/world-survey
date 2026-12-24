// World Survey auf Deutsch (Deutschland, Anrede: du). Dieselben Schlüssel wie en.js; der Vertrag steht in
// tools/i18n/README.md, `node src/i18n/check.mjs de` vergleicht mit dem Englischen.
//
// GLOSSAR: ein Wort je Begriff, überall dasselbe.
//   World Survey          Produktname, bleibt englisch.
//   survey, surveyed      vermessen: „Vermessen“ ist der grüne Stempel und die Anzeige im Kopf, „Vermessung“
//                         das Substantiv („Meine Vermessung zeigen“). Nie der du-Imperativ („vermiss“ liest
//                         sich wie „vermissen“): Überschriften im Infinitiv („Die Welt vermessen“), Medaillen
//                         als „50 vermessene Länder“.
//   sheet, sheet index    Blatt, Blattübersicht (die Startseite mit den Modi). „Blattmitte“, „Sauberes Blatt“.
//   expedition            Expedition; Daily expedition = Tagesexpedition.
//   field course, course  Feldkurs, kurz: Kurs.
//   lesson                Lektion.
//   review                Wiederholung; als Verb: wiederholen.
//   quiz                  Quiz. Zusammensetzungen mit Bindestrich: Flaggen-Quiz, Hauptstädte-Quiz,
//                         Länder-Quiz, Karten-Quiz, Geografie-Quiz, Geografie-Spiel.
//   medal                 Medaille.
//   streak                Serie (richtige Antworten oder Tage); „in a row“ = „in Folge“.
//   best, record          Rekord („Rekord 9.200“, „Neuer Rekord“); best streak = längste Serie.
//   miss, missed          Fehler (Substantiv), „danebenliegen“ (Verb), Stempel „Daneben“;
//                         near miss = „knapp daneben“; das Gegenteil: „richtigliegen“.
//   pin, mark             Markierung, markieren („Markiere Lima“, „Deine Markierung“).
//   round                 Runde.        run (ein Durchgang bis zum ersten Fehler) = Lauf.
//   hint                  Tipp (Kompass-Tipp).      guess = Tipp („ein falscher Tipp“).
//   measure               Kennzahl (Höher oder niedriger).
//   answer (the right one, on the map)   Lösung.     reveal = Auflösung.
//   challenge             Herausforderung, herausfordern.
//   Atlas                 Atlas.        Country page = Länderseite.     Territory = Territorium.
//   Globe                 Globus; 3D relief globe = 3D-Reliefglobus.
//   Modi                  Find it = Land finden · Name it = Land benennen · Flag hunt = Flaggenjagd ·
//                         Flag quiz = Flaggen-Quiz · Flag match = Flagge zuordnen · Flag blitz = Flaggen-Blitz ·
//                         Lookalike flags = Ähnliche Flaggen · Capital pin = Hauptstadt markieren ·
//                         Capital quiz = Hauptstädte-Quiz · Higher or lower = Höher oder niedriger ·
//                         Streak = Serie · Daily expedition = Tagesexpedition · Lesson = Lektion ·
//                         Review = Wiederholung.
//   Schwierigkeit         Easy = Leicht · Normal = Normal · Hard = Schwer · Tricky = Knifflig.
//   Ränge                 Lehrling · Messgehilfe · Landvermesser · Oberlandvermesser · Chefkartograf.
//   Navigation            Learn = Lernen · Countries = Länder · Medals = Medaillen · About = Info ·
//                         Lists = Listen · Site map = Sitemap.
//   Kennzahlen            Population = Bevölkerung · Area = Fläche · GDP = BIP · Economy = Wirtschaft ·
//                         Life expectancy = Lebenserwartung · Density = Dichte (als Seitentitel:
//                         Bevölkerungsdichte) · Neighbours = Nachbarn · World Bank = Weltbank.
//
// SCHREIBWEISE
//   „Anführungszeichen“ um Modusnamen im Fließtext. Geschütztes Leerzeichen (\u00a0) zwischen Zahl und
//   Einheit. Keine Gedankenstriche: das Englische kommt ohne aus. Zahlen, Einheiten und Daten kommen
//   formatiert an; nur fest im Text stehende Zahlen sind hier deutsch geschrieben (1.000, 25 km).
//
// GRAMMATIK
//   Ländernamen kommen aus data/names.json und werden nie hier hineingeschrieben (Ausnahme: die wenigen
//   Sätze, in denen auch das Englische Namen fest nennt). Wo ein Satz ein Land nennt, beugt
//   ./grammar/de.js den Namen: „in der Schweiz“, „des Iran“, „Finde die USA“. Regionen ebenso:
//   „die Länder Europas“, „in der Karibik“.

import {
  accCountry, accCountryParts, capitalise, inPlace, isPlural, nomCountry, ofCountry, ofCountryParts,
  ofPlace, placeName,
} from './grammar/de.js';

const PLURAL = new Intl.PluralRules('de');
const one = (n) => PLURAL.select(n) === 'one';
// „A, B und C“ und „A, B, C“
const AND = new Intl.ListFormat('de', { style: 'long', type: 'conjunction' });
const COMMAS = new Intl.ListFormat('de', { style: 'short', type: 'unit' });
const WORDS = ['', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn'];
const B = (text) => `<b>${text}</b>`;
// Singular oder Plural des Verbs, je nach Land: „hat“ / „haben“.
const verb = (iso3, name, singular, plural) => (isPlural(iso3, name) ? plural : singular);
// „Wo liegt die Schweiz?“, „Wo liegen die USA?“: die Frage, die der Atlas beantwortet und die so auch gesucht wird.
const whereIs = (iso3, name) => `Wo ${verb(iso3, name, 'liegt', 'liegen')} ${nomCountry(iso3, name)}?`;
// Eine Region im Satz. Die Routen kennen nur die englische Kennung, die Spielansichten auch den Namen.
const region = (id, name) => placeName(id, name);
const ofRegion = (id, name) => ofPlace(id, name);
const daysStreak = (days) => (one(days) ? `${days}-Tages-Serie` : `${days}-Tage-Serie`);
// Der Schlusspunkt eines Satzes, der mit einem Namen endet: keiner nach „Washington, D.C.“.
const stop = (name) => (String(name).endsWith('.') ? '' : '.');

export default {
  // ---------- Das Blatt: Kopf, Rand, Laden ----------
  'shell.wordmark': 'World Survey',
  'page.about': 'Über diese Seite',
  'shell.home': 'Startseite von World Survey',
  'shell.globe': 'Interaktiver Globus',
  'shell.webgl': 'Dieses Spiel braucht WebGL, um den Globus zu zeichnen. Probiere einen anderen Browser oder schalte die Hardwarebeschleunigung ein.',
  'shell.noscript': 'World Survey ist ein Spiel und braucht JavaScript.',
  'nav.label': 'Bereiche',
  'nav.learn': 'Lernen',
  'nav.atlas': 'Atlas',
  'nav.countries': 'Länder',
  'nav.medals': 'Medaillen',
  'nav.about': 'Info',
  'lang.label': 'Sprache',
  'meter.label': 'Vermessene Länder',
  'meter.title': 'Vermessen',
  'sound.on': 'Ton an',
  'sound.off': 'Ton aus',
  'margin.label': 'Kartenrand',
  'margin.centre': 'Blattmitte · {coords}',
  'legend.mark': 'Deine Markierung',
  'legend.capital': 'Hauptstadt',
  'legend.answer': 'Lösung',
  'legend.boundary': 'Grenze',
  'units.km': 'Entfernungen in Kilometern. Zum Umschalten drücken.',
  'units.mi': 'Entfernungen in Meilen. Zum Umschalten drücken.',
  'units.under': '<\u00a01\u00a0{unit}',
  'compass.label': 'Kompass. Drücken, um die Karte nach Norden auszurichten.',
  'compass.hinting': 'Der Kompass zeigt zur Lösung',
  'compass.here': 'hier',
  'compass.readout': '{distance} {direction}',
  // Himmelsrichtungen: O steht für Ost.
  'compass.n': 'N',
  'compass.ne': 'NO',
  'compass.e': 'O',
  'compass.se': 'SO',
  'compass.s': 'S',
  'compass.sw': 'SW',
  'compass.w': 'W',
  'compass.nw': 'NW',
  'globe.label': 'Interaktiver Globus. Ziehen bewegt ihn, Scrollen oder zwei Finger zoomen, die Pfeiltasten verschieben den Ausschnitt, Q und E oder Ziehen mit der rechten Maustaste drehen die Karte.',
  'ocean.pacific': 'Pazifischer Ozean',
  'ocean.atlantic': 'Atlantischer Ozean',
  'ocean.indian': 'Indischer Ozean',
  'ocean.arctic': 'Arktischer Ozean',
  'ocean.southern': 'Südlicher Ozean',
  'boot.right': 'Blatt wird gedruckt',
  'boot.loading': 'Relief, Grenzen und 195 Länder werden geladen\u00a0…',
  'boot.failed.right': 'Start fehlgeschlagen',
  'boot.failed.globe': 'Der Globus konnte in diesem Browser nicht starten.',
  'boot.failed.data': 'Der Globus konnte in diesem Browser nicht starten, weil die Kartendaten nicht geladen wurden.',
  'boot.failed.hint': 'Lade die Seite neu. Wenn es wieder passiert, probiere einen aktuellen Chrome, Safari oder Firefox mit eingeschalteter Hardwarebeschleunigung.',
  'toast.medal': 'Medaille verdient',
  'toast.copied': 'Kopiert',
  'toast.resultCopied': 'Ergebnis in die Zwischenablage kopiert',
  'toast.linkCopied': 'Link kopiert',
  'toast.challengeCopied': 'Link zur Herausforderung kopiert',

  // ---------- Gemeinsame Wörter ----------
  'common.sheetIndex': 'Blattübersicht',
  'common.best': 'Rekord {score}',
  'common.shareResult': 'Ergebnis teilen',
  'common.start': 'Start',
  'common.next': 'Weiter',
  'common.inARow': 'in Folge',
  'common.flagOf': ({ country, iso3 }) => `Flagge ${ofCountry(iso3, country)}`,
  'common.otherModes': 'Andere Modi',
  'quit.title': 'Spiel beenden?',
  'quit.body': 'Du kannst dieses Spiel später nicht fortsetzen.',
  'quit.stay': 'Weiterspielen',
  'quit.leave': 'Beenden',
  'stamp.surveyed': 'Vermessen',
  'stamp.new': 'Neu',
  'stamp.time': 'Zeit um',
  'stamp.missed': 'Daneben',
  'tag.next': 'Als Nächstes',
  'tag.startHere': 'Hier starten',
  'tag.seconds': '60\u00a0s',
  'tag.tricky': 'Knifflig',
  'tag.globe': 'Am Globus',
  'region.World': 'Welt',
  'difficulty.easy': 'Leicht',
  'difficulty.normal': 'Normal',
  'difficulty.hard': 'Schwer',

  // ---------- Modi (src/game/modes.js) ----------
  'mode.find.name': 'Land finden',
  'mode.find.blurb': 'Ein Ländername. Finde das Land auf dem Globus.',
  'mode.flags.name': 'Flaggenjagd',
  'mode.flags.blurb': 'Eine Flagge. Lege den Finger auf ihr Land.',
  'mode.capitals.name': 'Hauptstadt markieren',
  'mode.capitals.blurb': 'Eine Hauptstadt. Setze deine Markierung so nah wie möglich.',
  'mode.capitalquiz.name': 'Hauptstädte-Quiz',
  'mode.capitalquiz.blurb': 'Ein Land und vier Hauptstädte. Wähle die richtige.',
  'mode.name.name': 'Land benennen',
  'mode.name.blurb': 'Der Globus markiert ein Land. Welches ist es?',
  'mode.flagmatch.name': 'Flagge zuordnen',
  'mode.flagmatch.blurb': 'Der Globus markiert ein Land. Wähle seine Flagge.',
  'mode.flagquiz.name': 'Flaggen-Quiz',
  'mode.flagquiz.blurb': 'Eine Flagge und vier Namen. Wähle den richtigen.',
  'mode.lookalikes.name': 'Ähnliche Flaggen',
  'mode.lookalikes.blurb': 'Jede falsche Antwort ist eine Flagge, die fast genauso aussieht.',
  'mode.flagblitz.name': 'Flaggen-Blitz',
  'mode.flagblitz.blurb': 'Sechzig Sekunden. So viele Flaggen, wie du benennen kannst.',
  'mode.higherlower.name': 'Höher oder niedriger',
  'mode.higherlower.blurb': 'Zwei Länder, eine Zahl. Ein falscher Tipp, und es ist vorbei.',
  'mode.streak.name': 'Serie',
  'mode.streak.blurb': 'Gemischte Runden, steigender Multiplikator, ein Leben.',
  'mode.daily.name': 'Tagesexpedition',
  'mode.daily.blurb': 'Fünf Runden, heute für alle dieselben.',
  'mode.lesson.name': 'Lektion',
  'mode.lesson.blurb': 'Lerne ein paar Nachbarländer kennen, dann finde und benenne sie.',
  'mode.review.name': 'Wiederholung',
  'mode.review.blurb': 'Die Länder, bei denen du danebenlagst, in wachsenden Abständen, bis sie sitzen.',
  // Zeilen der Blattübersicht, die ein Blatt mit Varianten öffnen.
  'index.capsets.name': 'Hauptstädte',
  'index.capsets.blurb': 'Wähle die Hauptstadt aus vieren oder setze deine Markierung darauf.',
  'index.flagsets.name': 'Flaggen',
  'index.flagsets.blurb': 'Flaggen-Quiz, ähnliche Flaggen, ein 60-Sekunden-Blitz oder die Flagge auf dem Globus finden.',
  'index.hlsets.name': 'Höher oder niedriger',
  'index.hlsets.blurb': 'Bevölkerung, Fläche, BIP, Lebenserwartung, Dichte oder Nachbarn.',
  // Kennzahlen von „Höher oder niedriger“.
  'hl.mixed.name': 'Gemischt',
  'hl.mixed.blurb': 'Jede Runde eine andere Kennzahl.',
  'hl.population.name': 'Bevölkerung',
  'hl.population.blurb': 'Wer hat mehr Einwohner?',
  'hl.area.name': 'Fläche',
  'hl.area.blurb': 'Welches Land ist tatsächlich größer?',
  'hl.gdp.name': 'Wirtschaft',
  'hl.gdp.blurb': 'Welches Land hat das größere BIP in US-Dollar?',
  'hl.lifeExpectancy.name': 'Lebenserwartung',
  'hl.lifeExpectancy.blurb': 'Wo leben die Menschen länger?',
  'hl.density.name': 'Dichte',
  'hl.density.blurb': 'Wo leben die Menschen dichter beisammen?',
  'hl.neighbours.name': 'Nachbarn',
  'hl.neighbours.blurb': 'Nur Länder mit gemeinsamer Grenze, gemischte Kennzahlen.',
  // Die verglichene Kennzahl und wie ihr Wert gedruckt wird. Das Dollarzeichen steht im Deutschen hinter
  // der Zahl: „27,7 Billionen $“.
  'stat.population.label': 'Bevölkerung',
  'stat.area.label': 'Fläche',
  'stat.area.value': '{value}\u00a0km²',
  'stat.gdp.label': 'BIP',
  'stat.gdp.value': '{value}\u00a0$',
  'stat.lifeExpectancy.label': 'Lebenserwartung',
  'stat.lifeExpectancy.value': '{value}\u00a0Jahre',
  'stat.density.label': 'Einwohner pro km²',
  'stat.density.value': '{value} pro\u00a0km²',

  // ---------- Start: die Blattübersicht ----------
  'home.right': '{date} · Nr. {number}',
  'home.h1': 'Geografiespiel: die Welt vermessen',
  'home.daily.done': 'Heute geschafft: {score} / {max}',
  'home.daily.blurb': 'Fünf Runden zu Ländern, Flaggen und Hauptstädten.',
  'home.week.none': 'Noch keine Serie',
  'home.week.days': ({ days }) => daysStreak(days),
  'home.week.keep': ({ days }) => `${daysStreak(days)} · spiele heute, um sie zu halten`,
  'home.week.start': 'Spiele heute und starte eine Serie',
  'home.learn.label': 'Lernen',
  'home.course.name': 'Feldkurs',
  'home.course.next': ({ number, name, countries }) => `Lektion ${number} · ${name}: ${COMMAS.format(countries)}`,
  'home.course.done': 'Alle Lektionen geschafft. Öffne den Kurs, um eine zu wiederholen.',
  'home.review.label': ({ count }) => (one(count) ? `${count} fälliges Land wiederholen` : `${count} fällige Länder wiederholen`),
  'home.review.title': 'Wiederholung',
  'home.review.due': '{count} fällig',
  'home.region': 'Region',
  'home.difficulty': 'Schwierigkeit',
  'home.modes.label': 'Spielmodi',
  'home.hint.find': 'Land antippen',
  'home.hint.name': 'Welches Land ist es?',
  'home.hint.capsets': 'Wählen oder markieren',
  'home.hint.flagsets': '{count} Flaggenspiele',
  'home.hint.hlsets': 'Länder vergleichen',
  'home.hint.streak': 'Ein Leben, bunter Mix',
  'home.motion.pause': 'Globus und Flaggen anhalten',
  'home.motion.resume': 'Globus und Flaggen wieder bewegen',
  'home.countries.label': 'Länderseiten',
  'home.countries.name': 'Länder von A bis Z',
  'home.countries.pages': '{count} Seiten',
  'home.more.label': 'Mehr',
  'home.more.course': 'Kurs',
  'home.more.atlas': 'Atlas',
  'home.more.countries': 'Länder',
  'home.more.lists': 'Listen',
  'home.more.medals': 'Medaillen',
  'home.more.about': 'Info',
  'home.more.sitemap': 'Sitemap',
  'home.more.install': 'Installieren',
  'home.more.iphone': 'iPhone-App',
  'appBanner.label': 'iPhone-App',
  'appBanner.kicker': 'Jetzt im App Store',
  'appBanner.title': 'World Survey fürs iPhone: derselbe Globus für die Hosentasche.',
  'appBanner.cta': 'App laden',
  'appBanner.badge': 'Laden im',
  'appBanner.close': 'Schließen',

  // ---------- Blätter mit Varianten: Flaggen, Hauptstädte, Höher oder niedriger ----------
  'chooser.flags.left': 'Flaggen',
  'chooser.capitals.left': 'Hauptstädte',
  'chooser.higherlower.left': 'Höher oder niedriger',
  'chooser.higherlower.right': 'Ein Fehler: Ende',
  'chooser.bestFlags': 'Rekord: {score} Flaggen',
  'chooser.bestInARow': 'Rekord: {score} in Folge',
  'chooser.flags.note': 'Region und Schwierigkeit kommen aus der Blattübersicht. „Ähnliche Flaggen“ nutzt immer die ganze Welt.',
  'chooser.capitals.note': ({ learnUrl }) => `Region und Schwierigkeit kommen aus der Blattübersicht. Noch neu für dich? Der <a href="${learnUrl}">Feldkurs</a> bringt dir jede Hauptstadt zusammen mit ihrem Land bei.`,
  'chooser.higherlower.note': 'Die Zahlen sind die jeweils neuesten der Weltbank, deshalb können sich die Jahre zweier Länder unterscheiden; das Jahr steht unter jedem Wert.',

  // ---------- Eine Runde spielen ----------
  'play.title.expedition': 'Expedition {number}',
  'play.title.higherlower': 'Höher oder niedriger · {measure}',
  'play.cell.round': 'Runde',
  'play.cell.score': 'Punkte',
  'play.cell.inARow': 'In Folge',
  'play.cell.streak': 'Serie',
  'play.cell.streakTimes': 'Serie ×{multiplier}',
  'play.cell.timeLeft': 'Restzeit',
  'play.cell.time': 'Zeit',
  'play.streak.label': 'Serie {count}',
  'play.flag.alt': 'Eine Nationalflagge',
  // Die beiden Aufgaben-Überschriften: Im span steht das Verb, heller gedruckt als der Ortsname. Der
  // Artikel („Finde die“) steht beim Verb, damit der Name so dasteht wie überall sonst.
  'play.find.heading': ({ country, iso3 }) => {
    const [article, name] = accCountryParts(iso3, country);
    return `<span class="place__verb">Finde${article ? ` ${article}` : ''}</span> ${name}`;
  },
  'play.find.hint': 'Tippe es auf dem Globus an. Ziehen dreht, zwei Finger oder Scrollen zoomen.',
  'play.flags.lede': 'Wessen Flagge ist das?',
  'play.flags.hint': 'Tippe ihr Land auf dem Globus an.',
  'play.lookalikes.lede': 'Vorsicht: Die anderen sehen fast genauso aus.',
  'play.capitals.heading': '<span class="place__verb">Markiere</span> {capital}',
  'play.capitals.hint': 'Tippe die genaue Stelle an; je näher, desto mehr Punkte.',
  'play.capitals.hintCountry': ({ country, iso3 }) => `Hauptstadt ${ofCountry(iso3, country)}. Tippe die genaue Stelle an; je näher, desto mehr Punkte.`,
  // Die Frage läuft über zwei Zeilen: erst die Einleitung, dann das Land als Überschrift. Beide beugen
  // denselben Namen: „Wie heißt die Hauptstadt der“ / „Schweiz?“, „… von“ / „Peru?“.
  'play.capitalquiz.lede': ({ country, iso3 }) => `Wie heißt die Hauptstadt ${ofCountryParts(iso3, country)[0]}`,
  'play.capitalquiz.heading': ({ country, iso3 }) => `${ofCountryParts(iso3, country)[1]}?`,
  'play.name.lede': 'Welches Land ist markiert?',
  'play.name.placeholder': 'Land eintippen',
  'play.name.inputLabel': 'Ländername',
  'play.name.typedHint': 'Wähle aus der Liste oder drücke <kbd>Enter</kbd>.',
  'play.flagmatch.lede': 'Wähle die Flagge des markierten Landes.',
  'play.flagmatch.option': 'Flagge {number}',
  'play.hl.question': ({ measure, country, iso3 }) => `${measure}: ${verb(iso3, country, 'Hat', 'Haben')} ${nomCountry(iso3, country)} mehr oder weniger?`,
  'play.hl.vs': 'vs.',
  'play.hl.more': 'Mehr',
  'play.hl.less': 'Weniger',
  'play.hl.totalArea': 'Gesamtfläche',
  'play.hl.yearSource': '{year}, Weltbank',
  'play.hl.right': 'Richtig.',
  'play.hl.wrong': 'Daneben.',
  // {a} und {b} sind Länder, {ratio} eine Zahl wie 3,4, {percent} ein formatierter Prozentwert wie 12 %.
  // Knapp wie im Englischen, damit das Urteil auf dem Handy in eine Zeile passt: „Peru: 3,4-mal Chile.“
  'play.hl.times': ({ a, aIso3, b, bIso3, ratio }) => `${capitalise(nomCountry(aIso3, a))}: ${ratio}-mal ${nomCountry(bIso3, b)}.`,
  'play.hl.higher': ({ a, aIso3, b, bIso3, percent }) => `${capitalise(nomCountry(aIso3, a))}: ${percent} mehr als ${nomCountry(bIso3, b)}.`,
  'play.hl.lower': ({ a, aIso3, b, bIso3, percent }) => `${capitalise(nomCountry(aIso3, a))}: ${percent} weniger als ${nomCountry(bIso3, b)}.`,
  'play.hint.button': 'Kompass-Tipp',
  'play.hint.used': 'Der Kompass weist den Weg',
  'play.seeResults': 'Zum Ergebnis',
  // Urteile nach einer Antwort. {distance} ist eine formatierte Entfernung mit Einheit, etwa „1.240 km“.
  'play.verdict.capitalquiz.right': ({ capital, country, iso3 }) => `${B(capital)} ist die Hauptstadt ${ofCountry(iso3, country)}.`,
  'play.verdict.capitalquiz.timeout': ({ capital, country, iso3 }) => `Zeit abgelaufen. Die Hauptstadt ${ofCountry(iso3, country)} ist ${B(capital)}${stop(capital)}`,
  'play.verdict.capitalquiz.wrong': ({ pickedCapital, pickedCountry, pickedIso3, capital, country, iso3 }) =>
    `${pickedCapital} ist die Hauptstadt ${ofCountry(pickedIso3, pickedCountry)}. Die Hauptstadt ${ofCountry(iso3, country)} ist ${B(capital)}${stop(capital)}`,
  'play.verdict.capitalquiz.answer': ({ capital, country, iso3 }) => `Die Hauptstadt ${ofCountry(iso3, country)} ist ${B(capital)}${stop(capital)}`,
  'play.verdict.capitals.timeout': 'Zeit abgelaufen. {capital} ist mit dem Dreieck markiert.',
  'play.verdict.capitals.landed': 'Deine Markierung liegt <span class="off">{distance}</span> von {capital} entfernt.',
  'play.verdict.flag': ({ country, iso3 }) => `Das ist die Flagge ${ofCountry(iso3, country, B)}.`,
  'play.verdict.right': '<b>{country}</b>, auf Anhieb richtig.',
  'play.verdict.timeout': 'Zeit abgelaufen. Hier liegt das Land.',
  'play.verdict.pickedOff': ({ picked, pickedIso3, distance }) => `Du hast ${accCountry(pickedIso3, picked, B)} gewählt, <span class="off">${distance} daneben</span>.`,
  'play.verdict.picked': ({ picked, pickedIso3, country, iso3 }) => `Du hast ${accCountry(pickedIso3, picked, B)} gewählt. Das hier ${verb(iso3, country, 'ist', 'sind')} ${nomCountry(iso3, country)}.`,
  'play.verdict.water': 'Das ist offenes Meer, <span class="off">{distance} daneben</span>.',
  'play.compare.answer': 'die Lösung',
  'play.compare.pick': 'deine Wahl',
  // Die kleine Notiz unter den Punkten einer Runde; die Teile werden mit „ · “ verbunden.
  'play.points.noAnswer': 'keine Antwort',
  'play.points.none': 'keine Punkte',
  'play.points.streak': 'Serie ×{multiplier}',
  'play.points.timeBonus': '{points} Zeitbonus',
  'play.points.nearMiss': 'knapp daneben',
  'play.points.hint': 'Tipp −{cost}',

  // ---------- Ergebnis ----------
  'rank.0': 'Lehrling',
  'rank.1': 'Messgehilfe',
  'rank.2': 'Landvermesser',
  'rank.3': 'Oberlandvermesser',
  'rank.4': 'Chefkartograf',
  // Die Zusammenfassung ist eine Folge kurzer Sätze, mit Leerzeichen verbunden.
  'results.rightBeforeMiss': '{right} richtig vor dem ersten Fehler.',
  'results.rightFirstTime': '{right} von {total} auf Anhieb richtig.',
  'results.right': '{right} von {total} richtig.',
  'results.challenge.beat': 'Du hast die Herausforderung um {points} Punkte übertroffen.',
  'results.challenge.level': 'Gleichstand mit der Herausforderung bei {points} Punkten.',
  'results.challenge.short': 'Zur Herausforderung fehlen {points} Punkte.',
  'results.newCountries': ({ count }) => (one(count) ? `${count} neues Land auf deiner Karte gedruckt.` : `${count} neue Länder auf deiner Karte gedruckt.`),
  'results.previousBest': 'Bisheriger Rekord: {score}.',
  'results.lessonAdded': 'Die Lektion ist in deinem Kurs vermerkt.',
  'results.avgDistance': 'Im Schnitt {distance} entfernt.',
  'results.avgMiss': 'Im Schnitt {distance} daneben.',
  'results.avgAnswer': 'Im Schnitt {seconds}\u00a0s pro Antwort.',
  'results.bestStreak': 'Längste Serie: {streak}.',
  'results.newBest': 'Neuer Rekord',
  'results.complete': 'Geschafft',
  'results.score.inARow': '{score} <small>in Folge</small>',
  'results.score.daily': '{score} <small>/ {max}</small>',
  'results.row.higherlower': '{measure} vs. {country}',
  'results.row.secondTry': 'zweiter Versuch',
  'results.playAgain': 'Noch einmal spielen',
  'results.repeatLesson': 'Lektion wiederholen',
  'results.repeat': 'Wiederholen',
  'results.practise': ({ count }) => (one(count) ? 'Den einen Fehler üben' : `Die ${count} Fehler üben`),
  'results.practise.short': ({ count }) => (one(count) ? 'Fehler üben' : `${count} Fehler üben`),
  'results.challenge.link': ({ count }) => `Fordere Freunde mit diesen ${count === 10 ? 'zehn' : count} Ländern heraus`,
  'practice.title': 'Übung',
  'practice.side': '{count} Fehler',
  'practice.done': 'Fertig',
  'challenge.beat': 'Schlage {score}',
  // Der Text, mit dem der Link zur Herausforderung geteilt wird; der Link folgt dahinter. Bei einem Spiel
  // auf der ganzen Welt ist {regionName} leer.
  'challenge.share': ({ score, mode, regionName, count }) => `Ich habe bei World Survey ${score} Punkte in „${mode}“${regionName ? ` · ${regionName}` : ''} geholt. Für dich dieselben ${count} Länder:`,
  // Das Tagesergebnis, wie es geteilt wird: vier Zeilen, das Raster der farbigen Quadrate in der dritten.
  'daily.share': 'World Survey · Expedition {number}\n{score} / {max}\n{grid}\n{url}',
  'streak.banner': ({ count }) => (count <= 10 ? WORDS[count] : String(count)),

  // ---------- Flaggen-Blitz ----------
  'blitz.hint': 'Benenne so viele Flaggen, wie du kannst. Jede richtige Antwort lässt ihr Land auf dem Globus aufleuchten; eine falsche kostet drei Sekunden. Die Tasten <kbd>1</kbd>–<kbd>4</kbd> gehen auch.',
  'blitz.best': 'Dein Rekord hier: {score} Flaggen.',
  'blitz.noRecord': 'Hier gibt es noch keinen Rekord.',
  'blitz.start': 'Uhr starten',
  'blitz.ready': 'Mach dich bereit',
  'blitz.cell.named': 'Benannt',
  'blitz.cell.streak': 'Serie',
  'blitz.cell.missed': 'Fehler',
  'blitz.penalty': '−3\u00a0s',
  'blitz.timesUp': '{regionName} · Zeit um',
  'blitz.score': ({ count, score }) => `${score} <small>${one(count) ? 'Flagge' : 'Flaggen'}</small>`,
  'blitz.line': ({ named, missed, seconds }) => `${named} benannt, ${missed} Fehler${missed ? ` (${seconds} Sekunden verloren)` : ''}.`,
  'blitz.newOnMap': '{count} neu auf deiner Karte.',
  'blitz.again': 'Noch eine Runde',

  // ---------- Feldkurs, Lektionen, Wiederholung ----------
  'learn.left': 'Feldkurs',
  'learn.right': '{done} / {total} Lektionen',
  'learn.h2': 'Lerne die Welt kennen',
  'learn.hint': 'Alle 195 Länder in {total} kurzen Lektionen. Lerne ein paar Nachbarländer mit Flagge und Hauptstadt kennen, dann finde und benenne sie auf dem Globus.',
  'learn.continue': 'Weiter · Lektion {number}',
  'learn.start': 'Start · Lektion {number}',
  'learn.complete': 'Kurs abgeschlossen: alle Lektionen geschafft.',
  'learn.region.blurb': ({ count, groups }) => `${count} Länder · ${COMMAS.format(groups)}`,
  'learn.review': ({ count, reviewUrl }) =>
    `<a href="${reviewUrl}">Wiederhole ${count} ${one(count) ? 'Land' : 'Länder'}</a>, bei ${one(count) ? 'dem' : 'denen'} du danebenlagst, bevor die nächste Lektion beginnt.`,
  'learn.region.hint': ({ region: id, regionName, count, lessons }) => `Die ${count} Länder ${ofRegion(id, regionName)} in ${lessons} Lektionen. Gehe sie der Reihe nach durch oder fange irgendwo an.`,
  'learn.region.try': ({ region: id, regionName, findUrl, flagquizUrl }) => `Kennst du sie schon? Probiere das <a href="${findUrl}">Karten-Quiz ${region(id, regionName)}</a> oder das <a href="${flagquizUrl}">Flaggen-Quiz</a>.`,
  'lesson.left': 'Lektion {number} von {total}',
  'lesson.hint': ({ count }) => `${one(count) ? 'Ein Land' : `${(count <= 8 && WORDS[count]) || count} Länder`}, etwa zwei Minuten. Sieh dir jedes an, dann finde und benenne sie. Ein Fehler wird noch einmal abgefragt, bevor die Lektion endet.`,
  'lesson.best': 'Dein Rekord: {right} von {total} auf Anhieb.',
  'lesson.skip': 'Direkt zum Quiz',
  'lesson.study': 'Lernen {step} / {total}',
  'lesson.back': 'Zurück',
  'lesson.startQuiz': 'Quiz starten',
  'lesson.announce': '{country}. Hauptstadt: {capital}.',
  'lesson.capitalUnknown': 'unbekannt',
  'lesson.quiz': 'Quiz',
  'lesson.complete': 'Lektion geschafft',
  'lesson.nextLesson': 'Nächste Lektion',
  'lesson.course': 'Kurs',
  'lesson.number': 'Lektion {number}',
  // Ein Satz, der ein Land verortet. {where} ist seine Subregion oder Region ({whereId} die englische
  // Kennung dazu), {neighbours} eine Liste von höchstens vier Ländernamen, {more} die Zahl der übrigen.
  'lesson.where.island': ({ where, whereId, capital }) => `Ein Inselstaat ${inPlace(whereId, where)}. Die Hauptstadt ist ${capital}${stop(capital)}`,
  'lesson.where.noBorders': ({ where, whereId, capital }) => `Ein Land ${inPlace(whereId, where)} ohne Landgrenzen. Die Hauptstadt ist ${capital}${stop(capital)}`,
  // Der Satz steht ohne Subjekt unter dem Ländernamen, das Verb richtet sich trotzdem nach ihm:
  // „Schweiz: Liegt in …“, „Niederlande: Liegen in …“.
  'lesson.where.next': ({ where, whereId, neighbours, neighbourIso3, more, capital, country, iso3 }) => {
    const list = neighbours.map((name, i) => accCountry((neighbourIso3 || [])[i], name));
    if (more > 0) list.push(one(more) ? 'ein weiteres Land' : `${more} weitere Länder`);
    return `${verb(iso3, country, 'Liegt', 'Liegen')} ${inPlace(whereId, where)} und ${verb(iso3, country, 'grenzt', 'grenzen')} an ${AND.format(list)}. Die Hauptstadt ist ${capital}${stop(capital)}`;
  },
  'review.left': 'Wiederholung',
  'review.nothingDue': 'Nichts fällig',
  'review.h2': 'Alles erledigt',
  'review.empty.due': 'Im Moment ist nichts fällig.',
  'review.empty.none': 'Noch gibt es nichts zu wiederholen.',
  'review.empty.rule': 'Ein Land, bei dem du danebenliegst, kommt sofort hierher zurück, dann nach einem Tag, drei Tagen und zwei Wochen, bis es sitzt.',
  'review.side': '{count} fällig',
  'review.done': 'Wiederholt',
  'review.more': '{count} weitere wiederholen',
  // Lektionsgruppen (src/game/course.js). Eine Gruppe mit mehreren Lektionen zählt sie: „Westeuropa 2“.
  'course.lesson': '{group} {part}',
  'course.group.western-europe': 'Westeuropa',
  'course.group.northern-europe': 'Nordeuropa',
  'course.group.southern-europe': 'Südeuropa',
  'course.group.central-europe': 'Mitteleuropa',
  'course.group.southeast-europe': 'Südosteuropa',
  'course.group.eastern-europe': 'Osteuropa',
  'course.group.eastern-asia': 'Ostasien',
  'course.group.south-eastern-asia': 'Südostasien',
  'course.group.southern-asia': 'Südasien',
  'course.group.central-asia': 'Zentralasien',
  'course.group.western-asia': 'Westasien',
  'course.group.northern-africa': 'Nordafrika',
  'course.group.western-africa': 'Westafrika',
  'course.group.middle-africa': 'Zentralafrika',
  'course.group.eastern-africa': 'Ostafrika',
  'course.group.southern-africa': 'Südliches Afrika',
  'course.group.north-and-central-america': 'Nord- und Zentralamerika',
  'course.group.caribbean': 'Karibik',
  'course.group.south-america': 'Südamerika',
  'course.group.australia-and-melanesia': 'Australien und Melanesien',
  'course.group.polynesia-and-micronesia': 'Polynesien und Mikronesien',
  'course.group.more-countries': 'Weitere Länder',

  // ---------- Atlas ----------
  'atlas.left': 'Atlas',
  'atlas.visited': '{count} besucht',
  'atlas.h2': 'Der Atlas',
  'atlas.hint': 'Tippe ein beliebiges Land auf dem Globus an oder suche nach einem.',
  'atlas.search': 'Land oder Hauptstadt suchen',
  'atlas.showAll': 'Alle Länder farbig zeigen',
  'atlas.showSurvey': 'Meine Vermessung zeigen',
  // Wie atlasTitle im Seitenkatalog: die längste Fassung, die in 60 Zeichen passt, damit Vorlage und App denselben Titel zeigen.
  'atlas.title': ({ country, iso3 }) => {
    const q = whereIs(iso3, country);
    return [`${q} Karte auf dem 3D-Globus · World Survey`, `${q} Karte auf dem 3D-Globus`, `${q} · World Survey`].find((title) => title.length <= 60) ?? q;
  },
  'atlas.where': ({ country, iso3 }) => whereIs(iso3, country),
  'atlas.territory': 'Territorium',
  'atlas.record': ({ answered, right, surveyed }) => `${answered}-mal gefragt, ${right}-mal richtig. ${surveyed ? 'Vermessen.' : 'Noch nicht vermessen.'}`,
  'atlas.notAsked': 'Noch nicht gefragt.',
  'atlas.notInGame': 'Gehört nicht zu den 195 Ländern im Spiel und wird deshalb nie gefragt.',

  // ---------- Die Faktenkarte ----------
  'facts.capital': 'Hauptstadt',
  'facts.population': 'Bevölkerung',
  'facts.area': 'Fläche',
  'facts.area.value': '{value}\u00a0km²',
  'facts.lifeExpectancy': 'Lebenserwartung',
  'facts.lifeExpectancy.value': '{value}\u00a0Jahre',
  'facts.gdp': 'BIP',
  'facts.gdp.value': '{value}\u00a0$',
  'facts.languages': 'Sprachen',
  'facts.yearSource': '{year}, Weltbank',
  // Die Überschrift über den Nachbarn: gezählt werden souveräne Länder, Territorien getrennt davon.
  'facts.borders': ({ countries, territories }) => {
    const parts = [];
    if (countries) parts.push(countries === 1 ? 'ein Land' : `${countries} Länder`);
    if (territories) parts.push(territories === 1 ? 'ein Territorium' : `${territories} Territorien`);
    return parts.length ? `Grenzt an ${parts.join(' und ')}` : 'Grenzen';
  },
  'facts.borders.islandNation': 'Keine. Es ist ein Inselstaat.',
  'facts.borders.island': 'Keine. Es ist eine Insel.',
  'facts.borders.none': 'Keine Landgrenzen.',
  'facts.more': 'Mehr Fakten',
  'facts.fewer': 'Weniger Fakten',
  'facts.entry': 'Länderseite',
  'facts.entry.title': 'Eintrag lesen: {country}',

  // ---------- Medaillen ----------
  'medals.left': 'Medaillen',
  'medals.right': '{earned} / {total} verdient',
  'medals.h2': '{done} von {total} vermessen',
  'medals.hint': 'Länder, bei denen du richtiglagst, werden auf deinem Globus farbig gedruckt. Fehler senken den Lernstand eines Landes, sodass es öfter drankommt.',
  'medals.games': 'Spiele',
  'medals.accuracy': 'Trefferquote',
  'medals.bestStreak': 'Längste Serie',
  'medals.course': 'Feldkurs',
  'medals.course.value': '<span class="num">{done} / {total}</span> Lektionen',
  'medals.days': 'Tage in Folge',
  'medals.fastest': 'Schnellster Treffer',
  'medals.fastest.value': '{seconds}\u00a0s',
  'medals.bestScores': 'Rekorde',
  'medals.units.km': 'Entfernungen werden in Kilometern angezeigt.',
  'medals.units.mi': 'Entfernungen werden in Meilen angezeigt.',
  'medals.units.toKm': 'Auf Kilometer umstellen',
  'medals.units.toMi': 'Auf Meilen umstellen',
  'medals.saved': 'Dein Fortschritt wird nur in diesem Browser gespeichert.',
  'medals.erase': 'Meinen Fortschritt löschen',
  'medals.erase.confirm': 'Noch einmal tippen, um alles zu löschen',
  // Wie ein Rekord in „Höher oder niedriger“ seine Kennzahl in der Rekordliste nennt.
  'medals.record.mixed': 'gemischt',
  'medals.record.population': 'Bevölkerung',
  'medals.record.area': 'Fläche',
  'medals.record.gdp': 'BIP',
  'medals.record.lifeExpectancy': 'Lebenserwartung',
  'medals.record.density': 'Dichte',
  'medals.record.neighbours': 'Nachbarn',
  // Die Medaillen (src/game/achievements.js).
  'medal.first.name': 'Erster Festpunkt',
  'medal.first.text': 'Gib deine erste richtige Antwort.',
  'medal.streak5.name': 'Fünf in Folge',
  'medal.streak5.text': 'Fünf richtige Antworten in Folge.',
  'medal.streak10.name': 'Zehn in Folge',
  'medal.streak10.text': 'Zehn richtige Antworten in Folge.',
  'medal.streak25.name': 'Langer Polygonzug',
  'medal.streak25.text': 'Fünfundzwanzig richtige Antworten in Folge.',
  'medal.quick.name': 'Blitzschnell',
  'medal.quick.text': 'Eine richtige Antwort in unter zwei Sekunden.',
  'medal.perfect.name': 'Sauberes Blatt',
  'medal.perfect.text': 'Beende ein Spiel mit zehn Runden ohne Fehler.',
  'medal.pin25.name': 'Punktlandung',
  'medal.pin25.text': 'Markiere eine Hauptstadt auf 25\u00a0km genau.',
  'medal.micro.name': 'Zwergstaat-Finder',
  'medal.micro.text': 'Finde die Vatikanstadt, Monaco, San Marino, Liechtenstein, Andorra, Malta, Nauru oder Tuvalu.',
  'medal.island10.name': 'Inselhüpfer',
  'medal.island10.text': 'Zehn vermessene Inselstaaten.',
  'medal.hl15.name': 'Zahlenmensch',
  'medal.hl15.text': 'Fünfzehn in Folge bei „Höher oder niedriger“.',
  'medal.survey50.name': 'Fünfzig vermessen',
  'medal.survey50.text': '50 vermessene Länder.',
  'medal.survey100.name': 'Hundert vermessen',
  'medal.survey100.text': '100 vermessene Länder.',
  'medal.survey195.name': 'Die ganze Welt',
  'medal.survey195.text': 'Alle 195 Länder vermessen.',
  'medal.region.name': 'Region komplett',
  'medal.region.text': 'Alle Länder einer Region vermessen.',
  'medal.daily7.name': 'Sieben Expeditionen',
  'medal.daily7.text': 'Spiele die Tagesexpedition an sieben Tagen.',
  'medal.days3.name': 'Drei Tage am Stück',
  'medal.days3.text': 'Spiele an drei Tagen in Folge.',
  'medal.days7.name': 'Eine Woche im Feld',
  'medal.days7.text': 'Spiele an sieben Tagen in Folge.',
  'medal.lesson1.name': 'Erste Lektion',
  'medal.lesson1.text': 'Schließe eine Lektion des Feldkurses ab.',
  'medal.lesson10.name': 'Zehn Lektionen',
  'medal.lesson10.text': 'Schließe zehn Lektionen des Feldkurses ab.',
  'medal.course.name': 'Kurs geschafft',
  'medal.course.text': 'Schließe alle Lektionen des Feldkurses ab.',

  // ---------- Info ----------
  'about.left': 'Info',
  'about.intro': 'Jede Frage wird auf dem Globus beantwortet: das Land finden, die Hauptstadt markieren, die Flagge zuordnen, raten, welches Land mehr Einwohner hat. Nach jeder Antwort fliegt der Globus an die richtige Stelle und zeigt, wie weit du danebenlagst, dazu die Nachbarn des Landes und ein paar Fakten.',
  'about.review': ({ reviewUrl }) => `Länder, bei denen du richtigliegst, werden auf deinem eigenen Globus farbig gedruckt. Fehler kommen öfter dran, bis sie sitzen, und die <a href="${reviewUrl}">Wiederholung</a> fragt sie nach einem Tag, drei Tagen und zwei Wochen noch einmal ab.`,
  'about.course': ({ learnUrl }) => `Die Karte ist noch neu für dich? Der <a href="${learnUrl}">Feldkurs</a> bringt dir alle 195 Länder bei, in kurzen Lektionen mit benachbarten Ländern, ihren Flaggen und Hauptstädten.`,
  'about.pages': ({ countriesUrl, listsUrl, sitemapUrl }) => `Jedes Land hat außerdem eine Länderseite zum Nachschlagen, mit Karte, Zahlen und Nachbarn: <a href="${countriesUrl}">Stöbere durch alle 195</a> oder sieh sie dir in den <a href="${listsUrl}">Listen</a> nach Rang sortiert an. Die <a href="${sitemapUrl}">Sitemap</a> verlinkt jede Seite.`,
  'about.the195.h': 'Die 195',
  'about.the195': 'Das Spiel fragt nach den 193 Mitgliedstaaten der Vereinten Nationen sowie nach der Vatikanstadt und Palästina. Andere Gebiete auf der Karte, etwa Grönland oder Taiwan, lassen sich antippen und werden benannt, aber nie abgefragt.',
  'about.data.h': 'Deine Daten',
  'about.data': 'Kein Konto, keine Werbung, keine Cookies. Punkte und Fortschritt bleiben im lokalen Speicher dieses Browsers.',
  'about.analytics': 'Die Website zählt Seitenaufrufe und beendete Spiele mit Plausible, einer Analyse ohne Cookies, um zu sehen, welche Modi gespielt werden. Dabei werden keine personenbezogenen Daten erfasst, und die Zählung entfällt, wenn dein Browser „Do Not Track“ oder „Global Privacy Control“ sendet.',
  'about.sources.h': 'Quellen',
  // Hinter dem Namen einer Quelle: ihre Lizenz und der Tag, an dem die Daten abgerufen wurden.
  'about.source': '· {licence} · abgerufen am {date}',
  'about.licences': 'Die Länderdaten sind aus world-countries abgeleitet, unter der <a href="https://opendatacommons.org/licenses/odbl/1-0/" rel="noopener" target="_blank">Open Database License</a>; die Zahlen der Weltbank werden unter <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener" target="_blank">CC BY 4.0</a> verwendet.',
  'about.years': 'Bevölkerung, BIP und Lebenserwartung sind die jeweils neuesten Werte der Weltbank, deshalb unterscheiden sich die Jahre von Land zu Land. Die Grenzen folgen Natural Earth, das De-facto-Grenzen zeigt; eine Stellungnahme zu einem Streitfall sind sie nicht.',
  'about.type': 'Gezeichnet mit three.js (MIT). Schriften: Archivo, Source Serif 4 und JetBrains Mono unter der SIL Open Font License.',
  'about.madeBy': 'Gemacht von <a href="https://aimantas.com/" rel="noopener">Aimantas</a>.',
  'about.open': ({ repoUrl }) => `Der Code ist quelloffen und liegt auf <a href="${repoUrl}" rel="noopener">GitHub</a>, zusammen mit der Datenpipeline. Wo eine Quelle falsch ist, steht die Berichtigung als datierte Korrektur mit ihrer Begründung direkt bei den Daten.`,
  'about.contact': ({ privacyUrl }) => `Fragen, Korrekturen oder Ideen: <a href="mailto:hello@aimantas.com">hello@aimantas.com</a>. Wie die Website mit Daten umgeht: <a href="${privacyUrl}">Datenschutz</a>.`,

  // ---------- Die Seite, die nicht auf der Karte ist (404.html) ----------
  'notfound.title': 'Nicht auf der Karte · World Survey',
  'notfound.lede': 'Diese Seite steht nicht auf der Karte',
  'notfound.h1': 'Außerhalb des Blatts',
  'notfound.text': 'Zu dieser Adresse gibt es hier keine Seite. Das Spiel und die Länderseiten sind nur einen Fingertipp entfernt.',
  'notfound.play': 'World Survey spielen',
  'notfound.learn': 'Lernen',
  'notfound.countries': 'Länder',
  'notfound.lists': 'Listen',
  'notfound.sitemap': 'Sitemap',

  // ---------- Routen (src/routes.js): Titel, Beschreibung, h1 und Einleitung jeder Seite des Spiels ----------
  'route.home.title': 'Geografiespiel: Länder, Flaggen und Hauptstädte · World Survey',
  'route.home.description': 'Finde Länder, markiere Hauptstädte und ordne Flaggen zu, auf einem 3D-Reliefglobus. Kostenlos und ohne Anmeldung; deine Weltkarte füllt sich, während du lernst.',
  'route.home.h1': 'Geografiespiel: die Welt vermessen',
  'route.home.intro': 'Ein Geografie-Spiel auf einem 3D-Reliefglobus. Jede Antwort gibst du direkt auf dem Globus: das Land finden, die Hauptstadt markieren, die Flagge zuordnen. Nach jeder Antwort fliegt der Globus an die richtige Stelle und zeigt, wie weit du danebenlagst. Länder, bei denen du richtigliegst, werden auf deiner eigenen Karte farbig gedruckt.',
  'route.daily.title': 'Tagesexpedition · World Survey',
  'route.daily.description': 'Fünf Geografie-Runden auf dem 3D-Globus, heute für alle dieselben: Finde ein Land, eine Flagge, eine Hauptstadt und mehr. Teile dein Ergebnisraster.',
  'route.daily.h1': 'Tagesexpedition',
  'route.daily.intro': 'Fünf Runden am Tag, für alle dieselben: ein Land finden, eine Flagge verorten, eine Hauptstadt markieren, ein markiertes Land benennen und eine schwierigere Suche. Es gibt bis zu 5.000 Punkte, und das Ergebnisraster kannst du teilen.',
  'route.find.title': 'Länder-Quiz auf dem 3D-Globus: Finde das Land · World Survey',
  'route.find.description': 'Ein Ländername erscheint, du tippst das Land auf dem Globus an. Fehler zählen nach Entfernung, und der Globus zeigt, wo es liegt. 195 Länder, fünf Regionen.',
  'route.find.h1': 'Land finden',
  'route.find.intro': 'Ein Ländername erscheint, und du tippst das Land auf einem 3D-Reliefglobus an. Richtige Antworten bringen 1.000 Punkte plus Zeitbonus; knapp daneben zählt nach der Entfernung zur Grenze, und der Globus fliegt zur Lösung und zeichnet den Fehler in Kilometern ein.',
  'route.capitals.title': 'Hauptstädte-Quiz auf dem 3D-Globus · World Survey',
  'route.capitals.description': 'Markiere jede Hauptstadt auf dem Globus. 1.000 Punkte im Umkreis von 25\u00a0km, weniger, je weiter du danebenliegst. Lerne die Hauptstädte der Welt in 3D.',
  'route.capitals.h1': 'Hauptstadt markieren',
  'route.capitals.intro': 'Eine Hauptstadt erscheint, und du setzt deine Markierung dorthin, wo du sie vermutest. Im Umkreis von 25\u00a0km gibt es die vollen 1.000 Punkte; mit der Entfernung sinkt die Punktzahl, bis auf null bei 2.500\u00a0km, und die Auflösung zeigt die echte Stelle und den Abstand.',
  'route.capitalsHub.title': 'Hauptstädte-Spiele: Quiz und Markieren · World Survey',
  'route.capitalsHub.description': 'Zwei Wege, die Hauptstädte der Welt zu lernen: Wähle die Hauptstadt aus vier Namen oder markiere sie auf dem 3D-Globus und sieh, wie nah du dran warst.',
  'route.capitalsHub.h1': 'Hauptstädte',
  'route.capitalsHub.intro': 'Zwei Hauptstadt-Spiele. Im Hauptstädte-Quiz wird ein Land genannt, und du wählst seine Hauptstadt aus vieren. Bei „Hauptstadt markieren“ wird die Stadt genannt, und du setzt deine Markierung dorthin, wo du sie vermutest.',
  'route.capitalquiz.title': 'Hauptstädte-Quiz: Wähle die Hauptstadt · World Survey',
  'route.capitalquiz.description': 'Ein Land wird genannt, du wählst seine Hauptstadt aus vier Optionen. Die falschen sind Hauptstädte aus derselben Weltgegend, und der Globus fliegt zur Lösung.',
  'route.capitalquiz.h1': 'Hauptstädte-Quiz',
  'route.capitalquiz.intro': 'Ein Land und vier Hauptstädte. Wähle die richtige, und der Globus fliegt zum Land und markiert seine Hauptstadt. Alle 195 Hauptstädte, von leicht bis schwer.',
  'route.name.title': 'Land benennen: Geografie-Quiz · World Survey',
  'route.name.description': 'Der Globus markiert ein Land; wähle seinen Namen aus vieren oder tippe ihn auf „Schwer“ ein. So lernst du schnell Umriss und Lage jedes Landes.',
  'route.name.h1': 'Land benennen',
  'route.name.intro': 'Der Globus fliegt zu einem hervorgehobenen Land, und du benennst es: vier Optionen auf „Leicht“ und „Normal“, auf „Schwer“ tippst du den Namen mit Vorschlägen ein.',
  'route.streak.title': 'Geografie-Serie: ein Leben, Multiplikator · World Survey',
  'route.streak.description': 'Gemischte Geografie-Runden mit einem Multiplikator bis ×5. Eine falsche Antwort beendet den Lauf. Wie lang wird deine Serie?',
  'route.streak.h1': 'Serie',
  'route.streak.intro': 'Gemischte Runden aus Finden, Benennen und Flaggenfragen. Jede Folge richtiger Antworten hebt den Multiplikator, bis auf ×5; ein Fehler beendet sie.',
  'route.flagsHub.title': 'Flaggenspiele: Quiz, ähnliche Flaggen, Blitz · World Survey',
  'route.flagsHub.description': 'Fünf Wege, die Flaggen der Welt zu lernen: klassisches Quiz, ähnliche Flaggen, ein 60-Sekunden-Blitz und die Suche nach dem Land jeder Flagge auf dem Globus.',
  'route.flagsHub.h1': 'Flaggen',
  'route.flagsHub.intro': 'Fünf Flaggenspiele: ein klassisches Flaggen-Quiz mit vier Namen, ähnliche Flaggen, bei denen jede falsche Antwort ein Beinahe-Zwilling ist, ein 60-Sekunden-Blitz und zwei Modi, die auf dem Globus gespielt werden.',
  'route.flagquiz.title': 'Flaggen-Quiz: Errate das Land an der Flagge · World Survey',
  'route.flagquiz.description': 'Du siehst eine Flagge, wählst das Land aus vier Namen und siehst zu, wie der Globus hinfliegt. Die Flaggen aller Länder, von leicht bis schwer.',
  'route.flagquiz.h1': 'Flaggen-Quiz',
  'route.flagquiz.intro': 'Eine Flagge und vier Ländernamen. Wähle den richtigen, und der Globus fliegt zu diesem Land und zeigt Hauptstadt, Nachbarn und Fakten.',
  'route.lookalikes.title': 'Ähnliche Flaggen: Tschad oder Rumänien? · World Survey',
  'route.lookalikes.description': 'Oft verwechselt: Tschad und Rumänien, Indonesien und Monaco, Irland und die Elfenbeinküste. Jede falsche Antwort ist ein Beinahe-Zwilling, direkt daneben.',
  'route.lookalikes.h1': 'Ähnliche Flaggen',
  'route.lookalikes.intro': 'Fünfundzwanzig Gruppen von Flaggen, die leicht zu verwechseln sind. Jede falsche Option sieht der richtigen zum Verwechseln ähnlich, und bei einem Fehler siehst du beide Flaggen nebeneinander und lernst den Unterschied.',
  'route.flagblitz.title': 'Flaggen-Blitz: Flaggen-Quiz in 60 Sekunden · World Survey',
  'route.flagblitz.description': 'Benenne in 60 Sekunden so viele Flaggen, wie du kannst. Eine falsche Antwort kostet drei Sekunden, und jede richtige lässt ihr Land auf dem Globus aufleuchten.',
  'route.flagblitz.h1': 'Flaggen-Blitz',
  'route.flagblitz.intro': 'Sechzig Sekunden auf der Uhr. Benenne so viele Flaggen wie möglich, jeweils aus vier Optionen; eine falsche Antwort kostet drei Sekunden, und jede richtige lässt ihr Land auf dem Globus aufleuchten.',
  'route.flags.title': 'Flaggenjagd: Land zur Flagge am Globus finden · World Survey',
  'route.flags.description': 'Eine Flagge erscheint, und du legst den Finger auf ihr Land auf dem 3D-Globus. Bei Fehlern siehst du die Entfernung zur richtigen Antwort.',
  'route.flags.h1': 'Flaggenjagd',
  'route.flags.intro': 'Eine Flagge erscheint, und du tippst ihr Land auf dem Globus an. Knapp daneben zählt nach Entfernung, und die Auflösung zeigt, wo das Land wirklich liegt.',
  'route.flagmatch.title': 'Flagge zuordnen: Flagge des markierten Landes · World Survey',
  'route.flagmatch.description': 'Der Globus markiert ein Land, und du wählst seine Flagge aus vieren. So lernst du Flaggen und Lage zusammen.',
  'route.flagmatch.h1': 'Flagge zuordnen',
  'route.flagmatch.intro': 'Der Globus fliegt zu einem markierten Land, und du wählst seine Flagge aus vier Optionen.',
  'route.hlHub.title': 'Höher oder niedriger: Länderstatistik-Spiel · World Survey',
  'route.hlHub.description': 'Welches Land hat mehr Einwohner, mehr Fläche, die größere Wirtschaft oder höhere Lebenserwartung? Höher oder niedriger mit Weltbank-Zahlen auf dem 3D-Globus.',
  'route.hlHub.h1': 'Höher oder niedriger',
  'route.hlHub.intro': 'Zwei Länder, eine Zahl. Wähle eine Kennzahl: Bevölkerung, Fläche, BIP, Lebenserwartung, Dichte oder nur Nachbarn. Ein falscher Tipp beendet den Lauf, und jeder Wert zeigt Jahr und Quelle.',
  // Eine Seite je Kennzahl von „Höher oder niedriger“: je ein Name und ein Kurztext, eingesetzt in die
  // vier Vorlagen darunter.
  'route.hl.mixed.name': 'Gemischte Kennzahlen',
  'route.hl.mixed.blurb': 'Jede Runde eine andere Kennzahl: Bevölkerung, Fläche, BIP, Lebenserwartung oder Dichte.',
  'route.hl.population.name': 'Bevölkerung',
  'route.hl.population.blurb': 'Welches Land hat mehr Einwohner? Bevölkerungszahlen der Weltbank, verglichen auf dem Globus.',
  'route.hl.area.name': 'Fläche',
  'route.hl.area.blurb': 'Welches Land ist tatsächlich größer? Gesamtfläche in Quadratkilometern, verglichen auf dem Globus.',
  'route.hl.economy.name': 'Wirtschaft',
  'route.hl.economy.blurb': 'Welches Land hat das größere BIP in US-Dollar? Zahlen der Weltbank, verglichen auf dem Globus.',
  'route.hl.life-expectancy.name': 'Lebenserwartung',
  'route.hl.life-expectancy.blurb': 'Wo leben die Menschen länger? Lebenserwartung bei der Geburt laut Weltbank, verglichen auf dem Globus.',
  'route.hl.density.name': 'Bevölkerungsdichte',
  'route.hl.density.blurb': 'Wo leben die Menschen dichter beisammen? Einwohner pro Quadratkilometer, verglichen auf dem Globus.',
  'route.hl.neighbours.name': 'Nachbarn',
  'route.hl.neighbours.blurb': 'Nur Länder mit gemeinsamer Grenze, mit gemischten Kennzahlen. Lerne, wie Nachbarn im Vergleich dastehen.',
  // Deutsche Substantive bleiben groß: kein toLowerCase wie im Englischen.
  'route.hl.title': ({ name }) => `Höher oder niedriger: ${name} · World Survey`,
  'route.hl.description': '{blurb} Ein falscher Tipp beendet den Lauf.',
  'route.hl.h1': 'Höher oder niedriger: {name}',
  'route.hl.intro': '{blurb} Nach jeder Antwort zeigt das Spiel, um wie viel höher oder niedriger das zweite Land liegt.',
  // Quiz mit einer Seite je Region. {region} ist die englische Kennung (Europe, Asia, Africa, Americas,
  // Oceania); der deutsche Name kommt aus ./grammar/de.js, außer der Aufrufer reicht {regionName} mit.
  'route.region.find.title': ({ region: id, regionName }) => `Karten-Quiz ${region(id, regionName)}: Finde die Länder · World Survey`,
  'route.region.find.description': ({ region: id, regionName, count }) => `Finde die ${count} Länder ${ofRegion(id, regionName)} auf dem 3D-Reliefglobus. Tippe jedes an; ein Fehler zeigt, wie viele Kilometer du danebenlagst und wo das Land wirklich liegt.`,
  'route.region.find.h1': ({ region: id, regionName }) => `Karten-Quiz ${region(id, regionName)}`,
  'route.region.find.intro': ({ region: id, regionName, count }) => `Ein Land ${ofRegion(id, regionName)} wird genannt, und du tippst es auf einem 3D-Reliefglobus an. ${region(id, regionName)} hat ${count} Länder; ein Spiel fragt zehn davon ab, und die, bei denen du danebenliegst, kommen öfter dran.`,
  'route.region.capitals.title': ({ region: id, regionName }) => `Hauptstädte ${ofRegion(id, regionName)}: Quiz auf dem 3D-Globus · World Survey`,
  'route.region.capitals.description': ({ region: id, regionName, count }) => `Markiere die Hauptstädte ${ofRegion(id, regionName)}: ${count} Hauptstädte, gewertet danach, wie nah du landest. Der Globus zeigt die echte Stelle und den Abstand in Kilometern.`,
  'route.region.capitals.h1': ({ region: id, regionName }) => `Hauptstädte ${ofRegion(id, regionName)}`,
  'route.region.capitals.intro': ({ region: id, regionName }) => `Eine Hauptstadt ${ofRegion(id, regionName)} erscheint, und du setzt deine Markierung dorthin, wo du sie vermutest. Im Umkreis von 25\u00a0km gibt es die vollen 1.000 Punkte, und die Auflösung zeichnet den Abstand zwischen deiner Markierung und der Stadt ein.`,
  'route.region.name.title': ({ region: id, regionName }) => `Länder-Quiz ${region(id, regionName)}: Welches Land ist das? · World Survey`,
  'route.region.name.description': ({ region: id, regionName, count }) => `Der Globus markiert eines der ${count} Länder ${ofRegion(id, regionName)}; wähle seinen Namen aus vieren oder tippe ihn auf „Schwer“ ein. So lernst du jeden Umriss und seine Lage.`,
  'route.region.name.h1': ({ region: id, regionName }) => `Länder-Quiz ${region(id, regionName)}`,
  'route.region.name.intro': ({ region: id, regionName }) => `Der Globus fliegt zu einem hervorgehobenen Land ${ofRegion(id, regionName)}, und du benennst es. Die falschen Optionen sind seine Nachbarn, so lernst du in jeder Runde, wer neben wem liegt.`,
  'route.region.flagquiz.title': ({ region: id, regionName }) => `Flaggen-Quiz ${region(id, regionName)} · World Survey`,
  'route.region.flagquiz.description': ({ region: id, regionName, count }) => `Benenne die ${count} Flaggen ${ofRegion(id, regionName)}: eine Flagge und vier Länder, dann fliegt der Globus zum richtigen. Die falschen Optionen stammen aus derselben Weltgegend.`,
  'route.region.flagquiz.h1': ({ region: id, regionName }) => `Flaggen-Quiz ${region(id, regionName)}`,
  'route.region.flagquiz.intro': ({ region: id, regionName }) => `Eine Flagge aus ${region(id, regionName)} und vier Ländernamen. Wähle den richtigen, und der Globus fliegt hin, mit Hauptstadt, Nachbarn und ein paar Fakten.`,
  'route.learn.title': 'Länder der Welt lernen: 39 Lektionen · World Survey',
  'route.learn.description': 'Ein kostenloser Kurs auf dem 3D-Globus: 39 kurze Lektionen mit Nachbarländern, ihren Flaggen und Hauptstädten. Lerne ein paar, dann beweise es auf der Karte.',
  'route.learn.h1': 'Feldkurs',
  'route.learn.intro': 'Alle 195 Länder in 39 kurzen Lektionen. Jede Lektion zeigt vier bis sechs Nachbarländer auf dem Globus mit ihren Flaggen und Hauptstädten und lässt dich sie dann finden und benennen. Ein Land, bei dem du danebenliegst, wird noch einmal abgefragt, bevor die Lektion endet.',
  'route.learnRegion.title': ({ region: id, regionName }) => `Länder ${ofRegion(id, regionName)} lernen · World Survey`,
  'route.learnRegion.description': ({ region: id, regionName, count }) => `Lerne alle ${count} Länder ${ofRegion(id, regionName)} in kurzen Lektionen auf dem 3D-Globus: wo jedes liegt, seine Flagge und seine Hauptstadt, immer ein paar Nachbarn auf einmal.`,
  'route.learnRegion.h1': ({ region: id, regionName }) => `${region(id, regionName)} kennenlernen`,
  'route.learnRegion.intro': ({ region: id, regionName, count }) => `Die ${count} Länder ${ofRegion(id, regionName)}, immer ein paar Nachbarn auf einmal. Jede Lektion zeigt die Länder auf dem Globus mit ihren Flaggen und Hauptstädten und prüft dann, ob du sie finden und benennen kannst.`,
  // Die Seite einer Lektion: ihr Name, wie viele Länder sie lehrt, deren Namen.
  'route.lesson.title': ({ name, count }) => `${name}: ${count} Länder lernen · World Survey`,
  'route.lesson.description': ({ number, countries }) => `Lektion ${number} des Feldkurses von World Survey: ${COMMAS.format(countries)}. Lerne sie auf dem 3D-Globus kennen, dann finde und benenne sie.`,
  'route.review.title': 'Wiederhole deine Schwachstellen · World Survey',
  'route.review.description': 'Eine kurze Wiederholung der Länder, bei denen du danebenlagst, in wachsenden Abständen, bis sie sitzen. Dein Fortschritt bleibt in diesem Browser.',
  'route.review.h1': 'Wiederholung',
  'route.review.intro': 'Länder, bei denen du danebenlagst, kommen nach einem Tag hierher zurück, dann nach drei Tagen, dann nach zwei Wochen. Jede Wiederholung fragt bis zu zehn davon ab.',
  'route.atlas.title': 'Weltatlas auf dem 3D-Globus · World Survey',
  'route.atlas.description': 'Erkunde alle 195 Länder auf einem 3D-Reliefglobus: Tippe ein beliebiges Land an, und du siehst Hauptstadt, Bevölkerung, Fläche, Nachbarn und Flagge.',
  'route.atlas.h1': 'Atlas',
  'route.atlas.intro': 'Tippe ein beliebiges Land auf dem Globus an oder suche nach Name oder Hauptstadt, um Flagge, Hauptstadt, Bevölkerung, Fläche, Lebenserwartung und Nachbarn zu sehen.',
  'route.medals.title': 'Deine Vermessung und Medaillen · World Survey',
  'route.medals.description': 'Die Länder, die du vermessen hast, deine Rekorde und die Medaillen, die du verdient hast. Dein Fortschritt bleibt in diesem Browser.',
  'route.medals.h1': 'Medaillen',
  'route.medals.intro': 'Dein Fortschritt: vermessene Länder nach Region, abgeschlossene Lektionen, Rekorde, Trefferquote und Medaillen. Alles wird nur in diesem Browser gespeichert.',
  'route.about.title': 'Über World Survey · Quellen und Nachweise',
  'route.about.description': 'Wie World Survey funktioniert, woher die Daten stammen (Natural Earth, Weltbank, world-countries, flag-icons) und wie dein Fortschritt gespeichert wird.',
  'route.about.h1': 'Über World Survey',
  'route.about.intro': 'World Survey ist ein Geografie-Spiel auf einem 3D-Reliefglobus, gemacht von Aimantas. Daten: Natural Earth, Weltbank, world-countries, Wikidata, flag-icons und AWS Terrain Tiles; jede Zahl nennt ihr Jahr und ihre Quelle. Kein Konto, keine Werbung, keine Cookies; dein Fortschritt bleibt in deinem Browser. Der Code ist quelloffen und liegt auf GitHub. Fragen und Korrekturen: hello@aimantas.com.',
};
