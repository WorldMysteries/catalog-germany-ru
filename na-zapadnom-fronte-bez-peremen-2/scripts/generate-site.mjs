import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOOK_META, CHAPTERS_PART_1 } from './book-data-part1.mjs';
import { CHAPTERS_PART_2, AFTERWORD, GLOSSARY_GROUPS, ABOUT_SECTIONS, TIMELINE } from './book-data-part2.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const SRC_DIR = path.join(ROOT, 'src');

const ALL_READING = [...CHAPTERS_PART_1, ...CHAPTERS_PART_2, AFTERWORD];

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PRE_PAINT_SCRIPT = `<script>
(function(){try{var s=JSON.parse(localStorage.getItem('remarque_im_westen_reader_v1')||'{}');if(s.theme==='sepia'||s.theme==='dark'||s.theme==='paper'){document.documentElement.setAttribute('data-theme',s.theme);}if(typeof s.fontSize==='number'&&s.fontSize>=15&&s.fontSize<=24){document.documentElement.style.setProperty('--reader-font-size',s.fontSize+'px');}}catch(e){}})();
</script>`;

const HERO_SVG = `<svg viewBox="0 0 420 270" role="img" aria-label="Западный фронт на закате: линия окопов, колючая проволока, стальная каска и полевые маки">
  <defs>
    <linearGradient id="frontSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--art-sky-top)" />
      <stop offset="100%" stop-color="var(--art-sky-bot)" />
    </linearGradient>
  </defs>
  <rect width="420" height="270" fill="url(#frontSky)" />
  <circle cx="318" cy="64" r="28" fill="var(--art-sun)" opacity="0.88" />
  <path d="M0 144 C70 128, 160 132, 240 140 C315 148, 370 136, 420 132 V270 H0 Z" fill="var(--art-hill-far)" />
  <path d="M0 172 C85 160, 175 174, 270 162 C335 154, 385 164, 420 160 V270 H0 Z" fill="var(--art-hill-mid)" />
  <g stroke="var(--art-wire)" stroke-width="1.4" fill="none" opacity="0.72">
    <line x1="66" y1="142" x2="62" y2="196" stroke-width="2.4" />
    <line x1="168" y1="148" x2="171" y2="202" stroke-width="2.4" />
    <line x1="274" y1="144" x2="270" y2="198" stroke-width="2.4" />
    <path d="M0 156 Q34 162 65 152 Q118 164 169 156 Q220 165 273 153 Q348 164 420 154" />
    <path d="M0 172 Q35 166 64 169 Q116 178 170 171 Q224 179 272 168 Q346 177 420 169" />
    <path d="M98 156 l5 5 m0 -5 l-5 5 M138 160 l5 5 m0 -5 l-5 5 M218 158 l5 5 m0 -5 l-5 5 M330 158 l5 5 m0 -5 l-5 5" stroke-width="1.2" />
  </g>
  <path d="M0 198 C90 186, 200 192, 310 196 C360 198, 392 192, 420 190 V270 H0 Z" fill="var(--art-hill-near)" />
  <path d="M0 222 C110 212, 230 218, 420 224 V270 H0 Z" fill="var(--art-ground)" />
  <g transform="translate(226, 178)">
    <path d="M12 36 C10 15, 24 2, 48 2 C72 2, 86 15, 84 36 L94 42 C96 44, 94 48, 88 48 L6 48 C1 48, 0 44, 3 41 Z" fill="var(--art-helm)" />
    <path d="M22 28 C23 14, 34 8, 52 8 C64 8, 72 13, 75 21 C64 15, 42 15, 22 28 Z" fill="var(--art-helm-hi)" opacity="0.55" />
  </g>
  <g stroke="var(--art-hill-mid)" stroke-width="1.6" fill="none">
    <path d="M92 246 Q95 224 90 202" />
    <path d="M112 248 Q115 230 120 214" />
    <path d="M74 249 Q71 234 66 220" />
  </g>
  <g fill="var(--art-poppy)">
    <circle cx="90" cy="200" r="6.5" />
    <circle cx="120" cy="212" r="5" />
    <circle cx="66" cy="219" r="4.5" />
  </g>
  <g fill="var(--art-ground)">
    <circle cx="90" cy="200" r="2" />
    <circle cx="120" cy="212" r="1.5" />
    <circle cx="66" cy="219" r="1.4" />
  </g>
</svg>`;

