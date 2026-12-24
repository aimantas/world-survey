// The results sheet: a survey report with a rank stamp, the round list and the route drawn on the globe.
import { distanceKm } from '../game/geo.js';
import { progress, surveyMap } from '../game/progress.js';
import { completion } from '../game/questions.js';
import { playPath } from '../routes.js';
import { esc, fmt, icon, markSvg, medalSvg } from './dom.js';
import { MODES, difficultyLabel, statLabel } from './text.js';
import { t, tHtml, href, distance, decimal, countryName, regionName } from '../i18n/index.js';

export function rankFor({ mode, results, bestStreak, count }) {
  let level;
  if (mode === 'flagblitz') level = [6, 12, 20, 30].filter((n) => count >= n).length;
  else if (mode === 'higherlower' || mode === 'streak') level = [3, 8, 15, 25].filter((n) => bestStreak >= n).length;
  else {
    const acc = results.length ? results.filter((r) => r.correct).length / results.length : 0;
    level = [0.4, 0.6, 0.8, 1].filter((t) => acc >= t).length;
  }
  return { level, name: t(`rank.${level}`) };
}

export function showResults(app, o) {
  const { globe, panel, data, sfx } = app;
  const { mode, results } = o;
  const rank = rankFor({ mode, results, bestStreak: o.bestStreak, count: o.count });
  const done = completion(data.sovereign, progress.get(), o.region, o.difficulty, mode);
  let banner = '';
  let primary = o.primary;
  if (done) {
    const world = done.region === 'World';
    const heading = world ? t('medal.survey195.name') : regionName(done.region);
    const caption = t(world ? 'meter.label' : 'medal.region.name');
    const total = fmt(done.total);
    banner = `<div class="survey-finish" role="status">${medalSvg()}
      <div><small>${esc(caption)}</small><strong>${esc(heading)}</strong></div>
      <b>${total}/${total}</b></div>`;
    const { next } = done;
    const challenge = next.mode === mode ? difficultyLabel(next.difficulty) : MODES[next.mode].name;
    const label = world ? `${regionName('World')} · ${challenge}` : `${t('common.next')} · ${regionName(next.region)}`;
    primary = `<button class="btn btn--primary" type="button" data-action="continue">${esc(label)}${icon.next}</button>
      <button class="btn" type="button" data-action="again">${icon.replay}${tHtml('results.playAgain')}</button>`;
  }

  // The route: every round's country lit on the globe, joined in the order you played them.
  globe.clearMarks();
  globe.clearHighlights();
  globe.showLabels(null);
  const stops = results.map((r) => data.get(r.iso3)).filter((c) => c?.labelLatLng);
  for (const r of results) globe.highlight(r.iso3, r.correct ? 'correct' : 'wrong');
  // Join neighbouring stops only: long hops arc off the disc and clutter the sheet.
  if (mode !== 'flagblitz') {
    stops.slice(0, 12).forEach((c, i) => {
      if (i > 0 && distanceKm(stops[i - 1].labelLatLng, c.labelLatLng) < 4500) {
        setTimeout(() => {
          if (hero?.isConnected) globe.drawArc(stops[i - 1].labelLatLng, c.labelLatLng, { duration: 380 });
        }, 260 + i * 140);
      }
    });
  }
  // Print the map: start from how it looked before the game, then let the new countries colour in.
  // Each newly surveyed country prints in turn, in the order you played them.
  const before = { ...(o.before || {}) };
  globe.setSurveyed(before, { animate: false });
  const after = surveyMap(progress.get());
  const order = [...new Set(results.map((r) => r.iso3))].filter((iso) => (after[iso] ?? 0) !== (before[iso] ?? 0));
  const map = { ...before };
  order.forEach((iso, i) => setTimeout(() => {
    if (!hero?.isConnected) return;
    map[iso] = after[iso];
    globe.setSurveyed({ ...map }, { animate: true });
  }, 650 + i * 160));
  // Face the part of the world you played in.
  if (stops.length) {
    let x = 0, y = 0, z = 0;
    for (const c of stops) {
      const la = (c.labelLatLng[0] * Math.PI) / 180;
      const lo = (c.labelLatLng[1] * Math.PI) / 180;
      x += Math.cos(la) * Math.cos(lo); y += Math.cos(la) * Math.sin(lo); z += Math.sin(la);
    }
    const lat = (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI;
    const lng = (Math.atan2(y, x) * 180) / Math.PI;
    globe.flyTo({ latLng: [Math.max(-50, Math.min(60, lat)), lng], distance: globe.overviewDistance() }, { duration: 1200 });
  } else globe.overview({ duration: 1200 });

  const times = results.map((r) => r.ms).filter((ms) => ms != null && ms < 60000);
  const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : null;
  const kms = results.map((r) => r.km).filter((k) => k != null && k > 0);
  const extra = [];
  // The average keeps its number and unit on one line.
  if (kms.length) extra.push(tHtml(mode === 'capitals' ? 'results.avgDistance' : 'results.avgMiss', { distance: distance(kms.reduce((a, b) => a + b, 0) / kms.length).replace(' ', '\u00a0') }));
  else if (avg != null) extra.push(tHtml('results.avgAnswer', { seconds: decimal(avg / 1000, 1) }));
  if (o.bestStreak >= 2 && mode !== 'higherlower') extra.push(tHtml('results.bestStreak', { streak: fmt(o.bestStreak) }));

  const rows = results
    .map((x) => {
      const c = data.get(x.iso3);
      const other = data.get(x.other);
      const sub = x.sub === 'higherlower' ? tHtml('results.row.higherlower', { measure: statLabel(x.stat), country: countryName(other), iso3: other?.iso3 }) : esc(MODES[x.sub]?.name || '');
      const flag = c.flag ? `<img class="r-flag" src="${esc(c.flag)}" alt="" width="28" height="21" loading="lazy">` : '<span class="r-flag"></span>';
      const pts = x.sub === 'higherlower' || mode === 'flagblitz' ? '' : `+${fmt(x.points)}`;
      return `<li><button type="button" data-fly="${x.iso3}">${markSvg(x.grade)}${flag}<span>${esc(countryName(c))} <span class="r-sub">· ${sub}${x.retry ? ` · ${tHtml('results.row.secondTry')}` : ''}${x.km ? ` · ${esc(distance(x.km))}` : ''}</span></span><span class="r-pts">${pts}</span></button></li>`;
    })
    .join('');

  panel.render({
    left: o.title,
    right: o.right,
    back: o.back || '/',
    tone: 'results',
    body: `
      ${banner || `<span class="stamp stamp--rank stamp--r${rank.level}">${esc(rank.name)}</span>`}
      <div class="summary-score"><div class="points points--hero" data-count="${o.score}">${o.scoreLabel}</div>${done ? `<span class="field-label">${esc(rank.name)}</span>` : ''}${o.isRecord && o.prev ? `<span class="record-flag">${tHtml('results.newBest')}</span>` : ''}</div>
      <p class="verdict">${o.line} ${extra.join(' ')}</p>
      <ul class="rounds">${rows}</ul>
      ${o.link ? `<p class="results-link">${o.link}</p>` : ''}
      ${done && o.secondary ? `<div class="btn-row">${o.secondary}</div>` : ''}
      <div class="btn-row btn-row--sticky${done ? ' survey-actions' : ''}">
        ${primary}${done ? '' : o.secondary || ''}
        <a class="btn" href="${esc(href(o.backHref || '/'))}">${esc(o.backLabel || t('common.sheetIndex'))}</a>
      </div>`,
  });

  // Count the hero score up from zero.
  const hero = panel.body().querySelector('.points--hero');
  if (done) {
    panel.body().querySelector('[data-action="continue"]').addEventListener('click', () => {
      sfx.play('tap');
      const { mode, region, difficulty } = done.next;
      progress.setting('region', region);
      progress.setting('difficulty', difficulty);
      app.go(playPath(mode, region));
    });
  }
  const target = Number(hero?.dataset.count || 0);
  if (hero && target > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const label = o.scoreLabel;
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 900);
      const e = 1 - Math.pow(1 - k, 4);
      hero.textContent = k < 1 ? fmt(target * e) : '';
      if (k < 1) requestAnimationFrame(step);
      else hero.innerHTML = label;
    };
    requestAnimationFrame(step);
  }

  panel.body().querySelectorAll('[data-fly]').forEach((b) =>
    b.addEventListener('click', () => {
      sfx.play('tap');
      globe.flyTo({ iso3: b.dataset.fly }, { duration: 900 });
      globe.showLabels([{ iso3: b.dataset.fly, text: countryName(data.get(b.dataset.fly)) }]);
    }),
  );
  return panel.body();
}

