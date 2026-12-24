// The field course: the course sheet, one region's lessons, a lesson's study cards and quiz,
// and the review of countries that are due again.
import { progress } from '../game/progress.js';
import { COURSE_REGIONS } from '../game/course.js';
import { REGION_COUNT, regionSlug } from '../routes.js';
import { shuffle } from '../game/rng.js';
import { distanceKm } from '../game/geo.js';
import { esc, icon, markSvg, cardPlaceSize, isNarrow } from './dom.js';
import { factsHtml } from './facts.js';
import { startGame, countrySpanKm } from './play.js';
import { go } from './nav.js';
import { t, tHtml, tEsc, href, list as joinList, countryName, capitalName, regionName, subregionName } from '../i18n/index.js';

const RAD = Math.PI / 180;
const regionPath = (region) => `/learn/${regionSlug(region)}/`;

export const nextLesson = (course) => course.lessons.find((l) => !progress.get().course[l.slug]) || null;
export const lessonsDone = (course, region) =>
  (region ? course.byRegion(region) : course.lessons).filter((l) => progress.get().course[l.slug]).length;
export const dueNow = (data) => progress.due(data.sovereign.map((c) => c.iso3));

function quiet(app) {
  const { globe } = app;
  globe.setInteractive(false);
  globe.clearHighlights();
  globe.clearMarks();
  globe.showLabels(null);
}

const flagStrip = (list) =>
  `<span class="strip">${list.filter((c) => c?.flag).map((c) => `<img src="${esc(c.flag)}" alt="" width="36" height="27" loading="lazy">`).join('')}</span>`;

// ---------- /learn/ : the course by region ----------

export function showCourse(app) {
  const { data, globe, panel, course, sfx } = app;
  quiet(app);
  globe.setRegionFocus(null);
  app.applySurvey();
  globe.idle(true);

  const done = lessonsDone(course);
  const next = nextLesson(course);
  const due = dueNow(data).length;
  const rows = COURSE_REGIONS.map((region) => {
    const lessons = course.byRegion(region);
    const n = lessonsDone(course, region);
    const groups = [...new Set(lessons.map((l) => l.group))];
    return `<li><a class="index__row" href="${href(regionPath(region))}">
      <span class="index__name">${esc(regionName(region))}</span>
      <span class="index__best">${n === lessons.length ? markSvg('perfect') : ''}${n} / ${lessons.length}${icon.chevron}</span>
      <span class="index__blurb">${tHtml('learn.region.blurb', { count: REGION_COUNT[region], groups, region })}</span>
    </a></li>`;
  }).join('');

  panel.render({
    left: tHtml('learn.left'),
    right: tHtml('learn.right', { done, total: course.total }),
    back: '/',
    heading: 'body',
    body: `
      <h1 class="place" style="--place-size:${isNarrow() ? 26 : 32}px">${tHtml('learn.h2')}</h1>
      <p class="hint">${tHtml('learn.hint', { total: course.total })}</p>
      ${next
        ? `<a class="btn btn--primary btn--wide next-up" href="${href(next.path)}"><span><small>${tHtml(done ? 'learn.continue' : 'learn.start', { number: next.number })}</small>${esc(next.name)}</span>${icon.next}</a>`
        : `<p class="expedition__done">${tHtml('learn.complete')}</p>`}
      <ul class="index index--presets">${rows}</ul>
      ${due ? `<p class="small-print">${tHtml('learn.review', { count: due, reviewUrl: href('/review/') })}</p>` : ''}`,
  });
  panel.body().addEventListener('click', (e) => { if (e.target.closest('a')) sfx.play('tap'); });
}

// ---------- /learn/<region>/ : one region's lessons ----------

