// Atlas: free exploration. Tap any country for its survey card; search by name.
import { progress, isSurveyed } from '../game/progress.js';
import { esc, normalise, searchKeys, cardPlaceSize, isNarrow } from './dom.js';
import { factsHtml, slugOf } from './facts.js';
import { t, tHtml, tEsc, href, countryName, capitalName, officialName, regionName, subregionName, nameForms, capitalForms } from '../i18n/index.js';

// The page as it was loaded: an atlas view opened by its own address has a pre-rendered title, the longest
// version that fits a search result (tools/seo/build.mjs). The view keeps that title when the game draws it,
// so the page reads the same before and after; a country reached inside the atlas takes the catalog's.
const LOADED = { path: location.pathname, title: document.title };

export function startAtlas(app, iso3) {
  const { data, globe, sfx, panel } = app;
  let current = null;
  // The atlas opens in full colour; your survey is one tap away.
  let showSurvey = false;

  globe.idle(false);
  globe.clearMarks();
  globe.setRegionFocus(null);
  globe.setInteractive(true);
  applySurvey();

  function applySurvey() {
    if (showSurvey) app.applySurvey(true);
    else globe.setSurveyed(null);
  }

  function renderIndex() {
    current = null;
    globe.clearHighlights();
    globe.showLabels('auto');
    const visited = Object.keys(progress.get().visited).length;
    panel.render({
      left: tHtml('atlas.left'),
      right: tHtml('atlas.visited', { count: visited }),
      back: '/',
      heading: 'body',
      body: `
        <h1 class="place" style="--place-size:${isNarrow() ? 26 : 32}px">${tHtml('atlas.h2')}</h1>
        <p class="hint">${tHtml('atlas.hint')}</p>
        ${searchHtml()}
        ${toggleHtml()}`,
    });
    wire();
  }

  function searchHtml() {
    return `<div class="typed search"><input id="atlas-q" type="search" autocomplete="off" spellcheck="false" placeholder="${tEsc('atlas.search')}" aria-label="${tEsc('atlas.search')}" aria-controls="suggest"><ul class="suggest" id="suggest" role="listbox" hidden></ul></div>`;
  }

  function toggleHtml() {
    return `<button class="linkish" type="button" data-action="survey">${tHtml(showSurvey ? 'atlas.showAll' : 'atlas.showSurvey')}</button>`;
  }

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
    const address = href(`/atlas/${slugOf(c.name)}/`);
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
    const under = official && official !== name && official !== c.name ? official : c.subregion ? subregionName(c.subregion) : '';

    panel.render({
      left: tHtml('atlas.left'),
      right: c.sovereign ? esc(regionName(c.region)) : tHtml('atlas.territory'),
      back: '/atlas/',
      heading: 'body',
      body: `
        ${surveyed ? `<span class="stamp">${tHtml('stamp.surveyed')}</span>` : ''}
        <div class="reveal-head">
          ${c.flag ? `<div class="flag-frame flag-frame--card"><img src="${esc(c.flag)}" alt="${tEsc('common.flagOf', { country: name, iso3: c.iso3 })}" width="120" height="90"></div>` : ''}
          <div><h1 class="field-label atlas-where">${tHtml('atlas.where', { country: name, iso3: c.iso3 })}</h1><p class="place" style="--place-size:${cardPlaceSize(name, 28)}px">${esc(name)}</p><p class="lede">${esc(under)}</p></div>
        </div>
        ${factsHtml(c, data)}
        <p class="small-print">${record}</p>
        ${searchHtml()}`,
    });
    wire();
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
      renderIndex();
    });
    const input = body.querySelector('#atlas-q');
    const list = body.querySelector('#suggest');
    if (!input) return;
    // A place is found by its name or capital in the page's language, and by the English ones.
    const names = data.countries.map((c) => ({ c, n: searchKeys(nameForms(c)), k: searchKeys(capitalForms(c)) }));
    let matches = [];
    let sel = 0;
    const draw = () => {
      list.hidden = !matches.length;
      list.innerHTML = matches.map((c, i) => `<li role="option" data-iso="${c.iso3}" aria-selected="${i === sel}">${esc(countryName(c))}${c.capital ? ` <span class="r-sub">· ${esc(capitalName(c))}</span>` : ''}</li>`).join('');
    };
    input.addEventListener('input', () => {
      const q = normalise(input.value);
      sel = 0;
      matches = q ? names.filter((x) => x.n.some((n) => n.startsWith(q) || n.includes(` ${q}`)) || x.k.some((k) => k.startsWith(q))).slice(0, 6).map((x) => x.c) : [];
      draw();
    });
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, matches.length - 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && matches[sel]) { e.preventDefault(); select(matches[sel].iso3); }
    });
    list.addEventListener('pointerdown', (e) => {
      const li = e.target.closest('li');
      if (li) { e.preventDefault(); select(li.dataset.iso); }
    });
  }

  const offPick = globe.on('pick', ({ iso3 }) => {
    if (iso3) {
      sfx.play('pin');
      select(iso3);
    }
  });

  if (iso3 && data.get(iso3)) select(iso3);
  else renderIndex();

  return {
    stop() {
      if (typeof offPick === 'function') offPick();
      globe.setInteractive(false);
    },
  };
}
