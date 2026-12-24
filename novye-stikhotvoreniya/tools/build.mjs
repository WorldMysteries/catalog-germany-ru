/* Генератор издания: создаёт страницы стихотворений и собирает
   все страницы (стили и скрипты встроены, файлы самодостаточны). */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import poemsA from '../data/edition-a.js';
import poemsB from '../data/edition-b.js';

const root = new URL('..', import.meta.url).pathname;
const sources = JSON.parse(readFileSync(root + 'data/sources.json', 'utf8'));
const css = readFileSync(root + 'build/site.css', 'utf8');
const js = readFileSync(root + 'build/site.js', 'utf8');

const CYCLES = [
  { id: 'dinge', n: 'I', ru: 'Вещество', de: 'Dinge und Gesichte', accent: '#9c7a24',
    epigraph: 'Du Runder, der das Warme aus zwei Händen / im Fliegen oben fortgibt…',
    text: 'Стихотворения, в которых описываемое существовало бы без описывающего: фонтан, карусель, мяч, витраж, семя.' },
  { id: 'tiere', n: 'II', ru: 'Звери', de: 'Die Tiere', accent: '#8e2f45',
    epigraph: 'und hinter tausend Stäben keine Welt.',
    text: 'Зоосад Jardin des Plantes как мастерская: от животного к способу видеть, от взгляда к границе.' },
  { id: 'antike', n: 'III', ru: 'Мрамор и предание', de: 'Antike und Mythos', accent: '#2f5f57',
    epigraph: 'denn da ist keine Stelle, die dich nicht sieht.',
    text: 'Камины, торсы, дороги подземного мира. Древность у Рильке — не музей, а действующая сила.' },
  { id: 'heilige', n: 'IV', ru: 'Бедные, святые, мёртвые', de: 'Arme, Heilige, Tote', accent: '#3c2b46',
    epigraph: 'Sieh, er geht und unterbricht die Stadt…',
    text: 'Пророки, алхимики, морг, слепой на парижской улице: фигура, у которой отнято право быть украшением.' },
  { id: 'lieben', n: 'V', ru: 'Любящие', de: 'Die Liebenden', accent: '#b25a2b',
    epigraph: 'Wie soll ich meine Seele halten, daß / sie nicht an deine rührt?',
    text: 'Любовь, детство, утрата. Редкое в этих книгахFirst-Person, которое всё равно ищет вещи, чтобы опереться.' },
  { id: 'gaerten', n: 'VI', ru: 'Сады и страны', de: 'Gärten und Länder', accent: '#4b6b2f',
    epigraph: 'Nun liegt es sorglos in den offnen Rosen.',
    text: 'Роза, гортензия, парк, кампанья, море: пространство, которое пускает внутрь себя на несколько минут.' },
];

const PLACE_SHORT = (when) => (when.match(/Париж|Капри|Мёдон|Рим|Неаполь|Лунд/) || [''])[0];

function cleanGerman(raw) {
  let t = raw
    .replace(/\{\{ss\|([^}]*)\}\}/g, '$1')
    .replace(/\{\{[A-Za-zÄÖÜäöüß]+[^}]*\}\}/g, '')
    .replace(/\[\[[^|]*\|([^\]]+)\]\]/g, '$1')
    .replace(/[ \t]+/g, ' ')
    .replace(/ +\n/g, '\n')
    .replace(/-\. /g, '— ')
    .split('\n')
    .filter((l) => /[a-zäöüß]/.test(l) || l.trim().length > 40)
    .join('\n')
    .trim();
  return t;
}

function stanzas(text) {
  return text.split(/\n{2,}/).map((s) => s.split('\n').map((l) => l.trim()).filter(Boolean));
}

