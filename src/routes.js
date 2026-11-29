// Every public URL of the game. The router reads this at runtime; tools/seo/build.mjs reads it at build time
// to pre-render one HTML file per route (title, description, canonical, structured data, crawlable intro).
// Country atlas pages (/atlas/<slug>/) are generated per country; each is indexable with its own canonical.
//
// Paths are the same in every language; the language is a prefix (src/i18n/locales.js) that the router and
// the builders add. The text of a route comes from a catalog: ROUTES is English, buildRoutes(catalog) is
// the same list in that catalog's language. No DOM in here: Node imports this file.
import { translator } from './i18n/translate.js';

export const SITE = 'https://geography.aimantas.com';

export const HL_SLUGS = {
  mixed: 'mixed',
  population: 'population',
  area: 'area',
  economy: 'gdp',
  'life-expectancy': 'lifeExpectancy',
  density: 'density',
  neighbours: 'neighbours',
};

// Region pages: /play/find/europe/ is its own page with its own title, not a query on /play/find/.
export const REGION_SLUGS = { europe: 'Europe', asia: 'Asia', africa: 'Africa', americas: 'Americas', oceania: 'Oceania' };
export const REGION_COUNT = { Europe: 45, Asia: 47, Africa: 54, Americas: 35, Oceania: 14 };
export const regionSlug = (region) => Object.entries(REGION_SLUGS).find(([, v]) => v === region)?.[0] || null;

// Quizzes with a page per region. Their text is in the catalog under route.region.<mode>.*
const REGION_QUIZZES = ['find', 'capitals', 'name', 'flagquiz'];

// The fixed routes, in the order the builders list them. `id` names the catalog entries (route.<id>.title,
// .description, .h1, .intro) and is not part of the route; 'hl', 'region' and 'learnRegion' mark where the
// generated families sit.
const PLAN = [
  { id: 'home', path: '/', view: 'home' },
  { id: 'daily', path: '/daily/', view: 'daily' },
  { id: 'find', path: '/play/find/', view: 'play', mode: 'find' },
  { id: 'capitals', path: '/play/capitals/', view: 'play', mode: 'capitals' },
  { id: 'capitalsHub', path: '/capitals/', view: 'chooser', which: 'capitals' },
  { id: 'capitalquiz', path: '/play/capitalquiz/', view: 'play', mode: 'capitalquiz' },
  { id: 'name', path: '/play/name/', view: 'play', mode: 'name' },
  { id: 'streak', path: '/play/streak/', view: 'play', mode: 'streak' },
  { id: 'flagsHub', path: '/flags/', view: 'chooser', which: 'flags' },
  { id: 'flagquiz', path: '/play/flagquiz/', view: 'play', mode: 'flagquiz' },
  { id: 'lookalikes', path: '/play/lookalikes/', view: 'play', mode: 'lookalikes' },
  { id: 'flagblitz', path: '/play/flagblitz/', view: 'blitz', mode: 'flagblitz' },
  { id: 'flags', path: '/play/flags/', view: 'play', mode: 'flags' },
  { id: 'flagmatch', path: '/play/flagmatch/', view: 'play', mode: 'flagmatch' },
  { id: 'hlHub', path: '/higher-or-lower/', view: 'chooser', which: 'higherlower' },
  'hl',
  'region',
  { id: 'learn', path: '/learn/', view: 'learn' },
  'learnRegion',
  // The only two pages kept out of search (with /medals/ below): each shows one player's own progress, kept
  // in the browser, so there is nothing on it to index.
  { id: 'review', path: '/review/', view: 'review', noindex: true },
  { id: 'atlas', path: '/atlas/', view: 'atlas' },
  { id: 'medals', path: '/medals/', view: 'medals', noindex: true },
  { id: 'about', path: '/about/', view: 'about' },
];

const FIELDS = ['title', 'description', 'h1', 'intro'];

