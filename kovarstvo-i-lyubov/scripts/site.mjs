#!/usr/bin/env node
/* ==========================================================================
   Сборка читательского издания «Коварство и любовь».
   Читает content/play.json и scripts/editorial.mjs, записывает:
     • index.html в корень проекта (титульная страница);
     • страницы явлений и статей — в public/.
   ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTS, SCENES, PEOPLE, MINOR, GLOSSARY } from './editorial.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '..');
const PUBLIC = path.join(ROOT, 'public');

/* ------------------------------ утилиты ------------------------------ */
const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ORD = { 1: 'первое', 2: 'второе', 3: 'третье', 4: 'четвертое', 5: 'пятое', 6: 'шестое', 7: 'седьмое', 8: 'восьмое', 9: 'девятое' };
const ACT_ADJ = { 1: 'первое', 2: 'второе', 3: 'третье', 4: 'четвертое', 5: 'пятое' };

const F = {
  index: 'index.html',
  about: 'o-piesie.html',
  people: 'geroi.html',
  after: 'posleslovie.html',
  edition: 'ob-izdanii.html',
};

/* Явные поправки к тексту перевода (опечатки распознавания и описки издания) */
const TEXT_FIXES = [
  ['рассчете', 'расчёте'],
  ['рассчеты', 'расчёты'],
  ['отравилось в Америку', 'отправилось в Америку'],
  ['Входить леди и Софи', 'Входит леди и Софи'],
  ['стоить в оцепенении', 'стоит в оцепенении'],
  ['она приходить в себя', 'она приходит в себя'],
];

const applyFixes = (s) => TEXT_FIXES.reduce((acc, pair) => acc.split(pair[0]).join(pair[1]), s);

const fixStrings = (value) => {
  if (typeof value === 'string') return applyFixes(value);
  if (Array.isArray(value)) return value.map(fixStrings);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) out[key] = fixStrings(value[key]);
    return out;
  }
  return value;
};

const book = fixStrings(JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'play.json'), 'utf8')));

const SPEAKER_NAMES = {
  'Президент': 'Президент',
  'Фердинанд': 'Фердинанд',
  'Вурм': 'Вурм',
  'Луиза': 'Луиза',
  'Миллер': 'Миллер',
  'Жена': 'Госпожа Миллер',
  'Леди': 'Леди Мильфорд',
  'Софи': 'Софи',
  'Гофмаршал': 'Гофмаршал',
  'Камердинер': 'Камердинер',
  'Слуга': 'Слуга',
  'Слуги': 'Слуги',
  'Все слуги': 'Все слуги',
  'Полицейские': 'Полицейские',
  'Полицейский': 'Полицейский',
  'Голоса': 'Голоса',
  'Несколько голосов': 'Несколько голосов',
};

const ICON_MARK = `<svg class="brand-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.6c1.6 3.3 4.5 4.8 8 5.2-2.1 2-3.5 4.2-4 7.7L12 12.7 8 15.5c-.5-3.5-1.9-5.7-4-7.7 3.5-.4 6.4-1.9 8-5.2Z"/><path d="M12 12.7v7.9M8.7 19h6.6"/></svg>`;
const ICON_BOOKMARK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h10a1 1 0 0 1 1 1v14l-6-4-6 4v-14a1 1 0 0 1 1-1Z"/></svg>`;
const ICON_TOC = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h9"/></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
const ICON_ARROW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;

const FAVICON =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#8d2c28"/><text x="32" y="46" font-family="Georgia, serif" font-size="40" font-weight="700" fill="#fff8ee" text-anchor="middle">\u041a</text></svg>'
  );

const PREFS_BOOT =
  "(function(){try{var p=JSON.parse(localStorage.getItem('ku-l:prefs')||'{}');var d=document.documentElement;if(p&&p.theme)d.setAttribute('data-theme',p.theme);if(p&&p.size)d.setAttribute('data-size',p.size);if(p&&p.width)d.setAttribute('data-width',p.width);}catch(e){}})();";

const THEME_LABELS = { paper: 'Светлая', sepia: 'Сепия', night: 'Ночная' };

/* --------------------------- данные о явлениях --------------------------- */
const PLACE_DROP = new Set([
  'комната музыканта',
  'зала президента',
  'зала во дворце леди мильфорд',
  'комната в квартире миллера',
  'комната музыканта. сумерки',
]);
const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim().replace(/\.$/, '');

const scenePages = [];
book.acts.forEach((act) => {
  const actMeta = ACTS[act.number];
  if (!actMeta) throw new Error(`Нет редакционных данных для действия ${act.number}`);
  act.scenes.forEach((scene) => {
    const meta = SCENES[scene.id];
    if (!meta) throw new Error(`Нет редакционных данных для явления ${scene.id}`);
    const setting = (scene.setting || []).filter((part) => !PLACE_DROP.has(norm(part)));
    const plain = scene.cues.filter((c) => c.who !== '__stage__').flatMap((c) => c.paras).join(' ');
    const words = (plain.match(/[А-Яа-яЁёA-Za-z]+/g) || []).length;
    const minutes = Math.max(1, Math.round(words / 175));
    scenePages.push({
      file: `act-${scene.id}.html`,
      id: scene.id,
      act: act.number,
      number: scene.number,
      title: meta.title,
      blurb: meta.blurb,
      place: meta.place || actMeta.place,
      minutes,
      words,
      setting,
      scene,
      meta,
      actMeta,
    });
  });
});

/* проверка полноты редакционных данных */
const used = new Set(scenePages.map((p) => p.id));
for (const key of Object.keys(SCENES)) {
  if (!used.has(key)) throw new Error(`Редакционные данные для явления ${key} не используются`);
}

const sceneByFile = new Map(scenePages.map((p) => [p.file, p]));
const firstSceneOfAct = new Map();
for (const p of scenePages) if (!firstSceneOfAct.has(p.act)) firstSceneOfAct.set(p.act, p);
const lastScene = scenePages[scenePages.length - 1];

