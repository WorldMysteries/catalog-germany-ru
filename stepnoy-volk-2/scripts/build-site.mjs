// Собирает многостраничное HTML-издание:
//   index.html          — самодостаточная главная страница со всей навигацией
//   public/<page>.html  — отдельная страница каждого раздела
import fs from "node:fs";
import path from "node:path";
import { pages, home } from "./content.mjs";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const readBuf = (p) => fs.readFileSync(path.join(root, p));

const css = read("public/site.css");
const js = read("public/site.js");
const coverURI = "data:image/jpeg;base64," + readBuf("public/img/cover.jpg").toString("base64");
const theaterURI = "data:image/jpeg;base64," + readBuf("public/img/theater.jpg").toString("base64");

const fonts =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Lora:ital,wght@0,400;0,500;1,400&display=swap';

/* ---------- группы для боковой навигации ---------- */

const groups = [];
for (const p of pages) {
  let g = groups.find((x) => x.name === p.group);
  if (!g) {
    g = { name: p.group, items: [] };
    groups.push(g);
  }
  g.items.push(p);
}

/* ---------- компоненты ---------- */

function topbar() {
  return `<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="index.html">
      <span class="brand-name">Степной волк</span>
      <span class="brand-sub">Герман Гессе · издание</span>
    </a>
    <div class="tools">
      <button class="tool theme-tool" id="themeBtn" data-theme-cycle type="button">Тема · бумага</button>
      <div class="tool-group">
        <button class="tool" id="sizeDown" data-size="-1" type="button" aria-label="Уменьшить шрифт">A−</button>
        <button class="tool" id="sizeUp" data-size="1" type="button" aria-label="Увеличить шрифт">A+</button>
      </div>
      <button class="tool" id="bookmarkBtn" type="button" aria-pressed="false">Закладка</button>
      <button class="tool menu-btn" id="menuBtn" type="button" aria-label="Открыть оглавление">Оглавление</button>
    </div>
  </div>
  <div class="progress"><span></span></div>
</header>`;
}

function sidebar() {
  const items = groups
    .map(
      (g) => `<div class="nav-group">
      <p class="nav-group-title">${g.name}</p>
      <ul class="nav-list">
        ${g.items
          .map(
            (p) =>
              `<li><a href="${p.file}" data-slug="${p.slug}"><span class="num">${p.num}</span><span>${p.title}</span></a></li>`
          )
          .join("")}
      </ul>
    </div>`
    )
    .join("");

  return `<aside class="sidebar" id="sidebar">
  <div class="sidebar-head">
    <a class="sh-title" href="index.html">Степной волк</a>
    <span class="sh-sub">Герман Гессе · издание</span>
  </div>
  <div class="sidebar-tools">
    <button class="tool" data-theme-cycle type="button">Тема · бумага</button>
    <button class="tool" data-size="-1" type="button" aria-label="Уменьшить шрифт">A−</button>
    <button class="tool" data-size="1" type="button" aria-label="Увеличить шрифт">A+</button>
  </div>
  ${items}
  <div class="sidebar-foot">${pages.length + 1} страниц · пересказ и разбор</div>
</aside>`;
}

function rail() {
  return `<aside class="rail">
  <p class="rail-title">В этом разделе</p>
  <div class="rail-toc"></div>
  <div class="rail-foot">
    <span class="rail-pct">Прочитано 0%</span>
    <a href="index.html">Оглавление</a>
    <a href="geroi.html">Герои</a>
    <a href="slovar.html">Словарь</a>
  </div>
</aside>`;
}

function footer() {
  return `<footer class="site-foot">
  <div class="wrap">
    <div><b>Степной волк</b>Герман Гессе · многостраничное издание<br>Пересказ и разбор, не текст романа</div>
    <div><a href="index.html">Оглавление</a> · <a href="kolofon.html">О издании</a><br>Тема, шрифт и закладки сохраняются в браузере</div>
  </div>
</footer>`;
}

function stripDuplicateLead(body, lead) {
  const m = body.match(/^\s*<p>([\s\S]*?)<\/p>/);
  if (!m) return body;
  const norm = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const a = norm(m[1]);
  const b = norm(lead);
  const n = Math.min(a.length, b.length);
  let same = 0;
  for (let i = 0; i < n; i++) if (a[i] === b[i]) same++;
  const similarity = n ? same / Math.max(a.length, b.length) : 0;
  if (similarity > 0.8) return body.slice(m.index + m[0].length);
  return body;
}

function bodyFor(page, inlineImages) {
  let b = stripDuplicateLead(page.body, page.lead);
  if (inlineImages) b = b.replace('src="img/theater.jpg"', `src="${theaterURI}"`);
  return b;
}

