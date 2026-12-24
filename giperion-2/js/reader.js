/* «Гиперион» — читалка: настройки, закладки, прогресс, навигация. Работает автономно, без сети. */
(function () {
  'use strict';

  var ROOT = document.body.getAttribute('data-root') || './';
  var PAGE_ID = document.body.getAttribute('data-page');

  var PAGES = [
    { id: 'predislovie', href: 'read/predislovie.html', part: 'Предисловие', title: 'Предисловие автора и эпиграфы' },
    { id: '01', href: 'read/01.html', part: 'Том первый · Книга первая', title: 'Эпизод 1. Отшельник на Истме: «любимая земля отечества»' },
    { id: '02', href: 'read/02.html', part: 'Том первый · Книга первая', title: 'Эпизод 2. Адамас: учитель и рассвет на Делосе' },
    { id: '03', href: 'read/03.html', part: 'Том первый · Книга первая', title: 'Эпизод 3. Смирна: город, пустыня и встреча с Алабандой' },
    { id: '04', href: 'read/04.html', part: 'Том первый · Книга первая', title: 'Эпизод 4. Дружба как гроза: спор о государстве и люди Союза' },
    { id: '05', href: 'read/05.html', part: 'Том первый · Книга первая', title: 'Эпизод 5. Разрыв: «Прощай!» и отплытие из Смирны' },
    { id: '06', href: 'read/06.html', part: 'Том первый · Книга первая', title: 'Эпизод 6. Тинос: долгая болезнь печали и «Ничто»' },
    { id: '07', href: 'read/07.html', part: 'Том первый · Книга вторая', title: 'Эпизод 7. Калаврия: апрельский день и имя Красоты' },
    { id: '08', href: 'read/08.html', part: 'Том первый · Книга вторая', title: 'Эпизод 8. Диотима: дом у подножия горы' },
    { id: '09', href: 'read/09.html', part: 'Том первый · Книга вторая', title: 'Эпизод 9. Афины: речь об афинянах и «ты станешь воспитателем народа»' },
    { id: '10', href: 'read/10.html', part: 'Том второй · Книга первая', title: 'Эпизод 10. Письмо Алабанды: осень, зов войны и прощание' },
    { id: '11', href: 'read/11.html', part: 'Том второй · Книга первая', title: 'Эпизод 11. Лагерь у Корона: письма с войны' },
    { id: '12', href: 'read/12.html', part: 'Том второй · Книга первая', title: 'Эпизод 12. Мисистра: «Всё кончено, Диотима!»' },
    { id: '13', href: 'read/13.html', part: 'Том второй · Книга вторая', title: 'Эпизод 13. Чесма: битва, пробуждение на Паросе и ответ Диотимы' },
    { id: '14', href: 'read/14.html', part: 'Том второй · Книга вторая', title: 'Эпизод 14. Исповедь Алабанды и последнее письмо Диотимы' },
    { id: '15', href: 'read/15.html', part: 'Том второй · Книга вторая', title: 'Эпизод 15. «Так я попал к немцам» и весна примирения' },
    { id: 'posleslovie', href: 'read/posleslovie.html', part: 'Послесловие', title: 'Послесловие. Судьба романа: редакции, Диотима, читатели' }
  ];

  var KEYS = {
    settings: 'hyperion.settings',
    bookmarks: 'hyperion.bookmarks',
    last: 'hyperion.last',
    read: 'hyperion.read'
  };

  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
  }
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.indexOf('on') === 0) node.addEventListener(k.slice(2), attrs[k]);
        else node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return node;
  }
  function findIndex(id) {
    for (var i = 0; i < PAGES.length; i++) if (PAGES[i].id === id) return i;
    return -1;
  }
  function pageHref(p, hash) { return ROOT + p.href + (hash ? '#' + hash : ''); }
  function formatDate(ts) {
    var d = new Date(ts);
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ---------- Настройки ---------- */
  var defaults = { theme: 'light', font: 'serif', size: 19, width: 'normal' };
  var settings = load(KEYS.settings, {});
  Object.keys(defaults).forEach(function (k) { if (settings[k] === undefined) settings[k] = defaults[k]; });

  function applySettings() {
    var h = document.documentElement;
    h.setAttribute('data-theme', settings.theme);
    h.setAttribute('data-font', settings.font);
    h.setAttribute('data-width', settings.width);
    h.style.setProperty('--fs', settings.size + 'px');
    save(KEYS.settings, settings);
    if (drawerKind === 'settings') renderSettings();
  }
  applySettings();

  /* ---------- Панель (drawer) ---------- */
  var scrim = el('div', { class: 'scrim', onclick: closeDrawer });
  var drawerTitle = el('h2', { text: '' });
  var drawerBody = el('div', { class: 'drawer-body' });
  var drawer = el('div', { class: 'drawer', role: 'dialog', 'aria-modal': 'true' }, [
    el('div', { class: 'drawer-head' }, [drawerTitle, el('button', { class: 'drawer-close', type: 'button', 'aria-label': 'Закрыть', text: '×', onclick: closeDrawer })]),
    drawerBody
  ]);
  document.body.appendChild(scrim);
  document.body.appendChild(drawer);
  var drawerKind = null;

  function openDrawer(kind) {
    drawerKind = kind;
    drawerBody.innerHTML = '';
    if (kind === 'toc') { drawerTitle.textContent = 'Оглавление'; renderToc(); }
    if (kind === 'bookmarks') { drawerTitle.textContent = 'Закладки'; renderBookmarks(); }
    if (kind === 'settings') { drawerTitle.textContent = 'Настройки чтения'; renderSettings(); }
    drawer.classList.add('open');
    scrim.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    drawerKind = null;
    drawer.classList.remove('open');
    scrim.classList.remove('show');
    document.body.style.overflow = '';
  }

  function renderToc() {
    var readMap = load(KEYS.read, {});
    var lastPart = null, list = null;
    PAGES.forEach(function (p) {
      if (p.part !== lastPart) {
        lastPart = p.part;
        drawerBody.appendChild(el('div', { class: 'dl-part', text: p.part }));
        list = el('ul', { class: 'dl-list' });
        drawerBody.appendChild(list);
      }
      var cls = (p.id === PAGE_ID ? 'current ' : '') + (readMap[p.id] ? 'read' : '');
      list.appendChild(el('li', null, [el('a', { href: pageHref(p), class: cls, text: p.title })]));
    });
    drawerBody.appendChild(el('div', { class: 'dl-part', text: 'Справочные страницы' }));
    drawerBody.appendChild(el('ul', { class: 'dl-list' }, [
      el('li', null, [el('a', { href: ROOT + 'index.html', text: 'Главная и полное оглавление' })]),
      el('li', null, [el('a', { href: ROOT + 'geroi.html', text: 'Герои и места' })]),
      el('li', null, [el('a', { href: ROOT + 'o-romane.html', text: 'О романе и его авторе' })])
    ]));
  }

  function renderBookmarks() {
    var list = load(KEYS.bookmarks, []);
    drawerBody.innerHTML = '';
    if (!list.length) {
      drawerBody.appendChild(el('p', { class: 'empty-note', text: 'Закладок пока нет. На странице чтения нажмите «Закладка» — будет отмечен абзац, который сейчас перед глазами. Закладки хранятся в этом браузере.' }));
      return;
    }
    list.slice().sort(function (a, b) { return b.ts - a.ts; }).forEach(function (bm) {
      var p = PAGES[findIndex(bm.page)];
      if (!p) return;
      var card = el('div', { class: 'bm' }, [
        el('a', { href: pageHref(p, bm.para) }, [
          el('div', { class: 'bm-title', text: p.title }),
          el('div', { class: 'bm-text', text: bm.text ? '«' + bm.text + '…»' : '' })
        ]),
        el('div', { class: 'bm-meta' }, [
          el('span', { text: formatDate(bm.ts) }),
          el('button', { class: 'bm-del', type: 'button', text: 'Удалить', onclick: function () { removeBookmark(bm.ts); renderBookmarks(); } })
        ])
      ]);
      drawerBody.appendChild(card);
    });
    drawerBody.appendChild(el('button', {
      class: 'btn ghost', type: 'button', text: 'Очистить все закладки', style: 'margin-top:.6rem',
      onclick: function () { save(KEYS.bookmarks, []); renderBookmarks(); toast('Закладки удалены'); }
    }));
  }

  function renderSettings() {
    drawerBody.innerHTML = '';
    function group(label, buttons) {
      return el('div', { class: 'set-group' }, [el('div', { class: 'set-label', text: label }), el('div', { class: 'set-row' }, buttons)]);
    }
    function opt(key, value, label, swatch) {
      return el('button', {
        class: 'btn' + (settings[key] === value ? ' active' : ''), type: 'button',
        onclick: function () { settings[key] = value; applySettings(); }
      }, [swatch ? el('span', { class: 'swatch ' + swatch }) : null, label]);
    }
    drawerBody.appendChild(group('Тема оформления', [
      opt('theme', 'light', 'Светлая', 'sw-light'), opt('theme', 'sepia', 'Сепия', 'sw-sepia'), opt('theme', 'dark', 'Тёмная', 'sw-dark')
    ]));
    drawerBody.appendChild(group('Шрифт', [opt('font', 'serif', 'С засечками'), opt('font', 'sans', 'Без засечек')]));
    drawerBody.appendChild(group('Размер шрифта', [
      el('button', { class: 'btn', type: 'button', text: 'A−', onclick: function () { settings.size = Math.max(15, settings.size - 1); applySettings(); } }),
      el('span', { class: 'val', text: settings.size + ' px' }),
      el('button', { class: 'btn', type: 'button', text: 'A+', onclick: function () { settings.size = Math.min(26, settings.size + 1); applySettings(); } })
    ]));
    drawerBody.appendChild(group('Ширина колонки', [opt('width', 'normal', 'Обычная'), opt('width', 'wide', 'Широкая')]));
    drawerBody.appendChild(el('button', {
      class: 'btn ghost', type: 'button', text: 'Сбросить настройки',
      onclick: function () { settings = JSON.parse(JSON.stringify(defaults)); applySettings(); }
    }));
    drawerBody.appendChild(el('p', { class: 'set-hint', text: 'Настройки сохраняются в этом браузере и применяются на всех страницах издания. Клавиши ← и → листают страницы чтения.' }));
  }

  /* ---------- Тост ---------- */
  var toastNode = el('div', { class: 'toast', role: 'status' });
  document.body.appendChild(toastNode);
  var toastTimer;
  function toast(msg) {
    toastNode.textContent = msg;
    toastNode.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastNode.classList.remove('show'); }, 2200);
  }

  /* ---------- Закладки ---------- */
  function removeBookmark(ts) {
    save(KEYS.bookmarks, load(KEYS.bookmarks, []).filter(function (b) { return b.ts !== ts; }));
  }
  function addBookmark() {
    if (!PAGE_ID) return;
    var block = currentBlock();
    var text = block ? block.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) : '';
    var list = load(KEYS.bookmarks, []);
    var para = block ? block.id : '';
    var exists = list.some(function (b) { return b.page === PAGE_ID && b.para === para; });
    if (exists) { toast('Этот абзац уже в закладках'); return; }
    list.push({ page: PAGE_ID, para: para, text: text, ts: Date.now() });
    save(KEYS.bookmarks, list);
    toast('Закладка добавлена');
  }

  /* ---------- Кнопки верхней панели ---------- */
  function bind(id, fn) { var b = document.getElementById(id); if (b) b.addEventListener('click', fn); }
  bind('btn-toc', function () { openDrawer('toc'); });
  bind('btn-bookmarks', function () { openDrawer('bookmarks'); });
  bind('btn-settings', function () { openDrawer('settings'); });
  bind('btn-mark', addBookmark);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawerKind) { closeDrawer(); return; }
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (!PAGE_ID) return;
    var i = findIndex(PAGE_ID);
    if (e.key === 'ArrowRight' && PAGES[i + 1]) location.href = pageHref(PAGES[i + 1]);
    if (e.key === 'ArrowLeft' && PAGES[i - 1]) location.href = pageHref(PAGES[i - 1]);
  });

  /* ---------- Страница чтения ---------- */
  var blocks = [];
  function currentBlock() {
    var top = 72;
    for (var i = 0; i < blocks.length; i++) {
      var r = blocks[i].getBoundingClientRect();
      if (r.bottom > top) return blocks[i];
    }
    return blocks[blocks.length - 1] || null;
  }

  if (PAGE_ID) {
    var idx = findIndex(PAGE_ID);
    var pos = document.getElementById('pos');
    var text = document.getElementById('text');
    if (pos && idx >= 0) {
      var words = text ? text.textContent.trim().split(/\s+/).length : 0;
      var minutes = Math.max(1, Math.round(words / 170));
      pos.textContent = 'Страница ' + (idx + 1) + ' из ' + PAGES.length + (words ? ' · ≈ ' + minutes + ' мин' : '');
    }

    if (text) {
      var nodes = text.querySelectorAll('p, h2, h3, blockquote, .scene, .note');
      var n = 0;
      Array.prototype.forEach.call(nodes, function (node) {
        if (node.closest('.scene') && !node.classList.contains('scene')) return;
        if (node.closest('.note') && !node.classList.contains('note')) return;
        if (node.closest('blockquote') && node.tagName !== 'BLOCKQUOTE') return;
        n += 1;
        if (!node.id) node.id = 'p' + n;
        blocks.push(node);
      });
    }

    var bar = document.querySelector('.progress span');
    var totop = el('button', { class: 'totop', type: 'button', title: 'Наверх', 'aria-label': 'Наверх', text: '↑', onclick: function () { window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    document.body.appendChild(totop);

    var ticking = false, saveTimer, markedRead = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
        if (bar) bar.style.width = (ratio * 100) + '%';
        totop.classList.toggle('show', window.scrollY > 900);
        if (ratio > 0.92 && !markedRead) {
          markedRead = true;
          var readMap = load(KEYS.read, {});
          readMap[PAGE_ID] = true;
          save(KEYS.read, readMap);
        }
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          var b = currentBlock();
          save(KEYS.last, { page: PAGE_ID, para: b ? b.id : '', ts: Date.now() });
        }, 250);
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    save(KEYS.last, Object.assign({ page: PAGE_ID, para: '', ts: Date.now() }, (function () {
      var last = load(KEYS.last, null);
      return last && last.page === PAGE_ID && !location.hash ? { para: last.para } : {};
    })()));

    /* Предложить вернуться к месту, где остановились */
    (function () {
      var last = load(KEYS.last, null);
      if (!last || last.page !== PAGE_ID || !last.para || location.hash) return;
      var target = document.getElementById(last.para);
      if (!target || blocks.indexOf(target) < 2) return;
      var hint = el('div', { class: 'toast show' }, [
        el('a', { href: '#' + last.para, text: 'Продолжить с места, где остановились →', style: 'color:inherit;text-decoration:underline', onclick: function () { hint.remove(); } })
      ]);
      hint.style.pointerEvents = 'auto';
      document.body.appendChild(hint);
      setTimeout(function () { hint.classList.remove('show'); setTimeout(function () { hint.remove(); }, 300); }, 7000);
    })();
  }

  /* ---------- Главная ---------- */
  var cont = document.getElementById('continue');
  if (cont) {
    var last = load(KEYS.last, null);
    var p = last ? PAGES[findIndex(last.page)] : null;
    if (p) {
      cont.href = pageHref(p, last.para);
      cont.textContent = 'Продолжить: ' + p.title.replace(/^Эпизод (\d+)\..*$/, 'эпизод $1').replace(/^Предисловие.*$/, 'предисловие').replace(/^Послесловие.*$/, 'послесловие');
      cont.classList.add('show');
    }
  }
  var readMap = load(KEYS.read, {});
  Array.prototype.forEach.call(document.querySelectorAll('.toc-item[data-page]'), function (item) {
    if (readMap[item.getAttribute('data-page')]) item.classList.add('read');
  });
})();
