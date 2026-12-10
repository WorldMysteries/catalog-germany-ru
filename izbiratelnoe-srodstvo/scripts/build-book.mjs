import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PART1A } from './data-part1a.mjs';
import { PART1B } from './data-part1b.mjs';
import { PART2A } from './data-part2a.mjs';
import { PART2B } from './data-part2b.mjs';
import { CHARACTERS_GROUPS, DIARY_GROUPS, SYMBOLS, TIMELINE } from './data-extras.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

fs.mkdirSync(PUBLIC_DIR, { recursive: true });

const CHAPTERS = [...PART1A, ...PART1B, ...PART2A, ...PART2B];

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const NO_FLASH_SCRIPT = `<script>(function(){try{var p=JSON.parse(localStorage.getItem('wv_prefs_v1')||'{}');var r=document.documentElement;if(p.theme)r.setAttribute('data-theme',p.theme);if(p.font)r.setAttribute('data-font',p.font);if(p.lh)r.setAttribute('data-lh',p.lh);if(p.width)r.setAttribute('data-width',p.width);var s=[15.5,17,18.5,20.5,22.5];if(typeof p.sizeIdx==='number'&&s[p.sizeIdx])r.style.setProperty('--reader-size',s[p.sizeIdx]+'px');}catch(e){}})();</script>`;

const FONTS_LINKS = `
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,400;1,600&family=Inter:wght@400;500;600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap" rel="stylesheet" />`;

const BRAND_SVG = `<svg class="brand__mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
  <path d="M16 3 L29 16 L16 29 L3 16 Z" stroke="currentColor" stroke-width="1.6"/>
  <circle cx="16" cy="3" r="2.2" fill="currentColor"/>
  <circle cx="16" cy="29" r="2.2" fill="currentColor"/>
  <circle cx="3" cy="16" r="2.2" fill="var(--copper)"/>
  <circle cx="29" cy="16" r="2.2" fill="var(--copper)"/>
  <circle cx="16" cy="16" r="1.8" fill="currentColor"/>
</svg>`;

const ORNAMENT_HTML = `<div class="ornament" aria-hidden="true">
  <svg viewBox="0 0 24 24" fill="none">
    <path d="M12 2 L22 12 L12 22 L2 12 Z" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="2.2" fill="currentColor"/>
  </svg>
</div>`;

function renderAffinityWidget(defaultState = 'initial', titleText = 'Формула избирательного сродства') {
  return `
    <section class="affinity-box" data-affinity-widget data-default-state="${defaultState}" aria-label="${esc(titleText)}">
      <div class="affinity-box__top">
        <div>
          <p class="affinity-box__kicker">Химическая метафора · Часть I, глава 4</p>
          <h3 class="affinity-box__title">${esc(titleText)}</h3>
        </div>
        <div class="filter-pills" role="group" aria-label="Стадии реакции">
          <button type="button" class="pill-btn" data-affinity-state="initial">До встречи</button>
          <button type="button" class="pill-btn" data-affinity-state="eduard">Прогноз Эдуарда</button>
          <button type="button" class="pill-btn" data-affinity-state="actual">В романе</button>
        </div>
      </div>
      <div class="affinity-stage">
        <svg class="affinity-svg" viewBox="0 0 560 252" role="img" aria-label="Схема взаимного притяжения четырёх героев романа: Шарлотта, Эдуард, Капитан и Оттилия">
          <!-- Связи -->
          <line class="affinity-line affinity-line--primary" data-bond="ab" x1="130" y1="76" x2="430" y2="76" />
          <line class="affinity-line affinity-line--copper" data-bond="cd" x1="130" y1="180" x2="430" y2="180" />
          <line class="affinity-line affinity-line--primary" data-bond="ac" x1="130" y1="76" x2="130" y2="180" />
          <line class="affinity-line affinity-line--copper" data-bond="bd" x1="430" y1="76" x2="430" y2="180" />
          <line class="affinity-line affinity-line--primary" data-bond="ad" x1="130" y1="76" x2="430" y2="180" />
          <line class="affinity-line affinity-line--copper" data-bond="bc" x1="430" y1="76" x2="130" y2="180" />

          <!-- Узел A: Шарлотта -->
          <g>
            <circle class="affinity-node-bg" cx="130" cy="76" r="25" />
            <circle class="affinity-node-circle" data-node="a" cx="130" cy="76" r="25" />
            <text class="affinity-letter" x="130" y="76">A</text>
            <text class="affinity-name" x="130" y="22">Шарлотта</text>
            <text class="affinity-role" x="130" y="38">разум и долг</text>
          </g>

          <!-- Узел B: Эдуард -->
          <g>
            <circle class="affinity-node-bg" cx="430" cy="76" r="25" />
            <circle class="affinity-node-circle" data-node="b" cx="430" cy="76" r="25" />
            <text class="affinity-letter" x="430" y="76">B</text>
            <text class="affinity-name" x="430" y="22">Эдуард</text>
            <text class="affinity-role" x="430" y="38">порыв и страсть</text>
          </g>

          <!-- Узел C: Капитан Отто -->
          <g>
            <circle class="affinity-node-bg" cx="130" cy="180" r="25" />
            <circle class="affinity-node-circle" data-node="c" cx="130" cy="180" r="25" />
            <text class="affinity-letter" x="130" y="180">C</text>
            <text class="affinity-name" x="130" y="226">Капитан Отто</text>
            <text class="affinity-role" x="130" y="242">порядок и мера</text>
          </g>

          <!-- Узел D: Оттилия -->
          <g>
            <circle class="affinity-node-bg" cx="430" cy="180" r="25" />
            <circle class="affinity-node-circle" data-node="d" cx="430" cy="180" r="25" />
            <text class="affinity-letter" x="430" y="180">D</text>
            <text class="affinity-name" x="430" y="226">Оттилия</text>
            <text class="affinity-role" x="430" y="242">чуткость и отречение</text>
          </g>
        </svg>
      </div>
      <div class="affinity-formula" data-affinity-formula>A · B  +  C  +  D</div>
      <p class="affinity-caption" data-affinity-caption></p>
    </section>`;
}

