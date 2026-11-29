// Compares the English pages of two builds, page by page, after taking out what the languages added (the
// hreflang links, og:locale and the picker). For checking that a change to the builders or the catalogs left
// the English pages as they were.
//
//   node tools/i18n/baseline.mjs <old-dist> <new-dist>            a summary, the first difference of each file
//   node tools/i18n/baseline.mjs <old-dist> <new-dist> --list     every differing file, one per line
//   node tools/i18n/baseline.mjs <old-dist> <new-dist> --only=countries,lists    only these top folders
//   node tools/i18n/baseline.mjs <old-dist> <new-dist> --show=3   more differences per file
//
// English pages are the HTML files outside the language folders (de/, es/, pt/, fr/, lt/). The version hash in
// /assets/reference.js?v=… and reference.css?v=… is compared separately: it changes whenever that file does,
// on every page that loads it. Build the new folder with WS_BASELINE=1 to leave out the dated corrections
// to the currency and language lists (tools/facts/corrections.mjs), which alter English pages on purpose.
// Exit 1 when a page differs or is missing.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { LOCALES, DEFAULT_LOCALE } from '../../src/i18n/locales.js';
import { stripLanguageAdditions } from './pages.mjs';

const args = process.argv.slice(2);
const [oldDir, newDir] = args.filter((a) => !a.startsWith('--')).map((p) => path.resolve(process.cwd(), p));
if (!oldDir || !newDir) {
  console.error('usage: node tools/i18n/baseline.mjs <old-dist> <new-dist> [--list] [--only=a,b] [--show=n]');
  process.exit(2);
}
const LIST = args.includes('--list');
const SHOW = Number(args.find((a) => a.startsWith('--show='))?.slice(7) ?? 1);
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',').filter(Boolean) ?? null;
const prefixes = new Set(LOCALES.filter((l) => l !== DEFAULT_LOCALE));

async function walk(dir, base = dir, acc = []) {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) {
      if (dir === base && (prefixes.has(d.name) || ['assets', 'data', 'src', 'vendor'].includes(d.name))) continue;
      await walk(p, base, acc);
    } else if (d.name.endsWith('.html')) acc.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return acc;
}
const wanted = (rel) => !only || only.includes(rel.split('/')[0]) || (only.includes('.') && !rel.includes('/'));
const VERSION = /(\/assets\/(?:reference\.(?:js|css)|encyclopedia\.css))(?:\?v=[0-9a-f]{8})?(?=")/g;
const versions = (html) => [...html.matchAll(VERSION)].map((m) => m[0]).join(' ');
const unversion = (html) => html.replace(VERSION, '$1?v=');

const oldFiles = (await walk(oldDir)).filter(wanted).sort();
const newFiles = new Set((await walk(newDir)).filter(wanted));
let same = 0, sameButVersion = 0;
const differ = [], missing = [], added = [];
const versionChange = new Map();
for (const rel of oldFiles) {
  if (!newFiles.has(rel)) { missing.push(rel); continue; }
  const a = stripLanguageAdditions(await readFile(path.join(oldDir, rel), 'utf8'));
  const b = stripLanguageAdditions(await readFile(path.join(newDir, rel), 'utf8'));
  if (a === b) { same++; continue; }
  if (unversion(a) === unversion(b)) {
    sameButVersion++;
    const key = `${versions(a)} -> ${versions(b)}`;
    versionChange.set(key, (versionChange.get(key) ?? 0) + 1);
    continue;
  }
  differ.push({ rel, a: unversion(a), b: unversion(b) });
}
for (const rel of newFiles) if (!oldFiles.includes(rel)) added.push(rel);

// The places two texts differ: common prefix and suffix cut away, again and again inside what is left.
function firstDiffs(a, b, max) {
  const out = [];
  let i = 0;
  while (out.length < max && i < Math.max(a.length, b.length)) {
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (i >= a.length && i >= b.length) break;
    const from = Math.max(0, i - 60);
    // Resynchronise: the next place where 40 characters of the old text appear in the new one.
    let ja = i, jb = i, found = false;
    for (let step = 1; step < 4000 && !found; step++) {
      const probe = a.slice(i + step, i + step + 40);
      if (probe.length < 40) break;
      const at = b.indexOf(probe, i);
      if (at >= 0 && at - i < 4000) { ja = i + step; jb = at; found = true; }
    }
    if (!found) { out.push({ old: a.slice(from, i + 160), new: b.slice(from, i + 160) }); break; }
    out.push({ old: a.slice(from, ja + 20), new: b.slice(from, jb + 20) });
    a = a.slice(ja); b = b.slice(jb); i = 0;
  }
  return out;
}

console.log(`English pages in ${path.relative(process.cwd(), oldDir) || '.'}: ${oldFiles.length}${only ? ` (only ${only.join(', ')})` : ''}`);
console.log(`identical after removing the hreflang links, og:locale and the picker: ${same}`);
if (sameButVersion) console.log(`identical but for the version hash of a shared asset: ${sameButVersion} (${[...versionChange].map(([k, n]) => `${n}× ${k}`).join('; ')})`);
console.log(`different: ${differ.length}; missing from the new build: ${missing.length}; new pages: ${added.length}`);
if (LIST) {
  for (const d of differ) console.log(`  differs  ${d.rel}`);
  for (const m of missing) console.log(`  missing  ${m}`);
  for (const m of added) console.log(`  new      ${m}`);
} else {
  for (const d of differ.slice(0, 12)) {
    console.log(`\n--- ${d.rel}`);
    for (const x of firstDiffs(d.a, d.b, SHOW)) console.log(`  old: ${JSON.stringify(x.old)}\n  new: ${JSON.stringify(x.new)}`);
  }
  if (differ.length > 12) console.log(`\n… ${differ.length - 12} more differing files (--list names them)`);
  if (missing.length) console.log(`\nmissing: ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ' …' : ''}`);
  if (added.length) console.log(`new: ${added.slice(0, 10).join(', ')}${added.length > 10 ? ' …' : ''}`);
}
process.exit(differ.length || missing.length ? 1 : 0);