function renderDrawer(currentPageId) {
  const renderGroup = (label, items) => `
    <div class="drawer-group-label">${esc(label)}</div>
    <ul class="drawer-list">
      ${items
        .map(
          (item) => `<li>
        <a class="drawer-link${item.id === currentPageId ? ' is-current' : ''}" href="${item.href}" data-page-id="${item.id}">
          <span>${esc(item.shortTitle || item.title)}</span>
          <span class="drawer-link-meta"></span>
        </a>
      </li>`
        )
        .join('')}
    </ul>`;

  return `
  <div id="drawer-backdrop" class="drawer-backdrop" aria-hidden="true"></div>
  <aside id="toc-drawer" class="toc-drawer" aria-label="Оглавление книги" aria-hidden="true">
    <div class="drawer-head">
      <h2 class="drawer-title">Оглавление</h2>
      <button type="button" class="icon-btn" data-close-drawer aria-label="Закрыть оглавление">✕</button>
    </div>
    <div class="drawer-progress">
      <div id="drawer-progress-text">Прочитано 0 из 13 страниц (0%)</div>
      <div class="drawer-progress-bar"><div id="drawer-progress-fill" class="drawer-progress-fill"></div></div>
    </div>
    <div class="drawer-body">
      <ul class="drawer-list">
        <li><a class="drawer-link${currentPageId === 'index' ? ' is-current' : ''}" href="index.html"><span>Титульная страница</span></a></li>
      </ul>
      ${renderGroup('Часть I. Фронт и товарищество', CHAPTERS_PART_1)}
      ${renderGroup('Часть II. Разрыв с миром и гибель поколения', CHAPTERS_PART_2)}
      ${renderGroup('Послесловие', [AFTERWORD])}
      <div class="drawer-group-label">Справочные разделы</div>
      <ul class="drawer-list">
        <li><a class="drawer-link${currentPageId === 'personazhi' ? ' is-current' : ''}" href="personazhi.html"><span>Герои, часть и места</span></a></li>
        <li><a class="drawer-link${currentPageId === 'o-knige' ? ' is-current' : ''}" href="o-knige.html"><span>О романе</span></a></li>
      </ul>
    </div>
  </aside>`;
}

function renderHeader(currentPageId, showBookmarkBtn) {
  return `
  <div class="progress-track" aria-hidden="true"><div id="reading-progress" class="progress-bar"></div></div>
  <header class="site-header">
    <div class="header-inner">
      <div class="header-left">
        <button type="button" class="icon-btn" data-open-drawer aria-label="Открыть оглавление" title="Оглавление">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
          <span class="btn-label">Оглавление</span>
        </button>
        <a class="brand-link" href="index.html">
          <span class="brand-title">На Западном фронте без перемен</span>
          <span class="brand-sub">Эрих Мария Ремарк · 1929</span>
        </a>
      </div>

      <nav class="header-nav" aria-label="Основная навигация">
        <a href="index.html"${currentPageId === 'index' ? ' class="is-current"' : ''}>Оглавление</a>
        <a href="personazhi.html"${currentPageId === 'personazhi' ? ' class="is-current"' : ''}>Герои и места</a>
        <a href="o-knige.html"${currentPageId === 'o-knige' ? ' class="is-current"' : ''}>О романе</a>
      </nav>

      <div class="header-controls">
        <div class="font-group" role="group" aria-label="Размер шрифта">
          <button type="button" class="ctrl-btn" data-font-step="-1" title="Уменьшить шрифт" aria-label="Уменьшить шрифт">А−</button>
          <button type="button" class="ctrl-btn" data-font-step="1" title="Увеличить шрифт" aria-label="Увеличить шрифт">А+</button>
        </div>

        <div class="theme-group" role="group" aria-label="Тема оформления">
          <button type="button" class="ctrl-btn" data-set-theme="paper" title="Светлая бумага" aria-label="Светлая тема"><span class="theme-dot theme-dot--paper"></span></button>
          <button type="button" class="ctrl-btn" data-set-theme="sepia" title="Тёплая сепия" aria-label="Тема Сепия"><span class="theme-dot theme-dot--sepia"></span></button>
          <button type="button" class="ctrl-btn" data-set-theme="dark" title="Ночная тема" aria-label="Ночная тема"><span class="theme-dot theme-dot--dark"></span></button>
        </div>

        ${
          showBookmarkBtn
            ? `<button type="button" class="icon-btn" data-toggle-bookmark aria-pressed="false" title="Сохранить или убрать закладку (клавиша B)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 4h12v17l-6-4-6 4V4z"/></svg>
          <span class="btn-label">Закладка</span>
        </button>`
            : ''
        }
      </div>
    </div>
  </header>`;
}

