// The 24 subregions between a region and its countries: Americas, then Caribbean, then Cuba. Each has a page
// (/countries/americas/caribbean/) and a view in the atlas (/atlas/#caribbean).
//
// `key` is the name data/countries.json gives the subregion; data/names.json holds the other languages under
// the same key. `name` is the English one a reader knows: "Southeast Asia", where the data says "South-Eastern
// Asia". The address is made from that name and is the same in every language. It sits under the region because
// Micronesia is also a country, at /countries/micronesia/.
//
// The order is the one the pages print: across each region, north to south or west to east. No DOM in here:
// the builders import this file too.
import { regionSlug } from './routes.js';

const TABLE = {
  Europe: [
    ['Northern Europe'],
    ['Western Europe'],
    ['Central Europe'],
    ['Eastern Europe'],
    ['Southeast Europe'],
    ['Southern Europe'],
  ],
  Asia: [
    ['Western Asia'],
    ['Central Asia'],
    ['Southern Asia', 'South Asia'],
    ['Eastern Asia', 'East Asia'],
    ['South-Eastern Asia', 'Southeast Asia'],
  ],
  Africa: [
    ['Northern Africa', 'North Africa'],
    ['Western Africa', 'West Africa'],
    ['Middle Africa', 'Central Africa'],
    ['Eastern Africa', 'East Africa'],
    ['Southern Africa'],
  ],
  Americas: [
    ['North America'],
    ['Central America'],
    ['Caribbean'],
    ['South America'],
  ],
  Oceania: [
    ['Australia and New Zealand', 'Australasia'],
    ['Melanesia'],
    ['Micronesia'],
    ['Polynesia'],
  ],
};

export const SUBREGIONS = Object.entries(TABLE).flatMap(([region, rows]) => rows.map(([key, name = key]) => {
  const slug = name.toLowerCase().replace(/[^a-z]+/g, '-');
  return { key, name, region, slug, path: `/countries/${regionSlug(region)}/${slug}/` };
}));

const byKey = new Map(SUBREGIONS.map((s) => [s.key, s]));
const bySlug = new Map(SUBREGIONS.map((s) => [s.slug, s]));

export const subregion = (key) => byKey.get(key) ?? null;
export const subregionBySlug = (slug) => bySlug.get(slug) ?? null;
export const subregionsOf = (region) => SUBREGIONS.filter((s) => s.region === region);
export const subregionPath = (key) => byKey.get(key)?.path ?? null;
export const englishSubregion = (key) => byKey.get(key)?.name ?? key;