/* --------------------------- общие компоненты --------------------------- */
function topbar(mid, opts = {}) {
  return `<header class="topbar">
  <a class="brand" href="${F.index}" aria-label="Коварство и любовь — к титульной странице">
    ${ICON_MARK}
    <span class="brand-text"><span class="brand-name">Коварство и любовь</span><span class="brand-sub">Фридрих Шиллер</span></span>
  </a>
  <p class="topbar-mid">${esc(mid)}</p>
  <nav class="topbar-actions" aria-label="Управление чтением">
    ${
      opts.bookmark
        ? `<button class="ibtn" type="button" data-bookmark aria-pressed="false" aria-label="Добавить закладку на эту страницу" title="Добавить закладку">${ICON_BOOKMARK}<span class="ibtn-dot"></span></button>`
        : ''
    }
    <button class="ibtn" type="button" data-open="toc" aria-haspopup="dialog" aria-label="Открыть оглавление" title="Оглавление">${ICON_TOC}</button>
    <button class="ibtn" type="button" data-settings-toggle aria-expanded="false" aria-controls="settings" aria-label="Настройки чтения" title="Настройки чтения"><span class="aa" aria-hidden="true">Aa</span></button>
  </nav>
</header>`;
}

const swatches = () =>
  ['paper', 'sepia', 'night']
    .map(
      (t) =>
        `<button class="swatch swatch-${t}" type="button" data-set-theme="${t}" aria-pressed="false" aria-label="${THEME_LABELS[t]} тема" title="${THEME_LABELS[t]} тема"></button>`
    )
    .join('');

const sizeButtons = () =>
  [
    ['s', 'Мелкий шрифт'],
    ['m', 'Средний шрифт'],
    ['l', 'Крупный шрифт'],
    ['xl', 'Самый крупный шрифт'],
  ]
    .map(([value, label]) => `<button type="button" data-set-size="${value}" aria-pressed="false" aria-label="${label}" title="${label}"><span aria-hidden="true">A</span></button>`)
    .join('');

const widthButtons = () =>
  [
    ['narrow', 'Узкая', 'Узкая колонка'],
    ['normal', 'Средняя', 'Средняя ширина колонки'],
    ['wide', 'Широкая', 'Широкая колонка'],
  ]
    .map(([value, text, label]) => `<button type="button" data-set-width="${value}" aria-pressed="false" aria-label="${label}" title="${label}">${text}</button>`)
    .join('');

function settingsPanel() {
  return `<section class="settings" id="settings" hidden aria-label="Настройки чтения">
  <div class="settings-row">
    <span class="settings-label" id="settings-theme">Тема оформления</span>
    <div class="swatches" role="group" aria-labelledby="settings-theme">${swatches()}</div>
  </div>
  <div class="settings-row">
    <span class="settings-label" id="settings-size">Размер шрифта</span>
    <div class="seg seg-font" role="group" aria-labelledby="settings-size">${sizeButtons()}</div>
  </div>
  <div class="settings-row">
    <span class="settings-label" id="settings-width">Ширина колонки</span>
    <div class="seg" role="group" aria-labelledby="settings-width">${widthButtons()}</div>
  </div>
  <p class="settings-note">Тема, размер шрифта и ширина колонки сохраняются в этом браузере.</p>
</section>`;
}

function tocGroups(activeFile) {
  const link = (file, title, small) => {
    const current = file === activeFile;
    return `<a class="sheet-link${current ? ' is-current' : ''}" href="${file}"${current ? ' aria-current="page"' : ''}><span>${esc(title)}</span>${small ? `<small>${esc(small)}</small>` : ''}</a>`;
  };
  let html = `<div class="sheet-group"><p class="sheet-label">Книга</p>${link(F.index, 'Титульная страница')}${link(F.about, 'О пьесе')}${link(F.people, 'Герои и места')}</div>`;

  for (const act of book.acts) {
    const pages = scenePages.filter((p) => p.act === act.number);
    const first = pages[0];
    html += `<div class="sheet-group"><a class="sheet-act" href="${first.file}">${esc(ACTS[act.number].title)}<small>${pages.length} ${pluralScenes(pages.length)}</small></a>`;
    for (const p of pages) {
      const current = p.file === activeFile;
      html += `<a class="sheet-link${current ? ' is-current' : ''}" href="${p.file}"${current ? ' aria-current="page"' : ''}><span>${esc(p.title)}</span><small>${act.number}.${p.number}</small></a>`;
    }
    html += '</div>';
  }

  html += `<div class="sheet-group"><p class="sheet-label">В конце книги</p>${link(F.after, 'Послесловие')}${link(F.edition, 'Об издании')}</div>`;
  html += `<p class="sheet-note">Названия явлений и краткие справки к ним подготовлены редакцией издания. Текст драмы печатается полностью.</p>`;
  return html;
}

const pluralScenes = (n) => {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'явление';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'явления';
  return 'явлений';
};

function tocOverlay(activeFile) {
  return `<div class="overlay" id="toc-sheet" hidden>
  <div class="overlay-backdrop" data-close></div>
  <aside class="sheet" role="dialog" aria-modal="true" aria-labelledby="toc-title">
    <header class="sheet-head">
      <div><h2 id="toc-title">Оглавление</h2><p>${book.acts.length} действий, ${scenePages.length} явлений и статьи о пьесе</p></div>
      <button class="ibtn" type="button" data-close aria-label="Закрыть оглавление" title="Закрыть">${ICON_CLOSE}</button>
    </header>
    <div class="sheet-body">${tocGroups(activeFile)}</div>
  </aside>
</div>`;
}

function footerLite() {
  return `<footer class="footer-lite">
  <div class="wrap">
    <div class="footer-lite-links">
      <a href="${F.index}">Оглавление</a>
      <a href="${F.about}">О пьесе</a>
      <a href="${F.people}">Герои и места</a>
      <a href="${F.after}">Послесловие</a>
      <a href="${F.edition}">Об издании</a>
    </div>
    <p>Фридрих Шиллер. «Коварство и любовь». Перевод М. Л. Михайлова. Текст пьесы — общественное достояние.</p>
  </div>
</footer>`;
}

function head({ title, description }) {
  return `<!doctype html>
<html lang="ru" data-theme="paper" data-size="m" data-width="normal">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#f3ead9">
<link rel="icon" href="${FAVICON}">
<link rel="stylesheet" href="css/fonts.css">
<link rel="stylesheet" href="css/site.css">
<script>${PREFS_BOOT}</script>
<script src="js/app.js" defer></script>
</head>`;
}

function shell({ title, description, bodyAttrs = '', content, activeFile, mid, bookmark = false }) {
  return `${head({ title, description })}
<body${bodyAttrs ? ' ' + bodyAttrs : ''}>
<a class="skip-link" href="#content">К тексту</a>
<div class="progress" aria-hidden="true"><span class="progress-bar" id="progress-bar"></span></div>
${topbar(mid, { bookmark })}
${content}
${footerLite()}
${settingsPanel()}
${tocOverlay(activeFile)}
</body>
</html>
`;
}

