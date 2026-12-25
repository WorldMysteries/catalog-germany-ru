import { DEDICATION, DRAMATIS_PERSONAE } from './preface.js';
import { renderReaderPage } from './reader-page.js';

export const ACTIONS = [
  { id: 1, roman: 'I', title: 'Действие первое', subtitle: 'Сон, любовь и воинский приказ', description: 'Ночной сад. Лавровый венок и перчатка Наталии.' },
  { id: 2, roman: 'II', title: 'Действие второе', subtitle: 'Победа, добытая без приказа', description: 'Фербеллин. Битва, которая меняет судьбу принца.' },
  { id: 3, roman: 'III', title: 'Действие третье', subtitle: 'Долг и смертный приговор', description: 'Берлин. Арест и приговор военного суда.' },
  { id: 4, roman: 'IV', title: 'Действие четвёртое', subtitle: 'Письмо, которое меняет всё', description: 'Страх смерти. Письмо курфюрста и выбор принца.' },
  { id: 5, roman: 'V', title: 'Действие пятое', subtitle: 'Сон становится явью', description: 'Последнее утро. Возвращение в ночной сад.' }
];

export const PEOPLE = [
  { initial: 'Ф', name: 'Принц Гомбургский', role: 'Главный герой', group: 'army', description: 'Фридрих Артур, молодый военачальник. Мечтатель и храбрый командир, он любит Наталию и стремится к славе. Нарушение приказа ставит его перед выбором между жизнью и достоинством.', act: 1 },
  { initial: 'К', name: 'Фридрих Вильгельм', role: 'Курфюрст Бранденбургский', group: 'court', description: 'Правитель Бранденбурга, прозванный Великим курфюрстом. Он требует от армии повиновения и хочет, чтобы закон был одинаков для всех — даже для того, кто принёс победу.', act: 1 },
  { initial: 'Н', name: 'Принцесса Наталия', role: 'Принцесса Оранская', group: 'court', description: 'Племянница курфюрстины и командир драгунского полка. Любит принца Гомбургского. Её находчивость и верность помогают ему в самые трудные часы.', act: 1 },
  { initial: 'К', name: 'Курфюрстина', role: 'Супруга курфюрста', group: 'court', description: 'Жена Фридриха Вильгельма. С тревожной добротой относится к молодому принцу и старается защитить его от последствий собственного порыва.', act: 1 },
  { initial: 'Г', name: 'Граф Гогенцоллерн', role: 'Офицер свиты курфюрста', group: 'army', description: 'Друг принца и внимательный свидетель его ночного видения. Прямодушный и остроумный, он пытается объяснить курфюрсту, как сон повлиял на поступки принца.', act: 1 },
  { initial: 'Д', name: 'Фельдмаршал Дёрфлинг', role: 'Главнокомандующий', group: 'army', description: 'Опытный военачальник. Объявляет войскам план сражения и дисциплину, от которой, по убеждению курфюрста, зависит судьба государства.', act: 1 },
  { initial: 'О', name: 'Полковник Коттвиц', role: 'Командир полка принцессы', group: 'army', description: 'Старый солдат с прямым характером. В финале защищает принца перед курфюрстом и напоминает, что воинская честь неотделима от любви к отечеству.', act: 2 },
  { initial: 'Г', name: 'Полковник Геннингс', role: 'Командир пехоты', group: 'army', description: 'Участвует в сражении при Фербеллине. Его действия на переправе имеют значение для хода битвы и обвинения, предъявленного принцу.', act: 2 },
  { initial: 'Т', name: 'Граф Трухс', role: 'Командир пехоты', group: 'army', description: 'Один из офицеров, которые сражаются за Бранденбург. Вместе с товарищами выступает в защиту принца, когда ему угрожает казнь.', act: 1 },
  { initial: 'Г', name: 'Ротмистр Гольц', role: 'Кавалерийский офицер', group: 'army', description: 'Офицер, которому доверяют передать принцу важные известия. Его появление связывает военные события с надеждами на личное счастье.', act: 1 },
  { initial: 'С', name: 'Ротмистр Штранц', role: 'Кавалерийский офицер', group: 'army', description: 'Сопровождает принца в заключении и в последней сцене. С уважением относится к тому, кто готовится встретить смерть.', act: 3 },
  { initial: 'Р', name: 'Офицеры и свита', role: 'Действующие лица пьесы', group: 'army', description: 'Графы Шпаррен и Рейсс, ротмистры Мёрнер и фон дер Гольц, вахмистр, офицеры, всадники, пажи и слуги. Их голоса создают мир двора и армии, в котором решается судьба принца.', act: 1 }
];

