/* ==========================================================================
   «Превращение» · Франц Кафка — издание для чтения
   book.js · темы и размер текста, прогресс, закладки, шторки. Чистый JS.
   ========================================================================== */
(function () {
  'use strict';

  var STORE = 'kafka-prevrashchenie';
  var THEMES = ['light', 'sepia', 'dark'];
  var FONTS = ['serif', 'sans'];
  var SIZE_MIN = 0;
  var SIZE_MAX = 4;
  var SIZE_FACTORS = [0.92, 1, 1.075, 1.16, 1.25];
  var THEME_COLORS = { light: '#f6f1e6', sepia: '#efe2c9', dark: '#131210' };
  var DEFAULTS = { theme: 'light', font: 'serif', size: 1 };

  var root = document.documentElement;
  var manifest = readManifest();
  var EPS = Array.isArray(manifest.episodes) ? manifest.episodes.slice() : [];

  var settings = loadSettings();
  var progress = loadProgress();
  var bookmarks = loadBookmarks();
  var visitedSet = {};
  var openName = null;
  var lastFocus = null;

  /* ---------- Хранилище ---------- */

  function storeGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(STORE + ':' + key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function storeSet(key, value) {
    try {
      window.localStorage.setItem(STORE + ':' + key, JSON.stringify(value));
    } catch (e) {
      /* приватный режим или переполненное хранилище — просто не сохраняем */
    }
  }

  function readManifest() {
    var el = document.getElementById('book-manifest');
    if (!el) return { page: '', kind: 'home', episodes: [], parts: [] };
    try {
      return JSON.parse(el.textContent || '{}');
    } catch (e) {
      return { page: '', kind: 'home', episodes: [], parts: [] };
    }
  }

  function each(selector, fn) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), fn);
  }

  function isEpisodeId(id) {
    if (typeof id !== 'string') return false;
    for (var i = 0; i < EPS.length; i++) if (EPS[i].id === id) return true;
    return false;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- Настройки оформления ---------- */

  function clampSize(value) {
    var n = Math.round(Number(value));
    if (isNaN(n)) n = DEFAULTS.size;
    return Math.max(SIZE_MIN, Math.min(SIZE_MAX, n));
  }

  function loadSettings() {
    var saved = storeGet('settings', {});
    var out = { theme: DEFAULTS.theme, font: DEFAULTS.font, size: DEFAULTS.size };
    if (saved && typeof saved === 'object') {
      if (THEMES.indexOf(saved.theme) !== -1) out.theme = saved.theme;
      if (FONTS.indexOf(saved.font) !== -1) out.font = saved.font;
      if (typeof saved.size === 'number') out.size = clampSize(saved.size);
    }
    return out;
  }

  function saveSettings() {
    storeSet('settings', settings);
  }

  function formatPx(size) {
    var px = 19 * SIZE_FACTORS[size];
    var rounded = Math.round(px * 2) / 2;
    var text = String(rounded).replace('.', ',');
    return text + ' px';
  }

  function syncSettingsUi() {
    each('[data-set-theme]', function (el) {
      el.setAttribute('aria-pressed', el.getAttribute('data-set-theme') === settings.theme ? 'true' : 'false');
    });
    each('[data-set-font]', function (el) {
      el.setAttribute('aria-pressed', el.getAttribute('data-set-font') === settings.font ? 'true' : 'false');
    });
    each('[data-size-step]', function (el) {
      var step = Number(el.getAttribute('data-size-step'));
      el.disabled = (step < 0 && settings.size <= SIZE_MIN) || (step > 0 && settings.size >= SIZE_MAX);
    });
    each('[data-size-label]', function (el) {
      el.textContent = formatPx(settings.size);
    });
  }

  function applySettings() {
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-font', settings.font);
    root.setAttribute('data-size', String(settings.size));
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[settings.theme] || '#f6f1e6');
    syncSettingsUi();
  }

  function setTheme(theme) {
    if (THEMES.indexOf(theme) === -1) return;
    settings.theme = theme;
    saveSettings();
    applySettings();
  }

  function setFont(font) {
    if (FONTS.indexOf(font) === -1) return;
    settings.font = font;
    saveSettings();
    applySettings();
  }

  function stepSize(delta) {
    var next = clampSize(settings.size + delta);
    if (next === settings.size) return;
    settings.size = next;
    saveSettings();
    applySettings();
  }

  function resetSettings() {
    settings = { theme: DEFAULTS.theme, font: DEFAULTS.font, size: DEFAULTS.size };
    saveSettings();
    applySettings();
  }

  /* ---------- Прогресс чтения ---------- */

  function loadProgress() {
    var saved = storeGet('progress', {});
    var out = { visited: [], last: null };
    if (saved && typeof saved === 'object') {
      if (Array.isArray(saved.visited)) {
        saved.visited.forEach(function (id) {
          if (isEpisodeId(id) && out.visited.indexOf(id) === -1) out.visited.push(id);
        });
      }
      if (isEpisodeId(saved.last)) out.last = saved.last;
    }
    return out;
  }

  function rebuildVisitedSet() {
    visitedSet = {};
    progress.visited.forEach(function (id) {
      visitedSet[id] = true;
    });
  }

  function countVisited() {
    var n = 0;
    EPS.forEach(function (e) {
      if (visitedSet[e.id]) n += 1;
    });
    return n;
  }

  function nextUnread() {
    var i;
    var idx = -1;
    for (i = 0; i < EPS.length; i++) {
      if (EPS[i].id === progress.last) {
        idx = i;
        break;
      }
    }
    if (idx !== -1) {
      for (i = 1; i <= EPS.length; i++) {
        var candidate = EPS[(idx + i) % EPS.length];
        if (!visitedSet[candidate.id]) return candidate;
      }
      return null;
    }
    for (i = 0; i < EPS.length; i++) if (!visitedSet[EPS[i].id]) return EPS[i];
    return null;
  }

  function renderProgress() {
    var total = EPS.length;
    var count = countVisited();
    var pct = total ? Math.round((count / total) * 100) : 0;

    each('[data-progress-bar]', function (el) {
      el.style.width = pct + '%';
    });

    each('[data-progress-label]', function (el) {
      var short = el.getAttribute('data-progress-label') === 'short';
      el.textContent = short ? count + ' из ' + total : 'Прочитано ' + count + ' из ' + total;
    });

    each('[data-toc-id]', function (el) {
      var id = el.getAttribute('data-toc-id');
      if (visitedSet[id]) el.classList.add('is-read');
      else el.classList.remove('is-read');
    });

    var hint = document.querySelector('[data-progress-next]');
    if (hint) {
      if (!total || count === 0) {
        hint.hidden = true;
        hint.textContent = '';
      } else {
        var target = nextUnread();
        hint.hidden = false;
        if (!target) {
          hint.textContent = 'Все эпизоды прочитаны. Можно перечитать с начала.';
        } else {
          hint.innerHTML =
            'Дальше: <a href="' +
            target.id +
            '.html">эпизод ' +
            target.num +
            ' «' +
            escapeHtml(target.title) +
            '»</a>';
        }
      }
    }

    renderResume(count, total);
  }

  function renderResume(count, total) {
    var resume = document.querySelector('[data-resume]');
    if (!resume || manifest.kind !== 'home' || !EPS.length) return;

    var link = resume.querySelector('[data-resume-link]');
    var title = resume.querySelector('[data-resume-title]');
    var text = resume.querySelector('[data-resume-text]');
    if (!link || !title || !text) return;

    var target = nextUnread();

    if (!count) {
      /* первый визит: кнопка «Начать чтение» уже есть в шапке страницы */
      resume.hidden = true;
      return;
    } else if (!target) {
      link.setAttribute('href', EPS[0].id + '.html');
      link.textContent = 'Перечитать с начала';
      title.textContent = 'Все десять эпизодов прочитаны';
      text.textContent = 'Можно вернуться к любому эпизоду или перечитать повесть с начала.';
    } else {
      link.setAttribute('href', target.id + '.html');
      link.textContent = 'Открыть эпизод ' + target.num;
      title.textContent = 'Продолжить чтение';
      text.textContent =
        'Пройдено ' + count + ' из ' + total + '. Дальше — эпизод ' + target.num + ' «' + target.title + '».';
    }
    resume.hidden = false;
  }

  /* ---------- Закладки ---------- */

  function loadBookmarks() {
    var saved = storeGet('bookmarks', []);
    var out = [];
    if (Array.isArray(saved)) {
      saved.forEach(function (id) {
        if (isEpisodeId(id) && out.indexOf(id) === -1) out.push(id);
      });
    }
    return out;
  }

  function toggleBookmark(id) {
    if (!isEpisodeId(id)) return;
    var i = bookmarks.indexOf(id);
    if (i === -1) bookmarks.push(id);
    else bookmarks.splice(i, 1);
    storeSet('bookmarks', bookmarks);
    renderBookmarks();
  }

  function renderBookmarks() {
    each('[data-bookmark]', function (btn) {
      var id = btn.getAttribute('data-bookmark');
      var on = bookmarks.indexOf(id) !== -1;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var label = btn.querySelector('[data-bookmark-label]');
      if (label) {
        var short = label.getAttribute('data-bookmark-label') === 'short';
        label.textContent = on ? 'В закладках' : short ? 'Закладка' : 'Сохранить закладку';
      }
    });

    var marks = document.querySelector('[data-marks]');
    var list = document.querySelector('[data-bookmarks-list]');
    if (!list) return;

    while (list.firstChild) list.removeChild(list.firstChild);

    var saved = EPS.filter(function (e) {
      return bookmarks.indexOf(e.id) !== -1;
    });

    if (!saved.length) {
      if (marks) marks.hidden = true;
      return;
    }

    saved.forEach(function (e) {
      var li = document.createElement('li');

      var a = document.createElement('a');
      a.setAttribute('href', e.id + '.html');
      var num = document.createElement('span');
      num.className = 'marks__num';
      num.textContent = pad2(e.num);
      var name = document.createElement('span');
      name.textContent = e.title;
      a.appendChild(num);
      a.appendChild(name);

      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'marks__x';
      x.setAttribute('data-bookmark-remove', e.id);
      x.setAttribute('aria-label', 'Убрать закладку «' + e.title + '»');
      x.textContent = '×';

      li.appendChild(a);
      li.appendChild(x);
      list.appendChild(li);
    });

    if (marks) marks.hidden = false;
  }

  /* ---------- Шторки ---------- */

  function drawerEl(name) {
    if (name === 'toc') return document.getElementById('drawer-toc');
    if (name === 'settings') return document.getElementById('drawer-settings');
    return null;
  }

  function scrimEl() {
    return document.querySelector('[data-scrim]');
  }

  function setExpanded(name, state) {
    each('[data-drawer-open="' + name + '"]', function (btn) {
      btn.setAttribute('aria-expanded', state ? 'true' : 'false');
    });
  }

  function focusableIn(el) {
    var nodes = el.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    return Array.prototype.filter.call(nodes, function (n) {
      return n.getClientRects().length > 0;
    });
  }

  function onKeydown(e) {
    var key = e.key || e.keyCode;
    if (key === 'Escape' || key === 'Esc' || key === 27) {
      e.preventDefault();
      closeDrawer();
      return;
    }
    if (key !== 'Tab' && key !== 9) return;
    var el = drawerEl(openName);
    if (!el) return;
    var list = focusableIn(el);
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    var active = document.activeElement;
    if (e.shiftKey && (active === first || !el.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function openDrawer(name, opener) {
    var el = drawerEl(name);
    if (!el) return;

    /* закрыть всё, что было открыто раньше */
    ['toc', 'settings'].forEach(function (other) {
      var d = drawerEl(other);
      if (d && d !== el) {
        d.classList.remove('is-open');
        d.hidden = true;
        setExpanded(other, false);
      }
    });

    lastFocus = opener || document.activeElement;
    openName = name;

    el.hidden = false;
    var scrim = scrimEl();
    if (scrim) scrim.hidden = false;
    /* принудительная перерисовка, чтобы сработал переход */
    void el.offsetWidth;
    el.classList.add('is-open');
    if (scrim) scrim.classList.add('is-open');

    root.classList.add('no-scroll');
    document.body.classList.add('no-scroll');
    setExpanded(name, true);
    document.addEventListener('keydown', onKeydown);

    var closeBtn = el.querySelector('[data-drawer-close]');
    if (closeBtn) closeBtn.focus();
  }

  function closeDrawer() {
    if (!openName) return;
    var name = openName;
    var el = drawerEl(name);
    openName = null;

    setExpanded(name, false);
    document.removeEventListener('keydown', onKeydown);

    var reduce = false;
    try {
      reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}

    if (el) el.classList.remove('is-open');
    var scrim = scrimEl();
    if (scrim) scrim.classList.remove('is-open');

    root.classList.remove('no-scroll');
    document.body.classList.remove('no-scroll');

    window.setTimeout(function () {
      if (el && !el.classList.contains('is-open')) el.hidden = true;
      if (scrim && !scrim.classList.contains('is-open')) scrim.hidden = true;
    }, reduce ? 0 : 280);

    if (lastFocus && typeof lastFocus.focus === 'function') {
      try {
        lastFocus.focus();
      } catch (e) {}
    }
  }

  /* ---------- События ---------- */

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el;

    el = t.closest('[data-drawer-open]');
    if (el) {
      var name = el.getAttribute('data-drawer-open');
      if (openName === name) closeDrawer();
      else openDrawer(name, el);
      return;
    }

    el = t.closest('[data-drawer-close]');
    if (el) {
      closeDrawer();
      return;
    }

    el = t.closest('[data-scrim]');
    if (el) {
      closeDrawer();
      return;
    }

    el = t.closest('[data-set-theme]');
    if (el) {
      setTheme(el.getAttribute('data-set-theme'));
      return;
    }

    el = t.closest('[data-set-font]');
    if (el) {
      setFont(el.getAttribute('data-set-font'));
      return;
    }

    el = t.closest('[data-size-step]');
    if (el) {
      stepSize(Number(el.getAttribute('data-size-step')));
      return;
    }

    el = t.closest('[data-settings-reset]');
    if (el) {
      resetSettings();
      return;
    }

    el = t.closest('[data-bookmark]');
    if (el) {
      toggleBookmark(el.getAttribute('data-bookmark'));
      return;
    }

    el = t.closest('[data-bookmark-remove]');
    if (el) {
      var fromDrawer = !!el.closest('[data-marks]');
      toggleBookmark(el.getAttribute('data-bookmark-remove'));
      if (fromDrawer) {
        var closeBtn = document.querySelector('#drawer-toc [data-drawer-close]');
        if (closeBtn) closeBtn.focus();
      }
      return;
    }
  });

  /* ---------- Запуск ---------- */

  applySettings();

  rebuildVisitedSet();

  if (manifest.kind === 'episode' && isEpisodeId(manifest.page)) {
    if (progress.visited.indexOf(manifest.page) === -1) progress.visited.push(manifest.page);
    progress.last = manifest.page;
    rebuildVisitedSet();
    storeSet('progress', progress);
  }

  renderProgress();
  renderBookmarks();

  /* возврат к странице из кэша браузера: перечитываем состояние */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    progress = loadProgress();
    bookmarks = loadBookmarks();
    rebuildVisitedSet();
    renderProgress();
    renderBookmarks();
  });

  /* синхронизация между вкладками */
  window.addEventListener('storage', function (e) {
    if (!e.key || e.key.indexOf(STORE + ':') !== 0) return;
    settings = loadSettings();
    progress = loadProgress();
    bookmarks = loadBookmarks();
    rebuildVisitedSet();
    applySettings();
    renderProgress();
    renderBookmarks();
  });
})();