function renderLayout({
  page,
  kind = 'page',
  title,
  description,
  dataTitle = '',
  dataKicker = '',
  prevHref = '',
  nextHref = '',
  activeNav = '',
  bodyHtml
}) {
  const navItems = [
    { id: 'toc', href: 'index.html', label: 'Оглавление' },
    { id: 'personazhi', href: 'personazhi.html', label: 'Герои и места' },
    { id: 'dnevnik', href: 'dnevnik.html', label: 'Дневник' },
    { id: 'o-knige', href: 'o-knige.html', label: 'О романе' }
  ];

  const navHtml = navItems
    .map((item) => `<a href="${item.href}"${activeNav === item.id ? ' aria-current="page"' : ''}>${item.label}</a>`)
    .join('\n        ');

  const prevLink = prevHref ? `\n  <link rel="prev" href="${prevHref}" />` : '';
  const nextLink = nextHref ? `\n  <link rel="next" href="${nextHref}" />` : '';

  return `<!doctype html>
<html lang="ru" data-theme="paper">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />${prevLink}${nextLink}
  <link rel="icon" type="image/svg+xml" href="favicon.svg" />
  ${NO_FLASH_SCRIPT}${FONTS_LINKS}
  <link rel="stylesheet" href="styles.css" />
</head>
<body data-page="${esc(page)}" data-kind="${esc(kind)}" data-title="${esc(dataTitle)}" data-kicker="${esc(dataKicker)}">
  <a class="skip-link" href="#main-content">Перейти к тексту</a>
  <div class="progress-ribbon" aria-hidden="true"><div class="progress-ribbon__bar"></div></div>

  <header class="site-header">
    <div class="site-header__inner">
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        <button type="button" class="icon-btn" id="btn-drawer" aria-label="Открыть содержание книги" aria-expanded="false" aria-controls="toc-drawer" title="Содержание (клавиша T)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h11"/></svg>
        </button>
        <a class="brand" href="index.html">
          ${BRAND_SVG}
          <span class="brand__text">
            <span class="brand__title">Избирательное сродство</span>
            <span class="brand__author">Иоганн Вольфганг Гёте · 1809</span>
          </span>
        </a>
      </div>

      <nav class="site-nav" aria-label="Основные разделы">
        ${navHtml}
      </nav>

      <div class="header-tools">
        <button type="button" class="icon-btn" id="btn-search" aria-label="Поиск по изданию" title="Поиск (Ctrl+K или /)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        </button>
        <a class="icon-btn${activeNav === 'zakladki' ? ' is-active' : ''}" href="zakladki.html" aria-label="Закладки и ход чтения" title="Закладки и ход чтения">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M6 4h12v16l-6-4-6 4V4z"/></svg>
          <span class="badge-dot" data-bm-count data-count="0"></span>
        </a>
        <button type="button" class="icon-btn" id="btn-settings" aria-label="Настройки чтения" aria-expanded="false" aria-controls="settings-popover" title="Тема и шрифт">
          <span style="font-family:var(--display-font);font-weight:700;font-size:17px;line-height:1;">Аа</span>
          <span class="icon-btn__label">Вид</span>
        </button>
      </div>
    </div>
  </header>

  <main id="main-content">
    ${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="site-footer__inner">
      <p><strong>«Избирательное сродство»</strong> (<em>Die Wahlverwandtschaften</em>) — Иоганн Вольфганг Гёте, 1809. Многостраничное издание-путеводитель по роману: две части, тридцать шесть глав, избранные страницы дневника Оттилии, словарь героев и мест, послесловие.</p>
      <p>Немецкий оригинал романа находится в общественном достоянии; главы настоящего издания представляют собой подробное редакционное изложение сюжета с ключевыми сценами, комментариями и новыми переводами избранных фрагментов с оригинала 1809 года. Темы оформления, размер шрифта, прогресс чтения и закладки сохраняются в вашем браузере и работают автономно.</p>
      <div class="site-footer__links">
        <a href="index.html">Оглавление</a>
        <a href="chast-1-glava-01.html">Начало чтения</a>
        <a href="personazhi.html">Герои и места</a>
        <a href="dnevnik.html">Из дневника Оттилии</a>
        <a href="posleslovie.html">Послесловие</a>
        <a href="o-knige.html">О романе</a>
        <a href="zakladki.html">Закладки</a>
      </div>
    </div>
  </footer>

  <script src="search-index.js" defer></script>
  <script src="reader.js" defer></script>
</body>
</html>
`;
}

