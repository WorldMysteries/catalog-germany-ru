// Общий каркас страниц издания: <head>, шапка, боковая навигация, шторки, подвал.

import { site, episodes, parts, references } from "./content/site.mjs";

export const esc = (v = "") =>
  String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const pad2 = (n) => String(n).padStart(2, "0");

const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23231e19'/%3E%3Ctext x='32' y='46' font-family='Georgia,serif' font-size='40' font-weight='700' text-anchor='middle' fill='%23f3ead9'%3E%D0%9A%3C/text%3E%3C/svg%3E";

export const icons = {
  list: '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
  close:
    '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  bookmark:
    '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M7 4.5h10V20l-5-4.3L7 20V4.5z"/></svg>',
  arrow:
    '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
};

/* ---------- Навигация по эпизодам и справочнику ---------- */

export function navHtml(current) {
  let out = "";
  for (const p of parts) {
    out += `<p class="nav-group">${esc(p.label)}</p><ol class="nav-list">`;
    for (const e of episodes.filter((x) => x.part === p.num)) {
      const cur = e.slug === current;
      out += `<li><a class="nav-link${cur ? " is-current" : ""}" href="${e.slug}.html"${
        cur ? ' aria-current="page"' : ""
      } data-toc-id="${e.slug}"><span class="nav-link__num">${pad2(e.num)}</span><span class="nav-link__title">${esc(
        e.title
      )}</span></a></li>`;
    }
    out += "</ol>";
  }
  out += '<p class="nav-group">Справочник</p><ul class="nav-list nav-list--plain">';
  for (const r of references) {
    const cur = r.slug === current;
    out += `<li><a class="nav-link${cur ? " is-current" : ""}" href="${r.slug}.html"${
      cur ? ' aria-current="page"' : ""
    }><span class="nav-link__title">${esc(r.short)}</span></a></li>`;
  }
  out += "</ul>";
  return out;
}

function topnavHtml(current) {
  const links = [
    ["personazhi", "Герои и места"],
    ["hronika", "Хроника"],
    ["slovar", "Словарь"],
    ["o-povesti", "О повести"],
  ];
  return links
    .map(
      ([slug, label]) =>
        `<a class="topnav__link${slug === current ? " is-current" : ""}" href="${slug}.html"${
          slug === current ? ' aria-current="page"' : ""
        }>${label}</a>`
    )
    .join("");
}

/* ---------- Шапка ---------- */

function headerHtml(current) {
  return `<a class="skip" href="#content">К тексту</a>
<header class="topbar">
  <div class="topbar__inner">
    <a class="brand" href="index.html" aria-label="«Превращение» — к содержанию издания">
      <span class="brand__mark" aria-hidden="true">К</span>
      <span class="brand__text"><span class="brand__name">Превращение</span><span class="brand__sub">Франц Кафка</span></span>
    </a>
    <nav class="topnav" aria-label="Справочные разделы">${topnavHtml(current)}</nav>
    <div class="topbar__actions">
      <button class="ghostbtn" type="button" data-drawer-open="toc" aria-controls="drawer-toc" aria-expanded="false">${icons.list}<span class="ghostbtn__label">Оглавление</span></button>
      <button class="ghostbtn ghostbtn--aa" type="button" data-drawer-open="settings" aria-controls="drawer-settings" aria-expanded="false"><span class="ghostbtn__aa" aria-hidden="true">Aa</span><span class="ghostbtn__label">Оформление</span></button>
    </div>
  </div>
  <div class="topbar__progress" aria-hidden="true"><span data-progress-bar></span></div>
</header>`;
}

/* ---------- Боковая колонка ---------- */

function sidebarHtml(current) {
  return `<aside class="sidebar" aria-label="Навигация по изданию">
  <nav class="tnav tnav--side" aria-label="Содержание и справочник">${navHtml(current)}</nav>
  <div class="side-progress">
    <div class="side-progress__row"><span>Прочитано</span><span data-progress-label="short"></span></div>
    <div class="meter" aria-hidden="true"><span data-progress-bar></span></div>
    <p class="side-progress__next" data-progress-next hidden></p>
  </div>
</aside>`;
}

/* ---------- Шторки: оглавление и оформление ---------- */

