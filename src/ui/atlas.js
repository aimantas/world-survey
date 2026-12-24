// The atlas: free exploration, organised like an encyclopedia. The panel opens on the five regions; a region
// lists its subregions, a subregion its countries, and a second tab lists all of them from A to Z. A country,
// picked on the globe or in the panel, shows its survey card, one tap from its own page.
//
// Where the panel stands is in the address, so Back works and other pages can link to it: /atlas/#europe,
// /atlas/#northern-europe, /atlas/#a-z. What follows the # is a view, not a page of its own: the pages are
// /countries/europe/ and so on. A country has an address of its own, /atlas/lithuania/.
import { progress, isSurveyed } from '../game/progress.js';
import { REGION_SLUGS, regionSlug } from '../routes.js';
import { SUBREGIONS, subregion, subregionBySlug, subregionsOf, subregionPath } from '../subregions.js';
import { esc, icon, normalise, searchKeys, cardPlaceSize, isNarrow, reducedMotion } from './dom.js';
import { factsHtml, slugOf } from './facts.js';
import { frameOf } from './learn.js';
import { t, tHtml, tEsc, href, barePath, list as joinList, byName, letterOf, countryName, capitalName, officialName, regionName, subregionName, nameForms, capitalForms } from '../i18n/index.js';

// The page as it was loaded: an atlas view opened by its own address has a pre-rendered title, the longest
// version that fits a search result (tools/seo/build.mjs). The view keeps that title when the game draws it,
// so the page reads the same before and after; a country reached inside the atlas takes the catalog's.
const LOADED = { path: location.pathname, title: document.title };
const AZ = 'a-z';
const cardPath = (c) => `/atlas/${slugOf(c.name)}/`;
const pagePath = (c) => `/countries/${slugOf(c.name)}/`;
const flagImg = (c) => (c.flag ? `<img src="${esc(c.flag)}" alt="" width="40" height="30" loading="lazy">` : '<i></i>');

// The atlas opens in full colour; your survey is one tap away, and stays on while you browse.
let showSurvey = false;

