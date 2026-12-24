// Boot: data, globe, sound, router, and the sheet's live margins.
import { loadData } from './data.js';
import { Globe } from './globe/globe.js';
import { sfx } from './sfx.js';
import { progress, surveyMap } from './game/progress.js';
import { shareGrid, expeditionNumber } from './game/daily.js';
import { panel } from './ui/panel.js';
import { $, esc, medalSvg } from './ui/dom.js';
import { showHome } from './ui/home.js';
import { startGame } from './ui/play.js';
import { startBlitz } from './ui/blitz.js';
import { showChooser } from './ui/chooser.js';
import { startAtlas } from './ui/atlas.js';
import { showMedals, showAbout } from './ui/pages.js';
import { setNavigator } from './ui/nav.js';
import { initQuitGuard } from './ui/quit.js';
import { syncAppBanner } from './ui/appBanner.js';
import { createCompass } from './ui/compass.js';
import { slugOf } from './ui/facts.js';
import { showCourse, showCourseRegion, startLesson, startReview } from './ui/learn.js';
import { buildCourse } from './game/course.js';
import { decodeChallenge } from './game/challenge.js';
import { CHALLENGE_MODES } from './game/modes.js';
import { setUnits, getUnits, toUnit, fromUnit } from './game/geo.js';
import { buildRoutes, SITE, resolve, fromHash, playPath } from './routes.js';
import { localiseShell, initLanguagePicker } from './ui/shell.js';
import { t, tHtml, catalog, locale, href, barePath, splitLocale, localePath, LOCALES, DEFAULT_LOCALE, int, decimal, lengthLabel, countryName } from './i18n/index.js';

const stage = $('#globe-stage');

// The page around the title block speaks the language of the address before anything else is drawn.
localiseShell();
const languagePicker = initLanguagePicker();

// While the globe loads, the page stays as it was pre-rendered (its heading, introduction and links), with one
// status line under the heading. A search engine that renders the page before the globe is ready, or in a
// browser where it cannot start, still reads the whole page instead of a loading or error screen.
const shell = document.querySelector('#panel .seo-shell');
const openingHome = shell && panel.el.dataset.tone === 'home';
panel.keepIntro(shell);
const bootStatus = (html) => {
  const old = document.querySelector('#panel .boot-status');
  if (old) old.outerHTML = html;
  else shell.querySelector('h1').insertAdjacentHTML('afterend', html);
};
if (shell?.querySelector('h1')) {
  bootStatus(`<p class="hint boot-status" role="status">${tHtml('boot.loading')}</p>`);
} else {
  panel.render({
    left: panel.introTitle() || tHtml('shell.wordmark'),
    right: tHtml('boot.right'),
    body: `<p class="lede">${tHtml('boot.loading')}</p>`,
    turn: false,
    hold: true,
  });
}

let data;
let globe;
try {
  data = await loadData();
  globe = new Globe(stage, { data, quality: 'auto', assetBase: '/', text: t, nameOf: countryName, intro: !openingHome });
  await globe.ready;
} catch (err) {
  console.error(err);
  $('#globe-fallback').hidden = false;
  const failed = `<p class="verdict">${tHtml(data ? 'boot.failed.globe' : 'boot.failed.data')}</p><p class="hint">${tHtml('boot.failed.hint')}</p>`;
  if (document.querySelector('#panel .seo-shell h1')) {
    bootStatus(`<div class="boot-status" role="status">${failed}</div>`);
  } else {
    panel.render({ left: panel.introTitle() || tHtml('shell.wordmark'), right: tHtml('boot.failed.right'), body: failed });
  }
  throw err;
}

// ---------- Sound ----------

const settings = progress.get().settings;
sfx.setVolume(settings.volume);
sfx.setEnabled(settings.sound);
const soundBtn = $('#sound-btn');
const syncSound = () => {
  const on = progress.setting('sound');
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.setAttribute('aria-label', t(on ? 'sound.on' : 'sound.off'));
};
syncSound();
soundBtn.addEventListener('click', () => {
  progress.setting('sound', !progress.setting('sound'));
  sfx.setEnabled(progress.setting('sound'));
  syncSound();
  sfx.play('tap');
});
const unlock = () => sfx.unlock();
window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });

// ---------- Survey meter and globe tint ----------

const isoList = data.sovereign.map((c) => c.iso3);
$('#meter-total').textContent = isoList.length;
function syncMeter() {
  const n = progress.surveyedCount(isoList);
  $('#meter-count').textContent = n;
  $('#meter-bar').style.setProperty('--fill', `${(n / isoList.length) * 100}%`);
}
syncMeter();
progress.onChange(syncMeter);

