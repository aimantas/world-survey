// The survey card's fact list. Every number names its year; unknown values print as a dash.
import { esc } from './dom.js';
import { tHtml, tEsc, href, compact, int, decimal, list, countryName, capitalName, languageName } from '../i18n/index.js';

const num = (v) => (v == null ? '—' : `<span class="num">${compact(v)}</span>`);
const yr = (y) => (y ? ` <span class="yr">${tHtml('facts.yearSource', { year: y })}</span>` : '');

// Matches the encyclopedia generator's slug rule exactly. Slugs are made from the English name in every
// language, so one country has one path.
export const slugOf = (name) =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function entryLink(c) {
  if (!c.sovereign) return '';
  return `<a class="linkish entry" href="${href(`/countries/${slugOf(c.name)}/`)}" title="${tEsc('facts.entry.title', { country: countryName(c), iso3: c.iso3 })}">${tHtml('facts.entry')}</a>`;
}

export function factsHtml(c, data, { neighbours = true } = {}) {
  const nb = (c.borders || []).map((iso) => data.get(iso)).filter(Boolean);
  // Count sovereign neighbours only; territories and regions are listed but not counted.
  const states = nb.filter((n) => n.sovereign).length;
  const others = nb.length - states;
  const label = tHtml('facts.borders', { countries: states, territories: others });
  const rows = [
    [tHtml('facts.capital'), esc(capitalName(c) || '—')],
    [tHtml('facts.population'), `${num(c.population)}${yr(c.populationYear)}`],
    [tHtml('facts.area'), c.area == null ? '—' : `<span class="num">${tHtml('facts.area.value', { value: int(c.area) })}</span>`],
    [tHtml('facts.lifeExpectancy'), c.lifeExpectancy == null ? '—' : `<span class="num">${tHtml('facts.lifeExpectancy.value', { value: decimal(c.lifeExpectancy, 1) })}</span>${yr(c.lifeExpectancyYear)}`],
  ];
  if (c.gdp != null) rows.push([tHtml('facts.gdp'), `<span class="num">${tHtml('facts.gdp.value', { value: compact(c.gdp) })}</span>${yr(c.gdpYear)}`]);
  if (c.languages?.length) rows.push([tHtml('facts.languages'), esc(list(c.languages.slice(0, 3).map(languageName)))]);
  // On phones, life expectancy, GDP and languages fold behind "More facts" to keep the reveal short.
  const items = rows.map(([k, v], i) => `<div${i > 2 ? ' class="opt-fact"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const nbHtml = neighbours
    ? `<div class="wide"><dt>${label}</dt><dd>${
        nb.length
          ? `<div class="chips">${nb.map((n) => `<button class="chip" type="button" data-fly="${n.iso3}">${esc(countryName(n))}</button>`).join('')}</div>`
          : tHtml(c.island ? (c.sovereign ? 'facts.borders.islandNation' : 'facts.borders.island') : 'facts.borders.none')
      }</dd></div>`
    : '';
  return `<dl class="facts">${items}${nbHtml}</dl><button class="linkish more-facts" type="button" data-action="more-facts" aria-expanded="false">${tHtml('facts.more')}</button>`;
}
