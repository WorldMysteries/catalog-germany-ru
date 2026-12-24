/* ==========================================================================
   Братья Гримм — Немецкие предания
   Скрипт чтения: темы, шрифт, закладки, прогресс, оглавление, поиск
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_PREFIX = "grimm_sagen_v1_";
  var KEYS = {
    theme: STORAGE_PREFIX + "theme",
    size: STORAGE_PREFIX + "size",
    font: STORAGE_PREFIX + "font",
    spacing: STORAGE_PREFIX + "spacing",
    read: STORAGE_PREFIX + "read",
    bookmarks: STORAGE_PREFIX + "bookmarks",
    last: STORAGE_PREFIX + "last"
  };

  var CHAPTERS = [
    {
      file: "predislovie.html",
      num: "Вступление",
      title: "Предисловие: сказка и предание",
      region: "Кассель, 1816",
      group: "Вводная глава"
    },
    {
      file: "domovye-keln.html",
      num: "Предание I",
      title: "Кёльнские домовые",
      region: "Кёльн, Рейнланд",
      group: "Том I · Местные предания"
    },
    {
      file: "loreley.html",
      num: "Предание II",
      title: "Дева на скале Лорелей",
      region: "Долина Среднего Рейна",
      group: "Том I · Местные предания"
    },
    {
      file: "belye-devy.html",
      num: "Предание III",
      title: "Белая дама и сокровища горы",
      region: "Тюрингия и Швабия",
      group: "Том I · Местные предания"
    },
    {
      file: "koldunya-brocken.html",
      num: "Предание IV",
      title: "Вальпургиева ночь на Брокене",
      region: "Горы Гарц",
      group: "Том I · Местные предания"
    },
    {
      file: "hleb-v-kamen.html",
      num: "Предание V",
      title: "Хлеб, обратившийся в камень",
      region: "Вестфалия",
      group: "Том I · Местные предания"
    },
    {
      file: "diky-ohotnik.html",
      num: "Предание VI",
      title: "Дикая охота и Хакельберг",
      region: "Нижняя Саксония и Гарц",
      group: "Том I · Местные предания"
    },
    {
      file: "krysolov.html",
      num: "Предание VII",
      title: "Гамельнский крысолов",
      region: "Гамельн, Везер",
      group: "Проклятия, обеты и возмездие"
    },
    {
      file: "myshinaya-bashnya.html",
      num: "Предание VIII",
      title: "Мышиная башня на Рейне",
      region: "Бинген, Рейн",
      group: "Проклятия, обеты и возмездие"
    },
    {
      file: "tannhauser.html",
      num: "Предание IX",
      title: "Тангейзер и гора Венеры",
      region: "Хёрзельберг, Тюрингия",
      group: "Проклятия, обеты и возмездие"
    },
    {
      file: "siegfried-drakon.html",
      num: "Предание X",
      title: "Зигфрид и дракон на Драхенфельсе",
      region: "Семигорье, Рейн",
      group: "Том II · Исторические предания"
    },
    {
      file: "lohengrin.html",
      num: "Предание XI",
      title: "Лоэнгрин, рыцарь с лебедем",
      region: "Брабант и Нижний Рейн",
      group: "Том II · Исторические предания"
    },
    {
      file: "barbarossa.html",
      num: "Предание XII",
      title: "Фридрих Барбаросса в горе Кифхойзер",
      region: "Кифхойзер, Тюрингия",
      group: "Том II · Исторические предания"
    },
    {
      file: "posleslovie.html",
      num: "Послесловие",
      title: "Судьба «Немецких преданий»",
      region: "От 1816 года до наших дней",
      group: "Послесловие"
    }
  ];

  function safeGet(key, fallback) {
    try {
      var val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {
      /* Автономный режим без localStorage */
    }
  }

  function safeGetJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetJSON(key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj));
    } catch (e) {
      /* Игнорируем ограничения хранилища */
    }
  }

  function getCurrentFile() {
    var path = window.location.pathname || "";
    var name = path.split("/").pop();
    if (!name || name === "") return "index.html";
    return name;
  }

  function findChapter(file) {
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (CHAPTERS[i].file === file) return CHAPTERS[i];
    }
    return null;
  }

  var state = {
    theme: safeGet(KEYS.theme, "paper"),
    size: parseInt(safeGet(KEYS.size, "19"), 10) || 19,
    font: safeGet(KEYS.font, "serif"),
    spacing: safeGet(KEYS.spacing, "normal"),
    read: safeGetJSON(KEYS.read, []),
    bookmarks: safeGetJSON(KEYS.bookmarks, []),
    last: safeGetJSON(KEYS.last, null)
  };

  function clampSize(n) {
    return Math.max(15, Math.min(24, n));
  }

  function applyAppearance() {
    var html = document.documentElement;
    if (state.theme === "paper") {
      html.removeAttribute("data-theme");
    } else {
      html.setAttribute("data-theme", state.theme);
    }
    html.style.setProperty("--reading-size", clampSize(state.size) + "px");
    if (state.font === "sans") {
      html.setAttribute("data-font", "sans");
    } else {
      html.removeAttribute("data-font");
    }
    if (state.spacing === "wide") {
      html.setAttribute("data-spacing", "wide");
    } else {
      html.removeAttribute("data-spacing");
    }
  }

  // Применяем настройки сразу при загрузке скрипта
  applyAppearance();

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById("reader-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-visible");
    }, 2200);
  }

  function isRead(file) {
    return state.read.indexOf(file) !== -1;
  }

  function toggleRead(file, forceVal) {
    var idx = state.read.indexOf(file);
    var shouldBeRead = typeof forceVal === "boolean" ? forceVal : idx === -1;
    if (shouldBeRead && idx === -1) {
      state.read.push(file);
      safeSetJSON(KEYS.read, state.read);
      return true;
    } else if (!shouldBeRead && idx !== -1) {
      state.read.splice(idx, 1);
      safeSetJSON(KEYS.read, state.read);
      return false;
    }
    return shouldBeRead;
  }

  function isBookmarked(file) {
    for (var i = 0; i < state.bookmarks.length; i++) {
      if (state.bookmarks[i].file === file) return true;
    }
    return false;
  }

  function toggleBookmark(file, title, sub) {
    var idx = -1;
    for (var i = 0; i < state.bookmarks.length; i++) {
      if (state.bookmarks[i].file === file) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      state.bookmarks.unshift({
        file: file,
        title: title,
        sub: sub || "",
        savedAt: Date.now()
      });
      safeSetJSON(KEYS.bookmarks, state.bookmarks);
      return true;
    } else {
      state.bookmarks.splice(idx, 1);
      safeSetJSON(KEYS.bookmarks, state.bookmarks);
      return false;
    }
  }

  function removeBookmark(file) {
    state.bookmarks = state.bookmarks.filter(function (b) {
      return b.file !== file;
    });
    safeSetJSON(KEYS.bookmarks, state.bookmarks);
  }

  function buildChrome(currentFile, currentChapter) {
    // 1. Лента прогресса
    var ribbon = document.createElement("div");
    ribbon.className = "progress-ribbon";
    ribbon.setAttribute("aria-hidden", "true");
    ribbon.innerHTML = '<div class="progress-ribbon__fill" id="progress-fill"></div>';
    document.body.prepend(ribbon);

    // 2. Инструменты в шапке
    var toolsMount = document.getElementById("reader-tools");
    if (toolsMount) {
      var bmActive = isBookmarked(currentFile);
      var showQuickBm = Boolean(currentChapter);
      toolsMount.innerHTML =
        (showQuickBm
          ? '<button type="button" class="tool-btn' +
            (bmActive ? " is-active" : "") +
            '" id="btn-toggle-bm" title="Добавить в закладки (клавиша B)" aria-pressed="' +
            (bmActive ? "true" : "false") +
            '">' +
            '<svg viewBox="0 0 24 24" fill="' +
            (bmActive ? "currentColor" : "none") +
            '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>' +
            "</button>"
          : "") +
        '<button type="button" class="tool-btn" id="btn-settings" title="Настройки чтения (тема и шрифт)" aria-expanded="false" aria-controls="settings-popover">' +
        '<span>Aa</span>' +
        "</button>" +
        '<button type="button" class="tool-btn" id="btn-drawer" title="Оглавление и закладки" aria-expanded="false" aria-controls="reader-drawer">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="15" y2="18"/></svg>' +
        '<span class="tool-btn__label">Главы</span>' +
        '<span class="tool-badge" id="bm-badge" data-count="' +
        state.bookmarks.length +
        '">' +
        (state.bookmarks.length > 0 ? state.bookmarks.length : "") +
        "</span>" +
        "</button>";
    }

    // 3. Панель настроек чтения (Aa)
    var popover = document.createElement("div");
    popover.className = "settings-popover";
    popover.id = "settings-popover";
    popover.setAttribute("role", "dialog");
    popover.setAttribute("aria-label", "Настройки чтения");
    popover.innerHTML =
      '<div class="settings-group">' +
      '  <div class="settings-label"><span>Тема оформления</span></div>' +
      '  <div class="settings-row">' +
      '    <button type="button" class="seg-btn" data-set-theme="paper"><span class="swatch swatch--paper"></span>Бумага</button>' +
      '    <button type="button" class="seg-btn" data-set-theme="sepia"><span class="swatch swatch--sepia"></span>Сепия</button>' +
      '    <button type="button" class="seg-btn" data-set-theme="night"><span class="swatch swatch--night"></span>Ночь</button>' +
      "  </div>" +
      "</div>" +
      '<div class="settings-group">' +
      '  <div class="settings-label"><span>Размер шрифта</span><span id="size-value"></span></div>' +
      '  <div class="size-controls">' +
      '    <button type="button" class="seg-btn" id="btn-size-down" aria-label="Уменьшить шрифт">A−</button>' +
      '    <button type="button" class="seg-btn" id="btn-size-reset" aria-label="Сбросить размер">Сброс</button>' +
      '    <button type="button" class="seg-btn" id="btn-size-up" aria-label="Увеличить шрифт">A+</button>' +
      "  </div>" +
      "</div>" +
      '<div class="settings-group">' +
      '  <div class="settings-label"><span>Шрифт текста</span></div>' +
      '  <div class="settings-row settings-row--two">' +
      '    <button type="button" class="seg-btn" data-set-font="serif">Антиква</button>' +
      '    <button type="button" class="seg-btn" data-set-font="sans">Гротеск</button>' +
      "  </div>" +
      "</div>" +
      '<div class="settings-group">' +
      '  <div class="settings-label"><span>Межстрочный интервал</span></div>' +
      '  <div class="settings-row settings-row--two">' +
      '    <button type="button" class="seg-btn" data-set-spacing="normal">Книжный</button>' +
      '    <button type="button" class="seg-btn" data-set-spacing="wide">Свободный</button>' +
      "  </div>" +
      "</div>";
    document.body.appendChild(popover);

    // 4. Выдвижная панель Оглавления и Закладок
    var backdrop = document.createElement("div");
    backdrop.className = "drawer-backdrop";
    backdrop.id = "drawer-backdrop";
    document.body.appendChild(backdrop);

    var drawer = document.createElement("aside");
    drawer.className = "drawer";
    drawer.id = "reader-drawer";
    drawer.setAttribute("aria-label", "Оглавление и закладки");
    drawer.innerHTML =
      '<div class="drawer__header">' +
      '  <h2 class="drawer__title">Немецкие предания</h2>' +
      '  <button type="button" class="tool-btn" id="btn-drawer-close" aria-label="Закрыть панель">✕</button>' +
      "</div>" +
      '<div class="drawer__tabs">' +
      '  <button type="button" class="seg-btn is-active" data-drawer-tab="toc">Оглавление</button>' +
      '  <button type="button" class="seg-btn" data-drawer-tab="bookmarks">Закладки (<span id="drawer-bm-count">0</span>)</button>' +
      "</div>" +
      '<div class="drawer__body" id="drawer-body"></div>';
    document.body.appendChild(drawer);

    // 5. Кнопка «Наверх» и тост
    var topBtn = document.createElement("button");
    topBtn.type = "button";
    topBtn.className = "back-to-top";
    topBtn.id = "btn-top";
    topBtn.setAttribute("aria-label", "Наверх");
    topBtn.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
    document.body.appendChild(topBtn);

    var toast = document.createElement("div");
    toast.className = "toast";
    toast.id = "reader-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }

  function syncSettingsUI() {
    var sizeVal = document.getElementById("size-value");
    if (sizeVal) sizeVal.textContent = state.size + " px";

    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-theme") === state.theme);
    });
    document.querySelectorAll("[data-set-font]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-font") === state.font);
    });
    document.querySelectorAll("[data-set-spacing]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-spacing") === state.spacing);
    });
  }

  var activeDrawerTab = "toc";

  function renderDrawer(currentFile) {
    var body = document.getElementById("drawer-body");
    var bmCount = document.getElementById("drawer-bm-count");
    var badge = document.getElementById("bm-badge");
    if (bmCount) bmCount.textContent = String(state.bookmarks.length);
    if (badge) {
      badge.setAttribute("data-count", String(state.bookmarks.length));
      badge.textContent = state.bookmarks.length > 0 ? String(state.bookmarks.length) : "";
    }
    if (!body) return;

    if (activeDrawerTab === "toc") {
      var readCount = state.read.length;
      var total = CHAPTERS.length;
      var pct = Math.round((readCount / total) * 100);
      var html =
        '<div class="drawer-progress">' +
        "<div>Прочитано глав: <strong>" +
        readCount +
        " из " +
        total +
        "</strong> (" +
        pct +
        "%)</div>" +
        '<div class="drawer-progress__bar"><div class="drawer-progress__fill" style="width:' +
        pct +
        '%"></div></div>' +
        "</div>";

      var lastGroup = "";
      for (var i = 0; i < CHAPTERS.length; i++) {
        var ch = CHAPTERS[i];
        if (ch.group !== lastGroup) {
          if (lastGroup !== "") html += "</ul>";
          html += '<div class="drawer-section-label">' + ch.group + '</div><ul class="drawer-list">';
          lastGroup = ch.group;
        }
        var cls = [];
        if (ch.file === currentFile) cls.push("is-current");
        if (isRead(ch.file)) cls.push("is-read");
        html +=
          '<li><a href="' +
          ch.file +
          '" class="' +
          cls.join(" ") +
          '">' +
          '<span>' +
          ch.title +
          '<span class="drawer-item__meta">' +
          ch.num +
          " · " +
          ch.region +
          "</span></span>" +
          '<span class="drawer-check" aria-hidden="true">✓</span>' +
          "</a></li>";
      }
      html += "</ul>";
      html +=
        '<div class="drawer-section-label">Справочный аппарат</div>' +
        '<ul class="drawer-list">' +
        '<li><a href="index.html"' +
        (currentFile === "index.html" ? ' class="is-current"' : "") +
        "><span>Титул и полное оглавление</span></a></li>" +
        '<li><a href="slovar.html"' +
        (currentFile === "slovar.html" ? ' class="is-current"' : "") +
        "><span>Словарь существ, героев и мест</span></a></li>" +
        '<li><a href="o-knige.html"' +
        (currentFile === "o-knige.html" ? ' class="is-current"' : "") +
        "><span>О собрании братьев Гримм</span></a></li>" +
        "</ul>";
      body.innerHTML = html;
    } else {
      if (state.bookmarks.length === 0) {
        body.innerHTML =
          '<div class="empty-state">У вас пока нет закладок.<br><br>Нажмите на значок закладки в верхней панели или кнопку «В закладки» внизу любого предания, чтобы быстро возвращаться к любимым страницам.</div>';
      } else {
        var bHtml = "";
        for (var j = 0; j < state.bookmarks.length; j++) {
          var b = state.bookmarks[j];
          bHtml +=
            '<div class="bookmark-card">' +
            '<a href="' +
            b.file +
            '">' +
            b.title +
            (b.sub ? '<span class="bookmark-card__sub">' + b.sub + "</span>" : "") +
            "</a>" +
            '<button type="button" class="bookmark-remove" data-remove-bm="' +
            b.file +
            '" title="Удалить закладку" aria-label="Удалить закладку">✕</button>' +
            "</div>";
        }
        body.innerHTML = bHtml;
        body.querySelectorAll("[data-remove-bm]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            removeBookmark(btn.getAttribute("data-remove-bm"));
            renderDrawer(currentFile);
            syncChapterButtons(currentFile);
            syncIndexCards();
            showToast("Закладка удалена");
          });
        });
      }
    }
  }

  function syncChapterButtons(currentFile) {
    var topBm = document.getElementById("btn-toggle-bm");
    var bmOn = isBookmarked(currentFile);
    if (topBm) {
      topBm.classList.toggle("is-active", bmOn);
      topBm.setAttribute("aria-pressed", bmOn ? "true" : "false");
      var svg = topBm.querySelector("svg");
      if (svg) svg.setAttribute("fill", bmOn ? "currentColor" : "none");
    }

    var pageBm = document.getElementById("btn-page-bm");
    if (pageBm) {
      pageBm.classList.toggle("is-bookmarked", bmOn);
      pageBm.querySelector("span").textContent = bmOn ? "В закладках" : "В закладки";
    }

    var pageRead = document.getElementById("btn-page-read");
    var readOn = isRead(currentFile);
    if (pageRead) {
      pageRead.classList.toggle("is-done", readOn);
      pageRead.querySelector("span").textContent = readOn ? "Прочитано" : "Отметить прочитанным";
    }
  }

  function syncIndexCards() {
    var cards = document.querySelectorAll(".toc-card a");
    if (!cards.length) return;
    cards.forEach(function (link) {
      var href = link.getAttribute("href");
      link.classList.toggle("is-read", isRead(href));
      link.classList.toggle("is-bookmarked", isBookmarked(href));
    });

    var progText = document.getElementById("index-progress-text");
    var progFill = document.getElementById("index-progress-fill");
    var readCount = state.read.length;
    var total = CHAPTERS.length;
    var pct = Math.round((readCount / total) * 100);
    if (progText) {
      progText.innerHTML =
        "Прочитано: <strong>" + readCount + " из " + total + "</strong>";
    }
    if (progFill) {
      progFill.style.width = pct + "%";
    }

    // Баннер «Продолжить чтение»
    var cont = document.getElementById("continue-banner");
    if (cont && state.last && state.last.file) {
      var ch = findChapter(state.last.file);
      if (ch) {
        var titleEl = document.getElementById("continue-title");
        var linkEl = document.getElementById("continue-link");
        if (titleEl) titleEl.textContent = ch.num + ". " + ch.title;
        if (linkEl) linkEl.setAttribute("href", ch.file);
        cont.classList.add("is-visible");
      }
    }
  }

  function initIndexFilters() {
    var filterBtns = document.querySelectorAll("[data-toc-filter]");
    var searchInput = document.getElementById("toc-search");
    if (!filterBtns.length && !searchInput) return;

    var activeFilter = "all";

    function applyFilter() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      var visibleCount = 0;

      document.querySelectorAll(".toc-group").forEach(function (group) {
        var groupVisible = 0;
        group.querySelectorAll(".toc-card").forEach(function (card) {
          var cat = card.getAttribute("data-cat") || "";
          var href = card.querySelector("a").getAttribute("href");
          var text = card.textContent.toLowerCase();

          var matchCat =
            activeFilter === "all" ||
            (activeFilter === "unread" ? !isRead(href) : cat === activeFilter);
          var matchQuery = !query || text.indexOf(query) !== -1;

          var show = matchCat && matchQuery;
          card.style.display = show ? "" : "none";
          if (show) {
            groupVisible++;
            visibleCount++;
          }
        });
        group.style.display = groupVisible > 0 ? "" : "none";
      });

      var emptyEl = document.getElementById("toc-empty");
      if (emptyEl) {
        emptyEl.classList.toggle("is-visible", visibleCount === 0);
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeFilter = btn.getAttribute("data-toc-filter");
        filterBtns.forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", applyFilter);
    }
  }

  function initGlossaryFilters() {
    var filterBtns = document.querySelectorAll("[data-gloss-filter]");
    var searchInput = document.getElementById("gloss-search");
    if (!filterBtns.length && !searchInput) return;

    var activeFilter = "all";

    function applyGloss() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      var totalVisible = 0;

      document.querySelectorAll(".glossary-group").forEach(function (group) {
        var gCat = group.getAttribute("data-group-cat") || "";
        var catAllowed = activeFilter === "all" || gCat === activeFilter;
        var visibleInGroup = 0;

        group.querySelectorAll(".glossary-card").forEach(function (card) {
          var text = card.textContent.toLowerCase();
          var show = catAllowed && (!query || text.indexOf(query) !== -1);
          card.style.display = show ? "" : "none";
          if (show) {
            visibleInGroup++;
            totalVisible++;
          }
        });

        group.style.display = visibleInGroup > 0 ? "" : "none";
      });

      var emptyEl = document.getElementById("gloss-empty");
      if (emptyEl) {
        emptyEl.classList.toggle("is-visible", totalVisible === 0);
      }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeFilter = btn.getAttribute("data-gloss-filter");
        filterBtns.forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        applyGloss();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", applyGloss);
    }
  }

  function init() {
    var currentFile = getCurrentFile();
    var currentChapter = findChapter(currentFile);

    buildChrome(currentFile, currentChapter);
    syncSettingsUI();
    renderDrawer(currentFile);
    syncChapterButtons(currentFile);
    syncIndexCards();
    initIndexFilters();
    initGlossaryFilters();

    // Сохраняем последнюю читаемую главу
    if (currentChapter) {
      state.last = { file: currentChapter.file, title: currentChapter.title, time: Date.now() };
      safeSetJSON(KEYS.last, state.last);
    }

    // Элементы управления
    var popover = document.getElementById("settings-popover");
    var btnSettings = document.getElementById("btn-settings");
    var drawer = document.getElementById("reader-drawer");
    var backdrop = document.getElementById("drawer-backdrop");
    var btnDrawer = document.getElementById("btn-drawer");
    var btnDrawerClose = document.getElementById("btn-drawer-close");

    function closePopover() {
      if (popover) popover.classList.remove("is-open");
      if (btnSettings) btnSettings.setAttribute("aria-expanded", "false");
    }

    function openDrawer(tab) {
      closePopover();
      if (tab) {
        activeDrawerTab = tab;
        document.querySelectorAll("[data-drawer-tab]").forEach(function (t) {
          t.classList.toggle("is-active", t.getAttribute("data-drawer-tab") === activeDrawerTab);
        });
      }
      renderDrawer(currentFile);
      if (drawer) drawer.classList.add("is-open");
      if (backdrop) backdrop.classList.add("is-open");
      if (btnDrawer) btnDrawer.setAttribute("aria-expanded", "true");
    }

    function closeDrawer() {
      if (drawer) drawer.classList.remove("is-open");
      if (backdrop) backdrop.classList.remove("is-open");
      if (btnDrawer) btnDrawer.setAttribute("aria-expanded", "false");
    }

    if (btnSettings && popover) {
      btnSettings.addEventListener("click", function (e) {
        e.stopPropagation();
        var opening = !popover.classList.contains("is-open");
        closeDrawer();
        popover.classList.toggle("is-open", opening);
        btnSettings.setAttribute("aria-expanded", opening ? "true" : "false");
      });
    }

    if (btnDrawer) {
      btnDrawer.addEventListener("click", function () {
        openDrawer();
      });
    }

    if (btnDrawerClose) btnDrawerClose.addEventListener("click", closeDrawer);
    if (backdrop) backdrop.addEventListener("click", closeDrawer);

    document.addEventListener("click", function (e) {
      if (
        popover &&
        popover.classList.contains("is-open") &&
        !popover.contains(e.target) &&
        e.target !== btnSettings &&
        !btnSettings.contains(e.target)
      ) {
        closePopover();
      }
    });

    // Вкладки боковой панели
    document.querySelectorAll("[data-drawer-tab]").forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        activeDrawerTab = tabBtn.getAttribute("data-drawer-tab");
        document.querySelectorAll("[data-drawer-tab]").forEach(function (t) {
          t.classList.toggle("is-active", t === tabBtn);
        });
        renderDrawer(currentFile);
      });
    });

    // Настройки темы, шрифта и интервала
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.theme = btn.getAttribute("data-set-theme");
        safeSet(KEYS.theme, state.theme);
        applyAppearance();
        syncSettingsUI();
      });
    });

    document.querySelectorAll("[data-set-font]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.font = btn.getAttribute("data-set-font");
        safeSet(KEYS.font, state.font);
        applyAppearance();
        syncSettingsUI();
      });
    });

    document.querySelectorAll("[data-set-spacing]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.spacing = btn.getAttribute("data-set-spacing");
        safeSet(KEYS.spacing, state.spacing);
        applyAppearance();
        syncSettingsUI();
      });
    });

    var sizeDown = document.getElementById("btn-size-down");
    var sizeUp = document.getElementById("btn-size-up");
    var sizeReset = document.getElementById("btn-size-reset");

    if (sizeDown) {
      sizeDown.addEventListener("click", function () {
        state.size = clampSize(state.size - 1);
        safeSet(KEYS.size, String(state.size));
        applyAppearance();
        syncSettingsUI();
      });
    }
    if (sizeUp) {
      sizeUp.addEventListener("click", function () {
        state.size = clampSize(state.size + 1);
        safeSet(KEYS.size, String(state.size));
        applyAppearance();
        syncSettingsUI();
      });
    }
    if (sizeReset) {
      sizeReset.addEventListener("click", function () {
        state.size = 19;
        safeSet(KEYS.size, "19");
        applyAppearance();
        syncSettingsUI();
      });
    }

    // Закладка текущей главы
    function handleBookmarkToggle() {
      if (!currentChapter) return;
      var added = toggleBookmark(
        currentChapter.file,
        currentChapter.title,
        currentChapter.num + " · " + currentChapter.region
      );
      syncChapterButtons(currentFile);
      renderDrawer(currentFile);
      showToast(added ? "Добавлено в закладки" : "Удалено из закладок");
    }

    var topBm = document.getElementById("btn-toggle-bm");
    if (topBm) topBm.addEventListener("click", handleBookmarkToggle);

    var pageBm = document.getElementById("btn-page-bm");
    if (pageBm) pageBm.addEventListener("click", handleBookmarkToggle);

    // Кнопка «Прочитано»
    var pageRead = document.getElementById("btn-page-read");
    if (pageRead && currentChapter) {
      pageRead.addEventListener("click", function () {
        var nowRead = toggleRead(currentChapter.file);
        syncChapterButtons(currentFile);
        renderDrawer(currentFile);
        showToast(nowRead ? "Глава отмечена как прочитанная" : "Отметка о прочтении снята");
      });
    }

    // Прогресс прокрутки + кнопка «Наверх» + автоотметка прочтения
    var fill = document.getElementById("progress-fill");
    var topBtn = document.getElementById("btn-top");
    var autoMarked = isRead(currentFile);

    function onScroll() {
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      var docHeight =
        Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) -
        window.innerHeight;
      var ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

      if (fill) {
        fill.style.width = (ratio * 100).toFixed(1) + "%";
      }
      if (topBtn) {
        topBtn.classList.toggle("is-visible", scrollTop > 420);
      }

      if (currentChapter && !autoMarked && docHeight > 220 && ratio >= 0.84) {
        autoMarked = true;
        toggleRead(currentChapter.file, true);
        syncChapterButtons(currentFile);
        renderDrawer(currentFile);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (topBtn) {
      topBtn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // Клавиатурные сокращения: ← / → перелистывание, B — закладка, Esc — закрыть
    document.addEventListener("keydown", function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || e.metaKey || e.ctrlKey || e.altKey) {
        if (e.key === "Escape") {
          closePopover();
          closeDrawer();
        }
        return;
      }

      if (e.key === "Escape") {
        closePopover();
        closeDrawer();
      } else if (e.key === "ArrowLeft") {
        var prev = document.querySelector(".pager-link--prev");
        if (prev && prev.getAttribute("href")) {
          window.location.href = prev.getAttribute("href");
        }
      } else if (e.key === "ArrowRight") {
        var next = document.querySelector(".pager-link--next");
        if (next && next.getAttribute("href")) {
          window.location.href = next.getAttribute("href");
        }
      } else if ((e.key === "b" || e.key === "B" || e.key === "и" || e.key === "И") && currentChapter) {
        handleBookmarkToggle();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