function applySurvey(force = false) {
  const m = surveyMap(progress.get());
  const any = Object.values(m).some((v) => v > 0);
  globe.setSurveyed(any || force ? m : null);
}

// ---------- Units: kilometres, or miles where people think in them ----------
// Miles are the default only on the English pages for a browser set to a mile-using locale: someone reading the
// German, Spanish, Portuguese or French version gets kilometres unless they switch on the scale bar.

const MILE_LOCALES = /^en-(US|LR)\b|^my\b/;
setUnits(progress.setting('units') || (locale === DEFAULT_LOCALE && MILE_LOCALES.test(navigator.language || '') ? 'mi' : 'km'));

// ---------- Margins: coordinates, scale bar, map scale ----------

const coordTL = $('[data-coord="tl"]');
const coordBR = $('[data-coord="br"]');
const fmtLat = (v) => `${decimal(Math.abs(v), 2)}°${t(v >= 0 ? 'compass.n' : 'compass.s')}`;
const fmtLng = (v) => `${decimal(Math.abs(v), 2)}°${t(v >= 0 ? 'compass.e' : 'compass.w')}`;
const NICE = [1, 2, 5, 10, 20, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
function onView(v) {
  if (!v?.center) return;
  // The legend only shows once you're zoomed in; at the overview it would sit on the globe's ring.
  document.body.classList.toggle('is-overview', v.distance >= globe.overviewDistance() * 0.8);
  const [lat, lng] = v.center;
  coordTL.textContent = `${fmtLat(lat)} ${fmtLng(lng)}`;
  coordBR.textContent = t('margin.centre', { coords: `${fmtLat(lat)} ${fmtLng(lng)}` });
  if (v.kmPerPx) {
    const target = toUnit(v.kmPerPx * 120);
    const len = NICE.reduce((best, n) => (Math.abs(n - target) < Math.abs(best - target) ? n : best), NICE[0]);
    $('#scalebar-bar').style.setProperty('--bar', `${Math.round(fromUnit(len) / v.kmPerPx)}px`);
    $('#scalebar-km').textContent = lengthLabel(len);
    const denom = (v.kmPerPx * 1e6) / 0.2646; // CSS px is 0.2646 mm
    const rounded = Number(denom.toPrecision(2));
    // A representative fraction is written the same way on every map sheet: thousands set off by a thin space.
    $('#map-scale').textContent = `1 : ${rounded.toLocaleString('en-GB').replace(/,/g, ' ')}`;
  }
}
globe.on('view', onView);
if (globe.getView) onView(globe.getView());

// The scale bar is the units switch: press it to read distances in miles or kilometres.
const unitsBtn = $('#units-btn');
function syncUnits() {
  unitsBtn?.setAttribute('aria-label', t(getUnits() === 'mi' ? 'units.mi' : 'units.km'));
  if (globe.getView) onView(globe.getView());
}
function switchUnits() {
  setUnits(getUnits() === 'mi' ? 'km' : 'mi');
  progress.setting('units', getUnits());
  sfx.play('tap');
  syncUnits();
}
unitsBtn?.addEventListener('click', switchUnits);
syncUnits();

// The home poster already shows the fitted globe. Replace it in place, then
// keep the normal camera transitions when moving from one screen to another.
let firstFit = !!openingHome;
panel.onResize((offset) => {
  globe.setViewOffset(offset, { animate: !firstFit });
  firstFit = false;
});

// Hover cursor
globe.on('hover', ({ iso3 }) => {
  stage.classList.toggle('is-hovering', !!iso3);
  if (iso3) sfx.play('hover');
});

// ---------- Toasts ----------

const toasts = $('#toasts');
function toastMedal(m) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `${medalSvg(false)}<div><b>${tHtml('toast.medal')}</b><span>${tHtml(`medal.${m.id}.name`)}</span></div>`;
  toasts.append(toast);
  setTimeout(() => toast.classList.add('is-out'), 3600);
  setTimeout(() => toast.remove(), 4100);
}
function toastText(text, label = t('toast.copied')) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `${medalSvg(false)}<div><b>${esc(label)}</b><span>${esc(text)}</span></div>`;
  toasts.append(toast);
  setTimeout(() => toast.classList.add('is-out'), 2600);
  setTimeout(() => toast.remove(), 3100);
}

async function shareDaily(date) {
  const entry = progress.get().daily[date];
  if (!entry) return;
  // The link in the message opens the daily in the language it was played in.
  const text = t('daily.share', { number: expeditionNumber(date), score: int(entry.score), max: int(5000), grid: shareGrid(entry.grades), url: SITE + href('/daily/') });
  sfx.play('tap');
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      toastText(t('toast.resultCopied'));
    }
  } catch {
    /* share sheet dismissed */
  }
}

