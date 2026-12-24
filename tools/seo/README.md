# Search layer

Makes every public URL of World Survey a real, indexable file and adds the files search engines and AI crawlers look for. It runs on a built `dist/` after the encyclopedia and reference steps and never touches the network. This folder is never shipped.

It writes every language of `src/i18n/locales.js` in one run: English at the root of `dist/`, German, Spanish, Portuguese, French and Lithuanian under `dist/de/`, `dist/es/`, `dist/pt/`, `dist/fr/` and `dist/lt/`. A route's own title, description, h1 and intro come from the game catalog (`buildRoutes(catalog)`, `src/i18n/<code>.js`); everything this layer adds around them (list headings, link labels, the lesson and atlas shells, the site map page, names in the structured data) from the page catalog (`tools/i18n/<code>.mjs`). The language contract is `tools/i18n/README.md`.

It reads five contracts and hard-codes no page count:

| Contract | What it gives |
| --- | --- |
| `src/routes.js` | `ROUTES` (title, description, h1, intro, `mode`, `region`, `noindex`), `REGION_SLUGS`, `REGION_COUNT`, `regionSlug()` |
| `src/game/course.js` | `buildCourse(countries)`: the lessons, each with `slug`, `path`, `region`, `group`, `name`, `number`, `iso3` |
| `src/game/modes.js` | `FLAG_PRESETS`, `CAPITAL_PRESETS`: which games a chooser route (`/flags/`, `/capitals/`) offers |
| `tools/reference/urls.mjs` | `LISTS`, `listPath()`, `comparePath()`, `comparePairs()`, the hub paths, `referencePaths()` (every one of them is indexed): the `/lists/`, `/compare/`, `/languages/`, `/currencies/` and `/organisations/` URLs |
| `src/i18n/locales.js` | `LOCALES`, `DEFAULT_LOCALE`, `LOCALE_NAMES`, `localePath()`: the languages and their prefixes |

## Run

```sh
node tools/seo/icons.mjs                 # once, and again only when assets/icon.svg changes: PNG/ICO icons into assets/icons/
PLAYWRIGHT_DIR=<node_modules with playwright> node tools/seo/og.mjs   # once, and again when data, flags, fonts or the card change: assets/og/<slug>.png
python3 build.py                         # encyclopedia, then reference, then the line below, then its checks
node tools/seo/build.mjs dist            # the search layer on its own, every language
node tools/seo/verify.mjs dist           # checks, every language; exit 1 on failure, warnings printed separately
node tools/seo/indexnow.mjs dist         # IndexNow dry run: prints the request and the total, sends nothing (--list prints every URL, --locale=de,fr some languages)
node tools/seo/depth.mjs dist            # click depth per language: shortest link paths from its home page and between pages of one kind
```

Scratch run without touching `dist/`:

```sh
rsync -a --delete --exclude 'elevation-18k-*' dist/ tools/seo/_out/
node tools/encyclopedia/build.mjs tools/seo/_out && node tools/seo/build.mjs tools/seo/_out
node tools/seo/verify.mjs tools/seo/_out && node tools/encyclopedia/verify.mjs tools/seo/_out
```

`_out/` is gitignored. The build is idempotent: it strips what it added before, so running it twice gives byte-identical files. `SOURCE_DATE_EPOCH` (seconds) pins the build date: the `<lastmod>` of a page that changed (see "Sitemap lastmod") and the date in `llms-full.txt`.

build.py must call it **after** it writes `robots.txt` (this step overwrites that file), after the reference step (the sitemap and `llms.txt` list what is in the folder) and before `check()`. It also writes the three lines that name the site's EntityMap (`tools/entitymap/`, the step that follows it): one `<url>` for `/entitymap.html` in `sitemap.xml` (priority 0.9, weekly, no alternates: it is one file for every language), `EntityMap: …` in `robots.txt` and a line under Optional in `llms.txt`. Its verifier counts that URL apart from the pages every language must match.

## What it writes

