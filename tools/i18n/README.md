# Languages

World Survey is published in six languages. This file is the contract every part follows: the game (`src/`), the page builders (`tools/`) and the translators.

## Locales and URLs

| Code | Language | URL prefix | Notes |
| --- | --- | --- | --- |
| `en` | English | none | Default. Existing URLs do not change |
| `de` | Deutsch | `/de/` | Germany usage, informal address (du) |
| `es` | Español | `/es/` | Neutral international Spanish, informal address (tú) |
| `pt` | Português | `/pt/` | Brazilian usage (CLDR `pt`), address with você |
| `fr` | Français | `/fr/` | France usage, address with vous |
| `lt` | Lietuvių | `/lt/` | Standard Lithuanian (bendrinė kalba), informal address (tu). Since 29 November 2026. The iPhone app has no Lithuanian App Store listing: Apple has no Lithuanian metadata language |

- The single source of the list is `src/i18n/locales.js` (no imports, so tools read it too): `LOCALES`, `DEFAULT_LOCALE`, `LOCALE_NAMES` (endonyms), `localePath(locale, path)`, `splitLocale(pathname)`.
- A localised URL is the English path with the prefix: `/countries/cuba/` → `/de/countries/cuba/`. Slugs stay English in every language, so one page has one path in every language.
- Nobody is redirected by browser language. The address decides the language; the picker changes it.

## What every indexable page carries

- `<html lang="…">` and a canonical link to itself.
- `<link rel="alternate" hreflang="…">` for all six languages plus `x-default` (the English URL), the same set on every version of a page, absolute URLs.
- The only `noindex` pages are `/review/` and `/medals/`, in every language: each shows one player's own progress, kept in that player's browser, so there is nothing on it to index. They carry no hreflang. Every other page is indexable, the atlas view of each country (`/atlas/<slug>/`, its own canonical since 28 November 2026) and the language and currency pages that list a single country included.
- `/sitemap.xml` is a sitemap index with one file per language (`/sitemap-en.xml`, `/sitemap-de.xml` …). A language's file lists each of its pages as its own `<url>` with the same alternates as `xhtml:link` elements; its HTML site map (`/de/sitemap/`) links exactly the same pages.

## Language picker

