// The search of the static pages: a control in the masthead that opens a box and looks a name up. Without
// JavaScript the control is a link to the A to Z list of countries (/countries/#az).
//
//   const find = makeFind(L);     L from tools/i18n/load.mjs
//   find.control                  the control, for both mastheads (build.mjs here, tools/reference/chrome.mjs)
//   find.script                   the <script> of its box (assets/find.js), for both heads
//   find.file, find.json          the index, /assets/find/<code>.json: build.mjs writes one per language
//
// An entry of the index is [name, note, address, flag, forms]. The note says what the entry is; `forms` are the
// spellings it is found by, folded as assets/find.js folds what is typed, the name itself first and "|" between
// them. Countries come first, so of two equal matches the country is the one on top.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { ROOT, REGIONS, slug, esc } from './lib.mjs';
import { SUBREGIONS } from '../../src/subregions.js';
import { localePath } from '../../src/i18n/locales.js';
import { applyCorrections } from '../facts/corrections.mjs';
import { LISTS, LISTS_INDEX, COMPARE_INDEX, LANGUAGES_INDEX, CURRENCIES_INDEX, ORGANISATIONS_INDEX, ORGANISATIONS, listLabel, listPath, languageHubs, currencyHubs } from '../reference/urls.mjs';
import { localizeCountries, countryRef } from '../i18n/data.mjs';
import { versionedAsset } from '../i18n/pages.mjs';

const readJson = (p) => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));

// What people type that is neither the name nor a spelling the data records.
const ALSO = {
  USA: ['US', 'America'], GBR: ['UK', 'Britain', 'England', 'Scotland', 'Wales', 'Northern Ireland'], ARE: ['UAE', 'Emirates'], COD: ['DRC', 'Zaire'], CAF: ['CAR'],
  CIV: ['Ivory Coast'], SWZ: ['Swaziland'], CPV: ['Cabo Verde', 'Cape Verde'], TLS: ['East Timor', 'Timor-Leste'], CZE: ['Czech Republic', 'Czechia'],
  TUR: ['Turkey', 'Türkiye'], MKD: ['Macedonia'], KOR: ['Korea'], PRK: ['Korea'], VAT: ['Holy See'], BIH: ['Bosnia'],
};
const FOLD = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', đ: 'd', ð: 'd', þ: 'th', ł: 'l', ı: 'i' };
const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[ßæœøđðþłı]/g, (ch) => FOLD[ch]).replace(/[^a-z0-9]+/g, ' ').trim();
const UMLAUT = { ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue' };
const formsOf = (names) => [...new Set(names.filter(Boolean).flatMap((n) => [fold(n), ...(/[äöüÄÖÜ]/.test(n) ? [fold(n.replace(/[äöüÄÖÜ]/g, (ch) => UMLAUT[ch]))] : [])]).filter(Boolean))].join('|');

const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';

export function makeFind(L) {
  const { T, F, locale } = L;
  const cj = readJson('data/countries.json'), enc = readJson('data/encyclopedia.json');
  applyCorrections(cj, enc);
  const sov = localizeCountries(cj.countries, L).filter((c) => c.sovereign).sort((a, b) => F.compare(a.name, b.name));
  const byName = (list) => list.sort((a, b) => F.compare(a[0], b[0]));
  const at = (p) => localePath(locale, p);
  const entry = (name, note, address, flag = '', also = []) => [name, note, at(address), flag, formsOf([name, ...also])];

  const items = [
    ...sov.map((c) => entry(c.name, c.subregion ? c.subregionName : c.regionName, c.url, c.flag ? `/${c.flag}` : '', [c.en, c.iso3, ...(ALSO[c.iso3] ?? []), ...enc.countries[c.iso3].altSpellings])),
    ...REGIONS.map((r) => entry(L.regionName(r), T.findKind_region, `/countries/${slug(r)}/`, '', [r])),
    ...SUBREGIONS.map((s) => entry(L.subregionName(s.key), T.findKind_subregion, s.path, '', [s.name, s.key])),
    // A capital that shares its country's name would list the country twice.
    ...byName(sov.filter((c) => c.capital && fold(c.capital) !== fold(c.name)).map((c) => entry(c.capital, T.findCapital({ c: countryRef(c) }), c.url, c.flag ? `/${c.flag}` : '', [c.enCapital]))),
    ...LISTS.map((l) => entry(listLabel(T, l), T.findKind_list, listPath(l.slug))),
    ...[[T.navLists, LISTS_INDEX], [T.navLanguages, LANGUAGES_INDEX], [T.navCurrencies, CURRENCIES_INDEX], [T.navOrganisations, ORGANISATIONS_INDEX], [T.regionCompare, COMPARE_INDEX]].map(([name, p]) => entry(name, T.findKind_list, p)),
    ...byName(languageHubs(cj.countries).map((h) => entry(F.capital(L.languageName(h.name)), T.findKind_language, h.path, '', [h.name]))),
    ...byName(currencyHubs(cj.countries).map((h) => {
      const known = sov.flatMap((c) => enc.countries[c.iso3].currencies).find((x) => x.name === h.name);
      return entry(F.capital(known ? L.currencyName(known) : h.name), T.findKind_currency, h.path, '', [h.name, known?.code]);
    })),
    ...byName(ORGANISATIONS.map((o) => entry(T[`orgName_${o.id}`], T.findKind_organisation, o.path))),
  ];
  const json = JSON.stringify({ items });
  const hash = createHash('sha256').update(json).digest('hex').slice(0, 8);
  const file = `assets/find/${locale}.json`;
  const words = [['placeholder', T.findPlaceholder], ['none', T.findNone], ['all', T.indexAZ], ['close', T.findClose]].map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return {
    file,
    json,
    items,
    control: `<a class="find" href="/countries/#az" data-find="/${file}?v=${hash}"${words}>${ICON}<span>${esc(T.findLabel)}</span></a>`,
    script: `<script src="${versionedAsset('find.js')}" defer></script>`,
  };
}
