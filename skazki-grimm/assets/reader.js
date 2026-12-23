/* Управление чтением: темы, размер шрифта, закладки, прогресс, фильтры и навигация */
(function () {
  "use strict";

  const KEYS = {
    theme: "grimm_reader_theme",
    size: "grimm_reader_size",
    bookmarks: "grimm_reader_bookmarks",
    read: "grimm_reader_read"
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

  /* Темы оформления */
  function applyTheme(theme) {
    const allowed = ["paper", "sepia", "night"];
    const next = allowed.includes(theme) ? theme : "paper";
    document.documentElement.setAttribute("data-theme", next);
    storageSet(KEYS.theme, next);
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-set-theme") === next);
    });
  }

  /* Размер шрифта */
  function applySize(size) {
    const clamped = Math.max(MIN_SIZE, Math.min(MAX_SIZE, Number(size) || DEFAULT_SIZE));
    document.documentElement.style.setProperty("--read-size", clamped + "px");
    storageSet(KEYS.size, String(clamped));
  }

  /* Прогресс прокрутки на странице сказки */
  function initScrollProgress() {
    const bar = document.getElementById("progress-fill");
    const backBtn = document.getElementById("back-to-top");

    function update() {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      if (bar) {
        const pct = Math.max(0, Math.min(100, (scrollTop / maxScroll) * 100));
        bar.style.width = pct.toFixed(1) + "%";
      }
      if (backBtn) {
        backBtn.classList.toggle("visible", scrollTop > 380);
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

  /* Закладки и прочитанные сказки на странице сказки */
  function initTaleActions() {
    const root = document.querySelector("[data-tale-id]");
    if (!root) return;

    const taleId = root.getAttribute("data-tale-id");
    const taleTitle = root.getAttribute("data-tale-title") || document.title;
    const taleHref = "tales/" + taleId + ".html";

    const bmBtn = document.getElementById("btn-bookmark");
    const readBtn = document.getElementById("btn-mark-read");

    function syncBookmarkBtn() {
      if (!bmBtn) return;
      const list = getJson(KEYS.bookmarks, []);
      const exists = list.some(function (item) { return item.id === taleId; });
      bmBtn.classList.toggle("active", exists);
      bmBtn.textContent = exists ? "★ В закладках" : "☆ В закладки";
    }

    function syncReadBtn() {
      if (!readBtn) return;
      const readList = getJson(KEYS.read, []);
      const isRead = readList.includes(taleId);
      readBtn.classList.toggle("active-read", isRead);
      readBtn.textContent = isRead ? "✓ Прочитано" : "Отметить прочитанной";
    }

    if (bmBtn) {
      bmBtn.addEventListener("click", function () {
        const list = getJson(KEYS.bookmarks, []);
        const idx = list.findIndex(function (item) { return item.id === taleId; });
        if (idx >= 0) {
          list.splice(idx, 1);
          setJson(KEYS.bookmarks, list);
          showToast("Закладка удалена");
        } else {
          list.unshift({ id: taleId, title: taleTitle, href: taleHref });
          setJson(KEYS.bookmarks, list);
          showToast("Сказка добавлена в закладки");
        }
        syncBookmarkBtn();
      });
    }

    if (readBtn) {
      readBtn.addEventListener("click", function () {
        const readList = getJson(KEYS.read, []);
        const idx = readList.indexOf(taleId);
        if (idx >= 0) {
          readList.splice(idx, 1);
          setJson(KEYS.read, readList);
          showToast("Отметка о прочтении снята");
        } else {
          readList.push(taleId);
          setJson(KEYS.read, readList);
          showToast("Отмечено как прочитанное");
        }
        syncReadBtn();
      });
    }

    syncBookmarkBtn();
    syncReadBtn();
  }

  /* Навигация клавишами ← и → между сказками */
  function initKeyboardNav() {
    const prev = document.getElementById("nav-prev-tale");
    const next = document.getElementById("nav-next-tale");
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

  /* Главная страница: закладки, прогресс, фильтры, поиск */
  function initIndexPage() {
    const tocList = document.getElementById("toc-list");
    if (!tocList) return;

    const cards = Array.from(tocList.querySelectorAll(".toc-card"));
    const readList = getJson(KEYS.read, []);

    /* Проставляем отметки о прочтении */
    let readCount = 0;
    cards.forEach(function (card) {
      const id = card.getAttribute("data-id");
      if (readList.includes(id)) {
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

    /* Закладки */
    function renderBookmarks() {
      const box = document.getElementById("bookmarks-container");
      if (!box) return;
      const list = getJson(KEYS.bookmarks, []);
      if (!list.length) {
        box.innerHTML = '<p class="bookmarks-empty">Пока нет закладок. Откройте любую сказку и нажмите «В закладки».</p>';
        return;
      }
      const ul = document.createElement("ul");
      ul.className = "bookmarks-list";
      list.forEach(function (item) {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = item.href;
        link.textContent = item.title;

        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "bookmark-remove";
        rm.textContent = "Убрать";
        rm.addEventListener("click", function () {
          const updated = getJson(KEYS.bookmarks, []).filter(function (x) { return x.id !== item.id; });
          setJson(KEYS.bookmarks, updated);
          renderBookmarks();
          showToast("Закладка удалена");
        });

        li.appendChild(link);
        li.appendChild(rm);
        ul.appendChild(li);
      });
      box.innerHTML = "";
      box.appendChild(ul);
    }

    renderBookmarks();

    /* Фильтры и поиск */
    let activeCategory = "all";
    let searchTerm = "";

    const searchInput = document.getElementById("toc-search");
    const countEl = document.getElementById("toc-visible-count");
    let emptyEl = document.getElementById("toc-empty-msg");

    function applyFilters() {
      const q = searchTerm.trim().toLowerCase();
      let visible = 0;

      cards.forEach(function (card) {
        const cat = card.getAttribute("data-category") || "";
        const text = (card.getAttribute("data-search") || card.textContent || "").toLowerCase();
        const matchesCat = activeCategory === "all" || cat === activeCategory;
        const matchesSearch = !q || text.includes(q);
        const show = matchesCat && matchesSearch;
        card.closest("li").style.display = show ? "" : "none";
        if (show) visible += 1;
      });

      if (countEl) {
        countEl.textContent = visible + " из " + cards.length;
      }

      if (visible === 0) {
        if (!emptyEl) {
          emptyEl = document.createElement("li");
          emptyEl.id = "toc-empty-msg";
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
        activeCategory = tab.getAttribute("data-filter");
        document.querySelectorAll("[data-filter]").forEach(function (t) {
          t.classList.toggle("active", t === tab);
        });
        applyFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        searchTerm = searchInput.value;
        applyFilters();
      });
    }

    applyFilters();
  }

  /* Фильтрация на странице героев */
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
        const txt = card.textContent.toLowerCase();
        const show = (activeKind === "all" || kind === activeKind) && (!q || txt.includes(q));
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

  /* Инициализация */
  applyTheme(storageGet(KEYS.theme, "paper"));
  applySize(storageGet(KEYS.size, DEFAULT_SIZE));

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-set-theme"));
      });
    });

    const btnDec = document.getElementById("font-dec");
    const btnInc = document.getElementById("font-inc");
    if (btnDec) {
      btnDec.addEventListener("click", function () {
        const cur = Number(storageGet(KEYS.size, DEFAULT_SIZE));
        applySize(cur - STEP_SIZE);
      });
    }
    if (btnInc) {
      btnInc.addEventListener("click", function () {
        const cur = Number(storageGet(KEYS.size, DEFAULT_SIZE));
        applySize(cur + STEP_SIZE);
      });
    }

    initScrollProgress();
    initTaleActions();
    initKeyboardNav();
    initIndexPage();
    initGlossaryFilter();
  });
})();