/* ---- 1. Главная страница (index.html) ---- */
function buildIndex() {
  const renderPartList = (partNum) =>
    CHAPTERS.filter((c) => c.part === partNum)
      .map((ch) => {
        const diaryBadge = ch.hasDiary ? '<span class="status-tag status-tag--diary">дневник</span>' : '';
        return `
          <li class="toc-item" data-file="${ch.file}">
            <a class="toc-link" href="${ch.file}">
              <span class="toc-link__num">Гл. ${ch.num}</span>
              <span class="toc-link__body">
                <span class="toc-link__title">${esc(ch.title)}</span>
                <span class="toc-link__desc">${esc(ch.summary)}</span>
              </span>
              <span class="toc-link__meta">${diaryBadge}<span>${esc(ch.readingTime)}</span></span>
            </a>
          </li>`;
      })
      .join('');

  const bodyHtml = `
    <section class="hero">
      <div class="container">
        <div class="hero__grid">
          <div>
            <p class="hero__eyebrow">Иоганн Вольфганг Гёте · Роман · 1809</p>
            <h1 class="hero__title">Избирательное сродство</h1>
            <p class="hero__orig">Die Wahlverwandtschaften</p>
            <p class="hero__lead">Многостраничное издание-путеводитель по третьему роману Гёте: тридцать шесть глав в двух частях — от апрельского питомника и беседы о химическом сродстве до тихого упокоения в расписанной часовне. Словарь героев и мест, афоризмы из дневника Оттилии, послесловие, лента прогресса, закладки с заметками и три темы оформления. Работает автономно в любом браузере.</p>
            <blockquote class="hero__epigraph">
              <p>«Эдуард — так назовём мы богатого барона в полном расцвете сил — провёл лучший час апрельского пополудни в своём питомнике, прививая свежие черенки к молодым деревьям…»</p>
              <cite>Часть первая, глава 1</cite>
            </blockquote>
            <div class="hero__actions">
              <a class="btn btn--primary" href="chast-1-glava-01.html">Начать чтение →</a>
              <a class="btn" href="#toc">К оглавлению</a>
              <a class="btn" href="personazhi.html">Герои и места</a>
            </div>
            <div class="hero__meta">
              <span>2 части · 36 глав</span>
              <span>42 страницы издания</span>
              <span>Веймар, 1809</span>
            </div>
          </div>
          <figure class="bookplate">
            <div class="bookplate__frame">
              <img src="images/cover-estate.jpg" alt="Вид из садового павильона на озеро, замок с террасами и сельскую церковь" />
            </div>
            <figcaption>Поместье барона Эдуарда: вид на замок, озеро и сельскую церковь</figcaption>
          </figure>
        </div>

        <div class="resume-strip" id="resume-strip" hidden>
          <div class="resume-strip__info">
            <span class="resume-strip__label" id="resume-label">Ход чтения</span>
            <span class="resume-strip__title" id="resume-title">Часть первая · Глава 1. Питомник и моховая хижина</span>
          </div>
          <div class="resume-strip__progress">
            <div class="mini-meter" aria-hidden="true"><div class="mini-meter__fill" id="resume-fill"></div></div>
            <span id="resume-count">0 из 36 глав (0%)</span>
            <a class="btn btn--sm btn--primary" id="resume-link" href="chast-1-glava-01.html">Продолжить →</a>
          </div>
        </div>
      </div>
    </section>

    <section class="toc-section" id="toc">
      <div class="container">
        <div class="toc-header">
          <div>
            <h2 class="section-heading">Оглавление</h2>
            <p class="section-sub">Каждая глава открывается на отдельной странице для спокойного чтения</p>
          </div>
          <div class="toc-controls">
            <div class="filter-pills" role="group" aria-label="Фильтр разделов">
              <button type="button" class="pill-btn is-active" data-toc-filter="all" aria-pressed="true">Все</button>
              <button type="button" class="pill-btn" data-toc-filter="part1" aria-pressed="false">Часть I</button>
              <button type="button" class="pill-btn" data-toc-filter="part2" aria-pressed="false">Часть II</button>
              <button type="button" class="pill-btn" data-toc-filter="extra" aria-pressed="false">Приложения</button>
              <button type="button" class="pill-btn" data-toc-filter="bookmarked" aria-pressed="false">С закладкой</button>
            </div>
            <input type="search" class="toc-filter-input" id="toc-filter-input" placeholder="Фильтр по главам…" aria-label="Фильтр по названиям и описаниям глав" />
          </div>
        </div>

        <section class="toc-group" data-group="part1">
          <div class="toc-group__head">
            <h3 class="toc-group__title">Часть первая — от весеннего питомника до ухода на войну</h3>
            <span class="toc-group__meta" id="part-progress-1">18 глав</span>
          </div>
          <ol class="toc-list">${renderPartList(1)}
          </ol>
        </section>

        <section class="toc-group" data-group="part2">
          <div class="toc-group__head">
            <h3 class="toc-group__title">Часть вторая — часовня, дневник Оттилии и развязка</h3>
            <span class="toc-group__meta" id="part-progress-2">18 глав</span>
          </div>
          <ol class="toc-list">${renderPartList(2)}
          </ol>
        </section>

        <section class="toc-group" data-group="extra">
          <div class="toc-group__head">
            <h3 class="toc-group__title">Послесловие и справочный аппарат</h3>
            <span class="toc-group__meta">5 разделов</span>
          </div>
          <div class="apparatus-grid">
            <a class="apparatus-card" href="posleslovie.html">
              <span class="apparatus-card__kicker">Послесловие издания</span>
              <span class="apparatus-card__title">Судьба романа: приём, толкования, наследие</span>
              <span class="apparatus-card__desc">Споры современников 1809 года, прочтение Вальтера Беньямина, термин Макса Вебера, русские переводы и экранизации.</span>
            </a>
            <a class="apparatus-card" href="personazhi.html">
              <span class="apparatus-card__kicker">Словарь и топография</span>
              <span class="apparatus-card__title">Герои и места поместья</span>
              <span class="apparatus-card__desc">Четыре главных героя, окружение и гости, карта ключевых уголков усадьбы и тайна имени «Отто».</span>
            </a>
            <a class="apparatus-card" href="dnevnik.html">
              <span class="apparatus-card__kicker">Антология максим</span>
              <span class="apparatus-card__title">Из дневника Оттилии</span>
              <span class="apparatus-card__desc">Избранные афоризмы и размышления из второй части романа с оригинальными немецкими строками и образом «красной нити».</span>
            </a>
            <a class="apparatus-card" href="o-knige.html">
              <span class="apparatus-card__kicker">История и контекст</span>
              <span class="apparatus-card__title">О романе и его символике</span>
              <span class="apparatus-card__desc">Хронология создания (1799–1809), трактат химика Торберна Бергмана, главные символы и пояснение к настоящему изданию.</span>
            </a>
            <a class="apparatus-card apparatus-card--wide" href="zakladki.html">
              <div>
                <span class="apparatus-card__kicker" style="display:block;margin-bottom:4px;">Личный кабинет читателя</span>
                <span class="apparatus-card__title" style="display:block;margin-bottom:3px;">Закладки и ход чтения</span>
                <span class="apparatus-card__desc">Наглядная карта прочитанных глав, сохранённые фрагменты, заметки на полях и выгрузка в текстовый файл.</span>
              </div>
              <span class="btn btn--sm" style="flex-shrink:0;">Открыть →</span>
            </a>
          </div>
        </section>

        <div class="toc-empty" id="toc-empty" hidden>По выбранному фильтру главы не найдены. Попробуйте изменить запрос или нажать «Все».</div>

        ${renderAffinityWidget('initial', 'Формула сродства: как меняется равновесие в замке')}

        <p class="editorial-note">
          Деление на две части по восемнадцать глав строго соответствует авторской композиции Гёте (1809); заголовки глав — редакционные. Каждая страница содержит подробный литературный пересказ главы, ключевую сцену с комментарием, список действующих лиц и перекрёстные ссылки. Для быстрого перехода между главами используйте стрелки <span class="kbd">←</span> и <span class="kbd">→</span>, для поиска по книге — <span class="kbd">/</span> или <span class="kbd">Ctrl+K</span>, для открытия бокового содержания — <span class="kbd">T</span>.
        </p>
      </div>
    </section>`;

  return renderLayout({
    page: 'index.html',
    kind: 'index',
    title: 'Избирательное сродство — Иоганн Вольфганг Гёте (1809) — многостраничное издание',
    description: 'Многостраничное электронное издание-путеводитель по роману И. В. Гёте «Избирательное сродство» (1809): 36 глав в двух частях, дневник Оттилии, словарь героев и мест, закладки и три темы чтения.',
    activeNav: 'toc',
    bodyHtml
  });
}

