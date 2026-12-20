#!/usr/bin/env node
// Генератор статических страниц издания.
// Запуск: node scripts/build-pages.mjs
// Пишет: index.html (корень), public/soderzhanie.html, public/glava-XX.html,
// public/posleslovie.html, public/geroi.html, public/o-romane.html, public/ob-avtore.html,
// public/assets/js/search-index.js

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  parts, readingPages, afterwordPage, extras, stats,
  humanMinutes, plainText, plainTextBlocks, roman,
} from "../src/data/book.mjs";

const PAGE_BY_KEY = new Map(readingPages.map((p) => [p.key, p]));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");

const esc = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

const NAV = [
  ["home", "soderzhanie.html", "Содержание"],
  ["geroi", "geroi.html", "Герои и места"],
  ["o-romane", "o-romane.html", "О романе"],
  ["ob-avtore", "ob-avtore.html", "Об авторе"],
];

const APPENDIX_CARDS = [
  {
    href: "geroi.html",
    kicker: "Приложение",
    title: extras.geroi.title,
    teaser: "Семнадцать героев и одиннадцать мест романа: от Адриана Леверкюна и Серенуса Цейтблома до хутора Бюхель и Палестрины.",
    meta: ["Люди", "Места", "Главы"],
    large: true,
  },
  {
    href: "o-romane.html",
    kicker: "Приложение",
    title: extras.oRomane.title,
    teaser: "Как устроен роман, из чего вырос его замысел, что такое двадцать четыре года и двенадцать тонов и как читать эту книгу.",
    meta: ["Замысел", "Хронология", "Советы"],
    large: true,
  },
  {
    href: "ob-avtore.html",
    kicker: "Приложение",
    title: extras.obAvtore.title,
    teaser: "Томас Манн (1875–1955): жизнь, изгнание, главные книги и место «Доктора Фаустуса» в его судьбе.",
    meta: ["1875–1955", "Дневник", "Хронология"],
    large: true,
  },
];

/* ---------------------------------------------------------------- каркас */

function head(opts) {
  const { title, desc, a, dataPage, dataId, bodyAttrs, preload } = opts;
  return `<!doctype html>
<html lang="ru" data-theme="paper" data-fs="1">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${a}img/favicon.svg" type="image/svg+xml">
${preload || ""}<script>(function(){try{var d=document.documentElement;var t=localStorage.getItem("df44:theme");if(t&&t.charAt(0)==='"'&&t.charAt(t.length-1)==='"'){t=JSON.parse(t)}if(t==="sepia"||t==="night"||t==="paper"){d.setAttribute("data-theme",t)}var f=parseInt(localStorage.getItem("df44:fs"),10);if(f>=0&&f<=3){d.setAttribute("data-fs",String(f))}}catch(e){}})();</script>
<link rel="stylesheet" href="${a}css/fonts.css">
<link rel="stylesheet" href="${a}css/book.css">
</head>
<body data-page="${dataPage}"${dataId ? ` data-id="${esc(dataId)}"` : ""}${bodyAttrs || ""}>
`;
}

function header(a, current) {
  return `<a class="skip" href="#content">К тексту</a>
<div class="progress" aria-hidden="true"><span id="progress-bar"></span></div>
<header class="top">
  <div class="top-inner">
    <a class="brand" href="soderzhanie.html" aria-label="Доктор Фаустус — к содержанию">
      <span class="b1">Томас Манн</span>
      <span class="b2">Доктор Фаустус</span>
    </a>
    <nav class="nav" aria-label="Разделы издания">
${NAV.map(([key, href, label]) => `      <a href="${href}"${key === current ? ' aria-current="page"' : ""}>${label}</a>`).join("\n")}
    </nav>
    <div class="tools">
      <div class="seg" role="group" aria-label="Оформление">
        <button type="button" data-theme-set="paper" aria-pressed="true">День</button>
        <button type="button" data-theme-set="sepia" aria-pressed="false">Сепия</button>
        <button type="button" data-theme-set="night" aria-pressed="false">Ночь</button>
      </div>
      <div class="seg" role="group" aria-label="Размер шрифта">
        <button type="button" data-fs-step="-1" aria-label="Уменьшить шрифт">A−</button>
        <button type="button" data-fs-step="1" aria-label="Увеличить шрифт">A+</button>
      </div>
    </div>
  </div>
</header>
`;
}

