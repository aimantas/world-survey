// Mode catalogue. `input` tells the session which answer surface to open.
// Names and blurbs are text, so they live in the catalog (mode.<id>.name, mode.<id>.blurb, index.<id>.*,
// hl.<id>.* in src/i18n/en.js). MODES, INDEX and HL_PRESETS below are English; buildModes(catalog) gives
// the same three in that catalog's language. No DOM in here: Node imports this file.
import { translator } from '../i18n/translate.js';

const MODE_DEFS = [
  { id: 'find', input: 'country', rounds: 10 },
  { id: 'flags', input: 'country', rounds: 10, needs: ['flag'] },
  { id: 'capitals', input: 'point', rounds: 10, needs: ['capitalLatLng', 'capital'] },
  { id: 'capitalquiz', input: 'choice-capital', rounds: 10, needs: ['capital'] },
  { id: 'name', input: 'choice-name', rounds: 10 },
  { id: 'flagmatch', input: 'choice-flag', rounds: 10, needs: ['flag'] },
  { id: 'flagquiz', input: 'flag-name', rounds: 10, needs: ['flag'] },
  { id: 'lookalikes', input: 'flag-name', rounds: 10, needs: ['flag'] },
  { id: 'flagblitz', input: 'blitz', seconds: 60, needs: ['flag'] },
  { id: 'higherlower', input: 'hl', endless: true },
  { id: 'streak', input: 'mixed', endless: true },
  { id: 'daily', input: 'mixed', rounds: 5 },
  // Scripted sessions: the rounds are handed to the game, not drawn from a pool.
  { id: 'lesson', input: 'mixed', rounds: 10 },
  { id: 'review', input: 'mixed', rounds: 10 },
];

// Home index. Rows with `chooser` open a preset sheet instead of starting straight away.
const INDEX_DEFS = [
  { id: 'find' },
  { id: 'name' },
  { id: 'capsets', chooser: 'capitals' },
  { id: 'flagsets', chooser: 'flags' },
  { id: 'hlsets', chooser: 'higherlower' },
  { id: 'streak' },
];

// Higher or lower measures. `neighbours` compares only countries that share a border.
const HL_IDS = ['mixed', 'population', 'area', 'gdp', 'lifeExpectancy', 'density', 'neighbours'];

// The three catalogues with one catalog's text; a key the catalog lacks is English.
export function buildModes(catalog) {
  const t = translator(catalog);
  return {
    MODES: Object.fromEntries(MODE_DEFS.map(({ id, ...def }) => [id, { id, name: t(`mode.${id}.name`), ...def, blurb: t(`mode.${id}.blurb`) }])),
    INDEX: INDEX_DEFS.map(({ id, chooser }) => (chooser ? { id, name: t(`index.${id}.name`), blurb: t(`index.${id}.blurb`), chooser } : { id })),
    HL_PRESETS: Object.fromEntries(HL_IDS.map((id) => [id, { name: t(`hl.${id}.name`), blurb: t(`hl.${id}.blurb`) }])),
  };
}

export const { MODES, INDEX, HL_PRESETS } = buildModes();

export const FLAG_PRESETS = ['flagquiz', 'lookalikes', 'flagblitz', 'flags', 'flagmatch'];
export const CAPITAL_PRESETS = ['capitalquiz', 'capitals'];

// Fixed-round modes whose rounds can be replayed from a link: the same countries, the same options.
export const CHALLENGE_MODES = ['find', 'name', 'capitals', 'capitalquiz', 'flags', 'flagmatch', 'flagquiz'];

export const recordKey = (mode, region, difficulty, preset) => {
  if (mode === 'daily') return 'daily';
  if (mode === 'higherlower') return `higherlower:${preset || 'mixed'}`;
  if (mode === 'streak') return 'streak';
  if (mode === 'flagblitz') return `flagblitz:${region}`;
  if (mode === 'lookalikes') return 'lookalikes';
  return `${mode}:${region}:${difficulty}`;
};
