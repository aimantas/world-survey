// Medals (your survey, records, achievements) and About (sources and credits).
import { ACHIEVEMENTS } from '../game/achievements.js';
import { progress } from '../game/progress.js';
import { getUnits } from '../game/geo.js';
import { lessonsDone } from './learn.js';
import { esc, fmt, medalSvg } from './dom.js';
import { recordLabel } from './text.js';
import { t, tHtml, href, decimal, percent, regionName } from '../i18n/index.js';

const REGIONS = ['Europe', 'Asia', 'Africa', 'Americas', 'Oceania'];
// The public repository of the game: code and data pipeline (About names it).
const REPO_URL = 'https://github.com/aimantas/world-survey';

export function showMedals(app) {
  const { data, globe, panel, sfx, course } = app;
  const s = progress.get();
  const streak = progress.streak();
  globe.setInteractive(false);
  globe.clearHighlights();
  globe.clearMarks();
  globe.showLabels(null);
  globe.setRegionFocus(null);
  app.applySurvey(true);
  globe.idle(true);

  const total = data.sovereign.length;
  const done = progress.surveyedCount(data.sovereign.map((c) => c.iso3));
  const bars = REGIONS.map((r) => {
    const list = data.sovereign.filter((c) => c.region === r);
    const n = progress.surveyedCount(list.map((c) => c.iso3));
    return `<div><dt>${esc(regionName(r))}</dt><span class="track" style="--fill:${(n / list.length) * 100}%"></span><dd>${n} / ${list.length}</dd></div>`;
  }).join('');

  const records = Object.entries(s.records)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, v]) => `<li><span>${esc(recordLabel(k))}</span> <span class="r-pts">${fmt(v)}</span></li>`)
    .join('');

  const unlocked = ACHIEVEMENTS.filter((a) => s.achievements[a.id]).length;
  const acc = s.stats.answers ? Math.round((s.stats.correct / s.stats.answers) * 100) : null;

  panel.render({
    left: tHtml('medals.left'),
    right: tHtml('medals.right', { earned: unlocked, total: ACHIEVEMENTS.length }),
    back: '/',
    body: `
      <h2 class="place" style="--place-size:30px">${tHtml('medals.h2', { done, total })}</h2>
      <p class="hint">${tHtml('medals.hint')}</p>
      <dl class="region-bars">${bars}</dl>
      <dl class="facts">
        <div><dt>${tHtml('medals.games')}</dt><dd><span class="num">${fmt(s.stats.games)}</span></dd></div>
        <div><dt>${tHtml('medals.accuracy')}</dt><dd><span class="num">${acc == null ? '—' : percent(acc)}</span></dd></div>
        <div><dt>${tHtml('medals.bestStreak')}</dt><dd><span class="num">${fmt(s.bestStreak)}</span></dd></div>
        <div><dt>${tHtml('medals.course')}</dt><dd>${tHtml('medals.course.value', { done: lessonsDone(course), total: course.total })}</dd></div>
        <div><dt>${tHtml('medals.days')}</dt><dd><span class="num">${fmt(streak.current)}</span></dd></div>
        <div><dt>${tHtml('medals.fastest')}</dt><dd><span class="num">${s.stats.fastest ? tHtml('medals.fastest.value', { seconds: decimal(s.stats.fastest / 1000, 2) }) : '—'}</span></dd></div>
      </dl>
      ${records ? `<div><span class="field-label">${tHtml('medals.bestScores')}</span><ul class="sources">${records}</ul></div>` : ''}
      <ul class="medals">${ACHIEVEMENTS.map((a) => {
        const got = s.achievements[a.id];
        return `<li class="medal ${got ? '' : 'is-locked'}">${medalSvg(!got)}<div><b>${tHtml(`medal.${a.id}.name`)}</b><span>${tHtml(`medal.${a.id}.text`)}</span></div></li>`;
      }).join('')}</ul>
      <p class="small-print">${tHtml(getUnits() === 'mi' ? 'medals.units.mi' : 'medals.units.km')} <button class="linkish" type="button" data-action="units">${tHtml(getUnits() === 'mi' ? 'medals.units.toKm' : 'medals.units.toMi')}</button></p>
      <p class="small-print">${tHtml('medals.saved')} <button class="linkish" type="button" data-action="reset">${tHtml('medals.erase')}</button></p>`,
  });

  panel.body().querySelector('[data-action="units"]').addEventListener('click', () => {
    app.switchUnits();
    showMedals(app);
  });

  const reset = panel.body().querySelector('[data-action="reset"]');
  reset.addEventListener('click', () => {
    if (reset.dataset.armed) {
      progress.reset();
      sfx.play('miss');
      showMedals(app);
      return;
    }
    reset.dataset.armed = '1';
    reset.textContent = t('medals.erase.confirm');
    sfx.play('tap');
  });
}

export function showAbout(app) {
  const { data, globe, panel } = app;
  globe.setInteractive(false);
  globe.clearHighlights();
  globe.clearMarks();
  globe.showLabels('auto');
  globe.setRegionFocus(null);
  globe.setSurveyed(null);
  globe.idle(true);

  const sources = (data.sources || [])
    .map((s) => `<li><a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.name)}</a> <span>${tHtml('about.source', { licence: s.licence.split(',')[0], date: s.retrieved })}</span></li>`)
    .join('');

  panel.render({
    left: tHtml('about.left'),
    right: tHtml('shell.wordmark'),
    back: '/',
    body: `
      <div class="prose">
        <p>${tHtml('about.intro')}</p>
        <p>${tHtml('about.review', { reviewUrl: href('/review/') })}</p>
        <p>${tHtml('about.course', { learnUrl: href('/learn/') })}</p>
        <p>${tHtml('about.pages', { countriesUrl: href('/countries/'), listsUrl: href('/lists/'), sitemapUrl: href('/sitemap/') })}</p>
        <h2>${tHtml('about.the195.h')}</h2>
        <p>${tHtml('about.the195')}</p>
        <h2>${tHtml('about.data.h')}</h2>
        <p>${tHtml('about.data')}</p>
        <p>${tHtml('about.analytics')}</p>
        <h2>${tHtml('about.sources.h')}</h2>
      </div>
      <ul class="sources">${sources}</ul>
      <p class="small-print">${tHtml('about.licences')}</p>
      <p class="small-print">${tHtml('about.years')}</p>
      <p class="small-print">${tHtml('about.type')}</p>
      <p class="small-print">${tHtml('about.open', { repoUrl: REPO_URL })}</p>
      <p class="small-print">${tHtml('about.contact', { privacyUrl: href('/privacy/') })}</p>
      <p class="small-print">${tHtml('about.madeBy')}</p>`,
  });
}
