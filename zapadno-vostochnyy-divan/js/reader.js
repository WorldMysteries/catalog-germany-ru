/* Чистый сценарий читалки: темы, шрифт, ширина, параллельный оригинал, закладки, поиск */
(function () {
  'use strict';

  var PREFS_KEY = 'divan_reader_prefs_v1';
  var BOOKMARKS_KEY = 'divan_bookmarks_v1';
  var LAST_READ_KEY = 'divan_last_read_v1';

  var DEFAULT_PREFS = {
    theme: 'paper',
    size: 18.5,
    line: 1.82,
    measure: 700,
    showOriginals: false
  };

  function safeParse(str, fallback) {
    try {
      var val = JSON.parse(str);
      return val && typeof val === 'object' ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function loadPrefs() {
    return Object.assign({}, DEFAULT_PREFS, safeParse(localStorage.getItem(PREFS_KEY), {}));
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {}
  }

  function loadBookmarks() {
    try {
      var list = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveBookmarks(list) {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  var prefs = loadPrefs();

  function applyPrefs() {
    var root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.style.setProperty('--read-size', prefs.size + 'px');
    root.style.setProperty('--read-line', String(prefs.line));
    root.style.setProperty('--read-measure', prefs.measure + 'px');
    if (document.body) {
      document.body.classList.toggle('show-originals', Boolean(prefs.showOriginals));
    }
    syncPrefControls();
  }

  function syncPrefControls() {
    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-set-theme') === prefs.theme));
    });
    document.querySelectorAll('[data-set-line]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(Number(btn.getAttribute('data-set-line')) === prefs.line));
    });
    document.querySelectorAll('[data-set-measure]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(Number(btn.getAttribute('data-set-measure')) === prefs.measure));
    });
    var sizeOut = document.getElementById('sizeReadout');
    if (sizeOut) {
      sizeOut.textContent = Math.round(prefs.size) + ' px';
    }
    document.querySelectorAll('[data-toggle-originals]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(Boolean(prefs.showOriginals)));
      if (btn.hasAttribute('data-label-on')) {
        btn.textContent = prefs.showOriginals
          ? btn.getAttribute('data-label-on')
          : btn.getAttribute('data-label-off');
      }
    });
  }

  /* Всплывающее уведомление */
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('readerToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'readerToast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
    }, 2400);
  }

  /* Применяем тему как можно раньше, чтобы не было мигания */
  applyPrefs();

  document.addEventListener('DOMContentLoaded', function () {
    applyPrefs();

    /* ---- Прогресс чтения ---- */
    var progressFill = document.getElementById('readingProgressFill');
    function updateProgress() {
      if (!progressFill) return;
      var scrollTop = window.scrollY || document.documentElement.scrollTop;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressFill.style.width = pct.toFixed(1) + '%';
    }
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    /* ---- Мобильное меню ---- */
    var mobileBtn = document.getElementById('mobileMenuBtn');
    var mobilePanel = document.getElementById('mobileNavPanel');
    if (mobileBtn && mobilePanel) {
      mobileBtn.addEventListener('click', function () {
        var open = mobilePanel.classList.toggle('is-open');
        mobileBtn.setAttribute('aria-expanded', String(open));
      });
    }

    /* ---- Панель настроек чтения ---- */
    var drawer = document.getElementById('settingsDrawer');
    var backdrop = document.getElementById('drawerBackdrop');
    var openSettingsBtns = document.querySelectorAll('[data-open-settings]');
    var closeSettingsBtn = document.getElementById('closeSettingsBtn');

    function setDrawer(open) {
      if (!drawer || !backdrop) return;
      drawer.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      if (open) {
        if (mobilePanel) mobilePanel.classList.remove('is-open');
        if (closeSettingsBtn) closeSettingsBtn.focus();
      }
    }

    openSettingsBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setDrawer(true);
      });
    });
    if (closeSettingsBtn) {
      closeSettingsBtn.addEventListener('click', function () {
        setDrawer(false);
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', function () {
        setDrawer(false);
      });
    }

    /* Переключатели темы, шрифта, интервала, ширины */
    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        prefs.theme = btn.getAttribute('data-set-theme');
        savePrefs(prefs);
        applyPrefs();
      });
    });
    document.querySelectorAll('[data-set-line]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        prefs.line = Number(btn.getAttribute('data-set-line'));
        savePrefs(prefs);
        applyPrefs();
      });
    });
    document.querySelectorAll('[data-set-measure]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        prefs.measure = Number(btn.getAttribute('data-set-measure'));
        savePrefs(prefs);
        applyPrefs();
      });
    });

    var incBtn = document.getElementById('sizeIncrease');
    var decBtn = document.getElementById('sizeDecrease');
    if (incBtn) {
      incBtn.addEventListener('click', function () {
        prefs.size = Math.min(25, Math.round((prefs.size + 1) * 2) / 2);
        savePrefs(prefs);
        applyPrefs();
      });
    }
    if (decBtn) {
      decBtn.addEventListener('click', function () {
        prefs.size = Math.max(15, Math.round((prefs.size - 1) * 2) / 2);
        savePrefs(prefs);
        applyPrefs();
      });
    }

    var resetBtn = document.getElementById('resetReaderPrefs');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        prefs = Object.assign({}, DEFAULT_PREFS);
        savePrefs(prefs);
        applyPrefs();
        showToast('Настройки чтения возвращены к исходным');
      });
    }

    /* Глобальное переключение оригиналов */
    document.querySelectorAll('[data-toggle-originals]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        prefs.showOriginals = !prefs.showOriginals;
        savePrefs(prefs);
        applyPrefs();
      });
    });

    /* Индивидуальное переключение оригинала у отдельного стихотворения */
    document.querySelectorAll('[data-poem-orig-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var block = btn.closest('.poem-block');
        if (!block) return;
        var active = block.classList.toggle('is-bilingual');
        btn.setAttribute('aria-pressed', String(active));
      });
    });

    /* Копирование стихотворения или цитаты */
    document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sel = btn.getAttribute('data-copy-target');
        var el = document.querySelector(sel);
        if (!el) return;
        var text = (el.innerText || el.textContent || '').trim();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast('Строки скопированы');
          }).catch(function () {
            fallbackCopy(text);
          });
        } else {
          fallbackCopy(text);
        }
      });
    });

    function fallbackCopy(text) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Строки скопированы');
      } catch (e) {
        showToast('Не удалось скопировать');
      }
      document.body.removeChild(ta);
    }

    /* ---- Закладки ---- */
    function updateBookmarkButtons() {
      var list = loadBookmarks();
      document.querySelectorAll('[data-bookmark-id]').forEach(function (btn) {
        var id = btn.getAttribute('data-bookmark-id');
        var saved = list.some(function (b) { return b.id === id; });
        btn.setAttribute('aria-pressed', String(saved));
        var label = btn.querySelector('.bm-label');
        if (label) {
          label.textContent = saved ? 'В закладках' : 'В закладки';
        }
      });
      var navCount = document.getElementById('bookmarkCountNav');
      if (navCount) {
        navCount.textContent = list.length > 0 ? ' (' + list.length + ')' : '';
      }
    }

    document.querySelectorAll('[data-bookmark-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-bookmark-id');
        var title = btn.getAttribute('data-bookmark-title') || '';
        var book = btn.getAttribute('data-bookmark-book') || '';
        var url = btn.getAttribute('data-bookmark-url') || window.location.pathname;
        var excerpt = btn.getAttribute('data-bookmark-excerpt') || '';

        var list = loadBookmarks();
        var idx = list.findIndex(function (b) { return b.id === id; });
        if (idx >= 0) {
          list.splice(idx, 1);
          showToast('Удалено из закладок');
        } else {
          list.unshift({
            id: id,
            title: title,
            book: book,
            url: url,
            excerpt: excerpt,
            savedAt: new Date().toLocaleDateString('ru-RU')
          });
          showToast('Сохранено в закладки');
        }
        saveBookmarks(list);
        updateBookmarkButtons();
      });
    });

    updateBookmarkButtons();

    /* ---- Запоминание последней открытой книги ---- */
    var bookMeta = document.body.getAttribute('data-book-title');
    if (bookMeta) {
      try {
        localStorage.setItem(LAST_READ_KEY, JSON.stringify({
          title: bookMeta,
          num: document.body.getAttribute('data-book-num') || '',
          url: window.location.pathname
        }));
      } catch (e) {}
    }

    var continueBanner = document.getElementById('continueBanner');
    if (continueBanner) {
      var last = safeParse(localStorage.getItem(LAST_READ_KEY), null);
      if (last && last.title && last.url) {
        var link = document.getElementById('continueLink');
        if (link) {
          link.href = last.url;
          link.textContent = (last.num ? last.num + '. ' : '') + last.title;
          continueBanner.classList.add('is-visible');
        }
      }
    }

    /* ---- Горячие клавиши ---- */
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (e.key === 'Escape') {
        setDrawer(false);
        if (mobilePanel) mobilePanel.classList.remove('is-open');
        return;
      }
      if (tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft') {
        var prev = document.querySelector('.pager-link.is-prev');
        if (prev && prev.href) window.location.href = prev.href;
      } else if (e.key === 'ArrowRight') {
        var next = document.querySelector('.pager-link.is-next');
        if (next && next.href) window.location.href = next.href;
      }
    });

    /* ---- Страница закладок ---- */
    var bookmarksRoot = document.getElementById('bookmarksContainer');
    if (bookmarksRoot) {
      renderBookmarksPage(bookmarksRoot);
    }

    function renderBookmarksPage(container) {
      var list = loadBookmarks();
      var clearBtn = document.getElementById('clearAllBookmarks');
      if (clearBtn) {
        clearBtn.style.display = list.length > 0 ? 'inline-flex' : 'none';
        clearBtn.onclick = function () {
          saveBookmarks([]);
          updateBookmarkButtons();
          renderBookmarksPage(container);
          showToast('Все закладки удалены');
        };
      }
      if (list.length === 0) {
        container.innerHTML =
          '<div class="empty-state">' +
          '<h3>Закладок пока нет</h3>' +
          '<p>Отмечайте понравившиеся стихотворения кнопкой «В закладки» на странице любой книги — они соберутся здесь.</p>' +
          '<a class="btn-primary" href="01-moganni-name.html">Открыть первую книгу</a>' +
          '</div>';
        return;
      }
      var html = '<div class="result-list">';
      list.forEach(function (item) {
        html +=
          '<article class="result-item">' +
          '<div class="result-kicker">' + escapeHtml(item.book) + ' · сохранено ' + escapeHtml(item.savedAt || '') + '</div>' +
          '<h3 class="result-title"><a href="' + escapeHtml(item.url) + '">' + escapeHtml(item.title) + '</a></h3>' +
          (item.excerpt ? '<p class="result-snippet">' + escapeHtml(item.excerpt) + '</p>' : '') +
          '<div class="result-actions">' +
          '<a href="' + escapeHtml(item.url) + '">Перейти к тексту</a>' +
          '<button type="button" class="btn-danger-link" data-remove-bm="' + escapeHtml(item.id) + '">Убрать закладку</button>' +
          '</div>' +
          '</article>';
      });
      html += '</div>';
      container.innerHTML = html;

      container.querySelectorAll('[data-remove-bm]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-remove-bm');
          var updated = loadBookmarks().filter(function (b) { return b.id !== id; });
          saveBookmarks(updated);
          updateBookmarkButtons();
          renderBookmarksPage(container);
          showToast('Удалено из закладок');
        });
      });
    }

    /* ---- Страница поиска ---- */
    var searchInput = document.getElementById('editionSearchInput');
    var searchResults = document.getElementById('editionSearchResults');
    var searchCount = document.getElementById('searchResultCount');
    var scopeButtons = document.querySelectorAll('[data-search-scope]');
    var activeScope = 'all';

    if (searchInput && searchResults && window.DIVAN_CATALOG) {
      scopeButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeScope = btn.getAttribute('data-search-scope');
          scopeButtons.forEach(function (b) {
            b.setAttribute('aria-pressed', String(b === btn));
          });
          runSearch();
        });
      });

      var params = new URLSearchParams(window.location.search);
      var qParam = params.get('q');
      if (qParam) {
        searchInput.value = qParam;
      }

      searchInput.addEventListener('input', runSearch);
      runSearch();
    }

    function runSearch() {
      var q = (searchInput.value || '').trim().toLowerCase();
      var matches = [];

      if (activeScope === 'all' || activeScope === 'poems') {
        window.DIVAN_CATALOG.forEach(function (book) {
          book.poems.forEach(function (poem) {
            var hay = [book.title, book.persian, book.german, poem.title, poem.orig, poem.first, poem.tags].join(' ').toLowerCase();
            if (!q || hay.indexOf(q) !== -1) {
              matches.push({
                kind: 'Стихотворение',
                kicker: book.num + '. ' + book.title + ' · ' + book.persian,
                title: poem.title + ' (' + poem.orig + ')',
                snippet: poem.first + '…',
                url: book.url + '#' + poem.id
              });
            }
          });
        });
      }

      if (activeScope === 'all' || activeScope === 'glossary') {
        (window.DIVAN_GLOSSARY || []).forEach(function (entry) {
          var hay = (entry.term + ' ' + entry.def).toLowerCase();
          if (!q || hay.indexOf(q) !== -1) {
            matches.push({
              kind: 'Словарь',
              kicker: 'Словарь восточных понятий',
              title: entry.term,
              snippet: entry.def,
              url: '/primechaniya.html#slovar'
            });
          }
        });
      }

      if (searchCount) {
        searchCount.textContent = q
          ? 'Найдено записей: ' + matches.length
          : 'Всего в указателе: ' + matches.length;
      }

      if (matches.length === 0) {
        searchResults.innerHTML =
          '<div class="empty-state">' +
          '<h3>По вашему запросу ничего не найдено</h3>' +
          '<p>Попробуйте другое слово, имя или понятие — например: «Хафиз», «гинкго», «ветер», «рай», «вино» или «роза».</p>' +
          '</div>';
        return;
      }

      var html = '<div class="result-list">';
      matches.forEach(function (m) {
        html +=
          '<article class="result-item">' +
          '<div class="result-kicker">' + escapeHtml(m.kicker) + '</div>' +
          '<h3 class="result-title"><a href="' + escapeHtml(m.url) + '">' + highlight(m.title, q) + '</a></h3>' +
          '<p class="result-snippet">' + highlight(m.snippet, q) + '</p>' +
          '<div class="result-actions"><a href="' + escapeHtml(m.url) + '">Открыть</a></div>' +
          '</article>';
      });
      html += '</div>';
      searchResults.innerHTML = html;
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function highlight(text, q) {
      var safe = escapeHtml(text);
      if (!q || q.length < 2) return safe;
      var esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try {
        return safe.replace(new RegExp('(' + esc + ')', 'gi'), '<mark class="highlight-mark">$1</mark>');
      } catch (e) {
        return safe;
      }
    }
  });
})();
