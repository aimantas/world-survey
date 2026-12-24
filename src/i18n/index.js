// The game's language. It is read from the address (/de/play/find/ is German, /play/find/ is English),
// never from the browser, and it does not change while the page is open: the picker loads the other
// address. This module loads the one catalog it needs plus English, and data/names.json for place names.
// Browser only: shared modules (routes, course, modes) take a catalog as an argument instead.
import { LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, localePath, splitLocale, letterOf as fileLetter } from './locales.js';
import { translator, en } from './translate.js';
import { getUnits, toUnit } from '../game/geo.js';
import { englishSubregion } from '../subregions.js';

export { LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, localePath, splitLocale };

export const locale = splitLocale(location.pathname).locale;
// The address without its language: what the router matches.
export const barePath = (pathname = location.pathname) => splitLocale(pathname).path;
// An internal link in the active language. Every href the game renders goes through this.
export const href = (path) => localePath(locale, path);

// English prints as it always has (en-GB: 1,234 and "Sun 22 Nov"); the others follow CLDR's base locale,
// which is Germany, Spain, Brazil, France and Lithuania.
const TAGS = { en: 'en-GB', de: 'de', es: 'es', pt: 'pt', fr: 'fr', lt: 'lt' };
export const intlLocale = TAGS[locale] || TAGS.en;

// ---------- Catalog and names ----------

let active = en;
let names = null;
if (locale !== DEFAULT_LOCALE) {
  // A catalog or a names file that fails to load leaves the game in English rather than broken.
  const [catalog, table] = await Promise.all([
    import(`./${locale}.js`).then((m) => m.default).catch(() => null),
    fetch('/data/names.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  if (catalog && typeof catalog === 'object') active = catalog;
  names = table?.locales?.[locale] || null;
}
document.documentElement.lang = locale;

// The active catalog, for the shared modules that take one: buildRoutes(catalog), buildCourse(…, catalog).
export const catalog = active;

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const escValue = (v) => (typeof v === 'string' ? escapeHtml(v) : Array.isArray(v) ? v.map(escValue) : v);
const escVars = (vars) => (vars ? Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, escValue(v)])) : vars);

const translate = translator(active);
// t: plain text, for textContent, document.title, attributes set through the DOM, share text.
export const t = (key, vars) => translate(key, vars);
// tHtml: for markup. The entry's own tags are kept; every value put into it is escaped.
export const tHtml = (key, vars) => translate(key, escVars(vars));
// tEsc: the whole result escaped, for an attribute inside a template (aria-label="…", alt="…").
export const tEsc = (key, vars) => escapeHtml(translate(key, vars));

// ---------- Numbers, distances, dates, lists ----------

const cache = new Map();
const numberFormat = (id, options) => {
  if (!cache.has(id)) cache.set(id, new Intl.NumberFormat(intlLocale, options));
  return cache.get(id);
};

// 12345.6 -> "12,346"
export const int = (n) => numberFormat('int', { maximumFractionDigits: 0 }).format(Math.round(n));
// A small figure as it comes, with up to two decimals: the streak multiplier ×1.5.
export const number = (n) => numberFormat('num', { maximumFractionDigits: 2 }).format(n);
// A fixed number of decimals, ungrouped: clocks, ratios, years of life. The value is rounded the way
// toFixed rounds (on the number itself) and only then printed, so 0.95 s stays "0.9" as it always was.
const fixed = (n, digits) => Number(n.toFixed(digits));
export const decimal = (n, digits = 1) =>
  numberFormat(`dec${digits}`, { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false }).format(fixed(n, digits));
// 85 -> "85%" (the argument is already a whole number of per cent)
export const percent = (n) => numberFormat('pct', { style: 'percent', maximumFractionDigits: 0 }).format(Math.round(n) / 100);