function renderFooter() {
  return `
  <footer class="site-footer">
    <div class="footer-inner">
      <div><strong>«На Западном фронте без перемен»</strong> (<em>Im Westen nichts Neues</em>) — Эрих Мария Ремарк, 1929. Многостраничное издание-путеводитель по роману: двенадцать глав, послесловие, словарь героев и очерк о книге.</div>
      <div>Страницы этого издания содержат подробный редакционный пересказ по главам, ключевые сцены и комментарии, а не полный авторский текст перевода. Темы оформления, размер шрифта, прогресс чтения и закладки сохраняются локально в вашем браузере и работают автономно.</div>
      <nav class="footer-nav" aria-label="Навигация в подвале">
        <a href="index.html">Оглавление</a>
        <a href="glava-01.html">Начать чтение</a>
        <a href="personazhi.html">Герои и места</a>
        <a href="o-knige.html">О романе</a>
        <a href="posleslovie.html">Послесловие</a>
      </nav>
    </div>
  </footer>
  <button type="button" id="back-to-top" class="back-to-top" aria-label="Наверх" title="Наверх">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
  </button>
  <div id="reader-toast" class="reader-toast" role="status" aria-live="polite"></div>`;
}

function wrapDocument({
  pageId,
  pageTitle,
  pageHref,
  docTitle,
  metaDesc,
  mainHtml,
  showBookmarkBtn = false,
  isRootIndex = false
}) {
  const cssTag = isRootIndex
    ? '<link rel="stylesheet" href="./src/reader.css" />'
    : '<link rel="stylesheet" href="assets/reader.css" />';
  const jsTag = isRootIndex
    ? '<script type="module" src="./src/reader.js"></script>'
    : '<script src="assets/reader.js" defer></script>';

  return `<!DOCTYPE html>
<html lang="ru" data-theme="paper">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(docTitle)}</title>
  <meta name="description" content="${esc(metaDesc)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;0,7..72,700;1,7..72,400;1,7..72,600&display=swap" rel="stylesheet" />
  ${PRE_PAINT_SCRIPT}
  ${cssTag}
</head>
<body data-page="${esc(pageId)}" data-page-title="${esc(pageTitle)}" data-page-href="${esc(pageHref)}">
  <a class="skip-link" href="#main-content">Перейти к чтению</a>
  ${renderHeader(pageId, showBookmarkBtn)}
  ${renderDrawer(pageId)}
  <main id="main-content" class="page-main">
    ${mainHtml}
  </main>
  ${renderFooter()}
  ${jsTag}
</body>
</html>
`;
}

