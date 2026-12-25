// Генератор страниц издания: tools/book.json + tools/content.mjs → HTML-файлы.
// Запуск:  node tools/gen_site.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ORD, SITE, CH_META, HEROES, PLACES, ROUTE, SONGS, TIMELINE, ABOUT_FACTS,
} from "./content.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUB = path.join(ROOT, "public");
const book = JSON.parse(fs.readFileSync(path.join(ROOT, "tools", "book.json"), "utf8"));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const NB = "\u00a0";
const numStr = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
const pad = (n) => (n < 10 ? "0" : "") + n;
const strip = (s) => String(s).replace(/<[^>]+>/g, "");

function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
const readingMinutes = (w) => Math.max(3, Math.round(w / 200));
function durationLabel(m) {
  if (m < 60) return `${m}${NB}мин`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}${NB}ч${NB}${r}${NB}мин` : `${h}${NB}ч`;
}

// ---------- данные ----------
if (book.chapters.length !== 10 || CH_META.length !== 10) throw new Error("ожидалось десять глав");
const CH = book.chapters.map((c, i) => {
  if (CH_META[i].slug !== `glava-${pad(i + 1)}`) throw new Error(`слаг главы ${i + 1}`);
  const poemBlocks = c.blocks.filter((b) => b.t === "poem");
  return {
    ...c, ...CH_META[i], ord: ORD[i], poemBlocks,
    poems: poemBlocks.map((b) => b.n),
    minutes: readingMinutes(c.words),
  };
});
const TOTAL_WORDS = CH.reduce((s, c) => s + c.words, 0);
const TOTAL_MIN = readingMinutes(TOTAL_WORDS);
const TOTAL_POEMS = CH.reduce((s, c) => s + c.poems.length, 0);

function findPoem(n) {
  for (const c of CH) for (const b of c.poemBlocks) if (b.n === n) return { block: b, ch: c };
  throw new Error(`не найдена песня ${n}`);
}

// ---------- графика ----------
function star(cls) {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.7c1.5 4.5 3.9 6.9 8.4 8.4-4.5 1.5-6.9 3.9-8.4 8.4-1.5-4.5-3.9-6.9-8.4-8.4 4.5-1.5 6.9-3.9 8.4-8.4Z" fill="currentColor"/><path d="M12 8.2v5.6" fill="none" stroke="var(--bg)" stroke-width="1.15" stroke-linecap="round" opacity=".6"/></svg>`;
}
const BM_ICON = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.2h10a1 1 0 0 1 1 1v16.4l-6-3.7-6 3.7V4.2a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

const THEME_SEG = `<div class="seg" role="group" aria-label="Оформление">
  <button type="button" data-theme-set="day" aria-pressed="true" title="Светлая тема — бумага"><span class="swatch" style="background:#eadfc7"></span>День</button>
  <button type="button" data-theme-set="sepia" aria-pressed="false" title="Тёплая тема — сепия"><span class="swatch" style="background:#d3bd95"></span>Сепия</button>
  <button type="button" data-theme-set="night" aria-pressed="false" title="Тёмная тема для чтения"><span class="swatch" style="background:#26332c"></span>Ночь</button>
</div>`;
const FS_SEG = `<div class="seg fs-seg" role="group" aria-label="Размер шрифта">
  <button type="button" data-fs-step="-1" aria-label="Уменьшить шрифт" title="Уменьшить шрифт">A−</button>
  <button type="button" data-fs-step="1" aria-label="Увеличить шрифт" title="Увеличить шрифт">A+</button>
</div>`;

const THEME_INIT =
  `(function(){try{var d=document.documentElement;` +
  `var t=localStorage.getItem("taugenichts:theme");` +
  `if(t!=="day"&&t!=="sepia"&&t!=="night"){t=(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches)?"night":"day"}` +
  `d.setAttribute("data-theme",t);` +
  `var f=parseInt(localStorage.getItem("taugenichts:fs"),10);if(!(f>=0&&f<=4)){f=2}` +
  `d.setAttribute("data-fs",String(f));}catch(e){}})();`;