const all = [...poemsA, ...poemsB];
const poems = [];
for (const p of all) {
  const src = sources[p.key];
  if (!src) { console.warn('НЕТ ИСТОЧНИКА:', p.key); continue; }
  const de = cleanGerman(src.text);
  const deSt = stanzas(de);
  const ruSt = stanzas(p.ru_text);
  const year = parseInt(p.dateISO.slice(0, 4), 10);
  poems.push({
    slug: p.slug, key: p.key, volume: p.volume, cycle: p.cycle,
    de: src.title || p.key.replace(/\s*\((.*)\)$/, ''),
    dePrinted: src.title,
    ru: p.ru, form: p.form, note: p.note, when: p.when,
    place: PLACE_SHORT(p.when), year, dateISO: p.dateISO,
    subtitel: src.subtitel || '',
    dedication: '',    href: 'gedichte/' + p.slug + '.html',
    deStanzas: deSt, ruStanzas: ruSt,
    deLines: deSt.flat(), ruLines: ruSt.flat(),
    lines: deSt.flat().length,
    incipit: deSt.flat()[0] || '',
    incipitRu: ruSt.flat()[0] || '',
    read: Math.max(1, Math.round(deSt.flat().length / 9)),
  });
}

/* ---------- общие фрагменты ---------- */
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Literata:ital,opsz,wght@0,7..72,300;0,7..72,400;0,7..72,500;1,7..72,300;1,7..72,400&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">`;

const BOOT = `<script>(function(){try{var t=JSON.parse(localStorage.getItem('ng.theme')||'"paper"');if(t==='night')document.documentElement.setAttribute('data-theme','night');var s=JSON.parse(localStorage.getItem('ng.size')||'20');document.documentElement.style.setProperty('--read-size',s+'px');var m=JSON.parse(localStorage.getItem('ng.mode')||'"para"');document.documentElement.setAttribute('data-mode',m);}catch(e){}})();</script>`;

const NAV = [
  ['index', '', 'Титул'],
  ['inhalt', 'inhalt.html', 'Содержание'],
  ['poetik', 'poetik.html', 'Вещество стиха'],
  ['chronik', 'chronik.html', 'Хроника'],
  ['galerie', 'galerie.html', 'Галерея'],
  ['suche', 'suche.html', 'Поиск'],
  ['regal', 'regal.html', 'Полка'],
  ['quellen', 'quellen.html', 'Издание'],
];

function header(depth, active) {
  const P = depth === 1 ? '../' : '';
  return `<a class="skip" href="#text">К тексту стихотворения</a>
<div id="progress"></div>
<header class="site-head">
  <div class="wrap head-in">
    <a class="brand" href="${P}index.html"><b>Neue Gedichte</b><span>R. M. Rilke · 1907/1908</span></a>
    <nav class="nav" aria-label="Разделы издания">
      ${NAV.map(([id, href, label]) => `<a href="${P}${href}"${id === active ? ' aria-current="page"' : ''}>${label}</a>`).join('\n      ')}
    </nav>
    <div class="head-tools">
      <button class="btn ghost sm" data-act="theme" aria-pressed="false"><span>Бумага</span></button>
      <button class="btn sm" data-act="shelf-toggle" onclick="location.href='${P}regal.html'">Полка · <b data-shelf-count>00</b></button>
      <button class="burger" data-act="burger" aria-label="Меню">≡</button>
    </div>
  </div>
</header>`;
}

const footer = (depth) => {
  const P = depth === 1 ? '../' : '';
  return `<footer class="site-foot">
  <div class="wrap foot-grid">
    <div>
      <h4 class="display">Новые стихотворения</h4>
      <p class="small" style="max-width:44ch">Двухтомник Райнера Марии Рильке: «Neue Gedichte» (Insel Verlag, Лейпциг, 1907) и «Der Neuen Gedichte anderer Teil» (Insel Verlag, 1908). Немецкие тексты сверены с первым изданием по Wikisource; русские переводы и комментарии выполнены для настоящего издания.</p>
      <p class="colophon">Собрано как читальное издание · 33 текста · Париж — Мёдон — Капри — Рим</p>
    </div>
    <div>
      <h4 class="display">Читать</h4>
      <div class="foot-links">
        <a href="${P}inhalt.html">Полное содержание</a>
        <a href="${P}gedichte/der-panther.html">Пантера</a>
        <a href="${P}gedichte/archaischer-torso-apollos.html">Архаический торс Аполлона</a>
        <a href="${P}gedichte/orpheus-eurydike-hermes.html">Орфей. Эвридика. Гермес</a>
        <a href="${P}gedichte/die-rosenschale.html">Чаша роз</a>
      </div>
    </div>
    <div>
      <h4 class="display">Служебное</h4>
      <div class="foot-links">
        <a href="${P}poetik.html">О вещественной поэзии</a>
        <a href="${P}chronik.html">Хроника 1902—1908</a>
        <a href="${P}galerie.html">Галерея образов</a>
        <a href="${P}suche.html">Поиск по тексту</a>
        <a href="${P}quellen.html">Правила текста и источники</a>
      </div>
    </div>
  </div>
</footer>`;
};

