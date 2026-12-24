(function () {
  'use strict';

  if (window.__msReaderLoaded) return;
  window.__msReaderLoaded = true;

  const icons = {
    bookmark: '<path d="M6 4h12v17l-6-4-6 4V4Z"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    book: '<path d="M12 6C9.5 4.5 6.5 4.2 3 5v14c3.5-.8 6.5-.5 9 1 2.5-1.5 5.5-1.8 9-1V5c-3.5-.8-6.5-.5-9 1Zm0 0v14"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 13a8.5 8.5 0 0 1-9.5-9.5A8.5 8.5 0 1 0 20.5 13Z"/>',
    sepia: '<path d="M4 5h6a3 3 0 0 1 3 3v12a4 4 0 0 0-4-2H4V5Zm9 3a3 3 0 0 1 3-3h5v13h-5a4 4 0 0 0-3 2"/>',
    expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    collapse: '<path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    quote: '<path d="M10 5H4v7h5c0 3-1 5-4 6m15-13h-6v7h5c0 3-1 5-4 6"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V3H3v13h5"/>',
    print: '<path d="M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7v-7Zm10-3h1"/>'
  };
  function icon(name, className) {
    return '<svg ' + (className ? 'class="' + className + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (icons[name] || icons.book) + '</svg>';
  }
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const escapeHTML = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const memory = {};
  const keys = { settings: 'ms-settings', shelf: 'ms-shelf', progress: 'ms-progress', bookmarks: 'ms-bookmarks', quotes: 'ms-quotes', positions: 'ms-positions' };
  const defaults = { theme: 'light', font: 'classic', size: 20, width: 'comfortable', spacing: 'normal' };
  const chapters = (window.EDITION && window.EDITION.chapters) || [];
  const chapterCount = chapters.length || 10;
  let storageAvailable = true;
  let initialized = false;
  let toastTimer;
  let confirmCallback;
  let currentChapter = null;
  let currentArticle = null;
  let currentParagraph = null;
  let scrollPending = false;
  let scrollSaveTimer;
  let lastScrollSave = 0;
  let restoringPosition = false;
  let commitCurrentReading = function () {};
  let selectionTimer;
  let libraryTab = 'book';
  let lastDialogTrigger = null;

  function read(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      if (value !== null) return JSON.parse(value);
    } catch (error) { storageAvailable = false; }
    return key in memory ? memory[key] : fallback;
  }
  function write(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { storageAvailable = false; }
  }
  function loadState() {
    const storedSettings = read(keys.settings, {});
    settings = { ...defaults, ...storedSettings };
    if (!['light', 'sepia', 'night'].includes(settings.theme)) settings.theme = 'light';
    if (!['classic', 'modern', 'elegant'].includes(settings.font)) settings.font = 'classic';
    if (!['narrow', 'comfortable', 'wide'].includes(settings.width)) settings.width = 'comfortable';
    if (!['compact', 'normal', 'wide'].includes(settings.spacing)) settings.spacing = 'normal';
    settings.size = Math.max(16, Math.min(28, Number(settings.size) || 20));
    shelf = read(keys.shelf, false) === true;
    progress = read(keys.progress, { chapter: 1, fractions: {}, updatedAt: null, finished: false });
    if (!progress || typeof progress !== 'object') progress = { chapter: 1, fractions: {}, updatedAt: null, finished: false };
    if (!progress.fractions || typeof progress.fractions !== 'object') progress.fractions = {};
    progress.chapter = Math.max(1, Math.min(chapterCount, Number(progress.chapter) || 1));
    bookmarks = read(keys.bookmarks, []);
    quotes = read(keys.quotes, []);
    positions = read(keys.positions, {});
    if (!Array.isArray(bookmarks)) bookmarks = [];
    if (!Array.isArray(quotes)) quotes = [];
    if (!positions || typeof positions !== 'object') positions = {};
  }
  let settings, shelf, progress, bookmarks, quotes, positions;

  function toast(message) {
    let element = $('#edition-toast');
    if (!element) {
      element = document.createElement('div');
      element.id = 'edition-toast';
      element.className = 'toast';
      element.setAttribute('role', 'status');
      element.setAttribute('aria-live', 'polite');
      document.body.appendChild(element);
    }
    clearTimeout(toastTimer);
    element.innerHTML = icon('check') + '<span>' + escapeHTML(message) + '</span>';
    element.classList.add('visible');
    toastTimer = setTimeout(() => element.classList.remove('visible'), 3400);
  }
  function persistSettings() { write(keys.settings, settings); applySettings(); }
  function applySettings() {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.font = settings.font;
    root.dataset.width = settings.width;
    root.dataset.spacing = settings.spacing;
    root.style.setProperty('--reading-size', settings.size + 'px');
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = { light: '#f7f5ef', sepia: '#f0e7d7', night: '#20231f' }[settings.theme];
    const labels = { light: 'Светлая тема', sepia: 'Тема сепия', night: 'Ночная тема' };
    $$('[data-theme-label]').forEach(node => node.textContent = labels[settings.theme]);
    $$('[data-action="theme"]').forEach(button => {
      const next = { light: 'sepia', sepia: 'night', night: 'light' }[settings.theme];
      button.innerHTML = icon(settings.theme === 'light' ? 'sun' : settings.theme === 'sepia' ? 'sepia' : 'moon');
      button.setAttribute('aria-label', labels[settings.theme] + '. Переключить тему');
      button.title = labels[settings.theme] + ' — переключить';
    });
    $$('[data-theme-choice]').forEach(button => {
      const active = button.dataset.themeChoice === settings.theme;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $$('[data-font-choice]').forEach(button => {
      const active = button.dataset.fontChoice === settings.font;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $$('[data-width-choice]').forEach(button => {
      const active = button.dataset.widthChoice === settings.width;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $$('[data-spacing-choice]').forEach(button => {
      const active = button.dataset.spacingChoice === settings.spacing;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    const sizeValue = $('#font-size-value');
    if (sizeValue) sizeValue.textContent = settings.size + ' пт';
    const range = $('#font-size-range');
    if (range) range.value = settings.size;
  }
  function changeTheme(theme, notify) {
    settings.theme = theme;
    persistSettings();
    if (notify) toast({ light: 'Светлая тема включена', sepia: 'Тема сепия включена', night: 'Ночная тема включена' }[theme]);
  }
  function changeSize(size) {
    settings.size = Math.max(16, Math.min(28, Number(size) || 20));
    persistSettings();
    if (currentArticle) setTimeout(saveReadingPosition, 100);
  }
  function makeDialogs() {
    if ($('#settings-dialog')) return;
    document.body.insertAdjacentHTML('beforeend', `
      <dialog id="settings-dialog" class="settings-dialog" aria-labelledby="settings-title">
        <div class="dialog-header"><div><h2 id="settings-title">Настроить чтение</h2><p>Пусть страница будет удобной именно вам.</p></div><button class="dialog-close" data-action="close-dialog" aria-label="Закрыть настройки">${icon('close')}</button></div>
        <div class="settings-body">
          <div class="setting-group" id="setting-theme"><div class="setting-label">Тема оформления</div><div class="theme-choices">
            <button class="theme-choice" data-theme-choice="light" aria-pressed="true"><span class="theme-preview light">Аа</span>Дневная</button>
            <button class="theme-choice" data-theme-choice="sepia" aria-pressed="false"><span class="theme-preview sepia">Аа</span>Сепия</button>
            <button class="theme-choice" data-theme-choice="night" aria-pressed="false"><span class="theme-preview night">Аа</span>Ночная</button>
          </div></div>
          <div class="setting-group"><div class="setting-label">Шрифт</div><div class="font-choices">
            <button class="font-choice" data-font-choice="classic" aria-pressed="true"><span class="font-sample">Аа</span>Классический</button>
            <button class="font-choice" data-font-choice="modern" aria-pressed="false"><span class="font-sample">Аа</span>Современный</button>
            <button class="font-choice" data-font-choice="elegant" aria-pressed="false"><span class="font-sample">Аа</span>Изящный</button>
          </div></div>
          <div class="setting-group"><label class="setting-label" for="font-size-range">Размер текста</label><div class="font-size-control"><button data-action="font-minus" aria-label="Уменьшить шрифт">A−</button><span class="font-size-value" id="font-size-value">20 пт</span><button data-action="font-plus" aria-label="Увеличить шрифт">A+</button></div><input type="range" id="font-size-range" min="16" max="28" step="1" value="20" aria-label="Размер текста"><div class="range-labels"><span>Меньше</span><span>Крупнее</span></div></div>
          <div class="setting-group"><div class="setting-label">Ширина страницы</div><div class="segmented-control"><button data-width-choice="narrow">Узкая</button><button data-width-choice="comfortable">Средняя</button><button data-width-choice="wide">Широкая</button></div></div>
          <div class="setting-group"><div class="setting-label">Межстрочный интервал</div><div class="segmented-control"><button data-spacing-choice="compact">Комфортный</button><button data-spacing-choice="normal">Свободный</button><button data-spacing-choice="wide">Просторный</button></div></div>
          <div class="settings-preview"><span>Так будет выглядеть текст</span><p>За десять лет до войны я отдыхал на Ривьере, в маленьком пансионе, и вот однажды за столом вспыхнул жаркий спор…</p></div>
        </div>
        <div class="settings-footer"><button class="settings-reset" data-action="reset-settings">По умолчанию</button><span class="settings-saved">${icon('check')}Сохраняется автоматически</span></div>
      </dialog>
      <dialog id="search-dialog" class="search-dialog" aria-labelledby="search-title">
        <div class="dialog-header"><div><h2 id="search-title">Поиск в книге</h2><p>Найдите слово, имя или ту самую строку.</p></div><button class="dialog-close" data-action="close-dialog" aria-label="Закрыть поиск">${icon('close')}</button></div>
        <label class="search-field">${icon('search')}<input id="book-search-input" type="search" placeholder="Например, Монте-Карло" autocomplete="off" aria-label="Поиск по тексту книги"></label>
        <div class="search-status" id="search-status" aria-live="polite"></div><div class="search-results" id="search-results"></div>
      </dialog>
      <dialog id="toc-dialog" class="toc-dialog" aria-labelledby="toc-dialog-title"><div class="dialog-header"><div><h2 id="toc-dialog-title">Оглавление</h2><p>Одна история, десять частей.</p></div><button class="dialog-close" data-action="close-dialog" aria-label="Закрыть оглавление">${icon('close')}</button></div><div class="toc-dialog-list" id="toc-dialog-list"></div></dialog>
      <dialog id="confirm-dialog" class="confirm-dialog" aria-labelledby="confirm-title"><h2 id="confirm-title">Начать заново?</h2><p id="confirm-message"></p><div class="confirm-actions"><button class="button button-outline" data-action="cancel-confirm">Отмена</button><button class="button button-primary" data-action="confirm">Сбросить прогресс</button></div></dialog>
      <dialog id="menu-dialog" class="mobile-nav-dialog" aria-labelledby="menu-title"><div class="dialog-header"><h2 id="menu-title">Между строк</h2><button class="dialog-close" data-action="close-dialog" aria-label="Закрыть меню">${icon('close')}</button></div><nav class="mobile-nav-links" aria-label="Навигация"><a href="index.html">О произведении</a><a href="contents.html">Оглавление</a><a href="author.html">Об авторе</a><a href="characters.html">Герои и места</a><a href="library.html">Моя полка</a><a href="help.html">Как читать</a></nav></dialog>
      <button class="selection-action" id="selection-action" data-action="save-quote" hidden>${icon('bookmark')} Сохранить цитату</button>
    `);
    applySettings();
    $$('dialog').forEach(dialog => {
      dialog.addEventListener('close', () => {
        if (!$('dialog[open]')) document.body.style.overflow = '';
      });
      dialog.addEventListener('click', event => {
        if (event.target === dialog) {
          const rect = dialog.getBoundingClientRect();
          if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
        }
      });
    });
  }
  function openDialog(dialog, focusSelector) {
    if (!dialog) return;
    lastDialogTrigger = document.activeElement;
    $$('dialog[open]').forEach(other => { if (other !== dialog) other.close(); });
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      const target = focusSelector ? $(focusSelector, dialog) : $('.dialog-close', dialog);
      if (target) target.focus();
    });
  }
  function openSettings(focusTheme) {
    applySettings();
    openDialog($('#settings-dialog'), focusTheme ? '.theme-choice.active' : null);
    if (focusTheme && $('#setting-theme')) $('#setting-theme').scrollIntoView({ block: 'nearest' });
  }
  function showConfirm(title, message, label, callback) {
    $('#confirm-title').textContent = title;
    $('#confirm-message').textContent = message;
    $('[data-action="confirm"]', $('#confirm-dialog')).textContent = label;
    confirmCallback = callback;
    openDialog($('#confirm-dialog'), '[data-action="cancel-confirm"]');
  }
  function totalProgress() {
    if (progress.finished) return 100;
    const sum = Object.values(progress.fractions).reduce((total, value) => total + Math.max(0, Math.min(1, Number(value) || 0)), 0);
    return Math.max(0, Math.min(100, sum / chapterCount * 100));
  }
  function chapterFraction(id) { return Math.max(0, Math.min(1, Number(progress.fractions[id]) || 0)); }
  function readingURL() {
    if (progress.finished) return 'chapter-1.html';
    const id = progress.chapter || 1;
    return 'chapter-' + id + '.html' + (positions[id] && positions[id].y > 80 ? '?resume=1' : '');
  }
  function isSaved() { return shelf === true; }
  function updateUI() {
    $$('[data-shelf-count]').forEach(node => { node.hidden = !isSaved(); node.textContent = '1'; });
    $$('[data-action="save-book"]').forEach(button => {
      button.classList.toggle('is-saved', isSaved());
      button.setAttribute('aria-pressed', String(isSaved()));
      const label = $('[data-save-label]', button);
      if (label) label.textContent = isSaved() ? 'В вашей библиотеке' : 'В мою библиотеку';
    });
    $$('[data-continue-reading]').forEach(link => link.href = readingURL());
    $$('[data-continue-label]').forEach(node => node.textContent = progress.finished ? 'Прочитать ещё раз' : progress.updatedAt ? 'Продолжить чтение' : 'Начать чтение');
    const percent = Math.round(totalProgress());
    $$('[data-progress-percent]').forEach(node => node.textContent = String(percent));
    $$('[data-progress-fill]').forEach(node => node.style.width = percent + '%');
    $$('[data-progress-caption]').forEach(node => node.textContent = progress.finished ? 'Вы прочитали всю историю.' : progress.updatedAt ? 'Последняя часть: ' + progress.chapter + ' из ' + chapterCount : 'Ваша история ещё впереди.');
    $$('[data-chapter-count-read]').forEach(node => node.textContent = Object.keys(progress.fractions).filter(id => chapterFraction(id) >= .95).length);
    $$('[data-theme-label]').forEach(node => node.textContent = { light: 'Светлая тема', sepia: 'Тема сепия', night: 'Ночная тема' }[settings.theme]);
    $$('[data-chapter-link]').forEach(link => {
      const id = Number(link.dataset.chapterLink);
      link.classList.toggle('is-read', chapterFraction(id) >= .95);
      if (chapterFraction(id) >= .95) link.setAttribute('aria-label', 'Часть ' + id + '. Прочитано.'); else link.removeAttribute('aria-label');
    });
    $$('[data-chapter-time]').forEach(node => {
      if (!node.dataset.original) node.dataset.original = node.childNodes[0] ? node.childNodes[0].textContent : '';
      if (chapterFraction(node.dataset.chapterTime) >= .95) {
        node.innerHTML = 'Прочитано' + icon('check');
      } else if (node.querySelectorAll('path').length === 1 && node.querySelector('path').getAttribute('d').startsWith('m5')) {
        node.innerHTML = escapeHTML(node.dataset.original) + '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
      }
    });
    const hint = $('[data-reading-hint]');
    if (hint) {
      if (progress.updatedAt) hint.innerHTML = icon('bookmark') + '<a href="library.html">Прочитано ' + percent + '% · Ваша полка и закладки</a>';
      else hint.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/></svg>Читайте в своём ритме. Мы сохраним ваше место.';
    }
    if ($('main[data-page="library"]')) renderLibrary();
    if ($('main[data-page="finish"]')) renderFinish();
    updateBookmarkButtons();
    updateSidebar();
    if (!storageAvailable) $$('.settings-saved').forEach(node => node.innerHTML = 'Настройки действуют в этой вкладке');
  }
  function updateBookmarkButtons() {
    const hasBookmark = currentChapter && bookmarks.some(item => Number(item.chapter) === currentChapter);
    $$('[data-action="save-place"]').forEach(button => {
      button.classList.toggle('is-saved', !!hasBookmark);
      button.setAttribute('aria-pressed', String(!!hasBookmark));
      button.title = hasBookmark ? 'Место можно сохранить ещё раз' : 'Сохранить это место';
    });
  }
  function updateSidebar() {
    if (!currentChapter) return;
    const list = $('.sidebar-toc');
    if (!list) return;
    $$('a', list).forEach(link => {
      const chapter = Number(link.dataset.sidebarChapter);
      link.classList.toggle('active', chapter === currentChapter);
      if (chapter === currentChapter) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
      const oldCheck = $('svg', link);
      if (oldCheck) oldCheck.remove();
      if (chapterFraction(chapter) >= .95) link.insertAdjacentHTML('beforeend', icon('check'));
    });
  }
  function renderLibrary() {
    const bookPanel = $('[data-library-books]');
    if (!bookPanel) return;
    const hasAnyItems = bookmarks.length || quotes.length;
    if (isSaved()) {
      const percent = Math.round(totalProgress());
      bookPanel.innerHTML = `<div class="saved-book"><a class="saved-cover" href="index.html"><img src="images/riviera.jpg" alt="Обложка новеллы" width="108" height="149"></a><div><div class="eyebrow">${progress.finished ? 'Прочитанная история' : 'На вашей полке'}</div><h2>Двадцать четыре часа<br>из жизни женщины</h2><p class="saved-author"><a href="author.html">Стефан Цвейг</a> · 1927</p><div class="saved-progress"><p>${progress.finished ? 'Вы дочитали эту историю' : progress.updatedAt ? 'Прочитано ' + percent + '% · Часть ' + progress.chapter + ' из ' + chapterCount : 'Хорошее время, чтобы начать'}</p><div class="progress-bar"><span style="width:${percent}%"></span></div></div></div><div class="saved-book-actions"><a class="button button-primary" href="${readingURL()}">${progress.finished ? 'Перечитать' : progress.updatedAt ? 'Продолжить' : 'Начать читать'}${icon('arrow')}</a><button class="icon-button" data-action="remove-book" aria-label="Убрать книгу с полки" title="Убрать книгу с полки">${icon('close')}</button></div></div>`;
    } else {
      bookPanel.innerHTML = `<div class="shelf-empty"><div class="empty-icon">${icon('book')}</div><h2>Здесь будет ваша история</h2><p>Сохраните книгу, чтобы вернуться к ней в любое время. Ваше место и настройки останутся здесь.</p><button class="button button-primary" data-action="add-book">Добавить книгу${icon('bookmark')}</button></div>`;
    }
    const bookmarkPanel = $('[data-bookmarks-list]');
    if (bookmarkPanel) {
      if (bookmarks.length) {
        bookmarkPanel.innerHTML = '<div class="library-items">' + bookmarks.slice().reverse().map(item => `<article class="library-item"><div><div class="eyebrow">Часть ${Number(item.chapter)} · ${formatDate(item.createdAt)}</div><h3>${escapeHTML(item.title)}</h3><blockquote>${escapeHTML(item.excerpt)}…</blockquote><a class="text-link" href="chapter-${Number(item.chapter)}.html?place=${encodeURIComponent(item.paragraph)}&bookmark=${encodeURIComponent(item.id)}">Вернуться к этому месту${icon('arrow')}</a></div><div class="library-item-actions"><button class="icon-button" data-action="remove-bookmark" data-id="${escapeHTML(item.id)}" aria-label="Удалить закладку" title="Удалить закладку">${icon('close')}</button></div></article>`).join('') + '</div>';
      } else {
        bookmarkPanel.innerHTML = `<div class="library-empty-small"><div class="empty-icon">${icon('bookmark')}</div><h2>Ваше место в истории</h2><p>Во время чтения нажмите на значок закладки.<br>Мы запомним не только страницу, но и нужный абзац.</p><a class="text-link" href="${readingURL()}">${hasAnyItems ? 'Продолжить чтение' : 'Открыть книгу'}${icon('arrow')}</a></div>`;
      }
    }
    const quotePanel = $('[data-quotes-list]');
    if (quotePanel) {
      if (quotes.length) {
        quotePanel.innerHTML = '<div class="library-items">' + quotes.slice().reverse().map(item => `<article class="library-item"><div><div class="eyebrow">${escapeHTML(item.title)} · ${formatDate(item.createdAt)}</div><blockquote>«${escapeHTML(item.text)}»</blockquote><a class="text-link" href="chapter-${Number(item.chapter)}.html?place=${encodeURIComponent(item.paragraph)}">В контексте произведения${icon('arrow')}</a></div><div class="library-item-actions"><button class="icon-button" data-action="copy-quote" data-id="${escapeHTML(item.id)}" aria-label="Скопировать цитату" title="Скопировать цитату">${icon('copy')}</button><button class="icon-button" data-action="remove-quote" data-id="${escapeHTML(item.id)}" aria-label="Удалить цитату" title="Удалить цитату">${icon('close')}</button></div></article>`).join('') + '</div>';
      } else {
        quotePanel.innerHTML = `<div class="library-empty-small"><div class="empty-icon">${icon('quote')}</div><h2>Строки, которые хочется сохранить</h2><p>Выделите понравившиеся слова в тексте<br>и нажмите «Сохранить цитату».</p><a class="text-link" href="${readingURL()}">Найти свою строку${icon('arrow')}</a></div>`;
      }
    }
    const bookmarkCount = $('[data-bookmark-count]');
    if (bookmarkCount) bookmarkCount.textContent = bookmarks.length ? ' · ' + bookmarks.length : '';
    const quoteCount = $('[data-quote-count]');
    if (quoteCount) quoteCount.textContent = quotes.length ? ' · ' + quotes.length : '';
  }
  function renderFinish() {
    const heading = $('[data-finish-title]');
    if (!heading) return;
    const ornament = $('.finish-icon');
    if (progress.finished) {
      heading.textContent = 'Некоторые истории остаются с нами';
      if (ornament) ornament.innerHTML = icon('check');
      $('[data-finish-description]').textContent = 'Вы дочитали новеллу Стефана Цвейга. Побудьте ещё немного с этой историей — или вернитесь к строке, которая вас затронула.';
      $('[data-finish-actions]').innerHTML = '<a class="button button-primary" href="library.html">Моя полка' + icon('arrow') + '</a><a class="button button-outline" href="chapter-1.html" data-start-over>Прочитать ещё раз</a>';
    } else {
      heading.textContent = 'История ждёт вас';
      if (ornament) ornament.innerHTML = icon('book');
      $('[data-finish-description]').textContent = 'Впереди — один день, который вместил целую жизнь. Откройте первую часть и читайте в своём ритме.';
      $('[data-finish-actions]').innerHTML = '<a class="button button-primary" href="' + readingURL() + '">Начать чтение' + icon('arrow') + '</a><a class="button button-outline" href="contents.html">Оглавление</a>';
    }
  }
  function formatDate(value) {
    try { return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(new Date(value)); } catch (error) { return 'Сохранено'; }
  }
  function saveBook(value) {
    shelf = value;
    write(keys.shelf, shelf);
    updateUI();
    toast(value ? 'Книга добавлена на вашу полку' : 'Книга убрана с полки. Закладки сохранены.');
  }
  function startReading(event) {
    shelf = true;
    write(keys.shelf, true);
    if (progress.finished) resetProgress(false);
  }
  function resetProgress(notify) {
    progress = { chapter: 1, fractions: {}, updatedAt: null, finished: false };
    positions = {};
    write(keys.progress, progress);
    write(keys.positions, positions);
    updateUI();
    if (notify !== false) toast('Прогресс сброшен. История начнётся с первой строки.');
  }
  function visibleParagraph() {
    if (!currentArticle) return null;
    const paragraphs = $$('.prose p', currentArticle);
    return paragraphs.find(p => {
      const rect = p.getBoundingClientRect();
      return rect.bottom > 100 && rect.top < Math.min(170, window.innerHeight * .4);
    }) || paragraphs.find(p => p.getBoundingClientRect().top > 100) || paragraphs[paragraphs.length - 1];
  }
  function saveReadingPosition() {
    if (!currentArticle || restoringPosition) return;
    const id = currentChapter;
    const paragraph = visibleParagraph();
    positions[id] = { y: Math.max(0, window.scrollY), paragraph: paragraph ? paragraph.id : 'p1', anchorTop: paragraph ? paragraph.getBoundingClientRect().top : 0, fraction: chapterFraction(id), savedAt: Date.now() };
    write(keys.positions, positions);
  }
  function savePlace() {
    if (!currentArticle) return;
    const paragraph = visibleParagraph();
    if (!paragraph) return;
    const excerpt = paragraph.textContent.trim().slice(0, 200);
    const existing = bookmarks.find(item => Number(item.chapter) === currentChapter && item.paragraph === paragraph.id);
    if (existing) { toast('Это место уже на вашей полке'); return; }
    bookmarks.push({ id: 'b' + Date.now(), chapter: currentChapter, title: currentArticle.dataset.title, paragraph: paragraph.id, excerpt, createdAt: Date.now() });
    write(keys.bookmarks, bookmarks);
    shelf = true;
    write(keys.shelf, shelf);
    saveReadingPosition();
    updateUI();
    toast('Место сохранено. Книга на вашей полке.');
  }
  function saveQuote() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;
    const text = selection.toString().trim().replace(/\s+/g, ' ').slice(0, 1500);
    if (text.length < 3) return;
    const range = selection.rangeCount ? selection.getRangeAt(0) : null;
    const element = range && (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement);
    const paragraph = element && element.closest('p[id]');
    if (!currentArticle || !element || !currentArticle.contains(element) || !paragraph) return;
    if (quotes.some(item => item.text === text)) { toast('Эта цитата уже сохранена'); selection.removeAllRanges(); hideSelectionAction(); return; }
    quotes.push({ id: 'q' + Date.now(), chapter: currentChapter, title: currentArticle.dataset.title, text, paragraph: paragraph.id, createdAt: Date.now() });
    write(keys.quotes, quotes);
    shelf = true;
    write(keys.shelf, shelf);
    selection.removeAllRanges();
    hideSelectionAction();
    updateUI();
    toast('Цитата сохранена на вашей полке');
  }
  function hideSelectionAction() { const button = $('#selection-action'); if (button) button.hidden = true; }
  function setupReader() {
    currentArticle = $('article[data-chapter]');
    if (!currentArticle) return;
    currentChapter = Number(currentArticle.dataset.chapter);
    const params = new URLSearchParams(window.location.search);
    const place = params.get('place');
    const resume = params.get('resume');
    const validPlace = place && /^[a-z0-9-]+$/.test(place);
    const savedPosition = positions[currentChapter] ? { ...positions[currentChapter] } : null;
    const shouldRestore = !!(validPlace || (resume && savedPosition && savedPosition.y > 0));
    restoringPosition = shouldRestore;
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = shouldRestore ? 'manual' : 'auto';
    if (!progress.updatedAt) { shelf = true; write(keys.shelf, true); }
    progress.chapter = currentChapter;
    progress.updatedAt = Date.now();
    if (!(currentChapter in progress.fractions)) progress.fractions[currentChapter] = 0;
    write(keys.progress, progress);
    updateUI();
    document.title = currentArticle.dataset.title + ' — Двадцать четыре часа из жизни женщины';

    function updateScroll() {
      scrollPending = false;
      const articleTop = currentArticle.getBoundingClientRect().top + window.scrollY;
      const headerHeight = $('.reader-header') ? 74 : 86;
      const scrollableHeight = Math.max(1, currentArticle.offsetHeight - window.innerHeight + headerHeight);
      const fraction = Math.max(0, Math.min(1, (window.scrollY - articleTop + headerHeight) / scrollableHeight));
      progress.fractions[currentChapter] = Math.max(chapterFraction(currentChapter), fraction);
      const percent = Math.round(totalProgress());
      $$('[data-progress-percent]').forEach(node => node.textContent = String(percent));
      $$('[data-progress-fill]').forEach(node => node.style.width = percent + '%');
      const progressText = $('[data-sidebar-progress-text]');
      if (progressText) progressText.textContent = 'Часть ' + currentChapter + ' из ' + chapterCount;
    }
    commitCurrentReading = function () {
      if (!currentArticle || restoringPosition) return;
      updateScroll();
      const now = Date.now();
      lastScrollSave = now;
      progress.chapter = currentChapter;
      progress.updatedAt = now;
      write(keys.progress, progress);
      saveReadingPosition();
    };
    window.addEventListener('scroll', () => {
      if (!scrollPending) { scrollPending = true; requestAnimationFrame(updateScroll); }
      clearTimeout(scrollSaveTimer);
      if (!restoringPosition) scrollSaveTimer = setTimeout(commitCurrentReading, 180);
    }, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    window.addEventListener('pagehide', () => { clearTimeout(scrollSaveTimer); commitCurrentReading(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') commitCurrentReading(); });
    updateScroll();
    if (!shouldRestore) commitCurrentReading();

    if (shouldRestore) {
      document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
        if (validPlace) {
          const target = document.getElementById(place);
          if (target) {
            target.scrollIntoView({ block: 'center', behavior: 'instant' });
            target.classList.add('position-highlight');
            setTimeout(() => target.classList.remove('position-highlight'), 4200);
          }
        } else if (savedPosition) {
          let targetY = savedPosition.y;
          const anchor = document.getElementById(savedPosition.paragraph);
          if (anchor && typeof savedPosition.anchorTop === 'number') {
            const anchorDocumentTop = anchor.getBoundingClientRect().top + window.scrollY;
            targetY = anchorDocumentTop - savedPosition.anchorTop;
          }
          const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          window.scrollTo({ top: Math.max(0, Math.min(maxY, targetY)), behavior: 'instant' });
        }
        restoringPosition = false;
        setTimeout(() => { updateScroll(); commitCurrentReading(); }, 100);
      })));
    }

    document.addEventListener('selectionchange', () => {
      clearTimeout(selectionTimer);
      selectionTimer = setTimeout(() => {
        const selection = window.getSelection();
        const button = $('#selection-action');
        if (!button || !selection || selection.isCollapsed || !selection.toString().trim()) { hideSelectionAction(); return; }
        const range = selection.rangeCount && selection.getRangeAt(0);
        const parent = range && (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement);
        if (!parent || !currentArticle.contains(parent)) { hideSelectionAction(); return; }
        const rect = range.getBoundingClientRect();
        if (!rect.width && !rect.height) return;
        button.style.left = Math.max(12, Math.min(window.innerWidth - 180, rect.left + rect.width / 2 - 80)) + 'px';
        button.style.top = Math.max(84, Math.min(window.innerHeight - 60, rect.bottom + 10)) + 'px';
        button.hidden = false;
      }, 220);
    });
  }
  function openToc() {
    const list = $('#toc-dialog-list');
    if (!list) return;
    list.innerHTML = '<nav class="sidebar-toc" aria-label="Части произведения">' + chapters.map(chapter => '<a href="chapter-' + chapter.id + '.html" data-sidebar-chapter="' + chapter.id + '"' + (chapter.id === currentChapter ? ' class="active" aria-current="page"' : '') + '><span>' + String(chapter.id).padStart(2, '0') + '</span><span>' + escapeHTML(chapter.title) + '</span>' + (chapterFraction(chapter.id) >= .95 ? icon('check') : '') + '</a>').join('') + '</nav><div class="source-note">Деление на части добавлено для удобства чтения. Полный перевод — Л. И. Вольфсон, 1927.</div>';
    openDialog($('#toc-dialog'));
  }
  function toggleFocus(button) {
    const enabled = document.body.classList.toggle('focus-mode');
    $$('[data-action="focus"]').forEach(node => {
      node.setAttribute('aria-pressed', String(enabled));
      node.title = enabled ? 'Выйти из режима без отвлечений' : 'Режим без отвлечений';
      node.innerHTML = icon(enabled ? 'collapse' : 'expand');
    });
    if (button) button.blur();
    toast(enabled ? 'Режим без отвлечений включён' : 'Обычный режим чтения');
    setTimeout(saveReadingPosition, 100);
  }
  const normalize = text => String(text).toLowerCase().replace(/ё/g, 'е');
  function initialSearch() {
    $('#search-status').textContent = 'Полный текст · ' + chapterCount + ' частей';
    $('#search-results').innerHTML = `<div class="search-initial">${icon('search')}<p>У каждой истории есть строка,<br>которую хочется найти.</p></div>`;
  }
  function renderSearch(value) {
    const query = value.trim();
    if (query.length < 2) { initialSearch(); if (query.length) $('#search-status').textContent = 'Введите хотя бы 2 буквы'; return; }
    const normalized = normalize(query);
    const results = [];
    let totalMatches = 0;
    let fragments = 0;
    chapters.forEach(chapter => chapter.paragraphs.forEach(paragraph => {
      const text = paragraph.text;
      const normalizedText = normalize(text);
      const index = normalizedText.indexOf(normalized);
      if (index < 0) return;
      fragments++;
      let matches = 0, offset = 0;
      while ((offset = normalizedText.indexOf(normalized, offset)) >= 0) { matches++; offset += normalized.length; }
      totalMatches += matches;
      if (results.length < 40) {
        const start = Math.max(0, index - 85);
        const end = Math.min(text.length, index + query.length + 145);
        const before = (start ? '…' : '') + text.slice(start, index);
        const match = text.slice(index, index + query.length);
        const after = text.slice(index + query.length, end) + (end < text.length ? '…' : '');
        results.push(`<a class="search-result" href="chapter-${chapter.id}.html?place=${paragraph.id}"><span>Часть ${String(chapter.id).padStart(2, '0')}</span><h3>${escapeHTML(chapter.title)}</h3><p>${escapeHTML(before)}<mark>${escapeHTML(match)}</mark>${escapeHTML(after)}</p></a>`);
      }
    }));
    $('#search-status').textContent = totalMatches ? 'Найдено: ' + totalMatches + ' в ' + fragments + ' фрагментах' + (results.length === 40 ? ' · Показаны первые 40' : '') : 'Ничего не найдено';
    $('#search-results').innerHTML = results.length ? results.join('') : '<p class="search-no-results">Попробуйте другое слово или его часть.<br>Поиск охватывает полный текст новеллы.</p>';
  }
  function openSearch() { initialSearch(); openDialog($('#search-dialog'), '#book-search-input'); }

  function handleAction(event) {
    const control = event.target.closest('[data-action]');
    if (!control) return;
    const action = control.dataset.action;
    switch (action) {
      case 'settings': openSettings(control.dataset.settingsFocus === 'theme'); break;
      case 'theme': changeTheme({ light: 'sepia', sepia: 'night', night: 'light' }[settings.theme], true); break;
      case 'save-book': saveBook(!isSaved()); break;
      case 'add-book': saveBook(true); break;
      case 'remove-book': saveBook(false); break;
      case 'close-dialog': { const dialog = control.closest('dialog'); if (dialog) dialog.close(); break; }
      case 'font-minus': changeSize(settings.size - 1); break;
      case 'font-plus': changeSize(settings.size + 1); break;
      case 'reset-settings': settings = { ...defaults }; persistSettings(); toast('Настройки чтения сброшены'); break;
      case 'save-place': savePlace(); break;
      case 'save-quote': saveQuote(); break;
      case 'remove-bookmark': bookmarks = bookmarks.filter(item => String(item.id) !== control.dataset.id); write(keys.bookmarks, bookmarks); updateUI(); toast('Закладка удалена'); break;
      case 'remove-quote': quotes = quotes.filter(item => String(item.id) !== control.dataset.id); write(keys.quotes, quotes); updateUI(); toast('Цитата удалена'); break;
      case 'copy-quote': {
        const quote = quotes.find(item => String(item.id) === control.dataset.id);
        if (quote && navigator.clipboard) navigator.clipboard.writeText('«' + quote.text + '»\nСтефан Цвейг. «Двадцать четыре часа из жизни женщины».').then(() => toast('Цитата скопирована')).catch(() => toast('Выделите и скопируйте цитату вручную'));
        break;
      }
      case 'toc': openToc(); break;
      case 'search': openSearch(); break;
      case 'focus': toggleFocus(control); break;
      case 'menu': openDialog($('#menu-dialog')); break;
      case 'scroll-top': window.scrollTo({ top: 0, behavior: 'smooth' }); break;
      case 'print': window.print(); break;
      case 'share': {
        if (navigator.clipboard) navigator.clipboard.writeText(window.location.href.split('#')[0]).then(() => toast('Ссылка скопирована')).catch(() => toast('Скопируйте адрес страницы из браузера'));
        break;
      }
      case 'reset-progress': showConfirm('Начать книгу заново?', 'Прогресс чтения будет сброшен. Настройки, закладки и цитаты останутся на месте.', 'Сбросить прогресс', () => resetProgress(true)); break;
      case 'cancel-confirm': $('#confirm-dialog').close(); confirmCallback = null; break;
      case 'confirm': { const callback = confirmCallback; $('#confirm-dialog').close(); confirmCallback = null; if (callback) callback(); break; }
    }
  }
  function init() {
    if (initialized) { loadState(); applySettings(); updateUI(); return; }
    initialized = true;
    loadState();
    makeDialogs();
    applySettings();
    document.addEventListener('click', handleAction);
    document.addEventListener('click', event => {
      if (currentArticle && event.target.closest('a[href]')) commitCurrentReading();
      const themeChoice = event.target.closest('[data-theme-choice]');
      if (themeChoice) changeTheme(themeChoice.dataset.themeChoice, false);
      const fontChoice = event.target.closest('[data-font-choice]');
      if (fontChoice) { settings.font = fontChoice.dataset.fontChoice; persistSettings(); }
      const widthChoice = event.target.closest('[data-width-choice]');
      if (widthChoice) { settings.width = widthChoice.dataset.widthChoice; persistSettings(); }
      const spacingChoice = event.target.closest('[data-spacing-choice]');
      if (spacingChoice) { settings.spacing = spacingChoice.dataset.spacingChoice; persistSettings(); }
      const libraryButton = event.target.closest('[data-library-tab]');
      if (libraryButton) {
        libraryTab = libraryButton.dataset.libraryTab;
        $$('[data-library-tab]').forEach(button => { const active = button.dataset.libraryTab === libraryTab; button.classList.toggle('active', active); button.setAttribute('aria-selected', String(active)); });
        $$('[data-library-panel]').forEach(panel => panel.hidden = panel.dataset.libraryPanel !== libraryTab);
      }
      if (event.target.closest('[data-continue-reading], [data-start-over]')) startReading(event);
      if (event.target.closest('[data-next-chapter]') && currentChapter) { progress.fractions[currentChapter] = 1; write(keys.progress, progress); saveReadingPosition(); }
      if (event.target.closest('[data-finish-reading]') && currentChapter) { progress.fractions[currentChapter] = 1; progress.finished = true; write(keys.progress, progress); saveReadingPosition(); }
      const sectionTab = event.target.closest('[data-section-tab]');
      if (sectionTab) $$('[data-section-tab]').forEach(tab => tab.classList.toggle('active', tab === sectionTab));
      if (!event.target.closest('#selection-action') && !event.target.closest('.prose')) hideSelectionAction();
    });
    document.addEventListener('input', event => {
      if (event.target.id === 'font-size-range') changeSize(event.target.value);
      if (event.target.id === 'book-search-input') renderSearch(event.target.value);
    });
    document.addEventListener('keydown', event => {
      const editable = event.target.matches('input, textarea, select, [contenteditable="true"]');
      const anyDialog = $('dialog[open]');
      if (event.key === 'Escape' && !anyDialog) {
        if (document.body.classList.contains('focus-mode')) toggleFocus();
        hideSelectionAction();
      }
      if (editable || anyDialog || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === '/') { event.preventDefault(); openSearch(); }
      if (currentChapter && !window.getSelection().toString()) {
        if (event.key === 'ArrowRight' && currentChapter < chapterCount) { saveReadingPosition(); window.location.href = 'chapter-' + (currentChapter + 1) + '.html'; }
        if (event.key === 'ArrowLeft' && currentChapter > 1) { saveReadingPosition(); window.location.href = 'chapter-' + (currentChapter - 1) + '.html'; }
        if (event.key === '+' || event.key === '=') { event.preventDefault(); changeSize(settings.size + 1); }
        if (event.key === '-') { event.preventDefault(); changeSize(settings.size - 1); }
      }
    });
    window.addEventListener('storage', event => {
      if (Object.values(keys).includes(event.key)) { loadState(); applySettings(); updateUI(); }
    });
    updateUI();
    setupReader();
    if (document.fonts) document.fonts.ready.then(() => { if (currentArticle) setTimeout(saveReadingPosition, 100); });
    const initialHash = window.location.hash.slice(1);
    if ($('main[data-page="library"]') && ['bookmarks', 'quotes'].includes(initialHash)) {
      const tab = $('[data-library-tab="' + (initialHash === 'quotes' ? 'quote' : 'bookmark') + '"]');
      if (tab) tab.click();
    }
  }
  window.ReaderApp = { init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