/* ---- 2. Страницы 36 глав ---- */
function buildChapter(ch, idx) {
  const prev = idx > 0 ? CHAPTERS[idx - 1] : null;
  const next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
  const partLabel = ch.part === 1 ? 'Часть первая' : 'Часть вторая';
  const kicker = `${partLabel} · Глава ${ch.num}`;

  const figHtml = ch.image
    ? `<figure class="bookplate chapter-figure">
        <div class="bookplate__frame">
          <img src="${esc(ch.image.src)}" alt="${esc(ch.image.alt)}" loading="eager" />
        </div>
        <figcaption>${esc(ch.image.caption)}</figcaption>
      </figure>`
    : '';

  const parasHtml = ch.paragraphs
    .map((text, i) => `<p id="p-${i + 1}"${i === 0 ? ' class="has-dropcap"' : ''}>${esc(text)}</p>`)
    .join('\n          ');

  const affinityHtml = ch.showAffinity
    ? renderAffinityWidget('eduard', 'Схема реакции A–B и C–D')
    : '';

  const quoteOrig = ch.quote.de
    ? `\n          <p class="key-scene__orig" lang="de">${esc(ch.quote.de)}</p>`
    : '';

  const quoteHtml = `
        <aside class="key-scene" aria-label="Ключевой фрагмент главы">
          <p class="key-scene__label">${ch.quote.de ? 'Ключевая цитата и сцена' : 'Ключевая сцена главы'}</p>
          <blockquote>${esc(ch.quote.ru)}</blockquote>${quoteOrig}
          <p class="key-scene__note">${esc(ch.quote.note)}</p>
        </aside>`;

  const diaryHtml =
    ch.diary && ch.diary.length
      ? `
        <aside class="diary-inset" aria-label="Из дневника Оттилии">
          <p class="diary-inset__label">
            <span>Из дневника Оттилии</span>
            <a href="dnevnik.html">Все записи →</a>
          </p>
          ${ch.diary.map((d) => `<p>${esc(d)}</p>`).join('\n          ')}
        </aside>`
      : '';

  const motifsHtml = ch.motifs
    .map((m) => `<span class="tag-chip">${esc(m)}</span>`)
    .join('\n            ');

  const charsHtml = ch.characters
    .map((c) => `<a class="tag-chip" href="personazhi.html#${esc(c.id)}">${esc(c.label)}</a>`)
    .join('\n            ');

  const prevCard = prev
    ? `<a class="pager-card" href="${prev.file}" rel="prev">
        <span class="pager-card__dir">← Предыдущая · ${prev.part === 1 ? 'I' : 'II'}, ${prev.num}</span>
        <span class="pager-card__title">${esc(prev.title)}</span>
      </a>`
    : `<a class="pager-card" href="index.html">
        <span class="pager-card__dir">← К началу</span>
        <span class="pager-card__title">Титул и оглавление</span>
      </a>`;

  const nextCard = next
    ? `<a class="pager-card pager-card--next" href="${next.file}" rel="next">
        <span class="pager-card__dir">Следующая · ${next.part === 1 ? 'I' : 'II'}, ${next.num} →</span>
        <span class="pager-card__title">${esc(next.title)}</span>
      </a>`
    : `<a class="pager-card pager-card--next" href="posleslovie.html" rel="next">
        <span class="pager-card__dir">Далее →</span>
        <span class="pager-card__title">Послесловие: судьба романа</span>
      </a>`;

  const bodyHtml = `
    <article class="reading-shell">
      <div class="reading-column">
        <nav class="chapter-crumbs" aria-label="Путь по книге">
          <span class="chapter-crumbs__path">
            <a href="index.html">Оглавление</a>
            <span class="chapter-crumbs__sep">/</span>
            <span>${partLabel}</span>
            <span class="chapter-crumbs__sep">/</span>
            <span>Глава ${ch.num} из 18</span>
          </span>
          <span class="chapter-crumbs__time">~${esc(ch.readingTime)} чтения · ${idx + 1} / 36</span>
        </nav>

        <header class="chapter-header">
          <p class="chapter-header__kicker">${kicker}</p>
          <h1 class="chapter-header__title">${esc(ch.title)}</h1>
          <p class="chapter-header__subtitle">${esc(ch.summary)}</p>
          <div class="chapter-toolbar">
            <button type="button" class="btn btn--sm" data-toggle-chapter-bm aria-pressed="false">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 4h12v16l-6-4-6 4V4z"/></svg>
              В закладки
            </button>
            <button type="button" class="btn btn--sm" data-toggle-focus aria-pressed="false">Режим чтения</button>
          </div>
        </header>

        ${figHtml}

        <div class="prose">
          ${parasHtml}
        </div>

        ${affinityHtml}
        ${quoteHtml}
        ${diaryHtml}

        ${ORNAMENT_HTML}

        <section class="chapter-commentary" aria-label="Комментарий и мотивы">
          <h2 class="chapter-commentary__title">Комментарий и переклички</h2>
          <p>${esc(ch.commentary)}</p>
          <div class="motifs-row">
            <span class="motifs-row__label">Мотивы:</span>
            ${motifsHtml}
          </div>
          <div class="motifs-row">
            <span class="motifs-row__label">Герои и места:</span>
            ${charsHtml}
          </div>
        </section>

        <div class="chapter-end-actions">
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn--sm" data-toggle-read aria-pressed="false">Отметить прочитанной</button>
            <button type="button" class="btn btn--sm" data-toggle-chapter-bm aria-pressed="false">В закладки</button>
          </div>
          <span class="chapter-end-actions__hint">Листание: <span class="kbd">←</span> / <span class="kbd">→</span></span>
        </div>

        <nav class="chapter-pager" aria-label="Переход между главами">
          ${prevCard}
          ${nextCard}
        </nav>
      </div>
    </article>`;

  return renderLayout({
    page: ch.file,
    kind: 'chapter',
    title: `${ch.title} — ${partLabel}, глава ${ch.num} — Избирательное сродство — Гёте`,
    description: ch.summary,
    dataTitle: ch.title,
    dataKicker: kicker,
    prevHref: prev ? prev.file : 'index.html',
    nextHref: next ? next.file : 'posleslovie.html',
    bodyHtml
  });
}

