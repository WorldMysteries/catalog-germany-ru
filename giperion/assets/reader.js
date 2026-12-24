(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var body = document.body;
  var slug = body.dataset.slug;
  var TOC = window.HYPERION_TOC || [];
  var root = document.documentElement;

  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- настройки ---------- */
  var S = Object.assign({ theme: null, size: 20, lh: 1.7, width: 680, font: 'serif' }, load('hyp:settings', {}));
  if (!S.theme) S.theme = root.dataset.theme || 'light';
  function applySettings() {
    root.dataset.theme = S.theme;
    root.dataset.font = S.font;
    root.style.setProperty('--fs', S.size + 'px');
    root.style.setProperty('--lh', S.lh);
    root.style.setProperty('--measure', S.width + 'px');
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = { light: '#f8f4ea', sepia: '#f1e5c8', dark: '#14171b' }[S.theme];
    var o = $('#o-size'); if (o) o.textContent = S.size + ' px';
    $$('#settings .seg').forEach(function (seg) {
      var k = seg.dataset.key;
      $$('button', seg).forEach(function (b) { b.classList.toggle('on', String(S[k]) === b.dataset.v); });
    });
  }
  applySettings();

  var panel = $('#settings');
  var btnSet = $('#btn-settings');
  if (btnSet && panel) {
    btnSet.addEventListener('click', function (e) { e.stopPropagation(); panel.hidden = !panel.hidden; });
    document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target)) panel.hidden = true; });
    panel.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var seg = b.closest('.seg');
      if (seg) {
        var k = seg.dataset.key, v = b.dataset.v;
        S[k] = (k === 'lh') ? parseFloat(v) : (k === 'width') ? parseInt(v, 10) : v;
      } else if (b.dataset.act === 'size+') { S.size = Math.min(32, S.size + 1); }
      else if (b.dataset.act === 'size-') { S.size = Math.max(15, S.size - 1); }
      save('hyp:settings', S); applySettings();
    });
  }

  /* ---------- оглавление ---------- */
  var read = load('hyp:read', {});
  var drawer = $('#toc'), scrim = $('#scrim');
  function buildToc() {
    var host = $('#toc-body'); if (!host || !TOC.length) return;
    var html = '', last = '';
    TOC.forEach(function (c) {
      var key = c.v + '|' + c.b;
      if (key !== last) { last = key; html += '<h4>' + (c.pre ? '<small>Начало</small>Предисловие' : '<small>' + c.v + '</small>' + c.b) + '</h4>'; }
      html += '<a href="' + c.f + '" class="' + (c.s === slug ? 'cur ' : '') + (read[c.s] ? 'done' : '') + '"><span class="n">' + c.n + '</span><span>' + (c.pre ? '' : c.t) + '</span><span class="l">' + (c.l === 'ru' ? 'рус' : 'нем') + '</span></a>';
    });
    host.innerHTML = html;
  }
  function toggleToc(on) {
    if (!drawer) return;
    drawer.classList.toggle('on', on); scrim.classList.toggle('on', on);
    drawer.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (on) { var cur = $('#toc-body a.cur'); if (cur) cur.scrollIntoView({ block: 'center' }); }
  }
  buildToc();
  var bt = $('#btn-toc'); if (bt) bt.addEventListener('click', function () { toggleToc(true); });
  var tc = $('#toc-close'); if (tc) tc.addEventListener('click', function () { toggleToc(false); });
  if (scrim) scrim.addEventListener('click', function () { toggleToc(false); });

  /* отметки «прочитано» в полном оглавлении */
  $$('.toc-list li').forEach(function (li) { if (read[li.dataset.slug]) li.classList.add('done'); });

  /* ---------- индикатор прогресса, скрытие панели ---------- */
  var bar = $('#bar'), pg = $('#progress i');
  var isChapter = !!$('#prose');
  var lastY = window.scrollY, ticking = false;
  function progress() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
    if (isChapter) {
      var art = $('#prose'), r = art.getBoundingClientRect();
      var total = art.offsetHeight - window.innerHeight * 0.6;
      p = Math.max(0, Math.min(1, (-r.top + window.innerHeight * 0.3) / Math.max(total, 1)));
    }
    if (pg) pg.style.width = (p * 100).toFixed(1) + '%';
    return p;
  }
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY, p = progress();
      if (bar) bar.classList.toggle('hide', y > lastY + 4 && y > 200);
      if (bar && y < lastY - 4) bar.classList.remove('hide');
      lastY = y;
      if (isChapter) {
        savePos(p);
        if (p > 0.92 && !read[slug]) { read[slug] = 1; save('hyp:read', read); }
      }
      ticking = false;
    });
  }
  var saveT;
  function savePos(p) {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      var pos = load('hyp:pos', {}); pos[slug] = +p.toFixed(4); save('hyp:pos', pos);
      save('hyp:last', { s: slug, f: location.pathname.split('/').pop(), t: body.dataset.title || '', p: p });
    }, 250);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', progress);
  progress();

  /* ---------- тост ---------- */
  var toast = $('#toast');
  function showToast(html, ms) {
    if (!toast) return;
    toast.innerHTML = html; toast.hidden = false;
    clearTimeout(showToast.t); showToast.t = setTimeout(function () { toast.hidden = true; }, ms || 9000);
    return toast;
  }

  /* ---------- восстановление позиции ---------- */
  if (isChapter) {
    var pos = load('hyp:pos', {});
    var p0 = pos[slug];
    save('hyp:last', { s: slug, f: location.pathname.split('/').pop(), t: body.dataset.title || '', p: p0 || 0 });
    if (p0 && p0 > 0.03 && p0 < 0.95 && !location.hash) {
      var art = $('#prose');
      var target = function () { var total = art.offsetHeight - window.innerHeight * 0.6; return art.offsetTop + p0 * total - window.innerHeight * 0.2; };
      window.scrollTo(0, target());
      var t = showToast('Вы остановились на ' + Math.round(p0 * 100) + '% письма. <button id="to-start">Читать с начала</button>');
      var b = $('#to-start'); if (b) b.addEventListener('click', function () { window.scrollTo(0, 0); toast.hidden = true; });
    }
  }

  /* ---------- переключатель Перевод / Оригинал ---------- */
  var sw = $('#lang-switch');
  if (sw) {
    sw.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var v = b.dataset.v;
      $$('button', sw).forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#text-ru').hidden = v !== 'ru'; $('#text-de').hidden = v !== 'de';
      progress();
    });
  }

  /* ---------- главная: продолжить чтение ---------- */
  var cont = $('#btn-continue');
  if (cont) {
    var last = load('hyp:last', null);
    if (last && last.f) {
      var entry = TOC.filter(function (c) { return c.f === last.f; })[0];
      cont.href = last.f; cont.textContent = 'Продолжить чтение';
      var n = $('#resume-note');
      if (n) { n.hidden = false; n.textContent = 'Вы остановились: ' + (last.t || (entry && entry.n) || '') + (last.p ? ' · ' + Math.round(last.p * 100) + '%' : ''); }
    }
    var done = Object.keys(read).length;
    if (done && $('#resume-note')) { var rn = $('#resume-note'); rn.hidden = false; rn.textContent += (rn.textContent ? ' · ' : '') + 'прочитано глав: ' + done; }
  }

  /* ---------- клавиатура ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.target.matches('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { toggleToc(false); if (panel) panel.hidden = true; }
    else if (e.key === 't' || e.key === 'T' || e.key === 'е' || e.key === 'Е') toggleToc(!(drawer && drawer.classList.contains('on')));
    else if (e.key === 'ArrowRight') { var n2 = $('a[rel="next"]'); if (n2) location.href = n2.href; }
    else if (e.key === 'ArrowLeft') { var p2 = $('a[rel="prev"]'); if (p2) location.href = p2.href; }
  });
})();
