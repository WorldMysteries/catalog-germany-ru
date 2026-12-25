// Генератор статического издания «Войцек».
// Запуск: node scripts/build.mjs
import fs from "node:fs";
import path from "node:path";
import { scenesA } from "./content/scenes-1.mjs";
import { scenesB } from "./content/scenes-2.mjs";
import { scenesC } from "./content/scenes-3.mjs";
import { home, peoplePage, aboutPage, afterwordPage } from "./content/pages.mjs";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");

/* ——— данные ————————————————————————————————————————————— */
const scenes = [...scenesA, ...scenesB, ...scenesC].sort((a, b) => a.n - b.n);
const mainScenes = scenes.filter((s) => !s.appendix);
const appendixScenes = scenes.filter((s) => s.appendix);
const sceneByN = new Map(scenes.map((s) => [s.n, s]));

if (scenes.length !== 26) throw new Error(`Ожидалось 26 сцен, получено ${scenes.length}`);
scenes.forEach((s, i) => {
  if (s.n !== i + 1) throw new Error(`Нарушена нумерация сцен: на месте ${i + 1} стоит ${s.n}`);
  if (!/^[a-z0-9-]+$/.test(s.slug)) throw new Error(`Недопустимый слаг: ${s.slug}`);
});
const slugs = new Set();
for (const s of scenes) {
  if (slugs.has(s.slug)) throw new Error(`Повторяющийся слаг: ${s.slug}`);
  slugs.add(s.slug);
  for (const n of s.see || []) {
    if (!sceneByN.has(n)) throw new Error(`Сцена ${s.n} ссылается на несуществующую сцену ${n}`);
    if (n === s.n) throw new Error(`Сцена ${s.n} ссылается на себя`);
  }
}
mainScenes.forEach((s) => { if (s.appendix) throw new Error("Сбой группировки"); });

const infoPages = [
  { key: "personazhi", page: peoplePage },
  { key: "o-piese", page: aboutPage },
  { key: "posleslovie", page: afterwordPage }
];
const infoByKey = new Map(infoPages.map((x) => [x.key, x.page]));

/* ——— утилиты ————————————————————————————————————————————— */
const pad = (n) => String(n).padStart(2, "0");
const esc = (value) => String(value)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");
const plain = (html) => String(html).replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
const countWords = (html) => {
  const text = plain(html);
  const matched = text.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu);
  return matched ? matched.length : 0;
};
const readMinutes = (words) => Math.max(2, Math.round(words / 170));
const collectStrings = (value, acc = []) => {
  if (typeof value === "string") acc.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, acc));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectStrings(v, acc));
  return acc.join(" ");
};
const clip = (text, max = 165) => {
  const t = plain(text);
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, "") + "…" : t;
};
const makeTitleHtml = (title) => {
  const idx = title.indexOf(". ");
  if (idx < 0) return esc(title);
  return `${esc(title.slice(0, idx + 1))} <em>${esc(title.slice(idx + 2))}</em>`;
};

/* ——— время чтения ——————————————————————————————————————— */
const sceneWords = new Map();
const sceneMinutes = new Map();
for (const s of scenes) {
  const words = countWords([
    s.quote.ru, s.quote.de, ...s.body, Array.isArray(s.note) ? s.note.join(" ") : s.note,
    (s.persons || []).join(" "), (s.motifs || []).join(" ")
  ].join(" "));
  sceneWords.set(s.n, words);
  sceneMinutes.set(s.n, readMinutes(words));
}
const pagesCount = scenes.length;
const sceneMinutesTotal = scenes.reduce((sum, s) => sum + sceneMinutes.get(s.n), 0);

const infoMinutes = new Map();
for (const { key, page } of infoPages) {
  infoMinutes.set(key, readMinutes(countWords(collectStrings(page))));
}

/* ——— общие части страницы ——————————————————————————————— */
const siteScript = (prefix) => `<script src="${prefix}assets/site.js" defer></script>`;
const skipLink = `<a class="skip-link" href="#content">К содержанию</a>`;
const progress = `<div class="progress" aria-hidden="true"><span id="bar"></span></div>`;

