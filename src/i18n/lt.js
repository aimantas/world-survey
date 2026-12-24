// World Survey lietuviškai (bendrinė kalba, kreipiamasi „tu“). Tie patys raktai kaip en.js; sutartis
// aprašyta tools/i18n/README.md, `node src/i18n/check.mjs lt` palygina su anglišku tekstu.
//
// ŽODYNĖLIS: vienas žodis vienai sąvokai, visur tas pats.
//   World Survey          produkto pavadinimas, neverčiamas.
//   survey, surveyed      išžvalgyti, išžvalgyta: šalis, į kurią atsakei teisingai, yra „išžvalgyta“ ir tavo gaublyje
//                         atspausdinama spalvotai. „Išžvalgyta“ – ir žalias antspaudas, ir skaitiklis viršuje;
//                         „Išžvalgytos šalys“ – skaitiklio pavadinimas. Show my survey = Rodyti, ką išžvalgei.
//   sheet, sheet index    lapas, lapų rodyklė (pradinis sąrašas su režimais). Centre of sheet = Lapo centras.
//   expedition            ekspedicija; Daily expedition = Dienos ekspedicija; Expedition 12 = Ekspedicija Nr. 12.
//   field course, course  lauko kursas, trumpai – kursas.
//   lesson                pamoka; Lesson 3 = 3 pamoka (skaitmuo prieš daiktavardį – kelintinis).
//   review                kartojimas; veiksmažodis – kartoti, pakartoti.
//   quiz                  viktorina (žemėlapio viktorina, vėliavų viktorina, sostinių viktorina).
//   medal                 medalis.
//   streak, in a row      serija; iš eilės. Best streak = Ilgiausia serija.
//   best, record          rekordas (Rekordas 9 200, Naujas rekordas).
//   round                 raundas.
//   miss, missed          klaida, neatspėti („šalys, kurių neatspėjai“); antspaudas – „Nepataikyta“;
//                         near miss = beveik; „pro šalį“ – kiek nepataikyta („240 km pro šalį“).
//   pin, mark             smeigtukas, įsmeigti; pažymėti (Pažymėk Limą). Your mark = Tavo žymė.
//   hint                  užuomina (Kompaso užuomina). guess = spėjimas.
//   measure               rodiklis (Daugiau ar mažiau). answer = atsakymas.
//   challenge             iššūkis; mesti iššūkį.
//   atlas                 atlasas; Country page = šalies puslapis; Territory = teritorija.
//   globe                 gaublys; 3D relief globe = 3D reljefo gaublys. tap = bakstelėti, press = spausti.
//   Režimai               Find it = Rask šalį · Name it = Įvardyk šalį · Flag hunt = Vėliavų medžioklė ·
//                         Flag quiz = Vėliavų viktorina · Flag match = Priskirk vėliavą · Flag blitz = Vėliavų žaibas ·
//                         Lookalike flags = Panašios vėliavos · Capital pin = Sostinės smeigtukas ·
//                         Capital quiz = Sostinių viktorina · Higher or lower = Daugiau ar mažiau · Streak = Serija ·
//                         Daily expedition = Dienos ekspedicija · Lesson = Pamoka · Review = Kartojimas.
//   Sunkumas              Easy = Lengvas · Normal = Įprastas · Hard = Sunkus · Tricky = Klastingas (lygis).
//   Rangai                Mokinys · Lauko padėjėjas · Matininkas · Vyresnysis matininkas · Vyriausiasis kartografas.
//   Navigacija            Learn = Mokytis · Countries = Šalys · Medals = Medaliai · About = Apie · Lists = Sąrašai ·
//                         Site map = Svetainės žemėlapis.
//   Rodikliai             Population = Gyventojai (gyventojų skaičius) · Area = Plotas · GDP = BVP ·
//                         Economy = Ekonomika · Life expectancy = Gyvenimo trukmė · Density = Tankis (puslapio
//                         pavadinime – Gyventojų tankis) · Neighbours = Kaimynės (kaimyninės šalys) ·
//                         World Bank = Pasaulio bankas.
//
// RAŠYBA
//   Kabutės „…“ aplink režimų pavadinimus tekste. Nepertraukiamasis tarpas ( ) tarp skaičiaus ir vieneto.
//   Brūkšnys – su tarpais („Sostinė – Lima“), kaip lietuvių kalboje vardijant. Skaičiai, vienetai ir datos ateina
//   suformatuoti; tik tekste įrašyti skaičiai parašyti čia (1 000, 25 km). Žaidėjo giminės nežinome,
//   todėl vengiama dalyvių ir būdvardžių, kurie su juo derintųsi („suklydai“, ne „buvai neteisus“).
//
// GRAMATIKA
//   Šalių pavadinimai ateina iš data/names.json ir niekada neįrašomi čia (išskyrus kelis sakinius, kuriuose
//   juos fiksuotai mini ir anglų tekstas). Kur sakinys mini šalį, ./grammar/lt.js ją linksniuoja: „Latvijos
//   sostinė“, „Rask Latviją“, „ribojasi su Latvija“, „Jungtinėse Amerikos Valstijose“. Regionai – taip pat:
//   „Europos šalys“, „Karibuose“. Daiktavardis po skaičiaus derinamas pagal Intl.PluralRules('lt'):
//   1 šalis, 2–9 šalys, 10–20 šalių, 21 šalis.

import {
  accCountry, accPlace, capitalise, datCountry, genCountry, genPlace, inPlace, insCountry, nomCountry, placeName, plural,
} from './grammar/lt.js';

// „A, B ir C“; „A, B, C“ (Lietuvos CLDR sąrašo be jungtuko šablonas kablelių nededa, todėl jungiama ranka)
const AND = new Intl.ListFormat('lt', { style: 'long', type: 'conjunction' });
const COMMAS = (items) => items.map(String).join(', ');
const WORDS = ['', 'Vienas', 'Du', 'Trys', 'Keturi', 'Penki', 'Šeši', 'Septyni', 'Aštuoni', 'Devyni', 'Dešimt'];
const B = (text) => `<b>${text}</b>`;
// Suformatuotas skaičius („1 200“, „9,5“) vėl skaičiumi, kad būtų galima parinkti daiktavardžio formą.
const num = (s) => Number(String(s).replace(/[\s  ]/g, '').replace(',', '.'));
// Regionas sakinyje. Maršrutai žino tik anglišką kodą, žaidimo vaizdai – ir pavadinimą.
const regionGen = (id, name) => genPlace(id, name);
const regionNom = (id, name) => placeName(id, name);
// Sakinio taškas po pavadinimo, kuris pats baigiasi tašku.
const stop = (name) => (String(name).endsWith('.') ? '' : '.');
// „3,4 karto“, „3 kartus“, „12 kartų“ (kiek kartų daugiau)
const times = (ratio) => (/[,.]/.test(String(ratio)) ? `${ratio} karto` : `${ratio} ${plural(num(ratio), 'kartą', 'kartus', 'kartų')}`);
const streakOf = (days) => `${days} ${plural(days, 'dienos', 'dienų', 'dienų')} serija`;

