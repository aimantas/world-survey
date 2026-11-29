// Builds the app's place names in every language other than English, one file per language:
//   Resources/names-de.json, names-es.json, names-pt.json, names-fr.json, names-lt.json
//
// A language is built only when the site has it: an entry in data/names.json and a catalog
// src/i18n/<code>.js. Otherwise it is skipped with a note and its file is left as it is; the app prints
// English place names for a language whose file is missing (AppLanguage.namesMayBeMissing). Lithuanian
// is in the app before it is on the site, so it is skipped until the site's names carry it.
//
// Each file holds only what the app prints: country name, capital and official name; the region,
// subregion and language names; the field-course lesson names; and, for sentences that name a country,
// the forms of the name that the site's grammar modules (src/i18n/grammar/<code>.js) give it. Lithuanian
// gets forms only for a name its module has a row for (hasForms); for any other name the app writes the
// sentence so the name stays in the nominative. English needs no file: it is the country table itself
// (countries.json, course.json).
//
// The facts on the survey card (population, area, life expectancy, GDP and their years, languages,
// borders, island) are fields of countries.json already, so nothing about them is written here.
//
// Separate from build-data.mjs on purpose: that script also writes the flags and the app icon.
//
// Run: node ios/tools/build-names.mjs
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const resources = path.resolve(here, '../WorldSurvey/Resources');

const table = JSON.parse(await readFile(path.join(root, 'data/countries.json'), 'utf8'));
const names = JSON.parse(await readFile(path.join(root, 'data/names.json'), 'utf8'));
const { buildCourse } = await import(path.join(root, 'src/game/course.js'));
const english = buildCourse(table.countries);

// The bold part of a name inside a sentence ("die <b>Schweiz</b>") is marked with U+0001 … U+0002; the
// app prints it bold on the answer card and drops the marks elsewhere.
const OPEN = '\u0001';
const CLOSE = '\u0002';
const mark = (s) => `${OPEN}${s}${CLOSE}`;
// For the modules that take no wrap function: mark the name where it appears unchanged.
const marked = (text, name) => (name && text.includes(name) ? text.replace(name, mark(name)) : text);

const grammar = {
  de: async () => {
    const g = await import(path.join(root, 'src/i18n/grammar/de.js'));
    return (iso3, name) => ({
      nom: g.nomCountry(iso3, name, mark),
      acc: g.accCountry(iso3, name, mark),
      of: g.ofCountry(iso3, name, mark),
      in: g.inCountry(iso3, name, mark),
      pl: g.isPlural(iso3, name),
    });
  },
  es: async () => {
    const g = await import(path.join(root, 'src/i18n/grammar/es.js'));
    return (iso3, name) => ({
      nom: marked(g.nomCountry(iso3, name), name),
      of: marked(g.ofCountry(iso3, name), name),
      in: marked(g.inCountry(iso3, name), name),
      pl: g.isPlural(iso3, name),
    });
  },
  pt: async () => {
    const g = await import(path.join(root, 'src/i18n/grammar/pt.js'));
    return (iso3, name, capital) => ({
      nom: marked(g.nomCountry(iso3, name), name),
      of: marked(g.ofCountry(iso3, name), name),
      in: marked(g.inCountry(iso3, name), name),
      pl: g.isPlural(iso3),
      ...(capital ? { cnom: marked(g.nomCapital(capital), capital), cof: marked(g.ofCapital(capital), capital) } : {}),
    });
  },
  fr: async () => {
    const g = await import(path.join(root, 'src/i18n/grammar/fr.js'));
    return (iso3, name) => ({
      nom: g.nomCountry(iso3, name, mark),
      of: g.ofCountry(iso3, name, mark),
      in: g.inCountry(iso3, name, mark),
      than: g.thanCountry(iso3, name, mark),
      pl: g.isPluralCountry(iso3, name),
    });
  },
  // Lithuanian declines the whole name ("Jungtinių Amerikos Valstijų"), so the marks go around all of it.
  // nom, acc (Pasirinkai Tanzaniją), of = genitive (Kenijos sostinė), in = locative (Lietuvoje).
  lt: async () => {
    const g = await import(path.join(root, 'src/i18n/grammar/lt.js'));
    return (iso3, name) => (g.hasForms(iso3, name) ? {
      nom: g.nomCountry(iso3, name, mark),
      acc: g.accCountry(iso3, name, mark),
      of: g.genCountry(iso3, name, mark),
      in: g.locCountry(iso3, name, mark),
      pl: g.isPlural(iso3, name),
    } : null);
  },
};

const subregions = new Set(table.countries.map((c) => c.subregion).filter(Boolean));
const languages = new Set(table.countries.flatMap((c) => (c.languages || []).slice(0, 3)));
const regions = ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania'];

// The app's languages other than English, in AppLanguage order (WorldSurvey/Model/PlaceNames.swift).
const LANGUAGES = ['de', 'es', 'pt', 'fr', 'lt'];

for (const code of LANGUAGES) {
  const L = names.locales[code];
  const catalogFile = path.join(root, `src/i18n/${code}.js`);
  if (!L || !existsSync(catalogFile)) {
    const lacks = [!L && `no "${code}" in data/names.json`, !existsSync(catalogFile) && `no src/i18n/${code}.js`].filter(Boolean).join(', ');
    console.log(`names-${code}.json: skipped, the site does not have it yet (${lacks}); the app prints English names`);
    continue;
  }
  const forms = grammar[code] ? await grammar[code]() : null;
  if (!forms) console.log(`names-${code}.json: no grammar adapter for ${code}, so no name forms`);
  const catalog = (await import(catalogFile)).default;
  const course = buildCourse(table.countries, catalog);
  const lessons = Object.fromEntries(course.lessons.map((l) => [l.slug, l.name]));
  if (course.lessons.length !== english.lessons.length || english.lessons.some((l) => !lessons[l.slug])) {
    throw new Error(`${code}: the course does not match the English one`);
  }

  const countries = {};
  const missing = [];
  const formless = [];
  for (const c of table.countries) {
    const entry = L.countries[c.iso3];
    if (!entry?.name) missing.push(c.iso3);
    const name = entry?.name || c.name;
    const capital = c.capital ? entry?.capital || c.capital : null;
    const f = forms ? forms(c.iso3, name, capital) : null;
    if (forms && !f) formless.push(c.iso3);
    countries[c.iso3] = {
      name,
      ...(capital ? { capital } : {}),
      ...(entry?.official ? { official: entry.official } : {}),
      ...(f ? { forms: f } : {}),
    };
  }
  if (missing.length) throw new Error(`${code}: no name for ${missing.join(', ')}`);
  if (formless.length) console.log(`names-${code}.json: no grammar row for ${formless.length} names (${formless.join(', ')}); the app keeps them in the nominative`);

  const pick = (source, keys) => Object.fromEntries([...keys].sort().map((k) => [k, source?.[k] || k]));
  const out = {
    locale: code,
    generated: names.generated,
    countries,
    regions: { World: catalog['region.World'] || 'World', ...pick(L.regions, regions) },
    subregions: pick(L.subregions, subregions),
    languages: pick(L.languages, languages),
    lessons,
  };
  const file = path.join(resources, `names-${code}.json`);
  const json = JSON.stringify(out);
  await writeFile(file, json);
  console.log(`${path.basename(file)}: ${Object.keys(countries).length} countries, ${Object.keys(out.languages).length} languages, ${course.lessons.length} lessons, ${(json.length / 1024).toFixed(0)} KB`);
}
