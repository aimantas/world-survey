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
import { tHtml, tEsc, href, dayLabel, weekdayLetter, countryName, regionName } from '../i18n/index.js';

export function showHome(app, { turn = true } = {}) {
  const { panel, globe, data, course } = app;
  const s = progress.get();
  const date = todayUTC();
  const done = s.daily[date];
  const region = s.settings.region;
  const difficulty = s.settings.difficulty;

  globe.setInteractive(false);
  globe.clearHighlights();
  globe.clearMarks();
  globe.showLabels(null);
  globe.setRegionFocus(region === 'World' ? null : region);
  app.applySurvey();
  globe.idle(true);

  const best = (row) => {
    let v;
    if (row.chooser === 'flags') v = Math.max(0, ...FLAG_PRESETS.filter((id) => id !== 'flagblitz').map((id) => s.records[recordKey(id, region, difficulty)] || 0));
    else if (row.chooser === 'capitals') v = Math.max(0, ...CAPITAL_PRESETS.map((id) => s.records[recordKey(id, region, difficulty)] || 0));
    else if (row.chooser === 'higherlower') v = Math.max(0, ...Object.keys(HL_PRESETS).map((id) => s.records[recordKey('higherlower', region, difficulty, id)] || 0));
    else v = s.records[recordKey(row.id, region, difficulty)];
    return v ? tHtml('common.best', { score: fmt(v) }) : '';
  };

  const expedition = done
    ? `<p class="expedition__done">${tHtml('home.daily.done', { score: fmt(done.score), max: fmt(5000) })}</p>
       <button class="btn" type="button" data-action="share-daily">${icon.share}${tHtml('common.shareResult')}</button>`
    : `<p>${tHtml('home.daily.blurb')}</p>
       <button class="btn btn--primary" type="button" data-action="daily">${tHtml('common.start')}${icon.next}</button>`;

  // The week: one box per day, filled for days played. It only shows once there is something to show.
  const streak = progress.streak();
  const week = s.stats.games
    ? `<p class="week" aria-label="${streak.current ? tEsc('home.week.days', { days: streak.current }) : tEsc('home.week.none')}">
        <span class="week__days" aria-hidden="true">${streak.week.map((d) => `<i class="${d.played ? 'on' : ''}${d.today ? ' today' : ''}">${esc(weekdayLetter(d.date))}</i>`).join('')}</span>
        <span class="week__label">${streak.current
          ? tHtml(streak.playedToday ? 'home.week.days' : 'home.week.keep', { days: streak.current })
          : tHtml('home.week.start')}</span>
      </p>`
    : '';

  // Next up: the lesson you are on and anything due for review. One tap from the home sheet.
  const lesson = nextLesson(course);
  const taught = lessonsDone(course);
  const due = dueNow(data).length;
  const names = (l) => l.iso3.map((iso) => countryName(data.get(iso)));
  const nextUp = `
    <nav class="next-box" aria-label="${tEsc('home.learn.label')}">
      <a class="index__row" href="${href(lesson ? lesson.path : '/learn/')}">
        <span class="index__name">${tHtml('home.course.name')}${lesson ? `<span class="tag">${tHtml(taught ? 'tag.next' : 'tag.startHere')}</span>` : ''}</span>
        <span class="index__best">${taught} / ${course.total}${icon.chevron}</span>
        <span class="index__blurb">${lesson ? tHtml('home.course.next', { number: lesson.number, name: lesson.name, countries: names(lesson) }) : tHtml('home.course.done')}</span>
      </a>
      ${due ? `<a class="next-box__side" href="${href('/review/')}" aria-label="${tEsc('home.review.label', { count: due })}">
        <span class="field-label">${tHtml('home.review.title')}</span>
        <b>${tHtml('home.review.due', { count: due })}</b>
      </a>` : ''}
    </nav>`;

  panel.render({
    turn,
    heading: 'body',
    left: tHtml('common.sheetIndex'),
    right: tHtml('home.right', { number: expeditionNumber(date), date: dayLabel(date) }),
    body: `
      <section class="expedition">
        <h1>${tHtml('home.h1')}</h1>
        ${expedition}
        ${week}
      </section>
      ${nextUp}
      <div class="settings-grid">
        <div class="settings-row">
          <span class="field-label" id="lbl-region">${tHtml('home.region')}</span>
          <div class="seg seg--6 seg--region" role="group" aria-labelledby="lbl-region">
            ${REGIONS.map((r) => `<button type="button" data-region="${r}" aria-pressed="${r === region}">${esc(regionName(r))}</button>`).join('')}
          </div>
        </div>
        <div class="settings-row">
          <span class="field-label" id="lbl-diff">${tHtml('home.difficulty')}</span>
          <div class="seg seg--3" role="group" aria-labelledby="lbl-diff">
            ${Object.keys(DIFFICULTIES).map((k) => `<button type="button" data-difficulty="${k}" aria-pressed="${k === difficulty}">${esc(difficultyLabel(k))}</button>`).join('')}
          </div>
        </div>
      </div>
      <ul class="index" aria-label="${tEsc('home.modes.label')}">
        ${INDEX.map((row) => {
          const name = row.name || MODES[row.id].name;
          const blurb = row.blurb || MODES[row.id].blurb;
          const b = best(row);
          return `
          <li><button type="button" ${row.chooser ? `data-chooser="${row.chooser}"` : `data-mode="${row.id}"`} ${row.chooser ? 'class="has-more"' : ''}>
            <span class="index__name">${esc(name)}</span>
            <span class="index__best">${b}${row.chooser ? icon.chevron : ''}</span>
            <span class="index__blurb">${esc(blurb)}</span>
          </button></li>`;
        }).join('')}
      </ul>
      <nav class="index index--ref" aria-label="${tEsc('home.countries.label')}">
        <a class="index__row" href="${href('/countries/')}">
          <span class="index__name">${tHtml('home.countries.name')}</span>
          <span class="index__best">${tHtml('home.countries.pages', { count: data.sovereign.length })}${icon.chevron}</span>
        </a>
      </nav>
      <nav class="footer-links" aria-label="${tEsc('home.more.label')}">
        <a class="linkish" href="${href('/learn/')}">${tHtml('home.more.course')}</a>
        <a class="linkish" href="${href('/atlas/')}">${tHtml('home.more.atlas')}</a>
        <a class="linkish" href="${href('/countries/')}">${tHtml('home.more.countries')}</a>
        <a class="linkish" href="${href('/lists/')}">${tHtml('home.more.lists')}</a>
        <a class="linkish" href="${href('/medals/')}">${tHtml('home.more.medals')}</a>
        <a class="linkish" href="${href('/about/')}">${tHtml('home.more.about')}</a>
        <a class="linkish" href="${href('/sitemap/')}">${tHtml('home.more.sitemap')}</a>
        <a class="linkish" href="/entitymap.html">EntityMap</a>
        <button class="linkish install-link" type="button" data-action="install">${tHtml('home.more.install')}</button>
      </nav>`,
  });

  const body = panel.body();
  body.addEventListener('click', (e) => {
    if (e.target.closest('a')) app.sfx.play('tap');
    const t = e.target.closest('button');
    if (!t) return;
    app.sfx.play('tap');
    if (t.dataset.region) {
      progress.setting('region', t.dataset.region);
      showHome(app, { turn: false });
    } else if (t.dataset.difficulty) {
      progress.setting('difficulty', t.dataset.difficulty);
      showHome(app, { turn: false });
    } else if (t.dataset.mode) {
      go(playPath(t.dataset.mode, region));
    } else if (t.dataset.chooser) {
      go(t.dataset.chooser === 'higherlower' ? '/higher-or-lower/' : `/${t.dataset.chooser}/`);
    } else if (t.dataset.action === 'daily') {
      go('/daily/');
    } else if (t.dataset.action === 'install') {
      app.install?.();
    } else if (t.dataset.action === 'share-daily') {
      app.shareDaily(date);
    }
  });
}