function footer(a) {
  return `<footer class="foot">
  <div class="foot-inner">
    <nav class="fnav" aria-label="Разделы издания">
      <a href="soderzhanie.html">Содержание</a>
      <a href="glava-01.html">Начать чтение</a>
      <a href="geroi.html">Герои и места</a>
      <a href="o-romane.html">О романе</a>
      <a href="ob-avtore.html">Об авторе</a>
    </nav>
    <p><b>Доктор Фаустус</b> · Томас Манн · 1947. Издание-путеводитель: редакционный пересказ, короткие цитаты в переводе составителя, приложения.</p>
    <p>Полный текст романа не воспроизводится. Прогресс, закладки, тема и размер шрифта сохраняются только в вашем браузере.</p>
  </div>
</footer>
`;
}

/* ---------------------------------------------------------------- блоки */

function renderBlocks(blocks) {
  return blocks.map(([t, v, extra]) => {
    switch (t) {
      case "p": return `<p>${esc(v)}</p>`;
      case "h": return `<h2>${esc(v)}</h2>`;
      case "q": return `<blockquote><p>${esc(v)}</p>${extra ? `<footer>${esc(extra)}</footer>` : ""}</blockquote>`;
      case "note": return `<aside class="note"><span class="tag">${esc(extra || "Пояснение")}</span><p>${esc(v)}</p></aside>`;
      case "ul": return `<ul>\n${v.map((i) => `<li>${esc(i)}</li>`).join("\n")}\n</ul>`;
      case "ol": return `<ol>\n${v.map((i) => `<li>${esc(i)}</li>`).join("\n")}\n</ol>`;
      case "tl": return `<dl class="tl">\n${v.map(([term, def]) => `<div><dt>${esc(term)}</dt><dd>${esc(def)}</dd></div>`).join("\n")}\n</dl>`;
      default: return `<p>${esc(v)}</p>`;
    }
  }).join("\n");
}

function renderCast(cast) {
  if (!cast || !cast.length) return "";
  return `<section class="cast" aria-labelledby="cast-title">
  <h2 class="sec-label" id="cast-title">Действующие лица</h2>
  <ul>
${cast.map(([name, role]) => `    <li><b>${esc(name)}</b><span>${esc(role)}</span></li>`).join("\n")}
  </ul>
</section>`;
}

/* ---------------------------------------------------------------- главная */

function cardForPage(p) {
  return `<li><a class="card" href="${p.href}" data-id="${p.key}">
      <span class="k">${p.shortKicker}<span class="dot-read" aria-hidden="true"></span></span>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.teaser)}</p>
      <span class="m"><span>${esc(p.years)}</span><span>${p.minutes} мин</span></span>
    </a></li>`;
}