const menuIcon = `<svg viewBox="0 0 16 12" aria-hidden="true" focusable="false"><path d="M1 1h14M1 6h14M1 11h9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const closeIcon = `<svg viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="M2 2l10 10M12 2L2 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const bookmarkIcon = `<svg viewBox="0 0 12 16" aria-hidden="true" focusable="false"><path d="M1.5 1.5h9v13L6 11l-4.5 3.5z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>`;

const NAV = [
  { href: "index.html", key: "index", label: "Оглавление" },
  { href: "personazhi.html", key: "personazhi", label: "Герои" },
  { href: "o-piese.html", key: "o-piese", label: "О пьесе" },
  { href: "posleslovie.html", key: "posleslovie", label: "Послесловие" }
];

function topbar(activeKey) {
  const links = NAV.map((item) =>
    `<a class="link-nav" href="${item.href}"${activeKey === item.key ? ' aria-current="page"' : ""}>${item.label}</a>`
  ).join("\n      ");
  return `<header class="top">
  <div class="top-inner">
    <a class="brand" href="index.html" aria-label="Войцек — к оглавлению">
      <span class="brand-author">Георг Бюхнер</span>
      <span class="brand-title">Войцек</span>
    </a>
    <nav class="top-nav" aria-label="Разделы издания">
      ${links}
      <button type="button" class="menu-btn" data-drawer-open aria-haspopup="dialog" aria-controls="drawer" aria-expanded="false">
        ${menuIcon}
        <span class="menu-btn-label">Сцены</span>
      </button>
    </nav>
    <div class="tools">
      <div class="seg seg-theme" role="group" aria-label="Тема оформления">
        <button type="button" data-set-theme="paper" aria-pressed="true">Бумага</button>
        <button type="button" data-set-theme="sepia" aria-pressed="false">Сепия</button>
        <button type="button" data-set-theme="night" aria-pressed="false">Ночь</button>
      </div>
      <div class="seg seg-fs" role="group" aria-label="Размер шрифта">
        <button type="button" id="fs-down" aria-label="Уменьшить размер шрифта">А−</button>
        <button type="button" id="fs-up" aria-label="Увеличить размер шрифта">А+</button>
      </div>
      <button type="button" class="theme-cycle" data-theme-cycle aria-label="Сменить тему оформления"><span class="cycle-dot" aria-hidden="true"></span></button>
    </div>
  </div>
</header>`;
}

function drawer(activeSlug, activeKey) {
  const sceneLinks = (list) => list.map((s) => {
    const here = activeSlug === s.slug;
    return `<li><a href="${s.slug}.html"${here ? ' aria-current="page"' : ""}><span class="dnum">${pad(s.n)}</span><span>${esc(s.title)}</span></a></li>`;
  }).join("\n          ");
  const infoLinks = [
    { href: "index.html", key: "index", label: "Оглавление" },
    { href: "personazhi.html", key: "personazhi", label: "Лица и голоса" },
    { href: "o-piese.html", key: "o-piese", label: "О пьесе" },
    { href: "posleslovie.html", key: "posleslovie", label: "Послесловие" }
  ].map((item) => `<li><a href="${item.href}"${activeKey === item.key ? ' aria-current="page"' : ""}>${item.label}</a></li>`).join("\n          ");

  return `<div class="drawer-backdrop" data-drawer-close aria-hidden="true"></div>
<aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" aria-hidden="true" tabindex="-1">
  <div class="drawer-head">
    <h2 class="drawer-title" id="drawer-title">Все сцены</h2>
    <button type="button" class="drawer-close" data-drawer-close aria-label="Закрыть список сцен">${closeIcon}</button>
  </div>
  <div class="drawer-body">
    <p class="drawer-group-title">Сцены · ${pad(mainScenes[0].n)}–${pad(mainScenes[mainScenes.length - 1].n)}</p>
    <ol class="drawer-list">
          ${sceneLinks(mainScenes)}
    </ol>
    <p class="drawer-group-title">Приложения · ${pad(appendixScenes[0].n)}–${pad(appendixScenes[appendixScenes.length - 1].n)}</p>
    <ol class="drawer-list">
          ${sceneLinks(appendixScenes)}
    </ol>
    <p class="drawer-group-title">Вокруг пьесы</p>
    <ul class="drawer-list toc-links">
          ${infoLinks}
    </ul>
    <p class="drawer-note">Издание-путеводитель: пересказ сцен, ключевые реплики в переводе редакции и разбор. Темы, размер шрифта, закладки и прогресс сохраняются в браузере.</p>
  </div>