/* ----------------------------- переходы ----------------------------- */
const refIndex = (hint = 'Оглавление издания') => ({ file: F.index, title: 'Титульная страница', hint });
const refScene = (p) => ({ file: p.file, title: p.title, hint: `Действие ${ACT_ADJ[p.act]} · Явление ${ORD[p.number]}` });
const refAux = (file, title, hint) => ({ file, title, hint });

function pagenav(prev, next) {
  const card = (ref, dir) =>
    `<a class="nav-card ${dir === 'next' ? 'nav-next' : 'nav-prev'}" href="${ref.file}"><span class="nav-label">${dir === 'next' ? 'Далее' : 'Назад'}</span><span class="nav-title">${esc(ref.title)}</span>${ref.hint ? `<span class="nav-hint">${esc(ref.hint)}</span>` : ''}</a>`;
  let html = '<nav class="pagenav" aria-label="Переход по книге">';
  html += prev ? card(prev, 'prev') : '<span class="nav-card nav-card-empty" aria-hidden="true"></span>';
  html += next ? card(next, 'next') : '<span class="nav-card nav-card-empty" aria-hidden="true"></span>';
  html += '</nav>';
  return html;
}

function pageHero({ label, title, lead }) {
  return `<header class="page-hero">
  <div class="wrap wrap-article">
    <p class="section-label">${esc(label)}</p>
    <h1 class="page-title">${esc(title)}</h1>
    <p class="page-lead">${esc(lead)}</p>
  </div>
</header>`;
}

function auxPage({ file, label, mid, title, pageTitle: h1, lead, body, description, prev, next }) {
  const content = `${pageHero({ label, title: h1, lead })}
<main id="content" class="page-body">
  <div class="wrap wrap-article">
    ${body}
    ${pagenav(prev, next)}
  </div>
</main>`;
  return shell({
    title,
    description,
    bodyAttrs: `data-page-label="${esc(`${label}: ${h1}`)}" data-prev="${prev ? prev.file : ''}" data-next="${next ? next.file : ''}"`,
    content,
    activeFile: file,
    mid,
  });
}

/* --------------------------- страница явления --------------------------- */
function renderCue(cue) {
  const paras = Array.isArray(cue.paras) ? cue.paras.filter((p) => p && p.trim()) : [];
  if (cue.who === '__stage__') {
    return paras.map((p) => `<p class="stage">${esc(p)}</p>`).join('\n');
  }
  const name = SPEAKER_NAMES[cue.who] || cue.who;
  const stage = (cue.stage || '').trim();
  if (!paras.length && !stage) return '';
  const speaker = stage
    ? `<span class="speaker">${esc(name)} <em class="cue">(${esc(stage)})</em>.</span>`
    : `<span class="speaker">${esc(name)}.</span>`;
  if (!paras.length) return `<p class="speech">${speaker}</p>`;
  const [first, ...rest] = paras;
  let out = `<p class="speech">${speaker} ${esc(first)}</p>`;
  for (const extra of rest) out += `\n<p class="speech speech-cont">${esc(extra)}</p>`;
  return out;
}

function sceneContent(page, index) {
  const { meta, actMeta } = page;
  const firstOfAct = page.number === 1;
  const actWord = ACT_ADJ[page.act];
  const ord = ORD[page.number];
  const kicker = firstOfAct
    ? `Явление ${ord}`
    : `Действие ${actWord} <span class="dot">·</span> Явление ${ord}`;
  const actMark = firstOfAct
    ? `<p class="act-mark"><span class="act-mark-num">${actMeta.roman}</span><span class="act-mark-text">Действие ${actWord}</span></p>`
    : '';
  const header = `<header class="reader-head">
  ${actMark}
  <p class="kicker">${kicker}</p>
  <h1 class="chapter-title">${esc(meta.title)}</h1>
  <p class="chapter-meta">${esc(page.place)}<span class="dot">·</span>около ${page.minutes} мин чтения</p>
</header>`;
  const actNote = firstOfAct ? `<p class="act-note">${esc(actMeta.note)}</p>` : '';
  const lede = `<aside class="lede" aria-label="Краткое содержание явления"><span class="lede-label">Коротко о явлении</span>${esc(meta.blurb)}</aside>`;
  const setting = page.setting.length ? `<p class="stage">${esc(page.setting.join(' '))}</p>` : '';
  const speeches = page.scene.cues.map(renderCue).filter(Boolean).join('\n');
  const quote = meta.quote
    ? `<figure class="pullquote"><blockquote><p>«${esc(meta.quote.text)}»</p></blockquote><figcaption>${esc(meta.quote.who)}</figcaption></figure>`
    : '';

  const prev = index === 0 ? refIndex() : refScene(scenePages[index - 1]);
  const next = index === scenePages.length - 1 ? refAux(F.after, 'Послесловие', 'Статья в конце книги') : refScene(scenePages[index + 1]);

  const pagesAct = scenePages.filter((p) => p.act === page.act);
  const railItems = pagesAct
    .map(
      (p) =>
        `<li${p.id === page.id ? ' class="is-current"' : ''}><a href="${p.file}"${p.id === page.id ? ' aria-current="page"' : ''}><span class="rail-num">${p.number}</span><span>${esc(p.title)}</span></a></li>`
    )
    .join('\n');
  const rail = `<aside class="rail" aria-label="Навигация по действию">
  <p class="rail-kicker">${actMeta.roman} · ${esc(actMeta.title)}</p>
  <p class="rail-title">${esc(page.place)}</p>
  <ol class="rail-list">
    ${railItems}
  </ol>
  <button class="text-link rail-more" type="button" data-open="toc">Всё оглавление</button>
  <div class="rail-block">
    <span class="settings-label">Оформление</span>
    <div class="swatches" role="group" aria-label="Тема оформления">${swatches()}</div>
    <span class="settings-label">Размер шрифта</span>
    <div class="seg seg-font" role="group" aria-label="Размер шрифта">${sizeButtons()}</div>
    <span class="settings-label">Ширина колонки</span>
    <div class="seg" role="group" aria-label="Ширина колонки">${widthButtons()}</div>
  </div>
</aside>`;

  return {
    content: `<main id="content" class="wrap">
  <div class="reader-layout">
    ${rail}
    <article class="reader" data-reader>
      ${header}
      ${actNote}
      ${lede}
      ${setting}
      <div class="speeches">
${speeches}
      </div>
      ${quote}
      <p class="finis" aria-hidden="true">✦</p>
      ${pagenav(prev, next)}
      <a class="text-link to-toc" href="${F.index}#oglavlenie">Оглавление издания</a>
    </article>
  </div>
</main>`,
    prev,
    next,
  };
}