// Big figures in words above a million: "1.41 billion", "83.2 million", "12,345".
export function compact(v) {
  if (v == null) return '—';
  const abs = Math.abs(v);
  if (abs < 1e6) return int(v);
  const step = abs >= 1e12 ? 1e12 : abs >= 1e9 ? 1e9 : 1e6;
  const digits = abs / step >= 10 ? 1 : 2;
  return numberFormat(`compact${digits}`, { notation: 'compact', compactDisplay: 'long', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(fixed(v / step, digits) * step);
}

const UNIT = { km: 'kilometer', mi: 'mile' };
const unitFormat = (unit, digits) =>
  numberFormat(`${unit}${digits}`, { style: 'unit', unit: UNIT[unit] || UNIT.km, unitDisplay: 'short', minimumFractionDigits: digits, maximumFractionDigits: digits });

// A distance measured in kilometres, printed in the player's unit: "< 1 km", "4.2 km", "1,240 mi".
export function distance(km) {
  const unit = getUnits();
  const v = toUnit(km);
  if (v < 1) return t('units.under', { unit });
  return v < 10 ? unitFormat(unit, 1).format(fixed(v, 1)) : unitFormat(unit, 0).format(Math.round(v));
}
// A length already in the player's unit, for the scale bar: "1,000 km".
export const lengthLabel = (value) => unitFormat(getUnits(), 0).format(value);

// '2026-11-22' (a UTC day) -> "Sun 22 Nov"; "So., 22. Nov."; "dim. 22 nov."
// Lithuanian has no short month in a date: CLDR prints the same options as numbers ("11-22, sk"). There the
// label is the short weekday and then the day as Lithuanian writes it, both from Intl: "sk, lapkričio 22 d."
const DAY_OPTIONS = { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' };
export function dayLabel(isoDay) {
  const date = new Date(`${isoDay}T12:00:00Z`);
  if (intlLocale !== 'lt') return new Intl.DateTimeFormat(intlLocale, DAY_OPTIONS).format(date);
  const weekday = new Intl.DateTimeFormat(intlLocale, { weekday: 'short', timeZone: 'UTC' }).format(date);
  return `${weekday}, ${new Intl.DateTimeFormat(intlLocale, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(date)}`;
}
// '2026-11-22' (a day on the player's calendar) -> "S", the letter in the week strip.
export function weekdayLetter(localDay) {
  const [y, m, d] = localDay.split('-').map(Number);
  return new Intl.DateTimeFormat(intlLocale, { weekday: 'narrow' }).format(new Date(y, m - 1, d, 12));
}

// "France, Belgium, Netherlands" and "France, Belgium and the Netherlands", as the language writes them.
// CLDR's Lithuanian unit list joins its items with spaces alone ("anglų airių"); Lithuanian uses the
// conjunction list for both ("anglų ir airių"), the shape German, Portuguese and French already print.
const andList = new Intl.ListFormat(intlLocale, { style: 'long', type: 'conjunction' });
const plainList = intlLocale === 'lt' ? andList : new Intl.ListFormat(intlLocale, { style: 'short', type: 'unit' });
export const list = (items) => plainList.format(items.map(String));
export const listAnd = (items) => andList.format(items.map(String));
// The order of names in this language, and the letter each is filed under.
const nameOrder = new Intl.Collator(intlLocale);
export const byName = (a, b) => nameOrder.compare(a, b);
export const letterOf = (name) => fileLetter(name, locale);

// ---------- Place names ----------
// English names are the fields of data/countries.json. Other languages read data/names.json and fall
// back to the English field when the file or one entry is missing. Slugs always come from the English name.

const entry = (c) => (c && names?.countries?.[c.iso3]) || null;
export const countryName = (c) => (c ? entry(c)?.name || c.name : '');
export const capitalName = (c) => (c?.capital ? entry(c)?.capital || c.capital : c?.capital);
// The official name is a phrase, not a label: where this language has none, nothing is better than English.
export const officialName = (c) => (names ? entry(c)?.official : c?.official) || '';
export const regionName = (region) => (region === 'World' ? t('region.World') : names?.regions?.[region] || region);
export const subregionName = (subregion) => names?.subregions?.[subregion] || englishSubregion(subregion);
export const languageName = (language) => names?.languages?.[language] || language;
// Every spelling a player may type or search for: the name in this language, then the English one.
export const nameForms = (c) => [...new Set([countryName(c), c?.name].filter(Boolean))];
export const capitalForms = (c) => [...new Set([capitalName(c), c?.capital].filter(Boolean))];
