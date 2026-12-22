// Собирает страницы издания из текстов в content/. Запуск: node tools/sobrat.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { books, peopleGroups, motifs, glossary, places, chronicle } from '../content/spravka.mjs';
import { street, houseMini, mapCenter, mapCity } from './ulitsa.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public');
const read = f => readFileSync(join(ROOT, f), 'utf8');
const NB = '\u00a0';

// ————— разметка —————
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const typo = s => s
  .replace(/ — /g, NB + '— ')
  .replace(/(^|[\s(«„])([вксуоаияВКСУОАИЯ]) (?=\S)/g, '$1$2' + NB)
  .replace(/(^|[\s(«„])([вксуоаияВКСУОАИЯ]) (?=\S)/g, '$1$2' + NB)
  .replace(/(\d) (?=(?:апреля|августа|сентября|февраля|октября|ноября|марта|мая|марок|пфенниг|килограмм|метр|лет|год|минут|глав|страниц))/g, '$1' + NB)
  .replace(/(\d) (?=\d{3}(?!\d))/g, '$1' + NB)
  .replace(/№ /g, '№' + NB);
const termIds = new Set(glossary.map(g => g[0]));
const usedTerms = new Set();
function fmt(s, where = '') {
  let t = typo(esc(s));
  t = t.replace(/\[\[([a-z0-9-]+)\|(.+?)\]\]/g, (_, id, txt) => {
    if (!termIds.has(id)) throw new Error(`нет термина ${id} (${where})`);
    usedTerms.add(id);
    return `<a class="term" href="slovar.html#${id}">${txt}</a>`;
  });
  return t.replace(/~(.+?)~/g, '<i lang="de">$1</i>');
}
const plain = s => typo(s.replace(/\[\[[a-z0-9-]+\|(.+?)\]\]/g, '$1').replace(/~/g, ''));
const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ————— главы —————
const people = new Map(peopleGroups.flatMap(g => g[1]).map(p => [p[0], p]));
const motifMap = new Map(motifs.map(m => [m[0], m]));
const chapters = [];
for (const f of readdirSync(join(ROOT, 'content')).filter(f => f.endsWith('.txt')).sort()) {
  const part = parseInt(f, 10);
  for (const blk of read('content/' + f).split(/^=== /m).slice(1)) {
    const cut = blk.indexOf('\n\n');
    const head = blk.slice(0, cut).split('\n');
    const c = { slug: head[0].trim(), part, orig: [], who: [], mot: [] };
    for (const l of head.slice(1)) {
      const m = l.match(/^(\w+): ?(.*)$/);
      if (!m) throw new Error('шапка: ' + l);
      const [, k, v] = m;
      if (k === 'orig') { const [de, ru] = v.split('|').map(x => x.trim()); if (de) c.orig.push([de, ru]); }
      else if (k === 'q') { const [de, ru] = v.split(' | '); c.q = { de: de.trim(), ru: ru.trim() }; }
      else if (k === 'who' || k === 'mot') c[k] = v.trim().split(/\s+/);
      else c[k] = v.trim();
    }
    c.who.forEach(w => { if (!people.has(w)) throw new Error(`нет героя ${w} (${c.slug})`); });
    c.mot.forEach(w => { if (!motifMap.has(w)) throw new Error(`нет мотива ${w} (${c.slug})`); });
    c.body = blk.slice(cut + 2).trim();
    c.words = (c.body.match(/[А-Яа-яЁёA-Za-z0-9]+/g) || []).length;
    c.min = Math.max(1, Math.round(c.words / 165));
    chapters.push(c);
  }
}
const byBook = {};
chapters.forEach((c, i) => {
  c.i = i;
  if (c.part >= 1 && c.part <= 9) {
    (byBook[c.part] = byBook[c.part] || []).push(c);
    c.no = byBook[c.part].length;
    c.label = `${c.part}.${c.no}`;
  }
});
const bySlug = new Map(chapters.map(c => [c.slug, c]));
const totalMin = chapters.reduce((a, c) => a + c.min, 0);
const link = slug => { const c = bySlug.get(slug); if (!c) throw new Error('нет главы ' + slug); return `<a href="${slug}.html">${c.label ? c.label + ' ' : ''}${fmt(c.title)}</a>`; };

// ————— каркас страницы —————
const NAME = 'Берлин, Александерплац';
const HEADJS = `(function(d){var v={};try{v=JSON.parse(localStorage.getItem('ba.view')||'{}')||{}}catch(e){}d.dataset.theme=v.t||(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'night':'day');if(v.fs)d.style.setProperty('--fs',v.fs+'px');['w','l','f','a'].forEach(function(k){if(v[k])d.dataset[k]=v[k]})})(document.documentElement)`;
const REFS = [
  ['geroi.html', 'Герои', 'Сорок с лишним лиц, от Франца до двух ангелов, и главы, где они появляются.'],
  ['mesta.html', 'Места', 'Две схемы: старый центр вокруг Алекса и весь город с окраинами.'],
  ['motivy.html', 'Мотивы', 'Крыши, жнец, паровая баба: что возвращается и в каких главах.'],
  ['slovar.html', 'Словарь', 'Ашингер, Шупо, параграф 175 и другие вещи, которые берлинцу 1928 года объяснять не пришлось бы.'],
  ['hronika.html', 'Хроника', 'События романа по датам и то, что в эти дни происходило в настоящем Берлине.'],
  ['glavy-dyoblina.html', 'Главы Дёблина', 'Все семьдесят три названия по-немецки и по-русски. Пригодится, если читаете сам роман.'],
  ['o-romane.html', 'О романе', 'Кто такой Дёблин, как устроена книга и что представляет собой это издание.'],
];

function page({ file, title, desc, body, cls = '', slug = '', scripts = [], root = false, rel = '' }) {
  const ig = root ? ' vite-ignore' : '';
  const html = `<!doctype html>
<html lang="ru" data-theme="day">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#0c4f52">
<link rel="icon" href="assets/icon.svg" type="image/svg+xml"${ig}>
<link rel="stylesheet" href="assets/site.css"${ig}>
${rel}<script>${HEADJS}</script>
</head>
<body${cls ? ` class="${cls}"` : ''}${slug ? ` data-slug="${slug}"` : ''}>
${body}
<script src="assets/book.js" defer${ig}></script>
${scripts.map(s => `<script src="assets/${s}" defer${ig}></script>\n`).join('')}<script src="assets/reader.js" defer${ig}></script>
</body>
</html>
`;
  writeFileSync(root ? join(ROOT, file) : join(OUT, file), html);
}

const ICON = {
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  mark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12V21l-6-4.6L6 21z"/></svg>',
  find: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/></svg>',
};
const tools = (mark = false) => `<div class="bar-tools"><a class="ib" href="poisk.html" aria-label="Поиск" title="Поиск">${ICON.find}</a>${mark ? `<button class="ib" type="button" data-mark aria-pressed="false" aria-label="Поставить закладку на этом месте" title="Закладка (B)">${ICON.mark}</button>` : ''}<button class="ib ib-aa" type="button" data-panel aria-expanded="false" aria-label="Вид страницы" title="Шрифт и цвет">Аа</button></div>`;
const tocBtn = `<a class="bar-toc" href="index.html#oglavlenie" data-toc>${ICON.list}<span>Оглавление</span></a>`;
const bar = (mark, cls = '') => `<a class="skip" href="#text">К тексту</a>
<header class="bar ${cls}"><div class="bar-in">${tocBtn}<a class="bar-name" href="index.html">${NAME}</a>${tools(mark)}</div><div class="prog" aria-hidden="true"><i></i></div></header>`;
const foot = `<footer class="foot"><div class="foot-in">
<p>Альфред Дёблин, ${NB}«Берлин, Александерплац. История о${NB}Франце Биберкопфе», 1929. Пересказ и${NB}комментарии написаны для этого издания; полного текста романа и${NB}русского перевода здесь${NB}нет, почему, рассказано на${NB}странице <a href="o-romane.html">«О${NB}романе»</a>.</p>
<nav aria-label="Разделы">${[['index.html', 'Оглавление'], ...REFS.map(r => [r[0], r[1]]), ['zakladki.html', 'Закладки'], ['poisk.html', 'Поиск']].map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</nav>
</div></footer>`;

// ————— тело главы —————
function renderBody(c) {
  let n = 0;
  const out = [];
  const src = c.body.replace(/\{\{([\s\S]*?)\}\}/g, (_, t) => `{{${t.replace(/\n\n/g, '\n')}}}`);
  for (const b of src.split(/\n\n+/)) {
    const t = b.trim();
    if (!t) continue;
    if (t === '[[q]]') {
      out.push(`<figure class="line"><blockquote lang="de">${typo(esc(c.q.de))}</blockquote><figcaption>${typo(esc(c.q.ru))}</figcaption></figure>`);
    } else if (t.startsWith('{{')) {
      const [h, ...ps] = t.slice(2, -2).trim().split('\n');
      const m = h.match(/^(Вклейка)\. (.+)$/);
      out.push(`<aside class="paste"><h2>${m ? `<span>${m[1]}</span> ${fmt(m[2])}` : fmt(h)}</h2>${ps.map(p => `<p id="p${++n}">${fmt(p, c.slug)}</p>`).join('')}</aside>`);
    } else {
      out.push(`<p id="p${++n}">${fmt(t, c.slug)}</p>`);
    }
  }
  return out.join('\n');
}
function searchParas(c) {
  const out = [];
  const src = c.body.replace(/\{\{([\s\S]*?)\}\}/g, (_, t) => `{{${t.replace(/\n\n/g, '\n')}}}`);
  for (const b of src.split(/\n\n+/)) {
    const t = b.trim();
    if (!t || t === '[[q]]') continue;
    if (t.startsWith('{{')) t.slice(2, -2).trim().split('\n').slice(1).forEach(p => out.push(plain(p)));
    else out.push(plain(t));
  }
  return out;
}

mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (f.endsWith('.html')) unlinkSync(join(OUT, f));

const where = c => c.part === 0 ? 'Вступление' : c.part === 10 ? 'После романа' : `Книга ${books[c.part - 1].ord}, глава ${c.no} из ${byBook[c.part].length}`;
chapters.forEach((c, i) => {
  const prev = chapters[i - 1], next = chapters[i + 1];
  const facts = [];
  const real = c.who.filter(w => w !== 'rasskazchik' || c.who.length < 4);
  if (c.part <= 9) facts.push(['Кто здесь', real.map(w => `<a href="geroi.html#${w}">${esc(people.get(w)[1])}</a>`).join(', ')]);
  if (c.mot.length) facts.push(['Мотивы', c.mot.map(m => `<a href="motivy.html#${m}">${esc(motifMap.get(m)[1])}</a>`).join(', ')]);
  if (c.orig.length) facts.push([c.orig.length > 1 ? 'Главы у Дёблина' : 'Глава у Дёблина', c.orig.map(o => `<span class="o"><i lang="de">${esc(o[0])}</i> ${typo(esc(o[1]))}</span>`).join('')]);
  const mini = c.part >= 1 && c.part <= 9
    ? `<div class="ch-house">${houseMini(c.part, byBook[c.part])}<p data-house="${c.part}">Дом ${books[c.part - 1].ord === 'третья' ? 'третьей' : books[c.part - 1].ord.replace('ая', 'ой')} книги. Прочитанные главы светятся.</p></div>` : '';
  const intro = c.no === 1 ? `<p class="book-intro"><strong>Книга ${books[c.part - 1].ord}</strong> ${typo(esc(books[c.part - 1].text))}</p>` : '';
  const meta = [cap(c.when), cap(c.where)].filter(Boolean).map(x => typo(esc(x)) + '.').join(' ') + ` Чтения на${NB}${c.min}${NB}${plural(c.min, 'минуту', 'минуты', 'минут')}.`;
  page({
    file: c.slug + '.html', slug: c.slug, cls: 'read',
    title: `${plain(c.title)} — ${NAME}`,
    desc: plain(c.sum),
    rel: (prev ? `<link rel="prev" href="${prev.slug}.html">\n` : '') + (next ? `<link rel="next" href="${next.slug}.html">\n` : ''),
    body: `${bar(true, 'bar-read')}
<main class="reader" id="text">
<article>
<header class="ch-head">${intro}
<p class="ch-where">${c.no === 1 ? `Глава 1 из ${byBook[c.part].length}` : where(c)}</p>
<h1>${fmt(c.title)}</h1>
<p class="ch-sum">${fmt(c.sum)}</p>
<p class="ch-meta">${meta}</p>
</header>
<div class="prose">
${renderBody(c)}
</div>
<footer class="ch-foot" data-end>${mini}
<dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
</footer>
</article>
<nav class="pager" aria-label="Соседние главы">
${next ? `<a class="pg-next" rel="next" href="${next.slug}.html"><span>${next.no === 1 ? `Дальше: книга ${books[next.part - 1].ord}` : 'Дальше'}</span><strong>${fmt(next.title)}</strong><em>${fmt(next.sum)}</em></a>` : `<a class="pg-next" href="index.html#oglavlenie"><span>Это всё</span><strong>Вернуться к оглавлению</strong><em>Или пройтись по роману иначе: через героев, места и мотивы.</em></a>`}
${prev ? `<a class="pg-prev" rel="prev" href="${prev.slug}.html"><span>Назад</span><strong>${fmt(prev.title)}</strong></a>` : `<a class="pg-prev" href="index.html"><span>Назад</span><strong>На главную</strong></a>`}
</nav>
</main>
${foot}`,
  });
});

// ————— главная —————
const tocItem = c => `<li data-slug="${c.slug}"><a href="${c.slug}.html"><span class="n">${c.label || ''}</span><span class="t">${fmt(c.title)}</span><span class="s">${fmt(c.sum)}</span></a></li>`;
const hours = Math.round(totalMin / 60);
page({
  file: 'index.html', root: true, cls: 'home',
  title: `${NAME} — Альфред Дёблин. Роман по главам`,
  desc: 'Подробный пересказ романа Альфреда Дёблина «Берлин, Александерплац» по главам: герои, карта города, сквозные мотивы, словарь и хроника.',
  body: `<a class="skip" href="#oglavlenie">К оглавлению</a>
<header class="hero">
<div class="hero-bar"><nav aria-label="Разделы"><a href="#oglavlenie">Оглавление</a>${REFS.filter(r => r[0] !== 'glavy-dyoblina.html').map(r => `<a href="${r[0]}">${r[1]}</a>`).join('')}</nav><a class="bar-toc hero-toc" href="#oglavlenie" data-toc>${ICON.list}<span>Разделы</span></a>${tools(false)}</div>
<div class="lock">
<p class="by"><strong>Альфред Дёблин</strong> Роман 1929${NB}года, пересказанный глава за${NB}главой</p>
<h1><span>Берлин,</span> <span>Александерплац</span></h1>
</div>
<div class="hero-row">
<p class="lead">Франц Биберкопф выходит из${NB}тюрьмы и${NB}клянётся стать порядочным. Город, приятель по${NB}имени Рейнхольд и${NB}сама Смерть проверяют его клятву на${NB}прочность.</p>
<div class="cta"><a class="btn" href="prolog.html" data-start>Читать с${NB}начала</a><p data-start-note>${byBook && chapters.length} ${plural(chapters.length, 'глава', 'главы', 'глав')}, чтения часа на${NB}${hours === 2 ? 'два' : hours}</p></div>
</div>
<div class="street" data-street tabindex="0" role="region" aria-label="Улица романа, её можно прокручивать">${street(byBook)}</div>
<p class="street-note"><span>Дом здесь книга, окно — глава. Прочитанная зажигает свет, а${NB}крыша перестаёт съезжать.</span> <button type="button" data-reset hidden>Погасить окна</button></p>
</header>
<main>
<section class="marks-home" data-marks-home hidden><h2>Ваши закладки</h2><ul></ul></section>
<section class="toc" id="oglavlenie" aria-label="Оглавление">
<ol class="toc-solo">${tocItem(chapters[0])}</ol>
${books.map(b => `<section class="bk" id="kniga-${b.n}"><div class="bk-h"><h2>Книга ${b.ord}</h2><p>${typo(esc(b.text))}</p><p class="bk-t">${cap(typo(b.time))}</p></div><ol>${byBook[b.n].map(tocItem).join('')}</ol></section>`).join('\n')}
<section class="bk"><div class="bk-h"><h2>После романа</h2><p>Как книга сделана и${NB}что с${NB}ней стало потом.</p></div><ol>${chapters.filter(c => c.part === 10).map(tocItem).join('')}</ol></section>
</section>
<section class="refs"><h2>Рядом с${NB}книгой</h2><ul>${REFS.map(r => `<li><a href="${r[0]}"><strong>${r[1]}</strong><span>${typo(esc(r[2]))}</span></a></li>`).join('')}</ul></section>
</main>
${foot}`,
});

// ————— справочные страницы —————
const ref = (file, title, lead, desc, inner, opts = {}) => page({
  file, title: `${title} — ${NAME}`, desc, cls: 'ref ' + (opts.cls || ''), scripts: opts.scripts || [],
  body: `${bar(false)}
<main class="refpage" id="text"><header class="ref-head"><h1>${title}</h1><p>${lead}</p></header>
${inner}
</main>
${foot}`,
});

ref('geroi.html', 'Герои', `Все, кто появляется в${NB}пересказе. Под каждым именем указаны главы, где человек действует.`, 'Герои романа «Берлин, Александерплац»: Франц Биберкопф, Рейнхольд, Мици, Ева и другие, с указанием глав.',
  peopleGroups.map(([g, list]) => `<section class="grp"><h2>${g}</h2><div class="ppl">${list.map(([id, name, text]) => {
    const ch = chapters.filter(c => c.part <= 9 && c.who.includes(id));
    return `<article id="${id}"><h3>${name}</h3><p>${fmt(text)}</p>${ch.length > 24 ? `<p class="in">Почти во всех главах, начиная с${NB}${ch[0].label || 'пролога'}</p>` : `<p class="in">${ch.map(c => `<a href="${c.slug}.html" title="${esc(plain(c.title))}">${c.label || 'пролог'}</a>`).join(' ')}</p>`}</article>`;
  }).join('')}</div></section>`).join('\n'));

const numbered = places.map((p, i) => ({ id: p[0], name: p[1], zone: p[2], geo: p[3], text: p[4], ch: p[5], n: i + 1 }));
const placeList = z => `<ol class="plc">${numbered.filter(p => p.zone === z).map(p => `<li id="${p.id}"><b>${p.n}</b><div><h3>${p.name}</h3><p>${fmt(p.text)}</p><p class="in">${p.ch.map(s => `<a href="${s}.html" title="${esc(plain(bySlug.get(s).title))}">${bySlug.get(s).label}</a>`).join(' ')}</p></div></li>`).join('')}</ol>`;
ref('mesta.html', 'Места', `Роман можно обойти пешком: от${NB}Розенталер-плац до${NB}Александерплац минут пятнадцать. Схемы условные, но${NB}стороны света и${NB}расстояния на${NB}них настоящие. Улицы названы так, как назывались в${NB}1928${NB}году.`, 'Карта романа «Берлин, Александерплац»: улицы, площади и окраины Берлина 1928 года с указанием глав.',
  `<section class="grp geo"><h2>Старый центр</h2><div class="geo-in"><figure>${mapCenter(numbered.filter(p => p.zone === 'c'))}</figure>${placeList('c')}</div></section>
<section class="grp geo"><h2>Весь город и${NB}дальше</h2><div class="geo-in"><figure>${mapCity(numbered.filter(p => p.zone === 'b'), numbered.filter(p => p.zone === 'o'))}</figure><div>${placeList('b')}<h3 class="sub">За${NB}пределами схемы</h3>${placeList('o')}</div></div></section>`);

ref('motivy.html', 'Мотивы', `Дёблин сочинял роман почти как музыку: песни, картинки и${NB}библейские строки возвращаются через сотни страниц и${NB}каждый раз значат чуть больше. Здесь можно проследить любую из${NB}этих тем от${NB}главы к${NB}главе.`, 'Сквозные мотивы романа «Берлин, Александерплац»: крыши, жнец, паровая баба, Иов, Вавилонская блудница и другие.',
  `<div class="mots">${motifs.map(([id, name, text]) => `<article id="${id}"><h2>${name}</h2><p>${fmt(text)}</p><ul>${chapters.filter(c => c.mot.includes(id)).map(c => `<li><a href="${c.slug}.html">${c.label ? `<b>${c.label}</b> ` : ''}${fmt(c.title)}</a></li>`).join('')}</ul></article>`).join('\n')}</div>`);

const gl = [...glossary].sort((a, b) => a[1].replace(/[«»]/g, '').localeCompare(b[1].replace(/[«»]/g, ''), 'ru'));
ref('slovar.html', 'Словарь', `Вещи и${NB}слова, которые в${NB}1928${NB}году понимал каждый берлинец. В${NB}главах они подчёркнуты точками: нажмите, и${NB}пояснение откроется на${NB}месте.`, 'Словарь к роману «Берлин, Александерплац»: реалии Берлина двадцатых годов.',
  `<dl class="gl">${gl.map(([id, t, x]) => `<div id="${id}"><dt>${typo(t)}</dt><dd>${fmt(x)}</dd></div>`).join('')}</dl>`);

ref('hronika.html', 'Хроника', `Дёблин точен в${NB}датах: он${NB}писал о${NB}городе за${NB}окном. Слева то, что происходит с${NB}Францем, справа то, что происходило вокруг.`, 'Хронология романа «Берлин, Александерплац»: события книги и события в Берлине 1927—1929 годов.',
  `<ol class="chr"><li class="chr-h" aria-hidden="true"><span>Когда</span><span>В${NB}романе</span><span>Вокруг</span></li>${chronicle.map(([d, t, ch, w]) => `<li><h2>${typo(d)}</h2><div><p>${fmt(t)}</p><p class="in">${ch.map(s => `<a href="${s}.html" title="${esc(plain(bySlug.get(s).title))}">${bySlug.get(s).label}</a>`).join(' ')}</p></div>${w ? `<p class="wld"><b>Вокруг.</b> ${fmt(w)}</p>` : ''}</li>`).join('')}</ol>`);

const nOrig = chapters.filter(c => c.part >= 1 && c.part <= 9).reduce((a, c) => a + c.orig.length, 0);
ref('glavy-dyoblina.html', 'Главы Дёблина', `В${NB}романе девять книг и${NB}${nOrig}${NB}${plural(nOrig, 'глава', 'главы', 'глав')}. Названия у${NB}них длинные, насмешливые, похожие то${NB}на${NB}газетные шапки, то${NB}на${NB}строчки из${NB}песен. Перевод дословный, ссылка ведёт к${NB}соответствующему месту пересказа.`, 'Все названия глав романа «Берлин, Александерплац» по-немецки и по-русски.',
  books.map(b => `<section class="orig"><h2>Книга ${b.ord}</h2><ol>${byBook[b.n].flatMap(c => c.orig.map(o => `<li><a href="${c.slug}.html"><i lang="de">${esc(o[0])}</i><span>${typo(esc(o[1]))}</span></a></li>`)).join('')}</ol></section>`).join('\n'));

ref('o-romane.html', 'О романе', `Коротко о${NB}Дёблине, о${NB}чертеже книги и${NB}о${NB}том, что вы сейчас читаете.`, 'О романе «Берлин, Александерплац», его авторе Альфреде Дёблине и об этом издании.', `<div class="prose">${read('content/o-romane.html').replace(/>([^<]+)</g, (_, t) => '>' + typo(t) + '<')}</div>`, { cls: 'about' });

ref('zakladki.html', 'Закладки', `Место в${NB}главе можно отметить значком наверху или клавишей${NB}B. Закладки хранятся в${NB}этом браузере.`, 'Ваши закладки в издании «Берлин, Александерплац».',
  `<ul class="marks" data-marks></ul><p class="empty" data-marks-empty>Пока пусто. Начать можно <a href="prolog.html">с${NB}пролога</a>.</p>`);

ref('poisk.html', 'Поиск', `Ищет по${NB}всем главам, героям и${NB}словарю.`, 'Поиск по изданию «Берлин, Александерплац».',
  `<form class="find" role="search" data-find><label for="q">Что найти</label><div><input id="q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Например, крыши"><button type="submit">Найти</button></div></form><p class="find-n" data-find-n aria-live="polite"></p><ol class="find-r" data-find-r></ol>`, { scripts: ['search.js'] });

// ————— данные для скрипта —————
const strip = s => s.replace(/~/g, '');
const data = {
  parts: [
    { t: 'Вступление', c: chapters.filter(c => c.part === 0) },
    ...books.map(b => ({ t: 'Книга ' + b.ord, n: b.n, c: byBook[b.n] })),
    { t: 'После романа', c: chapters.filter(c => c.part === 10) },
  ].map(p => ({ t: p.t, n: p.n || 0, c: p.c.map(c => [c.slug, c.label || '', plain(c.title)]) })),
  refs: [...REFS.map(r => [r[0], r[1]]), ['zakladki.html', 'Закладки'], ['poisk.html', 'Поиск']],
  terms: Object.fromEntries(glossary.map(g => [g[0], [typo(g[1]), typo(strip(g[2]))]])),
};
mkdirSync(join(OUT, 'assets'), { recursive: true });
writeFileSync(join(OUT, 'assets/book.js'), 'window.BOOK=' + JSON.stringify(data) + ';\n');
const idx = [
  ...chapters.flatMap(c => searchParas(c).map((t, k) => [c.slug + '.html#p' + (k + 1), (c.label ? c.label + ' ' : '') + plain(c.title), t])),
  ...peopleGroups.flatMap(g => g[1]).map(p => ['geroi.html#' + p[0], 'Герои: ' + p[1], plain(p[2])]),
  ...glossary.map(g => ['slovar.html#' + g[0], 'Словарь: ' + g[1], plain(g[2])]),
  ...places.map(p => ['mesta.html#' + p[0], 'Места: ' + p[1], plain(p[4])]),
];
writeFileSync(join(OUT, 'assets/search.js'), 'window.BOOK_INDEX=' + JSON.stringify(idx) + ';\n');
writeFileSync(join(OUT, 'assets/icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0c4f52"/><path d="M4 15.5 17 6l11 13z" fill="#b4492f"/><path d="M7 17h18v9H7z" fill="#f6f1df"/><path d="M13 19.5h6V26h-6z" fill="#f5bf45"/></svg>\n`);

// ————— проверка ссылок —————
const files = new Map();
for (const f of ['index.html', ...readdirSync(OUT).filter(f => f.endsWith('.html'))]) {
  const h = readFileSync(f === 'index.html' ? join(ROOT, f) : join(OUT, f), 'utf8');
  files.set(f, { h, ids: new Set([...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])) });
}
let bad = 0;
for (const [f, { h }] of files) for (const m of h.matchAll(/href="([^"]+)"/g)) {
  const [p, a] = m[1].split('#');
  if (/^(https?:|assets\/)/.test(p)) continue;
  const t = files.get(p || f);
  if (!t || (a && !t.ids.has(a))) { bad++; console.log('битая ссылка', f, '→', m[1]); }
}
const unused = [...termIds].filter(t => !usedTerms.has(t));
console.log(`страниц: ${files.size}, глав: ${chapters.length}, глав оригинала: ${nOrig}, слов: ${chapters.reduce((a, c) => a + c.words, 0)}, минут: ${totalMin}, битых ссылок: ${bad}, терминов без ссылки: ${unused.join(', ') || 'нет'}`);
if (bad) process.exitCode = 1;