/* ---- 3. Герои и места (personazhi.html) ---- */
function buildPersonazhi() {
  const groupsHtml = CHARACTERS_GROUPS.map((g) => {
    const cards = g.items
      .map(
        (it) => `
          <article class="glossary-card" id="${esc(it.id)}">
            <div class="glossary-card__head">
              <h3 class="glossary-card__name">${esc(it.name)}</h3>
              <span class="glossary-card__role">${esc(it.role)}</span>
            </div>
            <p class="glossary-card__text">${esc(it.text)}</p>
            <div class="glossary-card__links">
              ${it.links.map((l) => `<a class="tag-chip" href="${l.href}">Гл. ${esc(l.label)}</a>`).join('\n              ')}
            </div>
          </article>`
      )
      .join('');
    return `
      <section class="glossary-section" id="${esc(g.id)}">
        <h2>${esc(g.title)}</h2>
        <div class="glossary-grid">${cards}
        </div>
      </section>`;
  }).join('');

  const bodyHtml = `
    <div class="container" style="padding-bottom:56px;">
      <header class="page-hero">
        <p class="page-hero__kicker">Справочный раздел</p>
        <h1 class="page-hero__title">Герои и места</h1>
        <p class="page-hero__lead">Словарь действующих лиц и ключевых пространств поместья с прямыми переходами к главам, в которых они играют решающую роль.</p>
      </header>

      <section class="glossary-section" aria-label="Созвездие имени Отто">
        <h2>Тайное созвездие имени «Отто»</h2>
        <p style="font-size:15.5px;color:var(--ink-secondary);max-width:72ch;margin:0 0 10px;">
          Одно из самых тонких поэтических изобретений Гёте — звуковая связь между именами всех главных участников драмы. Имя <em>Отто</em> (палиндром, читающийся одинаково в обе стороны) скрыто или прямо присутствует в каждом из них:
        </p>
        <div class="otto-grid">
          <div class="otto-tile">
            <div class="otto-tile__name"><mark>Отто</mark></div>
            <div class="otto-tile__sub">крестильное имя Эдуарда</div>
          </div>
          <div class="otto-tile">
            <div class="otto-tile__name"><mark>Отто</mark></div>
            <div class="otto-tile__sub">капитан, друг юности</div>
          </div>
          <div class="otto-tile">
            <div class="otto-tile__name">Шарл<mark>отт</mark>а</div>
            <div class="otto-tile__sub">Charl<em>ott</em>e</div>
          </div>
          <div class="otto-tile">
            <div class="otto-tile__name"><mark>Отт</mark>илия</div>
            <div class="otto-tile__sub"><em>Ott</em>ilie</div>
          </div>
          <div class="otto-tile">
            <div class="otto-tile__name"><mark>Отто</mark></div>
            <div class="otto-tile__sub">сын Шарлотты и Эдуарда</div>
          </div>
        </div>
      </section>

      ${renderAffinityWidget('actual', 'Схема взаимных притяжений в романе')}

      ${groupsHtml}

      <p class="editorial-note">Имена, прозвища и детали биографий сверены с немецким оригиналом романа <em>Die Wahlverwandtschaften</em> (1809).</p>
    </div>`;

  return renderLayout({
    page: 'personazhi.html',
    title: 'Герои и места — Избирательное сродство — Гёте',
    description: 'Словарь персонажей и топография усадьбы в романе И. В. Гёте «Избирательное сродство» (1809): Эдуард, Шарлотта, капитан Отто, Оттилия, Митлер, Люциана и другие.',
    activeNav: 'personazhi',
    bodyHtml
  });
}