// ---------- каркас ----------
function navLink(active, key, href, label) {
  return `<a href="${href}"${active === key ? ' aria-current="page"' : ""}>${label}</a>`;
}

function headerHtml(active) {
  return `<header class="top" id="top">
  <div class="top-inner">
    <a class="brand" href="index.html" aria-label="На главную">${star("brand-mark")}<span class="brand-text">Из жизни одного бездельника</span></a>
    <nav class="nav" id="site-nav" aria-label="Разделы">
      ${navLink(active, "home", "index.html#oglavlenie", "Оглавление")}
      ${navLink(active, "geroi", "geroi.html", "Герои и места")}
      ${navLink(active, "pesni", "pesni.html", "Песни")}
      ${navLink(active, "about", "o-povesti.html", "О повести")}
      <div class="nav-tools">${THEME_SEG}${FS_SEG}</div>
    </nav>
    <div class="tools">${THEME_SEG}${FS_SEG}
      <button class="menu-btn" type="button" aria-controls="site-nav" aria-expanded="false" aria-label="Открыть меню"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>`;
}

function footerHtml(keys) {
  return `<footer class="foot">
  <div class="foot-inner">
    <a class="foot-brand" href="index.html">${star("brand-mark")}<span>Из жизни одного бездельника</span></a>
    <nav class="foot-nav" aria-label="Разделы">
      <a href="index.html">Главная</a>
      <a href="index.html#oglavlenie">Оглавление</a>
      <a href="glava-01.html">Читать с начала</a>
      <a href="geroi.html">Герои и места</a>
      <a href="pesni.html">Песни</a>
      <a href="o-povesti.html">О повести</a>
    </nav>
    <p class="foot-note">Йозеф фон Эйхендорф. «Из жизни одного бездельника» (1826). Перевод Дмитрия Усова. Текст печатается по изданию: Немецкая романтическая повесть. Т. 2. — М.; Л.: Academia, 1935. — С. 349–436.</p>
    <p class="foot-keys">${keys ? "← → листают главы · " : ""}Выбранная тема и размер шрифта сохраняются в браузере.</p>
  </div>
</footer>`;
}

function doc({ title, description, page, active = "", bodyAttrs = "", main, progress = false, keys = false }) {
  return `<!doctype html>
<html lang="ru" data-theme="day" data-fs="2">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#f6f0e2" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#101513" media="(prefers-color-scheme: dark)">
<link rel="icon" href="static/img/favicon.svg" type="image/svg+xml">
<script>${THEME_INIT}</script>
<link rel="stylesheet" href="static/css/fonts.css">
<link rel="stylesheet" href="static/css/book.css">
</head>
<body data-page="${page}"${bodyAttrs}>
${progress ? '<div class="progress" aria-hidden="true"><span id="progress-bar"></span></div>\n' : ""}<a class="skip" href="#content">К тексту</a>
${headerHtml(active)}
${main}
${footerHtml(keys)}
<button class="totop" id="to-top" type="button" aria-label="Наверх" title="Наверх">↑</button>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script src="static/js/book.js" defer></script>
</body>
</html>
`;
}

// ---------- стихи и проза ----------
function renderPoemBlock(block, withId = true) {
  const stanzas = block.stanzas.map((st) => {
    let html = `<div class="stanza">${st.lines.map((l) => `<p class="vline">${l}</p>`).join("")}</div>`;
    if (st.note) {
      const lines = st.note.lines.map((l, i) =>
        `<span class="pnote-line">${i === 0 ? `<span class="pnote-mark">[${st.note.mark}]</span>` : ""}${l}</span>`);
      html += `<p class="pnote">${lines.join("")}</p>`;
    }
    return html;
  }).join("\n");
  return `<div class="poem"${withId ? ` id="pesn-${block.n}"` : ""} role="group" aria-label="Песня">\n${stanzas}\n</div>`;
}

function renderBlocks(chapter) {
  let firstParagraph = true;
  return chapter.blocks.map((b) => {
    if (b.t === "p") {
      const cls = firstParagraph ? ' class="first"' : "";
      firstParagraph = false;
      return `<p${cls}>${b.x}</p>`;
    }
    return renderPoemBlock(b);
  }).join("\n");
}

