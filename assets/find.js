// World Survey: the search of the static pages. The control in the masthead is a link to the A to Z list of
// countries; with this script it opens a box that finds a country, a capital, a region, a list, a language or a
// currency by its name. The index is one JSON file per language (tools/encyclopedia/find.mjs), fetched when the
// control is first pointed at or opened. "/" opens the box from the keyboard.
(function () {
  'use strict';
  var link = document.querySelector('.mast .find');
  if (!link || !window.HTMLDialogElement || !window.fetch) return;
  var say = link.dataset, LIMIT = 8;
  var items = null, loading = null, shown = [], at = 0;
  var box, input, list, rest, none;

  var FOLD = { 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ø': 'o', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'ł': 'l', 'ı': 'i' };
  function fold(s) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[ßæœøđðþłı]/g, function (c) { return FOLD[c]; }).replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    for (var k in props) k in n ? n[k] = props[k] : n.setAttribute(k, props[k]);
    (kids || []).forEach(function (c) { n.append(c); });
    return n;
  }
  function icon(d) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = d;
    return s;
  }

  function load() {
    loading = loading || fetch(say.find).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (j) { items = j.items; if (box) draw(); }, function () { loading = null; });
  }

  // The name starts with what was typed; a word of it does; another spelling does. In that order, and within
  // each as the index lists them: countries first.
  function search(q) {
    var tiers = [[], [], []];
    items.forEach(function (it) {
      var forms = it[4].split('|'), name = forms[0];
      if (name.indexOf(q) === 0) tiers[0].push(it);
      else if (name.indexOf(' ' + q) > 0) tiers[1].push(it);
      else if (forms.some(function (f) { return f.indexOf(q) === 0 || (q.length > 2 && f.indexOf(' ' + q) > 0); })) tiers[2].push(it);
    });
    return tiers[0].concat(tiers[1], tiers[2]).slice(0, LIMIT);
  }

  function mark() {
    Array.prototype.forEach.call(list.children, function (li, i) { li.firstChild.setAttribute('aria-selected', String(i === at)); });
    if (shown.length) input.setAttribute('aria-activedescendant', 'find-' + at);
    else input.removeAttribute('aria-activedescendant');
  }
  function draw() {
    var q = fold(input.value);
    shown = q && items ? search(q) : [];
    at = 0;
    list.replaceChildren.apply(list, shown.map(function (it, i) {
      var flag = it[3] ? el('img', { src: it[3], width: 28, height: 21, alt: '' }) : el('i', {});
      return el('li', { role: 'presentation' }, [el('a', { id: 'find-' + i, href: it[2], role: 'option', tabIndex: -1 }, [flag, el('b', { textContent: it[0] }), el('span', { textContent: it[1] })])]);
    }));
    list.hidden = !shown.length;
    none.hidden = !(q && items && !shown.length);
    rest.hidden = Boolean(q && items) && none.hidden;
    input.setAttribute('aria-expanded', String(shown.length > 0));
    mark();
  }

  function build() {
    input = el('input', { type: 'search', placeholder: say.placeholder, autocomplete: 'off', spellcheck: false, role: 'combobox', 'aria-label': say.placeholder, 'aria-autocomplete': 'list', 'aria-controls': 'find-list', 'aria-expanded': 'false', enterkeyhint: 'go' });
    list = el('ul', { id: 'find-list', role: 'listbox', className: 'finder__list', hidden: true, 'aria-label': say.placeholder });
    none = el('p', { className: 'finder__none', textContent: say.none, hidden: true });
    // Nothing typed yet, nothing found or no index (offline): the ways to browse instead. They are the
    // masthead's own links, which a phone has no room to show.
    rest = el('ul', { className: 'regions finder__rest' });
    rest.append(el('li', {}, [el('a', { href: link.getAttribute('href'), textContent: say.all })]));
    document.querySelectorAll('.mast nav:not(.lang) a').forEach(function (a) { rest.append(el('li', {}, [el('a', { href: a.getAttribute('href'), textContent: a.textContent })])); });
    var close = el('button', { type: 'button', className: 'finder__close', 'aria-label': say.close }, [icon('<path d="M6 6l12 12M18 6L6 18"/>')]);
    box = el('dialog', { className: 'finder', 'aria-label': link.textContent.trim() }, [
      el('div', { className: 'finder__bar' }, [icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>'), input, close]), list, none, rest]);
    document.body.append(box);

    input.addEventListener('input', function () { if (!items) load(); draw(); });
    input.addEventListener('keydown', function (e) {
      if (e.isComposing || !shown.length) return;
      if (e.key === 'ArrowDown') at = (at + 1) % shown.length;
      else if (e.key === 'ArrowUp') at = (at + shown.length - 1) % shown.length;
      else if (e.key === 'Enter') { e.preventDefault(); list.children[at].firstChild.click(); return; }
      else return;
      e.preventDefault();
      mark();
    });
    list.addEventListener('pointermove', function (e) {
      var i = Array.prototype.indexOf.call(list.children, e.target.closest('li'));
      if (i >= 0 && i !== at) { at = i; mark(); }
    });
    // A press on the page around the box closes it. A link to a place on this very page has to close it too.
    box.addEventListener('click', function (e) {
      if (e.target === box) {
        var r = box.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close();
      } else if (e.target.closest('a, .finder__close') && !e.metaKey && !e.ctrlKey) box.close();
    });
  }

  function open() {
    if (!box) build();
    if (box.open) return;
    load();
    input.value = '';
    draw();
    box.showModal();
    input.focus();
  }
  link.setAttribute('role', 'button');
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open();
  });
  link.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); open(); } });
  link.addEventListener('pointerenter', load);
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    e.preventDefault();
    open();
  });
  // Back to a page kept in memory: without the box it was left through.
  window.addEventListener('pagehide', function () { if (box && box.open) box.close(); });
})();