export function startAtlas(app, iso3) {
  const { data, globe, sfx, panel } = app;
  let current = null;
  // The countries of a region or subregion from A to Z: the 195, without territories.
  const members = (test) => data.sovereign.filter(test).sort((a, b) => byName(countryName(a), countryName(b)));

  globe.idle(false);
  globe.clearMarks();
  globe.clearHighlights();
  globe.setRegionFocus(null);
  globe.setInteractive(true);
  applySurvey();

  function applySurvey() {
    if (showSurvey) app.applySurvey(true);
    else globe.setSurveyed(null);
  }

  // A new view takes the focus along when it was in the panel, so the keyboard goes on from the top of it.
  function draw(view) {
    panel.render({ heading: 'body', focus: panel.el.contains(document.activeElement), ...view });
    wire();
  }

  // ---------- Browsing ----------

  const title = (text) => `<h1 class="place" style="--place-size:${isNarrow() ? 26 : 32}px">${esc(text)}</h1>`;
  // A region or subregion, with what is in it. Its countries tint on the globe while the pointer is on the row.
  const areaRow = (slug, name, count, blurb) => `<li><a class="index__row" href="${href(`/atlas/#${slug}`)}" data-area="${slug}">
      <span class="index__name">${esc(name)}</span><span class="index__best">${count}${icon.chevron}</span>
      <span class="index__blurb">${esc(joinList(blurb))}</span></a></li>`;
  // A country: the row shows it on the globe, the link beside it opens its page.
  const countryRow = (c) => `<li><a class="atlas-list__row" href="${href(cardPath(c))}" data-iso="${c.iso3}">${flagImg(c)}<b>${esc(countryName(c))}</b><span>${esc(capitalName(c) || '')}</span></a><a class="atlas-list__page" href="${href(pagePath(c))}" aria-label="${tEsc('atlas.row.pageOf', { country: countryName(c), iso3: c.iso3 })}">${tHtml('atlas.row.page')}${icon.chevron}</a></li>`;
  const pageButton = (path, key, sticky = true) => `<div class="btn-row${sticky ? ' btn-row--sticky' : ''}"><a class="btn btn--primary btn--wide" href="${href(path)}">${tHtml(key)}${icon.next}</a></div>`;
  const tabs = (at) => `<nav class="seg seg--2" aria-label="${tEsc('atlas.tabs')}">${[['/atlas/', 'atlas.tab.regions'], [`/atlas/#${AZ}`, 'atlas.tab.az']].map(([path, key], i) => `<a href="${href(path)}"${i === at ? ' aria-current="page"' : ''}>${tHtml(key)}</a>`).join('')}</nav>`;
  const searchBox = () => `<div class="typed search"><input id="atlas-q" type="search" autocomplete="off" spellcheck="false" placeholder="${tEsc('atlas.search')}" aria-label="${tEsc('atlas.search')}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="suggest"><ul class="suggest" id="suggest" role="listbox" aria-label="${tEsc('atlas.search')}" hidden></ul></div>`;

  function showRegions() {
    globe.showLabels('auto');
    draw({
      left: tHtml('atlas.left'),
      right: tHtml('atlas.visited', { count: Object.keys(progress.get().visited).length }),
      back: '/',
      body: `
        ${title(t('atlas.h2'))}
        <p class="hint">${tHtml('atlas.hint')}</p>
        ${searchBox()}
        ${tabs(0)}
        <ul class="index atlas-areas">${Object.entries(REGION_SLUGS).map(([slug, region]) => areaRow(slug, regionName(region), members((c) => c.region === region).length, subregionsOf(region).map((s) => subregionName(s.key)))).join('')}</ul>
        <p class="small-print">${tHtml('atlas.topics', { listsUrl: href('/lists/'), languagesUrl: href('/languages/'), currenciesUrl: href('/currencies/'), organisationsUrl: href('/organisations/'), compareUrl: href('/compare/') })}</p>
        <button class="linkish" type="button" data-action="survey">${tHtml(showSurvey ? 'atlas.showAll' : 'atlas.showSurvey')}</button>
        ${pageButton('/countries/', 'atlas.page.index', false)}`,
    });
  }

  function showLetters() {
    globe.showLabels('auto');
    const letters = new Map();
    for (const c of members(() => true)) {
      const letter = letterOf(countryName(c));
      if (!letters.has(letter)) letters.set(letter, []);
      letters.get(letter).push(c);
    }
    draw({
      left: tHtml('atlas.left'),
      right: tHtml('atlas.countries', { count: data.sovereign.length }),
      back: '/',
      body: `
        ${title(t('atlas.h2'))}
        ${searchBox()}
        ${tabs(1)}
        <div class="atlas-letters" role="group" aria-label="${tEsc('atlas.tab.az')}">${[...letters.keys()].map((l) => `<button type="button" data-letter="${esc(l)}">${esc(l)}</button>`).join('')}</div>
        ${[...letters].map(([l, list]) => `<section><h2 class="atlas-letter" id="letter-${esc(l)}">${esc(l)}</h2><ul class="atlas-list">${list.map(countryRow).join('')}</ul></section>`).join('')}`,
    });
  }

  function showRegion(region) {
    const own = members((c) => c.region === region);
    globe.showLabels('auto');
    globe.setRegionFocus(region);
    draw({
      left: tHtml('atlas.left'),
      right: tHtml('atlas.countries', { count: own.length }),
      back: '/atlas/',
      body: `
        ${title(regionName(region))}
        <ul class="index atlas-areas">${subregionsOf(region).map((s) => {
          const list = own.filter((c) => c.subregion === s.key);
          return areaRow(s.slug, subregionName(s.key), list.length, list.map(countryName));
        }).join('')}</ul>
        ${pageButton(`/countries/${regionSlug(region)}/`, 'atlas.page.area')}`,
    });
  }

  function showSubregion({ key, region }) {
    const own = members((c) => c.subregion === key);
    globe.setSubregionFocus(key, frameOf(globe, own));
    globe.showLabels(own.map((c) => ({ iso3: c.iso3, text: countryName(c), spare: true })));
    draw({
      left: esc(regionName(region)),
      right: tHtml('atlas.countries', { count: own.length }),
      back: `/atlas/#${regionSlug(region)}`,
      body: `
        ${title(subregionName(key))}
        <ul class="atlas-list">${own.map(countryRow).join('')}</ul>
        ${pageButton(subregionPath(key), 'atlas.page.area')}`,
    });
  }

  // ---------- A country's card ----------

  function select(iso) {
    const c = data.get(iso);
    if (!c) return;
    current = iso;
    progress.visit(iso);
    globe.clearHighlights();
    globe.highlight(iso, 'focus');
    for (const nb of c.borders || []) globe.highlight(nb, 'neighbour');
    const name = countryName(c);
    globe.showLabels([{ iso3: iso, text: name }, ...(c.borders || []).map((nb) => data.get(nb)).filter(Boolean).map((n) => ({ iso3: n.iso3, text: countryName(n) }))]);
    if (c.capitalLatLng) {
      globe.clearMarks();
      globe.dropPin(c.capitalLatLng, 'capital');
    }
    sfx.play('whoosh', { intensity: 0.4 });
    globe.flyTo({ iso3: iso }, { duration: 1000 });
    const address = href(cardPath(c));
    history.replaceState(history.state, '', address);
    document.title = address === LOADED.path ? LOADED.title : t('atlas.title', { country: name, iso3: c.iso3 });
    app.onAddress?.();

    const s = progress.get();
    const seen = s.seen[iso];
    const surveyed = isSurveyed(s, iso);
    const record = c.sovereign
      ? seen
        ? tHtml('atlas.record', { answered: seen.right + seen.wrong, right: seen.right, surveyed })
        : tHtml('atlas.notAsked')
      : tHtml('atlas.notInGame');
    // The card's heading is the question the view answers ("Where is Cuba?"), a small label line over the
    // name: the screen's one <h1>, and the same words as the pre-rendered page's. The name stands under it
    // in the size it always had.
    // Under the name: the official name where it says more than the name does, otherwise the part of the
    // world. (An official name that was not translated may only repeat the English name.)
    const official = officialName(c);
    const part = subregion(c.subregion);
    const under = official && official !== name && official !== c.name ? official : c.subregion ? subregionName(c.subregion) : '';
    const region = regionSlug(c.region) ? `<a href="${href(`/atlas/#${regionSlug(c.region)}`)}">${esc(regionName(c.region))}</a>` : '';
    // The way on: the country's own page, and to either side the countries of its subregion from A to Z.
    const around = part && c.sovereign ? members((x) => x.subregion === part.key) : [];
    const at = around.indexOf(c);
    const step = (to, key, ico) => {
      const label = tEsc(key, { country: countryName(to), iso3: to.iso3 });
      return `<button class="btn btn--back" type="button" data-fly="${to.iso3}" aria-label="${label}" title="${label}">${ico}</button>`;
    };

    draw({
      left: part ? esc(subregionName(part.key)) : tHtml('atlas.left'),
      right: c.sovereign ? region : tHtml('atlas.territory'),
      back: part ? `/atlas/#${part.slug}` : '/atlas/',
      body: `
        ${surveyed ? `<span class="stamp">${tHtml('stamp.surveyed')}</span>` : ''}
        <div class="reveal-head">
          ${c.flag ? `<div class="flag-frame flag-frame--card"><img src="${esc(c.flag)}" alt="${tEsc('common.flagOf', { country: name, iso3: c.iso3 })}" width="120" height="90"></div>` : ''}
          <div><h1 class="field-label atlas-where">${tHtml('atlas.where', { country: name, iso3: c.iso3 })}</h1><p class="place" style="--place-size:${cardPlaceSize(name, 28)}px">${esc(name)}</p><p class="lede">${esc(under)}</p></div>
        </div>
        ${factsHtml(c, data)}
        <p class="small-print">${record}</p>
        ${searchBox()}
        ${c.sovereign ? `<div class="btn-row btn-row--sticky atlas-step">${around.length > 1 ? step(around.at(at - 1), 'atlas.previous', icon.back) : ''}<a class="btn btn--primary" href="${href(pagePath(c))}">${tHtml('atlas.page.country')}</a>${around.length > 1 ? step(around[(at + 1) % around.length], 'atlas.following', icon.chevron) : ''}</div>` : ''}`,
    });
  }

  // From a list or the whole globe a country is a step forward, and Back returns to where it was picked. From one
  // country to the next the card is replaced.
  function open(iso) {
    if (current) select(iso);
    else app.go(cardPath(data.get(iso)));
  }

  // ---------- Controls ----------

  // What a search finds: a country by its name or capital, a region or a subregion by its name, each in the
  // page's language and in English.
  const areas = [
    ...Object.entries(REGION_SLUGS).map(([slug, region]) => ({ slug, name: regionName(region), kind: 'atlas.kind.region', keys: searchKeys([regionName(region), region]) })),
    ...SUBREGIONS.map((s) => ({ slug: s.slug, name: subregionName(s.key), kind: 'atlas.kind.subregion', keys: searchKeys([subregionName(s.key), s.name]) })),
  ];
  const places = data.countries.map((c) => ({ iso: c.iso3, name: countryName(c), capital: capitalName(c), keys: searchKeys(nameForms(c)), capitals: searchKeys(capitalForms(c)) }));
  function find(q) {
    const starts = (keys) => keys.some((k) => k.startsWith(q)), inside = (keys) => keys.some((k) => k.includes(` ${q}`));
    const all = [...places, ...areas];
    const found = new Set([...all.filter((x) => starts(x.keys)), ...all.filter((x) => inside(x.keys)), ...places.filter((x) => starts(x.capitals))]);
    return [...found].slice(0, 7);
  }

  function wire() {
    const body = panel.body();
    body.querySelectorAll('[data-fly]').forEach((b) =>
      b.addEventListener('click', () => {
        sfx.play('tap');
        select(b.dataset.fly);
      }),
    );
    body.querySelector('[data-action="survey"]')?.addEventListener('click', () => {
      showSurvey = !showSurvey;
      sfx.play('tap');
      applySurvey();
      showRegions();
    });
    body.querySelectorAll('[data-letter]').forEach((b) =>
      b.addEventListener('click', () => body.querySelector(`#letter-${CSS.escape(b.dataset.letter)}`).scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' })),
    );
    // What the row under the pointer names shows on the globe: a country hatched, an area tinted.
    body.querySelectorAll('[data-iso], [data-area]').forEach((a) => {
      const { iso, area } = a.dataset, key = subregionBySlug(area)?.key;
      a.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        globe.clearHighlights();
        if (iso) globe.highlight(iso, 'focus');
        else for (const c of members((x) => (key ? x.subregion === key : x.region === REGION_SLUGS[area]))) globe.highlight(c.iso3, 'neighbour');
      });
      a.addEventListener('pointerleave', () => globe.clearHighlights());
    });

    const input = body.querySelector('#atlas-q');
    const list = body.querySelector('#suggest');
    if (!input) return;
    let matches = [];
    let sel = 0;
    const drawList = () => {
      list.hidden = !matches.length;
      input.setAttribute('aria-expanded', String(matches.length > 0));
      if (matches.length) input.setAttribute('aria-activedescendant', `suggest-${sel}`);
      else input.removeAttribute('aria-activedescendant');
      list.innerHTML = matches.map((m, i) => {
        const under = m.slug ? tHtml(m.kind) : esc(m.capital || '');
        return `<li role="option" id="suggest-${i}" aria-selected="${i === sel}">${esc(m.name)}${under ? ` <span class="r-sub">· ${under}</span>` : ''}</li>`;
      }).join('');
      list.children[sel]?.scrollIntoView({ block: 'nearest' });
    };
    const pick = (m) => {
      sfx.play('tap');
      if (m.slug) app.go(`/atlas/#${m.slug}`);
      else open(m.iso);
    };
    input.addEventListener('input', () => {
      const q = normalise(input.value);
      sel = 0;
      matches = q ? find(q) : [];
      drawList();
    });
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, matches.length - 1); drawList(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); drawList(); e.preventDefault(); }
      else if (e.key === 'Enter' && matches[sel]) { e.preventDefault(); pick(matches[sel]); }
    });
    list.addEventListener('pointerdown', (e) => {
      const li = e.target.closest('li');
      if (li) { e.preventDefault(); pick(matches[[...list.children].indexOf(li)]); }
    });
  }

  const offPick = globe.on('pick', ({ iso3: iso }) => {
    if (iso) {
      sfx.play('pin');
      open(iso);
    }
  });

  const view = decodeURIComponent(location.hash.slice(1));
  if (iso3 && data.get(iso3)) select(iso3);
  else if (REGION_SLUGS[view]) showRegion(REGION_SLUGS[view]);
  else if (subregionBySlug(view)) showSubregion(subregionBySlug(view));
  else if (view === AZ) showLetters();
  else showRegions();

  return {
    stop() {
      if (typeof offPick === 'function') offPick();
      globe.setInteractive(false);
      if (!barePath().startsWith('/atlas/')) showSurvey = false;
    },
  };
}
