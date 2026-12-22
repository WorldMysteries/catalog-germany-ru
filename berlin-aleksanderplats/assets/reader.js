/* Поведение издания: вид страницы, прогресс, закладки, пояснения, оглавление, поиск. */
(function () {
  'use strict';
  var root = document.documentElement, body = document.body;
  var BOOK = window.BOOK || { parts: [], refs: [], terms: {} };
  var slug = body.dataset.slug || '';
  var mem = {};

  // Хранилище. В закрытых окнах браузера оно может быть недоступно, тогда помним до перезагрузки.
  function get(k, d) {
    try { var v = localStorage.getItem('ba.' + k); if (v !== null) return JSON.parse(v); } catch (e) {}
    return k in mem ? mem[k] : d;
  }
  function set(k, v) {
    mem[k] = v;
    try { localStorage.setItem('ba.' + k, JSON.stringify(v)); } catch (e) {}
  }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var chapters = [];
  BOOK.parts.forEach(function (p) { p.c.forEach(function (c) { chapters.push({ slug: c[0], label: c[1], title: c[2], part: p.n, partTitle: p.t }); }); });
  function chapter(s) { for (var i = 0; i < chapters.length; i++) if (chapters[i].slug === s) return chapters[i]; return null; }
  function readSet() { return get('read', []); }
  function isRead(s) { return readSet().indexOf(s) > -1; }

  // ————— вид страницы —————
  var DEF = { t: '', fs: 0, w: '', l: '', f: '', a: '' };
  var view = Object.assign({}, DEF, get('view', {}));
  var SIZES = [16, 17, 18, 19, 20, 21, 22, 24, 26, 29, 32];
  function curSize() { return view.fs || parseInt(getComputedStyle(root).getPropertyValue('--fs'), 10) || 20; }
  function apply() {
    if (view.t) root.dataset.theme = view.t;
    if (view.fs) root.style.setProperty('--fs', view.fs + 'px'); else root.style.removeProperty('--fs');
    ['w', 'l', 'f', 'a'].forEach(function (k) { if (view[k]) root.dataset[k] = view[k]; else delete root.dataset[k]; });
    set('view', view);
    syncPanel();
  }
  var panel = null, panelBtn = null;
  function seg(title, key, opts) {
    return '<fieldset><legend>' + title + '</legend><div class="seg">' + opts.map(function (o) {
      return '<button type="button" data-k="' + key + '" data-v="' + o[0] + '"' + (o[2] ? ' class="th" style="--b:' + o[2] + ';--c:' + o[3] + '"' : '') + '>' + o[1] + '</button>';
    }).join('') + '</div></fieldset>';
  }
  function buildPanel(btn) {
    panel = el('div', { 'class': 'panel', role: 'dialog', 'aria-label': 'Вид страницы' },
      seg('Цвет', 't', [['day', 'День', '#f3f4ef', '#1b2425'], ['sepia', 'Сепия', '#f0e5cc', '#33281b'], ['dusk', 'Вечер', '#2b3334', '#dfe2dc'], ['night', 'Ночь', '#0e1718', '#c8d1cc']]) +
      '<fieldset><legend>Размер шрифта, <span data-size></span></legend><div class="seg"><button type="button" data-step="-1" aria-label="Мельче">А−</button><button type="button" data-step="1" aria-label="Крупнее">А+</button></div></fieldset>' +
      seg('Шрифт', 'f', [['', 'С засечками'], ['s', 'Без засечек']]) +
      seg('Ширина строки', 'w', [['n', 'Уже'], ['', 'Обычная'], ['x', 'Шире']]) +
      seg('Между строками', 'l', [['t', 'Плотно'], ['', 'Обычно'], ['x', 'Свободно']]) +
      seg('Край', 'a', [['', 'Ровный слева'], ['j', 'По ширине']]));
    btn.parentNode.appendChild(panel);
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.step) {
        var i = SIZES.indexOf(curSize()); if (i < 0) i = 4;
        view.fs = SIZES[Math.max(0, Math.min(SIZES.length - 1, i + Number(b.dataset.step)))];
      } else view[b.dataset.k] = b.dataset.v;
      keepPlace(apply);
    });
  }
  function syncPanel() {
    if (!panel) return;
    $$('[data-k]', panel).forEach(function (b) {
      var v = b.dataset.k === 't' ? root.dataset.theme : view[b.dataset.k] || '';
      b.setAttribute('aria-pressed', String(v === b.dataset.v));
    });
    $('[data-size]', panel).textContent = curSize();
  }
  function togglePanel(btn, open) {
    if (!panel) buildPanel(btn);
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) { syncPanel(); panelBtn = btn; } else panelBtn = null;
  }
  $$('[data-panel]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); togglePanel(b, !(panel && !panel.hidden)); });
  });

  // ————— оглавление сбоку —————
  var drawer = null;
  function buildDrawer() {
    var here = location.pathname.split('/').pop() || 'index.html';
    var read = readSet();
    drawer = el('dialog', { 'class': 'drawer', 'aria-label': 'Оглавление' },
      '<div class="dr-h"><h2>Оглавление</h2><button type="button" aria-label="Закрыть">×</button></div><div class="dr-b">' +
      BOOK.parts.map(function (p) {
        return '<h3>' + p.t + '</h3>' + p.c.map(function (c) {
          return '<a href="' + c[0] + '.html"' + (c[0] === slug ? ' aria-current="page"' : '') + (read.indexOf(c[0]) > -1 ? ' class="read"' : '') + '><b>' + c[1] + '</b><span>' + esc(c[2]) + '</span><i></i></a>';
        }).join('');
      }).join('') +
      '<div class="dr-r"><a href="index.html">На главную</a>' + BOOK.refs.map(function (r) {
        return '<a href="' + r[0] + '"' + (r[0] === here ? ' aria-current="page"' : '') + '>' + r[1] + '</a>';
      }).join('') + '</div></div>');
    body.appendChild(drawer);
    $('button', drawer).addEventListener('click', function () { drawer.close(); });
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer) drawer.close();
      else if (e.target.closest('a')) drawer.close();
    });
  }
  function openDrawer() {
    if (drawer) drawer.remove();
    buildDrawer();
    drawer.showModal();
    var cur = $('[aria-current]', drawer);
    if (cur) cur.scrollIntoView({ block: 'center' });
  }
  $$('[data-toc]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || typeof HTMLDialogElement !== 'function' || !BOOK.parts.length) return;
      e.preventDefault(); openDrawer();
    });
  });

  // ————— пояснения к словам —————
  var pop = null, popFor = null;
  function closePop() { if (pop) { pop.remove(); popFor.removeAttribute('aria-expanded'); pop = popFor = null; } }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.term');
    if (a && !(e.metaKey || e.ctrlKey || e.shiftKey)) {
      var t = BOOK.terms[a.hash.slice(1)];
      if (!t) return;
      e.preventDefault();
      var same = popFor === a;
      closePop();
      if (same) return;
      pop = el('div', { 'class': 'pop', role: 'note' }, '<strong>' + esc(t[0]) + '</strong>' + esc(t[1]));
      body.appendChild(pop);
      popFor = a; a.setAttribute('aria-expanded', 'true');
      var r = a.getClientRects()[0], w = pop.offsetWidth, h = pop.offsetHeight, vw = root.clientWidth;
      var left = Math.max(12, Math.min(vw - w - 12, r.left + r.width / 2 - w / 2));
      var below = r.bottom + h + 16 < window.innerHeight || r.top < h + 70;
      pop.style.left = left + window.scrollX + 'px';
      pop.style.top = (below ? r.bottom + 8 : r.top - h - 8) + window.scrollY + 'px';
      return;
    }
    if (pop && !pop.contains(e.target)) closePop();
    if (panel && !panel.hidden && !panel.contains(e.target)) togglePanel(panelBtn, false);
  });

  // ————— чтение —————
  var article = $('.prose'), paras = slug && article ? $$('p[id]', article) : [];
  function currentPara() {
    var line = window.innerHeight * 0.3, best = 0;
    for (var i = 0; i < paras.length; i++) { if (paras[i].getBoundingClientRect().top <= line) best = i; else break; }
    return best;
  }
  // Меняя шрифт, оставляем читаемый абзац на месте.
  function keepPlace(fn) {
    if (!paras.length || window.scrollY < 200) return fn();
    var p = paras[currentPara()], y = p.getBoundingClientRect().top;
    fn();
    window.scrollBy(0, p.getBoundingClientRect().top - y);
  }
  function goTo(id, flash) {
    var p = document.getElementById(id);
    if (!p) return;
    var y = p.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.22;
    window.scrollTo(0, Math.max(0, y));
    if (flash) { p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit'); }
  }

  function light() {
    var read = readSet();
    $$('[data-win]').forEach(function (w) { w.classList.toggle('lit', read.indexOf(w.dataset.win) > -1); });
    BOOK.parts.forEach(function (p) {
      if (!p.n) return;
      var n = p.c.filter(function (c) { return read.indexOf(c[0]) > -1; }).length;
      $$('[data-roof="' + p.n + '"]').forEach(function (r) { r.style.setProperty('--slip', String(1 - n / p.c.length)); });
      $$('[data-house="' + p.n + '"]').forEach(function (t) {
        t.textContent = n === p.c.length ? 'Книга прочитана: все окна горят, крыша на месте.' : 'Дочитанная глава зажигает окно. Горит ' + n + '\u00a0из\u00a0' + p.c.length + '.';
      });
    });
  }

  if (paras.length) {
    var bar = $('.bar'), prog = $('.prog i'), lastY = 0, tick = false, end = $('[data-end]');
    set('last', slug);
    var savePos = function () {
      var i = currentPara(), max = root.scrollHeight - window.innerHeight;
      var endTop = end.getBoundingClientRect().top + window.scrollY - window.innerHeight;
      var part = endTop > 0 ? Math.min(1, window.scrollY / endTop) : 1;
      var pos = get('pos', {});
      pos[slug] = [paras[i].id, Math.round(part * 100)];
      set('pos', pos);
      return { part: part, max: max };
    };
    var onScroll = function () {
      tick = false;
      var y = window.scrollY;
      var s = savePos();
      prog.style.setProperty('--p', String(s.part));
      if (Math.abs(y - lastY) > 6) {
        var busy = (panel && !panel.hidden) || bar.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
        bar.classList.toggle('off', y > lastY && y > 160 && !busy);
        lastY = y;
      }
      syncMark();
    };
    window.addEventListener('scroll', function () { closePopFar(); if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
    var popY = 0;
    var closePopFar = function () { if (!pop) { popY = window.scrollY; return; } if (Math.abs(window.scrollY - popY) > 160) closePop(); };

    // Дочитали до конца: зажигаем окно.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting || isRead(slug)) return;
          set('read', readSet().concat(slug));
          setTimeout(light, 350);
        });
      }, { threshold: 0.35 }).observe(end);
    }

    // Возвращаемся к месту.
    var saved = get('pos', {})[slug];
    var hash = location.hash.slice(1);
    if (hash === 'dalshe' && saved) {
      goTo(saved[0], true);
      history.replaceState(null, '', location.pathname + location.search);
    } else if (/^p\d+$/.test(hash)) {
      setTimeout(function () { goTo(hash, true); }, 60);
    } else if (!hash && saved && saved[1] > 8 && saved[1] < 96 && window.scrollY < 50) {
      var toast = el('div', { 'class': 'toast', role: 'status' }, '<span>В прошлый раз вы остановились ниже.</span><button type="button">К тому месту</button><button type="button" class="x" aria-label="Закрыть">×</button>');
      body.appendChild(toast);
      var pid = saved[0], bye = function () { toast.remove(); };
      toast.children[1].addEventListener('click', function () { bye(); goTo(pid, true); });
      toast.children[2].addEventListener('click', bye);
      setTimeout(bye, 9000);
    }

    // Закладки.
    var markBtn = $('[data-mark]');
    var marks = function () { return get('marks', []); };
    var markAt = function (id) { return marks().findIndex(function (m) { return m.s === slug && m.p === id; }); };
    var syncMark = function () { if (markBtn) markBtn.setAttribute('aria-pressed', String(markAt(paras[currentPara()].id) > -1)); };
    var paint = function () { paras.forEach(function (p) { p.classList.toggle('marked', markAt(p.id) > -1); }); };
    var toggleMark = function () {
      var p = paras[currentPara()], list = marks(), i = markAt(p.id);
      if (i > -1) list.splice(i, 1);
      else {
        var t = p.textContent.trim();
        list.unshift({ s: slug, p: p.id, t: t.length > 130 ? t.slice(0, 130).replace(/\s+\S*$/, '') + '…' : t });
      }
      set('marks', list); paint(); syncMark();
    };
    if (markBtn) markBtn.addEventListener('click', toggleMark);
    paint();
    requestAnimationFrame(onScroll);
  }

  // ————— клавиши —————
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closePop(); if (panel && !panel.hidden) { var b = panelBtn; togglePanel(b, false); b.focus(); } return; }
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || (drawer && drawer.open)) return;
    if (e.target.closest && e.target.closest('[data-street]')) return;
    var k = e.key.toLowerCase(), to = null;
    if (e.key === 'ArrowRight') to = $('.pg-next');
    else if (e.key === 'ArrowLeft') to = $('.pg-prev');
    else if ((k === 'o' || k === 'щ' || k === 'о') && BOOK.parts.length && typeof HTMLDialogElement === 'function') { e.preventDefault(); openDrawer(); }
    else if ((k === 'b' || k === 'и') && paras.length) toggleMark();
    else if (e.key === '/' || e.key === '.' && e.code === 'Slash') { e.preventDefault(); location.href = 'poisk.html'; }
    if (to) location.href = to.href;
  });

  // ————— главная —————
  var street = $('[data-street]');
  if (street) {
    var draw = function () {
      var read = readSet(), pos = get('pos', {}), last = get('last', '');
      light();
      var next = null;
      if (last && chapter(last) && !(isRead(last))) next = chapter(last);
      if (!next && last && chapter(last)) for (var i = chapters.indexOf(chapter(last)) + 1; i < chapters.length; i++) if (!isRead(chapters[i].slug)) { next = chapters[i]; break; }
      if (!next) for (var j = 0; j < chapters.length; j++) if (!isRead(chapters[j].slug)) { next = chapters[j]; break; }
      var started = read.length > 0 || !!last;
      var done = chapters.length > 0 && read.length >= chapters.length;
      var n = chapters.filter(function (c) { return c.part && isRead(c.slug); }).length, all = chapters.filter(function (c) { return c.part; }).length;
      $('[data-pile]').style.setProperty('--sunk', String(all ? n / all : 0));
      $$('.nxt').forEach(function (w) { w.classList.remove('nxt'); });
      var target = next && next.part ? next.slug : '1-1-tramvay';
      var w = $('[data-win="' + target + '"]');
      if (w && !isRead(target)) w.classList.add('nxt');
      var svg = $('svg', street), stops = svg.dataset.stops.split(',').map(Number);
      var at = next && next.part ? next.part : done || (next && next.partTitle === 'После романа') ? 10 : 1;
      var x = at === 10 ? svg.viewBox.baseVal.width - 64 : stops[at - 1];
      var man = $('[data-franz]');
      man.setAttribute('transform', 'translate(' + x + ' 372)');
      man.classList.toggle('one', at >= 6);
      $('[data-lamp="prolog"]').classList.toggle('on', isRead('prolog'));
      $('[data-lamp="final"]').classList.toggle('on', isRead('9-6-privratnik'));
      if (street.scrollWidth > street.clientWidth) street.scrollLeft = x / svg.viewBox.baseVal.width * street.scrollWidth - street.clientWidth / 2;
      $$('.toc li[data-slug]').forEach(function (li) {
        var s = li.dataset.slug, r = isRead(s);
        li.classList.toggle('read', r);
        li.classList.toggle('open', !r && !!pos[s] && pos[s][1] > 8);
      });
      var btn = $('[data-start]'), note = $('[data-start-note]');
      if (started && next) {
        var here = pos[next.slug] && next.slug === last && pos[next.slug][1] > 8;
        btn.textContent = 'Читать дальше';
        btn.href = next.slug + '.html' + (here ? '#dalshe' : '');
        note.textContent = (next.label ? next.label + ' ' : '') + next.title;
      } else if (done) {
        btn.textContent = 'Перечитать с начала'; btn.href = 'prolog.html';
        note.textContent = 'Все окна горят, крыши лежат крепко.';
      }
      $('[data-reset]').hidden = !read.length;
    };
    $('[data-reset]').addEventListener('click', function () {
      set('read', []); set('pos', {}); set('last', '');
      location.reload();
    });
    draw();
    window.addEventListener('pageshow', function (e) { if (e.persisted) draw(); });
  } else light();

  // ————— списки закладок —————
  function renderMarks(ul, limit) {
    var list = get('marks', []);
    ul.innerHTML = '';
    list.slice(0, limit || 999).forEach(function (m) {
      var c = chapter(m.s); if (!c) return;
      var li = el('li', {}, '<a href="' + m.s + '.html#' + m.p + '"><strong>' + esc((c.label ? c.label + ' ' : '') + c.title) + '</strong><span>' + esc(m.t) + '</span></a><button type="button">Убрать</button>');
      $('button', li).addEventListener('click', function () {
        set('marks', get('marks', []).filter(function (x) { return !(x.s === m.s && x.p === m.p); }));
        renderAll();
      });
      ul.appendChild(li);
    });
    return list.length;
  }
  function renderAll() {
    var ul = $('[data-marks]'), home = $('[data-marks-home]');
    if (ul) $('[data-marks-empty]').hidden = renderMarks(ul) > 0;
    if (home) { $('ul', home).className = 'marks'; home.hidden = !renderMarks($('ul', home), 5); }
  }
  renderAll();

  // ————— поиск —————
  var form = $('[data-find]');
  if (form) {
    var IDX = (window.BOOK_INDEX || []).map(function (r) { return { h: r[0], t: r[1], x: r[2], n: norm(r[1] + ' ' + r[2]) }; });
    var input = $('#q'), out = $('[data-find-r]'), count = $('[data-find-n]');
    var run = function (push) {
      var q = input.value.trim(), words = norm(q).split(' ').filter(function (w) { return w.length > 1; }).map(stem);
      out.innerHTML = '';
      if (!words.length) { count.textContent = ''; return; }
      var hits = IDX.filter(function (r) { return words.every(function (w) { return r.n.indexOf(w) > -1; }); });
      count.textContent = hits.length ? 'Нашлось мест: ' + hits.length + (hits.length > 60 ? ', показаны первые 60' : '') : 'Ничего не нашлось. Попробуйте другое слово или его начало.';
      hits.slice(0, 60).forEach(function (r) { out.appendChild(el('li', {}, '<a href="' + r.h + '"><strong>' + esc(r.t) + '</strong><span>' + snippet(r.x, words) + '</span></a>')); });
      if (push) try { history.replaceState(null, '', '?q=' + encodeURIComponent(q)); } catch (e) {}
    };
    form.addEventListener('submit', function (e) { e.preventDefault(); run(true); });
    var tm; input.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { run(true); }, 160); });
    var q0 = new URLSearchParams(location.search).get('q');
    if (q0) { input.value = q0; run(); } else input.focus();
  }
  function norm(s) { return s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9äöüß]+/g, ' ').trim(); }
  // Грубо отрезаем окончание, чтобы «крыша» находила «крыши».
  function stem(w) { return w.length > 4 ? w.replace(/(ами|ями|ого|его|ому|ему|ыми|ими|ов|ев|ей|ой|ый|ий|ая|яя|ое|ее|ые|ие|ам|ям|ах|ях|ом|ем|ую|юю|а|я|о|е|ы|и|у|ю|ь)$/, '') : w; }
  function snippet(t, words) {
    var low = t.toLowerCase().replace(/ё/g, 'е'), at = low.length;
    words.forEach(function (w) { var i = low.indexOf(w); if (i > -1 && i < at) at = i; });
    if (at === low.length) at = 0;
    var a = Math.max(0, at - 70), b = Math.min(t.length, at + 150);
    if (a > 0) a = t.indexOf(' ', a) + 1;
    if (b < t.length) b = t.lastIndexOf(' ', b);
    var s = t.slice(a, b), ls = s.toLowerCase().replace(/ё/g, 'е'), marks = [];
    words.forEach(function (w) { var i = -1; while ((i = ls.indexOf(w, i + 1)) > -1) { var e = i + w.length; while (e < s.length && /[а-яёa-zäöüß]/i.test(s[e])) e++; marks.push([i, e]); } });
    marks.sort(function (x, y) { return x[0] - y[0]; });
    var r = '', p = 0;
    marks.forEach(function (m) { if (m[0] < p) return; r += esc(s.slice(p, m[0])) + '<mark>' + esc(s.slice(m[0], m[1])) + '</mark>'; p = m[1]; });
    return (a > 0 ? '…' : '') + r + esc(s.slice(p)) + (b < t.length ? '…' : '');
  }
})();
