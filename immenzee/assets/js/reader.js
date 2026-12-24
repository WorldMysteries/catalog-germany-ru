/* ==========================================================================
   Скрипт чтения — «Иммензее»
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_PREFS = 'immensee_prefs_v1';
  var STORAGE_PROGRESS = 'immensee_progress_v1';
  var STORAGE_BOOKMARKS = 'immensee_bookmarks_v1';
  var STORAGE_QUOTES = 'immensee_quotes_v1';

  var DEFAULT_PREFS = {
    theme: 'paper',
    fontSize: 19,
    lineHeight: 'normal',
    measure: 'standard',
    align: 'left',
    notes: 'visible'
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
      /* Хранилище может быть недоступно */
    }
  }

  function getPrefs() {
    var saved = readJSON(STORAGE_PREFS, {});
    return Object.assign({}, DEFAULT_PREFS, saved);
  }

  function applyPrefs(prefs) {
    var root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-line', prefs.lineHeight);
    root.setAttribute('data-measure', prefs.measure);
    root.setAttribute('data-align', prefs.align);
    root.setAttribute('data-notes', prefs.notes);
    root.style.setProperty('--reader-font-size', prefs.fontSize + 'px');
  }

  function getChapters() {
    return Array.isArray(window.IMMENSEE_CHAPTERS) ? window.IMMENSEE_CHAPTERS : [];
  }

  function findChapter(id) {
    var list = getChapters();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return { item: list[i], index: i };
    }
    return null;
  }

  function getProgress() {
    return readJSON(STORAGE_PROGRESS, { lastChapter: null, chapters: {} });
  }

  function getBookmarks() {
    return readJSON(STORAGE_BOOKMARKS, []);
  }

  function getQuotes() {
    return readJSON(STORAGE_QUOTES, []);
  }

  /* Тихое уведомление */
  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById('reader-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  /* Генерация служебных панелей (настройки, оглавление, цитата, сноска) */
  function mountOverlays() {
    if (document.getElementById('settings-popover')) return;

    var html = '' +
      '<div class="drawer-backdrop" id="drawer-backdrop" aria-hidden="true"></div>' +

      '<div class="settings-popover" id="settings-popover" role="dialog" aria-modal="false" aria-labelledby="settings-title">' +
        '<div class="settings-header">' +
          '<h2 class="settings-title" id="settings-title">Настройки чтения</h2>' +
          '<button type="button" class="icon-close-btn" id="close-settings-btn" aria-label="Закрыть настройки">&times;</button>' +
        '</div>' +

        '<div class="setting-group">' +
          '<div class="setting-label"><span>Оформление</span></div>' +
          '<div class="segmented-control" role="group" aria-label="Цветовая тема">' +
            '<button type="button" class="seg-btn" data-pref-theme="paper" aria-pressed="false">Бумага</button>' +
            '<button type="button" class="seg-btn" data-pref-theme="sepia" aria-pressed="false">Сепия</button>' +
            '<button type="button" class="seg-btn" data-pref-theme="dark" aria-pressed="false">Ночь</button>' +
          '</div>' +
        '</div>' +

        '<div class="setting-group">' +
          '<div class="setting-label"><span>Размер шрифта</span><span class="setting-value" id="pref-font-val">19 px</span></div>' +
          '<div class="font-size-stepper">' +
            '<button type="button" class="step-btn" id="font-dec-btn" aria-label="Уменьшить шрифт">A&minus;</button>' +
            '<div class="font-size-bar" id="font-size-label">Обычный</div>' +
            '<button type="button" class="step-btn" id="font-inc-btn" aria-label="Увеличить шрифт">A+</button>' +
          '</div>' +
        '</div>' +

        '<div class="setting-group">' +
          '<div class="setting-label"><span>Межстрочный интервал</span></div>' +
          '<div class="segmented-control" role="group" aria-label="Межстрочный интервал">' +
            '<button type="button" class="seg-btn" data-pref-line="compact" aria-pressed="false">Плотнее</button>' +
            '<button type="button" class="seg-btn" data-pref-line="normal" aria-pressed="false">Обычный</button>' +
            '<button type="button" class="seg-btn" data-pref-line="relaxed" aria-pressed="false">Шире</button>' +
          '</div>' +
        '</div>' +

        '<div class="setting-group">' +
          '<div class="setting-label"><span>Ширина строки</span></div>' +
          '<div class="segmented-control" role="group" aria-label="Ширина колонки">' +
            '<button type="button" class="seg-btn" data-pref-measure="standard" aria-pressed="false">Классическая</button>' +
            '<button type="button" class="seg-btn" data-pref-measure="wide" aria-pressed="false">Широкая</button>' +
          '</div>' +
        '</div>' +

        '<div class="setting-group">' +
          '<div class="setting-label"><span>Выравнивание</span></div>' +
          '<div class="segmented-control" role="group" aria-label="Выравнивание текста">' +
            '<button type="button" class="seg-btn" data-pref-align="left" aria-pressed="false">По краю</button>' +
            '<button type="button" class="seg-btn" data-pref-align="justify" aria-pressed="false">По ширине</button>' +
          '</div>' +
        '</div>' +

        '<div class="setting-group">' +
          '<div class="setting-label"><span>Примечания на полях</span></div>' +
          '<div class="segmented-control" role="group" aria-label="Показ примечаний">' +
            '<button type="button" class="seg-btn" data-pref-notes="visible" aria-pressed="false">Показывать</button>' +
            '<button type="button" class="seg-btn" data-pref-notes="hidden" aria-pressed="false">Скрывать</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<aside class="toc-drawer" id="toc-drawer" role="dialog" aria-modal="true" aria-labelledby="toc-drawer-title">' +
        '<div class="toc-drawer-header">' +
          '<h2 class="settings-title" id="toc-drawer-title">Оглавление</h2>' +
          '<button type="button" class="icon-close-btn" id="close-toc-btn" aria-label="Закрыть оглавление">&times;</button>' +
        '</div>' +
        '<div class="toc-drawer-body">' +
          '<ul class="drawer-chapter-list" id="drawer-chapter-list"></ul>' +
        '</div>' +
      '</aside>' +

      '<button type="button" class="quote-popover" id="quote-popover">Сохранить цитату</button>' +

      '<div class="footnote-sheet" id="footnote-sheet" role="dialog" aria-live="polite" aria-label="Примечание">' +
        '<div class="footnote-sheet-head">' +
          '<span class="footnote-sheet-label" id="footnote-sheet-label">Примечание</span>' +
          '<button type="button" class="icon-close-btn" id="close-footnote-btn" aria-label="Закрыть примечание">&times;</button>' +
        '</div>' +
        '<p class="footnote-sheet-body" id="footnote-sheet-body"></p>' +
      '</div>' +

      '<div class="toast" id="reader-toast" role="status" aria-live="polite"></div>';

    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    document.body.appendChild(wrap);
  }

  function syncSettingsUI(prefs) {
    document.querySelectorAll('[data-pref-theme]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-pref-theme') === prefs.theme));
    });
    document.querySelectorAll('[data-pref-line]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-pref-line') === prefs.lineHeight));
    });
    document.querySelectorAll('[data-pref-measure]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-pref-measure') === prefs.measure));
    });
    document.querySelectorAll('[data-pref-align]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-pref-align') === prefs.align));
    });
    document.querySelectorAll('[data-pref-notes]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-pref-notes') === prefs.notes));
    });

    var valEl = document.getElementById('pref-font-val');
    var labelEl = document.getElementById('font-size-label');
    var decBtn = document.getElementById('font-dec-btn');
    var incBtn = document.getElementById('font-inc-btn');

    if (valEl) valEl.textContent = prefs.fontSize + ' px';
    if (labelEl) {
      if (prefs.fontSize <= 16) labelEl.textContent = 'Мелкий';
      else if (prefs.fontSize <= 18) labelEl.textContent = 'Компактный';
      else if (prefs.fontSize <= 20) labelEl.textContent = 'Обычный';
      else if (prefs.fontSize <= 22) labelEl.textContent = 'Крупный';
      else labelEl.textContent = 'Очень крупный';
    }
    if (decBtn) decBtn.disabled = prefs.fontSize <= 15;
    if (incBtn) incBtn.disabled = prefs.fontSize >= 24;
  }

  function renderDrawerTOC(currentId) {
    var listEl = document.getElementById('drawer-chapter-list');
    if (!listEl) return;
    var progress = getProgress();
    var chapters = getChapters();
    listEl.innerHTML = '';

    chapters.forEach(function (ch) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'drawer-chapter-link';
      a.href = ch.file;
      if (ch.id === currentId) a.setAttribute('aria-current', 'page');

      var chState = progress.chapters && progress.chapters[ch.id];
      var stateText = '';
      if (chState && chState.completed) stateText = 'прочитано';
      else if (chState && chState.percent > 5) stateText = chState.percent + '%';

      a.innerHTML =
        '<span class="drawer-chapter-num">' + ch.num + '</span>' +
        '<span>' + ch.title + '</span>' +
        '<span class="drawer-chapter-state">' + stateText + '</span>';
      li.appendChild(a);
      listEl.appendChild(li);
    });
  }

  function setupOverlaysAndControls(currentChapterId) {
    var settingsPop = document.getElementById('settings-popover');
    var tocDrawer = document.getElementById('toc-drawer');
    var backdrop = document.getElementById('drawer-backdrop');
    var settingsBtn = document.getElementById('settings-toggle-btn');
    var closeSettingsBtn = document.getElementById('close-settings-btn');
    var closeTocBtn = document.getElementById('close-toc-btn');
    var footnoteSheet = document.getElementById('footnote-sheet');
    var closeFootnoteBtn = document.getElementById('close-footnote-btn');

    function closeAll() {
      if (settingsPop) settingsPop.classList.remove('is-open');
      if (tocDrawer) tocDrawer.classList.remove('is-open');
      if (backdrop) backdrop.classList.remove('is-open');
      if (settingsBtn) settingsBtn.setAttribute('aria-expanded', 'false');
      if (footnoteSheet) footnoteSheet.classList.remove('is-open');
    }

    function toggleSettings() {
      var willOpen = !settingsPop.classList.contains('is-open');
      closeAll();
      if (willOpen) {
        settingsPop.classList.add('is-open');
        if (settingsBtn) settingsBtn.setAttribute('aria-expanded', 'true');
        syncSettingsUI(getPrefs());
      }
    }

    function openTOC() {
      closeAll();
      renderDrawerTOC(currentChapterId);
      if (tocDrawer) tocDrawer.classList.add('is-open');
      if (backdrop) backdrop.classList.add('is-open');
    }

    if (settingsBtn) settingsBtn.addEventListener('click', toggleSettings);
    if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', closeAll);
    if (closeTocBtn) closeTocBtn.addEventListener('click', closeAll);
    if (backdrop) backdrop.addEventListener('click', closeAll);
    if (closeFootnoteBtn) closeFootnoteBtn.addEventListener('click', function () {
      if (footnoteSheet) footnoteSheet.classList.remove('is-open');
    });

    document.querySelectorAll('[data-open-toc]').forEach(function (btn) {
      btn.addEventListener('click', openTOC);
    });

    /* Клик вне окна настроек */
    document.addEventListener('click', function (ev) {
      if (!settingsPop || !settingsPop.classList.contains('is-open')) return;
      if (settingsPop.contains(ev.target)) return;
      if (settingsBtn && settingsBtn.contains(ev.target)) return;
      closeAll();
    });

    /* Изменение настроек */
    function updatePref(patch) {
      var prefs = Object.assign({}, getPrefs(), patch);
      writeJSON(STORAGE_PREFS, prefs);
      applyPrefs(prefs);
      syncSettingsUI(prefs);
    }

    document.querySelectorAll('[data-pref-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        updatePref({ theme: btn.getAttribute('data-pref-theme') });
      });
    });
    document.querySelectorAll('[data-pref-line]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        updatePref({ lineHeight: btn.getAttribute('data-pref-line') });
      });
    });
    document.querySelectorAll('[data-pref-measure]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        updatePref({ measure: btn.getAttribute('data-pref-measure') });
      });
    });
    document.querySelectorAll('[data-pref-align]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        updatePref({ align: btn.getAttribute('data-pref-align') });
      });
    });
    document.querySelectorAll('[data-pref-notes]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        updatePref({ notes: btn.getAttribute('data-pref-notes') });
      });
    });

    var decBtn = document.getElementById('font-dec-btn');
    var incBtn = document.getElementById('font-inc-btn');
    if (decBtn) decBtn.addEventListener('click', function () {
      var p = getPrefs();
      if (p.fontSize > 15) updatePref({ fontSize: p.fontSize - 1 });
    });
    if (incBtn) incBtn.addEventListener('click', function () {
      var p = getPrefs();
      if (p.fontSize < 24) updatePref({ fontSize: p.fontSize + 1 });
    });

    /* Горячие клавиши */
    document.addEventListener('keydown', function (ev) {
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (ev.key === 'Escape') {
        closeAll();
        return;
      }

      if (currentChapterId && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
        var found = findChapter(currentChapterId);
        var chapters = getChapters();
        if (ev.key === 'ArrowLeft' && found && found.index > 0) {
          window.location.href = chapters[found.index - 1].file;
        } else if (ev.key === 'ArrowRight' && found && found.index < chapters.length - 1) {
          window.location.href = chapters[found.index + 1].file;
        } else if (ev.key === 's' || ev.key === 'S' || ev.key === 'ы' || ev.key === 'Ы') {
          ev.preventDefault();
          toggleSettings();
        } else if (ev.key === 'o' || ev.key === 'O' || ev.key === 'щ' || ev.key === 'Щ') {
          ev.preventDefault();
          openTOC();
        }
      }
    });
  }

  /* Прогресс чтения, закладки и цитаты внутри главы */
  function setupChapterPage(chapterId) {
    var found = findChapter(chapterId);
    if (!found) return;
    var chapter = found.item;

    /* Запись последней посещённой главы */
    var progress = getProgress();
    progress.lastChapter = chapter.id;
    progress.chapters = progress.chapters || {};
    if (!progress.chapters[chapter.id]) {
      progress.chapters[chapter.id] = { percent: 0, completed: false };
    }
    writeJSON(STORAGE_PROGRESS, progress);

    /* Индикатор прокрутки */
    var progressBar = document.getElementById('reading-progress-bar');
    var scrollTick = false;

    function updateScrollProgress() {
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 1;
      if (progressBar) {
        progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }

      var pct = Math.round(ratio * 100);
      var currentProg = getProgress();
      currentProg.lastChapter = chapter.id;
      currentProg.chapters = currentProg.chapters || {};
      var prev = currentProg.chapters[chapter.id] || { percent: 0, completed: false };
      var nextPct = Math.max(prev.percent || 0, pct);
      var completed = prev.completed || pct >= 90;
      if (nextPct !== prev.percent || completed !== prev.completed) {
        currentProg.chapters[chapter.id] = {
          percent: completed ? 100 : nextPct,
          completed: completed
        };
        writeJSON(STORAGE_PROGRESS, currentProg);
      }
      scrollTick = false;
    }

    window.addEventListener('scroll', function () {
      if (!scrollTick) {
        scrollTick = true;
        window.requestAnimationFrame(updateScrollProgress);
      }
    }, { passive: true });
    updateScrollProgress();

    /* Кнопки закладок на странице */
    var bookmarkButtons = document.querySelectorAll('[data-toggle-bookmark]');
    function syncBookmarkButtons() {
      var isSaved = getBookmarks().indexOf(chapter.id) !== -1;
      bookmarkButtons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(isSaved));
        btn.textContent = isSaved ? 'В закладках' : 'Добавить закладку';
      });
    }

    bookmarkButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var list = getBookmarks();
        var idx = list.indexOf(chapter.id);
        if (idx === -1) {
          list.unshift(chapter.id);
          writeJSON(STORAGE_BOOKMARKS, list);
          showToast('Глава добавлена в закладки');
        } else {
          list.splice(idx, 1);
          writeJSON(STORAGE_BOOKMARKS, list);
          showToast('Закладка удалена');
        }
        syncBookmarkButtons();
      });
    });
    syncBookmarkButtons();

    /* Примечания на полях и всплывающий лист на мобильных */
    var fnRefs = document.querySelectorAll('.fn-ref');
    var footnoteSheet = document.getElementById('footnote-sheet');
    var sheetLabel = document.getElementById('footnote-sheet-label');
    var sheetBody = document.getElementById('footnote-sheet-body');

    fnRefs.forEach(function (ref) {
      ref.addEventListener('click', function (ev) {
        ev.preventDefault();
        var noteNum = ref.getAttribute('data-note');
        if (!noteNum) return;

        document.querySelectorAll('.is-active').forEach(function (el) {
          el.classList.remove('is-active');
        });
        ref.classList.add('is-active');

        var marginNote = document.getElementById('margin-note-' + noteNum);
        var footItem = document.getElementById('fn-' + noteNum);

        if (window.innerWidth > 1140 && marginNote && document.documentElement.getAttribute('data-notes') !== 'hidden') {
          marginNote.classList.add('is-active');
          marginNote.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else if (footnoteSheet && sheetBody && footItem) {
          sheetLabel.textContent = 'Примечание ' + noteNum;
          sheetBody.textContent = footItem.textContent.trim();
          footnoteSheet.classList.add('is-open');
        } else if (footItem) {
          footItem.classList.add('is-active');
          footItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });

    /* Сохранение выделенной цитаты */
    var proseEl = document.querySelector('.chapter-prose');
    var quoteBtn = document.getElementById('quote-popover');
    var pendingQuote = '';

    function hideQuoteBtn() {
      if (quoteBtn) quoteBtn.classList.remove('is-visible');
    }

    function handleSelection() {
      if (!proseEl || !quoteBtn) return;
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        hideQuoteBtn();
        return;
      }
      var text = sel.toString().replace(/\s+/g, ' ').trim();
      if (text.length < 12 || text.length > 600) {
        hideQuoteBtn();
        return;
      }
      var anchor = sel.anchorNode;
      if (!anchor || !proseEl.contains(anchor.nodeType === 3 ? anchor.parentNode : anchor)) {
        hideQuoteBtn();
        return;
      }

      var rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        hideQuoteBtn();
        return;
      }

      pendingQuote = text;
      var left = Math.min(window.innerWidth - 96, Math.max(96, rect.left + rect.width / 2));
      var top = Math.max(54, rect.top - 10);
      quoteBtn.style.left = left + 'px';
      quoteBtn.style.top = top + 'px';
      quoteBtn.classList.add('is-visible');
    }

    if (proseEl && quoteBtn) {
      document.addEventListener('mouseup', function () {
        setTimeout(handleSelection, 20);
      });
      document.addEventListener('keyup', function () {
        setTimeout(handleSelection, 20);
      });
      window.addEventListener('scroll', hideQuoteBtn, { passive: true });

      quoteBtn.addEventListener('mousedown', function (ev) {
        ev.preventDefault();
      });

      quoteBtn.addEventListener('click', function () {
        if (!pendingQuote) return;
        var quotes = getQuotes();
        quotes.unshift({
          id: 'q_' + Date.now(),
          text: pendingQuote,
          chapterId: chapter.id,
          chapterNum: chapter.num,
          chapterTitle: chapter.title,
          file: chapter.file,
          savedAt: new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
        });
        writeJSON(STORAGE_QUOTES, quotes);
        hideQuoteBtn();
        if (window.getSelection) window.getSelection().removeAllRanges();
        showToast('Цитата сохранена в разделе «Закладки»');
      });
    }
  }

  /* Оживление главной страницы (прогресс, «Продолжить чтение») */
  function setupIndexPage() {
    var progress = getProgress();
    var chapters = getChapters();
    var completedCount = 0;

    chapters.forEach(function (ch) {
      var statusEl = document.querySelector('[data-toc-status="' + ch.id + '"]');
      var state = progress.chapters && progress.chapters[ch.id];
      if (state && state.completed) {
        completedCount += 1;
        if (statusEl) statusEl.textContent = 'прочитано';
      } else if (state && state.percent >= 5) {
        if (statusEl) statusEl.textContent = 'прочитано ' + state.percent + '%';
      }
    });

    var summaryEl = document.getElementById('reading-summary');
    if (summaryEl && completedCount > 0) {
      summaryEl.textContent = 'Прочитано глав: ' + completedCount + ' из ' + chapters.length;
    }

    var continueEl = document.getElementById('continue-reading');
    if (continueEl && progress.lastChapter) {
      var found = findChapter(progress.lastChapter);
      if (found) {
        continueEl.innerHTML = 'Вы остановились на главе ' + found.item.num + ': ' +
          '<a href="' + found.item.file + '">«' + found.item.title + '»</a>';
        continueEl.hidden = false;
      }
    }
  }

  /* Страница закладок и цитат */
  function setupBookmarksPage() {
    var chaptersBox = document.getElementById('saved-chapters-container');
    var quotesBox = document.getElementById('saved-quotes-container');
    var clearBtn = document.getElementById('clear-all-btn');
    var exportBtn = document.getElementById('export-quotes-btn');

    function render() {
      var bookmarks = getBookmarks();
      var quotes = getQuotes();

      if (chaptersBox) {
        if (!bookmarks.length) {
          chaptersBox.innerHTML =
            '<div class="empty-state">У вас пока нет сохранённых закладок. Откройте любую главу и нажмите «Добавить закладку» на поле слева или в конце текста.</div>';
        } else {
          var ul = document.createElement('ul');
          ul.className = 'saved-list';
          bookmarks.forEach(function (id) {
            var found = findChapter(id);
            if (!found) return;
            var ch = found.item;
            var li = document.createElement('li');
            li.className = 'saved-row';
            li.innerHTML =
              '<div>' +
                '<div class="toc-chapter-title"><a href="' + ch.file + '">Глава ' + ch.num + '. ' + ch.title + '</a></div>' +
                '<p class="toc-excerpt">' + ch.excerpt + '</p>' +
              '</div>' +
              '<div class="saved-row-actions">' +
                '<a class="inline-action-btn" href="' + ch.file + '">Открыть</a>' +
                '<button type="button" class="inline-action-btn" data-remove-bm="' + ch.id + '">Удалить</button>' +
              '</div>';
            ul.appendChild(li);
          });
          chaptersBox.innerHTML = '';
          chaptersBox.appendChild(ul);
          chaptersBox.querySelectorAll('[data-remove-bm]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var id = btn.getAttribute('data-remove-bm');
              var next = getBookmarks().filter(function (x) { return x !== id; });
              writeJSON(STORAGE_BOOKMARKS, next);
              render();
              showToast('Закладка удалена');
            });
          });
        }
      }

      if (quotesBox) {
        if (!quotes.length) {
          quotesBox.innerHTML =
            '<div class="empty-state">Выделите любой понравившийся фрагмент текста во время чтения главы — появится кнопка «Сохранить цитату», и строка сохранится здесь.</div>';
        } else {
          var qul = document.createElement('ul');
          qul.className = 'saved-list';
          quotes.forEach(function (q) {
            var li = document.createElement('li');
            li.className = 'saved-row';

            var content = document.createElement('div');
            var p = document.createElement('p');
            p.className = 'saved-quote-text';
            p.textContent = '«' + q.text + '»';

            var meta = document.createElement('div');
            meta.className = 'saved-meta';
            meta.innerHTML = '<a href="' + q.file + '">Глава ' + q.chapterNum + '. ' + q.chapterTitle + '</a> · ' + (q.savedAt || '');

            content.appendChild(p);
            content.appendChild(meta);

            var actions = document.createElement('div');
            actions.className = 'saved-row-actions';

            var copyBtn = document.createElement('button');
            copyBtn.type = 'button';
            copyBtn.className = 'inline-action-btn';
            copyBtn.textContent = 'Копировать';
            copyBtn.addEventListener('click', function () {
              var full = '«' + q.text + '» — Теодор Шторм, «Иммензее» (Глава ' + q.chapterNum + ')';
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(full).then(function () {
                  showToast('Цитата скопирована');
                }).catch(function () {
                  showToast('Не удалось скопировать');
                });
              } else {
                showToast('Копирование не поддерживается браузером');
              }
            });

            var delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'inline-action-btn';
            delBtn.textContent = 'Удалить';
            delBtn.addEventListener('click', function () {
              var next = getQuotes().filter(function (x) { return x.id !== q.id; });
              writeJSON(STORAGE_QUOTES, next);
              render();
              showToast('Цитата удалена');
            });

            actions.appendChild(copyBtn);
            actions.appendChild(delBtn);
            li.appendChild(content);
            li.appendChild(actions);
            qul.appendChild(li);
          });
          quotesBox.innerHTML = '';
          quotesBox.appendChild(qul);
        }
      }

      if (exportBtn) {
        exportBtn.disabled = quotes.length === 0;
      }
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var quotes = getQuotes();
        if (!quotes.length) return;
        var lines = ['Теодор Шторм — «Иммензее». Сохранённые цитаты', ''];
        quotes.forEach(function (q, i) {
          lines.push((i + 1) + '. «' + q.text + '»');
          lines.push('   Глава ' + q.chapterNum + '. ' + q.chapterTitle + ' (' + (q.savedAt || '') + ')');
          lines.push('');
        });
        var blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'immensee-quotes.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Файл с цитатами скачан');
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        writeJSON(STORAGE_BOOKMARKS, []);
        writeJSON(STORAGE_QUOTES, []);
        writeJSON(STORAGE_PROGRESS, { lastChapter: null, chapters: {} });
        render();
        showToast('Закладки, цитаты и прогресс очищены');
      });
    }

    render();
  }

  /* Обработка резервных иллюстраций */
  function setupImageFallbacks() {
    document.querySelectorAll('img[data-fallback]').forEach(function (img) {
      img.addEventListener('error', function () {
        img.style.display = 'none';
        var fb = img.nextElementSibling;
        if (fb && fb.classList.contains('plate-fallback')) {
          fb.style.display = 'flex';
        }
      });
    });
  }

  /* Инициализация */
  document.addEventListener('DOMContentLoaded', function () {
    var prefs = getPrefs();
    applyPrefs(prefs);
    mountOverlays();

    var pageType = document.body.getAttribute('data-page');
    var chapterId = document.body.getAttribute('data-chapter-id') || null;

    setupOverlaysAndControls(chapterId);
    setupImageFallbacks();

    if (pageType === 'chapter' && chapterId) {
      setupChapterPage(chapterId);
    } else if (pageType === 'index') {
      setupIndexPage();
    } else if (pageType === 'bookmarks') {
      setupBookmarksPage();
    }
  });
})();
