/* Сонеты к Орфею — логика чтения. Без внешних библиотек. */
(function () {
  "use strict";

  var html = document.documentElement;
  var body = document.body;
  var K = {
    theme: "rilke:theme",
    fs: "rilke:fs",
    view: "rilke:view",
    bm: "rilke:bm",
    visited: "rilke:visited",
    last: "rilke:last"
  };

  function rawGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function rawSet(key, value) {
    try { window.localStorage.setItem(key, String(value)); } catch (e) {}
  }
  function jsonGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var value = JSON.parse(raw);
      return value === null || value === undefined ? fallback : value;
    } catch (e) { return fallback; }
  }
  function jsonSet(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  /* ------------------------------------------------------------------ тема */
  var THEMES = ["paper", "sepia", "night"];
  var THEME_COLORS = { paper: "#f4f0e6", sepia: "#e8dcc4", night: "#0f1512" };
  function currentTheme() {
    var t = html.getAttribute("data-theme");
    return THEMES.indexOf(t) >= 0 ? t : "paper";
  }
  function syncThemeButtons() {
    var t = currentTheme();
    var buttons = document.querySelectorAll("[data-theme-set]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-pressed", String(buttons[i].getAttribute("data-theme-set") === t));
    }
  }
  function syncThemeColor() {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLORS[currentTheme()] || THEME_COLORS.paper);
  }
  function setTheme(t) {
    if (THEMES.indexOf(t) < 0) t = "paper";
    html.setAttribute("data-theme", t);
    rawSet(K.theme, t);
    syncThemeButtons();
    syncThemeColor();
  }

  /* --------------------------------------------------------- размер шрифта */
  function currentFs() {
    var f = parseInt(html.getAttribute("data-fs") || "1", 10);
    return isNaN(f) ? 1 : Math.min(3, Math.max(0, f));
  }
  function syncFontButtons() {
    var f = currentFs();
    var buttons = document.querySelectorAll("[data-fs-step]");
    for (var i = 0; i < buttons.length; i++) {
      var step = parseInt(buttons[i].getAttribute("data-fs-step"), 10) || 0;
      buttons[i].disabled = (f + step < 0) || (f + step > 3);
    }
  }
  function stepFont(step) {
    var next = Math.min(3, Math.max(0, currentFs() + step));
    html.setAttribute("data-fs", String(next));
    rawSet(K.fs, next);
    syncFontButtons();
  }

  /* ----------------------------------------------------------- язык текста */
  function currentView() {
    var v = html.getAttribute("data-view");
    return (v === "de" || v === "both") ? v : "ru";
  }
  function syncViewButtons() {
    var v = currentView();
    var buttons = document.querySelectorAll("[data-view-set]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-pressed", String(buttons[i].getAttribute("data-view-set") === v));
    }
  }
  function setView(v) {
    if (v !== "ru" && v !== "de" && v !== "both") v = "ru";
    html.setAttribute("data-view", v);
    rawSet(K.view, v);
    syncViewButtons();
  }

  /* ------------------------------------------------------- закладки и след */
  function readBookmarks() {
    var a = jsonGet(K.bm, []);
    if (!Array.isArray(a)) return [];
    return a.filter(function (x) { return typeof x === "string" && /^\d-\d\d$/.test(x); });
  }
  function writeBookmarks(a) { jsonSet(K.bm, a); }
  function readVisited() {
    var a = jsonGet(K.visited, []);
    if (!Array.isArray(a)) return [];
    return a.filter(function (x) { return typeof x === "string" && /^\d-\d\d$/.test(x); });
  }
  function markListEntries() {
    var visited = readVisited();
    var bm = readBookmarks();
    var nodes = document.querySelectorAll(".toc-item[data-poem-id], .poem-row__link[data-poem-id]");
    for (var i = 0; i < nodes.length; i++) {
      var id = nodes[i].getAttribute("data-poem-id");
      nodes[i].classList.toggle("is-visited", visited.indexOf(id) >= 0);
      nodes[i].classList.toggle("is-bookmarked", bm.indexOf(id) >= 0);
    }
  }

  var poemId = body ? body.getAttribute("data-poem-id") : null;
  var bookmarkBtn = document.getElementById("bookmark");

  function syncBookmarkButton() {
    if (!bookmarkBtn || !poemId) return;
    var on = readBookmarks().indexOf(poemId) >= 0;
    bookmarkBtn.setAttribute("aria-pressed", String(on));
    bookmarkBtn.title = on ? "Убрать из закладок" : "Добавить в закладки";
    var txt = bookmarkBtn.querySelector(".bm-text");
    if (txt) txt.textContent = on ? "В закладках" : "В закладки";
  }
  function toggleBookmark() {
    if (!bookmarkBtn || !poemId) return;
    var arr = readBookmarks();
    var pos = arr.indexOf(poemId);
    if (pos >= 0) arr.splice(pos, 1);
    else arr.push(poemId);
    writeBookmarks(arr);
    syncBookmarkButton();
  }

  function rememberVisit() {
    if (!poemId) return;
    var visited = readVisited();
    if (visited.indexOf(poemId) < 0) {
      visited.push(poemId);
      jsonSet(K.visited, visited);
    }
    var file = body.getAttribute("data-poem-file") || "";
    if (!/^(sonet-\d-\d\d)\.html$/.test(file)) return;
    jsonSet(K.last, {
      id: poemId,
      file: file,
      title: body.getAttribute("data-poem-title") || "Сонет",
      part: body.getAttribute("data-part-label") || ""
    });
  }

  /* --------------------------------------------------------- прогресс чтения */
  var progressBar = document.getElementById("progress-bar");
  var ticking = false;
  function updateProgress() {
    if (!progressBar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var pct = max > 0 ? (window.pageYOffset || doc.scrollTop || 0) / max * 100 : 0;
    progressBar.style.width = Math.min(100, Math.max(0, pct)).toFixed(2) + "%";
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      updateProgress();
    });
  }

  /* ------------------------------------------------------------- закладки */
  function renderMine() {
    var mine = document.getElementById("mine");
    var list = document.getElementById("bm-list");
    if (!mine || !list) return;
    var bm = readBookmarks();
    var rows = [];
    for (var i = 0; i < bm.length; i++) {
      var card = document.querySelector('.toc-item[data-poem-id="' + bm[i] + '"]');
      if (!card) continue;
      rows.push({ id: bm[i], card: card });
    }
    list.textContent = "";
    if (!rows.length) { mine.hidden = true; return; }
    rows.forEach(function (row) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = row.card.getAttribute("href");
      var partLabel = row.card.getAttribute("data-part") === "1" ? "Часть первая" : "Часть вторая";
      var num = row.card.querySelector(".toc-num");
      var first = row.card.querySelector(".toc-ru");
      a.textContent = partLabel + " · Сонет " + (num ? num.textContent : "") + " — " + (first ? first.textContent : "");
      li.appendChild(a);
      var remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Убрать";
      remove.setAttribute("aria-label", "Убрать из закладок: " + a.textContent);
      remove.addEventListener("click", function () {
        var next = readBookmarks().filter(function (x) { return x !== row.id; });
        writeBookmarks(next);
        renderMine();
        markListEntries();
        syncBookmarkButton();
      });
      li.appendChild(remove);
      list.appendChild(li);
    });
    mine.hidden = false;
  }

  /* ---------------------------------------------------- продолжить чтение */
  function renderResume() {
    var resume = document.getElementById("resume");
    if (!resume) return;
    var last = jsonGet(K.last, null);
    if (!last || typeof last !== "object") return;
    if (typeof last.file !== "string" || !/^(sonet-\d-\d\d)\.html$/.test(last.file)) return;
    var id = String(last.id || "");
    if (!/^\d-\d\d$/.test(id)) return;
    var label = document.createElement("span");
    label.className = "resume-label";
    label.textContent = "Вы остановились на";
    var link = document.createElement("a");
    link.className = "resume-link";
    link.href = last.file;
    link.textContent = String(last.title || "Сонет") + (last.part ? " · " + String(last.part) : "");
    var arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = " →";
    link.appendChild(arrow);
    resume.textContent = "";
    resume.appendChild(label);
    resume.appendChild(link);
    resume.hidden = false;
  }

  /* ------------------------------------------------------------- оглавление */
  function normalizeQuery(s) {
    return String(s || "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  }
  function plural(n, forms) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return n + " " + forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return n + " " + forms[1];
    return n + " " + forms[2];
  }
  function initToc() {
    var input = document.getElementById("toc-search");
    if (!input) return;
    var entries = Array.prototype.slice.call(document.querySelectorAll(".toc-entry"));
    var groups = Array.prototype.slice.call(document.querySelectorAll(".toc-group"));
    var chips = Array.prototype.slice.call(document.querySelectorAll(".chip[data-filter]"));
    var count = document.getElementById("toc-count");
    var empty = document.getElementById("toc-empty");
    var part = "all";

    function apply() {
      var terms = normalizeQuery(input.value).split(" ").filter(Boolean);
      var shown = 0;
      entries.forEach(function (li) {
        var card = li.querySelector(".toc-item");
        var hay = "";
        if (card) {
          var id = card.getAttribute("data-poem-id");
          var index = window.RILKE_SEARCH;
          hay = (index && id && typeof index[id] === "string") ? index[id] : (card.getAttribute("data-search") || "");
        }
        var okPart = part === "all" || (card && card.getAttribute("data-part") === part);
        var okText = terms.every(function (t) { return hay.indexOf(t) >= 0; });
        var show = !!(okPart && okText);
        li.hidden = !show;
        if (show) shown++;
      });
      groups.forEach(function (g) {
        var any = false;
        var items = g.querySelectorAll(".toc-entry");
        for (var i = 0; i < items.length; i++) {
          if (!items[i].hidden) { any = true; break; }
        }
        g.hidden = !any;
      });
      if (count) count.textContent = plural(shown, ["сонет", "сонета", "сонетов"]);
      if (empty) empty.hidden = shown !== 0;
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        part = chip.getAttribute("data-filter") || "all";
        chips.forEach(function (c) {
          c.setAttribute("aria-pressed", String(c === chip));
        });
        apply();
      });
    });
    input.addEventListener("input", apply);
    apply();
  }

  /* ---------------------------------------------------------------- клавиши */
  function initKeys() {
    if (!poemId) return;
    document.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      var prev = body.getAttribute("data-prev") || "";
      var next = body.getAttribute("data-next") || "";
      if (e.key === "ArrowLeft" && /^sonet-\d-\d\d\.html$/.test(prev)) {
        e.preventDefault();
        window.location.href = prev;
      } else if (e.key === "ArrowRight" && /^sonet-\d-\d\d\.html$/.test(next)) {
        e.preventDefault();
        window.location.href = next;
      }
    });
  }

  /* ------------------------------------------------------------------- старт */
  syncThemeButtons();
  syncThemeColor();
  syncFontButtons();
  syncViewButtons();

  var themeButtons = document.querySelectorAll("[data-theme-set]");
  for (var ti = 0; ti < themeButtons.length; ti++) {
    themeButtons[ti].addEventListener("click", function () {
      setTheme(this.getAttribute("data-theme-set"));
    });
  }
  var fontButtons = document.querySelectorAll("[data-fs-step]");
  for (var fi = 0; fi < fontButtons.length; fi++) {
    fontButtons[fi].addEventListener("click", function () {
      stepFont(parseInt(this.getAttribute("data-fs-step"), 10) || 0);
    });
  }
  var viewButtons = document.querySelectorAll("[data-view-set]");
  for (var vi = 0; vi < viewButtons.length; vi++) {
    viewButtons[vi].addEventListener("click", function () {
      setView(this.getAttribute("data-view-set"));
    });
  }

  if (bookmarkBtn) bookmarkBtn.addEventListener("click", toggleBookmark);

  rememberVisit();
  syncBookmarkButton();
  markListEntries();
  renderMine();
  renderResume();
  initToc();
  initKeys();

  updateProgress();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", updateProgress);
})();