At the top of every page, in the masthead: `<nav class="lang" aria-label="Language">` (the label is the game catalog's `lang.label`, so it is translated too) with one real link per language to the same page in that language (`<a href hreflang lang>`), the current one marked `aria-current="true"`. Language names are written in their own language (Deutsch, Español …). No flags: in this game a flag means a country. The game remembers the last choice in `localStorage` under `geo-survey:lang` but never redirects on it.

## Where text lives

| Text | English source | Other languages |
| --- | --- | --- |
| Game interface, route titles and intros, mode, medal and lesson names | `src/i18n/en.js` (default export, flat keys, `{name}` placeholders, functions where grammar needs them) | `src/i18n/<code>.js`, same keys. A missing key falls back to English |
| Static pages (country pages, lists, comparisons, hubs, site map, shells) | `tools/i18n/en.mjs` (named exports: strings and sentence functions) | `tools/i18n/<code>.mjs`, same exports |
| The iPhone app's help page and privacy policy, the site's privacy page | `app/index.html`, `app/privacy/index.html`, `privacy/index.html` (complete pages, written by hand) | `app/<code>/…`, `privacy/<code>/index.html`: the same page in the language, with its own `<html lang>`, canonical and links. The build adds the hreflang set and the picker and changes nothing else. A translated privacy page may link the English one once, as the governing version |
| Country, capital, region, subregion, language and currency names | `data/countries.json` | `data/names.json`, built by `tools/i18n/names.mjs` from CLDR (Node `Intl.DisplayNames`), Wikidata labels for capitals, and hand overrides in `tools/i18n/overrides/<code>.json` |

`data/names.json` shape: `{ generated, sources, locales: { de: { countries: { CUB: { name, capital } }, regions: { Europe: "Europa" }, subregions: { … }, languages: { Spanish: "Spanisch" }, currencies: { CUP: "Kubanischer Peso" } }, … } }`. English is not in the file. Currency codes that a correction in `tools/facts/currency-corrections.json` adds (SLE, ZWG) have no entry; pages name those from CLDR.

`official` is left out of `data/names.json` where it equals `name`: the page prints the name. `peaks` is keyed by the English label of `data/facts.json` and holds only labels that differ from it.

## Names the builders ask for

- `L.officialName(c, english)`: translated official name, else translated short name, never English.
- `L.peakName(label)`: `peakName` of the grammar module where the language has one, else the Wikidata label in `data/names.json` (an override under `"peaks"` wins), else English. Sentences receive the English label; the builder puts the language's name wherever a sentence left it in English.
- `L.heading(name)`: a name that stands alone takes a capital.
- `L.sourceName(name)`: the catalog's `sourceName`; `check.mjs` lists names still returned in English.
- A fact's deck is cut at its last comma; other commas are free.

Numbers, dates and lists are formatted with `Intl.NumberFormat`, `Intl.DateTimeFormat` and `Intl.ListFormat` for the page's language, never by hand. Two exceptions, both Lithuanian, both because CLDR's pattern is not what Lithuanian text does:

- **The plain list** (`F.plainList` for the pages, `list` in `src/i18n/index.js` for the game). CLDR's Lithuanian unit list joins its items with spaces alone ("anglų airių"). For `lt` both print the conjunction list instead: "anglų ir airių", "A, B ir C", the shape German, Portuguese and French already have.
- **The day label of the home sheet** (`dayLabel` in `src/i18n/index.js`). With a short month CLDR prints a Lithuanian date as numbers ("11-28, št"). For `lt` the label is the short weekday, then the day with the month's name, both from `Intl`: "št, lapkričio 28 d.".

## Letters and fonts

German, Spanish, Portuguese and French are written with the letters of the Latin-1 files of the three fonts. Lithuanian needs Latin Extended-A in most words (ą č ę ė į š ų ū ž), so `assets/fonts/` also holds the `latin-ext` file of each face (Archivo had it already for place names; Source Serif 4 italic and JetBrains Mono were added on 29 November 2026 from `@fontsource-variable/source-serif-4` 5.3.1 and `@fontsource-variable/jetbrains-mono` 5.3.0, the packages the Latin files are from, byte for byte). `styles.css`, `assets/encyclopedia.css` and `404.html` declare them with a `unicode-range`, so a page asks for one only when it prints such a letter. A language whose letters are outside both ranges needs its own files before it is switched on.

World-countries has no Lithuanian translations, so `official` names for `lt` come from `tools/i18n/overrides/lt.json` alone (165 of the 195 countries have one; the others print their name).

## Rules for translators

- Write what a native speaker would write for a geography game and a reference page. Do not translate word for word; keep meaning, facts, numbers and placeholders exactly.
- Country and capital names come from `data/names.json`. Never translate a name inline. If the usual name in your language differs from CLDR (German "Elfenbeinküste" for CIV), add it to `tools/i18n/overrides/<code>.json`.
- Sentences that mention a country need its grammar (French le/la/l'/les and au/en/aux, Portuguese o/a/os/as and no/na/em, German der/die and in/im/in der, Spanish el/la for the few names that take it). That lives in `src/i18n/grammar/<code>.js`, a module with no imports that the game and the page builders both load: a table keyed by ISO code and helpers such as `inCountry`, `ofCountry` and `nomCountry`. When a form is unknown, use a construction that needs none ("Lettonie : capitale Riga").
- Typography of the language: French narrow no-break space before `: ; ! ?` and « guillemets »; German „Anführungszeichen“; Lithuanian „kabutės“ and a spaced dash (–); Spanish ¿ ¡; decimal comma where the language uses it (comes from `Intl`).
- Keep the product name "World Survey" and mode names consistent: choose one translation per term and use it everywhere (keep a glossary at the top of each catalog).
- Facts only. Never add a claim that the English text does not make.

## Translating the static pages

The text of every static page is `tools/i18n/en.mjs`: 1,151 named exports (638 strings, 513 sentence functions) in 26 sections that follow the pages. `tools/i18n/<code>.mjs` exports the same names. A missing name prints in English, so a catalog can grow section by section and the build passes at every step.

1. Read the header of `en.mjs`: what a country, a place, `seed`, `tier` and `html` are. The comment above each function names its fields and where the text appears.
2. Keep each export's name and kind: a string stays a string, a function stays a function that returns a string. Names starting with `fig`, `factFig_` or `factCell_` take the bare value.
3. Print numbers, lists and dates with `formatters('<code>')` from `tools/i18n/format.mjs`. Ordinals and plurals are yours to write.
4. Country and region grammar comes from `src/i18n/grammar/<code>.js`; import it and pass `c.iso3` and `c.name`. Never keep a second table in the catalog. Where an entry is marked HTML, use `c.html` or `c.a` and escape any other text you add.
5. `tier` asks for a shorter version each time (titles 60 characters, descriptions 160). Return `''` when there is no shorter one. `seed` picks between phrasings; offer as many as read well, or one.
6. Do not translate exports that start with `llms`: `llms.txt` is published in English only.
7. Run `node tools/i18n/check.mjs <code>`. Missing exports are the to-do list. Extra exports, a type mismatch, and a function that throws or prints nothing, "undefined" or "NaN" fail the check. A note about a dropped link never fails: read it once.
8. Look at the result: `node tools/encyclopedia/build.mjs <folder> --locale=en,<code> --with-assets` writes the country pages in seconds; `python3 build.py` builds everything and verifies every language.

To try a draft without touching the real catalog, set `WS_PAGE_CATALOG_<CODE>=<file>`; the builders and `check.mjs` read that file instead. A function that throws during a build falls back to English and the builder prints its name.

## Checks

- `node src/i18n/check.mjs` compares every game catalog with English: missing keys, extra keys, placeholder mismatches.
- `node tools/i18n/check.mjs` does the same for the page catalogs and for `data/names.json` (195 countries per language).
- The three verifiers (`tools/seo`, `tools/encyclopedia`, `tools/reference`) check every language: `lang`, canonical, the full reciprocal hreflang set, the picker, the sitemap alternates, that `/review/` and `/medals/` are the only `noindex` pages, and that each language's sitemap file and its HTML site map list the same pages.
