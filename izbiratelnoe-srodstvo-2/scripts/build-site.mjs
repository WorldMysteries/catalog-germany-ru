// Генератор страниц книги из исходного текста (scripts/book.txt, UTF-8).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'scripts', 'book.txt');
const OUT = path.join(ROOT, 'public');
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });

const NB = '\u00a0';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function typo(raw) {
  let s = raw.replace(/\s+/g, ' ').trim();
  s = esc(s);
  s = s.replace(/^-\s*/, '— ');
  s = s.replace(/\s+-\s+/g, NB + '— ');
  s = s.replace(/(\S)-\s+/g, '$1' + NB + '— ');
  s = s.replace(/\s+-(?=[^\s\d])/g, NB + '— ');
  s = s.replace(/\s+-$/, NB + '—');
  s = s.replace(/\.\.\./g, '…');
  let out = '';
  let prev = ' ';
  for (const ch of s) {
    if (ch === '"') out += /[\s(\[«—]/.test(prev) || out === '' ? '«' : '»';
    else out += ch;
    prev = ch;
  }
  // короткие предлоги/союзы не оставляем в конце строки
  out = out.replace(/(^|[\s«(])([ВвКкСсОоУуИиАаНнЯя]) (?=\S)/g, '$1$2' + NB);
  return out;
}

const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\u00a0/g, ' ');

// ---------- разбор исходника ----------
const lines = fs.readFileSync(SRC, 'utf8').split('\n');
const blocks = [];
let cur = null;
for (const line of lines) {
  const m = line.match(/<h2>(.*?)<\/h2>/);
  if (m && !/<a href/.test(line)) {
    cur = { head: m[1].replace(/<[^>]+>/g, '').replace(/[*]/g, '').trim(), body: [] };
    cur.head = cur.head.replace(/A/g, 'А').replace(/B/g, 'В'); // латинские буквы-двойники
    blocks.push(cur);
    continue;
  }
  if (!cur) continue;
  if (/^<pre><hr/.test(line)) break;
  cur.body.push(line);
}

function paragraphs(body) {
  const paras = [];
  let buf = null;
  for (const l of body) {
    if (!l.trim()) continue;
    if (/^ {3,}/.test(l)) {
      if (buf !== null) paras.push(buf);
      buf = l.trim();
    } else {
      buf = (buf === null ? '' : buf + ' ') + l.trim();
    }
  }
  if (buf !== null) paras.push(buf);
  return paras.filter((p) => !/^_{5,}$/.test(p));
}

const cap = (s) => { s = s.toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
const SUBS = {
  'ПРИПИСКА НАЧАЛЬНИЦЫ': 'Приписка начальницы',
  'ЗАПИСКА ПОМОЩНИКА': 'Записка помощника',
  'ПИСЬМО НАЧАЛЬНИЦЫ': 'Письмо начальницы',
  'ПИСЬМО ПОМОЩНИКА': 'Письмо помощника',
  'ЭДУАРД - ШАРЛОТТЕ': 'Эдуард — Шарлотте',
  'ИЗ ДНЕВНИКА ОТТИЛИИ': 'Из дневника Оттилии',
  'СОСЕДСКИЕ ДЕТИ': 'Соседские дети',
  'ЭДУАРД-ОТТИЛИИ': 'Эдуард — Оттилии',
  'ОТТИЛИЯ-ДРУЗЬЯМ': 'Оттилия — друзьям',
};

const parts = [];
let comments = null;
let part = null;
let chap = null;
for (const b of blocks) {
  if (/^ЧАСТЬ/.test(b.head)) {
    part = { title: cap(b.head), chapters: [] };
    parts.push(part);
  } else if (/^ГЛАВА/.test(b.head)) {
    chap = { title: cap(b.head), sections: [{ title: null, paras: paragraphs(b.body) }] };
    part.chapters.push(chap);
  } else if (/^КОММЕНТАРИИ/.test(b.head)) {
    comments = paragraphs(b.body);
  } else {
    if (!SUBS[b.head]) throw new Error('unknown section ' + b.head);
    chap.sections.push({ title: SUBS[b.head], paras: paragraphs(b.body) });
  }
}

// ---------- метаданные ----------
const BOOK = { parts: [], extra: [{ file: 'about.html', title: 'О романе' }, { file: 'comments.html', title: 'Комментарии' }] };
const flat = [];
let totalWords = 0;
parts.forEach((p, pi) => {
  const bp = { title: p.title, chapters: [] };
  p.chapters.forEach((c, ci) => {
    const html = c.sections.filter((s) => s.paras.length).map((s) => ({ title: s.title, paras: s.paras.map(typo) }));
    const text = html.flatMap((s) => s.paras).map(plain).join(' ');
    const words = text.split(/\s+/).filter(Boolean).length;
    totalWords += words;
    const firstP = plain(html[0].paras[0]).replace(/^—\s*/, '');
    let snip = firstP.length > 120 ? firstP.slice(0, 120).replace(/\s+\S*$/, '') + '…' : firstP;
    const meta = {
      n: ci + 1,
      file: `chast-${pi + 1}-glava-${String(ci + 1).padStart(2, '0')}.html`,
      title: c.title,
      part: p.title,
      full: `${p.title} · ${c.title}`,
      snippet: snip,
      words,
      min: Math.max(1, Math.round(words / 200)),
      subs: html.filter((s) => s.title).map((s) => s.title),
      html,
    };
    bp.chapters.push(meta);
    flat.push(meta);
  });
  BOOK.parts.push(bp);
});

// ---------- общие куски ----------
const head = (title, desc, rel = '') => `<!doctype html>
<html lang="ru" data-theme="sepia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="book">
<script>try{var p=JSON.parse(localStorage.getItem('ir.prefs')||'{}');var d=document.documentElement;if(p.theme)d.setAttribute('data-theme',p.theme);if(p.font)d.setAttribute('data-font',p.font);if(p.width)d.setAttribute('data-width',p.width);if(p.size)d.style.setProperty('--fs',p.size+'px');}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap&subset=cyrillic" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
</head>`;

const topbar = (cls = '') => `<header class="topbar${cls}">
  <div class="topbar-in">
    <a class="brand" href="index.html">Избирательное сродство<small>Гёте</small></a>
    <span class="spacer"></span>
    <a class="nav-link hide-m" href="about.html">О романе</a>
  </div>
  <div class="progress"></div>
</header>`;

const footer = `<footer class="footer">
  <p><a href="index.html">Иоганн Вольфганг Гёте. Избирательное сродство</a> · 1809</p>
  <p>Перевод А. Фёдорова. Текст приводится по изданию: Гёте И. В. Собрание сочинений в 10 томах. Т. 6. Романы и повести. М.: Художественная литература, 1978.</p>
</footer>`;

const tail = `<script src="assets/book.js"></script>
<script src="assets/app.js"></script>
</body>
</html>
`;

const ICON_PREV = '←';
const ICON_NEXT = '→';

function chapterPage(c, i) {
  const prev = flat[i - 1];
  const next = flat[i + 1];
  const subnav = c.subs.length
    ? `<nav class="sub-nav" aria-label="В этой главе">${c.html
        .map((s, k) => (s.title ? `<a href="#s${k}">${s.title}</a>` : ''))
        .join('')}</nav>`
    : '';
  const body = c.html
    .map((s, k) => {
      let h = s.title ? `<h2 id="s${k}">${s.title}</h2>\n` : '';
      h += s.paras
        .map((p, j) => {
          const dlg = p.startsWith('—');
          const first = k === 0 && j === 0 && !dlg;
          return `<p${first ? ' class="first"' : dlg ? ' class="dlg"' : ''}>${p}</p>`;
        })
        .join('\n');
      return h;
    })
    .join('\n');
  const pager = `<nav class="pager" aria-label="Переход между главами">
  ${prev ? `<a class="prev" href="${prev.file}" rel="prev"><small>${ICON_PREV} Назад</small><b>${prev.title}</b><span class="snip">${prev.part}</span></a>` : ''}
  ${next ? `<a class="next" href="${next.file}" rel="next"><small>Дальше ${ICON_NEXT}</small><b>${next.title}</b><span class="snip">${next.part}</span></a>` : `<a class="next" href="comments.html"><small>Дальше ${ICON_NEXT}</small><b>Комментарии</b><span class="snip">Примечания к роману</span></a>`}
</nav>`;
  return `${head(`${c.title} — ${c.part} — Гёте, «Избирательное сродство»`, c.snippet)}
<body data-file="${c.file}">
${topbar()}
<main class="reader-wrap">
  <div class="crumbs"><a href="index.html">Главная</a><span>/</span><a href="index.html#${c.part === 'Часть первая' ? 'part-1' : 'part-2'}">${c.part}</a><span>/</span><span>${c.title}</span></div>
  <header class="chapter-head">
    <div class="kicker">${c.part}</div>
    <h1>${c.title}</h1>
    <div class="meta">≈ ${c.min} мин чтения · ${c.words.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} слов</div>
    <div class="orn">✦ ✦ ✦</div>
  </header>
  ${subnav}
  <article class="prose">
${body}
  </article>
  ${pager}
  <p class="keys">Листайте главы клавишами <kbd>←</kbd> <kbd>→</kbd> · оглавление — <kbd>T</kbd></p>
</main>
${footer}
${tail}`;
}

flat.forEach((c, i) => fs.writeFileSync(path.join(OUT, c.file), chapterPage(c, i)));

// ---------- комментарии ----------
{
  const ps = comments.map((p) => {
    const t = typo(p);
    if (/^— /.test(t)) {
      const body = t.replace(/^— /, '');
      const k = body.indexOf(NB + '— ');
      const term = k > 0 ? `<b>${body.slice(0, k)}</b>${body.slice(k)}` : body;
      return `<p class="note">${term}</p>`;
    }
    if (/^Н\. Вильмонт$/.test(t)) return `<p class="sign">${t}</p>`;
    return `<p>${t}</p>`;
  });
  const html = `${head('Комментарии — Гёте, «Избирательное сродство»', 'Комментарии и примечания к роману Гёте «Избирательное сродство».')}
<body data-file="comments.html">
${topbar()}
<main class="reader-wrap">
  <div class="crumbs"><a href="index.html">Главная</a><span>/</span><span>Комментарии</span></div>
  <header class="chapter-head">
    <div class="kicker">Приложение</div>
    <h1>Комментарии</h1>
    <div class="orn">✦ ✦ ✦</div>
  </header>
  <article class="prose">
${ps.join('\n')}
  </article>
  <nav class="pager"><a class="prev" href="${flat[flat.length - 1].file}"><small>${ICON_PREV} Назад</small><b>${flat[flat.length - 1].title}</b><span class="snip">${flat[flat.length - 1].part}</span></a></nav>
</main>
${footer}
${tail}`;
  fs.writeFileSync(path.join(OUT, 'comments.html'), html);
}

// ---------- персонажи ----------
const CAST = [
  ['Э', 'Эдуард', 'Богатый барон в расцвете сил. Увлечённый, порывистый, привыкший, что его желания исполняются.'],
  ['Ш', 'Шарлотта', 'Жена Эдуарда. Рассудительная и сдержанная хозяйка поместья, чьи заботы — дом, парк и порядок.'],
  ['К', 'Капитан', 'Старый друг Эдуарда. Спокойный, деятельный человек практического ума и редкого такта.'],
  ['О', 'Оттилия', 'Племянница Шарлотты, воспитанница пансиона. Тихая, внимательная, ведёт дневник.'],
  ['М', 'Мительер', 'Бывший священник, неутомимый устроитель чужих судеб и примиритель.'],
  ['Л', 'Люциана', 'Дочь Шарлотты. Светская, блестящая, жадная до развлечений и успеха.'],
];
const castHtml = `<div class="cast">${CAST.map(([m, n, d]) => `<div class="person"><div class="mono">${m}</div><h4>${n}</h4><p>${d}</p></div>`).join('')}</div>`;

// ---------- о романе ----------
{
  const html = `${head('О романе — Гёте, «Избирательное сродство»', 'Краткий рассказ о романе Гёте «Избирательное сродство»: сюжет, название, герои.')}
<body data-file="about.html">
${topbar()}
<main class="page">
  <div class="crumbs" style="margin-left:0"><a href="index.html">Главная</a><span>/</span><span>О романе</span></div>
  <h1>О романе</h1>
  <p>«Избирательное сродство» — роман Иоганна Вольфганга Гёте, вышедший в 1809 году. Гёте было тогда почти шестьдесят: позади «Страдания юного Вертера», «Фауст», первые годы веймарского классицизма. И всё же именно эта книга вызвала самые горячие споры о морали и о природе человеческих чувств.</p>
  <h2>О чём книга</h2>
  <p>Эдуард и Шарлотта — немолодая пара, которая наконец обрела друг друга после прежних браков. Они живут в загородном поместье, перестраивают парк, строят беседки и пруды. Чтобы разнообразить уединённую жизнь, Эдуард приглашает в гости старого друга-капитана, а Шарлотта — свою юную племянницу Оттилию. Четверо людей оказываются под одной крышей — и тихий порядок дома начинает меняться.</p>
  <p>Гёте с редкой внимательностью следит, как из мелких событий, разговоров, прогулок, чтения вслух и садовых работ вырастает то, что уже невозможно остановить.</p>
  <h2>Что значит название</h2>
  <p>«Избирательное сродство» — термин из химии конца XVIII века. Им описывали способность веществ соединяться с одними и отвергать другие: если в соединение двух веществ вводят третье, оно может «выбрать» себе партнёра и разрушить прежний союз. Гёте переносит эту модель на человеческие отношения и спрашивает: насколько мы свободны в своих привязанностях и что остаётся от долга, воли и разума, когда действуют силы, которых мы не выбирали?</p>
  <p>Первые беседы героев о химии — не отступление, а ключ ко всей книге.</p>
  <h2>Как устроен роман</h2>
  <p>Две части по восемнадцать глав. Прозу прерывают письма, записки и отрывки из дневника Оттилии, а в середине второй части — вставная новелла «Соседские дети». Читать можно неспешно, по главе в вечер: каждая глава — законченная сцена.</p>
  <h2>Действующие лица</h2>
  ${castHtml}
  <h2>Как читать на этом сайте</h2>
  <p>Кнопка «Вид» вверху страницы меняет тему (сепия, светлая, тёмная), размер и гарнитуру шрифта, ширину строки. «Оглавление» открывает список глав; прочитанные главы отмечаются галочкой. Место, на котором вы остановились, запоминается в вашем браузере — при следующем визите на главной появится кнопка «Продолжить». Между главами можно переходить стрелками на клавиатуре.</p>
  <p><a href="${flat[0].file}" class="btn primary" style="color:#231707;display:inline-flex">Начать читать</a></p>
</main>
${footer}
${tail}`;
  fs.writeFileSync(path.join(OUT, 'about.html'), html);
}

// ---------- главная ----------
const tocHtml = BOOK.parts
  .map((p, pi) => {
    const w = p.chapters.reduce((a, c) => a + c.words, 0);
    return `<div class="toc-part" id="part-${pi + 1}">
  <h3>${p.title} <span>${p.chapters.length} глав · ≈ ${Math.round(w / 200 / 6) / 10} ч</span></h3>
  <ul class="toc-list">
${p.chapters
  .map((c) => `    <li><a href="${c.file}" data-file="${c.file}"><span class="num">${c.n}</span><span><span class="ttl">${c.title}</span><span class="snip">${c.snippet}</span>${c.subs.length ? `<span class="tags">${[...new Set(c.subs)].map((s) => `<span class="tag">${s}</span>`).join('')}</span>` : ''}</span><span class="min">${c.min} мин</span></a></li>`)
  .join('\n')}
  </ul>
</div>`;
  })
  .join('\n');

const hours = Math.round(totalWords / 200 / 60 * 10) / 10;
const indexHtml = `<!doctype html>
<html lang="ru" data-theme="sepia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Избирательное сродство — Иоганн Вольфганг Гёте. Читать онлайн</title>
<meta name="description" content="Роман Иоганна Вольфганга Гёте «Избирательное сродство» (1809) в переводе А. Фёдорова. Читать онлайн: две части, тридцать шесть глав.">
<meta property="og:title" content="Избирательное сродство — Гёте">
<meta property="og:description" content="Роман Гёте о том, как тихий порядок дома разрушают силы, которых мы не выбирали. Читать онлайн.">
<meta property="og:type" content="book">
<script>try{var p=JSON.parse(localStorage.getItem('ir.prefs')||'{}');var d=document.documentElement;if(p.theme)d.setAttribute('data-theme',p.theme);if(p.font)d.setAttribute('data-font',p.font);if(p.width)d.setAttribute('data-width',p.width);if(p.size)d.style.setProperty('--fs',p.size+'px');}catch(e){}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap&subset=cyrillic" rel="stylesheet">
<link rel="stylesheet" href="./site-src/style.css">
</head>
<body data-file="">
<header class="topbar on-hero">
  <div class="topbar-in">
    <a class="brand" href="index.html">Избирательное сродство<small>Гёте</small></a>
    <span class="spacer"></span>
    <a class="nav-link hide-m" href="about.html">О романе</a>
  </div>
  <div class="progress"></div>
</header>

<section class="hero">
  <img src="img/hero.jpg" alt="Туманный парк, дерновая хижина на скале и шпиль церкви над озером">
  <div class="hero-in">
    <div class="kicker">Роман · 1809</div>
    <h1>Избирательное<br>сродство</h1>
    <div class="author">Иоганн Вольфганг Гёте</div>
    <p class="lead">Супружеская пара, старый друг и юная племянница в поместье, где перестраивают парк. История о том, как тихий порядок дома разрушают силы, которых мы не выбирали.</p>
    <div class="btns">
      <a class="btn primary" href="${flat[0].file}">Начать читать →</a>
      <a class="btn ghost" id="btn-continue" href="#" hidden><span>Продолжить</span></a>
      <a class="btn ghost" href="#contents">Оглавление</a>
    </div>
  </div>
</section>

<div class="facts">
  <div class="fact"><b>2</b><span>части</span></div>
  <div class="fact"><b>${flat.length}</b><span>главы</span></div>
  <div class="fact"><b>≈ ${String(hours).replace('.', ',')} ч</b><span>неспешного чтения</span></div>
  <div class="fact"><b id="read-count">0 из ${flat.length}</b><span>глав прочитано вами</span></div>
</div>

<section class="section">
  <div class="about-grid">
    <div>
      <h2 style="font-family:var(--display);font-weight:600;font-size:clamp(32px,5vw,44px);margin:0 0 18px">О книге</h2>
      <p>Эдуард и Шарлотта наконец вместе — после прежних браков и долгой разлуки. Они обустраивают поместье, рисуют планы дорожек и беседок, и в этот размеренный мир приходят двое новых людей: друг Эдуарда, капитан, и юная Оттилия.</p>
      <p>Название Гёте взял из химии: так называли способность веществ «выбирать» друг друга. Роман ставит вопрос, который не устарел за два столетия: что в наших привязанностях — выбор, а что — закон природы?</p>
      <p><a href="about.html" style="color:var(--accent)">Подробнее о романе и героях →</a></p>
    </div>
    <blockquote class="quote">«…похоже на то, что одному сочетанию отдано предпочтение перед другим, что одно сознательно выбрано вместо другого».<small>Часть первая, глава четвёртая</small></blockquote>
  </div>
</section>

<section class="section">
  <h2>Действующие лица</h2>
  <p class="sub">Шесть человек, вокруг которых строится роман.</p>
  ${castHtml}
</section>

<section class="section" id="contents">
  <h2>Оглавление</h2>
  <p class="sub">Прочитанные главы отмечаются галочкой, а место остановки запоминается в вашем браузере.</p>
${tocHtml}
  <div class="toc-part">
    <ul class="toc-list">
      <li><a href="comments.html"><span class="num">§</span><span><span class="ttl">Комментарии</span><span class="snip">Примечания к тексту романа</span></span><span class="min"></span></a></li>
    </ul>
  </div>
</section>

<footer class="footer">
  <p>Иоганн Вольфганг Гёте. Избирательное сродство · 1809</p>
  <p>Перевод А. Фёдорова. Текст приводится по изданию: Гёте И. В. Собрание сочинений в 10 томах. Т. 6. Романы и повести. М.: Художественная литература, 1978.</p>
</footer>
<script type="module" src="./site-src/book.js"></script>
<script type="module" src="./site-src/app.js"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, 'index.html'), indexHtml);

// ---------- данные и ресурсы ----------
const bookData = {
  parts: BOOK.parts.map((p) => ({
    title: p.title,
    chapters: p.chapters.map(({ n, file, title, full }) => ({ n, file, title, full })),
  })),
  extra: BOOK.extra,
};
const bookJs = 'window.BOOK = ' + JSON.stringify(bookData) + ';\n';
fs.writeFileSync(path.join(ROOT, 'site-src', 'book.js'), bookJs);
fs.writeFileSync(path.join(OUT, 'assets', 'book.js'), bookJs);
fs.copyFileSync(path.join(ROOT, 'site-src', 'style.css'), path.join(OUT, 'assets', 'style.css'));
fs.copyFileSync(path.join(ROOT, 'site-src', 'app.js'), path.join(OUT, 'assets', 'app.js'));
console.log('pages:', flat.length + 3, 'words:', totalWords);
