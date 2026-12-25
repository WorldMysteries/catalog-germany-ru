/* Читалка: панель, оглавление, настройки, закладки, память о месте чтения. */
(function () {
  'use strict';

  var CH = window.BOOK.chapters;
  var root = document.documentElement;
  var body = document.body;
  var chNum = +body.getAttribute('data-chapter') || 0;
  var pageId = body.getAttribute('data-page') || '';
  var chapter = chNum ? CH[chNum - 1] : null;

  function load(k, d) {
    try { var v = JSON.parse(localStorage.getItem('zaches:' + k)); return v == null ? d : v; }
    catch (e) { return d; }
  }
  function save(k, v) { try { localStorage.setItem('zaches:' + k, JSON.stringify(v)); } catch (e) {} }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function file(n) { return 'glava-' + n + '.html'; }

  var ICON = {
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 4h12v16l-6-4-6 4z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  /* ───── Верхняя панель ───── */
  var progressBar = el('div', 'progress', '<i></i>');
  progressBar.setAttribute('aria-hidden', 'true');
  var top = el('header', 'topbar');
  top.innerHTML =
    '<button class="tbtn" type="button" data-act="toc" aria-expanded="false" aria-label="Оглавление">' + ICON.list + '<span class="lbl">Оглавление</span></button>' +
    '<a class="brand" href="index.html"><b>Ц</b><span>иннобер</span></a>' +
    '<div class="where">' + (chapter ? esc(chapter.label + ' · ' + chapter.title) : '') + '</div>' +
    (chapter ? '<button class="tbtn" type="button" data-act="mark" aria-pressed="false" aria-label="Закладка" title="Закладка на этом абзаце (B)">' + ICON.mark + '</button>' : '') +
    '<button class="tbtn" type="button" data-act="settings" aria-expanded="false" aria-label="Настройки чтения" title="Настройки чтения"><span class="aa">Аа</span></button>';

  /* ───── Боковое оглавление ───── */
  var scrim = el('div', 'scrim');
  var drawer = el('nav', 'drawer');
  drawer.setAttribute('aria-label', 'Оглавление');

  function renderDrawer() {
    var prog = load('progress', {});
    var items = CH.map(function (c) {
      var p = prog[c.n] || 0;
      var st = p >= 0.97 ? '✓ прочитано' : p > 0.03 ? Math.round(p * 100) + '%' : (c.min ? c.min + ' мин' : '');
      return '<li><a href="' + file(c.n) + '"' + (c.n === chNum ? ' aria-current="page"' : '') + '>' +
        '<span class="rn">' + c.roman + '</span><span class="tt">' + esc(c.title) + '</span><span class="st">' + st + '</span></a></li>';
    }).join('');
    function extra(href, id, text) {
      return '<a href="' + href + '"' + (pageId === id ? ' aria-current="page"' : '') + '>' + text + '</a>';
    }
    drawer.innerHTML =
      '<div class="drawer-head"><strong>Оглавление</strong><button class="tbtn" type="button" data-act="close" aria-label="Закрыть">' + ICON.close + '</button></div>' +
      '<ol>' + items + '</ol><div class="extra">' +
      extra('index.html', 'home', 'Обложка') +
      extra('personazhi.html', 'personazhi', 'Действующие лица') +
      extra('o-povesti.html', 'o-povesti', 'О повести и авторе') + '</div>';
  }

  /* ───── Настройки чтения ───── */
  var DEFAULTS = { font: 'literata', size: '3', leading: 'normal', width: 'normal', align: 'justify' };
  var panel = el('div', 'panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Настройки чтения');

  function group(title, name, opts) {
    return '<fieldset><legend>' + title + '</legend><div class="seg">' + opts.map(function (o) {
      return '<button type="button" data-set="' + name + '" data-v="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div></fieldset>';
  }
  panel.innerHTML =
    group('Тема', 'theme', [['paper', 'Бумага'], ['sepia', 'Сепия'], ['night', 'Ночь']]) +
    group('Шрифт', 'font', [['literata', 'Книжный'], ['classic', 'Старинный'], ['sans', 'Без засечек']]) +
    '<fieldset><legend>Размер букв</legend><div class="seg"><button type="button" data-step="-1" aria-label="Уменьшить">А−</button><output></output><button type="button" data-step="1" aria-label="Увеличить" style="font-size:17px">А+</button></div></fieldset>' +
    group('Интервал строк', 'leading', [['tight', 'Плотный'], ['normal', 'Обычный'], ['airy', 'Свободный']]) +
    group('Ширина колонки', 'width', [['narrow', 'Узкая'], ['normal', 'Средняя'], ['wide', 'Широкая']]) +
    group('Выравнивание', 'align', [['justify', 'По ширине'], ['left', 'По левому краю']]) +
    '<button type="button" class="reset" data-act="reset">Настройки по умолчанию</button>';

  function syncPanel() {
    $$('[data-set]', panel).forEach(function (b) {
      b.setAttribute('aria-pressed', String(root.getAttribute('data-' + b.getAttribute('data-set')) === b.getAttribute('data-v')));
    });
    $('output', panel).textContent = root.getAttribute('data-size') + ' из 6';
  }
  function setOption(name, val) {
    var anchor = chapter ? currentParagraph() : null;
    var before = anchor ? anchor.getBoundingClientRect().top : 0;
    root.setAttribute('data-' + name, val);
    var s = load('settings', {});
    s[name] = val;
    save('settings', s);
    syncPanel();
    /* удерживаем читателя на том же абзаце */
    if (anchor && window.scrollY > 200) window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
  }

  body.insertBefore(progressBar, body.firstChild);
  body.insertBefore(top, progressBar.nextSibling);
  body.appendChild(scrim);
  body.appendChild(drawer);
  body.appendChild(panel);
  renderDrawer();
  syncPanel();

  var open = null;
  function closeAll() {
    drawer.classList.remove('is-open');
    panel.classList.remove('is-open');
    scrim.classList.remove('is-open');
    $$('[aria-expanded]', top).forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    open = null;
    closePop();
  }
  function toggle(which) {
    var was = open;
    closeAll();
    if (was === which) return;
    open = which;
    top.classList.remove('is-hidden');
    $('[data-act=' + which + ']', top).setAttribute('aria-expanded', 'true');
    if (which === 'toc') {
      renderDrawer();
      drawer.classList.add('is-open');
      scrim.classList.add('is-open');
      var cur = $('[aria-current=page]', drawer);
      if (cur) cur.focus({ preventScroll: true });
    } else {
      panel.classList.add('is-open');
    }
  }

  /* ───── Примечания ───── */
  var pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; } }
  function showPop(btn, n, html) {
    var same = pop && pop.getAttribute('data-n') === String(n);
    closePop();
    if (same) return;
    pop = el('div', 'pop', '<small>Примечание ' + n + '</small>' + html);
    pop.setAttribute('data-n', n);
    pop.setAttribute('role', 'note');
    body.appendChild(pop);
    var r = btn.getBoundingClientRect();
    var w = pop.offsetWidth;
    var left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), root.clientWidth - w - 12);
    pop.style.left = left + window.scrollX + 'px';
    pop.style.top = r.bottom + window.scrollY + 10 + 'px';
  }

  /* ───── Страница главы ───── */
  var article = chapter ? $('article.text') : null;
  var paragraphs = chapter ? $$('article.text > p') : [];
  var markBtn = $('[data-act=mark]', top);

  function plain(p) {
    var c = p.cloneNode(true);
    $$('.fn,.fnref', c).forEach(function (x) { x.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function currentParagraph() {
    for (var i = 0; i < paragraphs.length; i++) {
      if (paragraphs[i].getBoundingClientRect().bottom > 100) return paragraphs[i];
    }
    return paragraphs[paragraphs.length - 1];
  }
  /* доля абзаца, уже ушедшая за верх экрана */
  function offsetIn(p) {
    var r = p.getBoundingClientRect();
    return r.height ? +Math.min(1, Math.max(0, (100 - r.top) / r.height)).toFixed(3) : 0;
  }
  /* цитата для закладки начинается с ближайшего к экрану предложения */
  function snippet(p, o) {
    var t = plain(p);
    var from = Math.floor(t.length * o);
    if (from > 60) {
      var m = t.slice(from).search(/[.!?…»]\s+(?=[«А-ЯЁ])/);
      if (m > -1 && from + m + 40 < t.length) t = t.slice(from + m + 1).replace(/^[\s—]+/, '');
    }
    return t.length > 130 ? t.slice(0, 130).replace(/\s+\S*$/, '') + '…' : t;
  }
  function marksHere() {
    return load('marks', []).filter(function (m) { return m.c === chNum; });
  }
  function paintMarks() {
    var here = marksHere().map(function (m) { return m.p; });
    paragraphs.forEach(function (p, i) { p.classList.toggle('is-marked', here.indexOf(i) > -1); });
  }
  function toggleMark() {
    var cur = currentParagraph();
    var i = paragraphs.indexOf(cur);
    var marks = load('marks', []);
    var at = -1;
    marks.forEach(function (m, k) { if (m.c === chNum && m.p === i) at = k; });
    if (at > -1) { marks.splice(at, 1); toast('Закладка снята'); }
    else {
      var o = offsetIn(cur);
      marks.unshift({ c: chNum, p: i, o: o, t: snippet(cur, o), d: Date.now() });
      toast('Закладка сохранена');
    }
    save('marks', marks);
    paintMarks();
    onScroll();
  }

  var toastEl = el('div', 'toast');
  toastEl.setAttribute('role', 'status');
  body.appendChild(toastEl);
  var toastTimer;
  function toast(t) {
    toastEl.textContent = t;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 1800);
  }

  var remaining = null;
  var minutes = 0;

  function buildChapter() {
    var reader = $('.reader');

    /* примечания: <span class="fn">…</span> → сноски */
    var notes = $$('.fn', article);
    if (notes.length) {
      var aside = el('aside', 'notes', '<h2>Примечания</h2><ol></ol>');
      var ol = $('ol', aside);
      notes.forEach(function (span, k) {
        var n = k + 1;
        var btn = el('button', 'fnref', String(n));
        btn.type = 'button';
        btn.id = 'r' + n;
        btn.setAttribute('aria-label', 'Примечание ' + n);
        span.parentNode.insertBefore(btn, span);
        var html = span.innerHTML;
        btn.addEventListener('click', function (e) { e.stopPropagation(); showPop(btn, n, html); });
        var li = el('li', '', html + ' <button type="button" aria-label="Вернуться к тексту">↑</button>');
        $('button', li).addEventListener('click', function () { btn.scrollIntoView({ block: 'center' }); btn.focus({ preventScroll: true }); });
        ol.appendChild(li);
      });
      reader.appendChild(aside);
    }

    /* время чтения */
    var chars = paragraphs.reduce(function (s, p) { return s + plain(p).length; }, 0);
    minutes = Math.max(1, Math.round(chars / 1100));
    var head = $('.chapter-head', article);
    head.appendChild(el('p', 'read-time', 'Чтение — около ' + minutes + ' мин'));

    /* переходы */
    var prev = chNum > 1
      ? { href: file(chNum - 1), small: '← ' + CH[chNum - 2].label, text: CH[chNum - 2].title }
      : { href: 'index.html', small: '← Назад', text: 'Обложка и оглавление' };
    var next = chNum < CH.length
      ? { href: file(chNum + 1), small: CH[chNum].label + ' →', text: CH[chNum].title }
      : { href: 'o-povesti.html', small: 'После чтения →', text: 'О повести и авторе' };
    var old = $('.static-nav');
    if (old) old.remove();
    var pager = el('nav', 'pager',
      '<a class="prev" rel="prev" href="' + prev.href + '"><small>' + prev.small + '</small><span>' + esc(prev.text) + '</span></a>' +
      '<a class="next" rel="next" href="' + next.href + '"><small>' + next.small + '</small><span>' + esc(next.text) + '</span></a>');
    pager.setAttribute('aria-label', 'Соседние главы');
    reader.appendChild(pager);
    reader.appendChild(el('p', 'hint', 'Листать главы: <kbd>←</kbd> <kbd>→</kbd> · закладка: <kbd>B</kbd>'));

    remaining = el('div', 'remaining');
    body.appendChild(remaining);
    paintMarks();

    /* переход к нужному абзацу из «Продолжить» или закладки */
    var m = location.hash.match(/^#p(\d+)(?:-([\d.]+))?$/);
    if (m && paragraphs[+m[1]]) {
      var target = paragraphs[+m[1]];
      var go = function () {
        var o = Math.min(1, +m[2] || 0);
        var r = target.getBoundingClientRect();
        window.scrollTo({ top: +m[1] === 0 && !o ? 0 : r.top + window.scrollY + r.height * o - 90, behavior: 'instant' });
        target.classList.add('flash');
        /* убираем метку из адреса: после перезагрузки страница не прыгнет назад */
        if (history.replaceState) history.replaceState(null, '', location.href.split('#')[0]);
        if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
      };
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
    }
  }

  var lastY = window.scrollY, ticking = false, saveTimer = null, state = null, remainingTimer = null;
  function persist() {
    if (!state) return;
    var prog = load('progress', {});
    prog[chNum] = Math.max(prog[chNum] || 0, +state.f.toFixed(3));
    save('progress', prog);
    save('last', state);
  }
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    if (!open) {
      if (y > lastY + 6 && y > 160) { top.classList.add('is-hidden'); }
      else if (y < lastY - 6 || y <= 160) top.classList.remove('is-hidden');
    }
    if (Math.abs(y - lastY) > 6) lastY = y;

    var rect = (article || body).getBoundingClientRect();
    var span = rect.height - window.innerHeight * 0.85;
    var f = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 1;
    $('i', progressBar).style.transform = 'scaleX(' + f + ')';

    if (!chapter) return;
    var cur = currentParagraph();
    var idx = paragraphs.indexOf(cur);
    markBtn.setAttribute('aria-pressed', String(cur.classList.contains('is-marked')));
    if (remaining) {
      var left = Math.ceil(minutes * (1 - f));
      remaining.textContent = 'до конца главы ≈ ' + left + ' мин';
      remaining.classList.toggle('is-on', y > 300 && f < 0.93 && top.classList.contains('is-hidden'));
      /* плашка не должна мешать чтению: гаснет, когда прокрутка остановилась */
      clearTimeout(remainingTimer);
      remainingTimer = setTimeout(function () { remaining.classList.remove('is-on'); }, 1400);
    }
    /* не затираем место чтения, пока читатель только открыл начало главы */
    if (y > 150) {
      state = { c: chNum, p: idx, o: offsetIn(cur), f: f };
      clearTimeout(saveTimer);
      saveTimer = setTimeout(persist, 250);
    }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    if (pop && window.matchMedia('(max-width:600px)').matches) closePop();
  }, { passive: true });
  window.addEventListener('pagehide', persist);

  /* ───── Обложка ───── */
  function buildHome() {
    var total = CH.reduce(function (s, c) { return s + c.min; }, 0);
    var facts = $('#facts');
    if (facts && total) facts.textContent = 'Повесть-сказка 1819 года · 10 глав · около ' + Math.round(total / 60) + ' часов чтения · перевод с немецкого';
    var toc = $('#toc');
    var prog = load('progress', {});
    toc.innerHTML = CH.map(function (c) {
      var p = prog[c.n] || 0;
      return '<li><a href="' + file(c.n) + '"><span class="rn">' + c.roman + '</span><h3>' + esc(c.title) + '</h3><p>' + esc(c.summary) + '</p>' +
        '<span class="meta">' + (c.min ? '≈ ' + c.min + ' мин' : '') +
        (p > 0.03 ? '<span class="meter"><i style="width:' + Math.round(p * 100) + '%"></i></span>' + (p >= 0.97 ? 'прочитано' : Math.round(p * 100) + '%') : '') +
        '</span></a></li>';
    }).join('');

    var last = load('last', null);
    var cont = $('#continue');
    if (last && CH[last.c - 1]) {
      var c = CH[last.c - 1];
      var done = last.f >= 0.97 && CH[last.c];
      cont.href = done ? file(last.c + 1) : file(last.c) + '#p' + last.p + '-' + (last.o || 0);
      cont.innerHTML = 'Продолжить чтение<small>' + (done ? CH[last.c].label : c.label + ' · ' + Math.round(last.f * 100) + '%') + '</small>';
      cont.hidden = false;
      var start = $('#start');
      start.classList.remove('primary');
      start.classList.add('ghost');
    }
    renderMarks();
  }
  function renderMarks() {
    var marks = load('marks', []);
    var box = $('#marks-section');
    box.hidden = !marks.length;
    $('#marks').innerHTML = marks.map(function (m, i) {
      var c = CH[m.c - 1];
      return '<li><a href="' + file(m.c) + '#p' + m.p + '-' + (m.o || 0) + '"><small>' + c.label + ' · ' + esc(c.title) + '</small><q>' + esc(m.t) + '</q></a>' +
        '<button type="button" data-del="' + i + '">Убрать</button></li>';
    }).join('');
  }

  /* ───── События ───── */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act],[data-set],[data-step],[data-del]');
    if (pop && !pop.contains(e.target)) closePop();
    if (!t) {
      if (open === 'settings' && !panel.contains(e.target)) closeAll();
      if (e.target === scrim) closeAll();
      return;
    }
    var act = t.getAttribute('data-act');
    if (act === 'toc') toggle('toc');
    else if (act === 'settings') toggle('settings');
    else if (act === 'close') closeAll();
    else if (act === 'mark') toggleMark();
    else if (act === 'reset') { Object.keys(DEFAULTS).forEach(function (k) { setOption(k, DEFAULTS[k]); }); }
    else if (act === 'forget') {
      if (window.confirm('Удалить закладки и сведения о прочитанном?')) {
        save('marks', []); save('progress', {}); save('last', null);
        location.reload();
      }
    }
    else if (t.hasAttribute('data-set')) setOption(t.getAttribute('data-set'), t.getAttribute('data-v'));
    else if (t.hasAttribute('data-step')) {
      var s = Math.min(6, Math.max(1, +root.getAttribute('data-size') + +t.getAttribute('data-step')));
      setOption('size', String(s));
    }
    else if (t.hasAttribute('data-del')) {
      var marks = load('marks', []);
      marks.splice(+t.getAttribute('data-del'), 1);
      save('marks', marks);
      renderMarks();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeAll(); return; }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || open) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      var a = $(e.key === 'ArrowRight' ? 'a[rel=next]' : 'a[rel=prev]');
      if (a) location.href = a.href;
    } else if (chapter && (e.code === 'KeyB')) toggleMark();
  });

  /* возврат кнопкой «назад»: обновляем сведения о прочитанном */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && pageId === 'home') buildHome();
  });

  if (chapter) buildChapter();
  if (pageId === 'home') buildHome();
  onScroll();
})();
