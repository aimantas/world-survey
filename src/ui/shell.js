// The static part of the page (index.html) in the page's language: the masthead, the margins, the links,
// and the language picker. The title block is rendered by each screen; this is everything around it.
//
// index.html marks its text for this module and for the page builders:
//   data-i18n="key"        the element's text
//   data-i18n-label="key"  its aria-label
import { t, href, locale, splitLocale, localePath, barePath, LOCALES } from '../i18n/index.js';

const LANG_KEY = 'geo-survey:lang';

// Replace an element's own text and keep its child elements (a legend row is a drawing plus a word).
function setText(el, text) {
  const own = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.nodeValue.trim());
  if (own.length) own[own.length - 1].nodeValue = text;
  else el.append(text);
}

export function localiseShell(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) setText(el, t(el.dataset.i18n));
  for (const el of root.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  // Links written into the page stay in the page's language. A shell that was pre-rendered for this
  // language already carries the prefix, so strip before adding.
  for (const a of root.querySelectorAll('.masthead a[href^="/"]:not([hreflang])')) a.setAttribute('href', href(splitLocale(a.getAttribute('href')).path));
}

// The picker: a button with the current language's code that opens the links, one per language. They are real links
// to the same screen in each language, so choosing one is a page load; nothing is ever redirected.
export function initLanguagePicker() {
  const menu = document.getElementById('lang-menu');
  if (!menu) return { sync() {} };
  const button = menu.querySelector('summary');
  const links = [...menu.querySelectorAll('a[hreflang]')].filter((a) => LOCALES.includes(a.hreflang));
  const code = menu.querySelector('.lang__code');
  if (code) code.textContent = locale.toUpperCase();

  // Point every link at the screen that is showing now, query included (a challenge stays a challenge).
  function sync() {
    const here = barePath() + location.search;
    for (const a of links) {
      a.setAttribute('href', localePath(a.hreflang, here));
      if (a.hreflang === locale) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  }
  const close = (refocus = false) => {
    if (!menu.open) return;
    menu.open = false;
    if (refocus) button.focus();
  };

  const masthead = menu.closest('.masthead');
  menu.addEventListener('toggle', () => {
    if (menu.open) sync();
    // An open list lies over the title block, which otherwise shares the masthead's layer.
    masthead?.classList.toggle('has-menu', menu.open);
  });
  for (const a of links) {
    a.addEventListener('click', () => {
      // Remembered for whoever asks later; the address alone decides the language.
      try { localStorage.setItem(LANG_KEY, a.hreflang); } catch { /* storage unavailable */ }
      if (a.hreflang === locale) close();
    });
  }
  // Keys pressed inside the picker are its own: the game's shortcuts (Enter for Next, 1 to 4, Escape for
  // back) must not fire behind an open menu.
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close(true);
    e.stopPropagation();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    e.stopPropagation();
    close(true);
  }, true);
  // A tap outside closes the list and does nothing else: it must not answer the round on the globe or
  // press the button under it.
  let dismissedAt = null;
  document.addEventListener('pointerdown', (e) => {
    dismissedAt = null;
    if (!menu.open || menu.contains(e.target)) return;
    close();
    dismissedAt = performance.now();
    if (e.target.closest?.('#globe-stage')) e.stopPropagation();
  }, true);
  document.addEventListener('click', (e) => {
    // Only the click that belongs to the dismissing tap is swallowed.
    const mine = dismissedAt != null && performance.now() - dismissedAt < 700;
    dismissedAt = null;
    if (!mine || menu.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  menu.addEventListener('focusout', (e) => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) close(); });

  sync();
  return { sync };
}
