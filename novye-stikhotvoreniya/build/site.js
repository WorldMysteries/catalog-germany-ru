/* НОВЫЕ СТИХОТВОРЕНИЯ — клиентская логика издания (чистый JS, без зависимостей) */
(function () {
  'use strict';

  var D = window.__EDITION__ || { poems: [], cycles: [] };
  var byId = {};
  D.poems.forEach(function (p) { byId[p.slug] = p; });

  var LS = {
    get: function (k, f) {
      try { var v = localStorage.getItem(k); return v === null ? f : JSON.parse(v); } catch (e) { return f; }
    },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  var root = document.documentElement;
  root.classList.add('js-anim');
  var store = {
    theme: LS.get('ng.theme', 'paper'),
    size: LS.get('ng.size', 20),
    mode: LS.get('ng.mode', 'para'),
    shelf: LS.get('ng.shelf', {}),
    marks: LS.get('ng.marks', []),
    pos: LS.get('ng.pos', {})
  };

  /* ---------- установка предпочтений ---------- */
  function applyTheme(t) {
    root.setAttribute('data-theme', t === 'night' ? 'night' : 'paper');
    store.theme = t; LS.set('ng.theme', t);
    document.querySelectorAll('[data-act="theme"]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(t === 'night'));
      b.querySelector('span') && (b.querySelector('span').textContent = t === 'night' ? 'Ночь' : 'Бумага');
    });
  }
  function applySize(s) {
    s = Math.max(15, Math.min(30, s));
    root.style.setProperty('--read-size', s + 'px');
    store.size = s; LS.set('ng.size', s);
    document.querySelectorAll('[data-size-out]').forEach(function (o) { o.textContent = s; });
  }
  function applyMode(m) {
    root.setAttribute('data-mode', m);
    store.mode = m; LS.set('ng.mode', m);
    document.querySelectorAll('[data-mode-btn]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-mode-btn') === m);
      b.setAttribute('aria-pressed', String(b.getAttribute('data-mode-btn') === m));
    });
  }

  applyTheme(store.theme); applySize(store.size); applyMode(store.mode);

  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2100);
  }

  /* ---------- шапка, меню, прогресс ---------- */
  var head = document.querySelector('.site-head');
  var prog = document.getElementById('progress');
  var ticking = false;

  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (head) head.classList.toggle('stuck', y > 24);
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (prog) prog.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
      var art = document.querySelector('.reading');
      if (art && D.current) {
        var r = art.getBoundingClientRect();
        var total = r.height - window.innerHeight * 0.6;
        var done = Math.max(0, Math.min(1, (-r.top + window.innerHeight * 0.4) / (total > 40 ? total : 1)));
        store.pos[D.current] = Math.round(done * 100);
        LS.set('ng.pos', store.pos);
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  document.addEventListener('click', function (e) {
    var burger = e.target.closest('[data-act="burger"]');
    if (burger) { var n = document.querySelector('.nav'); n && n.classList.toggle('open'); return; }
    var th = e.target.closest('[data-act="theme"]');
    if (th) { applyTheme(store.theme === 'night' ? 'paper' : 'night'); return; }
    var sz = e.target.closest('.size');
    if (sz) { applySize(store.size + parseInt(sz.getAttribute('data-d'), 10)); return; }
    var md = e.target.closest('[data-mode-btn]');
    if (md) { applyMode(md.getAttribute('data-mode-btn')); return; }
    var sh = e.target.closest('[data-act="shelf"]');
    if (sh) { toggleShelf(sh.getAttribute('data-slug')); return; }
    var line = e.target.closest('.ru-col .line, .de-col .line');
    if (line) { markLine(line); return; }
  });

  /* ---------- полка ---------- */
  function shelfCount() { return Object.keys(store.shelf).length; }
  function syncShelfUI() {
    var n = shelfCount();
    document.querySelectorAll('[data-shelf-count]').forEach(function (el) { el.textContent = n < 10 ? '0' + n : String(n); });
    document.querySelectorAll('[data-act="shelf"]').forEach(function (b) {
      var on = !!store.shelf[b.getAttribute('data-slug')];
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      var lab = b.querySelector('.lab');
      if (lab) lab.textContent = on ? 'В полке' : 'В полку';
    });
  }
  function toggleShelf(slug) {
    var p = byId[slug]; if (!p) return;
    if (store.shelf[slug]) { delete store.shelf[slug]; toast('Убрано из полки'); }
    else { store.shelf[slug] = { t: p.ru, d: p.de, c: p.cycle, ts: Date.now() }; toast('Добавлено в полку'); }
    LS.set('ng.shelf', store.shelf); syncShelfUI(); renderShelf();
  }
  function markLine(el) {
    var slug = el.closest('[data-slug]') ? el.closest('[data-slug]').getAttribute('data-slug') : D.current;
    var text = el.textContent.trim();
    var lang = el.closest('.de-col') ? 'de' : 'ru';
    var idx = store.marks.findIndex(function (m) { return m.s === slug && m.x === text; });
    if (idx > -1) { store.marks.splice(idx, 1); el.classList.remove('marked'); toast('Строка снята'); }
    else {
      store.marks.push({ s: slug, x: text, l: lang, ts: Date.now() });
      el.classList.add('marked'); toast('Строка отмечена');
    }
    LS.set('ng.marks', store.marks); renderShelf();
  }

  /* ---------- появления при прокрутке ---------- */
  var io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- инципит-рулетка ---------- */
  var roll = document.getElementById('incipit');
  if (roll && D.poems.length) {
    var order = D.poems.map(function (_, i) { i });
    for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var q = order[i]; order[i] = order[j]; order[j] = q; }
    var k = 0;
    var lineBox = roll.querySelector('.line');
    var ruBox = roll.querySelector('.ru');
    var link = roll.querySelector('.who a');
    function show() {
      var p = D.poems[order[k % order.length]];
      lineBox.innerHTML = '';
      var s = document.createElement('span');
      s.textContent = '«' + p.incipit + '»';
      lineBox.appendChild(s);
      if (ruBox) ruBox.textContent = p.incipitRu ? '«' + p.incipitRu + '» — ' + p.ru : p.ru;
      if (link) { link.href = D.prefix + 'gedichte/' + p.slug + '.html'; link.textContent = p.ru + ' →'; }
      k++;
    }
    show();
    var timer = setInterval(show, 5200);
    roll.addEventListener('mouseenter', function () { clearInterval(timer); });
    roll.addEventListener('mouseleave', function () { timer = setInterval(show, 5200); });
    var nxt = roll.querySelector('[data-act="next-line"]');
    if (nxt) nxt.addEventListener('click', function () { show(); });
  }

  /* ---------- меридиан: живые часы ---------- */
  var clock = document.getElementById('meridian-clock');
  if (clock) {
    var hh = clock.querySelector('.hand.h'), mm = clock.querySelector('.hand.m'), ss = clock.querySelector('.hand.s');
    var label = document.getElementById('meridian-time');
    function tick() {
      var d = new Date();
      var s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
      if (ss) ss.setAttribute('transform', 'rotate(' + s * 6 + ' 66 66)');
      if (mm) mm.setAttribute('transform', 'rotate(' + m * 6 + ' 66 66)');
      if (hh) hh.setAttribute('transform', 'rotate(' + h * 30 + ' 66 66)');
      if (label) label.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
    }
    tick(); setInterval(tick, 1000);
  }

  /* ---------- параллакс-сдвиг ---------- */
  var px = document.querySelectorAll('[data-parallax]');
  if (px.length) {
    window.addEventListener('scroll', function () {
      requestAnimationFrame(function () {
        px.forEach(function (el) {
          var sp = parseFloat(el.getAttribute('data-parallax')) || 0.06;
          el.style.transform = 'translateY(' + (window.pageYOffset * sp).toFixed(1) + 'px)';
        });
      });
    }, { passive: true });
  }

  /* ---------- появление строф ---------- */
  var verses = document.querySelectorAll('.reading .vs');
  if (verses.length && 'IntersectionObserver' in window) {
    var vo = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); vo.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.12 });
    verses.forEach(function (v) { vo.observe(v); });
  } else {
    verses.forEach(function (v) { v.classList.add('in'); });
  }

  /* ---------- страница стихотворения ---------- */
  var poemRoot = document.querySelector('[data-slug]');
  if (poemRoot) {
    var slug = poemRoot.getAttribute('data-slug');
    D.current = slug;
    var idx = D.poems.findIndex(function (p) { return p.slug === slug; });
    document.querySelectorAll('[data-slug] .ru-col .line').forEach(function (el) {
      var t = el.textContent.trim();
      if (store.marks.some(function (m) { return m.s === slug && m.x === t; })) el.classList.add('marked');
    });
    document.addEventListener('keydown', function (e) {
      if (e.target.matches('input, textarea')) return;
      if (e.key === 'ArrowRight' && idx < D.poems.length - 1) location.href = D.poems[idx + 1].href;
      if (e.key === 'ArrowLeft' && idx > 0) location.href = D.poems[idx - 1].href;
      if (e.key === 't' || e.key === 'е') applyTheme(store.theme === 'night' ? 'paper' : 'night');
      if (e.key === 'm' || e.key === 'ь') {
        var seq = ['para', 'ru', 'de'];
        applyMode(seq[(seq.indexOf(store.mode) + 1) % 3]);
      }
    });
    var back = store.pos[slug];
    if (back && back > 6 && back < 96 && window.pageYOffset < 40) {
      var go = document.getElementById('resume');
      if (go) {
        go.hidden = false;
        go.addEventListener('click', function () {
          var r = document.querySelector('.reading');
          var y = r.getBoundingClientRect().top + window.pageYOffset + (r.offsetHeight * back) / 100;
          window.scrollTo({ top: y, behavior: 'smooth' });
        });
      }
    }
  }

  /* ---------- оглавление ---------- */
  var toc = document.getElementById('toc-list');
  if (toc) {
    var state = { q: '', cycle: 'all', vol: 'all', sort: 'book' };
    var listEl = document.getElementById('toc-count');
    function cmp(a, b) {
      if (state.sort === 'title') return a.ru.localeCompare(b.ru, 'ru');
      if (state.sort === 'date') return (a.dateISO || '9999').localeCompare(b.dateISO || '9999');
      if (state.sort === 'short') return a.lines - b.lines;
      return (a.volume - b.volume) || (a.order - b.order);
    }
    function norm(s) { return (s || '').toLowerCase().replace(/ё/g, 'е'); }
    function render() {
      var q = norm(state.q).trim();
      var items = D.poems.filter(function (p) {
        if (state.cycle !== 'all' && p.cycle !== state.cycle) return false;
        if (state.vol !== 'all' && String(p.volume) !== state.vol) return false;
        if (!q) return true;
        return norm(p.ru).indexOf(q) > -1 || norm(p.de).indexOf(q) > -1 ||
          norm(p.incipit).indexOf(q) > -1 || norm(p.incipitRu).indexOf(q) > -1 ||
          norm(p.place).indexOf(q) > -1 || norm(p.note).indexOf(q) > -1;
      }).sort(cmp);
      toc.innerHTML = items.map(function (p, n) {
        return '<a class="prow' + (store.shelf[p.slug] ? ' read' : '') + '" href="' + p.href + '">' +
          '<span class="n">' + ('0' + (n + 1)).slice(-2) + '</span>' +
          '<span class="t">' + p.ru + '<em>' + p.de + '</em></span>' +
          '<span class="i">' + p.incipitRu + '</span>' +
          '<span class="d">' + p.when + '</span>' +
          '<span class="go">читать →</span></a>';
      }).join('') || '<p class="small">Ничего не найдено. Попробуйте короче: «роза», «Париж», «глаз».</p>';
      if (listEl) listEl.textContent = items.length + ' из ' + D.poems.length;
    }
    document.getElementById('toc-q').addEventListener('input', function (e) { state.q = e.target.value; render(); });
    document.querySelectorAll('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-filter');
        state[key] = b.getAttribute('data-val');
        document.querySelectorAll('[data-filter="' + key + '"]').forEach(function (x) { x.classList.toggle('on', x === b); });
        render();
      });
    });
    var sel = document.getElementById('toc-sort');
    if (sel) sel.addEventListener('change', function () { state.sort = sel.value; render(); });
    render();
  }

  /* ---------- поиск ---------- */
  var sInput = document.getElementById('q');
  if (sInput) {
    var out = document.getElementById('results');
    var info = document.getElementById('search-info');
    function norm2(s) { return (s || '').toLowerCase().replace(/ё/g, 'е'); }
    function hl(text, q) {
      var i = norm2(text).indexOf(norm2(q));
      if (i < 0) return text;
      return text.slice(0, i) + '<mark>' + text.slice(i, i + q.length) + '</mark>' + text.slice(i + q.length);
    }
    function search(q) {
      if (!q || q.length < 2) { out.innerHTML = '<p class="small">Введите слово: «фонтан», « Auge», «мрамор», «1907»…</p>'; info.textContent = ''; return; }
      var words = norm2(q).split(/\s+/);
      var hits = [];
      D.poems.forEach(function (p) {
        var score = 0, where = '', snippet = '';
        (p.deLines || []).forEach(function (l) {
          var nl = norm2(l);
          if (words.every(function (w) { return nl.indexOf(w) > -1; })) { score += 6; where = 'подлинник'; snippet = l; }
        });
        (p.ruLines || []).forEach(function (l) {
          var nl = norm2(l);
          if (words.every(function (w) { return nl.indexOf(w) > -1; })) { score += 6; where = where || 'перевод'; snippet = snippet || l; }
        });
        if (norm2(p.ru).indexOf(norm2(q)) > -1 || norm2(p.de).indexOf(norm2(q)) > -1) score += 4;
        if (norm2(p.note).indexOf(norm2(q)) > -1) { score += 2; where = where || 'комментарий'; }
        if (norm2(p.place).indexOf(norm2(q)) > -1 || String(p.year).indexOf(q) > -1) { score += 3; where = where || 'место и дата'; snippet = snippet || p.when; }
        if (score) hits.push({ p: p, score: score, where: where, snippet: snippet || p.incipit });
      });
      hits.sort(function (a, b) { return b.score - a.score; });
      info.textContent = hits.length + ' ' + (hits.length === 1 ? 'текст' : hits.length < 5 ? 'текста' : 'текстов');
      out.innerHTML = hits.map(function (h) {
        return '<a class="res" href="' + h.p.href + '"><b>' + h.p.ru + ' <span style="font-family:var(--display);font-style:italic;font-size:15px;color:var(--ink-faint)">' + h.p.de + '</span></b>' +
          '<span class="hit">' + hl(h.snippet, q) + '</span>' +
          '<span class="where">' + h.where + ' · ' + h.p.when + '</span></a>';
      }).join('') || '<div class="empty-state"><b>Слово не найдено</b><p class="small">Ищите по обеим половинам страницы — и по немецкому, и по русскому.</p></div>';
    }
    sInput.addEventListener('input', function () { search(sInput.value.trim()); });
    if (location.hash.length > 3) { sInput.value = decodeURIComponent(location.hash.slice(1)); }
    search(sInput.value.trim());
  }

  /* ---------- полка читателя ---------- */
  function renderShelf() {
    var box = document.getElementById('shelf');
    if (!box) return;
    var keys = Object.keys(store.shelf).sort(function (a, b) { return store.shelf[b].ts - store.shelf[a].ts; });
    box.innerHTML = keys.length ? keys.map(function (s) {
      var p = byId[s]; if (!p) return '';
      var pr = store.pos[s] || 0;
      return '<div class="book"><button class="x" data-act="shelf" data-slug="' + s + '" title="убрать">✕</button>' +
        '<a href="' + p.href + '" style="text-decoration:none;color:inherit"><b>' + p.ru + '</b><em>' + p.de + '</em>' +
        '<span class="mono" style="font-size:9.5px">' + p.when + '</span></a>' +
        '<span class="prog"><i style="--p:' + pr + '%"></i></span>' +
        '<span class="mono" style="font-size:9.5px">прочитано ' + pr + '%</span></div>';
    }).join('') : '<div class="empty-state"><b>Полка пуста</b><p class="small">Откройте любое стихотворение и нажмите «В полку» — книга запомнит место на этом устройстве.</p></div>';
    var qb = document.getElementById('quotes');
    if (qb) {
      qb.innerHTML = store.marks.length ? store.marks.slice().reverse().map(function (m) {
        var p = byId[m.s];
        return '<div class="quote"><p>' + m.x + '</p><span>' + (p ? p.ru + ' · ' + p.de : '') +
          (p ? ' · <a href="' + p.href + '" style="color:var(--brass)">открыть</a>' : '') + '</span></div>';
      }).join('') : '<div class="empty-state"><b>Строк не отмечено</b><p class="small">Кликните любую строку перевода — она попадёт сюда.</p></div>';
    }
    var sc = document.getElementById('shelf-stats');
    if (sc) {
      var read = Object.keys(store.pos).filter(function (k) { return (store.pos[k] || 0) > 80; }).length;
      sc.innerHTML = '<span><b>' + keys.length + '</b> в полке</span><span><b>' + store.marks.length + '</b> отмеченных строк</span>' +
        '<span><b>' + read + '</b> прочитано до конца</span><span><b>' + D.poems.length + '</b> текстов в издании</span>';
    }
  }
  renderShelf();
  syncShelfUI();

  /* ---------- галерея ---------- */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var img = lb.querySelector('img'), cap = lb.querySelector('.cap');
    document.querySelectorAll('.gitem').forEach(function (g) {
      g.addEventListener('click', function () {
        var i = g.querySelector('img');
        img.src = i.getAttribute('data-full') || i.src;
        cap.textContent = g.getAttribute('data-cap') || '';
        lb.classList.add('open');
      });
    });
    lb.addEventListener('click', function () { lb.classList.remove('open'); img.src = ''; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('open'); });
  }

  /* ---------- столбцы годов ---------- */
  var bars = document.querySelectorAll('.bar');
  if (bars.length && 'IntersectionObserver' in window) {
    var bo = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); bo.unobserve(en.target); } });
    }, { threshold: 0.4 });
    bars.forEach(function (b) { bo.observe(b); });
  } else {
    bars.forEach(function (b) { b.classList.add('in'); });
  }

  /* ---------- диаграмма (Chart.js, если доступен) ---------- */
  var cv = document.getElementById('chart-year');
  if (cv && window.Chart) {
    var years = {}, places = {};
    D.poems.forEach(function (p) {
      years[p.year] = (years[p.year] || 0) + 1;
      var pl = (p.place || '—').split(',')[0].trim();
      places[pl] = (places[pl] || 0) + 1;
    });
    var ys = Object.keys(years).sort();
    var css = getComputedStyle(document.body);
    new window.Chart(cv.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ys,
        datasets: [{
          label: 'стихотворений настоящего издания',
          data: ys.map(function (y) { return years[y]; }),
          backgroundColor: 'rgba(156,122,36,.62)',
          hoverBackgroundColor: css.getPropertyValue('--verdigris').trim() || '#2f5f57',
          borderWidth: 0, barPercentage: 0.72
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 900, easing: 'easeOutQuart' },
        plugins: { legend: { display: false }, tooltip: {
          backgroundColor: '#16191d', titleFont: { family: 'IBM Plex Mono', size: 11 },
          bodyFont: { family: 'Literata', size: 13 }, padding: 10, displayColors: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: 'IBM Plex Mono', size: 11 }, color: css.getPropertyValue('--ink-soft').trim() } },
          y: { beginAtZero: true, ticks: { stepSize: 1, font: { family: 'IBM Plex Mono', size: 10 }, color: css.getPropertyValue('--ink-faint').trim() }, grid: { color: 'rgba(120,120,120,.16)' } }
        }
      }
    });
  }

  /* ---------- «читали недавно» на главной ---------- */
  var recent = document.getElementById('recent');
  if (recent) {
    var ks = Object.keys(store.pos).filter(function (k) { return byId[k] && store.pos[k] > 4; })
      .sort(function (a, b) { return store.pos[b] - store.pos[a]; }).slice(0, 4);
    if (ks.length) {
      recent.innerHTML = ks.map(function (k) {
        var p = byId[k];
        return '<a class="rel" href="' + p.href + '" style="border-top-color:var(--verdigris)"><span class="mono" style="font-size:9.5px">continue · ' + store.pos[k] + '%</span>' +
          '<b>' + p.ru + '</b><span>' + p.de + '</span></a>';
      }).join('');
    } else {
      recent.innerHTML = '<p class="small">Здесь появятся тексты, которые вы открыли. Издание запоминает место чтения на этом устройстве.</p>';
    }
  }

  /* ---------- «продолжить с места» в полке ---------- */
  var cont = document.getElementById('continue');
  if (cont) {
    var list = Object.keys(store.pos).filter(function (k) { return byId[k] && store.pos[k] > 4 && store.pos[k] < 97; }).slice(0, 3);
    cont.innerHTML = list.length ? list.map(function (k) {
      var p = byId[k];
      return '<a class="res" href="' + p.href + '"><b>' + p.ru + '</b><span class="where">вы остановились на ' + store.pos[k] + '% страницы</span></a>';
    }).join('') : '<p class="small">Издание ещё не помнит, на чём вы остановились. Начните с <a href="' + D.prefix + 'gedichte/der-panther.html" style="color:var(--brass)">«Пантеры»</a>.</p>';
  }

  /* ---------- счётчики ---------- */
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var n = 0;
    var step = Math.max(1, Math.round(target / 42));
    var iv = setInterval(function () {
      n += step;
      if (n >= target) { n = target; clearInterval(iv); }
      el.textContent = n;
    }, 26);
  });
})();