// Every route with the text of one catalog; a key the catalog lacks is English. Same paths, same order
// and same shape whatever the language.
export function buildRoutes(catalog) {
  const t = translator(catalog);
  const text = (prefix, vars) => Object.fromEntries(FIELDS.map((f) => [f, t(`${prefix}.${f}`, vars)]));
  return PLAN.flatMap((item) => {
    if (item === 'hl') {
      return Object.keys(HL_SLUGS).map((slug) => ({
        path: `/higher-or-lower/${slug}/`, view: 'play', mode: 'higherlower', preset: HL_SLUGS[slug],
        ...text('route.hl', { name: t(`route.hl.${slug}.name`), blurb: t(`route.hl.${slug}.blurb`) }),
      }));
    }
    if (item === 'region') {
      return REGION_QUIZZES.flatMap((mode) =>
        Object.entries(REGION_SLUGS).map(([slug, region]) => ({
          path: `/play/${mode}/${slug}/`, view: 'play', mode, region,
          ...text(`route.region.${mode}`, { region, count: REGION_COUNT[region] }),
        })));
    }
    if (item === 'learnRegion') {
      return Object.entries(REGION_SLUGS).map(([slug, region]) => ({
        path: `/learn/${slug}/`, view: 'learn', region,
        ...text('route.learnRegion', { region, count: REGION_COUNT[region] }),
      }));
    }
    const { id, ...route } = item;
    return [{ ...route, ...text(`route.${id}`) }];
  });
}

export const ROUTES = buildRoutes();

export const ROUTE_BY_PATH = new Map(ROUTES.map((r) => [r.path, r]));

// Turn a pathname into a route plus params. Unknown paths fall back to home.
export function resolve(pathname) {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
  if (ROUTE_BY_PATH.has(path)) return { ...ROUTE_BY_PATH.get(path) };
  const atlas = path.match(/^\/atlas\/([a-z0-9-]+)\/$/);
  if (atlas) return { ...ROUTE_BY_PATH.get('/atlas/'), path, slug: atlas[1] };
  // /learn/<lesson>/ is one lesson of the course; the lesson list lives in src/game/course.js.
  const lesson = path.match(/^\/learn\/([a-z0-9-]+)\/$/);
  if (lesson) return { ...ROUTE_BY_PATH.get('/learn/'), view: 'lesson', path, slug: lesson[1] };
  // Any play mode takes a region in its path; only the four with their own page above are indexed.
  const play = path.match(/^(\/play\/[a-z]+\/)([a-z]+)\/$/);
  if (play && ROUTE_BY_PATH.has(play[1]) && REGION_SLUGS[play[2]]) return { ...ROUTE_BY_PATH.get(play[1]), path, region: REGION_SLUGS[play[2]], canonical: play[1] };
  return { ...ROUTE_BY_PATH.get('/'), path: '/', unknown: true };
}

// Old hash links (#/play/find?region=Europe, #/atlas/LTU) map to their path equivalents.
export function fromHash(hash, isoToSlug) {
  const [p, q] = hash.replace(/^#/, '').split('?');
  const parts = p.split('/').filter(Boolean);
  const query = q ? `?${q}` : '';
  if (!parts.length) return null;
  if (parts[0] === 'play' && parts[1] === 'higherlower') {
    const stat = new URLSearchParams(q || '').get('stat');
    const slug = Object.entries(HL_SLUGS).find(([, v]) => v === stat)?.[0] || 'mixed';
    return `/higher-or-lower/${slug}/`;
  }
  if (parts[0] === 'play' && parts[1]) {
    const region = new URLSearchParams(q || '').get('region');
    return `/play/${parts[1]}/${region && regionSlug(region) ? `${regionSlug(region)}/` : ''}`;
  }
  if (parts[0] === 'higherlower') return '/higher-or-lower/';
  if (parts[0] === 'atlas' && parts[1]) return `/atlas/${isoToSlug(parts[1]) || ''}${isoToSlug(parts[1]) ? '/' : ''}`;
  if (['daily', 'flags', 'atlas', 'medals', 'about'].includes(parts[0])) return `/${parts[0]}/`;
  return null;
}

export const playPath = (mode, region) =>
  mode === 'higherlower' ? '/higher-or-lower/' : `/play/${mode}/${region && regionSlug(region) ? `${regionSlug(region)}/` : ''}`;
export const hlPath = (preset) => `/higher-or-lower/${Object.entries(HL_SLUGS).find(([, v]) => v === preset)?.[0] || 'mixed'}/`;
