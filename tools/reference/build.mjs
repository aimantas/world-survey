// Static reference pages for World Survey: /lists/ (index + one page per list), /compare/ (index + one page
// per pair of countries that share a land border) and the hubs /languages/, /currencies/ and /organisations/
// (index + one page per item), in every language of src/i18n/locales.js. The URL contract is urls.mjs.
//
//   node tools/reference/build.mjs <outDir>               # every language, one process each
//   node tools/reference/build.mjs <outDir> --locale=de   # one language: <outDir>/de/lists/**, de/compare/** …
//   node tools/reference/build.mjs <outDir> --no-maps     # development: skip the locator maps (much faster)
//
// Inputs: data/countries.json, data/encyclopedia.json, data/facts.json and data/world.json from the source tree,
// or from <outDir>/data/ when the source tree has none; tools/facts/currency-corrections.json; data/names.json
// and the page catalogs of tools/i18n/. No network. The same inputs give byte-identical output.
import { readFile, writeFile, mkdir, copyFile, rm, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { ROOT } from '../encyclopedia/lib.mjs';
import { loadData } from './data.mjs';
import { buildLists } from './lists.mjs';
import { buildCompare } from './compare.mjs';
import { buildHubs } from './hubs.mjs';
import { createPairMapper } from './map.mjs';
import { makeChrome } from './chrome.mjs';
import { referencePaths, REFERENCE_SECTIONS } from './urls.mjs';
import { loadLocale, localesFromArgs, LOCALES, DEFAULT_LOCALE } from '../i18n/load.mjs';
import { countryRef } from '../i18n/data.mjs';
import { outDir } from '../i18n/pages.mjs';
import { runPerLocale } from '../i18n/spawn.mjs';

const argv = process.argv.slice(2);
const outArg = argv.find((a) => !a.startsWith('--'));
if (!outArg) {
  console.error('usage: node tools/reference/build.mjs <outDir> [--locale=<code>] [--no-maps]');
  process.exit(2);
}
const OUT = path.resolve(process.cwd(), outArg);
const NO_MAPS = argv.includes('--no-maps');
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };

async function main(locale) {
  const t0 = Date.now();
  const L = await loadLocale(locale);
  const D = await loadData(OUT, L);
  const C = makeChrome(L);
  const OUT_L = outDir(OUT, locale);
  const isDefault = locale === DEFAULT_LOCALE;

  // Stylesheet and script are addressed by content hash, so a new build is never served from an old cache.
  // They have one address for every language; the English run copies them.
  const assets = {};
  const copies = [];
  for (const [key, file] of [['css', 'reference.css'], ['js', 'reference.js']]) {
    const src = path.join(ROOT, 'assets', file);
    if (!(await exists(src))) throw new Error(`assets/${file} is missing`);
    const hash = createHash('sha256').update(await readFile(src)).digest('hex').slice(0, 8);
    assets[key] = `/assets/${file}?v=${hash}`;
    copies.push([src, path.join(OUT, 'assets', file)]);
  }

  let mapper = null;
  if (NO_MAPS) console.error('note: --no-maps, comparison pages have no locator map');
  else if (!D.topo) console.error('warning: data/world.json not found; comparison pages have no locator map');
  else mapper = createPairMapper(D.topo, D.countries, { upper: L.F.upper, km: (km) => L.T.figKm(km), pairTitle: (a, b) => L.T.mapTitlePair({ a: countryRef(a), b: countryRef(b) }) });

  const pages = [...buildLists(D, assets, C), ...buildCompare(D, assets, mapper, C), ...buildHubs(D, assets, C)];

  // The pages written must be exactly the URLs the contract promises to the sitemap and the country pages.
  const want = referencePaths(D.cj.countries), got = pages.map((p) => p.url);
  const missing = want.filter((u) => !got.includes(u)), extra = got.filter((u) => !want.includes(u));
  if (missing.length || extra.length || new Set(got).size !== got.length) {
    throw new Error(`pages do not match urls.mjs: missing ${missing.slice(0, 5).join(', ') || 'none'}; unexpected ${extra.slice(0, 5).join(', ') || 'none'}`);
  }

  for (const dir of REFERENCE_SECTIONS) await rm(path.join(OUT_L, dir), { recursive: true, force: true });
  for (const p of pages) {
    const dir = path.join(OUT_L, p.url);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), C.finish(p.html, { url: p.url, noindex: Boolean(p.noindex) }));
  }
  if (isDefault) {
    await mkdir(path.join(OUT, 'assets'), { recursive: true });
    for (const [from, to] of copies) await copyFile(from, to);
  }

  const n = (kind) => pages.filter((p) => p.kind === kind).length;
  const sizes = pages.map((p) => Buffer.byteLength(p.html)).sort((a, b) => a - b);
  const total = sizes.reduce((s, b) => s + b, 0);
  const fell = [...L.fallbacks].map(([name, k]) => `${name} ×${k}`);
  if (fell.length) console.error(`warning: ${fell.length} catalog functions of ${locale} threw and were answered in English: ${fell.slice(0, 8).join(', ')}${fell.length > 8 ? ' …' : ''}`);
  console.log(`reference [${locale}]: ${pages.length} pages (${n('list')} lists + index, ${n('compare')} comparisons + index, ${n('language')} languages + index, ${n('currency')} currencies + index, ${n('organisation')} organisations + index; ${pages.filter((p) => p.single).length} language and currency pages with one country, all indexed), ${(total / 1048576).toFixed(1)} MB, median ${(sizes[sizes.length >> 1] / 1024).toFixed(1)} KB, max ${(sizes.at(-1) / 1024).toFixed(1)} KB, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

// Without --locale (or with several): one process per language, all at once.
const asked = localesFromArgs(argv);
if (!asked || asked.length !== 1) {
  const t0 = Date.now();
  try {
    const results = await runPerLocale(import.meta.url, argv, asked ?? LOCALES);
    for (const r of results) {
      if (r.stderr.trim()) console.error(r.stderr.trim().split('\n').map((l) => `[${r.locale}] ${l}`).join('\n'));
      console.log(r.stdout.trim());
    }
    console.log(`reference: ${results.length} languages (${results.map((r) => r.locale).join(', ')}), ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  } catch (e) {
    console.error(`reference build failed:\n${e.message}`);
    process.exit(1);
  }
} else {
  main(asked[0]).catch((e) => {
    console.error(`reference build failed: ${e.message}`);
    process.exit(1);
  });
}