function drawersHtml(current) {
  const swatch = (value, label, cls, pressed) =>
    `<button class="swatch" type="button" data-set-theme="${value}" aria-pressed="${pressed}"><span class="swatch__chip swatch__chip--${cls}" aria-hidden="true"></span><span>${label}</span></button>`;

  return `<div class="scrim" data-scrim hidden></div>

<aside class="drawer" id="drawer-toc" role="dialog" aria-modal="true" aria-labelledby="drawer-toc-title" hidden>
  <div class="drawer__head">
    <h2 class="drawer__title" id="drawer-toc-title">Содержание</h2>
    <button class="iconbtn" type="button" data-drawer-close aria-label="Закрыть оглавление">${icons.close}</button>
  </div>
  <div class="drawer__body">
    <nav class="tnav tnav--drawer" aria-label="Содержание и справочник">${navHtml(current)}</nav>
    <div class="marks" data-marks hidden>
      <p class="nav-group">Ваши закладки</p>
      <ul class="marks__list" data-bookmarks-list></ul>
    </div>
    <p class="drawer__note">Эпизоды идут подряд, как части повести. Справочник можно читать в любом порядке.</p>
  </div>
</aside>

<aside class="drawer" id="drawer-settings" role="dialog" aria-modal="true" aria-labelledby="drawer-settings-title" hidden>
  <div class="drawer__head">
    <h2 class="drawer__title" id="drawer-settings-title">Оформление</h2>
    <button class="iconbtn" type="button" data-drawer-close aria-label="Закрыть настройки оформления">${icons.close}</button>
  </div>
  <div class="drawer__body">
    <fieldset class="field">
      <legend class="field__legend">Тема</legend>
      <div class="swatches">
        ${swatch("light", "Светлая", "light", "true")}
        ${swatch("sepia", "Сепия", "sepia", "false")}
        ${swatch("dark", "Тёмная", "dark", "false")}
      </div>
    </fieldset>

    <fieldset class="field">
      <legend class="field__legend">Шрифт текста</legend>
      <div class="seg" role="group" aria-label="Шрифт текста">
        <button class="seg__btn" type="button" data-set-font="serif" aria-pressed="true"><span class="seg__sample seg__sample--serif" aria-hidden="true">Аа</span><span>С засечками</span></button>
        <button class="seg__btn" type="button" data-set-font="sans" aria-pressed="false"><span class="seg__sample seg__sample--sans" aria-hidden="true">Аа</span><span>Гротеск</span></button>
      </div>
    </fieldset>

    <fieldset class="field">
      <legend class="field__legend">Размер текста</legend>
      <div class="sizectl">
        <button class="sizectl__btn" type="button" data-size-step="-1" aria-label="Уменьшить размер текста">A–</button>
        <output class="sizectl__label" data-size-label>19 px</output>
        <button class="sizectl__btn" type="button" data-size-step="1" aria-label="Увеличить размер текста">A+</button>
      </div>
      <p class="field__hint">Меняется только основной текст; оглавление и подписи остаются на месте.</p>
    </fieldset>

    <div class="drawer__foot">
      <button class="btn btn--ghost btn--sm" type="button" data-settings-reset>Сбросить настройки</button>
      <p class="drawer__note">Тема, шрифт, размер текста, прогресс и закладки сохраняются в вашем браузере.</p>
    </div>
  </div>
</aside>`;
}

/* ---------- Мобильная панель ---------- */

function mobarHtml(episode) {
  const items = [
    `<button class="mobar__btn" type="button" data-drawer-open="toc" aria-controls="drawer-toc" aria-expanded="false">${icons.list}<span>Оглавление</span></button>`,
    episode
      ? `<button class="mobar__btn" type="button" data-bookmark="${episode.slug}" aria-pressed="false">${icons.bookmark}<span data-bookmark-label="short">Закладка</span></button>`
      : "",
    `<button class="mobar__btn" type="button" data-drawer-open="settings" aria-controls="drawer-settings" aria-expanded="false"><span class="mobar__aa" aria-hidden="true">Aa</span><span>Оформление</span></button>`,
  ].filter(Boolean);
  return `<nav class="mobar${items.length === 2 ? " mobar--two" : ""}" aria-label="Быстрые действия">${items.join("")}</nav>`;
}