export function showCourseRegion(app, region) {
  const { data, globe, panel, course, sfx } = app;
  quiet(app);
  app.applySurvey();
  globe.idle(false);
  globe.setRegionFocus(region);

  const lessons = course.byRegion(region);
  const st = progress.get().course;
  const next = lessons.find((l) => !st[l.slug]);
  const rows = lessons.map((l) => {
    const rec = st[l.slug];
    const members = l.iso3.map((iso) => data.get(iso));
    const status = rec
      ? `${markSvg(rec.right === rec.total ? 'perfect' : 'close')}${rec.right} / ${rec.total}`
      : l === next ? `<span class="tag">${tHtml('tag.next')}</span>` : '';
    return `<li><a class="index__row" href="${href(l.path)}">
      <span class="index__name">${esc(l.name)}</span>
      <span class="index__best">${status}</span>
      <span class="index__blurb">${esc(joinList(members.map(countryName)))}</span>
      <span class="index__strip">${flagStrip(members)}</span>
    </a></li>`;
  }).join('');

  panel.render({
    left: tHtml('learn.left'),
    right: tHtml('learn.right', { done: lessons.filter((l) => st[l.slug]).length, total: lessons.length }),
    back: '/learn/',
    heading: 'body',
    body: `
      <h1 class="place" style="--place-size:${isNarrow() ? 26 : 32}px">${esc(regionName(region))}</h1>
      <p class="hint">${tHtml('learn.region.hint', { region, regionName: regionName(region), count: REGION_COUNT[region], lessons: lessons.length })}</p>
      <ul class="index index--presets">${rows}</ul>
      <p class="small-print">${tHtml('learn.region.try', { region, regionName: regionName(region), findUrl: href(`/play/find/${regionSlug(region)}/`), flagquizUrl: href(`/play/flagquiz/${regionSlug(region)}/`) })}</p>`,
  });
  panel.body().addEventListener('click', (e) => { if (e.target.closest('a')) sfx.play('tap'); });
}

// ---------- /learn/<lesson>/ : overview, study cards, then the quiz ----------

// Where the globe stands to show these countries together (a lesson, a subregion of the atlas), as flyTo takes it.
export function frameOf(globe, list) {
  let x = 0, y = 0, z = 0;
  for (const c of list) {
    const [la, lo] = [c.labelLatLng[0] * RAD, c.labelLatLng[1] * RAD];
    x += Math.cos(la) * Math.cos(lo); y += Math.cos(la) * Math.sin(lo); z += Math.sin(la);
  }
  const centre = [Math.atan2(z, Math.hypot(x, y)) / RAD, Math.atan2(y, x) / RAD];
  const reach = Math.max(...list.map((c) => distanceKm(centre, c.labelLatLng) + countrySpanKm(c) / 2));
  return { latLng: centre, distance: globe.distanceForSpan(Math.min(9000, Math.max(1500, reach * 2.5))) };
}

