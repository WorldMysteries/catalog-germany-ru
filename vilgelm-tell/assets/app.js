/* ============================================================
   Вильгельм Телль — читальное издание. Движок (чистый JS)
   ============================================================ */
(function () {
  'use strict';
  var D = window.TELL || { nav: [], quotes: [], acts: [], seed: [] };
  var KEY = { prefs: 'wt.prefs', pos: 'wt.pos', marks: 'wt.marks', notes: 'wt.notes' };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = {
    get: function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } }
  };
  var $ = function (s, c) { return (c || document).querySelector(s) };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)) };
  var MERGED = document.body.getAttribute('data-merged') === '1';

  /* ---------------- предпочтения ---------------- */
  var P = store.get(KEY.prefs, { theme: 'paper', fs: 1, measure: 1, face: 'serif' });
  var FS = [1, 1.0625, 1.15, 1.27];
  var ME = ['narrow', '', 'wide'];
  function applyPrefs() {
    var r = document.documentElement;
    r.setAttribute('data-theme', P.theme);
    r.style.setProperty('--fs', FS[P.fs] + 'rem');
    r.style.setProperty('--measure', P.measure === 0 ? '60ch' : (P.measure === 2 ? '82ch' : '70ch'));
    r.setAttribute('data-face', P.face);
    if (P.face === 'sans') r.style.setProperty('--font-body', '"Manrope","PT Sans",system-ui,sans-serif');
    else r.style.setProperty('--font-body', '"PT Serif",Georgia,serif');
    $$('.dock .row').forEach(function (row) {
      $$('button', row).forEach(function (b) {
        b.classList.toggle('on', b.dataset.val === (row.dataset.kind === 'theme' ? P.theme : String(P[row.dataset.kind])));
      });
    });
  }
  function savePrefs() { store.set(KEY.prefs, P); applyPrefs(); }

  /* ---------------- иконки ---------------- */
  var ic = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>',
    slider: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h10M18 8h2M4 16h4M12 16h8"/><circle cx="16" cy="8" r="2"/><circle cx="10" cy="16" r="2"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M8 7h7M8 11h5"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m12 4 2.5 5.2 5.5.8-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.5-.8Z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m4 12.5 5 5L20 6.5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  /* ---------------- шапка / подвал ---------------- */
  function currentPageId() {
    var p = $('.mpage[data-active]') || $('[data-page]');
    return p ? p.getAttribute('data-page') : 'home';
  }
  function buildChrome() {
    var here = currentPageId() + '.html';
    var h = document.createElement('header');
    h.className = 'chrome';
    h.innerHTML =
      '<div class="chrome__in">' +
      '<a class="brand" href="home.html"><span class="brand__seal">T</span><span class="brand__txt">' +
      '<span class="brand__title">Вильгельм Телль</span><span class="brand__sub">F. Schiller · 1804</span></span></a>' +
      '<nav class="nav" id="mainnav">' + D.nav.map(function (n) {
        return '<a href="' + n.href + '"' + (n.href === here ? ' aria-current="page"' : '') + '>' + n.label + '</a>';
      }).join('') + '</nav>' +
      '<div class="chrome__tools">' +
      '<button class="tool" id="btnSearch" title="Поиск по изданию (/)">' + ic.search + '</button>' +
      '<button class="tool" id="btnTheme" title="Тема оформления (T)">' + ic.moon + '</button>' +
      '<button class="tool" id="btnDock" title="Настройки чтения">' + ic.slider + '</button>' +
      '<button class="tool menu" id="btnMenu" title="Меню">' + ic.menu + '</button>' +
      '</div></div>' +
      '<div class="mobnav" id="mobnav">' + D.nav.map(function (n) {
        return '<a href="' + n.href + '">' + n.label + '</a>';
      }).join('') + '</div>';
    document.body.insertBefore(h, document.body.firstChild);

    var prog = document.createElement('div');
    prog.className = 'progress'; prog.id = 'prog';
    document.body.appendChild(prog);

    var dock = document.createElement('div');
    dock.className = 'dock'; dock.id = 'dock';
    dock.innerHTML =
      '<h5>Тема</h5><div class="row" data-kind="theme">' +
      '<button data-val="paper">Бумага</button><button data-val="sepia">Сепия</button><button data-val="night">Ночь</button></div>' +
      '<h5>Кегль</h5><div class="row" data-kind="fs">' +
      '<button data-val="0">Мелко</button><button data-val="1">Норма</button><button data-val="2">Крупно</button><button data-val="3">Очень</button></div>' +
      '<h5>Ширина строки</h5><div class="row" data-kind="measure">' +
      '<button data-val="0">Узкая</button><button data-val="1">Обычная</button><button data-val="2">Широкая</button></div>' +
      '<h5>Гарнитура</h5><div class="row" data-kind="face">' +
      '<button data-val="serif">Серифная</button><button data-val="sans">Гротеск</button></div>' +
      '<button class="btn ghost" id="btnReset" style="width:100%;justify-content:center">Сбросить</button>';
    document.body.appendChild(dock);

    var sr = document.createElement('div');
    sr.className = 'search'; sr.id = 'search';
    sr.innerHTML = '<div class="search__box"><input id="sq" type="search" placeholder="Кого ищем? «шляпа», «Рютли», «Паррицида»…" autocomplete="off">' +
      '<div class="search__hint" id="shint">Поиск по тексту актов, лицам, местам и цитатам · Esc — закрыть</div><div class="search__out" id="sout"></div></div>';
    document.body.appendChild(sr);

    var t = document.createElement('div'); t.className = 'toast'; t.id = 'toast'; document.body.appendChild(t);
    var np = document.createElement('div'); np.className = 'note-pop'; np.id = 'notepop'; document.body.appendChild(np);

    if (!$('footer.foot')) {
      var f = document.createElement('footer');
      f.className = 'foot';
      f.innerHTML = '<div class="foot__in">' +
        '<div><h6>Чтение</h6>' + D.acts.map(function (a, i) { return '<a href="akt-' + (i + 1) + '.html">Акт ' + a.n + ' — ' + a.title + '</a>' }).join('') + '</div>' +
        '<div><h6>Приложения</h6><a href="personazhi.html">Действующие лица</a><a href="pesa.html">О пьесе</a><a href="monologi.html">Монологи</a><a href="cytaty.html">Цитаты</a><a href="mesta.html">Места</a></div>' +
        '<div><h6>Проект</h6><a href="khronika.html">Хроника легенды</a><a href="dnevnik.html">Дневник читателя</a><a href="home.html">Титул издания</a></div>' +
        '<div><h6>О тексте</h6><p>Оригинал Фридриха Шиллера (1804) общественное достояние. Русский текст настоящего издания — литературный пересказ и новые стихи, выполненные для сайта; немецкие строки приведены по изданию Cotta, 1804.</p></div>' +
        '</div><div class="colophon">Aufzeichnung aus dem Vierwaldstätter See · читальное издание · Akt I–V</div>';
      document.body.appendChild(f);
    }
    applyPrefs();
  }

  /* ---------------- орнамент/ambient ---------------- */
  function ridge(el) {
    var w = 1440, layers = [
      { c: 'var(--glacier-deep)', o: .18, y: 150, s: 1.0, seed: 7 },
      { c: 'var(--glacier-deep)', o: .30, y: 190, s: .82, seed: 21 },
      { c: 'var(--ink)', o: .55, y: 240, s: .62, seed: 43 }
    ];
    function path(base, scale, sd) {
      var x = 0, p = 'M0,400 L0,' + base, rnd = mulberry(sd);
      while (x < w) {
        var step = 40 + rnd() * 120;
        var h = base - (30 + rnd() * 150) * scale;
        x += step; p += ' L' + x.toFixed(0) + ',' + h.toFixed(0);
      }
      return p + ' L' + w + ',400 Z';
    }
    var svg = '<svg viewBox="0 0 ' + w + ' 400" preserveAspectRatio="none" aria-hidden="true">';
    layers.forEach(function (L, i) {
      svg += '<path d="' + path(400 - L.y * .6, L.s, L.seed) + '" fill="' + L.c + '" opacity="' + L.o + '" data-l="' + i + '"></path>';
    });
    svg += '</svg>';
    el.innerHTML = svg;
    el.classList.add('ridge');
    if (!RM) {
      var host = el.closest('.hero') || el;
      host.addEventListener('mousemove', function (e) {
        var r = host.getBoundingClientRect(), dx = (e.clientX - r.width / 2) / r.width;
        $$('path', el).forEach(function (p, i) { p.style.transform = 'translateX(' + (dx * (i + 1) * 14).toFixed(1) + 'px)'; });
      });
      host.addEventListener('mouseleave', function () { $$('path', el).forEach(function (p) { p.style.transform = '' }) });
    }
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function snow(box, n) {
    if (RM) return;
    var rnd = mulberry(91), h = '';
    for (var i = 0; i < (n || 26); i++) {
      var s = 1.5 + rnd() * 3.2;
      h += '<i style="left:' + (rnd() * 100).toFixed(1) + '%;width:' + s.toFixed(1) + 'px;height:' + s.toFixed(1) +
        'px;animation-duration:' + (16 + rnd() * 26).toFixed(0) + 's;animation-delay:-' + (rnd() * 30).toFixed(0) + 's;opacity:' + (.25 + rnd() * .5).toFixed(2) + '"></i>';
    }
    box.innerHTML = h;
  }

  /* ---------------- чтение: оглавление, прогресс, отметки ---------------- */
  var marks = store.get(KEY.marks, {});
  function mkey(pid, sid) { return pid + '|' + sid }
  function buildReader(pid) {
    var page = $('[data-page="' + pid + '"]') || document;
    var reader = $('.reader', page); if (!reader) return;
    var rail = $('.rail', reader); if (!rail) return;
    var scenes = $$('.scene', reader);
    var toc = $('.toc', rail);
    if (toc && !toc.dataset.built) {
      toc.innerHTML = scenes.map(function (s) {
        var k = mkey(pid, s.dataset.ak || s.id), m = marks[k] || {};
        return '<a href="#' + s.id + '" data-to="' + s.id + '"' + (m.d ? ' class="done"' : '') + '><span class="num">' + (s.dataset.no || '') + '</span>' + (s.dataset.title || s.id) + '</a>';
      }).join('');
      toc.dataset.built = '1';
      toc.addEventListener('click', function (e) {
        var a = e.target.closest('a[data-to]'); if (!a) return;
        e.preventDefault();
        var t = document.getElementById(a.dataset.to);
        if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 78, behavior: RM ? 'auto' : 'smooth' });
      });
    }
    // кнопки у сцен
    scenes.forEach(function (s) {
      if (s.querySelector('.scene__foot')) return;
      var k = mkey(pid, s.dataset.ak || s.id), m = marks[k] || {};
      var foot = document.createElement('div'); foot.className = 'scene__foot';
      var nx = scenes[scenes.indexOf(s) + 1];
      foot.innerHTML =
        '<button class="btn ghost b-mark" data-k="' + k + '">' + ic.star + '<span>' + (m.b ? 'В закладках' : 'В закладки') + '</span></button>' +
        '<button class="btn ghost b-done" data-k="' + k + '">' + ic.check + '<span>' + (m.d ? 'Прочитано' : 'Отметить прочитанным') + '</span></button>' +
        (nx ? '<button class="btn ghost b-next" data-to="' + nx.id + '"><span>Следующая сцена</span>' + ic.arrow + '</button>' : '');
      s.appendChild(foot);
      foot.querySelector('.b-mark').addEventListener('click', function () { toggleMark(k, 'b', this) });
      foot.querySelector('.b-done').addEventListener('click', function () { toggleMark(k, 'd', this); updateRail(pid) });
      var nb = foot.querySelector('.b-next');
      if (nb) nb.addEventListener('click', function () {
        var t = document.getElementById(this.dataset.to);
        if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 78, behavior: RM ? 'auto' : 'smooth' });
      });
    });

    // счётчики
    var words = ($('.text', reader) || reader).textContent.trim().split(/\s+/).length;
    var mins = Math.max(1, Math.round(words / 165));
    var mEl = $('.rail__mins', rail); if (mEl) mEl.textContent = mins + ' мин чтения';
    updateRail(pid);

    // scrollspy
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          $$('.toc a', rail).forEach(function (a) { a.classList.toggle('is-active', a.dataset.to === en.target.id) });
        });
      }, { rootMargin: '-25% 0px -65% 0px' });
      scenes.forEach(function (s) { io.observe(s) });
    }
    // сноски
    $$('.fn', reader).forEach(function (f) {
      f.tabIndex = 0;
      f.addEventListener('click', function (e) {
        e.preventDefault();
        var scene = f.closest('.scene');
        var li = scene && scene.querySelector('.notes li:nth-child(' + f.textContent.trim() + ')');
        showNote(f, li ? li.textContent : f.dataset.note || '');
      });
      f.addEventListener('mouseenter', function () { showNote(f, f.dataset.note || '') });
      f.addEventListener('mouseleave', hideNote);
    });
    restorePos(pid, scenes);
  }
  function showNote(anchor, txt) {
    var np = $('#notepop'); if (!txt) return;
    np.textContent = txt; np.classList.add('on');
    var r = anchor.getBoundingClientRect();
    var top = Math.min(innerHeight - 140, r.bottom + 10);
    var left = Math.min(innerWidth - 360, Math.max(12, r.left - 20));
    np.style.top = top + 'px'; np.style.left = left + 'px';
  }
  function hideNote() { $('#notepop').classList.remove('on') }
  function toggleMark(k, flag, btn) {
    var m = marks[k] || {}; m[flag] = m[flag] ? 0 : 1; marks[k] = m; store.set(KEY.marks, marks);
    if (btn) {
      var span = btn.querySelector('span');
      if (flag === 'b') span.textContent = m.b ? 'В закладках' : 'В закладки';
      btn.classList.toggle('solid', !!m[flag]);
      btn.classList.toggle('ghost', !m[flag]);
      toast(m[flag] ? 'Отмечено' : 'Снято');
    }
  }
  function updateRail(pid) {
    var page = $('[data-page="' + pid + '"]') || document;
    var scenes = $$('.scene', page);
    var done = scenes.filter(function (s) { var m = marks[mkey(pid, s.dataset.ak || s.id)]; return m && m.d }).length;
    var bar = $('.rail__bar i', page); if (bar) bar.style.width = (done / scenes.length * 100) + '%';
    var pct = $('.rail__pct', page); if (pct) pct.textContent = done + ' / ' + scenes.length + ' сцен отмечено';
    $$('.toc a', page).forEach(function (a) {
      var el = document.getElementById(a.dataset.to);
      var m = marks[mkey(pid, (el && el.dataset.ak) || a.dataset.to)];
      a.classList.toggle('done', !!(m && m.d));
    });
  }
  function restorePos(pid, scenes) {
    var saved = store.get(KEY.pos, {})[pid];
    if (!saved || saved < 600) return;
    toast('Вы остановились здесь же, в прошлый раз.', 'Продолжить', function () { window.scrollTo({ top: saved, behavior: RM ? 'auto' : 'smooth' }) });
  }

  /* ---------------- прогресс и сохранение ---------------- */
  var tick = false;
  function onScroll() {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      var doc = document.documentElement;
      var p = doc.scrollTop / (doc.scrollHeight - doc.clientHeight || 1);
      var bar = $('#prog'); if (bar) bar.style.width = (Math.min(1, p) * 100).toFixed(2) + '%';
      var pid = currentPageId();
      var all = store.get(KEY.pos, {}); all[pid] = doc.scrollTop;
      clearTimeout(onScroll._t); onScroll._t = setTimeout(function () { store.set(KEY.pos, all) }, 350);
      tick = false;
    });
  }

  /* ---------------- поиск ---------------- */
  var IDX = null;
  function buildIndex() {
    if (IDX) return IDX;
    IDX = [];
    (D.seed || []).forEach(function (s) { IDX.push({ u: s.u, t: s.t, k: s.k, x: '' }) });
    (D.quotes || []).forEach(function (q) { IDX.push({ u: q.u, t: q.who + ' — ' + q.src, k: q.ru + ' ' + q.de + ' ' + q.who, x: q.ru }) });
    $$('.scene').forEach(function (sc) {
      var pg = sc.closest('[data-page]');
      if (!pg) return;
      var txt = sc.textContent.replace(/\s+/g, ' ');
      IDX.push({
        u: pg.getAttribute('data-page') + '.html', a: sc.id,
        t: (sc.dataset.no || 'Сцена') + ' · ' + (sc.dataset.title || ''),
        k: txt.slice(0, 2400), x: txt.slice(0, 190)
      });
    });
    $$('.person, .qcard, .chron li, .place', document).forEach(function (b) {
      var pg = b.closest('[data-page]'); if (!pg) return;
      IDX.push({ u: pg.getAttribute('data-page') + '.html', t: (b.dataset.t || b.querySelector('h3,h2') ? (b.dataset.t || (b.querySelector('h3,h2') || {}).textContent || b.textContent.slice(0, 40)) : ''), k: b.textContent.replace(/\s+/g, ' ').slice(0, 900) });
    });
    return IDX;
  }
  function norm(s) { return (s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9\s«».,—-]/gi, '') }
  function doSearch(q) {
    var out = $('#sout'), hint = $('#shint');
    var nq = norm(q);
    if (nq.length < 2) { out.innerHTML = ''; hint.textContent = 'Поиск по тексту актов, лицам, местам и цитатам · Esc — закрыть'; return }
    var terms = nq.split(/\s+/).filter(Boolean);
    var res = buildIndex().map(function (it) {
      var k = norm(it.k) + ' ' + norm(it.t);
      var s = 0;
      terms.forEach(function (t) {
        var i = k.indexOf(t);
        if (i >= 0) { s += 3 + (k.split(t).length - 1) + (norm(it.t).indexOf(t) >= 0 ? 6 : 0) }
      });
      return { it: it, s: s };
    }).filter(function (r) { return r.s > 0 }).sort(function (a, b) { return b.s - a.s }).slice(0, 14);
    hint.textContent = res.length + ' совпадений по запросу «' + q + '»';
    out.innerHTML = res.map(function (r) {
      var it = r.it;
      var snip = it.x || it.k.slice(0, 150);
      var rx = new RegExp('(' + terms.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }).join('|') + ')', 'ig');
      snip = snip.replace(rx, '<mark>$1</mark>');
      var base = it.u.replace(/\.html$/, '');
      var hashPart = it.a || (it.h) || (it.u.indexOf('#') > 0 ? it.u.split('#')[1] : '');
      var href = MERGED ? '#' + base + (hashPart ? '|' + hashPart : '') : base + '.html' + (hashPart ? '#' + hashPart : '');
      return '<a class="res" href="' + href + '"><span class="r1">' +
        pageLabel(it.u) + (it.a ? ' · ' + it.a.replace('sz-', 'сц. ') : '') + '</span><span class="r2">' + esc(it.t) + '</span><span class="r3">' + snip.slice(0, 180) + '…</span></a>';
    }).join('') || '<p class="empty">Ничего не найдено. Попробуйте «шляпа», «яблоко», «Рютли», «Паррицида».</p>';
  }
  function pageLabel(u) { var id = u.replace(/\.html/, ''); var m = { home: 'Титул', 'akt-1': 'Акт I', 'akt-2': 'Акт II', 'akt-3': 'Акт III', 'akt-4': 'Акт IV', 'akt-5': 'Акт V', personazhi: 'Лица', pesa: 'О пьесе', monologi: 'Монологи', cytaty: 'Цитаты', khronika: 'Хроника', mesta: 'Места', dnevnik: 'Дневник' }; return m[id] || id }
  function esc(s) { return (s || '').replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] }) }
  function openSearch(v) {
    var s = $('#search'); s.classList.toggle('open', v !== false);
    if (v !== false) { setTimeout(function () { $('#sq').focus() }, 40) }
  }

  /* ---------------- уведомления ---------------- */
  var tt;
  function toast(msg, label, cb) {
    var t = $('#toast');
    t.innerHTML = '<span>' + msg + '</span>' + (label ? '<button>' + label + '</button>' : '');
    t.classList.add('on'); clearTimeout(tt);
    if (label) t.querySelector('button').onclick = function () { t.classList.remove('on'); cb && cb() };
    tt = setTimeout(function () { t.classList.remove('on') }, label ? 9000 : 2600);
  }

  /* ---------------- титульная ---------------- */
  function initHome(pid) {
    if (pid !== 'home') return;
    var box = $('#quotebox');
    if (box && D.quotes.length && !box.getAttribute('data-built')) {
      box.setAttribute('data-built', '1');
      var i = 0, qs = D.quotes;
      var q = $('#qtext'), qd = $('#qde'), qc = $('#qwho'), dn = $('#qdots');
      dn.innerHTML = qs.map(function (_, k) { return '<button class="dot' + (k === 0 ? ' on' : '') + '" data-i="' + k + '" aria-label="цитата ' + (k + 1) + '"></button>' }).join('');
      function paint(n) {
        i = (n + qs.length) % qs.length;
        var it = qs[i];
        q.style.opacity = 0; qd.style.opacity = 0;
        setTimeout(function () {
          q.textContent = '«' + it.ru + '»'; qd.textContent = it.de; qc.textContent = it.who + ' · ' + it.src;
          $$('.dot', dn).forEach(function (d, k) { d.classList.toggle('on', k === i) });
          q.style.opacity = 1; qd.style.opacity = 1;
        }, RM ? 0 : 280);
      }
      q.style.transition = qd.style.transition = 'opacity .35s';
      paint(0);
      dn.addEventListener('click', function (e) { var b = e.target.closest('.dot'); if (b) { paint(+b.dataset.i); restart() } });
      var timer; function restart() { clearInterval(timer); if (!RM) timer = setInterval(function () { paint(i + 1) }, 7000) }
      restart();
    }
    // продолжить чтение
    var pos = store.get(KEY.pos, {}), cont = $('#continue');
    if (cont) {
      var best = null;
      Object.keys(pos).forEach(function (k) { if (k.indexOf('akt-') === 0 && pos[k] > 700) { if (!best || pos[k] > best[1]) best = [k, pos[k]] } });
      var markCount = Object.keys(marks).filter(function (k) { return marks[k].d }).length;
      var bm = Object.keys(marks).filter(function (k) { return marks[k].b }).length;
      var done = Object.keys(marks).filter(function (k) { return marks[k].d }).length;
      cont.innerHTML =
        '<div><span class="ui" style="font-size:.58rem;letter-spacing:.24em;text-transform:uppercase;color:var(--uri)">Ваша полка</span>' +
        '<h3 style="font-family:var(--font-display);font-size:1.6rem;margin:.5rem 0 .4rem">' + (best ? 'Чтение прервано на «' + pageLabel(best[0]) + '»' : 'Чтение ещё не начато') + '</h3>' +
        '<p class="ui small muted" style="margin:0 0 1rem">' + (best ? 'Сохранено место прокрутки — можно продолжить с той же строки.' : 'Пять актов, пятнадцать сцен, одна буря. Начните с первого — озеро неспокойно.') + '</p>' +
        '<div style="display:flex;gap:.6rem;flex-wrap:wrap"><a class="btn solid" href="' + (best ? best[0] + '.html' : 'akt-1.html') + '">' + ic.book + '<span>' + (best ? 'Продолжить' : 'Начать акт I') + '</span></a>' +
        '<a class="btn ghost" href="akt-3.html">Яблоко · акт III</a></div></div>' +
        '<div class="stats" style="grid-template-columns:1fr 1fr;align-self:end">' +
        '<div><b>' + markCount + '</b><span>сцен прочитано</span></div><div><b>' + bm + '</b><span>в закладках</span></div>' +
        '<div><b>15</b><span>сцен всего</span></div><div><b>' + (D.quotes || []).length + '</b><span>цитат</span></div></div>';
    }
    var rg = $('[data-ridge]'); if (rg) ridge(rg);
    var sn = $('[data-snow]'); if (sn) snow(sn, 30);
  }

  /* ---------------- прочие страницы ---------------- */
  function initExtras(pid) {
    // фильтр лиц
    $$('[data-filter]').forEach(function (grp) {
      grp.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-filter-val]'); if (!b) return;
        $$('button', grp).forEach(function (x) { x.classList.toggle('on', x === b) });
        var v = b.dataset.filterVal, host = $(grp.getAttribute('data-target'));
        if (!host) return;
        $$('[data-side]', host).forEach(function (c) {
          var show = v === 'all' || c.dataset.side === v;
          c.style.display = show ? '' : 'none';
        });
      });
    });
    $$('[data-live-filter]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var v = norm(inp.value), host = $(inp.dataset.liveFilter);
        $$('[data-side], [data-searchable]', host).forEach(function (c) {
          c.style.display = !v || norm(c.textContent).indexOf(v) >= 0 ? '' : 'none';
        });
      });
    });
    // копирование цитат
    $$('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var txt = b.getAttribute('data-copy');
        var done = function () { toast('Цитата скопирована'); b.textContent = 'Скопировано' };
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done);
        else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy') } catch (e) { } ta.remove(); done() }
        setTimeout(function () { b.textContent = 'Копировать' }, 2000);
      });
    });
    // список цитат
    var ql = $('#qlist');
    if (ql && !ql.dataset.built) {
      ql.dataset.built = '1';
      ql.innerHTML = (D.quotes || []).map(function (q) {
        return '<figure class="qcard"><div class="qt">«' + q.ru + '»</div><div class="qd">' + esc(q.de) + '</div>' +
          '<figcaption class="qm"><span>' + esc(q.who) + ' · ' + esc(q.src) + '</span><button data-copy="' + esc('«' + q.ru + '» — ' + q.who + ' (Шиллер, «Вильгельм Телль», ' + q.src + ')') + '">Копировать</button></figcaption>' +
          '<a class="ui" style="display:inline-block;margin-top:.6rem;font-size:.62rem;letter-spacing:.18em;text-transform:uppercase;color:var(--glacier-deep);text-decoration:none" href="' + q.u + '">К сцене ' + ic.arrow + '</a></figure>';
      }).join('');
      $$('[data-copy]', ql).forEach(function (b) {
        b.addEventListener('click', function () {
          var t = b.getAttribute('data-copy');
          if (navigator.clipboard) navigator.clipboard.writeText(t);
          b.textContent = 'Готово'; toast('Цитата скопирована'); setTimeout(function () { b.textContent = 'Копировать' }, 1800);
        });
      });
    }
    // дневник
    if (pid === 'dnevnik') initDiary();
    // параллельные колонки: подсветка
    $$('[data-verse]').forEach(function (v) { v.addEventListener('mouseenter', function () { v.style.background = 'var(--paper-2)' }, 0) });
  }

  function initDiary() {
    var allScenes = [];
    D.acts.forEach(function (a, i) { for (var s = 1; s <= a.scenes; s++) allScenes.push({ p: 'akt-' + (i + 1), s: 'sz-' + s, lbl: 'Акт ' + a.n + ' · ' + (a.scenes > 1 ? 'сцена ' + s : 'сцена') + ' — ' + a.title }) });
    var done = allScenes.filter(function (x) { var m = marks[x.p + '|' + x.s]; return m && m.d });
    var bm = allScenes.filter(function (x) { var m = marks[x.p + '|' + x.s]; return m && m.b });
    var pctEl = $('#dg-pct'), meter = $('#dg-meter i'), listB = $('#dg-marks'), listD = $('#dg-done');
    if (pctEl) pctEl.textContent = Math.round(done.length / allScenes.length * 100) + '%';
    if (meter) meter.style.width = (done.length / allScenes.length * 100) + '%';
    var empty = '<p class="empty">Пока пусто. Отмечайте сцены звёздочкой и галочкой внизу каждой сцены — записи сохранятся в этом браузере.</p>';
    if (listB) listB.innerHTML = bm.length ? '<ul>' + bm.map(function (x) { var m = marks[x.p + '|' + x.s]; return '<li><b>' + x.lbl + '</b><a href="' + x.p + '.html#' + x.s + '">открыть</a></li>' }).join('') + '</ul>' : empty;
    if (listD) listD.innerHTML = done.length ? '<ul>' + done.map(function (x) { return '<li><b>' + x.lbl + '</b><a href="' + x.p + '.html">к акту</a></li>' }).join('') + '</ul>' : empty;
      var ta = $('#dg-notes');
      if (ta) {
        var notes = store.get(KEY.notes, {});
        var sel = $('#dg-actsel');
        var cur = (sel && sel.value) || 'akt-1';
      ta.value = notes[cur] || '';
      ta.addEventListener('input', function () { notes[cur] = ta.value; store.set(KEY.notes, notes); var n = $('#dg-saved'); if (n) n.textContent = 'Сохранено в ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) });
      if (sel) sel.addEventListener('change', function () { cur = sel.value; ta.value = notes[cur] || ''; $('#dg-saved') && ($('#dg-saved').textContent = '') });
      var clr = $('#dg-clear');
      if (clr) clr.addEventListener('click', function () { if (confirm('Удалить все закладки, отметки и заметки?')) { store.set(KEY.marks, {}); store.set(KEY.notes, {}); store.set(KEY.pos, {}); location.reload() } });
    }
  }

  /* ---------------- роутер для «единой» версии ---------------- */
  function pagesInShell() { return $$('.mpage') }
  function showPage(id, sec) {
    var list = pagesInShell();
    if (!list.length) return true;
    var target = list.filter(function (p) { return p.getAttribute('data-page') === id })[0] || list[0];
    list.forEach(function (p) {
      var on = p === target;
      p.classList.toggle('is-active', on);
      p.style.display = on ? '' : 'none';
      if (on) p.setAttribute('data-active', '1'); else p.removeAttribute('data-active');
    });
    var meta = target.getAttribute('data-title') || 'Вильгельм Телль';
    document.title = meta + ' · Ф. Шиллер «Вильгельм Телль»';
    var id = target.getAttribute('data-page');
    buildReader(id); initHome(id); initExtras(id); IDX = null;
    revealIn(target);
    if (sec) { var t = document.getElementById(target.getAttribute('data-page') + '-' + sec) || document.getElementById(sec); if (t) setTimeout(function () { window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 78 }) }, 30) }
    else window.scrollTo({ top: 0, behavior: 'auto' });
    $$('#mainnav a, #mobnav a').forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href').indexOf(id + '.html') === 0 ? 'page' : 'false') });
  }
  function route() {
    if (!MERGED) return;
    var h = decodeURIComponent(location.hash.replace(/^#/, '')) || 'home';
    var parts = h.split('|');
    showPage(parts[0] || 'home', parts[1]);
  }

  /* ---------------- reveal ---------------- */
  var ro;
  function revealIn(scope) {
    var els = $$('[data-reveal]', scope || document);
    if (!('IntersectionObserver' in window) || RM) { els.forEach(function (e) { e.classList.add('is-in') }); return }
    if (!ro) ro = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); ro.unobserve(en.target) } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .06 });
    els.forEach(function (e) { if (!e.classList.contains('is-in')) ro.observe(e) });
  }

  /* ---------------- старт ---------------- */
  function boot() {
    buildChrome();
    var pid = MERGED ? (location.hash.replace(/^#/, '').split('|')[0] || 'home') : currentPageId();
    if (MERGED) document.body.classList.add('booted');
    var active = $('[data-page="' + pid + '"]') || $('.mpage') || document;
    if (MERGED) { $$('.mpage').forEach(function (p) { if (p === active) { p.setAttribute('data-active', '1'); p.classList.add('is-active') } else { p.style.display = 'none' } }); }
    document.title = (active.getAttribute && active.getAttribute('data-title') || 'Вильгельм Телль') + ' · Ф. Шиллер «Вильгельм Телль»';

    buildReader(pid);
    initHome(pid);
    initExtras(pid);
    revealIn(active);
    if (!MERGED) $$('.scene').length && null;

    // события
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]'); if (!a) return;
      var hr = a.getAttribute('href');
      if (!MERGED) return;
      if (/^[\w-]+\.html/.test(hr)) {
        e.preventDefault();
        var sp = hr.split('#');
        var id = sp[0].replace(/\.html$/, '');
        if (location.hash.replace(/^#/, '').split('|')[0] === id && !sp[1]) window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
        location.hash = id + (sp[1] ? '|' + sp[1] : '');
        if (!$('.mpage[data-page="' + id + '"]')) location.href = hr;
      } else if (/^#/.test(hr) && hr.length > 1 && !/\|/.test(hr)) {
        var t = document.getElementById(hr.slice(1));
        if (t && t.closest('.mpage') && t.closest('.mpage').getAttribute('data-active') !== '1') { /* вне активной */ }
      }
    });
    $('#btnSearch').addEventListener('click', function () { openSearch(true) });
    $('#btnDock').addEventListener('click', function () { $('#dock').classList.toggle('open') });
    $('#btnTheme').addEventListener('click', function () {
      var order = ['paper', 'sepia', 'night'];
      P.theme = order[(order.indexOf(P.theme) + 1) % 3]; savePrefs(); toast('Тема: ' + ({ paper: 'бумага', sepia: 'сепия', night: 'ночь' })[P.theme]);
    });
    $('#btnMenu') && $('#btnMenu').addEventListener('click', function () { $('#mobnav').classList.toggle('open') });
    $('#dock').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-val]'); if (!b) return;
      var kind = b.parentNode.dataset.kind, v = b.dataset.val;
      if (kind === 'theme') P.theme = v; else if (kind === 'face') P.face = v; else P[kind] = +v;
      savePrefs();
    });
    $('#btnReset') && $('#btnReset').addEventListener('click', function () { P = { theme: 'paper', fs: 1, measure: 1, face: 'serif' }; savePrefs(); toast('Настройки сброшены') });
    $('#sq').addEventListener('input', function () { doSearch(this.value) });
    $('#search').addEventListener('click', function (e) { if (e.target.id === 'search') openSearch(false) });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { openSearch(false); $('#dock').classList.remove('open'); hideNote() }
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === '/') { e.preventDefault(); openSearch(true) }
      if (e.key.toLowerCase() === 't') $('#btnTheme').click();
      var acts = ['akt-1', 'akt-2', 'akt-3', 'akt-4', 'akt-5'], i = acts.indexOf(currentPageId());
      if (i >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        var j = Math.max(0, Math.min(4, i + (e.key === 'ArrowRight' ? 1 : -1)));
        location.href = MERGED ? '#' + acts[j] : acts[j] + '.html';
      }
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    if (MERGED) { route(); window.addEventListener('hashchange', route) }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