// Share sheet on phones, clipboard elsewhere.
async function share({ text, url, copied = t('toast.linkCopied') }) {
  sfx.play('tap');
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text, url });
    else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toastText(copied);
    }
  } catch {
    /* share sheet dismissed, or the clipboard is blocked */
  }
}

// Screen readers hear each verdict; the title block itself is replaced too often to be a live region.
const live = $('#live');
function announce(text) {
  if (!live || !text) return;
  live.textContent = '';
  requestAnimationFrame(() => { live.textContent = text.replace(/\s+/g, ' ').trim(); });
}

// ---------- Router ----------

const course = buildCourse(data.countries, catalog);
let active = null;
const quit = initQuitGuard(() => active);
const app = {
  data, globe, sfx, panel, course, applySurvey, toastMedal, toastText, shareDaily, share, announce, switchUnits,
  setPlaying: quit.setPlaying,
  restart: () => route(true),
  // Paths handed around inside the game carry no language; navigate() and href() add it.
  go: (p) => navigate(p),
  // A screen that rewrites the address itself (the atlas) says so, and the language links follow.
  onAddress: () => languagePicker.sync(),
  // A session that has no URL of its own (practising the misses of the game just played).
  runSession(opts) {
    active?.stop?.();
    active = startGame(app, opts);
  },
};
app.compass = createCompass(app);
if (new URLSearchParams(location.search).has('debug')) window.__ws = app;

// Real paths (/play/find/, /atlas/lithuania/) so every screen has its own indexable URL.
// Old hash links (#/play/find) are rewritten to their path on load.
const isoBySlug = new Map(data.countries.map((c) => [slugOf(c.name), c.iso3]));
const slugByIso = new Map(data.countries.map((c) => [c.iso3, slugOf(c.name)]));
const ROUTE_META = new Map(buildRoutes(catalog).map((r) => [r.path, r]));
const ROUTE_BY_PATH_GET = (p) => ROUTE_META.get(p);

function route(force = false) {
  // The language prefix is not part of the route: /de/play/find/ is the route /play/find/.
  const r = resolve(barePath());
  const params = new URLSearchParams(location.search);
  active?.stop?.();
  active = null;
  const section = r.path.split('/').filter(Boolean)[0] || '';
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === section) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (r.unknown && barePath() !== '/') history.replaceState(history.state, '', href('/'));

  const s = progress.get().settings;
  let region = r.region || params.get('region') || s.region;
  let difficulty = params.get('difficulty') || s.difficulty;
  // A saved region shows in the address, so the page you share is the page you played.
  const regional = (r.view === 'play' || r.view === 'blitz') && r.mode !== 'higherlower' && r.mode !== 'lookalikes';
  if (regional && !r.region && region !== 'World' && !params.has('c')) {
    const path = playPath(r.mode, region);
    history.replaceState(history.state, '', href(path));
    Object.assign(r, resolve(path));
  }
  const lesson = r.view === 'lesson' ? course.bySlug.get(r.slug) : null;
  setHead(r, lesson);
  languagePicker.sync();
  syncAppBanner(r.view, toasts);

  // ?c=… is a challenge: the same countries and options as the game it came from, and its score to beat.
  const challenge = r.view === 'play' && CHALLENGE_MODES.includes(r.mode) ? decodeChallenge(params.get('c'), data) : null;
  if (r.view === 'blitz') {
    active = startBlitz(app, { region, difficulty });
  } else if (challenge) {
    difficulty = challenge.difficulty;
    active = startGame(app, {
      mode: r.mode, region, difficulty,
      session: {
        kind: 'challenge', seed: challenge.seed, beat: challenge.beat,
        script: challenge.iso3s.map((iso3) => ({ mode: r.mode, iso3 })),
        sideLabel: t('challenge.beat', { score: int(challenge.beat) }),
      },
    });
  } else if (r.view === 'play') {
    active = startGame(app, { mode: r.mode, region, difficulty, preset: r.preset });
  } else if (r.view === 'learn') {
    if (r.region) showCourseRegion(app, r.region);
    else showCourse(app);
  } else if (r.view === 'lesson') {
    if (!lesson) return navigate('/learn/', { replace: true });
    active = startLesson(app, lesson);
  } else if (r.view === 'review') {
    active = startReview(app);
  } else if (r.view === 'chooser') {
    showChooser(app, r.which);
  } else if (r.view === 'daily') {
    const done = progress.get().daily[new Date().toISOString().slice(0, 10)];
    if (done && !force) return navigate('/', { replace: true });
    active = startGame(app, { mode: 'daily', region: 'World', difficulty: 'normal' });
  } else if (r.view === 'atlas') {
    active = startAtlas(app, r.slug ? isoBySlug.get(r.slug) : null);
  } else if (r.view === 'medals') {
    showMedals(app);
  } else if (r.view === 'about') {
    showAbout(app);
  } else {
    active = showHome(app, { turn: !shell?.isConnected });
  }
}