// ---------- главная ----------
function homeMain() {
  const tocCards = CH.map((c, i) => `<li>
  <a class="toc-card" href="${c.slug}.html" data-progress-for="${c.slug}">
    <span class="toc-num" aria-hidden="true">${pad(i + 1)}</span>
    <span class="toc-body">
      <span class="toc-kicker">Глава ${c.ord}</span>
      <span class="toc-title">${esc(c.title)}</span>
      <span class="toc-sum">${esc(c.summary)}</span>
      <span class="toc-meta">
        <span>${numStr(c.words)}${NB}${plural(c.words, "слово", "слова", "слов")}</span><span class="dot"></span>
        <span>${c.minutes}${NB}мин</span>
        <span class="toc-mark-wrap" hidden><span class="dot"></span><span class="toc-mark"></span></span>
      </span>
      <span class="toc-bar" aria-hidden="true"><span></span></span>
    </span>
  </a>
</li>`).join("\n");

  const firstSong = findPoem(1).block.stanzas[0];

  return `<main id="content">
<div class="wrap home">
  <section class="hero">
    <div class="hero-copy">
      <p class="eyebrow">${esc(SITE.author)}<span class="sep">·</span>${esc(SITE.year)}</p>
      <h1>Из жизни одного бездельника</h1>
      <p class="lead">${esc(SITE.lead)}</p>
      <p class="hero-meta">Повесть в десяти главах<span class="sep">·</span>перевод ${esc(SITE.translator)}<span class="sep">·</span>≈${NB}${durationLabel(TOTAL_MIN)} чтения</p>
      <div class="cta">
        <a class="btn btn-primary" href="glava-01.html">Читать с начала <span class="arrow" aria-hidden="true">→</span></a>
        <a class="btn" href="#oglavlenie">К оглавлению</a>
      </div>
      <div class="resume" id="resume" hidden>
        <a class="resume-card" id="resume-link" href="glava-01.html">
          <span class="resume-k">Продолжить чтение</span>
          <span class="resume-t" id="resume-title"></span>
          <span class="resume-p" id="resume-pct"></span>
        </a>
      </div>
      <div class="read-stat" id="read-stat" hidden>
        <div class="read-stat-top"><span id="read-stat-text"></span><span id="read-stat-pct"></span></div>
        <div class="read-stat-bar"><span id="read-stat-fill"></span></div>
      </div>
    </div>
    <figure class="hero-art">
      <img src="static/img/hero.jpg" width="1200" height="800" alt="Юноша с дорожным узлом и скрипкой идёт по большой дороге; рядом едет почтовая карета, вдали на холме — замок" fetchpriority="high" decoding="async">
      <figcaption>Дорога в Вену. Иллюстрация к повести</figcaption>
    </figure>
  </section>
</div>
<section class="band" aria-label="Первые строки повести">
  <div class="band-inner">
    <blockquote>
      <p>«${esc(SITE.quote)}»</p>
      <cite>первые строки повести</cite>
    </blockquote>
    <div class="band-verse">
      ${firstSong.lines.map((l) => `<p class="vline">${l}</p>`).join("\n      ")}
      <span class="from">Песня первая · глава ${CH[0].ord}</span>
    </div>
  </div>
</section>
<div class="wrap home">
  <section class="section" id="oglavlenie" aria-labelledby="toc-title">
    <div class="sec-head">
      <p class="eyebrow">Оглавление</p>
      <h2 id="toc-title">Десять глав</h2>
      <p class="sec-lead">От весеннего утра на мельнице до свадьбы в маленьком белом домике. Главы открываются по порядку — или с того места, где вы остановились.</p>
    </div>
    <ol class="toc-grid">
${tocCards}
    </ol>
  </section>

  <section class="section" aria-labelledby="guides-title">
    <div class="sec-head">
      <p class="eyebrow">Спутники чтения</p>
      <h2 id="guides-title">Три ключа к повести</h2>
    </div>
    <div class="guides">
      <a class="guide" href="geroi.html">
        <span class="guide-k">Путеводитель</span>
        <h3>Герои и места</h3>
        <p>Кто есть кто: от мельника и швейцара до Леонгарда и Флоры. И карта дороги — от мельницы до Рима и обратно.</p>
        <span class="guide-more">Открыть →</span>
      </a>
      <a class="guide" href="pesni.html">
        <span class="guide-k">Хрестоматия</span>
        <h3>Песни и стихи</h3>
        <p>Двенадцать песен, без которых повесть немыслима: от «Кому Бог милость посылает…» до студенческой латыни.</p>
        <span class="guide-more">Открыть →</span>
      </a>
      <a class="guide" href="o-povesti.html">
        <span class="guide-k">Послесловие</span>
        <h3>О повести</h3>
        <p>Замысел и первое издание, первые читатели, перевод Дмитрия Усова и место повести в немецком романтизме.</p>
        <span class="guide-more">Открыть →</span>
      </a>
    </div>
  </section>

  <section class="bookmarks" id="bookmarks" hidden aria-labelledby="bookmarks-title">
    <h2 id="bookmarks-title">Ваши закладки</h2>
    <p class="hint">Закладки сохраняются в браузере и открывают главу с того места, где вы остановились.</p>
    <ul class="bm-list" id="bookmark-list"></ul>
  </section>
</div>
</main>`;
}

