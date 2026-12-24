/* ==========================================================================
   Иоганн Вольфганг Гёте · Римские элегии — логика чтения
   Темы, масштаб шрифта, закладки, прогресс, фильтры, поиск
   ========================================================================== */

(function () {
  "use strict";

  var KEYS = {
    theme: "goethe_re_theme",
    scale: "goethe_re_scale",
    bookmarks: "goethe_re_bookmarks"
  };

  function safeGet(key, fallback) {
    try {
      var val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) { return fallback; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }
  function readBookmarks() {
    try {
      var parsed = JSON.parse(safeGet(KEYS.bookmarks, "[]"));
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }
  function saveBookmarks(list) { safeSet(KEYS.bookmarks, JSON.stringify(list)); }

  var toastTimer = null;
  function showToast(message) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-visible"); }, 2200);
  }

  function applyTheme(theme) {
    var next = ["paper", "sepia", "night"].indexOf(theme) !== -1 ? theme : "paper";
    document.documentElement.setAttribute("data-theme", next);
    safeSet(KEYS.theme, next);
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-theme") === next);
    });
  }

  function applyScale(scale) {
    var num = parseFloat(scale);
    if (isNaN(num)) num = 1;
    num = Math.max(0.85, Math.min(1.35, Math.round(num * 100) / 100));
    document.documentElement.style.setProperty("--read-scale", String(num));
    safeSet(KEYS.scale, String(num));
  }

  function updateProgress() {
    var fill = document.getElementById("progressFill");
    if (!fill) return;
    var doc = document.documentElement;
    var scrollTop = window.scrollY || doc.scrollTop || 0;
    var scrollHeight = Math.max(doc.scrollHeight - doc.clientHeight, 0);
    var pct = scrollHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)) : 0;
    fill.style.width = pct.toFixed(1) + "%";
  }

  function syncBookmarkButton() {
    var btn = document.getElementById("bookmarkToggle");
    if (!btn) return;
    var id = btn.getAttribute("data-page-id");
    var saved = readBookmarks().some(function (b) { return b.id === id; });
    btn.classList.toggle("is-saved", saved);
    btn.setAttribute("aria-pressed", saved ? "true" : "false");
    btn.textContent = saved ? "В закладках" : "В закладки";
  }

  function initBookmarkButton() {
    var btn = document.getElementById("bookmarkToggle");
    if (!btn) return;
    syncBookmarkButton();
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-page-id");
      var title = btn.getAttribute("data-page-title") || document.title;
      var url = btn.getAttribute("data-page-url") || id;
      var list = readBookmarks();
      var idx = list.findIndex(function (b) { return b.id === id; });
      if (idx !== -1) {
        list.splice(idx, 1);
        saveBookmarks(list);
        showToast("Закладка удалена");
      } else {
        list.unshift({ id: id, title: title, url: url });
        saveBookmarks(list);
        showToast("Страница сохранена в закладки");
      }
      syncBookmarkButton();
    });
  }

  function renderBookmarksPanel() {
    var panel = document.getElementById("bookmarksPanel");
    var listEl = document.getElementById("bookmarksList");
    if (!panel || !listEl) return;
    var items = readBookmarks();
    if (!items.length) {
      panel.hidden = true;
      listEl.innerHTML = "";
      return;
    }
    panel.hidden = false;
    listEl.innerHTML = "";
    items.forEach(function (item) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = item.url;
      a.textContent = item.title;
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "ctrl-btn";
      rm.textContent = "Убрать";
      rm.addEventListener("click", function () {
        saveBookmarks(readBookmarks().filter(function (b) { return b.id !== item.id; }));
        renderBookmarksPanel();
        showToast("Закладка удалена");
      });
      li.appendChild(a);
      li.appendChild(rm);
      listEl.appendChild(li);
    });
  }

  function initTocFilters() {
    var buttons = document.querySelectorAll("[data-toc-filter]");
    if (!buttons.length) return;
    var groups = document.querySelectorAll("[data-toc-group]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var filter = btn.getAttribute("data-toc-filter");
        buttons.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        groups.forEach(function (group) {
          group.hidden = !(filter === "all" || group.getAttribute("data-toc-group") === filter);
        });
      });
    });
  }

  function initGlossary() {
    var input = document.getElementById("glossarySearch");
    var tabs = document.querySelectorAll("[data-motif-filter]");
    var cards = document.querySelectorAll("[data-motif-cat]");
    var empty = document.getElementById("glossaryEmpty");
    if (!cards.length) return;

    var activeCat = "all";
    function applyFilter() {
      var q = input ? input.value.trim().toLowerCase() : "";
      var visible = 0;
      cards.forEach(function (card) {
        var show = (activeCat === "all" || card.getAttribute("data-motif-cat") === activeCat) &&
                   (!q || card.textContent.toLowerCase().indexOf(q) !== -1);
        card.hidden = !show;
        if (show) visible += 1;
      });
      if (empty) empty.hidden = visible > 0;
    }

    if (input) input.addEventListener("input", applyFilter);
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeCat = tab.getAttribute("data-motif-filter");
        tabs.forEach(function (t) { t.classList.toggle("is-active", t === tab); });
        applyFilter();
      });
    });
  }

  function initCopyQuotes() {
    document.querySelectorAll("[data-copy-quote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var card = btn.closest(".quote-card");
        if (!card) return;
        var bq = card.querySelector("blockquote");
        var orig = card.querySelector(".quote-orig");
        var text = bq ? bq.textContent.trim() : "";
        if (orig) text += "\n" + orig.textContent.trim();
        text += "\n— Иоганн Вольфганг Гёте, «Римские элегии»";

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { showToast("Цитата скопирована"); })
            .catch(function () { fallbackCopy(text); });
        } else { fallbackCopy(text); }
      });
    });
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast("Цитата скопирована"); }
    catch (e) { showToast("Не удалось скопировать"); }
    document.body.removeChild(ta);
  }

  function initKeyboardNav() {
    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowLeft") {
        var prev = document.querySelector(".nav-card.prev");
        if (prev && prev.href) window.location.href = prev.href;
      } else if (e.key === "ArrowRight") {
        var next = document.querySelector(".nav-card.next");
        if (next && next.href) window.location.href = next.href;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(safeGet(KEYS.theme, "paper"));
    applyScale(safeGet(KEYS.scale, "1"));

    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () { applyTheme(btn.getAttribute("data-set-theme")); });
    });

    var dec = document.getElementById("fontDec");
    var inc = document.getElementById("fontInc");
    if (dec) dec.addEventListener("click", function () { applyScale(parseFloat(safeGet(KEYS.scale, "1")) - 0.08); });
    if (inc) inc.addEventListener("click", function () { applyScale(parseFloat(safeGet(KEYS.scale, "1")) + 0.08); });

    initBookmarkButton();
    renderBookmarksPanel();
    initTocFilters();
    initGlossary();
    initCopyQuotes();
    initKeyboardNav();
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
  });
})();