function buildIndexMain() {
  const renderTocCards = (items, badgeClass = '') =>
    items
      .map(
        (ch) => `<li>
        <a class="toc-card" href="${ch.href}" data-page-id="${ch.id}">
          <div class="toc-card-top">
            <span class="toc-badge${badgeClass}">${esc(ch.numberLabel)}</span>
            <span class="toc-flags"></span>
          </div>
          <h4 class="toc-card-title">${esc(ch.title)}</h4>
          <p class="toc-card-desc">${esc(ch.tocDesc)}</p>
          <div class="toc-card-foot">
            <span>${esc(ch.id === 'posleslovie' ? 'послесловие издания' : 'глава романа')}</span>
            <span>~${esc(ch.readTime)}</span>
          </div>
        </a>
      </li>`
      )
      .join('');

  return `
  <div class="container-wide">
    <section class="hero-cover">
      <div>
        <p class="hero-author">${esc(BOOK_META.author)}</p>
        <h1 class="hero-title">${esc(BOOK_META.title)}</h1>
        <p class="hero-desc">${esc(BOOK_META.description)}</p>
        <blockquote class="hero-epigraph">
          <p>«${esc(BOOK_META.epigraph)}»</p>
        </blockquote>
        <div class="hero-actions">
          <a class="btn-primary" href="glava-01.html">Начать чтение</a>
          <a class="btn-secondary" id="continue-reading-btn" href="glava-01.html" hidden>Продолжить чтение</a>
          <a class="btn-secondary" href="personazhi.html">Герои и места</a>
        </div>
      </div>

      <figure class="hero-art-card" style="margin:0;">
        ${HERO_SVG}
        <figcaption class="hero-art-caption">
          <span>Западный фронт · 1914–1918</span>
          <span>12 глав и послесловие</span>
        </figcaption>
      </figure>
    </section>

    <section id="reading-status" class="reading-status" hidden aria-label="Прогресс чтения">
      <div class="status-info">
        <span class="status-label">Ваш прогресс чтения</span>
        <span id="reading-status-text" class="status-text">Прочитано 0 из 13 страниц</span>
      </div>
      <div class="status-meter" aria-hidden="true">
        <div id="reading-status-fill" class="status-meter-fill"></div>
      </div>
    </section>

    <section id="toc" class="toc-section" aria-label="Оглавление романа">
      <div class="toc-group">
        <div class="toc-group-head">
          <h2 class="toc-group-title">Часть I. Фронт и товарищество</h2>
          <span class="toc-group-sub">Главы 1–6 · От тылового отдыха до позиционного ада</span>
        </div>
        <ol class="toc-list">
          ${renderTocCards(CHAPTERS_PART_1)}
        </ol>
      </div>

      <div class="toc-group">
        <div class="toc-group-head">
          <h2 class="toc-group-title">Часть II. Разрыв с миром и гибель поколения</h2>
          <span class="toc-group-sub">Главы 7–12 · От отпуска домой до октября 1918 года</span>
        </div>
        <ol class="toc-list">
          ${renderTocCards(CHAPTERS_PART_2)}
        </ol>
      </div>

      <div class="toc-group">
        <div class="toc-group-head">
          <h2 class="toc-group-title">Послесловие</h2>
          <span class="toc-group-sub">История книги после 1929 года</span>
        </div>
        <ol class="toc-list toc-list--single">
          ${renderTocCards([AFTERWORD], ' toc-badge--olive')}
        </ol>
      </div>

      <div class="companion-grid">
        <a class="companion-card" href="personazhi.html">
          <h3>Герои, часть и места →</h3>
          <p>Словарь действующих лиц второй роты, тыла и встреч на войне, а также ключевые реалии Западного фронта с быстрым поиском.</p>
        </a>
        <a class="companion-card" href="o-knige.html">
          <h3>О романе и авторе →</h3>
          <p>Биография Эриха Марии Ремарка, история выхода книги в 1929 году, полемика, костры 1933 года, поэтика и хронология событий.</p>
        </a>
      </div>

      <p class="editorial-note">
        Разделение на две тематические части в оглавлении — редакционное для удобства ориентирования; нумерация двенадцати глав точно соответствует авторской структуре романа «На Западном фронте без перемен» (1929). На каждой странице доступны настройка шрифта, три темы оформления, закладки и быстрый переход по оглавлению.
      </p>
    </section>
  </div>`;
}