</aside>`;
}

function footer() {
  return `<footer class="foot">
  <div class="foot-inner">
    <a class="foot-brand" href="index.html">Войцек</a>
    <p>«Войцек» — Георг Бюхнер, 1836–1837. Издание-путеводитель: двадцать шесть страниц чтения — от бритья капитана до последнего «хоп!», — словарь лиц и голосов, очерк о пьесе и послесловие о судьбе текста.</p>
    <p>Текст пьесы не сохранился в авторской редакции. Страницы издания содержат редакционный пересказ сцен и краткие переводы ключевых реплик, а не полный перевод пьесы. Немецкий оригинал и рукописи находятся в общественном достоянии. Темы оформления, размер шрифта, закладки и прогресс чтения сохраняются в вашем браузере и работают автономно.</p>
    <nav class="foot-links" aria-label="Навигация по изданию">
      <a href="index.html">Оглавление</a>
      <a href="${scenes[0].slug}.html">Начать чтение</a>
      <a href="personazhi.html">Лица и голоса</a>
      <a href="o-piese.html">О пьесе</a>
      <a href="posleslovie.html">Послесловие</a>
    </nav>
  </div>
</footer>`;
}

function head({ title, desc, prefix = "" }) {
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="color-scheme" content="light dark">
<script>(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('woyzeck:theme');if(t!=='paper'&&t!=='sepia'&&t!=='night'){t='paper';}document.documentElement.setAttribute('data-theme',t);var f=localStorage.getItem('woyzeck:fs');if(f==='0'||f==='1'||f==='2'||f==='3'){document.documentElement.setAttribute('data-fs',f);}}catch(e){}})();</script>
<link rel="icon" type="image/svg+xml" href="${prefix}assets/favicon.svg">
<link rel="preload" href="${prefix}assets/fonts/lora-400-normal-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${prefix}assets/fonts/cormorant-garamond-500-normal-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${prefix}assets/fonts.css">
<link rel="stylesheet" href="${prefix}assets/site.css">`;
}

function shell({ prefix = "", title, desc, bodyClass, bodyAttrs = "", activeKey = null, activeSlug = null, content }) {
  return `<!doctype html>
<html lang="ru" data-theme="paper">
<head>
${head({ title, desc, prefix })}
</head>
<body class="${bodyClass}"${bodyAttrs}>
${skipLink}
${progress}
${topbar(activeKey)}
${content}
${footer()}
${drawer(activeSlug, activeKey)}
${siteScript(prefix)}
</body>
</html>
`;
}

/* ——— страница сцены ————————————————————————————————————— */
function pagerHtml(prev, next) {
  if (!prev && !next) return "";
  const prevHtml = prev
    ? `<a class="prev" href="${prev.href}" rel="prev"><small>${esc(prev.small)}</small><span class="pg-title">${esc(prev.title)}</span></a>`
    : "<span></span>";
  const nextHtml = next
    ? `<a class="next" href="${next.href}" rel="next"><small>${esc(next.small)}</small><span class="pg-title">${esc(next.title)}</span></a>`
    : "<span></span>";
  return `<nav class="pager" aria-label="Следующая и предыдущая страницы">${prevHtml}${nextHtml}</nav>`;
}

function quoteHtml(quote) {
  const lines = (text) => String(text).trim().split("\n").map((l) => l.trim()).filter(Boolean).map((l) => `<span class="q-line">${esc(l)}</span>`).join("");
  return `<figure class="quote">
  <blockquote class="quote-ru">${lines(quote.ru)}</blockquote>
  <p class="quote-de" lang="de" xml:lang="de">${lines(quote.de)}</p>
  <figcaption>Ключевая реплика · перевод редакции</figcaption>
</figure>`;
}

function noteHtml(note) {
  if (!note) return "";
  const paragraphs = (Array.isArray(note) ? note : [note]).map((p) => `<p>${p}</p>`).join("");
  return `<aside class="note" aria-label="Комментарий к сцене">
  <h2 class="note-title">Что здесь важно</h2>
  ${paragraphs}
</aside>`;
}

