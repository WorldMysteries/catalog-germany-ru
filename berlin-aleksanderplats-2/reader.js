(function () {
  "use strict";

  var STORAGE_KEYS = {
    THEME: "ba_theme",
    FONT_SIZE: "ba_font_size",
    READ_PAGES: "ba_read_pages",
    BOOKMARKS: "ba_bookmarks",
    LAST_PAGE: "ba_last_page"
  };

  var CHAPTERS = [
    { file: "prolog.html", label: "Пролог", title: "Введение автора: три удара судьбы" },
    { file: "kniga-1.html", label: "Книга 1", title: "На сорок первом — в город" },
    { file: "kniga-2.html", label: "Книга 2", title: "Франц Биберкопф вступает в Берлин" },
    { file: "kniga-3.html", label: "Книга 3", title: "Первый удар: предательство Людерса" },
    { file: "kniga-4.html", label: "Книга 4", title: "Нора, скотобойня и беседа с Иовом" },
    { file: "kniga-5.html", label: "Книга 5", title: "Встреча на Алексе, Рейнхольд и второй удар" },
    { file: "kniga-6.html", label: "Книга 6", title: "Однорукий Франц: третье завоевание Берлина" },
    { file: "kniga-7.html", label: "Книга 7", title: "Мице, банда Пумса и третий удар" },
    { file: "kniga-8.html", label: "Книга 8", title: "Полицейпрезидиум на Алексе" },
    { file: "kniga-9.html", label: "Книга 9", title: "Больница в Бухе, Смерть и пробуждение" },
    { file: "epilog.html", label: "Послесловие", title: "Судьба романа, поэтика и наследие" }
  ];

  var COMPANIONS = [
    { file: "personazhi.html", title: "Герои, тени и голоса" },
    { file: "mesta.html", title: "Топография Берлина 1927–1928" },
    { file: "montazh.html", title: "Поэтика монтажа: сводки, песни, миф" },
    { file: "o-knige.html", title: "Об авторе и издании" }
  ];

  var THEMES = ["paper", "sepia", "night"];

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
      // ignore private mode errors
    }
  }

  function safeGetJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // ignore
    }
  }

  function getCurrentFile() {
    if (document.body && document.body.dataset && document.body.dataset.pageFile) {
      return document.body.dataset.pageFile;
    }
    var seg = window.location.pathname.split("/").pop();
    return seg || "index.html";
  }

  function getCurrentTitle() {
    if (document.body && document.body.dataset && document.body.dataset.pageTitle) {
      return document.body.dataset.pageTitle;
    }
    return document.title;
  }

  function applyTheme(theme) {
    if (THEMES.indexOf(theme) === -1) theme = "paper";
    document.documentElement.setAttribute("data-theme", theme);
    safeSet(STORAGE_KEYS.THEME, theme);
    var btns = document.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      var isActive = btn.getAttribute("data-set-theme") === theme;
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
      btn.classList.toggle("is-active", isActive);
    }
  }

  function applyFontSize(size) {
    var num = parseInt(size, 10);
    if (isNaN(num)) num = 18;
    num = Math.max(15, Math.min(23, num));
    document.documentElement.style.setProperty("--reader-size", num + "px");
    safeSet(STORAGE_KEYS.FONT_SIZE, String(num));
    var label = document.getElementById("font-size-indicator");
    if (label) label.textContent = num + "px";
  }

  function getBookmarks() {
    return safeGetJSON(STORAGE_KEYS.BOOKMARKS, []);
  }

  function isBookmarked(file) {
    var list = getBookmarks();
    return list.some(function (item) {
      return item.file === file;
    });
  }

  function toggleBookmark(file, title) {
    var list = getBookmarks();
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].file === file) {
        idx = i;
        break;
      }
    }
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push({
        file: file,
        title: title,
        savedAt: new Date().toLocaleDateString("ru-RU")
      });
    }
    safeSetJSON(STORAGE_KEYS.BOOKMARKS, list);
    updateBookmarkUI();
    renderDrawerContents();
  }

  function removeBookmark(file) {
    var list = getBookmarks().filter(function (item) {
      return item.file !== file;
    });
    safeSetJSON(STORAGE_KEYS.BOOKMARKS, list);
    updateBookmarkUI();
    renderDrawerContents();
  }

  function updateBookmarkUI() {
    var file = getCurrentFile();
    var btn = document.getElementById("bookmark-toggle");
    if (!btn) return;
    var active = isBookmarked(file);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    btn.classList.toggle("is-active", active);
    btn.textContent = active ? "★ В закладках" : "☆ Закладка";
  }

  function markChapterProgress() {
    var file = getCurrentFile();
    var isChapter = CHAPTERS.some(function (ch) {
      return ch.file === file;
    });
    if (!isChapter) return;

    safeSet(STORAGE_KEYS.LAST_PAGE, file);
    var readList = safeGetJSON(STORAGE_KEYS.READ_PAGES, []);
    if (readList.indexOf(file) === -1) {
      readList.push(file);
      safeSetJSON(STORAGE_KEYS.READ_PAGES, readList);
    }
  }

  function updateIndexProgress() {
    var readList = safeGetJSON(STORAGE_KEYS.READ_PAGES, []);
    var cards = document.querySelectorAll("[data-toc-file]");
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var f = card.getAttribute("data-toc-file");
      if (readList.indexOf(f) !== -1) {
        card.classList.add("is-read");
      }
    }

    var countEl = document.getElementById("read-count");
    var meterEl = document.getElementById("read-meter-fill");
    var resumeBtn = document.getElementById("resume-reading-btn");
    var statusBox = document.getElementById("edition-status");

    if (countEl) {
      countEl.textContent = readList.length + " из " + CHAPTERS.length;
    }
    if (meterEl) {
      var pct = Math.round((readList.length / CHAPTERS.length) * 100);
      meterEl.style.width = pct + "%";
    }
    var lastFile = safeGet(STORAGE_KEYS.LAST_PAGE, "");
    if (resumeBtn && lastFile) {
      var found = CHAPTERS.find(function (c) {
        return c.file === lastFile;
      });
      if (found) {
        resumeBtn.setAttribute("href", found.file);
        resumeBtn.textContent = "Продолжить: " + found.label;
        resumeBtn.hidden = false;
      }
    }
    if (statusBox && (readList.length > 0 || getBookmarks().length > 0)) {
      statusBox.hidden = false;
    }
  }

  function setupDrawer() {
    if (document.getElementById("reader-drawer")) return;

    var backdrop = document.createElement("div");
    backdrop.id = "drawer-backdrop";
    backdrop.className = "drawer-backdrop";

    var drawer = document.createElement("aside");
    drawer.id = "reader-drawer";
    drawer.className = "drawer";
    drawer.setAttribute("aria-label", "Оглавление и закладки");
    drawer.innerHTML =
      '<div class="drawer-header">' +
      '  <h2 class="drawer-title">Оглавление и закладки</h2>' +
      '  <button type="button" class="tool-btn" id="drawer-close" aria-label="Закрыть панель">✕</button>' +
      "</div>" +
      '<div class="drawer-body" id="drawer-body"></div>';

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    function openDrawer() {
      renderDrawerContents();
      backdrop.classList.add("is-open");
      drawer.classList.add("is-open");
      var closeBtn = document.getElementById("drawer-close");
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer() {
      backdrop.classList.remove("is-open");
      drawer.classList.remove("is-open");
    }

    window.__baCloseDrawer = closeDrawer;

    var openBtn = document.getElementById("drawer-open");
    if (openBtn) {
      openBtn.addEventListener("click", openDrawer);
    }
    backdrop.addEventListener("click", closeDrawer);
    var closeBtn = document.getElementById("drawer-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", closeDrawer);
    }
  }

  function renderDrawerContents() {
    var body = document.getElementById("drawer-body");
    if (!body) return;

    var currentFile = getCurrentFile();
    var readList = safeGetJSON(STORAGE_KEYS.READ_PAGES, []);
    var bookmarks = getBookmarks();

    var html = '<div class="drawer-section-label">Закладки (' + bookmarks.length + ")</div>";
    if (bookmarks.length === 0) {
      html += '<p class="drawer-empty">Закладок пока нет — нажмите «☆ Закладка» на любой странице.</p>';
    } else {
      html += '<ul class="drawer-list">';
      for (var i = 0; i < bookmarks.length; i++) {
        var bm = bookmarks[i];
        html +=
          '<li class="drawer-bookmark-row">' +
          '  <a class="drawer-bookmark-link" href="' + bm.file + '">' + escapeHTML(bm.title) + "</a>" +
          '  <button type="button" class="drawer-remove-btn" data-remove-bm="' + bm.file + '" title="Удалить закладку">×</button>' +
          "</li>";
      }
      html += "</ul>";
    }

    html += '<div class="drawer-section-label">Чтение (' + readList.length + " / " + CHAPTERS.length + ")</div>";
    html += '<ul class="drawer-list">';
    html +=
      '<li><a class="drawer-item' +
      (currentFile === "index.html" ? " is-current" : "") +
      '" href="index.html"><span>Титул и оглавление</span></a></li>';

    for (var j = 0; j < CHAPTERS.length; j++) {
      var ch = CHAPTERS[j];
      var isCur = currentFile === ch.file;
      var isRead = readList.indexOf(ch.file) !== -1;
      html +=
        '<li><a class="drawer-item' +
        (isCur ? " is-current" : "") +
        '" href="' +
        ch.file +
        '"><span><strong>' +
        escapeHTML(ch.label) +
        ".</strong> " +
        escapeHTML(ch.title) +
        "</span>" +
        (isRead ? '<span aria-label="Прочитано">✓</span>' : "") +
        "</a></li>";
    }
    html += "</ul>";

    html += '<div class="drawer-section-label">Справочник издания</div>';
    html += '<ul class="drawer-list">';
    for (var k = 0; k < COMPANIONS.length; k++) {
      var cp = COMPANIONS[k];
      html +=
        '<li><a class="drawer-item' +
        (currentFile === cp.file ? " is-current" : "") +
        '" href="' +
        cp.file +
        '"><span>' +
        escapeHTML(cp.title) +
        "</span></a></li>";
    }
    html += "</ul>";

    body.innerHTML = html;

    var removeBtns = body.querySelectorAll("[data-remove-bm]");
    for (var r = 0; r < removeBtns.length; r++) {
      removeBtns[r].addEventListener("click", function (ev) {
        var f = ev.currentTarget.getAttribute("data-remove-bm");
        removeBookmark(f);
      });
    }
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setupScrollWidgets() {
    function onScroll() {
      var progressFill = document.getElementById("reading-progress-fill");
      var topFab = document.getElementById("back-to-top");
      var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      var docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (progressFill) {
        var ratio = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        progressFill.style.width = ratio.toFixed(1) + "%";
      }
      if (topFab) {
        topFab.classList.toggle("is-visible", scrollTop > 380);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function setupKeyboardShortcuts() {
    document.addEventListener("keydown", function (ev) {
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || ev.metaKey || ev.ctrlKey || ev.altKey) {
        return;
      }

      if (ev.key === "Escape" && window.__baCloseDrawer) {
        window.__baCloseDrawer();
        return;
      }

      if (ev.key === "ArrowLeft") {
        var prevLink = document.querySelector("a[data-nav='prev']");
        if (prevLink) prevLink.click();
      } else if (ev.key === "ArrowRight") {
        var nextLink = document.querySelector("a[data-nav='next']");
        if (nextLink) nextLink.click();
      } else if (ev.key === "b" || ev.key === "B" || ev.key === "и" || ev.key === "И") {
        var bmBtn = document.getElementById("bookmark-toggle");
        if (bmBtn) bmBtn.click();
      } else if (ev.key === "t" || ev.key === "T" || ev.key === "е" || ev.key === "Е") {
        var cur = document.documentElement.getAttribute("data-theme") || "paper";
        var nextTheme = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
        applyTheme(nextTheme);
      }
    });
  }

  function setupCharacterFilter() {
    var filterBtns = document.querySelectorAll("[data-char-filter]");
    if (!filterBtns.length) return;
    var cards = document.querySelectorAll("[data-char-group]");

    for (var i = 0; i < filterBtns.length; i++) {
      filterBtns[i].addEventListener("click", function (ev) {
        var selected = ev.currentTarget.getAttribute("data-char-filter");
        for (var j = 0; j < filterBtns.length; j++) {
          filterBtns[j].classList.toggle(
            "is-active",
            filterBtns[j].getAttribute("data-char-filter") === selected
          );
        }
        for (var k = 0; k < cards.length; k++) {
          var grp = cards[k].getAttribute("data-char-group") || "";
          var show = selected === "all" || grp.split(" ").indexOf(selected) !== -1;
          cards[k].style.display = show ? "" : "none";
        }
      });
    }

    if (window.location.hash) {
      var target = document.querySelector(window.location.hash);
      if (target) target.classList.add("is-highlighted");
    }
  }

  function setupBerlinMap() {
    var nodes = document.querySelectorAll(".map-node");
    if (!nodes.length) return;

    var nameEl = document.getElementById("map-selected-name");
    var descEl = document.getElementById("map-selected-desc");
    var linkEl = document.getElementById("map-selected-link");

    function selectNode(node) {
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].classList.remove("is-selected");
      }
      node.classList.add("is-selected");

      if (nameEl) nameEl.textContent = node.getAttribute("data-place-name") || "";
      if (descEl) descEl.textContent = node.getAttribute("data-place-desc") || "";
      if (linkEl) {
        var href = node.getAttribute("data-place-link") || "#";
        var linkText = node.getAttribute("data-place-book") || "Перейти";
        linkEl.setAttribute("href", href);
        linkEl.textContent = linkText;
        linkEl.style.display = "inline-flex";
      }

      var cardId = node.getAttribute("data-place-id");
      var cards = document.querySelectorAll(".entry-card");
      for (var c = 0; c < cards.length; c++) {
        cards[c].classList.toggle("is-highlighted", cards[c].id === cardId);
      }
    }

    for (var i = 0; i < nodes.length; i++) {
      nodes[i].addEventListener("click", function (ev) {
        selectNode(ev.currentTarget);
      });
      nodes[i].addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          selectNode(ev.currentTarget);
        }
      });
    }
  }

  var globalsBound = false;

  function bindPageElements() {
    applyTheme(safeGet(STORAGE_KEYS.THEME, "paper"));
    applyFontSize(safeGet(STORAGE_KEYS.FONT_SIZE, "18"));

    var themeBtns = document.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < themeBtns.length; i++) {
      themeBtns[i].addEventListener("click", function (ev) {
        applyTheme(ev.currentTarget.getAttribute("data-set-theme"));
      });
    }

    var decBtn = document.getElementById("font-dec");
    var incBtn = document.getElementById("font-inc");
    if (decBtn) {
      decBtn.addEventListener("click", function () {
        var cur = parseInt(safeGet(STORAGE_KEYS.FONT_SIZE, "18"), 10) || 18;
        applyFontSize(cur - 1);
      });
    }
    if (incBtn) {
      incBtn.addEventListener("click", function () {
        var cur = parseInt(safeGet(STORAGE_KEYS.FONT_SIZE, "18"), 10) || 18;
        applyFontSize(cur + 1);
      });
    }

    var bmBtn = document.getElementById("bookmark-toggle");
    if (bmBtn) {
      bmBtn.addEventListener("click", function () {
        toggleBookmark(getCurrentFile(), getCurrentTitle());
      });
    }

    markChapterProgress();
    updateBookmarkUI();
    updateIndexProgress();
    setupDrawer();
    setupCharacterFilter();
    setupBerlinMap();

    var topFab = document.getElementById("back-to-top");
    if (topFab) {
      topFab.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  function init() {
    bindPageElements();
    if (!globalsBound) {
      globalsBound = true;
      setupScrollWidgets();
      setupKeyboardShortcuts();
    }
  }

  window.BAReader = {
    reinit: function () {
      bindPageElements();
      window.dispatchEvent(new Event("scroll"));
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