/* ------------------------------ статьи ------------------------------ */
function peoplePage(prev, next) {
  const appearances = (keys) => {
    const found = [];
    for (const p of scenePages) {
      if (p.scene.cues.some((c) => c.who !== '__stage__' && keys.includes(c.who))) found.push(p);
    }
    return found;
  };

  const cards = PEOPLE.map((person) => {
    const scenes = appearances(person.keys || []);
    let chips = '';
    if (scenes.length) {
      chips = scenes
        .slice(0, 3)
        .map(
          (s) =>
            `<a href="${s.file}" title="${esc(`Действие ${ACT_ADJ[s.act]}, явление ${ORD[s.number]}: ${s.title}`)}">${s.actMeta.roman}.${s.number}</a>`
        )
        .join('');
      if (scenes.length > 3) chips += `<span class="person-count">и ещё ${scenes.length - 3}</span>`;
    } else {
      chips = '<span class="person-count">На сцене не появляется</span>';
    }
    return `<article class="person">
  <p class="person-role">${esc(person.role)}</p>
  <h3 class="person-name">${esc(person.name)}</h3>
  ${person.quote ? `<p class="person-quote">«${esc(person.quote)}»</p>` : ''}
  <p class="person-bio">${esc(person.bio)}</p>
  <div class="person-links" aria-label="Явления с участием героя">${chips}</div>
</article>`;
  }).join('\n');

  const minor = MINOR.map((m) => `<li><b>${esc(m.name)}</b><span>${esc(m.text)}</span></li>`).join('\n');
  const glossary = GLOSSARY.map(
    (g) =>
      `<div class="gloss"><dt>${esc(g.term)}</dt><dd>${esc(g.text)}${g.href ? ` <a href="${g.href}">${esc(g.hrefText)}</a>` : ''}</dd></div>`
  ).join('\n');

  const body = `<div class="prose">
  <h2>Главные действующие лица</h2>
  <p>В пьесе десять говорящих персонажей и несколько безымянных. Характеристики ниже — редакционные: они помогают удержать в голове, кто есть кто, и не заменяют чтения. Метки возле имён ведут к явлениям, в которых герой появляется.</p>
</div>
<div class="cast-grid">
${cards}
</div>
<div class="prose">
  <h2>Люди без имён</h2>
  <ul class="people-list">
${minor}
  </ul>
  <h2>Места действия</h2>
  <p>Пять действий разыгрываются в четырёх стенах, и все они принадлежат двум мирам: дому музыканта и дому президента. Дворец леди Мильфорд стоит между ними — как комната, где ещё можно выбрать, к какому миру принадлежать.</p>
  <dl class="glossary">
${glossary}
  </dl>
  <h2>Кто кому кем приходится</h2>
  <dl class="glossary">
    <div class="gloss"><dt>Дом Миллеров</dt><dd>Миллер — учитель музыки, его жена — мать Луизы, Луиза — их единственная дочь. Вурм когда-то сватался к Луизе и получил отказ.</dd></div>
    <div class="gloss"><dt>Дом Вальтеров</dt><dd>Президент фон Вальтер — первый министр при дворе герцога; Фердинанд — его сын, майор. Вурм служит у президента личным секретарём.</dd></div>
    <div class="gloss"><dt>Двор</dt><dd>Герцог не появляется на сцене; леди Мильфорд — его фаворитка, Софи — её камеристка, гофмаршал фон Кальб — придворный, камердинер — старый слуга герцога.</dd></div>
  </dl>
</div>`;

  return auxPage({
    file: F.people,
    label: 'Сопроводительная статья',
    mid: 'Герои и места',
    title: 'Герои и места — Коварство и любовь',
    pageTitle: 'Герои и места',
    lead: 'Кто кому кем приходится, откуда взялись бриллианты и почему герцог так и не выходит на сцену. Краткие справки о действующих лицах и местах действия со ссылками на явления.',
    description: 'Действующие лица и места действия трагедии Шиллера «Коварство и любовь»: характеристики героев, безымянные персонажи, глоссарий.',
    body,
    prev,
    next,
  });
}

