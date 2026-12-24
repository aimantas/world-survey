// Sitemap <lastmod> that says when a page last changed, not when the site was last built.
//
// tools/seo/lastmod.json is the record of the build that is live: for every sitemap URL the hash of its page
// and its lastmod. A build hashes each page again and compares:
//
//   same hash as the record    the page keeps the lastmod the record has
//   another hash, or no entry  the page changed, or is new: its lastmod is the day of this build
//
// The hash is of what a reader gets. Taken out before hashing, because they change without the page changing:
//   the hreflang links and the language picker   (a new language touches every page of the others)
//   the "?v=…" of a stylesheet's address         (a style change is not a change of the page)
//   the style element a hand-written page gets with its picker (tools/i18n/pages.mjs, finishOwnPage)
//   on /entitymap.html, the day it was generated (its title block, the dateModified of its JSON-LD)
// Nothing else on a page moves with a build: no builder prints the day of the build into a page, and the
// verifier fails if a page ever carries the service worker's version (tools/seo/verify.mjs).
//
// A build never writes the record. A build that is not deployed must not move it: a lastmod earlier than
// the day a change went live can make a crawler skip the change. After a deploy, record what is live:
//
//   node tools/seo/lastmod.mjs record <dist>                      the record becomes this folder: its pages'
//                                                                 hashes and the lastmod its sitemaps give
//   node tools/seo/lastmod.mjs record <dist> --lastmod=2026-11-29 the same, with one date for every URL
//   node tools/seo/lastmod.mjs status <dist> [--list]             what this folder's sitemaps say against the
//                                                                 record: pages kept, changed and new, by
//                                                                 language and kind; --list names them
//
// If a deploy is not recorded, the next build dates those pages again, later than they changed: a crawler
// then fetches a page it already has, and never misses one.
import { readFile, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSitemaps, SITEMAP_INDEX, indexXml } from './sitemaps.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SITE = 'https://geography.aimantas.com';
// WS_LASTMOD_RECORD names another record file: for trying a record or a build without touching the real one.
export const RECORD_FILE = process.env.WS_LASTMOD_RECORD ? path.resolve(process.env.WS_LASTMOD_RECORD) : path.join(HERE, 'lastmod.json');
const ENTITY_MAP_PAGE = '/entitymap.html';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };

// The page as it is hashed. `urlPath` is its address on the site ('/de/countries/cuba/', '/entitymap.html').
export function pageSignature(html, urlPath) {
  let s = html
    .replace(/<meta name="robots" content="index, follow[^"]*">\n?/g, '') // the same on every indexable page
    .replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?/g, '')
    .replace(/<nav class="lang"[^>]*>[\s\S]*?<\/nav>\n?/g, '')
    .replace(/<style data-added="languages">[\s\S]*?<\/style>\n?/g, '')
    .replace(/\?v=[0-9a-f]+/g, '?v=');
  // The EntityMap page says when it was generated: in its title block and as dateModified in its JSON-LD (the
  // JSON files beside it carry the same day on every passage). That day is the build's, not a change.
  if (urlPath === ENTITY_MAP_PAGE) {
    s = s.replace(/(<dt>Generated<\/dt><dd>)[^<]*(<\/dd>)/g, '$1$2').replace(/"dateModified":"\d{4}-\d{2}-\d{2}"/g, '"dateModified":""').replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/g, 'T');
  }
  return s;
}
export const pageHash = (html, urlPath) => createHash('sha256').update(pageSignature(html, urlPath)).digest('hex').slice(0, 16);

// '/de/countries/cuba/' -> <out>/de/countries/cuba/index.html; '/entitymap.html' -> <out>/entitymap.html
export const fileOf = (out, urlPath) => path.join(out, urlPath.slice(1), urlPath.endsWith('/') ? 'index.html' : '');

// The record: { pages: { '<path>': { hash, lastmod } } }. A folder without one has never been recorded:
// every page is new.
export async function readRecord(file = RECORD_FILE) {
  if (!(await exists(file))) return { recorded: null, pages: {} };
  const doc = JSON.parse(await readFile(file, 'utf8'));
  const problems = [];
  for (const [p, e] of Object.entries(doc.pages ?? {})) {
    if (!p.startsWith('/')) problems.push(`${p}: not a path`);
    if (!/^[0-9a-f]{16}$/.test(e?.hash ?? '')) problems.push(`${p}: hash ${e?.hash}`);
    if (!DATE.test(e?.lastmod ?? '')) problems.push(`${p}: lastmod ${e?.lastmod}`);
  }
  if (problems.length) throw new Error(`${path.relative(process.cwd(), file)}: ${problems.length} bad entries, first: ${problems[0]}`);
  return { recorded: doc.recorded ?? null, pages: doc.pages ?? {} };
}