/* ---- 4. Из дневника Оттилии (dnevnik.html) ---- */
function buildDnevnik() {
  const groupsHtml = DIARY_GROUPS.map(
    (g) => `
      <section class="aphorism-group">
        <div class="aphorism-group__head">
          <h2 class="aphorism-group__title">${esc(g.chapter)} — ${esc(g.theme)}</h2>
          <a class="aphorism-group__link" href="${g.file}">Читать главу →</a>
        </div>
        ${g.items
          .map(
            (it) => `
          <div class="aphorism-card">
            <p>${esc(it.ru)}</p>
            ${it.de ? `<span class="aphorism-card__orig" lang="de">${esc(it.de)}</span>` : ''}
          </div>`
          )
          .join('')}
      </section>`
  ).join('');

  const bodyHtml = `
    <article class="reading-shell">
      <div class="reading-column">
        <header class="page-hero" style="padding-top:8px;">
          <p class="page-hero__kicker">Антология · Aus Ottiliens Tagebuche</p>
          <h1 class="page-hero__title">Из дневника Оттилии</h1>
          <p class="page-hero__lead">Во второй части романа (главы 2, 3, 4, 5, 7 и 9) Гёте вводит выдержки из дневника Оттилии — тихие наблюдения и отточенные афоризмы, сквозь которые, как красная нить в канатах британского флота, проходит её любовь к Эдуарду.</p>
        </header>

        <figure class="bookplate chapter-figure">
          <div class="bookplate__frame">
            <img src="images/chapel-asters.jpg" alt="Интерьер готической часовни с горящей лампадой и осенними астрами" />
          </div>
          <figcaption>Тишина обновлённой часовни и осенние астры — мир раздумий Оттилии</figcaption>
        </figure>

        ${groupsHtml}

        <p class="editorial-note">Многие афоризмы из дневника Оттилии Гёте впоследствии включил в своё собрание «Максимы и рефлексии». В настоящем разделе приведены оригинальные немецкие строки издания 1809 года с новым редакционным переводом на русский язык.</p>
      </div>
    </article>`;

  return renderLayout({
    page: 'dnevnik.html',
    title: 'Из дневника Оттилии — Избирательное сродство — Гёте',
    description: 'Избранные афоризмы и размышления из дневника Оттилии во второй части романа И. В. Гёте «Избирательное сродство» с немецким оригиналом.',
    activeNav: 'dnevnik',
    bodyHtml
  });
}

/* ---- 5. Послесловие (posleslovie.html) ---- */
function buildPosleslovie() {
  const bodyHtml = `
    <article class="reading-shell">
      <div class="reading-column">
        <nav class="chapter-crumbs" aria-label="Путь по книге">
          <span class="chapter-crumbs__path">
            <a href="index.html">Оглавление</a>
            <span class="chapter-crumbs__sep">/</span>
            <span>Послесловие</span>
          </span>
          <span class="chapter-crumbs__time">~5 мин чтения</span>
        </nav>

        <header class="chapter-header">
          <p class="chapter-header__kicker">Послесловие издания</p>
          <h1 class="chapter-header__title">Судьба романа: приём, толкования, наследие</h1>
          <p class="chapter-header__subtitle">Как «Избирательное сродство» вызвало бурю в 1809 году, вошло в философию и социологию и стало одним из самых загадочных романов европейской классики.</p>
        </header>

        <figure class="bookplate chapter-figure">
          <div class="bookplate__frame">
            <img src="images/part2-lake.jpg" alt="Тихое озеро с лодкой под платанами в сумерках" />
          </div>
          <figcaption>Элегический мир «Избирательного сродства» — на грани веймарского классицизма и романтизма</figcaption>
        </figure>

        <div class="prose">
          <section class="essay-section">
            <h2>Первый приём и споры современников</h2>
            <p class="has-dropcap">Когда в октябре 1809 года издательство Котты выпустило два изящных томика «Избирательного сродства», книга мгновенно вызвала в Германии яростный спор. Одни читатели и критики обвинили шестидесятилетнего Гёте в безнравственности и подрыве устоев брака — особенно возмутила пуристов знаменитая сцена «духовной измены» в одиннадцатой главе первой части. Другие, напротив, упрекали автора в чрезмерной строгости, холодности и мистическом финале с почитанием Оттилии как святой.</p>
            <p>Сам Гёте относился к этому роману с особой, почти трепетной любовью. В беседах с Эккерманом он признавался, что в книге «нет ни одной строки, которая не была бы пережита», но при этом «нет ни одной, которая была бы передана буквально так, как была пережита». А в письме к композитору Карлу Фридриху Цельтеру он описал атмосферу романа как «воздушную фату, лёгкую и всё же непроницаемую». Замечательно, что среди первых восторженных читателей оказались Вильгельм фон Гумбольдт, Ахим фон Арним и Беттина Брентано, угадавшие в книге рождение нового психологического романа.</p>
          </section>

          <section class="essay-section">
            <h2>От Вальтера Беньямина до Томаса Манна</h2>
            <p>На протяжении XIX века «Избирательное сродство» оставалось в тени более популярного «Вертера» и «Вильгельма Мейстера», однако в XX столетии его значение стремительно выросло. Поворотным моментом стало знаменитое эссе философа Вальтера Беньямина <em>«“Избирательное сродство” Гёте»</em> (написано в 1919–1922 годах, опубликовано Гуго фон Гофмансталем в 1924–1925 годах). Беньямин прочитал роман не как простую любовную драму и не как проповедь о браке, а как трагедию «мифического рока», в которой за внешней красотой и благообразием усадебного мира проступает таинственная власть вины, молчания и надежды.</p>
            <p>Высоко ценил роман и Томас Манн, называвший его «самым смелым, самым тонким и самым совершенным по композиции» прозаическим творением Гёте. Исследователи не раз отмечали музыкальную, почти квартетную структуру книги: две симметричные части по восемнадцать глав, четыре голоса (A, B, C, D), система лейтмотивов и зеркальных сцен — от двух дней рождения и двух прогулок по озеру до двух сцен с чтением через плечо.</p>
          </section>

          <section class="essay-section">
            <h2>Термин в науке, философии и языке</h2>
            <p>Благодаря роману Гёте устаревшее химическое понятие XVIII века обрело новую жизнь далеко за пределами литературы. В начале XX века немецкий социолог Макс Вебер сделал термин «избирательное сродство» (<em>Wahlverwandtschaft</em>) одним из ключевых инструментов своей теории культуры, использовав его, в частности, в работе «Протестантская этика и дух капитализма» для описания внутреннего тяготения между религиозными идеями и хозяйственными формами.</p>
            <p>Не менее прочно вошло в европейские языки — и в русский в том числе — выражение «проходить красной нитью», введённое Гёте во второй главе второй части при описании дневника Оттилии. А само словосочетание «избирательное сродство» стало крылатым обозначением глубокого, необъяснимого духовного родства.</p>
          </section>

          <section class="essay-section">
            <h2>Русская судьба и экранизации</h2>
            <p>В России роман впервые стал известен в XIX веке и выходил под разными заглавиями — «Сродство душ», «Родство по выбору», «Родственные натуры» (под этим названием в 1952 году вышел классический перевод Андрея Фёдорова, позднее переизданный в 1978 году в десятитомном собрании сочинений Гёте уже под точным заглавием «Избирательное сродство»). Мотивы романа — тема супружеской измены, природного влечения и нравственного долга — не раз сопоставлялись критиками с «Анной Карениной» Льва Толстого и «Эффи Брист» Теодора Фонтане.</p>
            <p>Начиная с 1970-х годов роман неоднократно переносили на экран. Самой известной экранизацией стала итало-французская драма братьев Паоло и Витторио Тавиани <em>«Избирательное сродство»</em> (<em>Le affinità elettive</em>, 1996), перенёсшая действие в тосканское поместье начала XIX века (с Изабель Юппер в роли Шарлотты, Фабрицио Бентивольо — Эдуарда, Жан-Югом Англадом — капитана и Мари Жиллен — Оттилии). Существует также известная картина Рене Магритта «Избирательное сродство» (1933), вдохновлённая названием романа.</p>
          </section>
        </div>

        ${ORNAMENT_HTML}

        <nav class="chapter-pager" aria-label="Переход между разделами">
          <a class="pager-card" href="chast-2-glava-18.html" rel="prev">
            <span class="pager-card__dir">← Предыдущая страница</span>
            <span class="pager-card__title">Часть II, глава 18. Покой в часовне</span>
          </a>
          <a class="pager-card pager-card--next" href="o-knige.html" rel="next">
            <span class="pager-card__dir">Далее →</span>
            <span class="pager-card__title">О романе и его символике</span>
          </a>
        </nav>
      </div>
    </article>`;

  return renderLayout({
    page: 'posleslovie.html',
    title: 'Послесловие: судьба романа — Избирательное сродство — Гёте',
    description: 'Послесловие к роману И. В. Гёте «Избирательное сродство»: приём современников, эссе Вальтера Беньямина, социология Макса Вебера, русские переводы и экранизации.',
    prevHref: 'chast-2-glava-18.html',
    nextHref: 'o-knige.html',
    bodyHtml
  });
}