function aboutPage(prev, next) {
  const body = `<div class="prose">
  <div class="fact-grid">
    <div class="fact"><dt>Автор</dt><dd>Иоганн Кристоф Фридрих Шиллер<small>1759, Марбах — 1805, Веймар</small></dd></div>
    <div class="fact"><dt>Жанр</dt><dd>Мещанская трагедия<small>нем. bürgerliches Trauerspiel</small></dd></div>
    <div class="fact"><dt>Время создания</dt><dd>1782–1783<small>после бегства из Штутгарта</small></dd></div>
    <div class="fact"><dt>Премьера</dt><dd>13 апреля 1784<small>Франкфурт-на-Майне</small></dd></div>
  </div>

  <h2>Заглавие и жанр</h2>
  <p>Полное авторское название — «Kabale und Liebe. Ein bürgerliches Trauerspiel», по-русски — «Коварство и любовь. Мещанская трагедия». Немецкое слово <em>Kabale</em> означает не просто обман, а интригу, закулисную игру; русское «коварство» точнее указывает на качество замысла и на тех, кто его ведёт. Сначала Шиллер назвал пьесу «Луиза Миллерин» — по имени героини. По совету актёра Августа Вильгельма Иффланда оно уступило место нынешнему, которое обещает не характер, а конфликт: столкновение двух сил.</p>
  <p>Мещанская трагедия — жанр немецкой драматургии XVIII века, выросший из опыта Лессинга. Его герои — не короли и не полководцы, а обычные люди, а источник трагедии — сословное неравенство, деньги и оскорблённое достоинство. «Коварство и любовь» считается одной из вершин этого жанра: Шиллер довёл его до предела, соединив семейную драму с политическим обличением.</p>

  <h2>История создания</h2>
  <p>Шиллер — сын полкового лекаря, выпускник Штутгартской военной академии, врач по образованию. В1782 году, после успеха «Разбойников», он тайно уехал из Штутгарта, где герцог запретил ему писать для театра. Замысел новой пьесы возник ещё в Штутгарте; работа шла в Мангейме и в Бауэрбахе, где драматург нашёл приют в имении Вольцогенов.</p>
  <p>Премьера состоялась 13 апреля 1784 года во Франкфурте-на-Майне и имела шумный успех; в том же году пьеса вышла отдельной книгой. Вместе с «Разбойниками» и «Заговором Фиеско в Генуе» она составила трилогию бунта молодого Шиллера, но бунт здесь перенесён из леса и дворца в обыкновенную комнату с фортепиано.</p>

  <h2>Двор и дом</h2>
  <p>Действие происходит в неназванном германском княжестве. Герцог ни разу не появляется на сцене: о нём говорят, к нему обращаются, его именем подписывают приказы и дарят бриллианты. Это отсутствие — сильнейший драматургический приём пьесы: власть оказывается не лицом, а воздухом, которым дышат все персонажи.</p>
  <p>В сцене с камердинером (действие II, явление 2) выясняется, какой ценой оплачена придворная роскошь: накануне семь тысяч человек были отправлены в Америку, а бриллианты для фаворитки присланы накануне. Шиллер опирался на реальную практику XVIII века, когда германские князья отдавали своих подданных в наём чужим армиям.</p>
  <blockquote><p>«Вчера семь тысяч человек отправилось в Америку… те все заплатят!»</p><cite>Камердинер · действие второе, явление второе</cite></blockquote>
  <p>Дом Миллера противопоставлен двору не как добродетель злому умыслу, а как другой уклад: здесь работают, играют на виолончели, говорят прямо и требуют, чтобы слово что-то значило. «Разве я не господин у себя в доме?» — вопрос Миллера звучит почти комично и оказывается главным вопросом всей пьесы.</p>

  <h2>Как устроена интрига</h2>
  <p>Завязка выглядит как семейный план: президент хочет женить сына на фаворитке герцога, чтобы укрепить своё положение. Но Фердинанд любит Луизу, и план даёт сбой. Тогда в дело вступают те, для кого люди — материал:</p>
  <ol>
    <li><strong>Давление на сына.</strong> Президент объявляет о помолвке так, чтобы о ней узнал весь город, и требует от Фердинанда покорности.</li>
    <li><strong>Удар по невесте.</strong> Сначала насилие: Миллера и его жену сажают под арест. Затем клевета.</li>
    <li><strong>Письмо.</strong> Вурм сочиняет любовное письмо от имени Луизы к гофмаршалу и заставляет её переписать его под диктовку — иначе отец не выйдет из острога.</li>
    <li><strong>Расплата.</strong> Фердинанд верит письму, и трагедия довершает то, что начала интрига.</li>
  </ol>
  <p>Драматургия пьесы держится на том, что каждый из участников интриги действует по-своему логично. Президент считает, что спасает будущее сына; Вурм сводит личные счёты; гофмаршал играет в придворного; сама Луиза жертвует собой ради родителей. Ни один не выглядит злодеем из мелодрамы — и от этого финал тяжелее.</p>

  <h2>Любовь, слово, клятва</h2>
  <p>Луиза и Фердинанд говорят на одном языке, но стоят на разных берегах сословной пропасти. Их любовь возвышенна и требовательна: Фердинанд хочет обладать, Луиза хочет быть достойной. Слово, письмо и клятва — три способа поручиться за правду; в пьесе все три оказываются подлогом или бессильны.</p>
  <blockquote><p>«Я продала герцогу свою честь; но сердце свое сохранила я свободным…»</p><cite>Леди Мильфорд · действие второе, явление первое</cite></blockquote>
  <p>Леди Мильфорд — персонаж, который мог бы стать героиней отдельной пьесы. Умная, гордая, одинокая, она привыкла повелевать и вдруг встречает чувство, которого нельзя купить. Её отказ от герцога и от собственного положения — единственный поступок в пьесе, который никто не заставляет её совершать.</p>

  <h2>Язык</h2>
  <p>Шиллер пишет в традиции «Бури и натиска»: его герои говорят тирадами, восклицаниями, антитезами. Речь Фердинанда и Луизы возвышенна до экзальтации, речь Миллера грубовата и простодушна, речь президента деловита и холодна. Контраст этих регистров — само по себе средство характеристики.</p>
  <p>Перевод М. Л. Михайлова, созданный в середине XIX века, сохраняет эту приподнятость. Читателю нашего времени он может показаться многословным, но в нём слышен театр Шиллера: длинная фраза здесь не украшение, а способ удержать напряжение сцены.</p>

  <h2>Русские переводы</h2>
  <ul>
    <li><strong>1806</strong> — перевод С. Смирнова, под заглавием «Коварство и любовь»; в первой половине XIX века он выдержал несколько изданий.</li>
    <li><strong>1857</strong> — перевод М. Л. Михайлова, печатавшийся в издании Н. В. Гербеля и позднее вошедший в Собрание сочинений Шиллера под редакцией С. А. Венгерова (том II, Санкт-Петербург, 1901). Именно этот текст, освобождённый от старой орфографии, читатель найдёт в настоящем издании.</li>
    <li><strong>1975</strong> — перевод Н. Любимова для «Библиотеки всемирной литературы».</li>
  </ul>
  <div class="callout"><span class="callout-label">Как читать</span><p>Полный текст разбит на 37 явлений. Каждое начинается короткой редакционной справкой «Коротко о явлении»: она помогает не потеряться в именах, но не заменяет реплик героев. Названия явлений и справки принадлежат редакции; текст пьесы печатается без сокращений.</p></div>
</div>`;

  return auxPage({
    file: F.about,
    label: 'Статья',
    mid: 'О пьесе',
    title: 'О пьесе — Коварство и любовь',
    pageTitle: '«Коварство и любовь»',
    lead: 'Мещанская трагедия, написанная в 1782–1783 годах и впервые поставленная во Франкфурте-на-Майне 13 апреля 1784 года. Заглавие и жанр, история создания, устройство интриги, язык и русские переводы.',
    description: 'О пьесе Шиллера «Коварство и любовь»: жанр, история создания, сюжетная интрига, язык и русские переводы.',
    body,
    prev,
    next,
  });
}

