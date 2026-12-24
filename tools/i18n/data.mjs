// The country table as one language prints it, and the small objects the sentence functions of a page catalog
// receive. Shared by every page builder, so a country is named the same way wherever it appears.
//
//   localizeCountries(countries, L)   a copy of each record of data/countries.json: `name` and `capital` in the
//                                     page's language, the English ones kept as `en` and `enCapital`; `slug`
//                                     and `url` from the English name; `regionName` and `subregionName`
//   countryRef(c)                     what a sentence gets for a country: { iso3, en, name, html, a, capital,
//                                     capitalHtml } (see the head of tools/i18n/en.mjs)
//   placeOf(c, L), regionPlace(r, L)  what a sentence gets for where a country is, or for a region
//   subregionPlace(key, L)            the same for a subregion: the grammar modules know its key as they know
//                                     a region's, so every entry written for a region serves it
//   tiers(fn, data)                   every version a catalog function offers for a title or description,
//                                     longest first (the function returns '' when it has no shorter one)
//   fit(max, candidates)              the first that fits, or the last
import { slug, esc } from '../encyclopedia/lib.mjs';

export function localizeCountries(countries, L) {
  return countries.map((c) => {
    const s = slug(c.name);
    return {
      ...c,
      en: c.name,
      enCapital: c.capital ?? null,
      name: L.countryName(c),
      capital: c.capital ? L.capitalName(c) : c.capital,
      regionName: c.region ? L.regionName(c.region) : c.region,
      subregionName: c.subregion ? L.subregionName(c.subregion) : c.subregion,
      slug: s,
      url: `/countries/${s}/`,
    };
  });
}

// `c` is a localized record (or anything with iso3, en, name). A country without a page is not linked.
export function countryRef(c) {
  const html = esc(c.name);
  return {
    iso3: c.iso3 ?? null,
    en: c.en ?? c.name,
    name: c.name,
    html,
    a: c.sovereign && c.url ? `<a href="${c.url}">${html}</a>` : html,
    capital: c.capital ?? null,
    capitalHtml: c.capital ? esc(c.capital) : null,
  };
}

// An area the data names but the country table may not hold (the land nearest an antipode).
export const areaRef = (name, known = null) => (known ? countryRef(known) : countryRef({ iso3: null, en: name, name, sovereign: false }));

export const regionPlace = (region, L) => ({ region, regionName: L.regionName(region), subregion: null, subregionName: null, useRegion: true });
export const subregionPlace = (key, L) => ({ region: key, regionName: L.subregionName(key), subregion: null, subregionName: null, useRegion: true });

// Where a country is. `useRegion`: the subregion is missing or repeats the country's own name ("Micronesia" in
// Micronesia, "Australia" in "Australia and New Zealand"), so a sentence names the region instead.
export function placeOf(c, L) {
  const sr = c.subregion || null, en = c.en ?? c.name;
  return {
    region: c.region,
    regionName: L.regionName(c.region),
    subregion: sr,
    subregionName: sr ? L.subregionName(sr) : null,
    useRegion: !sr || sr.includes(en) || en.includes(sr),
  };
}

export function tiers(fn, data) {
  const out = [];
  for (let tier = 0; tier < 12; tier++) {
    const text = fn({ ...data, tier });
    if (!text) break;
    out.push(text);
  }
  if (!out.length) throw new Error('a catalog function returned no text for tier 0');
  return out;
}
export const fit = (max, candidates) => candidates.find((t) => t.length <= max) ?? candidates.at(-1);