function article(page, inlineImages) {
  const idx = pages.findIndex((p) => p.slug === page.slug);
  const prev = idx > 0 ? pages[idx - 1] : null;
  const next = idx < pages.length - 1 ? pages[idx + 1] : null;

  const prevHref = prev ? prev.file : "index.html";
  const prevTitle = prev ? prev.title : "Оглавление";
  const nextHref = next ? next.file : "index.html";
  const nextTitle = next ? next.title : "Оглавление";

  return `<main class="article-wrap article">
  <p class="kicker">${page.kicker}</p>
  <h1 class="page-title">${page.title}</h1>
  <p class="subtitle">${page.subtitle}</p>
  <p class="lead">${page.lead}</p>
  <div class="prose">${bodyFor(page, inlineImages)}</div>
  <nav class="pager" aria-label="Навигация по изданию">
    <a class="prev" href="${prevHref}"><span class="dir">Назад</span>${prevTitle}</a>
    <a class="next" href="${nextHref}"><span class="dir">Далее</span>${nextTitle}</a>
  </nav>
</main>`;
}

function homeMarkup() {
  const toc = pages
    .map(
      (p) =>
        `<li><a href="${p.file}"><span class="n">${p.num}</span><span><span class="t">${p.title}</span><span class="d">${p.desc}</span></span></a></li>`
    )
    .join("");

  const features = home.features
    .map(
      (f) =>
        `<div class="feature"><span class="fn">${f.n}</span><h3>${f.title}</h3><p>${f.text}</p></div>`
    )
    .join("");

  return `<main class="home">
  <div class="home-inner">
    <section class="hero">
      <div>
        <p class="eyebrow">${home.eyebrow}</p>
        <h1>${home.title}</h1>
        <p class="de">${home.de}</p>
        <div class="hero-meta">${home.meta.map((m) => `<span>${m}</span>`).join("")}</div>
        <p class="hero-lead">${home.lead}</p>
        <div class="hero-actions">
          <a class="btn" href="${pages[1].file}">Начать чтение →</a>
          <a class="btn ghost" href="#toc" data-scroll="toc">Оглавление</a>
        </div>
      </div>
      <figure class="cover">
        <img src="${coverURI}" alt="Обложка издания: волк на крыше под полной луной" width="720" height="960">
        <figcaption>Обложка издания · иллюстрация</figcaption>
      </figure>
    </section>
    <div id="resumeSlot"></div>
    <div class="section-head" id="toc"><h2>Оглавление</h2><span>${pages.length + 1} страниц</span></div>
    <ul class="toc">${toc}</ul>
    <div class="pullquote"><p>«${home.quote}»</p><cite>${home.quoteCite}</cite></div>
    <div class="section-head"><h2>Как читать</h2><span>три опоры</span></div>
    <div class="features">${features}</div>
    <div class="home-note"><p><strong>Важно.</strong> ${home.note}</p></div>
    <section id="bookmarksSection">
      <div class="section-head"><h2>Закладки</h2><span>сохраняются в браузере</span></div>
      <div id="bookmarksSlot"></div>
    </section>
  </div>
</main>`;
}

/* ---------- сборка ---------- */

function appify(html) {
  return html.replace(/href="([a-z0-9-]+)\.html"/g, (_m, file) => {
    const slug = file === "index" ? "glavnaya" : file;
    return `href="${file}.html" data-nav="${slug}"`;
  });
}

function buildAppShell() {
  const store = pages
    .map((p) => `<div data-page="${p.slug}">\n${article(p, true)}\n${rail()}\n</div>`)
    .join("\n");

  const index = JSON.stringify(pages.map((p) => ({ slug: p.slug, file: p.file, title: p.title, num: p.num })));

  const html = `<!doctype html>
<html lang="ru" data-theme="paper">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Степной волк — Герман Гессе · многостраничное издание</title>
<meta name="description" content="${home.lead}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${fonts}" rel="stylesheet">
<style>${css}</style>
<script type="application/json" id="page-index">${index}</script>
</head>
<body data-app="true" data-slug="glavnaya">
<a class="skip" href="#app-content">К тексту</a>
${topbar()}
<div class="shell is-home">
${sidebar()}
<div class="content is-home" id="app-content">
${homeMarkup()}
</div>
</div>
<div class="scrim" id="scrim"></div>
${footer()}
<div id="page-store" hidden>
${store}
</div>
<script>${js}</script>
</body>
</html>
`;
  return appify(html);
}

function buildPage(page) {
  return `<!doctype html>
<html lang="ru" data-theme="paper">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title} — Степной волк · Герман Гессе</title>
<meta name="description" content="${page.desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${fonts}" rel="stylesheet">
<link rel="stylesheet" href="site.css">
</head>
<body data-slug="${page.slug}">
<a class="skip" href="#app-content">К тексту</a>
${topbar()}
<div class="shell">
${sidebar()}
<div class="content" id="app-content">
${article(page, false)}
${rail()}
</div>
</div>
<div class="scrim" id="scrim"></div>
${footer()}
<script src="site.js"></script>
</body>
</html>
`;
}

/* ---------- запись ---------- */

fs.writeFileSync(path.join(root, "index.html"), buildAppShell());
for (const p of pages) {
  fs.writeFileSync(path.join(root, "public", p.file), buildPage(p));
}
console.log("Собрано страниц: index.html + " + pages.length + " разделов");