const paths = {
  'arrow-right': '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H5m6-6-6 6 6 6"/>',
  'arrow-up': '<path d="M12 20V5m-6 6 6-6 6 6"/>',
  'arrow-up-right': '<path d="M6 18 18 6M6 6h12v12"/>',
  'chevron': '<path d="m9 5 7 7-7 7"/>',
  'search': '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
  'bookmark': '<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z"/>',
  'clock': '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  'calendar': '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M4 10h16"/>',
  'layers': '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 5 9 5 9-5"/>',
  'info': '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.2"/>',
  'sliders': '<path d="M4 7h5m4 0h7M4 17h9m4 0h3"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  'book': '<path d="M12 5.5C9 3.8 5.5 3.5 3 4v15c3-.7 6.5-.2 9 1.5 2.5-1.7 6-2.2 9-1.5V4c-2.5-.5-6-.2-9 1.5Zm0 0v15"/>',
  'check': '<path d="m5 12 4 4L19 6"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m7.5 12 3 3 6-6"/>',
  'x': '<path d="m6 6 12 12M6 18 18 6"/>',
  'feather': '<path d="M4 20 16 8m-9 9C1 10 11 1 20 3c2 9-7 19-13 13Zm4-4h6m-4-6v4"/>',
  'laurel': '<path d="M7 21C0 14 3 5 12 3c9 2 12 11 5 18M6 16c-4-1-5-4-4-6 4 0 5 3 4 6Zm0-6C3 8 3 5 5 3c3 2 3 4 1 7Zm12 6c4-1 5-4 4-6-4 0-5 3-4 6Zm0-6c3-2 3-5 1-7-3 2-3 4-1 7ZM12 21v-4"/>',
  'person': '<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  'moon': '<path d="M20 14.2A8.5 8.5 0 0 1 9.8 4a8.5 8.5 0 1 0 10.2 10.2Z"/>',
  'plus': '<path d="M12 5v14M5 12h14"/>',
  'minus': '<path d="M5 12h14"/>',
  'trash': '<path d="M4 6h16m-10 4v7m4-7v7M6 6l1 15h10l1-15M9 6V3h6v3"/>',
  'copy': '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
  'menu': '<path d="M4 6h16M4 12h16M4 18h16"/>',
  'lock': '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  'heart': '<path d="M20.5 5.8c-2.2-2.3-6-1.8-8.5 1-2.5-2.8-6.3-3.3-8.5-1C.4 9 3 13.2 12 21c9-7.8 11.6-12 8.5-15.2Z"/>',
  'leaf': '<path d="M4 20C1 7 10 3 21 3c0 11-4 20-17 17Zm0 0L16 8"/>'
};

export function icon(name, extra = '') {
  return `<svg class="icon ${extra}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.book}</svg>`;
}

export function brandMark() {
  return '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11C15 7 8 7 4 8v23c5-1 11 0 16 4 5-4 11-5 16-4V8c-4-1-11-1-16 3Zm0 0v24M8 13c3-.3 5 .3 8 2m-8 3c3-.3 5 .3 8 2m-8 3c3-.3 5 .3 8 2m8-10c3-1.7 5-2.3 8-2m-8 7c3-1.7 5-2.3 8-2m-8 7c3-1.7 5-2.3 8-2"/><path d="m20 2 1 2.5L23.5 5 21 6l-1 2.5L19 6l-2.5-1L19 4.5 20 2Z" stroke-width="1"/></svg>';
}

export function sprig() {
  return '<svg viewBox="0 0 60 110" aria-hidden="true"><path d="M13 108C17 79 26 45 39 4M18 84C5 78 3 68 5 58c12 4 17 13 13 26Zm5-17C11 61 12 49 15 40c11 6 13 16 8 27Zm6-18c-9-8-7-20-3-29 9 7 9 18 3 29Zm6-20C28 20 31 10 37 3c8 10 6 19-2 26ZM19 82c3-14 13-21 24-21-1 12-10 20-24 21Zm7-23c3-14 13-21 24-21-2 13-11 21-24 21Zm7-21c1-12 9-20 20-23-1 12-9 21-20 23Z"/></svg>';
}

