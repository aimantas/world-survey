# Encyclopedia pages

Static, pre-rendered country pages for World Survey: `/countries/<slug>/` for the 195 countries, `/countries/` (index by region and subregion, then A to Z), `/countries/<region>/` for Europe, Asia, Africa, Americas and Oceania, `/countries/<region>/<subregion>/` for the 24 subregions of `src/subregions.js`, in six languages (English at these addresses, the others under `/de/`, `/es/`, `/pt/`, `/fr/` and `/lt/`; see `tools/i18n/README.md`), plus `sitemap.xml` and `robots-sitemap.txt`. Every page reads in full without JavaScript; the two scripts it loads are the search box (`/assets/find.js`) and the analytics loader. Every asset URL is root-absolute on the same origin (`/assets/encyclopedia.css`, `/assets/fonts/…`, `/assets/flags/…`, `/assets/icon.svg`, `/assets/og.png`). The one inline block that is not JSON-LD is Speculation Rules, which is data for the browser, not code. This folder is never shipped; only the generated HTML is.

Links out of the pages are built from the same sources as their targets, so they cannot drift: game routes from `src/routes.js` (region quizzes are paths, `/play/find/europe/`, never `?region=`), lessons from `buildCourse()` in `src/game/course.js`, list, comparison, language, currency and organisation pages from `tools/reference/urls.mjs`. Those targets are written by other steps (`tools/seo`, `tools/reference`); `verify.mjs` here checks the links against the contracts, and `tools/seo/verify.mjs` checks them against the files once everything is built.

## Run

```sh
cd tools && npm ci --ignore-scripts && cd ..        # once; adds topojson-simplify to the data tools' deps
node tools/encyclopedia/fetch.mjs                     # data/encyclopedia.json (downloads into tools/.cache/encyclopedia/ if missing)
node tools/encyclopedia/fetch.mjs --offline           # same, never touches the network
node tools/encyclopedia/build.mjs dist                # every language into dist/ (build.py calls this after copying the game)
node tools/encyclopedia/build.mjs dist --locale=de    # one language: dist/de/countries/…
node tools/encyclopedia/build.mjs tools/encyclopedia/_out --with-assets   # local preview: also copies fonts, flags, icon, og.png, analytics.js
node tools/encyclopedia/verify.mjs tools/encyclopedia/_out                # checks, every language; exit 1 on failure
node tools/encyclopedia/verify.mjs tools/encyclopedia/_out --locale=en,de # only these
python3 -m http.server 4472 --bind 127.0.0.1 -d tools/encyclopedia/_out   # preview
```

`build.mjs` takes about 20 s for one language and about 25 s for all six: without `--locale` it starts one process per language and they run at the same time. Each deletes and rewrites its `countries/` folder (`<outDir>/countries/` for English, `<outDir>/de/countries/` for German). The English run also writes `<outDir>/sitemap.xml`, `<outDir>/robots-sitemap.txt` (just the `Sitemap:` line, for build.py to append to robots.txt) and copies `assets/encyclopedia.css` and the share images to `<outDir>/assets/`: assets have one address for every language. The same inputs give byte-identical output. `--only=PER,LIE` renders just those country pages, for development.

A page is written with unprefixed addresses and handed to `finishPage()` (`tools/i18n/pages.mjs`), which puts every page link under the language's prefix and adds the hreflang set and the picker. Names come from `data/names.json`; `c.name` in the builders is the name in the page's language and `c.en` the English one, and slugs are always made from `c.en`. Countries are in the alphabetical order of the language, so "Sheet 85 of 195" and the previous and next links follow it.

