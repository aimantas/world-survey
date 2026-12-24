// Click depth of a built World Survey: shortest link paths over the HTML in <dist>, for each language.
//
//   node tools/seo/depth.mjs <dist>             every language of src/i18n/locales.js
//   node tools/seo/depth.mjs <dist> --locale=de only these
//
// A language is walked on its own: from its home page (/de/) over the links between its sitemap pages. The
// language picker links to the same page in the other languages; those links leave the walk and are not counted.
// 1. From the front door: a breadth-first walk from / over every <a href> in the built pages, reported as the
//    share of sitemap pages within one, two and three clicks and the deepest page.
// 2. Within a kind: for countries, lists and the three hub families, the longest shortest path from any page of
//    the kind to any other page of the same kind (the target is two links at most).
// It reads files only; a link counts when its target is a sitemap page of the same language. Exit 1 if a sitemap
// page cannot be reached from the home page of its language or a pair of the same kind is more than two links apart.
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { LOCALES, DEFAULT_LOCALE, localePath, splitLocale } from '../../src/i18n/locales.js';
import { readSitemaps } from './sitemaps.mjs';

const argv = process.argv.slice(2);
const OUT = path.resolve(process.cwd(), argv.find((a) => !a.startsWith('--')) ?? 'dist');
const only = argv.find((a) => a.startsWith('--locale='))?.slice(9).split(',').filter(Boolean) ?? null;
const SITE = 'https://geography.aimantas.com';
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };

// The sitemap is an index of one file per language (tools/seo/sitemaps.mjs).
const maps = await readSitemaps(OUT, SITE);
if (maps.problems.length) { console.log(`sitemap: ${maps.problems.join('; ')}`); process.exit(1); }
// Pages only: a file of the whole site (/entitymap.html) is in the sitemap too, and belongs to no language's walk.
const allPages = maps.urls.map((u) => u.loc.slice(SITE.length)).filter((p) => p.endsWith('/'));
const REGIONS = new Set(['/countries/europe/', '/countries/asia/', '/countries/africa/', '/countries/americas/', '/countries/oceania/']);
// Kinds are told by the address without its language.
const kinds = {
  countries: (p) => /^\/countries\/[^/]+\/$/.test(p) && !REGIONS.has(p),
  subregions: (p) => /^\/countries\/[^/]+\/[^/]+\/$/.test(p),
  lists: (p) => /^\/lists\/[^/]+\/$/.test(p),
  languages: (p) => /^\/languages\/[^/]+\/$/.test(p),
  currencies: (p) => /^\/currencies\/[^/]+\/$/.test(p),
  organisations: (p) => /^\/organisations\/[^/]+\/$/.test(p),
  // The atlas view of a country: each links the atlas, and the atlas links them all.
  atlas: (p) => /^\/atlas\/[^/]+\/$/.test(p),
};
let bad = 0;
const summary = [];

for (const locale of LOCALES.filter((l) => !only || only.includes(l))) {
  // The pages of this language, by their address as written in its links (/de/countries/cuba/).
  const pages = allPages.filter((p) => splitLocale(p).locale === locale);
  if (!pages.length) { console.log(`[${locale}] no pages in the sitemap`); bad++; continue; }
  const bare = pages.map((p) => splitLocale(p).path);
  const index = new Map(pages.map((p, i) => [p, i]));
  const out = [];
  for (const p of pages) {
    const file = path.join(OUT, p, 'index.html');
    if (!(await exists(file))) throw new Error(`${p} is in the sitemap but has no file`);
    const html = await readFile(file, 'utf8');
    const links = new Set();
    for (const m of html.matchAll(/<a\b[^>]*\shref="(\/[^"#?]*)/g)) {
      const t = index.get(m[1].endsWith('/') ? m[1] : `${m[1]}/`);
      if (t != null && m[1] !== p) links.add(t);
    }
    out.push([...links]);
  }

  function bfs(start) {
    const dist = new Int16Array(pages.length).fill(-1);
    dist[start] = 0;
    const queue = [start];
    for (let i = 0; i < queue.length; i++) {
      const at = queue[i];
      for (const next of out[at]) if (dist[next] < 0) { dist[next] = dist[at] + 1; queue.push(next); }
    }
    return dist;
  }

  // ---------- 1. From the front door ----------
  const homePath = localePath(locale, '/');
  const home = bfs(index.get(homePath));
  const unreached = pages.filter((_, i) => home[i] < 0);
  const within = (n) => pages.filter((_, i) => home[i] >= 0 && home[i] <= n).length;
  const maxDepth = Math.max(...home);
  const pct = (n) => `${((n / pages.length) * 100).toFixed(1)}%`;
  console.log(`[${locale}] pages in the sitemap: ${pages.length}; links between them: ${out.reduce((n, l) => n + l.length, 0)}`);
  console.log(`[${locale}] from ${homePath}: within 1 click ${within(1)} (${pct(within(1))}), within 2 clicks ${within(2)} (${pct(within(2))}), within 3 clicks ${within(3)} (${pct(within(3))}); deepest ${maxDepth} clicks (${pages.filter((_, i) => home[i] === maxDepth).length} pages, e.g. ${pages[[...home].indexOf(maxDepth)]})`);
  const byDepth = {};
  home.forEach((d) => { byDepth[d] = (byDepth[d] ?? 0) + 1; });
  console.log(`[${locale}] pages by depth from ${homePath}: ${Object.entries(byDepth).map(([d, n]) => `${d}: ${n}`).join(', ')}`);

  // ---------- 2. Within a kind ----------
  bad += unreached.length;
  const worstOf = {};
  for (const [kind, is] of Object.entries(kinds)) {
    const members = bare.map((p, i) => (is(p) ? i : -1)).filter((i) => i >= 0);
    if (!members.length) { console.log(`[${locale}] ${kind}: none built`); continue; }
    let worst = 0, example = null, direct = 0, pairs = 0;
    for (const a of members) {
      const d = bfs(a);
      for (const b of members) {
        if (a === b) continue;
        pairs++;
        if (d[b] === 1) direct++;
        if (d[b] < 0 || d[b] > worst) { worst = d[b] < 0 ? Infinity : d[b]; example = `${pages[a]} to ${pages[b]}`; }
      }
    }
    worstOf[kind] = worst;
    console.log(`[${locale}] ${kind}: ${members.length} pages; any one to any other in at most ${worst} ${worst === 1 ? 'link' : 'links'}${example ? ` (longest: ${example})` : ''}; ${pairs ? ((direct / pairs) * 100).toFixed(1) : '100.0'}% of pairs are one link apart`);
    if (worst > 2) bad++;
  }
  if (unreached.length) console.log(`[${locale}] NOT REACHABLE from ${homePath}: ${unreached.length} pages, e.g. ${unreached.slice(0, 5).join(', ')}`);
  summary.push(`${locale} ${pages.length} pages, deepest ${maxDepth}, within one ${within(1)}`);
}
console.log(`\nper language: ${summary.join('; ')}`);
if (bad) { console.log('\ndepth check FAILED'); process.exit(1); }
console.log('\ndepth check ok');
