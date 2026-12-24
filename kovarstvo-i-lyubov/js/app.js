/* ==========================================================================
   «Коварство и любовь» — читательские функции издания
   Темы, размер шрифта, ширина колонки, закладки, прогресс, оглавление.
   Без внешних библиотек.
   ========================================================================== */
(function () {
  'use strict';

  var PREFIX = 'ku-l:';
  var root = document.documentElement;
  var THEMES = ['paper', 'sepia', 'night'];
  var SIZES = ['s', 'm', 'l', 'xl'];
  var WIDTHS = ['narrow', 'normal', 'wide'];
  var THEME_COLORS = { paper: '#f3ead9', sepia: '#e5d1ad', night: '#0f1417' };
  var SIZE_LABELS = { s: 'мелкий', m: 'средний', l: 'крупный', xl: 'самый крупный' };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (err) {
      /* приватный режим или переполненное хранилище — молча продолжаем */
    }
  }

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }

  function each(selector, fn, scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll(selector), fn);
  }

  function pageFile() {
    var parts = location.pathname.split('/');
    var last = parts[parts.length - 1];
    return last || 'index.html';
  }

  function pageTitle() {
    return document.body.getAttribute('data-short-title') || document.title;
  }

  /* ------------------------------------------------------------------ */
  /* 1. Настройки чтения                                                */
  /* ------------------------------------------------------------------ */
  var prefs = Object.assign({ theme: 'paper', size: 'm', width: 'normal' }, read('prefs', {}));
  if (THEMES.indexOf(prefs.theme) < 0) prefs.theme = 'paper';
  if (SIZES.indexOf(prefs.size) < 0) prefs.size = 'm';
  if (WIDTHS.indexOf(prefs.width) < 0) prefs.width = 'normal';

  function syncControls() {
    each('[data-set-theme]', function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-set-theme') === prefs.theme));
    });
    each('[data-set-size]', function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-set-size') === prefs.size));
    });
    each('[data-set-width]', function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-set-width') === prefs.width));
    });
  }

  function applyPrefs() {
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-size', prefs.size);
    root.setAttribute('data-width', prefs.width);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[prefs.theme]);
    syncControls();
  }

  function setPref(key, value) {
    prefs[key] = value;
    write('prefs', prefs);
    applyPrefs();
  }

  document.addEventListener('click', function (event) {
    var target = event.target.closest ? event.target.closest('[data-set-theme],[data-set-size],[data-set-width],[data-step]') : null;
    if (!target) return;
    if (target.hasAttribute('data-set-theme')) {
      setPref('theme', target.getAttribute('data-set-theme'));
    } else if (target.hasAttribute('data-set-size')) {
      setPref('size', target.getAttribute('data-set-size'));
    } else if (target.hasAttribute('data-set-width')) {
      setPref('width', target.getAttribute('data-set-width'));
    } else if (target.hasAttribute('data-step')) {
      var idx = SIZES.indexOf(prefs.size);
      idx = clamp(idx + Number(target.getAttribute('data-step') || 0), 0, SIZES.length - 1);
      if (SIZES[idx] !== prefs.size) {
        setPref('size', SIZES[idx]);
        toast('Шрифт: ' + SIZE_LABELS[prefs.size]);
      }
    }
    if (!(settings && settings.contains(target))) closeSettings();
  });

  /* ------------------------------------------------------------------ */
  /* 2. Всплывающее сообщение                                           */
  /* ------------------------------------------------------------------ */
  var toastEl = null;
  var toastTimer = null;
  function toast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    window.requestAnimationFrame(function () { toastEl.classList.add('is-visible'); });
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2300);
  }

  /* ------------------------------------------------------------------ */
  /* 3. Панель настроек                                                 */
  /* ------------------------------------------------------------------ */
  var settings = document.getElementById('settings');
  var settingsBtn = document.querySelector('[data-settings-toggle]');

  function closeSettings() {
    if (!settings || settings.hidden) return;
    settings.hidden = true;
    if (settingsBtn) settingsBtn.setAttribute('aria-expanded', 'false');
  }

  function openSettings() {
    if (!settings) return;
    settings.hidden = false;
    if (settingsBtn) settingsBtn.setAttribute('aria-expanded', 'true');
  }

  if (settings && settingsBtn) {
    settingsBtn.addEventListener('click', function () {
      if (settings.hidden) openSettings(); else closeSettings();
    });
    document.addEventListener('click', function (event) {
      if (settings.hidden) return;
      if (settings.contains(event.target)) return;
      if (settingsBtn.contains(event.target)) return;
      closeSettings();
    });
  }

  /* ------------------------------------------------------------------ */
  /* 4. Оглавление (боковой лист)                                       */
  /* ------------------------------------------------------------------ */
  var sheet = document.getElementById('toc-sheet');
  var sheetOpenBtn = document.querySelector('[data-open="toc"]');
  var lastFocus = null;

  function openSheet() {
    if (!sheet) return;
    lastFocus = document.activeElement;
    closeSettings();
    sheet.hidden = false;
    document.body.classList.add('is-locked');
    var closeBtn = sheet.querySelector('[data-close]');
    if (closeBtn) closeBtn.focus();
  }

  function closeSheet() {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    document.body.classList.remove('is-locked');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  }

  document.addEventListener('click', function (event) {
    var opener = event.target.closest ? event.target.closest('[data-open="toc"]') : null;
    if (opener) {
      event.preventDefault();
      openSheet();
      return;
    }
    var closer = event.target.closest ? event.target.closest('[data-close]') : null;
    if (closer && sheet && (sheet.contains(closer) || closer.classList.contains('overlay-backdrop'))) {
      closeSheet();
      return;
    }
    if (sheet && !sheet.hidden) {
      var link = event.target.closest('a');
      if (link && sheet.contains(link)) closeSheet();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (sheet && !sheet.hidden) { closeSheet(); return; }
      closeSettings();
      return;
    }
    if (event.key !== 'Tab' || !sheet || sheet.hidden) return;
    var focusable = sheet.querySelectorAll('a[href], button:not([disabled])');
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ------------------------------------------------------------------ */
  /* 5. Прогресс и последняя прочитанная страница                        */
  /* ------------------------------------------------------------------ */
  var reader = document.querySelector('[data-reader]');
  var isReader = !!reader;
  var progressBar = document.getElementById('progress-bar');
  var saveTimer = null;

  function saveLast(pct) {
    if (!isReader) return;
    write('last', { u: pageFile(), t: pageTitle(), pct: pct, ts: Date.now() });
  }

  function updateProgress() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    if (progressBar) progressBar.style.width = (ratio * 100).toFixed(1) + '%';
    if (isReader) {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(function () {
        saveLast(Math.round(ratio * 100));
      }, 550);
    }
  }

  if (isReader) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        updateProgress();
        ticking = false;
      });
    }, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    window.addEventListener('pagehide', function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      saveLast(max > 0 ? Math.round(clamp(window.scrollY / max, 0, 1) * 100) : 0);
    });
  }

  function initContinue() {
    var link = document.querySelector('[data-continue]');
    if (!link) return;
    var last = read('last', null);
    if (!last || !last.u || typeof last.u !== 'string' || last.u === pageFile() || /^https?:/i.test(last.u)) {
      link.hidden = true;
      return;
    }
    link.hidden = false;
    link.setAttribute('href', last.u);
    var note = document.getElementById('continue-note');
    if (note) {
      var pct = typeof last.pct === 'number' ? last.pct : null;
      var tail = (pct !== null && pct > 0 && pct < 100) ? ' Вы остановились на ' + pct + '% страницы.' : '';
      note.textContent = 'В прошлый раз вы читали: ' + (last.t || 'избранное явление') + '.' + tail;
      note.hidden = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* 6. Закладки                                                        */
  /* ------------------------------------------------------------------ */
  function getBookmarks() {
    var list = read('bookmarks', []);
    if (Object.prototype.toString.call(list) !== '[object Array]') return [];
    return list.filter(function (item) {
      return item && typeof item.u === 'string' && typeof item.t === 'string';
    });
  }

  function renderBookmarks() {
    var list = getBookmarks();
    each('[data-bookmarks-section]', function (section) { section.hidden = list.length === 0; });
    each('[data-bookmarks]', function (container) {
      container.textContent = '';
      list.forEach(function (item) {
        var li = document.createElement('li');
        var link = document.createElement('a');
        link.setAttribute('href', item.u);
        link.textContent = item.t;
        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'bookmark-remove';
        remove.setAttribute('data-bookmark-remove', item.u);
        remove.setAttribute('aria-label', 'Убрать закладку «' + item.t + '»');
        remove.title = 'Убрать закладку';
        remove.textContent = '×';
        li.appendChild(link);
        li.appendChild(remove);
        container.appendChild(li);
      });
    });
  }

  function currentBookmarked() {
    var file = pageFile();
    return getBookmarks().some(function (item) { return item.u === file; });
  }

  function syncBookmarkButtons() {
    var active = currentBookmarked();
    each('[data-bookmark]', function (btn) {
      btn.setAttribute('aria-pressed', String(active));
      btn.setAttribute('aria-label', active ? 'Убрать закладку на этой странице' : 'Добавить закладку на эту страницу');
      btn.title = active ? 'Закладка добавлена' : 'Добавить закладку';
    });
  }

  function setBookmarks(list) {
    write('bookmarks', list);
    renderBookmarks();
    syncBookmarkButtons();
  }

  document.addEventListener('click', function (event) {
    var remove = event.target.closest ? event.target.closest('[data-bookmark-remove]') : null;
    if (remove) {
      event.preventDefault();
      var fileToRemove = remove.getAttribute('data-bookmark-remove');
      setBookmarks(getBookmarks().filter(function (item) { return item.u !== fileToRemove; }));
      toast('Закладка убрана');
      return;
    }
    var bookmarkBtn = event.target.closest ? event.target.closest('[data-bookmark]') : null;
    if (!bookmarkBtn) return;
    event.preventDefault();
    var file = pageFile();
    var list = getBookmarks().filter(function (item) { return item.u !== file; });
    if (currentBookmarked()) {
      setBookmarks(list);
      toast('Закладка снята');
    } else {
      list.unshift({ u: file, t: pageTitle(), ts: Date.now() });
      setBookmarks(list);
      toast('Закладка добавлена');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 7. Навигация стрелками                                             */
  /* ------------------------------------------------------------------ */
  document.addEventListener('keydown', function (event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    var el = event.target || {};
    var tag = (el.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable) return;
    if (document.body.classList.contains('is-locked')) return;
    var direction = event.key === 'ArrowLeft' ? 'data-prev' : 'data-next';
    var href = document.body.getAttribute(direction);
    if (href) location.href = href;
  });

  /* ------------------------------------------------------------------ */
  /* 8. Запуск                                                          */
  /* ------------------------------------------------------------------ */
  applyPrefs();
  renderBookmarks();
  syncBookmarkButtons();
  initContinue();
  if (isReader) {
    updateProgress();
    window.addEventListener('load', updateProgress);
  }
})();
