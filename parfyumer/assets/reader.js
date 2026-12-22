(function () {
  "use strict";

  var THEME_KEY = "perfumer_reader_theme";
  var SIZE_KEY = "perfumer_reader_size";
  var BOOKMARKS_KEY = "perfumer_reader_bookmarks";
  var MIN_SIZE = 15;
  var MAX_SIZE = 23;
  var DEFAULT_SIZE = 18;

  function safeGet(key, fallback) {
    try {
      var val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function showToast(msg) {
    var toast = document.getElementById("reader-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "reader-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("is-visible");
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 1900);
  }

  /* Темы оформления */
  function applyTheme(theme) {
    var allowed = ["paper", "sepia", "night"];
    var selected = allowed.indexOf(theme) !== -1 ? theme : "paper";
    document.documentElement.setAttribute("data-theme", selected);
    safeSet(THEME_KEY, selected);
    var buttons = document.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      btn.classList.toggle("is-active", btn.getAttribute("data-set-theme") === selected);
    }
  }

  /* Размер шрифта */
  function getFontSize() {
    var parsed = parseInt(safeGet(SIZE_KEY, String(DEFAULT_SIZE)), 10);
    if (isNaN(parsed)) return DEFAULT_SIZE;
    return Math.max(MIN_SIZE, Math.min(MAX_SIZE, parsed));
  }

  function applyFontSize(size) {
    var clamped = Math.max(MIN_SIZE, Math.min(MAX_SIZE, size));
    document.documentElement.style.setProperty("--reader-size", clamped + "px");
    safeSet(SIZE_KEY, String(clamped));
  }

  /* Закладки */
  function loadBookmarks() {
    try {
      var raw = safeGet(BOOKMARKS_KEY, "[]");
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveBookmarks(list) {
    safeSet(BOOKMARKS_KEY, JSON.stringify(list));
  }

  function currentPageId() {
    return document.body.getAttribute("data-page-id") || "";
  }

  function currentPageTitle() {
    return document.body.getAttribute("data-page-title") || document.title;
  }

  function updateBookmarkButton() {
    var btn = document.getElementById("bookmark-toggle");
    if (!btn) return;
    var pageId = currentPageId();
    var bookmarks = loadBookmarks();
    var exists = bookmarks.some(function (b) { return b.id === pageId; });
    btn.classList.toggle("is-saved", exists);
    btn.innerHTML = exists ? "&#9733; В закладках" : "&#9734; В закладки";
    btn.setAttribute("aria-pressed", exists ? "true" : "false");
  }

  function renderBookmarksPanel() {
    var container = document.getElementById("bookmarks-container");
    if (!container) return;
    var bookmarks = loadBookmarks();
    if (!bookmarks.length) {
      container.innerHTML = "<p class=\"bookmarks-empty\">Пока нет закладок. Откройте любую главу и нажмите «В закладки», чтобы вернуться к ней позже.</p>";
      return;
    }
    var list = document.createElement("div");
    list.className = "bookmarks-list";
    bookmarks.forEach(function (item) {
      var pill = document.createElement("span");
      pill.className = "bookmark-pill";
      var link = document.createElement("a");
      link.href = item.href;
      link.textContent = item.title;
      link.style.textDecoration = "none";
      link.style.color = "inherit";
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "bookmark-remove";
      rm.setAttribute("aria-label", "Удалить закладку: " + item.title);
      rm.textContent = "×";
      rm.addEventListener("click", function () {
        var next = loadBookmarks().filter(function (b) { return b.id !== item.id; });
        saveBookmarks(next);
        renderBookmarksPanel();
        updateBookmarkButton();
        showToast("Закладка удалена");
      });
      pill.appendChild(link);
      pill.appendChild(rm);
      list.appendChild(pill);
    });
    container.innerHTML = "";
    container.appendChild(list);
  }

  /* Прогресс чтения */
  function updateProgress() {
    var fill = document.getElementById("progress-fill");
    if (!fill) return;
    var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    fill.style.width = pct.toFixed(1) + "%";
  }

  /* Фильтры оглавления */
  function initTocFilters() {
    var tabs = document.querySelectorAll("[data-toc-filter]");
    if (!tabs.length) return;
    var blocks = document.querySelectorAll("[data-part]");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var filter = tab.getAttribute("data-toc-filter");
        tabs.forEach(function (t) { t.classList.remove("is-active"); });
        tab.classList.add("is-active");
        blocks.forEach(function (block) {
          var part = block.getAttribute("data-part");
          block.style.display = (filter === "all" || filter === part) ? "" : "none";
        });
      });
    });
  }

  /* Поиск и фильтр в указателе героев */
  function initGlossary() {
    var input = document.getElementById("glossary-search");
    var tabs = document.querySelectorAll("[data-glossary-filter]");
    var cards = document.querySelectorAll(".glossary-card");
    if (!cards.length) return;
    var activeType = "all";

    function applyFilter() {
      var q = input ? input.value.trim().toLowerCase() : "";
      var visible = 0;
      cards.forEach(function (card) {
        var type = card.getAttribute("data-type") || "";
        var text = (card.textContent || "").toLowerCase();
        var matchType = activeType === "all" || type === activeType;
        var matchQuery = !q || text.indexOf(q) !== -1;
        var show = matchType && matchQuery;
        card.style.display = show ? "" : "none";
        if (show) visible++;
      });
      var empty = document.getElementById("glossary-empty");
      if (empty) {
        empty.style.display = visible === 0 ? "block" : "none";
      }
    }

    if (input) {
      input.addEventListener("input", applyFilter);
    }
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeType = tab.getAttribute("data-glossary-filter") || "all";
        tabs.forEach(function (t) { t.classList.remove("is-active"); });
        tab.classList.add("is-active");
        applyFilter();
      });
    });
  }

  /* Мобильное меню */
  function initMobileMenu() {
    var btn = document.getElementById("menu-toggle");
    var nav = document.getElementById("top-nav");
    if (!btn || !nav) return;
    btn.addEventListener("click", function () {
      var isOpen = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
  }

  /* Горячие клавиши */
  function initKeyboard() {
    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea") return;
      if (e.key === "[") {
        applyFontSize(getFontSize() - 1);
        showToast("Шрифт: " + getFontSize() + " пкс");
      } else if (e.key === "]") {
        applyFontSize(getFontSize() + 1);
        showToast("Шрифт: " + getFontSize() + " пкс");
      } else if (e.key === "ArrowLeft") {
        var prev = document.querySelector(".pager-link.prev");
        if (prev && prev.href) window.location.href = prev.href;
      } else if (e.key === "ArrowRight") {
        var next = document.querySelector(".pager-link.next");
        if (next && next.href) window.location.href = next.href;
      }
    });
  }

  /* Инициализация */
  applyTheme(safeGet(THEME_KEY, "paper"));
  applyFontSize(getFontSize());

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(safeGet(THEME_KEY, "paper"));
    applyFontSize(getFontSize());

    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-set-theme"));
      });
    });

    var dec = document.getElementById("font-dec");
    var inc = document.getElementById("font-inc");
    if (dec) {
      dec.addEventListener("click", function () {
        var next = getFontSize() - 1;
        applyFontSize(next);
        showToast("Шрифт: " + getFontSize() + " пкс");
      });
    }
    if (inc) {
      inc.addEventListener("click", function () {
        var next = getFontSize() + 1;
        applyFontSize(next);
        showToast("Шрифт: " + getFontSize() + " пкс");
      });
    }

    var bmBtn = document.getElementById("bookmark-toggle");
    if (bmBtn) {
      bmBtn.addEventListener("click", function () {
        var id = currentPageId();
        var title = currentPageTitle();
        var href = id + ".html";
        var list = loadBookmarks();
        var exists = list.some(function (b) { return b.id === id; });
        if (exists) {
          list = list.filter(function (b) { return b.id !== id; });
          showToast("Удалено из закладок");
        } else {
          list.unshift({ id: id, title: title, href: href });
          showToast("Добавлено в закладки");
        }
        saveBookmarks(list);
        updateBookmarkButton();
      });
      updateBookmarkButton();
    }

    renderBookmarksPanel();
    initTocFilters();
    initGlossary();
    initMobileMenu();
    initKeyboard();
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
  });
})();