// ---------- страница главы ----------
function chapterMain(i) {
  const c = CH[i];
  const prev = i > 0 ? CH[i - 1] : null;
  const next = i < CH.length - 1 ? CH[i + 1] : null;

  const prevHtml = prev
    ? `<a class="pager-card prev" href="${prev.slug}.html" rel="prev"><span class="pager-k">← Предыдущая глава</span><span class="pager-t">Глава ${prev.num}. ${esc(prev.title)}</span></a>`
    : `<a class="pager-card prev" href="index.html#oglavlenie" rel="prev"><span class="pager-k">← Назад</span><span class="pager-t">К оглавлению</span></a>`;
  const nextHtml = next
    ? `<a class="pager-card next" href="${next.slug}.html" rel="next"><span class="pager-k">Следующая глава →</span><span class="pager-t">Глава ${next.num}. ${esc(next.title)}</span></a>`
    : `<a class="pager-card next" href="index.html#oglavlenie" rel="next"><span class="pager-k">Глава последняя →</span><span class="pager-t">Вернуться к оглавлению</span></a>`;

  const metaBits = [
    `≈${NB}${c.minutes}${NB}${plural(c.minutes, "минута", "минуты", "минут")} чтения`,
    `${numStr(c.words)}${NB}${plural(c.words, "слово", "слова", "слов")}`,
  ];
  if (c.poems.length) {
    metaBits.push(`${c.poems.length}${NB}${plural(c.poems.length, "песня", "песни", "песен")}`);
  }

  return `<main id="content" class="reader">
  <article class="chapter">
    <header class="ch-head">
      <p class="breadcrumb"><a href="index.html">Из жизни одного бездельника</a><span class="sep">·</span><a href="index.html#oglavlenie">Оглавление</a></p>
      <p class="kicker">Глава ${c.ord}<span class="sep">·</span>${c.num} из 10</p>
      <h1>${esc(c.title)}</h1>
      <p class="ch-meta">${metaBits.map((x) => `<span>${x}</span>`).join('<span class="dot"></span>')}</p>
      <div class="ch-tools">
        <button class="bm-btn" id="bookmark" type="button" aria-pressed="false">${BM_ICON}<span class="bm-label">Поставить закладку</span></button>
      </div>
    </header>
    <div class="prose">
${renderBlocks(c)}
    </div>
    <footer class="ch-foot">
      <p class="end-mark">${star("orn-svg")}Конец главы</p>
    </footer>
  </article>
  <nav class="pager" aria-label="Соседние главы">
    ${prevHtml}
    ${nextHtml}
  </nav>
  <p class="pager-home"><a href="index.html#oglavlenie">Вернуться к оглавлению</a></p>
</main>`;
}

