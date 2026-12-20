(function () {
  'use strict';

  var STORAGE_KEY = 'remarque_im_westen_reader_v1';
  var READING_PAGES = [
    'glava-01', 'glava-02', 'glava-03', 'glava-04', 'glava-05', 'glava-06',
    'glava-07', 'glava-08', 'glava-09', 'glava-10', 'glava-11', 'glava-12',
    'posleslovie'
  ];

  var DEFAULT_STATE = {
    theme: 'paper',
    fontSize: 19,
    readPages: [],
    bookmarks: {},
    lastVisited: null
  };

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_STATE, { readPages: [], bookmarks: {} });
      var parsed = JSON.parse(raw);
      return {
        theme: ['paper', 'sepia', 'dark'].indexOf(parsed.theme) !== -1 ? parsed.theme : 'paper',
        fontSize: typeof parsed.fontSize === 'number' ? clamp(parsed.fontSize, 15, 24) : 19,
        readPages: Array.isArray(parsed.readPages) ? parsed.readPages : [],
        bookmarks: parsed.bookmarks && typeof parsed.bookmarks === 'object' ? parsed.bookmarks : {},
        lastVisited: parsed.lastVisited || null
      };
    } catch (e) {
      return Object.assign({}, DEFAULT_STATE, { readPages: [], bookmarks: {} });
    }
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore private-mode storage errors
    }
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById('reader-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2200);
  }

  function getScrollRatio() {
    var doc = document.documentElement;
    var scrollTop = window.scrollY || doc.scrollTop || 0;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    return clamp(scrollTop / maxScroll, 0, 1);
  }

  function applyPreferences(state) {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.style.setProperty('--reader-font-size', state.fontSize + 'px');

    var themeBtns = document.querySelectorAll('[data-set-theme]');
    themeBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-set-theme') === state.theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    var fontDisplay = document.getElementById('font-size-indicator');
    if (fontDisplay) {
      fontDisplay.textContent = state.fontSize + 'px';
    }
  }

  function updateProgressUI(state, currentPageId) {
    var readSet = new Set(state.readPages);
    var total = READING_PAGES.length;
    var readCount = READING_PAGES.filter(function (id) { return readSet.has(id); }).length;
    var pct = Math.round((readCount / total) * 100);

    // Drawer progress
    var drawerText = document.getElementById('drawer-progress-text');
    var drawerFill = document.getElementById('drawer-progress-fill');
    if (drawerText) {
      drawerText.textContent = 'Прочитано ' + readCount + ' из ' + total + ' страниц (' + pct + '%)';
    }
    if (drawerFill) {
      drawerFill.style.width = pct + '%';
    }

    // Drawer item indicators
    document.querySelectorAll('.drawer-link[data-page-id]').forEach(function (link) {
      var pid = link.getAttribute('data-page-id');
      link.classList.toggle('is-current', pid === currentPageId);
      var meta = link.querySelector('.drawer-link-meta');
      if (!meta) return;
      var html = '';
      if (state.bookmarks[pid]) {
        html += '<span class="bookmark-dot" title="В закладках">★</span>';
      }
      if (readSet.has(pid)) {
        html += '<span class="status-dot" title="Прочитано"></span>';
      }
      meta.innerHTML = html;
    });

    // Index page TOC flags & status banner
    document.querySelectorAll('.toc-card[data-page-id]').forEach(function (card) {
      var pid = card.getAttribute('data-page-id');
      var flags = card.querySelector('.toc-flags');
      if (!flags) return;
      var parts = [];
      if (state.bookmarks[pid]) {
        parts.push('<span class="flag-bookmark">★ закладка</span>');
      }
      if (readSet.has(pid)) {
        parts.push('<span class="flag-read">✓ прочитано</span>');
      }
      flags.innerHTML = parts.join(' ');
    });

    var statusBanner = document.getElementById('reading-status');
    var continueBtn = document.getElementById('continue-reading-btn');
    var statusText = document.getElementById('reading-status-text');
    var statusFill = document.getElementById('reading-status-fill');

    var bookmarkKeys = Object.keys(state.bookmarks);
    var resumeTarget = null;
    if (bookmarkKeys.length > 0) {
      bookmarkKeys.sort(function (a, b) {
        return (state.bookmarks[b].updatedAt || 0) - (state.bookmarks[a].updatedAt || 0);
      });
      resumeTarget = state.bookmarks[bookmarkKeys[0]];
    } else if (state.lastVisited) {
      resumeTarget = state.lastVisited;
    }

    if (continueBtn) {
      if (resumeTarget && resumeTarget.href) {
        continueBtn.hidden = false;
        continueBtn.setAttribute('href', resumeTarget.href + '?resume=1');
        continueBtn.textContent = 'Продолжить: ' + (resumeTarget.shortTitle || resumeTarget.title || 'к главе');
      } else {
        continueBtn.hidden = true;
      }
    }

    if (statusBanner) {
      if (readCount > 0 || resumeTarget) {
        statusBanner.hidden = false;
        if (statusText) {
          var summary = 'Прочитано ' + readCount + ' из ' + total + ' страниц';
          if (bookmarkKeys.length > 0) {
            summary += ' · Закладок: ' + bookmarkKeys.length;
          }
          statusText.textContent = summary;
        }
        if (statusFill) {
          statusFill.style.width = pct + '%';
        }
      } else {
        statusBanner.hidden = true;
      }
    }

    // Current chapter bookmark & read buttons
    var isBookmarked = Boolean(state.bookmarks[currentPageId]);
    document.querySelectorAll('[data-toggle-bookmark]').forEach(function (btn) {
      btn.classList.toggle('is-active', isBookmarked);
      btn.setAttribute('aria-pressed', isBookmarked ? 'true' : 'false');
      var label = btn.querySelector('.btn-label');
      if (label) {
        label.textContent = isBookmarked ? 'В закладках' : 'Закладка';
      }
    });

    var isRead = readSet.has(currentPageId);
    document.querySelectorAll('[data-toggle-read]').forEach(function (btn) {
      btn.classList.toggle('is-active', isRead);
      btn.setAttribute('aria-pressed', isRead ? 'true' : 'false');
      btn.textContent = isRead ? '✓ Глава прочитана' : 'Отметить как прочитанную';
    });
  }

  function initReader() {
    var body = document.body;
    var currentPageId = body.getAttribute('data-page') || 'index';
    var pageTitle = body.getAttribute('data-page-title') || document.title;
    var pageHref = body.getAttribute('data-page-href') || (currentPageId === 'index' ? 'index.html' : currentPageId + '.html');
    var isReadingPage = READING_PAGES.indexOf(currentPageId) !== -1;

    var state = loadState();
    applyPreferences(state);

    // Record last visited reading page
    if (isReadingPage) {
      var prevRatio = state.lastVisited && state.lastVisited.pageId === currentPageId
        ? state.lastVisited.scrollRatio || 0
        : 0;
      state.lastVisited = {
        pageId: currentPageId,
        href: pageHref,
        shortTitle: pageTitle,
        scrollRatio: prevRatio,
        updatedAt: Date.now()
      };
      saveState(state);
    }

    updateProgressUI(state, currentPageId);

    // Restore scroll position when arriving via ?resume=1
    if (isReadingPage && window.location.search.indexOf('resume=1') !== -1) {
      var saved = state.bookmarks[currentPageId] || (state.lastVisited && state.lastVisited.pageId === currentPageId ? state.lastVisited : null);
      if (saved && saved.scrollRatio > 0.04) {
        window.setTimeout(function () {
          var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          window.scrollTo({ top: Math.round(maxScroll * saved.scrollRatio), behavior: 'smooth' });
        }, 120);
      }
    }

    // Theme switching
    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextTheme = btn.getAttribute('data-set-theme');
        if (!nextTheme) return;
        state.theme = nextTheme;
        applyPreferences(state);
        saveState(state);
      });
    });

    // Font size controls
    document.querySelectorAll('[data-font-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var step = parseInt(btn.getAttribute('data-font-step'), 10) || 0;
        var nextSize = clamp(state.fontSize + step, 15, 24);
        if (nextSize === state.fontSize) return;
        state.fontSize = nextSize;
        applyPreferences(state);
        saveState(state);
        showToast('Размер шрифта: ' + state.fontSize + 'px');
      });
    });

    // Bookmark toggle
    function toggleBookmark() {
      if (!isReadingPage) {
        showToast('Закладки доступны на страницах глав');
        return;
      }
      if (state.bookmarks[currentPageId]) {
        delete state.bookmarks[currentPageId];
        showToast('Закладка удалена');
      } else {
        state.bookmarks[currentPageId] = {
          pageId: currentPageId,
          href: pageHref,
          shortTitle: pageTitle,
          scrollRatio: getScrollRatio(),
          updatedAt: Date.now()
        };
        showToast('Закладка сохранена');
      }
      saveState(state);
      updateProgressUI(state, currentPageId);
    }

    document.querySelectorAll('[data-toggle-bookmark]').forEach(function (btn) {
      btn.addEventListener('click', toggleBookmark);
    });

    // Manual read toggle
    document.querySelectorAll('[data-toggle-read]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isReadingPage) return;
        var idx = state.readPages.indexOf(currentPageId);
        if (idx === -1) {
          state.readPages.push(currentPageId);
          showToast('Глава отмечена как прочитанная');
        } else {
          state.readPages.splice(idx, 1);
          showToast('Отметка о прочтении снята');
        }
        saveState(state);
        updateProgressUI(state, currentPageId);
      });
    });

    // Slide-over TOC Drawer
    var drawer = document.getElementById('toc-drawer');
    var backdrop = document.getElementById('drawer-backdrop');
    var openDrawerBtns = document.querySelectorAll('[data-open-drawer]');
    var closeDrawerBtns = document.querySelectorAll('[data-close-drawer]');

    function openDrawer() {
      if (!drawer || !backdrop) return;
      drawer.classList.add('is-open');
      backdrop.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    function closeDrawer() {
      if (!drawer || !backdrop) return;
      drawer.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    openDrawerBtns.forEach(function (btn) { btn.addEventListener('click', openDrawer); });
    closeDrawerBtns.forEach(function (btn) { btn.addEventListener('click', closeDrawer); });
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    // Scroll progress, auto-read marking, back-to-top
    var progressBar = document.getElementById('reading-progress');
    var backToTop = document.getElementById('back-to-top');
    var scrollSaveTimer = null;

    function onScroll() {
      var ratio = getScrollRatio();
      if (progressBar) {
        progressBar.style.width = Math.round(ratio * 100) + '%';
      }
      if (backToTop) {
        backToTop.classList.toggle('is-visible', window.scrollY > 420);
      }

      if (isReadingPage) {
        // Auto-mark as read when reaching bottom of chapter
        if (ratio >= 0.84 && state.readPages.indexOf(currentPageId) === -1) {
          state.readPages.push(currentPageId);
          saveState(state);
          updateProgressUI(state, currentPageId);
        }

        // Throttled save of scroll ratio for seamless resume
        if (scrollSaveTimer) window.clearTimeout(scrollSaveTimer);
        scrollSaveTimer = window.setTimeout(function () {
          if (state.lastVisited && state.lastVisited.pageId === currentPageId) {
            state.lastVisited.scrollRatio = ratio;
            state.lastVisited.updatedAt = Date.now();
          }
          if (state.bookmarks[currentPageId]) {
            state.bookmarks[currentPageId].scrollRatio = ratio;
          }
          saveState(state);
        }, 400);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (backToTop) {
      backToTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Glossary search & category filtering (personazhi.html)
    var searchInput = document.getElementById('glossary-search');
    var filterChips = document.querySelectorAll('[data-filter-group]');
    if (searchInput || filterChips.length > 0) {
      var activeGroup = 'all';

      function filterGlossary() {
        var query = searchInput ? searchInput.value.trim().toLowerCase() : '';
        var groups = document.querySelectorAll('.glossary-group');
        var totalVisible = 0;

        groups.forEach(function (group) {
          var groupKey = group.getAttribute('data-group');
          var groupAllowed = activeGroup === 'all' || activeGroup === groupKey;
          var cards = group.querySelectorAll('.glossary-card');
          var groupVisible = 0;

          cards.forEach(function (card) {
            var text = card.textContent.toLowerCase();
            var match = groupAllowed && (!query || text.indexOf(query) !== -1);
            card.style.display = match ? '' : 'none';
            if (match) {
              groupVisible += 1;
              totalVisible += 1;
            }
          });

          group.style.display = groupVisible > 0 ? '' : 'none';
        });

        var emptyBox = document.getElementById('glossary-empty');
        if (emptyBox) {
          emptyBox.hidden = totalVisible > 0;
        }
      }

      if (searchInput) {
        searchInput.addEventListener('input', filterGlossary);
      }

      filterChips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          activeGroup = chip.getAttribute('data-filter-group') || 'all';
          filterChips.forEach(function (c) {
            var isAct = c === chip;
            c.classList.toggle('is-active', isAct);
            c.setAttribute('aria-pressed', isAct ? 'true' : 'false');
          });
          filterGlossary();
        });
      });
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey) return;

      if (e.key === 'Escape') {
        closeDrawer();
        return;
      }

      if (e.key === 'ArrowLeft' && !e.shiftKey) {
        var prevLink = document.getElementById('nav-prev-chapter');
        if (prevLink) prevLink.click();
      } else if (e.key === 'ArrowRight' && !e.shiftKey) {
        var nextLink = document.getElementById('nav-next-chapter');
        if (nextLink) nextLink.click();
      } else if ((e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И') && isReadingPage) {
        toggleBookmark();
      } else if (e.key === 't' || e.key === 'T' || e.key === 'е' || e.key === 'Е') {
        var order = ['paper', 'sepia', 'dark'];
        var nextIdx = (order.indexOf(state.theme) + 1) % order.length;
        state.theme = order[nextIdx];
        applyPreferences(state);
        saveState(state);
        var names = { paper: 'Светлая тема', sepia: 'Тема «Сепия»', dark: 'Ночная тема' };
        showToast(names[state.theme]);
      }
    });
  }

  // Export initializer so single-file sandbox fallback can re-bind cleanly if needed
  window.__RemarqueReaderInit = initReader;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initReader);
  } else {
    initReader();
  }
})();
