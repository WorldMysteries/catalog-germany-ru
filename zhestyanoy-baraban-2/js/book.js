// Читалка: тема и шрифт, прогресс, закладки, сноски, оглавление и поиск.
// Без библиотек. Всё, что запоминается, лежит в localStorage этого браузера.
(function () {
  'use strict';

  const BOOK = window.BOOK;
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  /* ---------- Память ---------- */

  const memory = {}; // если localStorage закрыт, помним хотя бы до перезагрузки
  function load(key, fallback) {
    try {
      const v = localStorage.getItem('zhest:' + key);
      if (v) return JSON.parse(v);
    } catch (e) { /* хранилище недоступно */ }
    return key in memory ? memory[key] : fallback;
  }
  function save(key, value) {
    memory[key] = value;
    try { localStorage.setItem('zhest:' + key, JSON.stringify(value)); } catch (e) { /* то же */ }
  }

  let page = '';
  let n = 0;
  let opened = 0;
  let endWatcher = null;

  /* ---------- Полоса глав и прочитанное ---------- */

  function buildEdge() {
    const el = document.createElement('div');
    el.className = 'edge';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = BOOK.chapters.map((c) =>
      `<a class="tooth${c.n === n ? ' is-now' : ''}" data-n="${c.n}" href="${c.f}" tabindex="-1"><span>${c.n}. ${esc(c.t)}</span></a>`).join('');
    document.body.append(el);
  }

  function paintRead() {
    const read = new Set(load('read', []));
    $$('.tooth, .list li, .d-list li').forEach((el) => el.classList.toggle('is-read', read.has(+el.dataset.n)));
  }

  function markRead() {
    const read = new Set(load('read', []));
    if (read.has(n)) return;
    read.add(n);
    save('read', [...read].sort((a, b) => a - b));
    paintRead();
  }

  // Глава считается прочитанной, когда показался её конец и на странице провели хотя бы несколько секунд.
  function watchEnd() {
    const end = $('[data-end]');
    if (!end || !('IntersectionObserver' in window)) return;
    let timer = 0;
    endWatcher = new IntersectionObserver(([e]) => {
      clearTimeout(timer);
      if (e.isIntersecting) timer = setTimeout(markRead, Math.max(300, 8000 - (Date.now() - opened)));
    });
    endWatcher.observe(end);
  }

  /* ---------- Место в тексте ---------- */

  const paragraphs = () => $$('.prose p[id]');

  function topParagraph() {
    return paragraphs().find((p) => p.getBoundingClientRect().bottom > 110) || null;
  }

  function rememberPlace() {
    if (!n) return;
    const p = topParagraph();
    const list = paragraphs();
    const started = p && list.indexOf(p) > 0;
    save('last', { n, p: started ? p.id : '' });
    const pos = load('pos', {});
    if (started) pos[page] = p.id; else delete pos[page];
    save('pos', pos);
  }

  function offerReturn() {
    const id = load('pos', {})[page];
    const p = id && document.getElementById(id);
    if (!p || paragraphs().indexOf(p) < 2 || load('read', []).includes(n)) return;
    toast('Вы уже начинали эту главу', { label: 'К тому месту', run: () => focusOn(id) }, 7000);
  }

  function offerResume() {
    const btn = $('[data-resume]');
    const last = load('last', null);
    if (!btn || !last) return;
    let c = BOOK.chapters[last.n - 1];
    let anchor = last.p ? '#' + last.p : '';
    if (load('read', []).includes(last.n)) {
      c = BOOK.chapters[last.n] || BOOK.chapters[0];
      anchor = '';
    }
    btn.textContent = 'Продолжить с главы ' + c.n;
    btn.href = c.f + anchor;
  }

  function focusOn(id) {
    const el = document.getElementById(id);
    if (!el) return;
    $$('.is-target').forEach((x) => x.classList.remove('is-target'));
    el.scrollIntoView({ block: 'start' });
    if (el.hasAttribute('data-s')) el.classList.add('is-target');
  }

  /* ---------- Закладки ---------- */

  function paintMarks() {
    const mine = new Set(load('marks', []).filter((m) => m.f === page + '.html').map((m) => m.p));
    paragraphs().forEach((p) => p.classList.toggle('is-marked', mine.has(p.id)));
    updateMarkButton();
  }

  function updateMarkButton() {
    const btn = $('[data-mark]');
    if (!btn) return;
    const p = topParagraph();
    const on = !!p && p.classList.contains('is-marked');
    btn.setAttribute('aria-pressed', on);
    btn.setAttribute('aria-label', on ? 'Убрать закладку' : 'Поставить закладку');
  }

  function toggleMark() {
    const p = topParagraph();
    if (!p) return;
    const f = page + '.html';
    const marks = load('marks', []);
    const i = marks.findIndex((m) => m.f === f && m.p === p.id);
    if (i >= 0) {
      marks.splice(i, 1);
      toast('Закладка убрана');
    } else {
      const text = p.cloneNode(true);
      $$('.note-body', text).forEach((x) => x.remove());
      marks.unshift({ f, p: p.id, t: $('h1').textContent, n, x: text.textContent.trim().slice(0, 110) });
      toast('Закладка поставлена', { label: 'Все закладки', run: openDrawer });
    }
    save('marks', marks);
    paintMarks();
  }

  /* ---------- Сноски ---------- */

  function layoutNotes() {
    const prose = $('.prose');
    if (!prose) return;
    const rem = parseFloat(getComputedStyle(root).fontSize);
    const room = root.clientWidth - prose.getBoundingClientRect().right;
    document.body.classList.toggle('margin-notes', room > 19.5 * rem);
  }

  function toggleNote(term) {
    const note = term.closest('.note');
    const open = note.classList.toggle('is-open');
    term.setAttribute('aria-expanded', open);
  }

  /* ---------- Сообщения ---------- */

  let toastTimer = 0;
  function toast(text, action, ms = 3200) {
    const old = $('.toast');
    if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = text;
    if (action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = action.label;
      b.onclick = () => { el.remove(); action.run(); };
      el.append(b);
    }
    document.body.append(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), ms);
  }

  /* ---------- Вид страницы ---------- */

  const VIEW = {
    theme: ['Тема', [['light', 'Светлая'], ['warm', 'Тёплая'], ['dark', 'Тёмная']]],
    width: ['Ширина строки', [['1', 'Узкая'], ['2', 'Средняя'], ['3', 'Широкая']]],
    face: ['Шрифт', [['serif', 'С засечками'], ['sans', 'Без засечек']]],
  };

  function setView(key, value) {
    root.dataset[key] = value;
    save('view', { theme: root.dataset.theme, size: root.dataset.size, width: root.dataset.width, face: root.dataset.face });
    layoutNotes();
  }

  function closeView() {
    const v = $('.view');
    if (!v || v.hidden) return false;
    v.hidden = true;
    $('[data-open="view"]').setAttribute('aria-expanded', 'false');
    return true;
  }

  function toggleView(btn) {
    let v = $('.view');
    if (!v) {
      const seg = (key) => `<fieldset><legend>${VIEW[key][0]}</legend><div class="seg">${VIEW[key][1].map(([val, label]) =>
        `<label><input type="radio" name="v-${key}" value="${val}"${root.dataset[key] === val ? ' checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>`;
      v = document.createElement('div');
      v.className = 'view';
      v.hidden = true;
      v.innerHTML = seg('theme') +
        `<fieldset><legend>Размер текста</legend><div class="size"><b aria-hidden="true">А</b><input type="range" min="1" max="5" step="1" value="${root.dataset.size}" aria-label="Размер текста"><b aria-hidden="true">А</b></div></fieldset>` +
        seg('width') + seg('face');
      v.addEventListener('input', (e) => {
        if (e.target.type === 'range') setView('size', e.target.value);
        else setView(e.target.name.slice(2), e.target.value);
      });
      btn.after(v);
    }
    v.hidden = !v.hidden;
    btn.setAttribute('aria-expanded', !v.hidden);
    if (!v.hidden) $('input:checked', v).focus({ preventScroll: true });
  }

  /* ---------- Панель: оглавление, закладки, поиск ---------- */

  function drawerHome() {
    const read = load('read', []);
    const marks = load('marks', []);
    const here = page + '.html';
    return `<nav class="d-sections" aria-label="Разделы"><a href="index.html">Обложка</a>${BOOK.sections.map((s) =>
      `<a href="${s.f}"${s.f === here ? ' aria-current="page"' : ''}>${s.t}</a>`).join('')}</nav>` +
      (marks.length ? `<h2>Закладки</h2><ul class="d-marks">${marks.map((m, i) =>
        `<li><a href="${m.f}#${m.p}"><strong>${m.n ? m.n + '. ' : ''}${esc(m.t)}</strong><span>${esc(m.x)}…</span></a><button type="button" data-unmark="${i}" aria-label="Убрать закладку">×</button></li>`).join('')}</ul>` : '') +
      BOOK.books.map((b) => `<h2>${b.title}</h2><ul class="d-list">${BOOK.chapters.slice(b.from - 1, b.to).map((c) =>
        `<li data-n="${c.n}"${read.includes(c.n) ? ' class="is-read"' : ''}><a href="${c.f}"${c.n === n ? ' aria-current="page"' : ''}><b>${c.n}</b><span>${esc(c.t)}</span></a></li>`).join('')}</ul>`).join('') +
      (read.length ? `<p class="d-note">Прочитано глав: ${read.length} из 46. <button class="link" type="button" data-reset>Начать отсчёт заново</button></p>` : '');
  }

  const fold = (s) => s.toLowerCase().replace(/ё/g, 'е');
  const stem = (w) => (w.length > 6 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);

  function loadText() {
    if (window.BOOK_TEXT) return Promise.resolve(window.BOOK_TEXT);
    return new Promise((done, fail) => {
      const copy = () => {
        if (window.BOOK_COPY_TEXT) done(window.BOOK_TEXT = window.BOOK_COPY_TEXT());
        else fail(new Error('нет данных для поиска'));
      };
      const s = document.createElement('script');
      s.src = 'js/text.js';
      s.onload = () => (window.BOOK_TEXT ? done(window.BOOK_TEXT) : copy());
      s.onerror = copy;
      document.head.append(s);
    });
  }

  function find(data, query) {
    const words = fold(query).split(/[^a-zа-я0-9]+/).filter((w) => w.length > 1).map(stem);
    if (!words.length) return null;
    const tests = words.map((w) => new RegExp('(^|[^a-zа-я0-9])' + w));
    const hits = [];
    for (const doc of data) {
      const title = fold(doc.t);
      const inTitle = tests.every((t) => t.test(title));
      for (const [id, text] of doc.p) {
        const low = fold(text);
        if (tests.every((t) => t.test(low))) hits.push({ doc, id, text, low, score: (inTitle ? 2 : 0) + (low.indexOf(words[0]) < 60 ? 1 : 0) });
      }
      if (inTitle && !hits.some((h) => h.doc === doc)) hits.push({ doc, id: '', text: doc.p[0][1], low: fold(doc.p[0][1]), score: 3 });
    }
    hits.sort((a, b) => b.score - a.score);
    return { hits, words };
  }

  function snippet({ text, low }, words) {
    const at = Math.max(0, low.search(new RegExp('(^|[^a-zа-я0-9])' + words[0])));
    let from = Math.max(0, at - 60);
    if (from) from = text.indexOf(' ', from) + 1;
    let to = Math.min(text.length, at + 130);
    if (to < text.length) to = text.lastIndexOf(' ', to);
    const cut = text.slice(from, to);
    const re = new RegExp('(^|[^a-zа-я0-9])((?:' + words.join('|') + ')[a-zа-я0-9]*)', 'g');
    let out = '', i = 0, m;
    const lowCut = fold(cut);
    while ((m = re.exec(lowCut))) {
      const start = m.index + m[1].length;
      out += esc(cut.slice(i, start)) + '<mark>' + esc(cut.slice(start, start + m[2].length)) + '</mark>';
      i = start + m[2].length;
      re.lastIndex = i;
    }
    return (from ? '…' : '') + out + esc(cut.slice(i)) + (to < text.length ? '…' : '');
  }

  function search(drawer, query) {
    const body = $('.drawer-body', drawer);
    if (query.trim().length < 2) { body.innerHTML = drawerHome(); return; }
    loadText().then((data) => {
      if ($('input', drawer).value !== query) return;
      const r = find(data, query);
      if (!r || !r.hits.length) {
        body.innerHTML = '<p class="d-note">Ничего не нашлось. Попробуйте имя, предмет или место: Маркус, ожерелье, трамвай.</p>';
        return;
      }
      const shown = r.hits.slice(0, 40);
      body.innerHTML = `<p class="d-note" role="status">Найдено мест: ${r.hits.length}${r.hits.length > 40 ? ', показаны первые 40' : ''}</p><ul class="d-found">${shown.map((h) =>
        `<li><a href="${h.doc.f}${h.id ? '#' + h.id : ''}"><strong>${esc(h.doc.t)}</strong><span>${snippet(h, r.words)}</span></a></li>`).join('')}</ul>`;
      body.scrollTop = 0;
    }).catch(() => {
      body.innerHTML = '<p class="d-note">Поиск не загрузился. Обновите страницу и попробуйте ещё раз.</p>';
    });
  }

  function openDrawer() {
    closeView();
    let d = $('.drawer');
    if (!d) {
      d = document.createElement('dialog');
      d.className = 'drawer';
      d.setAttribute('aria-label', 'Оглавление, закладки и поиск');
      d.innerHTML = '<div class="drawer-top"><input type="search" placeholder="Поиск: ожерелье, Заспа…" aria-label="Поиск по всем главам" enterkeyhint="search"><button class="tool" type="button" data-close>Закрыть</button></div><div class="drawer-body"></div>';
      document.body.append(d);
      let wait = 0;
      $('input', d).addEventListener('input', (e) => {
        clearTimeout(wait);
        wait = setTimeout(() => search(d, e.target.value), 140);
      });
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    }
    $('input', d).value = '';
    $('.drawer-body', d).innerHTML = drawerHome();
    if (!d.open) d.showModal();
    const now = $('.d-list [aria-current]', d);
    if (now) {
      now.focus({ preventScroll: true });
      now.scrollIntoView({ block: 'center' });
    } else $('.drawer-body', d).scrollTop = 0;
  }

  /* ---------- События ---------- */

  document.addEventListener('click', (e) => {
    const t = e.target.closest ? e.target : e.target.parentElement;
    if (!t) return;
    const opener = t.closest('[data-open]');
    if (opener) {
      e.preventDefault();
      if (opener.dataset.open === 'drawer') openDrawer(); else toggleView(opener);
      return;
    }
    if (!t.closest('.view')) closeView();
    const term = t.closest('.note-term');
    if (term) { e.preventDefault(); toggleNote(term); return; }
    if (t.closest('.skip')) { e.preventDefault(); $('main').focus(); return; }
    if (t.closest('[data-mark]')) { toggleMark(); return; }
    const drawer = t.closest('.drawer');
    if (!drawer) return;
    if (t.closest('[data-close]')) drawer.close();
    else if (t.closest('[data-unmark]')) {
      const marks = load('marks', []);
      marks.splice(+t.closest('[data-unmark]').dataset.unmark, 1);
      save('marks', marks);
      paintMarks();
      $('.drawer-body', drawer).innerHTML = drawerHome();
    } else if (t.closest('[data-reset]')) {
      save('read', []);
      paintRead();
      $('.drawer-body', drawer).innerHTML = drawerHome();
    } else if (t.closest('a[href]')) drawer.close();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && closeView()) { $('[data-open="view"]').focus(); return; }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.target.closest && e.target.closest('input, textarea, .map, dialog')) return;
    const link = e.key === 'ArrowRight' ? $('a[rel="next"]') : e.key === 'ArrowLeft' ? $('a[rel="prev"]') : null;
    if (link) link.click();
  });

  let lastY = 0;
  let queued = false;
  let saveTimer = 0;
  function onScroll() {
    queued = false;
    const y = window.scrollY;
    const bar = $('.bar');
    if (bar) {
      if (y < 140 || y < lastY - 6) bar.classList.remove('is-away');
      else if (y > lastY + 6 && !$('.view:not([hidden])') && !bar.contains(document.activeElement)) bar.classList.add('is-away');
    }
    if (Math.abs(y - lastY) > 6) lastY = y;
    const now = $('.edge .is-now');
    const end = $('[data-end]');
    if (now && end) {
      const total = end.getBoundingClientRect().bottom + y - window.innerHeight;
      now.style.setProperty('--done', Math.min(1, Math.max(0, total > 0 ? y / total : 1)).toFixed(3));
    }
    updateMarkButton();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(rememberPlace, 350);
  }
  window.addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', layoutNotes);
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/')) focusOn(decodeURIComponent(location.hash.slice(1))); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) { paintRead(); paintMarks(); if (page === 'index') offerResume(); } });

  /* ---------- Запуск ---------- */

  function mount() {
    page = document.body.dataset.page;
    n = +document.body.dataset.n || 0;
    opened = Date.now();
    lastY = 0;
    if (endWatcher) endWatcher.disconnect();
    if (page !== 'index') buildEdge();
    paintRead();
    if (page === 'index') offerResume();
    layoutNotes();
    paintMarks();
    if (n) watchEnd();
    const map = $('.map');
    if (map) map.scrollLeft = map.scrollWidth * .45; // на телефоне сразу показываем город
  }

  window.Book = { mount, focusOn };
  mount();
  const hash = location.hash;
  if (hash && !hash.startsWith('#/')) focusOn(decodeURIComponent(hash.slice(1)));
  else if (n) offerReturn();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutNotes);
})();
