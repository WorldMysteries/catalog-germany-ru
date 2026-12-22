/* Франц Кафка. «Замок». Общий скрипт книги: оформление, содержание, вид текста, закладки. */
(() => {
  'use strict';

  // [номер, название, минут чтения]. Глава без минут ещё не опубликована.
  const CHAPTERS = [
    [1, 'Прибытие', 36],
    [2, 'Барнабас', 38],
    [3, 'Фрида', 18],
    [4, 'Первый разговор с трактирщицей', 27],
    [5, 'У старосты', 37],
    [6, 'Второй разговор с трактирщицей', 27],
    [7, 'Учитель', 18],
    [8, 'Ожидание Кламма', 15],
    [9, 'Борьба против допроса', 17],
    [10, 'На улице', 10],
    [11, 'В школе', 8],
    [12, 'Помощники', 10],
    [13, 'Ганс', 32],
    [14, 'Упрёк Фриды', 20],
    [15, 'У Амалии', 15],
    [16, '[Ольга]', 31],
    [17, 'Тайна Амалии', 32],
    [18, 'Кара Амалии', 17],
    [19, 'Хождение с просьбами', 17],
    [20, 'Планы Ольги', 28],
    [21, '[Иеремия]', 13],
    [22, '[Ночной вызов]', 33],
    [23, '[Бюргель]', 32],
    [24, '[Утро в коридоре]', 32],
    [25, '[Пепи]', 55]
  ];

  const VIEW = [
    ['theme', 'Фон', [['sneg', 'Снег'], ['lampa', 'Лампа'], ['noch', 'Ночь']]],
    ['font', 'Шрифт', [['serif', 'С засечками'], ['sans', 'Без засечек']]],
    ['leading', 'Расстояние между строками', [['1.45', 'Тесно'], ['1.62', 'Обычно'], ['1.85', 'Свободно']]],
    ['measure', 'Длина строки', [['28em', 'Короткая'], ['33em', 'Средняя'], ['40em', 'Длинная']]],
    ['align', 'Выравнивание', [['left', 'По левому краю'], ['justify', 'По ширине']]]
  ];

  const file = n => 'glava-' + String(n).padStart(2, '0') + '.html';

  /* ---------- память читателя ---------- */

  const KEY = 'kafka-zamok';
  const state = {
    theme: '', font: 'serif', size: 19, leading: '1.62', measure: '33em', align: 'left',
    pos: {}, done: {}, last: 0, marks: []
  };
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* память недоступна */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* память недоступна */ } };

  /* ---------- оформление ---------- */

  const css = `
:root{--serif:'Literata',Georgia,'PT Serif','Times New Roman',serif;--display:'Old Standard TT','Literata',Georgia,serif;--sans:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',sans-serif;--text:var(--serif);color-scheme:light;
--bg:#edf1f2;--panel:#f8fafa;--ink:#1b262e;--soft:#53626c;--line:#c2cdd2;--red:#a32c45;--wood:#e3b84e}
[data-font=sans]{--text:var(--sans)}
[data-theme=lampa]{--bg:#f4e8cf;--panel:#fbf4e4;--ink:#33271a;--soft:#6f5d45;--line:#dac8a3;--red:#98321f;--wood:#dba43c}
[data-theme=noch]{--bg:#11181d;--panel:#1a242b;--ink:#c8d2d6;--soft:#8c9ca5;--line:#2c3941;--red:#e28391;--wood:#d9b04d;color-scheme:dark}
@view-transition{navigation:auto}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%;background:var(--bg)}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--serif)}
a{color:inherit;text-decoration-line:underline;text-decoration-color:var(--red);text-decoration-thickness:1px;text-underline-offset:.22em}
a:hover{color:var(--red)}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
button:hover{color:var(--red)}
:focus-visible{outline:2px solid var(--red);outline-offset:3px;border-radius:2px}
::selection{background:var(--wood);color:#1b262e}

.bar{position:fixed;z-index:10;inset:0 0 auto;display:flex;align-items:stretch;height:3.25rem;padding:0 max(.65rem,env(safe-area-inset-right)) 0 max(.65rem,env(safe-area-inset-left));background:var(--bg);border-bottom:1px solid var(--line);font-size:.9rem;transition:transform .25s ease-out}
.bar-away:not(:focus-within){transform:translateY(-100%)}
.bar a,.bar button{display:flex;align-items:center;padding:0 .6rem;text-decoration:none;white-space:nowrap}
.bar .bar-home{font:1.3rem/1 var(--display)}
.bar-now{flex:1;min-width:0;align-self:center;text-align:center;color:var(--soft);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.bar-now i{font-style:normal;font-variant-numeric:tabular-nums}
.bar [aria-pressed=true]{color:var(--red)}
.bar-cover{position:absolute;justify-content:flex-end;background:none;border:0}
@media(max-width:46rem){.bar-now{visibility:hidden}}
@media(max-width:22rem){.bar a,.bar button{padding:0 .35rem}}
.walk{position:fixed;z-index:11;inset:0 0 auto;height:3px;background:var(--red);transform:scaleX(0);transform-origin:0 0}

.glava{font-family:var(--text);font-size:var(--size,19px);max-width:calc(var(--measure,33em) + 2.5rem);margin:0 auto;padding:clamp(6rem,15vh,9rem) 1.25rem 4rem}
.glava::before{content:attr(data-glava);display:grid;place-items:center;width:3rem;height:3rem;border:1.5px solid var(--red);border-radius:50%;color:var(--red);font:1.35rem/1 var(--display)}
.glava h1{font:400 clamp(2.5rem,8vw,4.25rem)/1.05 var(--display);letter-spacing:-.01em;margin:1.25rem 0 .75rem;text-wrap:balance}
.glava .place{font:italic 1.1rem/1.45 var(--display);color:var(--soft);text-indent:0;text-align:left;margin:0 0 clamp(2.25rem,6vh,3.5rem)}
.glava p{margin:0;line-height:var(--leading,1.62);text-align:var(--align,left);text-indent:1.6em;-webkit-hyphens:auto;hyphens:auto;overflow-wrap:break-word;scroll-margin-top:5rem;hanging-punctuation:first}
.glava .place+p,.glava .letter+p{text-indent:0}
.glava .letter{margin:1.2em 0;padding-left:1.6em}
.glava .letter p{text-indent:0}
.glava .letter p+p{margin-top:.5em}
.marked{position:relative}
.ribbon{position:absolute;left:-1.05rem;margin-top:.3em;width:.5rem;height:1.1em;background:var(--red);clip-path:polygon(0 0,100% 0,100% 100%,50% 72%,0 100%)}

.turn{max-width:calc(var(--measure,33em) + 2.5rem);margin:0 auto;padding:0 1.25rem 6rem;font-size:var(--size,19px);line-height:1.5}
.turn-next{display:block;border-top:1px solid var(--line);padding:2rem 0 2.25rem;font:400 clamp(1.8rem,5vw,2.6rem)/1.15 var(--display);text-decoration:none}
.turn small{display:block;font:1rem/1.4 var(--serif);color:var(--soft);margin-bottom:.35rem}
.turn>p{border-top:1px solid var(--line);margin:0;padding:2rem 0;color:var(--soft)}
.turn-more{display:flex;flex-wrap:wrap;gap:.75rem 2rem;font-size:1.05rem}

.page{max-width:46rem;margin:0 auto;padding:clamp(6rem,15vh,9rem) 1.25rem 6rem;font-size:1.12rem;line-height:1.62}
.page h1{font:400 clamp(2.75rem,8vw,4.5rem)/1.05 var(--display);margin:0 0 2rem;text-wrap:balance}
.page h2{font:400 1.9rem/1.2 var(--display);margin:3rem 0 .75rem}
.page p{margin:0 0 1em;max-width:36em}

.panel{position:fixed;inset:0 0 0 auto;margin:0;width:min(25rem,100vw);height:100dvh;max-width:none;max-height:none;padding:0;border:0;border-left:1px solid var(--line);background:var(--panel);color:var(--ink);overflow:auto;overscroll-behavior:contain;line-height:1.45}
.panel::backdrop{background:rgb(8 14 18/.4)}
.panel>*{padding:1rem 1.5rem 3rem}
.panel h2{font:400 1.65rem/1.2 var(--display);margin:0}
.panel-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem}
.panel-top button{padding:.8rem 0;color:var(--soft);text-decoration:underline;text-underline-offset:.22em}
.panel ol{margin:0 0 1.5rem;padding:0 0 0 2.2rem}
.panel ol li{padding:.42rem 0 .42rem .3rem;color:var(--soft)}
.panel ol a{color:var(--ink);text-decoration:none}
.panel ol a:hover,.panel [aria-current] a{color:var(--red)}
.panel li::marker{font-variant-numeric:tabular-nums}
.panel-links{display:flex;flex-wrap:wrap;gap:.5rem 1.25rem;margin:0 0 2rem;padding-top:1.25rem;border-top:1px solid var(--line)}
.marks{list-style:none;margin:.75rem 0 0;padding:0}
.marks li{display:flex;gap:1rem;justify-content:space-between;align-items:baseline;padding:.6rem 0;border-top:1px solid var(--line)}
.marks a{text-decoration:none}
.marks button{color:var(--soft);padding:.25rem 0}
.marks .empty{color:var(--soft)}
.panel-view::backdrop{background:none}
.panel fieldset{border:0;margin:0 0 1.35rem;padding:0;min-width:0}
.panel legend,.size{color:var(--soft);padding:0;margin-bottom:.45rem}
.size{display:block;margin-bottom:1.35rem}
.size output{color:var(--ink);font-variant-numeric:tabular-nums;margin-left:.35em}
.size input{display:block;width:100%;height:2.25rem;margin:0;accent-color:var(--red)}
.seg{display:flex;border:1px solid var(--line);border-radius:3px;overflow:hidden}
.seg label{flex:1;position:relative;text-align:center;font-size:.92rem}
.seg label+label{border-left:1px solid var(--line)}
.seg input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.seg span{display:block;padding:.7rem .3rem}
.seg input:checked+span{background:var(--ink);color:var(--bg)}
.seg input:focus-visible+span{outline:2px solid var(--red);outline-offset:-4px}
@media(max-width:40rem){.panel-view{inset:auto 0 0;width:100vw;height:auto;max-height:62dvh;border-left:0;border-top:1px solid var(--line)}}

.toast{position:fixed;z-index:20;left:50%;bottom:max(1.25rem,env(safe-area-inset-bottom));width:max-content;max-width:calc(100vw - 2rem);padding:.8rem 1.2rem;background:var(--ink);color:var(--bg);border-radius:3px;font-size:.95rem;line-height:1.4;transform:translate(-50%,.75rem);opacity:0;visibility:hidden;transition:opacity .2s,transform .2s,visibility .2s}
.toast.on{opacity:1;visibility:visible;transform:translate(-50%,0)}
.toast button{padding:.2rem 0;margin-left:.5rem;text-decoration:underline;text-underline-offset:.22em}
.toast button:hover{color:inherit}
@media(prefers-reduced-motion:reduce){.bar,.toast{transition:none}@view-transition{navigation:none}}
@media print{.bar,.walk,.turn,.toast,.panel{display:none!important}.glava{max-width:none;padding:0}}
`;

  const root = document.documentElement;
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const theme = () => state.theme || (dark.matches ? 'noch' : 'sneg');
  const tint = document.createElement('meta');
  tint.name = 'theme-color';

  function apply() {
    root.dataset.theme = theme();
    root.dataset.font = state.font;
    root.style.setProperty('--size', state.size + 'px');
    ['leading', 'measure', 'align'].forEach(k => root.style.setProperty('--' + k, state[k]));
    tint.content = { sneg: '#edf1f2', lampa: '#f4e8cf', noch: '#11181d' }[theme()];
  }

  const style = document.createElement('style');
  style.textContent = css;
  const fonts = document.createElement('link');
  fonts.rel = 'stylesheet';
  fonts.href = 'https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;1,7..72,400&family=Old+Standard+TT:ital@0;1&display=swap';
  const icon = document.createElement('link');
  icon.rel = 'icon';
  icon.href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="4" fill="#edf1f2"/><g fill="#a32c45"><rect x="4" y="17" width="9" height="6"/><rect x="11" y="12" width="7" height="7"/><rect x="17" y="18" width="11" height="6"/><circle cx="22" cy="11" r="5"/></g></svg>');
  document.head.append(style, fonts, icon, tint);
  apply();
  dark.addEventListener('change', apply);

  /* ---------- панели и кнопки ---------- */

  const el = html => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let hold = null; // удерживает читаемый абзац на месте, пока меняется вид текста

  function build(n, cover) {
    const ch = CHAPTERS[n - 1];

    const bar = cover
      ? el(`<div class="bar bar-cover">${state.marks.length ? '<button type="button" data-open="toc">Закладки</button>' : ''}<button type="button" data-open="view">Вид текста</button></div>`)
      : el(`<header class="bar"><a class="bar-home" href="index.html">Замок</a><span class="bar-now">${ch ? `${ch[0]}. ${ch[1]} <i></i>` : ''}</span><button type="button" data-open="toc">Содержание</button>${ch ? '<button type="button" data-mark aria-pressed="false">Закладка</button>' : ''}<button type="button" data-open="view">Вид</button></header>`);

    const toc = el(`<dialog class="panel" aria-label="Содержание и закладки"><div>
      <div class="panel-top"><h2>Содержание</h2><button type="button" data-close>Закрыть</button></div>
      <ol>${CHAPTERS.map(([i, t, m]) => `<li value="${i}"${i === n ? ' aria-current="true"' : ''}>${m ? `<a href="${file(i)}">${t}</a>` : t}</li>`).join('')}</ol>
      <p class="panel-links"><a href="index.html">Титульный лист</a><a href="lica.html">Действующие лица</a><a href="o-knige.html">О романе</a></p>
      <h2>Закладки</h2><ul class="marks"></ul>
    </div></dialog>`);

    const view = el(`<dialog class="panel panel-view" aria-label="Вид текста"><div>
      <div class="panel-top"><h2>Вид текста</h2><button type="button" data-close>Закрыть</button></div>
      <label class="size">Размер букв<output>${state.size}</output><input type="range" name="size" min="15" max="30" value="${state.size}"></label>
      ${VIEW.map(([key, title, options]) => `<fieldset><legend>${title}</legend><div class="seg">${options.map(([v, t]) => `<label><input type="radio" name="${key}" value="${v}"${(key === 'theme' ? theme() : state[key]) === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`).join('')}
    </div></dialog>`);

    const toast = el('<div class="toast" role="status"></div>');
    let timer;
    const say = (text, action, run) => {
      toast.textContent = text;
      if (action) {
        const b = el(`<button type="button">${action}</button>`);
        b.onclick = () => { run(); toast.classList.remove('on'); };
        toast.append(b);
      }
      toast.classList.add('on');
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove('on'), action ? 7000 : 3500);
    };

    const list = toc.querySelector('.marks');
    const renderMarks = () => {
      list.innerHTML = state.marks.length
        ? state.marks.map(([c, i, t, r], k) => `<li><a href="${file(c)}#a${i + 1}-${Math.round((r || 0) * 1000)}">Глава ${c}. <q>${esc(t)}</q></a><button type="button" data-unmark="${k}">Убрать</button></li>`).join('')
        : '<li class="empty">Пока пусто. Кнопка «Закладка» над текстом запоминает абзац, который сейчас вверху экрана.</li>';
    };
    renderMarks();

    const panels = { toc, view };
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-open]');
      if (b) panels[b.dataset.open].showModal();
    });
    [toc, view].forEach(p => p.addEventListener('click', e => {
      if (e.target === p || e.target.closest('[data-close], a')) p.close();
    }));
    list.addEventListener('click', e => {
      const b = e.target.closest('[data-unmark]');
      if (!b) return;
      state.marks.splice(+b.dataset.unmark, 1);
      save(); renderMarks();
      document.dispatchEvent(new Event('marks'));
    });
    view.addEventListener('input', e => {
      const { name, value } = e.target;
      const back = hold && hold();
      state[name] = name === 'size' ? +value : value;
      if (name === 'size') view.querySelector('output').textContent = value;
      apply(); save();
      if (back) back();
    });

    document.body.prepend(bar);
    document.body.append(toc, view, toast);
    return { bar, say, renderMarks };
  }

  /* ---------- страница главы ---------- */

  function reader(n, main, { bar, say, renderMarks }) {
    const paras = [...main.querySelectorAll('p:not(.place)')];
    paras.forEach((p, i) => { p.id = 'a' + (i + 1); });
    const minutes = Math.max(1, Math.round(main.textContent.length / 1100));

    const prev = CHAPTERS[n - 2], next = CHAPTERS[n];
    main.after(el(`<nav class="turn" aria-label="Соседние главы">
      ${next ? (next[2] ? `<a class="turn-next" rel="next" href="${file(next[0])}"><small>Следующая глава</small>${next[0]}. ${next[1]}</a>` : '<p>Следующая глава ещё переводится.</p>') : '<p>Конца у романа нет: Кафка его не дописал.</p>'}
      <div class="turn-more">${prev ? `<a rel="prev" href="${file(prev[0])}">Предыдущая: ${prev[0]}. ${prev[1]}</a>` : ''}<a href="index.html#glavy">К содержанию</a></div>
    </nav>`));

    const walk = el('<div class="walk" aria-hidden="true"></div>');
    document.body.append(walk);
    const left = bar.querySelector('.bar-now i');
    const markButton = bar.querySelector('[data-mark]');

    // Место чтения: номер абзаца вверху экрана и доля абзаца, уже ушедшая за край.
    // Абзацы у Кафки бывают на много экранов, одного номера мало.
    const TOP = 90;
    const current = () => {
      const y = scrollY + TOP;
      let a = 0, b = paras.length - 1;
      while (a < b) {
        const m = (a + b) >> 1;
        if (paras[m].offsetTop + paras[m].offsetHeight > y) b = m; else a = m + 1;
      }
      return [a, Math.min(.999, Math.max(0, (y - paras[a].offsetTop) / paras[a].offsetHeight))];
    };
    const yOf = (i, r) => paras[i].offsetTop + (r || 0) * paras[i].offsetHeight;
    const jump = ([i, r]) => { scrollTo(0, Math.max(0, yOf(i, r) - TOP)); lastY = scrollY; };
    const marked = () => state.marks.findIndex(m => m[0] === n && paras[m[1]] && Math.abs(yOf(m[1], m[3]) - scrollY - TOP) < innerHeight / 2);
    const paint = () => {
      main.querySelectorAll('.ribbon').forEach(r => r.remove());
      state.marks.forEach(m => {
        const p = m[0] === n && paras[m[1]];
        if (!p) return;
        const ribbon = document.createElement('i');
        ribbon.className = 'ribbon';
        ribbon.style.top = (m[3] || 0) * 100 + '%';
        p.classList.add('marked');
        p.append(ribbon);
      });
      markButton.setAttribute('aria-pressed', marked() >= 0);
    };

    let lastY = scrollY, queued = false, timer;
    function track() {
      queued = false;
      const y = scrollY;
      const part = Math.min(1, Math.max(0, y / Math.max(1, main.offsetTop + main.offsetHeight - innerHeight)));
      walk.style.transform = `scaleX(${part})`;
      const rest = Math.round(minutes * (1 - part));
      left.textContent = part >= .99 ? '· конец главы' : `· ещё ${Math.max(1, rest)} мин`;
      if (Math.abs(y - lastY) > 8 || y < 120) {
        bar.classList.toggle('bar-away', y > lastY && y > 120);
        lastY = y;
      }
      const [i, r] = current();
      markButton.setAttribute('aria-pressed', marked() >= 0);
      state.pos[n] = [i, +part.toFixed(3), +r.toFixed(3)];
      state.last = n;
      if (part >= .98) state.done[n] = 1;
      clearTimeout(timer);
      timer = setTimeout(save, 300);
    }

    // Возвращаемся туда, где остановились
    const saved = state.pos[n];
    const fromHash = () => {
      const h = /^#a(\d+)(?:-(\d+))?$/.exec(location.hash);
      return h && paras[h[1] - 1] ? [h[1] - 1, (h[2] || 0) / 1000] : null;
    };
    const target = fromHash() || (saved && saved[1] > .01 && saved[1] < .98 && paras[saved[0]] ? [saved[0], saved[2]] : null);
    let touched = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => { touched = true; }, { once: true, passive: true }));
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (target) {
      jump(target);
      if (!location.hash) say('Вы остановились здесь.', 'К началу главы', () => scrollTo(0, 0));
      const settle = () => document.fonts.ready.then(() => { if (!touched) jump(target); });
      fonts.addEventListener('load', settle);
      settle();
    }
    addEventListener('hashchange', () => { const place = fromHash(); if (place) jump(place); });

    hold = () => { const place = current(); return () => jump(place); };

    markButton.addEventListener('click', () => {
      const [i, r] = current(), at = marked();
      if (at >= 0) {
        state.marks.splice(at, 1);
        say('Закладка снята.');
      } else {
        const inside = paras[i].offsetHeight > innerHeight / 2 ? r : 0;
        const full = paras[i].textContent.trim(), from = Math.floor(inside * full.length);
        const text = from ? '…' + full.slice(from).replace(/^\S*\s+/, '') : full;
        state.marks.push([n, i, text.length > 90 ? text.slice(0, 90).replace(/\s+\S*$/, '') + '…' : text, +inside.toFixed(3)]);
        say('Закладка поставлена. Все закладки лежат в содержании.');
      }
      paint(); save(); renderMarks();
    });
    document.addEventListener('marks', paint);

    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(track); } }, { passive: true });
    addEventListener('resize', track);
    addEventListener('pagehide', save);
    addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]')) return;
      if (e.key === 'ArrowRight' && next && next[2]) location.href = file(next[0]);
      if (e.key === 'ArrowLeft' && prev) location.href = file(prev[0]);
    });
    paint();
    track();
  }

  window.Kniga = { CHAPTERS, state, file };

  document.addEventListener('DOMContentLoaded', () => {
    const main = document.querySelector('main[data-glava]');
    const n = main ? +main.dataset.glava : 0;
    const ui = build(n, document.body.dataset.page === 'cover');
    if (main) reader(n, main, ui);
  });
})();
