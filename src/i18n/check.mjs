#!/usr/bin/env node
// Compares every game catalog with English (src/i18n/en.js).
//
//   node src/i18n/check.mjs            a summary per language
//   node src/i18n/check.mjs --all      every missing key, not only the first few
//   node src/i18n/check.mjs de fr      only these languages
//
// Per language it reports
//   missing keys      listed with a count; expected until a language is translated (they print in English)
//   extra keys        a key English does not have: a typo or a leftover. Fails the check
//   problems          a string whose {placeholders} differ from the English string's, an entry that throws
//                     or prints nothing, a placeholder left unfilled, a name, link or formatted figure that
//                     English prints and the translation drops, markup that differs. Fails the check
//   notes             a count English prints as a figure and the translation does not: right if the
//                     language spells it out ("drei"), a slip if the number was lost. Never fails the check
// Entries are rendered with the sample values of samples.mjs, so a string and a function are compared the
// same way: by what they print. Exit code 1 on extra keys or problems, 0 otherwise.
import { LOCALES, DEFAULT_LOCALE } from './locales.js';
import en from './en.js';
import { placeholders, render } from './translate.js';
import { samples } from './samples.mjs';

const args = process.argv.slice(2);
const showAll = args.includes('--all');
const only = args.filter((a) => !a.startsWith('--'));
const locales = LOCALES.filter((l) => l !== DEFAULT_LOCALE && (!only.length || only.includes(l)));

