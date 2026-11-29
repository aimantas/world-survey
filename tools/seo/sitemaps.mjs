// The sitemaps of a built folder, written by tools/seo/build.mjs and read by everything that needs the list of
// indexable URLs (the verifiers, depth.mjs, indexnow.mjs).
//
//   /sitemap.xml          a sitemap index: one <sitemap> per language
//   /sitemap-<code>.xml   the pages of one language, each <url> with its hreflang alternates as xhtml:link
//                         elements and, where it has one, an image. The English file also lists the one file
//                         of the whole site, /entitymap.html.
//
// robots.txt names the index only. A sitemap file may hold 50,000 URLs and 50 MB (sitemaps.org); the index
// exists because the languages, about 1,140 pages each, are together past the 5,000 URLs this site kept one file to.
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

export const SITEMAP_INDEX = '/sitemap.xml';
export const sitemapPath = (locale) => `/sitemap-${locale}.xml`;
export const MAX_URLS = 50000;
export const MAX_BYTES = 50 * 1024 * 1024;
export const URLSET_OPEN = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
export const INDEX_OPEN = '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
const unxml = (s) => s?.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const exists = async (p) => { try { await stat(p); return true; } catch { return false; } };

export const indexXml = (files) => `${XML}${INDEX_OPEN}\n${files.map((f) => `  <sitemap><loc>${f.loc}</loc><lastmod>${f.lastmod}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`;
export const urlsetXml = (entries) => `${XML}${URLSET_OPEN}\n${entries.join('\n')}\n</urlset>\n`;

// The <url> entries of one sitemap file.
export function parseUrls(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: unxml(m[1].match(/<loc>([^<]+)<\/loc>/)?.[1]),
    lastmod: m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? null,
    priority: m[1].match(/<priority>([^<]+)<\/priority>/)?.[1] ?? null,
    changefreq: m[1].match(/<changefreq>([^<]+)<\/changefreq>/)?.[1] ?? null,
    images: [...m[1].matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((x) => unxml(x[1])),
    alternates: [...m[1].matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map((x) => `${x[1]} ${unxml(x[2])}`).join('|'),
  }));
}

// Reads the index and every file it lists from a built folder. `site` is the origin the files name.
// Returns { index: { xml, entries: [{ loc, lastmod }] }, files: [{ loc, path, xml, bytes, urls }], urls, problems }:
// `urls` is every <url> of every file with the file it came from; `problems` what is wrong with the structure
// (a caller that verifies fails on them; one that only reads may stop on the first).
export async function readSitemaps(out, site) {
  const problems = [];
  const indexFile = path.join(out, SITEMAP_INDEX.slice(1));
  if (!(await exists(indexFile))) return { index: null, files: [], urls: [], problems: ['no sitemap.xml'] };
  const xml = await readFile(indexFile, 'utf8');
  if (!xml.startsWith(`${XML}${INDEX_OPEN}\n`)) problems.push('sitemap.xml is not a sitemap index (<sitemapindex> of sitemaps.org 0.9)');
  if (/<urlset\b/.test(xml)) problems.push('sitemap.xml holds a <urlset>: it is the index, the URLs are in the files it lists');
  const entries = [...xml.matchAll(/<sitemap>([\s\S]*?)<\/sitemap>/g)].map((m) => ({ loc: unxml(m[1].match(/<loc>([^<]+)<\/loc>/)?.[1]), lastmod: m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? null }));
  if (!entries.length) problems.push('sitemap.xml lists no sitemap file');
  if (new Set(entries.map((e) => e.loc)).size !== entries.length) problems.push('sitemap.xml lists a file twice');
  const files = [];
  for (const e of entries) {
    if (!e.loc?.startsWith(`${site}/`)) { problems.push(`sitemap.xml lists ${e.loc}, which is not on ${site}`); continue; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.lastmod ?? '')) problems.push(`sitemap.xml: ${e.loc} has lastmod ${e.lastmod}`);
    const p = e.loc.slice(site.length), file = path.join(out, p.slice(1));
    if (!(await exists(file))) { problems.push(`sitemap.xml lists ${p}, which is not in the folder`); continue; }
    const text = await readFile(file, 'utf8'), bytes = Buffer.byteLength(text);
    if (!text.startsWith(`${XML}${URLSET_OPEN}\n`)) problems.push(`${p}: not a <urlset> with the sitemap, image and xhtml namespaces`);
    const urls = parseUrls(text).map((u) => ({ ...u, file: p }));
    if (!urls.length) problems.push(`${p}: lists no URL`);
    if (urls.length > MAX_URLS) problems.push(`${p}: ${urls.length} URLs, over the ${MAX_URLS} a sitemap file may hold`);
    if (bytes > MAX_BYTES) problems.push(`${p}: ${(bytes / 1048576).toFixed(1)} MB, over the 50 MB a sitemap file may be`);
    files.push({ loc: e.loc, path: p, xml: text, bytes, urls });
  }
  return { index: { xml, entries }, files, urls: files.flatMap((f) => f.urls), problems };
}
