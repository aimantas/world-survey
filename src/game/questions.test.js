import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pool, nextCountry, comparisonPool, completion, DIFFICULTIES, REGIONS } from './questions.js';
import { progress, surveyMap, isSurveyed, dueOf } from './progress.js';
import { mulberry32 } from './rng.js';
import { dailyRounds } from './daily.js';

const { countries } = JSON.parse(readFileSync(new URL('../../data/countries.json', import.meta.url)));
const europe = pool(countries, { region: 'Europe' });
const world = pool(countries);

test('a finished region suggests the next gap and preserves the game and level', () => {
  const state = { mastery: {}, seen: {} };
  const finish = (region) => {
    for (const c of pool(countries, { region })) state.seen[c.iso3] = { right: 1, wrong: 1 };
  };
  const report = (region) => completion(world, state, region, 'normal', 'flagquiz');
  assert.equal(report('Europe'), null);
  finish('Europe');
  assert.deepEqual(report('Europe'), {
    region: 'Europe', total: 45, next: { region: 'Asia', difficulty: 'normal', mode: 'flagquiz' },
  });
  finish('Asia');
  finish('Oceania');
  assert.equal(report('Europe').next.region, 'Africa');
  assert.equal(report('Oceania').next.region, 'Africa');
  assert.equal(report('World'), null);
});

test('the last region completes the world and suggests a level or a new challenge', () => {
  const state = { mastery: Object.fromEntries(world.map((c) => [c.iso3, 1])), seen: {} };
  const report = (level, mode = 'find') => completion(world, state, 'Americas', level, mode);
  assert.equal(report('easy').total, world.length);
  assert.deepEqual(report('easy').next, { region: 'World', difficulty: 'normal', mode: 'find' });
  assert.equal(report('normal').next.difficulty, 'hard');
  assert.equal(report('hard').next.mode, 'streak');
  assert.equal(report('hard', 'streak').next.mode, 'name');
  assert.equal(completion(world, state, null, 'hard', 'daily'), null);
});

test('Europe Easy reaches all 45 before the first review across five games', () => {
  progress.reset();
  const rand = mulberry32(42);
  assert.equal(europe.length, 45);
  for (let game = 0; game < 5; game++) {
    const used = new Set();
    for (let i = 0; i < 10; i++) {
      const index = game * 10 + i;
      const c = nextCountry(europe, progress.get(), used, { startTier: 1, rand });
      assert(!used.has(c.iso3));
      used.add(c.iso3);
      if (index < 45) assert.equal(c.tier, index < 20 ? 1 : index < 31 ? 2 : 3);
      assert.equal(progress.answer(c.iso3, true).newlySurveyed, index < 45);
    }
  }
  assert.equal(progress.surveyedCount(europe.map((c) => c.iso3)), 45);
});

test('an old save with all easy countries missed still advances, with spaced retries', () => {
  const state = { seen: {}, mastery: {} };
  for (const c of europe.filter((c) => c.tier === 1)) state.seen[c.iso3] = { right: 0, wrong: 1, last: 1 };
  const used = new Set();
  for (let i = 1; i <= 10; i++) {
    const c = nextCountry(europe, state, used, { startTier: 1 });
    assert.equal(c.tier, i % 4 === 0 ? 1 : 2);
    used.add(c.iso3);
  }
  assert.equal(used.size, 10);
});

test('the last gap is reachable at every level, including in small regions', () => {
  for (const region of REGIONS) {
    const list = pool(countries, { region, need: ['capital', 'capitalLatLng'] });
    assert(list.every((c) => c.sovereign && c.capital && c.capitalLatLng && (region === 'World' || c.region === region)));
    const gap = list.find((c) => c.tier === 3);
    const mastery = Object.fromEntries(list.filter((c) => c !== gap).map((c) => [c.iso3, 1]));
    for (const { startTier } of Object.values(DIFFICULTIES)) {
      assert.equal(nextCountry(list, { mastery, seen: {} }, new Set(), { startTier }), gap);
    }
  }
});

test('a map with mastery but no detailed history keeps its color after a miss', () => {
  progress.reset();
  progress.get().mastery.LTU = 1;
  progress.answer('LTU', false);
  assert.equal(progress.get().mastery.LTU, 0);
  assert(isSurveyed(progress.get(), 'LTU'));
});

test('a later mistake lowers mastery without erasing color or awarding the country twice', () => {
  progress.reset();
  progress.answer('NLD', true);
  progress.answer('NLD', false);
  const state = JSON.parse(JSON.stringify(progress.get()));
  assert.equal(state.mastery.NLD, 0);
  assert(isSurveyed(state, 'NLD'));
  assert.equal(surveyMap(state).NLD, 1);
  assert.equal(dueOf(state, ['NLD'], state.seen.NLD.last + 600000).length, 1);
  assert.equal(progress.answer('NLD', true).newlySurveyed, false);
});

test('completed maps rotate into older practice, daily and comparison rules stay independent', () => {
  const state = { seen: {}, mastery: {} };
  europe.forEach(({ iso3 }, i) => { state.seen[iso3] = { right: 1, wrong: 0, last: i }; });
  const c = nextCountry(europe, state, new Set(), { rand: () => 0.99 });
  assert(state.seen[c.iso3].last < 15);
  assert.equal(comparisonPool(europe, 'easy').length, 20);
  assert.deepEqual(dailyRounds(countries, '2026-11-14').map((r) => r.iso3), ['HUN', 'JOR', 'MNG', 'CRI', 'ZWE']);
});
