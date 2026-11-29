// Survey medals. Each check reads one event plus the saved state and returns true to unlock.
// A medal's name and description are text: medal.<id>.name and medal.<id>.text in the catalog
// (src/i18n/en.js). The name and text fields here are the English ones; screens ask the catalog by id.
import { streakOf } from './progress.js';
import { translator } from '../i18n/translate.js';

const lessons = (s) => Object.keys(s.course || {}).length;
const MICRO = new Set(['VAT', 'MCO', 'SMR', 'LIE', 'AND', 'MLT', 'NRU', 'TUV']);

const CHECKS = [
  { id: 'first', check: (e) => e.type === 'answer' && e.correct },
  { id: 'streak5', check: (e) => e.type === 'answer' && e.streak >= 5 },
  { id: 'streak10', check: (e) => e.type === 'answer' && e.streak >= 10 },
  { id: 'streak25', check: (e) => e.type === 'answer' && e.streak >= 25 },
  { id: 'quick', check: (e) => e.type === 'answer' && e.correct && e.ms < 2000 },
  { id: 'perfect', check: (e) => e.type === 'finish' && e.rounds >= 10 && e.misses === 0 },
  { id: 'pin25', check: (e) => e.type === 'answer' && e.mode === 'capitals' && e.km <= 25 },
  { id: 'micro', check: (e) => e.type === 'answer' && e.correct && MICRO.has(e.iso3) },
  { id: 'island10', check: (e, s, data) => e.type === 'answer' && data.countries.filter((c) => c.island && s.mastery[c.iso3] > 0).length >= 10 },
  { id: 'hl15', check: (e) => e.type === 'answer' && e.mode === 'higherlower' && e.streak >= 15 },
  { id: 'survey50', check: (e, s) => surveyed(s) >= 50 },
  { id: 'survey100', check: (e, s) => surveyed(s) >= 100 },
  { id: 'survey195', check: (e, s, data) => data.sovereign.every((c) => s.mastery[c.iso3] > 0) },
  { id: 'region', check: (e, s, data) => ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania'].some((r) => data.sovereign.filter((c) => c.region === r).every((c) => s.mastery[c.iso3] > 0)) },
  { id: 'daily7', check: (e, s) => Object.keys(s.daily).length >= 7 },
  { id: 'days3', check: (e, s) => e.type === 'finish' && streakOf(s.days || {}).current >= 3 },
  { id: 'days7', check: (e, s) => e.type === 'finish' && streakOf(s.days || {}).current >= 7 },
  { id: 'lesson1', check: (e, s) => e.type === 'finish' && lessons(s) >= 1 },
  { id: 'lesson10', check: (e, s) => e.type === 'finish' && lessons(s) >= 10 },
  { id: 'course', check: (e, s) => e.type === 'finish' && e.courseTotal > 0 && lessons(s) >= e.courseTotal },
];

const english = translator();
export const ACHIEVEMENTS = CHECKS.map(({ id, check }) => ({ id, name: english(`medal.${id}.name`), text: english(`medal.${id}.text`), check }));

const surveyed = (s) => Object.values(s.mastery).filter((m) => m > 0).length;

export function evaluate(event, state, data, unlock) {
  const unlocked = [];
  for (const a of ACHIEVEMENTS) {
    if (state.achievements[a.id]) continue;
    try {
      if (a.check(event, state, data) && unlock(a.id)) unlocked.push(a);
    } catch {
      /* a bad check never breaks a round */
    }
  }
  return unlocked;
}