/* ---- 6. О романе (o-knige.html) ---- */
function buildOKnige() {
  const timelineHtml = TIMELINE.map(
    (t) => `<li><strong>${esc(t.year)}</strong> ${esc(t.text)}</li>`
  ).join('\n          ');

  const symbolsHtml = SYMBOLS.map(
    (s) => `
          <div class="glossary-card">
            <h3 class="glossary-card__name" style="font-size:1.25rem;">${esc(s.name)}</h3>
            <p class="glossary-card__text">${esc(s.text)}</p>
          </div>`
  ).join('');

  const bodyHtml = `
    <article class="reading-shell">
      <div class="reading-column">
        <header class="page-hero" style="padding-top:8px;">
          <p class="page-hero__kicker">История создания и поэтика</p>
          <h1 class="page-hero__title">О романе</h1>
          <p class="page-hero__lead">Об авторе, замысле 1808–1809 годов, естественно-научном источнике заглавия, системе символов и устройстве этого издания.</p>
        </header>

        <section class="essay-section">
          <h2>Автор</h2>
          <p>Иоганн Вольфганг фон Гёте (1749, Франкфурт-на-Майне — 1832, Веймар) — поэт, драматург, романист, мыслитель и естествоиспытатель, ключевая фигура веймарского классицизма и всей европейской литературы Нового времени. Наряду с «Фаустом», лирикой и романами Гёте всю жизнь занимался ботаникой, оптикой, геологией и химией; именно на пересечении поэзии и науки о природе родилось «Избирательное сродство» — его третий роман.</p>
        </section>

        <section class="essay-section">
          <h2>Создание и хронология</h2>
          <p>Первоначально «Избирательное сродство» задумывалось как короткая вставная новелла для романа «Годы странствий Вильгельма Мейстера». Однако, по собственному признанию Гёте, содержание оказалось «слишком значительным и слишком захватывающим, чтобы можно было так легко от него отделаться». Биографы также отмечают, что в образе Оттилии отразилось позднее, глубокое и сдержанное чувство поэта к юной Минне Херцлиб из Йены.</p>
          <ul class="timeline">
            ${timelineHtml}
          </ul>
        </section>

        <section class="essay-section">
          <h2>Химическая метафора и эпоха</h2>
          <p>Заглавие романа восходит к латинскому трактату шведского химика Торберна Бергмана <em>«De attractionibus electivis»</em> (1775). В химии XVIII века этим понятием описывали реакции обмена, при которых одно вещество покидает прежнее соединение ради более тесного союза с другим — так, словно неодушевлённая материя обладает собственной волей и выбором. В романе Гёте этот образ сталкивается с острым общественным вопросом эпохи — реформой брачного права и спорами о свободе чувства и нерасторжимости семьи после принятия Прусского земского уложения 1794 года и наполеоновских войн.</p>
        </section>

        <section class="essay-section">
          <h2>Ключевые символы романа</h2>
          <div class="glossary-grid" style="margin-top:14px;">${symbolsHtml}
          </div>
        </section>

        <section class="essay-section">
          <h2>Об этом издании</h2>
          <p>Перед вами многостраничное электронное издание-путеводитель, включающее все тридцать шесть глав романа (две части по восемнадцать глав), послесловие, словарь героев и мест, подборку записей из дневника Оттилии и страницу личных закладок. Заголовки глав — редакционные (в оригинале главы имеют только порядковые номера).</p>
          <p>Немецкий оригинал 1809 года находится в общественном достоянии; страницы глав содержат подробный редакционный пересказ, ключевые сцены с комментариями и свежие переводы отдельных цитат с немецкого оригинала, а не полный текст существующих русских переводов. Издание работает автономно: выбранная тема оформления («Бумага», «Сепия» или «Ночь»), размер и гарнитура шрифта, отметки о прочитанных главах и закладки с заметками сохраняются локально на вашем устройстве.</p>
        </section>
      </div>
    </article>`;

  return renderLayout({
    page: 'o-knige.html',
    title: 'О романе — Избирательное сродство — Гёте',
    description: 'История создания романа И. В. Гёте «Избирательное сродство» (1809), хронология, химическая теория Торберна Бергмана, символика и сведения об издании.',
    activeNav: 'o-knige',
    prevHref: 'posleslovie.html',
    bodyHtml
  });
}

