// Flag blitz: sixty seconds, four names per flag, a wrong answer costs three seconds.
// Every flag you name lights its country on the globe, so the map fills in while you play.
import { MODES as MODE_RULES, recordKey } from '../game/modes.js';
import { pool, nextCountry, distractors, DIFFICULTIES } from '../game/questions.js';
import { progress, surveyMap } from '../game/progress.js';
import { evaluate } from '../game/achievements.js';
import { shuffle } from '../game/rng.js';
import { esc, fmt, icon } from './dom.js';
import { scorePop, streakBanner, flash } from './fx.js';
import { showResults } from './results.js';
import { gameClock } from '../game/clock.js';
import { go } from './nav.js';
import { MODES, difficultyLabel } from './text.js';
import { t, tHtml, tEsc, decimal, countryName, regionName } from '../i18n/index.js';

const SECONDS = MODE_RULES.flagblitz.seconds;
const PENALTY = 3000;

export function startBlitz(app, { region, difficulty }) {
  const { data, globe, sfx, panel } = app;
  const timer = gameClock();
  const list = pool(data.countries, { region, need: ['flag'] });
  const draw = (used) => nextCountry(list, progress.get(), used, { startTier: DIFFICULTIES[difficulty]?.startTier });
  const flagged = data.countries.filter((c) => c.flag);
  const g = { alive: true, running: false, count: 0, streak: 0, bestStreak: 0, misses: 0, results: [], used: new Set(), deadline: 0, raf: 0, round: null, locked: false, newlySurveyed: 0, t0: 0 };

  globe.idle(true);
  globe.setInteractive(false);
  globe.clearHighlights();
  globe.clearMarks();
  globe.showLabels(null);
  globe.setSurveyed(null);
  const framed = region === 'World' ? (globe.setRegionFocus(null), globe.overview({ duration: 800 })) : globe.setRegionFocus(region);
  Promise.resolve(framed).then(() => { g.dist = globe.getView?.().distance; });

  const surveyBefore = surveyMap(progress.get());
  const best = progress.get().records[recordKey('flagblitz', region)];
  const title = esc(MODES.flagblitz.name);
  const place = esc(regionName(region));
  panel.render({
    left: title,
    right: `${place} · ${esc(difficultyLabel(difficulty))}`,
    back: '/flags/',
    body: `
      <h2 class="place" style="--place-size:40px">${title}</h2>
      <p class="hint">${tHtml('blitz.hint')}</p>
      <p class="small-print">${best ? tHtml('blitz.best', { score: fmt(best) }) : tHtml('blitz.noRecord')}</p>
      <div class="btn-row"><button class="btn btn--primary btn--wide" type="button" data-action="go">${tHtml('blitz.start')}${icon.next}</button></div>`,
  });
  panel.body().querySelector('[data-action="go"]').addEventListener('click', countdown);

  function countdown() {
    app.setPlaying?.(true);
    sfx.play('tap');
    let n = 3;
    const show = () => {
      if (!g.alive) return;
      if (n === 0) return begin();
      panel.render({ left: title, right: tHtml('blitz.ready'), back: '/flags/', body: `<div class="countdown" aria-live="assertive">${n}</div>`, turn: false });
      sfx.play('countdown', { step: n });
      n--;
      timer.delay(show, 650);
    };
    show();
  }

  function begin() {
    g.running = true;
    g.deadline = timer.now() + SECONDS * 1000;
    sfx.play('start');
    panel.render({
      left: title,
      right: place,
      back: '/flags/',
      body: `
        <div class="blitz-clock"><span id="bz-time">${decimal(SECONDS, 1)}</span><div class="timer-track"><i id="bz-bar"></i></div></div>
        <div class="blitz-stage" id="bz-stage"></div>`,
      cells: [
        { label: tHtml('blitz.cell.named'), id: 'bz-count', value: '0' },
        { label: tHtml('blitz.cell.streak'), id: 'bz-streak', value: '0' },
        { label: tHtml('blitz.cell.missed'), id: 'bz-miss', value: '0' },
      ],
    });
    next();
    clock();
  }

  function clock() {
    const step = () => {
      if (timer.paused || !g.alive || !g.running) return;
      const left = Math.max(0, g.deadline - timer.now());
      const time = document.getElementById('bz-time');
      const bar = document.getElementById('bz-bar');
      if (time) time.textContent = decimal(left / 1000, 1);
      if (bar) {
        bar.style.transform = `scaleX(${left / (SECONDS * 1000)})`;
        bar.parentElement.classList.toggle('is-low', left < 10000);
      }
      const sec = Math.ceil(left / 1000);
      if (left < 5000 && sec !== g.lastTick) { g.lastTick = sec; sfx.play('countdown', { step: sec }); }
      if (left <= 0) return end();
      g.raf = requestAnimationFrame(step);
    };
    g.raf = requestAnimationFrame(step);
  }

  function next() {
    const c = g.upcoming || draw(g.used);
    g.used.add(c.iso3);
    if (g.used.size >= list.length) g.used.clear();
    // Pick the following flag now and warm it, so the swap never flickers.
    g.upcoming = draw(new Set([...g.used, c.iso3]));
    new Image().src = g.upcoming.flag;
    const options = shuffle([c, ...distractors(c, flagged, 3)]);
    g.round = { c, options };
    g.t0 = timer.now();
    g.locked = false;
    const stage = document.getElementById('bz-stage');
    if (!stage) return;
    stage.innerHTML = `
      <div class="flag-frame flag-frame--blitz"><img src="${esc(c.flag)}" alt="${tEsc('play.flag.alt')}" width="400" height="300"></div>
      <div class="options">${options.map((o, i) => `<button class="opt" type="button" data-iso="${o.iso3}"><span class="keycap">${i + 1}</span><span>${esc(countryName(o))}</span></button>`).join('')}</div>`;
    stage.classList.remove('is-in');
    void stage.offsetWidth;
    stage.classList.add('is-in');
    stage.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => answer(b.dataset.iso)));
  }

  function answer(iso3) {
    if (timer.paused || !g.running || g.locked) return;
    g.locked = true;
    const { c } = g.round;
    const ms = timer.now() - g.t0;
    const correct = iso3 === c.iso3;
    const stage = document.getElementById('bz-stage');
    stage?.querySelectorAll('.opt').forEach((b) => {
      b.disabled = true;
      if (b.dataset.iso === c.iso3) b.classList.add('is-right');
      else if (b.dataset.iso === iso3) b.classList.add('is-wrong');
    });
    const surveyed = progress.answer(c.iso3, correct, ms);
    if (surveyed.newlySurveyed) g.newlySurveyed++;
    if (correct) {
      g.count++;
      g.streak++;
      g.bestStreak = Math.max(g.bestStreak, g.streak);
      sfx.play('correct', { intensity: 0.45 + Math.min(0.5, g.streak / 20) });
      if (g.streak >= 3) sfx.play('streak', { step: Math.min(10, g.streak - 2) });
      streakBanner(g.streak);
      globe.highlight(c.iso3, 'correct');
      // Turn the globe toward each named flag without zooming in, so the lit countries add up.
      globe.flyTo({ latLng: c.labelLatLng, distance: g.dist || globe.getView?.().distance }, { duration: 650 });
    } else {
      g.misses++;
      g.streak = 0;
      g.deadline -= PENALTY;
      sfx.play('miss');
      flash('miss');
      scorePop(globe, null, t('blitz.penalty'), 'miss');
      navigator.vibrate?.([10, 40, 10]);
    }
    g.results.push({ iso3: c.iso3, sub: 'flagblitz', points: correct ? 1 : 0, grade: correct ? 'perfect' : 'miss', ms, correct, pickedIso: iso3 });
    const unlocked = evaluate({ type: 'answer', correct, streak: g.streak, ms, mode: 'flagblitz', km: Infinity, iso3: c.iso3 }, progress.get(), data, progress.unlock);
    unlocked.forEach((m, i) => setTimeout(() => app.toastMedal(m), 300 + i * 900));
    panel.cell('bz-count', fmt(g.count));
    panel.cell('bz-streak', fmt(g.streak));
    panel.cell('bz-miss', fmt(g.misses));
    timer.delay(() => g.running && next(), correct ? 260 : 750);
  }

  function end() {
    g.running = false;
    app.setPlaying?.(false);
    cancelAnimationFrame(g.raf);
    sfx.play('finish');
    const { isRecord, prev } = progress.finishGame(recordKey('flagblitz', region), g.count, g.bestStreak);
    const body = showResults(app, {
      mode: 'flagblitz',
      region, difficulty,
      before: surveyBefore,
      results: g.results,
      count: g.count,
      bestStreak: g.bestStreak,
      newlySurveyed: g.newlySurveyed,
      title,
      right: tHtml('blitz.timesUp', { region, regionName: regionName(region) }),
      score: g.count,
      scoreLabel: tHtml('blitz.score', { count: g.count, score: fmt(g.count) }),
      isRecord,
      prev,
      line: [
        tHtml('blitz.line', { named: g.count, missed: g.misses, seconds: g.misses * 3 }),
        isRecord && prev ? tHtml('results.previousBest', { score: fmt(prev) }) : '',
        g.newlySurveyed ? tHtml('blitz.newOnMap', { count: g.newlySurveyed }) : '',
      ].filter(Boolean).join(' '),
      primary: `<button class="btn btn--primary" type="button" data-action="again">${icon.replay}${tHtml('blitz.again')}</button>`,
      backHref: '/flags/',
      backLabel: t('common.otherModes'),
    });
    body.querySelector('[data-action="again"]')?.addEventListener('click', () => {
      sfx.play('tap');
      app.restart();
    });
  }

  function onKey(e) {
    if (timer.paused) return;
    if (g.running && /^[1-4]$/.test(e.key) && g.round) {
      const o = g.round.options[Number(e.key) - 1];
      if (o) answer(o.iso3);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (!e.repeat) go('/flags/');
    }
  }
  window.addEventListener('keydown', onKey);

  return {
    pause() {
      timer.pause();
      cancelAnimationFrame(g.raf);
    },
    resume() {
      if (!timer.paused || !g.alive) return;
      timer.resume();
      if (g.running) clock();
    },
    stop() {
      g.alive = false;
      g.running = false;
      timer.stop();
      app.setPlaying?.(false);
      cancelAnimationFrame(g.raf);
      window.removeEventListener('keydown', onKey);
    },
  };
}
