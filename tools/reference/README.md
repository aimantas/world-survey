# Reference pages

Static, pre-rendered reference pages for World Survey, in the same sheet as the country pages, in six languages (English at the addresses below, the others under `/de/`, `/es/`, `/pt/`, `/fr/` and `/lt/`; see `tools/i18n/README.md`):

- `/lists/` and one page per entry in `LISTS`: 41 lists. Twelve are written by hand in `lists.mjs` (population, area, GDP, GDP per capita, density, life expectancy, number of neighbours, the 30 smallest, landlocked, island, capital cities, flags). The other 29 are made from the facts registry by `factlists.mjs`: one ranking per ranked fact in `data/facts.json` (23), one per ranked figure `data/encyclopedia.json` already held (5), and the list of countries that drive on the left.
- `/compare/` and one page per pair of the 195 countries that share a land border (314 pairs), at `/compare/<a>-vs-<b>/` with the two slugs in alphabetical order.
- Three hubs, each an index and one page per item: `/languages/<slug>/` (138, every country that lists the language as official), `/currencies/<slug>/` (144, every country that lists the currency) and `/organisations/<slug>/` (14, the member countries). Languages and currencies are as world-countries lists them, with the dated corrections of `tools/facts/currency-corrections.json` and `tools/facts/language-corrections.json` applied; organisations are the ones that passed their membership check in `data/facts.json` (see `tools/facts/README.md`).
- **Pages with a single country.** 103 of the 138 language pages and 127 of the 144 currency pages list one country. Until 28 November 2026 they were `noindex`; since then everything is indexed, so they carry a canonical to themselves and the hreflang set and are in the sitemap and `/sitemap/` like every other page (`isSingleCountryHub` and `singleCountryHubPaths` in `urls.mjs` only say which they are). One table row is not much of a page, so `hubs.mjs` gives each two more sections, made from the data and from labels the catalogs already had (no new text):
  - **Quick facts** on the country, headed with a link to its page. A language page gives the country's official name in that language (`data/encyclopedia.json`, native names), the capital, region and subregion, population with its year, area, every official language and every currency as links. A currency page gives the currency with its code and symbol, the capital, region, population, GDP and GDP per capita with their years, the inflation rate with its year and a link to that list (where `data/facts.json` has one), and the country's languages as links.
  - **Neighbours**: the countries it shares a land border with, nearest capital first, each with the distance between the two capitals and its languages (or currencies) as links to their own pages; for a country without a land border, "No land borders. The nearest capitals:" and those. Many of the pages linked here are single-country pages too, so they link each other.
  The Sources list names what the new rows add (the currencies on a language page; GDP per capita and inflation on a currency page).

Everything on a page (figures, ranks, sentences, distances, the map) is computed at build time from `data/countries.json`, `data/encyclopedia.json`, `data/facts.json` and `data/world.json`. No network. This folder is never shipped; only the generated HTML and `assets/reference.css` / `assets/reference.js` are.

## Run

```sh
node tools/reference/build.mjs dist              # every language; build.py calls this after the encyclopedia step
node tools/reference/build.mjs dist --locale=de  # one language: dist/de/lists/…, dist/de/compare/…
node tools/reference/verify.mjs dist             # checks, every language; exit 1 on failure
node tools/reference/verify.mjs dist --locale=en # only these
```

Scratch run without touching `dist/` (`_out/` is gitignored):

```sh
rsync -a --exclude 'elevation-18k-*' dist/ tools/reference/_out/
node tools/reference/build.mjs tools/reference/_out && node tools/reference/verify.mjs tools/reference/_out
python3 -m http.server 4479 --bind 127.0.0.1 --directory tools/reference/_out   # preview
node tools/reference/build.mjs tools/reference/_out --no-maps                   # development: about 1 s instead of 7
```

`build.mjs` deletes and rewrites `lists/`, `compare/`, `languages/`, `currencies/` and `organisations/` of each language (`<outDir>/` for English, `<outDir>/de/` for German), one process per language, all at once (about 10 s for the five). The English run copies the stylesheet and script to `<outDir>/assets/`. It prints one summary line per language and exits non-zero on failure. Inputs are read from the source tree, or from `<outDir>/data/` when the source tree has none. The same inputs give byte-identical output. It needs `data/encyclopedia.json` (`node tools/encyclopedia/fetch.mjs --offline`) and `data/facts.json` (`node tools/facts/collect.mjs --offline`).