function tagsHtml(scene) {
  const persons = (scene.persons || []).length
    ? `<div><h2 class="tag-title">Лица</h2><div class="chips">${scene.persons.map((p) => `<span>${esc(p)}</span>`).join("")}</div></div>`
    : "";
  const motifs = (scene.motifs || []).length
    ? `<div><h2 class="tag-title">Мотивы</h2><div class="chips">${scene.motifs.map((p) => `<span class="chip-motif">${esc(p)}</span>`).join("")}</div></div>`
    : "";
  if (!persons && !motifs) return "";
  return `<div class="tag-block">
  ${persons}
  ${motifs}
</div>`;
}

function echoesHtml(scene) {
  const links = (scene.see || [])
    .map((n) => sceneByN.get(n))
    .filter((s) => s && s.n !== scene.n)
    .map((s) => `<a href="${s.slug}.html">Сцена ${pad(s.n)}. ${esc(s.title)}</a>`)
    .join("");
  if (!links) return "";
  return `<div class="echoes" aria-label="Переклички с другими сценами"><span class="echoes-label">Переклички</span>${links}</div>`;
}

function sidebarToc(currentSlug) {
  const link = (s) => `<li><a href="${s.slug}.html"${currentSlug === s.slug ? ' aria-current="page"' : ""}><span class="toc-num">${pad(s.n)}</span><span>${esc(s.title)}</span></a></li>`;
  return `<aside class="toc" aria-label="Содержание издания">
  <p class="toc-vol">Войцек<small>Георг Бюхнер · 1836–1837</small></p>
  <p class="toc-sub">Сцены · ${pad(mainScenes[0].n)}–${pad(mainScenes[mainScenes.length - 1].n)}</p>
  <ol class="toc-list">
    ${mainScenes.map(link).join("\n    ")}
  </ol>
  <p class="toc-sub">Приложения · ${pad(appendixScenes[0].n)}–${pad(appendixScenes[appendixScenes.length - 1].n)}</p>
  <ol class="toc-list">
    ${appendixScenes.map(link).join("\n    ")}
  </ol>
  <p class="toc-sub">Вокруг пьесы</p>
  <ul class="toc-list toc-links">
    <li><a href="index.html">Оглавление</a></li>
    <li><a href="personazhi.html">Лица и голоса</a></li>
    <li><a href="o-piese.html">О пьесе</a></li>
    <li><a href="posleslovie.html">Послесловие</a></li>
  </ul>
</aside>`;
}

function sceneLink(scene, direction) {
  return {
    href: `${scene.slug}.html`,
    small: direction === "prev" ? `← Сцена ${pad(scene.n)}` : `Сцена ${pad(scene.n)} →`,
    title: scene.title
  };
}

function scenePage(scene) {
  const i = scenes.indexOf(scene);
  const minutes = sceneMinutes.get(scene.n);
  const groupLabel = scene.appendix ? "Приложения" : "Сцены";
  const groupAnchor = scene.appendix ? "appendix" : "scenes";
  const prev = i > 0
    ? sceneLink(scenes[i - 1], "prev")
    : { href: "index.html", small: "← Назад", title: "К оглавлению" };
  const next = i < scenes.length - 1
    ? sceneLink(scenes[i + 1], "next")
    : { href: "posleslovie.html", small: "Послесловие →", title: "Судьба текста" };

  const paragraphs = scene.body.map((p, idx) => `<p${idx === 0 ? ' class="lead"' : ""}>${p}</p>`).join("\n    ");

  const content = `<main class="reader-shell" id="content">
  ${sidebarToc(scene.slug)}
  <article class="ch">
    <nav class="where" aria-label="Хлебные крошки">
      <a href="index.html">Войцек</a> <span class="sep">·</span>
      <a href="index.html#${groupAnchor}">${groupLabel}</a> <span class="sep">·</span>
      <span class="here">сцена ${pad(scene.n)}</span>
    </nav>
    <h1 class="scene-title">${makeTitleHtml(scene.title)}</h1>
    <div class="scene-meta">
      <span>Сцена ${pad(scene.n)} из ${pagesCount}</span>
      <span class="meta-dot" aria-hidden="true"></span>
      <span>${esc(scene.place)}</span>
      <span class="meta-dot" aria-hidden="true"></span>
      <span>${esc(scene.time)}</span>
      <span class="meta-dot" aria-hidden="true"></span>
      <span>${minutes} мин</span>
      ${scene.appendix ? '<span class="tag-extra">Приложение</span>' : ""}
    </div>
    <div class="scene-actions">
      <button type="button" id="bm" class="btn" aria-pressed="false">${bookmarkIcon}<span class="bm-label">В закладку</span></button>
    </div>
    ${quoteHtml(scene.quote)}
    <div class="text">
    ${paragraphs}
    </div>
    ${noteHtml(scene.note)}
    ${tagsHtml(scene)}
    ${echoesHtml(scene)}
    ${pagerHtml(prev, next)}
  </article>
</main>`;

  const desc = clip(`${scene.title}. Сцена ${scene.n} из ${pagesCount}. ${scene.short}`, 170);
  return shell({
    prefix: "",
    title: `Сцена ${pad(scene.n)}. ${scene.title} — Войцек — Георг Бюхнер`,
    desc,
    bodyClass: "page-scene",
    bodyAttrs: ` data-slug="${esc(scene.slug)}" data-title="${esc(`Сцена ${pad(scene.n)}. ${scene.title}`)}"`,
    activeKey: null,
    activeSlug: scene.slug,
    content
  });
}

