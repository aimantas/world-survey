// Checks a published EntityMap over HTTP: fetches entitymap.json and its shards, applies the same rules as
// tools/entitymap/verify.mjs, and reads every passage back from the live page it names. Run it after a deploy.
//
//   node tools/entitymap/check-live.mjs                       the live site, https://geography.aimantas.com
//   node tools/entitymap/check-live.mjs http://127.0.0.1:4477 a local preview of dist/ (python3 serve.py 4477 --dist)
//
// The files always name the live site; with another base URL every address is asked from that server instead.
// It also checks how the files are served: the two addresses the standard fixes (/entitymap.json and
// /entitymap.html) must answer 200 themselves, without a redirect; the JSON as JSON, open to other origins
// (the validator at entitymap.org fetches it from a browser); the page without noindex; robots.txt, the
// sitemap and the head of a few pages naming it. Read-only: nothing is submitted anywhere. Exit 1 on a problem.
import { SITE, ENTITY_MAP_JSON, ENTITY_MAP_HTML, SHARD_DIR, HEAD_LINK, ROBOTS_LINE, allEntities, validateMap } from './lib.mjs';

const base = (process.argv.slice(2).find((a) => !a.startsWith('--')) ?? SITE).replace(/\/$/, '');
const USER_AGENT = 'world-survey-entitymap-check/1.0 (checks the site\'s own published EntityMap)';
const problems = [], notes = [];
const fail = (m) => problems.push(m);
const note = (m) => notes.push(m);
const at = (url) => (url.startsWith(SITE) ? base + url.slice(SITE.length) : url);

async function get(url, { redirect = 'follow' } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(at(url), { headers: { 'User-Agent': USER_AGENT }, redirect });
      return { status: res.status, headers: res.headers, text: res.status === 200 ? await res.text() : null, location: res.headers.get('location') };
    } catch (err) {
      if (attempt === 2) return { status: 0, headers: new Headers(), text: null, error: err.message };
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
}
// The two fixed addresses must be the file itself, not a redirect to another address.
async function fixed(p, what) {
  const r = await get(SITE + p, { redirect: 'manual' });
  if (r.status !== 200) fail(`${p}: answers ${r.status || r.error}${r.location ? ` and points to ${r.location}` : ''}; ${what} must be served at this exact address`);
  return r;
}
const servedAsJson = (p, r) => {
  const type = r.headers.get('content-type') ?? '';
  if (!/^application\/json\b/.test(type)) fail(`${p}: Content-Type is "${type}", not application/json`);
  // A local preview does not apply dist/_headers, so there the missing header is only noted.
  if (r.headers.get('access-control-allow-origin') !== '*') (base === SITE ? fail : note)(`${p}: no "Access-Control-Allow-Origin: *" (it has "${r.headers.get('access-control-allow-origin') ?? ''}"), so a validator in a browser cannot read it`);
};
const parse = (p, r) => { if (r.text == null) return null; try { return JSON.parse(r.text); } catch (err) { fail(`${p}: not JSON (${err.message})`); return null; } };

// ---------- The JSON files ----------
const rootRes = await fixed(ENTITY_MAP_JSON, 'the manifest');
if (rootRes.status === 200) servedAsJson(ENTITY_MAP_JSON, rootRes);
const root = parse(ENTITY_MAP_JSON, rootRes);
if (!root) { console.log(`FAILED: ${problems.join('; ') || `${base}${ENTITY_MAP_JSON} cannot be read`}`); process.exit(1); }
const shards = [];
for (const entry of root.shards ?? []) {
  if (!String(entry.url ?? '').startsWith(`${SITE}${SHARD_DIR}/`)) { fail(`the manifest lists the shard ${entry.url}, which is not under ${SITE}${SHARD_DIR}/`); continue; }
  const p = entry.url.slice(SITE.length), r = await get(entry.url);
  if (r.status !== 200) { fail(`${p}: answers ${r.status || r.error}`); continue; }
  servedAsJson(p, r);
  const doc = parse(p, r);
  if (doc) shards.push({ path: p, doc });
}