// ---------- герои и места ----------
function geroiMain() {
  const people = HEROES.map((h) => `<article class="person">
      <h3>${esc(h.name)}</h3>
      <span class="role">${esc(h.role)}</span>
      <p>${esc(h.text)}</p>
    </article>`).join("\n    ");
  const places = PLACES.map((p) => `<article class="place">
      <h3>${esc(p.name)}</h3>
      <span class="role">${esc(p.role)}</span>
      <p>${esc(p.text)}</p>
    </article>`).join("\n    ");
  const route = ROUTE.map((r, i) => `<li>
      <span class="pin" aria-hidden="true">${i + 1}</span>
      <div><h3>${esc(r.name)}</h3><p>${esc(r.text)}</p></div>
    </li>`).join("\n    ");

  return `<main id="content" class="wrap page">
  <header class="page-head">
    <p class="eyebrow">Путеводитель</p>
    <h1>Герои и места</h1>
    <p class="lead">Кто встречается герою на дороге — и куда эта дорога его ведёт. Короткие справки о действующих лицах, местах действия и десяти остановках пути.</p>
  </header>

  <section class="section" aria-labelledby="people-title">
    <div class="sec-head"><p class="eyebrow">Люди</p><h2 id="people-title">Действующие лица</h2></div>
    <div class="people">
    ${people}
    </div>
  </section>

  <section class="section" aria-labelledby="places-title">
    <div class="sec-head"><p class="eyebrow">Места</p><h2 id="places-title">География повести</h2></div>
    <div class="places">
    ${places}
    </div>
  </section>

  <section class="section" aria-labelledby="route-title">
    <div class="sec-head"><p class="eyebrow">Маршрут</p><h2 id="route-title">Дорога героя</h2><p class="sec-lead">Десять остановок — от крыльца отцовской мельницы до маленького белого домика.</p></div>
    <ol class="route">
    ${route}
    </ol>
  </section>
</main>`;
}

// ---------- песни ----------
function songsMain() {
  const items = SONGS.map((s) => {
    const { block, ch } = findPoem(s.n);
    const local = ch.poems.indexOf(s.n) + 1;
    return `<article class="song" id="pesn-${s.n}">
  <header class="song-head">
    <div>
      <span class="song-k">Глава ${ch.ord}${NB}·${NB}песня ${local}</span>
      <h2>${esc(s.title)}</h2>
    </div>
    <a class="song-link" href="${ch.slug}.html#pesn-${s.n}">Открыть в главе →</a>
  </header>
  ${renderPoemBlock(block, false)}
  <p class="song-note">${esc(s.note)}</p>
</article>`;
  }).join("\n");

  return `<main id="content" class="wrap page">
  <header class="page-head">
    <p class="eyebrow">Хрестоматия</p>
    <h1>Песни и стихи</h1>
    <p class="lead">В повести ${TOTAL_POEMS} песенных фрагментов; здесь собраны двенадцать — без двух повторений. Герой поёт на дороге, под окнами замка, у костра, в римскую ночь и на Дунае.</p>
  </header>
  <section class="songs" aria-label="Песни повести">
${items}
  </section>
  <p class="songs-note">Строки, отмеченные звёздочками, переведены с латыни и приведены в примечаниях под соответствующими строфами.</p>
</main>`;
}

