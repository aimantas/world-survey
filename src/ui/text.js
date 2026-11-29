// The game's catalogues in the page's language, and the few labels more than one screen prints.
// The shared modules stay language-free (Node imports them); this is where the active catalog meets them.
import { buildModes, HL_PRESETS as HL_IDS } from '../game/modes.js';
import { DIFFICULTIES } from '../game/questions.js';
import { catalog, t, compact, decimal, int, regionName } from '../i18n/index.js';

export const { MODES, INDEX, HL_PRESETS } = buildModes(catalog);

export const difficultyLabel = (difficulty) => t(`difficulty.${difficulty}`);

// A Higher or lower measure: its label, and one value printed with its unit.
export const statLabel = (stat) => t(`stat.${stat}.label`);
export function statText(stat, v) {
  if (stat === 'population') return compact(v);
  if (stat === 'lifeExpectancy') return t('stat.lifeExpectancy.value', { value: decimal(v, 1) });
  if (stat === 'density') return t('stat.density.value', { value: v < 10 ? decimal(v, 1) : int(v) });
  return t(`stat.${stat}.value`, { value: compact(v) });
}

// "Find it · Europe · Easy": a saved record named from its key (see recordKey in src/game/modes.js).
export function recordLabel(key) {
  const [mode, second, third] = key.split(':');
  const parts = [MODES[mode]?.name || mode];
  if (mode === 'higherlower') parts.push(HL_IDS[second] ? t(`medals.record.${second}`) : second);
  else if (second) parts.push(regionName(second));
  if (third) parts.push(DIFFICULTIES[third] ? difficultyLabel(third) : third[0].toUpperCase() + third.slice(1));
  return parts.filter(Boolean).join(' · ');
}