const LEFTOVER = /\{[A-Za-z_][A-Za-z0-9_]*\}/g;
const BROKEN = /\bundefined\b|\bNaN\b|\[object /;
// Tags as written, in order of appearance; links are compared by their address too.
const tags = (text) => (String(text).match(/<\/?[a-zA-Z][^>]*>/g) || []).map((t) => t.replace(/\s+/g, ' ')).sort();
const strings = (vars) => Object.values(vars).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((v) => typeof v === 'string' && v.length > 1);
const numbers = (vars) => Object.values(vars).filter((v) => typeof v === 'number').map((v) => ({ text: String(v) }));
const hasFigure = (text, figure) => new RegExp(`(^|[^0-9])${figure}([^0-9]|$)`).test(text);
const quote = (s) => JSON.stringify(s.length > 90 ? `${s.slice(0, 90)}…` : s);

// What one entry prints for one set of sample values, or the reason it cannot.
function print(entry, vars) {
  try {
    const text = render(entry, vars);
    if (typeof text !== 'string' || !text.trim()) return { error: 'prints nothing' };
    return { text };
  } catch (err) {
    return { error: `throws ${err.name}: ${err.message}` };
  }
}

// English first: every entry has to print cleanly with the samples, or the comparison means nothing.
const keys = Object.keys(en);
const base = new Map();
const baseProblems = [];
for (const key of keys) {
  const entry = en[key];
  if (typeof entry !== 'string' && typeof entry !== 'function') { baseProblems.push(`${key}: is neither a string nor a function`); continue; }
  const runs = samples(key).map((vars) => ({ vars, ...print(entry, vars) }));
  for (const r of runs) {
    if (r.error) baseProblems.push(`${key}: ${r.error}`);
    else if (LEFTOVER.test(r.text)) baseProblems.push(`${key}: no sample value for ${r.text.match(LEFTOVER).join(', ')} (add it to samples.mjs)`);
    else if (BROKEN.test(r.text)) baseProblems.push(`${key}: prints ${quote(r.text)}`);
    LEFTOVER.lastIndex = 0;
  }
  base.set(key, runs);
}
const functions = keys.filter((k) => typeof en[k] === 'function').length;
console.log(`en: ${keys.length} keys (${keys.length - functions} strings, ${functions} functions)`);
if (baseProblems.length) {
  console.log(`  problems (${baseProblems.length}):`);
  for (const p of [...new Set(baseProblems)]) console.log(`    ${p}`);
}

let failed = baseProblems.length > 0;
for (const locale of locales) {
  let catalog;
  try {
    catalog = (await import(`./${locale}.js`)).default;
  } catch (err) {
    console.log(`${locale}: cannot be loaded: ${err.message}`);
    failed = true;
    continue;
  }
  if (!catalog || typeof catalog !== 'object') {
    console.log(`${locale}: the default export is not a catalog object`);
    failed = true;
    continue;
  }
  const own = Object.keys(catalog);
  const missing = keys.filter((k) => !(k in catalog));
  const extra = own.filter((k) => !(k in en));
  const problems = [];
  const notes = [];
  for (const key of own) {
    if (!(key in en)) continue;
    const entry = catalog[key];
    if (typeof entry !== 'string' && typeof entry !== 'function') { problems.push(`${key}: is neither a string nor a function`); continue; }
    if (typeof entry === 'string' && typeof en[key] === 'string') {
      const want = placeholders(en[key]).join(', ');
      const got = placeholders(entry).join(', ');
      if (want !== got) { problems.push(`${key}: placeholders {${got}} differ from English {${want}}`); continue; }
    }
    for (const run of base.get(key)) {
      if (run.error) continue;
      const out = print(entry, run.vars);
      if (out.error) { problems.push(`${key}: ${out.error}`); break; }
      const left = out.text.match(LEFTOVER);
      if (left) { problems.push(`${key}: unknown placeholder ${left.join(', ')}`); break; }
      if (BROKEN.test(out.text)) { problems.push(`${key}: prints ${quote(out.text)}`); break; }
      // A plain English string only prints the values it has placeholders for; any other sample value that
      // happens to appear in it ("Find it", "NE", "5,000") is ordinary text a translation will not repeat.
      const used = typeof en[key] === 'string' ? new Set(placeholders(en[key])) : null;
      const printed = used ? strings(Object.fromEntries(Object.entries(run.vars).filter(([k]) => used.has(k)))) : strings(run.vars);
      const dropped = printed.filter((v) => run.text.includes(v) && !out.text.includes(v));
      if (dropped.length) { problems.push(`${key}: drops ${dropped.map(quote).join(', ')} that English prints (${quote(out.text)})`); break; }
      if (tags(run.text).join('') !== tags(out.text).join('')) { problems.push(`${key}: markup differs from English: ${tags(out.text).join(' ') || 'none'} instead of ${tags(run.text).join(' ') || 'none'}`); break; }
      const unprinted = numbers(run.vars).filter((n) => hasFigure(run.text, n.text) && !hasFigure(out.text, n.text));
      if (unprinted.length) { notes.push(`${key}: English prints the figure ${[...new Set(unprinted.map((n) => n.text))].join(', ')} (${quote(run.text)}); here: ${quote(out.text)}`); break; }
    }
  }
  const done = own.length - extra.length;
  console.log(`${locale}: ${done} of ${keys.length} keys translated, ${missing.length} missing, ${extra.length} extra, ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}`);
  if (missing.length) {
    const shown = showAll ? missing : missing.slice(0, 8);
    console.log(`  missing (${missing.length}): ${shown.join(', ')}${shown.length < missing.length ? `, … (${missing.length - shown.length} more; --all lists them)` : ''}`);
  }
  if (extra.length) console.log(`  extra (${extra.length}): ${extra.join(', ')}`);
  if (problems.length) {
    console.log(`  problems (${problems.length}):`);
    for (const p of problems) console.log(`    ${p}`);
  }
  if (notes.length) {
    console.log(`  notes (${notes.length}), to read once:`);
    for (const n of notes) console.log(`    ${n}`);
  }
  if (extra.length || problems.length) failed = true;
}

if (failed) {
  console.log('FAILED: fix the extra keys and problems above.');
  process.exit(1);
}
console.log('ok: no extra keys, no placeholder or markup problems. Missing keys print in English.');