| File | Content |
| --- | --- |
| `index.html`, `<path>/index.html`, and the same under `de/`, `es/`, `pt/`, `fr/`, `lt/` | One shell per `ROUTES` entry and language, from `dist/index.html`: `<html lang>`, `<title>`, description, canonical `SITE + path` in its own language, the hreflang set (not on `noindex` routes), Open Graph (with `og:locale`, image size and alt), Twitter, `noindex,follow` where the route says `noindex`, one JSON-LD block, one Speculation Rules block, and a `<section class="seo-shell">` at the start of `<main id="panel">`. Outside English the shell's own words (`data-i18n`, `data-i18n-label`) are pre-rendered from the game catalog and every page link carries the prefix; in every language the picker's five links point at this page in each language, with the current one marked. HTML comments are removed. The app replaces the panel on boot |
| `learn/<lesson>/index.html` | One shell per lesson of the course (39), indexable and self-canonical: "Western Europe 1: learn 4 countries · World Survey", a description naming the countries, the lesson's countries with flag, capital and a link to each country page, and links to the previous and next lesson, the region page and the course |
| `atlas/<slug>/index.html` | 195 shells per language: the atlas view of one country. Since 30 November 2026 it answers "Where is <country>?": that question is its h1 (`atlasH1`), leads its title (`atlasTitle`, the longest of its versions that fits 60 characters) and opens its description (`atlasDesc`, within 160); in its JSON-LD the WebPage is named by the h1 and is `about` the Country node of the country page (`{"@id": "…/countries/<slug>/#country"}`). The country page answers "what is it?". The game draws the same question as the card's h1, a label line over the country's name (`atlas.where` in the game catalog). Indexable since 28 November 2026: a canonical to itself, the hreflang set, in the sitemap. So that it is not a second country page, its block says what the atlas view is for: the country's introduction, what the atlas shows, **Where on Earth** (region, hemispheres, the capital with its position, the northernmost, southernmost, westernmost and easternmost points and the north-south span) and **Neighbours**, the countries it shares a land border with, nearest capital first, or the nearest capitals of a country without a land border, each a link to that country's atlas view. All of it comes from `data/encyclopedia.json` and from labels the catalogs already had (`whereHeading`, `neighboursHeading`, `atlasH1` …). Links to the country page ("Name: map, capital, flag and facts"), its region, its region quiz, its lesson and `/atlas/`, which lists the atlas view of every country. `WebPage.about` still points at the country page's `Country` node |
| `app/index.html`, `app/privacy/index.html`, `privacy/index.html`, and the same under each language's folder | The iPhone app's help page and privacy policy, and the site's own privacy page (`/privacy/`, since 30 November 2026). Not written here: they are hand-written pages (`app/`, `privacy/` and their `<code>/` folders in the source) that `build.py` copies. This step adds the hreflang set after the canonical, the language picker as the first thing in `<body>` and one `<style data-added="languages">` element with the picker's rules and the Latin Extended-A font files (`finishOwnPage` in `tools/i18n/pages.mjs`); run again it writes the same bytes. Listed in every sitemap file (0.5) and in a section of the HTML site map named by the help page's h1, each under its own `<title>` |
| `sitemap.xml`, `sitemap-<code>.xml` | `/sitemap.xml` is a sitemap index; it lists one file per language (`/sitemap-en.xml`, `/sitemap-de.xml`, `/sitemap-es.xml`, `/sitemap-pt.xml`, `/sitemap-fr.xml`, `/sitemap-lt.xml`), which is what `robots.txt` names. In a language's file each of its pages is its own `<url>` with the hreflang alternates of the page as `xhtml:link` elements (five languages and `x-default`), a priority and, for the home page and the country pages, an image. Per language: the indexable routes and lessons, the 195 atlas views, the country pages, every reference page and the three hand-written pages. Each `<lastmod>` is the day that page last changed in that language (see "Sitemap lastmod"); in the index a file carries the newest date among its pages. The English file also lists the one file of the whole site, `/entitymap.html` (priority 0.9, weekly, no alternates). `sitemaps.mjs` writes and reads these files for the builder, the verifiers, `depth.mjs` and `indexnow.mjs`. The country entries come from the `<urlset>` the encyclopedia step leaves at `/sitemap.xml`; when `build.mjs` runs again on a folder it has already finished, it reads them from the English file instead, and writes the same bytes. The only pages left out are the `noindex` ones, `/review/` and `/medals/`. Priority 1.0 home; 0.8 stand-alone games, choosers, `/learn/`, atlas and the country index; 0.7 games inside a chooser, region quizzes, region pages and lists; 0.6 countries and lessons; 0.5 about, the comparison index and the atlas views; 0.4 comparisons. The three hub indexes are 0.6 and their pages 0.5. Pages made from `data/facts.json` (the fact lists, the organisation pages) carry that file's date as lastmod. The HTML site map `/sitemap/` is listed too (0.5). 1,142 URLs per language and 5,711 in all on 28 November 2026 (717 and 3,586 before, in one file, when the atlas views and the single-country pages were `noindex`) |
| `sitemap/index.html`, `<code>/sitemap/index.html` | The HTML site map of each language: a static page (the country pages' chrome, no script of its own) with one link per sitemap URL of that language, grouped as countries A to Z, regions, games, region quizzes, the course, lists, comparisons, languages, currencies and international organisations. Built from the same entries as `sitemap.xml`; `verify.mjs` fails if a sitemap URL of the language is not linked, a link is not in the sitemap, or a page is linked twice. Its description counts the pages it links (34 languages, 17 currencies). The home shell also lists all 195 country pages in its crawlable block |
| `robots.txt` | `User-agent: *` / `Allow: /`, then one `Allow: /` group each for Googlebot, Bingbot, DuckDuckBot, Applebot, OAI-SearchBot, ChatGPT-User, GPTBot, Claude-SearchBot, Claude-User, ClaudeBot, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended and CCBot; `Sitemap:` line. Nothing disallowed: noindex is handled per page |
| `llms.txt` | English only. llmstxt.org format: H1, blockquote summary, a paragraph on coverage and URLs, then Game modes, Quizzes by region, Field course (`/learn/` and the five region pages), Country encyclopedia, Lists and Compare (only when built; the twelve hand-written lists with descriptions read from the generated pages, the 29 fact lists named in one sentence with their address pattern, one sentence on the comparison URL pattern), Languages, currencies and organisations (the three indexes and the address patterns), Languages (the five entry points, each named in its own language, and how the prefix works), Data sources with licences, Optional. 17.0 KB with the reference pages; `verify.mjs` warns over 17.5 KB and fails over 18.5 KB |
| `llms-full.txt` | English only. One line per country: name, official name, capital, region and subregion, population, area, GDP, life expectancy (each with year and source), land neighbours by name, page URL. From `data/countries.json` and `data/encyclopedia.json` |
| `manifest.webmanifest` | `id`/`start_url`/`scope` `/`, standalone, `#f4f5f0`, SVG + 192 + 512 + maskable 512 icons |
| `assets/icons/*`, `favicon.ico`, `apple-touch-icon.png` | Copied from `assets/icons/` (generated by `icons.mjs`); the two root copies answer the automatic `/favicon.ico` and `/apple-touch-icon.png` requests |
| `<key>.txt` | The IndexNow key file, from `indexnow-key.txt` (see below) |

### The crawlable block

```html
<section class="seo-shell">
<h1>…</h1>
<p>intro</p>
<h2>…</h2><ul class="seo-shell__list">…</ul>          <!-- only on pages that list something -->
<nav class="seo-shell__links" aria-label="…"><ul><li><a href="…">…</a></li>…</ul></nav>
</section>
```

It never contains a nested `<section>`, inline style or script. What sits between the intro and the links:

| Page | Content |
| --- | --- |
| `/play/find/<region>/`, `/play/name/<region>/` | `<h2>The 45 countries of Europe</h2>` and a `<ul class="seo-shell__list">` of links to `/countries/<slug>/` |
| `/play/capitals/<region>/` | The same list as "Capital, Country", sorted by capital |
| `/play/flagquiz/<region>/` | The same list with `<img src="/assets/flags/xx.svg" alt="Flag of …" width="24" height="18" loading="lazy">` before each name |
| `/atlas/` | The two ways in that its panel offers. By region: per region an `<h3>` linking to its page and a `<ul class="seo-shell__list seo-shell__list--parts">` with one item per subregion, "subregion link: its country pages". Then A to Z: a `<ul class="seo-shell__list">` of links to the atlas view of all 195 |
| `/learn/` | Per region an `<h2>` linking to the region page and an `<ol class="seo-shell__list" start="n">` of lessons, each "lesson link: its countries" |
| `/learn/<region>/` | That region's lessons, same form |
| `/learn/<lesson>/` | `<ul class="seo-shell__list seo-shell__list--lesson">`: flag (32×24, lazy), link to the country page, ", capital …" |

The rules for these classes live in `styles.css` (`.seo-shell h2`, `.seo-shell__list`, `.seo-shell__list--lesson`, `.seo-shell__list img`, `.seo-shell__links ul`), next to the existing `.seo-shell` rules.

### Route families and breadcrumbs

A chooser route is the parent of the games it offers (`/flags/` of the five flag games, `/capitals/` of the capital quiz and capital pin, `/higher-or-lower/` of its measures); a region quiz sits under its mode page; a region of the course under `/learn/`; a lesson under `/learn/` and then its region page. So `/play/capitals/europe/` is World Survey › Capitals › Capital pin › Capitals of Europe. A new chooser needs one line in `CHOOSERS` in `build.mjs` (the build stops and says so).

### Structured data

Home is a `WebSite` plus a `VideoGame` (no `SearchAction`, as there is no search URL). Every other shell is a `WebPage` that `isPartOf` the WebSite, plus a `BreadcrumbList`, plus:

| Page | Node |
| --- | --- |
| Routes with a `mode` (all of `/play/…`, the Higher or lower measures) | `Quiz` (`@id` `…#quiz`): `name`, `description`, `url`, `about`, `educationalUse: "self-assessment"`, `learningResourceType: "quiz"`, `isAccessibleForFree`, `inLanguage`, `author`, and `spatialCoverage` (a `Place`) where the route has a region |
| `/learn/` | `Course` (`@id` `/learn/#course`): `provider` (the Person "Aimantas"), `about`, `syllabusSections` (one `Syllabus` per region page) and `hasPart` (one `LearningResource` per lesson, with `position`) |
| `/learn/<region>/` | `Syllabus` that `isPartOf` the course, with `spatialCoverage` and the region's lessons as `hasPart` |
| `/learn/<lesson>/` | `LearningResource` (`@id` `…#lesson`): `learningResourceType: "lesson"`, `educationalUse`, `teaches`, `position`, `about` (the `Country` nodes of the country pages), `spatialCoverage`, `isPartOf` the course, `provider` |
| `/atlas/` | A `CollectionPage` in place of the `WebPage`, and an `ItemList` of the 195 atlas views in the order the page lists them |
| `/atlas/<slug>/` | `WebPage.about` points at the encyclopedia's `Country` node |

`verify.mjs` holds the list of types and, per type, the schema.org properties these builders may use; anything else fails.

### Speculation Rules

Every shell and every encyclopedia page carries the same inline `<script type="speculationrules">` (from `tools/encyclopedia/speculation.mjs`): `prerender`, eagerness `moderate`, for links to the static sections `/countries/*`, `/lists/*`, `/compare/*`, `/languages/*`, `/currencies/*`, `/organisations/*` and `/sitemap/*`; `prefetch`, eagerness `moderate`, for links into the game (`/` and each top-level section of `ROUTES`: `/play/*`, `/atlas/*`, `/learn/*` and the rest). The game is never prerendered: starting WebGL on a hover would cost more than it saves. The site's CSP (`script-src 'self' 'unsafe-inline'`) allows the inline block; browsers without the API ignore it.

## Sitemap lastmod

A `<lastmod>` says when a page last changed, per page and per language. It used to say when the site was last built (game shells) or when the data was fetched (reference pages), so a page made on 29 November could carry 3 November and every shell moved with every build.

`tools/seo/lastmod.json` is the record of the build that is live: for each sitemap URL the hash of its page and its lastmod. `build.mjs` hashes every page it lists once all of them are written and compares:

- the recorded hash: the page keeps the recorded lastmod;
- another hash, or a URL the record does not have: the page changed or is new, and its lastmod is the day of the build.

The hash is of the page as a reader gets it, without the parts that change when the page does not (`pageSignature` in `lastmod.mjs`): the hreflang links and the language picker (a new language touches every page of the others), the `?v=…` of a stylesheet's address, the style element a hand-written page gets with its picker, and on `/entitymap.html` the day it was generated. No builder prints the day of the build into any other page; `verify.mjs` fails if a page carries the service worker's version.

`/entitymap.html` is written by the step after this one, so `tools/entitymap/build.mjs` dates its entry itself (`restampEntry`).

**A build never writes the record.** A build that is not deployed must not move it: a lastmod earlier than the day a change went live can make a crawler skip the change. So:

1. Build on the day you deploy (a page that changed is dated with the day of the build).
2. After the deploy, while `dist/` is still that build: `node tools/seo/lastmod.mjs record dist`, and commit `tools/seo/lastmod.json` with the release.

`node tools/seo/lastmod.mjs status dist [--list]` shows what a built folder's sitemaps say against the record: pages kept, changed and new, by language and kind. `WS_LASTMOD_RECORD=<file>` points the builder, the verifier and this script at another record, to try one without touching the real one. `record … --lastmod=YYYY-MM-DD` gives every URL one date; the record was started that way on 30 November 2026 from the build live since 29 November (6,865 pages, all dated 2026-11-29: the Lithuanian alternates changed every page that day).

If a deploy is not recorded, the next build dates those pages again, later than they changed: a crawler then fetches a page it already has, and never misses one. `verify.mjs` holds the sitemaps to the record: an unchanged page carries the recorded date, the changed and new ones all carry one date that is not earlier than any recorded one, and each file in the index carries the newest date of its pages.

## Click depth

`depth.mjs` reads a built folder and walks its links, one language at a time: from the language's home page (`/de/`) over the links between its own sitemap pages; the picker's links to the other languages leave the walk. It reports how many sitemap pages are within one, two and three clicks of the home page, the deepest page, and for countries, lists, each hub family and the atlas views the longest shortest path from any page of the kind to any other. It exits 1 if a sitemap page cannot be reached from its home page or two pages of one kind are more than two links apart. On 28 November 2026, the same in each of the five languages: 1,142 pages, all within two clicks (213 within one); lists and organisations one link from each other, countries, languages, currencies and atlas views two at most (an atlas view links `/atlas/`, which lists them all). On 22 November 2026, with the atlas views and the single-country pages still `noindex`: 716 pages, all within two clicks (213 within one); lists and organisations one link from each other, countries, languages and currencies two at most. On 21 November 2026, English only and with the thin hubs still listed: 952 pages, all within two clicks. Before the fact lists and hubs: 619.

## Share images

The share images are English and shared by every language: a German country page names the same `assets/og/<slug>.png` as the English one (its alt text is in German), and every other page of every language uses `assets/og.png`. Nothing is redrawn per language.

`og.mjs` draws one 1200×630 PNG per country into `assets/og/<slug>.png`: the flag, the name in the sheet's wide caps, capital and subregion, population (with its year) and area, and the country page's own locator map. A country with no population figure (Vatican City) gets no population cell. It is run by hand, like `icons.mjs`; `tools/encyclopedia/build.mjs` copies the images into the output and points each country page's `og:image` and `twitter:image` at its own file, with width, height and alt, whenever the file exists. Without the files the pages keep the site image.

The card is an HTML page rendered by headless Chromium through Playwright, because the fonts are variable woff2 files that sharp cannot load; the browser sets them exactly as the site does. Playwright is not a dependency of this project: point `PLAYWRIGHT_DIR` at any `node_modules` folder that has it. Every request the card makes is answered from `assets/` and anything else is refused, so the run needs no network. The screenshot is reduced to a palette PNG without dithering (quality 100, stepping down to 90 for the three busiest maps: Canada, China, Russia) so that every file is under 60 KB: 22 to 54 KB, 7.1 MB in all. Two runs on the same machine and browser build give byte-identical files; another Chromium version may anti-alias differently, so regenerate all 195 together rather than a few. `--only=PER,LIE --out=<dir>` renders a sample elsewhere to look at.

## IndexNow

`indexnow-key.txt` holds one 32-character hexadecimal key, generated once. It is not a secret: the protocol publishes it, and `build.mjs` writes it to `<dist>/<key>.txt` on every build. `indexnow.mjs` reads the built sitemap (the index at `sitemap.xml` and every file it lists) and prints the request it would send to `https://api.indexnow.org/indexnow`; it needs `--send` to send anything, and before sending it checks that the live site already serves the key. `--since=YYYY-MM-DD` limits the list to URLs whose `lastmod` is that day or later. Nothing in the build runs it. Submitting is the site owner's decision, after a deploy.

## Head tags the shell needs

`build.mjs` does not add these (they belong in `index.html`); `verify.mjs` warns until they are there:

```html
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
```

## What verify checks

It passes with or without the reference pages; when `lists/` or `compare/` is in the folder, every path from `referencePaths()` (lists, comparisons and the three hubs) must be there and is held to the page rules. Every check below runs for every language, on the pages of that language's folder and with the words of its catalogs.

- **Languages**: `<html lang>` and `og:locale` match the folder; the canonical is the page itself in its own language (an atlas shell too); every indexable page carries exactly the seven hreflang links (six languages and `x-default`), absolute, and each language's target is an indexable page that carries the same seven (read back from the files, 41,184 alternates on 29 November 2026); a `noindex` page carries none; the picker has six links to this page in each language, named in their own language, with the current one marked and the language code on the button; on a page of another language no link, canonical, JSON-LD URL or Speculation Rule points at an unprefixed page (the picker and files under `/assets/` aside); every JSON-LD node that states a language states the page's; the shell's own words are pre-rendered in the language; the sitemap gives each URL the alternates its page carries and lists the same number of URLs for every language; each language's `/sitemap/` links exactly its own sitemap URLs; a language or currency page with a single country is `noindex,follow`, self-canonical, without hreflang and in no sitemap; `sw.js` precaches the five home shells, the five game catalogs and `data/names.json` and no other pre-rendered page.

- **Contracts**: `REGION_SLUGS` names the five regions, `REGION_COUNT` matches the data, the course teaches each of the 195 once and its numbers and paths are in step.
- **Hand-written pages**: the iPhone app's help page and privacy policy and the site's privacy page exist in every language and get the language checks of every indexable page (canonical, hreflang, picker, links inside the language). Without the hreflang set, the picker and its style element each is its source file (`app/`, `privacy/`) to the byte; it has one h1 and no script; the help page and the site's privacy page link the app's privacy policy; a translated privacy page links its English page as the governing version (the app's policy must, once; the site's may, once), and no hand-written page links another language otherwise. They carry no Open Graph and no JSON-LD, and the help page is exempt from the orphan rule: on the site only the site map leads to it.
- **Pages**: every route, lesson, atlas, encyclopedia and (when built) reference file exists; titles and descriptions are unique across all of them within a language; canonical is right (the page itself, for every kind); the only pages with a robots tag are `/review/` and `/medals/` (`noindex,follow`), read from the files and not from what was expected; an atlas shell has its own heading, says what the atlas view shows, places the capital and links the atlas view of exactly the countries the data puts around it, and its country page links back to it; exactly one title, description, canonical and h1; noindex exactly where intended; no document-relative `src`/`href` or importmap entries.
- **Shells**: Open Graph and Twitter tags match the title and description; one JSON-LD block with the nodes above; breadcrumbs resolve and follow the families; one Speculation Rules block that prerenders the static sections only and prefetches the game only (tested with `URLPattern`); the crawlable block has the h1 and intro, no inline style, links that resolve; a region quiz lists exactly its region's countries (count from the data), "Capital, Country" for capitals, a sized lazy flag for flags; `/learn/` and its region pages list exactly the lessons of `buildCourse()` with their countries; a lesson lists its countries in order with flag and capital and links to the previous lesson, the next, its region page and the course.
- **Country pages**: 5 to 7 questions whose text equals the `FAQPage` JSON-LD exactly; one comparison link per sovereign land neighbour; a link to its lesson and to the region quizzes; the shared footer; a link to each of its languages, currencies and organisations and to no organisation it is not in; every ranked fact printed with the rank `data/facts.json` holds, as a link to its list. Region pages link to their lessons, quizzes, every list and the three hub indexes.
- **Links**: every link to `/lists/`, `/compare/` or a hub, on any page and in `llms.txt`, is a member of `referencePaths()` and, when those folders are built, resolves; a country page that links to a list, anywhere on the page, is linked back from that list page; no orphans: every page is linked from at least one page other than the site map; no `?region=` anywhere in the HTML, text and XML this layer and the page generators write.
- **Atlas views**: the h1 is the catalog's `atlasH1`; the title is the longest version of `atlasTitle` that fits 60 characters and the description the longest of `atlasDesc` within 160; in the JSON-LD the WebPage is named by the h1 and its `about` is exactly `{"@id": "<country page>#country"}`.
- **The atlas**: `/atlas/` lists every subregion of a region with its country pages in the language's order, then the 195 atlas views; its `ItemList` names the same views. The way down and up holds everywhere: `/countries/` links every region, subregion and country, a region its subregions and countries, a subregion its countries, their lessons and its region, a country its subregion and region.
- **lastmod**: a page whose hash is the recorded one carries the recorded date; the changed and new pages all carry one date, never earlier than a recorded one; each file of the index carries the newest date of its pages; no page prints the service worker's version (see "Sitemap lastmod").
- **404 page**: its Contact and Privacy links read as the English catalog has them, and it carries the two words of every other language for its script to put in.
- **Site files**: every sitemap URL resolves to an indexable, self-canonical page and every indexable page is listed; lessons 0.6, lists 0.7, comparisons 0.4; the six home pages are the only ones with the highest priority; robots groups for `*` and the 15 crawlers, no `Disallow`; `llms.txt` sections in order, links resolve, every indexable route linked, every hand-written list described, every fact list named or linked, the hub indexes described, the six language entry points in its Languages section, size (warning over 17.5 KB, failure over 18.5 KB); `llms-full.txt` has one line per country, each figure with year and source; manifest fields and icon sizes; the IndexNow key file is served and matches; `assets/encyclopedia.css` opts in to view transitions and switches them off for reduced motion; share images exist and have the declared size.
- **Privacy**: private markers (`/Users/`, `localhost`, `127.0.0.1`, `@gmail`, plus any names you list in a file named by `AIMANTAS_PRIVATE_MARKERS`) in every text file outside `vendor/`; outbound hosts on an allowlist (aimantas.com, schema.org, sitemaps.org, the data sources, among them `www.worldbank.org` for the Worldwide Governance Indicators).

Warnings: English titles over 60 or descriptions outside 50-160 characters (for the other languages the report gives a count per language: their catalogs set the lengths), the missing head tags above, document-relative asset strings in `src/`, reference pages whose footer differs from the encyclopedia's, `robots-sitemap.txt` left in the folder.

## Limits

- Pre-rendered shells give crawlers a title, description, h1, intro, lists and links for each route; the game itself still needs JavaScript and WebGL.
- `lastmod` is right only while `tools/seo/lastmod.json` is the build that is live: record every deploy ("Sitemap lastmod"). A deploy that is not recorded makes the next build date those pages again, later than they changed.
- Whether Cloudflare's zone settings (managed robots.txt, AI crawler blocking) alter what crawlers receive is checked only by fetching the live `robots.txt` after a deploy.
- Speculation Rules and cross-document view transitions are Chromium features today; other browsers load the pages as before.
- `indexnow.mjs --send` has not been run. Its dry run is tested; the POST itself is not.
- Share images exist for country pages only, with English lettering, and every language uses them. Region pages, the index, the route shells, the lessons, the lists and the hubs use the site image `assets/og.png`.
- The service worker needs no rule for the hubs or the languages' pages: it is network-first for every same-origin GET and precaches only what the game needs to start (now with the home shell of each language and `data/names.json`), so static pages are stored as they are visited, like the country pages. A navigation that fails offline falls back to the home shell of the address's language.
- `robots.txt`, `llms.txt`, `llms-full.txt` and the web app manifest are written once, in English. The manifest's `start_url` is `/`.
- 404 pages: one `404.html` at the root serves every language and localises itself by its address when it loads. It links Contact and Privacy like the static footers; their words are the page catalogs', which the page cannot load, so `build.mjs` writes them for every language into its `<script type="application/json" id="words">`. On a phone its picker shows the six languages in two rows of three, and the German heading follows the screen width ("AUSSERHALB" at full size made the page scroll sideways below 438 px). It declares the Latin Extended-A files of its two fonts for the Lithuanian text.
- The sitemap is an index with one file per language. A file may hold 50,000 URLs and 50 MB; a language has 1,144 URLs in about 1,010 KB (six languages, 6,865 URLs with the EntityMap page), so the build stops only if one language passes 50,000.
- `/review/` and `/medals/` stay `noindex,follow` in every language: each shows one player's own progress, kept in that player's browser, so a crawler sees an empty page. Everything else is indexed, the atlas views and the language and currency pages with a single country included (since 28 November 2026). Whether a search engine keeps an atlas view apart from its country page is its own call: the two have different titles, descriptions, headings and bodies and link to each other, which is what a site can do.
