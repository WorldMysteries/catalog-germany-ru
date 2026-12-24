(function () {
  "use strict";

  var KEYS = {
    theme: "ms_theme",
    fontSize: "ms_font_size",
    fontFamily: "ms_font_family",
    leading: "ms_leading",
    width: "ms_width",
    bookmarks: "ms_bookmarks",
    lastRead: "ms_last_read",
    progress: "ms_progress",
  };

  var ACTS_ORDER = [
    { url: "act-1.html", id: "act-1", title: "Действие первое", subtitle: "Замок в Фотерингее" },
    { url: "act-2.html", id: "act-2", title: "Действие второе", subtitle: "Вестминстерский дворец" },
    { url: "act-3.html", id: "act-3", title: "Действие третье", subtitle: "Парк в Фотерингее" },
    { url: "act-4.html", id: "act-4", title: "Действие четвёртое", subtitle: "Вестминстерский дворец" },
    { url: "act-5.html", id: "act-5", title: "Действие пятое", subtitle: "Фотерингей и Вестминстер" },
  ];

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // Storage unavailable
    }
  }

  function readPref(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v !== null ? v : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writePref(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (_) {
      // Storage unavailable
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    var toast = document.getElementById("app-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "app-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  /* ----------------------------------------------------------------------
     Theme & Reading Preferences
     ---------------------------------------------------------------------- */
  function applyTheme(theme) {
    var allowed = ["paper", "sepia", "night"];
    if (allowed.indexOf(theme) === -1) theme = "paper";
    document.documentElement.setAttribute("data-theme", theme);
    writePref(KEYS.theme, theme);
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-theme") === theme);
      btn.setAttribute("aria-pressed", btn.getAttribute("data-set-theme") === theme ? "true" : "false");
    });
  }

  function applyFontSize(size) {
    var n = Math.max(15, Math.min(24, Number(size) || 18));
    document.documentElement.style.setProperty("--reader-font-size", n + "px");
    writePref(KEYS.fontSize, n);
    document.querySelectorAll("[data-font-size-readout]").forEach(function (el) {
      el.textContent = n + "px";
    });
  }

  function applyFontFamily(family) {
    var allowed = ["serif", "ptserif", "sans"];
    if (allowed.indexOf(family) === -1) family = "serif";
    document.documentElement.setAttribute("data-font", family);
    writePref(KEYS.fontFamily, family);
    document.querySelectorAll("[data-set-font]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-font") === family);
    });
  }

  function applyLeading(leading) {
    var allowed = ["compact", "normal", "relaxed"];
    if (allowed.indexOf(leading) === -1) leading = "normal";
    document.documentElement.setAttribute("data-leading", leading);
    writePref(KEYS.leading, leading);
    document.querySelectorAll("[data-set-leading]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-leading") === leading);
    });
  }

  function applyWidth(width) {
    var allowed = ["narrow", "normal", "wide"];
    if (allowed.indexOf(width) === -1) width = "normal";
    document.documentElement.setAttribute("data-width", width);
    writePref(KEYS.width, width);
    document.querySelectorAll("[data-set-width]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-width") === width);
    });
  }

  function toggleFocusMode() {
    var active = document.body.classList.toggle("focus-mode");
    document.querySelectorAll("[data-toggle-focus]").forEach(function (btn) {
      btn.classList.toggle("is-active", active);
      btn.textContent = active ? "Выйти из фокуса" : "Фокус";
    });
  }

  function initPreferences() {
    applyTheme(readPref(KEYS.theme, "paper"));
    applyFontSize(readPref(KEYS.fontSize, 18));
    applyFontFamily(readPref(KEYS.fontFamily, "serif"));
    applyLeading(readPref(KEYS.leading, "normal"));
    applyWidth(readPref(KEYS.width, "normal"));

    document.addEventListener("click", function (ev) {
      var target = ev.target.closest("[data-set-theme],[data-font-step],[data-set-font],[data-set-leading],[data-set-width],[data-toggle-focus]");
      if (!target) return;

      if (target.hasAttribute("data-set-theme")) {
        applyTheme(target.getAttribute("data-set-theme"));
      } else if (target.hasAttribute("data-font-step")) {
        var cur = Number(readPref(KEYS.fontSize, 18)) || 18;
        applyFontSize(cur + Number(target.getAttribute("data-font-step")));
      } else if (target.hasAttribute("data-set-font")) {
        applyFontFamily(target.getAttribute("data-set-font"));
      } else if (target.hasAttribute("data-set-leading")) {
        applyLeading(target.getAttribute("data-set-leading"));
      } else if (target.hasAttribute("data-set-width")) {
        applyWidth(target.getAttribute("data-set-width"));
      } else if (target.hasAttribute("data-toggle-focus")) {
        toggleFocusMode();
      }
    });
  }

  /* ----------------------------------------------------------------------
     Mobile Menu & Mobile TOC Drawer
     ---------------------------------------------------------------------- */
  function initDrawers() {
    var menuBtn = document.querySelector("[data-mobile-menu]");
    var menuPanel = document.getElementById("mobile-nav-panel");
    if (menuBtn && menuPanel) {
      menuBtn.addEventListener("click", function () {
        var open = menuPanel.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    var tocBtn = document.querySelector("[data-toggle-toc]");
    var sidebar = document.querySelector(".reader-sidebar");
    if (tocBtn && sidebar) {
      tocBtn.addEventListener("click", function () {
        var open = sidebar.classList.toggle("is-open");
        tocBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      sidebar.addEventListener("click", function (ev) {
        if (ev.target.closest("a")) {
          sidebar.classList.remove("is-open");
          tocBtn.setAttribute("aria-expanded", "false");
        }
      });
    }
  }

  /* ----------------------------------------------------------------------
     Scroll Progress & Auto-Resume
     ---------------------------------------------------------------------- */
  function initProgress() {
    var fill = document.getElementById("reading-progress-fill");
    var actId = document.body.getAttribute("data-act-id");
    var actTitle = document.body.getAttribute("data-act-title") || document.title;
    var actUrl = document.body.getAttribute("data-act-url") || window.location.pathname.split("/").pop();
    var currentSceneId = "";
    var currentSceneTitle = "";

    var scenes = Array.prototype.slice.call(document.querySelectorAll(".scene-block[id]"));
    var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc-scene-link"));

    if (scenes.length && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              currentSceneId = entry.target.id;
              var h = entry.target.querySelector(".scene-heading");
              currentSceneTitle = h ? h.textContent.trim() : "";
              tocLinks.forEach(function (link) {
                link.classList.toggle("is-active", link.getAttribute("href") === "#" + currentSceneId);
              });
            }
          });
        },
        { rootMargin: "-18% 0px -65% 0px", threshold: 0 }
      );
      scenes.forEach(function (sc) {
        io.observe(sc);
      });
    }

    var saveTimer = null;
    function onScroll() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100))) : 0;
      if (fill) {
        fill.style.width = pct + "%";
      }
      if (actId) {
        window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(function () {
          var map = readJSON(KEYS.progress, {});
          if (pct > (map[actId] || 0)) {
            map[actId] = pct;
            writeJSON(KEYS.progress, map);
          }
          writeJSON(KEYS.lastRead, {
            actId: actId,
            actTitle: actTitle,
            url: actUrl + (currentSceneId ? "#" + currentSceneId : ""),
            sceneTitle: currentSceneTitle,
            pct: pct,
            ts: Date.now(),
          });
        }, 250);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ----------------------------------------------------------------------
     Footnote Popover
     ---------------------------------------------------------------------- */
  function initFootnotes() {
    var popover = document.createElement("aside");
    popover.className = "footnote-popover";
    popover.setAttribute("role", "dialog");
    popover.setAttribute("aria-label", "Примечание");
    popover.innerHTML =
      '<div class="footnote-popover__head">' +
      '<span class="footnote-popover__title" id="fp-title">Примечание</span>' +
      '<button type="button" class="tool-btn" data-close-fp aria-label="Закрыть примечание">Закрыть</button>' +
      "</div>" +
      '<p class="footnote-popover__text" id="fp-text"></p>';
    document.body.appendChild(popover);

    function closePopover() {
      popover.classList.remove("is-open");
    }

    popover.querySelector("[data-close-fp]").addEventListener("click", closePopover);

    document.addEventListener("click", function (ev) {
      var ref = ev.target.closest(".note-ref");
      if (ref) {
        ev.preventDefault();
        var num = ref.getAttribute("data-note-num") || "";
        var text = ref.getAttribute("data-note-text") || "";
        if (!text) {
          var targetId = ref.getAttribute("data-note-target");
          var li = targetId ? document.getElementById(targetId) : null;
          if (li) {
            var body = li.querySelector(".footnote-list__body");
            text = body ? body.textContent.trim() : li.textContent.trim();
          }
        }
        popover.querySelector("#fp-title").textContent = "Примечание " + num;
        popover.querySelector("#fp-text").textContent = text;
        popover.classList.add("is-open");
        return;
      }
      if (!ev.target.closest(".footnote-popover")) {
        closePopover();
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closePopover();
    });
  }

  /* ----------------------------------------------------------------------
     Bookmarks & Personal Notes
     ---------------------------------------------------------------------- */
  function getBookmarks() {
    return readJSON(KEYS.bookmarks, []);
  }

  function saveBookmarks(list) {
    writeJSON(KEYS.bookmarks, list);
  }

  function syncBookmarkButtons() {
    var list = getBookmarks();
    var map = {};
    list.forEach(function (b) {
      map[b.key] = b;
    });
    document.querySelectorAll("[data-bookmark-key]").forEach(function (btn) {
      var key = btn.getAttribute("data-bookmark-key");
      var saved = Boolean(map[key]);
      btn.classList.toggle("is-saved", saved);
      btn.setAttribute("aria-pressed", saved ? "true" : "false");
      var label = btn.querySelector(".bookmark-label");
      if (label) {
        label.textContent = saved ? "В закладках" : "В закладки";
      }
    });
  }

  function initBookmarkModal() {
    var modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.id = "bookmark-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "bm-modal-title");
    modal.innerHTML =
      '<div class="modal-panel">' +
      '<div class="modal-head">' +
      '<h2 class="modal-title" id="bm-modal-title">Закладка и заметка</h2>' +
      '<button type="button" class="tool-btn" data-bm-close>Закрыть</button>' +
      "</div>" +
      '<div class="modal-body">' +
      '<p class="meta-line" id="bm-meta" style="margin:0 0 12px;"></p>' +
      '<label for="bm-note-input" style="display:block;font-size:0.84rem;color:var(--text-secondary);margin-bottom:6px;">Личная заметка (необязательно)</label>' +
      '<textarea id="bm-note-input" placeholder="Мысль о сцене, цитата или наблюдение…"></textarea>' +
      "</div>" +
      '<div class="modal-foot">' +
      '<button type="button" class="btn btn--ghost" id="bm-delete-btn">Удалить закладку</button>' +
      '<button type="button" class="btn btn--primary" id="bm-save-btn">Сохранить</button>' +
      "</div>" +
      "</div>";
    document.body.appendChild(modal);

    var activeItem = null;
    var noteInput = modal.querySelector("#bm-note-input");
    var metaEl = modal.querySelector("#bm-meta");
    var delBtn = modal.querySelector("#bm-delete-btn");

    function close() {
      modal.classList.remove("is-open");
      activeItem = null;
    }

    modal.querySelector("[data-bm-close]").addEventListener("click", close);
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) close();
    });

    modal.querySelector("#bm-save-btn").addEventListener("click", function () {
      if (!activeItem) return;
      var list = getBookmarks();
      var idx = list.findIndex(function (b) {
        return b.key === activeItem.key;
      });
      var record = {
        key: activeItem.key,
        url: activeItem.url,
        actTitle: activeItem.actTitle,
        sceneTitle: activeItem.sceneTitle,
        note: noteInput.value.trim(),
        savedAt: new Date().toISOString(),
      };
      if (idx >= 0) {
        list[idx] = record;
      } else {
        list.unshift(record);
      }
      saveBookmarks(list);
      syncBookmarkButtons();
      close();
      showToast("Закладка сохранена");
    });

    delBtn.addEventListener("click", function () {
      if (!activeItem) return;
      var list = getBookmarks().filter(function (b) {
        return b.key !== activeItem.key;
      });
      saveBookmarks(list);
      syncBookmarkButtons();
      close();
      showToast("Закладка удалена");
    });

    document.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-bookmark-key]");
      if (!btn) return;
      var key = btn.getAttribute("data-bookmark-key");
      var existing = getBookmarks().find(function (b) {
        return b.key === key;
      });
      activeItem = {
        key: key,
        url: btn.getAttribute("data-bookmark-url") || window.location.pathname.split("/").pop(),
        actTitle: btn.getAttribute("data-bookmark-act") || "",
        sceneTitle: btn.getAttribute("data-bookmark-scene") || "",
      };
      metaEl.textContent = activeItem.actTitle + " · " + activeItem.sceneTitle;
      noteInput.value = existing ? existing.note || "" : "";
      delBtn.style.display = existing ? "inline-flex" : "none";
      modal.classList.add("is-open");
      noteInput.focus();
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && modal.classList.contains("is-open")) {
        close();
      }
    });

    syncBookmarkButtons();
  }

  /* ----------------------------------------------------------------------
     Search Engine (shared between Quick Search modal and search.html)
     ---------------------------------------------------------------------- */
  function highlightText(text, query) {
    var safe = escapeHtml(text);
    if (!query) return safe;
    var terms = query
      .trim()
      .split(/\s+/)
      .filter(function (t) {
        return t.length >= 2;
      })
      .map(function (t) {
        return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      });
    if (!terms.length) return safe;
    var re = new RegExp("(" + terms.join("|") + ")", "gi");
    return safe.replace(re, "<mark>$1</mark>");
  }

  function makeSnippet(text, query) {
    if (!query) return text.slice(0, 175) + (text.length > 175 ? "…" : "");
    var low = text.toLowerCase();
    var q = query.trim().toLowerCase().split(/\s+/)[0] || "";
    var idx = q ? low.indexOf(q) : -1;
    if (idx === -1) return text.slice(0, 175) + (text.length > 175 ? "…" : "");
    var start = Math.max(0, idx - 60);
    var end = Math.min(text.length, idx + q.length + 115);
    var prefix = start > 0 ? "…" : "";
    var suffix = end < text.length ? "…" : "";
    return prefix + text.slice(start, end) + suffix;
  }

  function runSearch(query, section) {
    var index = window.SCHILLER_SEARCH_INDEX || [];
    var q = (query || "").trim().toLowerCase();
    var tokens = q.split(/\s+/).filter(Boolean);
    var results = [];

    index.forEach(function (entry) {
      if (section && section !== "all" && entry.section !== section) return;
      if (!tokens.length) return;
      var hayTitle = (entry.title || "").toLowerCase();
      var hayMeta = (entry.meta || "").toLowerCase();
      var hayText = (entry.text || "").toLowerCase();
      var score = 0;
      var matchedAll = true;
      tokens.forEach(function (t) {
        var inTitle = hayTitle.indexOf(t) !== -1;
        var inMeta = hayMeta.indexOf(t) !== -1;
        var inText = hayText.indexOf(t) !== -1;
        if (!inTitle && !inMeta && !inText) {
          matchedAll = false;
        } else {
          if (inTitle) score += 8;
          if (inMeta) score += 4;
          if (inText) score += 2;
        }
      });
      if (matchedAll) {
        results.push({ entry: entry, score: score });
      }
    });

    results.sort(function (a, b) {
      return b.score - a.score;
    });
    return results.map(function (r) {
      return r.entry;
    });
  }

  function initQuickSearchModal() {
    var modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.id = "quick-search-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Быстрый поиск по изданию");
    modal.innerHTML =
      '<div class="modal-panel">' +
      '<div class="modal-head">' +
      '<h2 class="modal-title">Поиск по изданию</h2>' +
      '<button type="button" class="tool-btn" data-qs-close>Закрыть</button>' +
      "</div>" +
      '<div class="modal-body">' +
      '<form id="qs-form" style="display:flex;gap:10px;margin-bottom:16px;">' +
      '<input id="qs-input" type="search" class="input-field" style="max-width:none;flex:1;" placeholder="Имя, явление, событие, слово… (Esc — закрыть)" autocomplete="off" />' +
      '<button type="submit" class="btn btn--primary">Найти</button>' +
      "</form>" +
      '<div id="qs-results"></div>' +
      "</div>" +
      '<div class="modal-foot" style="justify-content:space-between;align-items:center;">' +
      '<span style="font-size:0.78rem;color:var(--text-muted);">Клавиша «/» открывает поиск с любой страницы</span>' +
      '<a href="search.html" class="btn btn--ghost btn--sm" id="qs-full-link">Расширенный поиск</a>' +
      "</div>" +
      "</div>";
    document.body.appendChild(modal);

    var input = modal.querySelector("#qs-input");
    var resultsEl = modal.querySelector("#qs-results");
    var fullLink = modal.querySelector("#qs-full-link");

    function renderQuick(q) {
      fullLink.href = q ? "search.html?q=" + encodeURIComponent(q) : "search.html";
      if (!q.trim()) {
        resultsEl.innerHTML =
          '<p style="font-size:0.86rem;color:var(--text-muted);margin:0;">Попробуйте: <em>Мортимер</em>, <em>Фотерингей</em>, <em>приговор</em>, <em>Дэвисон</em>, <em>парк</em>, <em>исповедь</em>.</p>';
        return;
      }
      var hits = runSearch(q, "all").slice(0, 8);
      if (!hits.length) {
        resultsEl.innerHTML = '<p style="font-size:0.9rem;color:var(--text-secondary);margin:0;">По запросу ничего не найдено.</p>';
        return;
      }
      resultsEl.innerHTML = hits
        .map(function (item) {
          var snippet = makeSnippet(item.text, q);
          return (
            '<a class="search-result" href="' +
            escapeHtml(item.url) +
            '">' +
            '<div class="meta-line"><span>' +
            escapeHtml(item.sectionLabel) +
            '</span><span class="meta-sep">·</span><span>' +
            escapeHtml(item.meta) +
            "</span></div>" +
            '<div class="search-result__title">' +
            highlightText(item.title, q) +
            "</div>" +
            '<p class="search-result__snippet">' +
            highlightText(snippet, q) +
            "</p>" +
            "</a>"
          );
        })
        .join("");
    }

    function openModal() {
      modal.classList.add("is-open");
      renderQuick(input.value);
      window.setTimeout(function () {
        input.focus();
      }, 20);
    }

    function closeModal() {
      modal.classList.remove("is-open");
    }

    modal.querySelector("[data-qs-close]").addEventListener("click", closeModal);
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) closeModal();
    });
    input.addEventListener("input", function () {
      renderQuick(input.value);
    });
    modal.querySelector("#qs-form").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var q = input.value.trim();
      if (q) {
        window.location.href = "search.html?q=" + encodeURIComponent(q);
      }
    });

    document.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-open-search]")) {
        ev.preventDefault();
        openModal();
      }
    });

    document.addEventListener("keydown", function (ev) {
      var tag = (ev.target && ev.target.tagName) || "";
      var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (ev.target && ev.target.isContentEditable);

      if (ev.key === "/" && !typing && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        var pageSearch = document.getElementById("page-search-input");
        if (pageSearch) {
          ev.preventDefault();
          pageSearch.focus();
        } else {
          ev.preventDefault();
          openModal();
        }
      } else if (ev.key === "Escape" && modal.classList.contains("is-open")) {
        closeModal();
      } else if ((ev.key === "f" || ev.key === "F" || ev.key === "а" || ev.key === "А") && !typing && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        if (document.body.getAttribute("data-act-id")) {
          toggleFocusMode();
        }
      } else if (ev.altKey && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) {
        var curId = document.body.getAttribute("data-act-id");
        if (!curId) return;
        var idx = ACTS_ORDER.findIndex(function (a) {
          return a.id === curId;
        });
        if (idx === -1) return;
        var nextIdx = ev.key === "ArrowRight" ? idx + 1 : idx - 1;
        if (nextIdx >= 0 && nextIdx < ACTS_ORDER.length) {
          window.location.href = ACTS_ORDER[nextIdx].url;
        }
      }
    });
  }

  /* ----------------------------------------------------------------------
     Page-Specific Initializers
     ---------------------------------------------------------------------- */
  function initIndexPage() {
    var banner = document.getElementById("resume-banner");
    var last = readJSON(KEYS.lastRead, null);
    if (banner && last && last.url) {
      banner.classList.add("is-visible");
      var titleEl = document.getElementById("resume-title");
      var linkEl = document.getElementById("resume-link");
      var metaEl = document.getElementById("resume-meta");
      if (titleEl) titleEl.textContent = last.actTitle + (last.sceneTitle ? " — " + last.sceneTitle : "");
      if (metaEl) metaEl.textContent = "Прочитано около " + (last.pct || 0) + "% действия";
      if (linkEl) linkEl.href = last.url;
    }

    var progressMap = readJSON(KEYS.progress, {});
    document.querySelectorAll("[data-act-progress]").forEach(function (el) {
      var id = el.getAttribute("data-act-progress");
      var pct = progressMap[id] || 0;
      if (pct > 0) {
        el.textContent = " · прочитано " + pct + "%";
      }
    });
  }

  function initFilterablePage(itemSelector, filterAttr, searchInputId) {
    var items = Array.prototype.slice.call(document.querySelectorAll(itemSelector));
    var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
    var searchInput = searchInputId ? document.getElementById(searchInputId) : null;
    var emptyEl = document.getElementById("filter-empty");
    var activeFilter = "all";

    function apply() {
      var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
      var visible = 0;
      items.forEach(function (el) {
        var cat = (el.getAttribute(filterAttr) || "").split(",");
        var matchCat = activeFilter === "all" || cat.indexOf(activeFilter) !== -1;
        var matchText = !q || el.textContent.toLowerCase().indexOf(q) !== -1;
        var show = matchCat && matchText;
        el.classList.toggle("is-hidden", !show);
        if (show) visible++;
      });
      if (emptyEl) {
        emptyEl.style.display = visible === 0 ? "block" : "none";
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeFilter = tab.getAttribute("data-filter") || "all";
        tabs.forEach(function (t) {
          t.classList.toggle("is-active", t === tab);
          t.setAttribute("aria-pressed", t === tab ? "true" : "false");
        });
        apply();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", apply);
    }

    document.addEventListener("click", function (ev) {
      var copyBtn = ev.target.closest("[data-copy-quote]");
      if (!copyBtn) return;
      var text = copyBtn.getAttribute("data-copy-quote") || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          showToast("Цитата скопирована");
        });
      } else {
        showToast("Выделите текст для копирования");
      }
    });
  }

  function initSearchPage() {
    var input = document.getElementById("page-search-input");
    var form = document.getElementById("page-search-form");
    var resultsEl = document.getElementById("page-search-results");
    var countEl = document.getElementById("page-search-count");
    var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-search-section]"));
    if (!input || !resultsEl) return;

    var activeSection = "all";
    var params = new URLSearchParams(window.location.search);
    var initialQ = params.get("q") || "";
    input.value = initialQ;

    function render() {
      var q = input.value.trim();
      if (!q) {
        if (countEl) countEl.textContent = "Введите слово, имя персонажа или название события.";
        resultsEl.innerHTML =
          '<div class="empty-state"><h2>Поиск по всему изданию</h2><p>Индекс охватывает все 52 явления пяти действий, список действующих лиц, хронологию, исторический разбор, избранные реплики и словарь примечаний.</p></div>';
        return;
      }
      var hits = runSearch(q, activeSection);
      if (countEl) {
        countEl.textContent = "Найдено совпадений: " + hits.length;
      }
      if (!hits.length) {
        resultsEl.innerHTML =
          '<div class="empty-state"><h2>Ничего не найдено</h2><p>Попробуйте изменить запрос или выбрать раздел «Все разделы».</p></div>';
        return;
      }
      resultsEl.innerHTML = hits
        .map(function (item) {
          var snippet = makeSnippet(item.text, q);
          return (
            '<a class="search-result" href="' +
            escapeHtml(item.url) +
            '">' +
            '<div class="meta-line"><span>' +
            escapeHtml(item.sectionLabel) +
            '</span><span class="meta-sep">·</span><span>' +
            escapeHtml(item.meta) +
            "</span></div>" +
            '<div class="search-result__title">' +
            highlightText(item.title, q) +
            "</div>" +
            '<p class="search-result__snippet">' +
            highlightText(snippet, q) +
            "</p>" +
            "</a>"
          );
        })
        .join("");
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeSection = tab.getAttribute("data-search-section") || "all";
        tabs.forEach(function (t) {
          t.classList.toggle("is-active", t === tab);
        });
        render();
      });
    });

    input.addEventListener("input", render);
    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        render();
      });
    }
    render();
  }

  function initBookmarksPage() {
    var progressGrid = document.getElementById("progress-overview");
    var listEl = document.getElementById("bookmarks-list");
    var exportBtn = document.getElementById("export-bookmarks-btn");
    var clearBtn = document.getElementById("clear-bookmarks-btn");

    if (progressGrid) {
      var map = readJSON(KEYS.progress, {});
      progressGrid.innerHTML = ACTS_ORDER.map(function (act) {
        var pct = map[act.id] || 0;
        return (
          '<a class="progress-card" href="' +
          act.url +
          '">' +
          '<div style="font-size:0.78rem;color:var(--text-muted);">' +
          escapeHtml(act.subtitle) +
          "</div>" +
          '<div style="font-family:var(--font-display);font-size:1.25rem;font-weight:500;">' +
          escapeHtml(act.title) +
          "</div>" +
          '<div class="progress-card__bar"><div class="progress-card__fill" style="width:' +
          pct +
          '%;"></div></div>' +
          '<div class="tabular" style="font-size:0.78rem;color:var(--text-muted);">' +
          pct +
          "% прочитано</div>" +
          "</a>"
        );
      }).join("");
    }

    function renderList() {
      if (!listEl) return;
      var items = getBookmarks();
      if (!items.length) {
        listEl.innerHTML =
          '<div class="empty-state"><h2>Закладок пока нет</h2><p>Нажмите «В закладки» рядом с любым явлением в тексте трагедии, чтобы сохранить место и оставить личную заметку.</p><p style="margin-top:18px;"><a class="btn btn--primary" href="act-1.html">Открыть Действие I</a></p></div>';
        return;
      }
      listEl.innerHTML = items
        .map(function (b, idx) {
          var dateStr = b.savedAt
            ? new Date(b.savedAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })
            : "";
          return (
            '<article class="bookmark-card">' +
            '<div class="meta-line"><span>' +
            escapeHtml(b.actTitle) +
            '</span><span class="meta-sep">·</span><span>' +
            escapeHtml(dateStr) +
            "</span></div>" +
            '<h2 style="font-family:var(--font-display);font-size:1.55rem;font-weight:500;margin:0;"><a href="' +
            escapeHtml(b.url) +
            '">' +
            escapeHtml(b.sceneTitle) +
            "</a></h2>" +
            (b.note ? '<div class="bookmark-card__note">' + escapeHtml(b.note) + "</div>" : "") +
            '<div style="display:flex;gap:10px;margin-top:6px;">' +
            '<a class="btn btn--sm" href="' +
            escapeHtml(b.url) +
            '">Перейти к сцене</a>' +
            '<button type="button" class="btn btn--ghost btn--sm" data-remove-bm="' +
            idx +
            '">Удалить</button>' +
            "</div>" +
            "</article>"
          );
        })
        .join("");
    }

    if (listEl) {
      listEl.addEventListener("click", function (ev) {
        var rm = ev.target.closest("[data-remove-bm]");
        if (!rm) return;
        var idx = Number(rm.getAttribute("data-remove-bm"));
        var items = getBookmarks();
        items.splice(idx, 1);
        saveBookmarks(items);
        renderList();
        showToast("Закладка удалена");
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener("click", function () {
        var items = getBookmarks();
        if (!items.length) {
          showToast("Нет закладок для выгрузки");
          return;
        }
        var lines = ["Фридрих Шиллер — «Мария Стюарт»", "Личные закладки и заметки читателя", ""];
        items.forEach(function (b, i) {
          lines.push(i + 1 + ". " + b.actTitle + " — " + b.sceneTitle);
          if (b.note) lines.push("   Заметка: " + b.note);
          lines.push("");
        });
        var blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "mariya-stuart-zakladki.txt";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("Файл сохранён");
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        saveBookmarks([]);
        renderList();
        showToast("Список закладок очищен");
      });
    }

    renderList();
  }

  /* ----------------------------------------------------------------------
     Boot
     ---------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    initPreferences();
    initDrawers();
    initProgress();
    initFootnotes();
    initBookmarkModal();
    initQuickSearchModal();

    var page = document.body.getAttribute("data-page");
    if (page === "index") initIndexPage();
    if (page === "characters") initFilterablePage(".character-card", "data-faction", "char-search");
    if (page === "chronology") initFilterablePage(".timeline-item", "data-period", null);
    if (page === "quotes") initFilterablePage(".quote-card", "data-speaker", "quote-search");
    if (page === "notes") initFilterablePage(".glossary-item", "data-cat", "notes-search");
    if (page === "search") initSearchPage();
    if (page === "bookmarks") initBookmarksPage();
  });
})();