| File | Role |
| --- | --- |
| `fetch.mjs` | Downloads six World Bank indicators and the Natural Earth marine polygons (cached, manifest with SHA-256), then derives `data/encyclopedia.json` |
| `build.mjs` | Page templates (layout only), JSON-LD, onward links, the first sitemap. Reads `data/facts.json` (from `tools/facts/collect.mjs`) for the Facts and figures section and applies `tools/facts/currency-corrections.json`. Every word comes from the page catalog (`tools/i18n/<code>.mjs`) |
| `map.mjs` | Build-time SVG locator maps (d3-geo orthographic, topojson-simplify, polylabel label placement). Its lettering (country names, the scale bar, sea names, the title) is passed in by the builder |
| `prose.mjs` | Which facts get a sentence, in which order: the paragraphs (`makeProse`) and the Questions section (`makeQuestions`). Each sentence is one catalog function (`prose…`, `faq…` in `tools/i18n/en.mjs`) called with its data |
| `find.mjs` | The search box of the static pages: `makeFind(L)` gives the masthead control, its script tag and the index of the language (`/assets/find/<code>.json`: countries, regions, subregions, lists, languages, currencies and organisations, each with the spellings it is found by). The box itself is `../../assets/find.js`; without JavaScript the control is a link to `/countries/#az` |
| `speculation.mjs` | The Speculation Rules block shared with the route shells (`tools/seo`), per language (`speculationTagFor`) |
| `lib.mjs` | Slug rule, distances, ranking; `faqOf()` reads a page's questions back for the verify scripts |
| `verify.mjs` | For every language: `<html lang>`, og:locale, self canonical, the hreflang set, the picker, links inside the language's folder; counts, links (game routes, lessons, lists and comparisons against their contracts), uniqueness, JSON-LD, Questions equal to the FAQPage node, the shared footer, sizes, external requests, private markers, sitemap; and the release-review rules: sovereign-only neighbour counts, calling codes, no ranks on pre-2018 values, no World Bank promise without data; and Facts and figures against `data/facts.json`: every figure with its year and source, a rank only where the data has one and linked to its list, "No data" never a zero, a link to each language, currency and organisation of the country |
| `../../assets/encyclopedia.css` | Standalone stylesheet (survey-sheet tokens and fonts copied from `styles.css`); also opts the static pages in to cross-document view transitions |

## Page sections added for search

**Questions** (country pages, after "Where on Earth"): five to seven questions, each answered in one or two sentences from the same record as the rest of the sheet. In order: where it is (region, land-neighbour count, hemispheres), capital (with coordinates), population (figure, year, World Bank, rank), size (area, rank, the country closest in area), which countries border it (or, for an island, the nearest capital), languages and currency (both as world-countries lists them). A question is left out when the record cannot answer it: Vatican City has no population question, Micronesia no currency question. The answers are plain text; the `FAQPage` JSON-LD node (`@id` `…#questions`) repeats them word for word, and both verify scripts compare the two.

**Facts and figures** (country pages, after "How it compares"; since 21 November 2026): one table in groups (People, Economy, Land and energy, Connectivity, Governance, Geography) with every fact `data/facts.json` holds for the country. Each row gives the figure, its year and source, and for a ranked fact the world rank as a link to its list (`12th of 194`) with the countries one place above and below in that list linked under it. A value older than 2018 is marked "not ranked"; a fact without a value says "No data"; a group with no value at all (Vatican City) says so once. Tourism and rail figures carry no rank and say why. Under the table: a note on what the governance scores are, and International organisations, with a link to each organisation the country belongs to among the ones that passed their membership check.

In **How it compares**, each world rank is now a link to the list that ranks the measure (the five that had no list before have one: urban population, forest area, population growth, internet users, fertility). In **Quick facts**, each language and currency is a link to its page under `/languages/` and `/currencies/`. "See it in the lists" keeps to the twelve lists written by hand; the others are linked from the figures themselves. A country page links to a list only when it is on it, and `tools/seo/verify.mjs` checks that the list links back.

**More on …** (country pages, before the pager):

| Block | Links |
| --- | --- |
| Compare with a neighbour | One per sovereign land neighbour, to `comparePath(c, neighbour)`. Absent for countries with none |
| See it in the lists | The list pages the country is on. A ranking list is linked only when the country has a rank in it, and the link shows that rank; landlocked, island, capital and flag lists follow the data flag; "smallest countries" links only from the 30 smallest, the number that list shows |
| Learn it | The lesson of the field course that teaches the country, with the countries taught alongside |
| Quiz yourself | The region's quiz pages (`/play/find/<region>/`, `/play/capitals/<region>/`, `/play/name/<region>/`, `/play/flagquiz/<region>/`) and `/play/capitalquiz/` |

