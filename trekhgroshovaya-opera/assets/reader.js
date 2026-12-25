/* Интерактивная оболочка чтения: темы, типографика, закладки, оглавление и поиск */
(function () {
  "use strict";

  var STORAGE_KEYS = {
    theme: "tgo_theme",
    font: "tgo_font",
    size: "tgo_size",
    leading: "tgo_leading",
    width: "tgo_width",
    read: "tgo_read_pages",
    last: "tgo_last_page",
    bookmarks: "tgo_bookmarks"
  };

  var SIZE_MIN = 15;
  var SIZE_MAX = 23;
  var SIZE_DEFAULT = 18;

  function safeGet(key, fallback) {
    try {
      var val = localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function safeJSON(key, fallback) {
    var raw = safeGet(key, "");
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function getCurrentFile() {
    var path = window.location.pathname || "/";
    var parts = path.split("/");
    var name = parts[parts.length - 1];
    return name || "index.html";
  }

  function getAllPages() {
    var catalog = window.TGO_CATALOG;
    if (!catalog || !catalog.groups) return [];
    var out = [];
    catalog.groups.forEach(function (g) {
      g.pages.forEach(function (p) {
        out.push(p);
      });
    });
    return out;
  }

  function getReadingSequence() {
    var catalog = window.TGO_CATALOG;
    if (!catalog || !catalog.groups) return [];
    var out = [];
    for (var i = 0; i < catalog.groups.length; i++) {
      var g = catalog.groups[i];
      if (g.title === "Справочные разделы") continue;
      for (var j = 0; j < g.pages.length; j++) {
        out.push(g.pages[j]);
      }
    }
    return out;
  }

  function applyPreferences() {
    var root = document.documentElement;
    var theme = safeGet(STORAGE_KEYS.theme, "paper");
    var font = safeGet(STORAGE_KEYS.font, "serif");
    var leading = safeGet(STORAGE_KEYS.leading, "normal");
    var width = safeGet(STORAGE_KEYS.width, "normal");
    var size = parseInt(safeGet(STORAGE_KEYS.size, String(SIZE_DEFAULT)), 10);
    if (isNaN(size)) size = SIZE_DEFAULT;
    size = Math.max(SIZE_MIN, Math.min(SIZE_MAX, size));

    root.setAttribute("data-theme", theme);
    root.setAttribute("data-font", font);
    root.setAttribute("data-leading", leading);
    root.setAttribute("data-width", width);
    root.style.setProperty("--reader-size", size + "px");
    return { theme: theme, font: font, leading: leading, width: width, size: size };
  }

  function markPageVisited(file) {
    var seq = getReadingSequence();
    var match = seq.find(function (p) { return p.file === file; });
    if (!match) return;
    safeSet(STORAGE_KEYS.last, JSON.stringify({
      file: match.file,
      title: match.title,
      shortTitle: match.shortTitle,
      ts: Date.now()
    }));
    var read = safeJSON(STORAGE_KEYS.read, []);
    if (read.indexOf(file) === -1) {
      read.push(file);
      safeSet(STORAGE_KEYS.read, JSON.stringify(read));
    }
  }

  function getBookmarks() {
    return safeJSON(STORAGE_KEYS.bookmarks, []);
  }

  function isBookmarked(file) {
    return getBookmarks().some(function (b) { return b.file === file; });
  }

  function toggleBookmark(file) {
    var all = getAllPages();
    var info = all.find(function (p) { return p.file === file; });
    if (!info) return false;
    var list = getBookmarks();
    var idx = list.findIndex(function (b) { return b.file === file; });
    var saved;
    if (idx >= 0) {
      list.splice(idx, 1);
      saved = false;
    } else {
      list.unshift({ file: info.file, title: info.title, shortTitle: info.shortTitle });
      saved = true;
    }
    safeSet(STORAGE_KEYS.bookmarks, JSON.stringify(list));
    syncBookmarkUI(file);
    renderDrawerBookmarks();
    return saved;
  }

  function syncBookmarkUI(file) {
    var saved = isBookmarked(file);
    var btns = document.querySelectorAll("[data-bookmark-toggle]");
    btns.forEach(function (btn) {
      btn.classList.toggle("is-saved", saved);
      btn.classList.toggle("is-active", saved);
      btn.setAttribute("aria-pressed", saved ? "true" : "false");
      var label = btn.querySelector("[data-bookmark-label]");
      if (label) {
        label.textContent = saved ? "В закладках" : "Добавить в закладки";
      }
    });
  }

  function renderDrawerBookmarks() {
    var box = document.getElementById("drawer-bookmarks-list");
    if (!box) return;
    var list = getBookmarks();
    if (!list.length) {
      box.innerHTML = '<p class="bookmarks-empty">Закладок пока нет. Сохраняйте нужные картины во время чтения.</p>';
      return;
    }
    var html = '<ul class="drawer-toc-list">';
    list.forEach(function (b) {
      html += '<li><a href="' + b.file + '"><span>' + escapeHtml(b.title) + '</span></a></li>';
    });
    html += "</ul>";
    box.innerHTML = html;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildDrawer() {
    if (document.getElementById("reader-drawer")) return;
    var file = getCurrentFile();
    var readPages = safeJSON(STORAGE_KEYS.read, []);
    var catalog = window.TGO_CATALOG;

    var backdrop = document.createElement("div");
    backdrop.className = "drawer-backdrop";
    backdrop.id = "drawer-backdrop";

    var drawer = document.createElement("aside");
    drawer.className = "reader-drawer";
    drawer.id = "reader-drawer";
    drawer.setAttribute("aria-label", "Оглавление и настройки чтения");
    drawer.setAttribute("aria-hidden", "true");

    var tocHtml = "";
    if (catalog && catalog.groups) {
      catalog.groups.forEach(function (group) {
        tocHtml += '<div class="drawer-toc-group">';
        tocHtml += '<div class="drawer-toc-group-title">' + escapeHtml(group.title) + "</div>";
        tocHtml += '<ul class="drawer-toc-list">';
        group.pages.forEach(function (p) {
          var isCurr = p.file === file;
          var isRead = readPages.indexOf(p.file) !== -1;
          tocHtml += '<li><a href="' + p.file + '"' + (isCurr ? ' aria-current="page"' : "") + ">";
          tocHtml += "<span>" + escapeHtml(p.title) + "</span>";
          if (isCurr) {
            tocHtml += '<span class="drawer-toc-check">здесь</span>';
          } else if (isRead) {
            tocHtml += '<span class="drawer-toc-check">✓</span>';
          }
          tocHtml += "</a></li>";
        });
        tocHtml += "</ul></div>";
      });
    }

    drawer.innerHTML =
      '<div class="drawer-head">' +
        '<h2 class="drawer-title">Оглавление</h2>' +
        '<button type="button" class="drawer-close" id="drawer-close" aria-label="Закрыть оглавление">×</button>' +
      "</div>" +
      '<div class="drawer-body">' +
        '<div class="drawer-section">' +
          '<p class="drawer-section-label">Оформление страницы</p>' +
          '<div class="control-group">' +
            '<div class="control-row">' +
              '<span class="control-row-label">Фон</span>' +
              '<div class="control-buttons">' +
                '<button type="button" class="ctrl-btn" data-set-theme="paper">Бумага</button>' +
                '<button type="button" class="ctrl-btn" data-set-theme="sepia">Сепия</button>' +
                '<button type="button" class="ctrl-btn" data-set-theme="night">Ночь</button>' +
              "</div>" +
            "</div>" +
            '<div class="control-row">' +
              '<span class="control-row-label">Размер шрифта</span>' +
              '<div class="control-buttons">' +
                '<button type="button" class="ctrl-btn" id="font-dec" aria-label="Уменьшить шрифт">A−</button>' +
                '<span class="ctrl-btn tabular" id="font-size-val" aria-live="polite" style="cursor:default">18</span>' +
                '<button type="button" class="ctrl-btn" id="font-inc" aria-label="Увеличить шрифт">A+</button>' +
              "</div>" +
            "</div>" +
            '<div class="control-row">' +
              '<span class="control-row-label">Шрифт</span>' +
              '<div class="control-buttons">' +
                '<button type="button" class="ctrl-btn" data-set-font="serif">Антиква</button>' +
                '<button type="button" class="ctrl-btn" data-set-font="sans">Чистый</button>' +
              "</div>" +
            "</div>" +
            '<div class="control-row">' +
              '<span class="control-row-label">Интервал</span>' +
              '<div class="control-buttons">' +
                '<button type="button" class="ctrl-btn" data-set-leading="compact">Плотнее</button>' +
                '<button type="button" class="ctrl-btn" data-set-leading="normal">Обычный</button>' +
                '<button type="button" class="ctrl-btn" data-set-leading="relaxed">Шире</button>' +
              "</div>" +
            "</div>" +
            '<div class="control-row">' +
              '<span class="control-row-label">Ширина</span>' +
              '<div class="control-buttons">' +
                '<button type="button" class="ctrl-btn" data-set-width="narrow">Узкая</button>' +
                '<button type="button" class="ctrl-btn" data-set-width="normal">Средняя</button>' +
                '<button type="button" class="ctrl-btn" data-set-width="wide">Широкая</button>' +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="drawer-section">' +
          '<p class="drawer-section-label">Закладки</p>' +
          '<div id="drawer-bookmarks-list"></div>' +
        "</div>" +
        '<div class="drawer-section">' +
          '<p class="drawer-section-label">Содержание издания</p>' +
          '<div class="drawer-toc-group"><ul class="drawer-toc-list"><li><a href="index.html"' + (file === "index.html" ? ' aria-current="page"' : "") + "><span>Титульная страница</span></a></li></ul></div>" +
          tocHtml +
        "</div>" +
      "</div>";

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    function openDrawer() {
      backdrop.classList.add("is-open");
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      syncControls();
      renderDrawerBookmarks();
      var closeBtn = document.getElementById("drawer-close");
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer() {
      backdrop.classList.remove("is-open");
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    window.__tgoOpenDrawer = openDrawer;
    window.__tgoCloseDrawer = closeDrawer;

    document.querySelectorAll("[data-open-drawer]").forEach(function (btn) {
      btn.addEventListener("click", openDrawer);
    });
    backdrop.addEventListener("click", closeDrawer);
    document.getElementById("drawer-close").addEventListener("click", closeDrawer);

    drawer.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        safeSet(STORAGE_KEYS.theme, btn.getAttribute("data-set-theme"));
        applyPreferences();
        syncControls();
      });
    });

    drawer.querySelectorAll("[data-set-font]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        safeSet(STORAGE_KEYS.font, btn.getAttribute("data-set-font"));
        applyPreferences();
        syncControls();
      });
    });

    drawer.querySelectorAll("[data-set-leading]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        safeSet(STORAGE_KEYS.leading, btn.getAttribute("data-set-leading"));
        applyPreferences();
        syncControls();
      });
    });

    drawer.querySelectorAll("[data-set-width]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        safeSet(STORAGE_KEYS.width, btn.getAttribute("data-set-width"));
        applyPreferences();
        syncControls();
      });
    });

    document.getElementById("font-dec").addEventListener("click", function () {
      var prefs = applyPreferences();
      safeSet(STORAGE_KEYS.size, String(Math.max(SIZE_MIN, prefs.size - 1)));
      applyPreferences();
      syncControls();
    });

    document.getElementById("font-inc").addEventListener("click", function () {
      var prefs = applyPreferences();
      safeSet(STORAGE_KEYS.size, String(Math.min(SIZE_MAX, prefs.size + 1)));
      applyPreferences();
      syncControls();
    });
  }

  function syncControls() {
    var prefs = applyPreferences();
    var sizeEl = document.getElementById("font-size-val");
    if (sizeEl) sizeEl.textContent = String(prefs.size);
    document.querySelectorAll("[data-set-theme]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-theme") === prefs.theme ? "true" : "false");
    });
    document.querySelectorAll("[data-set-font]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-font") === prefs.font ? "true" : "false");
    });
    document.querySelectorAll("[data-set-leading]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-leading") === prefs.leading ? "true" : "false");
    });
    document.querySelectorAll("[data-set-width]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-width") === prefs.width ? "true" : "false");
    });
  }

  function initProgressBar() {
    var bar = document.getElementById("reading-progress");
    if (!bar) return;
    var ticking = false;
    function update() {
      var doc = document.documentElement;
      var scrollTop = window.scrollY || doc.scrollTop || 0;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, scrollTop / max));
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  function initFootnotes() {
    var refs = document.querySelectorAll("a.fn-ref");
    if (!refs.length) return;

    var toast = document.createElement("div");
    toast.className = "note-toast";
    toast.setAttribute("role", "status");
    toast.innerHTML = '<div id="note-toast-text"></div><button type="button" class="note-toast-close" aria-label="Закрыть примечание">×</button>';
    document.body.appendChild(toast);
    var toastTimer = null;

    toast.querySelector(".note-toast-close").addEventListener("click", function () {
      toast.classList.remove("is-visible");
    });

    refs.forEach(function (ref) {
      ref.addEventListener("click", function (ev) {
        var href = ref.getAttribute("href");
        if (!href || href.charAt(0) !== "#") return;
        var targetId = href.slice(1);
        var marginNote = document.querySelector('[data-margin-for="' + targetId + '"]');
        var footItem = document.getElementById(targetId);

        document.querySelectorAll(".is-highlighted").forEach(function (el) {
          el.classList.remove("is-highlighted");
        });

        if (marginNote && window.innerWidth >= 1180) {
          ev.preventDefault();
          marginNote.classList.add("is-highlighted");
          if (footItem) footItem.classList.add("is-highlighted");
        } else if (footItem) {
          ev.preventDefault();
          footItem.classList.add("is-highlighted");
          var txt = document.getElementById("note-toast-text");
          txt.textContent = footItem.textContent.replace(/\s+/g, " ").trim();
          toast.classList.add("is-visible");
          if (toastTimer) clearTimeout(toastTimer);
          toastTimer = setTimeout(function () {
            toast.classList.remove("is-visible");
          }, 8000);
        }
      });
    });
  }

  function initKeyboardNav() {
    var prevLink = document.querySelector(".chapter-nav-link.is-prev");
    var nextLink = document.querySelector(".chapter-nav-link.is-next");

    document.addEventListener("keydown", function (ev) {
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (ev.key === "Escape" && window.__tgoCloseDrawer) {
        window.__tgoCloseDrawer();
        return;
      }
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key === "ArrowLeft" && prevLink) {
        window.location.href = prevLink.getAttribute("href");
      } else if (ev.key === "ArrowRight" && nextLink) {
        window.location.href = nextLink.getAttribute("href");
      } else if (ev.key === "m" || ev.key === "M" || ev.key === "ь" || ev.key === "Ь") {
        var drawer = document.getElementById("reader-drawer");
        if (drawer && drawer.classList.contains("is-open")) {
          window.__tgoCloseDrawer();
        } else if (window.__tgoOpenDrawer) {
          window.__tgoOpenDrawer();
        }
      }
    });
  }

  function initIndexHelpers() {
    var continueSlot = document.getElementById("continue-reading");
    if (continueSlot) {
      var last = safeJSON(STORAGE_KEYS.last, null);
      if (last && last.file && last.title) {
        continueSlot.innerHTML =
          '<span>Вы остановились на разделе:</span>' +
          '<a href="' + escapeHtml(last.file) + '">Продолжить: ' + escapeHtml(last.shortTitle || last.title) + " →</a>";
        continueSlot.hidden = false;
      }
    }

    var readPages = safeJSON(STORAGE_KEYS.read, []);
    document.querySelectorAll("[data-toc-file]").forEach(function (el) {
      var f = el.getAttribute("data-toc-file");
      if (readPages.indexOf(f) !== -1) {
        var meta = el.querySelector(".toc-link-meta");
        if (meta && meta.textContent.indexOf("прочитано") === -1) {
          meta.textContent = meta.textContent + " · прочитано";
          meta.classList.add("is-read");
        }
      }
    });
  }

  function initFiltersAndSearch() {
    var tabs = document.querySelectorAll("[data-filter-btn]");
    var items = document.querySelectorAll("[data-filter-item]");
    if (tabs.length && items.length) {
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          var group = tab.getAttribute("data-filter-btn");
          tabs.forEach(function (t) {
            t.setAttribute("aria-pressed", t === tab ? "true" : "false");
          });
          items.forEach(function (item) {
            var cat = item.getAttribute("data-category") || "";
            var show = group === "all" || cat === group;
            item.classList.toggle("is-hidden", !show);
          });
        });
      });
    }

    var searchInput = document.getElementById("edition-search");
    var resultsBox = document.getElementById("edition-search-results");
    if (searchInput && resultsBox) {
      var pages = getAllPages();
      function renderResults(q) {
        var query = q.trim().toLowerCase();
        if (!query) {
          resultsBox.innerHTML = "";
          return;
        }
        var matches = pages.filter(function (p) {
          return (
            p.title.toLowerCase().indexOf(query) !== -1 ||
            (p.keywords && p.keywords.toLowerCase().indexOf(query) !== -1)
          );
        });
        if (!matches.length) {
          resultsBox.innerHTML = '<p class="search-empty">По запросу «' + escapeHtml(q) + "» ничего не найдено.</p>";
          return;
        }
        var html = '<ul class="toc-list">';
        matches.forEach(function (m) {
          html +=
            '<li class="toc-row"><a class="toc-link" href="' + m.file + '">' +
            '<span class="toc-num">' + escapeHtml(m.num) + "</span>" +
            '<span class="toc-link-main"><span class="toc-link-title">' + escapeHtml(m.title) + "</span></span>" +
            '<span class="toc-link-meta">' + escapeHtml(m.minutes) + "</span>" +
            "</a></li>";
        });
        html += "</ul>";
        resultsBox.innerHTML = html;
      }
      searchInput.addEventListener("input", function () {
        renderResults(searchInput.value);
      });
    }

    var glossarySearch = document.getElementById("glossary-filter");
    if (glossarySearch) {
      var rows = document.querySelectorAll("[data-glossary-row]");
      glossarySearch.addEventListener("input", function () {
        var q = glossarySearch.value.trim().toLowerCase();
        rows.forEach(function (row) {
          var text = row.textContent.toLowerCase();
          row.classList.toggle("is-hidden", q !== "" && text.indexOf(q) === -1);
        });
      });
    }
  }

  function init() {
    var file = getCurrentFile();
    applyPreferences();
    markPageVisited(file);
    buildDrawer();
    syncBookmarkUI(file);

    document.querySelectorAll("[data-bookmark-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        toggleBookmark(file);
      });
    });

    initProgressBar();
    initFootnotes();
    initKeyboardNav();
    initIndexHelpers();
    initFiltersAndSearch();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
