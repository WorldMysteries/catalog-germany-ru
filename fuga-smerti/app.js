/* ==========================================================================
   Пауль Целан · Фуга смерти — клиентская логика чтения
   Темы, масштаб шрифта, закладки, прогресс, фильтры, партитура голосов
   ========================================================================== */

(function () {
  "use strict";

  var KEYS = {
    theme: "celan_fuga_theme",
    scale: "celan_fuga_scale",
    bookmarks: "celan_fuga_bookmarks"
  };

  function safeGet(key, fallback) {
    try {
      var val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      /* локальное хранилище недоступно */
    }
  }

  function readBookmarks() {
    try {
      var raw = safeGet(KEYS.bookmarks, "[]");
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveBookmarks(list) {
    safeSet(KEYS.bookmarks, JSON.stringify(list));
  }

  var toastTimer = null;
  function showToast(message) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-visible");
    }, 2200);
  }

  /* Темы оформления */
  function applyTheme(theme) {
    var allowed = ["paper", "sepia", "night"];
    var next = allowed.indexOf(theme) !== -1 ? theme : "paper";
    document.documentElement.setAttribute("data-theme", next);
    safeSet(KEYS.theme, next);
    var btns = document.querySelectorAll("[data-set-theme]");
    btns.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-theme") === next);
    });
  }

  /* Размер шрифта */
  var MIN_SCALE = 0.85;
  var MAX_SCALE = 1.35;
  var STEP_SCALE = 0.08;

  function applyScale(scale) {
    var num = parseFloat(scale);
    if (isNaN(num)) num = 1;
    num = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Math.round(num * 100) / 100));
    document.documentElement.style.setProperty("--read-scale", String(num));
    safeSet(KEYS.scale, String(num));
  }

  /* Прогресс чтения */
  function updateProgress() {
    var fill = document.getElementById("progressFill");
    if (!fill) return;
    var doc = document.documentElement;
    var scrollTop = window.scrollY || doc.scrollTop || 0;
    var scrollHeight = Math.max(doc.scrollHeight - doc.clientHeight, 0);
    var pct = scrollHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)) : 0;
    fill.style.width = pct.toFixed(1) + "%";
  }

  /* Кнопка закладки на странице главы */
  function syncBookmarkButton() {
    var btn = document.getElementById("bookmarkToggle");
    if (!btn) return;
    var pageId = btn.getAttribute("data-page-id");
    var list = readBookmarks();
    var saved = list.some(function (item) {
      return item.id === pageId;
    });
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
      var idx = list.findIndex(function (item) {
        return item.id === id;
      });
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

  /* Список закладок на главной странице */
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
        var next = readBookmarks().filter(function (b) {
          return b.id !== item.id;
        });
        saveBookmarks(next);
        renderBookmarksPanel();
        showToast("Закладка удалена");
      });
      li.appendChild(a);
      li.appendChild(rm);
      listEl.appendChild(li);
    });
  }

  /* Фильтр оглавления на главной */
  function initTocFilters() {
    var buttons = document.querySelectorAll("[data-toc-filter]");
    if (!buttons.length) return;
    var groups = document.querySelectorAll("[data-toc-group]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var filter = btn.getAttribute("data-toc-filter");
        buttons.forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        groups.forEach(function (group) {
          var gType = group.getAttribute("data-toc-group");
          var show = filter === "all" || filter === gType;
          group.hidden = !show;
        });
      });
    });
  }

  /* Поиск и фильтр по словарю мотивов */
  function initGlossary() {
    var input = document.getElementById("glossarySearch");
    var tabs = document.querySelectorAll("[data-motif-filter]");
    var cards = document.querySelectorAll("[data-motif-cat]");
    var empty = document.getElementById("glossaryEmpty");
    if (!cards.length) return;

    var activeCat = "all";

    function applyFilter() {
      var q = input ? input.value.trim().toLowerCase() : "";
      var visibleCount = 0;
      cards.forEach(function (card) {
        var cat = card.getAttribute("data-motif-cat");
        var text = card.textContent.toLowerCase();
        var catOk = activeCat === "all" || cat === activeCat;
        var qOk = !q || text.indexOf(q) !== -1;
        var show = catOk && qOk;
        card.hidden = !show;
        if (show) visibleCount += 1;
      });
      if (empty) {
        empty.hidden = visibleCount > 0;
      }
    }

    if (input) {
      input.addEventListener("input", applyFilter);
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeCat = tab.getAttribute("data-motif-filter");
        tabs.forEach(function (t) {
          t.classList.toggle("is-active", t === tab);
        });
        applyFilter();
      });
    });
  }

  /* Интерактивная подсветка голосов фуги */
  function initVoiceScore() {
    var btns = document.querySelectorAll("[data-voice]");
    var chips = document.querySelectorAll("[data-chip-voice]");
    if (!btns.length || !chips.length) return;

    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-voice");
        btns.forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        chips.forEach(function (chip) {
          var v = chip.getAttribute("data-chip-voice");
          chip.classList.toggle("is-dimmed", target !== "all" && v !== target);
        });
      });
    });
  }

  /* Копирование цитат */
  function initCopyQuotes() {
    var btns = document.querySelectorAll("[data-copy-quote]");
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var card = btn.closest(".quote-card");
        if (!card) return;
        var bq = card.querySelector("blockquote");
        var orig = card.querySelector(".quote-orig");
        var text = bq ? bq.textContent.trim() : "";
        if (orig) {
          text += "\n" + orig.textContent.trim();
        }
        text += "\n— Пауль Целан, «Фуга смерти»";

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast("Цитата скопирована");
          }).catch(function () {
            fallbackCopy(text);
          });
        } else {
          fallbackCopy(text);
        }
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
    try {
      document.execCommand("copy");
      showToast("Цитата скопирована");
    } catch (e) {
      showToast("Не удалось скопировать");
    }
    document.body.removeChild(ta);
  }

  /* Клавиши ← / → для перелистывания глав */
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

  /* Инициализация */
  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(safeGet(KEYS.theme, "paper"));
    applyScale(safeGet(KEYS.scale, "1"));

    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-set-theme"));
      });
    });

    var dec = document.getElementById("fontDec");
    var inc = document.getElementById("fontInc");
    if (dec) {
      dec.addEventListener("click", function () {
        applyScale(parseFloat(safeGet(KEYS.scale, "1")) - STEP_SCALE);
      });
    }
    if (inc) {
      inc.addEventListener("click", function () {
        applyScale(parseFloat(safeGet(KEYS.scale, "1")) + STEP_SCALE);
      });
    }

    initBookmarkButton();
    renderBookmarksPanel();
    initTocFilters();
    initGlossary();
    initVoiceScore();
    initCopyQuotes();
    initKeyboardNav();
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
  });
})();
