// What every pre-rendered page needs to exist in every language of the site: where its file goes, its links in its own
// language, the hreflang set, the language picker and the Speculation Rules. The page builders write a page
// with unprefixed addresses ('/countries/cuba/') and hand it to finishPage(), which is the one place a language
// prefix is added. English is the unprefixed language, so an English page passes through with nothing
// rewritten: only the hreflang links and the picker are added to it.
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, localePath, splitLocale } from '../../src/i18n/locales.js';

export const SITE = 'https://geography.aimantas.com';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The address of a file of assets/ with its content hash ("/assets/encyclopedia.css?v=1a2b3c4d"), so a page
// from a new build never takes the file of an old one from a cache. One address for every language.
const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets');
const hashed = new Map();
export function versionedAsset(file) {
  if (!hashed.has(file)) hashed.set(file, `/assets/${file}?v=${createHash('sha256').update(readFileSync(path.join(ASSETS, file))).digest('hex').slice(0, 8)}`);
  return hashed.get(file);
}
// The stylesheet every static page loads.
export const stylesheetHref = () => versionedAsset('encyclopedia.css');

// <dist> for English, <dist>/de for German.
export const outDir = (out, locale) => (locale === DEFAULT_LOCALE ? out : path.join(out, locale));

// A page address, as opposed to a file: it ends with a slash and is not under a folder of assets. Every page
// of the site has such an address in each language; files (/assets/…, /sitemap.xml, /styles.css) have one.
const ASSET_ROOTS = /^\/(?:assets|data|src|vendor)\//;
export function isPagePath(ref) {
  const p = String(ref).split('#')[0].split('?')[0];
  return p.startsWith('/') && !p.startsWith('//') && p.endsWith('/') && !ASSET_ROOTS.test(p);
}
// '/countries/cuba/#map' in German: '/de/countries/cuba/#map'. Files and already prefixed paths stay.
export function pagePath(locale, ref) {
  if (locale === DEFAULT_LOCALE || !isPagePath(ref) || splitLocale(ref.split('#')[0].split('?')[0]).locale !== DEFAULT_LOCALE) return ref;
  return localePath(locale, ref);
}

