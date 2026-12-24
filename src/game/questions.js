import { pick, pickWeighted, shuffle } from './rng.js';
import { isSurveyed } from './progress.js';

export const REGIONS = ['World', 'Europe', 'Asia', 'Africa', 'Americas', 'Oceania'];
// Their labels are in the catalog: difficulty.easy, difficulty.normal, difficulty.hard.
export const DIFFICULTIES = {
  easy: { startTier: 1, options: true, timer: false },
  normal: { startTier: 2, options: true, timer: false },
  hard: { startTier: 3, options: false, timer: true },
};

// Difficulty controls the order of discoveries, never which countries can be surveyed.
export function pool(countries, { region = 'World', need = [] } = {}) {
  return countries.filter((c) => c.sovereign && (region === 'World' || c.region === region)
    && need.every((field) => c[field] != null && c[field] !== false));
}

// Higher or Lower compares statistics without surveying either country.
export function comparisonPool(list, difficulty) {
  for (let tier = DIFFICULTIES[difficulty]?.startTier ?? 3; tier < 3; tier++) {
    const band = list.filter((c) => (c.tier ?? 3) <= tier);
    if (band.length >= 12) return band;
  }
  return list;
}

const masteryWeight = [3, 2, 1.2, 0.6];

// Only regular survey games have a suggested route. A completed save can still
// take the next step even when this particular game added no new countries.
export function completion(countries, state, region, difficulty, mode) {
  const regions = REGIONS.slice(1);
  if (!REGIONS.includes(region) || !countries.length) return null;
  const missing = new Set(countries.filter((c) => !isSurveyed(state, c.iso3)).map((c) => c.region));
  if (!missing.size) {
    const level = difficulty === 'easy' ? 'normal' : 'hard';
    const challenge = mode === 'streak' ? 'name' : 'streak';
    return { region: 'World', total: countries.length, next: {
      region: 'World', difficulty: level, mode: difficulty === 'hard' ? challenge : mode,
    } };
  }
  if (region === 'World' || missing.has(region)) return null;
  const members = countries.filter((c) => c.region === region);
  const start = regions.indexOf(region) + 1;
  const next = [...regions.slice(start), ...regions.slice(0, start)].find((r) => missing.has(r));
  if (!members.length || !next) return null;
  return { region, total: members.length, next: { region: next, difficulty, mode } };
}

export function nextCountry(list, state, used, { startTier = 3, rand = Math.random } = {}) {
  const fresh = list.filter((c) => !used.has(c.iso3));
  const candidates = fresh.length ? fresh : list;
  const pending = candidates.filter((c) => !isSurveyed(state, c.iso3));
  const last = (c) => state.seen[c.iso3]?.last ?? 0;
  if (pending.length) {
    const unseen = pending.filter((c) => !state.seen[c.iso3]);
    // Revisit a previous game's oldest miss every fourth question. Even a player
    // who misses every time keeps discovering new countries and advancing tiers.
    if (!unseen.length || (used.size % 4 === 3 && unseen.length < pending.length)) {
      return pending.filter((c) => state.seen[c.iso3]).sort((a, b) => last(a) - last(b))[0];
    }
    const tier = Math.max(startTier, Math.min(...unseen.map((c) => c.tier ?? 3)));
    return pick(unseen.filter((c) => (c.tier ?? 3) <= tier), rand);
  }
  // Fill the remaining slots from the least recently played third of the map.
  // Rotate between games while giving weaker answers more practice.
  const review = candidates.slice().sort((a, b) => last(a) - last(b)).slice(0, Math.ceil(candidates.length / 3));
  return pickWeighted(review, review.map((c) => masteryWeight[state.mastery[c.iso3] ?? 0]), rand);
}

// Three wrong options, preferring neighbours in the same subregion so the choice teaches.
export function distractors(answer, all, n = 3, rand = Math.random, key = 'name') {
  const others = all.filter((c) => c.sovereign && c.iso3 !== answer.iso3 && c[key] && c[key] !== answer[key]);
  const sameSub = shuffle(others.filter((c) => c.subregion === answer.subregion), rand);
  const sameRegion = shuffle(others.filter((c) => c.region === answer.region && c.subregion !== answer.subregion), rand);
  const rest = shuffle(others.filter((c) => c.region !== answer.region), rand);
  const out = [];
  for (const group of [sameSub.slice(0, 2), sameRegion, sameSub.slice(2), rest]) {
    for (const c of group) {
      if (out.length >= n) break;
      if (!out.some((o) => o[key] === c[key])) out.push(c);
    }
  }
  return out;
}

// The measures Higher or lower compares, in the order a round draws from. Their labels and the way a
// value prints are text (stat.<id>.label, stat.<id>.value in the catalog; statLabel and statText in src/ui/text.js).
export const STATS = ['population', 'area', 'gdp', 'lifeExpectancy', 'density'];

export function statValue(c, stat) {
  if (stat === 'density') return c.population != null && c.area ? c.population / c.area : null;
  return c[stat] ?? null;
}

export function statYear(c, stat) {
  if (stat === 'density') return c.populationYear ?? null;
  return c[`${stat}Year`] ?? null;
}
