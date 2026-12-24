/* Управление чтением, темами, поиском, оглавлением и закладками */
(function () {
  'use strict';

  var STORAGE_PREFS = 'faust_reader_prefs_v1';
  var STORAGE_PROGRESS = 'faust_reader_progress_v1';
  var DEFAULT_PREFS = {
    theme: 'paper',
    fontSize: 19,
    measure: 'normal',
    lineNumbers: false
  };
  var MEASURES = {
    narrow: '60ch',
    normal: '68ch',
    wide: '78ch'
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

  function getProgress() {
    var saved = readJSON(STORAGE_PROGRESS, {});
    return {
      lastScene: saved.lastScene || null,
      read: Array.isArray(saved.read) ? saved.read : [],
      bookmarks: Array.isArray(saved.bookmarks) ? saved.bookmarks : []
    };
  }

  function applyPrefs(prefs) {
    var root = document.documentElement;
    if (prefs.theme === 'paper') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', prefs.theme);
    }
    var size = Math.max(15, Math.min(26, Number(prefs.fontSize) || 19));
    root.style.setProperty('--reader-size', size + 'px');
    root.style.setProperty('--reader-measure', MEASURES[prefs.measure] || MEASURES.normal);
    document.body.classList.toggle('show-line-numbers', Boolean(prefs.lineNumbers));

    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-set-theme') === prefs.theme);
    });
    document.querySelectorAll('[data-set-measure]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-set-measure') === prefs.measure);
    });
    document.querySelectorAll('[data-font-display]').forEach(function (el) {
      el.textContent = size + ' px';
    });
    document.querySelectorAll('[data-toggle-lines]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', prefs.lineNumbers ? 'true' : 'false');
      var state = btn.querySelector('.toggle-state');
      if (state) state.textContent = prefs.lineNumbers ? 'Вкл' : 'Выкл';
    });
  }

  function savePrefs(patch) {
    var next = Object.assign({}, getPrefs(), patch);
    writeJSON(STORAGE_PREFS, next);
    applyPrefs(next);
  }

  function getEdition() {
    return Array.isArray(window.FAUST_EDITION) ? window.FAUST_EDITION : [];
  }

  function findScene(id) {
    var edition = getEdition();
    for (var i = 0; i < edition.length; i++) {
      if (edition[i].id === id) return edition[i];
    }
    return null;
  }

  /* Add subtle line numbers to every verse-line inside reading body */
  function assignLineNumbers() {
    var body = document.querySelector('.reading-body');
    if (!body) return;
    var lines = body.querySelectorAll('.verse-line');
    lines.forEach(function (line, idx) {
      var n = idx + 1;
      if (line.querySelector('.ln')) return;
      if (n === 1 || n % 5 === 0) {
        var span = document.createElement('span');
        span.className = 'ln';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = String(n);
        line.insertBefore(span, line.firstChild);
      }
    });
  }

  /* Reading progress bar on scroll */
  function initScrollProgress() {
    var fill = document.getElementById('readingProgressFill');
    if (!fill) return;
    function update() {
      var doc = document.documentElement;
      var scrollTop = window.scrollY || doc.scrollTop;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (scrollTop / max) * 100)) : 0;
      fill.style.width = pct.toFixed(1) + '%';
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* Populate TOC drawer dynamically from FAUST_EDITION */
  function buildTocDrawer() {
    var container = document.getElementById('tocDrawerBody');
    if (!container) return;
    var edition = getEdition();
    var progress = getProgress();
    var currentId = document.body.getAttribute('data-scene-id') || '';

    var groups = {};
    var order = [];
    edition.forEach(function (item) {
      if (!groups[item.group]) {
        groups[item.group] = [];
        order.push(item.group);
      }
      groups[item.group].push(item);
    });

    container.innerHTML = '';
    order.forEach(function (gName) {
      var label = document.createElement('div');
      label.className = 'toc-group-label';
      label.textContent = gName;
      container.appendChild(label);

      groups[gName].forEach(function (item) {
        var a = document.createElement('a');
        a.href = item.path;
        a.className = 'toc-link' + (item.id === currentId ? ' is-current' : '');
        if (item.id === currentId) a.setAttribute('aria-current', 'page');

        var left = document.createElement('span');
        left.className = 'toc-link-main';

        var num = document.createElement('span');
        num.className = 'toc-num';
        num.textContent = item.num;

        var title = document.createElement('span');
        title.textContent = item.title;

        left.appendChild(num);
        left.appendChild(title);
        a.appendChild(left);

        if (progress.read.indexOf(item.id) !== -1) {
          var mark = document.createElement('span');
          mark.className = 'toc-read-mark';
          mark.setAttribute('title', 'Прочитано');
          mark.textContent = '✓';
          a.appendChild(mark);
        }
        container.appendChild(a);
      });
    });

    var refLabel = document.createElement('div');
    refLabel.className = 'toc-group-label';
    refLabel.textContent = 'Справочник';
    container.appendChild(refLabel);

    [
      { href: '/characters.html', title: 'Действующие лица' },
      { href: '/notes.html', title: 'Словарь и комментарии' },
      { href: '/about.html', title: 'О произведении' },
      { href: '/bookmarks.html', title: 'Закладки и прогресс' }
    ].forEach(function (ref) {
      var link = document.createElement('a');
      link.href = ref.href;
      link.className = 'toc-link';
      link.textContent = ref.title;
      container.appendChild(link);
    });
  }

  /* Update index.html dynamic resume strip and read badges */
  function hydrateIndexPage() {
    var progress = getProgress();
    var resumeStrip = document.getElementById('resumeStrip');
    if (resumeStrip && progress.lastScene) {
      var scene = findScene(progress.lastScene);
      if (scene) {
        var titleEl = document.getElementById('resumeTitle');
        var metaEl = document.getElementById('resumeMeta');
        var linkEl = document.getElementById('resumeLink');
        if (titleEl) titleEl.textContent = scene.title;
        if (metaEl) metaEl.textContent = 'Вы остановились здесь · ' + progress.read.length + ' из ' + getEdition().length + ' прочитано';
        if (linkEl) linkEl.setAttribute('href', scene.path);
        resumeStrip.classList.add('is-visible');
      }
    }

    document.querySelectorAll('[data-scene-status]').forEach(function (el) {
      var id = el.getAttribute('data-scene-status');
      if (progress.read.indexOf(id) !== -1) {
        var badge = document.createElement('span');
        badge.className = 'is-read';
        badge.textContent = ' · Прочитано';
        el.appendChild(badge);
      }
    });

    var countEl = document.getElementById('editionReadCount');
    if (countEl && progress.read.length > 0) {
      countEl.textContent = 'Прочитано ' + progress.read.length + ' из ' + getEdition().length;
    }
  }

  /* Scene bookmark & mark-as-read buttons */
  function initSceneControls() {
    var sceneId = document.body.getAttribute('data-scene-id');
    if (!sceneId) return;

    var progress = getProgress();
    progress.lastScene = sceneId;
    writeJSON(STORAGE_PROGRESS, progress);

    var readBtn = document.getElementById('markReadBtn');
    var bmBtn = document.getElementById('bookmarkBtn');

    function syncButtons() {
      var p = getProgress();
      var isRead = p.read.indexOf(sceneId) !== -1;
      var isBm = p.bookmarks.indexOf(sceneId) !== -1;
      if (readBtn) {
        readBtn.setAttribute('aria-pressed', isRead ? 'true' : 'false');
        var rl = readBtn.querySelector('span');
        if (rl) rl.textContent = isRead ? 'Прочитано' : 'Отметить прочитанным';
      }
      if (bmBtn) {
        bmBtn.setAttribute('aria-pressed', isBm ? 'true' : 'false');
        var bl = bmBtn.querySelector('span');
        if (bl) bl.textContent = isBm ? 'В закладках' : 'В закладки';
      }
    }

    if (readBtn) {
      readBtn.addEventListener('click', function () {
        var p = getProgress();
        var idx = p.read.indexOf(sceneId);
        if (idx === -1) p.read.push(sceneId);
        else p.read.splice(idx, 1);
        writeJSON(STORAGE_PROGRESS, p);
        syncButtons();
        buildTocDrawer();
      });
    }

    if (bmBtn) {
      bmBtn.addEventListener('click', function () {
        var p = getProgress();
        var idx = p.bookmarks.indexOf(sceneId);
        if (idx === -1) p.bookmarks.push(sceneId);
        else p.bookmarks.splice(idx, 1);
        writeJSON(STORAGE_PROGRESS, p);
        syncButtons();
      });
    }

    syncButtons();
  }

  /* Bookmarks page hydration */
  function hydrateBookmarksPage() {
    var listEl = document.getElementById('bookmarksList');
    var readListEl = document.getElementById('readScenesList');
    var pctEl = document.getElementById('progressPercent');
    var barEl = document.getElementById('progressBarFill');
    var summaryText = document.getElementById('progressSummaryText');
    var resetBtn = document.getElementById('resetProgressBtn');
    if (!listEl || !readListEl) return;

    function render() {
      var edition = getEdition();
      var p = getProgress();
      var pct = edition.length ? Math.round((p.read.length / edition.length) * 100) : 0;
      if (pctEl) pctEl.textContent = pct + '%';
      if (barEl) barEl.style.width = pct + '%';
      if (summaryText) summaryText.textContent = 'Прочитано ' + p.read.length + ' из ' + edition.length + ' разделов';

      if (p.bookmarks.length === 0) {
        listEl.innerHTML = '<div class="empty-state">У вас пока нет сохранённых закладок. Откройте любую сцену и нажмите «В закладки».</div>';
      } else {
        listEl.innerHTML = '';
        p.bookmarks.forEach(function (id) {
          var s = findScene(id);
          if (!s) return;
          var row = document.createElement('div');
          row.className = 'bookmark-item';

          var info = document.createElement('div');
          var link = document.createElement('a');
          link.href = s.path;
          link.className = 'bookmark-title';
          link.textContent = s.title;
          var meta = document.createElement('div');
          meta.className = 'bookmark-meta';
          meta.textContent = s.group + ' · ' + s.mode + ' · ' + s.readTime;
          info.appendChild(link);
          info.appendChild(meta);

          var del = document.createElement('button');
          del.type = 'button';
          del.className = 'action-btn';
          del.textContent = 'Убрать';
          del.addEventListener('click', function () {
            var cur = getProgress();
            cur.bookmarks = cur.bookmarks.filter(function (x) { return x !== id; });
            writeJSON(STORAGE_PROGRESS, cur);
            render();
          });

          row.appendChild(info);
          row.appendChild(del);
          listEl.appendChild(row);
        });
      }

      if (p.read.length === 0) {
        readListEl.innerHTML = '<div class="empty-state">Пока ни один раздел не отмечен прочитанным.</div>';
      } else {
        readListEl.innerHTML = '';
        edition.forEach(function (s) {
          if (p.read.indexOf(s.id) === -1) return;
          var row = document.createElement('div');
          row.className = 'bookmark-item';

          var info = document.createElement('div');
          var link = document.createElement('a');
          link.href = s.path;
          link.className = 'bookmark-title';
          link.textContent = s.num + '. ' + s.title;
          var meta = document.createElement('div');
          meta.className = 'bookmark-meta';
          meta.textContent = s.group + ' · ' + s.original;
          info.appendChild(link);
          info.appendChild(meta);

          var undo = document.createElement('button');
          undo.type = 'button';
          undo.className = 'action-btn';
          undo.textContent = 'Снять отметку';
          undo.addEventListener('click', function () {
            var cur = getProgress();
            cur.read = cur.read.filter(function (x) { return x !== s.id; });
            writeJSON(STORAGE_PROGRESS, cur);
            render();
            buildTocDrawer();
          });

          row.appendChild(info);
          row.appendChild(undo);
          readListEl.appendChild(row);
        });
      }
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        writeJSON(STORAGE_PROGRESS, { lastScene: null, read: [], bookmarks: [] });
        render();
        buildTocDrawer();
      });
    }

    render();
  }

  /* Inline footnote popup card */
  function initFootnotes() {
    var toast = document.getElementById('fnToast');
    var toastNum = document.getElementById('fnToastNum');
    var toastBody = document.getElementById('fnToastBody');
    var toastClose = document.getElementById('fnToastClose');

    function closeToast() {
      if (toast) toast.classList.remove('is-open');
    }

    if (toastClose) toastClose.addEventListener('click', closeToast);

    document.querySelectorAll('.fn-ref').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var num = btn.getAttribute('data-fn');
        var noteEl = document.getElementById('fn-' + num);
        if (!noteEl) return;
        document.querySelectorAll('.footnote-list li').forEach(function (li) {
          li.classList.remove('is-highlighted');
        });
        noteEl.classList.add('is-highlighted');

        var textEl = noteEl.querySelector('.fn-text');
        if (toast && toastNum && toastBody && textEl) {
          toastNum.textContent = 'Примечание ' + num;
          toastBody.textContent = textEl.textContent;
          toast.classList.add('is-open');
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeToast();
    });
  }

  /* Search overlay */
  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function highlightMatch(text, query) {
    var safe = escapeHtml(text);
    if (!query) return safe;
    var escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp('(' + escapedQ + ')', 'gi'), '<mark>$1</mark>');
  }

  function initSearch() {
    var openBtn = document.getElementById('searchOpenBtn');
    var backdrop = document.getElementById('searchBackdrop');
    var input = document.getElementById('searchInput');
    var closeBtn = document.getElementById('searchCloseBtn');
    var resultsEl = document.getElementById('searchResults');
    if (!backdrop || !input || !resultsEl) return;

    function renderResults(q) {
      var query = (q || '').trim().toLowerCase();
      var edition = getEdition();
      var items = edition.filter(function (s) {
        if (!query) return true;
        return (
          s.title.toLowerCase().indexOf(query) !== -1 ||
          s.original.toLowerCase().indexOf(query) !== -1 ||
          s.desc.toLowerCase().indexOf(query) !== -1 ||
          s.excerpt.toLowerCase().indexOf(query) !== -1
        );
      });

      if (items.length === 0) {
        resultsEl.innerHTML = '<div class="search-empty">По запросу «' + escapeHtml(q) + '» ничего не найдено. Попробуйте: «Мгновенье», «Логос», «Фула», «Вагнер».</div>';
        return;
      }

      resultsEl.innerHTML = items.map(function (s) {
        var snippetSource = query && s.excerpt.toLowerCase().indexOf(query) !== -1 ? s.excerpt : s.desc;
        if (snippetSource.length > 155) snippetSource = snippetSource.slice(0, 152) + '…';
        return (
          '<a class="search-result-item" href="' + escapeHtml(s.path) + '">' +
          '<div class="search-result-meta">' + escapeHtml(s.num + ' · ' + s.group + ' · ' + s.readTime) + '</div>' +
          '<div class="search-result-title">' + highlightMatch(s.title, query) + '</div>' +
          '<div class="search-result-snippet">' + highlightMatch(snippetSource, query) + '</div>' +
          '</a>'
        );
      }).join('');
    }

    function openSearch() {
      backdrop.classList.add('is-open');
      renderResults(input.value);
      setTimeout(function () { input.focus(); }, 20);
    }

    function closeSearch() {
      backdrop.classList.remove('is-open');
    }

    if (openBtn) openBtn.addEventListener('click', openSearch);
    if (closeBtn) closeBtn.addEventListener('click', closeSearch);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeSearch();
    });
    input.addEventListener('input', function () {
      renderResults(input.value);
    });

    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      var inField = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);
      if (e.key === '/' && !inField && !backdrop.classList.contains('is-open')) {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape' && backdrop.classList.contains('is-open')) {
        closeSearch();
      }
    });
  }

  /* Drawers & Settings popover */
  function initPanels() {
    var tocBtn = document.getElementById('tocOpenBtn');
    var tocClose = document.getElementById('tocCloseBtn');
    var tocDrawer = document.getElementById('tocDrawer');
    var tocBackdrop = document.getElementById('tocBackdrop');

    function setToc(open) {
      if (!tocDrawer || !tocBackdrop) return;
      tocDrawer.classList.toggle('is-open', open);
      tocBackdrop.classList.toggle('is-open', open);
      if (tocBtn) tocBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    if (tocBtn) tocBtn.addEventListener('click', function () { setToc(!tocDrawer.classList.contains('is-open')); });
    if (tocClose) tocClose.addEventListener('click', function () { setToc(false); });
    if (tocBackdrop) tocBackdrop.addEventListener('click', function () { setToc(false); });

    var settingsBtn = document.getElementById('settingsOpenBtn');
    var settingsPop = document.getElementById('settingsPopover');
    if (settingsBtn && settingsPop) {
      settingsBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = !settingsPop.classList.contains('is-open');
        settingsPop.classList.toggle('is-open', open);
        settingsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      settingsPop.addEventListener('click', function (e) { e.stopPropagation(); });
      document.addEventListener('click', function () {
        settingsPop.classList.remove('is-open');
        settingsBtn.setAttribute('aria-expanded', 'false');
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        setToc(false);
        if (settingsPop && settingsBtn) {
          settingsPop.classList.remove('is-open');
          settingsBtn.setAttribute('aria-expanded', 'false');
        }
      }
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      var searchOpen = document.getElementById('searchBackdrop');
      if (searchOpen && searchOpen.classList.contains('is-open')) return;

      if (e.key === 'ArrowLeft') {
        var prev = document.getElementById('prevSceneLink');
        if (prev && prev.getAttribute('href')) window.location.href = prev.getAttribute('href');
      } else if (e.key === 'ArrowRight') {
        var next = document.getElementById('nextSceneLink');
        if (next && next.getAttribute('href')) window.location.href = next.getAttribute('href');
      }
    });

    /* Theme, font size, measure, line number controls */
    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        savePrefs({ theme: btn.getAttribute('data-set-theme') });
      });
    });
    document.querySelectorAll('[data-set-measure]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        savePrefs({ measure: btn.getAttribute('data-set-measure') });
      });
    });
    document.querySelectorAll('[data-font-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var delta = Number(btn.getAttribute('data-font-step')) || 0;
        var current = getPrefs().fontSize;
        savePrefs({ fontSize: Math.max(15, Math.min(26, current + delta)) });
      });
    });
    document.querySelectorAll('[data-toggle-lines]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        savePrefs({ lineNumbers: !getPrefs().lineNumbers });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyPrefs(getPrefs());
    assignLineNumbers();
    buildTocDrawer();
    initPanels();
    initSearch();
    initScrollProgress();
    initFootnotes();
    initSceneControls();
    hydrateIndexPage();
    hydrateBookmarksPage();
  });
})();