function homePage(a) {
  const total = humanMinutes(stats.minutes);
  const partsHtml = parts.map((part) => {
    const list = readingPages.filter((p) => p.partN === part.n);
    return `<section class="part" id="part-${part.n}" aria-labelledby="part-${part.n}-title">
  <div class="part-head">
    <span class="part-no" aria-hidden="true">${part.numeral}</span>
    <h3 class="part-title" id="part-${part.n}-title">${esc(part.title)}</h3>
    <span class="part-years">${esc(part.span)}</span>
  </div>
  <p class="part-lead">${esc(part.lead)}</p>
  <ol class="cards">
${list.map(cardForPage).join("\n")}
  </ol>
</section>`;
  }).join("\n");

  const appendixHtml = `<section class="part appendix" id="prilozheniya" aria-labelledby="prilozheniya-title">
  <div class="part-head">
    <span class="part-no" aria-hidden="true">⁂</span>
    <h3 class="part-title" id="prilozheniya-title">Послесловие и приложения</h3>
    <span class="part-years">Нахшрифт · справка</span>
  </div>
  <p class="part-lead">Нахшрифт романа — последние страницы, написанные в 1945 году. К нему примыкают справочные разделы: герои и места, история замысла, биография автора.</p>
  <ol class="cards">
${cardForPage(afterwordPage)}
${APPENDIX_CARDS.map((c) => `<li><a class="card${c.large ? " large" : ""}" href="${c.href}">
      <span class="k">${esc(c.kicker)}</span>
      <h3>${esc(c.title)}</h3>
      <p>${esc(c.teaser)}</p>
      <span class="m">${c.meta.map((m) => `<span>${esc(m)}</span>`).join("")}</span>
    </a></li>`).join("\n")}
  </ol>
</section>`;

  return `${head({
    title: "Доктор Фаустус — Томас Манн — издание для чтения",
    desc: "«Доктор Фаустус» Томаса Манна: путеводитель по роману из 47 глав и послесловия. Пересказы, цитаты, герои, места, история замысла. Удобное чтение с телефона и компьютера.",
    a,
    dataPage: "home",
    bodyAttrs: ` data-total="${stats.pages}" data-chapters="${stats.chapters}"`,
    preload: `<link rel="preload" as="image" href="${a}img/cover.jpg" imagesrcset="${a}img/cover-620.jpg 620w, ${a}img/cover.jpg 1248w" imagesizes="(max-width: 900px) 72vw, 25rem">\n`,
  })}${header(a, "home")}
<main id="content">
  <div class="wrap">
    <section class="hero" aria-labelledby="book-title">
      <div class="hero-copy">
        <p class="eyebrow">Роман · 1947</p>
        <h1 id="book-title">Доктор Фаустус</h1>
        <p class="sub">Жизнь немецкого композитора Адриана Леверкюна, рассказанная его другом</p>
        <p class="lead">В 1943 году, в разгар войны, филолог Серенус Цейтблом садится писать биографию умершего друга — композитора Адриана Леверкюна. Он рассказывает о хуторе Бюхель, о теологии и дьяволе, о двух мировых войнах и о сделке, которая дала Германии её гения — и погубила его. Это издание — путеводитель по роману: сорок семь глав с пересказами, героями, цитатами и пояснениями, послесловие и приложения.</p>
        <div class="cta">
          <a class="btn main" href="glava-01.html">Читать с начала <span aria-hidden="true">→</span></a>
          <a class="btn" href="glava-25.html">Разговор с дьяволом</a>
        </div>
        <blockquote class="epi">
          <p lang="de">«Liebe ist dir verboten, insofern sie wärmt. Dein Leben soll kalt sein — darum darfst du keinen Menschen lieben.»</p>
          <p>«Любовь тебе запрещена, поскольку она греет. Твоя жизнь должна быть холодной — поэтому ты не смеешь любить ни одного человека».</p>
          <footer>Разговор с дьяволом · глава XXV · перевод составителя</footer>
        </blockquote>
      </div>
      <figure class="cover">
        <img src="${a}img/cover.jpg" srcset="${a}img/cover-620.jpg 620w, ${a}img/cover.jpg 1248w" sizes="(max-width: 900px) 72vw, 25rem" width="1248" height="1888" alt="Гравюра для обложки: человек в тёмном костюме за роялем, за ним — огромная рогатая тень, над ними — золотой круг, пересечённый нотными линейками." fetchpriority="high" decoding="async">
        <figcaption>Гравюра для этого издания · мотивы: рояль, тень, орган и лес</figcaption>
      </figure>
    </section>

    <dl class="facts">
      <div><dt>Страниц для чтения</dt><dd>${stats.pages}</dd></div>
      <div><dt>Глав в семи частях</dt><dd>${stats.chapters}</dd></div>
      <div><dt>Примерное время</dt><dd>${esc(total)}</dd></div>
      <div><dt>Год публикации</dt><dd>1947</dd></div>
    </dl>

    <div id="resume-slot" hidden></div>
    <p class="read-count" id="read-count" hidden></p>

    <section class="find" role="search" aria-label="Поиск по изданию">
      <label class="sec-label" for="q">Поиск по книге</label>
      <div class="field">
        <input id="q" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Имя, место, событие: Эсмеральда, Палестрина, двенадцать тонов…" aria-describedby="find-status">
        <button class="clear" id="q-clear" type="button" aria-label="Очистить поиск">Очистить</button>
        <kbd aria-hidden="true">/</kbd>
      </div>
      <div class="chips" aria-label="Популярные запросы">
        <button class="chip" type="button" data-q="Эсмеральда">Эсмеральда</button>
        <button class="chip" type="button" data-q="дьявол">дьявол</button>
        <button class="chip" type="button" data-q="Палестрина">Палестрина</button>
        <button class="chip" type="button" data-q="Эхо">Эхо</button>
        <button class="chip" type="button" data-q="двенадцать тонов">двенадцать тонов</button>
        <button class="chip" type="button" data-q="Руди">Руди</button>
      </div>
      <ol class="results" id="results" aria-live="polite"></ol>
      <p class="find-status" id="find-status" hidden></p>
    </section>

    <section class="marks" id="marks" hidden aria-labelledby="marks-title">
      <p class="sec-label" id="marks-title">Ваши закладки</p>
      <ul id="marks-list"></ul>
    </section>

    <section class="toc" id="soderzhanie" aria-labelledby="toc-title">
      <div class="toc-head">
        <h2 id="toc-title">Содержание</h2>
        <p>Семь частей, сорок семь глав и послесловие. Каждая карточка — отдельная страница с пересказом, цитатами, пояснениями и списком действующих лиц.</p>
      </div>
      <nav class="anchor-nav" aria-label="Части книги">
        ${parts.map((p) => `<a class="chip" href="#part-${p.n}" title="${esc(p.title)}">Часть ${p.numeral}</a>`).join(" ")}
        <a class="chip" href="#prilozheniya">Послесловие и приложения</a>
      </nav>
${partsHtml}
${appendixHtml}
    </section>

    <section class="about-book" aria-label="Об издании и о чтении">
      <div class="note-card">
        <h3>Как читать</h3>
        <p>Каждая глава — отдельная страница. Внизу неё есть переходы к соседним главам, а в широком окне слева остаётся оглавление части. Клавиши <kbd>←</kbd> и <kbd>→</kbd> листают книгу, <kbd>B</kbd> ставит закладку, <kbd>/</kbd> открывает поиск.</p>
        <p>В шапке переключаются тема — <b>день</b>, <b>сепия</b> или <b>ночь</b> — и размер шрифта. Место, где вы остановились, закладки и оформление сохраняются в браузере.</p>
      </div>
      <div class="note-card">
        <h3>Об издании</h3>
        <p>Это путеводитель по роману, а не его текст: страницы содержат редакционный пересказ и разбор. Короткие цитаты даны в переводе составителя. Полный текст «Доктора Фаустуса» не воспроизводится.</p>
        <p>Издание работает автономно: всё необходимое находится рядом со страницами, интернет не нужен. Никакие данные никуда не отправляются.</p>
      </div>
    </section>
  </div>
</main>
${footer(a)}
<script src="${a}js/search-index.js" defer></script>
<script src="${a}js/book.js" defer></script>
</body>
</html>
`;
}