/* ——— служебные страницы ————————————————————————————————— */
function renderGroups(groups) {
  return groups.map((g) => {
    const cls = g.id === "voices" ? "glossary voices" : "glossary";
    const entries = g.entries.map((e) => `<article class="person" id="${esc(e.id)}">
  <div class="p-head">
    <h3>${esc(e.name)}</h3>
    <p class="p-role">${esc(e.role)}</p>
  </div>
  <div class="p-body">
    ${(e.body || []).map((p) => `<p>${p}</p>`).join("\n    ")}
    ${e.quote ? `<p class="p-quote">${e.quote}</p>` : ""}
  </div>
</article>`).join("\n");
    return `<section class="glossary-section" id="${esc(g.id)}" aria-labelledby="${esc(g.id)}-title">
  <p class="kicker">${esc(g.kicker)}</p>
  <h2 class="display-h2" id="${esc(g.id)}-title">${esc(g.title)}</h2>
  ${g.note ? `<p class="group-note">${g.note}</p>` : ""}
  <div class="${cls}">
${entries}
  </div>
</section>`;
  }).join("\n");
}

function infoPager(key) {
  const map = {
    personazhi: {
      prev: { href: "index.html", small: "← Назад", title: "К оглавлению" },
      next: { href: "o-piese.html", small: "Далее →", title: "О пьесе. Сюжет, устройство и мотивы" }
    },
    "o-piese": {
      prev: { href: "personazhi.html", small: "← Назад", title: "Лица и голоса" },
      next: { href: "posleslovie.html", small: "Далее →", title: "Послесловие. Судьба текста" }
    },
    posleslovie: {
      prev: { href: `${scenes[scenes.length - 1].slug}.html`, small: `← Сцена ${pad(scenes[scenes.length - 1].n)}`, title: scenes[scenes.length - 1].title },
      next: { href: "index.html", small: "К началу →", title: "Оглавление" }
    }
  };
  return map[key];
}

function infoPage(page, key) {
  const sections = (page.sections || []).map((s) => `<h2 id="${esc(s.id)}">${esc(s.title)}</h2>\n${s.html}`).join("\n");
  const paragraphs = (page.paragraphs || []).map((p) => `<p>${p}</p>`).join("\n");
  const groups = page.groups ? renderGroups(page.groups) : "";
  const pager = infoPager(key);
  const content = `<main class="info-shell" id="content">
  <article class="page">
    <nav class="where" aria-label="Хлебные крошки">
      <a href="index.html">Войцек</a> <span class="sep">·</span>
      <span class="here">${esc(page.kicker)}</span>
    </nav>
    <h1 class="page-title">${esc(page.title)}</h1>
    <p class="page-sub">${esc(page.sub)}</p>
    <div class="prose">
      <p class="lead">${page.lead}</p>
      ${paragraphs}
      ${sections}
    </div>
    ${groups}
    ${pagerHtml(pager.prev, pager.next)}
  </article>
</main>`;

  const desc = clip(`${page.title}. ${page.sub}. ${plain(page.lead)}`, 170);
  return shell({
    prefix: "",
    title: `${page.title} — Войцек — Георг Бюхнер`,
    desc,
    bodyClass: "page-info",
    bodyAttrs: ` data-page="${esc(key)}"`,
    activeKey: key,
    activeSlug: null,
    content
  });
}