**Subregions** (since 24 December 2026): a region page opens with its subregions and their countries (`#subregions`); a subregion page has the region page's layout with its own relief map, a table of its countries, the lessons that teach them and links to its siblings and its region; a country page ends with the other countries of its subregion (`#subregion`, itself marked `aria-current="page"`).

**Learn and play** (region pages, after the table): the region's lessons with their countries, its quizzes, every list and the comparison index.

**Language picker** (every page, in the masthead before the Play button): the game's control without its script, a `<details>` that opens the six languages as links to this page in each of them, the current one marked `aria-current="true"`. Its styles are the `.lang` rules of `styles.css` ported into `assets/encyclopedia.css`; on phones it is a 38 px square with the language code.

```html
<nav class="lang" aria-label="Language"><details class="lang__menu"><summary class="lang__button"><span class="sr-only">Language</span> <span class="lang__code">EN</span><svg class="lang__caret" …/></summary><ul class="lang__list"><li><a href="/countries/cuba/" hreflang="en" lang="en" aria-current="true">English</a></li><li><a href="/de/countries/cuba/" hreflang="de" lang="de">Deutsch</a></li>…</ul></details></nav>
```

**Footer** (every page, identical, no current-page marker; the links are `footNav(T)` in `tools/reference/urls.mjs` with the words of the page catalog, and the three verify scripts build the expected markup from the same two):

```html
<footer class="colophon"><nav class="foot" aria-label="World Survey"><a href="/countries/">Countries</a><a href="/lists/">Lists</a><a href="/compare/">Compare</a><a href="/languages/">Languages</a><a href="/currencies/">Currencies</a><a href="/organisations/">Organisations</a><a href="/learn/">Learn</a><a href="/atlas/">Atlas</a><a href="/">Play</a><a href="/about/">About</a><a href="/sitemap/">Site map</a></nav><p>World Survey, a geography game on a 3D globe. Made by <a href="https://aimantas.com/">Aimantas</a>.</p></footer>
```

**Share image**: when `assets/og/<slug>.png` exists (drawn by `tools/seo/og.mjs`), the country page names it in `og:image` and `twitter:image` with its width (1200), height (630) and alt text, and `build.mjs` copies the images into `<outDir>/assets/og/`. Other pages, and country pages without a file, use `/assets/og.png`. The images carry English lettering and every language uses the same files; only the alt text is in the page's language.

**Navigation between static pages**: each page carries the Speculation Rules block from `speculation.mjs` (prerender on hover for links to the static sections `/countries/`, `/lists/`, `/compare/`, `/languages/`, `/currencies/`, `/organisations/` and `/sitemap/`, prefetch only for links into the game), and `encyclopedia.css` sets `@view-transition { navigation: auto; }` with a 0.16 s cross-fade, switched off under `prefers-reduced-motion: reduce`. Any static page that loads `encyclopedia.css` takes part.

## Slug rule

The game links to the same URLs, so keep this exactly (on `countries.json` `name`):

```js
name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
```

`fetch.mjs` and `build.mjs` fail if two countries share a slug or a country slug equals a region slug (`europe`, `asia`, `africa`, `americas`, `oceania`).

## Sources (retrieved 2026-11-03)