| File | Role |
| --- | --- |
| `urls.mjs` | The URL contract: `LISTS`, `listPath`, `comparePath`, `comparePairs`, the hub paths (`languagePath`, `currencyPath`, `organisationPath`, `languageHubs`, `currencyHubs`, `ORGANISATIONS`), `referencePaths` (all of them indexed), and which language and currency pages have one country (`isSingleCountryHub`, `singleCountryHubPaths`). Paths are the same in every language and made from English names only. It holds no text: `listLabel(T, list)` and `footNav(T)` take the words from a page catalog. The country pages and the sitemap import it too, so do not change a path it produces. It reads `data/facts.json` to know which fact lists and organisations exist |
| `data.mjs` | `loadData(outDir, L)`: the three data files as one record per country, named in the language `L` (`r.name` is the name in that language, `r.en` the English one, `r.ref` what a sentence receives), with the currency corrections applied; arithmetic shared by the pages |
| `lists.mjs` | The 12 list pages written by hand, the shared table and page furniture, and `/lists/`: what each list says, as data handed to the catalog's `list…` functions |
| `factlists.mjs` | The 29 lists made from the facts registry, built with the furniture of `lists.mjs`. Text: `ranking…`, `left…` and the per-fact `fact…_<id>` entries of the catalog |
| `hubs.mjs` | The language, currency and organisation pages and their three indexes. Text: `hub…`, `language…`, `currency…`, `organisation…` and `org…_<id>` |
| `compare.mjs` | The 314 comparison pages and `/compare/`. Text: `compare…` |
| `map.mjs` | The locator map for a pair (d3-geo orthographic, topojson-simplify, polylabel), drawn with the country maps' CSS classes; its lettering is passed in |
| `chrome.mjs` | `makeChrome(L)`: head, masthead with the language picker, breadcrumbs, footer in one language: a copy of the country pages' chrome. `finish()` puts a page's links under its language prefix and adds hreflang and the picker |
| `build.mjs`, `verify.mjs` | Entry points |
| `../../assets/reference.css` | Loaded after `encyclopedia.css`; only what the tables, the flag sheet and the comparison need |
| `../../assets/reference.js` | Progressive enhancement on the list pages: column sort, region filter, name filter. The full tables are in the HTML. Its few words are English by default; a page in another language hands its own over in `data-words` on the enhanced element (from `tools…` in the catalog), and rows keep the English region in `data-region` |

## Rules the pages follow

- **Ranks** are the world ranks in `data/encyclopedia.json`, the same numbers the country pages print: largest first, equal values share a rank (1, 2, 2, 4). The smallest-countries list counts from the bottom instead.
- **Old figures**: a World Bank value older than `MIN_RANK_YEAR` (2018, from `tools/encyclopedia/lib.mjs`) is shown with its year below the ranking, marked "not ranked", and is not compared on a comparison page. On 3 Nov 2026 that is GDP and GDP per capita for Eritrea (2011) and South Sudan (2015).
- **No data** is printed as "no data" and sorts last; it is never a zero. Vatican City has no World Bank figures; North Korea has no GDP.
- **Years and sources**: every World Bank figure carries its year; `world-countries` gives no year for area and borders, and the pages say so. List pages with a measure add a `Dataset` JSON-LD node naming the source series and licence.
- **Density** is population ÷ area, ranked on the unrounded value.
- **Neighbours** are land borders among the 195 only. Kosovo, Western Sahara, Hong Kong and Macau are named as neighbouring areas, not counted.
- **Island countries** are the 38 the data flags as islands with no land border. Indonesia, Ireland and the United Kingdom are named as examples of countries left out because they share a border; Australia has no land border but is not flagged as an island.
- **Capital distances** are great-circle distances between the capital points, rounded to 1 km.
- **Comparison prose** is four or five sentences: where the two are and how far apart their capitals lie; area against population; the wider of the GDP and GDP per capita gaps; life expectancy or density when the gap is worth a sentence; what else they both border. Neutral sentences rotate through a few phrasings picked by a stable hash of the two ISO codes.
- **Differences** read as "2.4 times" from double upward and as a percentage below that.
- **Borders that need a note**: ten pairs get one under the map, from the flags in `data/encyclopedia.json` (the border is on an outlying part, or `world-countries` lists a border the 1:50m outlines do not draw: Botswana and Zambia, Djibouti and Somalia, Morocco and Spain, Spain and the United Kingdom).
- **Fact lists** print, per fact: the leading and trailing countries, the median, what the figure measures, the years it covers, and which countries are unranked or missing. Equal figures share a rank; where many countries share first place (access to electricity: 101 at 100%), the page says how many instead of naming one. A governance list says the score is an estimate with a margin of error.
- **Hub pages** list exactly the member countries with capital, population (year beside it), area or GDP, and the other languages or currencies each country lists. The side card links every other hub that shares a country with this one, then the other hubs of each region it reaches, then related lists. A sum of populations is described as the population of the countries, never as speakers or users.
- **Lists link to lists**: every list page links all 41, grouped (Countries, People, Economy, Land and energy, Connectivity, Governance, Geography).
- **Chrome** is copied from `tools/encyclopedia/build.mjs` (a script, so not importable). `tools/seo/verify.mjs` compares the footer with the encyclopedia's character for character; keep the masthead, the footer and the head in `chrome.mjs` in step. The Speculation Rules block is imported from `tools/encyclopedia/speculation.mjs`.
- **Words** are never written in these files. A builder works out what a page says and calls the page catalog (`tools/i18n/<code>.mjs`) with the data; bare figures in table cells are printed with `Intl` for the page's language (`D.F`, `D.areaNum`, `D.densityStr`); names come from `data/names.json`. Tables and hub members are in the alphabetical order of the language.
- **One title per page**: two hubs can carry the same name in a language (world-countries lists "Sotho" and "Southern Sotho", one language in translation). When the title that fits 60 characters is taken, the page keeps a different one of its candidates.