/* ——— обложка ————————————————————————————————————————————— */
function tocGroupHtml({ group, id, title, range, note, list }) {
  const rows = list.map((s) => `<li><a class="toc-row" href="${s.slug}.html">
  <span class="row-num">${pad(s.n)}</span>
  <span class="row-body">
    ${s.appendix ? '<span class="row-tag">Приложение</span>' : ""}
    <span class="row-title">${esc(s.title)}</span>
    <span class="row-sum">${esc(s.short)}</span>
  </span>
  <span class="row-time">${sceneMinutes.get(s.n)} мин</span>
</a></li>`).join("\n");
  return `<div class="toc-group" data-group="${group}" id="${id}">
  <div class="group-head">
    <h3 class="group-title">${esc(title)}</h3>
    <span class="group-range">${esc(range)}</span>
  </div>
  <p class="group-note">${esc(note)}</p>
  <ol class="toc-rows">
${rows}
  </ol>
</div>`;
}

function homePage() {
  const prefix = "/";
  const h = home;
  const facts = h.intro.facts.map((f) => `<div><dt>${esc(f.k)}</dt><dd>${f.v}</dd></div>`).join("\n      ");
  const introParagraphs = h.intro.paragraphs.map((p, idx) => `<p${idx === 0 ? ' class="lead"' : ""}>${p}</p>`).join("\n      ");
  const cards = h.cards.map((c) => `<a class="about-card" href="${c.href}">
  <span class="card-top"><span class="card-num" aria-hidden="true">${esc(c.num)}</span><span class="card-kicker">${esc(c.kicker)}</span></span>
  <span class="card-title">${esc(c.title)}</span>
  <span class="card-desc">${esc(c.desc)}</span>
  <span class="card-more">${esc(c.more)} <span class="arrow" aria-hidden="true">→</span></span>
</a>`).join("\n");

  const scenesGroup = tocGroupHtml({
    group: "scenes",
    id: "scenes",
    title: "Сцены",
    range: `${pad(mainScenes[0].n)} — ${pad(mainScenes[mainScenes.length - 1].n)}`,
    note: "Двадцать три сцены, которые составляют основной свод. Их можно читать подряд — переходы внизу каждой страницы помогут не сбиться.",
    list: mainScenes
  });
  const appendixGroup = tocGroupHtml({
    group: "appendix",
    id: "appendix",
    title: "Приложения",
    range: `${pad(appendixScenes[0].n)} — ${pad(appendixScenes[appendixScenes.length - 1].n)}`,
    note: "Три фрагмента из ранних рукописей. В разных изданиях они завершают пьесу, открывают финал или опускаются; мы печатаем их после основного свода.",
    list: appendixScenes
  });

  const content = `<main class="home" id="content">
  <div class="resume-wrap" id="resume-wrap" hidden><div class="resume" id="resume"></div></div>

  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-inner">
      <div class="hero-copy">
        <p class="eyebrow">${esc(h.hero.eyebrow)}</p>
        <h1 id="hero-title">${esc(h.hero.title)}</h1>
        <p class="hero-sub">${esc(h.hero.sub)}</p>
        <p class="hero-lead">${esc(h.hero.lead)}</p>
        <div class="hero-actions">
          <a class="btn-primary" href="${scenes[0].slug}.html"><span>Читать с начала</span><span class="arrow" aria-hidden="true">→</span></a>
          <a class="btn-ghost" href="#chapters"><span>Оглавление</span></a>
        </div>
        <ul class="hero-facts">
          <li>Драматический фрагмент</li>
          <li>1836–1837</li>
          <li>{pages} страниц чтения</li>
          <li>≈ {minutes} мин</li>
        </ul>
      </div>
      <figure class="hero-art">
        <img src="${prefix}assets/hero.svg" width="480" height="600" alt="" loading="eager" decoding="async">
        <figcaption>
          <span class="art-kicker">${esc(h.hero.captionKicker)}</span>
          <span class="art-quote">${esc(h.hero.captionQuote)}</span>
        </figcaption>
      </figure>
    </div>
  </section>

  <div class="home-main">
    <section class="intro-grid" aria-labelledby="intro-title">
      <div class="intro-text">
        <p class="kicker">${esc(h.intro.kicker)}</p>
        <h2 class="display-h2" id="intro-title">${esc(h.intro.title)}</h2>
        ${introParagraphs}
      </div>
      <aside class="intro-aside" aria-label="Карточка издания">
        <p class="kicker">Карточка издания</p>
        <dl class="facts">
          ${facts}
        </dl>
        <p class="facts-note">${esc(h.intro.disclaimer)}</p>
      </aside>
    </section>

    <section class="toc-section" id="chapters" aria-labelledby="toc-title">
      <div class="section-head">
        <h2 class="display-h2" id="toc-title">Оглавление</h2>
        <div class="chips-filter" role="group" aria-label="Показать раздел">
          <button type="button" data-filter="all" aria-pressed="true">Все</button>
          <button type="button" data-filter="scenes" aria-pressed="false">Сцены · ${mainScenes.length}</button>
          <button type="button" data-filter="appendix" aria-pressed="false">Приложения · ${appendixScenes.length}</button>
          <button type="button" data-filter="about" aria-pressed="false">О пьесе</button>
        </div>
      </div>
      ${scenesGroup}
      ${appendixGroup}
      <div class="toc-group toc-about" data-group="about" id="about">
        <div class="group-head">
          <h3 class="group-title">Вокруг пьесы</h3>
          <span class="group-range">Словарь · очерк · послесловие</span>
        </div>
        <div class="about-cards">
${cards}
        </div>
      </div>
    </section>

    <section class="bookmarks" id="bookmarks" aria-labelledby="bm-title" hidden>
      <h2 class="group-title" id="bm-title">Ваши закладки</h2>
      <p class="group-note">Страницы, отмеченные на этом устройстве. Процент показывает, докуда вы дочитали.</p>
      <ul class="bm-list" id="bm-list"></ul>
    </section>
  </div>
</main>`;

  return shell({
    prefix,
    title: "Войцек — Георг Бюхнер · издание-путеводитель по пьесе",
    desc: "«Войцек» Георга Бюхнера: издание-путеводитель по пьесе. Двадцать шесть сцен чтения, лица и голоса, очерк о пьесе, послесловие, три темы оформления, закладки и прогресс.",
    bodyClass: "page-home",
    activeKey: "index",
    activeSlug: null,
    content
  });
}

