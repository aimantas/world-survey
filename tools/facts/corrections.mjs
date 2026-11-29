// Dated corrections to the currency lists, the language lists and the native official names of world-countries
// 5.1.0, applied to the loaded data before any page is built. The corrections are in currency-corrections.json,
// language-corrections.json and native-name-corrections.json, each with its reason, the date of the change and
// what the Wikidata cross-check (currency-check.mjs, language-check.mjs, or the reading the file records)
// showed. Nothing here edits data/*.json.
//
// applyCorrections(cj, encDoc) applies all three and is what the builders and verifiers call. It returns the
// currency corrections it applied, with the language ones as `.languages` and the native names as `.nativeNames`.
// applyCurrencyCorrections(cj, encDoc) changes, for each corrected country, `currencies` in the countries.json
// document (the list of names) and in the encyclopedia.json document (name, code, symbol), and returns what it
// did. applyLanguageCorrections(cj, encDoc) changes `languages` in the countries.json document (the list of
// names) and relabels the native names of data/encyclopedia.json that were filed under a replaced language.
// applyNativeNameCorrections(cj, encDoc) replaces, in data/encyclopedia.json's `nativeNames`, the official name
// a country has in one of its languages. It runs after the language corrections, so `language` is the label a
// name carries on the pages.
// WS_BASELINE=1 switches all of them off, for comparing a build with one made before the corrections existed.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CORRECTIONS_FILE = path.join(HERE, 'currency-corrections.json');
export const BASELINE = process.env.WS_BASELINE === '1';

let doc = null;
export function currencyCorrections() {
  if (!doc) doc = JSON.parse(readFileSync(CORRECTIONS_FILE, 'utf8'));
  return doc;
}

export function applyCurrencyCorrections(cj, encDoc) {
  if (BASELINE) return [];
  const { corrections } = currencyCorrections();
  const byIso = new Map(cj.countries.map((c) => [c.iso3, c]));
  const applied = [];
  for (const fix of corrections) {
    const c = byIso.get(fix.iso3), e = encDoc?.countries?.[fix.iso3];
    if (!c) throw new Error(`currency-corrections.json: no country ${fix.iso3}`);
    // The correction names what it expects to find, so a refreshed dataset that already has the change (or
    // differs in another way) stops the build instead of being corrected twice.
    const had = (e?.currencies ?? []).map((x) => x.code).sort().join(',');
    if (e && had !== [...fix.was].sort().join(',')) throw new Error(`currency-corrections.json: ${fix.iso3} lists ${had || 'no currency'} in data/encyclopedia.json, the correction expects ${fix.was.join(',')}; review the correction`);
    for (const x of fix.currencies) if (!x.code || !x.name) throw new Error(`currency-corrections.json: ${fix.iso3} has a currency without a code or a name`);
    c.currencies = fix.currencies.map((x) => x.name);
    if (e) e.currencies = fix.currencies.map(({ code, name, symbol }) => ({ code, name, symbol: symbol ?? null }));
    applied.push({ iso3: fix.iso3, was: fix.was, now: fix.currencies.map((x) => x.code), date: fix.date });
  }
  return applied;
}

// ---------- Languages ----------
export const LANGUAGE_CORRECTIONS_FILE = path.join(HERE, 'language-corrections.json');
let langDoc = null;
export function languageCorrections() {
  if (!langDoc) langDoc = JSON.parse(readFileSync(LANGUAGE_CORRECTIONS_FILE, 'utf8'));
  return langDoc;
}

export function applyLanguageCorrections(cj, encDoc) {
  if (BASELINE) return [];
  const { corrections } = languageCorrections();
  const byIso = new Map(cj.countries.map((c) => [c.iso3, c]));
  const applied = [];
  for (const fix of corrections) {
    const c = byIso.get(fix.iso3), e = encDoc?.countries?.[fix.iso3];
    if (!c) throw new Error(`language-corrections.json: no country ${fix.iso3}`);
    // As with the currencies: the correction names what it expects to find, so a refreshed dataset that
    // already has the change stops the build instead of being corrected twice.
    const had = [...(c.languages ?? [])].sort().join(', ');
    if (had !== [...fix.was].sort().join(', ')) throw new Error(`language-corrections.json: ${fix.iso3} lists ${had || 'no language'} in data/countries.json, the correction expects ${fix.was.join(', ')}; review the correction`);
    for (const x of fix.languages) if (!x.name || !/^[a-z]{3}$/.test(x.code ?? '')) throw new Error(`language-corrections.json: ${fix.iso3} has a language without a name or an ISO 639-3 code`);
    c.languages = fix.languages.map((x) => x.name);
    for (const n of e?.nativeNames ?? []) if (fix.rename?.[n.language]) n.language = fix.rename[n.language];
    applied.push({ iso3: fix.iso3, was: fix.was, now: fix.languages.map((x) => x.name), date: fix.date });
  }
  return applied;
}

// ---------- Native official names ----------
export const NATIVE_NAME_CORRECTIONS_FILE = path.join(HERE, 'native-name-corrections.json');
let nativeDoc = null;
export function nativeNameCorrections() {
  if (!nativeDoc) nativeDoc = JSON.parse(readFileSync(NATIVE_NAME_CORRECTIONS_FILE, 'utf8'));
  return nativeDoc;
}

export function applyNativeNameCorrections(cj, encDoc) {
  if (BASELINE) return [];
  const { corrections } = nativeNameCorrections();
  const known = new Set(cj.countries.map((c) => c.iso3));
  const applied = [];
  for (const fix of corrections) {
    if (!known.has(fix.iso3)) throw new Error(`native-name-corrections.json: no country ${fix.iso3}`);
    if (!fix.language || !fix.was || !fix.official || fix.was === fix.official) throw new Error(`native-name-corrections.json: ${fix.iso3} needs a language, the name it expects (\`was\`) and a different name to put in its place (\`official\`)`);
    const e = encDoc?.countries?.[fix.iso3];
    if (!e) continue; // a caller without data/encyclopedia.json has no native names to correct
    // As with the currencies and the languages: the correction names what it expects to find, so a refreshed
    // dataset that already has the change (or differs in another way) stops the build.
    const entry = (e.nativeNames ?? []).find((n) => n.language === fix.language);
    const had = entry?.official ?? null;
    if (had !== fix.was) throw new Error(`native-name-corrections.json: ${fix.iso3} has ${had ? `"${had}"` : 'no official name'} in ${fix.language} in data/encyclopedia.json, the correction expects "${fix.was}"; review the correction`);
    entry.official = fix.official;
    applied.push({ iso3: fix.iso3, language: fix.language, was: fix.was, now: fix.official, date: fix.date });
  }
  return applied;
}

export function applyCorrections(cj, encDoc) {
  const applied = applyCurrencyCorrections(cj, encDoc);
  applied.languages = applyLanguageCorrections(cj, encDoc);
  applied.nativeNames = applyNativeNameCorrections(cj, encDoc);
  return applied;
}
