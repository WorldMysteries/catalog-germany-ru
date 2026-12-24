/* Мак и память — единый модуль чтения, поиска, закладок и фильтрации */
(function () {
  'use strict';

  var STORAGE_PREFS = 'celan_reader_prefs_v1';
  var STORAGE_MARKS = 'celan_reader_bookmarks_v1';

  var DEFAULT_PREFS = {
    theme: 'paper',
    size: 18,
    measure: 'normal',
    leading: 'normal'
  };

  var MEASURE_MAP = {
    narrow: '58ch',
    normal: '66ch',
    wide: '78ch'
  };

  var LEADING_MAP = {
    normal: '1.78',
    relaxed: '1.96'
  };

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function getPrefs() {
    var saved = readJSON(STORAGE_PREFS, {});
    return Object.assign({}, DEFAULT_PREFS, saved);
  }

  function applyPrefs(prefs) {
    var root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme || 'paper');
    var size = Math.min(23, Math.max(15, Number(prefs.size) || 18));
    root.style.setProperty('--reader-size', size + 'px');
    root.style.setProperty('--reader-measure', MEASURE_MAP[prefs.measure] || MEASURE_MAP.normal);
    root.style.setProperty('--reader-leading', LEADING_MAP[prefs.leading] || LEADING_MAP.normal);

    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-set-theme') === prefs.theme ? 'true' : 'false');
    });
    document.querySelectorAll('[data-set-measure]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-set-measure') === prefs.measure ? 'true' : 'false');
    });
    document.querySelectorAll('[data-set-leading]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-set-leading') === prefs.leading ? 'true' : 'false');
    });
    document.querySelectorAll('[data-toggle-leading]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', prefs.leading === 'relaxed' ? 'true' : 'false');
    });
    document.querySelectorAll('[data-font-readout]').forEach(function (el) {
      el.textContent = size + 'px';
    });
  }

  /* Немедленное применение темы до полной отрисовки */
  applyPrefs(getPrefs());

  function currentPageMeta() {
    var path = window.location.pathname.split('/').pop() || 'index.html';
    var h1 = document.querySelector('h1');
    var title = h1 ? h1.textContent.trim() : document.title;
    var section = document.body.getAttribute('data-section') || 'Раздел';
    return { url: path, title: title, section: section };
  }

  function getBookmarks() {
    var list = readJSON(STORAGE_MARKS, []);
    return Array.isArray(list) ? list : [];
  }

  function saveBookmarks(list) {
    writeJSON(STORAGE_MARKS, list);
  }

  function syncBookmarkButtons() {
    var meta = currentPageMeta();
    var marks = getBookmarks();
    var isSaved = marks.some(function (m) { return m.url === meta.url; });
    document.querySelectorAll('[data-toggle-bookmark]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
      var label = btn.querySelector('[data-bm-label]');
      if (label) {
        label.textContent = isSaved ? 'В закладках' : 'В закладки';
      }
    });
    document.querySelectorAll('[data-bm-count]').forEach(function (el) {
      el.textContent = marks.length > 0 ? ' (' + marks.length + ')' : '';
    });
  }

  function renderBookmarksList() {
    var container = document.getElementById('bookmarks-list');
    if (!container) return;
    container.textContent = '';

    var marks = getBookmarks();
    if (marks.length === 0) {
      var empty = document.createElement('p');
      empty.className = 'margin-note';
      empty.textContent = 'Закладок пока нет. Отметьте любую главу кнопкой «В закладки», чтобы быстро вернуться к ней позже.';
      container.appendChild(empty);
      return;
    }

    marks.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'bookmark-row';

      var info = document.createElement('div');
      var link = document.createElement('a');
      link.href = item.url;
      link.textContent = item.title;
      var small = document.createElement('small');
      small.textContent = item.section || 'Раздел';
      info.appendChild(link);
      info.appendChild(small);

      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'bm-remove';
      remove.setAttribute('aria-label', 'Удалить закладку ' + item.title);
      remove.textContent = 'Убрать';
      remove.addEventListener('click', function () {
        var next = getBookmarks().filter(function (m) { return m.url !== item.url; });
        saveBookmarks(next);
        syncBookmarkButtons();
        renderBookmarksList();
      });

      row.appendChild(info);
      row.appendChild(remove);
      container.appendChild(row);
    });
  }

  function ensureOverlays() {
    /* Модальное окно поиска */
    if (!document.getElementById('search-backdrop')) {
      var sb = document.createElement('div');
      sb.id = 'search-backdrop';
      sb.className = 'modal-backdrop';
      sb.hidden = true;
      sb.setAttribute('role', 'dialog');
      sb.setAttribute('aria-modal', 'true');
      sb.setAttribute('aria-label', 'Поиск по путеводителю');

      var modal = document.createElement('div');
      modal.className = 'search-modal';

      var head = document.createElement('div');
      head.className = 'search-modal-head';

      var input = document.createElement('input');
      input.id = 'search-modal-input';
      input.type = 'search';
      input.placeholder = 'Найти цикл, стихотворение, мотив или год…';
      input.setAttribute('autocomplete', 'off');

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'modal-close';
      closeBtn.textContent = 'Esc';
      closeBtn.addEventListener('click', closeSearch);

      head.appendChild(input);
      head.appendChild(closeBtn);

      var results = document.createElement('div');
      results.id = 'search-modal-results';
      results.className = 'search-results';

      modal.appendChild(head);
      modal.appendChild(results);
      sb.appendChild(modal);
      document.body.appendChild(sb);

      sb.addEventListener('click', function (e) {
        if (e.target === sb) closeSearch();
      });
      input.addEventListener('input', function () {
        renderSearchResults(input.value);
      });
    }

    /* Панель закладок */
    if (!document.getElementById('bookmarks-drawer')) {
      var db = document.createElement('div');
      db.id = 'drawer-backdrop';
      db.className = 'drawer-backdrop';
      db.hidden = true;
      db.addEventListener('click', closeBookmarks);

      var drawer = document.createElement('aside');
      drawer.id = 'bookmarks-drawer';
      drawer.className = 'bookmarks-drawer';
      drawer.hidden = true;
      drawer.setAttribute('aria-label', 'Сохранённые закладки');

      var dhead = document.createElement('div');
      dhead.className = 'drawer-head';
      var dtitle = document.createElement('h2');
      dtitle.className = 'drawer-title';
      dtitle.textContent = 'Закладки';
      var dclose = document.createElement('button');
      dclose.type = 'button';
      dclose.className = 'modal-close';
      dclose.textContent = 'Закрыть';
      dclose.addEventListener('click', closeBookmarks);
      dhead.appendChild(dtitle);
      dhead.appendChild(dclose);

      var dbody = document.createElement('div');
      dbody.id = 'bookmarks-list';
      dbody.className = 'drawer-body';

      drawer.appendChild(dhead);
      drawer.appendChild(dbody);
      document.body.appendChild(db);
      document.body.appendChild(drawer);
    }

    /* Всплывающая сноска */
    if (!document.getElementById('fn-popover')) {
      var pop = document.createElement('div');
      pop.id = 'fn-popover';
      pop.className = 'fn-popover';
      pop.hidden = true;
      pop.setAttribute('role', 'note');

      var phead = document.createElement('div');
      phead.className = 'fn-popover-head';
      var plabel = document.createElement('span');
      plabel.id = 'fn-popover-label';
      var pclose = document.createElement('button');
      pclose.type = 'button';
      pclose.className = 'fn-popover-close';
      pclose.setAttribute('aria-label', 'Закрыть примечание');
      pclose.textContent = '×';
      pclose.addEventListener('click', closeFootnote);
      phead.appendChild(plabel);
      phead.appendChild(pclose);

      var ptext = document.createElement('div');
      ptext.id = 'fn-popover-text';

      pop.appendChild(phead);
      pop.appendChild(ptext);
      document.body.appendChild(pop);
    }
  }

  function renderSearchResults(query) {
    var container = document.getElementById('search-modal-results');
    if (!container) return;
    container.textContent = '';

    var items = Array.isArray(window.CELAN_SEARCH_INDEX) ? window.CELAN_SEARCH_INDEX : [];
    var q = (query || '').trim().toLowerCase();

    var matches = q
      ? items.filter(function (it) {
          var hay = (it.title + ' ' + it.section + ' ' + it.keywords + ' ' + it.snippet).toLowerCase();
          return hay.indexOf(q) !== -1;
        })
      : items.slice(0, 8);

    if (matches.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = 'По запросу «' + query.trim() + '» ничего не найдено. Попробуйте другое слово или название цикла.';
      container.appendChild(empty);
      return;
    }

    matches.forEach(function (it) {
      var a = document.createElement('a');
      a.className = 'search-item';
      a.href = it.url;

      var meta = document.createElement('div');
      meta.className = 'search-item-meta';
      meta.textContent = it.section;

      var title = document.createElement('div');
      title.className = 'search-item-title';
      title.textContent = it.title;

      var snippet = document.createElement('div');
      snippet.className = 'search-item-snippet';
      snippet.textContent = it.snippet;

      a.appendChild(meta);
      a.appendChild(title);
      a.appendChild(snippet);
      container.appendChild(a);
    });
  }

  function openSearch() {
    ensureOverlays();
    closeBookmarks();
    closeFootnote();
    var sb = document.getElementById('search-backdrop');
    var input = document.getElementById('search-modal-input');
    sb.hidden = false;
    renderSearchResults(input.value);
    setTimeout(function () { input.focus(); }, 20);
  }

  function closeSearch() {
    var sb = document.getElementById('search-backdrop');
    if (sb) sb.hidden = true;
  }

  function openBookmarks() {
    ensureOverlays();
    closeSearch();
    closeFootnote();
    renderBookmarksList();
    document.getElementById('drawer-backdrop').hidden = false;
    document.getElementById('bookmarks-drawer').hidden = false;
  }

  function closeBookmarks() {
    var db = document.getElementById('drawer-backdrop');
    var dr = document.getElementById('bookmarks-drawer');
    if (db) db.hidden = true;
    if (dr) dr.hidden = true;
  }

  function closeFootnote() {
    var pop = document.getElementById('fn-popover');
    if (pop) pop.hidden = true;
  }

  function openFootnote(btn) {
    ensureOverlays();
    var fnId = btn.getAttribute('data-fn');
    var source = fnId ? document.getElementById(fnId) : null;
    if (!source) return;

    var pop = document.getElementById('fn-popover');
    var label = document.getElementById('fn-popover-label');
    var body = document.getElementById('fn-popover-text');

    label.textContent = 'Примечание ' + btn.textContent.trim();
    body.textContent = source.textContent.trim();
    pop.hidden = false;

    var rect = btn.getBoundingClientRect();
    var popW = Math.min(320, window.innerWidth - 32);
    var left = Math.min(Math.max(16, rect.left - popW / 2 + rect.width / 2), window.innerWidth - popW - 16);
    var top = rect.bottom + 10;
    if (top + 140 > window.innerHeight) {
      top = Math.max(16, rect.top - 130);
    }
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function initProgressBar() {
    var bar = document.querySelector('.read-progress');
    if (!bar) return;
    function update() {
      var scrollTop = window.scrollY || document.documentElement.scrollTop;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (scrollTop / max) * 100)) : 0;
      bar.style.width = pct.toFixed(2) + '%';
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
  }

  function initTocHighlight() {
    var links = document.querySelectorAll('.toc-list a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      map[id] = a;
    });
    var headings = Object.keys(map).map(function (id) {
      return document.getElementById(id);
    }).filter(Boolean);

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          links.forEach(function (l) { l.classList.remove('is-active'); });
          var active = map[entry.target.id];
          if (active) active.classList.add('is-active');
        }
      });
    }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });

    headings.forEach(function (h) { observer.observe(h); });
  }

  function initAccordion() {
    document.querySelectorAll('.poem-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var entry = btn.closest('.poem-entry');
        if (!entry) return;
        var open = entry.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });

    var expandAll = document.querySelector('[data-expand-poems]');
    if (expandAll) {
      expandAll.addEventListener('click', function () {
        var entries = document.querySelectorAll('.poem-entry');
        var allOpen = Array.prototype.every.call(entries, function (e) {
          return e.classList.contains('is-open');
        });
        entries.forEach(function (e) {
          e.classList.toggle('is-open', !allOpen);
          var btn = e.querySelector('.poem-toggle');
          if (btn) btn.setAttribute('aria-expanded', !allOpen ? 'true' : 'false');
        });
        expandAll.textContent = allOpen ? 'Раскрыть все разборы' : 'Свернуть все разборы';
      });
    }
  }

  function initFilters() {
    document.querySelectorAll('[data-filter-group]').forEach(function (group) {
      var targetSel = group.getAttribute('data-filter-target');
      var searchInputSel = group.getAttribute('data-filter-search');
      var searchInput = searchInputSel ? document.querySelector(searchInputSel) : null;
      var activeFilter = 'all';

      function apply() {
        var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
        var visibleCount = 0;
        document.querySelectorAll(targetSel).forEach(function (item) {
          var cat = item.getAttribute('data-category') || '';
          var matchCat = activeFilter === 'all' || cat.split(' ').indexOf(activeFilter) !== -1;
          var matchQ = !q || item.textContent.toLowerCase().indexOf(q) !== -1;
          var show = matchCat && matchQ;
          item.hidden = !show;
          if (show) visibleCount++;
        });
        var emptyEl = document.querySelector('[data-filter-empty]');
        if (emptyEl) emptyEl.hidden = visibleCount > 0;
      }

      group.querySelectorAll('[data-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeFilter = btn.getAttribute('data-filter');
          group.querySelectorAll('[data-filter]').forEach(function (b) {
            b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
          });
          apply();
        });
      });

      if (searchInput) {
        searchInput.addEventListener('input', apply);
      }
    });
  }

  function initMobileMenu() {
    var btn = document.querySelector('.mobile-menu-btn');
    var nav = document.getElementById('mobile-nav');
    if (!btn || !nav) return;

    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  function bindControls() {
    document.querySelectorAll('[data-open-search]').forEach(function (btn) {
      btn.addEventListener('click', openSearch);
    });
    document.querySelectorAll('[data-open-bookmarks]').forEach(function (btn) {
      btn.addEventListener('click', openBookmarks);
    });
    document.querySelectorAll('[data-toggle-bookmark]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var meta = currentPageMeta();
        var marks = getBookmarks();
        var exists = marks.some(function (m) { return m.url === meta.url; });
        var next = exists
          ? marks.filter(function (m) { return m.url !== meta.url; })
          : marks.concat([meta]);
        saveBookmarks(next);
        syncBookmarkButtons();
        renderBookmarksList();
      });
    });

    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var prefs = getPrefs();
        prefs.theme = btn.getAttribute('data-set-theme');
        writeJSON(STORAGE_PREFS, prefs);
        applyPrefs(prefs);
      });
    });

    document.querySelectorAll('[data-set-measure]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var prefs = getPrefs();
        prefs.measure = btn.getAttribute('data-set-measure');
        writeJSON(STORAGE_PREFS, prefs);
        applyPrefs(prefs);
      });
    });

    document.querySelectorAll('[data-set-leading]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var prefs = getPrefs();
        prefs.leading = btn.getAttribute('data-set-leading');
        writeJSON(STORAGE_PREFS, prefs);
        applyPrefs(prefs);
      });
    });

    document.querySelectorAll('[data-toggle-leading]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var prefs = getPrefs();
        prefs.leading = prefs.leading === 'relaxed' ? 'normal' : 'relaxed';
        writeJSON(STORAGE_PREFS, prefs);
        applyPrefs(prefs);
      });
    });

    document.querySelectorAll('[data-font-delta]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var delta = Number(btn.getAttribute('data-font-delta'));
        var prefs = getPrefs();
        prefs.size = Math.min(23, Math.max(15, (Number(prefs.size) || 18) + delta));
        writeJSON(STORAGE_PREFS, prefs);
        applyPrefs(prefs);
      });
    });

    document.querySelectorAll('.fn-ref').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openFootnote(btn);
      });
    });

    document.addEventListener('click', function (e) {
      var pop = document.getElementById('fn-popover');
      if (pop && !pop.hidden && !pop.contains(e.target) && !e.target.classList.contains('fn-ref')) {
        closeFootnote();
      }
    });

    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      var inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        closeSearch();
        closeBookmarks();
        closeFootnote();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
        return;
      }

      if (!inField && e.key === '/') {
        e.preventDefault();
        openSearch();
        return;
      }

      if (!inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === 'ArrowLeft') {
          var prev = document.querySelector('.pager-link.prev');
          if (prev) window.location.href = prev.href;
        } else if (e.key === 'ArrowRight') {
          var next = document.querySelector('.pager-link.next');
          if (next) window.location.href = next.href;
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyPrefs(getPrefs());
    ensureOverlays();
    bindControls();
    syncBookmarkButtons();
    initProgressBar();
    initTocHighlight();
    initAccordion();
    initFilters();
    initMobileMenu();
  });
})();
