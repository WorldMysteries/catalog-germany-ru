(function () {
  'use strict';

  var root = document.documentElement;
  var BOOK = window.BOOK || { parts: [] };
  var LS = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- settings ---------- */
  var prefs = Object.assign({ theme: 'sepia', font: 'serif', size: 20, width: 'normal' }, LS.get('ir.prefs', {}));
  function applyPrefs() {
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-font', prefs.font);
    root.setAttribute('data-width', prefs.width);
    root.style.setProperty('--fs', prefs.size + 'px');
    LS.set('ir.prefs', prefs);
    syncPanel();
  }

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var ICON = {
    list: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
    aa: '<svg viewBox="0 0 24 24"><path d="M3 18 8 6l5 12M5 14h6M15 18l3-8 3 8M16 16h4"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="m6 14 6-6 6 6"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  /* ---------- flat chapter list ---------- */
  var flat = [];
  BOOK.parts.forEach(function (p) { p.chapters.forEach(function (c) { flat.push(c); }); });
  var extra = BOOK.extra || [];
  var currentFile = document.body.getAttribute('data-file') || '';
  var done = LS.get('ir.done', {});

  /* ---------- injected UI ---------- */
  function inject() {
    var topIn = $('.topbar-in');
    if (topIn && !$('#btn-toc')) {
      var spacer = $('.spacer', topIn);
      var toc = document.createElement('button');
      toc.className = 'icon-btn'; toc.id = 'btn-toc'; toc.type = 'button';
      toc.setAttribute('aria-label', 'Оглавление');
      toc.innerHTML = ICON.list + '<span class="lbl">Оглавление</span>';
      var st = document.createElement('button');
      st.className = 'icon-btn'; st.id = 'btn-set'; st.type = 'button';
      st.setAttribute('aria-label', 'Настройки чтения');
      st.innerHTML = ICON.aa + '<span class="lbl">Вид</span>';
      topIn.insertBefore(toc, spacer ? spacer.nextSibling : null);
      topIn.appendChild(st);
    }

    var ov = document.createElement('div');
    ov.className = 'overlay'; ov.id = 'ov';
    document.body.appendChild(ov);

    var dr = document.createElement('aside');
    dr.className = 'drawer'; dr.id = 'drawer'; dr.setAttribute('aria-label', 'Оглавление');
    var h = '<div class="drawer-head"><b>Оглавление</b><button class="icon-btn" id="dr-close" aria-label="Закрыть">' + ICON.x + '</button></div><div class="drawer-body">';
    h += '<a class="item" href="index.html"><span class="n">·</span>На главную</a>';
    BOOK.parts.forEach(function (p) {
      h += '<h5>' + p.title + '</h5>';
      p.chapters.forEach(function (c) {
        h += '<a class="item' + (c.file === currentFile ? ' current' : '') + (done[c.file] ? ' done' : '') + '" href="' + c.file + '"><span class="n">' + c.n + '</span>' + c.title + '<span class="tick">✓</span></a>';
      });
    });
    if (extra.length) {
      h += '<h5>Дополнительно</h5>';
      extra.forEach(function (e) {
        h += '<a class="item' + (e.file === currentFile ? ' current' : '') + '" href="' + e.file + '"><span class="n">·</span>' + e.title + '</a>';
      });
    }
    h += '</div>';
    dr.innerHTML = h;
    document.body.appendChild(dr);

    var sp = document.createElement('div');
    sp.className = 'settings'; sp.id = 'settings';
    sp.innerHTML =
      '<h4>Тема</h4><div class="seg" data-key="theme">' +
      '<button class="t-sepia" data-v="sepia">Сепия</button><button class="t-light" data-v="light">Светлая</button><button class="t-dark" data-v="dark">Тёмная</button></div>' +
      '<h4>Размер шрифта</h4><div class="size-row"><button id="s-dec" aria-label="Меньше">А−</button><output id="s-out"></output><button id="s-inc" aria-label="Больше">А+</button></div>' +
      '<h4>Шрифт</h4><div class="seg" data-key="font"><button data-v="serif" style="font-family:var(--serif)">С засечками</button><button data-v="sans">Без засечек</button></div>' +
      '<h4>Ширина текста</h4><div class="seg" data-key="width"><button data-v="narrow">Уже</button><button data-v="normal">Обычная</button><button data-v="wide">Шире</button></div>';
    document.body.appendChild(sp);
    if ($('.topbar')) $('.topbar').appendChild(sp);

    var tt = document.createElement('button');
    tt.className = 'to-top'; tt.setAttribute('aria-label', 'Наверх'); tt.innerHTML = ICON.up;
    document.body.appendChild(tt);
    tt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    window.__toTop = tt;
  }

  function syncPanel() {
    $$('.seg').forEach(function (seg) {
      var k = seg.getAttribute('data-key');
      $$('button', seg).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === prefs[k])); });
    });
    var o = $('#s-out'); if (o) o.textContent = prefs.size + ' px';
  }

  function bindUI() {
    var ov = $('#ov'), dr = $('#drawer'), sp = $('#settings');
    function openDr() { dr.classList.add('open'); ov.classList.add('open'); sp.classList.remove('open'); var cur = $('.item.current', dr); if (cur) cur.scrollIntoView({ block: 'center' }); }
    function closeDr() { dr.classList.remove('open'); ov.classList.remove('open'); }
    var bt = $('#btn-toc'), bs = $('#btn-set');
    if (bt) bt.addEventListener('click', openDr);
    if (bs) bs.addEventListener('click', function (e) { e.stopPropagation(); sp.classList.toggle('open'); });
    $('#dr-close').addEventListener('click', closeDr);
    ov.addEventListener('click', closeDr);
    document.addEventListener('click', function (e) { if (!sp.contains(e.target) && e.target !== bs) sp.classList.remove('open'); });

    $$('.seg', sp).forEach(function (seg) {
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        prefs[seg.getAttribute('data-key')] = b.getAttribute('data-v');
        applyPrefs();
      });
    });
    $('#s-dec').addEventListener('click', function () { prefs.size = Math.max(14, prefs.size - 1); applyPrefs(); });
    $('#s-inc').addEventListener('click', function () { prefs.size = Math.min(34, prefs.size + 1); applyPrefs(); });

    document.addEventListener('keydown', function (e) {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') { closeDr(); sp.classList.remove('open'); }
      var idx = flat.map(function (c) { return c.file; }).indexOf(currentFile);
      if (idx < 0) return;
      if (e.key === 'ArrowLeft' && idx > 0) location.href = flat[idx - 1].file;
      if (e.key === 'ArrowRight' && idx < flat.length - 1) location.href = flat[idx + 1].file;
      if (e.key === 't' || e.key === 'T' || e.key === 'е' || e.key === 'Е') { dr.classList.contains('open') ? closeDr() : openDr(); }
    });
  }

  /* ---------- reading progress ---------- */
  function trackReading() {
    var prose = $('.prose');
    var bar = $('.progress');
    var tt = window.__toTop;
    var isChapter = !!prose && flat.some(function (c) { return c.file === currentFile; });
    var ticking = false;

    function frac() {
      if (!prose) return 0;
      var r = prose.getBoundingClientRect();
      var start = window.scrollY + r.top - 80;
      var end = window.scrollY + r.bottom - window.innerHeight;
      var len = Math.max(end - start, 1);
      return Math.min(1, Math.max(0, (window.scrollY - start) / len));
    }
    function update() {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var f = prose ? frac() : (max > 0 ? window.scrollY / max : 0);
      if (bar) bar.style.width = (f * 100).toFixed(1) + '%';
      if (tt) tt.classList.toggle('show', window.scrollY > 700);
      if (isChapter) {
        LS.set('ir.pos.' + currentFile, f);
        if (f > 0.02) {
          var meta = flat.filter(function (c) { return c.file === currentFile; })[0];
          LS.set('ir.last', { file: currentFile, title: meta ? meta.full : document.title, f: f });
        }
        if (f > 0.93 && !done[currentFile]) {
          done[currentFile] = 1; LS.set('ir.done', done);
          var it = $('#drawer .item.current'); if (it) it.classList.add('done');
        }
      }
      var th = $('.topbar.on-hero');
      if (th) th.classList.toggle('stuck', window.scrollY > window.innerHeight * 0.6);
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);

    if (isChapter && !location.hash) {
      var saved = LS.get('ir.pos.' + currentFile, 0);
      if (saved > 0.02 && saved < 0.95) {
        var r = prose.getBoundingClientRect();
        var start = window.scrollY + r.top - 80;
        var end = window.scrollY + r.bottom - window.innerHeight;
        window.scrollTo(0, start + saved * (end - start));
      }
    }
    update();
  }

  /* ---------- home page ---------- */
  function home() {
    $$('.toc-list a[data-file]').forEach(function (a) {
      if (done[a.getAttribute('data-file')]) a.classList.add('done');
    });
    var cnt = Object.keys(done).filter(function (k) { return flat.some(function (c) { return c.file === k; }); }).length;
    var pr = $('#read-count');
    if (pr) pr.textContent = cnt + ' из ' + flat.length;
    var last = LS.get('ir.last', null);
    var cont = $('#btn-continue');
    if (cont && last && last.file) {
      cont.hidden = false;
      cont.setAttribute('href', last.file);
      cont.querySelector('span').textContent = 'Продолжить: ' + last.title;
    }
  }

  inject();
  applyPrefs();
  bindUI();
  trackReading();
  home();
})();
