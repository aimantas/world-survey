// Home: today's expedition and the sheet index of modes.
import { FLAG_PRESETS, CAPITAL_PRESETS, recordKey } from '../game/modes.js';
import { REGIONS, DIFFICULTIES } from '../game/questions.js';
import { todayUTC, expeditionNumber } from '../game/daily.js';
import { progress } from '../game/progress.js';
import { esc, fmt, icon } from './dom.js';
import { go } from './nav.js';
import { nextLesson, lessonsDone, dueNow } from './learn.js';
import { playPath } from '../routes.js';
import { MODES, INDEX, HL_PRESETS, difficultyLabel } from './text.js';
import { APP_STORE_URL, storeBadge } from './appBanner.js';
import { homeMap } from './homeMap.js';
import { tHtml, tEsc, href, dayLabel, weekdayLetter, countryName, regionName } from '../i18n/index.js';

// The symbol key is shared by the game index and the controls on this sheet.
const symbols = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4m8-4v4"/><path class="accent" d="M8 15h3v2H8z"/>',
  find: '<path d="M20 10c0 5-6 10-8 12-2-2-8-7-8-12a8 8 0 1 1 16 0Z"/><circle class="accent" cx="12" cy="10" r="3"/>',
  name: '<path d="M3 4h18v13H10l-5 4v-4H3Z"/><path class="accent" d="M9.6 9a2.45 2.45 0 1 1 3.8 2c-1 .55-1.4.85-1.4 1.45M12 14.5h.02"/>',
  capsets: '<path d="M2 9h20L12 3 2 9Zm3 3v6m4.7-6v6m4.6-6v6m4.7-6v6M2 21h20"/><circle class="accent" cx="12" cy="6.8" r=".65"/>',
  flagsets: '<path d="M4 22V3m0 1c6-4 10 4 17 0v11c-7 4-11-4-17 0"/><path class="accent" d="M7.3 7.7c3.1-.6 6.8 2.6 10.1 2"/>',
  hlsets: '<path d="M7 20V4m-4.5 4.5L7 4l4.5 4.5"/><path class="accent" d="M17 4v16m-4.5-4.5L17 20l4.5-4.5"/>',
  streak: '<path d="M13 2c1 6-4 6-3 11-2-1-3-3-3-5-6 8-1 14 5 14 9 0 11-11 1-20Z"/><path class="accent" d="M10 19c-.5-2 2-3 3-6 2 2 2 4 1 6"/>',
  book: '<path d="M2 4c4 0 7 0 10 2 3-2 6-2 10-2v15c-4 0-7 0-10 2-3-2-6-2-10-2ZM12 6v15"/><path class="accent" d="M16 4v7l1.5-1.5L19 11V4"/>',
  difficulty: '<path d="M4 20v-4h3v4H4Zm6.5 0V10h3v10h-3Zm6.5 0V4h3v16h-3Z"/>',
  more: '<path d="M3 6h18M3 12h18M3 18h18"/>',
};

function symbol(key) {
  return `<svg class="sheet-symbol" aria-hidden="true" viewBox="0 0 24 24">${symbols[key]}</svg>`;
}

function picker(key, value, options, label) {
  return `<label class="game-picker">
    ${key === 'region' ? icon.globe : symbol('difficulty')}
    <span>${tHtml('home.' + key)}</span>
    <select name="${key}" data-${key}>
      ${options.map((k) => `<option value="${k}"${k === value ? ' selected' : ''}>${esc(label(k))}</option>`).join('')}
    </select>
    ${icon.chevron}
  </label>`;
}