// ---------- о повести ----------
function aboutMain() {
  return `<main id="content" class="wrap page about">
  <header class="page-head">
    <p class="eyebrow">О повести</p>
    <h1>История одного бездельника</h1>
    <p class="lead">Коротко о замысле, первых читателях, песнях и переводе, по которому повесть печатается здесь.</p>
  </header>
  <div class="about-grid">
    <div class="about-main">
      <section class="about-block">
        <h2>Коротко</h2>
        <p>«Из жизни одного бездельника» (нем. Aus dem Leben eines Taugenichts) — повесть Йозефа фон Эйхендорфа, задуманная в конце 1810-х годов и впервые изданная целиком в 1826-м. Это одна из самых светлых книг немецкого романтизма: история молодого человека, у которого нет ни цели, ни денег, — он идёт по дороге, поёт песни и в конце пути получает всё, о чём мог мечтать.</p>
        <p>Повествование ведётся от первого лица. Герой не назван по имени: слово Taugenichts — «бездельник», «негодник» — становится его прозвищем. Композиция напоминает народную сказку: десять глав, дорога, чудесные встречи, переодевания и счастливый конец, в котором все недоразумения разрешаются разом.</p>
        <div class="chips" aria-label="Темы"><span class="chip">немецкий романтизм</span><span class="chip">дорога</span><span class="chip">песня</span><span class="chip">любовь</span><span class="chip">счастливый случай</span><span class="chip">Италия</span></div>
      </section>

      <section class="about-block">
        <h2>Замысел и первые читатели</h2>
        <p>Замысел возник у Эйхендорфа в кругу немецких романтиков вскоре после Наполеоновских войн. Работа шла медленно: первые две главы появились в 1823 году в бреславльском журнале «Deutsche Blätter für Poesie, Litteratur, Kunst und Theater» под заглавием «Ein Kapitel aus dem Leben eines Taugenichts». Полный текст вышел в 1826 году в Берлине, в одной книге с другой повестью — «Мраморная статуя» (Das Marmorbild).</p>
        <p>Первые отзывы были холодными: за лёгкостью тона критики не разглядели серьёзного смысла. Время рассудило иначе. Сегодня «Бездельник» читается как визитная карточка немецкого романтизма — и как одна из немногих книг той эпохи, которые можно просто читать, не разгадывая шифров.</p>
        <p>Сюжет держится на случайности и на добродушии героя: он не борется с обстоятельствами, а принимает их и идёт дальше. За этой лёгкостью — узнаваемый романтический мир: тоска по дали, ночные серенады, Италия как страна мечты, песня как способ говорить о самом главном.</p>
        <blockquote class="quote">
          <p>«…а издали все еще слышалась музыка, над парком в ночной тишине взвивались ракеты, снизу доносился рокот Дуная — и все-все было так хорошо!»</p>
          <cite>последние строки повести</cite>
        </blockquote>
      </section>

      <section class="about-block">
        <h2>Песни</h2>
        <p>В повести ${TOTAL_POEMS} песенных фрагментов. Герой поёт на большой дороге, под окнами замка, у костра, в римскую ночь и на Дунае; поют и другие персонажи — художники, студенты, Флора. Некоторые песни повторяются и переходят из главы в главу, связывая части повести, как рефрен. Первая из них, «Кому Бог милость посылает…» (нем. Wem Gott will rechte Gunst erweisen), давно стала в Германии народной песней странников.</p>
        <p><a class="text-link" href="pesni.html">Все песни и стихи <span aria-hidden="true">→</span></a></p>
      </section>

      <section class="about-block">
        <h2>Герой и его дорога</h2>
        <p>У героя нет имени, зато есть скрипка, лёгкая котомка и редкий дар оказываться в нужном месте. Его дорога описывает петлю: мельница — замок под Веной — Италия — Рим — Австрия — и снова замок, где всё началось. В финале выясняется, что чужие тайны, в которые он невольно вмешался, складываются в его собственное счастье.</p>
        <p>Спутники этой дороги — вчерашние незнакомцы, которые оказываются то переодетой графиней, то графом под именем художника, то родным дядей прекрасной госпожи. О них и о местах действия — в отдельном путеводителе.</p>
        <p><a class="text-link" href="geroi.html">Герои и места <span aria-hidden="true">→</span></a></p>
      </section>

      <section class="about-block">
        <h2>Перевод</h2>
        <p>Повесть печатается в переводе Дмитрия Усова (1935) — одном из самых известных русских переводов. Он впервые вышел в двухтомной антологии «Немецкая романтическая повесть» (М.; Л.: Academia, 1935. Т. 2. С. 349–436); по этому изданию сверен и текст нашего издания.</p>
        <p>В переводе сохранены деление на десять глав, песенные вставки и примечания к латинским строкам. Орфография и пунктуация приведены к современному виду лишь в нескольких очевидных опечатках.</p>
      </section>

      <section class="about-block">
        <h2>Об издании</h2>
        <p>Текст разбит на десять глав, как в книге; сохранены авторское деление на песни и строфы. К каждой главе добавлены краткая аннотация, счётчик слов и примерное время чтения, а все песенные фрагменты собраны в отдельном разделе. Тему оформления и размер шрифта можно выбрать в шапке — они сохраняются до следующего визита.</p>
      </section>
    </div>

    <aside class="about-aside" aria-label="Справка">
      <div class="fact-box">
        <h2>Повесть в цифрах</h2>
        <dl>
          ${ABOUT_FACTS.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("\n          ")}
          <dt>Слов</dt><dd>${numStr(TOTAL_WORDS)}</dd>
          <dt>Чтение</dt><dd>≈${NB}${durationLabel(TOTAL_MIN)}</dd>
        </dl>
      </div>
      <div class="fact-box">
        <h2>Хронология</h2>
        <ol class="timeline">
          ${TIMELINE.map((t) => `<li><span class="year">${esc(t.year)}</span><p>${esc(t.text)}</p></li>`).join("\n          ")}
        </ol>
      </div>
    </aside>
  </div>
</main>`;
}