/* ---------------------------------------------------------------- глава */

function railList(pages, currentKey) {
  return pages.map((c) => `    <li><a href="${c.href}"${c.key === currentKey ? ' aria-current="page"' : ""}><span class="rn">${c.roman || "⁂"}</span><span>${esc(c.title)}</span></a></li>`).join("\n");
}

function chapterPage(p, a) {
  const part = p.partN ? parts.find((x) => x.n === p.partN) : null;
  const partChapters = p.partN ? readingPages.filter((x) => x.partN === p.partN) : [];
  const prev = p.prev, next = p.next;

  const rail = part ? `<aside class="rail" aria-label="Главы части">
  <p class="rpart">Часть ${part.numeral}</p>
  <h2>${esc(part.title)}</h2>
  <p class="ryears">${esc(part.span)}</p>
  <ol>
${railList(partChapters, p.key)}
  </ol>
  <a class="rall" href="soderzhanie.html">Оглавление книги</a>
${next ? `  <div class="rnext">Далее<a href="${next.href}">${esc(next.title)}</a></div>` : ""}
</aside>
` : "";

  const mrail = part ? `      <div class="mrail">
        <details>
          <summary>Главы части ${part.numeral} · ${esc(part.title)}</summary>
          <ol>
${railList(partChapters, p.key)}
          </ol>
          <a class="rall" href="soderzhanie.html#part-${part.n}">Все части книги</a>
        </details>
      </div>
` : "";

  const crumbs = `<nav class="where" aria-label="Положение в книге">
        <a href="soderzhanie.html">Содержание</a><span class="sep">/</span>${part ? `<a href="soderzhanie.html#part-${part.n}">Часть ${part.numeral}</a><span class="sep">/</span>` : ""}<span aria-current="page">${p.kind === "afterword" ? "Послесловие" : "Глава " + p.roman}</span>
      </nav>`;

  const meta = `<div class="ch-meta">
        <span class="mi"><b>Годы действия</b> ${esc(p.years)}</span>
        <span class="mi"><b>${p.minutes} мин</b> чтения</span>
        <span class="mi">${p.kind === "afterword" ? `Страница ${p.num} из ${stats.pages}` : `Глава ${p.roman} из XLVII`}</span>
        <button class="bm" id="bm" type="button" aria-pressed="false">В закладки</button>
      </div>`;

  const nextup = next ? `<section class="nextup" aria-label="Далее">
      <p class="lbl">Далее · ${next.kind === "chapter" ? "глава " + next.roman : "послесловие"}</p>
      <a href="${next.href}">${esc(next.title)}</a>
      <p>${esc(PAGE_BY_KEY.get(next.key).teaser)}</p>
    </section>` : "";

  const pager = `<nav class="pager" aria-label="Переход по главам">
${prev ? `      <a class="prev" href="${prev.href}" rel="prev"><span class="pl">← Назад${prev.kind === "afterword" ? "" : " · глава " + prev.roman}</span><span class="pt">${esc(prev.title)}</span></a>` : ""}
${next ? `      <a class="next${prev ? "" : " only"}" href="${next.href}" rel="next"><span class="pl">Далее${next.kind === "afterword" ? " · послесловие" : " · глава " + next.roman} →</span><span class="pt">${esc(next.title)}</span></a>` : ""}
    </nav>`;

  const title = p.kind === "afterword" ? "Послесловие — Доктор Фаустус" : `Глава ${p.roman}. ${p.title} — Доктор Фаустус`;
  const bodyAttrs = ` data-kind="${p.kind}" data-num="${p.num}" data-roman="${p.roman}"`;

  return `${head({ title, desc: p.teaser, a, dataPage: "reading", dataId: p.key, bodyAttrs })}${header(a, null)}
<div class="reader-wrap">
${rail}  <main id="content" class="reader">
${mrail}    <article class="chapter">
      ${crumbs}
      <p class="kicker">${esc(p.kicker)}</p>
      <h1>${esc(p.title)}</h1>
      <p class="sub">${esc(p.sub)}</p>
      ${meta}
      <div class="prose">
${renderBlocks(p.blocks)}
      </div>
      <p class="endmark" aria-hidden="true">⁂</p>
${renderCast(p.cast)}
      ${nextup}
      ${pager}
      <a class="toc-back" href="soderzhanie.html">К содержанию</a>
    </article>
  </main>
</div>
<button class="up" id="to-top" type="button" aria-label="Наверх">↑</button>
${footer(a)}
<script src="${a}js/book.js" defer></script>
</body>
</html>
`;
}

