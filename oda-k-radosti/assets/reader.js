/* Управление чтением: темы, шрифт, оригинал, закладки, прогресс, фильтры и навигация */
(function () {
  "use strict";

  const KEYS = {
    theme: "schiller_reader_theme",
    size: "schiller_reader_size",
    showOriginal: "schiller_show_original",
    bookmarks: "schiller_reader_bookmarks",
    read: "schiller_reader_read"
  };

  const DEFAULT_SIZE = 18.5;
  const MIN_SIZE = 15;
  const MAX_SIZE = 24;
  const STEP_SIZE = 1.5;

  function storageGet(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function storageSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {}
  }

  function getJson(key, fallback) {
    try {
      const raw = storageGet(key, null);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function setJson(key, val) {
    storageSet(key, JSON.stringify(val));
  }

  function showToast(message) {
    let el = document.getElementById("reader-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "reader-toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("visible");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      el.classList.remove("visible");
    }, 2200);
  }

  function applyTheme(theme) {
    const allowed = ["paper", "sepia", "night"];
    const next = allowed.includes(theme) ? theme : "paper";
    document.documentElement.setAttribute("data-theme", next);
    storageSet(KEYS.theme, next);
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-set-theme") === next);
    });
  }

  function applySize(size) {
    const clamped = Math.max(MIN_SIZE, Math.min(MAX_SIZE, Number(size) || DEFAULT_SIZE));
    document.documentElement.style.setProperty("--read-size", clamped + "px");
    storageSet(KEYS.size, String(clamped));
  }

  function initScrollProgress() {
    const bar = document.getElementById("progress-fill");
    const backBtn = document.getElementById("back-to-top");

    function update() {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      if (bar) {
        bar.style.width = Math.max(0, Math.min(100, (scrollTop / maxScroll) * 100)).toFixed(1) + "%";
      }
      if (backBtn) {
        backBtn.classList.toggle("visible", scrollTop > 360);
      }
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();

    if (backBtn) {
      backBtn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  function initOriginalToggle() {
    const grid = document.getElementById("verse-grid");
    const panelDe = document.getElementById("panel-de");
    const btn = document.getElementById("btn-toggle-original");
    if (!grid || !panelDe || !btn) return;

    function apply(show) {
      grid.classList.toggle("show-original", show);
      panelDe.classList.toggle("is-hidden", !show);
      btn.classList.toggle("active", show);
      btn.textContent = show ? "Скрыть оригинал (нем.)" : "Показать оригинал (нем.)";
      storageSet(KEYS.showOriginal, show ? "1" : "0");
    }

    apply(storageGet(KEYS.showOriginal, "1") === "1");

    btn.addEventListener("click", function () {
      const cur = storageGet(KEYS.showOriginal, "1") === "1";
      apply(!cur);
    });
  }

  function initPageActions() {
    const root = document.querySelector("[data-page-id]");
    if (!root) return;

    const pageId = root.getAttribute("data-page-id");
    const pageTitle = root.getAttribute("data-page-title") || document.title;
    const pageHref = "stanzas/" + pageId + ".html";

    const bmBtn = document.getElementById("btn-bookmark");
    const readBtn = document.getElementById("btn-mark-read");

    function syncBm() {
      if (!bmBtn) return;
      const list = getJson(KEYS.bookmarks, []);
      const exists = list.some(function (x) { return x.id === pageId; });
      bmBtn.classList.toggle("active", exists);
      bmBtn.textContent = exists ? "★ В закладках" : "☆ В закладки";
    }

    function syncRead() {
      if (!readBtn) return;
      const readList = getJson(KEYS.read, []);
      const isRead = readList.includes(pageId);
      readBtn.classList.toggle("active-read", isRead);
      readBtn.textContent = isRead ? "✓ Прочитано" : "Отметить прочитанной";
    }

    if (bmBtn) {
      bmBtn.addEventListener("click", function () {
        const list = getJson(KEYS.bookmarks, []);
        const idx = list.findIndex(function (x) { return x.id === pageId; });
        if (idx >= 0) {
          list.splice(idx, 1);
          setJson(KEYS.bookmarks, list);
          showToast("Закладка удалена");
        } else {
          list.unshift({ id: pageId, title: pageTitle, href: pageHref });
          setJson(KEYS.bookmarks, list);
          showToast("Добавлено в закладки");
        }
        syncBm();
      });
    }

    if (readBtn) {
      readBtn.addEventListener("click", function () {
        const readList = getJson(KEYS.read, []);
        const idx = readList.indexOf(pageId);
        if (idx >= 0) {
          readList.splice(idx, 1);
          setJson(KEYS.read, readList);
          showToast("Отметка снята");
        } else {
          readList.push(pageId);
          setJson(KEYS.read, readList);
          showToast("Отмечено как прочитанное");
        }
        syncRead();
      });
    }

    syncBm();
    syncRead();
  }

  function initKeyboardNav() {
    const prev = document.getElementById("nav-prev-page");
    const next = document.getElementById("nav-next-page");
    if (!prev && !next) return;

    document.addEventListener("keydown", function (e) {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "ArrowLeft" && prev) {
        window.location.href = prev.getAttribute("href");
      } else if (e.key === "ArrowRight" && next) {
        window.location.href = next.getAttribute("href");
      }
    });
  }

  function initIndexPage() {
    const tocList = document.getElementById("toc-list");
    if (!tocList) return;

    const cards = Array.from(tocList.querySelectorAll(".toc-card"));
    const readList = getJson(KEYS.read, []);

    let readCount = 0;
    cards.forEach(function (card) {
      if (readList.includes(card.getAttribute("data-id"))) {
        card.classList.add("is-read");
        readCount += 1;
      }
    });

    const summaryText = document.getElementById("reading-summary-text");
    const summaryFill = document.getElementById("reading-summary-fill");
    if (summaryText) {
      summaryText.textContent = "Прочитано: " + readCount + " из " + cards.length;
    }
    if (summaryFill && cards.length > 0) {
      summaryFill.style.width = ((readCount / cards.length) * 100).toFixed(1) + "%";
    }

    function renderBookmarks() {
      const box = document.getElementById("bookmarks-container");
      if (!box) return;
      const list = getJson(KEYS.bookmarks, []);
      if (!list.length) {
        box.innerHTML = '<p class="bookmarks-empty">Пока нет закладок. Откройте любую строфу или послесловие и нажмите «В закладки».</p>';
        return;
      }
      const ul = document.createElement("ul");
      ul.className = "bookmarks-list";
      list.forEach(function (item) {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = item.href;
        a.textContent = item.title;

        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "bookmark-remove";
        rm.textContent = "Убрать";
        rm.addEventListener("click", function () {
          setJson(KEYS.bookmarks, getJson(KEYS.bookmarks, []).filter(function (x) { return x.id !== item.id; }));
          renderBookmarks();
          showToast("Закладка удалена");
        });

        li.appendChild(a);
        li.appendChild(rm);
        ul.appendChild(li);
      });
      box.innerHTML = "";
      box.appendChild(ul);
    }

    renderBookmarks();

    let activeCat = "all";
    let term = "";
    const searchInput = document.getElementById("toc-search");
    const countEl = document.getElementById("toc-visible-count");
    let emptyEl = null;

    function applyFilters() {
      const q = term.trim().toLowerCase();
      let visible = 0;

      cards.forEach(function (card) {
        const cat = card.getAttribute("data-category") || "";
        const txt = (card.getAttribute("data-search") || card.textContent || "").toLowerCase();
        const show = (activeCat === "all" || cat === activeCat) && (!q || txt.includes(q));
        card.closest("li").style.display = show ? "" : "none";
        if (show) visible += 1;
      });

      if (countEl) {
        countEl.textContent = visible + " из " + cards.length;
      }

      if (visible === 0) {
        if (!emptyEl) {
          emptyEl = document.createElement("li");
          emptyEl.className = "empty-msg";
          emptyEl.textContent = "По вашему запросу ничего не найдено.";
          tocList.appendChild(emptyEl);
        }
        emptyEl.style.display = "";
      } else if (emptyEl) {
        emptyEl.style.display = "none";
      }
    }

    document.querySelectorAll("[data-filter]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeCat = tab.getAttribute("data-filter");
        document.querySelectorAll("[data-filter]").forEach(function (t) {
          t.classList.toggle("active", t === tab);
        });
        applyFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        term = searchInput.value;
        applyFilters();
      });
    }

    applyFilters();
  }

  function initGlossaryFilter() {
    const grid = document.getElementById("glossary-grid");
    if (!grid) return;

    const cards = Array.from(grid.querySelectorAll(".glossary-card"));
    const searchInput = document.getElementById("glossary-search");
    let activeKind = "all";
    let term = "";

    function update() {
      const q = term.trim().toLowerCase();
      cards.forEach(function (card) {
        const kind = card.getAttribute("data-kind") || "";
        const show = (activeKind === "all" || kind === activeKind) && (!q || card.textContent.toLowerCase().includes(q));
        card.style.display = show ? "" : "none";
      });
    }

    document.querySelectorAll("[data-glossary-filter]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeKind = tab.getAttribute("data-glossary-filter");
        document.querySelectorAll("[data-glossary-filter]").forEach(function (t) {
          t.classList.toggle("active", t === tab);
        });
        update();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        term = searchInput.value;
        update();
      });
    }
  }

  applyTheme(storageGet(KEYS.theme, "paper"));
  applySize(storageGet(KEYS.size, DEFAULT_SIZE));

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-set-theme"));
      });
    });

    const dec = document.getElementById("font-dec");
    const inc = document.getElementById("font-inc");
    if (dec) {
      dec.addEventListener("click", function () {
        applySize(Number(storageGet(KEYS.size, DEFAULT_SIZE)) - STEP_SIZE);
      });
    }
    if (inc) {
      inc.addEventListener("click", function () {
        applySize(Number(storageGet(KEYS.size, DEFAULT_SIZE)) + STEP_SIZE);
      });
    }

    initScrollProgress();
    initOriginalToggle();
    initPageActions();
    initKeyboardNav();
    initIndexPage();
    initGlossaryFilter();
  });
})();