/* ——— запись ————————————————————————————————————————————— */
const outputs = [];
function writeFile(rel, html) {
  const dest = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html, "utf8");
  outputs.push({ rel, bytes: Buffer.byteLength(html, "utf8") });
}

for (const s of scenes) writeFile(path.join("public", `${s.slug}.html`), "");
for (const { key, page } of infoPages) writeFile(path.join("public", `${key}.html`), "");
writeFile("index.html", "");

// Сначала собираем всё в память, подставляем общие числа, затем пишем.
const files = new Map();
files.set("index.html", homePage());
for (const s of scenes) files.set(`public/${s.slug}.html`, scenePage(s));
for (const { key, page } of infoPages) {
  const item = page;
  if (!item.slug) item.slug = key;
  files.set(`public/${key}.html`, infoPage(item, key));
}

let totalBytes = 0;
for (const [rel, raw] of files) {
  const html = raw.replace(/\{pages\}/g, String(pagesCount)).replace(/\{minutes\}/g, String(sceneMinutesTotal));
  const dest = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html, "utf8");
  totalBytes += Buffer.byteLength(html, "utf8");
}

const totalWords = scenes.reduce((sum, s) => sum + sceneWords.get(s.n), 0);
console.log(`Сцен: ${scenes.length} (основной свод ${mainScenes.length}, приложения ${appendixScenes.length})`);
console.log(`Страниц всего: ${files.size} (+ обложка)`);
console.log(`Слов в пересказах сцен: ${totalWords}; время чтения сцен: ${sceneMinutesTotal} мин; общий объём: ${(totalBytes / 1024).toFixed(1)} КБ`);
console.log(`Служебные страницы: ${infoPages.map(({ key }) => `${key} (${infoMinutes.get(key)} мин)`).join(", ")}`);
