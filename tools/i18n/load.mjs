// Everything a page builder needs to write a page in one language. The contract is tools/i18n/README.md.
//
//   import { loadLocale } from '../i18n/load.mjs';
//   const L = await loadLocale('de');
//
//   L.locale, L.tag, L.ogLocale    'de', 'de' (the Intl tag), 'de_DE'
//   L.T                            the page catalog: tools/i18n/de.mjs over tools/i18n/en.mjs. An export the
//                                  language does not have is the English one; a function that throws is
//                                  answered by the English one and counted in L.fallbacks
//   L.own                          the names of the exports the language's own catalog provides
//   L.has('name')                  true when the page can print that export in its own language: always for
//                                  English, otherwise only when the language's catalog has it. For an export
//                                  added after a catalog was written: the builder asks and, when the answer is
//                                  no, prints an older export the language does have, never the English text
//   L.app, L.t(key, vars)          the game catalog (src/i18n/de.js over en.js) and its translator, for
//                                  buildRoutes(L.app), buildCourse(countries, L.app), buildModes(L.app)
//   L.names                        data/names.json for the language (null for English)
//   L.F                            Intl formatters for the language (format.mjs): int, fixed, compact,
//                                  percent, list, plainList, date, compare, upper
//   L.countryName(c)  L.capitalName(c)  L.officialName(c, english)  L.regionName('Europe')
//   L.subregionName('Western Europe')  L.languageName('Spanish')  L.currencyName({ code, name })
//   L.peakName('Mount Everest')    a highest point as the page's language names it, as inside a sentence
//                                  ("mont Everest"); L.heading() of it where it stands alone. Every builder
//                                  and verifier asks here, so a table cell, a sentence and a check agree
//   L.peakIn(text, label)          `text` a catalog function made from the English label, with the label put
//                                  in the page's language wherever the function left it in English
//   L.heading('español')           "Español": a name that stands alone as a heading, breadcrumb or label
//   L.sourceName(name, fallback)   the name of a source, a data series or a licence ("World Bank World
//                                  Development Indicators", "public domain") in the page's language: the
//                                  catalog's sourceName, or `fallback` (the English name when left out) while
//                                  the language has none
//   L.grammar                      src/i18n/grammar/<code>.js, or null (read only: peakName comes from it)
//   L.path('/countries/cuba/')     the path in this language: '/de/countries/cuba/'
//   L.entry('factRow', 'birthRate')  the catalog entry factRow_birthRate (text kept per id)
//
// Slugs and paths always come from the English names in data/countries.json; only what is printed changes.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, localePath } from '../../src/i18n/locales.js';
import { translator, en as APP_EN } from '../../src/i18n/translate.js';
import { englishSubregion } from '../../src/subregions.js';
import { formatters, OG_LOCALE } from './format.mjs';
import * as EN from './en.mjs';

export { LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, localePath };

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The catalogs are being written while builds run. A file caught half-saved does not parse: wait and read it
// again a few times, and if it still fails say which file it was. Nothing here repairs a catalog.
async function importFresh(file, what) {
  let last;
  for (let i = 0; i < 5; i++) {
    try {
      return await import(`${pathToFileURL(file).href}?read=${Date.now()}-${i}`);
    } catch (err) {
      last = err;
      await sleep(600 * (i + 1));
    }
  }
  throw new Error(`${what} (${path.relative(ROOT, file)}) cannot be imported: ${last.message}. If it is being edited, run the build again later.`);
}

let namesDoc;
async function namesFor(locale) {
  if (locale === DEFAULT_LOCALE) return null;
  if (namesDoc === undefined) {
    try {
      namesDoc = JSON.parse(await readFile(path.join(ROOT, 'data/names.json'), 'utf8'));
    } catch (err) {
      throw new Error(`data/names.json cannot be read (${err.message}); run: node tools/i18n/names.mjs`);
    }
  }
  return namesDoc.locales?.[locale] ?? null;
}

const made = new Map();

