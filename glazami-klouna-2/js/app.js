/* Глазами клоуна — читательский путеводитель (vanilla JS, без зависимостей) */
(function () {
  'use strict';

  var TOTAL = 25;

  /* Структура книги: 8 частей, 25 глав (в оригинале — без заголовков) */
  var PARTS = [
    { n: 1, roman: 'I', href: 'part-01.html', title: 'Возвращение',
      chapters: [[1, 'Приезд в Бонн'], [2, 'Квартира и анекдот Кинкеля'], [3, 'Коньяк и телефонная книга'], [4, 'Генриетта'], [5, 'Разговор с матерью']] },
    { n: 2, roman: 'II', href: 'part-02.html', title: 'Мария',
      chapters: [[6, 'Причины падения'], [7, 'Первая ночь'], [8, 'Ганновер и семинарист']] },
    { n: 3, roman: 'III', href: 'part-03.html', title: 'Друзья и агент',
      chapters: [[9, 'Фредебёйли и Кинкель'], [10, 'Игра «Не сердись, человек»'], [11, 'Агент']] },
    { n: 4, roman: 'IV', href: 'part-04.html', title: 'Католический круг',
      chapters: [[12, 'Оснабрюк'], [13, 'Прелат Зоммервильд'], [14, 'Дом на склоне']] },
    { n: 5, roman: 'V', href: 'part-05.html', title: 'Отец',
      chapters: [[15, 'Визит отца'], [16, 'Последняя монета'], [17, 'Гитлерюгенд']] },
    { n: 6, roman: 'VI', href: 'part-06.html', title: 'Вера',
      chapters: [[18, 'Конвикт'], [19, 'Мазурка'], [20, 'Телефонная будка']] },
    { n: 7, roman: 'VII', href: 'part-07.html', title: 'Существование',
      chapters: [[21, 'Прожиточный минимум'], [22, 'Балкон'], [23, 'Белое лицо']] },
    { n: 8, roman: 'VIII', href: 'part-08.html', title: 'Вокзал',
      chapters: [[24, 'Звонок Лео'], [25, 'Гитара на ступенях']] }
  ];

  var KEY = { settings: 'boll-settings', read: 'boll-read', progress: 'boll-progress', last: 'boll-last' };
  var DEFAULTS = { theme: 'light', font: 'serif', width: 'normal', fs: 19 };
  var root = document.documentElement;
  var pageName = (location.pathname.split('/').pop() || 'index.html');
  var seen = {};
  var lastSave = 0;

  /* ---------- утилиты ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* режим приватного просмотра */ }
  }
  function partByHref(href) {
    for (var i = 0; i < PARTS.length; i++) { if (PARTS[i].href === href) return PARTS[i]; }
    return null;
  }

  /* ---------- настройки чтения ---------- */
  function getSettings() { return Object.assign({}, DEFAULTS, load(KEY.settings, {})); }

  function applySettings(s) {
    if (s.theme === 'light') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', s.theme);
    if (s.font === 'sans') root.setAttribute('data-font', 'sans'); else root.removeAttribute('data-font');
    if (s.width === 'normal') root.removeAttribute('data-width'); else root.setAttribute('data-width', s.width);
    if (s.fs === DEFAULTS.fs) root.style.removeProperty('--fs'); else root.style.setProperty('--fs', s.fs + 'px');
  }

  function updateSettings(patch) {
    var s = Object.assign(getSettings(), patch);
    save(KEY.settings, s);
    applySettings(s);
    syncPanel(s);
  }

  function buildPanel() {
    var panel = $('#settings-panel');
    if (!panel) return;
    panel.innerHTML =
      '<div class="settings-group"><h4>Тема</h4><div class="seg" data-group="theme">' +
        '<button type="button" data-value="light">Светлая</button>' +
        '<button type="button" data-value="sepia">Сепия</button>' +
        '<button type="button" data-value="dark">Тёмная</button></div></div>' +
      '<div class="settings-group"><h4>Шрифт</h4><div class="seg" data-group="font">' +
        '<button type="button" data-value="serif">С засечками</button>' +
        '<button type="button" data-value="sans">Без засечек</button></div></div>' +
      '<div class="settings-group"><h4>Ширина текста</h4><div class="seg" data-group="width">' +
        '<button type="button" data-value="narrow">Узкая</button>' +
        '<button type="button" data-value="normal">Обычная</button>' +
        '<button type="button" data-value="wide">Широкая</button></div></div>' +
      '<div class="settings-group"><h4>Размер текста</h4><div class="size-row">' +
        '<button type="button" data-size="-1" aria-label="Меньше">A−</button>' +
        '<output id="fs-out">19 px</output>' +
        '<button type="button" data-size="1" aria-label="Больше">A+</button></div></div>' +
      '<button class="reset" type="button" data-reset>Сбросить настройки</button>';

    panel.addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (!t) return;
      var s = getSettings();
      if (t.parentNode && t.parentNode.dataset.group && t.dataset.value !== undefined) {
        var patch = {};
        patch[t.parentNode.dataset.group] = t.dataset.value;
        updateSettings(patch);
      } else if (t.dataset.size) {
        var fs = Math.min(26, Math.max(15, s.fs + parseInt(t.dataset.size, 10)));
        updateSettings({ fs: fs });
      } else if (t.hasAttribute('data-reset')) {
        save(KEY.settings, DEFAULTS);
        applySettings(DEFAULTS);
        syncPanel(DEFAULTS);
      }
    });
    syncPanel(getSettings());
  }

  function syncPanel(s) {
    var panel = $('#settings-panel');
    if (!panel) return;
    $all('.seg', panel).forEach(function (seg) {
      var g = seg.dataset.group;
      $all('button', seg).forEach(function (b) {
        b.setAttribute('aria-pressed', String(s[g] === b.dataset.value));
      });
    });
    var out = $('#fs-out', panel);
    if (out) out.textContent = s.fs + ' px';
  }

  function toggleSettings(force) {
    var panel = $('#settings-panel');
    if (!panel) return;
    var open = typeof force === 'boolean' ? force : panel.hidden;
    panel.hidden = !open;
    $all('[data-action="settings"]').forEach(function (b) { b.setAttribute('aria-expanded', String(open)); });
  }

  /* ---------- шапка: мобильное меню и кнопка оглавления ---------- */
  function buildHeaderTools() {
    var tools = $('.header-tools');
    if (!tools) return;
    var nav = $('.site-nav');
    if (nav) {
      var nb = document.createElement('button');
      nb.type = 'button';
      nb.className = 'btn-icon only-mobile nav-toggle';
      nb.setAttribute('aria-label', 'Меню');
      nb.setAttribute('aria-expanded', 'false');
      nb.textContent = '☰';
      tools.insertBefore(nb, tools.firstChild);
      nb.addEventListener('click', function () {
        var open = !nav.classList.contains('is-open');
        nav.classList.toggle('is-open', open);
        nb.setAttribute('aria-expanded', String(open));
      });
    }
    if ($('.reader')) {
      var tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'btn-icon toc-open-btn';
      tb.setAttribute('aria-expanded', 'false');
      tb.textContent = 'Оглавление';
      tools.insertBefore(tb, tools.firstChild);
    }
  }

  /* ---------- отметки о прочитанном ---------- */
  function getRead() { return load(KEY.read, []); }

  function refreshReadMarks() {
    var r = getRead();
    $all('[data-ch]').forEach(function (el) {
      el.classList.toggle('is-read', r.indexOf(Number(el.dataset.ch)) !== -1);
    });
    $all('.chapter').forEach(function (sec) {
      var tag = $('.chap-no', sec);
      if (tag) tag.classList.toggle('read-tag', r.indexOf(Number(sec.dataset.ch)) !== -1);
    });
  }

  /* ---------- страница-часть: оглавление, время чтения, возобновление ---------- */
  function initReader() {
    var reader = $('.reader');
    if (!reader) return;
    var article = $('.article', reader);
    var part = partByHref(pageName);

    var aside = document.createElement('aside');
    aside.className = 'toc';
    aside.id = 'toc';
    aside.setAttribute('aria-label', 'Оглавление книги');
    aside.innerHTML =
      '<p class="toc-title">Части и главы</p>' +
      PARTS.map(function (p) {
        var cur = part && part.n === p.n;
        return '<div class="toc-part"><a href="' + p.href + '"' + (cur ? ' class="is-current" aria-current="true"' : '') + '>' +
          '<span class="roman">' + p.roman + '</span>' + esc(p.title) + '</a>' +
          '<ul class="toc-chapters">' +
          p.chapters.map(function (c) {
            return '<li><a href="' + p.href + '#ch-' + c[0] + '" data-ch="' + c[0] + '">' +
              '<span>' + esc(c[1]) + '</span></a></li>';
          }).join('') +
          '</ul></div>';
      }).join('') +
      '<a class="toc-all" href="contents.html">Полное оглавление →</a>';
    reader.insertBefore(aside, article);

    var backdrop = document.createElement('div');
    backdrop.className = 'toc-backdrop';
    backdrop.hidden = true;
    document.body.appendChild(backdrop);

    function setToc(open) {
      aside.classList.toggle('is-open', open);
      backdrop.hidden = !open;
      var b = $('.toc-open-btn');
      if (b) b.setAttribute('aria-expanded', String(open));
    }
    backdrop.addEventListener('click', function () { setToc(false); });
    var tocBtn = $('.toc-open-btn');
    if (tocBtn) tocBtn.addEventListener('click', function () { setToc(!aside.classList.contains('is-open')); });
    aside.addEventListener('click', function (e) {
      if (e.target.closest('a') && window.innerWidth < 1024) setToc(false);
    });

    var words = (article.textContent || '').trim().split(/\s+/).length;
    var mins = Math.max(1, Math.round(words / 190));
    $all('[data-readtime]').forEach(function (el) { el.textContent = '≈ ' + mins + ' мин чтения'; });

    if (part) save(KEY.last, { href: part.href, roman: part.roman, title: part.title });

    var prog = load(KEY.progress, {});
    var saved = prog[pageName];
    if (!location.hash && typeof saved === 'number' && saved > 0.03 && saved < 0.92) showResume(saved);
  }

  function showResume(ratio) {
    var box = document.createElement('div');
    box.className = 'resume';
    box.setAttribute('role', 'status');
    box.innerHTML = '<span>Вы остановились на этом месте.</span>' +
      '<button type="button" data-go>Продолжить</button>' +
      '<button type="button" class="ghost" data-x>Закрыть</button>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-go')) {
        var max = root.scrollHeight - window.innerHeight;
        window.scrollTo({ top: ratio * max, behavior: 'smooth' });
        box.remove();
      } else if (e.target.hasAttribute('data-x')) {
        box.remove();
      }
    });
    setTimeout(function () { if (box.parentNode) box.remove(); }, 12000);
  }

  /* ---------- главная ---------- */
  function initHome() {
    var box = $('#continue-box');
    if (!box) return;
    var last = load(KEY.last, null);
    var read = getRead().length;
    if (last) {
      box.hidden = false;
      var link = $('#continue-link', box);
      link.textContent = 'Часть ' + last.roman + '. ' + last.title;
      link.href = last.href;
      if (read) {
        var extra = document.createElement('span');
        extra.textContent = 'Прочитано глав: ' + read + ' из ' + TOTAL;
        extra.style.color = 'var(--muted)';
        box.appendChild(extra);
      }
    }
  }

  /* ---------- оглавление ---------- */
  function renderSummary() {
    var box = $('#progress-summary');
    if (!box) return;
    var n = getRead().length;
    var pct = Math.round(n / TOTAL * 100);
    box.innerHTML =
      '<div><b>Прочитано глав: ' + n + ' из ' + TOTAL + '</b></div>' +
      '<div class="bar"><span style="width:' + pct + '%"></span></div>' +
      '<button type="button" data-reset-read>Сбросить отметки</button>';
  }

  function initContents() {
    var list = $('#contents-list');
    if (!list) return;
    list.innerHTML = PARTS.map(function (p) {
      var first = p.chapters[0][0];
      var last = p.chapters[p.chapters.length - 1][0];
      return '<section class="contents-part">' +
        '<h2><a href="' + p.href + '">Часть ' + p.roman + '. ' + esc(p.title) + '</a></h2>' +
        '<p class="sub">Главы ' + first + '–' + last + '</p>' +
        '<ol>' + p.chapters.map(function (c) {
          return '<li data-ch="' + c[0] + '"><a href="' + p.href + '#ch-' + c[0] + '">' + esc(c[1]) + '</a></li>';
        }).join('') + '</ol></section>';
    }).join('');
    renderSummary();
    var summary = $('#progress-summary');
    if (summary) {
      summary.addEventListener('click', function (e) {
        if (!e.target.hasAttribute('data-reset-read')) return;
        if (window.confirm('Сбросить отметки о прочитанном?')) {
          save(KEY.read, []);
          refreshReadMarks();
          renderSummary();
        }
      });
    }
    refreshReadMarks();
  }

  /* ---------- прокрутка: прогресс, отметки глав, сохранение места ---------- */
  function onScroll() {
    var max = root.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? window.scrollY / max : 0;

    var bar = $('#progress-bar');
    if (bar) bar.style.width = (ratio * 100).toFixed(2) + '%';

    var top = $('.to-top');
    if (top) top.classList.toggle('is-visible', window.scrollY > 600);

    if (!$('.reader')) return;

    var r = getRead();
    var changed = false;
    $all('.chapter').forEach(function (sec) {
      var n = Number(sec.dataset.ch);
      var rect = sec.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.8 && rect.bottom > 0) seen[n] = true;
      if (seen[n] && rect.bottom < window.innerHeight * 0.55 && r.indexOf(n) === -1) {
        r.push(n);
        changed = true;
      }
    });
    if (ratio > 0.97) {
      var part = partByHref(pageName);
      if (part) part.chapters.forEach(function (c) {
        if (r.indexOf(c[0]) === -1) { r.push(c[0]); changed = true; }
      });
    }
    if (changed) { save(KEY.read, r); refreshReadMarks(); }

    var now = Date.now();
    if (now - lastSave > 800) {
      lastSave = now;
      var prog = load(KEY.progress, {});
      prog[pageName] = Number(ratio.toFixed(4));
      save(KEY.progress, prog);
    }
  }

  function initToTop() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'to-top';
    btn.setAttribute('aria-label', 'Наверх');
    btn.textContent = '↑';
    document.body.appendChild(btn);
    btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ---------- клавиатура ---------- */
  function isTyping(el) {
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
  }

  function initKeys() {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        toggleSettings(false);
        var toc = $('#toc');
        if (toc && toc.classList.contains('is-open')) {
          toc.classList.remove('is-open');
          var bd = $('.toc-backdrop');
          if (bd) bd.hidden = true;
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        var sel = e.key === 'ArrowLeft' ? '.part-nav .prev' : '.part-nav .next';
        var a = $(sel);
        if (a && $('.reader')) window.location.href = a.getAttribute('href');
      }
    });
  }

  /* ---------- запуск ---------- */
  function init() {
    applySettings(getSettings());
    buildPanel();
    buildHeaderTools();
    $all('[data-action="settings"]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); toggleSettings(); });
    });
    document.addEventListener('pointerdown', function (e) {
      var panel = $('#settings-panel');
      if (!panel || panel.hidden) return;
      if (panel.contains(e.target) || e.target.closest('[data-action="settings"]')) return;
      toggleSettings(false);
    });

    initReader();
    initHome();
    initContents();
    initToTop();
    initKeys();

    refreshReadMarks();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