function buildChapterMain(ch, index) {
  const prev = index > 0 ? ALL_READING[index - 1] : null;
  const next = index < ALL_READING.length - 1 ? ALL_READING[index + 1] : null;

  const midBreakIdx = Math.floor(ch.paragraphs.length / 2);
  const proseParts = [];
  ch.paragraphs.forEach((p, idx) => {
    proseParts.push(`<p>${esc(p)}</p>`);
    if (idx === midBreakIdx - 1 && ch.quote) {
      proseParts.push(`<blockquote><p>«${esc(ch.quote)}»</p></blockquote>`);
    } else if (idx === ch.paragraphs.length - 2 && ch.paragraphs.length >= 6) {
      proseParts.push(`<div class="scene-break" aria-hidden="true">* * *</div>`);
    }
  });

  const castHtml = ch.cast
    .map((c) => `<a class="cast-pill" href="personazhi.html#${esc(c.id)}">${esc(c.name)}</a>`)
    .join('');

  return `
  <article class="container-read">
    <nav class="chapter-breadcrumb" aria-label="Путь к странице">
      <div class="breadcrumb-path">
        <a href="index.html">Оглавление</a>
        <span aria-hidden="true">/</span>
        <span>${esc(ch.part)}</span>
      </div>
      <span>Чтение ~${esc(ch.readTime)}</span>
    </nav>

    <header class="chapter-header">
      <p class="chapter-kicker">${esc(ch.numberLabel)}${ch.id !== 'posleslovie' ? ' из 12' : ''}</p>
      <h1 class="chapter-title">${esc(ch.title)}</h1>
      <p class="chapter-lead">«${esc(ch.lead)}»</p>
    </header>

    <div class="chapter-prose">
      ${proseParts.join('\n      ')}
    </div>

    <aside class="key-scene" aria-label="Ключевая сцена">
      <p class="key-scene-label">Ключевая сцена</p>
      <h2>${esc(ch.keySceneTitle)}</h2>
      ${ch.keyScene.map((p) => `<p>${esc(p)}</p>`).join('\n      ')}
    </aside>

    <section class="chapter-meta-block" aria-label="Комментарий и действующие лица">
      <h2>Комментарий и мотивы главы</h2>
      <p>${esc(ch.commentary)}</p>
      <div class="cast-pills" aria-label="Действующие лица и места в этой главе">
        ${castHtml}
      </div>
    </section>

    <div class="chapter-actions-bar">
      <button type="button" class="icon-btn" data-toggle-read aria-pressed="false">Отметить как прочитанную</button>
      <button type="button" class="icon-btn" data-toggle-bookmark aria-pressed="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 4h12v17l-6-4-6 4V4z"/></svg>
        <span class="btn-label">Закладка</span>
      </button>
    </div>

    <nav class="chapter-nav" aria-label="Переход между главами">
      ${
        prev
          ? `<a id="nav-prev-chapter" class="chapter-nav-card" href="${prev.href}">
        <span class="chapter-nav-dir">← Предыдущая</span>
        <span class="chapter-nav-title">${esc(prev.shortTitle)}</span>
      </a>`
          : `<a id="nav-prev-chapter" class="chapter-nav-card" href="index.html">
        <span class="chapter-nav-dir">← К началу</span>
        <span class="chapter-nav-title">Оглавление романа</span>
      </a>`
      }
      ${
        next
          ? `<a id="nav-next-chapter" class="chapter-nav-card chapter-nav-card--next" href="${next.href}">
        <span class="chapter-nav-dir">Следующая →</span>
        <span class="chapter-nav-title">${esc(next.shortTitle)}</span>
      </a>`
          : `<a id="nav-next-chapter" class="chapter-nav-card chapter-nav-card--next" href="o-knige.html">
        <span class="chapter-nav-dir">Далее →</span>
        <span class="chapter-nav-title">О романе и авторе</span>
      </a>`
      }
    </nav>

    <p class="kbd-hint">Горячие клавиши: <kbd>←</kbd> / <kbd>→</kbd> переход по главам · <kbd>B</kbd> закладка · <kbd>T</kbd> смена темы</p>
  </article>`;
}