/* ---- 7. Закладки и ход чтения (zakladki.html) ---- */
function buildZakladki() {
  const bodyHtml = `
    <div class="container" style="padding-bottom:60px;max-width:880px;">
      <header class="page-hero">
        <p class="page-hero__kicker">Личный кабинет читателя</p>
        <h1 class="page-hero__title">Закладки и ход чтения</h1>
        <p class="page-hero__lead">Здесь собраны ваши отметки о прочитанных главах, закладки на отдельные абзацы и заметки на полях. Все данные хранятся только в вашем браузере.</p>
      </header>

      <div class="stats-cards">
        <div class="stat-card">
          <div class="stat-card__num" id="stat-read">0 / 36</div>
          <div class="stat-card__label">прочитано глав</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__num" id="stat-pct">0%</div>
          <div class="stat-card__label">общий прогресс книги</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__num" id="stat-bm">0</div>
          <div class="stat-card__label">сохранено закладок</div>
        </div>
      </div>

      <section class="glossary-section">
        <h2>Карта глав</h2>
        <p style="font-family:var(--ui-font);font-size:12.5px;color:var(--ink-muted);margin:0 0 6px;">Часть первая (главы 1–18)</p>
        <div class="progress-grid" id="grid-part-1"></div>
        <p style="font-family:var(--ui-font);font-size:12.5px;color:var(--ink-muted);margin:14px 0 6px;">Часть вторая (главы 1–18)</p>
        <div class="progress-grid" id="grid-part-2"></div>
        <p style="font-family:var(--ui-font);font-size:12px;color:var(--ink-muted);margin:6px 0 0;">Закрашенные ячейки — прочитанные главы; нижняя медная полоска — главы с закладками. Нажмите на номер, чтобы перейти к главе.</p>
      </section>

      <section class="glossary-section">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--rule);padding-bottom:8px;margin-bottom:16px;">
          <h2 style="border:none;padding:0;margin:0;">Сохранённые закладки и заметки</h2>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn--sm" id="btn-export-bm">Сохранить заметки (.txt)</button>
            <button type="button" class="btn btn--sm" id="btn-clear-progress">Сбросить прогресс чтения</button>
          </div>
        </div>
        <div class="saved-list" id="bookmarks-list"></div>
      </section>
    </div>`;

  return renderLayout({
    page: 'zakladki.html',
    title: 'Закладки и ход чтения — Избирательное сродство — Гёте',
    description: 'Ваши сохранённые закладки, заметки на полях и прогресс чтения романа И. В. Гёте «Избирательное сродство».',
    activeNav: 'zakladki',
    bodyHtml
  });
}

/* ---- 8. Поисковый индекс (public/search-index.js) ---- */
function buildSearchIndex() {
  const chapters = CHAPTERS.map((c) => ({
    part: c.part,
    num: c.num,
    file: c.file,
    shortTitle: c.title
  }));

  const docs = [];

  CHAPTERS.forEach((c) => {
    const partLabel = c.part === 1 ? 'Часть первая' : 'Часть вторая';
    const parts = [
      c.summary,
      ...c.paragraphs,
      c.quote.ru,
      ...(c.diary || []),
      c.commentary,
      c.motifs.join(', ')
    ];
    docs.push({
      url: c.file,
      kicker: `${partLabel} · Глава ${c.num}`,
      title: c.title,
      text: parts.join(' ')
    });
  });

  CHARACTERS_GROUPS.forEach((g) => {
    g.items.forEach((it) => {
      docs.push({
        url: `personazhi.html#${it.id}`,
        kicker: `Герои и места · ${g.title}`,
        title: `${it.name} (${it.role})`,
        text: it.text
      });
    });
  });

  DIARY_GROUPS.forEach((g) => {
    g.items.forEach((it) => {
      docs.push({
        url: 'dnevnik.html',
        kicker: `Из дневника Оттилии · ${g.chapter}`,
        title: g.theme,
        text: `${it.ru} ${it.de || ''}`
      });
    });
  });

  docs.push({
    url: 'posleslovie.html',
    kicker: 'Послесловие издания',
    title: 'Судьба романа: приём, толкования, наследие',
    text: 'Первый приём 1809 года, Эккерман, Цельтер, Вальтер Беньямин, Томас Манн, Макс Вебер, протестантская этика, красная нить, русские переводы, Андрей Фёдоров, Родственные натуры, братья Тавиани, Рене Магритт.'
  });

  docs.push({
    url: 'o-knige.html',
    kicker: 'История и контекст',
    title: 'О романе и его символике',
    text: 'Иоганн Вольфганг фон Гёте, Веймар, Карлсбад, Минна Херцлиб, Торберн Бергман, De attractionibus electivis, Прусское земское уложение 1794, Котта, бокал E и O, платаны, сундук, осенние астры.'
  });

  return 'window.WV_INDEX = ' + JSON.stringify({ chapters, docs }) + ';\n';
}

/* ---- Запись всех файлов ---- */
fs.writeFileSync(path.join(ROOT, 'index.html'), buildIndex(), 'utf8');

CHAPTERS.forEach((ch, idx) => {
  fs.writeFileSync(path.join(PUBLIC_DIR, ch.file), buildChapter(ch, idx), 'utf8');
});

fs.writeFileSync(path.join(PUBLIC_DIR, 'personazhi.html'), buildPersonazhi(), 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, 'dnevnik.html'), buildDnevnik(), 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, 'posleslovie.html'), buildPosleslovie(), 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, 'o-knige.html'), buildOKnige(), 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, 'zakladki.html'), buildZakladki(), 'utf8');
fs.writeFileSync(path.join(PUBLIC_DIR, 'search-index.js'), buildSearchIndex(), 'utf8');

console.log(`Generated ${1 + CHAPTERS.length + 5} static .html pages and public/search-index.js`);
