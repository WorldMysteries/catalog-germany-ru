/* Duino Elegies — reader interactions & local preferences */
(function () {
  'use strict';

  var STORAGE_KEY = 'duino_elegies_reader_v1';

  var ELEGY_META = {
    '1': { num: 'I', title: 'Первая элегия', url: 'elegia-1.html', place: 'Дуино, январь 1912' },
    '2': { num: 'II', title: 'Вторая элегия', url: 'elegia-2.html', place: 'Дуино, январь 1912' },
    '3': { num: 'III', title: 'Третья элегия', url: 'elegia-3.html', place: 'Дуино — Париж, 1912–1913' },
    '4': { num: 'IV', title: 'Четвёртая элегия', url: 'elegia-4.html', place: 'Мюнхен, ноябрь 1915' },
    '5': { num: 'V', title: 'Пятая элегия', url: 'elegia-5.html', place: 'Мюзо, 14 февраля 1922' },
    '6': { num: 'VI', title: 'Шестая элегия', url: 'elegia-6.html', place: 'Дуино — Мюзо, 1912–1922' },
    '7': { num: 'VII', title: 'Седьмая элегия', url: 'elegia-7.html', place: 'Мюзо, февраль 1922' },
    '8': { num: 'VIII', title: 'Восьмая элегия', url: 'elegia-8.html', place: 'Мюзо, февраль 1922' },
    '9': { num: 'IX', title: 'Девятая элегия', url: 'elegia-9.html', place: 'Дуино — Мюзо, 1912–1922' },
    '10': { num: 'X', title: 'Десятая элегия', url: 'elegia-10.html', place: 'Дуино — Париж — Мюзо, 1912–1922' }
  };

  function defaultState() {
    return {
      theme: 'light',
      fontSize: 17,
      leading: 1.88,
      viewMode: 'ru',
      showNotes: true,
      bookmarks: [],
      visited: [],
      lastElegy: null,
      notes: {}
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed || {});
    } catch (e) {
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota issues silently
    }
  }

  var state = loadState();

  function applyTheme(theme) {
    var root = document.documentElement;
    if (theme === 'sepia' || theme === 'night') {
      root.setAttribute('data-theme', theme);
    } else {
      root.removeAttribute('data-theme');
      theme = 'light';
    }
    state.theme = theme;
    saveState(state);

    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      var active = btn.getAttribute('data-set-theme') === theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function applyTypography() {
    var size = Math.min(24, Math.max(14, Number(state.fontSize) || 17));
    var leading = Math.min(2.25, Math.max(1.5, Number(state.leading) || 1.88));
    state.fontSize = size;
    state.leading = leading;
    document.documentElement.style.setProperty('--reader-size', size + 'px');
    document.documentElement.style.setProperty('--reader-leading', String(leading));
    saveState(state);

    var sizeReadout = document.getElementById('fontSizeReadout');
    if (sizeReadout) {
      sizeReadout.textContent = size + ' px';
    }
  }

  function applyViewMode(mode) {
    var valid = mode === 'de' || mode === 'parallel' ? mode : 'ru';
    state.viewMode = valid;
    saveState(state);

    var layout = document.getElementById('readerLayout');
    if (layout) {
      layout.classList.remove('mode-ru', 'mode-de', 'mode-parallel');
      layout.classList.add('mode-' + valid);
    }

    document.querySelectorAll('[data-view-mode]').forEach(function (btn) {
      var active = btn.getAttribute('data-view-mode') === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function applyNotesVisibility() {
    var layout = document.getElementById('readerLayout');
    if (layout) {
      layout.classList.toggle('notes-hidden', !state.showNotes);
    }
    var btn = document.getElementById('toggleNotesBtn');
    if (btn) {
      btn.classList.toggle('is-active', !!state.showNotes);
      btn.setAttribute('aria-pressed', state.showNotes ? 'true' : 'false');
      btn.textContent = state.showNotes ? 'Примечания: вкл' : 'Примечания: выкл';
    }
  }

  var toastTimer = null;
  function showToast(message) {
    var el = document.getElementById('readerToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'readerToast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
    }, 2200);
  }

  function updateHeaderCta() {
    var cta = document.getElementById('headerReadCta');
    if (!cta || !state.lastElegy || !ELEGY_META[state.lastElegy]) return;
    cta.setAttribute('href', ELEGY_META[state.lastElegy].url);
    cta.textContent = 'Продолжить';
  }

  function initMobileMenu() {
    var toggle = document.getElementById('menuToggle');
    var drawer = document.getElementById('mobileDrawer');
    if (!toggle || !drawer) return;

    toggle.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? 'Закрыть' : 'Меню';
      document.body.style.overflow = open ? 'hidden' : '';
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        drawer.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = 'Меню';
        document.body.style.overflow = '';
      });
    });
  }

  function initProgressBar() {
    var fill = document.getElementById('readingProgressFill');
    if (!fill) return;

    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      fill.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  function initIndexPage() {
    var resumeNote = document.getElementById('resumeNote');
    if (resumeNote && state.lastElegy && ELEGY_META[state.lastElegy]) {
      var info = ELEGY_META[state.lastElegy];
      resumeNote.innerHTML =
        'Вы остановились на <a href="' +
        info.url +
        '">' +
        info.num +
        '. ' +
        info.title +
        '</a> · прочитано ' +
        state.visited.length +
        ' из 10';
      resumeNote.classList.add('is-visible');
    }

    document.querySelectorAll('.toc-row[data-elegy-id]').forEach(function (row) {
      var id = row.getAttribute('data-elegy-id');
      var slot = row.querySelector('.toc-row__status');
      if (!slot) return;
      var flags = [];
      if (state.visited.indexOf(id) !== -1) flags.push('прочитано');
      if (state.bookmarks.indexOf(id) !== -1) flags.push('в закладках');
      slot.textContent = flags.join(' · ');
    });

    var filters = document.querySelectorAll('[data-period-filter]');
    if (!filters.length) return;

    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var period = btn.getAttribute('data-period-filter');
        filters.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        document.querySelectorAll('.toc-row[data-period]').forEach(function (row) {
          var match = period === 'all' || row.getAttribute('data-period') === period;
          row.classList.toggle('is-hidden', !match);
        });
      });
    });
  }

  function initElegyPage() {
    var elegyId = document.body.getAttribute('data-elegy-id');
    if (!elegyId) return;

    state.lastElegy = elegyId;
    if (state.visited.indexOf(elegyId) === -1) {
      state.visited.push(elegyId);
    }
    saveState(state);

    applyViewMode(state.viewMode);
    applyTypography();
    applyNotesVisibility();

    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(btn.getAttribute('data-set-theme'));
      });
    });

    document.querySelectorAll('[data-view-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyViewMode(btn.getAttribute('data-view-mode'));
      });
    });

    var incBtn = document.getElementById('fontIncBtn');
    var decBtn = document.getElementById('fontDecBtn');
    if (incBtn) {
      incBtn.addEventListener('click', function () {
        state.fontSize = Math.min(24, Number(state.fontSize) + 1);
        applyTypography();
      });
    }
    if (decBtn) {
      decBtn.addEventListener('click', function () {
        state.fontSize = Math.max(14, Number(state.fontSize) - 1);
        applyTypography();
      });
    }

    var leadBtn = document.getElementById('leadingToggleBtn');
    if (leadBtn) {
      leadBtn.addEventListener('click', function () {
        state.leading = state.leading > 2.0 ? 1.72 : state.leading > 1.8 ? 2.1 : 1.88;
        applyTypography();
        showToast(
          state.leading > 2.0
            ? 'Увеличенный межстрочный интервал'
            : state.leading < 1.8
              ? 'Плотное чтение'
              : 'Классический интервал'
        );
      });
    }

    var notesBtn = document.getElementById('toggleNotesBtn');
    if (notesBtn) {
      notesBtn.addEventListener('click', function () {
        state.showNotes = !state.showNotes;
        saveState(state);
        applyNotesVisibility();
      });
    }

    var bookmarkBtn = document.getElementById('bookmarkBtn');
    function syncBookmarkBtn() {
      if (!bookmarkBtn) return;
      var saved = state.bookmarks.indexOf(elegyId) !== -1;
      bookmarkBtn.classList.toggle('is-active', saved);
      bookmarkBtn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      bookmarkBtn.textContent = saved ? 'В закладках' : 'Закладка';
    }
    if (bookmarkBtn) {
      syncBookmarkBtn();
      bookmarkBtn.addEventListener('click', function () {
        var idx = state.bookmarks.indexOf(elegyId);
        if (idx === -1) {
          state.bookmarks.push(elegyId);
          showToast('Элегия добавлена в закладки');
        } else {
          state.bookmarks.splice(idx, 1);
          showToast('Элегия удалена из закладок');
        }
        saveState(state);
        syncBookmarkBtn();
      });
    }

    var noteField = document.getElementById('readerNoteField');
    var noteStatus = document.getElementById('readerNoteStatus');
    if (noteField) {
      noteField.value = (state.notes && state.notes[elegyId]) || '';
      var saveTimer = null;
      noteField.addEventListener('input', function () {
        if (noteStatus) noteStatus.textContent = 'Сохранение…';
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          if (!state.notes) state.notes = {};
          var val = noteField.value.trim();
          if (val) {
            state.notes[elegyId] = noteField.value;
          } else {
            delete state.notes[elegyId];
          }
          saveState(state);
          if (noteStatus) noteStatus.textContent = val ? 'Сохранено локально' : 'Пусто';
        }, 350);
      });
    }

    // Keyboard navigation between elegies
    document.addEventListener('keydown', function (event) {
      var tag = (event.target && event.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.key === 'ArrowLeft') {
        var prev = document.getElementById('prevElegyLink');
        if (prev) window.location.href = prev.getAttribute('href');
      } else if (event.key === 'ArrowRight') {
        var next = document.getElementById('nextElegyLink');
        if (next) window.location.href = next.getAttribute('href');
      }
    });
  }

  function initGlossaryPage() {
    var input = document.getElementById('glossarySearch');
    var countEl = document.getElementById('glossaryCount');
    var entries = document.querySelectorAll('.glossary-entry');
    if (!input || !entries.length) return;

    function update() {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      entries.forEach(function (entry) {
        var text = entry.textContent.toLowerCase();
        var match = !q || text.indexOf(q) !== -1;
        entry.classList.toggle('is-hidden', !match);
        if (match) shown++;
      });
      if (countEl) {
        countEl.textContent = 'Показано понятий: ' + shown + ' из ' + entries.length;
      }
    }

    input.addEventListener('input', update);
    update();
  }

  function initBookmarksPage() {
    var container = document.getElementById('bookmarksContainer');
    var notesContainer = document.getElementById('notesContainer');
    var progressText = document.getElementById('progressText');
    var progressFill = document.getElementById('progressFill');
    var clearBtn = document.getElementById('clearProgressBtn');

    if (!container && !notesContainer) return;

    function render() {
      var count = state.visited.length;
      if (progressText) {
        progressText.textContent = 'Прочитано элегий: ' + count + ' из 10';
      }
      if (progressFill) {
        progressFill.style.width = Math.round((count / 10) * 100) + '%';
      }

      if (container) {
        if (!state.bookmarks.length) {
          container.innerHTML =
            '<div class="empty-state">' +
            '<p>Вы ещё не отметили ни одной элегии закладкой.</p>' +
            '<a class="btn-secondary" href="elegia-1.html">Открыть первую элегию</a>' +
            '</div>';
        } else {
          var html = '<div class="saved-list">';
          state.bookmarks
            .slice()
            .sort(function (a, b) {
              return Number(a) - Number(b);
            })
            .forEach(function (id) {
              var info = ELEGY_META[id];
              if (!info) return;
              html +=
                '<div class="saved-item">' +
                '<div>' +
                '<h3><a href="' +
                info.url +
                '">' +
                info.num +
                '. ' +
                info.title +
                '</a></h3>' +
                '<p>' +
                info.place +
                '</p>' +
                '</div>' +
                '<button class="tool-btn" type="button" data-remove-bookmark="' +
                id +
                '">Убрать</button>' +
                '</div>';
            });
          html += '</div>';
          container.innerHTML = html;

          container.querySelectorAll('[data-remove-bookmark]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var rid = btn.getAttribute('data-remove-bookmark');
              state.bookmarks = state.bookmarks.filter(function (x) {
                return x !== rid;
              });
              saveState(state);
              render();
              showToast('Закладка удалена');
            });
          });
        }
      }

      if (notesContainer) {
        var keys = Object.keys(state.notes || {}).filter(function (k) {
          return ELEGY_META[k] && String(state.notes[k]).trim().length > 0;
        });
        if (!keys.length) {
          notesContainer.innerHTML =
            '<div class="empty-state">' +
            '<p>Личных пометок пока нет. Их можно оставлять в конце каждой элегии.</p>' +
            '</div>';
        } else {
          var nhtml = '<div class="saved-list">';
          keys
            .sort(function (a, b) {
              return Number(a) - Number(b);
            })
            .forEach(function (id) {
              var info = ELEGY_META[id];
              var div = document.createElement('div');
              div.textContent = state.notes[id];
              var safeText = div.innerHTML.replace(/\n/g, '<br>');
              nhtml +=
                '<div class="saved-item">' +
                '<div>' +
                '<h3><a href="' +
                info.url +
                '">' +
                info.num +
                '. ' +
                info.title +
                '</a></h3>' +
                '<p>' +
                safeText +
                '</p>' +
                '</div>' +
                '<button class="tool-btn" type="button" data-remove-note="' +
                id +
                '">Удалить</button>' +
                '</div>';
            });
          nhtml += '</div>';
          notesContainer.innerHTML = nhtml;

          notesContainer.querySelectorAll('[data-remove-note]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var rid = btn.getAttribute('data-remove-note');
              delete state.notes[rid];
              saveState(state);
              render();
              showToast('Заметка удалена');
            });
          });
        }
      }
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state = defaultState();
        applyTheme('light');
        saveState(state);
        render();
        showToast('Прогресс и закладки очищены');
      });
    }

    document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(btn.getAttribute('data-set-theme'));
      });
    });

    render();
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(state.theme);
    updateHeaderCta();
    initMobileMenu();
    initProgressBar();
    initIndexPage();
    initElegyPage();
    initGlossaryPage();
    initBookmarksPage();
  });
})();