function afterwordPage(prev, next) {
  const body = `<div class="prose">
  <p>«Коварство и любовь» часто пересказывают как историю о злом министре, который разлучил влюблённых. Это верно и слишком мало. Пьеса Шиллера — о том, как устроен мир, в котором человек может распоряжаться другим человеком: как имуществом, как пешкой, как материалом для карьеры.</p>

  <h2>Власть без лица</h2>
  <p>Герцог не выходит на сцену. Его нет среди действующих лиц, он не произносит ни слова, но именно его имя придаёт силу каждому приказу президента. Шиллер нашёл точный образ безличной власти: она не злодействует сама, ей достаточно иметь исполнителей — и они найдутся.</p>
  <p>Президент фон Вальтер — не мелодраматический злодей. Он говорит и действует как государственный человек: брак сына для него — дело политики, арест — мера воздействия. Его трагедия в финале в том, что он до последней минуты считал себя хозяином положения.</p>

  <h2>Дом и его законы</h2>
  <p>Дом Миллера — не идеал и не прибежище добродетели. В нём спорят, бранятся, боятся; мать мечтает о выгодной партии, отец вспыльчив и беден. Но здесь ещё действует правило, общее для всех: за сказанное надо отвечать, а дочь — не товар. В столкновении с двором этот простой уклад оказывается крепче сословной морали.</p>

  <h2>Слово, письмо, яд</h2>
  <p>Пружины действия — три предмета. Слово («ты будешь моею») обещает верность. Письмо, написанное под диктовку, эту верность отменяет. Яд приводит приговор в исполнение. Каждый из героев оказывается заложником собственной прямоты: Луиза не умеет лгать и потому пишет то, что ей велят; Фердинанд не умеет прощать и потому не даёт себе труда усомниться.</p>

  <h2>Леди Мильфорд</h2>
  <p>Её роль — не «соперница». Леди Мильфорд умна, наблюдательна и одинока; она живёт в мире, где всё продаётся, и сама однажды продала свою честь герцогу. Встреча с Луизой становится для неё судом: бедная девушка, у которой нет ничего, держится так, как не держится никто при дворе. Отказ Мильфорд от положения, денег и покровительства — единственный свободный поступок в пьесе.</p>

  <h2>Почему пьеса не стареет</h2>
  <p>Сюжет «Коварства и любви» — почти триллер: читатель знает о готовящейся интриге больше, чем герои, и с каждой сценой всё яснее видит, куда идёт дело. Но сила пьесы не только в интриге. Шиллер точен в психологии: ревность здесь не каприз, а логика человека, привыкшего к безусловной верности; жертвенность — не добродетель, а искушение; страх за отца — не слабость, а любовь.</p>
  <p>Именно поэтому пьесу читают и ставят до сих пор: конфликт между человеческим достоинством и правом сильного не принадлежит XVIII веку.</p>

  <h2>Что читать дальше</h2>
  <ul>
    <li><strong>Уильям Шекспир. «Ромео и Джульетта»</strong> — та же ситуация вражды, но иная природа конфликта: не сословие, а родовая месть.</li>
    <li><strong>Готхольд Эфраим Лессинг. «Эмилия Галотти»</strong> — мещанская трагедия о попранном достоинстве, прямой предшественник шиллеровской пьесы.</li>
    <li><strong>Иоганн Вольфганг Гёте. «Страдания юного Вертера»</strong> — чувство против сословных стен, написанное за десятилетие до «Коварства и любви».</li>
    <li><strong>Фридрих Шиллер. «Разбойники»</strong> — бунт одиночки, первая пьеса Шиллера и первая его слава.</li>
  </ul>
  <div class="callout"><span class="callout-label">Продолжение чтения</span><p>Вернуться к оглавлению можно <a href="${F.index}#oglavlenie">на титульной странице</a>; справки о героях и местах действия собраны в статье <a href="${F.people}">«Герои и места»</a>, об устройстве издания — в разделе <a href="${F.edition}">«Об издании»</a>.</p></div>
</div>`;

  return auxPage({
    file: F.after,
    label: 'Послесловие',
    mid: 'Послесловие',
    title: 'Послесловие — Коварство и любовь',
    pageTitle: 'Послесловие',
    lead: 'О чём эта пьеса на самом деле: власть без лица, дом как последняя крепость, логика ревности и свободный поступок леди Мильфорд. Небольшое послесловие для тех, кто уже дочитал или ещё собирается.',
    description: 'Послесловие к трагедии Шиллера «Коварство и любовь»: темы пьесы, образ власти, дом Миллеров, логика героев.',
    body,
    prev,
    next,
  });
}

function editionPage(prev, next) {
  const body = `<div class="prose">
  <p>«Коварство и любовь» читается здесь как отдельная небольшая книга: титульная страница, пять действий, разбитых на 37 явлений, и несколько сопроводительных статей. Каждое явление — короткая страница, которую удобно прочесть за несколько минут.</p>

  <h2>Откуда взят текст</h2>
  <p>Текст пьесы печатается в переводе <strong>М. Л. Михайлова</strong> (1857). Перевод публиковался в издании Н. В. Гербеля, а затем вошёл в «Собрание сочинений Шиллера в переводе русских писателей» под редакцией С. А. Венгерова (том II, Санкт-Петербург, 1901). Для этой публикации текст взят из свободной общедоступной копии (Викитека) и сверен с ней.</p>
  <p>Перевод Михайлова создан более полутора веков назад и принадлежит русской переводческой традиции XIX века. Его лексика и синтаксис сохранены: «кого», «чрез», «ныне» и другие приметы времени не являются опечатками.</p>

  <h2>Орфография и пунктуация</h2>
  <ul>
    <li>Правописание приведено к современной русской орфографии: буквы <em>ѣ</em>, <em>і</em>, <em>ѳ</em>, <em>ѵ</em> заменены на <em>е</em>, <em>и</em>, <em>ф</em>, <em>и</em>; конечный твёрдый знак снят.</li>
    <li>Учтены старые написания: «ея» — «её», «итти» — «идти», «чорт» — «чёрт», «как-же» — «как же», приставки «разс-», «безс-» приведены к современному виду.</li>
    <li>Сохранены стилистические и лексические особенности перевода: обращения «мамзель», «миледи», «сударь», обороты и слова XIX века.</li>
    <li>Пунктуация источника в целом сохранена; исправлены только явные типографские погрешности.</li>
  </ul>

  <h2>Что сделано редакцией</h2>
  <ul>
    <li>Сохранено деление на пять действий и 37 явлений — так, как оно дано в публикации перевода.</li>
    <li>Названия явлений и краткие справки «Коротко о явлении» написаны специально для этого издания; они не являются частью текста Шиллера и не заменяют его.</li>
    <li>Исправлены ошибки распознавания текста в источнике: искажённые имена («Фврдинанд», «Луизау», «Миллерь» и подобные), случайные знаки, слитные написания.</li>
    <li>Удалены служебные пометы, относящиеся к бумажной публикации (номера иллюстраций, ссылки на страницы), и добавлены заголовки страниц.</li>
    <li>Все ремарки, реплики и монологи сохранены полностью; сокращений текста нет.</li>
  </ul>

  <h2>Как устроены страницы</h2>
  <p>У каждого явления есть собственная страница: заголовок, место действия, оценка времени чтения, краткая справка, затем текст и переходы к предыдущему и следующему явлению. В левом поле на широком экране — список явлений текущего действия и быстрые настройки; на узком экране остаётся верхняя панель. Оглавление открывается кнопкой со списком в верхней панели.</p>
  <p>Титульная страница содержит полное оглавление: пять действий, все явления и сопроводительные статьи. Ссылки на статьи о пьесе, героях, послесловие и этот раздел продублированы в нижней части страниц.</p>

  <h2>Оформление и шрифты</h2>
  <p>В оформлении использованы два шрифта с открытой лицензией SIL OFL: <strong>Cormorant Garamond</strong> (заголовки, имена говорящих, служебные подписи) и <strong>Lora</strong> (основной текст). Оба включены в издание и работают без обращения к внешним сайтам.</p>
  <p>На титульной странице помещена иллюстрация, подготовленная специально для этого издания. Текст пьесы находится в общественном достоянии; редакционные материалы и оформление подготовлены для этой публикации.</p>

  <h2>Настройки и память браузера</h2>
  <p>Выбранные тема оформления (светлая, сепия, ночная), размер шрифта и ширина колонки сохраняются в памяти браузера и применяются при следующем открытии. Закладки и отметка о последней прочитанной странице также хранятся только в вашем браузере и никуда не передаются. Если очистить данные сайта, они исчезнут.</p>

  <div class="callout"><span class="callout-label">Коротко</span><p>Текст — перевод М. Л. Михайлова (1857), орфография — современная, состав — пять действий и 37 явлений, названия явлений и статьи — редакционные.</p></div>
</div>`;

  return auxPage({
    file: F.edition,
    label: 'Музей книги',
    mid: 'Об издании',
    title: 'Об издании — Коварство и любовь',
    pageTitle: 'Об издании',
    lead: 'Откуда взят текст, какие изменения внесены в орфографию, что сделано редакцией и как устроены страницы этой книги.',
    description: 'Об издании трагедии Шиллера «Коварство и любовь»: источник текста, перевод М. Л. Михайлова, орфография, редакционная работа.',
    body,
    prev,
    next,
  });
}

