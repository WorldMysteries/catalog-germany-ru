// Собирает страницы книги из текстов в content/.
// Результат: index.html в корне, остальные .html в public/, а также
// public/js/pages.js (список страниц) и public/js/text.js (данные для поиска).
// Запуск: node tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, 'content', f), 'utf8').replace(/\r/g, '');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);

const BOOKS = [
  { id: 'kniga-1', title: 'Книга первая', years: '1899–1938', from: 1, to: 16, img: 'kniga-1',
    text: 'Картофельное поле, бакалея в предместье, четверги в городе. Мальчик решает не расти, а взрослые вокруг него собирают мундиры.' },
  { id: 'kniga-2', title: 'Книга вторая', years: '1939–1945', from: 17, to: 34, img: 'kniga-2',
    text: 'Война от первого выстрела до товарного вагона. Польская почта, фронтовой театр, погреб и кладбище в Заспе.' },
  { id: 'kniga-3', title: 'Книга третья', years: '1946–1954', from: 35, to: 46, img: 'kniga-3',
    text: 'Дюссельдорф, надгробия, джаз и лук. Оскар вырос, разбогател и пустился бежать.' },
];

const SECTIONS = [
  { f: 'geroi.html', t: 'Герои', d: 'Кто кому приходится, чем занят и в каких главах появляется.' },
  { f: 'mesta.html', t: 'Места', d: 'Карта Данцига с трамваем до моря. Как эти улицы называются сейчас.' },
  { f: 'hronologiya.html', t: 'Хронология', d: 'Жизнь Оскара и большая история, год за годом.' },
  { f: 'motivy.html', t: 'Мотивы', d: 'Барабан, угри, юбки, Чёрная Кухарка и всё, что возвращается.' },
  { f: 'o-romane.html', t: 'О романе', d: 'Парижский подвал, скандал в Бремене, фильм и русский перевод.' },
  { f: 'avtor.html', t: 'Автор', d: 'Гюнтер Грасс: каменотёс, график, нобелевский лауреат.' },
];

/* ---------- Текст ---------- */

const NB = '\u00a0';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Неразрывные пробелы: перед тире, после коротких слов, между числом и единицей.
function typo(s) {
  let r = s.replace(/ ([—–]) /g, NB + '$1 ');
  for (let i = 0; i < 2; i++) r = r.replace(/(^|[\s(«„\u00a0|])([А-Яа-яЁё]{1,2}) (?=\S)/g, '$1$2' + NB);
  return r
    .replace(/(\d) (?=(?:год|лет|сантим|метр|ватт|мин|январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр|марок|тысяч|челов))/g, '$1' + NB)
    .replace(/(глав[аеуы]) (?=\d)/g, '$1' + NB);
}

let chapters = [];
let noteId = 0;
const href = (target) => {
  const [file, hash] = target.split('#');
  const base = /^\d+$/.test(file) ? chapters[+file - 1].file : file + '.html';
  return base + (hash ? '#' + hash : '');
};

function inline(s) {
  return esc(typo(s))
    .replace(/\{([^{}|]+)\|([^{}]+)\}/g, (_, term, note) => {
      const id = 'n' + ++noteId;
      return `<span class="note"><a class="note-term" data-js href="#${id}">${term}</a><span class="note-body" id="${id}">${note}</span></span>`;
    })
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, (_, t, text) => `<a href="${href(t)}">${text}</a>`)
    .replace(/\*([^*]+)\*/g, '<i>$1</i>');
}

const plain = (s) => typo(s)
  .replace(/\{([^{}|]+)\|([^{}]+)\}/g, '$1 ($2)')
  .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
  .replace(/\*([^*]+)\*/g, '$1')
  .replace(/\u00a0/g, ' ');

const words = (s) => (s.replace(/\{([^{}|]+)\|[^{}]+\}/g, '$1').match(/[A-Za-zА-Яа-яЁё0-9-]+/g) || []).length;
const plural = (n, a, b, c) => {
  const d = n % 100, u = n % 10;
  return d > 10 && d < 15 ? c : u === 1 ? a : u > 1 && u < 5 ? b : c;
};
const minutes = (n) => `${n}${NB}${plural(n, 'минута', 'минуты', 'минут')}`;