export function startLesson(app, lesson) {
  const { data, globe, panel, sfx, course } = app;
  const list = lesson.iso3.map((iso) => data.get(iso));
  const n = list.length;
  const back = regionPath(lesson.region);
  const frame = frameOf(globe, list);
  const after = course.lessons[lesson.number] || null; // lesson.number is 1-based, so this is the next one
  let step = -1; // -1 overview, 0..n-1 study cards
  let game = null;
  let alive = true;

  globe.idle(false);
  globe.setSurveyed(null);
  globe.setRegionFocus(null);

  function overview() {
    step = -1;
    quiet(app);
    for (const c of list) globe.highlight(c.iso3, 'neighbour');
    globe.showLabels(list.map((c) => ({ iso3: c.iso3, text: countryName(c) })));
    globe.flyTo(frame, { duration: 1100 });
    const rec = progress.get().course[lesson.slug];
    panel.render({
      left: tHtml('lesson.left', { number: lesson.number, total: course.total }),
      right: esc(regionName(lesson.region)),
      back,
      heading: 'body',
      body: `
        <h1 class="place" style="--place-size:${cardPlaceSize(lesson.name, 30)}px">${esc(lesson.name)}</h1>
        <p class="hint">${tHtml('lesson.hint', { count: n })}${rec ? ` ${tHtml('lesson.best', { right: rec.right, total: rec.total })}` : ''}</p>
        <ul class="lesson-list">${list.map((c, i) => `<li><button type="button" data-step="${i}">
          <img src="${esc(c.flag)}" alt="" width="40" height="30">
          <b>${esc(countryName(c))}</b><span>${esc(capitalName(c) || '')}</span>
        </button></li>`).join('')}</ul>
        <div class="btn-row btn-row--sticky">
          <button class="btn btn--primary" type="button" data-action="study">${tHtml('common.start')}${icon.next}</button>
          <button class="btn" type="button" data-action="quiz">${tHtml('lesson.skip')}</button>
        </div>`,
    });
    wire();
  }

  function study(i) {
    step = i;
    const c = list[i];
    quiet(app);
    globe.highlight(c.iso3, 'focus');
    for (const nb of c.borders || []) globe.highlight(nb, 'neighbour');
    const labels = [{ iso3: c.iso3, text: countryName(c), strong: true }];
    for (const nb of (c.borders || []).slice(0, 8)) { const o = data.get(nb); if (o) labels.push({ iso3: o.iso3, text: countryName(o) }); }
    globe.showLabels(labels);
    if (c.capitalLatLng) globe.dropPin(c.capitalLatLng, 'capital');
    sfx.play('whoosh', { intensity: 0.4 });
    globe.flyTo({ latLng: c.labelLatLng, distance: globe.distanceForSpan(Math.max(1500, countrySpanKm(c) * 2.3)) }, { duration: 1000 });
    const last = i === n - 1;
    panel.render({
      left: esc(lesson.name),
      right: tHtml('lesson.study', { step: i + 1, total: n }),
      back,
      body: `
        <div class="reveal-head">
          <div class="flag-frame flag-frame--card"><img src="${esc(c.flag)}" alt="${tEsc('common.flagOf', { country: countryName(c), iso3: c.iso3 })}" width="120" height="90"></div>
          <div><h2 class="place" style="--place-size:${cardPlaceSize(countryName(c))}px">${esc(countryName(c))}</h2><p class="lede">${esc(whereOf(c))}</p></div>
        </div>
        <p class="verdict">${esc(whereLine(c, data))}</p>
        ${factsHtml(c, data)}
        <div class="btn-row btn-row--sticky">
          <button class="btn btn--back" type="button" data-action="prev" aria-label="${tEsc('lesson.back')}">${icon.back}</button>
          <button class="btn btn--primary" type="button" data-action="${last ? 'quiz' : 'next'}">${tHtml(last ? 'lesson.startQuiz' : 'common.next')}${icon.next}</button>
        </div>`,
    });
    app.announce?.(t('lesson.announce', { country: countryName(c), capital: capitalName(c) || t('lesson.capitalUnknown'), iso3: c.iso3 }));
    wire();
  }

  function quiz() {
    if (game) return;
    window.removeEventListener('keydown', onKey);
    const kinds = ['name', 'flagquiz', 'capitalquiz'];
    const second = shuffle(list).map((c, i) => ({ mode: kinds[(i + lesson.number) % kinds.length], iso3: c.iso3 }));
    const script = [...shuffle(list).map((c) => ({ mode: 'find', iso3: c.iso3 })), ...second];
    game = startGame(app, {
      mode: 'lesson', region: lesson.region, difficulty: 'normal',
      session: {
        kind: 'lesson', lesson, title: lesson.name, sideLabel: t('lesson.quiz'), doneLabel: t('lesson.complete'),
        mixed: true, untimed: true, retry: true, script, frame, back,
        next: after ? { href: after.path, label: t('lesson.nextLesson') } : { href: '/learn/', label: t('lesson.course') },
        backHref: back, backLabel: regionName(lesson.region),
      },
    });
  }

  function wire() {
    const body = panel.body();
    body.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => { sfx.play('tap'); study(Number(b.dataset.step)); }));
    body.querySelector('[data-action="study"]')?.addEventListener('click', () => { sfx.play('tap'); study(0); });
    body.querySelector('[data-action="next"]')?.addEventListener('click', () => { sfx.play('tap'); study(step + 1); });
    body.querySelector('[data-action="prev"]')?.addEventListener('click', () => { sfx.play('tap'); step > 0 ? study(step - 1) : overview(); });
    body.querySelectorAll('[data-action="quiz"]').forEach((b) => b.addEventListener('click', () => { sfx.play('tap'); quiz(); }));
    body.querySelectorAll('[data-fly]').forEach((b) => b.addEventListener('click', () => {
      sfx.play('tap');
      globe.flyTo({ iso3: b.dataset.fly }, { duration: 900 });
    }));
    if (!isNarrow()) body.querySelector('.btn--primary')?.focus({ preventScroll: true });
  }

  function onKey(e) {
    if (!alive || game || e.target.matches('input')) return;
    if (e.key === 'ArrowRight' || (e.key === 'Enter' && !e.target.closest('button'))) {
      e.preventDefault();
      if (step < 0) study(0);
      else if (step < n - 1) study(step + 1);
      else quiz();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (step > 0) study(step - 1);
      else if (step === 0) overview();
    } else if (e.key === 'Escape') {
      go(back);
    }
  }
  window.addEventListener('keydown', onKey);

  overview();

  return {
    pause: () => game?.pause(),
    resume: () => game?.resume(),
    stop() {
      alive = false;
      window.removeEventListener('keydown', onKey);
      game?.stop();
    },
  };
}