/* --------------------------- титульная страница --------------------------- */
function actCard(act, wide) {
  const actMeta = ACTS[act.number];
  const items = scenePages
    .filter((p) => p.act === act.number)
    .map(
      (p) =>
        `<li><a href="${p.file}"><span class="s-num">${p.number}</span><span class="s-title">${esc(p.title)}</span><span class="s-scene-count">${p.minutes} мин</span></a></li>`
    )
    .join('\n');
  return `<article class="act-card${wide ? ' act-card-wide' : ''}" data-num="${String(act.number).padStart(2, '0')}">
  <div class="act-card-head"><span class="act-roman">${actMeta.roman}</span><h3 class="act-card-title">${esc(actMeta.title)}</h3></div>
  <p class="act-card-place">${esc(actMeta.place)}</p>
  <p class="act-card-note">${esc(actMeta.note)}</p>
  <ol class="act-scenes">
${items}
  </ol>
</article>`;
}

function landingContent() {
  const lastActNumber = book.acts[book.acts.length - 1].number;
  const tocCards = book.acts.map((act) => actCard(act, act.number === lastActNumber)).join('\n');
  const totalMinutes = scenePages.reduce((sum, p) => sum + p.minutes, 0);

  return `<main id="content">
<section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero-grid">
    <div class="hero-text">
      <p class="hero-kicker">Мещанская трагедия · 1784</p>
      <h1 class="hero-title" id="hero-title"><span class="hero-title-line">Коварство</span><span class="hero-title-line">и любовь</span></h1>
      <p class="hero-author">Фридрих Шиллер</p>
      <p class="hero-lead">Любовь дочери учителя музыки и сына всесильного министра сильнее сословных стен — и слабее придворной интриги. Полный текст пьесы в переводе М.&nbsp;Л.&nbsp;Михайлова, разбитый по явлениям, с краткими справками и статьями о героях.</p>
      <ul class="tags">
        <li class="tag">Пять действий</li>
        <li class="tag">${scenePages.length} явлений</li>
        <li class="tag">Полный текст</li>
        <li class="tag">Перевод М.&nbsp;Л.&nbsp;Михайлова</li>
      </ul>
      <div class="hero-actions">
        <a class="btn btn-primary" href="act-1-1.html">Начать чтение ${ICON_ARROW}</a>
        <a class="btn btn-ghost" href="${F.about}">О пьесе</a>
        <a class="btn btn-ghost" href="act-1-1.html" data-continue hidden>Продолжить чтение</a>
      </div>
      <p class="hero-note" id="continue-note" hidden></p>
      <p class="hero-note">Всего около ${totalMinutes} минут чтения. Начните с первого явления или откройте нужное в оглавлении ниже.</p>
    </div>
    <figure class="cover">
      <img src="images/cover.jpg" width="960" height="1440" alt="Обложка издания: на тёмном фоне две руки — в светлом рукаве и в красном мундире — тянутся друг к другу; вверху дворец с одним освещённым окном.">
      <figcaption class="cover-caption">Обложка издания<span>иллюстрация</span></figcaption>
    </figure>
  </div>
</section>

<section class="features" aria-label="Что включает издание">
  <div class="wrap features-grid">
    <article class="feature"><span class="feature-num">01</span><h3>Полный текст</h3><p>Все пять действий и ${scenePages.length} явлений — от первого выхода Миллера до последней реплики президента. Без сокращений.</p></article>
    <article class="feature"><span class="feature-num">02</span><h3>По явлениям</h3><p>Каждое явление — отдельная короткая страница с названием, справкой и переходом к следующему.</p></article>
    <article class="feature"><span class="feature-num">03</span><h3>Удобно читать</h3><p>Три темы оформления, четыре размера шрифта и регулируемая ширина колонки. Выбор запоминается.</p></article>
    <article class="feature"><span class="feature-num">04</span><h3>Закладки и прогресс</h3><p>Полоса прогресса показывает, сколько осталось; закладка возвращает к нужному месту.</p></article>
  </div>
</section>

<section class="section" id="oglavlenie" aria-labelledby="toc-heading">
  <div class="wrap">
    <div class="section-head">
      <p class="section-label">Содержание</p>
      <h2 class="section-title" id="toc-heading">Оглавление</h2>
      <p class="section-intro">Пьеса разбита на пять действий и ${scenePages.length} явлений. Названия явлений и краткие справки к ним принадлежат редакции издания; текст драмы печатается без сокращений. Читайте подряд или открывайте нужное явление из списка.</p>
    </div>
    <div class="toc-grid">
${tocCards}
    </div>
    <div class="toc-extra">
      <span class="section-label">Сопроводительные статьи:</span>
      <a class="text-link" href="${F.about}">О пьесе</a>
      <a class="text-link" href="${F.people}">Герои и места</a>
      <a class="text-link" href="${F.after}">Послесловие</a>
      <a class="text-link" href="${F.edition}">Об издании</a>
    </div>
    <section class="bookmarks" data-bookmarks-section hidden aria-label="Ваши закладки">
      <p class="section-label">Ваши закладки</p>
      <ul class="bookmark-list" data-bookmarks></ul>
    </section>
  </div>
</section>

<section class="section section-tight" id="o-knige" aria-labelledby="res-heading">
  <div class="wrap">
    <div class="section-head">
      <p class="section-label">Вокруг пьесы</p>
      <h2 class="section-title" id="res-heading">Что ещё есть в книге</h2>
    </div>
    <div class="resources">
      <a class="resource" href="${F.about}">
        <span class="resource-label">Статья</span>
        <h3 class="resource-title">О пьесе</h3>
        <p>Заглавие и жанр, история создания, устройство интриги, язык и русские переводы.</p>
        <span class="resource-more">Читать статью</span>
      </a>
      <a class="resource" href="${F.people}">
        <span class="resource-label">Справка</span>
        <h3 class="resource-title">Герои и места</h3>
        <p>Десять главных лиц, безымянные слуги и полицейские, места действия и связи между героями.</p>
        <span class="resource-more">Открыть справку</span>
      </a>
      <a class="resource" href="${F.after}">
        <span class="resource-label">Послесловие</span>
        <h3 class="resource-title">О чём пьеса сегодня</h3>
        <p>Власть без лица, дом как последняя крепость и свободный поступок леди Мильфорд.</p>
        <span class="resource-more">Читать послесловие</span>
      </a>
      <a class="resource" href="${F.edition}">
        <span class="resource-label">Музей книги</span>
        <h3 class="resource-title">Об издании</h3>
        <p>Откуда взят текст, что сделано редакцией, как устроены страницы и настройки чтения.</p>
        <span class="resource-more">Подробнее об издании</span>
      </a>
    </div>
  </div>
</section>

<section class="coda" aria-label="Цитата из пьесы">
  <blockquote>
    <p>«Я был ей когда-то богом, теперь буду дьяволом!»</p>
    <cite>Фердинанд · действие четвёртое, явление четвёртое</cite>
  </blockquote>
</section>
</main>

<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <p class="footer-brand">Коварство и любовь</p>
        <p class="footer-about">Читательское издание мещанской трагедии Фридриха Шиллера в переводе М.&nbsp;Л.&nbsp;Михайлова: полный текст по явлениям, справки о героях и статьи о пьесе.</p>
      </div>
      <div class="footer-col">
        <p class="footer-title">Книга</p>
        <ul>
          <li><a href="#oglavlenie">Оглавление</a></li>
          <li><a href="act-1-1.html">Начать чтение</a></li>
          <li><a href="${F.after}">Послесловие</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <p class="footer-title">Справка</p>
        <ul>
          <li><a href="${F.about}">О пьесе</a></li>
          <li><a href="${F.people}">Герои и места</a></li>
          <li><a href="${F.edition}">Об издании</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>Фридрих Шиллер. «Коварство и любовь». Перевод М.&nbsp;Л.&nbsp;Михайлова</span>
      <span>Текст пьесы — общественное достояние</span>
    </div>
  </div>
</footer>`;
}