// One entry to a line, in the order of the paths: a release shows as the lines of the pages it changed.
export function recordJson({ recorded, pages }) {
  const lines = Object.keys(pages).sort().map((p) => `  ${JSON.stringify(p)}: { "hash": "${pages[p].hash}", "lastmod": "${pages[p].lastmod}" }`);
  return `{\n "about": "The build that is live: the hash of every sitemap page and its lastmod. Written by node tools/seo/lastmod.mjs record <dist> after a deploy, read by tools/seo/build.mjs. See tools/seo/lastmod.mjs.",\n "recorded": ${JSON.stringify(recorded)},\n "pages": {\n${lines.join(',\n')}\n }\n}\n`;
}

// For a build: the lastmod of a page that is in <out> now.
//   const stamp = await lastmodStamper(out, buildDate);
//   const { lastmod, state } = await stamp('/de/countries/cuba/');   state: 'kept' | 'changed' | 'new'
// A page that is not in the folder yet (the EntityMap page, written by the step after the seo step) is
// dated today and marked 'pending': the step that writes it dates it again with restampEntry().
export async function lastmodStamper(out, buildDate, record = null) {
  const rec = record ?? await readRecord();
  if (!DATE.test(buildDate)) throw new Error(`build date ${buildDate}`);
  return async (urlPath) => {
    const file = fileOf(out, urlPath);
    if (!(await exists(file))) return { lastmod: buildDate, state: 'pending', hash: null };
    const hash = pageHash(await readFile(file, 'utf8'), urlPath);
    const was = rec.pages[urlPath];
    if (!was) return { lastmod: buildDate, state: 'new', hash };
    if (was.hash === hash) return { lastmod: was.lastmod, state: 'kept', hash };
    // A record from a later day than this build (a build with a pinned, older date) cannot go back in time.
    return { lastmod: was.lastmod > buildDate ? was.lastmod : buildDate, state: 'changed', hash };
  };
}

// Dates one URL of the built sitemaps again, once its page is in the folder, and puts the newest date of each
// file back on the index. Returns { lastmod, state } or null when no file lists the URL.
export async function restampEntry(out, urlPath, buildDate) {
  const stamp = await lastmodStamper(out, buildDate);
  const maps = await readSitemaps(out, SITE);
  const hit = maps.urls.find((u) => u.loc === SITE + urlPath);
  if (!hit) return null;
  const got = await stamp(urlPath);
  const loc = `<loc>${SITE}${urlPath}</loc>`;
  const newest = [];
  for (const f of maps.files) {
    let xml = f.xml;
    if (f.path === hit.file) {
      const at = xml.indexOf(loc);
      xml = xml.slice(0, at + loc.length) + xml.slice(at + loc.length).replace(/^<lastmod>[^<]*<\/lastmod>/, `<lastmod>${got.lastmod}</lastmod>`);
      if (xml !== f.xml) await writeFile(path.join(out, f.path.slice(1)), xml);
    }
    newest.push({ loc: f.loc, lastmod: [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]).sort().pop() });
  }
  const index = indexXml(newest);
  if (index !== maps.index.xml) await writeFile(path.join(out, SITEMAP_INDEX.slice(1)), index);
  return got;
}

// What a built folder's sitemaps say, URL by URL, against the record: for the verifier and for `status`.
// Each row: { path, file, lastmod, hash, was (the record's entry or null), state, want (the lastmod the rules give
// when it can be said without knowing the day of the build: the record's, for a page that did not change) }.
export async function readStamps(out, record = null) {
  const rec = record ?? await readRecord();
  const maps = await readSitemaps(out, SITE);
  const rows = [];
  for (const u of maps.urls) {
    const p = u.loc.slice(SITE.length), file = fileOf(out, p);
    const hash = (await exists(file)) ? pageHash(await readFile(file, 'utf8'), p) : null;
    const was = rec.pages[p] ?? null;
    const state = !was ? 'new' : was.hash === hash ? 'kept' : 'changed';
    rows.push({ path: p, file: u.file, lastmod: u.lastmod, hash, was, state, want: state === 'kept' ? was.lastmod : null });
  }
  return { rows, maps, record: rec };
}