const dataScript = (depth) => {
  const P = depth === 1 ? '../' : '';
  const slim = poems.map((p, i) => ({
    slug: p.slug, ru: p.ru, de: p.de, volume: p.volume, cycle: p.cycle,
    href: P + p.href, when: p.when, year: p.year, place: p.place, dateISO: p.dateISO, order: i,
    incipit: p.incipit, incipitRu: p.incipitRu, note: p.note,
    deLines: p.deLines, ruLines: p.ruLines, lines: p.lines,
  }));
  const payload = JSON.stringify({ poems: slim, cycles: CYCLES, prefix: P, edition: { count: slim.length } })
    .replace(/<\//g, '<\\/');
  return `<script>window.__EDITION__=${payload};</script>`;
};

const scripts = (depth) => `${dataScript(depth)}\n<script>${js}</script>`;

function head(title, desc, depth) {
  return `<!doctype html>
<html lang="ru" data-theme="paper" data-mode="para">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc.replace(/"/g, '&quot;')}">
<meta name="theme-color" content="#ebe8e1">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%2316191d'/%3E%3Ccircle cx='16' cy='16' r='8' fill='none' stroke='%23c8a24a' stroke-width='1.5'/%3E%3Ccircle cx='16' cy='16' r='2.4' fill='%23c8a24a'/%3E%3C/svg%3E">
${FONTS}
${BOOT}
<style>
${css}
</style>
</head>`;
}

/* ---------- страница стихотворения ---------- */
function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
const lineSpan = (l) => `<span class="line">${escapeHtml(l)}</span>`;

function poemPage(p, idx) {
  const prev = poems[idx - 1];
  const next = poems[idx + 1];
  const cy = CYCLES.find((c) => c.id === p.cycle);
  const related = poems.filter((x) => x.slug !== p.slug && x.cycle === p.cycle).slice(0, 3)
    .concat(poems.filter((x) => x.slug !== p.slug && x.cycle !== p.cycle && x.year === p.year).slice(0, 2))
    .slice(0, 4);

  const stanzasHtml = '<div class="bi">' +
    '<div class="de-col" lang="de">' + p.deStanzas.map((s2, si) => '<p class="vs" style="transition-delay:' + Math.min(si, 6) * 70 + 'ms">' + s2.map(lineSpan).join('<br>') + '</p>').join('') + '</div>' +
    '<div class="ru-col" lang="ru">' + p.ruStanzas.map((s2, si) => '<p class="vs" style="transition-delay:' + Math.min(si, 6) * 70 + 'ms">' + s2.map(lineSpan).join('<br>') + '</p>').join('') + '</div>' +
  '</div>';

  return `${head(`${p.ru} / ${p.dePrinted} — Новые стихотворения`, `${p.ru} (${p.dePrinted}) Райнера Марии Рильке в двуязычном издании: подлинник, новый перевод, дата и место написания, комментарий.`, 1)}
<body data-page="${p.slug}" data-depth="1">
${header(1, 'inhalt')}
<main>
<div class="wrap">
  <div class="poem-bar">
    <span class="mono">${cy.n}. ${cy.ru}</span>
    <span class="seg" role="group" aria-label="Режим отображения">
      <button data-mode-btn="para" class="on">Параллельно</button>
      <button data-mode-btn="ru">Только перевод</button>
      <button data-mode-btn="de">Только подлинник</button>
    </span>
    <span class="stepper">
      <button class="btn sm size" data-d="-1" aria-label="Мельче">−</button>
      <span data-size-out>20</span>
      <button class="btn sm size" data-d="1" aria-label="Крупнее">+</button>
    </span>
    <button class="btn sm" data-act="theme" aria-pressed="false"><span>Бумага</span></button>
    <span class="grow"></span>
    <button class="btn sm" data-act="shelf" data-slug="${p.slug}" aria-pressed="false"><span class="lab">В полку</span></button>
    <button class="btn sm ghost" onclick="window.print()">Печать</button>
  </div>

  <div class="poem-layout">
    <aside class="rail-l">
      <dl>
        <div><dt>Том</dt><dd>${p.volume === 1 ? 'Neue Gedichte, 1907' : 'Der Neuen Gedichte anderer Teil, 1908'}</dd></div>
        <div><dt>Раздел издания</dt><dd>${cy.n}. ${cy.ru}<br><span class="mono" style="font-size:9.5px">${cy.de}</span></dd></div>
        <div><dt>Написано</dt><dd>${p.when}</dd></div>
        ${p.subtitel ? `<div><dt>В книге</dt><dd>${escapeHtml(p.subtitel)}</dd></div>` : ''}
        <div><dt>Строк</dt><dd>${p.lines} · ~${p.read} мин чтения</dd></div>
      </dl>
    </aside>

    <article id="text" data-slug="${p.slug}">
      <div class="poem-head">
        <div class="num-line"><span class="mono">${p.volume === 1 ? 'Том I · 1907' : 'Том II · 1908'}</span><i style="flex:1;height:1px;background:var(--rule-strong);display:block"></i><span class="big">${String(idx + 1).padStart(2, '0')} / ${poems.length}</span></div>
        <h1>${p.ru}</h1>
        <div class="de" lang="de">${p.dePrinted}</div>
        ${p.subtitel ? `<div class="sub">${escapeHtml(p.subtitel)}</div>` : ''}
        <div class="sub">${p.when} · ${p.form}</div>
        <button id="resume" class="btn sm" hidden>Продолжить с места</button>
      </div>
      <div class="reading">${stanzasHtml}</div>

      <div class="poem-foot">
        <div class="prevnext">
          ${prev ? `<a class="pn" href="../${prev.href}"><span class="k">← назад (клавиша ←)</span><span class="v">${prev.ru}</span><span class="mono" style="font-size:10px">${prev.dePrinted}</span></a>` : '<span class="pn empty"></span>'}
          ${next ? `<a class="pn next" href="../${next.href}"><span class="k">вперёд (клавиша →)</span><span class="v">${next.ru}</span><span class="mono" style="font-size:10px">${next.dePrinted}</span></a>` : '<span class="pn empty"></span>'}
        </div>
        <h3 class="display" style="margin-top:54px;font-size:26px">Читать рядом</h3>
        <div class="related">
          ${related.map((r) => `<a class="rel" href="../${r.href}"><b>${r.ru}</b><span>${r.dePrinted}</span><span class="mono" style="font-size:9.5px;display:block;margin-top:6px;color:var(--ink-faint)">${r.when}</span></a>`).join('')}
        </div>
      </div>
    </article>

    <aside class="rail-r">
      <dl>
        <div>
          <dt>Комментарий</dt>
          <dd class="note">${p.note}</dd>
        </div>
        <div>
          <dt>Строка</dt>
          <dd class="note" lang="de" style="font-family:var(--display);font-style:italic;font-size:19px;color:var(--ink);border:0;padding:0">«${escapeHtml(p.incipit)}»</dd>
        </div>
        <div>
          <dt>Подсказка</dt>
          <dd class="note">Клик по строке перевода добавляет её в вашу полку. Клавиши ← и → листают книгу, <b>t</b> меняет бумагу на ночь, <b>m</b> переключает режим текста.</dd>
        </div>
      </dl>
    </aside>
  </div>
</div>
</main>
${footer(1)}
${scripts(1)}
</body>
</html>`;
}


/* заранее собранный список для таблицы содержания */
function tocRows() {
  return poems.map((p, i) =>
    '<a class="prow" href="' + p.href + '">' +
    '<span class="n">' + ('0' + (i + 1)).slice(-2) + '</span>' +
    '<span class="t">' + p.ru + '<em>' + p.dePrinted + '</em></span>' +
    '<span class="i">' + escapeHtml(p.incipitRu) + '</span>' +
    '<span class="d">' + p.when + '</span>' +
    '<span class="go">читать →</span></a>').join('\n');
}

/* ---------- сборка ---------- */
mkdirSync(root + 'public/gedichte', { recursive: true });
poems.forEach((p, i) => {
  writeFileSync(root + 'public/gedichte/' + p.slug + '.html', poemPage(p, i), 'utf8');
});

const pagesDir = root + 'pages';
if (existsSync(pagesDir)) {
  for (const f of ['inhalt', 'poetik', 'chronik', 'galerie', 'suche', 'regal', 'quellen', '404']) {
    const path = pagesDir + '/' + f + '.html';
    if (!existsSync(path)) { console.warn('нет страницы', f); continue; }
    let s = readFileSync(path, 'utf8');
    const depth = 0;
    const active = f;
    const title = (s.match(/<!--@title:(.*)-->/) || [, f])[1].trim();
    const desc = (s.match(/<!--@desc:(.*)-->/) || [, 'Новые стихотворения Рильке'])[1].trim();
    s = s
      .replace('<!--@head-->', head(title, desc, depth).replace('<!doctype html>\n', ''))
      .replace('<!--@header-->', header(depth, active))
      .replace('<!--@footer-->', footer(depth))
      .replace('<!--@toc-->', tocRows())
      .replace('<!--@scripts-->', scripts(depth))
      .replace(/<!--[ ]*@(?:title|desc):[\s\S]*?-->/g, '')
      .replace(/\{\{P\}\}/g, '');
    writeFileSync(root + 'public/' + f + '.html', s, 'utf8');
  }
  // главная — корневой index.html (точка сборки)
  if (existsSync(pagesDir + '/home.html')) {
    let s = readFileSync(pagesDir + '/home.html', 'utf8');
    const title = (s.match(/<!--@title:(.*)-->/) || [, 'Новые стихотворения'])[1].trim();
    const desc = (s.match(/<!--@desc:(.*)-->/) || [, ''])[1].trim();
    s = s
      .replace('<!--@head-->', head(title, desc, 0).replace('<!doctype html>\n', ''))
      .replace('<!--@header-->', header(0, 'index'))
      .replace('<!--@footer-->', footer(0))
      .replace('<!--@scripts-->', scripts(0))
      .replace(/<!--[ ]*@(?:title|desc):[\s\S]*?-->/g, '')
      .replace(/\{\{P\}\}/g, '');
    writeFileSync(root + 'index.html', s, 'utf8');
  }
}

writeFileSync(root + 'data/poems.json', JSON.stringify(poems.map((p) => ({
  slug: p.slug, ru: p.ru, de: p.dePrinted, volume: p.volume, cycle: p.cycle,
  when: p.when, year: p.year, lines: p.lines, incipit: p.incipit, incipitRu: p.incipitRu,
})), null, 1), 'utf8');

console.log('готово:', poems.length, 'страниц стихотворений');
const perYear = {};
poems.forEach((p) => { perYear[p.year] = (perYear[p.year] || 0) + 1; });
console.log('по годам:', JSON.stringify(perYear));
const perCycle = {};
poems.forEach((p) => { perCycle[p.cycle] = (perCycle[p.cycle] || 0) + 1; });
console.log('по разделам:', JSON.stringify(perCycle));