// Title, description and canonical follow the route, so a rendered page matches its pre-built shell.
// The canonical is the page in its own language; the alternates, where a shell carries them, name the
// same route in every language, with English as the default.
const headDesc = document.querySelector('meta[name="description"]');
const headCanon = document.querySelector('link[rel="canonical"]');
const headAlternates = [...document.querySelectorAll('link[rel="alternate"][hreflang]')];
function setHead(r, lesson) {
  const base = ROUTE_BY_PATH_GET(r.canonical || r.path) || ROUTE_BY_PATH_GET('/');
  let title = base.title;
  let desc = base.description;
  let canon = r.canonical || r.path;
  if (lesson) {
    title = t('route.lesson.title', { name: lesson.name, count: lesson.iso3.length });
    desc = t('route.lesson.description', { number: lesson.number, countries: lesson.iso3.map((iso) => countryName(data.get(iso))) });
    canon = lesson.path;
  }
  document.title = title;
  if (r.view === 'atlas') return;
  if (headDesc) headDesc.setAttribute('content', desc);
  if (headCanon) headCanon.setAttribute('href', SITE + href(canon));
  for (const link of headAlternates) {
    const lang = LOCALES.includes(link.hreflang) ? link.hreflang : DEFAULT_LOCALE;
    link.setAttribute('href', SITE + localePath(lang, canon));
  }
}

// `path` is a route without its language; the address gets the active language's prefix.
function navigate(path, { replace = false } = {}) {
  const url = new URL(href(path), location.origin);
  const to = url.pathname + url.search + url.hash;
  const from = location.pathname + location.search + location.hash;
  const exiting = quit.playing;
  quit.request(() => {
    // Return to the existing menu when possible. A confirmed quit shouldn't
    // leave a fresh copy of the abandoned game one Back tap away.
    if (exiting && history.state?.from === to) return history.back();
    if (to !== from) {
      if (replace || exiting) history.replaceState(history.state, '', to);
      else history.pushState({ surveyIndex: (history.state?.surveyIndex ?? 0) + 1, from }, '', to);
    }
    route();
  });
}
setNavigator(navigate);

// Same-origin links into the game are handled here; /countries/ pages and files load normally, and so
// does a link to another language (the picker): the catalog is chosen when the page loads.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
  const url = new URL(a.href, location.href);
  const to = splitLocale(url.pathname);
  if (url.origin !== location.origin || to.locale !== locale || to.path.startsWith('/countries/') ||
      /\.[a-z0-9]+$/i.test(to.path) || (resolve(to.path).unknown && to.path !== '/')) {
    // The country entry on a reveal opens a separate document.
    if (quit.playing) {
      e.preventDefault();
      quit.request(() => {
        active?.stop?.();
        window.addEventListener('pageshow', (event) => { if (event.persisted) route(); }, { once: true });
        location.assign(url.href);
      });
    }
    return;
  }
  e.preventDefault();
  // The atlas keeps the region it shows after the #. Elsewhere a hash is not part of the route.
  navigate(to.path + url.search + (to.path === '/atlas/' ? url.hash : ''));
});

// ---------- Offline and install ----------

// The service worker keeps a copy of the game so it starts without a connection after one visit.
// It is built into dist/ (tools/sw); the source folder has none, and a failed registration is harmless.
if ('serviceWorker' in navigator && window.isSecureContext && !new URLSearchParams(location.search).has('debug')) {
  setTimeout(() => navigator.serviceWorker.register('/sw.js').catch(() => {}), 2500);
}
// Browsers that can install the game say so; the home sheet then shows an Install link.
let installEvent = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  document.body.classList.add('can-install');
});
window.addEventListener('appinstalled', () => document.body.classList.remove('can-install'));
app.install = async () => {
  if (!installEvent) return;
  installEvent.prompt();
  await installEvent.userChoice.catch(() => {});
  installEvent = null;
  document.body.classList.remove('can-install');
};

window.addEventListener('popstate', () => {
  if (!quit.traverse()) route();
});
if (location.hash.startsWith('#/')) {
  const path = fromHash(location.hash, (iso) => slugByIso.get(iso.toUpperCase()));
  history.replaceState(null, '', href(path || '/'));
}
route();
