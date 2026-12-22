/* =====================================================================
   «Жестяной барабан» — Гюнтер Грасс. Скрипт издания.
   Чистый JavaScript без зависимостей. Всё состояние (тема, шрифт,
   закладки, место остановки) хранится в localStorage браузера.
   ===================================================================== */
(function () {
  'use strict';

  var KEYS = {
    theme: 'tb.theme',
    size: 'tb.size',
    font: 'tb.font',
    width: 'tb.width',
    last: 'tb.last',
    marks: 'tb.marks',
    visited: 'tb.visited'
  };

  var root = document.documentElement;
  var body = document.body;
  var page = body.getAttribute('data-page') || 'static';
  var slug = body.getAttribute('data-slug') || '';
  var CH = window.TB_CHAPTERS || [];
  var BOOKS = window.TB_BOOKS || [];

  /* ---------- утилиты ---------- */
  function load(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
  }
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function clamp(n, a, b) { n = Number(n); if (isNaN(n)) n = 19; return Math.min(b, Math.max(a, n)); }
  function throttle(fn, ms) {
    var t = 0, pending = null;
    return function () {
      var now = Date.now();
      if (now - t >= ms) { t = now; fn(); }
      else if (!pending) { pending = setTimeout(function () { pending = null; t = Date.now(); fn(); }, ms - (now - t)); }
    };
  }
  function chapterBySlug(s) {
    for (var i = 0; i < CH.length; i++) if (CH[i].slug === s) return CH[i];
    return null;
  }
  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  /* ---------- уведомление ---------- */
  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }

  /* ---------- настройки чтения ---------- */
  var settings = {
    theme: load(KEYS.theme, 'paper'),
    size: clamp(load(KEYS.size, 19), 15, 26),
    font: load(KEYS.font, 'serif'),
    width: load(KEYS.width, 'normal')
  };
  if (['paper', 'sepia', 'dark'].indexOf(settings.theme) < 0) settings.theme = 'paper';
  if (['serif', 'sans'].indexOf(settings.font) < 0) settings.font = 'serif';
  if (['narrow', 'normal', 'wide'].indexOf(settings.width) < 0) settings.width = 'normal';

  function applySettings() {
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-font', settings.font);
    root.setAttribute('data-width', settings.width);
    root.style.setProperty('--fs', settings.size + 'px');
    save(KEYS.theme, settings.theme);
    save(KEYS.size, settings.size);
    save(KEYS.font, settings.font);
    save(KEYS.width, settings.width);
    $$('[data-set]').forEach(function (b) {
      var k = b.getAttribute('data-set'), v = b.getAttribute('data-val');
      b.setAttribute('aria-pressed', String(settings[k] === v));
    });
    var out = $('#fsOut');
    if (out) out.textContent = settings.size + ' px';
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(body).backgroundColor);
  }

  function buildSettings() {
    var panel = document.createElement('div');
    panel.className = 'settings';
    panel.id = 'settings';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Настройки чтения');
    panel.innerHTML =
      '<h2>Настройки чтения <button type="button" id="settingsReset">сбросить</button></h2>' +
      '<div class="set-row"><span class="lbl">Тема</span><div class="seg" role="group" aria-label="Тема оформления">' +
        '<button type="button" data-set="theme" data-val="paper"><span class="swatch" style="background:#f4eee3"></span>Бумага</button>' +
        '<button type="button" data-set="theme" data-val="sepia"><span class="swatch" style="background:#ecdfc6"></span>Сепия</button>' +
        '<button type="button" data-set="theme" data-val="dark"><span class="swatch" style="background:#15120f"></span>Ночь</button>' +
      '</div></div>' +
      '<div class="set-row"><span class="lbl">Размер шрифта</span><div class="stepper">' +
        '<button type="button" id="fsDown" aria-label="Уменьшить шрифт">−</button>' +
        '<output id="fsOut" aria-live="polite"></output>' +
        '<button type="button" id="fsUp" aria-label="Увеличить шрифт">+</button>' +
      '</div></div>' +
      '<div class="set-row"><span class="lbl">Гарнитура</span><div class="seg" role="group" aria-label="Гарнитура">' +
        '<button type="button" data-set="font" data-val="serif" style="font-family:var(--font-serif)">С засечками</button>' +
        '<button type="button" data-set="font" data-val="sans" style="font-family:var(--font-sans)">Без засечек</button>' +
      '</div></div>' +
      '<div class="set-row"><span class="lbl">Ширина колонки</span><div class="seg" role="group" aria-label="Ширина колонки">' +
        '<button type="button" data-set="width" data-val="narrow">Узкая</button>' +
        '<button type="button" data-set="width" data-val="normal">Обычная</button>' +
        '<button type="button" data-set="width" data-val="wide">Широкая</button>' +
      '</div></div>' +
      '<p class="hint">Клавиши <kbd>←</kbd> <kbd>→</kbd> листают главы, <kbd>O</kbd> открывает оглавление. Настройки сохраняются в этом браузере.</p>';
    body.appendChild(panel);

    panel.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-set')) {
        settings[b.getAttribute('data-set')] = b.getAttribute('data-val');
        applySettings();
      } else if (b.id === 'fsDown') {
        settings.size = clamp(settings.size - 1, 15, 26); applySettings();
      } else if (b.id === 'fsUp') {
        settings.size = clamp(settings.size + 1, 15, 26); applySettings();
      } else if (b.id === 'settingsReset') {
        settings = { theme: 'paper', size: 19, font: 'serif', width: 'normal' };
        applySettings();
        toast('Настройки сброшены');
      }
    });

    var btn = $('#settingsBtn');
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = panel.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
      document.addEventListener('click', function (e) {
        if (panel.classList.contains('open') && !panel.contains(e.target) && e.target !== btn) {
          panel.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  /* ---------- боковое оглавление ---------- */
  var drawer, backdrop, drawerBody, lastFocus;

  function drawerHTML() {
    var last = load(KEYS.last, null);
    var marks = load(KEYS.marks, []);
    var visited = load(KEYS.visited, []);
    var html = '';

    html += '<div class="drawer-links">' +
      '<a href="index.html">Главная</a><a href="o-romane.html">О романе</a><a href="ob-avtore.html">Об авторе</a>' +
      '<a href="personazhi.html">Персонажи</a><a href="temy.html">Темы и символы</a><a href="kontekst.html">Данциг и эпоха</a>' +
      '<a href="slovar.html">Словарь</a></div>';

    if (CH.length) {
      var done = visited.filter(function (s) { return !!chapterBySlug(s); }).length;
      var pct = Math.round(done / CH.length * 100);
      html += '<div class="drawer-progress">Прочитано ' + done + ' из ' + CH.length + ' глав' +
        '<div class="bar"><span style="width:' + pct + '%"></span></div></div>';
    }

    if (last && last.slug && chapterBySlug(last.slug)) {
      html += '<div class="drawer-section"><h3>Продолжить чтение</h3><ol><li>' +
        '<a href="' + esc(last.slug) + '.html#continue"><span class="num">' + esc(last.n) + '</span><span>' + esc(last.title) + '</span><span class="done">→</span></a>' +
        '</li></ol></div>';
    }

    if (marks.length) {
      html += '<div class="drawer-section"><h3>Закладки</h3><ol>';
      marks.forEach(function (s) {
        var c = chapterBySlug(s);
        if (!c) return;
        html += '<li><a href="' + c.slug + '.html"' + (c.slug === slug ? ' aria-current="page"' : '') + '>' +
          '<span class="num">' + c.n + '</span><span>' + esc(c.title) + '</span><span class="done">★</span></a></li>';
      });
      html += '</ol></div>';
    }

    BOOKS.forEach(function (b) {
      html += '<div class="drawer-section"><h3>' + esc(b.title) + ' · ' + esc(b.years) + '</h3><ol>';
      CH.filter(function (c) { return c.book === b.id; }).forEach(function (c) {
        var cur = c.slug === slug;
        html += '<li><a href="' + c.slug + '.html"' + (cur ? ' aria-current="page"' : '') + '>' +
          '<span class="num">' + c.n + '</span><span>' + esc(c.title) + '</span>' +
          (visited.indexOf(c.slug) > -1 ? '<span class="done" title="Прочитано">✓</span>' : '<span></span>') +
          '</a></li>';
      });
      html += '</ol></div>';
    });
    return html;
  }

  function buildDrawer() {
    backdrop = document.createElement('div');
    backdrop.className = 'drawer-backdrop';
    drawer = document.createElement('aside');
    drawer.className = 'drawer';
    drawer.id = 'drawer';
    drawer.setAttribute('aria-label', 'Оглавление');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML =
      '<div class="drawer-head"><h2>Оглавление</h2>' +
      '<button type="button" class="tool-btn" id="drawerClose" aria-label="Закрыть оглавление">✕</button></div>' +
      '<div class="drawer-body"></div>';
    drawerBody = $('.drawer-body', drawer);
    drawerBody.innerHTML = drawerHTML();
    body.appendChild(backdrop);
    body.appendChild(drawer);

    backdrop.addEventListener('click', closeDrawer);
    $('#drawerClose', drawer).addEventListener('click', closeDrawer);
    var tocBtn = $('#tocBtn');
    if (tocBtn) {
      tocBtn.setAttribute('aria-expanded', 'false');
      tocBtn.addEventListener('click', function () {
        if (body.classList.contains('drawer-open')) closeDrawer(); else openDrawer();
      });
    }
  }
  function refreshDrawer() { if (drawerBody) drawerBody.innerHTML = drawerHTML(); }
  function openDrawer() {
    refreshDrawer();
    lastFocus = document.activeElement;
    body.classList.add('drawer-open');
    drawer.setAttribute('aria-hidden', 'false');
    var tocBtn = $('#tocBtn');
    if (tocBtn) tocBtn.setAttribute('aria-expanded', 'true');
    var cur = $('a[aria-current="page"]', drawerBody);
    if (cur) cur.scrollIntoView({ block: 'center' });
    setTimeout(function () { $('#drawerClose', drawer).focus(); }, 50);
  }
  function closeDrawer() {
    body.classList.remove('drawer-open');
    drawer.setAttribute('aria-hidden', 'true');
    var tocBtn = $('#tocBtn');
    if (tocBtn) tocBtn.setAttribute('aria-expanded', 'false');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- лента прогресса и кнопка «наверх» ---------- */
  function initScrollUI() {
    var bar = $('#progressBar');
    var top = document.createElement('button');
    top.type = 'button';
    top.className = 'to-top';
    top.setAttribute('aria-label', 'Наверх');
    top.innerHTML = '↑';
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    body.appendChild(top);

    function onScroll() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var y = window.scrollY || h.scrollTop;
      if (bar) bar.style.width = (max > 0 ? Math.min(100, y / max * 100) : 0) + '%';
      top.classList.toggle('show', y > 900);
    }
    window.addEventListener('scroll', throttle(onScroll, 50), { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* ---------- текущий пункт меню ---------- */
  function markCurrentNav() {
    var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (file === '') file = 'index.html';
    $$('.site-nav a, .site-footer nav a').forEach(function (a) {
      var href = (a.getAttribute('href') || '').split('#')[0].toLowerCase();
      if (href === file) a.setAttribute('aria-current', 'page');
    });
  }

  /* ---------- страница главы ---------- */
  function initChapter() {
    var ch = chapterBySlug(slug);
    if (!ch) return;

    var visited = load(KEYS.visited, []);
    if (visited.indexOf(slug) < 0) { visited.push(slug); save(KEYS.visited, visited); }

    var saveLast = throttle(function () {
      save(KEYS.last, { slug: slug, n: ch.n, title: ch.title, y: Math.round(window.scrollY || 0), t: Date.now() });
    }, 400);
    window.addEventListener('scroll', saveLast, { passive: true });
    window.addEventListener('pagehide', saveLast);
    saveLast();

    if (location.hash === '#continue') {
      var last = load(KEYS.last, null);
      if (last && last.slug === slug && last.y > 120) {
        setTimeout(function () {
          window.scrollTo({ top: last.y, behavior: 'auto' });
          toast('Продолжаем с места остановки');
        }, 80);
      }
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    }

    var bm = $('#bookmarkBtn');
    if (bm) {
      var renderBm = function () {
        var on = load(KEYS.marks, []).indexOf(slug) > -1;
        bm.setAttribute('aria-pressed', String(on));
        bm.innerHTML = (on ? '★ ' : '☆ ') + '<span>' + (on ? 'В закладках' : 'Закладка') + '</span>';
      };
      renderBm();
      bm.addEventListener('click', function () {
        var marks = load(KEYS.marks, []);
        var i = marks.indexOf(slug);
        if (i > -1) marks.splice(i, 1); else marks.push(slug);
        marks.sort(function (a, b) { return (chapterBySlug(a) || {}).n - (chapterBySlug(b) || {}).n; });
        save(KEYS.marks, marks);
        renderBm();
        refreshDrawer();
        toast(i > -1 ? 'Закладка снята' : 'Закладка добавлена');
      });
    }

    var unread = $('#unreadBtn');
    if (unread) {
      unread.addEventListener('click', function () {
        var v = load(KEYS.visited, []);
        var i = v.indexOf(slug);
        if (i > -1) { v.splice(i, 1); save(KEYS.visited, v); refreshDrawer(); toast('Глава отмечена как непрочитанная'); }
      });
    }
  }

  /* ---------- главная ---------- */
  function initHome() {
    var last = load(KEYS.last, null);
    var visited = load(KEYS.visited, []).filter(function (s) { return !!chapterBySlug(s); });
    var box = $('#continueBox');
    if (box && last && last.slug && chapterBySlug(last.slug)) {
      box.innerHTML = '<span>Вы остановились на главе ' + esc(last.n) + ':</span> <b>' + esc(last.title) + '</b>' +
        '<a href="' + esc(last.slug) + '.html#continue">Продолжить →</a>';
      box.hidden = false;
    }
    var prog = $('#readProgress');
    if (prog && visited.length) {
      prog.textContent = 'Прочитано ' + visited.length + ' ' + plural(visited.length, 'глава', 'главы', 'глав') + ' из ' + CH.length;
      prog.hidden = false;
    }
    $$('.chapter-list a[data-slug]').forEach(function (a) {
      if (visited.indexOf(a.getAttribute('data-slug')) > -1) a.classList.add('visited');
    });
    var startBtn = $('#startBtn');
    if (startBtn && last && last.slug && chapterBySlug(last.slug)) {
      startBtn.textContent = 'Продолжить чтение';
      startBtn.setAttribute('href', last.slug + '.html#continue');
    }
  }

  /* ---------- клавиатура ---------- */
  function initKeys() {
    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (t && /^(input|textarea|select)$/i.test(t.tagName)) return;
      if (e.key === 'Escape') {
        if (body.classList.contains('drawer-open')) closeDrawer();
        var p = $('#settings'); if (p) p.classList.remove('open');
        return;
      }
      if (e.key === 'o' || e.key === 'O' || e.key === 'щ' || e.key === 'Щ') {
        if (body.classList.contains('drawer-open')) closeDrawer(); else openDrawer();
        return;
      }
      if (page !== 'chapter') return;
      if (e.key === 'ArrowRight') {
        var n = $('a.next[href]'); if (n) location.href = n.getAttribute('href');
      } else if (e.key === 'ArrowLeft') {
        var pv = $('a.prev[href]'); if (pv) location.href = pv.getAttribute('href');
      }
    });
  }

  /* ---------- запуск ---------- */
  function init() {
    applySettings();
    buildSettings();
    buildDrawer();
    initScrollUI();
    markCurrentNav();
    initKeys();
    applySettings();
    if (page === 'chapter') initChapter();
    if (page === 'home') initHome();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
