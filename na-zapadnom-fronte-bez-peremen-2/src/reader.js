import { FALLBACK_PAGES } from './pages-fallback.js';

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

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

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
      // Ignore storage quota / private mode restrictions
    }
  }

  var state = loadState();
  var toastTimer = null;
  var scrollSaveTimer = null;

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

  function getPageContext() {
    var body = document.body;
    var pageId = body.getAttribute('data-page') || 'index';
    var pageTitle = body.getAttribute('data-page-title') || document.title;
    var pageHref = body.getAttribute('data-page-href') || (pageId === 'index' ? 'index.html' : pageId + '.html');
    return {
      pageId: pageId,
      pageTitle: pageTitle,
      pageHref: pageHref,
      isReadingPage: READING_PAGES.indexOf(pageId) !== -1
    };
  }

  function applyPreferences() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.style.setProperty('--reader-font-size', state.fontSize + 'px');

    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      var active = btn.getAttribute('data-set-theme') === state.theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function updateProgressUI() {
    var ctx = getPageContext();
    var readSet = new Set(state.readPages);
    var total = READING_PAGES.length;
    var readCount = READING_PAGES.filter(function (id) { return readSet.has(id); }).length;
    var pct = Math.round((readCount / total) * 100);

    var drawerText = document.getElementById('drawer-progress-text');
    var drawerFill = document.getElementById('drawer-progress-fill');
    if (drawerText) {
      drawerText.textContent = 'Прочитано ' + readCount + ' из ' + total + ' страниц (' + pct + '%)';
    }
    if (drawerFill) {
      drawerFill.style.width = pct + '%';
    }

    document.querySelectorAll('.drawer-link').forEach(function (link) {
      var href = link.getAttribute('href');
      var pid = link.getAttribute('data-page-id');
      var isCurrent = pid ? pid === ctx.pageId : href === ctx.pageHref;
      link.classList.toggle('is-current', isCurrent);
      var meta = link.querySelector('.drawer-link-meta');
      if (!meta || !pid) return;
      var html = '';
      if (state.bookmarks[pid]) {
        html += '<span class="bookmark-dot" title="В закладках">★</span>';
      }
      if (readSet.has(pid)) {
        html += '<span class="status-dot" title="Прочитано"></span>';
      }
      meta.innerHTML = html;
    });

    document.querySelectorAll('.header-nav a').forEach(function (a) {
      a.classList.toggle('is-current', a.getAttribute('href') === ctx.pageHref);
    });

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

    var isBookmarked = Boolean(state.bookmarks[ctx.pageId]);
    document.querySelectorAll('[data-toggle-bookmark]').forEach(function (btn) {
      btn.classList.toggle('is-active', isBookmarked);
      btn.setAttribute('aria-pressed', isBookmarked ? 'true' : 'false');
      var label = btn.querySelector('.btn-label');
      if (label) {
        label.textContent = isBookmarked ? 'В закладках' : 'Закладка';
      }
    });

    var isRead = readSet.has(ctx.pageId);
    document.querySelectorAll('[data-toggle-read]').forEach(function (btn) {
      btn.classList.toggle('is-active', isRead);
      btn.setAttribute('aria-pressed', isRead ? 'true' : 'false');
      btn.textContent = isRead ? '✓ Глава прочитана' : 'Отметить как прочитанную';
    });
  }

  function toggleBookmark() {
    var ctx = getPageContext();
    if (!ctx.isReadingPage) {
      showToast('Закладки доступны на страницах глав');
      return;
    }
    if (state.bookmarks[ctx.pageId]) {
      delete state.bookmarks[ctx.pageId];
      showToast('Закладка удалена');
    } else {
      state.bookmarks[ctx.pageId] = {
        pageId: ctx.pageId,
        href: ctx.pageHref,
        shortTitle: ctx.pageTitle,
        scrollRatio: getScrollRatio(),
        updatedAt: Date.now()
      };
      showToast('Закладка сохранена');
    }
    saveState(state);
    updateProgressUI();
  }

  function toggleRead() {
    var ctx = getPageContext();
    if (!ctx.isReadingPage) return;
    var idx = state.readPages.indexOf(ctx.pageId);
    if (idx === -1) {
      state.readPages.push(ctx.pageId);
      showToast('Глава отмечена как прочитанная');
    } else {
      state.readPages.splice(idx, 1);
      showToast('Отметка о прочтении снята');
    }
    saveState(state);
    updateProgressUI();
  }

  function openDrawer() {
    var drawer = document.getElementById('toc-drawer');
    var backdrop = document.getElementById('drawer-backdrop');
    if (!drawer || !backdrop) return;
    drawer.classList.add('is-open');
    backdrop.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    var drawer = document.getElementById('toc-drawer');
    var backdrop = document.getElementById('drawer-backdrop');
    if (!drawer || !backdrop) return;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function bindGlossaryControls() {
    var searchInput = document.getElementById('glossary-search');
    var filterChips = document.querySelectorAll('[data-filter-group]');
    if (!searchInput && filterChips.length === 0) return;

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

  function onScroll() {
    var ctx = getPageContext();
    var ratio = getScrollRatio();
    var progressBar = document.getElementById('reading-progress');
    var backToTop = document.getElementById('back-to-top');

    if (progressBar) {
      progressBar.style.width = Math.round(ratio * 100) + '%';
    }
    if (backToTop) {
      backToTop.classList.toggle('is-visible', window.scrollY > 420);
    }

    if (ctx.isReadingPage) {
      if (ratio >= 0.84 && state.readPages.indexOf(ctx.pageId) === -1) {
        state.readPages.push(ctx.pageId);
        saveState(state);
        updateProgressUI();
      }

      if (scrollSaveTimer) window.clearTimeout(scrollSaveTimer);
      scrollSaveTimer = window.setTimeout(function () {
        if (state.lastVisited && state.lastVisited.pageId === ctx.pageId) {
          state.lastVisited.scrollRatio = ratio;
          state.lastVisited.updatedAt = Date.now();
        }
        if (state.bookmarks[ctx.pageId]) {
          state.bookmarks[ctx.pageId].scrollRatio = ratio;
        }
        saveState(state);
      }, 400);
    }
  }

  function ensureHeaderBookmarkButton(show) {
    var controls = document.querySelector('.header-controls');
    if (!controls) return;
    var existing = controls.querySelector('[data-toggle-bookmark]');
    if (show && !existing) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-btn';
      btn.setAttribute('data-toggle-bookmark', '');
      btn.setAttribute('aria-pressed', 'false');
      btn.title = 'Сохранить или убрать закладку (клавиша B)';
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 4h12v17l-6-4-6 4V4z"/></svg><span class="btn-label">Закладка</span>';
      controls.appendChild(btn);
    } else if (!show && existing) {
      existing.remove();
    }
  }

  function renderFallbackPage(targetHref, hash, shouldResume) {
    var page = FALLBACK_PAGES[targetHref];
    if (!page) return false;
    var main = document.getElementById('main-content');
    if (!main) return false;

    closeDrawer();
    document.body.setAttribute('data-page', page.pageId);
    document.body.setAttribute('data-page-title', page.pageTitle);
    document.body.setAttribute('data-page-href', targetHref);
    document.title = page.docTitle;
    main.innerHTML = page.mainHtml;
    ensureHeaderBookmarkButton(page.showBookmarkBtn);

    var ctx = getPageContext();
    if (ctx.isReadingPage) {
      var prevRatio = state.lastVisited && state.lastVisited.pageId === ctx.pageId
        ? state.lastVisited.scrollRatio || 0
        : 0;
      state.lastVisited = {
        pageId: ctx.pageId,
        href: targetHref,
        shortTitle: ctx.pageTitle,
        scrollRatio: prevRatio,
        updatedAt: Date.now()
      };
      saveState(state);
    }

    bindGlossaryControls();
    updateProgressUI();

    if (hash) {
      var targetEl = document.getElementById(hash.replace(/^#/, ''));
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0 });
      }
    } else if (shouldResume && ctx.isReadingPage) {
      var saved = state.bookmarks[ctx.pageId] || (state.lastVisited && state.lastVisited.pageId === ctx.pageId ? state.lastVisited : null);
      if (saved && saved.scrollRatio > 0.04) {
        window.setTimeout(function () {
          var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          window.scrollTo({ top: Math.round(maxScroll * saved.scrollRatio), behavior: 'smooth' });
        }, 80);
      } else {
        window.scrollTo({ top: 0 });
      }
    } else {
      window.scrollTo({ top: 0 });
    }

    onScroll();
    return true;
  }

  function setupSingleFileFallback() {
    var proto = window.location.protocol;
    var singleFileMode = proto === 'about:' || proto === 'blob:' || proto === 'data:';

    if (!singleFileMode && (proto === 'http:' || proto === 'https:')) {
      // Quietly check whether sibling .html files are served statically
      window.fetch('glava-01.html', { cache: 'no-store' })
        .then(function (res) {
          if (!res.ok) return '';
          return res.text();
        })
        .then(function (text) {
          if (!text || text.indexOf('data-page="glava-01"') === -1) {
            singleFileMode = true;
          }
        })
        .catch(function () {
          singleFileMode = true;
        });
    }

    document.addEventListener('click', function (e) {
      if (!singleFileMode) return;
      var anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!anchor) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || anchor.target === '_blank') return;

      var rawHref = anchor.getAttribute('href') || '';
      if (!rawHref || rawHref.charAt(0) === '#' || rawHref.indexOf('://') !== -1) return;

      var parts = rawHref.split('#');
      var pathAndQuery = parts[0].split('?');
      var fileName = pathAndQuery[0];
      var query = pathAndQuery[1] || '';
      var hash = parts[1] ? '#' + parts[1] : '';

      if (FALLBACK_PAGES[fileName]) {
        e.preventDefault();
        renderFallbackPage(fileName, hash, query.indexOf('resume=1') !== -1);
      }
    });
  }

  function init() {
    applyPreferences();
    bindGlossaryControls();
    updateProgressUI();

    var ctx = getPageContext();
    if (ctx.isReadingPage) {
      state.lastVisited = {
        pageId: ctx.pageId,
        href: ctx.pageHref,
        shortTitle: ctx.pageTitle,
        scrollRatio: 0,
        updatedAt: Date.now()
      };
      saveState(state);
      updateProgressUI();
    }

    // Delegated UI clicks (work across static & fallback swaps without duplicating)
    document.addEventListener('click', function (e) {
      var target = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!target) return;

      if (target.hasAttribute('data-set-theme')) {
        var nextTheme = target.getAttribute('data-set-theme');
        if (nextTheme) {
          state.theme = nextTheme;
          applyPreferences();
          saveState(state);
        }
        return;
      }

      if (target.hasAttribute('data-font-step')) {
        var step = parseInt(target.getAttribute('data-font-step'), 10) || 0;
        var nextSize = clamp(state.fontSize + step, 15, 24);
        if (nextSize !== state.fontSize) {
          state.fontSize = nextSize;
          applyPreferences();
          saveState(state);
          showToast('Размер шрифта: ' + state.fontSize + 'px');
        }
        return;
      }

      if (target.hasAttribute('data-toggle-bookmark')) {
        toggleBookmark();
        return;
      }

      if (target.hasAttribute('data-toggle-read')) {
        toggleRead();
        return;
      }

      if (target.hasAttribute('data-open-drawer')) {
        openDrawer();
        return;
      }

      if (target.hasAttribute('data-close-drawer')) {
        closeDrawer();
        return;
      }

      if (target.id === 'back-to-top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    var backdrop = document.getElementById('drawer-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', closeDrawer);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    document.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey) return;

      if (e.key === 'Escape') {
        closeDrawer();
        return;
      }

      var cur = getPageContext();
      if (e.key === 'ArrowLeft' && !e.shiftKey) {
        var prevLink = document.getElementById('nav-prev-chapter');
        if (prevLink) prevLink.click();
      } else if (e.key === 'ArrowRight' && !e.shiftKey) {
        var nextLink = document.getElementById('nav-next-chapter');
        if (nextLink) nextLink.click();
      } else if ((e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И') && cur.isReadingPage) {
        toggleBookmark();
      } else if (e.key === 't' || e.key === 'T' || e.key === 'е' || e.key === 'Е') {
        var order = ['paper', 'sepia', 'dark'];
        var nextIdx = (order.indexOf(state.theme) + 1) % order.length;
        state.theme = order[nextIdx];
        applyPreferences();
        saveState(state);
        var names = { paper: 'Светлая тема', sepia: 'Тема «Сепия»', dark: 'Ночная тема' };
        showToast(names[state.theme]);
      }
    });

    setupSingleFileFallback();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
