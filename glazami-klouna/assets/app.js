(() => {
  'use strict';

  const D = document, R = D.documentElement, BODY = D.body, B = window.BOOK, V = window.VIEW;
  const kind = BODY.dataset.kind, page = BODY.dataset.page;
  const $ = (s, r = D) => r.querySelector(s);
  const $$ = (s, r = D) => [...r.querySelectorAll(s)];
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bar = $('.bar');
  const byslug = Object.fromEntries(B.chapters.map((c) => [c.s, c]));

  /* ---------- мелкие помощники ---------- */
  function el(tag, props, ...kids) {
    const n = D.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v; // только для собственных значков
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
    return n;
  }

  const store = {
    get(k, d) { try { const v = localStorage.getItem('clown:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('clown:' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };
  const wait = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const X = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
  const PAWN = '<svg class="pawn" viewBox="0 0 24 34" aria-hidden="true"><path d="M12 11c2.2 7 6.2 13.5 8 20.5H4C5.8 24.5 9.8 18 12 11z"/><circle cx="12" cy="7.5" r="5.5"/></svg>';
  const pawn = () => { const t = D.createElement('template'); t.innerHTML = PAWN; return t.content.firstChild; };

  /* ---------- всплывающее сообщение ---------- */
  let toastBox, toastTimer;
  function toast(text, action, ms = 5000) {
    if (!toastBox) BODY.append(toastBox = el('div', { class: 'toast', role: 'status' }));
    clearTimeout(toastTimer);
    const hide = () => { toastBox.hidden = true; toastBox.replaceChildren(); };
    toastBox.replaceChildren(
      el('span', { text }),
      action ? el('button', { type: 'button', text: action[0], onclick: () => { hide(); action[1](); } }) : '',
      el('button', { type: 'button', 'aria-label': 'Закрыть', html: X, onclick: hide }),
    );
    toastBox.hidden = false;
    toastTimer = setTimeout(hide, ms);
  }

  /* ---------- прогресс ---------- */
  const progress = () => store.get('progress', {});
  function paintStates(root = D) {
    const all = progress();
    for (const a of $$('[data-ch]', root)) {
      const s = all[a.dataset.ch] || {}, box = a.closest('li') || a, f = $('.field', a);
      box.classList.toggle('is-read', !!s.done);
      if (f) {
        const part = !s.done && s.r > 0.03;
        if (part) { f.dataset.ring = ''; f.style.setProperty('--ring', s.r); }
        else { delete f.dataset.ring; f.style.removeProperty('--ring'); }
      }
      const m = $('[data-state]', a);
      if (m) {
        m.dataset.min ||= m.textContent;
        m.textContent = s.done ? 'прочитано' : s.r > 0.03 ? Math.round(s.r * 100) + '\u00A0%' : m.dataset.min;
      }
    }
  }

  // Место чтения: абзац и доля абзаца, ушедшая вверх. Так возврат точен и при другом размере шрифта
  const edge = () => (bar.classList.contains('is-away') ? 3 : bar.offsetHeight) + 14;
  const frac = (p) => { const r = p.getBoundingClientRect(); return r.height ? Math.min(1, Math.max(0, (edge() - r.top) / r.height)) : 0; };
  const goTo = (p, part = 0, smooth = true) => {
    const r = p.getBoundingClientRect();
    scrollTo({ top: Math.max(0, r.top + scrollY + r.height * part - edge()), behavior: smooth && !calm ? 'smooth' : 'auto' });
  };

  // Следит за чтением статьи: линия вверху, сохранение места, отметка «прочитано»
  function reading(article, opt) {
    const line = $('.bar-line i'), paras = $$('p[id]', article), born = Date.now();
    let raf = 0, done = false, live = true;
    const top = () => bar.offsetHeight;
    const here = () => paras.find((p) => p.getBoundingClientRect().bottom > edge() + 4) || paras[paras.length - 1];
    const ratio = () => {
      const r = article.getBoundingClientRect(), room = r.height - (innerHeight - top()) * 0.8;
      if (room <= 0) return r.bottom <= innerHeight ? 1 : 0;
      return Math.min(1, Math.max(0, (top() + 40 - r.top) / room));
    };
    const keep = () => {
      if (!live || !paras.length) return;
      const r = ratio();
      if (!done && r > 0.98 && Date.now() - born > (opt.dwell || 8000)) done = true;
      const short = article.offsetHeight <= innerHeight;
      const p = here();
      opt.save({ r: short && !done ? 0 : +r.toFixed(3), p: p.id, o: +frac(p).toFixed(3), done });
    };
    const lazy = wait(keep, 350);
    const paint = () => { raf = 0; if (!live) return; line.style.setProperty('--done', ratio().toFixed(4)); if (opt.move) opt.move(here()); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); lazy(); };
    const onHide = () => { if (D.visibilityState === 'hidden') keep(); };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    addEventListener('pagehide', keep);
    D.addEventListener('visibilitychange', onHide);
    const tick = setInterval(() => { if (!done && D.visibilityState === 'visible') keep(); }, 3000);
    paint();
    return {
      here, paint,
      stop() {
        keep(); live = false; clearInterval(tick);
        removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); removeEventListener('pagehide', keep);
        D.removeEventListener('visibilitychange', onHide);
      },
    };
  }

  /* ---------- шапка прячется при прокрутке вниз ---------- */
  let lastY = scrollY;
  const barAway = (on) => bar.classList.toggle('is-away', on);
  addEventListener('scroll', () => {
    const y = scrollY, d = y - lastY;
    if (Math.abs(d) < 8) return;
    lastY = y;
    if (kind !== 'chapter' && kind !== 'own') return;
    if (d < 0 || y < 160) barAway(false);
    else if (!bar.contains(D.activeElement) && !viewOpen()) barAway(true);
  }, { passive: true });
  bar.addEventListener('focusin', () => barAway(false));

  /* ---------- оглавление ---------- */
  let toc;
  function buildToc() {
    const item = (c) => el('li', { 'data-part': c.part },
      el('a', { href: c.s + '.html', 'data-ch': c.s, 'aria-current': c.s === page ? 'page' : null },
        el('span', { class: 'field', 'aria-hidden': 'true', text: c.n }), el('span', { text: c.t }), el('small', { 'data-state': '', text: c.min + '\u00A0мин' })));
    toc = el('dialog', { class: 'drawer', 'aria-labelledby': 'toc-h' },
      el('div', { class: 'drawer-top' }, el('h2', { id: 'toc-h', text: 'Содержание' }),
        el('button', { class: 'x', type: 'button', 'aria-label': 'Закрыть', html: X, onclick: () => toc.close() })),
      B.parts.map((p) => [el('h3', { text: p.title }), el('ol', null, B.chapters.filter((c) => c.part === p.n).map(item))]),
      el('h3', { text: 'Ещё' }),
      el('ul', { class: 'drawer-pages' }, el('li', null, el('a', { href: 'index.html', text: 'Обложка' })),
        Object.entries(B.pages).map(([s, t]) => el('li', null, el('a', { href: s + '.html', text: t, 'aria-current': s === page ? 'page' : null })))));
    toc.addEventListener('click', (e) => {
      if (e.target === toc && e.clientX > toc.getBoundingClientRect().right) toc.close();
      const a = e.target.closest('a');
      if (a && a.getAttribute('href').startsWith('#')) toc.close();
    });
    BODY.append(toc);
  }
  function openToc() {
    if (window.OWN && window.OWN.toc && window.OWN.toc()) return;
    if (!toc) buildToc();
    paintStates(toc);
    toc.showModal();
    const cur = $('[aria-current]', toc);
    if (cur) cur.scrollIntoView({ block: 'center' });
  }

  /* ---------- вид: цвет, размер, шрифт ---------- */
  let view, viewBtn, sizeOut, sizeBtns;
  const viewOpen = () => view && !view.hidden;
  const defSize = () => (matchMedia('(max-width: 34rem)').matches ? 2 : 3);
  const curSize = () => (typeof V.value.size === 'number' ? V.value.size : defSize());
  function saveView() {
    const anchor = window.CLOWN.tracker ? window.CLOWN.tracker.here() : null;
    const part = anchor ? frac(anchor) : 0;
    V.apply(V.value);
    store.set('view', V.value);
    if (anchor && scrollY > 80) goTo(anchor, part, false); // читаемая строка остаётся на месте
    paintTheme();
    if (sizeOut) paintSize();
  }
  function paintTheme() {
    const m = $('meta[name=theme-color]');
    if (m) m.content = getComputedStyle(BODY).backgroundColor;
  }
  function paintSize() {
    const i = curSize();
    sizeOut.textContent = V.sizes[i];
    sizeBtns[0].disabled = i === 0;
    sizeBtns[1].disabled = i === V.sizes.length - 1;
  }
  function setSize(d) {
    const i = Math.min(V.sizes.length - 1, Math.max(0, curSize() + d));
    V.value.size = i;
    saveView();
  }
  function radios(key, legend, list, cls = 'seg-row') {
    const now = key === 'theme' ? R.dataset.theme : V.value[key] || '';
    return el('fieldset', { class: 'v-' + key }, el('legend', { text: legend }), el('div', { class: cls },
      list.map(([val, text, c]) => el('label', { class: c || null },
        el('input', { type: 'radio', name: 'view-' + key, value: val, checked: now === val, onchange: () => { if (val) V.value[key] = val; else delete V.value[key]; saveView(); } }), text))));
  }
  function buildView() {
    if (view) view.remove();
    sizeOut = el('output', { 'aria-live': 'polite' });
    sizeBtns = [el('button', { type: 'button', 'aria-label': 'Мельче', text: 'А−', onclick: () => setSize(-1) }), el('button', { type: 'button', 'aria-label': 'Крупнее', text: 'А+', onclick: () => setSize(1) })];
    view = el('section', { class: 'view', id: 'view', 'aria-label': 'Вид страницы', hidden: true },
      el('button', { class: 'x corner', type: 'button', 'aria-label': 'Закрыть', html: X, onclick: () => { showView(false); viewBtn.focus(); } }),
      radios('theme', 'Цвет страницы', [['white', 'Белая', 'c-white'], ['sepia', 'Сепия', 'c-sepia'], ['grey', 'Серая', 'c-grey'], ['night', 'Ночь', 'c-night']], 'sw'),
      el('div', { class: 'size' }, el('span', { class: 'size-l', text: 'Размер текста' }), el('div', { class: 'size-row' }, sizeBtns[0], sizeOut, sizeBtns[1])),
      radios('font', 'Шрифт', [['', 'С засечками', 'seg-serif'], ['sans', 'Без засечек']]),
      radios('lead', 'Расстояние между строками', [['tight', 'Плотно'], ['', 'Обычно'], ['loose', 'Свободно']]),
      radios('width', 'Ширина колонки', [['narrow', 'Узкая'], ['', 'Обычная'], ['wide', 'Широкая']]),
      radios('align', 'Выравнивание', [['', 'По левому краю'], ['justify', 'По ширине']]),
      el('button', { class: 'linkish', type: 'button', text: 'Вернуть как было', onclick: () => { V.value = {}; saveView(); buildView(); showView(true); } }));
    BODY.append(view);
    paintSize();
  }
  function showView(on) {
    if (on && !view) buildView();
    if (!view) return;
    view.hidden = !on;
    viewBtn.setAttribute('aria-expanded', String(on));
    if (on) { barAway(false); ($('input:checked', view) || view).focus({ preventScroll: true }); }
  }

  /* ---------- закладки ---------- */
  const marks = () => store.get('marks', []);
  const pnum = (id) => +String(id).replace(/\D/g, '') || 0;
  function saveMarks(list) {
    const ok = store.set('marks', list);
    if (!ok) toast('Браузер запретил хранить данные, поэтому закладка не сохранилась.', null, 7000);
    return ok;
  }
  function paintMarks() {
    const mine = new Set(marks().filter((m) => m.s === page).map((m) => m.p));
    for (const p of $$('.prose p[id]')) p.classList.toggle('is-marked', mine.has(p.id));
  }
  function markHere(btn, p) {
    const list = marks(), i = list.findIndex((m) => m.s === page && m.p === p.id && !m.q);
    if (i >= 0) { list.splice(i, 1); saveMarks(list); toast('Закладка снята.', null, 2500); } else {
      const words = p.textContent.trim().split(/\s+/);
      list.push({ s: page, p: p.id, t: words.length > 22 ? words.slice(0, 22).join(' ').replace(/[\s.,;:—–-]+$/, '') + '…' : words.join(' '), d: Date.now() });
      if (saveMarks(list)) toast('Закладка поставлена.', ['Все закладки', () => { location.href = 'zakladki.html'; }]);
    }
    paintMarks();
    paintMarkBtn(btn, p);
  }
  function paintMarkBtn(btn, p) {
    const on = marks().some((m) => m.s === page && m.p === p.id && !m.q);
    btn.setAttribute('aria-pressed', String(on));
  }

  /* ---------- сохранить выделенную фразу ---------- */
  function selection() {
    const box = el('div', { class: 'sel', hidden: true });
    let quote = null;
    const copy = async () => {
      const text = `«${quote.t}»`;
      try { await navigator.clipboard.writeText(text); toast('Скопировано.', null, 2000); } catch (e) { toast('Не получилось скопировать. Попробуйте сочетанием клавиш.'); }
      box.hidden = true;
    };
    box.append(
      el('button', { type: 'button', text: 'Сохранить фразу', onclick: () => {
        const list = marks(); list.push({ s: page, p: quote.p, t: quote.t, q: true, d: Date.now() });
        const ok = saveMarks(list);
        paintMarks(); getSelection().removeAllRanges(); box.hidden = true;
        if (ok) toast('Фраза сохранена.', ['Все закладки', () => { location.href = 'zakladki.html'; }]);
      } }),
      el('button', { type: 'button', text: 'Скопировать', onclick: copy }));
    box.addEventListener('pointerdown', (e) => e.preventDefault());
    BODY.append(box);
    const look = wait(() => {
      const s = getSelection(), text = String(s).replace(/\s+/g, ' ').trim();
      const n = s.rangeCount && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement);
      const p = n && n.closest('.prose p[id]');
      if (!p || text.length < 3 || text.length > 700) { box.hidden = true; return; }
      quote = { p: p.id, t: text.replace(/[\s.,;:—–-]+$/, '').replace(/^[\s.,;:—–-]+/, '') };
      const r = s.getRangeAt(0).getBoundingClientRect();
      box.hidden = false;
      const w = box.offsetWidth, h = box.offsetHeight, over = r.top - h - 10;
      box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
      box.style.top = Math.min(innerHeight - h - 8, over > bar.offsetHeight ? over : r.bottom + 12) + 'px';
    }, 160);
    D.addEventListener('selectionchange', look);
    addEventListener('scroll', () => { if (!box.hidden) look(); }, { passive: true });
  }

  /* ---------- подсказки о героях и словах ---------- */
  let pop, popFor;
  function closePop(back) {
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    if (popFor) { popFor.removeAttribute('aria-expanded'); if (back) popFor.focus({ preventScroll: true }); popFor = null; }
  }
  function openPop(a) {
    const same = popFor === a;
    closePop();
    if (same) return;
    if (!pop) BODY.append(pop = el('div', { class: 'pop', role: 'dialog', 'aria-label': 'Подсказка', tabindex: '-1' }));
    const who = a.dataset.who && B.people[a.dataset.who], term = a.dataset.term && B.terms[a.dataset.term], x = who || term;
    if (!x) return;
    pop.replaceChildren(
      el('button', { class: 'x corner', type: 'button', 'aria-label': 'Закрыть', html: X, onclick: () => closePop(true) }),
      el('b', { text: x.n }),
      who ? el('i', { text: who.d }) : '',
      el('p', { text: x.s }),
      el('a', { href: a.getAttribute('href'), text: who ? 'Подробнее о герое' : 'Подробнее в словаре' }));
    pop.hidden = false;
    popFor = a;
    a.setAttribute('aria-expanded', 'true');
    const r = a.getClientRects()[0], w = pop.offsetWidth, h = pop.offsetHeight;
    const below = r.bottom + h + 12 < innerHeight;
    pop.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left)) + scrollX + 'px';
    pop.style.top = (below ? r.bottom + 8 : Math.max(bar.offsetHeight + 8, r.top - h - 8)) + scrollY + 'px';
    pop.focus({ preventScroll: true });
  }

  /* ---------- дорожка глав ---------- */
  function boardPath() {
    const ol = $('.path ol'), cur = $('.path a[aria-current]');
    if (!ol || !cur) return;
    const p = pawn();
    p.style.setProperty('--part', getComputedStyle(cur).getPropertyValue('--part'));
    const at = (li) => [li.offsetLeft + li.offsetWidth / 2 - 12, li.offsetTop + li.offsetHeight * 0.26 - 34];
    const li = cur.closest('li');
    const put = () => { const [x, y] = at(li); p.style.setProperty('--x', x + 'px'); p.style.setProperty('--y', y + 'px'); };
    ol.append(p);
    put();
    addEventListener('resize', put);
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(put);
    let from = null;
    try { from = sessionStorage.getItem('clown:from'); sessionStorage.setItem('clown:from', page); } catch (e) {}
    const old = from && from !== page && $(`.path a[data-ch="${from}"]`);
    if (!old || calm || !p.animate || !('IntersectionObserver' in window)) return;
    // фишка перепрыгивает с поля прошлой главы на текущее
    const io = new IntersectionObserver((e) => {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      const [x0, y0] = at(old.closest('li')), [x1, y1] = at(li);
      p.animate([
        { transform: `translate(${x0}px,${y0}px)`, easing: 'cubic-bezier(.3,0,.6,1)' },
        { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 26}px)`, easing: 'cubic-bezier(.4,0,.7,1)' },
        { transform: `translate(${x1}px,${y1}px)` },
      ], { duration: 620, delay: 180, fill: 'backwards' });
    }, { threshold: 0.8 });
    io.observe(ol);
  }

  /* ---------- страницы ---------- */
  function chapterPage() {
    const all = progress(), was = all[page], art = $('.prose'), btn = $('[data-mark]');
    const min = byslug[page] ? byslug[page].min : 2;
    store.set('last', page);
    paintMarks();
    const t = reading(art, {
      dwell: Math.min(20000, 6000 * min),
      save(s) {
        const now = progress(), old = now[page] || {};
        now[page] = { r: s.r, p: s.p, o: s.o, done: old.done || s.done, t: Date.now() };
        store.set('progress', now);
      },
      move: (p) => paintMarkBtn(btn, p),
    });
    window.CLOWN.tracker = t;
    btn.addEventListener('click', () => markHere(btn, t.here()));
    selection();
    boardPath();
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    const fresh = !nav || nav.type === 'navigate';
    const spot = was && was.p && D.getElementById(was.p);
    let resume = false;
    try { resume = sessionStorage.getItem('clown:resume') === page; sessionStorage.removeItem('clown:resume'); } catch (e) {}
    if (resume && spot && location.hash === '#' + was.p) { // пришли по кнопке «Продолжить»
      const put = () => goTo(spot, was.o, false);
      put();
      if (D.fonts && D.fonts.ready) D.fonts.ready.then(put);
    } else if (fresh && !location.hash && spot && was.r > 0.08 && was.r < 0.95) {
      toast(`Вы остановились на ${Math.round(was.r * 100)}\u00A0%.`, ['Вернуться туда', () => goTo(spot, was.o)], 9000);
    }
  }

  function homePage() {
    const all = progress(), last = store.get('last', null), c = last && byslug[last], btn = $('[data-continue]');
    if (!c) return;
    const s = all[last] || {};
    const next = s.done && B.chapters[c.n];
    const go = next || c;
    if (s.done && !next) { btn.textContent = 'Все главы прочитаны, читать снова'; } else {
      btn.textContent = `Продолжить: глава ${go.n}`;
      btn.href = go.s + '.html' + (!next && s.p && s.r > 0.02 ? '#' + s.p : '');
      btn.addEventListener('click', () => { try { sessionStorage.setItem('clown:resume', go.s); } catch (e) {} });
    }
    const f = $(`.fields a[data-ch="${go.s}"] .field`);
    if (f) f.append(pawn());
  }

  function marksPage() {
    const box = $('#marks');
    const draw = () => {
      const list = marks(), done = Object.values(progress()).filter((x) => x.done).length;
      box.replaceChildren();
      $('#marks-lead').textContent = done ? `Прочитано глав: ${done} из ${B.chapters.length}. Закладки хранятся только в этом браузере.` : 'Места, которые вы отметили, и фразы, которые сохранили. Хранятся только в этом браузере.';
      if (!list.length) {
        box.append(el('p', { class: 'empty' }, 'Пока пусто. Откройте главу и нажмите «Закладка» вверху страницы или выделите фразу, чтобы сохранить её. ', el('a', { href: (store.get('last', null) || 'glava-01') + '.html', text: 'Перейти к чтению' })));
        return;
      }
      for (const c of B.chapters) {
        const mine = list.filter((m) => m.s === c.s).sort((a, b) => pnum(a.p) - pnum(b.p));
        if (!mine.length) continue;
        box.append(el('section', null, el('h2', { text: `${c.n}. ${c.t}` }), el('ul', null, mine.map((m) => el('li', { class: 'bm' + (m.q ? ' bm-quote' : '') },
          el('a', { href: `${m.s}.html#${m.p}`, text: m.q ? `«${m.t}»` : m.t }),
          el('button', { type: 'button', text: 'Удалить', 'aria-label': 'Удалить закладку: ' + m.t.slice(0, 40), onclick: () => {
            const keep = marks(), i = keep.findIndex((x) => x.d === m.d && x.p === m.p && x.s === m.s);
            const gone = keep.splice(i, 1)[0];
            saveMarks(keep); draw();
            toast('Удалено.', ['Вернуть', () => { const l = marks(); l.push(gone); saveMarks(l); draw(); }]);
          } }))))));
      }
      box.append(el('p', { class: 'marks-tools' }, el('button', { class: 'btn', type: 'button', text: 'Скопировать всё', onclick: async () => {
        const text = B.chapters.flatMap((c) => { const m = list.filter((x) => x.s === c.s); return m.length ? [`Глава ${c.n}. ${c.t}`, ...m.map((x) => (x.q ? `«${x.t}»` : x.t)), ''] : []; }).join('\n');
        try { await navigator.clipboard.writeText(text); toast('Скопировано.', null, 2000); } catch (e) { toast('Браузер не разрешил копирование.'); }
      } })));
    };
    draw();
  }

  function searchPage() {
    const q = $('#q'), out = $('#found'), count = $('#find-count');
    const plainText = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/\u00A0/g, ' ');
    // отбрасываем окончание, чтобы «мазурка» находила и «мазурку»
    const stem = (w) => {
      if (w.length < 5) return w;
      const s = w.replace(/(иями|ями|ами|ого|его|ому|ему|ыми|ими|иях|ях|ах|ов|ев|ей|ой|ый|ий|ая|яя|ое|ее|ые|ие|ую|юю|ом|ем|ам|ям|ия|ию|ии|[аяоеыиуюьй])$/, '');
      return s.length >= 3 ? s : w;
    };
    const hits = (text, re) => { const r = []; let m; re.lastIndex = 0; while ((m = re.exec(text))) { r.push([m.index + m[1].length, m[2].length]); if (!m[2].length) re.lastIndex++; } return r; };
    const title = (s) => (byslug[s] ? `${byslug[s].n}. ${byslug[s].t}` : B.pages[s]);
    let ready = !!window.BOOK_INDEX, waiting = false;
    const hint = () => {
      count.textContent = '';
      out.replaceChildren(el('p', { class: 'empty' }, 'Например: ', ['мазурка', 'трамвай', 'запах', 'Калик', 'Рим'].flatMap((w, i) => [i ? ', ' : '', el('a', { href: '?q=' + encodeURIComponent(w), text: w, onclick: (e) => { e.preventDefault(); q.value = w; run(); q.focus(); } })])));
    };
    function run() {
      const raw = q.value.trim();
      try { history.replaceState(null, '', raw ? '?q=' + encodeURIComponent(raw) : location.pathname); } catch (e) {}
      if (raw.length < 2) { hint(); return; }
      if (!ready) {
        count.textContent = 'Загружаю текст…';
        if (!waiting) { waiting = true; BODY.append(el('script', { src: 'assets/index.js', onload: () => { ready = true; run(); }, onerror: () => { waiting = false; count.textContent = 'Не удалось загрузить текст для поиска. Обновите страницу.'; } })); }
        return;
      }
      const res = plainText(raw).split(/[^a-zа-я0-9]+/).filter(Boolean).map((w) => new RegExp('(^|[^a-zа-я0-9])(' + stem(w) + '[a-zа-я0-9]*)', 'g'));
      if (!res.length) { hint(); return; }
      const groups = new Map();
      let n = 0;
      for (const [s, id, text] of window.BOOK_INDEX) {
        const norm = plainText(text), found = res.map((re) => hits(norm, re));
        if (found.some((f) => !f.length)) continue;
        n++;
        if (!groups.has(s)) groups.set(s, []);
        groups.get(s).push([id, text, found.flat().sort((a, b) => a[0] - b[0])]);
      }
      const d = n % 100, e = n % 10, word = d > 10 && d < 20 ? 'мест' : e === 1 ? 'место' : e > 1 && e < 5 ? 'места' : 'мест';
      count.textContent = n ? `Нашлось: ${n} ${word}` : `«${raw}» здесь не встречается. Попробуйте другое слово или его начало.`;
      out.replaceChildren(...[...groups].map(([s, list]) => el('section', null, el('h2', { text: title(s) }), list.map(([id, text, f]) => {
        let a = Math.max(0, f[0][0] - 90), z = Math.min(text.length, f[0][0] + 170);
        if (a) a = text.indexOf(' ', a) + 1;
        if (z < text.length) z = text.lastIndexOf(' ', z);
        const box = el('a', { class: 'hit', href: `${s}.html#${id}` }, a ? '…' : '');
        let at = a;
        for (const [i, l] of f) { if (i < at || i + l > z) continue; box.append(text.slice(at, i), el('mark', { text: text.slice(i, i + l) })); at = i + l; }
        box.append(z < text.length ? text.slice(at, z).replace(/[\s,;:—–-]+$/, '') + '…' : text.slice(at, z));
        return box;
      }))));
    }
    $('.find').addEventListener('submit', (e) => { e.preventDefault(); run(); });
    q.addEventListener('input', wait(run, 160));
    q.value = new URLSearchParams(location.search).get('q') || '';
    run();
    if (!q.value) q.focus();
  }

  /* ---------- общие события ---------- */
  D.addEventListener('click', (e) => {
    const plainClick = !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && e.button === 0;
    const op = e.target.closest('[data-open]');
    if (op && plainClick) {
      if (op.dataset.open === 'toc' && 'showModal' in HTMLDialogElement.prototype) { e.preventDefault(); closePop(); showView(false); openToc(); return; }
      if (op.dataset.open === 'view') { closePop(); viewBtn = op; showView(!viewOpen()); return; }
    }
    if (viewOpen() && !view.contains(e.target) && !e.target.closest('.toast')) showView(false);
    const ref = e.target.closest('.ref');
    if (ref && plainClick && ref.getAttribute('href').split('#')[0] !== page + '.html') { e.preventDefault(); openPop(ref); return; }
    if (!e.target.closest('.pop')) closePop();
  });
  D.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (viewOpen()) { showView(false); viewBtn.focus(); } else closePop(true);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || (toc && toc.open) || viewOpen()) return;
    if (e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (kind !== 'chapter' && kind !== 'own') return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const a = $(e.key === 'ArrowRight' ? '.pager a[rel=next]' : '.pager a[rel=prev]');
      if (a) { e.preventDefault(); a.click(); }
    } else if (e.key === '+' || e.key === '=') setSize(1);
    else if (e.key === '-' || e.key === '−') setSize(-1);
  });
  if (window.matchMedia) {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', () => { if (!V.value.theme) { V.apply(V.value); paintTheme(); } });
  }

  window.CLOWN = { $, $$, el, store, toast, reading, goTo, tracker: null, X, closePop };
  viewBtn = $('[data-open=view]');
  paintTheme();
  paintStates();
  if (kind === 'chapter') chapterPage();
  if (kind === 'home') homePage();
  if (kind === 'marks') marksPage();
  if (kind === 'search') searchPage();
  addEventListener('pageshow', (e) => { if (e.persisted) { paintStates(); if (kind === 'marks') marksPage(); } });
})();
