/* ==========================================================================
   В исправительной колонии — интерактивная логика чтения
   Хранение настроек, прогресса, закладок, поиск, сноски, схема аппарата
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_THEME = 'kafka_theme';
  var STORAGE_SIZE = 'kafka_font_size';
  var STORAGE_MEASURE = 'kafka_measure';
  var STORAGE_LEADING = 'kafka_leading';
  var STORAGE_PROGRESS = 'kafka_progress';
  var STORAGE_BOOKMARKS = 'kafka_bookmarks';
  var STORAGE_VISITED = 'kafka_visited';

  var THEMES = ['light', 'sepia', 'night'];
  var MEASURES = {
    narrow: '56ch',
    medium: '68ch',
    wide: '82ch'
  };
  var LEADINGS = {
    compact: '1.65',
    normal: '1.85',
    airy: '2.05'
  };

  function safeGet(key, fallback) {
    try {
      var val = localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      /* ignore storage quota errors */
    }
  }

  function safeGetJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function applySettings() {
    var root = document.documentElement;
    var theme = safeGet(STORAGE_THEME, 'light');
    if (THEMES.indexOf(theme) === -1) theme = 'light';
    root.setAttribute('data-theme', theme);

    var sizePct = parseInt(safeGet(STORAGE_SIZE, '100'), 10);
    if (isNaN(sizePct) || sizePct < 80 || sizePct > 140) sizePct = 100;
    var remVal = (1.125 * sizePct / 100).toFixed(3) + 'rem';
    root.style.setProperty('--reader-font-size', remVal);

    var measureKey = safeGet(STORAGE_MEASURE, 'medium');
    root.style.setProperty('--reader-measure', MEASURES[measureKey] || MEASURES.medium);

    var leadingKey = safeGet(STORAGE_LEADING, 'normal');
    root.style.setProperty('--reader-line-height', LEADINGS[leadingKey] || LEADINGS.normal);

    syncSettingsUI(theme, sizePct, measureKey, leadingKey);
  }

  function syncSettingsUI(theme, sizePct, measureKey, leadingKey) {
    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-set-theme') === theme);
      btn.setAttribute('aria-pressed', btn.getAttribute('data-set-theme') === theme ? 'true' : 'false');
    });
    document.querySelectorAll('[data-set-measure]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-set-measure') === measureKey);
    });
    document.querySelectorAll('[data-set-leading]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-set-leading') === leadingKey);
    });
    var sizeReadout = document.getElementById('fontSizeReadout');
    if (sizeReadout) {
      sizeReadout.textContent = sizePct + '%';
    }
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('appToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'toast-msg';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
    }, 2200);
  }

  /* Reading Progress Bar & Last Position */
  function initProgressTracking() {
    var bar = document.getElementById('readingProgressBar');
    var chapterId = document.body.getAttribute('data-chapter-id');
    var chapterTitle = document.body.getAttribute('data-chapter-title');
    var chapterUrl = document.body.getAttribute('data-chapter-url');

    if (chapterId) {
      var visited = safeGetJSON(STORAGE_VISITED, {});
      visited[chapterId] = true;
      safeSet(STORAGE_VISITED, JSON.stringify(visited));
    }

    var saveTimer = null;
    function onScroll() {
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      var docHeight = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      var pct = Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100)));
      if (bar) {
        bar.style.width = pct + '%';
      }
      if (chapterId && chapterUrl) {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          safeSet(STORAGE_PROGRESS, JSON.stringify({
            id: chapterId,
            title: chapterTitle || chapterId,
            url: chapterUrl,
            pct: pct,
            scrollY: Math.round(scrollTop),
            updatedAt: Date.now()
          }));
        }, 250);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* Restore scroll slightly if returning via ?resume=1 */
    if (window.location.search.indexOf('resume=1') !== -1) {
      var saved = safeGetJSON(STORAGE_PROGRESS, null);
      if (saved && saved.id === chapterId && saved.scrollY > 120) {
        setTimeout(function () {
          window.scrollTo({ top: saved.scrollY, behavior: 'auto' });
        }, 80);
      }
    }
  }

  /* Home Page: Continue Reading Strip & Read Indicators */
  function initHomeState() {
    var strip = document.getElementById('resumeStrip');
    var saved = safeGetJSON(STORAGE_PROGRESS, null);
    var heroBtn = document.getElementById('heroReadBtn');

    if (saved && saved.url && saved.title) {
      if (strip) {
        var titleEl = strip.querySelector('[data-resume-title]');
        var pctEl = strip.querySelector('[data-resume-pct]');
        var linkEl = strip.querySelector('[data-resume-link]');
        if (titleEl) titleEl.textContent = saved.title;
        if (pctEl) pctEl.textContent = saved.pct ? saved.pct + '%' : 'начало';
        if (linkEl) linkEl.setAttribute('href', saved.url + '?resume=1');
        strip.classList.add('is-visible');
      }
      if (heroBtn) {
        heroBtn.textContent = 'Продолжить чтение';
        heroBtn.setAttribute('href', saved.url + '?resume=1');
      }
    }

    var visited = safeGetJSON(STORAGE_VISITED, {});
    document.querySelectorAll('[data-toc-status]').forEach(function (el) {
      var id = el.getAttribute('data-toc-status');
      if (visited[id]) {
        el.textContent = saved && saved.id === id ? 'Читаете сейчас' : 'Открывалась';
      }
    });
  }

  /* Bookmarks */
  function getBookmarks() {
    return safeGetJSON(STORAGE_BOOKMARKS, []);
  }

  function renderBookmarks() {
    var list = document.getElementById('bookmarksList');
    if (!list) return;
    var items = getBookmarks();
    list.innerHTML = '';

    if (!items.length) {
      var empty = document.createElement('li');
      empty.className = 'bookmark-item';
      empty.style.color = 'var(--ink-muted)';
      empty.style.fontSize = '0.88rem';
      empty.textContent = 'Пока нет сохранённых закладок.';
      list.appendChild(empty);
      return;
    }

    items.forEach(function (bm, idx) {
      var li = document.createElement('li');
      li.className = 'bookmark-item';

      var link = document.createElement('a');
      link.href = bm.url;
      link.textContent = bm.title;
      var small = document.createElement('small');
      small.textContent = bm.note || '';
      link.appendChild(small);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'bookmark-del';
      del.setAttribute('aria-label', 'Удалить закладку');
      del.textContent = '×';
      del.addEventListener('click', function () {
        var next = getBookmarks().filter(function (_, i) { return i !== idx; });
        safeSet(STORAGE_BOOKMARKS, JSON.stringify(next));
        renderBookmarks();
        syncBookmarkBtn();
        showToast('Закладка удалена');
      });

      li.appendChild(link);
      li.appendChild(del);
      list.appendChild(li);
    });
  }

  function syncBookmarkBtn() {
    var btn = document.getElementById('bookmarkToggleBtn');
    if (!btn) return;
    var url = document.body.getAttribute('data-chapter-url');
    if (!url) return;
    var exists = getBookmarks().some(function (b) { return b.baseUrl === url; });
    btn.classList.toggle('is-active', exists);
    btn.setAttribute('aria-pressed', exists ? 'true' : 'false');
    var label = btn.querySelector('.bm-label');
    if (label) {
      label.textContent = exists ? 'В закладках' : 'Закладка';
    }
  }

  function toggleCurrentBookmark() {
    var url = document.body.getAttribute('data-chapter-url');
    var title = document.body.getAttribute('data-chapter-title');
    if (!url || !title) return;

    var list = getBookmarks();
    var existingIdx = list.findIndex(function (b) { return b.baseUrl === url; });
    if (existingIdx !== -1) {
      list.splice(existingIdx, 1);
      safeSet(STORAGE_BOOKMARKS, JSON.stringify(list));
      showToast('Закладка снята');
    } else {
      var scrollPct = Math.min(
        100,
        Math.round(((window.pageYOffset || 0) / Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)) * 100)
      );
      list.unshift({
        baseUrl: url,
        url: url + '?resume=1',
        title: title,
        note: 'Позиция: ' + scrollPct + '%',
        addedAt: Date.now()
      });
      safeSet(STORAGE_BOOKMARKS, JSON.stringify(list));
      showToast('Глава добавлена в закладки');
    }
    syncBookmarkBtn();
    renderBookmarks();
  }

  /* Inject Search Modal & Settings Drawer HTML once per page */
  function ensureOverlays() {
    if (!document.getElementById('searchBackdrop')) {
      var searchWrap = document.createElement('div');
      searchWrap.id = 'searchBackdrop';
      searchWrap.className = 'modal-backdrop';
      searchWrap.setAttribute('role', 'dialog');
      searchWrap.setAttribute('aria-modal', 'true');
      searchWrap.setAttribute('aria-label', 'Поиск по тексту книги');
      searchWrap.innerHTML =
        '<div class="search-modal">' +
          '<div class="search-modal-head">' +
            '<input id="searchInput" class="search-modal-input" type="search" placeholder="Поиск по тексту, персонажам и примечаниям..." autocomplete="off" />' +
            '<button id="searchCloseBtn" class="modal-close-btn" type="button" aria-label="Закрыть поиск">×</button>' +
          '</div>' +
          '<div id="searchResults" class="search-results">' +
            '<div class="search-empty">Введите слово или фразу — например, «борона», «просветление», «ремень», «чайная».</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(searchWrap);
    }

    if (!document.getElementById('drawerBackdrop')) {
      var tocItems = (window.ARCHIVE_DATA && window.ARCHIVE_DATA.chapters) || [];
      var currentUrl = document.body.getAttribute('data-chapter-url') || '';
      var tocHtml = tocItems.map(function (c) {
        var cur = c.url === currentUrl ? ' aria-current="page"' : '';
        return '<li><a href="' + c.url + '"' + cur + '><span class="d-num">' + c.num + '</span><span>' + c.title + '</span></a></li>';
      }).join('');

      var drawerWrap = document.createElement('div');
      drawerWrap.id = 'drawerBackdrop';
      drawerWrap.className = 'drawer-backdrop';
      drawerWrap.setAttribute('role', 'dialog');
      drawerWrap.setAttribute('aria-modal', 'true');
      drawerWrap.setAttribute('aria-label', 'Настройки чтения и оглавление');
      drawerWrap.innerHTML =
        '<aside class="reader-drawer">' +
          '<div class="drawer-head">' +
            '<h2 class="drawer-title">Чтение</h2>' +
            '<button id="drawerCloseBtn" class="modal-close-btn" type="button" aria-label="Закрыть панель">×</button>' +
          '</div>' +
          '<div>' +
            '<div class="setting-group-label"><span>Тема страницы</span></div>' +
            '<div class="segmented-row">' +
              '<button type="button" class="seg-btn" data-set-theme="light">Бумага</button>' +
              '<button type="button" class="seg-btn" data-set-theme="sepia">Сепия</button>' +
              '<button type="button" class="seg-btn" data-set-theme="night">Ночь</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="setting-group-label"><span>Размер шрифта</span></div>' +
            '<div class="size-stepper">' +
              '<button type="button" class="seg-btn" id="fontDecBtn" aria-label="Уменьшить шрифт">A−</button>' +
              '<span id="fontSizeReadout" class="size-readout">100%</span>' +
              '<button type="button" class="seg-btn" id="fontIncBtn" aria-label="Увеличить шрифт">A+</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="setting-group-label"><span>Ширина строки</span></div>' +
            '<div class="segmented-row">' +
              '<button type="button" class="seg-btn" data-set-measure="narrow">Узкая</button>' +
              '<button type="button" class="seg-btn" data-set-measure="medium">Средняя</button>' +
              '<button type="button" class="seg-btn" data-set-measure="wide">Широкая</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="setting-group-label"><span>Межстрочный интервал</span></div>' +
            '<div class="segmented-row">' +
              '<button type="button" class="seg-btn" data-set-leading="compact">Плотнее</button>' +
              '<button type="button" class="seg-btn" data-set-leading="normal">Обычный</button>' +
              '<button type="button" class="seg-btn" data-set-leading="airy">Свободнее</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="setting-group-label"><span>Закладки</span></div>' +
            '<ul id="bookmarksList" class="bookmark-list"></ul>' +
          '</div>' +
          '<div>' +
            '<div class="setting-group-label"><span>Главы</span></div>' +
            '<ul class="drawer-toc">' + tocHtml + '</ul>' +
          '</div>' +
        '</aside>';
      document.body.appendChild(drawerWrap);
    }

    if (!document.getElementById('fnPopover')) {
      var pop = document.createElement('div');
      pop.id = 'fnPopover';
      pop.className = 'fn-popover';
      pop.setAttribute('role', 'region');
      pop.setAttribute('aria-label', 'Примечание');
      pop.innerHTML =
        '<div class="fn-popover-head">' +
          '<span id="fnPopLabel" class="fn-popover-label"></span>' +
          '<button id="fnPopClose" class="modal-close-btn" type="button" aria-label="Закрыть примечание" style="width:28px;height:28px;font-size:1rem;">×</button>' +
        '</div>' +
        '<p id="fnPopBody" class="fn-popover-body"></p>' +
        '<a id="fnPopLink" class="fn-popover-link" href="notes.html">Открыть в комментариях →</a>';
      document.body.appendChild(pop);
    }
  }

  /* Search Logic */
  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function highlightMatch(text, query) {
    var safe = escapeHtml(text);
    if (!query) return safe;
    var escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp('(' + escapedQ + ')', 'gi');
    return safe.replace(re, '<mark>$1</mark>');
  }

  function performSearch(query) {
    var container = document.getElementById('searchResults');
    if (!container) return;
    var q = query.trim().toLowerCase();
    var idx = (window.ARCHIVE_DATA && window.ARCHIVE_DATA.searchIndex) || [];

    if (q.length < 2) {
      container.innerHTML = '<div class="search-empty">Введите не менее двух символов для поиска по тексту книги.</div>';
      return;
    }

    var hits = idx.filter(function (item) {
      return (item.text + ' ' + item.title + ' ' + item.chapter).toLowerCase().indexOf(q) !== -1;
    });

    if (!hits.length) {
      container.innerHTML = '<div class="search-empty">По запросу «' + escapeHtml(query) + '» ничего не найдено.</div>';
      return;
    }

    container.innerHTML = hits.map(function (item) {
      return (
        '<a class="search-result-item" href="' + item.url + '">' +
          '<div class="search-result-meta">' + escapeHtml(item.chapter) + ' · ' + escapeHtml(item.title) + '</div>' +
          '<div class="search-result-snippet">' + highlightMatch(item.text, query.trim()) + '</div>' +
        '</a>'
      );
    }).join('');
  }

  function openSearch() {
    var backdrop = document.getElementById('searchBackdrop');
    if (!backdrop) return;
    backdrop.classList.add('is-open');
    var input = document.getElementById('searchInput');
    if (input) {
      setTimeout(function () { input.focus(); }, 20);
    }
  }

  function closeSearch() {
    var backdrop = document.getElementById('searchBackdrop');
    if (backdrop) backdrop.classList.remove('is-open');
  }

  function openDrawer() {
    var drawer = document.getElementById('drawerBackdrop');
    if (!drawer) return;
    renderBookmarks();
    drawer.classList.add('is-open');
  }

  function closeDrawer() {
    var drawer = document.getElementById('drawerBackdrop');
    if (drawer) drawer.classList.remove('is-open');
  }

  /* Footnotes Popover */
  function openFootnote(num) {
    var data = window.ARCHIVE_DATA && window.ARCHIVE_DATA.footnotes && window.ARCHIVE_DATA.footnotes[num];
    var pop = document.getElementById('fnPopover');
    if (!data || !pop) return;
    document.getElementById('fnPopLabel').textContent = 'Примечание ' + num + ' · ' + data.title;
    document.getElementById('fnPopBody').textContent = data.text;
    document.getElementById('fnPopLink').setAttribute('href', data.link);
    pop.classList.add('is-open');
  }

  function closeFootnote() {
    var pop = document.getElementById('fnPopover');
    if (pop) pop.classList.remove('is-open');
  }

  /* Quote Selection Helper */
  function initQuoteHelper() {
    var prose = document.querySelector('.prose');
    if (!prose) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quote-toast';
    btn.textContent = 'Скопировать цитату';
    document.body.appendChild(btn);

    var selectedText = '';

    document.addEventListener('selectionchange', function () {
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) {
        btn.classList.remove('is-visible');
        return;
      }
      var text = sel.toString().trim();
      if (text.length < 18 || text.length > 700) {
        btn.classList.remove('is-visible');
        return;
      }
      var anchorNode = sel.anchorNode;
      if (!anchorNode || !prose.contains(anchorNode)) {
        btn.classList.remove('is-visible');
        return;
      }
      selectedText = text;
      var range = sel.getRangeAt(0);
      var rect = range.getBoundingClientRect();
      var top = Math.max(12, rect.top - 42);
      var left = Math.min(window.innerWidth - 180, Math.max(12, rect.left + rect.width / 2 - 75));
      btn.style.top = top + 'px';
      btn.style.left = left + 'px';
      btn.classList.add('is-visible');
    });

    btn.addEventListener('click', function () {
      var chapterTitle = document.body.getAttribute('data-chapter-title') || '';
      var attribution = chapterTitle
        ? ' — Франц Кафка, «В исправительной колонии» (' + chapterTitle + ')'
        : ' — Франц Кафка, «В исправительной колонии»';
      var payload = '«' + selectedText + '»' + attribution;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(payload).then(function () {
          showToast('Цитата скопирована');
        }).catch(function () {
          showToast('Не удалось скопировать');
        });
      }
      btn.classList.remove('is-visible');
      if (window.getSelection) window.getSelection().removeAllRanges();
    });
  }

  /* Apparatus Interactive Schematic */
  function initApparatusInspector() {
    var container = document.getElementById('apparatusInspector');
    if (!container || !window.ARCHIVE_DATA || !window.ARCHIVE_DATA.apparatusParts) return;

    var parts = window.ARCHIVE_DATA.apparatusParts;
    function selectPart(id) {
      var part = parts.find(function (p) { return p.id === id; }) || parts[0];
      document.querySelectorAll('[data-part-id]').forEach(function (el) {
        var match = el.getAttribute('data-part-id') === part.id;
        el.classList.toggle('is-active', match);
        el.classList.toggle('is-selected', match);
      });
      var codeEl = document.getElementById('inspCode');
      var titleEl = document.getElementById('inspTitle');
      var deEl = document.getElementById('inspOriginal');
      var textEl = document.getElementById('inspDesc');
      var quoteEl = document.getElementById('inspQuote');
      var linkEl = document.getElementById('inspLink');
      if (codeEl) codeEl.textContent = part.code;
      if (titleEl) titleEl.textContent = part.title;
      if (deEl) deEl.textContent = 'В оригинале: ' + part.original;
      if (textEl) textEl.textContent = part.desc;
      if (quoteEl) quoteEl.textContent = part.quote;
      if (linkEl) linkEl.setAttribute('href', part.chapterUrl);
    }

    document.querySelectorAll('[data-part-id]').forEach(function (el) {
      el.addEventListener('click', function () {
        selectPart(el.getAttribute('data-part-id'));
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectPart(el.getAttribute('data-part-id'));
        }
      });
    });

    selectPart('bed');
  }

  /* Notes Filter */
  function initNotesFilter() {
    var input = document.getElementById('notesFilterInput');
    if (!input) return;
    var entries = document.querySelectorAll('.note-entry');
    var empty = document.getElementById('notesEmpty');

    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      entries.forEach(function (entry) {
        var match = !q || entry.textContent.toLowerCase().indexOf(q) !== -1;
        entry.style.display = match ? '' : 'none';
        if (match) shown++;
      });
      if (empty) {
        empty.style.display = shown ? 'none' : 'block';
      }
    });
  }

  /* Highlight Hash Target from Search */
  function highlightHashTarget() {
    if (!window.location.hash) return;
    try {
      var target = document.querySelector(window.location.hash);
      if (target) {
        target.classList.add('is-search-target');
        setTimeout(function () {
          target.classList.remove('is-search-target');
        }, 2800);
      }
    } catch (e) {
      /* ignore invalid hash selector */
    }
  }

  /* Image Fallbacks */
  function initImageFallbacks() {
    document.querySelectorAll('img[data-fallback]').forEach(function (img) {
      img.addEventListener('error', function () {
        var box = document.createElement('div');
        box.className = 'img-fallback';
        box.textContent = img.getAttribute('alt') || 'Архивная иллюстрация';
        if (img.parentNode) {
          img.parentNode.replaceChild(box, img);
        }
      });
    });
  }

  /* Global Event Bindings */
  function bindEvents() {
    /* Mobile menu toggle */
    var menuBtn = document.getElementById('mobileMenuBtn');
    var mobilePanel = document.getElementById('mobileNavPanel');
    if (menuBtn && mobilePanel) {
      menuBtn.addEventListener('click', function () {
        var open = mobilePanel.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    /* Search triggers */
    document.querySelectorAll('[data-open-search]').forEach(function (btn) {
      btn.addEventListener('click', openSearch);
    });
    var sBack = document.getElementById('searchBackdrop');
    if (sBack) {
      sBack.addEventListener('click', function (e) {
        if (e.target === sBack) closeSearch();
      });
    }
    var sClose = document.getElementById('searchCloseBtn');
    if (sClose) sClose.addEventListener('click', closeSearch);
    var sInput = document.getElementById('searchInput');
    if (sInput) {
      sInput.addEventListener('input', function () {
        performSearch(sInput.value);
      });
    }

    /* Drawer triggers */
    document.querySelectorAll('[data-open-settings]').forEach(function (btn) {
      btn.addEventListener('click', openDrawer);
    });
    var dBack = document.getElementById('drawerBackdrop');
    if (dBack) {
      dBack.addEventListener('click', function (e) {
        if (e.target === dBack) closeDrawer();
      });
    }
    var dClose = document.getElementById('drawerCloseBtn');
    if (dClose) dClose.addEventListener('click', closeDrawer);

    /* Quick theme cycle button (toolbar) */
    document.querySelectorAll('[data-cycle-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var current = safeGet(STORAGE_THEME, 'light');
        var next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
        safeSet(STORAGE_THEME, next);
        applySettings();
        var names = { light: 'Тема: Бумага', sepia: 'Тема: Сепия', night: 'Тема: Ночь' };
        showToast(names[next]);
      });
    });

    /* Theme / Measure / Leading buttons */
    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        safeSet(STORAGE_THEME, btn.getAttribute('data-set-theme'));
        applySettings();
      });
    });
    document.querySelectorAll('[data-set-measure]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        safeSet(STORAGE_MEASURE, btn.getAttribute('data-set-measure'));
        applySettings();
      });
    });
    document.querySelectorAll('[data-set-leading]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        safeSet(STORAGE_LEADING, btn.getAttribute('data-set-leading'));
        applySettings();
      });
    });

    /* Font steppers */
    var dec = document.getElementById('fontDecBtn');
    var inc = document.getElementById('fontIncBtn');
    if (dec) {
      dec.addEventListener('click', function () {
        var cur = parseInt(safeGet(STORAGE_SIZE, '100'), 10);
        safeSet(STORAGE_SIZE, String(Math.max(85, cur - 5)));
        applySettings();
      });
    }
    if (inc) {
      inc.addEventListener('click', function () {
        var cur = parseInt(safeGet(STORAGE_SIZE, '100'), 10);
        safeSet(STORAGE_SIZE, String(Math.min(135, cur + 5)));
        applySettings();
      });
    }

    /* Bookmark toggle */
    var bmBtn = document.getElementById('bookmarkToggleBtn');
    if (bmBtn) {
      bmBtn.addEventListener('click', toggleCurrentBookmark);
    }

    /* Footnotes */
    document.querySelectorAll('[data-fn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openFootnote(btn.getAttribute('data-fn'));
      });
    });
    var fnClose = document.getElementById('fnPopClose');
    if (fnClose) fnClose.addEventListener('click', closeFootnote);

    /* Close search results navigation inside same page */
    document.addEventListener('click', function (e) {
      var resLink = e.target.closest && e.target.closest('.search-result-item');
      if (resLink) {
        closeSearch();
      }
    });

    /* Keyboard shortcuts */
    document.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      var typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;

      if (e.key === 'Escape') {
        closeSearch();
        closeDrawer();
        closeFootnote();
        return;
      }

      if (typing) return;

      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        openSearch();
        return;
      }

      if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        var cur = safeGet(STORAGE_THEME, 'light');
        var next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
        safeSet(STORAGE_THEME, next);
        applySettings();
        return;
      }

      if (e.key === 'ArrowLeft') {
        var prev = document.querySelector('link[rel="prev"]');
        if (prev && prev.href) window.location.href = prev.href;
      } else if (e.key === 'ArrowRight') {
        var nxt = document.querySelector('link[rel="next"]');
        if (nxt && nxt.href) window.location.href = nxt.href;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    ensureOverlays();
    applySettings();
    bindEvents();
    initProgressTracking();
    initHomeState();
    syncBookmarkBtn();
    initQuoteHelper();
    initApparatusInspector();
    initNotesFilter();
    initImageFallbacks();
    highlightHashTarget();
  });
})();
