// Speculation Rules for every pre-rendered page: the encyclopedia pages and the route shells (tools/seo)
// emit this same block, so a hover behaves the same wherever the link sits.
//
//   prerender (moderate)  links to other static pages: /countries/, /lists/, /compare/, /languages/, /currencies/,
//                         /organisations/, /sitemap/. Plain HTML,
//                         so rendering one ahead of the click is cheap and makes the navigation instant.
//   prefetch (moderate)   links into the game: / and every top-level section in src/routes.js (/play/, /atlas/,
//                         /learn/ ...). Only the HTML is fetched; prerendering a WebGL globe on hover would
//                         cost far more than it saves.
//
// Every language has its own block: the same sections under that language's prefix (/de/countries/*).\n//\n// It is a JSON data block, not script: browsers without the API ignore it, and the site's CSP
// (script-src 'self' 'unsafe-inline') allows it inline.
import { ROUTES } from '../../src/routes.js';
import { DEFAULT_LOCALE } from '../../src/i18n/locales.js';
import { speculationRules } from '../i18n/pages.mjs';

export const STATIC_SECTIONS = ['countries', 'lists', 'compare', 'languages', 'currencies', 'organisations', 'sitemap'];
export const GAME_SECTIONS = [...new Set(ROUTES.map((r) => r.path.split('/')[1]).filter(Boolean))].sort();
for (const s of GAME_SECTIONS) if (STATIC_SECTIONS.includes(s)) throw new Error(`route section /${s}/ collides with a static section`);

// The rules of one language: a German page speculates on /de/countries/*, never on the English pages.
export const speculationRulesFor = (locale) => speculationRules(STATIC_SECTIONS, GAME_SECTIONS, locale);
export const speculationTagFor = (locale) => `<script type="speculationrules">${JSON.stringify(speculationRulesFor(locale))}</script>`;

export const SPECULATION_RULES = speculationRulesFor(DEFAULT_LOCALE);
export const speculationTag = speculationTagFor(DEFAULT_LOCALE);
