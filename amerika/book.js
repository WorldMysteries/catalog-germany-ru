// «Америка»: общий скрипт страниц книги.
// Оформление, настройки чтения, оглавление, закладки и запоминание места.
(() => {
  'use strict';

  /* ---------- Главы и число страниц в каждой ---------- */
  const CHAPTERS = [
    ['Кочегар', 4],
    ['Дядя', 2],
    ['Загородный дом под Нью-Йорком', 5],
    ['Дорога в Рамзес', 4],
    ['В отеле «Оксиденталь»', 4],
    ['Дело Робинсона', 6],
    ['Убежище', 8],
    ['Открытый театр Оклахомы', 3],
    ['Отрывки', 3, 'otryvki']
  ];

  const PAGES = [];
  CHAPTERS.forEach(([title, count, prefix], i) => {
    const label = prefix ? '' : `Глава ${i + 1}`;
    const base = prefix || `glava-${i + 1}`;
    for (let p = 1; p <= count; p++) PAGES.push({ ch: i + 1, p, of: count, title, label, file: `${base}-${p}.html` });
  });

  /* ---------- Хранилище и настройки ---------- */
  const KEY = 'amerika:';
  const load = (name, fallback) => {
    try { const raw = localStorage.getItem(KEY + name); return raw === null ? fallback : JSON.parse(raw); }
    catch (e) { return fallback; }
  };
  const save = (name, value) => { try { localStorage.setItem(KEY + name, JSON.stringify(value)); } catch (e) {} };

  const root = document.documentElement;
  const prefs = {
    theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day',
    size: matchMedia('(max-width: 640px)').matches ? 18 : 20,
    font: 'serif', width: 'mid', align: 'left',
    ...load('prefs', {})
  };
  const applyPrefs = () => {
    for (const k of ['theme', 'font', 'width', 'align']) root.dataset[k] = prefs[k];
    root.style.setProperty('--fs', prefs.size + 'px');
  };
  applyPrefs();

  /* ---------- Оформление ---------- */
  const CSS = `
  :root{
    --bg:#f7f9f8;--text:#1a2326;--muted:#56656a;--rule:#cfd9d8;--panel:#fff;--link:#0b5563;
    --sun:#f2b632;--ink:#11181b;--sea:#0f4c5c;--red:#c23b22;--blue:#1d5a96;
    --ui:Jost,"Century Gothic",Futura,"Segoe UI",system-ui,sans-serif;
    --serif:Literata,"PT Serif",Georgia,"Noto Serif",serif;
    --sans:"PT Sans","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
    --body:var(--serif);--fs:20px;--col:33;--lh:1.66;color-scheme:light
  }
  :root[data-theme=paper]{--bg:#f1e7d0;--text:#33291b;--muted:#6b5c43;--rule:#d8c8a6;--panel:#f8f1e0;--link:#74430f;--sun:#dda032;--sea:#6b5c35;--red:#a8432a;--blue:#3c5a74}
  :root[data-theme=night]{--bg:#10181b;--text:#c9d3d2;--muted:#8b9a9c;--rule:#2a393f;--panel:#172327;--link:#f2b632;--sea:#2b7f90;--red:#d4573d;--blue:#4b8ac4;color-scheme:dark}
  :root[data-font=sans]{--body:var(--sans)}
  :root[data-width=narrow]{--col:27;--lh:1.6}
  :root[data-width=wide]{--col:41;--lh:1.74}

  *,*::before,*::after{box-sizing:border-box}
  html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
  body{margin:0;background:var(--bg);color:var(--text);font:400 1.0625rem/1.5 var(--ui)}
  a{color:var(--link);text-underline-offset:.18em}
  button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
  :focus-visible{outline:3px solid var(--link);outline-offset:2px}
  ::selection{background:var(--sun);color:var(--ink)}
  [hidden]{display:none!important}

  .bar{position:fixed;inset:0 0 auto;z-index:5;display:flex;align-items:center;gap:.25rem;height:3.25rem;padding:0 .5rem;background:var(--bg);border-bottom:1px solid var(--rule);transition:transform .22s}
  .bar.up{transform:translateY(-101%)}
  .bar.up:focus-within{transform:none}
  .bar button{display:inline-flex;align-items:center;gap:.5rem;height:2.75rem;min-width:2.75rem;justify-content:center;padding:0 .7rem;border-radius:.3rem;font-weight:500;white-space:nowrap}
  .bar button:hover{background:var(--rule)}
  .bar svg{width:1.3rem;height:1.3rem;fill:none;stroke:currentColor;stroke-width:2}
  .bar [aria-pressed=true] svg{fill:var(--red);stroke:var(--red)}
  .bar .name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center;color:var(--muted)}

  main{max-width:calc(var(--fs)*var(--col) + 2.5rem);margin:0 auto;padding:6.75rem 1.25rem 6rem}
  .opener{margin-bottom:2.4rem}
  .opener .pennant{width:7rem;margin-bottom:1.5rem}
  article h1{margin:0;font:600 clamp(2.4rem,7.5vw,4.2rem)/1.05 var(--ui);letter-spacing:-.012em;text-wrap:balance}
  .opener p{margin:.7rem 0 0;color:var(--muted)}
  .opener.cont{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:0 1.5rem;margin-bottom:1.8rem;padding-bottom:.7rem;border-bottom:1px solid var(--rule)}
  .opener.cont h1{font-size:1.35rem;letter-spacing:0}
  .opener.cont p{margin:0}
  .pennant{display:block;height:auto;clip-path:polygon(0 0,100% 23%,100% 77%,0 100%)}

  article>p{margin:0;font:400 var(--fs)/var(--lh) var(--body);text-indent:1.6em;hyphens:auto;overflow-wrap:break-word;text-wrap:pretty;scroll-margin-top:4.5rem}
  article>h2{margin:0 0 1.3rem;font:600 clamp(1.4rem,3.6vw,1.9rem)/1.2 var(--ui);text-wrap:balance}
  .opener+p,article>h2+p{text-indent:0}
  :root[data-align=just] article>p{text-align:justify}
  article>p.marked{position:relative}
  article>p.marked::before{content:"";position:absolute;left:-1.05rem;top:.4em;width:.65rem;height:1.15em;background:var(--red);clip-path:polygon(0 0,100% 0,100% 100%,50% 70%,0 100%)}

  .pager{display:grid;gap:1.1rem;margin-top:3.5rem}
  .pager .next{display:block;padding:1.2rem 1.4rem 1.3rem;background:var(--sun);color:var(--ink);border-radius:.3rem;font-size:1.6rem;font-weight:600;line-height:1.2;text-decoration:none}
  .pager .next small{display:block;margin-bottom:.15rem;font-size:1.0625rem;font-weight:500}
  .pager .next:hover{text-decoration:underline;text-decoration-thickness:2px}
  .pager .prev{justify-self:start;padding:.5rem 0}

  .line{position:fixed;inset:auto 0 0;z-index:4;height:calc(1.4rem + env(safe-area-inset-bottom));background:var(--bg);pointer-events:none}
  .line i{position:absolute;inset:auto 0 0;height:calc(4px + env(safe-area-inset-bottom));background:var(--rule)}
  .line i::after{content:"";position:absolute;inset:0;background:var(--sea);transform:scaleX(var(--read,0));transform-origin:0 0}
  .line svg{position:absolute;bottom:calc(3px + env(safe-area-inset-bottom));left:calc(var(--read,0)*(100% - 36px));width:36px;height:17px}

  .type{position:fixed;z-index:6;top:3.75rem;right:.75rem;width:min(21rem,calc(100vw - 1.5rem));max-height:calc(100dvh - 5rem);overflow-y:auto;padding:1rem 1.1rem 1.2rem;background:var(--panel);border:1px solid var(--rule);border-radius:.4rem;box-shadow:0 10px 34px rgb(6 14 17/.2)}
  .type fieldset{margin:.9rem 0 0;padding:0;border:0}
  .type legend{padding:0;margin-bottom:.3rem;color:var(--muted)}
  .size,.seg{display:flex;border:1px solid var(--rule);border-radius:.3rem;overflow:hidden}
  .size button{flex:1;height:3rem}
  .size button:last-child{font-size:1.6rem}
  .size button:hover{background:var(--rule)}
  .size output{min-width:3.5rem;display:grid;place-items:center;border:solid var(--rule);border-width:0 1px}
  .seg label{flex:1;position:relative;cursor:pointer}
  .seg input{position:absolute;inset:0;margin:0;opacity:0;cursor:pointer}
  .seg span{display:grid;place-items:center;min-height:2.75rem;padding:.25rem .4rem;text-align:center;line-height:1.15}
  .seg input:checked+span{background:var(--sea);color:#fff}
  .seg input:focus-visible+span{outline:3px solid var(--link);outline-offset:-3px}

  .toc{position:fixed;inset:0 auto 0 0;width:min(26rem,94vw);height:100%;max-width:none;max-height:none;margin:0;padding:1rem 1.25rem 3rem;border:0;background:var(--panel);color:var(--text);overflow-y:auto;overscroll-behavior:contain}
  .toc::backdrop{background:rgb(6 14 17/.55)}
  .toc-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem}
  .toc-top a{color:inherit;font-size:1.6rem;font-weight:600;text-decoration:none}
  .toc-top a:hover{text-decoration:underline}
  .toc-top button{min-height:2.75rem;padding:0 .25rem;color:var(--link)}
  .toc ol{list-style:none;margin:0;padding:0;border-left:3px solid var(--text)}
  .toc ol>li{display:grid;grid-template-columns:3.4rem minmax(0,1fr);gap:.9rem;padding:.7rem 0}
  .toc .pennant{width:100%}
  .toc .ch{display:block;color:inherit;font-size:1.15rem;font-weight:500;line-height:1.25;text-decoration:none}
  .toc a.ch:hover{text-decoration:underline}
  .toc .note{color:var(--muted);margin:.2rem 0 0}
  .pp{display:flex;flex-wrap:wrap;gap:.35rem;margin:.45rem 0 0}
  .pp a{min-width:2.4rem;height:2.4rem;display:grid;place-items:center;border:1px solid var(--rule);border-radius:.3rem;color:var(--text);text-decoration:none}
  .pp a:hover{border-color:var(--text)}
  .pp a.done{background:var(--text);border-color:var(--text);color:var(--panel)}
  .pp a[aria-current]{background:var(--sun);border-color:var(--sun);color:var(--ink);font-weight:600}
  .toc .more{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;margin:1.2rem 0 0}
  .toc h2{margin:2rem 0 .5rem;font-size:1.35rem;font-weight:600}
  .marks{list-style:none;margin:0;padding:0}
  .marks li{display:flex;align-items:center;gap:.5rem;border-top:1px solid var(--rule)}
  .marks li.note{padding-top:.7rem}
  .marks a{flex:1;min-width:0;padding:.7rem 0;color:inherit;text-decoration:none;font:400 1rem/1.45 var(--serif)}
  .marks a:hover span{text-decoration:underline}
  .marks small{display:block;font:400 1rem/1.4 var(--ui);color:var(--muted)}
  .marks button{min-width:2.75rem;min-height:2.75rem;font-size:1.5rem;color:var(--muted)}

  .toast{position:fixed;left:50%;bottom:2.4rem;z-index:7;padding:.6rem 1.1rem;background:var(--text);color:var(--bg);border-radius:.3rem;transform:translate(-50%,.75rem);opacity:0;transition:opacity .2s,transform .2s;pointer-events:none}
  .toast.on{opacity:1;transform:translate(-50%,0)}

  .info main{max-width:58rem}
  .info h1{margin:0 0 1.2rem;font:600 clamp(2.4rem,7.5vw,4.2rem)/1.05 var(--ui);letter-spacing:-.012em;text-wrap:balance}
  .info h2{margin:3rem 0 .8rem;font-size:clamp(1.5rem,3.4vw,2rem);font-weight:600;line-height:1.15}
  .info p{max-width:40rem;margin:0 0 1em;font:400 1.16rem/1.65 var(--serif);text-wrap:pretty}
  .info dl{margin:0;border-top:1px solid var(--rule)}
  .info dl div{display:grid;grid-template-columns:15rem minmax(0,1fr);gap:.2rem 2rem;padding:1.05rem 0;border-bottom:1px solid var(--rule)}
  .info dt{font-size:1.2rem;font-weight:600;line-height:1.3}
  .info dd{margin:0;font:400 1.1rem/1.6 var(--serif);text-wrap:pretty}

  @media (max-width:640px){
    .bar .wide{display:none}
    main{padding-top:5.5rem}
    .info dl div{grid-template-columns:minmax(0,1fr)}
  }
  @media (prefers-reduced-motion:no-preference){
    .toc[open]{animation:slide .22s ease-out}
    @keyframes slide{from{transform:translateX(-2.5rem);opacity:0}}
  }
  @media (prefers-reduced-motion:reduce){.bar,.toast{transition:none}}
  @media print{.bar,.line,.pager,.type,.toast{display:none!important}main{padding:0;max-width:none}}
  `;

  const addHead = (tag, props) => document.head.append(Object.assign(document.createElement(tag), props));
  addHead('style', { textContent: CSS });
  addHead('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Jost:wght@400;500;600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap' });
  addHead('link', { rel: 'icon', href: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23f2b632'/%3E%3Cpath d='M14.5 3h3L17 20h5v3h-4v6h-4v-6h-4v-3h5z' fill='%2311181b'/%3E%3C/svg%3E" });

  /* ---------- Вымпелы с номерами глав (морской свод сигналов) ---------- */
  const box = (x, y, w, h, fill) => `<path d="M${x} ${y}h${w}v${h}h${-w}z" style="fill:${fill}"/>`;
  const dot = (fill) => `<circle cx="30" cy="22" r="11" style="fill:${fill}"/>`;
  const cross = (fill) => box(24, 0, 11, 44, fill) + box(0, 17, 90, 10, fill);
  const R = 'var(--red)', B = 'var(--blue)', Y = 'var(--sun)', W = '#fff', K = '#11181b';
  const FLAGS = [
    box(0, 0, 90, 44, W) + dot(R),
    box(0, 0, 90, 44, B) + dot(W),
    box(0, 0, 30, 44, R) + box(30, 0, 30, 44, W) + box(60, 0, 30, 44, B),
    box(0, 0, 90, 44, R) + cross(W),
    box(0, 0, 45, 44, Y) + box(45, 0, 45, 44, B),
    box(0, 0, 90, 22, K) + box(0, 22, 90, 22, W),
    box(0, 0, 90, 22, Y) + box(0, 22, 90, 22, R),
    box(0, 0, 90, 44, W) + cross(R),
    box(0, 0, 45, 22, W) + box(45, 0, 45, 22, K) + box(0, 22, 45, 22, R) + box(45, 22, 45, 22, Y)
  ];
  const pennant = (n) => `<svg class="pennant" viewBox="0 0 90 44" aria-hidden="true">${FLAGS[n - 1]}<path d="M0 0L90 10V34L0 44Z" fill="none" stroke="var(--text)" stroke-width="1.6"/></svg>`;

  /* ---------- Типографика: неразрывные пробелы у тире и коротких слов ---------- */
  const SHORT = /(^|[\s(«„])([А-Яа-яЁё]{1,2}) /g;
  const glue = (s) => s
    .replace(/^\s*— /, '—\u00a0')
    .replace(/ —/g, '\u00a0—')
    .replace(SHORT, '$1$2\u00a0')
    .replace(SHORT, '$1$2\u00a0');

  const el = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    return t.content.firstElementChild;
  };

  /* ---------- Сборка страницы ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    const ch = Number(document.body.dataset.ch), p = Number(document.body.dataset.p);
    const at = PAGES.findIndex((x) => x.ch === ch && x.p === p);
    const cur = at < 0 ? null : PAGES[at];
    const prev = cur ? PAGES[at - 1] : null;
    const next = cur ? PAGES[at + 1] : null;
    const place = cur ? `${cur.label ? cur.label + '. ' : ''}${cur.title}, страница ${cur.p}` : '';

    const marks = load('marks', []);
    const read = load('read', {});
    const last = load('last', null);
    const paras = cur ? [...document.querySelectorAll('article > p')] : [];

    /* Верхняя панель */
    const bar = el(`<header class="bar">
      <button type="button" data-do="toc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>Главы</button>
      <span class="name">${cur ? `${cur.title}, ${cur.p} из ${cur.of}` : 'Франц Кафка. Америка'}</span>
      ${cur ? '<button type="button" data-do="mark" aria-label="Закладка" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z"/></svg><span class="wide">Закладка</span></button>' : ''}
      <button type="button" data-do="type" aria-label="Настройки чтения" aria-expanded="false">Аа</button>
    </header>`);

    /* Настройки чтения */
    const seg = (name, legend, items) => `<fieldset><legend>${legend}</legend><div class="seg">${items.map(([value, label]) =>
      `<label><input type="radio" name="${name}" value="${value}"${prefs[name] === value ? ' checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>`;
    const type = el(`<div class="type" role="group" aria-label="Настройки чтения" hidden>
      <div class="size"><button type="button" data-size="-1" aria-label="Уменьшить шрифт">А</button><output>${prefs.size}</output><button type="button" data-size="1" aria-label="Увеличить шрифт">А</button></div>
      ${seg('theme', 'Тема', [['day', 'День'], ['paper', 'Бумага'], ['night', 'Ночь']])}
      ${seg('font', 'Шрифт', [['serif', 'С засечками'], ['sans', 'Без засечек']])}
      ${seg('width', 'Ширина строки', [['narrow', 'Узкая'], ['mid', 'Средняя'], ['wide', 'Широкая']])}
      ${seg('align', 'Правый край', [['left', 'Свободный'], ['just', 'Ровный']])}
    </div>`);

    /* Оглавление и закладки */
    const toc = el(`<dialog class="toc" aria-label="Оглавление">
      <div class="toc-top"><a href="index.html">Америка</a><button type="button" data-do="close">Закрыть</button></div>
      <ol>${CHAPTERS.map(([title], i) => {
        const pages = PAGES.filter((x) => x.ch === i + 1);
        const links = pages.map((x) => `<a href="${x.file}" aria-label="${title}, страница ${x.p}"${x === cur ? ' aria-current="page"' : ''}${read[x.file] >= 97 ? ' class="done"' : ''}>${x.p}</a>`).join('');
        return `<li>${pennant(i + 1)}<div><a class="ch" href="${pages[0].file}">${title}</a><div class="pp">${links}</div></div></li>`;
      }).join('')}</ol>
      <p class="more"><a href="geroi.html">Герои и места</a><a href="o-romane.html">О романе</a></p>
      <h2>Закладки</h2>
      <ul class="marks"></ul>
    </dialog>`);

    const toast = el('<div class="toast" role="status"></div>');
    let toastTimer;
    const say = (text) => {
      toast.textContent = text;
      toast.classList.add('on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('on'), 1800);
    };

    document.body.prepend(bar);
    document.body.append(type, toc, toast);

    const typeBtn = bar.querySelector('[data-do="type"]');
    const markBtn = bar.querySelector('[data-do="mark"]');
    const openType = (on) => { type.hidden = !on; typeBtn.setAttribute('aria-expanded', String(on)); };

    type.addEventListener('change', (e) => {
      prefs[e.target.name] = e.target.value;
      applyPrefs();
      save('prefs', prefs);
    });

    /* Закладка ставится на первый видимый абзац */
    const firstVisible = () => {
      const i = paras.findIndex((x) => x.getBoundingClientRect().bottom > 84);
      return i < 0 ? paras.length - 1 : i;
    };
    const markId = (i) => `${cur.file}#p${i + 1}`;
    const drawMarks = () => {
      const list = toc.querySelector('.marks');
      list.replaceChildren(...marks.map((m, i) => {
        const li = el('<li><a><span></span><small></small></a><button type="button" aria-label="Удалить закладку">×</button></li>');
        li.querySelector('a').href = m.id;
        li.querySelector('span').textContent = m.text;
        li.querySelector('small').textContent = m.place;
        li.querySelector('button').dataset.drop = i;
        return li;
      }));
      if (!marks.length) list.append(el('<li class="note">Пока пусто. Чтобы отметить место, откройте главу и нажмите на закладку вверху страницы.</li>'));
      paras.forEach((x, i) => x.classList.toggle('marked', marks.some((m) => m.id === markId(i))));
      if (markBtn) markBtn.setAttribute('aria-pressed', String(marks.some((m) => m.id === markId(firstVisible()))));
    };
    const toggleMark = () => {
      const i = firstVisible(), id = markId(i);
      const found = marks.findIndex((m) => m.id === id);
      if (found >= 0) marks.splice(found, 1);
      else {
        const text = paras[i].textContent.trim();
        marks.push({ id, place, text: text.length > 90 ? text.slice(0, 90).replace(/\s+\S*$/, '') + '…' : text });
      }
      save('marks', marks);
      drawMarks();
      say(found >= 0 ? 'Закладка снята' : 'Закладка поставлена');
    };

    document.addEventListener('click', (e) => {
      if (!type.hidden && !e.target.closest('.type,[data-do="type"]')) openType(false);
      const b = e.target.closest('[data-do],[data-size],[data-drop]');
      if (!b) return;
      if (b.dataset.size) {
        prefs.size = Math.min(30, Math.max(15, prefs.size + Number(b.dataset.size)));
        type.querySelector('output').textContent = prefs.size;
        applyPrefs();
        save('prefs', prefs);
      } else if (b.dataset.drop) {
        marks.splice(Number(b.dataset.drop), 1);
        save('marks', marks);
        drawMarks();
      } else if (b.dataset.do === 'toc') toc.showModal();
      else if (b.dataset.do === 'close') toc.close();
      else if (b.dataset.do === 'type') openType(type.hidden);
      else if (b.dataset.do === 'mark') toggleMark();
    });

    toc.addEventListener('click', (e) => {
      if (e.target === toc && e.clientX > toc.getBoundingClientRect().right) return toc.close();
      const a = e.target.closest('a');
      if (a && a.pathname === location.pathname) {
        toc.close();
        if (!a.hash) { e.preventDefault(); scrollTo(0, 0); }
      }
    });

    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !type.hidden) { openType(false); typeBtn.focus(); return; }
      if (!cur || toc.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target instanceof Element && e.target.closest('input,button')) return;
      if (e.key === 'ArrowRight' && next) location.href = next.file;
      if (e.key === 'ArrowLeft' && prev) location.href = prev.file;
    });

    if (!cur) { drawMarks(); return; }

    /* Заголовок главы */
    const h1 = document.querySelector('article h1');
    const opener = el(`<header class="opener${cur.p > 1 ? ' cont' : ''}">${cur.p > 1 ? '' : pennant(cur.ch)}</header>`);
    h1.replaceWith(opener);
    opener.append(h1, el(`<p>${cur.label ? cur.label + ', страница' : 'Страница'} ${cur.p} из ${cur.of}</p>`));

    /* Абзацы: адреса для закладок и типографика */
    paras.forEach((x, i) => {
      x.id = 'p' + (i + 1);
      const walk = document.createTreeWalker(x, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) walk.currentNode.data = glue(walk.currentNode.data);
    });

    /* Переходы между страницами */
    const nextLink = next
      ? `<a class="next" href="${next.file}"><small>${next.ch === cur.ch ? 'Читать дальше' : next.label || 'Из рукописи'}</small>${next.ch === cur.ch ? `Страница ${next.p} из ${next.of}` : next.title}</a>`
      : '<a class="next" href="o-romane.html"><small>Здесь рукопись обрывается</small>О романе</a>';
    const prevLink = prev
      ? `<a class="prev" href="${prev.file}">Назад: ${prev.ch === cur.ch ? `страница ${prev.p}` : prev.title}</a>`
      : '<a class="prev" href="index.html">К обложке</a>';
    document.querySelector('main').append(el(`<nav class="pager" aria-label="Страницы книги">${nextLink}${prevLink}</nav>`));

    /* Линия чтения: пароход идёт от начала страницы к концу */
    const line = el(`<div class="line" aria-hidden="true"><i></i><svg viewBox="0 0 36 17"><path d="M1 9H35L31 17H4Z" style="fill:var(--text)"/><path d="M9 5H26V9H9Z" style="fill:var(--muted)"/><path d="M13 0H16V5H13ZM19 0H22V5H19Z" style="fill:var(--red)"/></svg></div>`);
    document.body.append(line);

    let lastY = scrollY, queued = false, saveTimer, ratio = 0;
    const remember = () => {
      save('last', { f: cur.file, p: firstVisible() + 1, place });
      read[cur.file] = Math.max(read[cur.file] || 0, Math.round(ratio * 100));
      save('read', read);
      markBtn.setAttribute('aria-pressed', String(marks.some((m) => m.id === markId(firstVisible()))));
    };
    const onScroll = () => {
      queued = false;
      const y = Math.max(0, scrollY);
      const max = paras[paras.length - 1].getBoundingClientRect().bottom + y - innerHeight;
      ratio = max > 0 ? Math.min(1, y / max) : 1;
      line.style.setProperty('--read', ratio.toFixed(4));
      if (Math.abs(y - lastY) > 6) {
        bar.classList.toggle('up', y > lastY && y > 160 && type.hidden);
        lastY = y;
      }
      clearTimeout(saveTimer);
      saveTimer = setTimeout(remember, 250);
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);

    /* Возврат к закладке или к месту, где чтение прервалось */
    const nav = performance.getEntriesByType('navigation')[0];
    const fresh = !nav || nav.type === 'navigate';
    const target = /^#p\d+$/.test(location.hash) ? location.hash.slice(1)
      : fresh && last && last.f === cur.file && last.p > 1 ? 'p' + last.p : '';
    const goTo = () => { const x = target && document.getElementById(target); if (x) x.scrollIntoView(); };
    let touched = false;
    for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, () => { touched = true; }, { once: true, passive: true });
    if (fresh || location.hash) {
      goTo();
      if (target && document.fonts) document.fonts.ready.then(() => { if (!touched) goTo(); });
    }

    drawMarks();
    queue();
  });
})();