| What | Source | URL | Licence |
| --- | --- | --- | --- |
| Official name, alternative spellings, native official names, demonym, calling code, TLD, currencies (name, code, symbol) | world-countries 5.1.0 (mledoze/countries), the npm package the data tools already install | https://github.com/mledoze/countries | ODbL 1.0 |
| GDP per capita, current US$ | World Bank WDI API v2 `NY.GDP.PCAP.CD`, `mrnev=1`, year kept per value; API last updated 2026-10-08 | https://api.worldbank.org/v2/country/all/indicator/NY.GDP.PCAP.CD?format=json&mrnev=1&per_page=20000 | CC BY 4.0 |
| Urban population, % of total | World Bank WDI `SP.URB.TOTL.IN.ZS` (as above) | https://api.worldbank.org/v2/country/all/indicator/SP.URB.TOTL.IN.ZS?format=json&mrnev=1&per_page=20000 | CC BY 4.0 |
| Forest area, % of land area | World Bank WDI `AG.LND.FRST.ZS` | https://api.worldbank.org/v2/country/all/indicator/AG.LND.FRST.ZS?format=json&mrnev=1&per_page=20000 | CC BY 4.0 |
| Population growth, annual % | World Bank WDI `SP.POP.GROW` | https://api.worldbank.org/v2/country/all/indicator/SP.POP.GROW?format=json&mrnev=1&per_page=20000 | CC BY 4.0 |
| Individuals using the Internet, % of population | World Bank WDI `IT.NET.USER.ZS` | https://api.worldbank.org/v2/country/all/indicator/IT.NET.USER.ZS?format=json&mrnev=1&per_page=20000 | CC BY 4.0 |
| Fertility rate, births per woman | World Bank WDI `SP.DYN.TFRT.IN` | https://api.worldbank.org/v2/country/all/indicator/SP.DYN.TFRT.IN?format=json&mrnev=1&per_page=20000 | CC BY 4.0 |
| Sea and ocean names (map labels, antipodes) | Natural Earth 1:50m Marine Areas (`geography_marine_polys`), natural-earth-vector v5.1.2 | https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_geography_marine_polys.geojson | Public domain |
| Geometry, capitals, population, GDP, life expectancy, area, borders, flags | `data/countries.json`, `data/world.json`, `assets/flags/` (see `tools/README.md`) | — | as listed there |
| Build tool (not shipped) | topojson-simplify 3.0.3 | https://github.com/topojson/topojson-simplify | ISC |

`tools/.cache/encyclopedia/manifest.json` records URL, bytes, SHA-256, retrieval date and the World Bank `lastupdated` per file. Each page's Sources footer names the sources, licences, the World Bank years it shows, and the retrieval date.

## Derived data (`data/encyclopedia.json`, build-time only, never shipped)

