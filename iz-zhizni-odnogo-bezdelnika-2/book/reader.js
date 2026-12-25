(function () {
  var root = document.documentElement;
  var page = document.body.dataset.page;
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem('tg-' + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('tg-' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var prefs = Object.assign({ theme: 'light', font: 'serif', size: 20, width: 680 }, store.get('prefs'));
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  function apply() {
    root.dataset.theme = prefs.theme;
    root.dataset.font = prefs.font;
    root.style.setProperty('--size', prefs.size + 'px');
    root.style.setProperty('--width', prefs.width + 'px');
    all('[data-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(String(prefs[b.dataset.set]) === b.dataset.value));
    });
  }
  apply();

  function closePanels() {
    all('.panel').forEach(function (p) { p.hidden = true; });
    all('[data-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }

  var pop = $('.pop');
  document.addEventListener('click', function (e) {
    var t = e.target;
    var opener = t.closest('[data-open]');
    var setter = t.closest('[data-set]');
    var step = t.closest('[data-step]');
    var note = t.closest('.note');
    if (pop) pop.hidden = true;
    if (opener) {
      var panel = document.getElementById(opener.dataset.open);
      var wasHidden = panel.hidden;
      closePanels();
      panel.hidden = !wasHidden;
      opener.setAttribute('aria-expanded', String(wasHidden));
    } else if (setter) {
      prefs[setter.dataset.set] = setter.dataset.value;
      store.set('prefs', prefs); apply();
    } else if (step) {
      prefs.size = Math.min(28, Math.max(16, Number(prefs.size) + Number(step.dataset.step)));
      store.set('prefs', prefs); apply();
    } else if (note && pop) {
      pop.textContent = note.textContent + ' — ' + note.dataset.note;
      pop.hidden = false;
    } else if (!t.closest('.panel')) {
      closePanels();
    }
  });

  var blocks = all('.text > [id]');
  var bar = $('.bar');
  var progress = $('.progress');
  var lastY = window.scrollY;
  var timer;

  function topBlock() {
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].getBoundingClientRect().bottom > 90) return blocks[i].id;
    }
    return blocks.length ? blocks[blocks.length - 1].id : '';
  }

  function onScroll() {
    var y = window.scrollY;
    var max = root.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, y / max) : 1;
    if (progress) progress.style.width = ratio * 100 + '%';
    var open = all('.panel').some(function (p) { return !p.hidden; });
    if (bar) bar.classList.toggle('hidden', y > lastY && y > 200 && !open);
    lastY = y;
    if (!blocks.length) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      store.set('last', { page: page, p: y > 200 ? topBlock() : '' });
      var read = store.get('read') || {};
      read[page] = Math.max(read[page] || 0, Math.round(ratio * 100));
      store.set('read', read);
    }, 250);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Закладка: запоминаем абзац у верхнего края экрана
  var mark = store.get('mark');
  if (mark && mark.page === page) {
    var el = document.getElementById(mark.p);
    if (el) el.classList.add('marked');
  }
  var markButton = $('#mark');
  if (markButton) {
    markButton.addEventListener('click', function () {
      var id = topBlock();
      all('.marked').forEach(function (m) { m.classList.remove('marked'); });
      document.getElementById(id).classList.add('marked');
      store.set('mark', { page: page, p: id });
      markButton.textContent = '✓ Сохранено';
      setTimeout(function () { markButton.textContent = 'Закладка'; }, 1500);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') { closePanels(); if (pop) pop.hidden = true; }
    var link = e.key === 'ArrowLeft' ? $('a[rel=prev]') : e.key === 'ArrowRight' ? $('a[rel=next]') : null;
    if (link) location.href = link.href;
  });

  // Оглавление: продолжить чтение, открыть закладку, отметки о прочитанном
  function resume(id, data) {
    var a = document.getElementById(id);
    if (a && data && data.page) {
      a.href = data.page + '.html' + (data.p ? '#' + data.p : '');
      a.hidden = false;
    }
  }
  resume('continue', store.get('last'));
  resume('bookmark', mark);
  var read = store.get('read') || {};
  all('[data-chapter]').forEach(function (el) {
    var r = read[el.dataset.chapter] || 0;
    if (r >= 90) el.textContent = '✓ прочитано';
    else if (r > 3) el.textContent = r + '%';
  });
})();
