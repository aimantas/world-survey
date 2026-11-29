// Number, list and date formatting for one language, from Intl. No text of its own: words and units belong to
// the page catalogs (tools/i18n/<code>.mjs), which import this to print the figures inside their sentences.
// The page builders get the same set for the page's language from load.mjs, for bare figures in table cells.
//
//   import { formatters } from './format.mjs';
//   const F = formatters('de');
//   F.int(83577140)            "83.577.140"
//   F.fixed(81.24, 1)          "81,2"
//   F.compact(83577140, 1)     "83,6 Millionen"      (digits are fixed: 1 gives one decimal)
//   F.percent(12.34, 1)        "12,3 %"              (the argument is already in per cent)
//   F.list(['A', 'B', 'C'])    "A, B und C"
//   F.plainList(['A', 'B'])    "A, B"                (Lithuanian: "A ir B", see below)
//   F.date('2026-11-03')       "3. November 2026"
//   F.compare(a, b)            alphabetical order as the language sorts it
//   F.upper('Österreich')      "ÖSTERREICH"
//   F.capital('español')       "Español": the first letter raised, for a name that stands alone as a heading
//   F.colon                    ": " between a label and what it names; French puts a no-break space before it
//   F.unit(1000, 'kilometer')  "1.000 km", as the game prints a length (Intl unit format, short)
import { LOCALES, DEFAULT_LOCALE } from '../../src/i18n/locales.js';

// English prints as it always has (en-GB: 1,234 and "3 November 2026"); the others follow CLDR's base locale,
// which is Germany, Spain, Brazil, France and Lithuania. The same table as src/i18n/index.js.
export const INTL_TAG = { en: 'en-GB', de: 'de', es: 'es', pt: 'pt', fr: 'fr', lt: 'lt' };
// Open Graph wants a territory: the usage each catalog is written in (tools/i18n/README.md).
export const OG_LOCALE = { en: 'en_GB', de: 'de_DE', es: 'es_ES', pt: 'pt_BR', fr: 'fr_FR', lt: 'lt_LT' };

const made = new Map();

export function formatters(locale = DEFAULT_LOCALE) {
  const code = LOCALES.includes(locale) ? locale : DEFAULT_LOCALE;
  if (made.has(code)) return made.get(code);
  const tag = INTL_TAG[code];
  const cache = new Map();
  const nf = (key, options) => {
    if (!cache.has(key)) cache.set(key, new Intl.NumberFormat(tag, options));
    return cache.get(key);
  };
  const and = new Intl.ListFormat(tag, { style: 'long', type: 'conjunction' });
  // The list without a sentence around it. CLDR's Lithuanian unit list joins its items with spaces alone
  // ("anglų airių"), which no Lithuanian text does: there the list is the conjunction one, commas and "ir"
  // before the last ("anglų ir airių"), the shape German, Portuguese and French already print.
  const plain = code === 'lt' ? and : new Intl.ListFormat(tag, { style: 'short', type: 'unit' });
  const day = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const collator = new Intl.Collator(tag);
  const F = {
    locale: code,
    tag,
    // 12345.6 -> "12,346"
    int: (n) => nf('int', { maximumFractionDigits: 0 }).format(Math.round(n)),
    // A fixed number of decimals: fixed(81.24, 1) -> "81.2"
    fixed: (n, digits = 1) => nf(`fixed${digits}`, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n),
    // A figure as it comes, with up to `max` decimals and no padding.
    number: (n, max = 2) => nf(`num${max}`, { maximumFractionDigits: max }).format(n),
    // Big figures in words: compact(1412000000, 2) -> "1.41 billion"
    compact: (n, digits = 1) => nf(`compact${digits}`, { notation: 'compact', compactDisplay: 'long', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n),
    // percent(12.34, 1) -> "12.3%"; the value is already a percentage, so nothing is divided and re-rounded.
    percent: (n, digits = 1) => nf(`pct${digits}`, { style: 'unit', unit: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n),
    // "France, Belgium and the Netherlands"
    list: (items) => and.format(items.map(String)),
    // "France, Belgium, Netherlands"; "Prancūzija, Belgija ir Nyderlandai" in Lithuanian
    plainList: (items) => plain.format(items.map(String)),
    // '2026-11-03' -> "3 November 2026". Anything that is not a date comes back as given.
    date: (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '') ? day.format(new Date(`${iso}T12:00:00Z`)) : iso),
    compare: (a, b) => collator.compare(a, b),
    upper: (s) => String(s).toLocaleUpperCase(tag),
    lower: (s) => String(s).toLocaleLowerCase(tag),
    // A name that stands alone as a heading, a breadcrumb or a label starts with a capital: "español" ->
    // "Español". Only a lower-case first letter is touched, so German nouns and "iPhone"-like names in the
    // middle of a text are left alone; inside a sentence the catalogs keep the name as the language writes it.
    capital: (s) => String(s ?? '').replace(/^\p{Ll}/u, (ch) => ch.toLocaleUpperCase(tag)),
    // Label, colon, value ("Lesson 3: France and Spain"). French sets a no-break space before the colon.
    colon: code === 'fr' ? '\u00a0: ' : ': ',
    // A whole number with its unit, short form: unit(1000, 'kilometer') -> "1,000 km".
    unit: (n, unit) => nf(`unit:${unit}`, { style: 'unit', unit, unitDisplay: 'short', maximumFractionDigits: 0 }).format(n),
  };
  made.set(code, F);
  return F;
}
