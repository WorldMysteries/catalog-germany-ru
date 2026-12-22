/* Новалис. Генрих фон Офтердинген — читательские функции
   Темы и настройки, прогресс чтения, закладки, продолжение с места остановки,
   поиск по изданию, фильтр словаря. Работает без внешних зависимостей. */
(function () {
  "use strict";

  var EDITION = window.EDITION || { pages: [], persons: [], sections: [] };
  var PAGES = EDITION.pages || [];
  var PERSONS = EDITION.persons || [];
  var root = document.documentElement;

  var PREF_KEY = "nvo.prefs.v1";
  var STATE_KEY = "nvo.state.v1";
  var FS_SIZES = [0.92, 1, 1.08, 1.17, 1.26];

  var pageId = root.dataset.page || "";
  var kind = root.dataset.kind || "";
  var startRatio = 0;
  var saving = false;
  var autoMarked = false;
  var scrollTimer = null;

  /* ---------- хранилище ---------- */
  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* режим без хранилища */ }
  }

  var prefs = read(PREF_KEY, {}) || {};
  if (!prefs.theme) prefs.theme = "day";
  if (typeof prefs.sizeIdx !== "number" || prefs.sizeIdx < 0 || prefs.sizeIdx > FS_SIZES.length - 1) prefs.sizeIdx = 1;
  if (!prefs.leading) prefs.leading = "normal";
  if (!prefs.family) prefs.family = "serif";
  if (!prefs.justify) prefs.justify = "on";

  var state = read(STATE_KEY, {}) || {};
  if (!Array.isArray(state.read)) state.read = [];
  if (!Array.isArray(state.bookmarks)) state.bookmarks = [];
  if (!state.last || typeof state.last !== "object") state.last = null;

  /* ---------- утилиты ---------- */
  function norm(s) {
    return String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[^0-9a-zа-я]+/g, " ").trim();
  }
  /* очень лёгкое «угадывание» словоформ: «матильда» находит «матильды», «писец» — «писцом» */
  function stem(word) {
    if (word.length <= 3) return word;
    var s = word.replace(/ец$/, "ц");
    s = s.replace(/(иями|ями|ами|ией|его|ому|ему|ыми|ими|ою|ею|ая|яя|ое|ее|ые|ие|ой|ый|ий|ом|ем|ам|ям|ах|ях|ов|ев|ей|ую|юю|а|я|о|е|у|ю|ы|и|ь)$/, "");
    return s.length >= 3 ? s : word;
  }
  function words(s) {
    return norm(s).split(" ").filter(function (t) { return t.length > 0; });
  }
  function tokenHit(token, list) {
    var st = stem(token);
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      if (w === token) return true;
      if (st.length >= 4 && w.indexOf(st) === 0) return true;
    }
    return false;
  }
  function hitsAll(tokens, list) {
    for (var i = 0; i < tokens.length; i++) if (!tokenHit(tokens[i], list)) return false;
    return true;
  }
  function fileName() {
    var f = window.location.pathname.split("/").pop();
    return f || "kniga.html";
  }
  function findPage(id) {
    for (var i = 0; i < PAGES.length; i++) if (PAGES[i].id === id) return PAGES[i];
    return null;
  }
  function hasRead(id) { return state.read.indexOf(id) !== -1; }
  function hasMark(id) {
    for (var i = 0; i < state.bookmarks.length; i++) if (state.bookmarks[i].pid === id) return true;
    return false;
  }
  function saveState() { write(STATE_KEY, state); }
  function savePrefs() { write(PREF_KEY, prefs); }

  var toastEl = null, toastTimer = null;
  function toast(message) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove("is-visible"); }, 2800);
  }

  /* ---------- оформление ---------- */
  function applyPrefs() {
    root.dataset.theme = prefs.theme;
    root.dataset.family = prefs.family === "sans" ? "sans" : "serif";
    root.dataset.justify = prefs.justify === "off" ? "off" : "on";
    root.dataset.leading = prefs.leading;
    root.style.setProperty("--reader-scale", String(FS_SIZES[prefs.sizeIdx]));

    Array.prototype.forEach.call(document.querySelectorAll("[data-pref]"), function (btn) {
      var active = false;
      var key = btn.getAttribute("data-pref");
      var value = btn.getAttribute("data-value");
      if (key === "sizeIdx") active = String(prefs.sizeIdx) === value;
      else active = String(prefs[key]) === value;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-size-label]"), function (el) {
      el.textContent = Math.round(FS_SIZES[prefs.sizeIdx] * 100) + "%";
    });
  }
  function setPref(key, value) {
    prefs[key] = value;
    savePrefs();
    applyPrefs();
  }
  function initSettings() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-pref]"), function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-pref");
        var raw = btn.getAttribute("data-value");
        if (key === "sizeIdx") setPref(key, parseInt(raw, 10));
        else setPref(key, raw);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-size-step]"), function (btn) {
      btn.addEventListener("click", function () {
        var next = prefs.sizeIdx + parseInt(btn.getAttribute("data-size-step"), 10);
        next = Math.max(0, Math.min(FS_SIZES.length - 1, next));
        setPref("sizeIdx", next);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-pref-reset]"), function (btn) {
      btn.addEventListener("click", function () {
        prefs = { theme: "day", sizeIdx: 1, leading: "normal", family: "serif", justify: "on" };
        savePrefs();
        applyPrefs();
        toast("Оформление сброшено к исходному");
      });
    });
  }

  /* ---------- прогресс и закладки ---------- */
  function readCount() {
    var n = 0;
    for (var i = 0; i < PAGES.length; i++) if (hasRead(PAGES[i].id)) n++;
    return n;
  }
  function refreshReadUI() {
    var total = PAGES.length;
    var done = readCount();
    var percent = total ? Math.round(done / total * 100) : 0;

    Array.prototype.forEach.call(document.querySelectorAll("[data-read-toggle]"), function (btn) {
      var id = btn.getAttribute("data-read-toggle");
      var on = hasRead(id);
      btn.classList.toggle("is-read", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      var label = btn.querySelector("[data-read-label]");
      if (label) label.textContent = on ? "Прочитано" : "Отметить прочитанной";
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-toc-id]"), function (item) {
      item.classList.toggle("is-read", hasRead(item.getAttribute("data-toc-id")));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-fi-id]"), function (row) {
      row.classList.toggle("is-read", hasRead(row.getAttribute("data-fi-id")));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-read-count]"), function (el) {
      el.textContent = String(done);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-read-total]"), function (el) {
      el.textContent = String(total);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-pct]"), function (el) {
      el.textContent = percent + "%";
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-meter-fill]"), function (el) {
      el.style.width = percent + "%";
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-read-complete]"), function (el) {
      el.hidden = !(total > 0 && done === total);
    });
  }
  function toggleRead(id, opts) {
    var on = hasRead(id);
    if (on) state.read = state.read.filter(function (x) { return x !== id; });
    else state.read.push(id);
    saveState();
    refreshReadUI();
    if (!opts || !opts.silent) {
      toast(on ? "Отметка о прочтении снята" : "Страница отмечена как прочитанная");
    }
  }
  function refreshMarksUI() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-bookmark-toggle]"), function (btn) {
      var id = btn.getAttribute("data-bookmark-toggle");
      var on = hasMark(id);
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      var label = btn.querySelector("[data-bookmark-label]");
      if (label) label.textContent = on ? "В закладках" : "В закладки";
      if (!label) btn.setAttribute("aria-label", on ? "Убрать страницу из закладок" : "Добавить страницу в закладки");
    });
  }
  function currentWhere() {
    if (kind === "reading" && root.dataset.frag) {
      return root.dataset.pageLabel + ", " + (root.dataset.fragCaption || "фрагмент");
    }
    return root.dataset.pageLabel || "";
  }
  function toggleBookmark(id) {
    if (hasMark(id)) {
      state.bookmarks = state.bookmarks.filter(function (b) { return b.pid !== id; });
      saveState();
      refreshMarksUI();
      renderMarks();
      toast("Закладка удалена");
      return;
    }
    var page = findPage(id);
    var entry = {
      pid: id,
      title: (page && page.title) || root.dataset.pageTitle || "Страница",
      label: (page && page.label) || root.dataset.pageLabel || "",
      where: currentWhere(),
      file: fileName(),
      pos: Math.min(1, Math.max(0, Number(startRatio) || 0)),
      at: Date.now()
    };
    state.bookmarks = state.bookmarks.filter(function (b) { return b.pid !== id; });
    state.bookmarks.unshift(entry);
    saveState();
    refreshMarksUI();
    renderMarks();
    toast("Страница добавлена в закладки");
  }
  function whenText(ts) {
    var d = new Date(ts);
    var months = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
    return d.getDate() + " " + months[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : "");
  }
  function renderMarks() {
    var host = document.querySelector("[data-marks-list]");
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);
    if (!state.bookmarks.length) {
      var empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Закладок пока нет. Откройте главу и нажмите «В закладки» — издание запомнит страницу и место, где вы читали.";
      host.appendChild(empty);
      return;
    }
    state.bookmarks.forEach(function (b) {
      var row = document.createElement("div");
      row.className = "mark-row";

      var body = document.createElement("div");
      body.className = "mark-row__body";

      var label = document.createElement("span");
      label.className = "mark-row__label";
      label.textContent = b.label || "Страница";
      body.appendChild(label);

      var link = document.createElement("a");
      link.className = "mark-row__title";
      link.href = b.file + "?pos=" + (Number(b.pos) || 0).toFixed(3);
      link.textContent = b.title;
      body.appendChild(link);

      var meta = document.createElement("span");
      meta.className = "mark-row__meta";
      var parts = [];
      if (b.where && b.where.indexOf(b.title) === -1) parts.push(b.where);
      parts.push("сохранено " + whenText(b.at));
      if (pageId && b.pid === pageId) parts.push("вы здесь");
      meta.textContent = parts.join(" · ");
      body.appendChild(meta);

      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "mark-row__remove";
      remove.setAttribute("aria-label", "Удалить закладку «" + b.title + "»");
      remove.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      remove.addEventListener("click", function () {
        state.bookmarks = state.bookmarks.filter(function (x) { return x.pid !== b.pid; });
        saveState();
        refreshMarksUI();
        renderMarks();
        toast("Закладка удалена");
      });

      row.appendChild(body);
      row.appendChild(remove);
      host.appendChild(row);
    });
  }
  /* куда ведёт «Продолжить чтение»: к сохранённому месту, а если страница дочитана — к следующей */
  function continueTarget() {
    var last = state.last;
    if (!last || !last.file) return null;
    var pos = Math.min(0.97, Math.max(0, Number(last.pos) || 0));
    var target = { href: last.file + "?pos=" + pos.toFixed(3), note: "Остановились: " + (last.label ? last.label + ". " : "") + (last.title || "") };
    var idx = -1;
    for (var i = 0; i < PAGES.length; i++) if (PAGES[i].id === last.pid) idx = i;
    if (idx !== -1 && pos >= 0.9 && hasRead(last.pid)) {
      if (idx < PAGES.length - 1) {
        var nx = PAGES[idx + 1];
        target = { href: nx.href, note: "Страница «" + last.title + "» дочитана. Далее — " + nx.label + ". " + nx.title + "." };
      } else {
        target = { href: last.file + "?pos=" + pos.toFixed(3), note: "Вы у последней страницы издания — «" + last.title + "»." };
      }
    }
    return target;
  }
  function refreshContinue() {
    var t = continueTarget();
    Array.prototype.forEach.call(document.querySelectorAll("[data-continue]"), function (el) {
      if (t) {
        el.hidden = false;
        el.setAttribute("href", t.href);
      } else {
        el.hidden = true;
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-continue-note]"), function (el) {
      if (t) {
        el.hidden = false;
        el.textContent = t.note;
      } else {
        el.hidden = true;
        el.textContent = "";
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-read-empty]"), function (el) {
      el.hidden = readCount() > 0;
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-read-filled]"), function (el) {
      el.hidden = readCount() === 0;
    });
  }

  /* ---------- чтение: позиция, прокрутка, «прочитано» ---------- */
  function scrollRatio() {
    var doc = document.documentElement;
    var max = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0) - window.innerHeight;
    if (max <= 0) return 0;
    var y = window.pageYOffset || doc.scrollTop || 0;
    return Math.min(1, Math.max(0, y / max));
  }
  function rememberPosition(force) {
    if (!pageId || kind !== "reading") return;
    var here = scrollRatio();
    /* у самого конца главы оставляем небольшой запас, чтобы возвращение не перескакивало весь текст */
    startRatio = Math.min(here, 0.97);
    var now = Date.now();
    if (!force && saving && now - saving < 500) return;
    saving = now;
    state.last = {
      pid: pageId,
      title: root.dataset.pageTitle || "",
      label: root.dataset.pageLabel || "",
      file: fileName(),
      pos: startRatio,
      at: now
    };
    saveState();
    refreshContinue();
  }
  function onScroll() {
    if (kind !== "reading") return;
    var doc = document.documentElement;
    var max = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0) - window.innerHeight;
    var ratio = max > 0 ? scrollRatio() : 0;
    var bar = document.querySelector("[data-scroll-bar]");
    if (bar) bar.style.width = (ratio * 100).toFixed(1) + "%";

    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(function () { rememberPosition(false); }, 450);

    if (!autoMarked && max > 90 && ratio >= 0.93) {
      var isFragment = !!root.dataset.frag;
      var canAuto = (!isFragment) || root.dataset.lastFrag === "1";
      if (canAuto && pageId && !hasRead(pageId)) {
        autoMarked = true;
        toggleRead(pageId, { silent: true });
      }
    }
  }
  function restorePosition() {
    if (kind !== "reading") return;
    var query = {};
    try {
      var sp = new URLSearchParams(window.location.search);
      sp.forEach(function (v, k) { query[k] = v; });
    } catch (e) { return; }
    if (query.pos === undefined) return;
    var pos = parseFloat(query.pos);
    if (!isFinite(pos)) return;
    pos = Math.min(1, Math.max(0, pos));
    var apply = function () {
      var doc = document.documentElement;
      var max = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0) - window.innerHeight;
      if (max > 40) window.scrollTo(0, Math.round(max * pos));
    };
    var run = function () { window.setTimeout(apply, 90); };
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
      document.fonts.ready.then(run);
    } else {
      window.addEventListener("load", run);
    }
    window.setTimeout(apply, 500);
    toast("Возвращаемся к тому месту, где вы остановились");
  }
  function hasPosQuery() {
    try { return new URLSearchParams(window.location.search).has("pos"); } catch (e) { return false; }
  }
  function initReadButtons() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-read-toggle]"), function (btn) {
      if (btn.dataset.wired === "1") return;
      btn.dataset.wired = "1";
      btn.addEventListener("click", function () {
        toggleRead(btn.getAttribute("data-read-toggle"));
      });
    });
  }
  function initReading() {
    if (!hasPosQuery()) rememberPosition(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", function () { rememberPosition(true); });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") rememberPosition(true);
    });
    onScroll();
    Array.prototype.forEach.call(document.querySelectorAll("[data-bookmark-toggle]"), function (btn) {
      if (btn.dataset.wired === "1") return;
      btn.dataset.wired = "1";
      btn.addEventListener("click", function () { toggleBookmark(btn.getAttribute("data-bookmark-toggle")); });
    });
  }

  /* ---------- диалоги, панель, поиск ---------- */
  function openDialog(name) {
    var dlg = document.getElementById("dlg-" + name);
    if (!dlg) return;
    if (typeof dlg.showModal === "function") {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute("open", "open");
    }
    if (name === "marks") renderMarks();
    if (name === "search") {
      var input = dlg.querySelector("[data-search-input]");
      window.setTimeout(function () { if (input) { input.focus(); input.select(); } }, 40);
    }
  }
  function closeDialog(dlg) {
    if (!dlg) return;
    if (typeof dlg.close === "function" && dlg.open) dlg.close();
    else dlg.removeAttribute("open");
  }
  function initDialogs() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-open-dialog]"), function (btn) {
      btn.addEventListener("click", function () {
        var drawer = document.getElementById("toc-drawer");
        if (drawer && drawer.open) closeDialog(drawer);
        openDialog(btn.getAttribute("data-open-dialog"));
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-open-drawer]"), function (btn) {
      btn.addEventListener("click", function () { openDialog2("toc-drawer"); });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (btn) {
      btn.addEventListener("click", function () {
        var dlg = btn.closest("dialog");
        closeDialog(dlg || document.getElementById(btn.getAttribute("data-close")));
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("dialog"), function (dlg) {
      dlg.addEventListener("click", function (ev) {
        if (ev.target === dlg) closeDialog(dlg);
      });
    });
    document.addEventListener("keydown", function (ev) {
      var tag = (ev.target && ev.target.tagName) || "";
      var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (ev.target && ev.target.isContentEditable);
      if (ev.key === "/" && !typing && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
        ev.preventDefault();
        openDialog("search");
      } else if (ev.key.toLowerCase() === "k" && (ev.metaKey || ev.ctrlKey)) {
        ev.preventDefault();
        openDialog("search");
      }
    });
  }
  function openDialog2(id) {
    var dlg = document.getElementById(id);
    if (dlg && typeof dlg.showModal === "function" && !dlg.open) dlg.showModal();
  }

  function buildIndex() {
    var items = [];
    PAGES.forEach(function (p) {
      items.push({
        kind: "Страница",
        title: p.title,
        label: p.label,
        text: (p.deck || "") + " " + (p.partTitle || ""),
        href: p.href,
        order: items.length
      });
    });
    PERSONS.forEach(function (p) {
      items.push({
        kind: p.group ? "Герой, место или имя" : "Герой или место",
        title: p.name,
        label: p.role || "",
        text: p.text || "",
        href: p.href,
        order: items.length
      });
    });
    (EDITION.sections || []).forEach(function (s) {
      items.push({ kind: "Раздел", title: s.title, label: s.label || "", text: s.text || "", href: s.href, order: items.length });
    });
    items.forEach(function (it) {
      it.words = words([it.title, it.label, it.text, it.kind].join(" "));
    });
    return items;
  }
  function initSearch() {
    var dlg = document.getElementById("dlg-search");
    if (!dlg) return;
    var input = dlg.querySelector("[data-search-input]");
    var host = dlg.querySelector("[data-search-results]");
    var index = buildIndex();

    function render() {
      var q = norm(input.value);
      while (host.firstChild) host.removeChild(host.firstChild);
      if (!q) {
        var hint = document.createElement("p");
        hint.className = "search__empty";
        hint.textContent = "Введите название главы, имя героя или слово — например, «голубой цветок», «Матильда» или «сказка».";
        host.appendChild(hint);
        return;
      }
      var tokens = words(input.value);
      var scored = [];
      index.forEach(function (it) {
        if (!hitsAll(tokens, it.words)) return;
        var title = norm(it.title), label = norm(it.label), text = norm(it.text);
        var score = 0;
        tokens.forEach(function (t) {
          var st = stem(t);
          if (title === q) score += 60;
          if (title.indexOf(q) === 0) score += 30;
          if (title.indexOf(t) !== -1 || (st.length >= 4 && title.indexOf(st) !== -1)) score += 12;
          if (label.indexOf(t) !== -1 || (st.length >= 4 && label.indexOf(st) !== -1)) score += 5;
          if (text.indexOf(t) !== -1 || (st.length >= 4 && text.indexOf(st) !== -1)) score += 2;
        });
        scored.push({ it: it, score: score });
      });
      scored.sort(function (a, b) { return b.score - a.score || a.it.order - b.it.order; });

      if (!scored.length) {
        var none = document.createElement("p");
        none.className = "search__empty";
        none.textContent = "Ничего не найдено. Попробуйте другое слово или откройте оглавление.";
        host.appendChild(none);
        return;
      }
      scored.slice(0, 14).forEach(function (res) {
        var a = document.createElement("a");
        a.className = "result";
        a.href = res.it.href;
        var k = document.createElement("span");
        k.className = "result__kind";
        k.textContent = res.it.kind + (res.it.label ? " · " + res.it.label : "");
        var t = document.createElement("span");
        t.className = "result__title";
        t.textContent = res.it.title;
        var d = document.createElement("span");
        d.className = "result__text";
        var snippet = res.it.text || "";
        if (snippet.length > 150) snippet = snippet.slice(0, 150).replace(/\s+\S*$/, "") + "…";
        d.textContent = snippet;
        a.appendChild(k);
        a.appendChild(t);
        a.appendChild(d);
        host.appendChild(a);
      });
    }
    input.addEventListener("input", render);
    /* Escape сначала очищает запрос и только потом закрывает окно поиска */
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && input.value) {
        ev.preventDefault();
        ev.stopPropagation();
        input.value = "";
        render();
      }
    });
    dlg.addEventListener("cancel", function (ev) {
      if (input.value) {
        ev.preventDefault();
        input.value = "";
        render();
        window.setTimeout(function () { input.focus(); }, 20);
      }
    });
    Array.prototype.forEach.call(dlg.querySelectorAll("[data-search-hint]"), function (b) {
      b.addEventListener("click", function () {
        input.value = b.getAttribute("data-search-hint");
        render();
        input.focus();
      });
    });
    render();
  }

  function initGlossary() {
    var filter = document.getElementById("glossary-filter");
    if (!filter) return;
    var entries = Array.prototype.slice.call(document.querySelectorAll("[data-glossary-entry]"));
    entries.forEach(function (entry) {
      entry._words = words(entry.getAttribute("data-search") || entry.textContent);
    });
    var groups = Array.prototype.slice.call(document.querySelectorAll("[data-glossary-group]"));
    var count = document.querySelector("[data-glossary-count]");
    var empty = document.getElementById("glossary-empty");
    var total = entries.length;

    function apply() {
      var tokens = words(filter.value);
      var visible = 0;
      entries.forEach(function (entry) {
        var ok = hitsAll(tokens, entry._words);
        entry.classList.toggle("is-hidden", !ok);
        if (ok) visible++;
      });
      groups.forEach(function (group) {
        var any = group.querySelector("[data-glossary-entry]:not(.is-hidden)");
        group.classList.toggle("is-hidden", !any);
      });
      if (count) count.textContent = visible === total ? "Всего: " + total : "Найдено: " + visible + " из " + total;
      if (empty) empty.hidden = visible !== 0;
    }
    filter.addEventListener("input", apply);
    apply();
  }

  /* ---------- запуск ---------- */
  function init() {
    applyPrefs();
    initSettings();
    refreshReadUI();
    refreshMarksUI();
    refreshContinue();
    renderMarks();
    initDialogs();
    initSearch();
    initGlossary();
    initReadButtons();
    if (kind === "reading") {
      restorePosition();
      initReading();
    }
    if (document.body) document.body.classList.add("is-ready");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.NVO = { refreshReadUI: refreshReadUI, refreshMarksUI: refreshMarksUI, toast: toast };
})();