// "…is Washington D.C.. Open it…" -> one full stop. An ellipsis written with three is left alone.
const oneStop = (text) => (typeof text === 'string' && text.includes('..') ? text.replace(/([^.\s])\.\.(?=$|[\s<"'’”»)])/g, '$1.') : text);
const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// WS_PAGE_CATALOG_<CODE>=<file> reads the page catalog of one language from another file, for trying a
// catalog out without touching tools/i18n/<code>.mjs (the end-to-end test in tools/i18n/README.md).
const catalogFile = (locale) => process.env[`WS_PAGE_CATALOG_${locale.toUpperCase()}`] || path.join(HERE, `${locale}.mjs`);

export async function loadLocale(locale = DEFAULT_LOCALE) {
  if (!LOCALES.includes(locale)) throw new Error(`unknown language "${locale}"; the list is LOCALES in src/i18n/locales.js`);
  if (made.has(locale)) return made.get(locale);
  const isDefault = locale === DEFAULT_LOCALE;
  const F = formatters(locale);
  const names = await namesFor(locale);

  // ---------- Page catalog ----------
  const fallbacks = new Map(); // export name -> how often English answered for a function that threw
  let own = {};
  if (!isDefault) own = { ...(await importFresh(catalogFile(locale), `the ${locale} page catalog`)) };
  delete own.default;
  // Every sentence function is passed through oneStop(): a sentence that ends with a name that ends in a
  // full stop ("Washington D.C.") must not end with two, whatever the language.
  const T = { ...EN };
  for (const [name, base] of Object.entries(EN)) if (typeof base === 'function') T[name] = (...args) => oneStop(base(...args));
  for (const [name, entry] of Object.entries(own)) {
    if (!(name in EN)) continue; // an export English does not have is never read; check.mjs reports it
    const base = EN[name];
    if (typeof entry === 'function' && typeof base === 'function') {
      T[name] = (...args) => {
        try {
          const out = entry(...args);
          if (typeof out === 'string') return oneStop(out);
        } catch { /* English below */ }
        fallbacks.set(name, (fallbacks.get(name) ?? 0) + 1);
        return oneStop(base(...args));
      };
    } else if (typeof entry === typeof base) {
      T[name] = entry;
    }
  }
  const ownNames = new Set(Object.keys(own).filter((k) => k in EN));

  // ---------- Grammar module (read only) ----------
  // src/i18n/grammar/<code>.js belongs to the translators. The builders take one thing from it: peakName, where
  // the language writes the names of mountains by rule ("Mount Logan" -> "mont Logan").
  let grammar = null;
  const grammarFile = path.join(ROOT, 'src', 'i18n', 'grammar', `${locale}.js`);
  if (!isDefault && existsSync(grammarFile)) grammar = await importFresh(grammarFile, `the ${locale} grammar module`);

  // ---------- Game catalog ----------
  let app = APP_EN;
  if (!isDefault) {
    const mod = await importFresh(path.join(ROOT, 'src', 'i18n', `${locale}.js`), `the ${locale} game catalog`);
    if (!mod.default || typeof mod.default !== 'object') throw new Error(`src/i18n/${locale}.js has no catalog as its default export`);
    app = { ...APP_EN, ...mod.default };
  }

  // ---------- Names ----------
  // English names are the fields of data/countries.json. A record that was localised before (it carries `en`,
  // the English name) is read by its English fields, so the helpers give the same answer either way.
  const row = (c) => (c && names?.countries?.[c.iso3]) || null;
  const displayCurrency = isDefault ? null : new Intl.DisplayNames([F.tag], { type: 'currency', fallback: 'none' });
  const L = {
    locale, isDefault, tag: F.tag, ogLocale: OG_LOCALE[locale], endonym: LOCALE_NAMES[locale],
    T, own: ownNames, has: (name) => isDefault || ownNames.has(name), fallbacks,
    app, t: translator(app),
    names, F, grammar,
    // `sources` of data/names.json: where the names of the other languages come from (null for English).
    nameSources: isDefault ? null : namesDoc?.sources ?? null,
    countryName: (c) => (c ? row(c)?.name || c.en || c.name : ''),
    capitalName: (c) => { const cap = c?.enCapital ?? c?.capital; return cap ? row(c)?.capital || cap : cap ?? null; },
    // The translated official name; where the language has none of its own (data/names.json leaves it out when
    // it equals the short name) the translated short name. Never the English one on a page in another language.
    officialName: (c, english) => (isDefault ? english : row(c)?.official || row(c)?.name || english),
    // A highest point, by its English Wikidata label: the grammar module's peakName when the language has one
    // (rules and exceptions), else the Wikidata label in the language (data/names.json, `peaks`), else English.
    peakName: (label) => {
      if (isDefault || !label) return label ?? '';
      if (typeof grammar?.peakName === 'function') {
        try { const out = grammar.peakName(label); if (typeof out === 'string' && out.trim()) return out; } catch { /* the label below */ }
      }
      return names?.peaks?.[label] || label;
    },
    // The catalogs get the English label (the French and Portuguese ones put it through their own peakName; the
    // others print it as it comes). Whatever a function left in English is put in the page's language here, so
    // nothing is localised twice and nothing stays English. At the start of the text the name takes a capital.
    peakIn: (text, label, { html = true } = {}) => {
      const local = L.peakName(label);
      if (isDefault || !label || local === label) return text;
      const find = html ? escHtml(label) : label, put = html ? escHtml(local) : local;
      return String(text).split(find).map((part, i, all) => (i < all.length - 1 ? part + (i === 0 && !part ? F.capital(put) : put) : part)).join('');
    },
    heading: (text) => F.capital(text),
    sourceName: (name, fallback = name) => (isDefault ? name : ownNames.has('sourceName') ? T.sourceName({ name }) : fallback),
    regionName: (region) => names?.regions?.[region] || region,
    subregionName: (subregion) => names?.subregions?.[subregion] || englishSubregion(subregion),
    languageName: (language) => names?.languages?.[language] || language,
    // By ISO 4217 code: data/names.json first, then CLDR (a code a correction added after names.json was
    // built), then the English name.
    currencyName: ({ code, name }) => {
      if (isDefault) return name;
      const known = names?.currencies?.[code];
      if (known && known !== code) return known;
      try { return displayCurrency.of(code) || name; } catch { return name; }
    },
    path: (p) => localePath(locale, p),
    entry: (base, id) => T[`${base}_${id}`],
  };
  made.set(locale, L);
  return L;
}

// Which languages a builder was asked for: --locale=de,fr on the command line, or all of them.
export function localesFromArgs(argv = process.argv.slice(2)) {
  const arg = argv.find((a) => a.startsWith('--locale='))?.slice('--locale='.length);
  if (!arg) return null;
  const list = arg.split(',').map((s) => s.trim()).filter(Boolean);
  for (const l of list) if (!LOCALES.includes(l)) throw new Error(`--locale=${l}: unknown language; the list is ${LOCALES.join(', ')}`);
  return list;
}