- **Ranks**: competition ranking (1, 2, 2, 4), largest first, among the 195 with a value; region ranks within the region. Ranked: population, area, GDP, GDP per capita, density, life expectancy, the five other indicators and land-neighbour count. Years can differ between countries; pages say so.
- **Old values** (`MIN_RANK_YEAR` = 2018 in `lib.mjs`): World Bank values older than 2018 stay in the data (`stats.*.ranked: false`, `staleCore`) and in the comparison table with their year, marked "not ranked", but get no rank and no comparison sentence; the prose names them once with their years. Ten values on 3 Nov 2026: ERI GDP and GDP per capita 2011, SSD GDP and GDP per capita 2015, internet use PRK 2004, WSM 2014, VUT 2015, TKM 2016, SDN 2017, TUV 2017.
- **Neighbour counts** are sovereign neighbours among the 195 only (`sovereignNeighbourCount`, `ranks.neighbourCount`). Kosovo, Western Sahara, Hong Kong and Macau are listed after them as other areas, not counted or ranked, in neutral wording ("also borders Kosovo"); China's two use the official names world-countries gives them ("its special administrative regions"). China and Russia tie on 14.
- **Density**: `countries.json` population ÷ world-countries area.
- **Closest in area / population**: smallest absolute log ratio among the other 194.
- **Distances**: great circle between capital points, R = 6,371 km, rounded to 1 km. Islands list the three nearest capitals instead of neighbours.
- **Hemispheres**: `main` from the main-landmass bbox; `all` from every polygon `world.json` draws for the state (France's overseas regions, Kiribati's Line Islands, Alaska's Aleutians).
- **Extremes**: the main-landmass bbox; north-south span is the meridian arc between the extreme latitudes.
- **Antipode** of the capital: spherical point-in-polygon on `world.json` (19 fall on land); otherwise the smallest Natural Earth marine polygon containing it (all other 176 did, so the "open-ocean" fallback is unused), plus the nearest `world.json` vertex, rounded to 10 km and printed as "about".
- **Neighbour notes**: `inGeometry: false` when world-countries lists a land border the 1:50m polygons don't share (Spain–Morocco, Spain–UK, Zambia–Botswana); `viaOutlyingSelf/Other` when every shared boundary lies on polygons outside that state's main-landmass bbox (France–Brazil and France–Suriname via French Guiana). Pages explain both.
- **Calling codes**: root + suffix when there is one suffix; the root alone only for the shared +1 and +7 zones; otherwise root + each suffix as given (Vatican: +3906698, +379).
- **Meta descriptions** mention World Bank figures only when the page has at least one (not Vatican City).
- **One correction**: world-countries gives Zimbabwe's South African rand the symbol "Rs"; the same dataset uses "R" for ZAR in South Africa, Lesotho, Namibia and Eswatini, so the build uses "R".
- **Currency corrections**: the currency lists of five countries are replaced when the pages are built, from `tools/facts/currency-corrections.json` (see `tools/facts/README.md`). `data/encyclopedia.json` itself is left as fetched.
- **Native name corrections**: a country's official name in its own language is replaced the same way from `tools/facts/native-name-corrections.json`. One so far: Lithuania, "Lietuvos Respublika" where the dataset has the genitive "Lietuvos Respublikos".

## In another language

- The line under the h1 is the official name in the page's language: the translated official name of `data/names.json`, else the translated short name, never the English one. The native official name follows it unless it is the same string ("República de Cuba" is printed once on the Spanish page).
- The highest point is named by `L.peakName` (see `tools/i18n/load.mjs` and `tools/reference/README.md`).
- Under a rank in Facts and figures the page names the nearest country with a better rank and the nearest with a worse one. Countries that share the rank are passed over: each of the 101 countries that are first for access to electricity reads "first in the list; before India".
- The Sources list says where the names of the language come from (`countrySrcNamesLocal`, fed from `sources` in `data/names.json`) once the language's catalog has that entry; until then it keeps the general line.
- `assets/encyclopedia.css` is linked with its content hash (`?v=…`). On a phone it hyphenates long words in the headings of the German, French, Spanish, Portuguese and Lithuanian pages (`hyphens: auto` by `lang`), and on the German and Lithuanian pages the names in the Neighbours list; English is untouched. It declares the Latin Extended-A file of each of the three fonts with a `unicode-range`, so only a page that prints such a letter (every Lithuanian page) asks for one.

## Known gaps and limits

- Vatican City has no World Bank data at all (population, GDP and all six extra indicators): its page says so and it is left out of those ranks. North Korea has no GDP or GDP per capita. Micronesia has no currency in world-countries. Tuvalu has no polygon at 1:50m: its map is a ring at the capital with the surrounding islands, and it has no extremes.
- Kosovo, Western Sahara, Hong Kong and Macau appear as neighbouring areas without a page (they are not among the 195).
- world-countries 5.1.0 currency lists can lag reality. Five dated corrections are applied (`tools/facts/currency-corrections.json`); the rest is shown as published, with the source. Zimbabwe still lists eight foreign currencies, as Wikidata does.
- In a language whose catalog is not written yet, sentences are English with the place names of the language. The demonym is the English one in every language (world-countries has no others); a catalog can supply its own through `demonym` or return '' to leave the row out. Sea names on the maps and in the antipode sentences are Natural Earth's English names until a catalog translates them through `waterName`.
- `world.json` has no lakes, so maps show none (Lake Geneva, Victoria). Coastlines are 1:50m, simplified per map scale.
- Region pages for Europe (79 KB), Asia (80 KB) and Africa (77 KB) sit over the 70 KB page target. With Facts and figures, three country pages do too: Russia (82 KB), China (77 KB) and Canada (72 KB); the median country page is 46 KB.
- The answers in the Questions section state what the datasets hold. "Which region" follows world-countries (Cyprus under Europe, Türkiye under Asia), and currency lists are that dataset's with the dated corrections applied.
- Links to `/lists/`, `/compare/` and `/learn/<lesson>/` point at pages other steps write. A build without `tools/reference/build.mjs` leaves the first two dead; build.py prints a warning when that happens.