// The part of the world a country is filed under: its subregion, or its region when it has none.
const whereOf = (c) => (c.subregion ? subregionName(c.subregion) : regionName(c.region));

// One plain sentence that places the country: its neighbours, or that it has none.
function whereLine(c, data) {
  const nb = (c.borders || []).map((iso) => data.get(iso)).filter((o) => o?.sovereign);
  const vars = { where: whereOf(c), whereId: c.subregion || c.region, capital: capitalName(c), country: countryName(c), iso3: c.iso3 };
  if (!nb.length) return t(c.island ? 'lesson.where.island' : 'lesson.where.noBorders', vars);
  const shown = nb.slice(0, 4);
  return t('lesson.where.next', { ...vars, neighbours: shown.map(countryName), neighbourIso3: shown.map((o) => o.iso3), more: nb.length - shown.length });
}

// ---------- /review/ : countries that are due again ----------

const REVIEW_KIND = ['name', 'find', 'flagquiz', 'find'];

export function startReview(app) {
  const { data, globe, panel, course } = app;
  const due = dueNow(data);
  const next = nextLesson(course);
  if (!due.length) {
    quiet(app);
    globe.setRegionFocus(null);
    app.applySurvey(true);
    globe.idle(true);
    const seen = Object.keys(progress.get().seen).length;
    panel.render({
      left: tHtml('review.left'),
      right: tHtml('review.nothingDue'),
      back: '/',
      body: `
        <h2 class="place" style="--place-size:${isNarrow() ? 26 : 32}px">${tHtml('review.h2')}</h2>
        <p class="hint">${tHtml(seen ? 'review.empty.due' : 'review.empty.none')} ${tHtml('review.empty.rule')}</p>
        <div class="btn-row">
          ${next ? `<a class="btn btn--primary" href="${href(next.path)}">${tHtml('lesson.number', { number: next.number })}${icon.next}</a>` : ''}
          <a class="btn" href="${href('/')}">${tHtml('common.sheetIndex')}</a>
        </div>`,
    });
    return { stop() {} };
  }
  const batch = due.slice(0, 10);
  const script = shuffle(batch).map((d, i) => {
    const c = data.get(d.iso3);
    let mode = REVIEW_KIND[d.mastery] || 'find';
    if (mode === 'flagquiz' && i % 2) mode = 'capitalquiz';
    if ((mode === 'flagquiz' && !c.flag) || (mode === 'capitalquiz' && !c.capital)) mode = 'name';
    return { mode, iso3: d.iso3 };
  });
  return startGame(app, {
    mode: 'review', region: 'World', difficulty: 'normal',
    session: {
      kind: 'review', title: t('review.left'), sideLabel: t('review.side', { count: batch.length }), doneLabel: t('review.done'),
      mixed: true, untimed: true, script, back: '/',
      next: due.length > batch.length ? { href: '/review/', label: t('review.more', { count: due.length - batch.length }) } : next ? { href: next.path, label: t('lesson.number', { number: next.number }) } : null,
      backHref: '/', backLabel: t('common.sheetIndex'),
    },
  });
}
