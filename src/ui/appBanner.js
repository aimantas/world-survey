// The iPhone app card: a small note under the masthead that the game is on the App Store.
// It shows on browsing screens only (never over a round), skips Android, and once closed (or its link used)
// stays away for seven days. The App Store link without a country picks the visitor's own storefront.
import { tHtml, tEsc } from '../i18n/index.js';

export const APP_STORE_URL = 'https://geography.aimantas.com/app/';

const KEY = 'ws.appBanner.closedAt';
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const DELAY_MS = 2500;
// Home has its own persistent store badge in the footer.
const QUIET_VIEWS = new Set(['home', 'play', 'blitz', 'lesson', 'review', 'daily']);

const MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#a9d2e4" stroke="#1b232b" stroke-width="1.6"/><path d="M1.5 12h21M12 1.5c-3 2.7-4.4 6.2-4.4 10.5s1.4 7.8 4.4 10.5M12 1.5c3 2.7 4.4 6.2 4.4 10.5s-1.4 7.8-4.4 10.5" fill="none" stroke="#1b232b" stroke-width="1"/><path d="M12 7.2l4.3 7.6H7.7z" fill="#c3177b"/></svg>';

const APPLE = '<svg class="store-badge__logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';

// The App Store badge, drawn in place (no request to Apple): logo, "Download on the" in the page's language, App Store.
export const storeBadge = (cls = '') =>
  `<span class="store-badge ${cls}">${APPLE}<span class="store-badge__text"><small>${tHtml('appBanner.badge')}</small><strong>App Store</strong></span></span>`;

let el = null;
let timer = null;

function snoozed() {
  try {
    const at = Number(localStorage.getItem(KEY));
    return at > 0 && Date.now() - at < SNOOZE_MS;
  } catch {
    return false;
  }
}

function snooze() {
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch { /* private mode: it simply shows again next visit */ }
}

const eligible = () => !/Android/i.test(navigator.userAgent) && !snoozed() && !new URLSearchParams(location.search).has('noapp');

function hide() {
  if (!el) return;
  const card = el;
  el = null;
  card.classList.add('is-out');
  setTimeout(() => card.remove(), 400);
}

function show(host) {
  el = document.createElement('aside');
  el.className = 'toast app-card';
  el.setAttribute('aria-label', tEsc('appBanner.label'));
  el.innerHTML = `${MARK}<div>
    <b>${tHtml('appBanner.kicker')}</b>
    <span>${tHtml('appBanner.title')}</span>
    <a class="app-card__cta" href="${APP_STORE_URL}" target="_blank" rel="noopener" aria-label="${tEsc('appBanner.cta')}">${storeBadge()}</a>
  </div>
  <button class="app-card__close" type="button" aria-label="${tEsc('appBanner.close')}">×</button>`;
  el.querySelector('.app-card__close').addEventListener('click', () => {
    snooze();
    window.plausible?.('App Banner Closed');
    hide();
  });
  el.querySelector('.app-card__cta').addEventListener('click', () => {
    snooze();
    window.plausible?.('App Store Click', { props: { from: 'banner' } });
    hide();
  });
  host.prepend(el);
}

// Called on every route change with the route's view.
export function syncAppBanner(view, host) {
  clearTimeout(timer);
  if (QUIET_VIEWS.has(view)) return hide();
  if (el || !host || !eligible()) return;
  timer = setTimeout(() => {
    if (!el && eligible()) show(host);
  }, DELAY_MS);
}
