// Генератор статических страниц издания.
// Запуск: node scripts/build-pages.mjs
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { site, home, partIntros, orpheus, about } from "./content/site.mjs";
import ru1a from "./content/ru-1a.mjs";
import ru1b from "./content/ru-1b.mjs";
import ru1c from "./content/ru-1c.mjs";
import ru2a from "./content/ru-2a.mjs";
import ru2b from "./content/ru-2b.mjs";
import ru2c from "./content/ru-2c.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");

const ROMANS = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI","XXII","XXIII","XXIV","XXV","XXVI","XXVII","XXVIII","XXIX"];
const PART_COUNTS = { 1: 26, 2: 29 };
const PART_WORD = { 1: "первая", 2: "вторая" };
const PART_WORD_CAP = { 1: "Первая", 2: "Вторая" };
const PART_GEN = { 1: "первой", 2: "второй" };

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => esc(s).replace(/"/g, "&quot;");
const normSearch = (s) => String(s).toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();

const themeBootstrap = `(function(){var d=document.documentElement;try{var t=localStorage.getItem('rilke:theme');if(t!=='paper'&&t!=='sepia'&&t!=='night')t='paper';var f=localStorage.getItem('rilke:fs');if(f!=='0'&&f!=='1'&&f!=='2'&&f!=='3')f='1';var v=localStorage.getItem('rilke:view');if(v!=='ru'&&v!=='de'&&v!=='both')v='ru';d.setAttribute('data-theme',t);d.setAttribute('data-fs',f);d.setAttribute('data-view',v);}catch(e){d.setAttribute('data-theme','paper');d.setAttribute('data-fs','1');d.setAttribute('data-view','ru');}})();`;

function brandMark() {
  return `<svg class="brand-mark" width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
<path d="M9.6 26.6C7 19.8 7.4 13.1 11.9 7.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
<path d="M22.4 26.6c2.6-6.8 2.2-13.5-2.3-19.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
<path d="M8.6 11.2c5-1.6 10-1.6 15 0" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
<path d="M12.4 10.6 14 24.3M16 10.2v14.6M19.6 10.6 18 24.3" stroke="currentColor" stroke-width="1.05" opacity=".85"/>
<path d="M10.6 26.6h10.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
<circle cx="16" cy="7.2" r="1.45" fill="currentColor"/>
</svg>`;
}

function bookmarkIcon() {
  return `<svg width="15" height="17" viewBox="0 0 16 18" fill="none" aria-hidden="true" focusable="false"><path d="M3.2 2.2h9.6v13.2l-4.8-3.2-4.8 3.2z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>`;
}

function searchIcon() {
  return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="4.6" stroke="currentColor" stroke-width="1.4"/><path d="m10.5 10.7 3.5 3.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
}

function heroArt() {
  return `<figure class="hero-art">
<svg class="art-svg" viewBox="0 0 520 660" role="img" aria-labelledby="art-title art-desc">
<title id="art-title">Лира-древо</title>
<desc id="art-desc">Стилизованная лира: её струны поднимаются, как ветви дерева, а позади неё — большое медное солнце.</desc>
<defs><clipPath id="sun-clip"><circle cx="352" cy="168" r="102"/></clipPath></defs>
<circle class="art-sun" cx="352" cy="168" r="102"/>
<g class="art-sun-hatch" clip-path="url(#sun-clip)">
<path d="M250 92h210M250 112h210M250 132h210M250 152h210M250 172h210M250 192h210M250 212h210M250 232h210M250 252h210"/>
</g>
<circle class="art-orbit" cx="352" cy="168" r="134"/>
<path class="art-orbit art-orbit--dash" d="M498 356C470 512 300 600 96 512"/>
<path class="art-orbit" d="M58 264C98 92 300 42 474 128"/>
<circle class="art-orbit art-orbit--soft" cx="352" cy="168" r="166"/>
<g class="art-stars">
<circle cx="92" cy="128" r="2.2"/><circle cx="156" cy="74" r="1.6"/><circle cx="452" cy="264" r="2"/><circle cx="430" cy="330" r="1.4"/><circle cx="68" cy="356" r="1.5"/>
<path d="m120 210 3.5 8 8 3.5-8 3.5-3.5 8-3.5-8-8-3.5 8-3.5z"/><path d="m458 82 2.6 6 6 2.6-6 2.6-2.6 6-2.6-6-6-2.6 6-2.6z"/>
</g>
<g class="art-branches">
<path d="M148 252C118 190 142 122 198 92C216 82 232 96 216 110"/>
<path d="M180 152C166 132 156 118 150 96"/>
<path d="M372 252C404 202 390 140 338 108C320 96 306 110 320 122"/>
<path d="M340 170C350 150 358 138 364 114"/>
</g>
<g class="art-leaves">
<ellipse cx="150" cy="96" rx="11" ry="5" transform="rotate(-32 150 96)"/>
<ellipse cx="216" cy="110" rx="11" ry="5" transform="rotate(28 216 110)"/>
<ellipse cx="364" cy="114" rx="11" ry="5" transform="rotate(32 364 114)"/>
<ellipse cx="320" cy="122" rx="11" ry="5" transform="rotate(-28 320 122)"/>
<ellipse cx="196" cy="88" rx="8" ry="3.6" transform="rotate(-24 196 88)"/>
<ellipse cx="338" cy="104" rx="8" ry="3.6" transform="rotate(24 338 104)"/>
</g>
<g class="art-lyre">
<path class="art-lyre__arm" d="M180 540C96 478 92 346 146 250"/>
<path class="art-lyre__arm" d="M340 540C424 478 428 346 374 250"/>
<path class="art-lyre__scroll" d="M146 250C136 228 152 212 164 226C170 234 164 246 154 242"/>
<path class="art-lyre__scroll" d="M374 250C384 228 368 212 356 226C350 234 356 246 366 242"/>
<path class="art-lyre__cross" d="M150 248C212 228 308 228 370 248"/>
<path class="art-lyre__base" d="M176 520C212 576 308 576 344 520L332 566C300 598 220 598 188 566Z"/>
</g>
<g class="art-strings">
<path d="M198 240 235 552"/><path d="M219 234 246 558"/><path d="M240 230 256 560"/><path d="M260 229v333"/><path d="M281 230 265 560"/><path d="M302 234 274 558"/><path d="M323 239 285 552"/>
</g>
<path class="art-ground" d="M80 610C190 578 330 578 440 610"/>
</svg>
<figcaption class="art-caption"><span>Orpheus</span><span>Muzot · 1922</span></figcaption>
</figure>`;
}

function head({ title, description, root, extra = "" }) {
  const a = root ? "/assets/" : "assets/";
  return `<!doctype html>
<html lang="ru" data-theme="paper" data-fs="1" data-view="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${attr(description)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f4f0e6">
<script>${themeBootstrap}</script>
<link rel="icon" href="${a}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${a}fonts/literata-normal-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${a}fonts/cormorant-garamond-normal-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${a}fonts.css">
<link rel="stylesheet" href="${a}style.css">
${extra}</head>`;
}

function header({ active = "", part = null }) {
  const cur = (key) => (active === key ? ' aria-current="page"' : "");
  const partCur = (n) => (active === "poem" && part === n ? ' aria-current="true"' : "");
  return `<header class="site-head">
<div class="head-inner">
<a class="brand" href="index.html" aria-label="Сонеты к Орфею — на главную">${brandMark()}<span class="brand-text"><span class="brand-title">Сонеты к Орфею</span><span class="brand-author">Райнер Мария Рильке</span></span></a>
<nav class="main-nav" aria-label="Основная навигация">
<a href="index.html"${cur("home")}>Оглавление</a>
<a href="chast-1.html"${cur("part1")}${partCur(1)}>Часть I</a>
<a href="chast-2.html"${cur("part2")}${partCur(2)}>Часть II</a>
<a href="orfey.html"${cur("orfey")}>Об Орфее</a>
<a href="o-knige.html"${cur("about")}>О книге</a>
</nav>
<div class="tools">
<div class="seg seg--themes" role="group" aria-label="Тема оформления">
<button type="button" data-theme-set="paper" aria-pressed="false" aria-label="Светлая тема" title="Светлая тема"><span class="swatch swatch--paper" aria-hidden="true"></span><span class="seg-label">Свет</span></button>
<button type="button" data-theme-set="sepia" aria-pressed="false" aria-label="Тема сепия" title="Сепия"><span class="swatch swatch--sepia" aria-hidden="true"></span><span class="seg-label">Сепия</span></button>
<button type="button" data-theme-set="night" aria-pressed="false" aria-label="Ночная тема" title="Ночь"><span class="swatch swatch--night" aria-hidden="true"></span><span class="seg-label">Ночь</span></button>
</div>
<div class="seg seg--font" role="group" aria-label="Размер шрифта">
<button type="button" data-fs-step="-1" aria-label="Уменьшить шрифт" title="Меньше">А−</button>
<button type="button" data-fs-step="1" aria-label="Увеличить шрифт" title="Больше">А+</button>
</div>
</div>
</div>
</header>`;
}

function footer() {
  return `<footer class="site-foot">
<div class="foot-inner">
<div class="foot-brand">${brandMark()}<span>Сонеты к Орфею</span></div>
<p class="foot-copy">Райнер Мария Рильке. 1922–1923. Немецкий текст — по первому изданию (Insel-Verlag, Лейпциг, 1923). Русские версии и заметки подготовлены для этого собрания.</p>
<nav class="foot-links" aria-label="Навигация в подвале">
<a href="index.html">Оглавление</a><a href="chast-1.html">Часть I</a><a href="chast-2.html">Часть II</a><a href="orfey.html">Об Орфее</a><a href="o-knige.html">О книге</a>
</nav>
</div>
</footer>`;
}

function stanzaBlock(lines) {
  return `<p class="stanza">${lines.map(esc).join("<br>\n")}</p>`;
}

function poemBlock(stanzas, { lang = "ru", className = "poem", dedication = null } = {}) {
  const st = stanzas.map(stanzaBlock).join("\n");
  const ded = dedication ? `\n<p class="dedication">${esc(dedication)}</p>` : "";
  return `<div class="${className}"${lang === "de" ? ' lang="de"' : ""}>\n${st}${ded}\n</div>`;
}

function tocItem(p) {
  return `<li class="toc-entry"><a class="toc-item" href="${p.file}" data-poem-id="${p.id}" data-part="${p.part}" data-search="${attr(p.search)}"><span class="toc-num" aria-hidden="true">${p.roman}</span><span class="toc-text"><span class="sr-only">Часть ${PART_WORD[p.part]}, сонет ${p.roman}. </span><span class="toc-ru">${esc(p.ruIncipit)}</span><span class="toc-de" lang="de" aria-hidden="true">${esc(p.deIncipit)}</span></span><span class="toc-mark" aria-hidden="true"></span></a></li>`;
}

function poemRow(p) {
  return `<li class="poem-row"><a class="poem-row__link" href="${p.file}" data-poem-id="${p.id}"><span class="poem-row__num" aria-hidden="true">${p.roman}</span><span class="poem-row__main"><span class="sr-only">Сонет ${p.roman}. </span><span class="poem-row__ru">${esc(p.ruIncipit)}</span><span class="poem-row__de" lang="de">${esc(p.deIncipit)}</span></span><span class="poem-row__note">${esc(p.note)}</span><span class="poem-row__arrow" aria-hidden="true">→</span></a></li>`;
}

function pagerCard(p, direction) {
  if (!p) {
    return `<a class="pager-card pager-card--${direction}" href="index.html"><span class="pager-small">${direction === "prev" ? "← Оглавление" : "Оглавление →"}</span><span class="pager-title">Все сонеты</span><span class="pager-sub">Пятьдесят пять страниц цикла</span></a>`;
  }
  const prevLabel = direction === "prev" ? "← Предыдущий" : "Следующий →";
  const partNote = p.part !== undefined && p.part !== null ? "" : "";
  return `<a class="pager-card pager-card--${direction}" href="${p.file}"><span class="pager-small">${prevLabel}</span><span class="pager-title">Сонет ${p.roman}</span><span class="pager-sub">${esc(p.ruIncipit)}</span>${partNote}</a>`;
}

function pageDocument({ title, description, bodyClass, bodyAttrs = "", root = false, content, extraScripts = "" }) {
  const a = root ? "/assets/" : "assets/";
  return `${head({ title, description, root })}
<body class="${bodyClass}"${bodyAttrs}>
<a class="skip" href="#content">Перейти к чтению</a>
<div class="progress" aria-hidden="true"><span id="progress-bar"></span></div>
${content}
${extraScripts}<script src="${a}reader.js" defer></script>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Данные
// ---------------------------------------------------------------------------
const deRaw = JSON.parse(await fs.readFile(path.join(__dirname, "data", "orpheus-de.json"), "utf8"));
const ruRaw = [...ru1a, ...ru1b, ...ru1c, ...ru2a, ...ru2b, ...ru2c];

if (deRaw.length !== 55) throw new Error(`Ожидалось 55 немецких сонетов, получено ${deRaw.length}.`);
if (ruRaw.length !== 55) throw new Error(`Ожидалось 55 русских сонетов, получено ${ruRaw.length}.`);

const poems = [];
let cursor = 0;
for (const part of [1, 2]) {
  for (let i = 0; i < PART_COUNTS[part]; i++) {
    const roman = ROMANS[i];
    const d = deRaw[cursor];
    const r = ruRaw[cursor];
    if (!d || d.part !== part || d.roman !== roman) throw new Error(`Нарушен порядок немецких текстов: ${part}.${roman}`);
    if (!r || r.roman !== roman) throw new Error(`Нарушен порядок русских текстов: ${part}.${roman}`);
    const dShape = d.stanzas.map((s) => s.length).join(",");
    const rShape = r.ru.map((s) => s.length).join(",");
    if (dShape !== rShape) throw new Error(`Не совпадает строфика ${part}.${roman}: ${dShape} / ${rShape}`);
    if (!r.note || !r.note.trim()) throw new Error(`Нет заметки к сонету ${part}.${roman}`);
    const numberInPart = i + 1;
    poems.push({
      id: `${part}-${String(numberInPart).padStart(2, "0")}`,
      part,
      partWord: PART_WORD[part],
      partWordCap: PART_WORD_CAP[part],
      partGen: PART_GEN[part],
      roman,
      numberInPart,
      globalIndex: cursor + 1,
      file: `sonet-${part}-${String(numberInPart).padStart(2, "0")}.html`,
      de: d.stanzas,
      ru: r.ru,
      note: r.note.trim(),
      dedicationDe: d.dedication || null,
      dedicationRu: part === 2 && roman === "VIII" ? "Памяти Эгона фон Рильке" : null,
      deIncipit: d.stanzas[0][0],
      ruIncipit: r.ru[0][0],
      search: normSearch(`${r.ru[0][0]} ${d.stanzas[0][0]}`),
    });
    cursor++;
  }
}
poems.forEach((p, i) => {
  p.prev = i > 0 ? poems[i - 1] : null;
  p.next = i < poems.length - 1 ? poems[i + 1] : null;
  p.fullText = normSearch([...p.ru.flat(), ...p.de.flat()].join(" "));
});

// ---------------------------------------------------------------------------
// Страницы
// ---------------------------------------------------------------------------
const outputs = [];

function emit(relPath, html, rootPath = false) {
  outputs.push({ relPath, html, rootPath });
}

// --- Главная ---------------------------------------------------------------
function homePage() {
  const first = poems[0];
  const group = (part) => {
    const list = poems.filter((p) => p.part === part);
    const intr = partIntros[part];
    return `<section class="toc-group" data-group="${part}" aria-labelledby="toc-part-${part}">
<div class="toc-group-head">
<h3 id="toc-part-${part}">Часть ${part === 1 ? "первая" : "вторая"} <span class="toc-group-sub">${list.length} сонетов</span></h3>
<a class="text-link" href="chast-${part}.html">Обзор части <span aria-hidden="true">→</span></a>
</div>
<ol class="toc-list">
${list.map(tocItem).join("\n")}
</ol>
</section>`;
  };

  const content = `${header({ active: "home" })}
<main id="content">
<section class="hero">
<div class="hero-copy">
<p class="eyebrow">${site.author}</p>
<h1 class="hero-title">Сонеты <em>к Орфею</em></h1>
<p class="hero-dedication">${home.dedication}</p>
<p class="lead">${home.headline} ${home.lead}</p>
<div class="hero-actions">
<a class="btn btn--accent" href="${first.file}">Читать с начала <span class="arrow" aria-hidden="true">→</span></a>
<a class="btn btn--line" href="#soderzhanie">К содержанию</a>
</div>
<p class="resume" id="resume" hidden></p>
</div>
${heroArt()}
</section>

<section class="stats" aria-label="Книга в цифрах">
${home.stats.map((s) => `<div class="stat"><span class="stat-value">${esc(s.value)}</span><span class="stat-label">${esc(s.label)}</span></div>`).join("\n")}
</section>

<section class="opening" aria-labelledby="opening-title">
<div class="opening-inner">
<div class="opening-lead">
<p class="band-kicker" id="opening-title">Начало <span aria-hidden="true">·</span> Сонет ${first.roman}</p>
<div class="band-poem band-poem--ru">${stanzaBlock(first.ru[0])}</div>
<a class="band-link" href="${first.file}">Читать сонет ${first.roman} <span aria-hidden="true">→</span></a>
</div>
<div class="opening-original" lang="de">
<p class="band-label">Оригинал</p>
<div class="band-poem band-poem--de">${stanzaBlock(first.de[0])}</div>
<p class="band-caption">Первая строфа · 1922</p>
</div>
</div>
</section>

<section class="section section--mine-wrap" aria-label="Ваши закладки">
<div class="shell">
<section class="mine" id="mine" hidden>
<h2>Ваши закладки</h2>
<ul id="bm-list"></ul>
</section>
</div>
</section>

<section class="section toc-section" id="soderzhanie" aria-labelledby="toc-title">
<div class="shell">
<div class="section-head">
<div>
<p class="eyebrow">Оглавление</p>
<h2 class="section-title" id="toc-title">${esc(home.tocTitle)}</h2>
</div>
<p class="section-lead">${esc(home.tocLead)}</p>
</div>
<div class="toc-controls">
<div class="chips" role="group" aria-label="Показать часть">
<button type="button" class="chip" data-filter="all" aria-pressed="true">Все</button>
<button type="button" class="chip" data-filter="1" aria-pressed="false">Часть первая</button>
<button type="button" class="chip" data-filter="2" aria-pressed="false">Часть вторая</button>
</div>
<div class="search-wrap">
<label class="sr-only" for="toc-search">Поиск по первой строке</label>
<span class="search-field">
<span class="search-icon" aria-hidden="true">${searchIcon()}</span>
<input id="toc-search" class="search-input" type="search" placeholder="Поиск по строкам сонетов…" autocomplete="off" spellcheck="false">
</span>
<span class="toc-count" id="toc-count" role="status" aria-live="polite">55 сонетов</span>
</div>
</div>
<p class="toc-empty" id="toc-empty" hidden>Ничего не найдено. Попробуйте другую строку или снимите фильтр.</p>
${group(1)}
${group(2)}
<p class="note-about">${esc(home.tocNote)} <a class="text-link" href="o-knige.html">Подробнее об издании <span aria-hidden="true">→</span></a></p>
</div>
</section>

<section class="section section--features" aria-label="Об цикле и книге">
<div class="shell">
<div class="features">
${home.features.map((f) => `<article class="feature"><p class="eyebrow">${esc(f.kicker)}</p><h3><a href="${f.href}">${esc(f.title)}</a></h3><p>${esc(f.text)}</p><a class="text-link" href="${f.href}">${esc(f.linkText)} <span aria-hidden="true">→</span></a></article>`).join("\n")}
</div>
</div>
</section>
</main>
${footer()}`;

  return pageDocument({
    title: `${site.title} — ${site.author}`,
    description: site.description,
    bodyClass: "page-home",
    root: true,
    content,
    extraScripts: '<script src="assets/search-index.js" defer></script>\n',
  });
}

// --- Страница сонета --------------------------------------------------------
function poemPage(p) {
  const partLink = `chast-${p.part}.html`;
  const note = p.note;
  const bodyAttrs = ` data-poem-id="${p.id}" data-poem-file="${p.file}" data-poem-title="Сонет ${p.roman}" data-part-label="Часть ${p.partWord}" data-prev="${p.prev ? p.prev.file : ""}" data-next="${p.next ? p.next.file : ""}"`;
  const content = `${header({ active: "poem", part: p.part })}
<main class="reader" id="content">
<nav class="crumbs" aria-label="Навигация по книге">
<a href="index.html">Оглавление</a><span aria-hidden="true">/</span><a href="${partLink}">Часть ${p.partWord}</a><span aria-hidden="true">/</span><span aria-current="page">Сонет ${p.roman}</span>
</nav>
<header class="poem-head">
<p class="eyebrow">Часть ${p.partWord} <span aria-hidden="true">·</span> сонет ${p.numberInPart} из ${PART_COUNTS[p.part]}</p>
<div class="title-row">
<h1 class="poem-title"><span class="poem-word">Сонет</span><span class="roman">${p.roman}</span></h1>
<button class="bm-btn" type="button" id="bookmark" aria-pressed="false" data-bookmark="${p.id}" title="Добавить в закладки">${bookmarkIcon()}<span class="bm-text">В закладки</span></button>
</div>
<p class="de-inkling" lang="de">${esc(p.deIncipit)}</p>
</header>
<div class="lang-bar">
<span class="lang-label">Текст</span>
<div class="langs" role="group" aria-label="Язык текста">
<button type="button" data-view-set="ru" aria-pressed="true">Русский</button>
<button type="button" data-view-set="de" aria-pressed="false">Оригинал</button>
<button type="button" data-view-set="both" aria-pressed="false">Вместе</button>
</div>
</div>
<div class="rule-orn" aria-hidden="true"><span></span></div>
<section class="reading" aria-label="Текст сонета">
<div class="poem-col poem-col--ru">
<p class="col-label">Русский перевод</p>
${poemBlock(p.ru, { lang: "ru", className: "poem poem--ru", dedication: p.dedicationRu })}
</div>
<div class="poem-col poem-col--de" lang="de">
<p class="col-label">Оригинал · Deutsch</p>
${poemBlock(p.de, { lang: "de", className: "poem poem--de", dedication: p.dedicationDe })}
</div>
</section>
<aside class="note" aria-label="Заметка к сонету">
<p class="note-label">Заметка</p>
<p>${esc(note)}</p>
</aside>
<nav class="pager" aria-label="Соседние сонеты">
${pagerCard(p.prev, "prev")}
${pagerCard(p.next, "next")}
</nav>
<p class="keyhint">Стрелки <span aria-hidden="true">←</span> и <span aria-hidden="true">→</span> перелистывают сонеты</p>
</main>
${footer()}`;

  return pageDocument({
    title: `Сонет ${p.roman} · Часть ${p.partWord} — Сонеты к Орфею`,
    description: `Сонет ${p.roman} (часть ${p.partWord}) «Сонетов к Орфею» Райнера Марии Рильке: «${p.ruIncipit}». Русская версия, немецкий оригинал и заметка.`,
    bodyClass: "page-poem",
    bodyAttrs,
    root: false,
    content,
  });
}

// --- Страница части ---------------------------------------------------------
function partPage(part) {
  const intr = partIntros[part];
  const list = poems.filter((p) => p.part === part);
  const other = part === 1 ? 2 : 1;
  const first = list[0];
  const content = `${header({ active: `part${part}` })}
<main id="content" class="shell archive">
<header class="archive-head">
<p class="eyebrow">Часть ${PART_WORD[part]} <span aria-hidden="true">·</span> ${intr.decades.toLowerCase()}</p>
<h1>${esc(intr.title)}</h1>
<p class="part-tagline">${esc(intr.tagline)}</p>
<p class="lead">${esc(intr.lead)}</p>
<div class="archive-meta">
<a href="${first.file}">Начать часть <span aria-hidden="true">→</span></a>
<span>${esc(intr.decades)}</span>
<span>1922</span>
</div>
</header>
<ol class="poem-list" aria-label="Сонеты части ${part === 1 ? "первой" : "второй"}">
${list.map(poemRow).join("\n")}
</ol>
<p class="archive-outro">${esc(intr.outro)}</p>
<nav class="part-switch" aria-label="Дальше">
<a class="switch-card" href="chast-${other}.html"><span class="pager-small">${other === 2 ? "Далее" : "Вернуться"} <span aria-hidden="true">${other === 2 ? "→" : "←"}</span></span><span class="switch-title">${esc(partIntros[other].title)}</span><span class="switch-sub">${esc(partIntros[other].tagline)}</span></a>
<a class="switch-card" href="index.html"><span class="pager-small">Оглавление</span><span class="switch-title">Все сонеты</span><span class="switch-sub">Полное содержание книги</span></a>
</nav>
</main>
${footer()}`;

  return pageDocument({
    title: `${intr.title} — Сонеты к Орфею`,
    description: `${intr.title} «Сонетов к Орфею» Рильке: ${intr.lead}`,
    bodyClass: "page-archive",
    root: false,
    content,
  });
}

// --- Очерк и статья об издании ---------------------------------------------
function essayPage({ data, deck, bodyClass, active, links }) {
  const content = `${header({ active })}
<main id="content" class="shell essay-shell">
<header class="essay-head">
<p class="eyebrow">${esc(data.kicker)}</p>
<h1>${esc(data.title)}</h1>
<p class="essay-deck">${esc(deck)}</p>
<p class="essay-meta">${esc(data.readingTime)}</p>
</header>
<article class="essay">
${data.html}
</article>
<nav class="essay-links" aria-label="Дальше">
${links.map((l) => `<a class="btn btn--line" href="${l.href}">${esc(l.label)}${l.accent ? ' <span class="arrow" aria-hidden="true">→</span>' : ""}</a>`).join("\n")}
</nav>
</main>
${footer()}`;
  return pageDocument({
    title: `${data.title} — Сонеты к Орфею`,
    description: data.description,
    bodyClass,
    root: false,
    content,
  });
}

// ---------------------------------------------------------------------------
// Запись файлов
// ---------------------------------------------------------------------------
emit("index.html", homePage(), true);
for (const p of poems) emit(p.file, poemPage(p));
emit("chast-1.html", partPage(1));
emit("chast-2.html", partPage(2));
emit("orfey.html", essayPage({
  data: orpheus,
  deck: "Орфей у Рильке — не литературный персонаж и не античный герой. Это сам акт пения, который собирает мир и делает его слышимым.",
  bodyClass: "page-essay page-essay--orpheus",
  active: "orfey",
  links: [
    { href: "chast-1.html", label: "Часть первая", accent: true },
    { href: "chast-2.html", label: "Часть вторая", accent: true },
    { href: "o-knige.html", label: "О книге" },
  ],
}));
emit("o-knige.html", essayPage({
  data: about,
  deck: "История цикла, его состав и принципы этого собрания: что известно о замысле, как устроены тексты и чем русские версии отличаются от классических переводов.",
  bodyClass: "page-essay page-essay--about",
  active: "about",
  links: [
    { href: "sonet-1-01.html", label: "Читать с начала", accent: true },
    { href: "index.html#soderzhanie", label: "Содержание" },
    { href: "orfey.html", label: "Об Орфее" },
  ],
}));

// Очистка старых сгенерированных страниц (если переименование случилось)
await fs.mkdir(PUBLIC, { recursive: true });
for (const name of await fs.readdir(PUBLIC)) {
  if (/^(sonet-\d-\d\d|chast-[12]|orfey|o-knige)\.html$/.test(name)) {
    const keep = outputs.some((o) => !o.rootPath && o.relPath === name);
    if (!keep) await fs.unlink(path.join(PUBLIC, name));
  }
}

for (const o of outputs) {
  const dest = o.rootPath ? path.join(ROOT, o.relPath) : path.join(PUBLIC, o.relPath);
  await fs.writeFile(dest, o.html, "utf8");
}

// Служебные файлы в public/assets
await fs.mkdir(path.join(PUBLIC, "assets"), { recursive: true });
await fs.copyFile(path.join(__dirname, "data", "fonts.css"), path.join(PUBLIC, "assets", "fonts.css"));
const searchIndex = {};
for (const p of poems) searchIndex[p.id] = p.fullText;
await fs.writeFile(
  path.join(PUBLIC, "assets", "search-index.js"),
  "/* Полнотекстовый указатель для поиска по оглавлению. */\nwindow.RILKE_SEARCH = " + JSON.stringify(searchIndex) + ";\n",
  "utf8"
);
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1c3a30"/><g fill="none" stroke="#eee3cc" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 53c-6-14-5-27 5-38"/><path d="M45 53c6-14 5-27-5-38"/><path d="M18 24c9-3 19-3 28 0"/><path d="M24 23l4 26M32 22v27M40 23l-4 26"/><path d="M23 53h18"/></g><circle cx="32" cy="17" r="2.6" fill="#d9975a"/></svg>\n`;
await fs.writeFile(path.join(PUBLIC, "assets", "favicon.svg"), favicon, "utf8");

console.log(`Готово: ${outputs.length} страниц (${poems.length} сонетов, 2 части, главная, 2 статьи).`);
console.log("Главная:", path.join(ROOT, "index.html"));
console.log("Страницы сонетов:", path.join(PUBLIC, "sonet-*.html"));
