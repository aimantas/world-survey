#!/usr/bin/env node
// Compares every page catalog with English (tools/i18n/en.mjs) and checks data/names.json.
//
//   node tools/i18n/check.mjs            a summary per language
//   node tools/i18n/check.mjs --all      every missing export, not only the first few
//   node tools/i18n/check.mjs de fr      only these languages
//
// Per language it reports
//   missing exports   listed with a count; expected until a language is translated (they print in English)
//   extra exports     a name English does not have: a typo or a leftover. Fails the check
//   type mismatches   a function where English has a string, or the reverse. Fails the check
//   problems          a function that throws on the sample data of samples.mjs, or prints nothing, or prints
//                     "undefined", "NaN" or "[object …". Fails the check. (Printing nothing for a tier above 0
//                     is fine: it says the language has no shorter version of that title or description.)
//   notes             a link English prints (<a href>) that the translation drops, and the names of sources
//                     and data series (SOURCE_NAMES in samples.mjs) a catalog's sourceName still returns in
//                     English. Never fails the check: read each once
// and for data/names.json: a name and a capital for each of the 195 countries in every language. A gap fails.
// English is checked first with the same samples, so a sample that no longer fits a function shows up there.
// Exit code 1 on extra exports, type mismatches, problems or names.json gaps; 0 otherwise.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LOCALES, DEFAULT_LOCALE } from '../../src/i18n/locales.js';
import * as EN from './en.mjs';
import { samples, SOURCE_NAMES } from './samples.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const args = process.argv.slice(2);
const showAll = args.includes('--all');
const only = args.filter((a) => !a.startsWith('--'));
const locales = LOCALES.filter((l) => l !== DEFAULT_LOCALE && (!only.length || only.includes(l)));
// WS_PAGE_CATALOG_<CODE>=<file> checks another file in place of tools/i18n/<code>.mjs (as load.mjs reads it).
const catalogFile = (locale) => process.env[`WS_PAGE_CATALOG_${locale.toUpperCase()}`] || path.join(HERE, `${locale}.mjs`);