export function showHome(app, { turn = true } = {}) {
  const { panel, globe, data, course } = app;
  const s = progress.get();
  const date = todayUTC();
  const done = s.daily[date];
  const map = homeMap(app);

  globe.setInteractive(false);
  globe.clearHighlights();
  globe.clearMarks();
  globe.showLabels(null);
  globe.setRegionFocus(s.settings.region === 'World' ? null : s.settings.region);
  // On returning from a close-up, restore the full globe without cancelling the opening fly-in.
  if (s.settings.region === 'World' && globe.getView()?.distance < globe.overviewDistance() * 0.99) globe.overview();
  app.applySurvey();

  const best = (row) => {
    const { region, difficulty } = s.settings;
    let v;
    if (row.chooser === 'flags') v = Math.max(0, ...FLAG_PRESETS.filter((id) => id !== 'flagblitz').map((id) => s.records[recordKey(id, region, difficulty)] || 0));
    else if (row.chooser === 'capitals') v = Math.max(0, ...CAPITAL_PRESETS.map((id) => s.records[recordKey(id, region, difficulty)] || 0));
    else if (row.chooser === 'higherlower') v = Math.max(0, ...Object.keys(HL_PRESETS).map((id) => s.records[recordKey('higherlower', region, difficulty, id)] || 0));
    else v = s.records[recordKey(row.id, region, difficulty)];
    return v ? tHtml('common.best', { score: fmt(v) }) : '';
  };

  const streak = progress.streak();
  const weekLabel = streak.current ? tEsc(streak.playedToday ? 'home.week.days' : 'home.week.keep', { days: streak.current }) : tEsc('home.week.start');
  const week = s.stats.games ? `${streak.current ? `<span class="week-count">${tHtml('home.week.days', { days: streak.current })}</span>` : ''}
    <span class="week__days" role="img" aria-label="${weekLabel}" title="${weekLabel}">
    ${streak.week.map((d) => `<i class="${d.played ? 'on' : ''}${d.today ? ' today' : ''}">${esc(weekdayLetter(d.date))}</i>`).join('')}
  </span>` : '';

  const lesson = nextLesson(course);
  const taught = lessonsDone(course);
  const due = dueNow(data).length;
  const lessonTitle = lesson ? tEsc('home.course.next', {
    number: lesson.number, name: lesson.name, countries: lesson.iso3.map((iso) => countryName(data.get(iso))),
  }) : tEsc('home.course.done');

  panel.render({
    turn,
    heading: 'body',
    tone: 'home',
    left: `${symbol('calendar')}${tHtml('home.right', { number: expeditionNumber(date), date: dayLabel(date) })}`,
    right: week,
    body: `
      <section class="daily-entry">
        <h1 class="sr-only">${tHtml('home.h1')}</h1>
        <img class="summit" src="/assets/expedition.webp" alt="" width="560" height="560">
        <div>
          <h2 id="daily-title">${tHtml('mode.daily.name')}</h2>
          ${done
            ? `<p class="expedition__done">${tHtml('home.daily.done', { score: fmt(done.score), max: fmt(5000) })}</p>`
            : `<p>${tHtml('home.daily.blurb')}</p>`}
        </div>
        ${done
          ? `<button class="btn" type="button" data-action="share-daily" aria-label="${tEsc('common.shareResult')}">${icon.share}<span>${tHtml('common.shareResult')}</span></button>`
          : `<button class="btn btn--primary" type="button" data-action="daily" id="start-daily" aria-labelledby="start-daily daily-title">${tHtml('common.start')}${icon.next}</button>`}
      </section>

      <section class="game-index" aria-labelledby="games-title">
        <h2 id="games-title">${tHtml('home.modes.label')}</h2>
        <div class="game-filters">
          ${picker('region', s.settings.region, REGIONS, regionName)}
          ${picker('difficulty', s.settings.difficulty, Object.keys(DIFFICULTIES), difficultyLabel)}
        </div>
        <ul class="game-choices">
          ${INDEX.map((row) => {
            const name = row.name || MODES[row.id].name;
            const blurb = row.blurb || MODES[row.id].blurb;
            return `<li><button type="button" ${row.chooser ? `data-chooser="${row.chooser}"` : `data-mode="${row.id}"`} title="${esc(blurb)}">
              ${symbol(row.id)}
              <span><strong>${esc(name)}</strong><small class="game-hint">${tHtml('home.hint.' + row.id, { count: FLAG_PRESETS.length })}</small><small class="game-record"></small></span>
              ${row.chooser ? icon.chevron : ''}
            </button></li>`;
          }).join('')}
        </ul>
      </section>

      <nav class="course-row" aria-label="${tEsc('home.learn.label')}">
        <a class="course-next" href="${href(lesson ? lesson.path : '/learn/')}" title="${lessonTitle}">
          ${symbol('book')}
          <span>
            <strong>${tHtml('home.course.name')}</strong>
            <small>${lesson ? `${tHtml('lesson.number', { number: lesson.number })} · ${esc(lesson.name)}` : tHtml('home.course.done')}</small>
          </span>
          <span class="course-count">${taught} / ${course.total}<progress value="${taught}" max="${course.total}" aria-hidden="true"></progress></span>
          ${icon.chevron}
        </a>
        ${due ? `<a class="course-review" href="${href('/review/')}" aria-label="${tEsc('home.review.label', { count: due })}">
          ${tHtml('home.review.title')}<b>${tHtml('home.review.due', { count: due })}</b>
        </a>` : ''}
      </nav>

      <footer class="home-footer">
        <button type="button" data-action="links" aria-expanded="false" aria-controls="home-links">${symbol('more')}${tHtml('home.more.label')}</button>
        <a class="home-atlas" href="${href('/atlas/')}">${icon.globe}${tHtml('home.more.atlas')}</a>
        <a href="${APP_STORE_URL}" target="_blank" rel="noopener" data-app-store="home" aria-label="${tEsc('home.more.iphone')} · App Store">${storeBadge('store-badge--small')}</a>
        <nav id="home-links" hidden aria-label="${tEsc('home.more.label')}">
          <a href="${href('/learn/')}">${tHtml('home.more.course')}</a>
          <a href="${href('/countries/')}">${tHtml('home.countries.name')}</a>
          <a href="${href('/lists/')}">${tHtml('home.more.lists')}</a>
          <a href="${href('/medals/')}">${tHtml('home.more.medals')}</a>
          <a href="${href('/about/')}">${tHtml('home.more.about')}</a>
          <a href="${href('/sitemap/')}">${tHtml('home.more.sitemap')}</a>
          <a href="/entitymap.html">EntityMap</a>
          <button class="install-link" type="button" data-action="install">${tHtml('home.more.install')}</button>
        </nav>
      </footer>`,
  });

  const body = panel.body();
  const links = body.querySelector('#home-links');
  const toggle = body.querySelector('[data-action="links"]');
  const note = panel.el.querySelector('.page-note');
  if (note) links.append(note);
  function showLinks(open) {
    toggle.setAttribute('aria-expanded', String(open));
    links.hidden = !open;
    if (open) links.scrollIntoView({ block: 'nearest' });
  }
  body.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !links.hidden) {
      showLinks(false);
      toggle.focus();
    }
  });

  // Update in place so changing a filter never drops keyboard focus or restarts the map.
  const updateRecords = () => {
    body.querySelectorAll('.game-record').forEach((el, i) => { el.innerHTML = best(INDEX[i]); });
  };
  updateRecords();
  body.addEventListener('change', ({ target }) => {
    if (!target.matches('.game-picker select')) return;
    app.sfx.play('tap');
    progress.setting(target.name, target.value);
    if (target.name === 'region') {
      globe.setRegionFocus(target.value === 'World' ? null : target.value);
      if (target.value === 'World') globe.overview();
    }
    updateRecords();
  });

  body.addEventListener('click', (e) => {
    if (e.target.closest('a')) app.sfx.play('tap');
    if (e.target.closest('[data-app-store]')) window.plausible?.('App Store Click', { props: { from: 'home' } });
    const button = e.target.closest('button');
    if (!button) return;
    app.sfx.play('tap');
    const { mode, chooser, action } = button.dataset;
    if (mode) go(playPath(mode, s.settings.region));
    else if (chooser) go(chooser === 'higherlower' ? '/higher-or-lower/' : `/${chooser}/`);
    else if (action === 'daily') go('/daily/');
    else if (action === 'links') showLinks(links.hidden);
    else if (action === 'install') app.install?.();
    else if (action === 'share-daily') app.shareDaily(date);
  });

  return map;
}
