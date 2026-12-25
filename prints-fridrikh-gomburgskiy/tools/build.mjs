// Генератор статического издания: пишет готовые HTML-страницы в public/.
// Запуск: node tools/build.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { reading, aux, site } from "../site/content.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const outDir = path.join(root, "public");

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attr = (s = "") => esc(s).replace(/'/g, "&#39;");

function inline(s = "") {
  return esc(s)
    .replace(/\[\[(\d+)\]\]/g, (m, n) => `<sup class="fn"><a href="#fn-${n}" id="fnref-${n}">${n}</a></sup>`)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function wordCount(blocks) {
  let n = 0;
  const add = (s) => {
    n += String(s ?? "").replace(/\[\[\d+\]\]/g, "").split(/\s+/).filter(Boolean).length;
  };
  for (const b of blocks) {
    if (!b) continue;
    if (b.k === "q") add(b.x);
    else if (b.k === "kv") b.items.forEach(([k, v]) => { add(k); add(v); });
    else if (b.k === "people") b.items.forEach((it) => { add(it.n); add(it.r); add(it.x); });
    else if (b.k === "howto") site.howTo.forEach(add);
    else if (b.x) add(b.x);
  }
  return n;
}

const minutesFor = (blocks) => Math.max(3, Math.round(wordCount(blocks) / 150));

/* ------------------------------------------------------------------ шаблоны */

let ASSETS = null;
function inlineAssetsBundle() {
  if (ASSETS) return ASSETS;
  const read = (f) => { try { return fs.readFileSync(path.join(outDir, f), "utf8"); } catch (e) { return ""; } };
  const fonts = read("assets/fonts.css").replace(/url\('fonts\//g, "url('assets/fonts/");
  const css = read("assets/style.css");
  const js = read("assets/app.js");
  ASSETS = { css: `${fonts}\n${css}`, js };
  return ASSETS;
}

const bootScript = `<script>try{var d=document.documentElement;var t=localStorage.getItem("kh.theme");if(t)d.dataset.theme=t;var f=Number(localStorage.getItem("kh.font")||0);d.style.fontSize=(100+f*9)+"%";}catch(e){}</script>`;

function head({ title, desc, inlineAssets = false }) {
  const links = inlineAssets
    ? `<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<style>\n${inlineAssetsBundle().css}\n</style>`
    : `<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts.css" as="style">
<link rel="stylesheet" href="assets/fonts.css">
<link rel="stylesheet" href="assets/style.css">`;
  return `<!DOCTYPE html>
<html lang="ru" data-theme="night">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${attr(desc)}">
<meta name="author" content="${attr(site.author)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${attr(title)}">
<meta property="og:description" content="${attr(desc)}">
<meta property="og:locale" content="ru_RU">
<meta name="theme-color" content="#0f1218">
${links}
${bootScript}
</head>`;
}

function topbar({ home = false, bookmark = false } = {}) {
  return `<a class="skip" href="#content">Перейти к содержанию</a>
<header class="topbar">
  <div class="topbar__in container">
    <a class="brand" href="index.html">
      <span class="brand__mark" aria-hidden="true">ГК</span>
      <span class="brand__txt"><span class="brand__title">${esc(site.title)}</span><span class="brand__author">${esc(site.author)}</span></span>
    </a>
    <div class="tools">
      ${home ? "" : `<button class="tool tool--nav" type="button" data-nav-toggle aria-controls="sidenav" aria-expanded="false"><span class="tool__ico" aria-hidden="true">☰</span><span class="tool__lbl">Оглавление</span></button>`}
      <div class="seg" role="group" aria-label="Тема оформления">
        <button type="button" class="seg__b" data-theme-btn="night" title="Ночная тема" aria-label="Ночная тема"><span class="dot dot--night" aria-hidden="true"></span></button>
        <button type="button" class="seg__b" data-theme-btn="sepia" title="Сепия" aria-label="Тема сепия"><span class="dot dot--sepia" aria-hidden="true"></span></button>
        <button type="button" class="seg__b" data-theme-btn="paper" title="Бумага" aria-label="Светлая тема"><span class="dot dot--paper" aria-hidden="true"></span></button>
      </div>
      <div class="seg" role="group" aria-label="Размер шрифта">
        <button type="button" class="seg__b" data-font-btn="dec" title="Уменьшить шрифт" aria-label="Уменьшить шрифт">A−</button>
        <button type="button" class="seg__b" data-font-btn="inc" title="Увеличить шрифт" aria-label="Увеличить шрифт">A+</button>
      </div>
      ${bookmark ? `<button class="tool tool--bm" type="button" data-bookmark-btn aria-pressed="false" title="Запомнить это место"><span class="tool__ico" aria-hidden="true">◆</span><span class="tool__lbl">Закладка</span></button>` : ""}
    </div>
  </div>
</header>`;
}

function readingGroups() {
  const groups = [];
  for (const p of reading) {
    let g = groups.find((x) => x.title === p.part);
    if (!g) { g = { title: p.part, items: [] }; groups.push(g); }
    g.items.push(p);
  }
  return groups;
}

function sidenav(currentSlug) {
  const pad = (n) => String(n).padStart(2, "0");
  const item = (p, auxItem = false) => `<li class="toc__i" data-slug="${attr(p.slug)}"${auxItem ? "" : ' data-reading="1"'}><a class="toc__a" href="${attr(p.slug)}.html"${p.slug === currentSlug ? ' aria-current="page"' : ""}><span class="toc__n"${auxItem ? ' aria-hidden="true"' : ""}>${auxItem ? "◆" : pad(p.num)}</span><span class="toc__t">${esc(p.nav)}</span></a></li>`;
  return `<aside class="sidenav" id="sidenav" aria-label="Оглавление издания">
  <div class="sidenav__top"><span class="sidenav__label">Оглавление</span><button class="sidenav__close" type="button" data-nav-close aria-label="Закрыть оглавление">×</button></div>
  ${readingGroups().map((g) => `<p class="toc-group">${esc(g.title)}</p><ol class="toc">${g.items.map((p) => item(p)).join("")}</ol>`).join("\n  ")}
  <p class="toc-group">Сопровождение</p>
  <ol class="toc">${aux.map((p) => item(p, true)).join("")}</ol>
  <div class="sidenav__foot">
    <p class="readcount">Прочитано <b data-readcount>0</b> из ${reading.length}</p>
    <p class="sidenav__hint">Нажмите на «Закладку» вверху, чтобы запомнить место чтения.</p>
  </div>
</aside>
<div class="scrim" data-scrim aria-hidden="true"></div>`;
}

function renderBlock(b) {
  switch (b.k) {
    case "p":
      return `<p>${inline(b.x)}</p>`;
    case "h":
      return `<h2 class="prose__h">${inline(b.x)}</h2>`;
    case "scene":
      return `<p class="scene"><span>${inline(b.x)}</span></p>`;
    case "q": {
      const lines = b.x.split("\n").map((l) => `<span class="q__l">${inline(l)}</span>`).join("");
      const by = b.by ? `<cite class="q__by">${inline(b.by)}</cite>` : "";
      return `<blockquote class="q">${lines}${by}</blockquote>`;
    }
    case "note":
      return `<aside class="note">${b.t ? `<p class="note__t">${inline(b.t)}</p>` : ""}<p>${inline(b.x)}</p></aside>`;
    case "fig":
      return `<figure class="fig${b.portrait ? " fig--portrait" : ""}"><img src="${attr(b.src)}" alt="${attr(b.alt || "")}"${b.portrait ? "" : ' loading="lazy"'} decoding="async"><figcaption>${inline(b.cap || "")}</figcaption></figure>`;
    case "kv":
      return `<dl class="facts">${b.items.map(([k, v]) => `<div class="facts__row"><dt>${inline(k)}</dt><dd>${inline(v)}</dd></div>`).join("")}</dl>`;
    case "people":
      return `<section class="people"><h3 class="people__t">${inline(b.title)}</h3><dl class="people__list">${b.items.map((it) => `<div class="person"><dt class="person__name">${inline(it.n)}${it.r ? `<span class="person__role">${inline(it.r)}</span>` : ""}</dt><dd class="person__text">${inline(it.x)}</dd></div>`).join("")}</dl></section>`;
    case "howto":
      return site.howTo.map((x) => `<p>${inline(x)}</p>`).join("");
    case "hr":
      return '<hr class="rule">';
    default:
      return "";
  }
}

function renderNotes(notes = []) {
  if (!notes.length) return "";
  return `<section class="notes" aria-label="Примечания">
  <h2 class="notes__t">Примечания</h2>
  <ol class="notes__list">${notes.map((n, i) => `<li id="fn-${i + 1}">${inline(n)} <a class="notes__back" href="#fnref-${i + 1}" aria-label="Вернуться к тексту">↩</a></li>`).join("")}</ol>
</section>`;
}

function pager(prev, next) {
  const cell = (p, dir) => {
    if (!p) return `<span class="pager__a pager__a--${dir} pager__a--empty" aria-hidden="true"></span>`;
    const k = dir === "prev" ? "← Предыдущая страница" : "Следующая страница →";
    return `<a class="pager__a pager__a--${dir}" href="${attr(p.slug)}.html"><span class="pager__k">${k}</span><span class="pager__t">${esc(p.nav)}</span></a>`;
  };
  return `<nav class="pager" aria-label="Переход по страницам">${cell(prev, "prev")}${cell(next, "next")}</nav>`;
}

const footer = `<footer class="footer">
  <div class="footer__in container">
    <p class="footer__lead">«${esc(site.title)}» — ${esc(site.author)}, 1809/1810. Драма в пяти действиях.</p>
    <p>Немецкий оригинал находится в общественном достоянии. Это издание — путеводитель для чтения: пересказ сцен и цитаты в переводе, выполненном для него; иллюстрации созданы для него же. Настройки чтения, прогресс и закладка хранятся только в вашем браузере.</p>
    <p class="footer__links"><a href="index.html">Оглавление</a><span aria-hidden="true">·</span><a href="o-knige.html">О пьесе и этом издании</a><span aria-hidden="true">·</span><a href="personazhi.html">Герои и места</a></p>
  </div>
</footer>`;

function pageShell({ title, desc, bodyClass, bodyAttrs = "", content, bookmark = false, home = false, inlineAssets = false }) {
  const script = inlineAssets ? `<script>\n${inlineAssetsBundle().js}\n</script>` : `<script src="assets/app.js" defer></script>`;
  return `${head({ title, desc, inlineAssets })}
<body class="${bodyClass}"${bodyAttrs}>
<div class="progress" aria-hidden="true"><span data-progress-bar></span></div>
${topbar({ home, bookmark })}
${content}
${footer}
${script}
</body>
</html>
`;
}

/* ------------------------------------------------------------- страницы */

function buildReadingPage(p, idx) {
  const prev = reading[idx - 1] || null;
  const next = reading[idx + 1] || null;
  const minutes = minutesFor(p.body);
  const body = p.body.map(renderBlock).join("\n");
  const nextForNav = next || aux[0];
  const content = `<div class="shell container">
${sidenav(p.slug)}
<main class="main" id="content">
  <article class="reading">
    <header class="reading__head">
      <p class="kicker"><span>${esc(p.part)}</span><span class="kicker__sep" aria-hidden="true"></span><span>${esc(p.chapter)}</span></p>
      <h1 class="reading__title">${inline(p.title)}</h1>
      <p class="lead">${inline(p.lead)}</p>
      <p class="reading__meta"><span>Страница ${p.num} из ${reading.length}</span><span aria-hidden="true">·</span><span>${minutes} мин чтения</span></p>
    </header>
    <div class="prose">
${body}
    </div>
    ${renderNotes(p.notes)}
    ${pager(prev, nextForNav)}
    <p class="backhome"><a href="index.html">← Оглавление издания</a></p>
  </article>
</main>
</div>`;
  return pageShell({
    title: `${p.title} — ${site.author}. ${site.title}`,
    desc: p.blurb,
    bodyClass: "type-reading",
    bodyAttrs: ` data-slug="${attr(p.slug)}" data-prev="${attr(prev ? prev.slug + ".html" : "index.html")}" data-next="${attr(nextForNav.slug + ".html")}"`,
    content,
    bookmark: true,
  });
}

function buildAuxPage(p, idx) {
  const prev = idx === 0 ? reading[reading.length - 1] : aux[idx - 1];
  const next = aux[idx + 1] || null;
  const body = p.body.map(renderBlock).join("\n");
  const minutes = minutesFor(p.body);
  const nextCell = next || { slug: "index", nav: "Оглавление издания" };
  const content = `<div class="shell container">
${sidenav(p.slug)}
<main class="main" id="content">
  <article class="reading">
    <header class="reading__head">
      <p class="kicker"><span>${esc(p.part)}</span><span class="kicker__sep" aria-hidden="true"></span><span>${esc(p.chapter)}</span></p>
      <h1 class="reading__title">${inline(p.title)}</h1>
      <p class="lead">${inline(p.lead)}</p>
      <p class="reading__meta"><span>Справочная страница</span><span aria-hidden="true">·</span><span>${minutes} мин чтения</span></p>
    </header>
    <div class="prose prose--ref">
${body}
    </div>
    ${renderNotes(p.notes)}
    ${pager(prev, nextCell)}
    <p class="backhome"><a href="index.html">← Оглавление издания</a></p>
  </article>
</main>
</div>`;
  return pageShell({
    title: `${p.title} — ${site.author}. ${site.title}`,
    desc: p.blurb,
    bodyClass: "type-reading type-ref",
    bodyAttrs: ` data-slug="${attr(p.slug)}" data-prev="${attr(prev.slug + ".html")}" data-next="${attr(nextCell.slug + ".html")}"`,
    content,
    bookmark: false,
  });
}

function buildHome({ inlineAssets = false } = {}) {
  const pad = (n) => String(n).padStart(2, "0");
  const card = (p, auxItem = false) => `<li class="tcard" data-slug="${attr(p.slug)}"${auxItem ? "" : ' data-reading="1"'}><a class="tcard__a" href="${attr(p.slug)}.html"><span class="tcard__n" aria-hidden="true">${auxItem ? "◆" : pad(p.num)}</span><span class="tcard__body"><span class="tcard__t">${esc(p.title)}</span><span class="tcard__d">${esc(p.blurb)}</span><span class="tcard__m">${auxItem ? esc(p.chapter) : `${esc(p.part)} · ${esc(p.chapter)} · ${minutesFor(p.body)} мин`}</span></span><span class="tcard__arrow" aria-hidden="true">→</span></a></li>`;

  const toc = `<section class="toc-home container" id="soderzhanie">
  <header class="sec-head">
    <p class="kicker">Одиннадцать страниц</p>
    <h2 class="sec-title">Содержание</h2>
    <p class="sec-sub">Каждая страница — законченный эпизод с ключевыми цитатами. Можно читать подряд, а можно выбрать нужную сцену.</p>
  </header>
  ${readingGroups().map((g) => `<div class="tgroup"><h3 class="tgroup__t">${esc(g.title)}</h3><ol class="tcards">${g.items.map((p) => card(p)).join("")}</ol></div>`).join("\n  ")}
  <div class="tgroup"><h3 class="tgroup__t">Сопровождение</h3><ol class="tcards">${aux.map((p) => card(p, true)).join("")}</ol></div>
</section>`;

  const hero = `<section class="hero">
  <div class="hero__media"><img src="images/hero-garden.jpg" alt="Ночной сад: спящий офицер с лавровым венцом под дубом, в глубине — замок с лестницей и придворные с факелами" fetchpriority="high" decoding="async"></div>
  <div class="hero__in container">
    <div class="hero__text">
      <p class="kicker kicker--light">${esc(site.kicker)}</p>
      <h1 class="hero__title">${site.heroLines.map((l) => `<span>${esc(l)}</span>`).join("")}</h1>
      <p class="hero__sub">${inline(site.subtitle)}</p>
      <ul class="hero__meta">${site.heroMeta.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
      <div class="hero__actions">
        <a class="btn btn--primary" href="noch-v-sadu.html">Начать чтение <span aria-hidden="true">→</span></a>
        <a class="btn btn--ghost" data-continue href="noch-v-sadu.html" hidden>Продолжить чтение</a>
      </div>
    </div>
  </div>
</section>`;

  const intro = `<section class="home-intro container">
  <div class="home-intro__epi">
    <blockquote class="q q--epi">${site.epigraph.lines.map((l) => `<span class="q__l">${esc(l)}</span>`).join("")}<cite class="q__by">${esc(site.epigraph.by)}</cite></blockquote>
  </div>
  <div class="home-intro__txt">
    ${site.home.map((p) => `<p>${inline(p)}</p>`).join("\n    ")}
    <p class="home-intro__link"><a href="o-knige.html">О пьесе, её истории и этом издании <span aria-hidden="true">→</span></a></p>
  </div>
</section>`;

  const more = `<section class="home-more container">
  <a class="mcard" href="o-knige.html"><span class="mcard__k">Справка</span><span class="mcard__t">О пьесе и этом издании</span><span class="mcard__d">Карточка пьесы, историческая основа, судьба текста и сцены, источники цитат.</span></a>
  <a class="mcard" href="personazhi.html"><span class="mcard__k">Словарь</span><span class="mcard__t">Герои и места</span><span class="mcard__d">Кто есть кто: дом курфюрста, войско, упоминаемые лица, Фербеллин и его география.</span></a>
  <div class="mcard mcard--note"><span class="mcard__k">Как читать</span><span class="mcard__t">Тема, шрифт, закладка</span><span class="mcard__d">Три темы оформления и размер шрифта переключаются вверху. Прогресс и закладка сохраняются в браузере; страницы работают без сети.</span></div>
</section>`;

  const content = `<main id="content">
${hero}
${intro}
${toc}
${more}
</main>`;
  return pageShell({
    title: `${site.title} — ${site.author} · одиннадцать страниц чтения`,
    desc: site.metaDescription,
    bodyClass: "type-home",
    content,
    home: true,
    inlineAssets,
  });
}

/* ------------------------------------------------------------------ запись */

fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) {
  if (f.endsWith(".html")) fs.unlinkSync(path.join(outDir, f));
}

const written = [];
const write = (name, html) => {
  fs.writeFileSync(path.join(outDir, name), html, "utf8");
  written.push([name, Buffer.byteLength(html)]);
};

write("index.html", buildHome());
reading.forEach((p, i) => write(`${p.slug}.html`, buildReadingPage(p, i)));
aux.forEach((p, i) => write(`${p.slug}.html`, buildAuxPage(p, i)));

// Корневая точка входа сборщика: самодостаточная главная страница
// (стили, шрифты и скрипт встроены, чтобы страница не зависела от внешних файлов).
const entryHtml = buildHome({ inlineAssets: true });
fs.writeFileSync(path.join(root, "index.html"), entryHtml, "utf8");
console.log(`  index.html (корень, вход сборки) ${(Buffer.byteLength(entryHtml) / 1024).toFixed(1)} КБ`);

console.log(`Собрано страниц: ${written.length}`);
for (const [n, bytes] of written) console.log(`  ${n.padEnd(28)} ${(bytes / 1024).toFixed(1)} КБ`);