/* ---------------------------------------------------------------- приложения */

function refLink(num) {
  if (num === 48) return `<a href="posleslovie.html" title="Послесловие">Послесловие</a>`;
  return `<a href="glava-${String(num).padStart(2, "0")}.html" title="Глава ${roman(num)}">${roman(num)}</a>`;
}

function moreNav(currentId) {
  const links = [
    ["soderzhanie.html", "Содержание"],
    ["geroi.html", "Герои и места", "geroi"],
    ["o-romane.html", "О романе", "o-romane"],
    ["ob-avtore.html", "Об авторе", "ob-avtore"],
    ["glava-01.html", "Начать чтение"],
  ].filter(([, , id]) => id !== currentId);
  return `<nav class="more-nav" aria-label="Другие разделы">
${links.map(([href, label]) => `      <a class="chip" href="${href}">${label}</a>`).join("\n")}
    </nav>`;
}

function extrasPage(x, a, current) {
  let main;
  if (x.id === "geroi") {
    main = `<header class="page-head">
      <p class="kicker">${esc(x.kicker)}</p>
      <h1>${esc(x.title)}</h1>
      <p class="sub">${esc(x.sub)}</p>
    </header>
    <p class="standfirst">${esc(x.lead)}</p>
    <nav class="anchor-nav" aria-label="Разделы приложения">
      ${x.sections.map((s) => `<a class="chip" href="#${s.id}">${esc(s.title)}</a>`).join(" ")}
    </nav>
${x.sections.map((sec) => `    <section class="who" id="${sec.id}" aria-labelledby="who-${sec.id}">
      <h2 id="who-${sec.id}">${esc(sec.title)}</h2>
      <ol class="who-list">
${sec.items.map((it) => `        <li>
          <h3>${esc(it.name)}</h3>
          <p class="role">${esc(it.role)}</p>
          <p>${esc(it.text)}</p>
          <p class="refs"><span class="no">Главы</span>${it.refs.map(refLink).join("")}</p>
        </li>`).join("\n")}
      </ol>
    </section>`).join("\n")}
    ${moreNav(x.id)}`;
  } else {
    main = `<header class="page-head">
      <p class="kicker">${esc(x.kicker)}</p>
      <h1>${esc(x.title)}</h1>
      <p class="sub">${esc(x.sub)}</p>
    </header>
    <div class="prose">
${renderBlocks(x.blocks)}
    </div>
    ${moreNav(x.id)}`;
  }

  const desc = "Доктор Фаустус — приложение: " + x.title + ". " + x.sub;
  const dataId = x.id === "o-romane" ? "o-romane" : x.id === "ob-avtore" ? "ob-avtore" : x.id;

  return `${head({
    title: x.title + " — Доктор Фаустус",
    desc,
    a,
    dataPage: "extra",
    dataId,
    bodyAttrs: ` data-extra="${x.id}"`,
  })}${header(a, current === "o-romane" ? "o-romane" : current === "ob-avtore" ? "ob-avtore" : current === "geroi" ? "geroi" : null)}
<div class="reader-wrap solo">
  <main id="content" class="reader">
${main}
  </main>
</div>
<button class="up" id="to-top" type="button" aria-label="Наверх">↑</button>
${footer(a)}
<script src="${a}js/book.js" defer></script>
</body>
</html>
`;
}

