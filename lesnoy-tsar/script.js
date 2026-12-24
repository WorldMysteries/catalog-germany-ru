(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var STORAGE_KEY = 'lesnoy-car:v1';
  var FS_STEPS = [0.9, 1, 1.08, 1.16, 1.24];

  var PAGES = [
    { slug: 'noch',       file: 'noch.html',       part: 'reading', num: 'I',    nav: 'Ночь и всадник',   title: 'Ночь и всадник' },
    { slug: 'zhukovsky',  file: 'zhukovsky.html',  part: 'reading', num: 'II',   nav: 'Лесной царь',       title: 'Лесной царь' },
    { slug: 'original',   file: 'original.html',   part: 'reading', num: 'III',  nav: 'Erlkönig',          title: 'Erlkönig' },
    { slug: 'perevody',   file: 'perevody.html',   part: 'reading', num: 'IV',   nav: 'Другие голоса',     title: 'Другие голоса' },
    { slug: 'razbor',     file: 'razbor.html',     part: 'after',   num: 'V',    nav: 'Кто кого слышит',   title: 'Кто кого слышит' },
    { slug: 'golosa',     file: 'golosa.html',     part: 'after',   num: 'VI',   nav: 'Четыре голоса',     title: 'Четыре голоса' },
    { slug: 'eho',        file: 'eho.html',        part: 'after',   num: 'VII',  nav: 'Эхо',               title: 'Эхо' },
    { slug: 'posleslovie',file: 'posleslovie.html',part: 'after',   num: 'VIII', nav: 'Послесловие',       title: 'Послесловие' }
  ];

  PAGES.forEach(function (page, index) { page.order = index; });

  var PAGE_BY_SLUG = {};
  var PAGE_BY_FILE = {};
  PAGES.forEach(function (page) {
    PAGE_BY_SLUG[page.slug] = page;
    PAGE_BY_FILE[page.file] = page;
  });

  var root = document.documentElement;
  var body = document.body;
  var currentSlug = body.getAttribute('data-page');
  var currentPage = currentSlug ? PAGE_BY_SLUG[currentSlug] || null : null;
  var isHome = body.classList.contains('is-home');
  var toastEl = null;

  /* ---------- состояние ---------- */

  var state = loadState();

  function loadState() {
    var raw = {};
    try {
      raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') || {};
    } catch (error) {
      raw = {};
    }

    var themeFromDom = root.getAttribute('data-theme');
    var themes = ['day', 'sepia', 'night'];
    var theme = themes.indexOf(raw.theme) !== -1 ? raw.theme : (themes.indexOf(themeFromDom) !== -1 ? themeFromDom : 'day');
    var fontStep = typeof raw.fontStep === 'number' && isFinite(raw.fontStep) ? Math.round(raw.fontStep) : 1;
    fontStep = Math.max(0, Math.min(FS_STEPS.length - 1, fontStep));

    return {
      theme: theme,
      fontStep: fontStep,
      read: raw.read && typeof raw.read === 'object' ? raw.read : {},
      bookmarks: raw.bookmarks && typeof raw.bookmarks === 'object' ? raw.bookmarks : {},
      last: raw.last && typeof raw.last === 'object' && raw.last.slug ? raw.last : null
    };
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) { /* хранилище недоступно — читальня продолжит работать без сохранения */ }
  }

  /* ---------- тема и шрифт ---------- */

  function applyTheme(theme, save) {
    if (['day', 'sepia', 'night'].indexOf(theme) === -1) theme = 'day';
    root.setAttribute('data-theme', theme);
    state.theme = theme;
    document.querySelectorAll('[data-theme-btn]').forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-theme-btn') === theme ? 'true' : 'false');
    });
    if (save) persist();
  }

  function applyFont(step, save) {
    step = Math.max(0, Math.min(FS_STEPS.length - 1, step));
    state.fontStep = step;
    root.style.setProperty('--fs', String(FS_STEPS[step]));
    document.querySelectorAll('[data-font-label]').forEach(function (label) {
      label.textContent = Math.round(FS_STEPS[step] * 100) + '%';
    });
    document.querySelectorAll('[data-font="down"]').forEach(function (button) {
      button.disabled = step === 0;
    });
    document.querySelectorAll('[data-font="up"]').forEach(function (button) {
      button.disabled = step === FS_STEPS.length - 1;
    });
    if (save) persist();
  }

  function initThemeAndFont() {
    applyTheme(state.theme, false);
    applyFont(state.fontStep, false);

    document.addEventListener('click', function (event) {
      var themeButton = event.target.closest('[data-theme-btn]');
      if (themeButton) {
        applyTheme(themeButton.getAttribute('data-theme-btn'), true);
        return;
      }
      var fontButton = event.target.closest('[data-font]');
      if (fontButton) {
        var direction = fontButton.getAttribute('data-font') === 'down' ? -1 : 1;
        applyFont(state.fontStep + direction, true);
      }
    });
  }

  /* ---------- всплывающая настройка ---------- */

  function closeSettings() {
    document.querySelectorAll('[data-reader-settings].is-open').forEach(function (wrap) {
      wrap.classList.remove('is-open');
      var toggle = wrap.querySelector('[data-settings-toggle]');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  }

  function initSettings() {
    document.querySelectorAll('[data-settings-toggle]').forEach(function (toggle) {
      toggle.addEventListener('click', function (event) {
        event.stopPropagation();
        var wrap = toggle.closest('[data-reader-settings]');
        if (!wrap) return;
        var willOpen = !wrap.classList.contains('is-open');
        closeSettings();
        if (willOpen) {
          wrap.classList.add('is-open');
          toggle.setAttribute('aria-expanded', 'true');
        }
      });
    });

    document.addEventListener('click', function (event) {
      if (!event.target.closest('[data-reader-settings]')) closeSettings();
    });
  }

  /* ---------- боковое содержание ---------- */

  function initMenu() {
    var toggles = Array.prototype.slice.call(document.querySelectorAll('[data-menu-toggle]'));
    if (!toggles.length) return;

    function openMenu() {
      root.classList.add('nav-open');
      toggles.forEach(function (button) { button.setAttribute('aria-expanded', 'true'); });
      var closeButton = document.querySelector('[data-menu-close]');
      if (closeButton) {
        window.setTimeout(function () { closeButton.focus({ preventScroll: true }); }, 80);
      }
    }

    function closeMenu(restoreFocus) {
      if (!root.classList.contains('nav-open')) return;
      root.classList.remove('nav-open');
      toggles.forEach(function (button) { button.setAttribute('aria-expanded', 'false'); });
      if (restoreFocus && toggles[0]) toggles[0].focus({ preventScroll: true });
    }

    toggles.forEach(function (toggle) {
      toggle.addEventListener('click', function () {
        if (root.classList.contains('nav-open')) closeMenu(true);
        else openMenu();
      });
    });

    document.querySelectorAll('[data-menu-close], [data-scrim]').forEach(function (element) {
      element.addEventListener('click', function () { closeMenu(true); });
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1179) closeMenu(false);
    });
  }

  /* ---------- навигация и переходы ---------- */

  function renderNav() {
    var host = document.querySelector('[data-chapter-nav]');
    if (!host) return;

    var groups = [
      { key: 'reading', label: 'Читать' },
      { key: 'after', label: 'После чтения' }
    ];

    host.innerHTML = groups.map(function (group) {
      var items = PAGES.filter(function (page) { return page.part === group.key; }).map(function (page) {
        var current = page.slug === currentSlug;
        var read = !!state.read[page.slug];
        return '<li><a class="side-link' + (read ? ' is-read' : '') + '" href="' + page.file + '"' +
          (current ? ' aria-current="page"' : '') + '>' +
          '<span class="side-link__num" aria-hidden="true">' + page.num + '</span>' +
          '<span class="side-link__text">' + page.nav + '</span>' +
          (read ? '<span class="side-link__check" aria-hidden="true">✓</span>' : '') +
          '</a></li>';
      }).join('');

      return '<div class="side-group">' +
        '<p class="side-group__title">' + group.label + '</p>' +
        '<ol class="side-list">' + items + '</ol>' +
        '</div>';
    }).join('');
  }

  function renderPager() {
    var host = document.getElementById('pager');
    if (!host || !currentPage) return;

    var order = currentPage.order;
    var previous = order > 0 ? PAGES[order - 1] : null;
    var next = order < PAGES.length - 1 ? PAGES[order + 1] : null;
    var html = '';

    if (previous) {
      html += '<a class="pager__link pager__link--prev" href="' + previous.file + '">' +
        '<span class="pager__label">← Назад</span>' +
        '<span class="pager__title">' + previous.title + '</span></a>';
    } else {
      html += '<a class="pager__link pager__link--prev" href="index.html">' +
        '<span class="pager__label">← Назад</span>' +
        '<span class="pager__title">Оглавление издания</span></a>';
    }

    if (next) {
      html += '<a class="pager__link pager__link--next" href="' + next.file + '">' +
        '<span class="pager__label">Далее →</span>' +
        '<span class="pager__title">' + next.title + '</span></a>';
    } else {
      html += '<a class="pager__link pager__link--next" href="index.html">' +
        '<span class="pager__label">Далее →</span>' +
        '<span class="pager__title">Оглавление издания</span></a>';
    }

    host.innerHTML = html;
  }

  /* ---------- прогресс и прочитанное ---------- */

  function readCount() {
    return PAGES.filter(function (page) { return !!state.read[page.slug]; }).length;
  }

  function updateProgressUI() {
    var count = readCount();
    var total = PAGES.length;
    var percent = Math.round((count / total) * 100);

    document.querySelectorAll('[data-read-count]').forEach(function (element) {
      element.textContent = String(count);
    });
    document.querySelectorAll('[data-read-total]').forEach(function (element) {
      element.textContent = String(total);
    });
    document.querySelectorAll('[data-progress-meter]').forEach(function (element) {
      element.style.width = percent + '%';
    });
  }

  function updateHomeCards() {
    document.querySelectorAll('[data-page-id]').forEach(function (card) {
      var slug = card.getAttribute('data-page-id');
      var isRead = !!state.read[slug];
      var marked = !!state.bookmarks[slug];
      card.classList.toggle('is-read', isRead);

      var status = card.querySelector('.toc-card__state');
      if (status) {
        var bits = [];
        if (isRead) bits.push('прочитано');
        if (marked) bits.push('в закладках');
        status.textContent = bits.join(' · ');
      }
    });
  }

  var resumeFlag = false;

  function initProgress() {
    var bar = document.getElementById('progressBar');
    var isContent = !!currentPage;
    var ticking = false;
    var lastSaved = 0;
    var autoMarked = isContent ? !!state.read[currentSlug] : true;

    var topButton = null;
    if (!isHome) {
      topButton = document.createElement('button');
      topButton.type = 'button';
      topButton.className = 'to-top';
      topButton.setAttribute('aria-label', 'Наверх');
      topButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
      document.body.appendChild(topButton);
      topButton.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    function update() {
      ticking = false;

      var scrollable = Math.max(1, (document.documentElement.scrollHeight || body.scrollHeight) - window.innerHeight);
      var y = window.pageYOffset || root.scrollTop || body.scrollTop || 0;
      var ratio = Math.min(1, Math.max(0, y / scrollable));

      if (bar) bar.style.transform = 'scaleX(' + ratio + ')';

      if (topButton) {
        topButton.classList.toggle('is-visible', y > 720);
      }

      if (!isContent) return;

      if (!autoMarked && ratio >= 0.88) {
        autoMarked = true;
        state.read[currentSlug] = true;
        persist();
        updateProgressUI();
      }

      if (ratio > 0.02) {
        state.last = {
          slug: currentSlug,
          file: currentPage.file,
          title: currentPage.title,
          ratio: Math.round(ratio * 1000) / 1000,
          at: Date.now()
        };
        var now = Date.now();
        if (now - lastSaved > 600) {
          lastSaved = now;
          persist();
        }
      }
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });

    if (isContent) {
      window.addEventListener('pagehide', persist);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') persist();
      });
    }

    update();
  }

  function initResume() {
    if (!currentPage || location.hash !== '#continue') return;
    if (!state.last || state.last.slug !== currentSlug) return;

    var targetRatio = Math.min(0.98, Math.max(0, Number(state.last.ratio) || 0));
    var done = false;

    function go() {
      if (done) return;
      done = true;
      var scrollable = Math.max(1, (document.documentElement.scrollHeight || body.scrollHeight) - window.innerHeight);
      window.scrollTo({ top: Math.round(scrollable * targetRatio), behavior: 'smooth' });
      resumeFlag = true;
      try {
        window.history.replaceState(null, '', location.pathname + location.search);
      } catch (error) {
        /* локальная копия может запрещать переписывать адрес — это не мешает чтению */
      }
    }

    if (document.readyState === 'complete') {
      window.setTimeout(go, 450);
    } else {
      window.addEventListener('load', function () { window.setTimeout(go, 450); }, { once: true });
      window.setTimeout(function () {
        if (document.readyState === 'complete') go();
      }, 1400);
    }
  }

  function initResumeButton() {
    if (!isHome) return;
    var button = document.getElementById('resumeBtn');
    if (!button) return;

    var last = state.last;
    var page = last ? PAGE_BY_SLUG[last.slug] : null;
    var ratio = last ? Number(last.ratio) || 0 : 0;

    if (!page || ratio <= 0.02 || ratio >= 0.985) return;

    button.href = page.file + '#continue';
    button.hidden = false;
    var label = button.querySelector('span');
    if (label) label.textContent = page.title + ' · ' + Math.round(ratio * 100) + '%';
  }

  /* ---------- закладки ---------- */

  function isBookmarked(slug) {
    return !!slug && Object.prototype.hasOwnProperty.call(state.bookmarks, slug);
  }

  function updateBookmarkButtons() {
    var active = isBookmarked(currentSlug);
    document.querySelectorAll('[data-bookmark-toggle]').forEach(function (button) {
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      button.setAttribute('aria-label', active ? 'Убрать страницу из закладок' : 'Добавить страницу в закладки');
      button.setAttribute('title', active ? 'Убрать из закладок' : 'В закладки');
    });
  }

  function renderBookmarks() {
    var entries = Object.keys(state.bookmarks).map(function (slug) {
      var page = PAGE_BY_SLUG[slug];
      var saved = state.bookmarks[slug] || {};
      return {
        slug: slug,
        file: saved.file || (page ? page.file : 'index.html'),
        title: saved.title || (page ? page.title : slug),
        order: page ? page.order : 99
      };
    }).sort(function (a, b) { return a.order - b.order; });

    document.querySelectorAll('[data-bookmarks-list], [data-bookmarks-home]').forEach(function (host) {
      if (!entries.length) {
        host.innerHTML = '<p class="bookmark-empty">Закладок пока нет. Отметьте страницу, к которой хотите вернуться.</p>';
        return;
      }

      host.innerHTML = '<ul class="bookmarks-list">' + entries.map(function (entry) {
        return '<li class="bookmark-item">' +
          '<a href="' + entry.file + '">' + entry.title + '</a>' +
          '<button class="bookmark-remove" type="button" data-remove-bookmark="' + entry.slug + '" aria-label="Удалить закладку: ' + entry.title + '">×</button>' +
          '</li>';
      }).join('') + '</ul>';
    });
  }

  function initBookmarks() {
    document.addEventListener('click', function (event) {
      var toggle = event.target.closest('[data-bookmark-toggle]');
      if (toggle) {
        if (!currentPage) return;
        if (isBookmarked(currentSlug)) {
          delete state.bookmarks[currentSlug];
          showToast('Закладка снята');
        } else {
          state.bookmarks[currentSlug] = {
            file: currentPage.file,
            title: currentPage.title,
            num: currentPage.num
          };
          showToast('Страница добавлена в закладки');
        }
        persist();
        updateBookmarkButtons();
        renderBookmarks();
        updateHomeCards();
        return;
      }

      var remove = event.target.closest('[data-remove-bookmark]');
      if (remove) {
        var slug = remove.getAttribute('data-remove-bookmark');
        if (slug && state.bookmarks[slug]) {
          delete state.bookmarks[slug];
          persist();
          updateBookmarkButtons();
          renderBookmarks();
          updateHomeCards();
          showToast('Закладка снята');
        }
      }
    });
  }

  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  /* ---------- время чтения ---------- */

  function plural(number, forms) {
    var n = Math.abs(number) % 100;
    var n1 = n % 10;
    if (n > 10 && n < 20) return forms[2];
    if (n1 > 1 && n1 < 5) return forms[1];
    if (n1 === 1) return forms[0];
    return forms[2];
  }

  function initReadingTimes() {
    var blocks = document.querySelectorAll('.js-reading');
    if (!blocks.length) return;

    var text = Array.prototype.map.call(blocks, function (block) { return block.textContent || ''; }).join(' ');
    var words = text.trim().split(/\s+/).filter(function (word) {
      return /[0-9A-Za-zА-Яа-яЁёІіЇїЄє]/.test(word);
    }).length;

    var minutes = Math.max(1, Math.round(words / 165));
    var label = '≈ ' + minutes + ' ' + plural(minutes, ['минута', 'минуты', 'минут']);

    document.querySelectorAll('[data-readtime]').forEach(function (element) {
      element.textContent = label;
    });
  }

  /* ---------- иллюстрации: мягкая деградация ---------- */

  function initImages() {
    document.querySelectorAll('img.js-img').forEach(function (image) {
      function markMissing() {
        var figure = image.closest('figure');
        if (figure) figure.classList.add('is-missing');
      }
      image.addEventListener('error', markMissing);
      if (image.complete && image.naturalWidth === 0) markMissing();
    });
  }

  /* ---------- вкладки ---------- */

  function initTabs() {
    document.querySelectorAll('[data-tabs]').forEach(function (tabsRoot) {
      var tabs = Array.prototype.slice.call(tabsRoot.querySelectorAll('[role="tab"]'));
      var panels = Array.prototype.slice.call(tabsRoot.querySelectorAll('[role="tabpanel"]'));
      if (!tabs.length || !panels.length) return;

      function activate(name, focusTab) {
        tabs.forEach(function (tab) {
          var selected = tab.getAttribute('data-tab') === name;
          tab.setAttribute('aria-selected', selected ? 'true' : 'false');
          tab.tabIndex = selected ? 0 : -1;
          if (selected && focusTab) tab.focus();
        });
        panels.forEach(function (panel) {
          panel.hidden = panel.getAttribute('data-panel') !== name;
        });
      }

      tabs.forEach(function (tab, index) {
        tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;

        tab.addEventListener('click', function () {
          activate(tab.getAttribute('data-tab'), false);
        });

        tab.addEventListener('keydown', function (event) {
          var nextIndex = index;
          if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
          else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
          else if (event.key === 'Home') nextIndex = 0;
          else if (event.key === 'End') nextIndex = tabs.length - 1;
          else return;

          event.preventDefault();
          activate(tabs[nextIndex].getAttribute('data-tab'), true);
        });
      });

      var initial = tabs.filter(function (tab) { return tab.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
      activate(initial.getAttribute('data-tab'), false);

      var hash = (location.hash || '').replace('#', '');
      var hashTab = tabs.filter(function (tab) { return tab.getAttribute('data-tab') === hash; })[0];
      if (hashTab) {
        activate(hashTab.getAttribute('data-tab'), false);
        window.setTimeout(function () {
          tabsRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 260);
      }
    });
  }

  /* ---------- подстрочник ---------- */

  function initInterlinear() {
    var button = document.querySelector('[data-interlinear-toggle]');
    if (!button) return;

    var target = document.querySelector(button.getAttribute('data-target') || '#interlinear');
    if (!target) return;

    var label = button.querySelector('[data-toggle-label]');

    function setOpen(open) {
      target.classList.toggle('is-open', open);
      button.setAttribute('aria-pressed', open ? 'true' : 'false');
      if (label) label.textContent = open ? 'Скрыть подстрочник' : 'Показать подстрочник';
    }

    setOpen(false);
    button.addEventListener('click', function () {
      setOpen(!target.classList.contains('is-open'));
    });
  }

  /* ---------- голоса в переводе ---------- */

  function initVoices() {
    var button = document.querySelector('[data-voices-toggle]');
    if (!button) return;

    var poem = document.querySelector(button.getAttribute('data-target') || '#zhukovskyPoem');
    var legend = document.querySelector('[data-voices-legend]');
    if (!poem) return;

    var label = button.querySelector('[data-toggle-label]');

    function setOn(on) {
      poem.classList.toggle('voices-on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (label) label.textContent = on ? 'Скрыть голоса' : 'Показать голоса';
      if (legend) legend.classList.toggle('is-visible', on);
    }

    setOn(false);
    button.addEventListener('click', function () {
      setOn(!poem.classList.contains('voices-on'));
    });
  }

  /* ---------- чтение вслух ---------- */

  function initSpeak() {
    var speakButtons = Array.prototype.slice.call(document.querySelectorAll('[data-speak]'));
    if (!speakButtons.length) return;

    var synth = window.speechSynthesis;
    if (!synth || typeof window.SpeechSynthesisUtterance === 'undefined') {
      speakButtons.forEach(function (button) { button.hidden = true; });
      return;
    }

    var active = null;

    function reset(button) {
      if (!button) return;
      button.classList.remove('is-speaking');
      button.setAttribute('aria-pressed', 'false');
      var label = button.querySelector('[data-speak-label]');
      if (label) label.textContent = button.getAttribute('data-idle-label') || 'Слушать';
    }

    speakButtons.forEach(function (button) {
      var label = button.querySelector('[data-speak-label]');
      if (!button.getAttribute('data-idle-label')) {
        button.setAttribute('data-idle-label', label ? label.textContent : 'Слушать');
      }
      button.hidden = false;
      button.setAttribute('aria-pressed', 'false');

      button.addEventListener('click', function () {
        if (active === button) {
          try { synth.cancel(); } catch (error) {}
          reset(button);
          active = null;
          return;
        }

        if (active) {
          var previous = active;
          try { synth.cancel(); } catch (error) {}
          reset(previous);
          active = null;
        }

        var target = document.querySelector(button.getAttribute('data-speak-target') || '');
        if (!target) return;

        var lines = Array.prototype.slice.call(target.querySelectorAll('.line__text, .gline__text')).map(function (node) {
          return (node.textContent || '').trim();
        }).filter(Boolean);

        if (!lines.length) return;

        var utterance = new window.SpeechSynthesisUtterance(lines.join(' '));
        utterance.lang = button.getAttribute('data-lang') || 'ru-RU';
        utterance.rate = 0.92;

        try {
          var voices = synth.getVoices ? synth.getVoices() : [];
          var lang = utterance.lang.replace('_', '-').toLowerCase();
          var base = lang.slice(0, 2);
          var voice = voices.filter(function (item) {
            return item.lang && item.lang.replace('_', '-').toLowerCase() === lang;
          })[0] || voices.filter(function (item) {
            return item.lang && item.lang.replace('_', '-').toLowerCase().indexOf(base) === 0;
          })[0];
          if (voice) utterance.voice = voice;
        } catch (error) { /* голос по умолчанию */ }

        utterance.onend = function () {
          if (active === button) {
            reset(button);
            active = null;
          }
        };

        utterance.onerror = function () {
          if (active === button) {
            reset(button);
            active = null;
          }
        };

        active = button;
        button.classList.add('is-speaking');
        button.setAttribute('aria-pressed', 'true');

        var currentLabel = button.querySelector('[data-speak-label]');
        if (currentLabel) currentLabel.textContent = 'Остановить';

        try {
          synth.cancel();
          synth.speak(utterance);
        } catch (error) {
          reset(button);
          active = null;
        }
      });
    });

    window.addEventListener('pagehide', function () {
      try { synth.cancel(); } catch (error) {}
    });
  }

  /* ---------- запуск ---------- */

  initThemeAndFont();
  initSettings();
  initImages();
  renderNav();
  renderPager();
  initMenu();
  initBookmarks();

  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-menu-toggle]') || event.target.closest('[data-menu-close]') || event.target.closest('[data-scrim]')) return;
    if (window.innerWidth <= 1179 && root.classList.contains('nav-open') && !event.target.closest('#sidebar')) {
      root.classList.remove('nav-open');
      document.querySelectorAll('[data-menu-toggle]').forEach(function (button) {
        button.setAttribute('aria-expanded', 'false');
      });
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    closeSettings();
    if (root.classList.contains('nav-open')) {
      root.classList.remove('nav-open');
      var toggles = document.querySelectorAll('[data-menu-toggle]');
      toggles.forEach(function (button) { button.setAttribute('aria-expanded', 'false'); });
      if (toggles[0]) toggles[0].focus({ preventScroll: true });
    }
  });

  updateBookmarkButtons();
  renderBookmarks();
  initReadingTimes();
  initTabs();
  initInterlinear();
  initVoices();
  initSpeak();

  updateProgressUI();
  updateHomeCards();
  initResumeButton();
  initResume();
  initProgress();
})();
