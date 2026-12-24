// The languages World Survey is published in. No imports: the game, the page builders and the checks all
// read this one list. The contract is tools/i18n/README.md.

export const LOCALES = ['en', 'de', 'es', 'pt', 'fr', 'lt'];
export const DEFAULT_LOCALE = 'en';

// Endonyms: each language is named in its own language.
export const LOCALE_NAMES = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  lt: 'Lietuvių',
};

// An unprefixed path in a language: '/countries/cuba/' -> '/de/countries/cuba/'. English keeps its path.
// The query and the hash ride along untouched. Anything that is not a root path (a full URL, '#top') is
// returned as given.
export function localePath(locale, path = '/') {
  const p = String(path);
  if (locale === DEFAULT_LOCALE || !LOCALES.includes(locale) || !p.startsWith('/') || p.startsWith('//')) return p;
  return `/${locale}${p}`;
}

// A pathname split into its language and the unprefixed path: '/de/play/find/' -> { locale: 'de',
// path: '/play/find/' }, '/de' -> { locale: 'de', path: '/' }, '/play/find/' -> { locale: 'en', … }.
export function splitLocale(pathname = '/') {
  const p = String(pathname);
  const m = p.match(/^\/([a-z]{2})(\/.*)?$/);
  if (m && m[1] !== DEFAULT_LOCALE && LOCALES.includes(m[1])) return { locale: m[1], path: m[2] || '/' };
  return { locale: DEFAULT_LOCALE, path: p || '/' };
}

// The letter a name is filed under in an A to Z list, as its language files it: "Égypte" under E in French,
// "Čekija" under Č, a letter of its own, in Lithuanian.
const letterCollators = new Map();
export function letterOf(name, locale = DEFAULT_LOCALE) {
  if (!letterCollators.has(locale)) letterCollators.set(locale, new Intl.Collator(locale, { sensitivity: 'base' }));
  const letter = [...name][0].toLocaleUpperCase(locale), plain = letter.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return letterCollators.get(locale).compare(letter, plain) === 0 ? plain : letter;
}