const searchData = [];

// Абзацы, подзаголовки, списки и справки (между строками «!!»).
function blocks(body, found) {
  noteId = 0;
  let p = 0;
  const para = (t) => {
    const id = 'p' + ++p;
    found.push([id, plain(t)]);
    return `<p id="${id}" data-s>${inline(t)}</p>`;
  };
  const out = [];
  const parts = body.trim().split(/\n{2,}/);
  for (const part of parts) {
    const h = part.match(/^## (?:#([\w-]+) )?(.+)$/);
    if (h) out.push(`<h2${h[1] ? ` id="${h[1]}"` : ''}>${inline(h[2])}</h2>`);
    else if (part.startsWith('!! ')) {
      const lines = part.split('\n');
      const inner = lines.slice(1).filter((l) => l !== '!!').map(para).join('');
      out.push(`<aside class="fact"><h3>${inline(lines[0].slice(3))}</h3>${inner}</aside>`);
    } else if (part.startsWith('- ')) {
      out.push(`<ul>${part.split('\n').map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`);
    } else out.push(para(part.replace(/\n/g, ' ')));
  }
  return out.join('\n');
}

function fields(head) {
  const o = {};
  for (const line of head.split('\n')) {
    const m = line.match(/^([a-z]+): (.*)$/);
    if (m) o[m[1]] = m[2].trim();
  }
  return o;
}

/* ---------- Общие части страниц ---------- */

const zig = (n = 46) => `<svg class="zig" viewBox="0 0 ${n} 1" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0${'l.5 1 .5-1'.repeat(n)}z"/></svg>`;

const INIT = `(function(d){var v={};try{v=JSON.parse(localStorage.getItem('zhest:view'))||{}}catch(e){}var s=d.dataset;d.classList.add('js');s.theme=v.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');s.size=v.size||3;s.width=v.width||2;s.face=v.face||'serif'})(document.documentElement)`;

function shell({ page, title, desc, main, n = '', root = false, prefetch = '', extra = '' }) {
  const base = root ? './public/' : '';
  const scripts = root
    ? `<script type="module" src="./src/single-file.js"></script>
<script type="module" src="./public/js/pages.js"></script>
<script type="module" src="./public/js/book.js"></script>`
    : `<script src="js/pages.js" defer></script>
<script src="js/book.js" defer></script>`;
  const nav = SECTIONS.map((s) => `<a href="${s.f}"${s.f === page + '.html' ? ' aria-current="page"' : ''}>${s.t}</a>`).join('');
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:locale" content="ru_RU">
<link rel="icon" href="${root ? '/' : ''}favicon.svg" type="image/svg+xml">${prefetch ? `\n<link rel="prefetch" href="${prefetch}">` : ''}
<script>${INIT}</script>
<link rel="stylesheet" href="${base}css/book.css">
${scripts}
</head>
<body data-page="${page}"${n ? ` data-n="${n}"` : ''}>
<a class="skip" href="#text" data-js>Перейти к тексту</a>
<header class="bar">
<a class="bar-home" href="index.html">Жестяной барабан</a>
<nav class="bar-nav" aria-label="Разделы">${nav}</nav>
<div class="bar-tools"><a class="tool" href="index.html#oglavlenie" data-js data-open="drawer" role="button">Оглавление</a><button class="tool" type="button" data-open="view" aria-expanded="false" aria-label="Вид страницы: тема, шрифт, размер">Аа</button>${extra}</div>
</header>
<main id="text" tabindex="-1">
${main}
</main>
<footer class="foot">
<p>Путеводитель по роману Гюнтера Грасса: пересказ, комментарии и справки. Сам роман защищён авторским правом, ищите его в книжных и библиотеках. <a href="o-romane.html#chto-zdes">Подробнее об этом издании</a></p>
</footer>
</body>
</html>
`;
}

const figure = (img, cls = '') => {
  if (!img) return '';
  const [name, alt] = img.split(' | ');
  const { w, h } = SIZES[name];
  const kind = w / h > 1.3 ? 'wide' : 'square';
  return `<figure class="plate ${kind}${cls}"><img src="images/${name}.webp" width="${w}" height="${h}" alt="${esc(alt)}"></figure>`;
};

// Размеры webp читаем из заголовка файла, чтобы страница не прыгала при загрузке.
const SIZES = {};
for (const f of fs.readdirSync(path.join(ROOT, 'public/images')).filter((x) => x.endsWith('.webp'))) {
  const b = fs.readFileSync(path.join(ROOT, 'public/images', f));
  const kind = b.toString('latin1', 12, 16);
  let w, h;
  if (kind === 'VP8 ') { w = b.readUInt16LE(26) & 0x3fff; h = b.readUInt16LE(28) & 0x3fff; }
  else if (kind === 'VP8L') { const x = b.readUInt32LE(21); w = (x & 0x3fff) + 1; h = ((x >> 14) & 0x3fff) + 1; }
  else { w = b.readUIntLE(24, 3) + 1; h = b.readUIntLE(27, 3) + 1; }
  SIZES[f.replace('.webp', '')] = { w, h };
}

/* ---------- Чтение исходников ---------- */

for (const f of fs.readdirSync(path.join(ROOT, 'content')).filter((x) => x.startsWith('glavy-')).sort()) {
  for (const part of read(f).split(/^=== /m).slice(1)) {
    const [first] = part.split('\n', 1);
    const [n, slug] = first.split(' | ');
    const [head, ...rest] = part.slice(first.length).split('\n---\n');
    const o = fields(head);
    chapters.push({ n: +n, slug, file: slug + '.html', ...o, body: rest.join('\n---\n') });
  }
}
chapters.sort((a, b) => a.n - b.n);
if (chapters.length !== 46) throw new Error('Глав должно быть 46, а нашлось ' + chapters.length);
for (const c of chapters) {
  c.min = Math.max(1, Math.round(words(c.body) / 170));
  c.people = (c.people || '').split(', ').filter(Boolean);
  c.places = (c.places || '').split(', ').filter(Boolean);
  c.short = c.short || c.title;
  c.book = BOOKS.findIndex((b) => c.n >= b.from && c.n <= b.to);
}

const groups = (file) => read(file).split(/^# /m).slice(1).map((g) => {
  const [title, ...lines] = g.trim().split('\n');
  return { title, items: lines.filter(Boolean).map((l) => l.split('|').map((x) => x.trim())) };
});
const people = groups('geroi.txt');
const places = groups('mesta.txt');
const personName = Object.fromEntries(people.flatMap((g) => g.items.map((i) => [i[0], i[1]])));
const placeName = Object.fromEntries(places.flatMap((g) => g.items.map((i) => [i[0], i[1]])));
for (const c of chapters) {
  for (const id of c.people) if (!personName[id]) throw new Error(`Глава ${c.n}: нет героя ${id}`);
  for (const id of c.places) if (!placeName[id]) throw new Error(`Глава ${c.n}: нет места ${id}`);
}
const chapterLinks = (list) => list.map((n) => `<a href="${chapters[n - 1].file}" title="${esc(chapters[n - 1].short)}">${n}</a>`).join(', ');

/* ---------- Главы ---------- */

const MARK = '<button class="tool tool-mark" type="button" data-mark aria-pressed="false">Закладка</button>';
const out = {};

chapters.forEach((c, i) => {
  const found = [];
  const prev = chapters[i - 1], next = chapters[i + 1];
  const book = BOOKS[c.book];
  const prose = blocks(c.body, found);
  searchData.push({ f: c.file, t: `${c.n}. ${c.short}`, p: found });
  const nextBlock = next
    ? `<a class="next-main" rel="next" href="${next.file}"><span class="next-n">${next.book !== c.book ? BOOKS[next.book].title + ', глава' : 'Глава'} ${next.n}</span><strong>${inline(next.short)}</strong><span class="next-lead">${inline(next.lead)}</span></a>`
    : `<a class="next-main" rel="next" href="o-romane.html"><span class="next-n">Книга закончена</span><strong>О романе</strong><span class="next-lead">Как он был написан, почему вызвал скандал и где взять полный текст.</span></a>`;
  out[c.file] = shell({
    page: c.slug, n: c.n, extra: MARK, prefetch: next ? next.file : 'o-romane.html',
    title: `${c.n}. ${c.short} — Жестяной барабан, Гюнтер Грасс`,
    desc: c.lead,
    main: `<article class="chapter">
<p class="num" aria-hidden="true">${c.n}</p>
<header class="head">
<p class="where"><a href="index.html#${book.id}">${book.title}</a>, глава ${c.n} из 46</p>
<h1${c.title.length > 44 ? ' class="long"' : ''}>${inline(c.title)}</h1>
<p class="de" lang="de">${esc(c.de)}</p>
<p class="lead">${inline(c.lead)}</p>
<dl class="facts"><div><dt>Когда</dt><dd>${inline(c.when)}</dd></div><div><dt>Где</dt><dd>${inline(c.where)}</dd></div><div><dt>Чтение</dt><dd>${minutes(c.min)}</dd></div></dl>
</header>
${figure(c.img)}
<div class="prose">
${prose}
</div>
<footer class="who" data-end>
<h2>В этой главе</h2>
<p>${c.people.map((id) => `<a href="geroi.html#${id}">${inline(personName[id])}</a>`).join(', ')}</p>
<p>${c.places.map((id) => `<a href="mesta.html#${id}">${inline(placeName[id])}</a>`).join(', ')}</p>
</footer>
</article>
<nav class="next" aria-label="Соседние главы">
${zig()}
${nextBlock}
<p class="next-more">${prev ? `<a rel="prev" href="${prev.file}">Назад: ${inline(prev.short)}</a>` : ''}<a href="index.html#oglavlenie">Все главы</a></p>
</nav>`,
  });
});

/* ---------- Герои ---------- */

{
  const found = [];
  const body = people.map((g) => `<section class="group"><h2>${inline(g.title)}</h2><div class="cards">${g.items.map(([id, name, de, text]) => {
    const list = chapters.filter((c) => c.people.includes(id)).map((c) => c.n);
    found.push([id, `${name}. ${text}`]);
    return `<article class="person" id="${id}" data-s><h3>${inline(name)}</h3><p class="de" lang="de">${inline(de)}</p><p>${inline(text)}</p><p class="refs">${list.length > 40 ? 'Во всех главах' : `Главы: ${chapterLinks(list)}`}</p></article>`;
  }).join('')}</div></section>`).join('\n');
  searchData.push({ f: 'geroi.html', t: 'Герои', p: found });
  out['geroi.html'] = shell({
    page: 'geroi', title: 'Герои — Жестяной барабан, Гюнтер Грасс', desc: 'Все герои «Жестяного барабана»: кто кому приходится и в каких главах появляется.',
    main: `<div class="sheet"><header class="head"><h1>Герои</h1><p class="lead">${inline('Отцов здесь больше, чем нужно, а имена переходят от покойников к живым. Если запутались, кто есть кто, это нормально: Оскар тоже путается, хотя и нарочно.')}</p></header>\n${body}</div>`,
  });
}

/* ---------- Места ---------- */

{
  const found = [];
  const X = (lon) => +(((lon - 18.42) / 0.3) * 1000).toFixed(1);
  const Y = (lat) => +(((54.455 - lat) / 0.12) * 690).toFixed(1);
  const line = (pts) => pts.map(([a, o], i) => `${i ? 'L' : 'M'}${X(o)} ${Y(a)}`).join('');
  const coast = [[54.46, 18.563], [54.444, 18.572], [54.432, 18.583], [54.426, 18.596], [54.418, 18.613], [54.4138, 18.628], [54.4118, 18.643], [54.4108, 18.656]];
  const coast2 = [[54.4108, 18.6625], [54.4085, 18.672], [54.4, 18.69], [54.388, 18.71], [54.38, 18.725]];
  const river = [[54.4108, 18.6592], [54.405, 18.6668], [54.399, 18.669], [54.392, 18.6635], [54.384, 18.6645], [54.377, 18.6605], [54.369, 18.6585], [54.3645, 18.6625], [54.3612, 18.672], [54.3602, 18.69], [54.3555, 18.706], [54.35, 18.722]];
  const motlau = [[54.3645, 18.6625], [54.3565, 18.66], [54.349, 18.6575], [54.342, 18.66], [54.334, 18.664]];
  const road = [[54.386, 18.602], [54.378, 18.6065], [54.3645, 18.626], [54.3515, 18.6455]];
  const tram = [[54.3826, 18.6105], [54.3905, 18.6098], [54.399, 18.613], [54.4065, 18.6195], [54.411, 18.627], [54.4075, 18.6455], [54.4035, 18.664]];
  const pin = { bissau: [0, -20, 'middle'], brentau: [-16, 9, 'end'], langfuhr: [-16, 9, 'end'], maiwiese: [-14, 24, 'end'], altstadt: [-16, 14, 'end'], pochta: [16, 28, 'start'], troyl: [16, 9, 'start'], saspe: [-16, 9, 'end'], brosen: [-10, -18, 'end'], neufahrwasser: [17, 26, 'start'], zoppot: [-16, 9, 'end'] };
  const all = places.flatMap((g) => g.items);
  const pins = Object.entries(pin).map(([id, [dx, dy, a]]) => {
    const it = all.find((x) => x[0] === id);
    const [lat, lon] = it[3].split(',').map(Number);
    const name = id === 'zoppot' ? 'Цоппот' : id === 'saspe' ? 'Заспа' : it[1];
    return `<a href="#${id}"><circle cx="${X(lon)}" cy="${Y(lat)}" r="8"/><text x="${X(lon) + dx}" y="${Y(lat) + dy}" text-anchor="${a}">${esc(name)}</text></a>`;
  }).join('');
  const map = `<div class="map" role="region" aria-label="Карта Данцига и окрестностей" tabindex="0"><svg viewBox="0 0 1000 690" role="group" aria-label="Схема: Данциг, Лангфур, Заспа, Брёзен и линия трамвая до моря">
<path class="sea" d="${line(coast)}L${X(18.6592)} ${Y(54.4095)}${line(coast2).replace('M', 'L')}L1000 0L${X(18.563)} 0Z"/>
<path class="river" d="${line(river)}"/><path class="river thin" d="${line(motlau)}"/>
<path class="road" d="${line(road)}"/><path class="tram" d="${line(tram)}"/>
<text class="sea-name" x="840" y="120" text-anchor="middle">Данцигская бухта</text>
<text class="tram-name" x="${X(18.6235)}" y="${Y(54.3915)}">трамвай № 9</text>
<g class="pins">${pins}</g></svg></div>`;
  const body = places.map((g, gi) => `<section class="group"><h2>${inline(g.title)}</h2>${gi ? '' : map}<div class="cards">${g.items.map(([id, name, now, , text]) => {
    const list = chapters.filter((c) => c.places.includes(id)).map((c) => c.n);
    found.push([id, `${name}. ${now}. ${text}`]);
    return `<article class="person" id="${id}" data-s><h3>${inline(name)}</h3><p class="now">Сейчас: ${inline(now)}</p><p>${inline(text)}</p>${list.length ? `<p class="refs">${list.length === 1 ? 'Глава' : 'Главы'}: ${chapterLinks(list)}</p>` : ''}</article>`;
  }).join('')}</div></section>`).join('\n');
  searchData.push({ f: 'mesta.html', t: 'Места', p: found });
  out['mesta.html'] = shell({
    page: 'mesta', title: 'Места — Жестяной барабан, Гюнтер Грасс', desc: 'Карта Данцига из «Жестяного барабана» и современные названия улиц и предместий.',
    main: `<div class="sheet"><header class="head"><h1>Места</h1><p class="lead">${inline('Почти всё, что нужно Оскару для жизни, умещается вдоль одной трамвайной линии. Города, по которому она шла, больше нет, но большинство адресов можно найти и сегодня, под польскими именами.')}</p></header>\n${body}</div>`,
  });
}

/* ---------- Хронология ---------- */

{
  const rows = new Map();
  for (const l of read('hronologiya.txt').split('\n').filter(Boolean)) {
    const [y, kind, text, ch] = l.split(' | ');
    if (!rows.has(y)) rows.set(y, { r: [], h: [] });
    rows.get(y)[kind].push({ text, ch: ch ? ch.split(', ').map(Number) : [] });
  }
  const found = [];
  const cell = (list, cls, label) => (list.length ? `<div class="${cls}"><span class="y-label">${label}</span>${list.map((e) => `<p>${inline(e.text)}${e.ch.length ? ` <span class="refs">(${e.ch.length > 1 ? 'главы' : 'глава'} ${chapterLinks(e.ch)})</span>` : ''}</p>`).join('')}</div>` : '');
  const body = [...rows].map(([y, { r, h }]) => {
    found.push(['y' + y, `${y}. ${[...r, ...h].map((e) => e.text).join(' ')}`]);
    return `<li id="y${y}" data-s><h2>${y}</h2>${cell(r, 'y-r', 'В романе')}${cell(h, 'y-h', 'В истории')}</li>`;
  }).join('\n');
  searchData.push({ f: 'hronologiya.html', t: 'Хронология', p: found });
  out['hronologiya.html'] = shell({
    page: 'hronologiya', title: 'Хронология — Жестяной барабан, Гюнтер Грасс', desc: 'События «Жестяного барабана» рядом с историческими датами, с 1899 по 1959 год.',
    main: `<div class="sheet"><header class="head"><h1>Хронология</h1><p class="lead">${inline('То, что рассказывает Оскар, рядом с тем, что в эти же годы происходило за окном лавки. Рассказчик любит точные даты и любит в них ошибаться.')}</p></header>\n<div class="years-head" aria-hidden="true"><span>В романе</span><span>В истории</span></div>\n<ol class="years">\n${body}\n</ol></div>`,
  });
}

/* ---------- Мотивы ---------- */

{
  const found = [];
  const body = read('motivy.txt').split(/^== /m).slice(1).map((part) => {
    const [first, ...rest] = part.trim().split('\n');
    const [id, title, list] = first.split(' | ');
    const text = rest.join('\n').trim();
    found.push([id, `${title}. ${plain(text)}`]);
    return `<article class="motif" id="${id}" data-s><h2>${inline(title)}</h2><p>${inline(text)}</p><p class="refs">Главы: ${chapterLinks(list.split(' ').map(Number))}</p></article>`;
  }).join('\n');
  searchData.push({ f: 'motivy.html', t: 'Мотивы', p: found });
  out['motivy.html'] = shell({
    page: 'motivy', title: 'Мотивы — Жестяной барабан, Гюнтер Грасс', desc: 'Повторяющиеся предметы и образы «Жестяного барабана»: барабан, стекло, юбки, угри, Чёрная Кухарка.',
    main: `<div class="sheet"><header class="head"><h1>Мотивы</h1><p class="lead">${inline('Грасс учился на скульптора и думает предметами. Вещь появляется в одной главе как подробность, возвращается через десять как улика, а под конец без неё уже ничего не понять.')}</p></header>\n<div class="motifs">${body}</div></div>`,
  });
}

/* ---------- О романе, автор ---------- */

for (const name of ['o-romane', 'avtor']) {
  const [head, ...rest] = read(name + '.txt').split('\n---\n');
  const o = fields(head);
  const found = [];
  const prose = blocks(rest.join('\n---\n'), found);
  const t = name === 'avtor' ? 'Автор' : 'О романе';
  searchData.push({ f: name + '.html', t, p: found });
  out[name + '.html'] = shell({
    page: name, extra: MARK, title: `${o.title} — Жестяной барабан`, desc: o.lead,
    main: `<article class="chapter plain"><header class="head"><h1>${inline(o.title)}</h1><p class="lead">${inline(o.lead)}</p></header>
${figure(o.img)}
<div class="prose">
${prose}
</div></article>`,
  });
}

/* ---------- Обложка и оглавление ---------- */

{
  const total = chapters.reduce((s, c) => s + c.min, 0);
  const hours = Math.round(total / 30) / 2;
  const tooth = (c, live) => (live
    ? `<a class="tooth" data-n="${c.n}" href="${c.file}" tabindex="-1" style="--i:${Math.abs(c.n - 23.5)}"><span>${c.n}. ${inline(c.short)}</span></a>`
    : `<i class="tooth" data-n="${c.n}" style="--i:${Math.abs(c.n - 23.5)}"></i>`);
  const alt = { 'kniga-1': 'Женщина в широких юбках у костра на картофельном поле', 'kniga-2': 'Карточный домик в комнате без окон, на полу рассыпаны письма', 'kniga-3': 'Пустой ночной трамвай на конечной остановке' };
  const books = BOOKS.map((b) => {
    const { w, h } = SIZES[b.img];
    return `<section class="book" id="${b.id}">
<div class="book-side"><img src="./public/images/${b.img}.webp" width="${w}" height="${h}" alt="${alt[b.img]}" loading="lazy"><h2>${b.title}</h2><p class="book-years">${b.years}</p><p>${inline(b.text)}</p></div>
<ol class="list" start="${b.from}">
${chapters.filter((c) => c.n >= b.from && c.n <= b.to).map((c) => `<li data-n="${c.n}"><a href="${c.file}"><span class="n">${c.n}</span><span class="t">${inline(c.short)}</span><span class="m">${c.min}${NB}мин</span><span class="d">${inline(c.lead)}</span></a></li>`).join('\n')}
</ol>
</section>`;
  }).join('\n');
  write('index.html', shell({
    page: 'index', root: true, title: 'Жестяной барабан — Гюнтер Грасс',
    desc: 'Путеводитель по роману Гюнтера Грасса «Жестяной барабан»: 46 глав с пересказом и комментариями, герои, карта Данцига, хронология.',
    main: `<section class="drum">
<div class="teeth" aria-hidden="true">${chapters.map((c) => tooth(c, true)).join('')}</div>
<div class="face">
<h1>Жестяной барабан</h1>
<div class="face-row">
<div><p class="author">Гюнтер Грасс, 1959</p>
<p class="lead">${inline('В свой третий день рождения Оскар Мацерат получает барабан и решает больше не расти. Это путеводитель по роману: пересказ каждой главы, комментарии и то, что было на самом деле.')}</p></div>
<p class="go"><a class="btn" href="${chapters[0].file}" data-resume>Читать с первой главы</a><a href="#oglavlenie">Выбрать из 46 глав</a></p>
</div>
</div>
<div class="teeth up" aria-hidden="true">${chapters.map((c) => tooth(c, false)).join('')}</div>
</section>
<div class="toc" id="oglavlenie">
<div class="toc-intro"><p>${inline(`Весь путь занимает около ${String(hours).replace('.', ',')} часов чтения. Зубцы на барабане — это главы: у прочитанных сходит красный лак.`)}</p></div>
${books}
</div>
<section class="extras">
${zig()}
<h2>Чтобы не запутаться</h2>
<ul>${SECTIONS.map((s) => `<li><a href="${s.f}"><strong>${s.t}</strong><span>${inline(s.d)}</span></a></li>`).join('')}</ul>
</section>`,
  }));
}

/* ---------- Запись ---------- */

for (const f of fs.readdirSync(path.join(ROOT, 'public')).filter((x) => x.endsWith('.html'))) fs.rmSync(path.join(ROOT, 'public', f));
fs.mkdirSync(path.join(ROOT, 'public/js'), { recursive: true });
for (const [f, html] of Object.entries(out)) write('public/' + f, html);
write('public/js/pages.js', `// Список страниц. Создан tools/build.mjs.\nwindow.BOOK = ${JSON.stringify({
  books: BOOKS.map(({ id, title, years, from, to }) => ({ id, title, years, from, to })),
  chapters: chapters.map((c) => ({ n: c.n, f: c.file, t: typo(c.short) })),
  sections: SECTIONS.map(({ f, t }) => ({ f, t })),
}, null, 1)};\n`);
write('public/js/text.js', `// Данные для поиска. Создан tools/build.mjs.\nwindow.BOOK_TEXT = ${JSON.stringify(searchData)};\n`);

const w = chapters.map((c) => words(c.body));
console.log(`Страниц: ${Object.keys(out).length + 1}. Слов в главах: ${w.reduce((a, b) => a + b, 0)} (от ${Math.min(...w)} до ${Math.max(...w)}). Минут: ${chapters.reduce((s, c) => s + c.min, 0)}.`);