function buildGlossaryMain() {
  const groupsHtml = GLOSSARY_GROUPS.map(
    (g) => `
    <section class="glossary-group" data-group="${esc(g.key)}">
      <h2>${esc(g.title)}</h2>
      <div class="glossary-grid">
        ${g.items
          .map(
            (item) => `<article id="${esc(item.id)}" class="glossary-card">
          <div class="glossary-card-head">
            <h3>${esc(item.name)}</h3>
            <span class="glossary-role">${esc(item.role)}</span>
          </div>
          <p>${esc(item.desc)}</p>
        </article>`
          )
          .join('')}
      </div>
    </section>`
  ).join('');

  return `
  <div class="container-wide">
    <nav class="chapter-breadcrumb" aria-label="Путь к странице">
      <div class="breadcrumb-path">
        <a href="index.html">Оглавление</a>
        <span aria-hidden="true">/</span>
        <span>Справочник</span>
      </div>
    </nav>

    <header class="chapter-header">
      <p class="chapter-kicker">Справочник издания</p>
      <h1 class="chapter-title">Герои, часть и места</h1>
      <p class="chapter-lead">Действующие лица второй роты, тыловые персонажи, фронтовые встречи и главные пространства романа «На Западном фронте без перемен».</p>
    </header>

    <div class="glossary-controls">
      <input type="search" id="glossary-search" class="search-input" placeholder="Поиск по имени, роли или ключевому слову…" aria-label="Поиск по справочнику" />
      <div class="filter-bar" role="group" aria-label="Фильтр категорий">
        <button type="button" class="filter-chip is-active" data-filter-group="all" aria-pressed="true">Все записи</button>
        <button type="button" class="filter-chip" data-filter-group="company" aria-pressed="false">Одноклассники и рота</button>
        <button type="button" class="filter-chip" data-filter-group="rear" aria-pressed="false">Тыл и командование</button>
        <button type="button" class="filter-chip" data-filter-group="encounters" aria-pressed="false">Встречи на войне</button>
        <button type="button" class="filter-chip" data-filter-group="places" aria-pressed="false">Места и реалии</button>
      </div>
    </div>

    ${groupsHtml}

    <div id="glossary-empty" class="glossary-empty" hidden>По вашему запросу ничего не найдено. Попробуйте другое слово или сбросьте фильтр.</div>
  </div>`;
}

function buildAboutMain() {
  const tocLinks = ABOUT_SECTIONS.map((s) => `<a href="#${esc(s.id)}">${esc(s.title)}</a>`).join('') + '<a href="#timeline">Хронология</a>';

  const sectionsHtml = ABOUT_SECTIONS.map(
    (s) => `
    <section id="${esc(s.id)}" class="about-section">
      <h2>${esc(s.title)}</h2>
      ${s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('\n      ')}
    </section>`
  ).join('');

  const timelineHtml = TIMELINE.map(
    (t) => `<li><span class="timeline-year">${esc(t.year)}</span>${esc(t.text)}</li>`
  ).join('');

  return `
  <article class="container-read">
    <nav class="chapter-breadcrumb" aria-label="Путь к странице">
      <div class="breadcrumb-path">
        <a href="index.html">Оглавление</a>
        <span aria-hidden="true">/</span>
        <span>О романе</span>
      </div>
    </nav>

    <header class="chapter-header">
      <p class="chapter-kicker">Эрих Мария Ремарк · 1929</p>
      <h1 class="chapter-title">О романе «На Западном фронте без перемен»</h1>
      <p class="chapter-lead">Автор, обстоятельства создания, мировой отклик, гонения 1930-х годов и художественные особенности книги.</p>
    </header>

    <nav class="about-toc" aria-label="Разделы статьи">
      ${tocLinks}
    </nav>

    ${sectionsHtml}

    <section id="timeline" class="about-section">
      <h2>Ключевые даты</h2>
      <ul class="timeline-list">
        ${timelineHtml}
      </ul>
    </section>

    <nav class="chapter-nav" aria-label="Переходы">
      <a class="chapter-nav-card" href="index.html">
        <span class="chapter-nav-dir">← К оглавлению</span>
        <span class="chapter-nav-title">Главная страница издания</span>
      </a>
      <a class="chapter-nav-card chapter-nav-card--next" href="glava-01.html">
        <span class="chapter-nav-dir">Начать чтение →</span>
        <span class="chapter-nav-title">Глава 1. Двойной паёк и Кеммерих</span>
      </a>
    </nav>
  </article>`;
}

// Build all pages
fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.mkdirSync(SRC_DIR, { recursive: true });

const fallbackMap = {};

