// The title block: one ruled panel that every screen renders into.
// A render can "turn the sheet": the old panel fades off as a ghost while the new content settles in.
//
// Every screen has exactly one <h1>. By default it is the header's label ("Flag quiz", "Higher or lower");
// a screen whose title stands in its body (the atlas card, a lesson, a region of the course, the home
// sheet) passes heading: 'body' and writes that title as an <h1> itself (<h1 class="place">; the atlas card
// asks its question in a small <h1> over the name, "Where is Cuba?"). Search engines index
// the page as drawn by this code, not the pre-rendered HTML, so a screen without a heading has none.
//
// The page's introduction, pre-rendered for crawlers into this block (index.html's <section class="seo-shell">),
// is kept as a collapsed "About this page" note at the foot of every screen of that address, instead of
// being thrown away when the first screen draws.
import { esc, icon, isNarrow, reducedMotion } from './dom.js';
import { go } from './nav.js';
import { t, barePath } from '../i18n/index.js';

const el = document.getElementById('panel');
let sizeListener = null;
let note = null; // { path, html, title }: the introduction of the address the page was loaded at

function noteHtml() {
  if (!note || !note.html || barePath() !== note.path) return '';
  return `<details class="page-note"><summary>${esc(t('page.about'))}</summary>${note.html}</details>`;
}

function ghostOut() {
  if (!el.children.length || reducedMotion()) return;
  const r = el.getBoundingClientRect();
  const ghost = el.cloneNode(true);
  ghost.removeAttribute('id');
  ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  ghost.classList.add('tb-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  // The fading copy is a picture of the old screen: it must not add a second <h1> to the page.
  ghost.querySelectorAll('h1').forEach((h) => {
    const d = document.createElement('div');
    d.className = `${h.className} h1`.trim();
    if (h.getAttribute('style')) d.setAttribute('style', h.getAttribute('style'));
    d.innerHTML = h.innerHTML;
    h.replaceWith(d);
  });
  Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, bottom: 'auto', right: 'auto', maxHeight: 'none' });
  const body = ghost.querySelector('.tb-body');
  const oldBody = el.querySelector('.tb-body');
  if (body && oldBody) body.scrollTop = oldBody.scrollTop;
  el.parentNode.append(ghost);
  setTimeout(() => ghost.remove(), 320);
}

export const panel = {
  el,
  render({ left = '', right = '', back = null, body = '', cells = null, track = '', focus = false, turn = true, tone = '', heading = 'head', hold = false }) {
    if (turn) ghostOut();
    // hold: keep the block at its present height (the loading screen, drawn over the pre-rendered
    // introduction). Without it the block would shrink to one line and grow back when the first screen is
    // ready, two jumps of the whole panel that count as layout shift. The next render lets go.
    el.style.minHeight = hold && el.children.length ? `${el.getBoundingClientRect().height}px` : '';
    const label = back
      ? `<button class="tb-head__back" type="button" data-action="back" data-href="${esc(back)}">${icon.back}<span>${left}</span></button>`
      : `<span>${left}</span>`;
    const head = heading === 'head' ? `<h1 class="tb-head__title">${label}</h1>` : label;
    el.innerHTML = `
      <header class="tb-head">${head}<span class="tb-head__right">${right}</span></header>
      ${track}
      <div class="tb-body">${body}</div>
      ${cells ? `<dl class="tb-cells">${cells.map((c) => `<div class="tb-cell"><dt>${c.label}</dt><dd id="${c.id}">${c.value}</dd></div>`).join('')}</dl>` : ''}
      ${noteHtml()}`;
    el.dataset.tone = tone;
    if (turn && !reducedMotion()) {
      el.classList.remove('is-entering');
      void el.offsetWidth;
      el.classList.add('is-entering');
    }
    el.scrollTop = 0;
    if (focus) el.focus({ preventScroll: true });
    notify();
    markOverflow();
  },
  body() {
    return el.querySelector('.tb-body');
  },
  cell(id, html) {
    const d = el.querySelector(`#${id}`);
    if (d) d.innerHTML = html;
    return d;
  },
  onResize(fn) {
    sizeListener = fn;
  },
  // Keep the pre-rendered introduction of this address (call before the first render).
  keepIntro(shell) {
    if (!shell) return;
    // Everything but the heading: the introduction and the lists of links under it, so the page keeps the
    // links it was pre-rendered with once a screen replaces it.
    const html = [...shell.children].filter((n) => n.tagName !== 'H1' && !n.classList.contains('boot-status')).map((n) => n.outerHTML).join('');
    const title = shell.querySelector('h1')?.textContent.trim() || '';
    note = html || title ? { path: barePath(), html, title } : null;
  },
  // The pre-rendered page title, for the screens drawn before the game is ready (loading, or a globe that
  // failed): they then still carry the page's own heading instead of the wordmark.
  introTitle() {
    return note && barePath() === note.path ? esc(note.title) : '';
  },
};

el.addEventListener('click', (e) => {
  const back = e.target.closest('[data-action="back"]');
  if (back) go(back.dataset.href);
  const more = e.target.closest('[data-action="more-facts"]');
  if (more) {
    const open = more.previousElementSibling?.classList.toggle('is-open');
    more.setAttribute('aria-expanded', String(!!open));
    more.textContent = t(open ? 'facts.fewer' : 'facts.more');
  }
});
el.addEventListener('animationend', (e) => {
  if (e.target === el.querySelector('.tb-body > :last-child')) el.classList.remove('is-entering');
});

// The fade above an action row only shows when content actually scrolls under it.
function markOverflow() {
  const measure = () => {
    const b = el.querySelector('.tb-body');
    if (b) b.classList.toggle('is-overflowing', b.scrollHeight > b.clientHeight + 4);
  };
  requestAnimationFrame(measure);
  // Measure again once the entrance has settled: content sliding in reads as taller than it is.
  setTimeout(measure, 700);
}
window.addEventListener('resize', markOverflow);

// The globe centres itself in the part of the stage the panel leaves free.
function notify() {
  if (!sizeListener) return;
  requestAnimationFrame(() => {
    const stage = document.getElementById('globe-stage').getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (!el.children.length) return sizeListener({ x: 0, y: 0 });
    const cx = stage.left + stage.width / 2;
    const cy = stage.top + stage.height / 2;
    if (isNarrow()) {
      sizeListener({ x: 0, y: Math.round((stage.top + r.top) / 2 - cy) });
    } else {
      // Home centres its panel vertically. Only bottom-anchored sheets can share space with the globe.
      const share = el.dataset.tone === 'home' ? 1 : Math.min(1, Math.max(0.4, r.height / (stage.height * 0.62)));
      sizeListener({ x: Math.round(((r.right + stage.right) / 2 - cx) * share), y: share < 1 ? -Math.round((1 - share) * 30) : 0 });
    }
  });
}

new ResizeObserver(notify).observe(el);
window.addEventListener('resize', notify);