/* ---------- Подвал ---------- */

function footerHtml() {
  const links = [["index.html", "Содержание"], ...references.map((r) => [`${r.slug}.html`, r.short])];
  return `<footer class="footer">
  <div class="footer__inner">
    <div class="footer__brand">
      <p class="footer__title">Превращение <span>· Franz Kafka, 1915</span></p>
      <p class="footer__text">Издание для чтения: десять эпизодов вместо трёх частей, ключевые сцены, заметки о тексте и справочник. Страницы работают автономно в любом современном браузере.</p>
    </div>
    <nav class="footer__nav" aria-label="Навигация в подвале">${links
      .map(([href, label]) => `<a href="${href}">${label}</a>`)
      .join("")}</nav>
    <p class="footer__small">Текст повести Франца Кафки (1912, опубл. 1915) находится в общественном достоянии. Страницы этого издания — оригинальный редакционный пересказ, а не перевод и не воспроизведение какого-либо русского перевода; краткие цитаты даны в переводе составителя. Деление на эпизоды — редакционное. Настройки, прогресс и закладки хранятся только в вашем браузере.</p>
  </div>
</footer>`;
}

/* ---------- Манифест для скриптов ---------- */

function manifestJson(slug, kind, episode, totalMinutes) {
  const data = {
    page: slug,
    kind,
    episode: episode ? episode.num : null,
    part: episode ? episode.part : null,
    episodes: episodes.map((e) => ({ id: e.slug, num: e.num, part: e.part, title: e.title })),
    parts: parts.map((p) => ({ num: p.num, label: p.label })),
    totalMinutes: typeof totalMinutes === "number" ? totalMinutes : null,
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/* ---------- Страница целиком ---------- */

export function page(opts) {
  const {
    slug,
    kind,
    title,
    description,
    current = "",
    episode = null,
    main = "",
    bodyClass = "",
    totalMinutes = null,
  } = opts;
  const hasSidebar = kind === "episode" || kind === "reference";
  const isHome = kind === "home";

  const body =
    isHome
      ? `<div class="wrap wrap--home"><main id="content" class="home">${main}</main></div>`
      : hasSidebar
        ? `<div class="layout">${sidebarHtml(current)}<main id="content" class="main">${main}</main></div>`
        : `<div class="wrap"><main id="content" class="main main--single">${main}</main></div>`;

  return `<!doctype html>
<html lang="ru" data-theme="light" data-font="serif" data-size="1">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="Франц Кафка">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${kind === "episode" ? "article" : "website"}">
<meta property="og:locale" content="ru_RU">
<meta name="theme-color" content="#f6f1e6">
<link rel="icon" type="image/svg+xml" href="${FAVICON}">
<script>
/* Тема, шрифт и размер применяются до первой отрисовки, чтобы не было вспышки. */
(function(){try{var s=JSON.parse(localStorage.getItem('kafka-prevrashchenie:settings')||'{}');var d=document.documentElement;if(s.theme==='light'||s.theme==='sepia'||s.theme==='dark')d.setAttribute('data-theme',s.theme);if(s.font==='serif'||s.font==='sans')d.setAttribute('data-font',s.font);if(typeof s.size==='number'&&s.size>=0&&s.size<=4)d.setAttribute('data-size',String(s.size));}catch(e){}})();
</script>
<link rel="preload" href="assets/fonts/lora-400-600-normal-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/playfair-display-500-800-normal-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/fonts.css">
<link rel="stylesheet" href="assets/css/main.css">
<noscript><style>.topbar__actions,.mobar,.drawer,.scrim,[data-drawer-open]{display:none!important}</style></noscript>
</head>
<body class="page page--${kind}${bodyClass ? ` ${bodyClass}` : ""}" data-page="${esc(slug)}">
${headerHtml(current)}
${body}
${footerHtml()}
${drawersHtml(current)}
${kind === "notfound" ? "" : mobarHtml(episode)}
<script id="book-manifest" type="application/json">${manifestJson(slug, kind, episode, totalMinutes)}</script>
<script src="assets/js/book.js" defer></script>
</body>
</html>
`;
}