// 1. index.html
const indexMain = buildIndexMain();
const indexHtml = wrapDocument({
  pageId: 'index',
  pageTitle: BOOK_META.title,
  pageHref: 'index.html',
  docTitle: `${BOOK_META.title} — ${BOOK_META.author}`,
  metaDesc: BOOK_META.description,
  mainHtml: indexMain,
  showBookmarkBtn: false,
  isRootIndex: true
});
fs.writeFileSync(path.join(ROOT, 'index.html'), indexHtml, 'utf8');
fallbackMap['index.html'] = {
  pageId: 'index',
  pageTitle: BOOK_META.title,
  docTitle: `${BOOK_META.title} — ${BOOK_META.author}`,
  showBookmarkBtn: false,
  mainHtml: indexMain
};

// 2. 12 Chapters + Afterword
ALL_READING.forEach((ch, idx) => {
  const mainHtml = buildChapterMain(ch, idx);
  const docTitle = `${ch.numberLabel}. ${ch.title} — ${BOOK_META.title}`;
  const html = wrapDocument({
    pageId: ch.id,
    pageTitle: ch.shortTitle,
    pageHref: ch.href,
    docTitle,
    metaDesc: ch.tocDesc,
    mainHtml,
    showBookmarkBtn: true,
    isRootIndex: false
  });
  fs.writeFileSync(path.join(PUBLIC_DIR, ch.href), html, 'utf8');
  fallbackMap[ch.href] = {
    pageId: ch.id,
    pageTitle: ch.shortTitle,
    docTitle,
    showBookmarkBtn: true,
    mainHtml
  };
});

// 3. personazhi.html
const glossaryMain = buildGlossaryMain();
const glossaryHtml = wrapDocument({
  pageId: 'personazhi',
  pageTitle: 'Герои, часть и места',
  pageHref: 'personazhi.html',
  docTitle: `Герои, часть и места — ${BOOK_META.title}`,
  metaDesc: 'Словарь персонажей, частей и фронтовых реалий романа Эриха Марии Ремарка «На Западном фронте без перемен».',
  mainHtml: glossaryMain,
  showBookmarkBtn: false,
  isRootIndex: false
});
fs.writeFileSync(path.join(PUBLIC_DIR, 'personazhi.html'), glossaryHtml, 'utf8');
fallbackMap['personazhi.html'] = {
  pageId: 'personazhi',
  pageTitle: 'Герои, часть и места',
  docTitle: `Герои, часть и места — ${BOOK_META.title}`,
  showBookmarkBtn: false,
  mainHtml: glossaryMain
};

// 4. o-knige.html
const aboutMain = buildAboutMain();
const aboutHtml = wrapDocument({
  pageId: 'o-knige',
  pageTitle: 'О романе',
  pageHref: 'o-knige.html',
  docTitle: `О романе — ${BOOK_META.title}`,
  metaDesc: 'История создания, судьба и поэтика романа Эриха Марии Ремарка «На Западном фронте без перемен».',
  mainHtml: aboutMain,
  showBookmarkBtn: false,
  isRootIndex: false
});
fs.writeFileSync(path.join(PUBLIC_DIR, 'o-knige.html'), aboutHtml, 'utf8');
fallbackMap['o-knige.html'] = {
  pageId: 'o-knige',
  pageTitle: 'О романе',
  docTitle: `О романе — ${BOOK_META.title}`,
  showBookmarkBtn: false,
  mainHtml: aboutMain
};

// 5. Sync src/reader.css from public/assets/reader.css
const cssContent = fs.readFileSync(path.join(PUBLIC_DIR, 'assets', 'reader.css'), 'utf8');
fs.writeFileSync(path.join(SRC_DIR, 'reader.css'), cssContent, 'utf8');

// 6. Emit pure vanilla JS fallback bundle for single-file sandbox environments (about:srcdoc / blob:)
fs.writeFileSync(
  path.join(SRC_DIR, 'pages-fallback.js'),
  `export const FALLBACK_PAGES = ${JSON.stringify(fallbackMap)};\n`,
  'utf8'
);

console.log(`Generated ${Object.keys(fallbackMap).length} pages successfully.`);
