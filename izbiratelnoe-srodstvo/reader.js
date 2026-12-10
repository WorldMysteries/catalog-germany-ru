/* ==========================================================================
   И. В. Гёте — «Избирательное сродство» (1809)
   Интерактивные возможности для чтения (без сторонних библиотек)
   ========================================================================== */

(function () {
  'use strict';

  const KEYS = {
    prefs: 'wv_prefs_v1',
    read: 'wv_read_v1',
    bookmarks: 'wv_bookmarks_v1',
    last: 'wv_last_v1',
    scroll: 'wv_scroll_v1'
  };

  const FONT_SIZES = [15.5, 17, 18.5, 20.5, 22.5];
  const TOTAL_CHAPTERS = 36;

  const DEFAULT_PREFS = {
    theme: 'paper',
    sizeIdx: 2,
    font: 'literata',
    lh: 'normal',
    width: 'medium'
  };

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeWrite(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {
      /* локальное хранилище недоступно */
    }
  }

  function escapeText(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function formatDate(ts) {
    try {
      return new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit'
      }).format(new Date(ts));
    } catch (_) {
      return '';
    }
  }

  /* ---- Уведомления ---- */
  let toastEl = null;
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-show');
    }, 2400);
  }

  /* ---- Настройки чтения ---- */
  let prefs = Object.assign({}, DEFAULT_PREFS, safeRead(KEYS.prefs, {}));
  if (typeof prefs.sizeIdx !== 'number' || prefs.sizeIdx < 0 || prefs.sizeIdx >= FONT_SIZES.length) {
    prefs.sizeIdx = DEFAULT_PREFS.sizeIdx;
  }

  function applyPrefs() {
    const root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-font', prefs.font);
    root.setAttribute('data-lh', prefs.lh);
    root.setAttribute('data-width', prefs.width);
    const px = FONT_SIZES[prefs.sizeIdx] || 18.5;
    root.style.setProperty('--reader-size', px + 'px');

    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      const active = btn.getAttribute('data-set-theme') === prefs.theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    document.querySelectorAll('[data-set-font]').forEach((btn) => {
      const active = btn.getAttribute('data-set-font') === prefs.font;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    document.querySelectorAll('[data-set-lh]').forEach((btn) => {
      const active = btn.getAttribute('data-set-lh') === prefs.lh;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    document.querySelectorAll('[data-set-width]').forEach((btn) => {
      const active = btn.getAttribute('data-set-width') === prefs.width;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const sizeLabel = document.getElementById('size-value');
    if (sizeLabel) sizeLabel.textContent = Math.round(px) + ' px';

    document.querySelectorAll('.size-stepper__pip').forEach((pip, i) => {
      pip.classList.toggle('is-active', i <= prefs.sizeIdx);
    });

    const decBtn = document.getElementById('font-dec');
    const incBtn = document.getElementById('font-inc');
    if (decBtn) decBtn.disabled = prefs.sizeIdx <= 0;
    if (incBtn) incBtn.disabled = prefs.sizeIdx >= FONT_SIZES.length - 1;
  }

  function savePrefs() {
    safeWrite(KEYS.prefs, prefs);
    applyPrefs();
  }

  /* ---- Состояние прочитанных глав и закладок ---- */
  function getReadMap() {
    return safeRead(KEYS.read, {});
  }

  function setRead(slug, state) {
    const map = getReadMap();
    if (state) {
      map[slug] = Date.now();
    } else {
      delete map[slug];
    }
    safeWrite(KEYS.read, map);
    return map;
  }

  function getBookmarks() {
    const list = safeRead(KEYS.bookmarks, []);
    return Array.isArray(list) ? list : [];
  }

  function saveBookmarks(list) {
    safeWrite(KEYS.bookmarks, list);
    updateBookmarkBadge();
  }

  function updateBookmarkBadge() {
    const count = getBookmarks().length;
    document.querySelectorAll('[data-bm-count]').forEach((el) => {
      el.setAttribute('data-count', String(count));
      el.textContent = count > 0 ? String(count) : '';
    });
  }

  function countReadChapters() {
    const map = getReadMap();
    const index = window.WV_INDEX;
    if (index && Array.isArray(index.chapters)) {
      return index.chapters.filter((ch) => Boolean(map[ch.file])).length;
    }
    return Object.keys(map).filter((k) => k.startsWith('chast-')).length;
  }

  /* ---- Поповер настроек, боковое оглавление и поиск ---- */
  const backdrop = document.createElement('div');
  backdrop.className = 'backdrop';
  document.body.appendChild(backdrop);

  const settingsPopover = document.createElement('div');
  settingsPopover.className = 'settings-popover';
  settingsPopover.id = 'settings-popover';
  settingsPopover.setAttribute('role', 'dialog');
  settingsPopover.setAttribute('aria-label', 'Настройки чтения');
  settingsPopover.innerHTML = [
    '<div class="settings-group">',
    '  <div class="settings-label"><span>Тема оформления</span></div>',
    '  <div class="seg-control">',
    '    <button type="button" class="seg-btn" data-set-theme="paper"><span class="theme-swatch theme-swatch--paper"></span>Бумага</button>',
    '    <button type="button" class="seg-btn" data-set-theme="sepia"><span class="theme-swatch theme-swatch--sepia"></span>Сепия</button>',
    '    <button type="button" class="seg-btn" data-set-theme="night"><span class="theme-swatch theme-swatch--night"></span>Ночь</button>',
    '  </div>',
    '</div>',
    '<div class="settings-group">',
    '  <div class="settings-label"><span>Размер шрифта</span><span class="settings-label__val" id="size-value">19 px</span></div>',
    '  <div class="size-stepper">',
    '    <button type="button" class="seg-btn" id="font-dec" aria-label="Уменьшить шрифт">A−</button>',
    '    <div class="size-stepper__bar" aria-hidden="true">',
    '      <span class="size-stepper__pip"></span>',
    '      <span class="size-stepper__pip"></span>',
    '      <span class="size-stepper__pip"></span>',
    '      <span class="size-stepper__pip"></span>',
    '      <span class="size-stepper__pip"></span>',
    '    </div>',
    '    <button type="button" class="seg-btn" id="font-inc" aria-label="Увеличить шрифт">A+</button>',
    '  </div>',
    '</div>',
    '<div class="settings-group">',
    '  <div class="settings-label"><span>Гарнитура</span></div>',
    '  <div class="seg-control">',
    '    <button type="button" class="seg-btn" data-set-font="literata">Книжная</button>',
    '    <button type="button" class="seg-btn" data-set-font="classic">Классика</button>',
    '    <button type="button" class="seg-btn" data-set-font="sans">Гротеск</button>',
    '  </div>',
    '</div>',
    '<div class="settings-group">',
    '  <div class="settings-label"><span>Интервал строк</span></div>',
    '  <div class="seg-control">',
    '    <button type="button" class="seg-btn" data-set-lh="compact">Плотнее</button>',
    '    <button type="button" class="seg-btn" data-set-lh="normal">Обычный</button>',
    '    <button type="button" class="seg-btn" data-set-lh="spacious">Свободно</button>',
    '  </div>',
    '</div>',
    '<div class="settings-group">',
    '  <div class="settings-label"><span>Ширина полосы</span></div>',
    '  <div class="seg-control">',
    '    <button type="button" class="seg-btn" data-set-width="narrow">Узкая</button>',
    '    <button type="button" class="seg-btn" data-set-width="medium">Средняя</button>',
    '    <button type="button" class="seg-btn" data-set-width="wide">Широкая</button>',
    '  </div>',
    '</div>',
    '<button type="button" class="settings-reset" id="settings-reset">Сбросить настройки чтения</button>'
  ].join('\n');
  document.body.appendChild(settingsPopover);

  const tocDrawer = document.createElement('aside');
  tocDrawer.className = 'toc-drawer';
  tocDrawer.id = 'toc-drawer';
  tocDrawer.setAttribute('aria-label', 'Быстрое оглавление');
  tocDrawer.setAttribute('aria-hidden', 'true');
  tocDrawer.innerHTML = [
    '<div class="toc-drawer__head">',
    '  <h2 class="toc-drawer__title">Содержание книги</h2>',
    '  <button type="button" class="icon-btn" id="drawer-close" aria-label="Закрыть оглавление">',
    '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    '  </button>',
    '</div>',
    '<div class="toc-drawer__body" id="drawer-body"></div>'
  ].join('\n');
  document.body.appendChild(tocDrawer);

  const searchModal = document.createElement('div');
  searchModal.className = 'search-modal';
  searchModal.id = 'search-modal';
  searchModal.setAttribute('role', 'dialog');
  searchModal.setAttribute('aria-modal', 'true');
  searchModal.setAttribute('aria-label', 'Поиск по изданию');
  searchModal.innerHTML = [
    '<div class="search-modal__head">',
    '  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="color:var(--ink-muted);flex-shrink:0"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    '  <input type="search" class="search-modal__input" id="search-input" placeholder="Поиск по главам, героям, цитатам и дневнику…" autocomplete="off" />',
    '  <button type="button" class="icon-btn" id="search-close" aria-label="Закрыть поиск">',
    '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    '  </button>',
    '</div>',
    '<div class="search-modal__body" id="search-results">',
    '  <div class="search-hint">Введите слово или имя — например: «бокал», «платаны», «Митлер», «маятник», «астры».</div>',
    '</div>'
  ].join('\n');
  document.body.appendChild(searchModal);

  const noteModal = document.createElement('div');
  noteModal.className = 'note-modal';
  noteModal.id = 'note-modal';
  noteModal.setAttribute('role', 'dialog');
  noteModal.setAttribute('aria-modal', 'true');
  noteModal.setAttribute('aria-label', 'Закладка на фрагмент');
  noteModal.innerHTML = [
    '<h3>Закладка на полях</h3>',
    '<p class="note-modal__quote" id="note-quote"></p>',
    '<textarea id="note-input" placeholder="Короткая заметка для себя (необязательно)…"></textarea>',
    '<div class="note-modal__actions">',
    '  <button type="button" class="btn btn--sm" id="note-remove" style="margin-right:auto;display:none">Удалить</button>',
    '  <button type="button" class="btn btn--sm" id="note-cancel">Отмена</button>',
    '  <button type="button" class="btn btn--sm btn--primary" id="note-save">Сохранить</button>',
    '</div>'
  ].join('\n');
  document.body.appendChild(noteModal);

  function closeAllOverlays() {
    settingsPopover.classList.remove('is-open');
    const settingsBtn = document.getElementById('btn-settings');
    if (settingsBtn) settingsBtn.setAttribute('aria-expanded', 'false');

    tocDrawer.classList.remove('is-open');
    tocDrawer.setAttribute('aria-hidden', 'true');
    const drawerBtn = document.getElementById('btn-drawer');
    if (drawerBtn) drawerBtn.setAttribute('aria-expanded', 'false');

    searchModal.classList.remove('is-open');
    noteModal.classList.remove('is-open');
    backdrop.classList.remove('is-open');
  }

  function renderDrawer() {
    const body = document.getElementById('drawer-body');
    const data = window.WV_INDEX;
    if (!body || !data) return;

    const currentFile = document.body.getAttribute('data-page') || 'index.html';
    const readMap = getReadMap();
    const bms = getBookmarks();
    const bmFiles = new Set(bms.map((b) => b.file));
    const readCount = countReadChapters();
    const pct = Math.round((readCount / TOTAL_CHAPTERS) * 100);

    let html = '<div style="margin-bottom:14px;padding:10px 12px;background:var(--bg);border:1px solid var(--rule);border-radius:6px;font-size:12px;color:var(--ink-secondary);">';
    html += '<div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span>Прочитано глав</span><strong>' + readCount + ' / ' + TOTAL_CHAPTERS + ' (' + pct + '%)</strong></div>';
    html += '<div class="mini-meter" style="width:100%"><div class="mini-meter__fill" style="width:' + pct + '%"></div></div>';
    html += '</div>';

    const navPages = [
      { file: 'index.html', title: 'Титул и оглавление' },
      { file: 'personazhi.html', title: 'Герои и места' },
      { file: 'dnevnik.html', title: 'Из дневника Оттилии' },
      { file: 'posleslovie.html', title: 'Послесловие' },
      { file: 'o-knige.html', title: 'О романе' },
      { file: 'zakladki.html', title: 'Закладки и ход чтения' + (bms.length ? ' (' + bms.length + ')' : '') }
    ];

    html += '<div class="drawer-part-title">Разделы издания</div><ul class="drawer-list">';
    navPages.forEach((p) => {
      const cls = p.file === currentFile ? 'drawer-link is-current' : 'drawer-link';
      html += '<li><a class="' + cls + '" href="' + p.file + '"><span>' + escapeText(p.title) + '</span></a></li>';
    });
    html += '</ul>';

    [1, 2].forEach((part) => {
      html += '<div class="drawer-part-title">' + (part === 1 ? 'Часть первая (главы 1–18)' : 'Часть вторая (главы 1–18)') + '</div>';
      html += '<ul class="drawer-list">';
      data.chapters.filter((c) => c.part === part).forEach((ch) => {
        const isCur = ch.file === currentFile;
        const isRead = Boolean(readMap[ch.file]);
        const isBm = bmFiles.has(ch.file);
        html += '<li><a class="drawer-link' + (isCur ? ' is-current' : '') + '" href="' + ch.file + '">';
        html += '<span>' + ch.num + '. ' + escapeText(ch.shortTitle) + '</span>';
        html += '<span class="drawer-link__icons">';
        if (isBm) html += '<span class="drawer-link__bm" title="Есть закладка">◆</span>';
        if (isRead) html += '<span class="drawer-link__read" title="Прочитано">✓</span>';
        html += '</span></a></li>';
      });
      html += '</ul>';
    });

    body.innerHTML = html;
  }

  function openDrawer() {
    closeAllOverlays();
    renderDrawer();
    tocDrawer.classList.add('is-open');
    tocDrawer.setAttribute('aria-hidden', 'false');
    backdrop.classList.add('is-open');
    const btn = document.getElementById('btn-drawer');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    const current = tocDrawer.querySelector('.is-current');
    if (current) {
      setTimeout(() => current.scrollIntoView({ block: 'center', behavior: 'instant' }), 60);
    }
  }

  function openSearch() {
    closeAllOverlays();
    searchModal.classList.add('is-open');
    backdrop.classList.add('is-open');
    const inp = document.getElementById('search-input');
    if (inp) {
      setTimeout(() => inp.focus(), 40);
    }
  }

  function performSearch(query) {
    const box = document.getElementById('search-results');
    const data = window.WV_INDEX;
    if (!box || !data) return;

    const q = query.trim();
    if (q.length < 2) {
      box.innerHTML = '<div class="search-hint">Введите минимум две буквы — например: «бокал», «платаны», «Митлер», «маятник», «астры».</div>';
      return;
    }

    const ql = q.toLowerCase();
    const re = new RegExp('(' + escapeRegex(q) + ')', 'gi');
    const hits = [];

    data.docs.forEach((doc) => {
      const titleHit = doc.title.toLowerCase().includes(ql);
      const bodyLower = doc.text.toLowerCase();
      const idx = bodyLower.indexOf(ql);
      if (titleHit || idx !== -1) {
        let snippet = '';
        if (idx !== -1) {
          const start = Math.max(0, idx - 70);
          const end = Math.min(doc.text.length, idx + q.length + 110);
          snippet = (start > 0 ? '…' : '') + doc.text.slice(start, end).trim() + (end < doc.text.length ? '…' : '');
        } else {
          snippet = doc.text.slice(0, 160) + (doc.text.length > 160 ? '…' : '');
        }
        hits.push({
          score: (titleHit ? 10 : 0) + (idx !== -1 ? 5 : 0),
          doc,
          snippet
        });
      }
    });

    hits.sort((a, b) => b.score - a.score);

    if (!hits.length) {
      box.innerHTML = '<div class="search-hint">По запросу «' + escapeText(q) + '» ничего не найдено.</div>';
      return;
    }

    const shown = hits.slice(0, 24);
    let html = '<div style="font-size:11.5px;color:var(--ink-muted);padding:0 12px 6px;">Найдено совпадений: ' + hits.length + (hits.length > 24 ? ' (показаны первые 24)' : '') + '</div>';
    shown.forEach((h) => {
      const safeTitle = escapeText(h.doc.title).replace(re, '<mark>$1</mark>');
      const safeSnip = escapeText(h.snippet).replace(re, '<mark>$1</mark>');
      html += '<a class="search-result" href="' + h.doc.url + '">';
      html += '<div class="search-result__kicker">' + escapeText(h.doc.kicker) + '</div>';
      html += '<div class="search-result__title">' + safeTitle + '</div>';
      html += '<div class="search-result__snippet">' + safeSnip + '</div>';
      html += '</a>';
    });
    box.innerHTML = html;
  }

  /* ---- Привязка элементов управления шапки ---- */
  function bindGlobalControls() {
    const btnSettings = document.getElementById('btn-settings');
    if (btnSettings) {
      btnSettings.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = settingsPopover.classList.contains('is-open');
        closeAllOverlays();
        if (!isOpen) {
          settingsPopover.classList.add('is-open');
          btnSettings.setAttribute('aria-expanded', 'true');
        }
      });
    }

    document.addEventListener('click', (e) => {
      if (settingsPopover.classList.contains('is-open') && !settingsPopover.contains(e.target) && (!btnSettings || !btnSettings.contains(e.target))) {
        settingsPopover.classList.remove('is-open');
        if (btnSettings) btnSettings.setAttribute('aria-expanded', 'false');
      }
    });

    settingsPopover.addEventListener('click', (e) => {
      const t = e.target.closest('[data-set-theme]');
      if (t) { prefs.theme = t.getAttribute('data-set-theme'); savePrefs(); return; }
      const f = e.target.closest('[data-set-font]');
      if (f) { prefs.font = f.getAttribute('data-set-font'); savePrefs(); return; }
      const l = e.target.closest('[data-set-lh]');
      if (l) { prefs.lh = l.getAttribute('data-set-lh'); savePrefs(); return; }
      const w = e.target.closest('[data-set-width]');
      if (w) { prefs.width = w.getAttribute('data-set-width'); savePrefs(); return; }
    });

    const fontDec = document.getElementById('font-dec');
    const fontInc = document.getElementById('font-inc');
    if (fontDec) {
      fontDec.addEventListener('click', () => {
        if (prefs.sizeIdx > 0) { prefs.sizeIdx -= 1; savePrefs(); }
      });
    }
    if (fontInc) {
      fontInc.addEventListener('click', () => {
        if (prefs.sizeIdx < FONT_SIZES.length - 1) { prefs.sizeIdx += 1; savePrefs(); }
      });
    }

    const resetBtn = document.getElementById('settings-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        prefs = Object.assign({}, DEFAULT_PREFS);
        savePrefs();
        showToast('Настройки чтения сброшены');
      });
    }

    const btnDrawer = document.getElementById('btn-drawer');
    if (btnDrawer) btnDrawer.addEventListener('click', openDrawer);
    const drawerClose = document.getElementById('drawer-close');
    if (drawerClose) drawerClose.addEventListener('click', closeAllOverlays);

    const btnSearch = document.getElementById('btn-search');
    if (btnSearch) btnSearch.addEventListener('click', openSearch);
    const searchClose = document.getElementById('search-close');
    if (searchClose) searchClose.addEventListener('click', closeAllOverlays);

    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      let timer = null;
      searchInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => performSearch(searchInput.value), 90);
      });
    }

    backdrop.addEventListener('click', closeAllOverlays);

    /* Клавиатурная навигация */
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
        return;
      }
      if (e.key === 'Escape') {
        closeAllOverlays();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        openSearch();
      } else if (e.key.toLowerCase() === 't' || e.key.toLowerCase() === 'е') {
        openDrawer();
      } else if (e.key === 'ArrowLeft') {
        const prev = document.querySelector('link[rel="prev"]');
        if (prev && prev.getAttribute('href')) {
          window.location.href = prev.getAttribute('href');
        }
      } else if (e.key === 'ArrowRight') {
        const next = document.querySelector('link[rel="next"]');
        if (next && next.getAttribute('href')) {
          window.location.href = next.getAttribute('href');
        }
      }
    });

    /* Кнопка «Наверх» */
    const toTop = document.createElement('button');
    toTop.type = 'button';
    toTop.className = 'to-top';
    toTop.setAttribute('aria-label', 'Вернуться к началу страницы');
    toTop.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m18 15-6-6-6 6"/></svg>';
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    document.body.appendChild(toTop);

    const progressBar = document.querySelector('.progress-ribbon__bar');
    const pageFile = document.body.getAttribute('data-page') || '';
    const isChapter = document.body.getAttribute('data-kind') === 'chapter';
    let scrollSaveTimer = null;
    let autoMarked = false;

    function onScroll() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

      if (progressBar) {
        progressBar.style.width = (ratio * 100).toFixed(1) + '%';
      }
      toTop.classList.toggle('is-visible', scrollTop > 420);

      if (isChapter && pageFile) {
        if (!autoMarked && docHeight > 120 && ratio >= 0.88) {
          const map = getReadMap();
          if (!map[pageFile]) {
            setRead(pageFile, true);
            syncChapterReadButton();
            autoMarked = true;
          }
        }
        clearTimeout(scrollSaveTimer);
        scrollSaveTimer = setTimeout(() => {
          const sm = safeRead(KEYS.scroll, {});
          sm[pageFile] = Math.round(ratio * 1000) / 1000;
          safeWrite(KEYS.scroll, sm);
        }, 260);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---- Логика страницы главы ---- */
  let pendingNote = null;

  function syncChapterReadButton() {
    const file = document.body.getAttribute('data-page');
    if (!file) return;
    const isRead = Boolean(getReadMap()[file]);
    document.querySelectorAll('[data-toggle-read]').forEach((btn) => {
      btn.classList.toggle('btn--primary', isRead);
      btn.setAttribute('aria-pressed', isRead ? 'true' : 'false');
      btn.textContent = isRead ? '✓ Глава прочитана' : 'Отметить прочитанной';
    });
  }

  function syncChapterBookmarkButtons() {
    const file = document.body.getAttribute('data-page');
    if (!file) return;
    const bms = getBookmarks();
    const hasChapterBm = bms.some((b) => b.file === file && !b.anchor);
    document.querySelectorAll('[data-toggle-chapter-bm]').forEach((btn) => {
      btn.classList.toggle('btn--copper', hasChapterBm);
      btn.setAttribute('aria-pressed', hasChapterBm ? 'true' : 'false');
      btn.innerHTML = hasChapterBm
        ? '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8"><path d="M6 4h12v16l-6-4-6 4V4z"/></svg> В закладках'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 4h12v16l-6-4-6 4V4z"/></svg> В закладки';
    });
  }

  function syncParagraphBookmarks() {
    const file = document.body.getAttribute('data-page');
    if (!file) return;
    const bms = getBookmarks().filter((b) => b.file === file && b.anchor);
    const byAnchor = new Map(bms.map((b) => [b.anchor, b]));

    document.querySelectorAll('.prose p[id]').forEach((p) => {
      const id = p.getAttribute('id');
      const saved = byAnchor.get(id);
      p.classList.toggle('is-bookmarked', Boolean(saved));
      const btn = p.querySelector('.para-mark-btn');
      if (btn) {
        btn.classList.toggle('is-saved', Boolean(saved));
        btn.setAttribute('aria-label', saved ? 'Изменить закладку на абзаце' : 'Поставить закладку на абзац');
        btn.setAttribute('title', saved ? (saved.note ? 'Заметка: ' + saved.note : 'В закладках — нажмите для изменения') : 'Поставить закладку');
        btn.innerHTML = saved
          ? '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8"><path d="M6 4h12v16l-6-4-6 4V4z"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 4h12v16l-6-4-6 4V4z"/></svg>';
      }
    });
  }

  function initChapterPage() {
    if (document.body.getAttribute('data-kind') !== 'chapter') return;
    const file = document.body.getAttribute('data-page');
    const title = document.body.getAttribute('data-title') || document.title;
    const kicker = document.body.getAttribute('data-kicker') || '';

    safeWrite(KEYS.last, { file, title, kicker, ts: Date.now() });

    /* Кнопка «Отметить прочитанной» */
    document.querySelectorAll('[data-toggle-read]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = Boolean(getReadMap()[file]);
        setRead(file, !cur);
        syncChapterReadButton();
        showToast(!cur ? 'Глава отмечена как прочитанная' : 'Отметка о прочтении снята');
      });
    });
    syncChapterReadButton();

    /* Кнопка «В закладки» для главы */
    document.querySelectorAll('[data-toggle-chapter-bm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        let bms = getBookmarks();
        const idx = bms.findIndex((b) => b.file === file && !b.anchor);
        if (idx !== -1) {
          bms.splice(idx, 1);
          showToast('Глава удалена из закладок');
        } else {
          const sub = document.querySelector('.chapter-header__subtitle');
          bms.unshift({
            id: file + '::page',
            file,
            anchor: '',
            kicker,
            title,
            excerpt: sub ? sub.textContent.trim() : '',
            note: '',
            ts: Date.now()
          });
          showToast('Глава добавлена в закладки');
        }
        saveBookmarks(bms);
        syncChapterBookmarkButtons();
      });
    });
    syncChapterBookmarkButtons();

    /* Режим сосредоточенного чтения */
    document.querySelectorAll('[data-toggle-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const active = document.body.classList.toggle('focus-mode');
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        showToast(active ? 'Включён режим сосредоточенного чтения' : 'Обычный вид страницы');
      });
    });

    /* Закладки на отдельные абзацы */
    document.querySelectorAll('.prose p[id]').forEach((p) => {
      const anchor = p.getAttribute('id');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'para-mark-btn';
      btn.addEventListener('click', () => {
        const rawText = p.textContent.trim().replace(/\s+/g, ' ');
        const excerpt = rawText.length > 210 ? rawText.slice(0, 210) + '…' : rawText;
        const existing = getBookmarks().find((b) => b.file === file && b.anchor === anchor);
        pendingNote = { file, anchor, kicker, title, excerpt, existing };

        const qEl = document.getElementById('note-quote');
        const inp = document.getElementById('note-input');
        const rem = document.getElementById('note-remove');
        if (qEl) qEl.textContent = '«' + excerpt + '»';
        if (inp) inp.value = existing ? (existing.note || '') : '';
        if (rem) rem.style.display = existing ? 'inline-flex' : 'none';

        closeAllOverlays();
        noteModal.classList.add('is-open');
        backdrop.classList.add('is-open');
        setTimeout(() => inp && inp.focus(), 40);
      });
      p.appendChild(btn);
    });
    syncParagraphBookmarks();

    /* Подсказка вернуться к месту остановки внутри главы */
    if (!window.location.hash) {
      const savedScroll = safeRead(KEYS.scroll, {})[file];
      const headerEl = document.querySelector('.chapter-header');
      if (headerEl && typeof savedScroll === 'number' && savedScroll > 0.2 && savedScroll < 0.85) {
        const pct = Math.round(savedScroll * 100);
        const bar = document.createElement('div');
        bar.className = 'scroll-resume-bar';
        bar.innerHTML = '<span>Вы остановились примерно на <strong>' + pct + '%</strong> этой главы.</span>'
          + '<span style="display:inline-flex;gap:6px;">'
          + '<button type="button" class="btn btn--sm btn--primary" data-jump-scroll>Перейти</button>'
          + '<button type="button" class="btn btn--sm" data-dismiss-scroll>Скрыть</button>'
          + '</span>';
        bar.querySelector('[data-jump-scroll]').addEventListener('click', () => {
          const docH = document.documentElement.scrollHeight - window.innerHeight;
          window.scrollTo({ top: Math.max(0, Math.round(docH * savedScroll)), behavior: 'smooth' });
          bar.remove();
        });
        bar.querySelector('[data-dismiss-scroll]').addEventListener('click', () => bar.remove());
        headerEl.insertAdjacentElement('afterend', bar);
      }
    }

    const saveBtn = document.getElementById('note-save');
    const cancelBtn = document.getElementById('note-cancel');
    const removeBtn = document.getElementById('note-remove');

    if (cancelBtn) cancelBtn.addEventListener('click', closeAllOverlays);
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        if (!pendingNote) return;
        const note = (document.getElementById('note-input').value || '').trim();
        let bms = getBookmarks().filter((b) => !(b.file === pendingNote.file && b.anchor === pendingNote.anchor));
        bms.unshift({
          id: pendingNote.file + '#' + pendingNote.anchor,
          file: pendingNote.file,
          anchor: pendingNote.anchor,
          kicker: pendingNote.kicker,
          title: pendingNote.title,
          excerpt: pendingNote.excerpt,
          note,
          ts: Date.now()
        });
        saveBookmarks(bms);
        syncParagraphBookmarks();
        closeAllOverlays();
        showToast('Закладка сохранена');
      });
    }
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        if (!pendingNote) return;
        const bms = getBookmarks().filter((b) => !(b.file === pendingNote.file && b.anchor === pendingNote.anchor));
        saveBookmarks(bms);
        syncParagraphBookmarks();
        closeAllOverlays();
        showToast('Закладка удалена');
      });
    }
  }

  /* ---- Главная страница: прогресс, продолжение чтения и фильтр оглавления ---- */
  function initIndexPage() {
    if (document.body.getAttribute('data-page') !== 'index.html') return;

    const readMap = getReadMap();
    const bms = getBookmarks();
    const bmFiles = new Set(bms.map((b) => b.file));
    const readCount = countReadChapters();
    const pct = Math.round((readCount / TOTAL_CHAPTERS) * 100);

    /* Полоса продолжения чтения */
    const resumeEl = document.getElementById('resume-strip');
    const last = safeRead(KEYS.last, null);
    if (resumeEl) {
      const titleEl = document.getElementById('resume-title');
      const linkEl = document.getElementById('resume-link');
      const countEl = document.getElementById('resume-count');
      const fillEl = document.getElementById('resume-fill');
      const labelEl = document.getElementById('resume-label');

      if (countEl) countEl.textContent = readCount + ' из ' + TOTAL_CHAPTERS + ' глав (' + pct + '%)';
      if (fillEl) fillEl.style.width = pct + '%';

      if (last && last.file) {
        if (labelEl) labelEl.textContent = 'Продолжить чтение';
        if (titleEl) titleEl.textContent = (last.kicker ? last.kicker + ' · ' : '') + last.title;
        if (linkEl) {
          linkEl.setAttribute('href', last.file);
          linkEl.textContent = 'Вернуться к главе →';
        }
        resumeEl.hidden = false;
      } else if (readCount > 0 || bms.length > 0) {
        resumeEl.hidden = false;
      }
    }

    /* Отметки прочитанных глав и закладок в оглавлении */
    document.querySelectorAll('.toc-item[data-file]').forEach((li) => {
      const file = li.getAttribute('data-file');
      const meta = li.querySelector('.toc-link__meta');
      if (!meta) return;
      if (bmFiles.has(file)) {
        const s = document.createElement('span');
        s.className = 'status-tag status-tag--bookmark';
        s.textContent = '◆ закладка';
        meta.prepend(s);
      }
      if (readMap[file]) {
        const s = document.createElement('span');
        s.className = 'status-tag status-tag--read';
        s.textContent = '✓ прочитано';
        meta.prepend(s);
      }
    });

    /* Счётчики по частям */
    [1, 2].forEach((part) => {
      const el = document.getElementById('part-progress-' + part);
      if (!el || !window.WV_INDEX) return;
      const chs = window.WV_INDEX.chapters.filter((c) => c.part === part);
      const done = chs.filter((c) => Boolean(readMap[c.file])).length;
      if (done > 0) {
        el.textContent = '18 глав · прочитано ' + done;
      }
    });

    /* Фильтр оглавления */
    const pills = document.querySelectorAll('[data-toc-filter]');
    const input = document.getElementById('toc-filter-input');
    const groups = document.querySelectorAll('.toc-group[data-group]');
    const emptyEl = document.getElementById('toc-empty');
    let activeFilter = 'all';

    function applyTocFilter() {
      const q = input ? input.value.trim().toLowerCase() : '';
      let visibleTotal = 0;

      groups.forEach((grp) => {
        const g = grp.getAttribute('data-group');
        const groupMatch = activeFilter === 'all' || activeFilter === g || (activeFilter === 'bookmarked' && (g === 'part1' || g === 'part2'));
        if (!groupMatch) {
          grp.hidden = true;
          return;
        }
        const items = grp.querySelectorAll('.toc-item');
        if (!items.length) {
          grp.hidden = q.length > 0 && !grp.textContent.toLowerCase().includes(q);
          if (!grp.hidden) visibleTotal += 1;
          return;
        }
        let visibleInGroup = 0;
        items.forEach((li) => {
          const file = li.getAttribute('data-file') || '';
          const bmOk = activeFilter !== 'bookmarked' || bmFiles.has(file);
          const textOk = !q || li.textContent.toLowerCase().includes(q);
          const show = bmOk && textOk;
          li.hidden = !show;
          if (show) {
            visibleInGroup += 1;
            visibleTotal += 1;
          }
        });
        grp.hidden = visibleInGroup === 0;
      });

      if (emptyEl) emptyEl.hidden = visibleTotal > 0;
    }

    pills.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-toc-filter');
        pills.forEach((b) => {
          const act = b === btn;
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-pressed', act ? 'true' : 'false');
        });
        applyTocFilter();
      });
    });

    if (input) {
      input.addEventListener('input', applyTocFilter);
    }
  }

  /* ---- Интерактивная схема «Формула избирательного сродства» ---- */
  const AFFINITY_STATES = {
    initial: {
      formula: 'A · B  +  C  +  D',
      caption: 'Исходное состояние в замке: Шарлотта (A) и Эдуард (B) связаны вторым, зрелым браком; капитан Отто (C) и юная Оттилия (D) поначалу находятся вне этого уединённого союза и ещё не знакомы между собой.',
      bonds: ['ab'],
      ghosts: [],
      nodes: { a: 'accent', b: 'accent', c: '', d: '' }
    },
    eduard: {
      formula: 'A · B  +  C · D   →   A · D  +  B · C',
      caption: 'Шутливый прогноз Эдуарда в четвёртой главе: он полагает, что капитан (C) отвлекает его (B) от жены, а значит, чтобы Шарлотта (A) «не улетучилась в бескрайнее», ей нужна Оттилия (D).',
      bonds: ['ad', 'bc'],
      ghosts: ['ab'],
      nodes: { a: 'accent', d: 'accent', b: 'copper', c: 'copper' }
    },
    actual: {
      formula: 'A · B  +  C · D   →   A · C  +  B · D',
      caption: 'Подлинная реакция романа: рассудительная Шарлотта (A) и деятельный капитан (C) тянутся друг к другу и выбирают отречение; пылкий Эдуард (B) и чуткая Оттилия (D) оказываются захвачены роковой страстью.',
      bonds: ['ac', 'bd'],
      ghosts: ['ab'],
      nodes: { a: 'accent', c: 'accent', b: 'copper', d: 'copper' }
    }
  };

  function initAffinityWidgets() {
    document.querySelectorAll('[data-affinity-widget]').forEach((box) => {
      const btns = box.querySelectorAll('[data-affinity-state]');
      const formulaEl = box.querySelector('[data-affinity-formula]');
      const capEl = box.querySelector('[data-affinity-caption]');

      function setState(key) {
        const st = AFFINITY_STATES[key] || AFFINITY_STATES.actual;
        btns.forEach((b) => {
          const active = b.getAttribute('data-affinity-state') === key;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        box.querySelectorAll('[data-bond]').forEach((line) => {
          const id = line.getAttribute('data-bond');
          line.classList.toggle('is-bond', st.bonds.includes(id));
          line.classList.toggle('is-ghost', st.ghosts.includes(id));
        });
        ['a', 'b', 'c', 'd'].forEach((n) => {
          const circle = box.querySelector('[data-node="' + n + '"]');
          if (!circle) return;
          circle.classList.remove('is-accent', 'is-copper');
          if (st.nodes[n]) circle.classList.add('is-' + st.nodes[n]);
        });
        if (formulaEl) formulaEl.textContent = st.formula;
        if (capEl) capEl.textContent = st.caption;
      }

      btns.forEach((b) => {
        b.addEventListener('click', () => setState(b.getAttribute('data-affinity-state')));
      });

      setState(box.getAttribute('data-default-state') || 'initial');
    });
  }

  /* ---- Страница «Закладки и ход чтения» ---- */
  function initBookmarksPage() {
    if (document.body.getAttribute('data-page') !== 'zakladki.html') return;

    function render() {
      const readMap = getReadMap();
      const bms = getBookmarks();
      const bmFiles = new Set(bms.map((b) => b.file));
      const readCount = countReadChapters();
      const pct = Math.round((readCount / TOTAL_CHAPTERS) * 100);

      const sRead = document.getElementById('stat-read');
      const sPct = document.getElementById('stat-pct');
      const sBm = document.getElementById('stat-bm');
      if (sRead) sRead.textContent = readCount + ' / ' + TOTAL_CHAPTERS;
      if (sPct) sPct.textContent = pct + '%';
      if (sBm) sBm.textContent = String(bms.length);

      const data = window.WV_INDEX;
      if (data && Array.isArray(data.chapters)) {
        [1, 2].forEach((part) => {
          const grid = document.getElementById('grid-part-' + part);
          if (!grid) return;
          grid.innerHTML = data.chapters
            .filter((c) => c.part === part)
            .map((ch) => {
              const cls = ['progress-cell'];
              if (readMap[ch.file]) cls.push('is-read');
              if (bmFiles.has(ch.file)) cls.push('is-bookmarked');
              return '<a class="' + cls.join(' ') + '" href="' + ch.file + '" title="Глава ' + ch.num + '. ' + escapeText(ch.shortTitle) + '">' + ch.num + '</a>';
            })
            .join('');
        });
      }

      const listEl = document.getElementById('bookmarks-list');
      if (listEl) {
        if (!bms.length) {
          listEl.innerHTML = '<div class="toc-empty">У вас пока нет сохранённых закладок. На любой странице главы нажмите «В закладки» или щёлкните значок ленты слева от нужного абзаца.</div>';
        } else {
          listEl.innerHTML = bms.map((b, idx) => {
            const href = b.file + (b.anchor ? '#' + b.anchor : '');
            const kind = b.anchor ? 'Фрагмент главы' : 'Закладка на главу';
            let card = '<article class="saved-card">';
            card += '<div class="saved-card__top">';
            card += '<a class="saved-card__link" href="' + escapeText(href) + '">' + escapeText((b.kicker ? b.kicker + ' — ' : '') + b.title) + '</a>';
            card += '<button type="button" class="btn btn--sm" data-remove-bm="' + idx + '">Удалить</button>';
            card += '</div>';
            if (b.excerpt) {
              card += '<p class="saved-card__excerpt">«' + escapeText(b.excerpt) + '»</p>';
            }
            if (b.note) {
              card += '<p class="saved-card__note"><strong>Заметка:</strong> ' + escapeText(b.note) + '</p>';
            }
            card += '<div class="saved-card__meta"><span>' + kind + '</span><span>' + escapeText(formatDate(b.ts)) + '</span></div>';
            card += '</article>';
            return card;
          }).join('');

          listEl.querySelectorAll('[data-remove-bm]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const i = Number(btn.getAttribute('data-remove-bm'));
              const next = getBookmarks();
              next.splice(i, 1);
              saveBookmarks(next);
              render();
              showToast('Закладка удалена');
            });
          });
        }
      }
    }

    const exportBtn = document.getElementById('btn-export-bm');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const bms = getBookmarks();
        if (!bms.length) {
          showToast('Нет закладок для выгрузки');
          return;
        }
        const lines = [
          'И. В. Гёте — «Избирательное сродство» (1809)',
          'Закладки и заметки читателя',
          '========================================',
          ''
        ];
        bms.forEach((b, i) => {
          lines.push((i + 1) + '. ' + (b.kicker ? b.kicker + ' — ' : '') + b.title);
          if (b.excerpt) lines.push('   «' + b.excerpt + '»');
          if (b.note) lines.push('   Заметка: ' + b.note);
          lines.push('');
        });
        const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'izbiratelnoe-srodstvo-zakladki.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Файл с заметками сохранён');
      });
    }

    const clearBtn = document.getElementById('btn-clear-progress');
    if (clearBtn) {
      let armed = false;
      let timer = null;
      clearBtn.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          clearBtn.textContent = 'Нажмите ещё раз для сброса';
          clearBtn.classList.add('btn--copper');
          timer = setTimeout(() => {
            armed = false;
            clearBtn.textContent = 'Сбросить прогресс чтения';
            clearBtn.classList.remove('btn--copper');
          }, 4000);
          return;
        }
        clearTimeout(timer);
        armed = false;
        clearBtn.textContent = 'Сбросить прогресс чтения';
        clearBtn.classList.remove('btn--copper');
        safeWrite(KEYS.read, {});
        safeWrite(KEYS.scroll, {});
        localStorage.removeItem(KEYS.last);
        render();
        showToast('История чтения очищена');
      });
    }

    render();
  }

  /* ---- Запуск ---- */
  applyPrefs();
  updateBookmarkBadge();
  bindGlobalControls();
  initChapterPage();
  initIndexPage();
  initAffinityWidgets();
  initBookmarksPage();
})();
