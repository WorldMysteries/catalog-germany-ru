/* Интерактивный модуль чтения, настроек, закладок, прогресса и поиска */
(function () {
  'use strict';

  var STORAGE_PREFS = 'zweig_letter_prefs_v1';
  var STORAGE_PROGRESS = 'zweig_letter_progress_v1';
  var STORAGE_BOOKMARKS = 'zweig_letter_bookmarks_v1';

  var DEFAULT_PREFS = {
    theme: 'paper',
    fontSize: 'md',
    leading: 'normal',
    measure: 'normal',
    notes: 'visible'
  };

  function readJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* ignore storage errors in private browsing */
    }
  }

  function getPrefs() {
    var saved = readJSON(STORAGE_PREFS, {});
    return Object.assign({}, DEFAULT_PREFS, saved);
  }

  function applyPrefs(prefs) {
    var root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-font-size', prefs.fontSize);
    root.setAttribute('data-leading', prefs.leading);
    root.setAttribute('data-measure', prefs.measure);
    root.setAttribute('data-notes', prefs.notes);

    document.querySelectorAll('[data-pref-group]').forEach(function (group) {
      var key = group.getAttribute('data-pref-group');
      group.querySelectorAll('button[data-pref-value]').forEach(function (btn) {
        var active = btn.getAttribute('data-pref-value') === prefs[key];
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    });

    var notesToggle = document.getElementById('toggle-notes-btn');
    if (notesToggle) {
      var visible = prefs.notes !== 'hidden';
      notesToggle.setAttribute('aria-pressed', visible ? 'true' : 'false');
      notesToggle.textContent = visible ? 'Примечания: вкл.' : 'Примечания: выкл.';
    }
  }

  function showToast(message) {
    var toast = document.getElementById('reader-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'reader-toast';
      toast.className = 'reader-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  function setupMobileMenu() {
    var btn = document.getElementById('mobile-menu-btn');
    var drawer = document.getElementById('mobile-nav-drawer');
    if (!btn || !drawer) return;

    btn.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        drawer.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function setupSettingsPanel() {
    var openBtn = document.getElementById('open-settings-btn');
    var closeBtn = document.getElementById('close-settings-btn');
    var panel = document.getElementById('settings-panel');
    var notesToggle = document.getElementById('toggle-notes-btn');

    if (panel) {
      panel.querySelectorAll('[data-pref-group]').forEach(function (group) {
        var key = group.getAttribute('data-pref-group');
        group.querySelectorAll('button[data-pref-value]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var prefs = getPrefs();
            prefs[key] = btn.getAttribute('data-pref-value');
            writeJSON(STORAGE_PREFS, prefs);
            applyPrefs(prefs);
          });
        });
      });
    }

    if (notesToggle) {
      notesToggle.addEventListener('click', function () {
        var prefs = getPrefs();
        prefs.notes = prefs.notes === 'hidden' ? 'visible' : 'hidden';
        writeJSON(STORAGE_PREFS, prefs);
        applyPrefs(prefs);
      });
    }

    if (!openBtn || !panel) return;

    function closePanel() {
      panel.classList.remove('is-open');
      openBtn.setAttribute('aria-expanded', 'false');
    }

    openBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = panel.classList.toggle('is-open');
      openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) renderBookmarksList();
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closePanel);
    }

    document.addEventListener('click', function (e) {
      if (panel.classList.contains('is-open') && !panel.contains(e.target) && e.target !== openBtn) {
        closePanel();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) {
        closePanel();
      }
    });
  }

  function renderBookmarksList() {
    var list = document.getElementById('bookmarks-list');
    if (!list) return;
    var bookmarks = readJSON(STORAGE_BOOKMARKS, []);
    list.innerHTML = '';

    if (!bookmarks.length) {
      var empty = document.createElement('p');
      empty.className = 'bookmarks-empty';
      empty.textContent = 'Закладок пока нет.';
      list.appendChild(empty);
      return;
    }

    bookmarks.forEach(function (bm) {
      var li = document.createElement('li');
      var link = document.createElement('a');
      link.href = bm.url;
      link.textContent = bm.title;
      var removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.textContent = 'Удалить';
      removeBtn.style.fontSize = '0.75rem';
      removeBtn.style.color = 'var(--ink-muted)';
      removeBtn.addEventListener('click', function () {
        var current = readJSON(STORAGE_BOOKMARKS, []).filter(function (item) {
          return item.url !== bm.url;
        });
        writeJSON(STORAGE_BOOKMARKS, current);
        renderBookmarksList();
        syncBookmarkButton();
      });
      li.appendChild(link);
      li.appendChild(removeBtn);
      list.appendChild(li);
    });
  }

  function syncBookmarkButton() {
    var btn = document.getElementById('bookmark-btn');
    if (!btn) return;
    var pageUrl = document.body.getAttribute('data-page');
    var bookmarks = readJSON(STORAGE_BOOKMARKS, []);
    var saved = bookmarks.some(function (b) { return b.url === pageUrl; });
    btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
    btn.textContent = saved ? 'В закладках' : 'В закладки';
  }

  function setupBookmarkButton() {
    var btn = document.getElementById('bookmark-btn');
    if (!btn) return;
    syncBookmarkButton();

    btn.addEventListener('click', function () {
      var pageUrl = document.body.getAttribute('data-page');
      var pageTitle = document.body.getAttribute('data-chapter-title') || document.title;
      var bookmarks = readJSON(STORAGE_BOOKMARKS, []);
      var idx = bookmarks.findIndex(function (b) { return b.url === pageUrl; });

      if (idx >= 0) {
        bookmarks.splice(idx, 1);
        showToast('Закладка удалена');
      } else {
        bookmarks.unshift({ url: pageUrl, title: pageTitle });
        showToast('Глава добавлена в закладки');
      }
      writeJSON(STORAGE_BOOKMARKS, bookmarks);
      syncBookmarkButton();
      renderBookmarksList();
    });
  }

  function setupProgressTracking() {
    var bar = document.getElementById('reading-progress-fill');
    var page = document.body.getAttribute('data-page');
    var chapterId = document.body.getAttribute('data-chapter-id');
    var chapterTitle = document.body.getAttribute('data-chapter-title');

    var saveTimer = null;

    function updateProgress() {
      var doc = document.documentElement;
      var scrollTop = window.scrollY || doc.scrollTop || 0;
      var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));

      if (bar) {
        bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }

      if (chapterId) {
        window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(function () {
          var data = readJSON(STORAGE_PROGRESS, { lastPage: null, lastTitle: null, chapters: {} });
          var prev = data.chapters[chapterId] || { ratio: 0, read: false };
          var bestRatio = Math.max(prev.ratio, ratio);
          data.chapters[chapterId] = {
            ratio: bestRatio,
            lastScroll: scrollTop,
            read: prev.read || ratio >= 0.85
          };
          data.lastPage = page;
          data.lastTitle = chapterTitle;
          writeJSON(STORAGE_PROGRESS, data);
        }, 180);
      }
    }

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });

    // Home page status sync
    if (document.body.getAttribute('data-view') === 'home') {
      var progress = readJSON(STORAGE_PROGRESS, { lastPage: null, lastTitle: null, chapters: {} });
      var primaryBtn = document.getElementById('primary-read-cta');
      var continueNote = document.getElementById('continue-banner');

      if (primaryBtn && progress.lastPage && progress.lastTitle) {
        primaryBtn.href = progress.lastPage;
        primaryBtn.textContent = 'Продолжить чтение';
        if (continueNote) {
          continueNote.textContent = 'Вы остановились на: ' + progress.lastTitle;
          continueNote.classList.add('is-visible');
        }
      }

      document.querySelectorAll('[data-toc-chapter]').forEach(function (el) {
        var id = el.getAttribute('data-toc-chapter');
        var st = progress.chapters && progress.chapters[id];
        var label = el.querySelector('.chapter-status');
        if (!label || !st) return;
        if (st.read) {
          label.textContent = 'Прочитано';
        } else if (st.ratio > 0.08) {
          label.textContent = Math.round(st.ratio * 100) + '%';
        }
      });
    }
  }

  function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      var isInput = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);

      if (e.key === '/' && !isInput) {
        var searchField = document.getElementById('site-search-input');
        if (searchField) {
          e.preventDefault();
          searchField.focus();
          searchField.select();
        } else {
          e.preventDefault();
          window.location.href = 'poisk.html';
        }
        return;
      }

      if (isInput || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowLeft') {
        var prev = document.getElementById('prev-chapter-link');
        if (prev && prev.href) window.location.href = prev.href;
      } else if (e.key === 'ArrowRight') {
        var next = document.getElementById('next-chapter-link');
        if (next && next.href) window.location.href = next.href;
      }
    });
  }

  function setupQuoteCopy() {
    document.querySelectorAll('.copy-quote-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-quote');
        if (!text) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast('Цитата скопирована');
          }).catch(function () {
            showToast('Не удалось скопировать');
          });
        } else {
          showToast('Выделите текст для копирования');
        }
      });
    });
  }

  function setupSearchPage() {
    var input = document.getElementById('site-search-input');
    var resultsEl = document.getElementById('search-results');
    var countEl = document.getElementById('search-count');
    var form = document.getElementById('search-form');
    if (!input || !resultsEl || !window.ARCHIVE_SEARCH_INDEX) return;

    function escapeHtml(str) {
      return str.replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    function escapeRegex(str) {
      return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function buildSnippet(text, query) {
      var lowerText = text.toLowerCase();
      var lowerQuery = query.toLowerCase();
      var pos = lowerText.indexOf(lowerQuery);
      if (pos === -1) return escapeHtml(text.slice(0, 190)) + (text.length > 190 ? '…' : '');
      var start = Math.max(0, pos - 65);
      var end = Math.min(text.length, pos + query.length + 110);
      var raw = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
      var re = new RegExp('(' + escapeRegex(query) + ')', 'gi');
      return escapeHtml(raw).replace(re, '<mark>$1</mark>');
    }

    function runSearch(rawQuery) {
      var query = (rawQuery || '').trim();
      resultsEl.innerHTML = '';

      if (!query) {
        countEl.textContent = 'Введите слово или фразу для поиска по всем главам, мотивам и хронологии.';
        return;
      }

      var q = query.toLowerCase();
      var matches = [];

      window.ARCHIVE_SEARCH_INDEX.forEach(function (entry) {
        var inTitle = entry.title.toLowerCase().indexOf(q) !== -1;
        var inText = entry.text.toLowerCase().indexOf(q) !== -1;
        if (inTitle || inText) {
          matches.push({ entry: entry, weight: inTitle ? 2 : 1 });
        }
      });

      matches.sort(function (a, b) { return b.weight - a.weight; });

      if (!matches.length) {
        countEl.textContent = 'По запросу «' + query + '» ничего не найдено.';
        var empty = document.createElement('li');
        empty.className = 'search-empty';
        empty.textContent = 'Попробуйте другое слово: например, «розы», «Инсбрук», «Иоганн», «ваза» или «день рождения».';
        resultsEl.appendChild(empty);
        return;
      }

      countEl.textContent = 'Найдено совпадений: ' + matches.length;

      matches.forEach(function (m) {
        var li = document.createElement('li');
        li.className = 'search-result-item';
        var a = document.createElement('a');
        a.className = 'search-result-link';
        a.href = m.entry.url;

        var meta = document.createElement('div');
        meta.className = 'meta-line';
        meta.textContent = m.entry.section;

        var title = document.createElement('h2');
        title.className = 'search-result-title';
        title.textContent = m.entry.title;

        var snippet = document.createElement('p');
        snippet.className = 'search-result-snippet';
        snippet.innerHTML = buildSnippet(m.entry.text, query);

        a.appendChild(meta);
        a.appendChild(title);
        a.appendChild(snippet);
        li.appendChild(a);
        resultsEl.appendChild(li);
      });
    }

    input.addEventListener('input', function () {
      runSearch(input.value);
    });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        runSearch(input.value);
      });
    }

    document.querySelectorAll('.search-suggestion-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var term = btn.getAttribute('data-query');
        input.value = term;
        runSearch(term);
        input.focus();
      });
    });

    var params = new URLSearchParams(window.location.search);
    var initial = params.get('q');
    if (initial) {
      input.value = initial;
      runSearch(initial);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyPrefs(getPrefs());
    setupMobileMenu();
    setupSettingsPanel();
    setupBookmarkButton();
    setupProgressTracking();
    setupKeyboardShortcuts();
    setupQuoteCopy();
    setupSearchPage();
  });
})();
