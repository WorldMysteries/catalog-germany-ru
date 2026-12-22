// Вид страницы, оглавление, закладки, место чтения и удар по шару в шапке.
// Всё хранится в браузере читателя. Без скриптов страницы тоже читаются.
(() => {
  'use strict';

  const CHAPTERS = [
    'Красная карточка', 'Стойка портье', 'Бильярдная', 'Юбиляр', 'Зачарованный замок', 'Вокзальный ресторан', 'Демократ по убеждению',
    'Знакомый почерк', 'Возвращение в Блессенфельд', 'Аббатство', 'Точное время', 'Балкон', 'Первый кусок',
  ].map((title, i) => ({ n: i + 1, title, file: `glava-${String(i + 1).padStart(2, '0')}.html` }));
  const EXTRA = [['geroi.html', 'Герои'], ['mesta.html', 'Места'], ['khronika.html', 'Хроника'], ['motivy.html', 'Мотивы'], ['o-romane.html', 'О романе']];

  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // Хранилище. Если браузер его запрещает, помним до закрытия страницы.
  const KEY = 'bilyard:', memory = {};
  const get = (k, d) => {
    try { const v = localStorage.getItem(KEY + k); return v === null ? (k in memory ? memory[k] : d) : JSON.parse(v); } catch { return k in memory ? memory[k] : d; }
  };
  const set = (k, v) => { memory[k] = v; try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* останется в memory */ } };

  /* ---------- Вид ---------- */
  const THEMES = { paper: 'Бумага', sepia: 'Сепия', cloth: 'Сукно', night: 'Ночь' };
  const FONTS = { serif: 'С засечками', sans: 'Без засечек' };
  const LEADS = { tight: 'Плотно', normal: 'Обычно', loose: 'Просторно' };
  const look = () => ({ theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'paper', size: 3, font: 'serif', lead: 'normal', ...get('vid', {}) });
  const dress = () => { for (const [k, v] of Object.entries(get('vid', {}))) root.dataset[k] = v; };

  function setLook(key, value) {
    set('vid', { ...get('vid', {}), [key]: value });
    // текст меняет размер, а читатель остаётся на том же абзаце
    const block = blocks.length ? blocks[current()] : null, before = block && block.getBoundingClientRect().top;
    dress();
    if (block) scrollBy({ top: block.getBoundingClientRect().top - before, behavior: 'instant' });
    paintLook();
  }

  const pick = (key, options, cls) => Object.entries(options).map(([v, name]) => `<button type="button" class="${cls}${v}" data-look="${key}" data-value="${v}">${name}</button>`).join('');

  function paintLook() {
    const box = $('.look'); if (!box) return;
    const now = look();
    $$('[data-look]', box).forEach(b => b.setAttribute('aria-pressed', String(now[b.dataset.look]) === b.dataset.value));
    $('output', box).textContent = `${now.size} из 6`;
    $('[data-step="-1"]', box).disabled = now.size <= 1;
    $('[data-step="1"]', box).disabled = now.size >= 6;
  }

  function toggleLook(button) {
    const open = $('.look');
    if (open) { open.remove(); button?.setAttribute('aria-expanded', 'false'); return; }
    const box = document.createElement('div');
    box.className = 'look';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Вид страницы');
    box.innerHTML =
      `<fieldset><legend>Тема</legend><div class="row">${pick('theme', THEMES, 'sw-')}</div></fieldset>` +
      '<fieldset><legend>Размер текста</legend><div class="row size"><button type="button" data-step="-1" aria-label="Меньше">А−</button><output aria-live="polite"></output><button type="button" data-step="1" aria-label="Больше">А+</button></div></fieldset>' +
      `<fieldset><legend>Шрифт</legend><div class="row">${pick('font', FONTS, 'f-')}</div></fieldset>` +
      `<fieldset><legend>Строки</legend><div class="row">${pick('lead', LEADS, 'l-')}</div></fieldset>`;
    document.body.append(box);
    button?.setAttribute('aria-expanded', 'true');
    paintLook();
    $('button', box).focus({ preventScroll: true });
  }

  /* ---------- Закладки ---------- */
  const place = m => { const c = CHAPTERS.find(x => x.file === m.f); return c ? `Глава ${c.n}. ${c.title}` : ''; };
  const markItem = (m, i) => `<li><a href="${m.f}#${m.p}"><b>${place(m)}</b><span>${esc(m.s)}</span></a><button type="button" class="drop" data-drop="${i}">Убрать</button></li>`;

  function toggleMark() {
    if (!blocks.length) return;
    const el = markable(), list = get('zakladki', []), at = list.findIndex(m => m.f === file && m.p === el.id);
    if (at >= 0) { list.splice(at, 1); say('Закладка убрана'); }
    else {
      const copy = el.cloneNode(true);
      $$('.n-txt', copy).forEach(n => n.remove());
      const text = copy.textContent.replace(/\s+/g, ' ').trim();
      list.push({ f: file, p: el.id, s: text.length > 90 ? text.slice(0, 90).replace(/[\s,.:;«(]+\S*$/, '') + '…' : text });
      say(`Закладка у абзаца «${text.split(' ').slice(0, 5).join(' ')}…»`);
    }
    set('zakladki', list);
    paintMarks();
  }

  function paintMarks() {
    const list = get('zakladki', []).filter(m => m.f === file).map(m => m.p);
    blocks.forEach(b => b.classList.toggle('is-marked', list.includes(b.id)));
    paintMarkButton();
    const home = $('#zakladki');
    if (home) {
      const all = get('zakladki', []);
      home.hidden = !all.length;
      $('ul', home).innerHTML = all.map(markItem).join('');
    }
  }

  function paintMarkButton() {
    const b = $('[data-act="mark"]'); if (!b || !blocks.length) return;
    const on = markable().classList.contains('is-marked');
    b.setAttribute('aria-pressed', on);
    $('.word', b).textContent = on ? 'Убрать закладку' : 'Закладка';
  }

  let sayTimer;
  function say(text) {
    let box = $('.say');
    if (!box) { box = document.createElement('div'); box.className = 'say'; box.setAttribute('role', 'status'); document.body.append(box); }
    box.textContent = text;
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => box.remove(), 2600);
  }

  /* ---------- Выдвижное оглавление ---------- */
  function openContents() {
    const done = get('prochitano', {}), marks = get('zakladki', []);
    const d = document.createElement('dialog');
    d.className = 'drawer';
    d.setAttribute('aria-label', 'Оглавление');
    d.innerHTML =
      '<header><span>Оглавление</span><button type="button" data-act="close">Закрыть</button></header><nav>' +
      `<ol>${CHAPTERS.map(c => `<li class="${done[c.file] ? 'is-read' : ''}"><a href="${c.file}"${c.file === file ? ' aria-current="page"' : ''}><i>${c.n}</i><span>${c.title}</span></a></li>`).join('')}</ol>` +
      (marks.length ? `<h3>Закладки</h3><ul class="marks-list">${marks.map(markItem).join('')}</ul>` : '') +
      `<h3>О книге</h3><ul class="plain"><li><a href="index.html">Обложка</a></li>${EXTRA.map(([f, t]) => `<li><a href="${f}"${f === file ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul></nav>`;
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    document.body.append(d);
    d.showModal();
    $('[aria-current]', d)?.scrollIntoView({ block: 'center' });
  }

  /* ---------- Удар: белый шар проходит свою траекторию и толкает красный ---------- */
  function hit(box, ms) {
    if (calm.matches || !box || !box.animate || box.dataset.busy) return;
    const svg = $('.lines', box), paths = $$('path', svg), balls = $$('.ball', box);
    if (paths.length < 2 || balls.length < 2) return;
    const w = svg.clientWidth / 200, h = svg.clientHeight / 100;
    const roll = (path, ball, duration, delay, easing) => {
      const pts = path.getAttribute('d').slice(1).split('L').map(p => p.split(' ').map(Number)), way = [0];
      for (let i = 1; i < pts.length; i++) way[i] = way[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * w, (pts[i][1] - pts[i - 1][1]) * h);
      const all = way[way.length - 1], timing = { duration, delay, easing, fill: 'backwards' };
      path.animate([{ strokeDasharray: `${all} ${all}`, strokeDashoffset: all }, { strokeDasharray: `${all} ${all}`, strokeDashoffset: 0 }], timing);
      return ball.animate(pts.map((p, i) => ({ left: `${p[0] / 2}%`, top: `${p[1]}%`, offset: way[i] / all })), timing);
    };
    box.dataset.busy = '1';
    roll(paths[0], balls[0], ms, 0, 'cubic-bezier(.22, .5, .62, .96)');
    roll(paths[1], balls[1], 900, ms - 40, 'cubic-bezier(.1, .6, .3, 1)').finished.finally(() => { delete box.dataset.busy; });
  }

  /* ---------- Чтение: место, полоса, прочитанные главы ---------- */
  let file = '', page = '', blocks = [], bar = null, lastY = 0, part = 0, ticking = false, saveTimer;

  // первый абзац, который ещё виден под верхним бортом
  function current() {
    let lo = 0, hi = blocks.length - 1, found = hi;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (blocks[mid].getBoundingClientRect().bottom > 76) { found = mid; hi = mid - 1; } else lo = mid + 1;
    }
    return found;
  }

  // закладку ставим на абзац, начало которого видно на экране: так её сразу видно
  function markable() {
    const i = current(), next = blocks[i + 1];
    return blocks[i].getBoundingClientRect().top < 40 && next && next.getBoundingClientRect().top < innerHeight * 0.6 ? next : blocks[i];
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = scrollY;
      if (page === 'chapter' && bar) {
        const text = $('.text');
        const end = text.getBoundingClientRect().bottom + y - innerHeight, p = end > 0 ? Math.min(1, Math.max(0, y / end)) : 1;
        part = p;
        bar.style.setProperty('--p', p.toFixed(4));
        if (Math.abs(y - lastY) > 6) { bar.classList.toggle('is-away', y > lastY && y > 260 && !$('.look')); lastY = y; }
        if (p > .985 && y > 40) markRead();
        clearTimeout(saveTimer);
        saveTimer = setTimeout(remember, 180);
      }
    });
  }

  function remember() {
    if (page !== 'chapter' || !blocks.length) return;
    set('mesto', { f: file, p: blocks[current()].id, end: part > .985 && scrollY > 40 });
    paintMarkButton();
  }

  function markRead() {
    const done = get('prochitano', {});
    if (done[file]) return;
    done[file] = 1;
    set('prochitano', done);
    paintRead();
  }

  function paintRead() {
    const done = get('prochitano', {});
    $$('.rail li').forEach((li, i) => li.classList.toggle('is-read', !!done[CHAPTERS[i].file]));
    $$('.toc [data-file]').forEach(li => {
      const w = $('.toc-w', li), tag = $('.toc-read', w);
      if (done[li.dataset.file] && !tag) w.insertAdjacentHTML('beforeend', '<span class="toc-read">прочитано</span>');
    });
  }

  function paintHome() {
    const last = get('mesto', null), go = $('#go'), go2 = $('#go2');
    let c = last && CHAPTERS.find(x => x.file === last.f), at = last && last.p !== 'p1' ? '#' + last.p : '';
    if (c && last.end) { c = CHAPTERS[c.n]; at = ''; } // глава дочитана, продолжаем со следующей
    if (!go || !c) return;
    go.href = c.file + at;
    go.textContent = `Продолжить: глава ${c.n}, «${c.title}»`;
    go2.href = CHAPTERS[0].file;
    go2.textContent = 'Начать с первой главы';
  }

  /* ---------- События: вешаются один раз на весь документ ---------- */
  function onClick(e) {
    const el = e.target.closest('a, button');
    const panel = $('.look');
    if (panel && !panel.contains(e.target) && !e.target.closest('[data-act="look"]')) toggleLook($('[data-act="look"]'));
    if (!el) return;
    const { act, look: key, value, step, drop } = el.dataset;
    if (act === 'toc' && page !== 'home') { e.preventDefault(); openContents(); }
    else if (act === 'close') el.closest('dialog').close();
    else if (act === 'look') toggleLook(el);
    else if (act === 'mark') toggleMark();
    else if (key) setLook(key, value);
    else if (step) setLook('size', Math.min(6, Math.max(1, look().size + Number(step))));
    else if (drop) {
      const list = get('zakladki', []);
      list.splice(Number(drop), 1);
      set('zakladki', list);
      paintMarks();
      const d = el.closest('dialog');
      if (d) { d.close(); openContents(); }
    } else if (el.matches('.n-ref')) {
      e.preventDefault();
      const n = el.closest('.n'), on = n.classList.toggle('is-open');
      el.setAttribute('aria-expanded', on);
    } else if (el.closest('.drawer') && el.matches('a')) el.closest('dialog').close();
  }

  function onKey(e) {
    if (e.key === 'Escape' && $('.look')) { const b = $('[data-act="look"]'); toggleLook(b); b.focus(); return; }
    if (e.key === ' ' && e.target.matches?.('.n-ref')) { e.preventDefault(); e.target.click(); return; }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || $('dialog[open]') || $('.look')) return;
    const rel = { ArrowRight: 'next', ArrowLeft: 'prev' }[e.key];
    if (rel) $(`a[rel="${rel}"]`)?.click();
  }

  function mount() {
    file = document.body.dataset.file || '';
    page = document.body.dataset.page || '';
    bar = $('.bar');
    blocks = page === 'chapter' ? $$('.text [id^="p"]') : [];
    lastY = scrollY;
    dress();
    paintRead();
    paintMarks();
    if (page === 'home') paintHome();
    if (page === 'chapter') { onScroll(); remember(); if (scrollY < 200) hit($('.band'), 1100 + 70 * Number(document.body.dataset.n || 1)); }
    $$('.toc a').forEach(a => a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hit($('.mini', a), 900); }));
  }

  root.classList.remove('no-js');
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  mount();

  window.Kniga = { mount, CHAPTERS, EXTRA };
})();
