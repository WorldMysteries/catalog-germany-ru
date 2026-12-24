/* ==========================================================================
   Иоганн Вольфганг Гёте — «Эгмонт»
   Скрипт читателя: темы, шрифт, прогресс, закладки, навигация
   ========================================================================== */
(function () {
  "use strict";

  var KEYS = {
    theme: "egmont_theme",
    fontSize: "egmont_font_size",
    bookmarks: "egmont_bookmarks",
    readPages: "egmont_read_pages",
    lastPage: "egmont_last_page",
    scrollTarget: "egmont_scroll_target"
  };

  var THEMES = ["day", "sepia", "night"];
  var THEME_LABELS = {
    day: "День",
    sepia: "Сепия",
    night: "Ночь"
  };

  var MIN_FONT = 16;
  var MAX_FONT = 24;
  var DEFAULT_FONT = 19;

  var CHAPTERS = [
    { href: "deystvie-1-strelbishche.html", kicker: "Действие I · Сцена 1", title: "Арбалетное стрельбище за Брюсселем" },
    { href: "deystvie-1-dvorets.html", kicker: "Действие I · Сцена 2", title: "Дворец регентши" },
    { href: "deystvie-1-klarkhen.html", kicker: "Действие I · Сцена 3", title: "Мещанский дом: Клерхен и Бракенбург" },
    { href: "deystvie-2-ploshchad.html", kicker: "Действие II · Сцена 1", title: "Площадь в Брюсселе: Фансен и толпа" },
    { href: "deystvie-2-egmont-i-oranskiy.html", kicker: "Действие II · Сцена 2", title: "Дом Эгмонта: Секретарь и принц Оранский" },
    { href: "deystvie-3-dvorets.html", kicker: "Действие III · Сцена 1", title: "Дворец регентши: письма из Мадрида" },
    { href: "deystvie-3-lyubov.html", kicker: "Действие III · Сцена 2", title: "Дом Клерхен: вечер в плаще Золотого руна" },
    { href: "deystvie-4-ulitsa.html", kicker: "Действие IV · Сцена 1", title: "Улица в Брюсселе: молчание города" },
    { href: "deystvie-4-kulleburg.html", kicker: "Действие IV · Сцена 2", title: "Кулембургский дворец: Эгмонт и Альба" },
    { href: "deystvie-5-klerkhen-na-ploshchadi.html", kicker: "Действие V · Сцена 1", title: "Улица и дом Клерхен: напрасный призыв" },
    { href: "deystvie-5-temnitsa.html", kicker: "Действие V · Сцена 2", title: "Темница: приговор и встреча с Фердинандом" },
    { href: "deystvie-5-final.html", kicker: "Действие V · Сцена 3", title: "Сон о Свободе и путь на эшафот" },
    { href: "posleslovie.html", kicker: "Послесловие", title: "Судьба трагедии: от Веймара до Бетховена" }
  ];

  function storageGet(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw === null ? fallback : raw;
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      /* автономный или ограниченный режим */
    }
  }

  function readJSON(key, fallback) {
    try {
      var raw = storageGet(key, null);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, data) {
    try {
      storageSet(key, JSON.stringify(data));
    } catch (e) {
      /* ignore */
    }
  }

  function getCurrentFile() {
    var path = window.location.pathname || "";
    var seg = path.split("/").pop();
    return seg || "index.html";
  }

  function getPageMeta() {
    var body = document.body;
    var file = body.getAttribute("data-page") || getCurrentFile();
    var title = body.getAttribute("data-title") || document.title;
    var kicker = body.getAttribute("data-kicker") || "";
    var isChapter = body.getAttribute("data-chapter") === "true";
    var prevHref = body.getAttribute("data-prev") || "";
    var nextHref = body.getAttribute("data-next") || "";
    return {
      file: file,
      title: title,
      kicker: kicker,
      isChapter: isChapter,
      prevHref: prevHref,
      nextHref: nextHref
    };
  }

  /* ---- Тост-уведомления ---- */
  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById("reader-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "reader-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2200);
  }

  /* ---- Темы ---- */
  function applyTheme(theme, silent) {
    var valid = THEMES.indexOf(theme) !== -1 ? theme : "day";
    document.documentElement.setAttribute("data-theme", valid);
    storageSet(KEYS.theme, valid);

    var buttons = document.querySelectorAll("[data-theme-btn]");
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var active = btn.getAttribute("data-theme-btn") === valid;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    }

    if (!silent) {
      showToast("Тема: " + THEME_LABELS[valid]);
    }
  }

  function cycleTheme() {
    var current = document.documentElement.getAttribute("data-theme") || "day";
    var idx = THEMES.indexOf(current);
    var next = THEMES[(idx + 1) % THEMES.length];
    applyTheme(next, false);
  }

  /* ---- Размер шрифта ---- */
  function getFontSize() {
    var saved = parseInt(storageGet(KEYS.fontSize, String(DEFAULT_FONT)), 10);
    if (isNaN(saved)) return DEFAULT_FONT;
    return Math.max(MIN_FONT, Math.min(MAX_FONT, saved));
  }

  function applyFontSize(size, silent) {
    var clamped = Math.max(MIN_FONT, Math.min(MAX_FONT, size));
    document.documentElement.style.setProperty("--reader-size", clamped + "px");
    storageSet(KEYS.fontSize, String(clamped));
    if (!silent) {
      showToast("Размер шрифта: " + clamped + " пт");
    }
  }

  /* ---- Закладки ---- */
  function getBookmarks() {
    var list = readJSON(KEYS.bookmarks, []);
    return Array.isArray(list) ? list : [];
  }

  function saveBookmarks(list) {
    writeJSON(KEYS.bookmarks, list);
  }

  function getScrollPercent() {
    var doc = document.documentElement;
    var scrollTop = window.pageYOffset || doc.scrollTop || 0;
    var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    return Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100)));
  }

  function isBookmarked(file) {
    var list = getBookmarks();
    for (var i = 0; i < list.length; i++) {
      if (list[i].file === file) return true;
    }
    return false;
  }

  function toggleCurrentBookmark() {
    var meta = getPageMeta();
    var list = getBookmarks();
    var existingIndex = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].file === meta.file) {
        existingIndex = i;
        break;
      }
    }

    if (existingIndex !== -1) {
      list.splice(existingIndex, 1);
      saveBookmarks(list);
      updateBookmarkUI();
      showToast("Закладка удалена");
    } else {
      list.unshift({
        file: meta.file,
        title: meta.title,
        kicker: meta.kicker || "Страница издания",
        scroll: getScrollPercent(),
        savedAt: new Date().toLocaleDateString("ru-RU", { day: "numeric", month: "short" })
      });
      saveBookmarks(list);
      updateBookmarkUI();
      showToast("Добавлено в закладки");
    }
  }

  function removeBookmark(file) {
    var list = getBookmarks().filter(function (item) {
      return item.file !== file;
    });
    saveBookmarks(list);
    updateBookmarkUI();
    renderBookmarksDrawer();
    showToast("Закладка удалена");
  }

  function updateBookmarkUI() {
    var meta = getPageMeta();
    var list = getBookmarks();
    var saved = isBookmarked(meta.file);

    var toggleBtn = document.querySelector("[data-bookmark-toggle]");
    if (toggleBtn) {
      toggleBtn.classList.toggle("is-active", saved);
      toggleBtn.setAttribute("aria-pressed", saved ? "true" : "false");
      toggleBtn.setAttribute("title", saved ? "Удалить закладку (B)" : "Добавить в закладки (B)");
      var labelSpan = toggleBtn.querySelector("[data-bookmark-label]");
      if (labelSpan) {
        labelSpan.textContent = saved ? "В закладках" : "Закладка";
      }
    }

    var badges = document.querySelectorAll("[data-bookmark-count]");
    for (var i = 0; i < badges.length; i++) {
      badges[i].textContent = list.length > 0 ? String(list.length) : "";
    }
  }

  /* ---- Панель закладок ---- */
  function ensureDrawer() {
    if (document.getElementById("bookmarks-drawer")) return;

    var backdrop = document.createElement("div");
    backdrop.id = "bookmarks-backdrop";
    backdrop.className = "drawer-backdrop";
    backdrop.addEventListener("click", closeDrawer);

    var drawer = document.createElement("aside");
    drawer.id = "bookmarks-drawer";
    drawer.className = "drawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-label", "Закладки");

    drawer.innerHTML =
      '<div class="drawer-header">' +
      '  <h2 class="drawer-title">Закладки</h2>' +
      '  <button type="button" class="drawer-close" id="bookmarks-close" aria-label="Закрыть">×</button>' +
      '</div>' +
      '<div class="drawer-body" id="bookmarks-drawer-body"></div>';

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    document.getElementById("bookmarks-close").addEventListener("click", closeDrawer);
  }

  function renderBookmarksDrawer() {
    ensureDrawer();
    var container = document.getElementById("bookmarks-drawer-body");
    var list = getBookmarks();

    if (!list.length) {
      container.innerHTML =
        '<p class="drawer-empty">Закладок пока нет. Нажмите кнопку «Закладка» (или клавишу <strong>B</strong>) на любой странице чтения, чтобы сохранить место и вернуться к нему позже.</p>';
      return;
    }

    var ul = document.createElement("ul");
    ul.className = "bookmark-list";

    list.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "bookmark-item";

      var link = document.createElement("a");
      link.className = "bookmark-link";
      link.href = item.file;
      link.addEventListener("click", function () {
        if (typeof item.scroll === "number" && item.scroll > 5) {
          writeJSON(KEYS.scrollTarget, { file: item.file, scroll: item.scroll });
        }
      });

      var kicker = document.createElement("span");
      kicker.className = "bookmark-item-kicker";
      kicker.textContent = item.kicker;

      var title = document.createElement("span");
      title.className = "bookmark-item-title";
      title.textContent = item.title;

      var meta = document.createElement("span");
      meta.className = "bookmark-item-meta";
      meta.textContent = "Прочитано " + (item.scroll || 0) + "% · " + (item.savedAt || "");

      link.appendChild(kicker);
      link.appendChild(title);
      link.appendChild(meta);

      var del = document.createElement("button");
      del.type = "button";
      del.className = "bookmark-remove";
      del.setAttribute("aria-label", "Удалить закладку");
      del.title = "Удалить";
      del.textContent = "✕";
      del.addEventListener("click", function () {
        removeBookmark(item.file);
      });

      li.appendChild(link);
      li.appendChild(del);
      ul.appendChild(li);
    });

    container.innerHTML = "";
    container.appendChild(ul);
  }

  function openDrawer() {
    renderBookmarksDrawer();
    document.getElementById("bookmarks-backdrop").classList.add("is-open");
    document.getElementById("bookmarks-drawer").classList.add("is-open");
  }

  function closeDrawer() {
    var backdrop = document.getElementById("bookmarks-backdrop");
    var drawer = document.getElementById("bookmarks-drawer");
    if (backdrop) backdrop.classList.remove("is-open");
    if (drawer) drawer.classList.remove("is-open");
  }

  /* ---- Учёт прочитанных глав и продолжение чтения ---- */
  function getReadPages() {
    var arr = readJSON(KEYS.readPages, []);
    return Array.isArray(arr) ? arr : [];
  }

  function markPageRead(file) {
    var read = getReadPages();
    if (read.indexOf(file) === -1) {
      read.push(file);
      writeJSON(KEYS.readPages, read);
    }
  }

  function recordLastVisited(meta) {
    if (!meta.isChapter) return;
    writeJSON(KEYS.lastPage, {
      file: meta.file,
      title: meta.title,
      kicker: meta.kicker
    });
  }

  function initHomeProgress() {
    var tocCards = document.querySelectorAll(".toc-card[data-chapter-href]");
    if (!tocCards.length) return;

    var read = getReadPages();
    var readCount = 0;

    for (var i = 0; i < tocCards.length; i++) {
      var card = tocCards[i];
      var href = card.getAttribute("data-chapter-href");
      if (read.indexOf(href) !== -1) {
        card.classList.add("is-read");
        readCount++;
      }
    }

    var total = CHAPTERS.length;
    var pct = Math.round((readCount / total) * 100);
    var statusText = document.getElementById("reading-status-text");
    var statusFill = document.getElementById("reading-status-fill");

    if (statusText) {
      statusText.textContent =
        readCount === 0
          ? "Прочитано 0 из " + total + " глав · готовность к чтению"
          : "Прочитано " + readCount + " из " + total + " глав (" + pct + "%)";
    }
    if (statusFill) {
      statusFill.style.width = pct + "%";
    }

    var last = readJSON(KEYS.lastPage, null);
    var continueBtn = document.getElementById("continue-reading-btn");
    if (continueBtn && last && last.file) {
      continueBtn.href = last.file;
      continueBtn.textContent = "Продолжить: " + last.title;
    }
  }

  /* ---- Восстановление позиции по закладке ---- */
  function restoreBookmarkScroll(meta) {
    var target = readJSON(KEYS.scrollTarget, null);
    if (!target || target.file !== meta.file) return;
    storageSet(KEYS.scrollTarget, "");
    window.setTimeout(function () {
      var doc = document.documentElement;
      var maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      var y = Math.round((target.scroll / 100) * maxScroll);
      window.scrollTo({ top: y, behavior: "smooth" });
    }, 120);
  }

  /* ---- Лента прогресса, кнопка наверх и отметка прочтения ---- */
  function initScrollTracking(meta) {
    var bar = document.getElementById("reading-progress-bar");
    var backTop = document.getElementById("back-to-top");
    var markedRead = false;

    function onScroll() {
      var pct = getScrollPercent();
      if (bar) {
        bar.style.width = pct + "%";
      }
      if (backTop) {
        var y = window.pageYOffset || document.documentElement.scrollTop || 0;
        backTop.classList.toggle("is-visible", y > 420);
      }
      if (meta.isChapter && !markedRead && pct >= 60) {
        markedRead = true;
        markPageRead(meta.file);
      }
    }

    if (backTop) {
      backTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (meta.isChapter) {
      window.setTimeout(function () {
        if (document.documentElement.scrollHeight <= window.innerHeight + 120) {
          markPageRead(meta.file);
        }
      }, 600);
    }
  }

  /* ---- Фильтр и поиск в словаре персонажей ---- */
  function initGlossaryFilter() {
    var searchInput = document.getElementById("glossary-search");
    var pills = document.querySelectorAll("[data-filter-group]");
    var cards = document.querySelectorAll(".glossary-card[data-group]");
    var sections = document.querySelectorAll(".glossary-section[data-section-group]");
    var emptyNotice = document.getElementById("glossary-empty");

    if (!cards.length) return;

    var activeGroup = "all";

    function applyFilter() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      var visibleTotal = 0;

      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var grp = card.getAttribute("data-group");
        var text = card.textContent.toLowerCase();
        var matchGroup = activeGroup === "all" || grp === activeGroup;
        var matchQuery = !query || text.indexOf(query) !== -1;
        var show = matchGroup && matchQuery;
        card.style.display = show ? "" : "none";
        if (show) visibleTotal++;
      }

      for (var s = 0; s < sections.length; s++) {
        var sec = sections[s];
        var secCards = sec.querySelectorAll(".glossary-card");
        var hasVisible = false;
        for (var j = 0; j < secCards.length; j++) {
          if (secCards[j].style.display !== "none") {
            hasVisible = true;
            break;
          }
        }
        sec.style.display = hasVisible ? "" : "none";
      }

      if (emptyNotice) {
        emptyNotice.style.display = visibleTotal === 0 ? "block" : "none";
      }
    }

    for (var p = 0; p < pills.length; p++) {
      pills[p].addEventListener("click", function () {
        activeGroup = this.getAttribute("data-filter-group");
        for (var k = 0; k < pills.length; k++) {
          pills[k].classList.toggle("is-active", pills[k] === this);
        }
        applyFilter();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", applyFilter);
    }
  }

  /* ---- Горячие клавиши ---- */
  function initKeyboard(meta) {
    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "Escape") {
        closeDrawer();
      } else if (e.key === "ArrowLeft" && meta.prevHref) {
        window.location.href = meta.prevHref;
      } else if (e.key === "ArrowRight" && meta.nextHref) {
        window.location.href = meta.nextHref;
      } else if (e.key === "b" || e.key === "B" || e.key === "и" || e.key === "И") {
        if (document.querySelector("[data-bookmark-toggle]")) {
          toggleCurrentBookmark();
        }
      } else if (e.key === "t" || e.key === "T" || e.key === "е" || e.key === "Е") {
        cycleTheme();
      }
    });
  }

  /* ---- Инициализация ---- */
  document.addEventListener("DOMContentLoaded", function () {
    var meta = getPageMeta();

    applyTheme(storageGet(KEYS.theme, "day"), true);
    applyFontSize(getFontSize(), true);

    /* Привязка кнопок темы */
    var themeBtns = document.querySelectorAll("[data-theme-btn]");
    for (var i = 0; i < themeBtns.length; i++) {
      themeBtns[i].addEventListener("click", function () {
        applyTheme(this.getAttribute("data-theme-btn"), false);
      });
    }

    /* Привязка кнопок шрифта */
    var decBtn = document.querySelector("[data-font-dec]");
    var incBtn = document.querySelector("[data-font-inc]");
    if (decBtn) {
      decBtn.addEventListener("click", function () {
        applyFontSize(getFontSize() - 1, false);
      });
    }
    if (incBtn) {
      incBtn.addEventListener("click", function () {
        applyFontSize(getFontSize() + 1, false);
      });
    }

    /* Привязка закладок */
    var bmToggle = document.querySelector("[data-bookmark-toggle]");
    if (bmToggle) {
      bmToggle.addEventListener("click", toggleCurrentBookmark);
    }

    var bmOpenBtns = document.querySelectorAll("[data-bookmarks-open]");
    for (var b = 0; b < bmOpenBtns.length; b++) {
      bmOpenBtns[b].addEventListener("click", openDrawer);
    }

    updateBookmarkUI();
    recordLastVisited(meta);
    initHomeProgress();
    initScrollTracking(meta);
    restoreBookmarkScroll(meta);
    initGlossaryFilter();
    initKeyboard(meta);
  });
})();
