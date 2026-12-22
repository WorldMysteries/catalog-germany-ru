/* Страницы чтения: вид, прогресс, закладки, содержание. Список страниц лежит в book.js */
(() => {
  const root = document.documentElement;
  const KEY = 'kafka-process';
  const SPEED = 180;             // слов в минуту
  const file = root.dataset.page + '.html';
  const page = BOOK.find(b => b.f === file);
  const LINE = 74 + 4 * (page ? page.ch : 0);   // нижний край шапки, px: отсюда начинается чтение

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let state = { view: {}, pages: {}, marks: [], ...read() };
  const update = fn => {
    state = { ...state, ...read() };
    fn(state);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  };

  const VIEW = {
    theme: ['Фон', { paper: 'День', sepia: 'Сепия', night: 'Ночь' }],
    face: ['Шрифт', { serif: 'С засечками', sans: 'Без засечек' }],
    lead: ['Между строк', { tight: 'Плотно', mid: 'Обычно', loose: 'Свободно' }],
    measure: ['Длина строки', { narrow: 'Короткая', mid: 'Средняя', wide: 'Длинная' }],
    align: ['Правый край', { left: 'Свободный', justify: 'Ровный' }]
  };
  const view = {
    theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'paper',
    face: 'serif', lead: 'mid', measure: 'mid', align: 'left', ...state.view
  };
  const DOORS = {
    day: ['#1a2f26', '#223c31', '#2c4b3e', '#3a5d4e', '#476f5d', '#8fae98', '#a9c3ad', '#c2d5c2', '#d6e3d1', '#e6eee0'],
    night: ['#070d0a', '#0b140f', '#111d17', '#182820', '#1f3329', '#263e32', '#2d493b', '#345444', '#3b5f4d', '#426a56']
  };

  const paint = () => {
    for (const k in VIEW) root.dataset[k] = view[k];
    if (view.size) root.style.setProperty('--size', view.size + 'px');
    const ch = page ? page.ch : 0;
    const frames = DOORS[view.theme === 'night' ? 'night' : 'day'].slice(0, ch).flatMap((c, i) =>
      [1, -1].map(side => `inset calc(var(--jamb) * ${side * (i + 1)}) calc(var(--lintel) * ${i + 1}) 0 0 ${c}`));
    root.style.setProperty('--ch', ch);
    root.style.setProperty('--frames', frames.join(', ') || 'none');
  };
  paint();

  document.addEventListener('DOMContentLoaded', () => {
    const $ = (sel, el = document) => el.querySelector(sel);
    const text = $('#text');
    const bar = $('.bar');
    const pars = page ? [...text.querySelectorAll('p')] : [];

    /* Неразрывные пробелы у тире, коротких слов и в «Йозеф К.» */
    const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      let t = walk.currentNode.data
        .replace(/ (же|бы|ли|ль|б|ж)(?!\p{L})/gu, '\u00A0$1')
        .replace(/ ([—–])/g, '\u00A0$1')
        .replace(/^(\s*—) /, '$1\u00A0')
        .replace(/(Йозеф\p{L}*) К\./gu, '$1\u00A0К.');
      for (let i = 0; i < 2; i++) t = t.replace(/(^|[\s(«„])(\p{L}{1,2}) (?=\S)/gu, '$1$2\u00A0');
      walk.currentNode.data = t;
    }
    pars.forEach((p, i) => { p.id = 'p' + (i + 1); });

    /* Панели */
    const icon = d => `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${d}"/></svg>`;
    const group = ([k, [name, opts]]) => `<fieldset><legend>${name}</legend><div class="opts">${Object.entries(opts).map(([v, label]) =>
      `<label class="${v}"><input type="radio" name="${k}" value="${v}"${view[k] === v ? ' checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>`;
    bar.insertAdjacentHTML('beforeend', `
      <p class="now">${page ? `<span class="title">${page.t}</span><span class="left"></span>` : ''}</p>
      <button type="button" data-do="toc" aria-label="Содержание">${icon('M2 5h16M2 10h16M2 15h10')}<span>Содержание</span></button>
      ${page ? `<button type="button" data-do="mark" aria-label="Закладка">${icon('M5 2.5h10v15l-5-4.2-5 4.2z')}<span>Закладка</span></button>` : ''}
      <button type="button" data-do="view" aria-label="Вид страницы" aria-expanded="false" aria-controls="view"><b aria-hidden="true">Аа</b><span>Вид</span></button>
      <div class="panel" id="view" hidden>
        <div class="size"><button type="button" data-size="-1" aria-label="Уменьшить текст">А−</button><output aria-label="Размер текста"></output><button type="button" data-size="1" aria-label="Увеличить текст">А+</button></div>
        ${Object.entries(VIEW).map(group).join('')}
      </div>`);
    document.body.insertAdjacentHTML('beforeend',
      '<div class="line"></div><p class="toast" role="status"></p><dialog class="drawer" aria-label="Содержание и закладки"></dialog>');
    const panel = $('#view'), viewBtn = $('[data-do="view"]'), markBtn = $('[data-do="mark"]');
    const line = $('.line'), toast = $('.toast'), drawer = $('.drawer'), left = $('.now .left');

    let toastTimer;
    const say = (msg, label, act) => {
      toast.textContent = msg;
      if (label) {
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
        b.onclick = () => { act(); toast.textContent = ''; };
        toast.append(b);
      }
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.textContent = ''; }, label ? 7000 : 2400);
    };

    /* Место в тексте: номер абзаца и доля прочитанного внутри него */
    const spot = () => {
      let i = pars.findIndex(p => p.getBoundingClientRect().bottom > LINE);
      if (i < 0) i = pars.length - 1;
      const r = pars[i].getBoundingClientRect();
      return { i, k: Math.min(1, Math.max(0, (LINE - r.top) / r.height)) };
    };
    const goTo = ({ i, k }) => {
      const r = pars[Math.min(i, pars.length - 1)].getBoundingClientRect();
      scrollTo({ top: scrollY + r.top + k * r.height - LINE, behavior: 'instant' });
    };

    /* Вид страницы. При любой перемене строка перед глазами остаётся на месте */
    const size = () => Math.round(parseFloat(getComputedStyle(root).getPropertyValue('--size')));
    const setView = (k, v) => {
      const at = pars.length && spot();
      view[k] = v;
      update(s => { s.view = { ...s.view, [k]: v }; });
      paint();
      $('output', panel).value = size();
      if (at && scrollY > 200) goTo(at);
    };
    $('output', panel).value = size();
    const showPanel = on => { panel.hidden = !on; viewBtn.setAttribute('aria-expanded', on); };
    panel.addEventListener('change', e => setView(e.target.name, e.target.value));

    /* Содержание и закладки */
    let tab = 'toc';
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const fill = () => {
      const pct = f => { const s = state.pages[f]; return !s ? '' : s.done ? 'прочитано' : Math.round(s.p * 100) + ' %'; };
      const toc = '<ol>' + [...new Set(BOOK.map(b => b.ch))].map(ch => `<li><b>${ch}</b><div>${BOOK.filter(b => b.ch === ch).map(b =>
        `<a href="${b.f}"${b.f === file ? ' aria-current="page"' : ''}><span>${b.t}</span><small>${pct(b.f)}</small></a>`).join('')}</div></li>`).join('') + '</ol>';
      const marks = state.marks.length
        ? '<ul>' + state.marks.map((m, i) => `<li><a href="${m.f}#p${m.i + 1}"><span>${esc(m.x)}</span><small>${esc(m.t)}</small></a><button type="button" data-drop="${i}">Удалить закладку</button></li>`).join('') + '</ul>'
        : '<p class="none">Закладок пока нет. Кнопка с ленточкой наверху отметит абзац, который сейчас на экране.</p>';
      drawer.innerHTML = `<header>
          <button type="button" data-tab="toc" aria-pressed="${tab === 'toc'}">Содержание</button>
          <button type="button" data-tab="marks" aria-pressed="${tab === 'marks'}">Закладки${state.marks.length ? ' ' + state.marks.length : ''}</button>
          <button type="button" data-tab="" aria-label="Закрыть">${icon('M4 4l12 12M16 4L4 16')}</button>
        </header>${tab === 'toc' ? toc : marks}<footer><a href="index.html">Обложка</a><a href="geroi.html">Герои и места</a></footer>`;
    };
    drawer.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (e.target === drawer || e.target.closest('a') || b?.dataset.tab === '') return drawer.close();
      if (!b) return;
      if (b.dataset.tab) tab = b.dataset.tab;
      if (b.dataset.drop) {
        update(s => { s.marks = s.marks.filter((m, i) => i !== +b.dataset.drop); });
        if (page) showMarks();
      }
      fill();
      $('[aria-pressed="true"]', drawer).focus();
    });

    bar.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.do === 'toc') { showPanel(false); fill(); drawer.showModal(); }
      if (b.dataset.do === 'mark') toggleMark();
      if (b.dataset.do === 'view') showPanel(panel.hidden);
      if (b.dataset.size) setView('size', Math.min(32, Math.max(15, size() + +b.dataset.size)));
    });
    document.addEventListener('pointerdown', e => {
      if (!panel.hidden && !e.target.closest('.panel, [data-do="view"]')) showPanel(false);
    });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && !panel.hidden) { showPanel(false); viewBtn.focus(); }
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || drawer.open || e.target.closest?.('input')) return;
      const rel = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key];
      if (rel) $(`.turn a[rel="${rel}"]`)?.click();
    });

    if (!page) return;   // дальше только страницы самого романа

    /* Закладки */
    const mine = i => state.marks.some(m => m.f === file && m.i === i);
    const onScreen = p => { const r = p.getBoundingClientRect(); return r.bottom > LINE && r.top < innerHeight - 40; };
    const showMarks = () => {
      pars.forEach((p, i) => p.classList.toggle('marked', mine(i)));
      markBtn.classList.toggle('on', pars.some((p, i) => mine(i) && onScreen(p)));
    };
    const order = m => BOOK.findIndex(b => b.f === m.f) * 1e4 + m.i;
    const toggleMark = () => {
      const old = pars.findIndex((p, i) => mine(i) && onScreen(p));
      if (old >= 0) {
        update(s => { s.marks = s.marks.filter(m => m.f !== file || m.i !== old); });
        say('Закладка снята');
      } else {
        let i = pars.findIndex(p => { const y = p.getBoundingClientRect().top; return y > LINE - 34 && y < innerHeight * .6; });
        if (i < 0) i = spot().i;
        const mark = { f: file, i, t: page.t, x: pars[i].textContent.trim().slice(0, 110) + '…' };
        update(s => { s.marks = [...s.marks, mark].sort((a, b) => order(a) - order(b)); });
        say('Закладка поставлена');
      }
      showMarks();
    };

    /* Прогресс */
    const words = text.textContent.trim().split(/\s+/).length;
    const share = () => {
      const r = text.getBoundingClientRect();
      return Math.min(1, Math.max(0, (innerHeight - r.top) / r.height));
    };
    const track = () => {
      const p = share();
      line.style.transform = `scaleX(${p})`;
      left.textContent = p > .99 ? 'прочитано' : `${Math.round(p * 100)} %, ещё ${Math.ceil(words * (1 - p) / SPEED)} мин`;
      markBtn.classList.toggle('on', state.marks.some(m => m.f === file && pars[m.i] && onScreen(pars[m.i])));
    };
    const store = () => {
      const p = share(), { i, k } = spot();
      update(s => {
        const done = p > .985 || !!s.pages[file]?.done;
        s.pages = { ...s.pages, [file]: { i, k: +k.toFixed(3), p: +p.toFixed(3), done } };
        s.last = file;
      });
    };

    /* Возврат к месту, где чтение остановилось */
    history.scrollRestoration = 'manual';
    const saved = state.pages[file];
    const hash = /^#p(\d+)$/.exec(location.hash);
    const start = hash ? { i: hash[1] - 1, k: 0 } : saved && !saved.done && (saved.i > 1 || saved.k > .3) ? saved : null;
    if (start) {
      let moved = false;
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => { moved = true; }, { once: true, passive: true }));
      goTo(start);
      document.fonts?.ready.then(() => { if (!moved) goTo(start); });
      if (!hash) say('Открыто там, где вы остановились.', 'К началу', () => scrollTo({ top: 0 }));
    }

    let prev = scrollY, timer, queued = false;
    addEventListener('scroll', () => {
      if (Math.abs(scrollY - prev) > 6) {
        bar.classList.toggle('away', scrollY > prev && scrollY > 260 && panel.hidden);
        prev = scrollY;
      }
      if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; track(); }); }
      clearTimeout(timer);
      timer = setTimeout(store, 350);
    }, { passive: true });
    addEventListener('resize', track);
    addEventListener('pagehide', store);
    showMarks();
    track();
  });
})();