export default {
  // ---------- Lapas: antraštė, paraštės, įkėlimas ----------
  'shell.wordmark': 'World Survey',
  'page.about': 'Apie šį puslapį',
  'shell.home': 'World Survey pradžia',
  'shell.globe': 'Interaktyvus gaublys',
  'shell.webgl': 'Šiam žaidimui gaubliui piešti reikia WebGL. Pabandyk kitą naršyklę arba įjunk aparatinį spartinimą.',
  'shell.noscript': 'World Survey – žaidimas, jam reikia JavaScript.',
  'nav.label': 'Skiltys',
  'nav.learn': 'Mokytis',
  'nav.atlas': 'Atlasas',
  'nav.countries': 'Šalys',
  'nav.medals': 'Medaliai',
  'nav.about': 'Apie',
  'lang.label': 'Kalba',
  'meter.label': 'Išžvalgytos šalys',
  'meter.title': 'Išžvalgyta',
  'sound.on': 'Garsas įjungtas',
  'sound.off': 'Garsas išjungtas',
  'margin.label': 'Žemėlapio paraštė',
  'margin.centre': 'Lapo centras · {coords}',
  'legend.mark': 'Tavo žymė',
  'legend.capital': 'Sostinė',
  'legend.answer': 'Atsakymas',
  'legend.boundary': 'Siena',
  'units.km': 'Atstumai kilometrais. Spausk, kad perjungtum.',
  'units.mi': 'Atstumai myliomis. Spausk, kad perjungtum.',
  'units.under': '< 1 {unit}',
  'compass.label': 'Kompasas. Spausk, kad žemėlapis atsisuktų šiaure į viršų.',
  'compass.hinting': 'Kompasas rodo atsakymo kryptį',
  'compass.here': 'čia',
  'compass.readout': '{distance} {direction}',
  // Pasaulio kryptys: Š – šiaurė, R – rytai, P – pietūs, V – vakarai.
  'compass.n': 'Š',
  'compass.ne': 'ŠR',
  'compass.e': 'R',
  'compass.se': 'PR',
  'compass.s': 'P',
  'compass.sw': 'PV',
  'compass.w': 'V',
  'compass.nw': 'ŠV',
  'globe.label': 'Interaktyvus gaublys. Tempimas jį suka, slinkimas arba suėmimas dviem pirštais priartina, rodyklių klavišai stumdo vaizdą, o Q ir E arba tempimas dešiniuoju pelės klavišu pasuka žemėlapį.',
  'ocean.pacific': 'Ramusis vandenynas',
  'ocean.atlantic': 'Atlanto vandenynas',
  'ocean.indian': 'Indijos vandenynas',
  'ocean.arctic': 'Arkties vandenynas',
  'ocean.southern': 'Pietų vandenynas',
  'boot.right': 'Spausdinamas lapas',
  'boot.loading': 'Įkeliamas reljefas, sienos ir 195 šalys…',
  'boot.failed.right': 'Nepavyko paleisti',
  'boot.failed.globe': 'Gaublio šioje naršyklėje paleisti nepavyko.',
  'boot.failed.data': 'Gaublio šioje naršyklėje paleisti nepavyko, nes neįsikėlė žemėlapio duomenys.',
  'boot.failed.hint': 'Įkelk puslapį iš naujo. Jei vis kartojasi, pabandyk naujausią Chrome, Safari ar Firefox su įjungtu aparatiniu spartinimu.',
  'toast.medal': 'Gautas medalis',
  'toast.copied': 'Nukopijuota',
  'toast.resultCopied': 'Rezultatas nukopijuotas į iškarpinę',
  'toast.linkCopied': 'Nuoroda nukopijuota',
  'toast.challengeCopied': 'Iššūkio nuoroda nukopijuota',

  // ---------- Bendri žodžiai ----------
  'common.sheetIndex': 'Lapų rodyklė',
  'common.best': 'Rekordas {score}',
  'common.shareResult': 'Dalytis rezultatu',
  'common.start': 'Pradėti',
  'common.next': 'Toliau',
  'common.inARow': 'iš eilės',
  'common.flagOf': ({ country, iso3 }) => `${genCountry(iso3, country)} vėliava`,
  'common.otherModes': 'Kiti režimai',
  'quit.title': 'Išeiti iš žaidimo?',
  'quit.body': 'Jei išeisi, šio žaidimo tęsti nebegalėsi.',
  'quit.stay': 'Žaisti toliau',
  'quit.leave': 'Išeiti',
  'stamp.surveyed': 'Išžvalgyta',
  'stamp.new': 'Nauja',
  'stamp.time': 'Laikas baigėsi',
  'stamp.missed': 'Nepataikyta',
  'tag.next': 'Kita',
  'tag.startHere': 'Pradėk čia',
  'tag.seconds': '60 s',
  'tag.tricky': 'Klastingas',
  'tag.globe': 'Gaublyje',
  'region.World': 'Pasaulis',
  'difficulty.easy': 'Lengvas',
  'difficulty.normal': 'Įprastas',
  'difficulty.hard': 'Sunkus',

  // ---------- Režimai (src/game/modes.js) ----------
  'mode.find.name': 'Rask šalį',
  'mode.find.blurb': 'Šalies pavadinimas. Rask ją gaublyje.',
  'mode.flags.name': 'Vėliavų medžioklė',
  'mode.flags.blurb': 'Vėliava. Padėk pirštą ant jos šalies.',
  'mode.capitals.name': 'Sostinės smeigtukas',
  'mode.capitals.blurb': 'Sostinė. Įsmeik smeigtuką kuo arčiau jos.',
  'mode.capitalquiz.name': 'Sostinių viktorina',
  'mode.capitalquiz.blurb': 'Šalis ir keturios sostinės. Pasirink teisingą.',
  'mode.name.name': 'Įvardyk šalį',
  'mode.name.blurb': 'Gaublys pažymi šalį. Kuri tai?',
  'mode.flagmatch.name': 'Priskirk vėliavą',
  'mode.flagmatch.blurb': 'Gaublys pažymi šalį. Pasirink jos vėliavą.',
  'mode.flagquiz.name': 'Vėliavų viktorina',
  'mode.flagquiz.blurb': 'Vėliava ir keturi pavadinimai. Pasirink teisingą.',
  'mode.lookalikes.name': 'Panašios vėliavos',
  'mode.lookalikes.blurb': 'Kiekvienas klaidingas atsakymas – beveik tokia pati vėliava.',
  'mode.flagblitz.name': 'Vėliavų žaibas',
  'mode.flagblitz.blurb': 'Šešiasdešimt sekundžių. Įvardyk kuo daugiau vėliavų.',
  'mode.higherlower.name': 'Daugiau ar mažiau',
  'mode.higherlower.blurb': 'Dvi šalys, vienas skaičius. Viena klaida – ir pabaiga.',
  'mode.streak.name': 'Serija',
  'mode.streak.blurb': 'Mišrūs raundai, augantis daugiklis, viena gyvybė.',
  'mode.daily.name': 'Dienos ekspedicija',
  'mode.daily.blurb': 'Penki raundai, šiandien visiems tie patys.',
  'mode.lesson.name': 'Pamoka',
  'mode.lesson.blurb': 'Susipažink su keliomis kaimyninėmis šalimis, tada rask ir įvardyk jas.',
  'mode.review.name': 'Kartojimas',
  'mode.review.blurb': 'Šalys, kurių neatspėjai, vis didesniais tarpais, kol įsimeni.',
  // Lapų rodyklės eilutės, atveriančios lapą su variantais.
  'index.capsets.name': 'Sostinės',
  'index.capsets.blurb': 'Pasirink sostinę iš keturių arba įsmeik į ją smeigtuką.',
  'index.flagsets.name': 'Vėliavos',
  'index.flagsets.blurb': 'Vėliavų viktorina, panašios vėliavos, 60 sekundžių žaibas arba vėliavos šalis gaublyje.',
  'index.hlsets.name': 'Daugiau ar mažiau',
  'index.hlsets.blurb': 'Gyventojai, plotas, BVP, gyvenimo trukmė, tankis arba kaimynės.',
  // „Daugiau ar mažiau“ rodikliai.
  'hl.mixed.name': 'Mišrus',
  'hl.mixed.blurb': 'Kiekvieną raundą – kitas rodiklis.',
  'hl.population.name': 'Gyventojai',
  'hl.population.blurb': 'Kur daugiau gyventojų?',
  'hl.area.name': 'Plotas',
  'hl.area.blurb': 'Kuri šalis didesnė plotu?',
  'hl.gdp.name': 'Ekonomika',
  'hl.gdp.blurb': 'Kurios šalies BVP JAV doleriais didesnis?',
  'hl.lifeExpectancy.name': 'Gyvenimo trukmė',
  'hl.lifeExpectancy.blurb': 'Kur žmonės gyvena ilgiau?',
  'hl.density.name': 'Tankis',
  'hl.density.blurb': 'Kur žmonės gyvena tankiau?',
  'hl.neighbours.name': 'Kaimynės',
  'hl.neighbours.blurb': 'Tik bendrą sieną turinčios šalys, mišrūs rodikliai.',
  // Lyginamas rodiklis ir kaip spausdinama jo reikšmė. Doleriai – po skaičiaus, kodu: „27,7 trilijono USD“.
  'stat.population.label': 'Gyventojai',
  'stat.area.label': 'Plotas',
  'stat.area.value': '{value} km²',
  'stat.gdp.label': 'BVP',
  'stat.gdp.value': '{value} USD',
  'stat.lifeExpectancy.label': 'Gyvenimo trukmė',
  'stat.lifeExpectancy.value': '{value} metų',
  'stat.density.label': 'Gyventojų tankis',
  'stat.density.value': '{value} žm./km²',

  // ---------- Pradžia: lapų rodyklė ----------
  'home.right': '{date} · Nr. {number}',
  'home.h1': 'Geografijos žaidimas: išžvalgyk pasaulį',
  'home.daily.done': 'Šiandien įveikta: {score} / {max}',
  'home.daily.blurb': 'Penki raundai apie šalis, vėliavas ir sostines.',
  'home.week.none': 'Serijos dar nėra',
  'home.week.days': ({ days }) => streakOf(days),
  'home.week.keep': ({ days }) => `${streakOf(days)} · žaisk šiandien, kad jos neprarastum`,
  'home.week.start': 'Žaisk šiandien ir pradėk seriją',
  'home.learn.label': 'Mokytis',
  'home.course.name': 'Lauko kursas',
  'home.course.next': ({ number, name, countries }) => `${number} pamoka · ${name}: ${COMMAS(countries)}`,
  'home.course.done': 'Visos pamokos įveiktos. Atidaryk kursą, jei nori kurią nors pakartoti.',
  'home.review.label': ({ count }) => `Laikas pakartoti ${count} ${plural(count, 'šalį', 'šalis', 'šalių')}`,
  'home.review.title': 'Kartojimas',
  'home.review.due': '{count} laukia',
  'home.region': 'Regionas',
  'home.difficulty': 'Sunkumas',
  'home.modes.label': 'Žaidimo režimai',
  'home.hint.find': 'Paliesk šalį',
  'home.hint.name': 'Kuri tai šalis?',
  'home.hint.capsets': 'Rinkis arba žymėk',
  'home.hint.flagsets': '{count} žaidimai',
  'home.hint.hlsets': 'Palygink šalis',
  'home.hint.streak': 'Mišrūs raundai, 1 gyvybė',
  'home.motion.pause': 'Sustabdyti gaublį ir vėliavas',
  'home.motion.resume': 'Tęsti gaublio ir vėliavų animaciją',
  'home.countries.label': 'Šalių puslapiai',
  'home.countries.name': 'Šalys nuo A iki Ž',
  'home.countries.pages': ({ count }) => `${count} ${plural(count, 'puslapis', 'puslapiai', 'puslapių')}`,
  'home.more.label': 'Daugiau',
  'home.more.course': 'Kursas',
  'home.more.atlas': 'Atlasas',
  'home.more.countries': 'Šalys',
  'home.more.lists': 'Sąrašai',
  'home.more.medals': 'Medaliai',
  'home.more.about': 'Apie',
  'home.more.sitemap': 'Svetainės žemėlapis',
  'home.more.install': 'Įdiegti',
  'home.more.iphone': 'iPhone programėlė',
  'appBanner.label': 'iPhone programėlė',
  'appBanner.kicker': 'Jau App Store',
  'appBanner.title': 'World Survey iPhone telefonui: tas pats gaublys jūsų kišenėje.',
  'appBanner.cta': 'Atsisiųsti',
  'appBanner.badge': 'Atsisiųskite iš',
  'appBanner.close': 'Uždaryti',

  // ---------- Lapai su variantais: vėliavos, sostinės, „Daugiau ar mažiau“ ----------
  'chooser.flags.left': 'Vėliavos',
  'chooser.capitals.left': 'Sostinės',
  'chooser.higherlower.left': 'Daugiau ar mažiau',
  'chooser.higherlower.right': 'Viena klaida – pabaiga',
  'chooser.bestFlags': ({ score }) => `Rekordas: ${score} ${plural(num(score), 'vėliava', 'vėliavos', 'vėliavų')}`,
  'chooser.bestInARow': 'Rekordas: {score} iš eilės',
  'chooser.flags.note': 'Regioną ir sunkumą nustatai lapų rodyklėje. „Panašios vėliavos“ visada apima visą pasaulį.',
  'chooser.capitals.note': ({ learnUrl }) => `Regioną ir sunkumą nustatai lapų rodyklėje. Sostinės dar naujos? <a href="${learnUrl}">Lauko kursas</a> išmoko kiekvienos sostinės kartu su jos šalimi.`,
  'chooser.higherlower.note': 'Skaičiai – naujausi Pasaulio banko paskelbti, todėl dviejų šalių metai gali skirtis; metai nurodyti po kiekviena reikšme.',

  // ---------- Raundas ----------
  'play.title.expedition': 'Ekspedicija Nr. {number}',
  'play.title.higherlower': 'Daugiau ar mažiau · {measure}',
  'play.cell.round': 'Raundas',
  'play.cell.score': 'Taškai',
  'play.cell.inARow': 'Iš eilės',
  'play.cell.streak': 'Serija',
  'play.cell.streakTimes': 'Serija ×{multiplier}',
  'play.cell.timeLeft': 'Liko laiko',
  'play.cell.time': 'Laikas',
  'play.streak.label': 'Serija {count}',
  'play.flag.alt': 'Valstybės vėliava',
  // Dvi užduoties antraštės: span – veiksmažodis, spausdinamas šviesiau už vietos pavadinimą. Šalis –
  // galininku („Rask Latviją“), sostinė – vardininku klausime („Kur yra Lima?“).
  'play.find.heading': ({ country, iso3 }) => `<span class="place__verb">Rask</span> ${accCountry(iso3, country)}`,
  'play.find.hint': 'Bakstelėk ją gaublyje. Tempk, kad pasuktum; suimk dviem pirštais ar slink, kad priartintum.',
  'play.flags.lede': 'Kieno tai vėliava?',
  'play.flags.hint': 'Bakstelėk jos šalį gaublyje.',
  'play.lookalikes.lede': 'Atsargiai: kitos atrodo beveik taip pat.',
  'play.capitals.heading': '<span class="place__verb">Kur yra</span> {capital}?',
  'play.capitals.hint': 'Bakstelėk tikslią vietą: kuo arčiau, tuo daugiau taškų.',
  'play.capitals.hintCountry': ({ country, iso3 }) => `${genCountry(iso3, country)} sostinė. Bakstelėk tikslią vietą: kuo arčiau, tuo daugiau taškų.`,
  // Klausimas eina per dvi eilutes: įžanga, tada šalis kaip antraštė. Šalis – naudininku, kad antraštė liktų
  // tokio pat ilgio kaip pavadinimas: „Kuri sostinė priklauso“ / „Latvijai?“.
  'play.capitalquiz.lede': 'Kuri sostinė priklauso',
  'play.capitalquiz.heading': ({ country, iso3 }) => `${datCountry(iso3, country)}?`,
  'play.name.lede': 'Kuri šalis pažymėta?',
  'play.name.placeholder': 'Įrašyk šalį',
  'play.name.inputLabel': 'Šalies pavadinimas',
  'play.name.typedHint': 'Pasirink iš sąrašo arba spausk <kbd>Enter</kbd>.',
  'play.flagmatch.lede': 'Pasirink pažymėtos šalies vėliavą.',
  'play.flagmatch.option': 'Vėliava {number}',
  'play.hl.question': ({ measure, country, iso3 }) => `${measure}: ${genCountry(iso3, country)} – daugiau ar mažiau?`,
  'play.hl.vs': 'prieš',
  'play.hl.more': 'Daugiau',
  'play.hl.less': 'Mažiau',
  'play.hl.totalArea': 'bendras plotas',
  'play.hl.yearSource': '{year}, Pasaulio bankas',
  'play.hl.right': 'Teisingai.',
  'play.hl.wrong': 'Šį kartą ne.',
  // {a} ir {b} – šalys, {ratio} – skaičius kaip 3,4, {percent} – procentai kaip 12 %. Trumpai, kad tilptų
  // telefone į vieną eilutę: „Peru: 3,4 karto daugiau nei Čilė.“
  'play.hl.times': ({ a, aIso3, b, bIso3, ratio }) => `${nomCountry(aIso3, a)}: ${times(ratio)} daugiau nei ${nomCountry(bIso3, b)}.`,
  'play.hl.higher': ({ a, aIso3, b, bIso3, percent }) => `${nomCountry(aIso3, a)}: ${percent} daugiau nei ${nomCountry(bIso3, b)}.`,
  'play.hl.lower': ({ a, aIso3, b, bIso3, percent }) => `${nomCountry(aIso3, a)}: ${percent} mažiau nei ${nomCountry(bIso3, b)}.`,
  'play.hint.button': 'Kompaso užuomina',
  'play.hint.used': 'Kompasas rodo kelią',
  'play.seeResults': 'Rezultatai',
  // Verdiktai po atsakymo. {distance} – atstumas su vienetu, pvz., „1 240 km“.
  'play.verdict.capitalquiz.right': ({ capital, country, iso3 }) => `${B(capital)} – ${genCountry(iso3, country)} sostinė.`,
  'play.verdict.capitalquiz.timeout': ({ capital, country, iso3 }) => `Laikas baigėsi. ${capitalise(genCountry(iso3, country))} sostinė – ${B(capital)}${stop(capital)}`,
  'play.verdict.capitalquiz.wrong': ({ pickedCapital, pickedCountry, pickedIso3, capital, country, iso3 }) =>
    `${pickedCapital} – ${genCountry(pickedIso3, pickedCountry)} sostinė. ${capitalise(genCountry(iso3, country))} sostinė – ${B(capital)}${stop(capital)}`,
  'play.verdict.capitalquiz.answer': ({ capital, country, iso3 }) => `${capitalise(genCountry(iso3, country))} sostinė – ${B(capital)}${stop(capital)}`,
  'play.verdict.capitals.timeout': ({ capital }) => `Laikas baigėsi. Trikampiu pažymėta vieta – ${capital}${stop(capital)}`,
  'play.verdict.capitals.landed': '{capital} – už <span class="off">{distance}</span> nuo tavo smeigtuko.',
  'play.verdict.flag': ({ country, iso3 }) => `Tai ${genCountry(iso3, country, B)} vėliava.`,
  'play.verdict.right': '<b>{country}</b>, teisingai iš pirmo karto.',
  'play.verdict.timeout': 'Laikas baigėsi. Štai kur ji yra.',
  'play.verdict.pickedOff': ({ picked, pickedIso3, distance }) => `Pasirinkai ${accCountry(pickedIso3, picked, B)}, <span class="off">${distance} pro šalį</span>.`,
  'play.verdict.picked': ({ picked, pickedIso3, country, iso3 }) => `Pasirinkai ${accCountry(pickedIso3, picked, B)}. Tai ${nomCountry(iso3, country)}.`,
  'play.verdict.water': 'Tai atvira jūra, <span class="off">{distance} pro šalį</span>.',
  'play.compare.answer': 'atsakymas',
  'play.compare.pick': 'tavo pasirinkimas',
  // Smulki pastaba po raundo taškų; dalys jungiamos „ · “.
  'play.points.noAnswer': 'nėra atsakymo',
  'play.points.none': 'nėra taškų',
  'play.points.streak': 'serija ×{multiplier}',
  'play.points.timeBonus': '{points} už greitį',
  'play.points.nearMiss': 'beveik',
  'play.points.hint': 'užuomina −{cost}',

  // ---------- Rezultatai ----------
  'rank.0': 'Mokinys',
  'rank.1': 'Lauko padėjėjas',
  'rank.2': 'Matininkas',
  'rank.3': 'Vyresnysis matininkas',
  'rank.4': 'Vyriausiasis kartografas',
  // Santrauka – trumpų sakinių eilė, jungiama tarpu.
  'results.rightBeforeMiss': '{right} teisingai iki pirmos klaidos.',
  'results.rightFirstTime': '{right} iš {total} teisingai iš pirmo karto.',
  'results.right': '{right} iš {total} teisingai.',
  'results.challenge.beat': ({ points }) => `Iššūkį įveikei ${points} ${plural(num(points), 'taško', 'taškų', 'taškų')} skirtumu.`,
  'results.challenge.level': ({ points }) => `Lygiosios su iššūkiu: ${points} ${plural(num(points), 'taškas', 'taškai', 'taškų')}.`,
  'results.challenge.short': ({ points }) => `Iki iššūkio pritrūko ${points} ${plural(num(points), 'taško', 'taškų', 'taškų')}.`,
  'results.newCountries': ({ count }) => `Tavo žemėlapyje ${plural(count, 'atspausdinta', 'atspausdintos', 'atspausdinta')} ${count} ${plural(count, 'nauja šalis', 'naujos šalys', 'naujų šalių')}.`,
  'results.previousBest': 'Ankstesnis rekordas – {score}.',
  'results.lessonAdded': 'Pamoka įrašyta į tavo kursą.',
  'results.avgDistance': 'Vidutinis atstumas – {distance}.',
  'results.avgMiss': 'Vidutinė paklaida – {distance}.',
  'results.avgAnswer': 'Vidutiniškai {seconds} s atsakymui.',
  'results.bestStreak': 'Ilgiausia serija – {streak}.',
  'results.newBest': 'Naujas rekordas',
  'results.complete': 'Įveikta',
  'results.score.inARow': '{score} <small>iš eilės</small>',
  'results.score.daily': '{score} <small>/ {max}</small>',
  'results.row.higherlower': ({ measure, country, iso3 }) => `${measure} prieš ${accCountry(iso3, country)}`,
  'results.row.secondTry': 'antras bandymas',
  'results.playAgain': 'Žaisti dar kartą',
  'results.repeatLesson': 'Kartoti pamoką',
  'results.repeat': 'Kartoti',
  'results.practise': ({ count }) => (count === 1 ? 'Pakartok neatspėtą šalį' : `Pakartok ${count} ${plural(count, 'neatspėtą šalį', 'neatspėtas šalis', 'neatspėtų šalių')}`),
  'results.practise.short': ({ count }) => (count === 1 ? 'Pakartok klaidą' : `Pakartok ${count} ${plural(count, 'klaidą', 'klaidas', 'klaidų')}`),
  'results.challenge.link': ({ count }) => `Mesk iššūkį draugui su ${count === 10 ? 'šiomis dešimčia šalių' : plural(count, `šia ${count} šalimi`, `šiomis ${count} šalimis`, `šiomis ${count} šalių`)}`,
  'practice.title': 'Treniruotė',
  'practice.side': ({ count }) => `${count} ${plural(count, 'klaida', 'klaidos', 'klaidų')}`,
  'practice.done': 'Baigta',
  'challenge.beat': 'Įveik {score}',
  // Tekstas, su kuriuo dalijamasi iššūkio nuoroda; nuoroda eina po jo. Žaidžiant visame pasaulyje
  // {regionName} tuščias.
  'challenge.share': ({ score, mode, regionName, count }) =>
    `World Survey žaidime „${mode}“${regionName ? ` · ${regionName}` : ''} surinkau ${score} ${plural(num(score), 'tašką', 'taškus', 'taškų')}. Tau – ${plural(count, `ta pati ${count} šalis`, `tos pačios ${count} šalys`, `tos pačios ${count} šalių`)}:`,
  // Dienos rezultatas, kaip juo dalijamasi: keturios eilutės, spalvotų kvadratėlių tinklelis – trečioje.
  'daily.share': 'World Survey · Ekspedicija Nr. {number}\n{score} / {max}\n{grid}\n{url}',
  'streak.banner': ({ count }) => (count <= 10 ? WORDS[count] : String(count)),

  // ---------- Vėliavų žaibas ----------
  'blitz.hint': 'Įvardyk kuo daugiau vėliavų. Kiekvienas teisingas atsakymas nušviečia šalį gaublyje, o klaidingas atima tris sekundes. Veikia ir klavišai <kbd>1</kbd>–<kbd>4</kbd>.',
  'blitz.best': ({ score }) => `Tavo rekordas čia: ${score} ${plural(num(score), 'vėliava', 'vėliavos', 'vėliavų')}.`,
  'blitz.noRecord': 'Rekordo čia dar nėra.',
  'blitz.start': 'Paleisti laikrodį',
  'blitz.ready': 'Pasiruošk',
  'blitz.cell.named': 'Įvardyta',
  'blitz.cell.streak': 'Serija',
  'blitz.cell.missed': 'Klaidos',
  'blitz.penalty': '−3 s',
  'blitz.timesUp': '{regionName} · laikas baigėsi',
  'blitz.score': ({ count, score }) => `${score} <small>${plural(count, 'vėliava', 'vėliavos', 'vėliavų')}</small>`,
  'blitz.line': ({ named, missed, seconds }) => `Įvardyta: ${named}, klaidų: ${missed}${missed ? ` (prarasta ${seconds} s)` : ''}.`,
  'blitz.newOnMap': ({ count }) => `Tavo žemėlapyje – ${count} ${plural(count, 'nauja šalis', 'naujos šalys', 'naujų šalių')}.`,
  'blitz.again': 'Dar kartą',

  // ---------- Lauko kursas, pamokos, kartojimas ----------
  'learn.left': 'Lauko kursas',
  'learn.right': ({ done, total }) => `${done} / ${total} ${plural(total, 'pamoka', 'pamokos', 'pamokų')}`,
  'learn.h2': 'Pažink pasaulį',
  'learn.hint': ({ total }) => `Visos 195 šalys per ${total} ${plural(total, 'trumpą pamoką', 'trumpas pamokas', 'trumpų pamokų')}. Susipažink su keliomis kaimyninėmis šalimis, jų vėliavomis ir sostinėmis, tada rask ir įvardyk jas gaublyje.`,
  'learn.continue': 'Tęsti · {number} pamoka',
  'learn.start': 'Pradėti · {number} pamoka',
  'learn.complete': 'Kursas baigtas: visos pamokos įveiktos.',
  'learn.region.blurb': ({ count, groups }) => `${count} ${plural(count, 'šalis', 'šalys', 'šalių')} · ${COMMAS(groups)}`,
  'learn.review': ({ count, reviewUrl }) =>
    `Prieš kitą pamoką <a href="${reviewUrl}">pakartok ${count} ${plural(count, 'šalį', 'šalis', 'šalių')}</a>, ${plural(count, 'kurios', 'kurių', 'kurių')} neatspėjai.`,
  'learn.region.hint': ({ region, regionName, count, lessons }) =>
    `${count} ${regionGen(region, regionName)} ${plural(count, 'šalis', 'šalys', 'šalių')} per ${lessons} ${plural(lessons, 'pamoką', 'pamokas', 'pamokų')}. Eik iš eilės arba pradėk nuo bet kurios.`,
  'learn.region.try': ({ region, regionName, findUrl, flagquizUrl }) =>
    `Jau žinai? Išbandyk <a href="${findUrl}">${regionGen(region, regionName)} žemėlapio viktoriną</a> arba <a href="${flagquizUrl}">vėliavų viktoriną</a>.`,
  'lesson.left': '{number} pamoka iš {total}',
  'lesson.hint': ({ count }) => `${count} ${plural(count, 'šalis', 'šalys', 'šalių')}, apie dvi minutes. Susipažink su kiekviena, tada rask ir įvardyk jas. Neatspėtos šalies bus paklausta dar kartą, kol pamoka nesibaigė.`,
  'lesson.best': 'Tavo rekordas: {right} iš {total} iš pirmo karto.',
  'lesson.skip': 'Iškart į viktoriną',
  'lesson.study': 'Mokymasis {step} / {total}',
  'lesson.back': 'Atgal',
  'lesson.startQuiz': 'Pradėti viktoriną',
  'lesson.announce': '{country}. Sostinė – {capital}.',
  'lesson.capitalUnknown': 'nežinoma',
  'lesson.quiz': 'Viktorina',
  'lesson.complete': 'Pamoka įveikta',
  'lesson.nextLesson': 'Kita pamoka',
  'lesson.course': 'Kursas',
  'lesson.number': '{number} pamoka',
  // Sakinys, nurodantis šalies vietą. {where} – jos subregionas ar regionas ({whereId} – angliškas kodas),
  // {neighbours} – iki keturių šalių pavadinimų, {more} – kiek kaimynių dar liko.
  'lesson.where.island': ({ where, whereId, capital }) => `Salų valstybė ${inPlace(whereId, where)}. Sostinė – ${capital}${stop(capital)}`,
  'lesson.where.noBorders': ({ where, whereId, capital }) => `Šalis ${inPlace(whereId, where)} be sausumos sienų. Sostinė – ${capital}${stop(capital)}`,
  // Sakinys stovi po šalies pavadinimu be veiksnio: „Pietų Amerikoje, ribojasi su Čile ir Bolivija.“
  'lesson.where.next': ({ where, whereId, neighbours, neighbourIso3, more, capital }) => {
    const list = neighbours.map((name, i) => insCountry((neighbourIso3 || [])[i], name));
    if (more > 0) list.push(more === 1 ? 'dar viena šalimi' : `dar ${more} ${plural(more, 'šalimi', 'šalimis', 'šalių')}`);
    return `${capitalise(inPlace(whereId, where))}, ribojasi su ${AND.format(list)}. Sostinė – ${capital}${stop(capital)}`;
  },
  'review.left': 'Kartojimas',
  'review.nothingDue': 'Nieko nereikia kartoti',
  'review.h2': 'Viskas pakartota',
  'review.empty.due': 'Šiuo metu nieko kartoti nereikia.',
  'review.empty.none': 'Kol kas nėra ko kartoti.',
  'review.empty.rule': 'Šalis, kurios neatspėjai, iškart grįžta čia, paskui po dienos, trijų dienų ir dviejų savaičių, kol ją įsimeni.',
  'review.side': '{count} laukia',
  'review.done': 'Pakartota',
  'review.more': 'Pakartoti dar {count}',
  // Pamokų grupės (src/game/course.js). Kelių pamokų grupė jas numeruoja: „Vakarų Europa 2“.
  'course.lesson': '{group} {part}',
  'course.group.western-europe': 'Vakarų Europa',
  'course.group.northern-europe': 'Šiaurės Europa',
  'course.group.southern-europe': 'Pietų Europa',
  'course.group.central-europe': 'Vidurio Europa',
  'course.group.southeast-europe': 'Pietryčių Europa',
  'course.group.eastern-europe': 'Rytų Europa',
  'course.group.eastern-asia': 'Rytų Azija',
  'course.group.south-eastern-asia': 'Pietryčių Azija',
  'course.group.southern-asia': 'Pietų Azija',
  'course.group.central-asia': 'Centrinė Azija',
  'course.group.western-asia': 'Vakarų Azija',
  'course.group.northern-africa': 'Šiaurės Afrika',
  'course.group.western-africa': 'Vakarų Afrika',
  'course.group.middle-africa': 'Centrinė Afrika',
  'course.group.eastern-africa': 'Rytų Afrika',
  'course.group.southern-africa': 'Pietinė Afrika',
  'course.group.north-and-central-america': 'Šiaurės ir Centrinė Amerika',
  'course.group.caribbean': 'Karibai',
  'course.group.south-america': 'Pietų Amerika',
  'course.group.australia-and-melanesia': 'Australija ir Melanezija',
  'course.group.polynesia-and-micronesia': 'Polinezija ir Mikronezija',
  'course.group.more-countries': 'Kitos šalys',

  // ---------- Atlasas ----------
  'atlas.left': 'Atlasas',
  'atlas.visited': 'Aplankyta: {count}',
  'atlas.h2': 'Atlasas',
  'atlas.hint': 'Bakstelėk bet kurią šalį gaublyje arba ieškok jos.',
  'atlas.search': 'Ieškok šalies ar sostinės',
  'atlas.showAll': 'Rodyti visas šalis spalvotai',
  'atlas.showSurvey': 'Rodyti, ką išžvalgei',
  'atlas.title': 'Kur yra {country}? Žemėlapis 3D gaublyje · World Survey',
  // Šalies kortelės atlase antraštė: maža eilutė virš pavadinimo. Pavadinimas – vardininku.
  'atlas.where': 'Kur yra {country}?',
  'atlas.territory': 'Teritorija',
  'atlas.record': ({ answered, right, surveyed }) => `Atsakei ${answered} ${plural(answered, 'kartą', 'kartus', 'kartų')}, teisingai – ${right}. ${surveyed ? 'Išžvalgyta.' : 'Dar neišžvalgyta.'}`,
  'atlas.notAsked': 'Dar neklausta.',
  'atlas.notInGame': 'Tai ne viena iš 195 žaidimo šalių, todėl apie ją niekada neklausiama.',

  // ---------- Faktų kortelė ----------
  'facts.capital': 'Sostinė',
  'facts.population': 'Gyventojai',
  'facts.area': 'Plotas',
  'facts.area.value': '{value} km²',
  'facts.lifeExpectancy': 'Gyvenimo trukmė',
  'facts.lifeExpectancy.value': '{value} metų',
  'facts.gdp': 'BVP',
  'facts.gdp.value': '{value} USD',
  'facts.languages': 'Kalbos',
  'facts.yearSource': '{year}, Pasaulio bankas',
  // Antraštė virš kaimynių: skaičiuojamos suverenios šalys, teritorijos – atskirai.
  'facts.borders': ({ countries, territories }) => {
    const parts = [];
    if (countries) parts.push(countries === 1 ? 'viena šalimi' : `${countries} ${plural(countries, 'šalimi', 'šalimis', 'šalių')}`);
    if (territories) parts.push(territories === 1 ? 'viena teritorija' : `${territories} ${plural(territories, 'teritorija', 'teritorijomis', 'teritorijų')}`);
    return parts.length ? `Ribojasi su ${parts.join(' ir ')}` : 'Sienos';
  },
  'facts.borders.islandNation': 'Nėra. Tai salų valstybė.',
  'facts.borders.island': 'Nėra. Tai sala.',
  'facts.borders.none': 'Sausumos sienų nėra.',
  'facts.more': 'Daugiau faktų',
  'facts.fewer': 'Mažiau faktų',
  'facts.entry': 'Šalies puslapis',
  'facts.entry.title': ({ country, iso3 }) => `Skaityti ${genCountry(iso3, country)} aprašą`,

  // ---------- Medaliai ----------
  'medals.left': 'Medaliai',
  'medals.right': '{earned} / {total} gauta',
  'medals.h2': '{done} iš {total} išžvalgyta',
  'medals.hint': 'Šalys, kurias atspėjai, tavo gaublyje atspausdinamos spalvotai. Klaidos sumažina šalies įvaldymą, todėl ji grįžta dažniau.',
  'medals.games': 'Žaidimai',
  'medals.accuracy': 'Tikslumas',
  'medals.bestStreak': 'Ilgiausia serija',
  'medals.course': 'Lauko kursas',
  'medals.course.value': ({ done, total }) => `<span class="num">${done} / ${total}</span> ${plural(total, 'pamoka', 'pamokos', 'pamokų')}`,
  'medals.days': 'Dienų iš eilės',
  'medals.fastest': 'Greičiausias teisingas atsakymas',
  'medals.fastest.value': '{seconds} s',
  'medals.bestScores': 'Rekordai',
  'medals.units.km': 'Atstumai rodomi kilometrais.',
  'medals.units.mi': 'Atstumai rodomi myliomis.',
  'medals.units.toKm': 'Perjungti į kilometrus',
  'medals.units.toMi': 'Perjungti į mylias',
  'medals.saved': 'Pažanga saugoma tik šioje naršyklėje.',
  'medals.erase': 'Ištrinti mano pažangą',
  'medals.erase.confirm': 'Bakstelėk dar kartą, kad ištrintum viską',
  // Kaip „Daugiau ar mažiau“ rekordas rekordų sąraše vadina savo rodiklį.
  'medals.record.mixed': 'mišrus',
  'medals.record.population': 'gyventojai',
  'medals.record.area': 'plotas',
  'medals.record.gdp': 'BVP',
  'medals.record.lifeExpectancy': 'gyvenimo trukmė',
  'medals.record.density': 'tankis',
  'medals.record.neighbours': 'kaimynės',
  // Medaliai (src/game/achievements.js).
  'medal.first.name': 'Pirmasis reperis',
  'medal.first.text': 'Atsakyk teisingai pirmą kartą.',
  'medal.streak5.name': 'Penki iš eilės',
  'medal.streak5.text': 'Penki teisingi atsakymai iš eilės.',
  'medal.streak10.name': 'Dešimt iš eilės',
  'medal.streak10.text': 'Dešimt teisingų atsakymų iš eilės.',
  'medal.streak25.name': 'Ilgas ėjimas',
  'medal.streak25.text': 'Dvidešimt penki teisingi atsakymai iš eilės.',
  'medal.quick.name': 'Žaibiškai',
  'medal.quick.text': 'Teisingas atsakymas greičiau nei per dvi sekundes.',
  'medal.perfect.name': 'Švarus lapas',
  'medal.perfect.text': 'Įveik dešimties raundų žaidimą be klaidų.',
  'medal.pin25.name': 'Į dešimtuką',
  'medal.pin25.text': 'Įsmeik smeigtuką ne toliau kaip 25 km nuo sostinės.',
  'medal.micro.name': 'Nykštukinės valstybės',
  'medal.micro.text': 'Rask Vatikaną, Monaką, San Mariną, Lichtenšteiną, Andorą, Maltą, Nauru arba Tuvalu.',
  'medal.island10.name': 'Nuo salos prie salos',
  'medal.island10.text': 'Išžvalgyk dešimt salų valstybių.',
  'medal.hl15.name': 'Statistika',
  'medal.hl15.text': 'Penkiolika iš eilės žaidime „Daugiau ar mažiau“.',
  'medal.survey50.name': 'Penkiasdešimt išžvalgytų',
  'medal.survey50.text': 'Išžvalgyk 50 šalių.',
  'medal.survey100.name': 'Šimtas išžvalgytų',
  'medal.survey100.text': 'Išžvalgyk 100 šalių.',
  'medal.survey195.name': 'Visas pasaulis',
  'medal.survey195.text': 'Išžvalgyk visas 195 šalis.',
  'medal.region.name': 'Visas regionas',
  'medal.region.text': 'Išžvalgyk visas vieno regiono šalis.',
  'medal.daily7.name': 'Septynios ekspedicijos',
  'medal.daily7.text': 'Žaisk dienos ekspediciją septynias dienas.',
  'medal.days3.name': 'Tris dienas iš eilės',
  'medal.days3.text': 'Žaisk tris dienas iš eilės.',
  'medal.days7.name': 'Savaitė lauke',
  'medal.days7.text': 'Žaisk septynias dienas iš eilės.',
  'medal.lesson1.name': 'Pirmoji pamoka',
  'medal.lesson1.text': 'Įveik vieną lauko kurso pamoką.',
  'medal.lesson10.name': 'Dešimt pamokų',
  'medal.lesson10.text': 'Įveik dešimt lauko kurso pamokų.',
  'medal.course.name': 'Kursas baigtas',
  'medal.course.text': 'Įveik visas lauko kurso pamokas.',

  // ---------- Apie ----------
  'about.left': 'Apie',
  'about.intro': 'Į kiekvieną klausimą atsakoma gaublyje: rask šalį, pažymėk sostinę, priskirk vėliavą, atspėk, kurioje šalyje daugiau gyventojų. Po kiekvieno atsakymo gaublys nuskrenda į teisingą vietą ir parodo, kiek suklydai, o kartu – šalies kaimynes ir kelis faktus.',
  'about.review': ({ reviewUrl }) => `Šalys, kurias atspėji, tavo gaublyje atspausdinamos spalvotai. Klaidos grįžta dažniau, kol jas įsimeni, o <a href="${reviewUrl}">kartojimas</a> jų vėl paklausia po dienos, trijų dienų ir dviejų savaičių.`,
  'about.course': ({ learnUrl }) => `Žemėlapis dar naujas? <a href="${learnUrl}">Lauko kursas</a> trumpomis pamokomis apie kaimynines šalis išmoko visų 195 šalių, jų vėliavų ir sostinių.`,
  'about.pages': ({ countriesUrl, listsUrl, sitemapUrl }) => `Kiekviena šalis turi ir informacinį puslapį su žemėlapiu, skaičiais ir kaimynėmis: <a href="${countriesUrl}">peržiūrėk visas 195</a> arba pamatyk jas surikiuotas <a href="${listsUrl}">sąrašuose</a>. <a href="${sitemapUrl}">Svetainės žemėlapyje</a> rasi nuorodas į visus puslapius.`,
  'about.the195.h': '195 šalys',
  'about.the195': 'Žaidime klausiama apie 193 JT valstybes nares, Vatikaną ir Palestiną. Kitas žemėlapio vietas, pavyzdžiui, Grenlandiją ar Taivaną, galima bakstelėti ir pamatyti jų pavadinimą, bet apie jas niekada neklausiama.',
  'about.data.h': 'Tavo duomenys',
  'about.data': 'Jokios paskyros, reklamos ar slapukų. Taškai ir pažanga lieka šios naršyklės vietinėje saugykloje.',
  'about.analytics': 'Svetainė skaičiuoja puslapių peržiūras ir baigtus žaidimus su „Plausible“, analitika be slapukų, kad matytų, kurie režimai žaidžiami. Ji neregistruoja jokių asmens duomenų ir neveikia, jei tavo naršyklė siunčia „Do Not Track“ ar „Global Privacy Control“ signalą.',
  'about.sources.h': 'Šaltiniai',
  // Po šaltinio pavadinimo: jo licencija ir diena, kada duomenys paimti.
  'about.source': '· {licence} · gauta {date}',
  'about.licences': 'Šalių faktai paimti iš world-countries pagal <a href="https://opendatacommons.org/licenses/odbl/1-0/" rel="noopener" target="_blank">Open Database License</a>; Pasaulio banko skaičiai naudojami pagal <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener" target="_blank">CC BY 4.0</a>.',
  'about.years': 'Gyventojų skaičius, BVP ir gyvenimo trukmė – naujausios Pasaulio banko paskelbtos reikšmės, todėl šalių metai skiriasi. Sienos nubrėžtos pagal Natural Earth, kuris rodo faktines ribas; jos nėra pozicija jokiame ginče.',
  'about.type': 'Nupiešta su three.js (MIT). Šriftai: Archivo, Source Serif 4 ir JetBrains Mono pagal SIL Open Font License.',
  'about.madeBy': 'Sukūrė <a href="https://aimantas.com/" rel="noopener">Aimantas</a>.',
  'about.open': ({ repoUrl }) => `Žaidimo kodas atvirasis: jis paskelbtas <a href="${repoUrl}" rel="noopener">GitHub</a> kartu su duomenų apdorojimo grandine. Kai šaltinis klysta, klaida taisoma datuota pataisa su priežastimi, saugoma šalia duomenų.`,
  'about.contact': ({ privacyUrl }) => `Klausimai, pataisymai ar idėjos: <a href="mailto:hello@aimantas.com">hello@aimantas.com</a>. Kaip svetainė tvarko duomenis: <a href="${privacyUrl}">privatumas</a>.`,

  // ---------- Puslapis, kurio nėra žemėlapyje (404.html) ----------
  'notfound.title': 'Ne žemėlapyje · World Survey',
  'notfound.lede': 'Šio puslapio žemėlapyje nėra',
  'notfound.h1': 'Už lapo ribų',
  'notfound.text': 'Šiuo adresu puslapio nėra. Žaidimas ir šalių puslapiai – vienu bakstelėjimu.',
  'notfound.play': 'Žaisti World Survey',
  'notfound.learn': 'Mokytis',
  'notfound.countries': 'Šalys',
  'notfound.lists': 'Sąrašai',
  'notfound.sitemap': 'Svetainės žemėlapis',

  // ---------- Maršrutai (src/routes.js): kiekvieno žaidimo puslapio pavadinimas, aprašas, h1 ir įžanga ----------
  'route.home.title': 'Geografijos žaidimas: šalys, vėliavos ir sostinės · World Survey',
  'route.home.description': 'Rask šalis, pažymėk sostines ir priskirk vėliavas 3D reljefo gaublyje. Nemokamai, be registracijos, o tavo pasaulio žemėlapis pildosi, kai mokaisi.',
  'route.home.h1': 'Geografijos žaidimas: išžvalgyk pasaulį',
  'route.home.intro': 'Geografijos žaidimas 3D reljefo gaublyje. Kiekvieną atsakymą duodi gaublyje: rask šalį, įsmeik smeigtuką į sostinę, priskirk vėliavą. Po kiekvieno atsakymo gaublys nuskrenda į teisingą vietą ir parodo, kiek suklydai. Šalys, kurias atspėji, tavo žemėlapyje atspausdinamos spalvotai.',
  'route.daily.title': 'Dienos ekspedicija · World Survey',
  'route.daily.description': 'Penki geografijos raundai 3D gaublyje, šiandien visiems tie patys: rask šalį, vėliavą, sostinę ir dar daugiau. Pasidalyk savo rezultatų tinkleliu.',
  'route.daily.h1': 'Dienos ekspedicija',
  'route.daily.intro': 'Penki raundai per dieną, visiems žaidėjams tie patys: rask šalį, nustatyk vėliavos šalį, pažymėk sostinę, įvardyk pažymėtą šalį ir dar viena sunkesnė paieška. Daugiausia galima surinkti 5 000 taškų, o rezultatų tinkleliu galima pasidalyti.',
  'route.find.title': 'Rask šalį: žemėlapio viktorina 3D gaublyje · World Survey',
  'route.find.description': 'Pasirodo šalies pavadinimas – bakstelėk ją gaublyje. Už klaidą taškai skiriami pagal atstumą, o gaublys parodo, kur šalis yra. 195 šalys, penki regionai.',
  'route.find.h1': 'Rask šalį',
  'route.find.intro': 'Pasirodo šalies pavadinimas, ir tu bakstelėji ją 3D reljefo gaublyje. Už teisingą atsakymą gauni 1 000 taškų ir premiją už greitį; jei beveik pataikai, taškai skaičiuojami pagal atstumą iki sienos, o gaublys nuskrenda prie atsakymo ir nubrėžia paklaidą kilometrais.',
  'route.capitals.title': 'Sostinių viktorina 3D gaublyje · World Survey',
  'route.capitals.description': 'Įsmeik smeigtuką į kiekvieną sostinę. 1 000 taškų, jei pataikai 25 km tikslumu, mažiau – kuo toliau. Išmok pasaulio sostines 3D gaublyje.',
  'route.capitals.h1': 'Sostinės smeigtukas',
  'route.capitals.intro': 'Pasirodo sostinės pavadinimas, ir tu įsmeigi smeigtuką ten, kur manai, kad ji yra. 25 km tikslumu gauni visus 1 000 taškų; didėjant atstumui taškų mažėja iki nulio ties 2 500 km, o atsakymas parodo tikrąją vietą ir atstumą.',
  'route.capitalsHub.title': 'Sostinių žaidimai: viktorina ir smeigtukas · World Survey',
  'route.capitalsHub.description': 'Du būdai išmokti pasaulio sostines: pasirink sostinę iš keturių pavadinimų arba įsmeik į ją smeigtuką 3D gaublyje ir pamatyk, kiek priartėjai.',
  'route.capitalsHub.h1': 'Sostinės',
  'route.capitalsHub.intro': 'Du sostinių žaidimai. Sostinių viktorinoje pateikiama šalis, ir tu iš keturių renkiesi jos sostinę. „Sostinės smeigtuke“ pateikiama sostinė, ir tu įsmeigi smeigtuką ten, kur manai, kad ji yra.',
  'route.capitalquiz.title': 'Sostinių viktorina: pasirink sostinę · World Survey',
  'route.capitalquiz.description': 'Pateikiama šalis – pasirink jos sostinę iš keturių. Klaidingi variantai – tos pačios pasaulio dalies sostinės, o gaublys nuskrenda prie atsakymo.',
  'route.capitalquiz.h1': 'Sostinių viktorina',
  'route.capitalquiz.intro': 'Šalis ir keturios sostinės. Pasirink teisingą – gaublys nuskris į šalį ir pažymės jos sostinę. Visos 195 sostinės, nuo lengvų iki sunkių.',
  'route.name.title': 'Įvardyk šalį: geografijos viktorina · World Survey',
  'route.name.description': 'Gaublys pažymi šalį – pasirink jos pavadinimą iš keturių arba, sunkiu lygiu, įrašyk jį. Greitas būdas išmokti kiekvienos šalies formą ir vietą.',
  'route.name.h1': 'Įvardyk šalį',
  'route.name.intro': 'Gaublys nuskrenda prie paryškintos šalies, ir tu ją įvardiji: lengvu ir įprastu lygiu – iš keturių variantų, sunkiu – įrašai pavadinimą, padedamas pasiūlymų.',
  'route.streak.title': 'Geografijos serija: viena gyvybė ir daugiklis · World Survey',
  'route.streak.description': 'Mišrūs geografijos raundai su daugikliu iki ×5. Vienas klaidingas atsakymas baigia žaidimą. Kokią ilgą seriją pavyks išžvalgyti?',
  'route.streak.h1': 'Serija',
  'route.streak.intro': 'Mišrūs raundai: paieška, įvardijimas ir vėliavų klausimai. Kiekviena teisingų atsakymų virtinė didina daugiklį iki ×5; viena klaida viską baigia.',
  'route.flagsHub.title': 'Vėliavų viktorinos: panašios, žaibas ir kitos · World Survey',
  'route.flagsHub.description': 'Penki būdai išmokti pasaulio vėliavas: klasikinė vėliavų viktorina, panašios vėliavos, 60 sekundžių žaibas ir kiekvienos vėliavos šalies paieška gaublyje.',
  'route.flagsHub.h1': 'Vėliavos',
  'route.flagsHub.intro': 'Penki vėliavų žaidimai: klasikinė viktorina su keturiais pavadinimais, panašios vėliavos, kur kiekvienas klaidingas atsakymas – beveik dvynė, 60 sekundžių žaibas ir du režimai, žaidžiami gaublyje.',
  'route.flagquiz.title': 'Vėliavų viktorina: atspėk šalį pagal vėliavą · World Survey',
  'route.flagquiz.description': 'Pamatyk vėliavą, pasirink šalį iš keturių pavadinimų ir stebėk, kaip gaublys nuskrenda prie jos. Visų šalių vėliavos, nuo lengvų iki sunkių.',
  'route.flagquiz.h1': 'Vėliavų viktorina',
  'route.flagquiz.intro': 'Vėliava ir keturi šalių pavadinimai. Pasirink teisingą – gaublys nuskris į tą šalį ir parodys jos sostinę, kaimynes ir faktus.',
  'route.lookalikes.title': 'Panašios vėliavos: Čadas ar Rumunija? · World Survey',
  'route.lookalikes.description': 'Vėliavos, kurias žmonės painioja: Čado ir Rumunijos, Indonezijos ir Monako, Airijos ir Dramblio Kaulo Kranto. Kiekvienas klaidingas atsakymas – beveik dvynė.',
  'route.lookalikes.h1': 'Panašios vėliavos',
  'route.lookalikes.intro': 'Dvidešimt penkios lengvai supainiojamų vėliavų grupės. Kiekvienas klaidingas variantas – panaši vėliava, o suklydus abi vėliavos parodomos greta, kad išmoktum skirtumą.',
  'route.flagblitz.title': 'Vėliavų žaibas: 60 sekundžių viktorina · World Survey',
  'route.flagblitz.description': 'Per 60 sekundžių įvardyk kuo daugiau vėliavų. Klaidingas atsakymas atima tris sekundes, o kiekvienas teisingas nušviečia šalį gaublyje.',
  'route.flagblitz.h1': 'Vėliavų žaibas',
  'route.flagblitz.intro': 'Laikrodyje šešiasdešimt sekundžių. Įvardyk kuo daugiau vėliavų, kiekvieną kartą iš keturių variantų; klaidingas atsakymas atima tris sekundes, o kiekvienas teisingas nušviečia šalį gaublyje.',
  'route.flags.title': 'Vėliavų medžioklė: rask vėliavos šalį · World Survey',
  'route.flags.description': 'Pasirodo vėliava – padėk pirštą ant jos šalies 3D gaublyje. Suklydus parodomas atstumas iki teisingo atsakymo.',
  'route.flags.h1': 'Vėliavų medžioklė',
  'route.flags.intro': 'Pasirodo vėliava, ir tu bakstelėji jos šalį gaublyje. Jei beveik pataikai, taškai skaičiuojami pagal atstumą, o atsakymas parodo, kur šalis iš tikrųjų yra.',
  'route.flagmatch.title': 'Priskirk vėliavą: pažymėtos šalies vėliava · World Survey',
  'route.flagmatch.description': 'Gaublys pažymi šalį, o tu iš keturių renkiesi jos vėliavą. Mokykis vėliavų ir vietų kartu.',
  'route.flagmatch.h1': 'Priskirk vėliavą',
  'route.flagmatch.intro': 'Gaublys nuskrenda prie pažymėtos šalies, ir tu iš keturių variantų renkiesi jos vėliavą.',
  'route.hlHub.title': 'Daugiau ar mažiau: šalių statistikos žaidimas · World Survey',
  'route.hlHub.description': 'Kurioje šalyje daugiau žmonių, didesnis plotas, stipresnė ekonomika ar ilgesnis gyvenimas? „Daugiau ar mažiau“ su Pasaulio banko skaičiais 3D gaublyje.',
  'route.hlHub.h1': 'Daugiau ar mažiau',
  'route.hlHub.intro': 'Dvi šalys, vienas skaičius. Pasirink rodiklį: gyventojų skaičių, plotą, BVP, gyvenimo trukmę, tankį arba tik kaimynes. Vienas klaidingas spėjimas baigia žaidimą, o prie kiekvienos reikšmės nurodyti metai ir šaltinis.',
  // Po puslapį kiekvienam „Daugiau ar mažiau“ rodikliui: pavadinimas ir trumpas aprašas, įstatomi į keturis
  // šablonus žemiau.
  'route.hl.mixed.name': 'Mišrūs rodikliai',
  'route.hl.mixed.blurb': 'Kiekvieną raundą – kitas rodiklis: gyventojų skaičius, plotas, BVP, gyvenimo trukmė ar tankis.',
  'route.hl.population.name': 'Gyventojai',
  'route.hl.population.blurb': 'Kurioje šalyje daugiau žmonių? Pasaulio banko gyventojų skaičiai, palyginti gaublyje.',
  'route.hl.area.name': 'Plotas',
  'route.hl.area.blurb': 'Kuri šalis didesnė plotu? Bendras plotas kvadratiniais kilometrais, palygintas gaublyje.',
  'route.hl.economy.name': 'Ekonomika',
  'route.hl.economy.blurb': 'Kurios šalies BVP JAV doleriais didesnis? Pasaulio banko skaičiai, palyginti gaublyje.',
  'route.hl.life-expectancy.name': 'Gyvenimo trukmė',
  'route.hl.life-expectancy.blurb': 'Kur žmonės gyvena ilgiau? Pasaulio banko duomenys apie tikėtiną gyvenimo trukmę gimstant, palyginti gaublyje.',
  'route.hl.density.name': 'Gyventojų tankis',
  'route.hl.density.blurb': 'Kur žmonės gyvena tankiau? Gyventojų skaičius kvadratiniame kilometre, palygintas gaublyje.',
  'route.hl.neighbours.name': 'Kaimynės',
  'route.hl.neighbours.blurb': 'Tik bendrą sieną turinčios šalys, mišrūs rodikliai. Sužinok, kaip kaimynės atrodo viena šalia kitos.',
  // Po dvitaškio lietuviškai rašoma mažąja raide; h1 pradedamas rodikliu, kad šis liktų didžiąja.
  'route.hl.title': ({ name }) => `Daugiau ar mažiau: ${name.toLocaleLowerCase('lt')} · World Survey`,
  'route.hl.description': '{blurb} Vienas klaidingas spėjimas baigia žaidimą.',
  'route.hl.h1': '{name}: daugiau ar mažiau',
  'route.hl.intro': '{blurb} Po kiekvieno atsakymo žaidimas parodo, kiek kartų antrosios šalies reikšmė didesnė ar mažesnė.',
  // Viktorinos su puslapiu kiekvienam regionui. {region} – angliškas kodas (Europe, Asia, Africa, Americas,
  // Oceania); lietuviškas pavadinimas ir jo linksniai – iš ./grammar/lt.js, nebent kvietėjas perduoda {regionName}.
  'route.region.find.title': ({ region, regionName }) => `${regionGen(region, regionName)} žemėlapio viktorina: rask šalis · World Survey`,
  'route.region.find.description': ({ region, regionName, count }) =>
    `Rask visas ${count} ${regionGen(region, regionName)} ${plural(count, 'šalį', 'šalis', 'šalių')} 3D reljefo gaublyje. Bakstelėk kiekvieną; suklydus pamatysi, kiek kilometrų nepataikei ir kur šalis iš tikrųjų yra.`,
  'route.region.find.h1': ({ region, regionName }) => `${regionGen(region, regionName)} žemėlapio viktorina`,
  'route.region.find.intro': ({ region, regionName, count }) =>
    `Pateikiama ${regionGen(region, regionName)} šalis, ir tu ją bakstelėji 3D reljefo gaublyje. ${regionNom(region, regionName)} turi ${count} ${plural(count, 'šalį', 'šalis', 'šalių')}; per žaidimą klausiama apie dešimt iš jų, o neatspėtos grįžta dažniau.`,
  'route.region.capitals.title': ({ region, regionName }) => `${regionGen(region, regionName)} sostinių viktorina 3D gaublyje · World Survey`,
  'route.region.capitals.description': ({ region, regionName, count }) =>
    `Įsmeik smeigtuką į ${regionGen(region, regionName)} sostines: ${count} ${plural(count, 'sostinė', 'sostinės', 'sostinių')}, taškai – pagal tai, kaip arti pataikai. Gaublys parodo tikrąją vietą ir atstumą kilometrais.`,
  'route.region.capitals.h1': ({ region, regionName }) => `${regionGen(region, regionName)} sostinės`,
  'route.region.capitals.intro': ({ region, regionName }) =>
    `Pasirodo ${regionGen(region, regionName)} sostinė, ir tu įsmeigi smeigtuką ten, kur manai, kad ji yra. 25 km tikslumu gauni visus 1 000 taškų, o atsakymas nubrėžia atstumą tarp tavo smeigtuko ir miesto.`,
  'route.region.name.title': ({ region, regionName }) => `${regionGen(region, regionName)} šalių viktorina · World Survey`,
  'route.region.name.description': ({ region, regionName, count }) =>
    `Gaublys pažymi vieną iš ${count} ${regionGen(region, regionName)} šalių; pasirink jos pavadinimą iš keturių arba, sunkiu lygiu, įrašyk jį. Išmok kiekvienos šalies formą ir vietą.`,
  'route.region.name.h1': ({ region, regionName }) => `${regionGen(region, regionName)} šalių viktorina`,
  'route.region.name.intro': ({ region, regionName }) =>
    `Gaublys nuskrenda prie paryškintos ${regionGen(region, regionName)} šalies, ir tu ją įvardiji. Klaidingi variantai – jos kaimynės, todėl kiekvienas raundas moko, kas su kuo ribojasi.`,
  'route.region.flagquiz.title': ({ region, regionName }) => `${regionGen(region, regionName)} vėliavų viktorina · World Survey`,
  'route.region.flagquiz.description': ({ region, regionName, count }) =>
    `Įvardyk ${count} ${regionGen(region, regionName)} ${plural(count, 'vėliavą', 'vėliavas', 'vėliavų')}: vėliava ir keturios šalys, tada gaublys nuskrenda prie teisingos. Klaidingi variantai – iš tos pačios pasaulio dalies.`,
  'route.region.flagquiz.h1': ({ region, regionName }) => `${regionGen(region, regionName)} vėliavų viktorina`,
  'route.region.flagquiz.intro': ({ region, regionName }) =>
    `${regionGen(region, regionName)} šalies vėliava ir keturi šalių pavadinimai. Pasirink teisingą – gaublys nuskris ten ir parodys sostinę, kaimynes ir kelis faktus.`,
  'route.learn.title': 'Išmok pasaulio šalis: 39 pamokos · World Survey',
  'route.learn.description': 'Nemokamas kursas 3D gaublyje: 39 trumpos pamokos apie kaimynines šalis, jų vėliavas ir sostines. Susipažink su keliomis, tada įrodyk žemėlapyje.',
  'route.learn.h1': 'Lauko kursas',
  'route.learn.intro': 'Visos 195 šalys per 39 trumpas pamokas. Kiekvienoje pamokoje gaublyje parodoma nuo keturių iki šešių kaimyninių šalių su jų vėliavomis ir sostinėmis, o paskui tavęs paprašoma jas rasti ir įvardyti. Neatspėtos šalies paklausiama dar kartą, kol pamoka nesibaigė.',
  'route.learnRegion.title': ({ region, regionName }) => `Išmok ${regionGen(region, regionName)} šalis · World Survey`,
  'route.learnRegion.description': ({ region, regionName, count }) =>
    `Išmok visas ${count} ${regionGen(region, regionName)} ${plural(count, 'šalį', 'šalis', 'šalių')} trumpomis pamokomis 3D gaublyje: kur yra kiekviena, kokia jos vėliava ir sostinė, po kelias kaimynes vienu metu.`,
  'route.learnRegion.h1': ({ region, regionName }) => `Pažink ${accPlace(region, regionName)}`,
  'route.learnRegion.intro': ({ region, regionName, count }) =>
    `${count} ${regionGen(region, regionName)} ${plural(count, 'šalis', 'šalys', 'šalių')}, po kelias kaimynes vienu metu. Kiekvienoje pamokoje šalys parodomos gaublyje su vėliavomis ir sostinėmis, o paskui patikrinama, ar gali jas rasti ir įvardyti.`,
  // Pamokos puslapis: jos pavadinimas, kiek šalių ji moko, jų pavadinimai.
  'route.lesson.title': ({ name, count }) => `${name}: išmok ${count} ${plural(count, 'šalį', 'šalis', 'šalių')} · World Survey`,
  'route.lesson.description': ({ number, countries }) => `World Survey lauko kurso ${number} pamoka: ${COMMAS(countries)}. Susipažink su jomis 3D gaublyje, tada rask ir įvardyk.`,
  'route.review.title': 'Pakartok silpnąsias vietas · World Survey',
  'route.review.description': 'Trumpas šalių, kurių neatspėjai, kartojimas vis didesniais tarpais, kol įsimeni. Pažanga lieka šioje naršyklėje.',
  'route.review.h1': 'Kartojimas',
  'route.review.intro': 'Šalys, kurių neatspėjai, grįžta čia po dienos, paskui po trijų dienų, paskui po dviejų savaičių. Kiekvieną kartą klausiama ne daugiau kaip apie dešimt iš jų.',
  'route.atlas.title': 'Pasaulio atlasas 3D gaublyje · World Survey',
  'route.atlas.description': 'Tyrinėk visas 195 šalis 3D reljefo gaublyje: bakstelėk bet kurią šalį ir pamatyk jos sostinę, gyventojų skaičių, plotą, kaimynes ir vėliavą.',
  'route.atlas.h1': 'Atlasas',
  'route.atlas.intro': 'Bakstelėk bet kurią šalį gaublyje arba ieškok pagal pavadinimą ar sostinę ir pamatyk jos vėliavą, sostinę, gyventojų skaičių, plotą, gyvenimo trukmę ir kaimynes.',
  'route.medals.title': 'Tavo išžvalgytos šalys ir medaliai · World Survey',
  'route.medals.description': 'Šalys, kurias išžvalgei, tavo rekordai ir gauti medaliai. Pažanga lieka šioje naršyklėje.',
  'route.medals.h1': 'Medaliai',
  'route.medals.intro': 'Tavo pažanga: išžvalgytos šalys pagal regionus, baigtos pamokos, rekordai, tikslumas ir medaliai. Viskas saugoma tik šioje naršyklėje.',
  'route.about.title': 'Apie World Survey · šaltiniai ir autoriai',
  'route.about.description': 'Kaip veikia World Survey, iš kur paimti duomenys (Natural Earth, Pasaulio bankas, world-countries, flag-icons) ir kaip saugoma tavo pažanga.',
  'route.about.h1': 'Apie World Survey',
  'route.about.intro': 'World Survey – geografijos žaidimas 3D reljefo gaublyje, kurį sukūrė Aimantas. Duomenys: Natural Earth, Pasaulio bankas, world-countries, Wikidata, flag-icons ir AWS Terrain Tiles; prie kiekvieno skaičiaus nurodyti metai ir šaltinis. Jokios paskyros, reklamos ar slapukų; pažanga lieka tavo naršyklėje. Kodas atvirasis, paskelbtas GitHub. Klausimai ir pataisymai: hello@aimantas.com.',
};