// ---------- сборка ----------
const pages = [];
function emit(file, html) {
  const target = path.join(PUB, file);
  fs.writeFileSync(target, html, "utf8");
  pages.push([file, Buffer.byteLength(html)]);
}
function emitRoot(file, html) {
  const target = path.join(ROOT, file);
  fs.writeFileSync(target, html, "utf8");
  pages.push([`[корень] ${file}`, Buffer.byteLength(html)]);
}

// главная
emitRoot("index.html", doc({
  title: "Из жизни одного бездельника — Йозеф фон Эйхендорф",
  description: "Повесть Йозефа фон Эйхендорфа в десяти главах: текст в переводе Дмитрия Усова, песни, герои и места, история создания. Удобное чтение с закладками и тремя темами оформления.",
  page: "home",
  active: "home",
  main: homeMain(),
}));

// главы
CH.forEach((c, i) => {
  emit(`${c.slug}.html`, doc({
    title: `Глава ${c.ord}. ${c.title} — Из жизни одного бездельника`,
    description: `${c.summary} Глава ${i + 1} из 10.`,
    page: "chapter",
    progress: true,
    keys: true,
    bodyAttrs: ` data-slug="${c.slug}" data-num="${c.num}" data-title="${esc(c.title)}" data-chapter="1"`,
    main: chapterMain(i),
  }));
});

// справочные страницы
emit("geroi.html", doc({
  title: "Герои и места — Из жизни одного бездельника",
  description: "Действующие лица, места действия и маршрут героя повести Эйхендорфа «Из жизни одного бездельника»: краткий путеводитель по книге.",
  page: "guide",
  active: "geroi",
  main: geroiMain(),
}));

emit("pesni.html", doc({
  title: "Песни и стихи — Из жизни одного бездельника",
  description: "Все песенные фрагменты повести Эйхендорфа «Из жизни одного бездельника» в переводе Дмитрия Усова: от «Кому Бог милость посылает…» до студенческой латыни.",
  page: "songs",
  active: "pesni",
  main: songsMain(),
}));

emit("o-povesti.html", doc({
  title: "О повести — Из жизни одного бездельника",
  description: "История создания, первое издание 1826 года, первые читатели, песни и перевод Дмитрия Усова: короткое послесловие к повести Эйхендорфа.",
  page: "about",
  active: "about",
  main: aboutMain(),
}));

// ---------- итог ----------
pages.forEach(([f, size]) => console.log(`${f.padEnd(26)} ${String(size).padStart(8)} байт`));
console.log(`\nГлав: ${CH.length}, слов: ${TOTAL_WORDS}, песен: ${TOTAL_POEMS}, чтение: ${durationLabel(TOTAL_MIN)}.`);