const BROKEN = /\bundefined\b|\bNaN\b|\[object /;
// Exports that belong to files published in English only (llms.txt, the manifest): not expected elsewhere.
const ENGLISH_ONLY = /^llms/;
const quote = (s) => JSON.stringify(s.length > 110 ? `${s.slice(0, 110)}…` : s);
const hrefs = (text) => [...String(text).matchAll(/<a\s[^>]*href="([^"]*)"/g)].map((m) => m[1]).sort();

// What one function prints for one argument list, or the reason it cannot.
function print(fn, argList) {
  try {
    const text = fn(...argList);
    if (typeof text !== 'string') return { error: `returns ${text === null ? 'null' : typeof text}, not a string` };
    if (!text.trim()) return { error: 'prints nothing' };
    if (BROKEN.test(text)) return { error: `prints ${quote(text)}` };
    return { text };
  } catch (err) {
    return { error: `throws ${err.name}: ${err.message}` };
  }
}

// ---------- English first ----------
const names = Object.keys(EN);
const base = new Map();
const baseProblems = [];
for (const name of names) {
  const entry = EN[name];
  if (typeof entry === 'string') { if (!entry.trim()) baseProblems.push(`${name}: an empty string`); continue; }
  if (typeof entry !== 'function') { baseProblems.push(`${name}: is neither a string nor a function`); continue; }
  const runs = samples(name).map((argList) => ({ argList, ...print(entry, argList) }));
  for (const r of runs) if (r.error) baseProblems.push(`${name}: ${r.error} (fix the sample in samples.mjs or the function)`);
  base.set(name, runs);
}
const functions = names.filter((k) => typeof EN[k] === 'function').length;
console.log(`en: ${names.length} exports (${names.length - functions} strings, ${functions} functions), ${[...base.values()].reduce((n, r) => n + r.length, 0)} sample calls`);
if (baseProblems.length) {
  console.log(`  problems (${baseProblems.length}):`);
  for (const p of [...new Set(baseProblems)].slice(0, 40)) console.log(`    ${p}`);
}
let failed = baseProblems.length > 0;

// ---------- Each language against English ----------
const expected = names.filter((k) => !ENGLISH_ONLY.test(k));
for (const locale of locales) {
  let catalog;
  try {
    catalog = { ...(await import(`${pathToFileURL(catalogFile(locale)).href}?check=${Date.now()}`)) };
  } catch (err) {
    console.log(`${locale}: cannot be loaded: ${err.message}`);
    failed = true;
    continue;
  }
  delete catalog.default;
  const own = Object.keys(catalog);
  const missing = expected.filter((k) => !(k in catalog));
  const extra = own.filter((k) => !(k in EN));
  const mismatched = [], problems = [], notes = [];
  for (const name of own) {
    if (!(name in EN)) continue;
    const entry = catalog[name], english = EN[name];
    if (typeof entry !== typeof english) { mismatched.push(`${name}: ${typeof entry === 'function' ? 'a function' : `a ${typeof entry}`} where English has ${typeof english === 'function' ? 'a function' : 'a string'}`); continue; }
    if (typeof entry === 'string') { if (!entry.trim()) problems.push(`${name}: an empty string`); continue; }
    for (const run of base.get(name) ?? []) {
      const out = print(entry, run.argList);
      // A shorter version (tier 1, 2 …) may not exist in a language: '' says so and is no problem.
      if (out.error === 'prints nothing' && run.argList[0]?.tier > 0) continue;
      if (out.error) { problems.push(`${name}: ${out.error}`); break; }
      if (run.text && hrefs(run.text).join(' ') !== hrefs(out.text).join(' ')) { notes.push(`${name}: English links ${hrefs(run.text).join(', ') || 'nothing'}, here ${hrefs(out.text).join(', ') || 'nothing'} (${quote(out.text)})`); break; }
    }
  }
  // A catalog that names the sources itself: which English names it still hands back unchanged.
  if (typeof catalog.sourceName === 'function') {
    const left = SOURCE_NAMES.translate.filter((name) => { try { return catalog.sourceName({ name }) === name; } catch { return true; } });
    if (left.length) notes.push(`sourceName: ${left.length} of ${SOURCE_NAMES.translate.length} names come back in English: ${left.slice(0, 6).map((n) => `"${n}"`).join(', ')}${left.length > 6 ? ' …' : ''}`);
  }
  const done = own.length - extra.length;
  console.log(`${locale}: ${done} of ${expected.length} exports translated, ${missing.length} missing, ${extra.length} extra, ${mismatched.length} type ${mismatched.length === 1 ? 'mismatch' : 'mismatches'}, ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}`);
  if (missing.length) {
    const shown = showAll ? missing : missing.slice(0, 8);
    console.log(`  missing (${missing.length}): ${shown.join(', ')}${shown.length < missing.length ? `, … (${missing.length - shown.length} more; --all lists them)` : ''}`);
  }
  if (extra.length) console.log(`  extra (${extra.length}): ${extra.join(', ')}`);
  if (mismatched.length) { console.log(`  type mismatches (${mismatched.length}):`); for (const p of mismatched) console.log(`    ${p}`); }
  if (problems.length) { console.log(`  problems (${problems.length}):`); for (const p of problems) console.log(`    ${p}`); }
  if (notes.length) { console.log(`  notes (${notes.length}), to read once:`); for (const n of notes) console.log(`    ${n}`); }
  if (extra.length || mismatched.length || problems.length) failed = true;
}

// ---------- data/names.json: a name and a capital for each of the 195 in every language ----------
try {
  const countries = JSON.parse(await readFile(path.join(ROOT, 'data/countries.json'), 'utf8')).countries.filter((c) => c.sovereign);
  const doc = JSON.parse(await readFile(path.join(ROOT, 'data/names.json'), 'utf8'));
  for (const locale of locales) {
    const table = doc.locales?.[locale]?.countries;
    if (!table) { console.log(`names ${locale}: data/names.json has no countries for this language`); failed = true; continue; }
    const noName = countries.filter((c) => !table[c.iso3]?.name?.trim()).map((c) => c.iso3);
    const noCapital = countries.filter((c) => c.capital && !table[c.iso3]?.capital?.trim()).map((c) => c.iso3);
    // Two countries under one name would be told apart nowhere on a page.
    const seen = new Map();
    for (const c of countries) { const n = table[c.iso3]?.name; if (n) seen.set(n, [...(seen.get(n) ?? []), c.iso3]); }
    const twice = [...seen].filter(([, v]) => v.length > 1).map(([n, v]) => `${n} (${v.join(', ')})`);
    console.log(`names ${locale}: ${countries.length - noName.length} of ${countries.length} countries named, ${countries.filter((c) => c.capital).length - noCapital.length} of ${countries.filter((c) => c.capital).length} capitals${noName.length ? `; no name: ${noName.join(', ')}` : ''}${noCapital.length ? `; no capital: ${noCapital.join(', ')}` : ''}${twice.length ? `; the same name twice: ${twice.join('; ')}` : ''}`);
    if (noName.length || noCapital.length || twice.length || countries.length !== 195) failed = true;
  }
  console.log(`names: data/names.json generated ${doc.generated}`);
} catch (err) {
  console.log(`names: data/names.json cannot be read (${err.message}); run: node tools/i18n/names.mjs`);
  failed = true;
}

if (failed) {
  console.log('FAILED: fix the extra exports, type mismatches, problems and names above.');
  process.exit(1);
}
console.log('ok: no extra exports, no type mismatches, no function that throws or prints nothing. Missing exports print in English.');