// Every link to a page, relative (href="/…/") or absolute (https://geography.aimantas.com/…/ in the head and
// in JSON-LD), in the page's language. Images, stylesheets, scripts and data keep their one address.
export function localizeLinks(html, locale) {
  if (locale === DEFAULT_LOCALE) return html;
  return html
    .replace(/(\shref=")(\/[^"]*)(")/g, (_, a, ref, z) => `${a}${pagePath(locale, ref)}${z}`)
    .replace(/https:\/\/geography\.aimantas\.com(\/[^"'\s<>)]*)/g, (_, ref) => `${SITE}${pagePath(locale, ref)}`);
}

// The same page in every language, English also as the default. Identical on every version.
export const alternateUrls = (pagePathEn) => [...LOCALES.map((l) => [l, SITE + localePath(l, pagePathEn)]), ['x-default', SITE + pagePathEn]];
export const hreflangTags = (pagePathEn) => alternateUrls(pagePathEn).map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}">`).join('\n');

// The picker of the static pages: the game's own (index.html, styles.css `.lang`) without its script. A
// <details> opens from the keyboard and by touch; its links are real links to this page in each language.
export function languagePicker(pagePathEn, locale, label) {
  const links = LOCALES.map((l) => `<li><a href="${localePath(l, pagePathEn)}" hreflang="${l}" lang="${l}"${l === locale ? ' aria-current="true"' : ''}>${LOCALE_NAMES[l]}</a></li>`).join('');
  return `<nav class="lang" aria-label="${esc(label)}"><details class="lang__menu"><summary class="lang__button"><span class="sr-only">${esc(label)}</span> <span class="lang__code">${locale.toUpperCase()}</span><svg class="lang__caret" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg></summary><ul class="lang__list">${links}</ul></details></nav>`;
}
// Where a masthead wants the picker; finishPage() puts it there once the page's own links are settled.
export const PICKER_SLOT = '<!--language-picker-->';

// A built page, ready to write. `url` is its unprefixed address; `indexable: false` (a noindex page) leaves
// the hreflang set out. `label` is the picker's name in the page's language.
export function finishPage(html, { url, locale, label, indexable = true }) {
  let out = localizeLinks(html, locale);
  if (indexable) {
    let done = false;
    out = out.replace(/(<link rel="canonical" href="[^"]*">\n)/, (m) => { done = true; return `${m}${hreflangTags(url)}\n`; });
    if (!done) throw new Error(`${url}: no canonical link to put the hreflang set after`);
  }
  return out.split(PICKER_SLOT).join(languagePicker(url, locale, label));
}

// ---------- A page written by hand (the iPhone app's help and privacy pages) ----------
// Such a page is complete in its own language and has its own small stylesheet in a <style> element; it loads
// none of the site's. finishOwnPage() adds what the languages need and touches nothing else: the hreflang set
// after the canonical, the picker (the same markup as everywhere) as the first thing in <body>, and one more
// <style> element with the picker's rules in the page's own colours and the Latin Extended-A files of its two
// fonts (the letters ą č ę ė į š ų ū ž, asked for only by a page that prints one). Run again on a page it has
// already finished, it gives the same bytes.
const OWN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
const OWN_STYLE = `<style data-added="languages">
@font-face{font-family:Archivo;src:url(/assets/fonts/archivo-latin-ext-wdth-normal.woff2) format('woff2');font-weight:100 900;font-stretch:62% 125%;font-display:swap;unicode-range:${OWN_EXT}}
@font-face{font-family:'Source Serif 4';font-style:italic;src:url(/assets/fonts/source-serif-4-latin-ext-wght-italic.woff2) format('woff2');font-weight:200 900;font-display:swap;unicode-range:${OWN_EXT}}
.lang{max-width:680px;margin:0 auto 14px;display:flex;justify-content:flex-end}
.lang__menu{position:relative}
.lang__button{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 9px 0 11px;background:var(--card);border:1px solid var(--ink);color:var(--ink);font:640 13px/1.1 Archivo,sans-serif;font-stretch:68%;letter-spacing:.09em;text-transform:uppercase;list-style:none;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent}
.lang__button::-webkit-details-marker{display:none}
.lang__caret{width:10px;height:10px;flex:none;fill:none;stroke:var(--ink);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.lang__menu[open] .lang__caret{transform:rotate(180deg)}
.lang__button:hover,.lang__menu[open] .lang__button{border-color:var(--magenta)}
.lang__list{position:absolute;top:calc(100% + 9px);right:0;z-index:5;margin:0;padding:0;list-style:none;min-width:164px;background:var(--card);border:1.5px solid var(--ink);outline:1px solid var(--ink);outline-offset:2px}
.lang__list li+li{border-top:1px solid var(--hair)}
.lang__list a{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 16px 0 12px;color:var(--ink);font:560 14.5px/1.2 Archivo,sans-serif;text-decoration:none;white-space:nowrap}
.lang__list a::before{content:'';width:9px;height:8px;flex:none;clip-path:polygon(50% 0,100% 100%,0 100%);background:var(--hair)}
.lang__list a:hover{background:rgba(195,23,123,.09)}
.lang__list a[aria-current='true']{font-weight:700}
.lang__list a[aria-current='true']::before{background:var(--magenta)}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
</style>
`;
const OWN_STYLE_RE = /<style data-added="languages">[\s\S]*?<\/style>\n/g;
// The page as its author wrote it: what finishOwnPage() added, taken out again.
export const unfinishOwnPage = (html) => html
  .replace(/<meta name="robots" content="index, follow[^"]*">\n/g, '') // added to every indexable page by build.py
  .replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n/g, '')
  .replace(OWN_STYLE_RE, '')
  .replace(/<nav class="lang"[^>]*>[\s\S]*?<\/nav>\n/g, '');
export function finishOwnPage(html, { url, locale, label }) {
  let out = unfinishOwnPage(html);
  const problems = [];
  if (!out.includes(`<html lang="${locale}">`)) problems.push(`no <html lang="${locale}">`);
  const want = `<link rel="canonical" href="${SITE}${localePath(locale, url)}">\n`;
  if (out.split(want).length !== 2) problems.push(`no canonical link to ${SITE}${localePath(locale, url)} on a line of its own`);
  if (out.split('</style>\n</head>').length !== 2) problems.push('its <style> element does not end the <head>');
  if (out.split('<body>\n').length !== 2) problems.push('no <body> on a line of its own');
  if (problems.length) throw new Error(`${localePath(locale, url)}: ${problems.join('; ')}`);
  out = out.replace(want, `${want}${hreflangTags(url)}\n`);
  out = out.replace('</style>\n</head>', `</style>\n${OWN_STYLE}</head>`);
  return out.replace('<body>\n', `<body>\n${languagePicker(url, locale, label)}\n`);
}

// Reading a page back, for the verify scripts and the baseline comparison: the three things a page gained
// with the languages, removed again. The picker is taken out whole (static pages got one; the game shell had
// one whose links now follow the page), and so are the hreflang links and og:locale.
export const stripLanguageAdditions = (html) => html
  .replace(/<meta name="robots" content="index, follow[^"]*">\n/g, '') // added to every indexable page by build.py
  .replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n/g, '')
  .replace(/<meta property="og:locale" content="[^"]*">\n/g, '')
  .replace(/<nav class="lang"[^>]*>[\s\S]*?<\/nav>/g, '');

// The hreflang set and the picker of a built page, as data.
export function readAlternates(html) {
  return [...html.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)">/g)].map((m) => [m[1], m[2]]);
}
export function readPicker(html) {
  const nav = html.match(/<nav class="lang"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? null;
  if (!nav) return null;
  return {
    label: nav.match(/^<nav class="lang" aria-label="([^"]*)"/)?.[1] ?? null,
    code: nav.match(/<span class="lang__code">([^<]*)<\/span>/)?.[1] ?? null,
    links: [...nav.matchAll(/<a href="([^"]*)" hreflang="([^"]*)" lang="([^"]*)"( aria-current="true")?>([^<]*)<\/a>/g)].map((m) => ({ href: m[1], hreflang: m[2], lang: m[3], current: Boolean(m[4]), text: m[5] })),
  };
}

// Speculation Rules in the page's language: a German page prerenders /de/countries/* and prefetches /de/play/*.
export function speculationRules(staticSections, gameSections, locale) {
  const at = (p) => localePath(locale, p);
  return {
    prerender: [{ where: { href_matches: staticSections.map((s) => at(`/${s}/*`)) }, eagerness: 'moderate' }],
    prefetch: [{ where: { href_matches: [at('/'), ...gameSections.map((s) => at(`/${s}/*`))] }, eagerness: 'moderate' }],
  };
}

// What makes a built page a page of its language, read back from the file: <html lang>, og:locale, the
// canonical (`canonical` is its unprefixed path: the page itself unless said otherwise), the hreflang set (the
// full one on an indexable page, none on a noindex one), the picker with a link to this page in each language
// and the current one marked, and no link to a page outside the language's folder. Returns the problems and
// the page as the verify scripts go on to read it: without the picker, the hreflang links and og:locale, and
// with unprefixed addresses, so one set of rules serves every language.
export function readLanguageLayer(raw, { url, locale, ogLocale, canonical = url, indexable = true }) {
  const problems = [];
  if (!raw.includes(`<html lang="${locale}">`)) problems.push(`no <html lang="${locale}">`);
  const og = raw.match(/<meta property="og:locale" content="([^"]*)"/)?.[1];
  if (ogLocale && og !== ogLocale) problems.push(`og:locale ${og}, expected ${ogLocale}`);
  const canon = raw.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (canon !== SITE + localePath(locale, canonical)) problems.push(`canonical ${canon}, expected ${SITE + localePath(locale, canonical)}`);
  const alternates = readAlternates(raw).map((a) => a.join(' '));
  const want = alternateUrls(url).map((a) => a.join(' '));
  if (indexable && alternates.join('|') !== want.join('|')) problems.push(`the hreflang set is not the ${LOCALES.length} languages and x-default for this page`);
  if (!indexable && alternates.length) problems.push('a noindex page carries hreflang links');
  const picker = readPicker(raw);
  if (!picker || picker.links.length !== LOCALES.length) problems.push(`no language picker with ${LOCALES.length} links`);
  else {
    if (!picker.label) problems.push('the language picker has no aria-label');
    if (picker.code !== locale.toUpperCase()) problems.push(`the picker shows ${picker.code}, expected ${locale.toUpperCase()}`);
    LOCALES.forEach((l, i) => {
      const a = picker.links[i];
      if (a.href !== localePath(l, url) || a.hreflang !== l || a.lang !== l || a.text !== LOCALE_NAMES[l]) problems.push(`picker link ${i + 1} is ${a.href} (${a.hreflang}), expected ${localePath(l, url)} (${l})`);
      if (a.current !== (l === locale)) problems.push(`picker link ${l} is ${a.current ? '' : 'not '}marked current`);
    });
  }
  const own = stripLanguageAdditions(raw);
  if (locale === DEFAULT_LOCALE) return { problems, html: own, alternates, picker };
  for (const m of own.matchAll(/\shref="(\/[^"]*)"/g)) if (isPagePath(m[1]) && splitLocale(m[1]).locale !== locale) problems.push(`links ${m[1]}, a page outside /${locale}/`);
  for (const m of own.matchAll(/https:\/\/geography\.aimantas\.com(\/[^"'\s<>)]*)/g)) if (isPagePath(m[1]) && splitLocale(m[1].split('#')[0]).locale !== locale) problems.push(`names ${SITE}${m[1]}, a page outside /${locale}/`);
  const html = own.split(` href="/${locale}/`).join(' href="/').split(`${SITE}/${locale}/`).join(`${SITE}/`);
  return { problems, html, alternates, picker };
}