// ---------- Command line ----------
const kindOf = (p) => {
  const bare = p.replace(/^\/(?:de|es|pt|fr|lt)(?=\/)/, '');
  if (bare === '/') return 'home';
  const m = bare.match(/^\/([^/]+)\/(.*)$/);
  if (!m) return bare.slice(1);
  if (m[1] === 'countries') return 'country and region pages';
  if (m[1] === 'atlas') return m[2] ? 'atlas views' : 'game routes';
  if (m[1] === 'learn') return m[2] && !/^(europe|asia|africa|americas|oceania)\/$/.test(m[2]) ? 'lessons' : 'game routes';
  if (['lists', 'compare', 'languages', 'currencies', 'organisations'].includes(m[1])) return m[1];
  if (m[1] === 'sitemap') return 'site map';
  if (m[1] === 'app' || m[1] === 'privacy') return 'app and privacy pages';
  return 'game routes';
};
const langOf = (p) => p.match(/^\/(de|es|pt|fr|lt)\//)?.[1] ?? 'en';

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, outArg, ...rest] = process.argv.slice(2);
  const flags = Object.fromEntries(rest.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')).map(([k, v]) => [k, v ?? true]));
  const usage = () => { console.error('usage: node tools/seo/lastmod.mjs record <dist> [--lastmod=YYYY-MM-DD]\n       node tools/seo/lastmod.mjs status <dist> [--list]'); process.exit(2); };
  if (!outArg || !['record', 'status'].includes(cmd)) usage();
  for (const k of Object.keys(flags)) if (!(cmd === 'record' ? ['lastmod'] : ['list']).includes(k)) usage();
  const out = path.resolve(outArg);
  const maps = await readSitemaps(out, SITE);
  if (maps.problems.length) { console.error(`${outArg}: ${maps.problems[0]}`); process.exit(1); }

  if (cmd === 'record') {
    const one = flags.lastmod;
    if (one != null && !DATE.test(String(one))) usage();
    const pages = {}, byDate = {}, missing = [];
    for (const u of maps.urls) {
      const p = u.loc.slice(SITE.length), file = fileOf(out, p);
      if (!(await exists(file))) { missing.push(p); continue; }
      const lastmod = one ?? u.lastmod;
      if (!DATE.test(lastmod ?? '')) { console.error(`${p}: lastmod ${lastmod} in ${u.file}`); process.exit(1); }
      pages[p] = { hash: pageHash(await readFile(file, 'utf8'), p), lastmod };
      byDate[lastmod] = (byDate[lastmod] ?? 0) + 1;
    }
    if (missing.length) { console.error(`${missing.length} sitemap URLs have no file in ${outArg}, first: ${missing[0]}. Nothing was recorded.`); process.exit(1); }
    const before = await readRecord();
    const recorded = new Date().toISOString().slice(0, 10);
    await writeFile(RECORD_FILE, recordJson({ recorded, pages }));
    const moved = Object.keys(pages).filter((p) => before.pages[p] && (before.pages[p].hash !== pages[p].hash || before.pages[p].lastmod !== pages[p].lastmod)).length;
    const added = Object.keys(pages).filter((p) => !before.pages[p]).length, dropped = Object.keys(before.pages).filter((p) => !pages[p]).length;
    console.log(`recorded ${Object.keys(pages).length} pages of ${outArg} in ${path.relative(process.cwd(), RECORD_FILE)}${one ? `, every one with lastmod ${one}` : ''}`);
    console.log(`lastmod: ${Object.keys(byDate).sort().map((d) => `${d} ${byDate[d]}`).join(', ')}`);
    console.log(`against the record before: ${added} added, ${moved} with another hash or date, ${dropped} no longer listed`);
  } else {
    const { rows, record } = await readStamps(out);
    const dates = {}; const by = {};
    for (const r of rows) {
      dates[r.lastmod] = (dates[r.lastmod] ?? 0) + 1;
      const k = `${r.state}`; by[k] ??= {};
      const key = `${langOf(r.path)} · ${kindOf(r.path)}`; by[k][key] = (by[k][key] ?? 0) + 1;
    }
    console.log(`${outArg}: ${rows.length} sitemap URLs; record of ${record.recorded ?? 'no day (never recorded)'} with ${Object.keys(record.pages).length} pages`);
    console.log(`lastmod in the sitemaps: ${Object.keys(dates).sort().map((d) => `${d} ${dates[d]}`).join(', ')}`);
    for (const state of ['kept', 'changed', 'new']) {
      const n = rows.filter((r) => r.state === state).length;
      console.log(`\n${state}: ${n}`);
      const kinds = {};
      for (const [key, k] of Object.entries(by[state] ?? {})) { const [lang, kind] = key.split(' · '); kinds[kind] ??= {}; kinds[kind][lang] = k; }
      for (const kind of Object.keys(kinds).sort()) console.log(`  ${kind}: ${Object.entries(kinds[kind]).map(([l, k]) => `${l} ${k}`).join(', ')}`);
      if (flags.list && state !== 'kept') for (const r of rows.filter((x) => x.state === state)) console.log(`    ${r.path}  ${r.was ? `${r.was.lastmod} -> ` : ''}${r.lastmod}`);
    }
    const wrong = rows.filter((r) => r.want && r.lastmod !== r.want);
    if (wrong.length) { console.log(`\n${wrong.length} pages did not change but carry another lastmod than the record, first: ${wrong[0].path} ${wrong[0].lastmod}, recorded ${wrong[0].want}`); process.exit(1); }
  }
}