// ---------- Every passage against the live page, a few pages at a time ----------
const urls = [...new Set(allEntities({ root, shards }).flatMap((x) => (x.entity.hasChunks ?? []).map((c) => c.sourceUrl)).filter((u) => String(u).startsWith(`${SITE}/`)))];
const fetched = new Map();
const queue = [...urls];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let url = queue.shift(); url; url = queue.shift()) {
    const r = await get(url);
    if (r.status !== 200) fail(`${url.slice(SITE.length)}: the source page answers ${r.status || r.error}`);
    fetched.set(url, r.text);
  }
}));
const { problems: mapProblems, stats } = await validateMap({ root, shards }, { pageOf: (url) => fetched.get(url) ?? null });
problems.push(...mapProblems);

// ---------- How it is published ----------
const page = await fixed(ENTITY_MAP_HTML, 'the companion page');
if (page.text != null) {
  if (/<meta[^>]+name="robots"[^>]*noindex/i.test(page.text) || /noindex/i.test(page.headers.get('x-robots-tag') ?? '')) fail(`${ENTITY_MAP_HTML}: carries noindex`);
  if (!page.text.includes(`<link rel="alternate" type="application/json" href="${ENTITY_MAP_JSON}">`)) fail(`${ENTITY_MAP_HTML}: no <link rel="alternate" type="application/json">`);
  const quotes = [...page.text.matchAll(/<blockquote\b([^>]*)>/g)];
  if (quotes.length !== stats.chunks) fail(`${ENTITY_MAP_HTML}: ${quotes.length} blockquotes, the JSON has ${stats.chunks} passages`);
  if (quotes.some((q) => !q[1].includes(`data-publisher="${root.publisher?.name}"`))) fail(`${ENTITY_MAP_HTML}: a blockquote without data-publisher="${root.publisher?.name}"`);
  if ((page.text.split(`- published by ${root.publisher?.name}</cite>`).length - 1) !== stats.chunks) fail(`${ENTITY_MAP_HTML}: not every passage ends with "- published by ${root.publisher?.name}"`);
}
const robots = await get(`${SITE}/robots.txt`);
if (!robots.text?.split('\n').includes(ROBOTS_LINE)) fail(`robots.txt: no line "${ROBOTS_LINE}"`);
// /sitemap.xml is an index of one file per language; the page is listed in one of them (the English one).
const sitemap = await get(`${SITE}/sitemap.xml`);
const sitemapFiles = [...(sitemap.text ?? '').matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
let listed = sitemap.text?.includes(`<loc>${SITE}${ENTITY_MAP_HTML}</loc>`) ?? false;
for (const f of sitemapFiles) { if (listed) break; listed = (await get(f)).text?.includes(`<loc>${SITE}${ENTITY_MAP_HTML}</loc>`) ?? false; }
if (!listed) fail(`sitemap: ${ENTITY_MAP_HTML} is not listed in /sitemap.xml or in a file it names`);
// The head link on a page of each kind and of two languages (the build's verifier checks every file).
for (const p of ['/', '/countries/', '/countries/cuba/', '/lists/', '/play/find/', '/learn/', '/de/', '/fr/countries/cuba/', '/lt/', '/lt/countries/cuba/']) {
  const r = await get(SITE + p);
  if (r.text == null) fail(`${p}: answers ${r.status || r.error}`);
  else if (!r.text.includes(HEAD_LINK)) fail(`${p}: no ${HEAD_LINK} in its head`);
}
const age = (Date.now() - Date.parse(root.generated)) / 86400000;
if (age > 30) notes.push(`generated ${root.generated} is ${Math.floor(age)} days old: the standard reads more than 30 days as possibly stale, so rebuild and deploy`);
if (base !== SITE) notes.push(`checked on ${base}; the files name ${SITE}`);

console.log(`entitymap at ${base}: ${stats.entities} entities in ${1 + shards.length} files, ${stats.chunks} passages read back from ${fetched.size} pages, ${stats.relations} relations; publisher "${root.publisher?.name}", ${root.verificationStatus}, generated ${root.generated}`);
for (const n of notes) console.log(`note: ${n}`);
if (problems.length) {
  console.log(`\nFAILED: ${problems.length} problems`);
  for (const p of problems.slice(0, 40)) console.log(`  ${p}`);
  if (problems.length > 40) console.log(`  … ${problems.length - 40} more`);
  process.exit(1);
}
console.log('\nentitymap live check ok');
