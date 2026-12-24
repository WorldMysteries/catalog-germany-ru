/* Сонеты к Орфею — поведение издания */
(function () {
  'use strict';

  var STORE = {
    theme: 'orfej-theme',
    scale: 'orfej-scale',
    marks: 'orfej-bookmarks',
    read: 'orfej-read'
  };

  function get(key, fallback) {
    try { var v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var catalog = window.ORPHEUS_CATALOG || [];
  var body = document.body;
  var root = document.documentElement;
  var marks = get(STORE.marks, []);
  var read = get(STORE.read, []);
  if (!Array.isArray(marks)) marks = [];
  if (!Array.isArray(read)) read = [];
  var currentId = body.getAttribute('data-sonnet') || '';

  /* Theme and type scale */
  var themes = ['paper', 'snow', 'night'];
  var themeNames = { paper: 'Пергамент', snow: 'Снег', night: 'Ночь' };
  function applyTheme(t) {
    if (themes.indexOf(t) < 0) t = 'paper';
    root.setAttribute('data-theme', t);
    set(STORE.theme, t);
    qsa('[data-theme-name]').forEach(function (el) { el.textContent = themeNames[t]; });
  }
  applyTheme(get(STORE.theme, 'paper'));

  var scale = Number(get(STORE.scale, 1));
  if (isNaN(scale)) scale = 1;
  scale = Math.min(1.35, Math.max(0.85, scale));
  function applyScale(s) {
    scale = Math.round(Math.min(1.35, Math.max(0.85, s)) * 100) / 100;
    root.style.setProperty('--poem-scale', String(scale));
    set(STORE.scale, scale);
  }
  applyScale(scale);

  qsa('[data-theme-cycle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var i = themes.indexOf(root.getAttribute('data-theme'));
      applyTheme(themes[(i + 1) % themes.length]);
      toast('Тема: ' + themeNames[root.getAttribute('data-theme')]);
    });
  });
  qsa('[data-scale]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyScale(scale + Number(btn.getAttribute('data-scale')));
    });
  });

  /* Toast */
  var toastEl = qs('#toast');
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2000);
  }

  /* Progress */
  var progress = qs('#progress-fill');
  var currentIndex = -1;
  for (var i = 0; i < catalog.length; i++) {
    if (catalog[i].id === currentId) { currentIndex = i; break; }
  }
  function updateProgress() {
    if (!progress) return;
    var scrollable = root.scrollHeight - root.clientHeight;
    var ratio = scrollable > 0 ? window.scrollY / scrollable : 1;
    var pct;
    if (currentIndex >= 0) {
      pct = ((currentIndex + Math.min(1, Math.max(0, ratio))) / catalog.length) * 100;
    } else {
      pct = Math.min(1, Math.max(0, ratio)) * 100;
    }
    progress.style.width = pct.toFixed(2) + '%';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  /* Read tracking */
  if (currentId && read.indexOf(currentId) < 0) {
    read.push(currentId);
    set(STORE.read, read);
  }
  function refreshRead() {
    qsa('[data-read-id]').forEach(function (el) {
      var entry = qs('.toc-entry[data-id="' + el.getAttribute('data-read-id') + '"]');
      if (entry) entry.classList.toggle('is-read', read.indexOf(el.getAttribute('data-read-id')) >= 0);
    });
  }

  /* Bookmarks */
  function isMarked(id) { return marks.indexOf(id) >= 0; }
  function toggleMark(id) {
    var idx = marks.indexOf(id);
    if (idx >= 0) marks.splice(idx, 1); else marks.push(id);
    set(STORE.marks, marks);
    refreshMarks();
    toast(idx >= 0 ? 'Закладка снята' : 'Закладка добавлена');
  }
  function refreshMarks() {
    qsa('[data-bookmark-id]').forEach(function (btn) {
      var id = btn.getAttribute('data-bookmark-id');
      var on = isMarked(id);
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var label = qs('[data-bookmark-label]', btn);
      if (label) label.textContent = on ? 'В закладках' : 'В закладки';
      var star = qs('[data-star]', btn);
      if (star) star.textContent = on ? '★' : '☆';
    });
    qsa('[data-star-id]').forEach(function (btn) {
      var on = isMarked(btn.getAttribute('data-star-id'));
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-label', on ? 'Убрать из закладок' : 'Добавить в закладки');
      btn.setAttribute('title', on ? 'Убрать из закладок' : 'Добавить в закладки');
      btn.textContent = on ? '★' : '☆';
    });
    qsa('[data-marks-count]').forEach(function (el) { el.textContent = String(marks.length); });
    qsa('[data-marks-btn]').forEach(function (el) { el.classList.toggle('has-bookmarks', marks.length > 0); });
    refreshPopover();
  }
  qsa('[data-bookmark-id]').forEach(function (btn) {
    btn.addEventListener('click', function () { toggleMark(btn.getAttribute('data-bookmark-id')); });
  });
  qsa('[data-star-id]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      toggleMark(btn.getAttribute('data-star-id'));
    });
  });

  /* Drawer */
  var drawer = qs('#drawer');
  var overlay = qs('#drawer-overlay');
  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('open');
    if (overlay) overlay.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var cur = qs('.drawer-item.current', drawer);
    if (cur) setTimeout(function () { cur.scrollIntoView({ block: 'center' }); }, 120);
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  qsa('[data-open-drawer]').forEach(function (b) { b.addEventListener('click', openDrawer); });
  qsa('[data-close-drawer]').forEach(function (b) { b.addEventListener('click', closeDrawer); });
  if (overlay) overlay.addEventListener('click', closeDrawer);

  var drawerList = qs('#drawer-list');
  if (drawerList && catalog.length) {
    var html = '';
    var lastPart = 0;
    catalog.forEach(function (item) {
      if (item.part !== lastPart) {
        html += '<div class="drawer-part">' + (item.part === 1 ? 'Часть первая' : 'Часть вторая') + '</div>';
        lastPart = item.part;
      }
      html += '<a class="drawer-item' + (item.id === currentId ? ' current' : '') + '" href="' + item.href + '"' +
        (item.id === currentId ? ' aria-current="page"' : '') + ' data-marks-count-item="' + item.id + '">' +
        '<span class="rn">' + item.roman + '</span><span class="ttl">' + item.title + '</span>' +
        '<span class="star" data-drawer-star="' + item.id + '"></span></a>';
    });
    drawerList.innerHTML = html;
  }
  function refreshDrawerStars() {
    qsa('[data-drawer-star]').forEach(function (el) {
      el.textContent = isMarked(el.getAttribute('data-drawer-star')) ? '★' : '';
    });
  }

  /* Bookmarks popover */
  var popover = qs('#marks-popover');
  function refreshPopover() {
    if (!popover) return;
    var list = qs('#marks-popover-list', popover);
    if (!list) return;
    var saved = catalog.filter(function (item) { return isMarked(item.id); });
    if (!saved.length) {
      list.innerHTML = '<p class="popover-empty">Пока нет закладок. Отметьте сонет звёздочкой.</p>';
    } else {
      list.innerHTML = '<ul class="popover-list">' + saved.map(function (item) {
        return '<li><a href="' + item.href + '"><span class="r">' + item.roman + '</span><span>' + item.title + '</span></a></li>';
      }).join('') + '</ul>';
    }
  }
  qsa('[data-marks-btn]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var was = popover && popover.classList.contains('open');
      qsa('.popover').forEach(function (p) { p.classList.remove('open'); });
      if (popover && !was) popover.classList.add('open');
    });
  });
  document.addEventListener('click', function (e) {
    if (popover && !popover.contains(e.target) && !qs('[data-marks-btn]:hover')) {
      popover.classList.remove('open');
    }
  });

  /* Catalog search */
  var search = qs('#catalog-search');
  var clearBtn = qs('#clear-search');
  var searchCount = qs('#search-count');
  var noResults = qs('#no-results');
  function runSearch() {
    if (!search) return;
    var q = search.value.trim().toLowerCase().replace(/ё/g, 'е');
    var visible = 0;
    qsa('.toc-entry').forEach(function (li) {
      var hay = (li.getAttribute('data-search') || '').toLowerCase().replace(/ё/g, 'е');
      var show = !q || hay.indexOf(q) >= 0;
      li.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    qsa('.toc-section').forEach(function (sec) {
      var any = qsa('.toc-entry', sec).some(function (li) { return li.style.display !== 'none'; });
      sec.style.display = any ? '' : 'none';
    });
    if (clearBtn) clearBtn.classList.toggle('show', q.length > 0);
    if (searchCount) searchCount.textContent = q ? visible + ' из ' + catalog.length : catalog.length + ' сонетов';
    if (noResults) noResults.classList.toggle('show', visible === 0);
  }
  if (search) {
    search.addEventListener('input', runSearch);
    if (clearBtn) clearBtn.addEventListener('click', function () { search.value = ''; runSearch(); search.focus(); });
    runSearch();
  }

  /* Random sonnet */
  qsa('[data-random]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!catalog.length) return;
      var pick = catalog[Math.floor(Math.random() * catalog.length)];
      window.location.href = pick.href;
    });
  });

  /* Copy link */
  qsa('[data-copy-link]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var url = window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { toast('Ссылка скопирована'); }, function () { toast('Скопируйте адрес из строки браузера'); });
      } else {
        toast('Скопируйте адрес из строки браузера');
      }
    });
  });

  /* Keyboard */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);
    if (e.key === 'Escape') { closeDrawer(); if (popover) popover.classList.remove('open'); if (search) search.blur(); return; }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/' && search) { e.preventDefault(); search.focus(); return; }
    if (e.key === 'b' && currentId) { toggleMark(currentId); return; }
    if (currentIndex >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      var next = catalog[currentIndex + (e.key === 'ArrowRight' ? 1 : -1)];
      if (next) window.location.href = next.href;
    }
  });

  refreshMarks();
  refreshDrawerStars();
  refreshRead();
})();