/* ---------------------------------------------------------------- запись */

function write(rel, content) {
  const target = path.join(PUBLIC, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, "utf8");
  return target;
}

const outputs = [];
const home = homePage("assets/");
outputs.push(write("soderzhanie.html", home));

const rootHome = home.split("assets/").join("/assets/");
fs.writeFileSync(path.join(ROOT, "index.html"), rootHome, "utf8");
outputs.push(path.join(ROOT, "index.html"));

for (const p of readingPages) {
  outputs.push(write(p.href, chapterPage(p, "assets/")));
}

outputs.push(write("geroi.html", extrasPage(extras.geroi, "assets/", "geroi")));
outputs.push(write("o-romane.html", extrasPage(extras.oRomane, "assets/", "o-romane")));
outputs.push(write("ob-avtore.html", extrasPage(extras.obAvtore, "assets/", "ob-avtore")));

/* поисковый индекс */
const searchIndex = [];
for (const p of readingPages) {
  searchIndex.push({
    u: p.href,
    t: p.kind === "afterword" ? "Послесловие" : `Глава ${p.roman}. ${p.title}`,
    k: p.kind === "afterword" ? "Нахшрифт · 1945" : `Часть ${p.partNumeral} · ${p.partTitle}`,
    x: plainText(p),
  });
}
searchIndex.push({
  u: "geroi.html",
  t: "Герои и места",
  k: "Приложение · справочник",
  x: extras.geroi.lead + " " + extras.geroi.sections.map((s) => s.items.map((it) => [it.name, it.role, it.text].join(" ")).join(" ")).join(" "),
});
searchIndex.push({
  u: "o-romane.html",
  t: "О романе",
  k: "Приложение · замысел и структура",
  x: plainTextBlocks(extras.oRomane.blocks),
});
searchIndex.push({
  u: "ob-avtore.html",
  t: "Об авторе",
  k: "Приложение · биография Томаса Манна",
  x: plainTextBlocks(extras.obAvtore.blocks),
});
outputs.push(write("assets/js/search-index.js", "window.__DF_SEARCH__=" + JSON.stringify(searchIndex) + ";\n"));

console.log("Страниц чтения:", stats.pages, "· глав:", stats.chapters, "· минут:", stats.minutes, "· слов:", stats.words);
console.log("Файлов записано:", outputs.length);
for (const o of outputs) console.log("  " + path.relative(ROOT, o));
console.log("Поисковых записей:", searchIndex.length, "· размер индекса:", (fs.statSync(path.join(PUBLIC, "assets/js/search-index.js")).size / 1024).toFixed(0) + " КБ");
