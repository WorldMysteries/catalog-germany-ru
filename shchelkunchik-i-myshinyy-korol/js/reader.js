/* ==========================================================================
   Э. Т. А. Гофман — «Щелкунчик и Мышиный король»
   Интерактивные возможности чтения (сохранение в браузере, без сервера)
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEYS = {
    prefs: 'nutcracker_reader_prefs_v1',
    progress: 'nutcracker_reader_progress_v1',
    read: 'nutcracker_reader_read_v1',
    bookmarks: 'nutcracker_reader_bookmarks_v1'
  };

  var DEFAULT_PREFS = {
    theme: 'light',      // light | sepia | dark
    font: 'lora',        // lora | cormorant | sans
    size: 19,            // 15..26 px
    leading: 'normal',   // tight | normal | loose
    width: 'normal',     // narrow | normal | wide
    align: 'left',       // left | justify
    indent: 'none'       // none | book
  };

  var LEADING_MAP = { tight: '1.56', normal: '1.82', loose: '2.08' };
  var WIDTH_MAP = { narrow: '54ch', normal: '66ch', wide: '78ch' };
  var FONT_MAP = {
    lora: "'Lora', Georgia, 'Times New Roman', serif",
    cormorant: "'Cormorant Garamond', Georgia, 'Times New Roman', serif",
    sans: "'PT Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
  };

  function safeReadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWriteJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* Хранилище недоступно */
    }
  }

  function getPrefs() {
    var saved = safeReadJSON(STORAGE_KEYS.prefs, {});
    return Object.assign({}, DEFAULT_PREFS, saved);
  }

  function applyPrefs(prefs) {
    var root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.style.setProperty('--reader-size', prefs.size + 'px');
    root.style.setProperty('--reader-leading', LEADING_MAP[prefs.leading] || '1.82');
    root.style.setProperty('--reader-measure', WIDTH_MAP[prefs.width] || '66ch');
    root.style.setProperty('--reader-font', FONT_MAP[prefs.font] || FONT_MAP.lora);
    root.style.setProperty('--reader-align', prefs.align === 'justify' ? 'justify' : 'left');
    root.style.setProperty('--reader-indent', prefs.indent === 'book' ? '1.6em' : '0em');
    syncPrefControls(prefs);
  }

  function saveAndApplyPrefs(next) {
    var merged = Object.assign({}, getPrefs(), next);
    safeWriteJSON(STORAGE_KEYS.prefs, merged);
    applyPrefs(merged);
  }

  function syncPrefControls(prefs) {
    var sizeEl = document.querySelector('[data-pref-size-value]');
    if (sizeEl) sizeEl.textContent = prefs.size + ' пт';

    ['theme', 'font', 'leading', 'width', 'align', 'indent'].forEach(function (group) {
      var btns = document.querySelectorAll('[data-pref-' + group + ']');
      btns.forEach(function (btn) {
        var val = btn.getAttribute('data-pref-' + group);
        var active = val === prefs[group];
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    });
  }

  function getReadMap() {
    return safeReadJSON(STORAGE_KEYS.read, {});
  }

  function getBookmarks() {
    return safeReadJSON(STORAGE_KEYS.bookmarks, []);
  }

  function showToast(msg) {
    var toast = document.getElementById('reader-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'reader-toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  /* ----------------------------------------------------------------------
     Выдвижные панели и модальные окна
     ---------------------------------------------------------------------- */
  var activeLayer = null;

  function ensureBackdrop() {
    var bd = document.getElementById('reader-backdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'reader-backdrop';
      bd.className = 'backdrop';
      bd.addEventListener('click', closeAllLayers);
      document.body.appendChild(bd);
    }
    return bd;
  }

  function closeAllLayers() {
    document.querySelectorAll('.drawer.is-open, .search-modal.is-open').forEach(function (el) {
      el.classList.remove('is-open');
    });
    var bd = document.getElementById('reader-backdrop');
    if (bd) bd.classList.remove('is-open');
    var fnPop = document.getElementById('footnote-popover');
    if (fnPop) fnPop.classList.remove('is-open');
    activeLayer = null;
  }

  function openLayer(el) {
    if (!el) return;
    closeAllLayers();
    ensureBackdrop().classList.add('is-open');
    el.classList.add('is-open');
    activeLayer = el;
    var input = el.querySelector('input[type="search"]');
    if (input) setTimeout(function () { input.focus(); }, 60);
  }

  /* Панель настроек чтения (создаётся динамически, чтобы все .html оставались чистыми) */
  function buildSettingsDrawer() {
    var existing = document.getElementById('settings-drawer');
    if (existing) return existing;

    var drawer = document.createElement('aside');
    drawer.id = 'settings-drawer';
    drawer.className = 'drawer drawer--right';
    drawer.setAttribute('aria-label', 'Настройки чтения');
    drawer.innerHTML = [
      '<div class="drawer__header">',
      '  <h2 class="drawer__title">Настройки чтения</h2>',
      '  <button type="button" class="drawer__close" data-close-layer aria-label="Закрыть">&times;</button>',
      '</div>',
      '<div class="drawer__body">',
      '  <div class="pref-group">',
      '    <span class="pref-label">Оттенок бумаги</span>',
      '    <div class="segmented" role="group" aria-label="Оттенок бумаги">',
      '      <button type="button" class="segmented__btn" data-pref-theme="light">Бумага</button>',
      '      <button type="button" class="segmented__btn" data-pref-theme="sepia">Сепия</button>',
      '      <button type="button" class="segmented__btn" data-pref-theme="dark">Ночь</button>',
      '    </div>',
      '  </div>',
      '  <div class="pref-group">',
      '    <span class="pref-label">Размер шрифта</span>',
      '    <div class="size-stepper">',
      '      <button type="button" class="size-stepper__btn" data-size-step="-1" aria-label="Уменьшить шрифт">A−</button>',
      '      <span class="size-stepper__val" data-pref-size-value>19 пт</span>',
      '      <button type="button" class="size-stepper__btn" data-size-step="1" aria-label="Увеличить шрифт">A+</button>',
      '    </div>',
      '  </div>',
      '  <div class="pref-group">',
      '    <span class="pref-label">Гарнитура</span>',
      '    <div class="segmented" role="group" aria-label="Гарнитура">',
      '      <button type="button" class="segmented__btn" data-pref-font="lora">Лора</button>',
      '      <button type="button" class="segmented__btn" data-pref-font="cormorant">Антиква</button>',
      '      <button type="button" class="segmented__btn" data-pref-font="sans">Гротеск</button>',
      '    </div>',
      '  </div>',
      '  <div class="pref-group">',
      '    <span class="pref-label">Межстрочный интервал</span>',
      '    <div class="segmented" role="group" aria-label="Межстрочный интервал">',
      '      <button type="button" class="segmented__btn" data-pref-leading="tight">Плотно</button>',
      '      <button type="button" class="segmented__btn" data-pref-leading="normal">Обычно</button>',
      '      <button type="button" class="segmented__btn" data-pref-leading="loose">Свободно</button>',
      '    </div>',
      '  </div>',
      '  <div class="pref-group">',
      '    <span class="pref-label">Ширина строки</span>',
      '    <div class="segmented" role="group" aria-label="Ширина строки">',
      '      <button type="button" class="segmented__btn" data-pref-width="narrow">Узкая</button>',
      '      <button type="button" class="segmented__btn" data-pref-width="normal">Обычная</button>',
      '      <button type="button" class="segmented__btn" data-pref-width="wide">Широкая</button>',
      '    </div>',
      '  </div>',
      '  <div class="pref-group">',
      '    <span class="pref-label">Выравнивание и абзац</span>',
      '    <div class="segmented segmented--two" style="margin-bottom:8px" role="group" aria-label="Выравнивание">',
      '      <button type="button" class="segmented__btn" data-pref-align="left">По левому краю</button>',
      '      <button type="button" class="segmented__btn" data-pref-align="justify">По ширине</button>',
      '    </div>',
      '    <div class="segmented segmented--two" role="group" aria-label="Красная строка">',
      '      <button type="button" class="segmented__btn" data-pref-indent="none">Без отступа</button>',
      '      <button type="button" class="segmented__btn" data-pref-indent="book">Красная строка</button>',
      '    </div>',
      '  </div>',
      '  <div class="pref-group">',
      '    <button type="button" class="btn btn--secondary" style="width:100%" data-reset-prefs>Вернуть исходный вид</button>',
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(drawer);

    drawer.addEventListener('click', function (e) {
      var target = e.target.closest('button');
      if (!target) return;
      if (target.hasAttribute('data-close-layer')) {
        closeAllLayers();
        return;
      }
      if (target.hasAttribute('data-reset-prefs')) {
        safeWriteJSON(STORAGE_KEYS.prefs, DEFAULT_PREFS);
        applyPrefs(DEFAULT_PREFS);
        showToast('Настройки сброшены');
        return;
      }
      if (target.hasAttribute('data-size-step')) {
        var step = parseInt(target.getAttribute('data-size-step'), 10);
        var cur = getPrefs().size;
        var next = Math.max(15, Math.min(26, cur + step));
        saveAndApplyPrefs({ size: next });
        return;
      }
      ['theme', 'font', 'leading', 'width', 'align', 'indent'].forEach(function (group) {
        var attr = 'data-pref-' + group;
        if (target.hasAttribute(attr)) {
          var patch = {};
          patch[group] = target.getAttribute(attr);
          saveAndApplyPrefs(patch);
        }
      });
    });

    syncPrefControls(getPrefs());
    return drawer;
  }

  /* Выдвижное оглавление глав */
  function buildTocDrawer() {
    var existing = document.getElementById('toc-drawer');
    if (existing) return existing;

    var drawer = document.createElement('aside');
    drawer.id = 'toc-drawer';
    drawer.className = 'drawer drawer--left';
    drawer.setAttribute('aria-label', 'Оглавление книги');

    var chapters = window.BOOK_CHAPTERS || [];
    var currentFile = (location.pathname.split('/').pop() || 'index.html');
    var readMap = getReadMap();

    var itemsHtml = chapters.map(function (ch) {
      var isCurrent = currentFile === ch.file;
      var done = readMap[ch.num] ? '<span class="drawer-toc__done">прочитано</span>' : '';
      return '<li><a href="' + ch.file + '"' + (isCurrent ? ' aria-current="page"' : '') + '>' +
        '<span class="drawer-toc__num">' + ch.roman + '</span>' +
        '<span>' + ch.title + '</span>' +
        done + '</a></li>';
    }).join('');

    drawer.innerHTML = [
      '<div class="drawer__header">',
      '  <h2 class="drawer__title">Оглавление</h2>',
      '  <button type="button" class="drawer__close" data-close-layer aria-label="Закрыть">&times;</button>',
      '</div>',
      '<div class="drawer__body">',
      '  <ul class="drawer-toc">' + itemsHtml + '</ul>',
      '</div>'
    ].join('\n');

    document.body.appendChild(drawer);
    drawer.querySelector('[data-close-layer]').addEventListener('click', closeAllLayers);
    return drawer;
  }

  /* Мобильное меню навигации */
  function buildMobileMenuDrawer() {
    var existing = document.getElementById('mobile-menu-drawer');
    if (existing) return existing;

    var currentFile = (location.pathname.split('/').pop() || 'index.html');
    var links = [
      { href: 'index.html', label: 'Оглавление' },
      { href: 'characters.html', label: 'Персонажи' },
      { href: 'gallery.html', label: 'Иллюстрации' },
      { href: 'notes.html', label: 'Примечания' },
      { href: 'bookmarks.html', label: 'Закладки' },
      { href: 'about.html', label: 'О книге' }
    ];

    var drawer = document.createElement('aside');
    drawer.id = 'mobile-menu-drawer';
    drawer.className = 'drawer drawer--right';
    drawer.setAttribute('aria-label', 'Разделы издания');
    drawer.innerHTML = [
      '<div class="drawer__header">',
      '  <h2 class="drawer__title">Разделы</h2>',
      '  <button type="button" class="drawer__close" data-close-layer aria-label="Закрыть">&times;</button>',
      '</div>',
      '<div class="drawer__body">',
      '  <ul class="mobile-nav-list">' +
      links.map(function (l) {
        var cur = currentFile === l.href ? ' aria-current="page"' : '';
        return '<li><a href="' + l.href + '"' + cur + '>' + l.label + '</a></li>';
      }).join('') +
      '  </ul>',
      '  <div style="margin-top:24px">',
      '    <button type="button" class="btn btn--secondary" style="width:100%" data-open-settings>Настройки чтения</button>',
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(drawer);
    drawer.querySelector('[data-close-layer]').addEventListener('click', closeAllLayers);
    drawer.querySelector('[data-open-settings]').addEventListener('click', function () {
      openLayer(buildSettingsDrawer());
    });
    return drawer;
  }

  /* Модальное окно поиска по главам */
  function buildSearchModal() {
    var existing = document.getElementById('search-modal');
    if (existing) return existing;

    var modal = document.createElement('div');
    modal.id = 'search-modal';
    modal.className = 'search-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Поиск по главам');
    modal.innerHTML = [
      '<div class="search-modal__top">',
      '  <input type="search" class="search-modal__input" placeholder="Найти главу, героя или событие… (например: Пирлипат, битва, марципан)" aria-label="Поиск по книге">',
      '  <button type="button" class="drawer__close" data-close-layer aria-label="Закрыть">&times;</button>',
      '</div>',
      '<div class="search-modal__results" id="search-modal-results"></div>'
    ].join('\n');

    document.body.appendChild(modal);
    modal.querySelector('[data-close-layer]').addEventListener('click', closeAllLayers);

    var input = modal.querySelector('input');
    var resultsEl = modal.querySelector('#search-modal-results');

    function renderResults(q) {
      var chapters = window.BOOK_CHAPTERS || [];
      var query = (q || '').trim().toLowerCase();
      var matches = query
        ? chapters.filter(function (ch) {
            return (ch.title + ' ' + ch.excerpt + ' ' + ch.keywords + ' ' + ch.roman).toLowerCase().indexOf(query) !== -1;
          })
        : chapters;

      if (!matches.length) {
        resultsEl.innerHTML = '<div class="search-empty">По вашему запросу ничего не найдено. Попробуйте другое слово.</div>';
        return;
      }

      resultsEl.innerHTML = matches.map(function (ch) {
        return '<a class="search-result" href="' + ch.file + '">' +
          '<div class="search-result__title">Глава ' + ch.roman + '. ' + ch.title + '</div>' +
          '<div class="search-result__snippet">' + ch.excerpt + '</div>' +
          '</a>';
      }).join('');
    }

    input.addEventListener('input', function () {
      renderResults(input.value);
    });
    renderResults('');
    return modal;
  }

  /* ----------------------------------------------------------------------
     Лайтбокс для иллюстраций
     ---------------------------------------------------------------------- */
  function openLightbox(src, caption) {
    var lb = document.getElementById('reader-lightbox');
    if (!lb) {
      lb = document.createElement('div');
      lb.id = 'reader-lightbox';
      lb.className = 'lightbox';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.innerHTML = [
        '<button type="button" class="lightbox__close" aria-label="Закрыть">&times;</button>',
        '<img class="lightbox__img" src="" alt="">',
        '<div class="lightbox__caption"></div>'
      ].join('\n');
      lb.addEventListener('click', function (e) {
        if (e.target === lb || e.target.closest('.lightbox__close')) {
          lb.classList.remove('is-open');
        }
      });
      document.body.appendChild(lb);
    }
    var img = lb.querySelector('.lightbox__img');
    img.src = src;
    img.alt = caption || '';
    lb.querySelector('.lightbox__caption').textContent = caption || '';
    lb.classList.add('is-open');
  }

  /* ----------------------------------------------------------------------
     Всплывающие сноски
     ---------------------------------------------------------------------- */
  function initFootnotes() {
    var refs = document.querySelectorAll('.fn-ref');
    if (!refs.length) return;

    var pop = document.createElement('div');
    pop.id = 'footnote-popover';
    pop.className = 'footnote-popover';
    pop.setAttribute('role', 'dialog');
    pop.innerHTML = [
      '<div class="footnote-popover__head">',
      '  <span id="fn-pop-title">Примечание</span>',
      '  <button type="button" class="footnote-popover__close" aria-label="Закрыть">&times;</button>',
      '</div>',
      '<div id="fn-pop-body"></div>'
    ].join('\n');
    document.body.appendChild(pop);

    pop.querySelector('.footnote-popover__close').addEventListener('click', function () {
      pop.classList.remove('is-open');
    });

    refs.forEach(function (ref) {
      ref.addEventListener('click', function (e) {
        var href = ref.getAttribute('href');
        if (!href || href.charAt(0) !== '#') return;
        var noteEl = document.getElementById(href.slice(1));
        if (!noteEl) return;
        e.preventDefault();

        var clone = noteEl.cloneNode(true);
        clone.querySelectorAll('.fn-back').forEach(function (a) { a.remove(); });
        document.getElementById('fn-pop-title').textContent = 'Примечание ' + ref.textContent.replace(/[^\d]/g, '');
        document.getElementById('fn-pop-body').innerHTML = clone.innerHTML;

        var rect = ref.getBoundingClientRect();
        pop.classList.add('is-open');
        var top = rect.bottom + 10;
        var left = rect.left - 12;
        if (left + 340 > window.innerWidth - 16) left = window.innerWidth - 356;
        if (left < 16) left = 16;
        if (top + pop.offsetHeight > window.innerHeight - 16) {
          top = Math.max(16, rect.top - pop.offsetHeight - 10);
        }
        pop.style.top = top + 'px';
        pop.style.left = left + 'px';
      });
    });

    document.addEventListener('click', function (e) {
      if (!pop.classList.contains('is-open')) return;
      if (!e.target.closest('.footnote-popover') && !e.target.closest('.fn-ref')) {
        pop.classList.remove('is-open');
      }
    });
  }

  /* ----------------------------------------------------------------------
     Глава: прогресс, сохранение позиции, закладка, отметка прочитанного
     ---------------------------------------------------------------------- */
  function initChapterPage() {
    var body = document.body;
    var chapterNum = parseInt(body.getAttribute('data-chapter'), 10);
    if (!chapterNum) return;

    var chapterTitle = body.getAttribute('data-chapter-title') || '';
    var fileName = 'chapter-' + String(chapterNum).padStart(2, '0') + '.html';

    // Сохраняем последнюю открытую главу
    var progress = safeReadJSON(STORAGE_KEYS.progress, {});
    var lastScroll = progress[chapterNum] && progress[chapterNum].scroll ? progress[chapterNum].scroll : 0;
    progress.lastChapter = chapterNum;
    progress.lastFile = fileName;
    progress.lastTitle = chapterTitle;
    progress.updatedAt = Date.now();
    safeWriteJSON(STORAGE_KEYS.progress, progress);

    // Восстановление прокрутки, если пользователь возвращается
    if (lastScroll > 200 && !location.hash) {
      setTimeout(function () {
        window.scrollTo({ top: lastScroll, behavior: 'auto' });
      }, 40);
    }

    // Полоса прогресса вверху + сохранение прокрутки
    var fill = document.querySelector('.reading-progress__fill');
    var saveTimer = null;

    function updateProgress() {
      var scrollTop = window.scrollY || document.documentElement.scrollTop;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 100;
      if (fill) fill.style.width = pct.toFixed(1) + '%';

      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        var cur = safeReadJSON(STORAGE_KEYS.progress, {});
        cur[chapterNum] = { scroll: Math.round(scrollTop), pct: Math.round(pct) };
        cur.lastChapter = chapterNum;
        cur.lastFile = fileName;
        cur.lastTitle = chapterTitle;
        cur.updatedAt = Date.now();
        safeWriteJSON(STORAGE_KEYS.progress, cur);
      }, 280);
    }

    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    // Кнопка закладки
    var bmBtns = document.querySelectorAll('[data-toggle-bookmark]');
    function syncBookmarkBtn() {
      var list = getBookmarks();
      var exists = list.some(function (b) { return b.num === chapterNum; });
      bmBtns.forEach(function (btn) {
        btn.classList.toggle('is-active', exists);
        btn.setAttribute('aria-pressed', exists ? 'true' : 'false');
        var label = btn.querySelector('[data-bm-label]');
        if (label) label.textContent = exists ? 'В закладках' : 'В закладки';
      });
    }

    bmBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var list = getBookmarks();
        var idx = list.findIndex(function (b) { return b.num === chapterNum; });
        if (idx >= 0) {
          list.splice(idx, 1);
          showToast('Закладка снята');
        } else {
          list.push({
            num: chapterNum,
            title: chapterTitle,
            file: fileName,
            date: new Date().toLocaleDateString('ru-RU')
          });
          list.sort(function (a, b) { return a.num - b.num; });
          showToast('Глава добавлена в закладки');
        }
        safeWriteJSON(STORAGE_KEYS.bookmarks, list);
        syncBookmarkBtn();
      });
    });
    syncBookmarkBtn();

    // Отметка «Прочитано»
    var readBtns = document.querySelectorAll('[data-toggle-read]');
    function syncReadBtn() {
      var map = getReadMap();
      var done = !!map[chapterNum];
      readBtns.forEach(function (btn) {
        btn.classList.toggle('is-active', done);
        btn.setAttribute('aria-pressed', done ? 'true' : 'false');
        btn.textContent = done ? 'Прочитано' : 'Отметить прочитанной';
      });
    }

    readBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var map = getReadMap();
        if (map[chapterNum]) {
          delete map[chapterNum];
          showToast('Отметка снята');
        } else {
          map[chapterNum] = Date.now();
          showToast('Глава отмечена прочитанной');
        }
        safeWriteJSON(STORAGE_KEYS.read, map);
        syncReadBtn();
      });
    });
    syncReadBtn();

    // Клавиши ← / → для перелистывания глав
    var prevLink = document.querySelector('[data-prev-chapter]');
    var nextLink = document.querySelector('[data-next-chapter]');
    document.addEventListener('keydown', function (e) {
      if (activeLayer) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft' && prevLink && prevLink.href) {
        location.href = prevLink.href;
      } else if (e.key === 'ArrowRight' && nextLink && nextLink.href) {
        location.href = nextLink.href;
      }
    });
  }

  /* ----------------------------------------------------------------------
     Главная страница: прогресс и «Продолжить чтение»
     ---------------------------------------------------------------------- */
  function initHomePage() {
    var tocList = document.querySelector('[data-home-toc]');
    if (!tocList) return;

    var readMap = getReadMap();
    var progress = safeReadJSON(STORAGE_KEYS.progress, {});
    var readCount = 0;

    tocList.querySelectorAll('[data-toc-chapter]').forEach(function (item) {
      var num = parseInt(item.getAttribute('data-toc-chapter'), 10);
      var statusEl = item.querySelector('.toc-status');
      if (readMap[num]) {
        readCount++;
        if (statusEl) statusEl.textContent = 'прочитано';
      } else if (progress[num] && progress[num].pct > 8) {
        if (statusEl) statusEl.textContent = progress[num].pct + '%';
      }
    });

    var countEl = document.getElementById('toc-read-count');
    var fillEl = document.getElementById('toc-progress-fill');
    var total = (window.BOOK_CHAPTERS || []).length || 14;
    if (countEl) countEl.textContent = readCount + ' из ' + total + ' глав';
    if (fillEl) fillEl.style.width = Math.round((readCount / total) * 100) + '%';

    var resumeStrip = document.getElementById('resume-strip');
    if (resumeStrip && progress.lastChapter && progress.lastFile) {
      var titleSpan = document.getElementById('resume-title');
      var linkEl = document.getElementById('resume-link');
      if (titleSpan) titleSpan.textContent = 'Глава ' + progress.lastChapter + '. ' + (progress.lastTitle || '');
      if (linkEl) linkEl.href = progress.lastFile;
      resumeStrip.classList.add('is-visible');
    }
  }

  /* ----------------------------------------------------------------------
     Страница «Примечания и словарь» — поиск и вкладки
     ---------------------------------------------------------------------- */
  function initNotesPage() {
    var input = document.getElementById('glossary-search');
    var tabs = document.querySelectorAll('[data-glossary-cat]');
    var items = document.querySelectorAll('.glossary-item');
    if (!items.length) return;

    var activeCat = 'all';

    function filter() {
      var q = input ? input.value.trim().toLowerCase() : '';
      items.forEach(function (item) {
        var cat = item.getAttribute('data-cat') || '';
        var text = item.textContent.toLowerCase();
        var catOk = activeCat === 'all' || cat === activeCat;
        var qOk = !q || text.indexOf(q) !== -1;
        item.classList.toggle('is-hidden', !(catOk && qOk));
      });
    }

    if (input) input.addEventListener('input', filter);
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        activeCat = tab.getAttribute('data-glossary-cat');
        tabs.forEach(function (t) { t.classList.toggle('is-active', t === tab); });
        filter();
      });
    });
  }

  /* ----------------------------------------------------------------------
     Страница «Закладки и прогресс»
     ---------------------------------------------------------------------- */
  function initBookmarksPage() {
    var bmContainer = document.getElementById('bookmarks-list');
    var readSummary = document.getElementById('reading-summary');
    var resetBtn = document.getElementById('reset-reading-data');
    if (!bmContainer) return;

    function render() {
      var bookmarks = getBookmarks();
      var readMap = getReadMap();
      var chapters = window.BOOK_CHAPTERS || [];
      var readNums = Object.keys(readMap).map(Number).filter(Boolean);

      if (readSummary) {
        readSummary.textContent = 'Прочитано ' + readNums.length + ' из ' + chapters.length + ' глав.';
      }

      if (!bookmarks.length) {
        bmContainer.innerHTML = [
          '<div class="empty-state">',
          '  <h3 class="empty-state__title">Закладок пока нет</h3>',
          '  <p class="empty-state__desc">Во время чтения любой главы нажмите «В закладки», чтобы быстро возвращаться к любимым местам сказки.</p>',
          '  <a href="chapter-01.html" class="btn btn--primary">Открыть главу I</a>',
          '</div>'
        ].join('\n');
        return;
      }

      bmContainer.innerHTML = bookmarks.map(function (bm) {
        return '<div class="bookmark-row">' +
          '<div>' +
          '  <a class="bookmark-row__title" href="' + bm.file + '">Глава ' + bm.num + '. ' + bm.title + '</a>' +
          '  <div class="bookmark-row__meta">Добавлено ' + (bm.date || '') + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:10px;align-items:center">' +
          '  <a class="btn btn--secondary" href="' + bm.file + '">Перейти</a>' +
          '  <button type="button" class="btn btn--subtle" data-remove-bm="' + bm.num + '">Удалить</button>' +
          '</div>' +
          '</div>';
      }).join('');

      bmContainer.querySelectorAll('[data-remove-bm]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var num = parseInt(btn.getAttribute('data-remove-bm'), 10);
          var next = getBookmarks().filter(function (b) { return b.num !== num; });
          safeWriteJSON(STORAGE_KEYS.bookmarks, next);
          render();
          showToast('Закладка удалена');
        });
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        localStorage.removeItem(STORAGE_KEYS.bookmarks);
        localStorage.removeItem(STORAGE_KEYS.read);
        localStorage.removeItem(STORAGE_KEYS.progress);
        render();
        showToast('История чтения очищена');
      });
    }

    render();
  }

  /* ----------------------------------------------------------------------
     Инициализация всех глобальных кнопок и горячих клавиш
     ---------------------------------------------------------------------- */
  function initGlobalActions() {
    document.querySelectorAll('[data-open-settings]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openLayer(buildSettingsDrawer());
      });
    });

    document.querySelectorAll('[data-open-toc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openLayer(buildTocDrawer());
      });
    });

    document.querySelectorAll('[data-open-search]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openLayer(buildSearchModal());
      });
    });

    document.querySelectorAll('[data-open-mobile-menu]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openLayer(buildMobileMenuDrawer());
      });
    });

    document.querySelectorAll('[data-quick-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var order = ['light', 'sepia', 'dark'];
        var cur = getPrefs().theme;
        var next = order[(order.indexOf(cur) + 1) % order.length];
        saveAndApplyPrefs({ theme: next });
        var labels = { light: 'Бумага', sepia: 'Сепия', dark: 'Ночь' };
        showToast('Тема: ' + labels[next]);
      });
    });

    document.querySelectorAll('[data-print-chapter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.print();
      });
    });

    // Лайтбокс для всех иллюстраций с data-lightbox
    document.querySelectorAll('[data-lightbox]').forEach(function (el) {
      el.addEventListener('click', function () {
        var img = el.querySelector('img');
        if (!img) return;
        openLightbox(img.currentSrc || img.src, el.getAttribute('data-caption') || img.alt);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAllLayers();
        var lb = document.getElementById('reader-lightbox');
        if (lb) lb.classList.remove('is-open');
      }
      if ((e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) &&
          e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        openLayer(buildSearchModal());
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyPrefs(getPrefs());
    initGlobalActions();
    initFootnotes();
    initChapterPage();
    initHomePage();
    initNotesPage();
    initBookmarksPage();
  });
})();
