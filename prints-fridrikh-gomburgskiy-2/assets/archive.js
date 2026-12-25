/* Тихий архив — приложение для чтения, без внешних зависимостей. */
(() => {
const DEDICATION = {
  addressee: 'Её королевскому высочеству принцессе Амалии Марии Анне, супруге принца Вильгельма Прусского, брата его величества короля, урождённой принцессе Гессен-Гомбургской.',
  verse: 'Взирая ввысь, среди людской толпы,\nБард благоговейной касается струн.\nТо утешает, то ранит их звучанье,\nИ сам он не радуется такому отзыву.\nНо в кругу людей он думает об одной,\nКоторой посвящены чувства его груди:\nОна держит в руках награду, что достанется ему,\nИ если она венчает его, его венчают все.'
};

const DRAMATIS_PERSONAE = [
  ['Фридрих Вильгельм', 'курфюрст Бранденбургский'],
  ['Курфюрстина', 'его супруга'],
  ['Принцесса Наталия Оранская', 'его племянница, командир драгунского полка'],
  ['Фельдмаршал Дёрфлинг', 'главнокомандующий'],
  ['Принц Фридрих Артур Гомбургский', 'генерал кавалерии'],
  ['Полковник Коттвиц', 'из полка принцессы Оранской'],
  ['Геннингс', 'полковник пехоты'],
  ['Граф Трухс', 'полковник пехоты'],
  ['Граф Гогенцоллерн', 'из свиты курфюрста'],
  ['Фон дер Гольц', 'ротмистр'],
  ['Граф Георг фон Шпаррен', 'ротмистр'],
  ['Штранц', 'ротмистр'],
  ['Зигфрид фон Мёрнер', 'ротмистр'],
  ['Граф Рейсс', 'ротмистр']
];

function escape(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

function sceneMarkup(scene, actNumber, sceneIndex, icon) {
  return `<h2 class="scene-heading" id="scene-${sceneIndex + 1}" data-scene="${sceneIndex + 1}">${escape(scene.title)}</h2>${scene.blocks.map((block, blockIndex) => {
    if (block.type === 'direction') return `<p class="stage-direction">${escape(block.text)}</p>`;
    const id = `act-${actNumber}-scene-${sceneIndex + 1}-line-${blockIndex + 1}`;
    return `<div class="speech" id="${id}" data-scene="${sceneIndex + 1}" data-speaker="${escape(block.speaker)}" data-fragment-text="${escape(block.text)}"><button class="bookmark-paragraph" data-bookmark-fragment="${id}" aria-label="Сохранить этот фрагмент">${icon('bookmark')}</button><p class="speaker">${escape(block.speaker)}${block.direction ? ` <span class="inline-direction">${escape(block.direction)}</span>` : ''}</p><p class="verse">${escape(block.text)}</p></div>`;
  }).join('')}`;
}

function renderReaderPage({ actNumber, sceneNumber = 0, base = './', ACTIONS, actionData, minutesFor, breadcrumbs, icon }) {
  const meta = ACTIONS.find(a => a.id === actNumber) || ACTIONS[0];
  const act = actionData(meta.id);
  const sceneMode = sceneNumber > 0;
  const scene = sceneMode ? act?.scenes[sceneNumber - 1] : null;
  if (sceneMode && (!scene || !Number.isInteger(sceneNumber))) return `<div class="site-width"><main id="main-content" class="subpage-intro"><p class="page-eyebrow">Тихий архив</p><h1 class="page-title">Такой страницы нет</h1><p class="page-lead">Вы можете вернуться к оглавлению и выбрать нужное действие или явление.</p><a class="button button-primary" href="${base}home.html" style="margin-top:25px">К оглавлению ${icon('arrow-right')}</a></main></div>`;
  const sceneCount = act?.scenes.length || 1;
  const sceneMinutes = scene ? Math.max(1, Math.ceil(scene.blocks.map(b => b.text || '').join(' ').split(/\s+/).filter(Boolean).length / 190)) : 0;
  const crumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Принц Фридрих Гомбургский', href: './home.html' }, { label: meta.title, href: sceneMode ? `./read/action-${meta.id}.html` : '' }];
  const firstSceneHref = a => `${base}read/action-${a}-scene-1.html`;
  const sceneHref = (a, s) => `${base}read/action-${a}-scene-${s}.html`;
  const next = sceneMode && sceneNumber < sceneCount ? { href: sceneHref(meta.id, sceneNumber + 1), title: act.scenes[sceneNumber].title, label: 'Продолжить чтение' } : meta.id < 5 ? { href: firstSceneHref(meta.id + 1), title: ACTIONS[meta.id].title, label: 'Следующее действие' } : { href: `${base}home.html`, title: 'Вернуться к оглавлению', label: 'Тихий архив' };
  let previous = null;
  if (sceneMode && sceneNumber > 1) previous = { href: sceneHref(meta.id, sceneNumber - 1), title: act.scenes[sceneNumber - 2].title };
  else if (sceneMode && meta.id > 1) {
    const previousAct = actionData(meta.id - 1);
    const lastScene = previousAct?.scenes.length || 1;
    previous = { href: sceneHref(meta.id - 1, lastScene), title: previousAct?.scenes[lastScene - 1]?.title || ACTIONS[meta.id - 2].title };
  } else if (!sceneMode && meta.id > 1) previous = { href: firstSceneHref(meta.id - 1), title: ACTIONS[meta.id - 2].title };
  const article = act ? sceneMode ? sceneMarkup(scene, meta.id, sceneNumber - 1, icon) : act.scenes.map((s, i) => sceneMarkup(s, meta.id, i, icon)).join('') : '<p>Текст готовится к публикации.</p>';
  const targetLabel = sceneMode ? 'явление' : 'действие';
  return `<div class="reading-progress-top" aria-hidden="true"><span data-top-progress></span></div><div class="site-width">${breadcrumbs(crumbs, base)}
  <div class="reading-navline"><div class="reading-backlinks"><a class="back-link" href="${base}home.html">${icon('arrow-left')}К оглавлению</a><a class="reading-mode-link" href="${sceneMode ? `${base}read/action-${meta.id}.html` : firstSceneHref(meta.id)}">${icon('book')}<span>${sceneMode ? 'Всё действие' : 'По явлениям'}</span></a></div><div class="reading-tools"><button data-open-search aria-label="Поиск по всей пьесе">${icon('search')}<span class="tool-label">Поиск</span></button><button data-open-settings aria-label="Настроить чтение">${icon('sliders')}<span class="tool-label">Настроить</span></button><button data-bookmark-position aria-label="Сохранить место чтения">${icon('bookmark')}<span class="tool-label" data-position-label>Закладка</span></button></div></div>
  <main id="main-content" class="reading-layout">
    <aside class="reader-sidebar" aria-label="Оглавление пьесы"><p class="sidebar-label">Генрих фон Клейст</p><a class="sidebar-book" href="${base}home.html">Принц Фридрих<br>Гомбургский</a><nav class="sidebar-actions" aria-label="Действия пьесы">${ACTIONS.map(a => `<a class="sidebar-action ${a.id === meta.id ? 'active' : ''}" href="${firstSceneHref(a.id)}" ${a.id === meta.id ? 'aria-current="true"' : ''}><span class="sidebar-roman">${a.roman}</span><span>${a.title}</span></a>`).join('')}</nav><div class="scene-navigation"><p class="sidebar-label">На этой странице</p><div class="scene-links">${(act?.scenes || [{ title: 'Явление первое' }]).map((s, i) => `<a class="${sceneMode && sceneNumber === i + 1 ? 'active' : ''}" href="${sceneHref(meta.id, i + 1)}" ${sceneMode && sceneNumber === i + 1 ? 'aria-current="page"' : ''}>${escape(s.title)}</a>`).join('')}</div></div></aside>
    <section class="reader-main"><header class="reader-heading"><p class="author-eyebrow">Генрих фон Клейст</p><h1>${meta.title}</h1>${sceneMode ? `<p class="reader-scene-title">${escape(scene?.title || '')}</p>` : ''}<p class="reader-summary">${meta.subtitle}</p><div class="reader-meta"><span>${meta.roman} из V</span><span class="fact-dot"></span><span>${sceneMode ? `Явление ${sceneNumber} из ${sceneCount} · ≈ ${sceneMinutes} мин` : `≈ ${minutesFor(act)} мин чтения`}</span>${sceneMode ? '' : `<span class="fact-dot"></span><span>${sceneCount} явлений</span>`}</div><button class="mobile-bookmark" data-bookmark-position>${icon('bookmark')}<span data-position-label>Сохранить место чтения</span></button></header><div class="chapter-ornament" aria-hidden="true">${icon('laurel')}</div>
    <article class="book-text" id="reading-text" aria-label="${meta.title}${sceneMode ? ` — ${scene?.title}` : ''}" data-act="${meta.id}" data-scene-number="${sceneNumber}" data-reading-mode="${sceneMode ? 'scene' : 'act'}">${article}</article>
    <div class="end-of-action"><span class="end-mark" aria-hidden="true">❧</span><p>${sceneMode ? 'Здесь заканчивается ' + (sceneNumber === 1 ? 'первое явление' : scene?.title.toLowerCase() || 'явление') + '.' : 'Здесь заканчивается ' + ['первое действие', 'второе действие', 'третье действие', 'четвёртое действие', 'пятое действие'][meta.id - 1] + '.'}</p><button class="button-text" data-mark-read>${icon('check-circle')}<span>Отметить ${targetLabel} прочитанным</span></button>${!sceneMode && meta.id === 5 ? `<div class="toc-extra" style="justify-content:center;margin-top:12px"><a class="small-link" href="${base}home.html">Вернуться к книге</a><a class="small-link" href="${base}about.html#author">Об авторе</a></div>` : ''}</div>
    <a class="next-action-card" href="${next.href}"><span><span class="next-label">${next.label}</span><span class="next-title">${next.title}</span></span>${icon('arrow-right')}</a>
    ${previous ? `<div class="prev-action-link"><a href="${previous.href}">${icon('arrow-left')}${previous.title}</a></div>` : ''}</section>
    <aside class="reader-aside" aria-label="Ваше чтение"><p class="reading-status-label">Ваше чтение</p><p class="reading-status-title"><strong>${meta.roman} действие</strong>${sceneMode ? `<br>Явление ${sceneNumber} из ${sceneCount}` : ' из пяти'}</p><div class="progress-track"><div class="progress-fill" data-act-progress></div></div><p class="reading-status-percent"><span data-act-percent>0</span>% этого ${targetLabel === 'явление' ? 'явления' : 'действия'}</p><p class="autosave-note">${icon('lock')}<span>Прогресс сохраняется<br>в вашем браузере</span></p><button class="reader-bookmark" data-bookmark-position>${icon('bookmark')}<span data-position-label>Добавить закладку</span></button><div class="aside-small-divider"></div><div class="quick-type"><button data-font-step="-1" aria-label="Уменьшить шрифт">А−</button><span>Размер текста</span><button data-font-step="1" aria-label="Увеличить шрифт">А+</button></div><div class="aside-small-divider"></div><p class="reader-credit">Перевод с немецкого<br>По оригиналу Генриха фон Клейста. Действия и явления сохранены.</p><a class="reader-person-link" href="${base}characters.html">Действующие лица ${icon('arrow-up-right')}</a></aside>
  </main></div>
  <div class="reader-bottom-bar"><nav class="reader-bottom-inner" aria-label="Навигация по пьесе">${previous ? `<a class="back-link" href="${previous.href}" aria-label="Предыдущая страница">${icon('arrow-left')}<span class="bottom-toc-label">Назад</span></a>` : `<a class="back-link" href="${base}home.html" aria-label="К оглавлению">${icon('arrow-left')}<span class="bottom-toc-label">Оглавление</span></a>`}<div class="bottom-progress"><div class="progress-track"><div class="progress-fill" data-total-progress></div></div><p class="bottom-progress-label"><span data-total-percent>0</span>% пьесы прочитано</p></div><a class="bottom-next" href="${next.href}">${next.title}${icon('arrow-right')}</a></nav></div>`;
}


const ACTIONS = [
  { id: 1, roman: 'I', title: 'Действие первое', subtitle: 'Сон, любовь и воинский приказ', description: 'Ночной сад. Лавровый венок и перчатка Наталии.' },
  { id: 2, roman: 'II', title: 'Действие второе', subtitle: 'Победа, добытая без приказа', description: 'Фербеллин. Битва, которая меняет судьбу принца.' },
  { id: 3, roman: 'III', title: 'Действие третье', subtitle: 'Долг и смертный приговор', description: 'Берлин. Арест и приговор военного суда.' },
  { id: 4, roman: 'IV', title: 'Действие четвёртое', subtitle: 'Письмо, которое меняет всё', description: 'Страх смерти. Письмо курфюрста и выбор принца.' },
  { id: 5, roman: 'V', title: 'Действие пятое', subtitle: 'Сон становится явью', description: 'Последнее утро. Возвращение в ночной сад.' }
];

const PEOPLE = [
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

function icon(name, extra = '') {
  return `<svg class="icon ${extra}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.book}</svg>`;
}

function brandMark() {
  return '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11C15 7 8 7 4 8v23c5-1 11 0 16 4 5-4 11-5 16-4V8c-4-1-11-1-16 3Zm0 0v24M8 13c3-.3 5 .3 8 2m-8 3c3-.3 5 .3 8 2m-8 3c3-.3 5 .3 8 2m8-10c3-1.7 5-2.3 8-2m-8 7c3-1.7 5-2.3 8-2m-8 7c3-1.7 5-2.3 8-2"/><path d="m20 2 1 2.5L23.5 5 21 6l-1 2.5L19 6l-2.5-1L19 4.5 20 2Z" stroke-width="1"/></svg>';
}

function sprig() {
  return '<svg viewBox="0 0 60 110" aria-hidden="true"><path d="M13 108C17 79 26 45 39 4M18 84C5 78 3 68 5 58c12 4 17 13 13 26Zm5-17C11 61 12 49 15 40c11 6 13 16 8 27Zm6-18c-9-8-7-20-3-29 9 7 9 18 3 29Zm6-20C28 20 31 10 37 3c8 10 6 19-2 26ZM19 82c3-14 13-21 24-21-1 12-10 20-24 21Zm7-23c3-14 13-21 24-21-2 13-11 21-24 21Zm7-21c1-12 9-20 20-23-1 12-9 21-20 23Z"/></svg>';
}

function escapeHTML(value) {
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

function minutesFor(action) {
  return Math.max(1, Math.ceil(actionWords(action) / 190));
}

function totalMinutes() {
  const count = texts().reduce((sum, a) => sum + actionWords(a), 0);
  return count ? Math.ceil(count / 190 / 5) * 5 : 100;
}

function formatMinutes(minutes) {
  if (minutes < 60) return `≈ ${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `≈ ${hours} ч${rest ? ` ${rest} мин` : ''}`;
}

function link(base, path) { return base + path; }

function renderHeader(page, base = './') {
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

function renderFooter(base = './') {
  return `<footer class="site-footer"><div class="site-width footer-inner"><div class="footer-left"><a class="footer-brand" href="${link(base, 'home.html')}">${brandMark()}Тихий архив</a><span class="footer-motto">Хорошим историям не нужна спешка.</span></div><nav class="footer-links" aria-label="Дополнительная навигация"><a href="${link(base, 'home.html')}">Библиотека</a><a href="${link(base, 'about.html#edition')}">Об издании</a><button data-open-help>Как читать</button><button data-scroll-top>Наверх ${icon('arrow-up')}</button></nav></div></footer>`;
}

function breadcrumbs(parts, base = './') {
  const content = parts.map((part, i) => {
    const separator = i ? '<span class="slash" aria-hidden="true">/</span>' : '';
    const label = escapeHTML(part.label);
    const href = part.href ? escapeHTML(part.href.startsWith('./') ? base + part.href.slice(2) : part.href) : '';
    return separator + (part.href ? `<a href="${href}">${label}</a>` : `<span aria-current="page">${label}</span>`);
  }).join('');
  return `<nav class="breadcrumbs" aria-label="Путь к странице">${content}</nav>`;
}

function coverMarkup(base = './') {
  return `<div class="book-cover" aria-label="Книга «Принц Фридрих Гомбургский»"><div class="cover-border"><p class="cover-author">ГЕНРИХ ФОН КЛЕЙСТ</p><p class="cover-title">Prinz Friedrich<br>von Homburg</p><img class="cover-image" src="${link(base, 'images/homburg-engraving.jpg')}" alt="Старинная гравюра: молодой принц в военном плаще в саду у дворца" width="1080" height="1440"><p class="cover-imprint">EIN SCHAUSPIEL · 1811</p></div></div>`;
}

function renderHome(base = './') {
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

function renderReader(actNumber, base = './', sceneNumber = 0) {
  return renderReaderPage({ actNumber, sceneNumber, base, ACTIONS, actionData, minutesFor, breadcrumbs, icon });
}

function renderSceneReader(actNumber, sceneNumber, base = './') {
  return renderReader(actNumber, base, sceneNumber);
}

function renderPreface(base = './') {
  const crumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Принц Фридрих Гомбургский', href: './home.html' }, { label: 'Перед первым действием' }];
  return `<div class="site-width">${breadcrumbs(crumbs, base)}<main id="main-content" class="preface-main"><header class="subpage-intro"><p class="page-eyebrow">Принц Фридрих Гомбургский</p><h1 class="page-title">Перед первым действием</h1><p class="page-lead">Посвящение Генриха фон Клейста и действующие лица пьесы.</p></header><section class="preface-dedication"><h2 class="preface-label">Посвящение</h2><p class="dedication-addressee">${DEDICATION.addressee}</p><div class="dedication-verse">${DEDICATION.verse}</div></section><section class="dramatis-personae" aria-labelledby="dramatis-title"><h2 id="dramatis-title">Действующие лица</h2><dl>${DRAMATIS_PERSONAE.map(([name, role]) => `<div><dt>${name}</dt><dd>${role}</dd></div>`).join('')}</dl><p class="preface-note">Офицеры, капралы и всадники. Придворные кавалеры и дамы. Пажи. Гайдуки. Слуги. Люди всякого возраста и пола.</p></section><div class="preface-actions"><a class="button button-primary" href="${link(base, 'read/action-1-scene-1.html')}">Перейти к первому действию ${icon('arrow-right')}</a><a class="small-link" href="${link(base, 'home.html')}">${icon('arrow-left')}К оглавлению</a></div></main></div>`;
}

function renderAbout(base = './') {
  const crumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Генрих фон Клейст', href: './about.html#author' }, { label: 'Об авторе и пьесе' }];
  return `<div class="site-width">${breadcrumbs(crumbs, base)}<main id="main-content"><header class="subpage-intro"><p class="page-eyebrow">За текстом</p><h1 class="page-title">Автор и пьеса</h1><p class="page-lead">История молодого мечтателя, который победил в сражении и оказался перед лицом смертного приговора.</p></header><div class="about-layout"><aside class="about-portrait">${coverMarkup(base)}<p class="portrait-caption">Генрих фон Клейст<br>Немецкий драматург и прозаик</p></aside><div class="about-copy"><section class="about-section" id="author"><h2>Генрих фон Клейст</h2><p>Генрих фон Клейст родился во Франкфурте-на-Одере в 1777 году и прожил всего 34 года. Его жизнь и творчество пришлись на рубеж XVIII и XIX веков — время, когда немецкая литература искала новый язык для изображения внутреннего мира человека.</p><p>Клейст писал драмы и новеллы. Среди его произведений — <em>«Разбитый кувшин»</em>, <em>«Пентесилея»</em> и <em>«Михаэль Кольхаас»</em>. В них обычный порядок вещей внезапно рушится, а герою приходится сделать выбор, который невозможно отменить.</p><p>«Принц Фридрих Гомбургский» — одно из его последних произведений. Клейст не увидел ни его публикации, ни постановки: писатель умер в 1811 году.</p></section><section class="about-section"><h2>История, ставшая драмой</h2><p>Действие происходит в Бранденбурге в 1675 году, во время войны со Швецией. Молодой принц Фридрих Гомбургский должен ждать сигнала к атаке. Но, уверенный, что любимый правитель погиб в бою, он бросает свою конницу вперёд и приносит армии победу.</p><p>Курфюрст Фридрих Вильгельм не может простить неповиновение. Принцу выносят смертный приговор. Его любовь к Наталии, страх перед казнью и достоинство человека вступают в спор с законом государства.</p><p>У пьесы есть историческая основа: сражение при Фербеллине действительно произошло 28 июня 1675 года. Однако Клейст изменил возраст и характер реального принца и придумал обстоятельства его испытания. Не историческая точность, а вопрос о свободе и долге находится в центре этой драмы.</p></section><blockquote class="about-quote"><p>«Таких вещей не достают во сне».</p><cite>Фридрих Вильгельм · первое действие</cite></blockquote><section class="about-section"><h2>Сон, приказ и свобода</h2><p>Пьеса начинается ночью, когда принц во сне плетёт лавровый венок, и заканчивается возвращением в тот же сад. Видение, любовь, военный приказ и приговор образуют круг. То, что казалось мечтой, становится действительностью — но совсем не так, как представлял себе герой.</p><p>Клейст не предлагает простого ответа. Курфюрст требует подчинения закону, однако именно он ставит принца в положение, в котором тот должен свободно принять этот закон. Победа, которой добился принц, оказывается только началом его испытания.</p><p>Читая эту пьесу, стоит обращать внимание не только на слова героев, но и на то, как они меняются: от юношеского порыва — к страху, от страха — к ответственности за собственное решение.</p></section><section class="about-section"><h2>Пьеса в подробностях</h2><dl class="book-details"><dt>Оригинальное название</dt><dd lang="de">Prinz Friedrich von Homburg</dd><dt>Автор</dt><dd>Генрих фон Клейст (1777–1811)</dd><dt>Когда написана</dt><dd>1809–1810</dd><dt>Первое издание</dt><dd>1821</dd><dt>Место и время действия</dt><dd>Бранденбург, 1675 год</dd><dt>Язык оригинала</dt><dd>Немецкий</dd><dt>Перевод</dt><dd>Собственный перевод для «Тихого архива»</dd></dl></section><section class="about-section" id="edition"><h2>Об этом издании</h2><p>«Тихий архив» — пространство для внимательного и неспешного чтения. Здесь нет необходимости торопиться: можно выбрать удобный размер шрифта, спокойное оформление и вернуться к сохранённому месту в другой день.</p><p>В издании представлен полный текст пьесы на русском языке. Перевод выполнен по немецкому оригиналу; стихотворная форма передана свободным стихом. Все пять действий и их явления сохранены. Краткие пояснения об истории и героях отделены от самого текста.</p><p>Настройки, закладки и прогресс хранятся только в вашем браузере. Для чтения не нужны учётная запись или подключение к библиотечным сервисам.</p><a class="small-link" href="${link(base, 'preface.html')}">Посвящение и полный список действующих лиц ${icon('arrow-right')}</a></section><div class="about-source"><p>Текст пьесы Генриха фон Клейста находится в общественном достоянии. Источник немецкого оригинала: <a href="https://www.gutenberg.org/ebooks/6723" target="_blank" rel="noopener noreferrer">Project Gutenberg · Prinz Friedrich von Homburg ${icon('arrow-up-right', 'sm')}</a>.</p><a class="button button-outline" href="${link(base, 'read/action-1-scene-1.html')}" style="margin-top:13px">Начать чтение ${icon('arrow-right')}</a></div></div></div></main></div>`;
}

function renderCharacters(base = './') {
  const crumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Принц Фридрих Гомбургский', href: './home.html' }, { label: 'Действующие лица' }];
  return `<div class="site-width">${breadcrumbs(crumbs, base)}<main id="main-content"><header class="subpage-intro"><p class="page-eyebrow">Герои пьесы</p><h1 class="page-title">Действующие лица</h1><p class="page-lead">Двор и армия Бранденбурга. У каждого — своя мера долга, любви и верности.</p></header><div class="people-toolbar"><div class="filter-tabs" role="group" aria-label="Кто действует в пьесе"><button class="filter-tab active" data-person-filter="all" aria-pressed="true">Все герои</button><button class="filter-tab" data-person-filter="court" aria-pressed="false">Двор</button><button class="filter-tab" data-person-filter="army" aria-pressed="false">Армия</button></div><label class="input-with-icon">${icon('search')}<input id="people-search" type="search" placeholder="Найти героя…" aria-label="Найти действующее лицо" autocomplete="off"></label></div><div class="people-grid">${PEOPLE.map(person => `<article class="person-card" data-person-group="${person.group}" data-person-name="${escapeHTML((person.name + ' ' + person.role).toLowerCase())}"><span class="person-initial" aria-hidden="true">${person.initial}</span><p class="person-role">${person.role}</p><h2 class="person-name">${person.name}</h2><p class="person-description">${person.description}</p><a class="small-link" href="${link(base, `read/action-${person.act}.html`)}">В ${person.act === 1 ? 'первом' : person.act === 2 ? 'втором' : 'третьем'} действии ${icon('arrow-right')}</a></article>`).join('')}</div><p class="people-empty" data-people-empty hidden>Такого героя не найдено. Попробуйте другое имя.</p></main></div>`;
}

function renderBookmarks(base = './') {
  const crumbs = [{ label: 'Библиотека', href: './home.html' }, { label: 'Мои закладки' }];
  return `<div class="site-width">${breadcrumbs(crumbs, base)}<main id="main-content"><header class="subpage-intro"><p class="page-eyebrow">Ваша библиотека</p><h1 class="page-title">Мои закладки</h1><p class="page-lead">Сохранённые книги и места, к которым хочется вернуться.</p></header><section class="bookmarks-content" aria-label="Сохранённое"><div data-bookmarks-list></div><div class="empty-bookmarks" data-bookmarks-empty><span class="empty-icon">${icon('bookmark')}</span><h2>Здесь останутся ваши страницы</h2><p>Добавляйте книги в закладки и сохраняйте понравившиеся фрагменты. Всё это останется здесь — до вашего следующего визита.</p><a class="button button-primary" href="${link(base, 'home.html')}">Перейти к книге ${icon('arrow-right')}</a></div></section></main></div>`;
}

function renderDialogs(base = './') {
  return `<dialog id="settings-dialog" class="settings-dialog" aria-labelledby="settings-title"><div class="dialog-content"><header class="dialog-heading"><div><h2 id="settings-title">Настроить чтение</h2><p>Устройтесь поудобнее. Настройки сохраняются автоматически.</p></div><button class="icon-button" data-close-dialog aria-label="Закрыть настройки">${icon('x')}</button></header><div class="setting-group"><p class="setting-label">Шрифт текста</p><div class="segmented" role="group" aria-label="Шрифт текста"><button data-setting="font" data-value="serif" class="active" aria-pressed="true" style="font-family:var(--serif)">Книжный</button><button data-setting="font" data-value="sans" aria-pressed="false">Строгий</button></div></div><div class="setting-group setting-row"><span class="setting-label">Размер текста</span><div class="font-size-controls"><button data-font-step="-1" aria-label="Уменьшить размер шрифта">А−</button><output data-font-output aria-live="polite">19</output><button data-font-step="1" aria-label="Увеличить размер шрифта">А+</button></div></div><div class="setting-group"><p class="setting-label">Оформление</p><div class="theme-options" role="group" aria-label="Цветовая тема"><button class="theme-option active" data-setting="theme" data-value="light" data-theme="light" aria-pressed="true"><span class="theme-sample">Аа</span><span>Светлое</span></button><button class="theme-option" data-setting="theme" data-value="paper" data-theme="paper" aria-pressed="false"><span class="theme-sample">Аа</span><span>Бумажное</span></button><button class="theme-option" data-setting="theme" data-value="dark" data-theme="dark" aria-pressed="false"><span class="theme-sample">Аа</span><span>Ночное</span></button></div></div><div class="settings-columns"><div class="setting-group"><p class="setting-label">Строки</p><div class="segmented" role="group" aria-label="Перенос строк"><button data-setting="lines" data-value="verse" class="active" aria-pressed="true">Как в тексте</button><button data-setting="lines" data-value="prose" aria-pressed="false">Сплошной</button></div></div><div class="setting-group"><p class="setting-label">Интервал</p><div class="segmented" role="group" aria-label="Межстрочный интервал"><button data-setting="spacing" data-value="normal" class="active" aria-pressed="false">Обычный</button><button data-setting="spacing" data-value="relaxed" aria-pressed="true">Свободный</button></div></div></div><div class="setting-group" style="margin-top:22px;margin-bottom:0"><p class="setting-label">Ширина строки</p><div class="segmented" role="group" aria-label="Ширина строки"><button data-setting="width" data-value="narrow" aria-pressed="false">Узкая</button><button data-setting="width" data-value="normal" class="active" aria-pressed="true">Обычная</button><button data-setting="width" data-value="wide" aria-pressed="false">Широкая</button></div></div><div class="settings-bottom"><button class="button-text" data-reset-settings>Сбросить настройки</button><button class="button button-primary" data-close-dialog>Готово ${icon('check')}</button></div></div></dialog>
  <dialog id="search-dialog" class="search-dialog" aria-labelledby="search-title"><div class="dialog-content"><header class="dialog-heading"><div><h2 id="search-title">Поиск по книге</h2><p>По названию, героям и тексту всех пяти действий</p></div><button class="icon-button" data-close-dialog aria-label="Закрыть поиск">${icon('x')}</button></header><label class="search-input-wrap">${icon('search')}<input id="book-search-input" type="search" placeholder="Что хотите найти?" aria-label="Поиск в пьесе" autocomplete="off"><span class="search-shortcut">ESC</span></label><div id="search-content"><p class="search-hint">Начните вводить слово или фразу.</p><div class="search-suggestions"><button data-search-suggestion="принц">Принц</button><button data-search-suggestion="Наталия">Наталия</button><button data-search-suggestion="Фербеллин">Фербеллин</button><button data-search-suggestion="курфюрст">Курфюрст</button></div><a class="search-work" data-search-work href="${base}home.html">${icon('book')}<div><h3 class="search-work-title">Принц Фридрих Гомбургский</h3><p>Генрих фон Клейст · пьеса в пяти действиях</p></div></a></div></div></dialog>
  <dialog id="help-dialog" aria-labelledby="help-title"><div class="dialog-content"><header class="dialog-heading"><div><h2 id="help-title">Устройтесь поудобнее</h2><p>Несколько мелочей для спокойного чтения</p></div><button class="icon-button" data-close-dialog aria-label="Закрыть справку">${icon('x')}</button></header><div class="help-list"><div class="help-item">${icon('sliders')}<div><h3>Текст по вашему вкусу</h3><p>Меняйте шрифт, размер и тему оформления. Книжный и строгий шрифты, светлая, бумажная и ночная темы.</p></div></div><div class="help-item">${icon('bookmark')}<div><h3>Возвращайтесь к своим страницам</h3><p>Кнопка закладки сохранит текущее место. Значок рядом с репликой запомнит конкретный фрагмент.</p></div></div><div class="help-item">${icon('lock')}<div><h3>Ничего не потеряется</h3><p>Прогресс, настройки и закладки хранятся в вашем браузере. Они доступны при следующем посещении с этого устройства.</p></div></div><div class="help-item">${icon('search')}<div><h3>Находите нужное</h3><p>Поиск работает по всей пьесе. На странице чтения стрелки на клавиатуре помогают перейти к соседнему явлению.</p></div></div></div><div class="help-keys"><span><kbd>Ctrl K</kbd>Поиск</span><span><kbd>← →</kbd>Действия</span><span><kbd>Esc</kbd>Закрыть окно</span></div><div class="settings-bottom"><span></span><button class="button button-primary" data-close-dialog>Понятно ${icon('check')}</button></div></div></dialog>
  <dialog id="confirm-dialog" aria-labelledby="confirm-title"><div class="dialog-content"><header class="dialog-heading"><div><h2 id="confirm-title">Удалить закладки?</h2><p>Сохранённые книга и фрагменты будут удалены из этого браузера. Настройки чтения и прогресс останутся.</p></div></header><div class="confirm-actions"><button class="button button-outline" data-close-dialog>Отмена</button><button class="button button-primary" data-confirm-clear>Удалить</button></div></div></dialog><div class="toast" role="status" aria-live="polite"></div>`;
}

function renderShell(page, base = './') {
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


const STORAGE_KEY = 'quiet-archive-homburg-v1';
const DEFAULT_SETTINGS = { font: 'serif', fontSize: 19, theme: 'light', lines: 'verse', spacing: 'normal', width: 'normal' };
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const normalize = value => String(value || '').toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
const wordsIn = scene => scene.blocks.map(block => block.text || '').join(' ').split(/\s+/).filter(Boolean).length;

function getState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch { saved = {}; }
  return {
    settings: { ...DEFAULT_SETTINGS, ...(saved.settings || {}) },
    bookmarked: Boolean(saved.bookmarked),
    bookmarks: Array.isArray(saved.bookmarks) ? saved.bookmarks : [],
    progress: { acts: saved.progress?.acts || {}, scenes: saved.progress?.scenes || {}, last: saved.progress?.last || null }
  };
}

function storeState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

function applyPreferences(settings) {
  settings = settings || getState().settings;
  const root = document.documentElement;
  root.classList.remove('theme-paper', 'theme-dark', 'sans-reading', 'prose-mode', 'relaxed-reading', 'wide-reading', 'narrow-reading');
  root.classList.add(settings.theme === 'dark' ? 'theme-dark' : settings.theme === 'paper' ? 'theme-paper' : 'theme-light');
  root.classList.toggle('sans-reading', settings.font === 'sans');
  root.classList.toggle('prose-mode', settings.lines === 'prose');
  root.classList.toggle('relaxed-reading', settings.spacing === 'relaxed');
  root.classList.toggle('wide-reading', settings.width === 'wide');
  root.classList.toggle('narrow-reading', settings.width === 'narrow');
  const size = clamp(Number(settings.fontSize) || 19, 16, 26);
  root.style.setProperty('--reader-size', `${size}px`);
  document.querySelectorAll('[data-setting]').forEach(button => {
    const active = settings[button.dataset.setting] === button.dataset.value;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('[data-font-output]').forEach(output => { output.textContent = String(size); });
  document.querySelectorAll('[data-font-step="-1"]').forEach(button => { button.disabled = size <= 16; });
  document.querySelectorAll('[data-font-step="1"]').forEach(button => { button.disabled = size >= 26; });
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = settings.theme === 'dark' ? '#19211c' : settings.theme === 'paper' ? '#f0ebdf' : '#f8f7f2';
}

function pageFromLocation() {
  const path = window.location.pathname;
  const scene = path.match(/action-(\d)-scene-(\d+)\.html/);
  if (scene) return `scene${clamp(Number(scene[1]), 1, 5)}-${Number(scene[2])}`;
  const act = path.match(/action-(\d+)\.html/);
  if (act) return `act${clamp(Number(act[1]), 1, 5)}`;
  if (path.includes('preface')) return 'preface';
  if (path.includes('about')) return 'about';
  if (path.includes('characters')) return 'characters';
  if (path.includes('bookmarks')) return 'bookmarks';
  return 'home';
}

function mountArchive(container) {
  if (!container) return () => {};
  let base = container.dataset.base || './';
  let page = container.dataset.page || pageFromLocation();
  if (container.dataset.app === 'true') { page = pageFromLocation(); base = page.startsWith('act') || page.startsWith('scene') ? '../' : './'; }
  if (!container.querySelector('#main-content')) container.innerHTML = renderShell(page, base);
  document.body.classList.toggle('reader-page', page.startsWith('act') || page.startsWith('scene'));
  const scenePage = page.match(/^scene(\d+)-(\d+)$/);
  const actPage = page.match(/^act(\d+)$/);
  const actNumber = scenePage ? Number(scenePage[1]) : actPage ? Number(actPage[1]) : 0;
  const sceneNumber = scenePage ? Number(scenePage[2]) : 0;
  const sceneMode = sceneNumber > 0;
  let state = getState();
  let toastTimer, saveTimer, frame;
  let currentScene = sceneNumber || 1;
  let currentFragment = '';
  let lastPercent = -1;
  let activeDialog = null;
  const events = new AbortController();
  const eventOptions = { signal: events.signal };
  const on = (element, event, handler) => element?.addEventListener(event, handler, eventOptions);
  const actions = () => globalThis.ARCHIVE_TEXTS?.actions || [];
  const action = id => actions().find(a => a.id === id);
  const sceneKey = (act, scene) => `${act}-${scene}`;
  const sceneEntry = (act, scene) => state.progress.scenes[sceneKey(act, scene)];
  applyPreferences(state.settings);

  function notify(message) {
    const toast = container.querySelector('.toast');
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
  }
  function save(message) {
    const stored = storeState(state);
    if (!stored && message) notify('Браузер не разрешает сохранить данные. Настройки действуют до закрытия страницы.');
    updateSavedUI();
  }
  function readingPath(act = 1, scene = 1, full = false, resume = false) {
    return `${base}read/action-${act}${full ? '' : `-scene-${scene || 1}`}.html${resume ? '?resume=1' : '?start=1'}`;
  }
  function fragmentPath(bookmark) {
    const full = bookmark.mode === 'act';
    return `${base}read/action-${bookmark.act}${full ? '' : `-scene-${bookmark.scene || 1}`}.html?fragment=${encodeURIComponent(bookmark.fragmentId)}`;
  }
  function totalProgress() {
    let read = 0, total = 0;
    for (const a of actions()) {
      for (let i = 0; i < a.scenes.length; i++) {
        const entry = sceneEntry(a.id, i + 1);
        const full = state.progress.acts[a.id];
        const percent = entry ? entry.completed ? 1 : clamp(entry.percent || 0, 0, 1) : full?.completed ? 1 : full?.hasSceneProgress ? 0 : clamp(full?.percent || 0, 0, 1);
        const weight = wordsIn(a.scenes[i]);
        total += weight; read += weight * percent;
      }
    }
    return total ? read / total : 0;
  }
  function updateActProgress(id) {
    const a = action(id);
    if (!a) return;
    let read = 0, total = 0;
    let completed = true;
    for (let i = 0; i < a.scenes.length; i++) {
      const entry = sceneEntry(id, i + 1);
      const weight = wordsIn(a.scenes[i]);
      total += weight; read += weight * (entry?.completed ? 1 : clamp(entry?.percent || 0, 0, 1));
      if (!entry?.completed) completed = false;
    }
    state.progress.acts[id] = { ...(state.progress.acts[id] || {}), percent: total ? read / total : 0, completed, hasSceneProgress: true };
  }
  function actionCompleted(id) {
    const a = action(id);
    return Boolean(state.progress.acts[id]?.completed || a && a.scenes.every((_, i) => sceneEntry(id, i + 1)?.completed));
  }
  function currentPosition() {
    if (!actNumber) return null;
    const speeches = [...container.querySelectorAll('.speech')];
    let current = speeches[0];
    for (const speech of speeches) {
      if (speech.getBoundingClientRect().top <= Math.min(window.innerHeight * 0.4, 270)) current = speech;
      else break;
    }
    currentFragment = current?.id || '';
    currentScene = sceneMode ? sceneNumber : Number(current?.dataset.scene) || 1;
    return current;
  }
  function positionBookmarkId() { return `position-${sceneMode ? 'scene' : 'act'}-${actNumber}-${currentFragment}`; }
  function updateSavedUI() {
    const count = (state.bookmarked ? 1 : 0) + state.bookmarks.length;
    container.querySelectorAll('[data-saved-count]').forEach(element => { element.textContent = String(count); element.hidden = !count; });
    container.querySelectorAll('[data-bookmark-book]').forEach(button => {
      button.classList.toggle('saved', state.bookmarked);
      button.setAttribute('aria-pressed', String(state.bookmarked));
      button.querySelector('span').textContent = state.bookmarked ? 'В закладках' : 'В закладки';
    });
    if (actNumber) {
      const savedPosition = state.bookmarks.some(b => b.id === positionBookmarkId());
      container.querySelectorAll('[data-bookmark-position]').forEach(button => {
        button.classList.toggle('saved', savedPosition);
        button.setAttribute('aria-pressed', String(savedPosition));
        const label = button.querySelector('[data-position-label]');
        if (label) label.textContent = savedPosition ? 'Закладка поставлена' : button.classList.contains('mobile-bookmark') ? 'Сохранить место чтения' : button.classList.contains('reader-bookmark') ? 'Добавить закладку' : 'Закладка';
      });
      const completed = sceneMode ? sceneEntry(actNumber, sceneNumber)?.completed : actionCompleted(actNumber);
      const markRead = container.querySelector('[data-mark-read]');
      if (markRead) markRead.querySelector('span').textContent = completed ? sceneMode ? 'Явление прочитано' : 'Действие прочитано' : `Отметить ${sceneMode ? 'явление' : 'действие'} прочитанным`;
    }
    if (page === 'home') updateHomeProgress();
    if (page === 'bookmarks') renderSavedPage();
  }
  function updateHomeProgress() {
    const start = container.querySelector('#start-reading');
    if (start) {
      const last = state.progress.last;
      start.href = readingPath(last?.act || 1, last?.scene || 1, last?.mode === 'act', Boolean(last));
      start.querySelector('span').textContent = last ? 'Продолжить чтение' : 'Начать чтение';
    }
    const targetAct = state.progress.last?.act || 1;
    container.querySelectorAll('[data-action-row]').forEach(row => {
      const id = Number(row.dataset.actionRow);
      const entry = state.progress.acts[id];
      row.classList.toggle('is-read', actionCompleted(id));
      row.classList.toggle('first-action', id === targetAct);
      const end = row.querySelector('.action-end');
      if (end) {
        if (!row.dataset.minutes) row.dataset.minutes = row.querySelector('.action-minutes')?.textContent || '';
        end.innerHTML = `<span class="action-minutes">${actionCompleted(id) ? 'Прочитано' : id === targetAct ? entry ? 'Продолжить' : 'Начать здесь' : row.dataset.minutes}</span>${icon(actionCompleted(id) ? 'check' : 'arrow-right')}`;
      }
    });
    const totalTime = container.querySelector('[data-total-time]');
    const count = actions().reduce((sum, a) => sum + a.scenes.reduce((n, s) => n + wordsIn(s), 0), 0);
    if (totalTime && count) totalTime.textContent = formatMinutes(Math.ceil(count / 190 / 5) * 5);
  }
  function updateReadingUI(percent) {
    const percentText = Math.round(percent * 100);
    const totalText = Math.round(totalProgress() * 100);
    container.querySelectorAll('[data-act-progress]').forEach(bar => { bar.style.width = `${percentText}%`; });
    container.querySelectorAll('[data-act-percent]').forEach(label => { label.textContent = String(percentText); });
    container.querySelectorAll('[data-total-progress]').forEach(bar => { bar.style.width = `${totalText}%`; });
    container.querySelectorAll('[data-total-percent]').forEach(label => { label.textContent = String(totalText); });
    container.querySelectorAll('[data-top-progress]').forEach(bar => { bar.style.width = `${percentText}%`; });
    container.querySelectorAll('.scene-links a').forEach(link => {
      const number = Number(link.getAttribute('href')?.match(/scene-(\d+)/)?.[1]);
      const active = number === currentScene;
      link.classList.toggle('active', active);
      if (active && !sceneMode) link.setAttribute('aria-current', 'location');
    });
    container.querySelectorAll('[data-go-scene]').forEach(button => { button.classList.toggle('active', Number(button.dataset.goScene) === currentScene); });
  }
  function computeProgress() {
    if (!actNumber) return;
    const article = container.querySelector('#reading-text');
    if (!article) return;
    const rect = article.getBoundingClientRect();
    const articleTop = rect.top + window.scrollY;
    const start = articleTop - window.innerHeight * 0.35;
    const end = articleTop + rect.height - window.innerHeight * 0.55;
    const value = clamp((window.scrollY - start) / Math.max(1, end - start), 0, 1);
    currentPosition();
    if (sceneMode) {
      const key = sceneKey(actNumber, sceneNumber);
      const entry = state.progress.scenes[key] || { percent: 0, scroll: 0, completed: false };
      entry.percent = Math.max(entry.percent || 0, value);
      entry.scroll = window.scrollY;
      entry.fragment = currentFragment;
      if (value >= 0.985) entry.completed = true;
      state.progress.scenes[key] = entry;
      updateActProgress(actNumber);
    } else {
      const entry = state.progress.acts[actNumber] || { percent: 0, scroll: 0, scene: 1, completed: false };
      entry.percent = Math.max(entry.percent || 0, value);
      entry.scroll = window.scrollY;
      entry.scene = currentScene;
      state.progress.acts[actNumber] = entry;
      const headings = [...article.querySelectorAll('.scene-heading')];
      const readingLine = window.scrollY + Math.min(window.innerHeight * 0.4, 300);
      headings.forEach((heading, i) => {
        const number = i + 1;
        const headingTop = heading.getBoundingClientRect().top + window.scrollY;
        const nextTop = i + 1 < headings.length ? headings[i + 1].getBoundingClientRect().top + window.scrollY - 20 : articleTop + rect.height;
        const percent = value >= 0.985 ? 1 : number < currentScene ? 1 : number === currentScene ? clamp((readingLine - headingTop) / Math.max(1, nextTop - headingTop), 0, 1) : 0;
        const key = sceneKey(actNumber, number);
        const previous = state.progress.scenes[key] || { percent: 0, completed: false };
        if (percent > 0 || previous.percent) state.progress.scenes[key] = { ...previous, percent: Math.max(previous.percent || 0, percent), completed: previous.completed || percent >= 0.985 };
      });
      if (value >= 0.985) entry.completed = true;
      entry.hasSceneProgress = true;
    }
    state.progress.last = { act: actNumber, scene: currentScene, fragment: currentFragment, scroll: window.scrollY, mode: sceneMode ? 'scene' : 'act', updatedAt: new Date().toISOString() };
    if (Math.abs(value - lastPercent) > 0.001 || container.querySelector('[data-bookmark-position]')?.getAttribute('aria-pressed') !== String(state.bookmarks.some(b => b.id === positionBookmarkId()))) { updateSavedUI(); lastPercent = value; }
    const percent = sceneMode ? sceneEntry(actNumber, sceneNumber)?.percent || 0 : state.progress.acts[actNumber].percent;
    updateReadingUI(percent);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => storeState(state), 250);
  }
  function onScroll() { if (frame) return; frame = requestAnimationFrame(() => { frame = 0; computeProgress(); }); }
  function goToFragment(id) { const element = document.getElementById(id); if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function saveFragment(id) {
    const element = document.getElementById(id);
    if (!element) return;
    const existing = state.bookmarks.findIndex(b => b.fragmentId === id);
    if (existing >= 0) { state.bookmarks.splice(existing, 1); notify('Закладка на этом фрагменте удалена'); }
    else {
      state.bookmarked = true;
      state.bookmarks.push({ id: `fragment-${id}`, act: actNumber, scene: Number(element.dataset.scene) || 1, fragmentId: id, speaker: element.dataset.speaker || '', text: element.dataset.fragmentText || '', mode: sceneMode ? 'scene' : 'act', createdAt: new Date().toISOString() });
      notify('Фрагмент сохранён. Его можно найти в «Моих закладках».');
    }
    save();
  }
  function savePosition() {
    const speech = currentPosition();
    if (!speech) return;
    const id = positionBookmarkId();
    const existing = state.bookmarks.findIndex(b => b.id === id);
    if (existing >= 0) { state.bookmarks.splice(existing, 1); notify('Закладка на этом месте удалена'); }
    else {
      state.bookmarked = true;
      state.bookmarks.push({ id, act: actNumber, scene: currentScene, fragmentId: speech.id, speaker: speech.dataset.speaker || '', text: speech.dataset.fragmentText || '', scroll: window.scrollY, mode: sceneMode ? 'scene' : 'act', createdAt: new Date().toISOString() });
      const entry = state.progress.acts[actNumber] || { percent: 0, scene: 1, completed: false };
      entry.scroll = window.scrollY; entry.scene = currentScene;
      state.progress.acts[actNumber] = entry;
      notify('Место чтения сохранено');
    }
    save();
  }
  function openDialog(id) {
    const dialog = document.getElementById(id);
    if (!dialog || typeof dialog.showModal !== 'function') return;
    container.querySelectorAll('dialog[open]').forEach(other => { if (other !== dialog) other.close(); });
    activeDialog = dialog;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    if (id === 'settings-dialog') applyPreferences(state.settings);
    if (id === 'search-dialog') { const input = dialog.querySelector('#book-search-input'); input.focus(); input.select(); }
  }
  function setPreference(key, value) { state.settings[key] = value; applyPreferences(state.settings); storeState(state); }
  function renderSavedPage() {
    const list = container.querySelector('[data-bookmarks-list]');
    const empty = container.querySelector('[data-bookmarks-empty]');
    if (!list || !empty) return;
    const hasAny = state.bookmarked || state.bookmarks.length > 0;
    empty.hidden = hasAny;
    if (!hasAny) { list.innerHTML = ''; return; }
    const percent = Math.round(totalProgress() * 100);
    const last = state.progress.last;
    const a = ACTIONS.find(a => a.id === last?.act) || ACTIONS[0];
    let html = '';
    if (state.bookmarked) {
      html += `<article class="saved-book-card"><a class="mini-cover" href="${base}home.html" aria-label="Открыть книгу"><img src="${base}images/homburg-engraving.jpg" alt="Обложка пьесы" width="1080" height="1440"></a><div><h2><a href="${base}home.html">Принц Фридрих Гомбургский</a></h2><p class="saved-author">Генрих фон Клейст · пьеса в пяти действиях</p><div class="saved-progress-line"><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><span>${percent ? `${percent}% прочитано` : 'Ещё не начато'}</span></div>${last ? `<p class="saved-author" style="margin-top:8px;margin-bottom:0;font-size:9.5px">Остановились: ${a.title.toLowerCase()}${last.mode === 'scene' ? ` · явление ${last.scene}` : ''}</p>` : ''}</div><div class="saved-book-actions"><a class="button button-primary" href="${readingPath(last?.act || 1, last?.scene || 1, last?.mode === 'act', Boolean(last))}">${last ? 'Продолжить чтение' : 'Начать чтение'} ${icon('arrow-right')}</a><button class="remove-link" data-remove-bookmark>${icon('trash')}Убрать книгу</button></div></article>`;
    }
    if (state.bookmarks.length) {
      html += `<div class="saved-fragments-heading"><h2>Сохранённые фрагменты <span style="font-family:var(--sans);font-size:12px;color:var(--muted)">(${state.bookmarks.length})</span></h2><button class="remove-link" data-clear-bookmarks>Удалить все</button></div><div class="fragment-list">${[...state.bookmarks].reverse().map(bookmark => {
        const a = ACTIONS.find(a => a.id === bookmark.act) || ACTIONS[0];
        return `<article class="saved-fragment"><div><span class="fragment-label">${a.title} · явление ${bookmark.scene}${bookmark.speaker ? ` · ${escapeHTML(bookmark.speaker)}` : ''}</span><blockquote>${escapeHTML((bookmark.text || 'Сохранённое место чтения').slice(0, 170))}${(bookmark.text || '').length > 170 ? '…' : ''}</blockquote></div><div class="fragment-actions"><a class="small-link" href="${fragmentPath(bookmark)}"><span>К фрагменту</span>${icon('arrow-up-right')}</a><button class="remove-link" data-remove-fragment="${escapeHTML(bookmark.id)}" aria-label="Удалить сохранённый фрагмент">${icon('trash')}</button></div></article>`;
      }).join('')}</div>`;
    }
    list.innerHTML = html;
  }
  let personFilter = 'all';
  function filterPeople() {
    const query = normalize(container.querySelector('#people-search')?.value || '');
    let found = 0;
    container.querySelectorAll('[data-person-group]').forEach(card => { const visible = (personFilter === 'all' || card.dataset.personGroup === personFilter) && normalize(card.dataset.personName).includes(query); card.hidden = !visible; if (visible) found++; });
    const empty = container.querySelector('[data-people-empty]');
    if (empty) empty.hidden = found > 0;
  }
  const textIndex = actions().flatMap(a => a.scenes.flatMap((scene, si) => scene.blocks.flatMap((block, bi) => block.type === 'speech' ? [{ act: a.id, actionTitle: a.title, scene: si + 1, speaker: block.speaker || '', text: block.text, fragmentId: `act-${a.id}-scene-${si + 1}-line-${bi + 1}`, search: normalize(block.speaker + ' ' + block.text) }] : [])));
  const workSearch = normalize('Принц Фридрих Гомбургский Генрих фон Клейст драма');
  function highlight(text, query) {
    const escaped = escapeHTML(text);
    const terms = normalize(query).split(' ').filter(t => t.length >= 2).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!terms.length) return escaped;
    try { return escaped.replace(new RegExp(`(${terms.join('|')})`, 'giu'), '<mark>$1</mark>'); } catch { return escaped; }
  }
  function renderSearch() {
    const input = container.querySelector('#book-search-input');
    const output = container.querySelector('#search-content');
    if (!input || !output) return;
    const query = normalize(input.value);
    if (query.length < 2) {
      output.innerHTML = `<p class="search-hint">Начните вводить слово или фразу.</p><div class="search-suggestions"><button data-search-suggestion="принц">Принц</button><button data-search-suggestion="Наталия">Наталия</button><button data-search-suggestion="Фербеллин">Фербеллин</button><button data-search-suggestion="курфюрст">Курфюрст</button></div><a class="search-work" href="${base}home.html">${icon('book')}<div><h3 class="search-work-title">Принц Фридрих Гомбургский</h3><p>Генрих фон Клейст · пьеса в пяти действиях</p></div></a>`;
      return;
    }
    const terms = query.split(' ').filter(Boolean);
    const workMatches = terms.every(term => workSearch.includes(term));
    const results = textIndex.filter(item => terms.every(term => item.search.includes(term)));
    let html = '';
    if (workMatches) html += `<a class="search-work" href="${base}home.html">${icon('book')}<div><h3 class="search-work-title">${highlight('Принц Фридрих Гомбургский', input.value)}</h3><p>Генрих фон Клейст · открыть оглавление</p></div></a>`;
    html += `<p class="search-hint">${results.length ? `Найдено фрагментов: ${results.length}${results.length > 15 ? ' · показаны первые 15' : ''}` : workMatches ? 'В тексте пьесы точных совпадений нет.' : 'Ничего не найдено. Попробуйте другое слово или имя героя.'}</p>`;
    if (results.length) html += `<div class="search-results">${results.slice(0, 15).map(item => {
      const plainText = item.text.replace(/\n/g, ' ');
      const normalizedText = normalize(plainText);
      const firstTerm = terms.find(t => normalizedText.includes(t)) || terms[0];
      const index = normalizedText.indexOf(firstTerm);
      const start = Math.max(0, index - 45);
      const snippet = `${start ? '…' : ''}${plainText.slice(start, start + 205)}${start + 205 < plainText.length ? '…' : ''}`;
      return `<a class="search-result" href="${base}read/action-${item.act}-scene-${item.scene}.html?fragment=${encodeURIComponent(item.fragmentId)}&find=${encodeURIComponent(input.value.trim())}"><p class="search-result-label">${item.actionTitle} · явление ${item.scene} · ${escapeHTML(item.speaker)}</p><p>${highlight(snippet, input.value)}</p></a>`;
    }).join('')}</div>`;
    output.innerHTML = html;
  }
  on(container, 'click', event => {
    const target = event.target.closest('button, a');
    if (!target || !container.contains(target)) return;
    if (target.hasAttribute('data-open-settings')) openDialog('settings-dialog');
    else if (target.hasAttribute('data-open-search')) openDialog('search-dialog');
    else if (target.hasAttribute('data-open-help')) openDialog('help-dialog');
    else if (target.hasAttribute('data-close-dialog')) target.closest('dialog')?.close();
    else if (target.hasAttribute('data-scroll-top')) window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (target.hasAttribute('data-bookmark-book')) { state.bookmarked = !state.bookmarked; save(); notify(state.bookmarked ? 'Книга добавлена в закладки' : 'Книга убрана из закладок'); }
    else if (target.hasAttribute('data-bookmark-position')) savePosition();
    else if (target.hasAttribute('data-bookmark-fragment')) saveFragment(target.dataset.bookmarkFragment);
    else if (target.hasAttribute('data-go-scene')) goToFragment(`scene-${target.dataset.goScene}`);
    else if (target.hasAttribute('data-font-step')) setPreference('fontSize', clamp(Number(state.settings.fontSize) + Number(target.dataset.fontStep), 16, 26));
    else if (target.hasAttribute('data-setting')) setPreference(target.dataset.setting, target.dataset.value);
    else if (target.hasAttribute('data-reset-settings')) { state.settings = { ...DEFAULT_SETTINGS }; applyPreferences(state.settings); save(); notify('Настройки чтения сброшены'); }
    else if (target.hasAttribute('data-mark-read')) {
      if (!actNumber) return;
      if (sceneMode) state.progress.scenes[sceneKey(actNumber, sceneNumber)] = { ...(sceneEntry(actNumber, sceneNumber) || {}), completed: true, percent: 1, scroll: window.scrollY, fragment: currentFragment };
      else {
        const a = action(actNumber);
        a?.scenes.forEach((_, i) => { state.progress.scenes[sceneKey(actNumber, i + 1)] = { ...(sceneEntry(actNumber, i + 1) || {}), completed: true, percent: 1 }; });
        state.progress.acts[actNumber] = { ...(state.progress.acts[actNumber] || {}), completed: true, percent: 1, scene: currentScene, scroll: window.scrollY, hasSceneProgress: true };
      }
      updateActProgress(actNumber); save(); updateReadingUI(1); notify(`${sceneMode ? 'Явление' : 'Действие'} отмечено прочитанным`);
    }
    else if (target.hasAttribute('data-person-filter')) {
      personFilter = target.dataset.personFilter;
      container.querySelectorAll('[data-person-filter]').forEach(button => { const active = button === target; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
      filterPeople();
    }
    else if (target.hasAttribute('data-search-suggestion')) { const input = container.querySelector('#book-search-input'); input.value = target.dataset.searchSuggestion; renderSearch(); input.focus(); }
    else if (target.hasAttribute('data-remove-bookmark')) { state.bookmarked = false; save(); notify('Книга убрана из закладок'); }
    else if (target.hasAttribute('data-remove-fragment')) { state.bookmarks = state.bookmarks.filter(b => b.id !== target.dataset.removeFragment); save(); notify('Фрагмент удалён'); }
    else if (target.hasAttribute('data-clear-bookmarks')) openDialog('confirm-dialog');
    else if (target.hasAttribute('data-confirm-clear')) { state.bookmarked = false; state.bookmarks = []; container.querySelector('#confirm-dialog')?.close(); save(); notify('Все закладки удалены'); }
  });
  container.querySelectorAll('dialog').forEach(dialog => {
    on(dialog, 'click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    on(dialog, 'close', () => { activeDialog = null; if (!container.querySelector('dialog[open]')) document.body.style.overflow = ''; });
  });
  on(container.querySelector('#book-search-input'), 'input', renderSearch);
  on(container.querySelector('#book-search-input'), 'keydown', event => { if (event.key === 'Enter' && normalize(event.target.value).length >= 2) { const first = container.querySelector('.search-result, .search-work'); if (first) { event.preventDefault(); first.click(); } } });
  on(container.querySelector('#people-search'), 'input', filterPeople);
  on(document, 'keydown', event => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable;
    if ((event.ctrlKey || event.metaKey) && (event.key.toLowerCase() === 'k' || event.code === 'KeyK')) { event.preventDefault(); openDialog('search-dialog'); }
    else if (!activeDialog && !typing && actNumber && !event.ctrlKey && !event.altKey && !event.metaKey) {
      let href = '';
      if (sceneMode) {
        const sequence = actions().flatMap(a => a.scenes.map((_, i) => ({ act: a.id, scene: i + 1 })));
        const index = sequence.findIndex(s => s.act === actNumber && s.scene === sceneNumber);
        const next = event.key === 'ArrowRight' ? sequence[index + 1] : event.key === 'ArrowLeft' ? sequence[index - 1] : null;
        if (next) href = `${base}read/action-${next.act}-scene-${next.scene}.html`;
      } else if (event.key === 'ArrowRight' && actNumber < 5) href = `${base}read/action-${actNumber + 1}.html`;
      else if (event.key === 'ArrowLeft' && actNumber > 1) href = `${base}read/action-${actNumber - 1}.html`;
      if (href) { storeState(state); window.location.href = href; }
    }
  });
  on(window, 'scroll', onScroll);
  on(window, 'resize', onScroll);
  on(window, 'pagehide', () => { if (actNumber) computeProgress(); storeState(state); });
  on(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden') { if (actNumber) computeProgress(); storeState(state); } });
  on(window, 'storage', event => { if (event.key !== STORAGE_KEY) return; state = getState(); applyPreferences(state.settings); updateSavedUI(); if (actNumber) updateReadingUI(sceneMode ? sceneEntry(actNumber, sceneNumber)?.percent || 0 : state.progress.acts[actNumber]?.percent || 0); });
  if (actNumber) currentPosition();
  updateSavedUI();
  if (actNumber) {
    updateReadingUI(sceneMode ? sceneEntry(actNumber, sceneNumber)?.percent || 0 : state.progress.acts[actNumber]?.percent || 0);
    const params = new URLSearchParams(window.location.search);
    const restore = () => {
      if (events.signal.aborted) return;
      const fragment = params.get('fragment');
      if (fragment) {
        goToFragment(fragment);
        const query = params.get('find');
        if (query) { const terms = normalize(query).split(' ').filter(Boolean); container.querySelectorAll('.speech').forEach(speech => { if (terms.every(term => normalize(speech.dataset.speaker + ' ' + speech.dataset.fragmentText).includes(term))) speech.classList.add('located'); }); }
      } else if (!window.location.hash && params.get('start') !== '1') {
        const entry = sceneMode ? sceneEntry(actNumber, sceneNumber) : state.progress.acts[actNumber];
        const lastMatches = state.progress.last?.act === actNumber && (!sceneMode || state.progress.last?.scene === sceneNumber) && (sceneMode ? state.progress.last?.mode !== 'act' : state.progress.last?.mode === 'act');
        if (entry && (params.has('resume') || lastMatches) && entry.scroll > 30) window.scrollTo({ top: entry.scroll, behavior: 'instant' });
      }
      computeProgress();
    };
    if (document.fonts?.ready) document.fonts.ready.then(() => setTimeout(restore, 80));
    else setTimeout(restore, 100);
  }
  return () => { events.abort(); clearTimeout(toastTimer); clearTimeout(saveTimer); if (frame) cancelAnimationFrame(frame); storeState(state); document.body.classList.remove('reader-page'); document.body.style.overflow = ''; };
}

if (typeof document !== 'undefined' && !document.getElementById('archive')?.hasAttribute('data-app')) {
  const root = document.getElementById('archive');
  if (root) mountArchive(root);
}

})();
