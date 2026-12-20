(function () {
  "use strict";

  var B = window.BOOK;
  var page = document.body.getAttribute("data-page") || "index";
  var SETTINGS_KEY = "mm-reader-settings";
  var POS_PREFIX = "mm-pos-";
  var LAST_KEY = "mm-last-page";

  /* ---------- Настройки ---------- */
  var settings = Object.assign(
    { theme: "light", size: 19, font: "serif", width: 680 },
    safeParse(localStorage.getItem(SETTINGS_KEY))
  );

  function safeParse(s) {
    try { return JSON.parse(s) || {}; } catch (e) { return {}; }
  }

  function applySettings() {
    document.body.classList.remove("theme-light", "theme-sepia", "theme-dark", "font-serif", "font-sans");
    document.body.classList.add("theme-" + settings.theme, "font-" + settings.font);
    var root = document.documentElement.style;
    root.setProperty("--fs", settings.size + "px");
    root.setProperty("--w", settings.width + "px");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = settings.theme === "dark" ? "#1b1d21" : settings.theme === "sepia" ? "#f4ecd8" : "#fbf9f4";
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    applySettings();
    syncSettingsPanel();
  }

  /* ---------- Список страниц ---------- */
  var pages = [{ id: "index", href: "index.html", label: "Содержание" }];
  B.parts.forEach(function (p) {
    pages.push({ id: p.id, href: p.id + ".html", label: "Часть " + p.num + ". " + p.title, part: p });
  });
  pages.push({ id: "characters", href: "characters.html", label: "Персонажи" });
  pages.push({ id: "about", href: "about.html", label: "О романе" });

  function currentIndex() {
    for (var i = 0; i < pages.length; i++) if (pages[i].id === page) return i;
    return 0;
  }

  /* ---------- Сборка каркаса ---------- */
  function h(tag, attrs, html) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (html != null) el.innerHTML = html;
    return el;
  }

  function buildChrome() {
    var app = document.getElementById("app");
    app.innerHTML = "";

    var progress = h("div", { id: "progress" });
    document.body.insertBefore(progress, document.body.firstChild);

    // Верхняя панель
    var topnav = pages.filter(function (p) { return !p.part; }).map(function (p) {
      return '<a href="' + p.href + '" class="' + (p.id === page ? "active" : "") + '">' + p.label + "</a>";
    }).join("");
    var partsNav = pages.filter(function (p) { return p.part; }).map(function (p) {
      return '<a href="' + p.href + '" class="' + (p.id === page ? "active" : "") + '">Часть ' + p.part.num + "</a>";
    }).join("");

    var top = h("header", { class: "topbar" }, 
      '<div style="display:flex;align-items:center;gap:12px">' +
        '<button class="btn menu-btn" id="menuBtn" aria-label="Оглавление">☰</button>' +
        '<a class="brand" href="index.html">' + B.title + "<span>· " + B.author + "</span></a>" +
      "</div>" +
      '<nav class="topnav">' + topnav + "</nav>" +
      '<div class="tools">' +
        '<button class="btn hide-sm" id="prevTop" title="Предыдущая страница (←)">←</button>' +
        '<button class="btn hide-sm" id="nextTop" title="Следующая страница (→)">→</button>' +
        '<button class="btn" id="setBtn" aria-label="Настройки">Aa</button>' +
      "</div>"
    );
    document.body.insertBefore(top, progress.nextSibling);

    // Панель настроек
    var panel = h("div", { class: "settings", id: "settings" },
      '<div class="row"><span class="label">Тема</span><div class="opts">' +
        '<button class="btn swatch" data-theme="light" style="background:#fbf9f4" title="Светлая"></button>' +
        '<button class="btn swatch" data-theme="sepia" style="background:#f4ecd8" title="Сепия"></button>' +
        '<button class="btn swatch" data-theme="dark" style="background:#1b1d21" title="Тёмная"></button>' +
      "</div></div>" +
      '<div class="row"><span class="label">Размер текста</span><div class="opts">' +
        '<button class="btn" data-size="-1">A−</button>' +
        '<button class="btn" data-size="1">A+</button>' +
        '<button class="btn" data-size="0">Сброс</button>' +
      "</div></div>" +
      '<div class="row"><span class="label">Шрифт</span><div class="opts">' +
        '<button class="btn" data-font="serif">С засечками</button>' +
        '<button class="btn" data-font="sans">Без засечек</button>' +
      "</div></div>" +
      '<div class="row"><span class="label">Ширина колонки</span><div class="opts">' +
        '<button class="btn" data-width="560">Узкая</button>' +
        '<button class="btn" data-width="680">Средняя</button>' +
        '<button class="btn" data-width="820">Широкая</button>' +
      "</div></div>"
    );
    document.body.insertBefore(panel, top.nextSibling);

    // Боковое оглавление
    var sidebarHtml = '<h4>Содержание</h4><a href="index.html" class="' + (page === "index" ? "active" : "") + '">Главная</a>';
    B.parts.forEach(function (p) {
      sidebarHtml += '<a href="' + p.id + '.html" class="' + (page === p.id ? "active" : "") + '">' +
        "Часть " + p.num + ". " + p.title + "</a>";
      p.chapters.forEach(function (c, i) {
        if (p.chapters.length > 1) sidebarHtml += '<span class="sub" style="display:block;padding:2px 8px">— ' + c.title + "</span>";
      });
    });
    sidebarHtml += '<h4>Справочно</h4>' +
      '<a href="characters.html" class="' + (page === "characters" ? "active" : "") + '">Персонажи</a>' +
      '<a href="about.html" class="' + (page === "about" ? "active" : "") + '">О романе</a>';
    var side = h("aside", { class: "sidebar", id: "sidebar" }, sidebarHtml);
    var layout = h("div", { class: "layout" });
    var main = h("main", { class: "content" });
    main.appendChild(h("div", { class: "reading", id: "reading" }));
    layout.appendChild(side);
    layout.appendChild(main);
    app.appendChild(layout);

    // Подвал
    app.appendChild(h("footer", { class: "site-footer" },
      B.title + " — " + B.author + ". Читайте с удобными настройками шрифта и темы."));
  }

  /* ---------- Содержимое страниц ---------- */
  function renderIndex(el) {
    var last = localStorage.getItem(LAST_KEY);
    var lastPage = last && last !== "index" ? pages.filter(function (p) { return p.id === last; })[0] : null;
    var html = '<div class="hero"><p class="kicker">' + B.subtitle + '</p>' +
      '<h1 class="title">' + B.title + "</h1>" +
      '<p class="author">' + B.author + "</p>" +
      '<p class="lead">Роман о молодом инженере, который приехал в горный санаторий на три недели и провёл там семь лет — среди болезни, споров, любви и размышлений о времени и жизни.</p></div>';
    if (lastPage) {
      html += '<div class="continue"><span>Вы остановились: <b>' + lastPage.label + "</b></span>" +
        '<a class="btn primary" href="' + lastPage.href + '">Продолжить чтение</a></div>';
    }
    html += '<div class="cta"><a class="btn primary" href="part-1.html">Начать чтение</a>' +
      '<a class="btn" href="characters.html">Персонажи</a><a class="btn" href="about.html">О романе</a></div>';
    html += '<h2 class="chapter" style="margin-top:0">Части романа</h2><div class="cards">';
    B.parts.forEach(function (p) {
      html += '<a class="card" href="' + p.id + '.html"><div class="num">Часть ' + p.num + "</div>" +
        "<h3>" + p.title + "</h3><p>" + p.blurb + "</p></a>";
    });
    html += "</div>";
    el.innerHTML = html;
  }

  function renderPart(el, part) {
    var idx = currentIndex();
    var html = '<p class="kicker">Часть ' + part.num + " из " + B.parts.length + "</p>" +
      '<h1 class="title">' + part.title + "</h1>" +
      '<p class="lead">' + part.blurb + "</p>";
    html += '<div class="text">';
    part.chapters.forEach(function (c) {
      html += '<h2 class="chapter">' + c.title + "</h2>";
      c.paras.forEach(function (p) {
        var isPlaceholder = /^Текст этой части ещё не добавлен/.test(p);
        html += '<p' + (isPlaceholder ? ' class="placeholder"' : "") + ">" + p + "</p>";
      });
    });
    html += "</div>";
    el.innerHTML = html;
  }

  function renderCharacters(el) {
    var html = '<p class="kicker">Справочник</p><h1 class="title">Персонажи</h1>' +
      '<p class="lead">Главные действующие лица романа и их роль в истории.</p><div class="chars">';
    B.characters.forEach(function (c) {
      html += '<div class="char"><h3>' + c.name + '</h3><div class="role">' + c.role + "</div><p>" + c.desc + "</p></div>";
    });
    el.innerHTML = html + "</div>";
  }

  function renderAbout(el) {
    el.innerHTML = '<p class="kicker">О книге</p><h1 class="title">О романе «Волшебная гора»</h1>' +
      '<p class="lead">Один из главных романов немецкой литературы XX века, над которым Томас Манн работал с 1912 по 1924 год.</p>' +
      '<div class="text">' +
      "<p>Действие романа происходит в туберкулёзном санатории «Берггоф» в швейцарском Давосе в предвоенные годы. Герой, Ганс Касторп, приезжает навестить двоюродного брата и остаётся на семь лет.</p>" +
      "<p>Роман соединяет психологическую прозу, философский диспут и символику. Санаторий становится моделью европейского общества накануне Первой мировой войны: здесь сталкиваются идеи Просвещения, радикальные теории, религиозная страсть и поиск смысла жизни.</p>" +
      "<p>Томас Манн получил Нобелевскую премию по литературе в 1929 году, в том числе и за этот роман.</p>" +
      "</div>";
  }

  /* ---------- Навигация ---------- */
  function pagerHtml() {
    var idx = currentIndex();
    var prev = pages[idx - 1], next = pages[idx + 1];
    var html = '<nav class="pager">';
    html += prev ? '<a href="' + prev.href + '"><small>← Назад</small>' + prev.label + "</a>" : '<span class="empty"></span>';
    html += next ? '<a class="next" href="' + next.href + '"><small>Далее →</small>' + next.label + "</a>" : '<span class="empty"></span>';
    return html + "</nav>";
  }

  function renderContent() {
    var el = document.getElementById("reading");
    var part = B.parts.filter(function (p) { return p.id === page; })[0];
    if (page === "index") renderIndex(el);
    else if (part) renderPart(el, part);
    else if (page === "characters") renderCharacters(el);
    else if (page === "about") renderAbout(el);
    el.insertAdjacentHTML("beforeend", pagerHtml());
  }

  /* ---------- Панель настроек: синхронизация ---------- */
  function syncSettingsPanel() {
    document.querySelectorAll("#settings [data-theme]").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-theme") === settings.theme);
    });
    document.querySelectorAll("#settings [data-font]").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-font") === settings.font);
    });
    document.querySelectorAll("#settings [data-width]").forEach(function (b) {
      b.classList.toggle("on", +b.getAttribute("data-width") === settings.width);
    });
  }

  function bindEvents() {
    var settingsPanel = document.getElementById("settings");
    var sidebar = document.getElementById("sidebar");

    document.getElementById("setBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      settingsPanel.classList.toggle("open");
    });
    document.getElementById("menuBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      sidebar.classList.toggle("open");
    });
    document.addEventListener("click", function (e) {
      if (!settingsPanel.contains(e.target)) settingsPanel.classList.remove("open");
      if (sidebar.classList.contains("open") && !sidebar.contains(e.target)) sidebar.classList.remove("open");
    });

    settingsPanel.addEventListener("click", function (e) {
      var t = e.target.closest("button");
      if (!t) return;
      if (t.hasAttribute("data-theme")) settings.theme = t.getAttribute("data-theme");
      if (t.hasAttribute("data-font")) settings.font = t.getAttribute("data-font");
      if (t.hasAttribute("data-width")) settings.width = +t.getAttribute("data-width");
      if (t.hasAttribute("data-size")) {
        var d = +t.getAttribute("data-size");
        settings.size = d === 0 ? 19 : Math.min(26, Math.max(15, settings.size + d));
      }
      saveSettings();
    });

    var prevPage = pages[currentIndex() - 1], nextPage = pages[currentIndex() + 1];
    document.getElementById("prevTop").onclick = function () { if (prevPage) location.href = prevPage.href; };
    document.getElementById("nextTop").onclick = function () { if (nextPage) location.href = nextPage.href; };

    // Клавиши ← → для перелистывания
    document.addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("input, textarea")) return;
      if (e.key === "ArrowLeft" && prevPage) location.href = prevPage.href;
      if (e.key === "ArrowRight" && nextPage) location.href = nextPage.href;
    });

    // Прогресс и сохранение позиции
    var progress = document.getElementById("progress");
    var saveTimer = null;
    function onScroll() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      progress.style.width = Math.min(100, pct) + "%";
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        localStorage.setItem(POS_PREFIX + page, String(Math.round(window.scrollY)));
        localStorage.setItem(LAST_KEY, page);
      }, 250);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function restorePosition() {
    var saved = +localStorage.getItem(POS_PREFIX + page);
    if (saved > 0 && location.hash === "") {
      setTimeout(function () { window.scrollTo({ top: saved, behavior: "auto" }); }, 0);
    }
    localStorage.setItem(LAST_KEY, page);
  }

  /* ---------- Старт ---------- */
  applySettings();
  buildChrome();
  renderContent();
  syncSettingsPanel();
  bindEvents();
  restorePosition();
})();