### In another language

- **Names.** A highest point is named by `L.peakName` (`tools/i18n/load.mjs`): the grammar module's `peakName` where the language has one, else the Wikidata label in `data/names.json`, else the English label. The catalog's sentences get the English label and `L.peakIn` puts the language's name wherever a sentence left it in English, so the table cell, the sentence and the verifier agree and nothing is localised twice.
- **Headings and labels.** A language or currency name that stands alone (the h1, the breadcrumb, the start of the title, a label in an index or in a list of links) takes a capital through `L.heading`; inside a sentence the catalog writes it as the language does ("español").
- **Order.** The member tables, the blocks of sibling links on a hub page and every other alphabetical list follow `Intl.Collator` of the page's language over the names the page prints. Verify checks it.
- **Sources.** The name of a source, a World Bank series or a licence is asked from the catalog (`sourceName`) wherever a builder prints it: in captions, in the links handed to the source sentences and in the Dataset markup. A language without `sourceName` keeps the publisher's English title in the visible link, and gets the fact's own name (`factRow_<id>`) in the markup.
- **A fact's deck** is cut at its last comma by `deckParts` in `factlists.mjs`; `rankingSectionSub` and `rankingDatasetDesc` receive the two parts (`lead`, `order`) beside the whole `deck`, so a translated deck may hold any number of commas.
- **The stylesheet** `assets/encyclopedia.css` is linked with its content hash (`?v=…`), like `reference.css` and `reference.js`.

## What verify checks

Each check runs for every language. Languages: `<html lang>`, og:locale, a canonical to the page itself, the full hreflang set and the picker with five links on every indexable page, every page link inside the language's folder, `inLanguage` in the JSON-LD, `data-words` on enhanced tables outside English; no reference page carries a robots tag. A language or currency page with one country has its Quick facts section (headed with a link to the country, with the capital, the population of the data and its year and, on a currency page, the code, symbol and GDP) and its Neighbours section (the countries of the data in its order, each with as many language or currency links as it has languages or currencies); a page with several countries has neither. Title and description length is enforced for English and counted for the other languages, whose catalogs set it.

Every path in `referencePaths()` has a file and nothing else is in `/lists/`, `/compare/` or the three hub folders; one title, description, canonical, h1 and main per page; titles and descriptions unique within the two families and against every other page in the folder; descriptions 50 to 160 characters; Open Graph and Twitter tags match the title and description; one JSON-LD block that parses, with `WebPage` + `BreadcrumbList`, an `ItemList` on list pages, a `Dataset` with source and licence on the statistical lists, and `about` pointing at the two `Country` nodes on a comparison; every internal link and asset resolves (files for `/lists/`, `/compare/`, `/countries/`, `/assets/`; `src/routes.js` for game links); no document-relative URL, external resource, inline style, host off the allowlist or private marker; footer, masthead and speculation rules equal to the country pages'; table row counts, rank order, ranks equal to the country pages', figures equal to the data, years present, "no data" rows; every comparison links both country pages, both globe pages, the game, and every other comparison of either country; images carry width, height and alt. For the pages added with the facts work: titles of at most 60 characters; every ranked figure on a fact list equal to `data/facts.json` and printed as the catalog's `factCell_<id>` formats it; the left-driving list holding exactly the countries the data puts on the left; every hub page listing exactly its members with the data's population and year, giving the count in its title block, linking its index, a related list, the game, and every other hub that shares a country with it; every index listing every hub; organisation members equal to the checked lists.

## Limits

- One capital per country, as `world-countries` lists it first (Pretoria, Sucre, Amsterdam).
- Flags are drawn 4:3 by flag-icons, so official proportions are not shown.
- The map frames the two main landmasses and their shared border. Pairs with Russia show a whole hemisphere; France with Brazil or Suriname spans the Atlantic, with French Guiana hatched as France.
- `world.json` draws Somaliland apart from Somalia and has no polygon for some very short borders, hence the notes above.
- A comparison weighs about 31 KB (median); the list tables about 94 KB, the neighbours list 124 KB, the United Nations page 105 KB, mostly rows and links. A hub page for one country is about 12 KB.
- 103 of the 138 languages and 127 of the 144 currencies are listed by one country only. Those pages are indexed since 28 November 2026 and say what the data has on that country and its neighbours; they are still short pages (about 16 KB), and whether a search engine finds them worth keeping is its own call.
- Language and currency pages follow world-countries 5.1.0 with five dated corrections (Bulgaria, Cuba, Micronesia, Sierra Leone, Zimbabwe's bond notes). Zimbabwe still lists eight foreign currencies. Each page says the list follows that dataset.
- A page in a language whose catalog is not written yet reads in English, with the place, language and currency names of the language.