export function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function texts() {
  return globalThis.ARCHIVE_TEXTS?.actions || [];
}

function actionData(id) {
  return texts().find(a => a.id === id);
}

function actionWords(action) {
  return action?.scenes.flatMap(s => s.blocks).map(b => b.text || '').join(' ').split(/\s+/).filter(Boolean).length || 0;
}

export function minutesFor(action) {
  return Math.max(1, Math.ceil(actionWords(action) / 190));
}

function totalMinutes() {
  const count = texts().reduce((sum, a) => sum + actionWords(a), 0);
  return count ? Math.ceil(count / 190 / 5) * 5 : 100;
}

export function formatMinutes(minutes) {
  if (minutes < 60) return `≈ ${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `≈ ${hours} ч${rest ? ` ${rest} мин` : ''}`;
}

function link(base, path) { return base + path; }

export function renderHeader(page, base = './') {
  const count = ACTIONS.length;
  const bookmarkActive = page === 'bookmarks';
  return `<header class="site-header"><div class="site-width header-inner">
    <a class="brand" href="${link(base, 'home.html')}" aria-label="Тихий архив — главная"><span class="brand-mark">${brandMark()}</span><span><span class="brand-name">Тихий архив</span><span class="brand-subtitle">ЛИТЕРАТУРА ДЛЯ НЕСПЕШНОГО ЧТЕНИЯ</span></span></a>
    <nav class="main-nav" aria-label="Основная навигация">
      <a href="${link(base, 'home.html')}" class="${page === 'home' || page === 'preface' || page.startsWith('act') || page.startsWith('scene') ? 'active' : ''}">Библиотека</a>
      <a href="${link(base, 'about.html#author')}" class="${page === 'about' ? 'active' : ''}">Об авторе</a>
      <a href="${link(base, 'about.html#edition')}">О проекте</a>
    </nav>
    <div class="header-tools"><button class="header-tool" data-open-search aria-label="Поиск по книге (Ctrl K)">${icon('search')}<span class="search-label">Поиск</span></button><span class="divider" aria-hidden="true"></span><a class="header-tool" href="${link(base, 'bookmarks.html')}" aria-label="Мои закладки" ${bookmarkActive ? 'aria-current="page"' : ''}>${icon('bookmark')}<span class="bookmark-label">Мои закладки</span><span class="saved-count" data-saved-count hidden>0</span></a></div>
  </div></header>`;
}

export function renderFooter(base = './') {
  return `<footer class="site-footer"><div class="site-width footer-inner"><div class="footer-left"><a class="footer-brand" href="${link(base, 'home.html')}">${brandMark()}Тихий архив</a><span class="footer-motto">Хорошим историям не нужна спешка.</span></div><nav class="footer-links" aria-label="Дополнительная навигация"><a href="${link(base, 'home.html')}">Библиотека</a><a href="${link(base, 'about.html#edition')}">Об издании</a><button data-open-help>Как читать</button><button data-scroll-top>Наверх ${icon('arrow-up')}</button></nav></div></footer>`;
}

export function breadcrumbs(parts, base = './') {
  const content = parts.map((part, i) => {
    const separator = i ? '<span class="slash" aria-hidden="true">/</span>' : '';
    const label = escapeHTML(part.label);
    const href = part.href ? escapeHTML(part.href.startsWith('./') ? base + part.href.slice(2) : part.href) : '';
    return separator + (part.href ? `<a href="${href}">${label}</a>` : `<span aria-current="page">${label}</span>`);
  }).join('');
  return `<nav class="breadcrumbs" aria-label="Путь к странице">${content}</nav>`;
}

export function coverMarkup(base = './') {
  return `<div class="book-cover" aria-label="Книга «Принц Фридрих Гомбургский»"><div class="cover-border"><p class="cover-author">ГЕНРИХ ФОН КЛЕЙСТ</p><p class="cover-title">Prinz Friedrich<br>von Homburg</p><img class="cover-image" src="${link(base, 'images/homburg-engraving.jpg')}" alt="Старинная гравюра: молодой принц в военном плаще в саду у дворца" width="1080" height="1440"><p class="cover-imprint">EIN SCHAUSPIEL · 1811</p></div></div>`;
}

export function renderHome(base = './') {
  const libraryCrumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Немецкая литература', href: './home.html#library' }, { label: 'Генрих фон Клейст', href: './about.html#author' }];
  return `<div class="site-width">${breadcrumbs(libraryCrumbs, base)}
    <main id="main-content">
      <section class="home-hero" aria-labelledby="book-title">
        <div class="hero-copy"><p class="author-eyebrow">Генрих фон Клейст</p><h1 class="hero-title" id="book-title"><span>Принц Фридрих</span><span>Гомбургский</span></h1><p class="hero-subtitle">Пьеса в пяти действиях</p><p class="hero-description">О победе, которая нарушает приказ.<br>И о мужестве принять её последствия.</p>
        <div class="book-facts"><span class="book-fact">${icon('calendar')}1809–1810</span><span class="fact-dot"></span><span class="book-fact">${icon('layers')}5 действий</span><span class="fact-dot"></span><span class="book-fact">${icon('clock')}<span data-total-time>${formatMinutes(totalMinutes())}</span></span></div>
        <div class="hero-actions"><a class="button button-primary" id="start-reading" href="${link(base, 'read/action-1-scene-1.html')}"><span>Начать чтение</span>${icon('arrow-right')}</a><button class="button-text" data-bookmark-book aria-pressed="false">${icon('bookmark')}<span>В закладки</span></button></div><p class="hero-note">${icon('check-circle')}Полный текст · перевод с немецкого</p></div>
        <div class="cover-wrap"><div class="cover-halo" aria-hidden="true"></div><span class="cover-star" aria-hidden="true">✧</span>${coverMarkup(base)}<span class="cover-sprig" aria-hidden="true">${sprig()}</span></div>
      </section>
      <div class="content-divider"></div>
      <div class="home-content" id="library">
        <section class="table-of-contents" aria-labelledby="toc-title"><div class="section-heading"><h2 id="toc-title">Оглавление</h2><span class="count">5 действий · полный текст</span></div>
          <div class="action-list">${ACTIONS.map((action, i) => {
            const data = actionData(action.id);
            const minutes = data ? minutesFor(data) : [18, 20, 14, 16, 22][i];
            return `<a class="action-row ${i === 0 ? 'first-action' : ''}" data-action-row="${action.id}" href="${link(base, `read/action-${action.id}-scene-1.html`)}"><span class="roman">${action.roman}</span><span><h3 class="action-title">${action.title}</h3><p class="action-description">${action.description}</p></span><span class="action-end"><span class="action-minutes">≈ ${minutes} мин</span>${icon('arrow-right')}</span></a>`;
          }).join('')}</div>
          <p class="toc-note">${icon('info')}Деление на действия и явления сохранено по замыслу автора.</p>
          <div class="toc-extra"><a class="small-link" href="${link(base, 'characters.html')}">Действующие лица ${icon('arrow-up-right')}</a><a class="small-link" href="${link(base, 'about.html')}">Об авторе и пьесе ${icon('arrow-up-right')}</a></div>
        </section>
        <aside class="home-aside" aria-label="О пьесе и чтении"><section class="intro-card"><h3>Коротко о пьесе</h3><p>Юный принц мечтает о славе и любви Наталии. Одним смелым решением он выигрывает сражение — и теряет право на жизнь. История о долге, свободе и цене победы.</p><a class="small-link" href="${link(base, 'about.html')}">О произведении ${icon('arrow-right')}</a></section><div class="aside-divider"></div><section class="reading-tip">${icon('sliders')}<div><h3>Пусть чтение будет удобным</h3><p>Выберите шрифт и оформление.<br>Ваш прогресс сохранится.</p><button class="button-text" data-open-settings>Настроить чтение ${icon('arrow-up-right')}</button></div></section><section class="quote-card"><span class="quote-ornament" aria-hidden="true">❧</span><h3>Между долгом<br>и свободой.</h3><blockquote>«Таких вещей не достают во сне».</blockquote><p class="quote-source">Фридрих Вильгельм · действие I</p></section></aside>
      </div>
    </main>
  </div>`;
}

export function renderReader(actNumber, base = './', sceneNumber = 0) {
  return renderReaderPage({ actNumber, sceneNumber, base, ACTIONS, actionData, minutesFor, breadcrumbs, icon });
}

export function renderSceneReader(actNumber, sceneNumber, base = './') {
  return renderReader(actNumber, base, sceneNumber);
}

export function renderPreface(base = './') {
  const crumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Принц Фридрих Гомбургский', href: './home.html' }, { label: 'Перед первым действием' }];
  return `<div class="site-width">${breadcrumbs(crumbs, base)}<main id="main-content" class="preface-main"><header class="subpage-intro"><p class="page-eyebrow">Принц Фридрих Гомбургский</p><h1 class="page-title">Перед первым действием</h1><p class="page-lead">Посвящение Генриха фон Клейста и действующие лица пьесы.</p></header><section class="preface-dedication"><h2 class="preface-label">Посвящение</h2><p class="dedication-addressee">${DEDICATION.addressee}</p><div class="dedication-verse">${DEDICATION.verse}</div></section><section class="dramatis-personae" aria-labelledby="dramatis-title"><h2 id="dramatis-title">Действующие лица</h2><dl>${DRAMATIS_PERSONAE.map(([name, role]) => `<div><dt>${name}</dt><dd>${role}</dd></div>`).join('')}</dl><p class="preface-note">Офицеры, капралы и всадники. Придворные кавалеры и дамы. Пажи. Гайдуки. Слуги. Люди всякого возраста и пола.</p></section><div class="preface-actions"><a class="button button-primary" href="${link(base, 'read/action-1-scene-1.html')}">Перейти к первому действию ${icon('arrow-right')}</a><a class="small-link" href="${link(base, 'home.html')}">${icon('arrow-left')}К оглавлению</a></div></main></div>`;
}

export function renderAbout(base = './') {
  const crumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Генрих фон Клейст', href: './about.html#author' }, { label: 'Об авторе и пьесе' }];
  return `<div class="site-width">${breadcrumbs(crumbs, base)}<main id="main-content"><header class="subpage-intro"><p class="page-eyebrow">За текстом</p><h1 class="page-title">Автор и пьеса</h1><p class="page-lead">История молодого мечтателя, который победил в сражении и оказался перед лицом смертного приговора.</p></header><div class="about-layout"><aside class="about-portrait">${coverMarkup(base)}<p class="portrait-caption">Генрих фон Клейст<br>Немецкий драматург и прозаик</p></aside><div class="about-copy"><section class="about-section" id="author"><h2>Генрих фон Клейст</h2><p>Генрих фон Клейст родился во Франкфурте-на-Одере в 1777 году и прожил всего 34 года. Его жизнь и творчество пришлись на рубеж XVIII и XIX веков — время, когда немецкая литература искала новый язык для изображения внутреннего мира человека.</p><p>Клейст писал драмы и новеллы. Среди его произведений — <em>«Разбитый кувшин»</em>, <em>«Пентесилея»</em> и <em>«Михаэль Кольхаас»</em>. В них обычный порядок вещей внезапно рушится, а герою приходится сделать выбор, который невозможно отменить.</p><p>«Принц Фридрих Гомбургский» — одно из его последних произведений. Клейст не увидел ни его публикации, ни постановки: писатель умер в 1811 году.</p></section><section class="about-section"><h2>История, ставшая драмой</h2><p>Действие происходит в Бранденбурге в 1675 году, во время войны со Швецией. Молодой принц Фридрих Гомбургский должен ждать сигнала к атаке. Но, уверенный, что любимый правитель погиб в бою, он бросает свою конницу вперёд и приносит армии победу.</p><p>Курфюрст Фридрих Вильгельм не может простить неповиновение. Принцу выносят смертный приговор. Его любовь к Наталии, страх перед казнью и достоинство человека вступают в спор с законом государства.</p><p>У пьесы есть историческая основа: сражение при Фербеллине действительно произошло 28 июня 1675 года. Однако Клейст изменил возраст и характер реального принца и придумал обстоятельства его испытания. Не историческая точность, а вопрос о свободе и долге находится в центре этой драмы.</p></section><blockquote class="about-quote"><p>«Таких вещей не достают во сне».</p><cite>Фридрих Вильгельм · первое действие</cite></blockquote><section class="about-section"><h2>Сон, приказ и свобода</h2><p>Пьеса начинается ночью, когда принц во сне плетёт лавровый венок, и заканчивается возвращением в тот же сад. Видение, любовь, военный приказ и приговор образуют круг. То, что казалось мечтой, становится действительностью — но совсем не так, как представлял себе герой.</p><p>Клейст не предлагает простого ответа. Курфюрст требует подчинения закону, однако именно он ставит принца в положение, в котором тот должен свободно принять этот закон. Победа, которой добился принц, оказывается только началом его испытания.</p><p>Читая эту пьесу, стоит обращать внимание не только на слова героев, но и на то, как они меняются: от юношеского порыва — к страху, от страха — к ответственности за собственное решение.</p></section><section class="about-section"><h2>Пьеса в подробностях</h2><dl class="book-details"><dt>Оригинальное название</dt><dd lang="de">Prinz Friedrich von Homburg</dd><dt>Автор</dt><dd>Генрих фон Клейст (1777–1811)</dd><dt>Когда написана</dt><dd>1809–1810</dd><dt>Первое издание</dt><dd>1821</dd><dt>Место и время действия</dt><dd>Бранденбург, 1675 год</dd><dt>Язык оригинала</dt><dd>Немецкий</dd><dt>Перевод</dt><dd>Собственный перевод для «Тихого архива»</dd></dl></section><section class="about-section" id="edition"><h2>Об этом издании</h2><p>«Тихий архив» — пространство для внимательного и неспешного чтения. Здесь нет необходимости торопиться: можно выбрать удобный размер шрифта, спокойное оформление и вернуться к сохранённому месту в другой день.</p><p>В издании представлен полный текст пьесы на русском языке. Перевод выполнен по немецкому оригиналу; стихотворная форма передана свободным стихом. Все пять действий и их явления сохранены. Краткие пояснения об истории и героях отделены от самого текста.</p><p>Настройки, закладки и прогресс хранятся только в вашем браузере. Для чтения не нужны учётная запись или подключение к библиотечным сервисам.</p><a class="small-link" href="${link(base, 'preface.html')}">Посвящение и полный список действующих лиц ${icon('arrow-right')}</a></section><div class="about-source"><p>Текст пьесы Генриха фон Клейста находится в общественном достоянии. Источник немецкого оригинала: <a href="https://www.gutenberg.org/ebooks/6723" target="_blank" rel="noopener noreferrer">Project Gutenberg · Prinz Friedrich von Homburg ${icon('arrow-up-right', 'sm')}</a>.</p><a class="button button-outline" href="${link(base, 'read/action-1-scene-1.html')}" style="margin-top:13px">Начать чтение ${icon('arrow-right')}</a></div></div></div></main></div>`;
}

export function renderCharacters(base = './') {
  const crumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Принц Фридрих Гомбургский', href: './home.html' }, { label: 'Действующие лица' }];
  return `<div class="site-width">${breadcrumbs(crumbs, base)}<main id="main-content"><header class="subpage-intro"><p class="page-eyebrow">Герои пьесы</p><h1 class="page-title">Действующие лица</h1><p class="page-lead">Двор и армия Бранденбурга. У каждого — своя мера долга, любви и верности.</p></header><div class="people-toolbar"><div class="filter-tabs" role="group" aria-label="Кто действует в пьесе"><button class="filter-tab active" data-person-filter="all" aria-pressed="true">Все герои</button><button class="filter-tab" data-person-filter="court" aria-pressed="false">Двор</button><button class="filter-tab" data-person-filter="army" aria-pressed="false">Армия</button></div><label class="input-with-icon">${icon('search')}<input id="people-search" type="search" placeholder="Найти героя…" aria-label="Найти действующее лицо" autocomplete="off"></label></div><div class="people-grid">${PEOPLE.map(person => `<article class="person-card" data-person-group="${person.group}" data-person-name="${escapeHTML((person.name + ' ' + person.role).toLowerCase())}"><span class="person-initial" aria-hidden="true">${person.initial}</span><p class="person-role">${person.role}</p><h2 class="person-name">${person.name}</h2><p class="person-description">${person.description}</p><a class="small-link" href="${link(base, `read/action-${person.act}.html`)}">В ${person.act === 1 ? 'первом' : person.act === 2 ? 'втором' : 'третьем'} действии ${icon('arrow-right')}</a></article>`).join('')}</div><p class="people-empty" data-people-empty hidden>Такого героя не найдено. Попробуйте другое имя.</p></main></div>`;
}

export function renderBookmarks(base = './') {
  const crumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Мои закладки' }];
  return `<div class="site-width">${breadcrumbs(crumbs, base)}<main id="main-content"><header class="subpage-intro"><p class="page-eyebrow">Ваша библиотека</p><h1 class="page-title">Мои закладки</h1><p class="page-lead">Сохранённые книги и места, к которым хочется вернуться.</p></header><section class="bookmarks-content" aria-label="Сохранённое"><div data-bookmarks-list></div><div class="empty-bookmarks" data-bookmarks-empty><span class="empty-icon">${icon('bookmark')}</span><h2>Здесь останутся ваши страницы</h2><p>Добавляйте книги в закладки и сохраняйте понравившиеся фрагменты. Всё это останется здесь — до вашего следующего визита.</p><a class="button button-primary" href="${link(base, 'home.html')}">Перейти к книге ${icon('arrow-right')}</a></div></section></main></div>`;
}

export function renderDialogs(base = './') {
  return `<dialog id="settings-dialog" class="settings-dialog" aria-labelledby="settings-title"><div class="dialog-content"><header class="dialog-heading"><div><h2 id="settings-title">Настроить чтение</h2><p>Устройтесь поудобнее. Настройки сохраняются автоматически.</p></div><button class="icon-button" data-close-dialog aria-label="Закрыть настройки">${icon('x')}</button></header><div class="setting-group"><p class="setting-label">Шрифт текста</p><div class="segmented" role="group" aria-label="Шрифт текста"><button data-setting="font" data-value="serif" class="active" aria-pressed="true" style="font-family:var(--serif)">Книжный</button><button data-setting="font" data-value="sans" aria-pressed="false">Строгий</button></div></div><div class="setting-group setting-row"><span class="setting-label">Размер текста</span><div class="font-size-controls"><button data-font-step="-1" aria-label="Уменьшить размер шрифта">А−</button><output data-font-output aria-live="polite">19</output><button data-font-step="1" aria-label="Увеличить размер шрифта">А+</button></div></div><div class="setting-group"><p class="setting-label">Оформление</p><div class="theme-options" role="group" aria-label="Цветовая тема"><button class="theme-option active" data-setting="theme" data-value="light" data-theme="light" aria-pressed="true"><span class="theme-sample">Аа</span><span>Светлое</span></button><button class="theme-option" data-setting="theme" data-value="paper" data-theme="paper" aria-pressed="false"><span class="theme-sample">Аа</span><span>Бумажное</span></button><button class="theme-option" data-setting="theme" data-value="dark" data-theme="dark" aria-pressed="false"><span class="theme-sample">Аа</span><span>Ночное</span></button></div></div><div class="settings-columns"><div class="setting-group"><p class="setting-label">Строки</p><div class="segmented" role="group" aria-label="Перенос строк"><button data-setting="lines" data-value="verse" class="active" aria-pressed="true">Как в тексте</button><button data-setting="lines" data-value="prose" aria-pressed="false">Сплошной</button></div></div><div class="setting-group"><p class="setting-label">Интервал</p><div class="segmented" role="group" aria-label="Межстрочный интервал"><button data-setting="spacing" data-value="normal" class="active" aria-pressed="false">Обычный</button><button data-setting="spacing" data-value="relaxed" aria-pressed="true">Свободный</button></div></div></div><div class="setting-group" style="margin-top:22px;margin-bottom:0"><p class="setting-label">Ширина строки</p><div class="segmented" role="group" aria-label="Ширина строки"><button data-setting="width" data-value="narrow" aria-pressed="false">Узкая</button><button data-setting="width" data-value="normal" class="active" aria-pressed="true">Обычная</button><button data-setting="width" data-value="wide" aria-pressed="false">Широкая</button></div></div><div class="settings-bottom"><button class="button-text" data-reset-settings>Сбросить настройки</button><button class="button button-primary" data-close-dialog>Готово ${icon('check')}</button></div></div></dialog>
  <dialog id="search-dialog" class="search-dialog" aria-labelledby="search-title"><div class="dialog-content"><header class="dialog-heading"><div><h2 id="search-title">Поиск по книге</h2><p>По названию, героям и тексту всех пяти действий</p></div><button class="icon-button" data-close-dialog aria-label="Закрыть поиск">${icon('x')}</button></header><label class="search-input-wrap">${icon('search')}<input id="book-search-input" type="search" placeholder="Что хотите найти?" aria-label="Поиск в пьесе" autocomplete="off"><span class="search-shortcut">ESC</span></label><div id="search-content"><p class="search-hint">Начните вводить слово или фразу.</p><div class="search-suggestions"><button data-search-suggestion="принц">Принц</button><button data-search-suggestion="Наталия">Наталия</button><button data-search-suggestion="Фербеллин">Фербеллин</button><button data-search-suggestion="курфюрст">Курфюрст</button></div><a class="search-work" data-search-work href="${base}home.html">${icon('book')}<div><h3 class="search-work-title">Принц Фридрих Гомбургский</h3><p>Генрих фон Клейст · пьеса в пяти действиях</p></div></a></div></div></dialog>
  <dialog id="help-dialog" aria-labelledby="help-title"><div class="dialog-content"><header class="dialog-heading"><div><h2 id="help-title">Устройтесь поудобнее</h2><p>Несколько мелочей для спокойного чтения</p></div><button class="icon-button" data-close-dialog aria-label="Закрыть справку">${icon('x')}</button></header><div class="help-list"><div class="help-item">${icon('sliders')}<div><h3>Текст по вашему вкусу</h3><p>Меняйте шрифт, размер и тему оформления. Книжный и строгий шрифты, светлая, бумажная и ночная темы.</p></div></div><div class="help-item">${icon('bookmark')}<div><h3>Возвращайтесь к своим страницам</h3><p>Кнопка закладки сохранит текущее место. Значок рядом с репликой запомнит конкретный фрагмент.</p></div></div><div class="help-item">${icon('lock')}<div><h3>Ничего не потеряется</h3><p>Прогресс, настройки и закладки хранятся в вашем браузере. Они доступны при следующем посещении с этого устройства.</p></div></div><div class="help-item">${icon('search')}<div><h3>Находите нужное</h3><p>Поиск работает по всей пьесе. На странице чтения стрелки на клавиатуре помогают перейти к соседнему явлению.</p></div></div></div><div class="help-keys"><span><kbd>Ctrl K</kbd>Поиск</span><span><kbd>← →</kbd>Действия</span><span><kbd>Esc</kbd>Закрыть окно</span></div><div class="settings-bottom"><span></span><button class="button button-primary" data-close-dialog>Понятно ${icon('check')}</button></div></div></dialog>
  <dialog id="confirm-dialog" aria-labelledby="confirm-title"><div class="dialog-content"><header class="dialog-heading"><div><h2 id="confirm-title">Удалить закладки?</h2><p>Сохранённые книга и фрагменты будут удалены из этого браузера. Настройки чтения и прогресс останутся.</p></div></header><div class="confirm-actions"><button class="button button-outline" data-close-dialog>Отмена</button><button class="button button-primary" data-confirm-clear>Удалить</button></div></div></dialog><div class="toast" role="status" aria-live="polite"></div>`;
}

export function renderShell(page, base = './') {
  let content;
  const scene = page.match(/^scene(\d+)-(\d+)$/);
  const act = page.match(/^act(\d+)$/);
  if (scene) content = renderSceneReader(Number(scene[1]), Number(scene[2]), base);
  else if (act) content = renderReader(Number(act[1]), base);
  else if (page === 'home') content = renderHome(base);
  else if (page === 'about') content = renderAbout(base);
  else if (page === 'preface') content = renderPreface(base);
  else if (page === 'characters') content = renderCharacters(base);
  else content = renderBookmarks(base);
  return renderHeader(page, base) + content + renderFooter(base) + renderDialogs(base);
}
