/* ============================================================
   Игра в бисер — читальный зал: навигация, настройки, прогресс
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'biser.v1';

  /* ---------- структура книги ---------- */
  var PARTS = [
    {
      label: 'Введение',
      items: [
        { f: 'vvedenie.html', n: 'Введ.', t: 'Игра в бисер', s: 'Опыт общепонятного введения в её историю' }
      ]
    },
    {
      label: 'Жизнеописание Магистра игры Иозефа Кнехта',
      items: [
        { f: 'prizvanie.html',     n: '1',  t: 'Призвание' },
        { f: 'valdcel.html',       n: '2',  t: 'Вальдцель' },
        { f: 'student-gody.html',  n: '3',  t: 'Студенческие годы' },
        { f: 'dva-ordena.html',    n: '4',  t: 'Два ордена' },
        { f: 'missiya.html',       n: '5',  t: 'Миссия' },
        { f: 'magister-ludi.html', n: '6',  t: 'Magister Ludi' },
        { f: 'na-sluzhbe.html',    n: '7',  t: 'На службе' },
        { f: 'dva-polyusa.html',   n: '8',  t: 'Два полюса' },
        { f: 'odin-razgovor.html', n: '9',  t: 'Один разговор' },
        { f: 'prigotovleniya.html',n: '10', t: 'Приготовления' },
        { f: 'zayavlenie.html',    n: '11', t: 'Заявление' },
        { f: 'legenda.html',       n: '12', t: 'Легенда' }
      ]
    },
    {
      label: 'Сочинения, оставшиеся от Иозефа Кнехта',
      items: [
        { f: 'stikhi.html',   n: 'Стихи', t: 'Стихи школьных и студенческих лет' },
        { f: 'kudesnik.html', n: '1',     t: 'Кудесник' },
        { f: 'ispovednik.html', n: '2',   t: 'Исповедник' },
        { f: 'indiya.html',   n: '3',     t: 'Индийское жизнеописание' },
        { f: 'palomnikam.html', n: '—',   t: 'Паломникам в Страну Востока' }
      ]
    },
    {
      label: 'Комментарии',
      items: [
        { f: 'o-knige.html',  n: '✳', t: 'О романе' },
        { f: 'personazhi.html', n: '✳', t: 'Герои' },
        { f: 'citaty.html',   n: '✳', t: 'Цитаты' },
        { f: 'razbor.html',   n: '✳', t: 'Разбор и смыслы' }
      ]
    }
  ];

  var SEQUENCE = [];
  PARTS.forEach(function (p) {
    p.items.forEach(function (it) { SEQUENCE.push({ f: it.f, t: it.t, n: it.n }); });
  });

  var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (!/\.html?$/.test(file)) file = 'index.html';
  var here = SEQUENCE.filter(function (x) { return x.f === file; })[0] || null;
  var isHome = file === 'index.html';
  var idx = here ? SEQUENCE.indexOf(here) : -1;

  /* ---------- настройки ---------- */
  var S = { theme: null, fs: 1, lh: 1, font: 'serif' };
  try { var raw = localStorage.getItem(KEY); if (raw) S = JSON.parse(raw); } catch (e) {}
  if (!S.theme) {
    S.theme = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  var FONTS = { serif: "'Literata',Georgia,serif", system: "Georgia,'Times New Roman',serif" };

  function apply() {
    document.documentElement.setAttribute('data-theme', S.theme);
    document.documentElement.style.setProperty('--fs', (1.125 * S.fs).toFixed(3) + 'rem');
    document.documentElement.style.setProperty('--lh', ([1.6, 1.8, 2.05][S.lh - 1] || 1.8));
    document.body.style.fontFamily = FONTS[S.font] || FONTS.serif;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    document.querySelectorAll('[data-set]').forEach(function (b) {
      var p = b.getAttribute('data-set').split(':');
      b.setAttribute('aria-pressed', String(S[p[0]] == p[1] || (p[0] === 'theme' && S.theme === p[1])));
    });
  }

  /* ---------- верхняя полоса ---------- */
  var top = document.createElement('header');
  top.className = 'top';
  top.innerHTML =
    '<a class="brand" href="index.html"><b>Игра в бисер</b><span>Герман Гессе</span></a>' +
    '<span class="spacer"></span>' +
    (isHome ? '' : '<button class="tbtn" id="menuBtn" aria-expanded="false" aria-controls="side"><span class="dot"></span>Оглавление</button>') +
    '<button class="tbtn" id="setBtn" aria-expanded="false" aria-controls="panel">Настройки чтения</button>' +
    '<button class="tbtn" id="themeBtn" title="Сменить тему">' + (S.theme === 'dark' ? '☀' : '☾') + ' Тема</button>';
  document.body.insertBefore(top, document.body.firstChild);

  var panel = document.createElement('div');
  panel.className = 'settings';
  panel.id = 'panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Настройки чтения');
  panel.innerHTML =
    '<h4>Размер шрифта</h4><div class="row">' +
    '<button class="chip" data-set="fs:0.9" data-act="fs:0.9">А</button>' +
    '<button class="chip" data-set="fs:1" data-act="fs:1">А</button>' +
    '<button class="chip" data-set="fs:1.12" data-act="fs:1.12">А</button>' +
    '<button class="chip" data-set="fs:1.25" data-act="fs:1.25">А</button>' +
    '<button class="chip" data-set="fs:1.4" data-act="fs:1.4">А</button></div>' +
    '<h4>Интерлиньяж</h4><div class="row">' +
    '<button class="chip" data-act="lh:1">Плотно</button>' +
    '<button class="chip" data-act="lh:2">Обычно</button>' +
    '<button class="chip" data-act="lh:3">Вольно</button></div>' +
    '<h4>Шрифт</h4><div class="row">' +
    '<button class="chip" data-act="font:serif">Literata</button>' +
    '<button class="chip" data-act="font:system">Системный</button></div>' +
    '<h4>Тема</h4><div class="row">' +
    '<button class="chip" data-act="theme:light">Светлая</button>' +
    '<button class="chip" data-act="theme:dark">Тёмная</button></div>' +
    '<p class="note">Настройки и место чтения запоминаются в этом браузере.</p>';
  document.body.appendChild(panel);

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (b) {
      var p = b.getAttribute('data-act').split(':');
      var k = p[0], v = p[1];
      if (k === 'fs') S.fs = parseFloat(v);
      else if (k === 'lh') S.lh = parseInt(v, 10);
      else S[k] = v;
      apply();
      syncThemeBtn();
      e.preventDefault();
      return;
    }
    if (e.target.closest('#themeBtn')) {
      S.theme = S.theme === 'dark' ? 'light' : 'dark';
      apply(); syncThemeBtn(); e.preventDefault(); return;
    }
    if (e.target.closest('#setBtn')) {
      var open = panel.classList.toggle('open');
      top.querySelector('#setBtn').setAttribute('aria-expanded', String(open));
      e.preventDefault(); return;
    }
    if (e.target.closest('#menuBtn')) {
      var o = document.body.classList.toggle('nav-open');
      var mb = top.querySelector('#menuBtn');
      if (mb) mb.setAttribute('aria-expanded', String(o));
      e.preventDefault(); return;
    }
    if (e.target.classList && e.target.classList.contains('scrim')) {
      document.body.classList.remove('nav-open');
      var m = top.querySelector('#menuBtn'); if (m) m.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      panel.classList.remove('open');
      document.body.classList.remove('nav-open');
    }
    if (!isHome && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (e.key === 'ArrowRight' && nxt) location.href = nxt.f;
      if (e.key === 'ArrowLeft' && prv) location.href = prv.f;
    }
  });
  function syncThemeBtn() {
    var b = top.querySelector('#themeBtn');
    if (b) b.innerHTML = (S.theme === 'dark' ? '☀' : '☾') + ' Тема';
  }

  /* ---------- боковое оглавление ---------- */
  var side = document.getElementById('side');
  if (side && !isHome) {
    var html = '<div class="side-in"><p class="side-title">Содержание</p>';
    PARTS.forEach(function (p) {
      html += '<div class="toc-group"><h3>' + p.label + '</h3><ol>';
      p.items.forEach(function (it) {
        var cur = it.f === file;
        html += '<li><a href="' + it.f + '"' + (cur ? ' aria-current="page"' : '') + '><em>' + it.n + '</em><span>' + it.t + '</span></a></li>';
      });
      html += '</ol></div>';
    });
    html += '<div class="side-extra"><a href="index.html">← Заглавная страница</a></div>' +
            '<div class="side-status" id="sideStatus"></div></div>';
    side.innerHTML = html;
  }

  /* ---------- пагинация ---------- */
  var prv = idx > 0 ? SEQUENCE[idx - 1] : null;
  var nxt = idx >= 0 && idx < SEQUENCE.length - 1 ? SEQUENCE[idx + 1] : null;
  if (idx === 0) { prv = { f: 'index.html', t: 'Заглавная', n: '↑' }; }
  if (!isHome) {
    var pager = document.createElement('nav');
    pager.className = 'pager';
    pager.innerHTML =
      (prv ? '<a class="prev" href="' + prv.f + '"><span class="k">← ' + (prv.n ? 'Глава ' + prv.n : 'Назад') + '</span><span class="v">' + prv.t + '</span></a>' : '<span></span>') +
      (nxt ? '<a class="next" href="' + nxt.f + '"><span class="k">Глава ' + nxt.n + ' →</span><span class="v">' + nxt.t + '</span></a>' : '<span></span>');
    var art = document.querySelector('.chapter') || document.querySelector('.reader');
    if (art) art.parentNode.insertBefore(pager, art.nextSibling);
    else document.body.appendChild(pager);
  }

  /* ---------- полоса прогресса ---------- */
  var bar = document.createElement('div');
  bar.className = 'bar';
  document.body.insertBefore(bar, document.body.firstChild);
  if (!isHome) {
    var scrim = document.createElement('div');
    scrim.className = 'scrim';
    document.body.appendChild(scrim);
  }

  /* ---------- время чтения + прогресс главы ---------- */
  var text = document.querySelector('.chapter') || document.querySelector('.prose') || document.querySelector('.home-in');
  if (text && !isHome) {
    var words = (text.textContent || '').trim().split(/\s+/).length;
    var mins = Math.max(1, Math.round(words / 160));
    var st = document.getElementById('sideStatus');
    var seen = getSeen();
    seen[file] = 1; saveSeen(seen);
    var total = SEQUENCE.length, done = SEQUENCE.filter(function (x) { return seen[x.f]; }).length;
    if (st) st.innerHTML = 'Глава ≈ ' + mins + ' мин чтения<br>Прочитано разделов: ' + done + ' из ' + total;
    var t = document.createElement('small');
    t.className = 'meta';
    t.innerHTML = 'Комментарий-компаньон к роману Германа Гессе «Игра в бисер». ' +
      'Здесь — подробный разбор и пересказ по главам; читайте сам роман в издании перевода С. Апта.';
    text.appendChild(t);
  }

  function getSeen() { try { return JSON.parse(localStorage.getItem(KEY + ':seen') || '{}') || {}; } catch (e) { return {}; } }
  function saveSeen(o) { try { localStorage.setItem(KEY + ':seen', JSON.stringify(o)); } catch (e) {} }

  /* ---------- запоминание места чтения ---------- */
  var restoring = true;
  var posKey = KEY + ':pos:' + file;
  if (!isHome && !location.hash) {
    try {
      var y = parseFloat(localStorage.getItem(posKey) || '0');
      if (y > 40) requestAnimationFrame(function () { window.scrollTo(0, y); });
    } catch (e) {}
  }
  setTimeout(function () { restoring = false; }, 450);

  var raf = 0;
  function tick() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var y = window.scrollY || document.documentElement.scrollTop;
      var p = h > 0 ? Math.min(1, Math.max(0, y / h)) : 1;
      bar.style.width = (p * 100).toFixed(2) + '%';
      if (!isHome && !restoring) {
        try { if (p < 0.995) localStorage.setItem(posKey, String(Math.round(y))); } catch (e) {}
      }
    });
  }
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);

  apply(); syncThemeBtn(); tick();
})();