/* ------------------------------- запись ------------------------------- */
const written = [];

function writeFile(target, html) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html, 'utf8');
  written.push(path.relative(ROOT, target));
}

/* титульная страница */
{
  const firstRef = refScene(scenePages[0]);
  const html = shell({
    title: 'Коварство и любовь — Фридрих Шиллер · читательское издание',
    description:
      'Фридрих Шиллер. «Коварство и любовь»: полный текст мещанской трагедии в переводе М. Л. Михайлова, по явлениям, со справками о героях и статьями о пьесе.',
    bodyAttrs: 'data-page-label="Титульная страница"',
    content: landingContent(),
    activeFile: F.index,
    mid: 'Мещанская трагедия · 1784',
  });
  writeFile(path.join(ROOT, 'index.html'), html);
}

/* страницы явлений */
scenePages.forEach((page, index) => {
  const { content, prev, next } = sceneContent(page, index);
  const actWord = ACT_ADJ[page.act];
  const ord = ORD[page.number];
  const shortTitle = `${page.actMeta.roman}.${page.number} · ${page.title}`;
  const label = `Действие ${actWord} · Явление ${ord}. ${page.title}`;
  const attrs = `data-reader data-prev="${prev.file}" data-next="${next.file}" data-page-label="${esc(label)}" data-short-title="${esc(shortTitle)}"`;
  const html = shell({
    title: `${page.title}. Действие ${actWord}, явление ${ord} — Коварство и любовь`,
    description: `${page.blurb} Фридрих Шиллер, «Коварство и любовь», перевод М. Л. Михайлова.`,
    bodyAttrs: attrs,
    content,
    activeFile: page.file,
    mid: `Действие ${actWord} · Явление ${ord}`,
    bookmark: true,
  });
  writeFile(path.join(PUBLIC, page.file), html);
});

/* статьи */
const refAbout = (hint = 'Статья о замысле и истории') => refAux(F.about, 'О пьесе', hint);
const refPeople = (hint = 'Справка о действующих лицах') => refAux(F.people, 'Герои и места', hint);
const refAfter = (hint = 'Статья в конце книги') => refAux(F.after, 'Послесловие', hint);
const refEdition = (hint = 'Откуда взят текст') => refAux(F.edition, 'Об издании', hint);

writeFile(path.join(PUBLIC, F.people), peoplePage(refAbout('Статья о замысле, истории и языке'), refAfter('Итог и размышление о пьесе')));
writeFile(path.join(PUBLIC, F.about), aboutPage(refIndex(), refPeople()));
writeFile(path.join(PUBLIC, F.after), afterwordPage(refScene(lastScene), refEdition()));
writeFile(path.join(PUBLIC, F.edition), editionPage(refAfter(), refIndex('Оглавление издания')));

/* ------------------------------- отчёт ------------------------------- */
console.log(`Готово: ${written.length} страниц.`);
console.log(`Явлений: ${scenePages.length}; действий: ${book.acts.length}.`);
console.log(written.slice(0, 4).join('\n'));
console.log('…');
