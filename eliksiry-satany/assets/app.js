/* ==========================================================
   «Эликсиры сатаны» — интерактивное чтение (чистый JS)
   Темы, размер шрифта, закладки, прогресс чтения, навигация
   ========================================================== */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    theme: "elixirs_theme",
    fontSize: "elixirs_font_size",
    bookmarks: "elixirs_bookmarks",
    read: "elixirs_read_pages"
  };

  const FONT_MIN = 15;
  const FONT_MAX = 26;
  const FONT_DEFAULT = 19;

  function safeGet(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value !== null ? value : fallback;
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

  function getJson(key, fallback) {
    const raw = safeGet(key, null);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function setJson(key, value) {
    safeSet(key, JSON.stringify(value));
  }

  /* ---- Темы ---- */
  function applyTheme(theme) {
    const valid = ["paper", "sepia", "night"].includes(theme) ? theme : "paper";
    document.documentElement.setAttribute("data-theme", valid);
    safeSet(STORAGE_KEYS.theme, valid);
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      const active = btn.getAttribute("data-set-theme") === valid;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  /* ---- Размер шрифта ---- */
  function applyFontSize(size) {
    const clamped = Math.max(FONT_MIN, Math.min(FONT_MAX, Number(size) || FONT_DEFAULT));
    document.documentElement.style.setProperty("--reader-font-size", clamped + "px");
    safeSet(STORAGE_KEYS.fontSize, String(clamped));
  }

  /* ---- Прогресс чтения страницы ---- */
  function initScrollProgress() {
    const bar = document.querySelector(".reading-progress__bar");
    if (!bar) return;

    function update() {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        bar.style.width = "100%";
        return;
      }
      const pct = Math.max(0, Math.min(100, (window.scrollY / docHeight) * 100));
      bar.style.width = pct.toFixed(1) + "%";
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  /* ---- Закладки ---- */
  function getBookmarks() {
    return getJson(STORAGE_KEYS.bookmarks, []);
  }

  function isBookmarked(pageId) {
    return getBookmarks().some(function (item) {
      return item.id === pageId;
    });
  }

  function toggleBookmark(pageId, title, url) {
    const list = getBookmarks();
    const index = list.findIndex(function (item) {
      return item.id === pageId;
    });
    if (index >= 0) {
      list.splice(index, 1);
    } else {
      list.unshift({
        id: pageId,
        title: title,
        url: url,
        savedAt: new Date().toLocaleDateString("ru-RU")
      });
    }
    setJson(STORAGE_KEYS.bookmarks, list);
    syncBookmarkButton();
    renderBookmarksPanel();
  }

  function syncBookmarkButton() {
    const btn = document.querySelector("[data-bookmark-btn]");
    if (!btn) return;
    const pageId = btn.getAttribute("data-page-id");
    const saved = isBookmarked(pageId);
    btn.classList.toggle("is-active", saved);
    btn.textContent = saved ? "★ В закладках" : "☆ В закладки";
    btn.setAttribute("aria-pressed", String(saved));
  }

  function renderBookmarksPanel() {
    const container = document.getElementById("bookmarks-container");
    if (!container) return;
    const list = getBookmarks();
    container.innerHTML = "";

    if (!list.length) {
      const empty = document.createElement("p");
      empty.className = "bookmarks-empty";
      empty.textContent = "Пока нет закладок. Откройте любую главу и нажмите «В закладки», чтобы вернуться к ней позже.";
      container.appendChild(empty);
      return;
    }

    const ul = document.createElement("ul");
    ul.className = "bookmarks-list";
    list.forEach(function (item) {
      const li = document.createElement("li");
      const link = document.createElement("a");
      link.href = item.url;
      link.textContent = item.title;

      const right = document.createElement("span");
      right.style.display = "inline-flex";
      right.style.alignItems = "center";
      right.style.gap = "8px";

      const date = document.createElement("span");
      date.style.fontSize = "0.78rem";
      date.style.color = "var(--text-faint)";
      date.textContent = item.savedAt || "";

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "bookmark-remove";
      remove.textContent = "Удалить";
      remove.addEventListener("click", function () {
        toggleBookmark(item.id, item.title, item.url);
      });

      right.appendChild(date);
      right.appendChild(remove);
      li.appendChild(link);
      li.appendChild(right);
      ul.appendChild(li);
    });
    container.appendChild(ul);
  }

  /* ---- Прочитанные страницы ---- */
  function getReadPages() {
    return getJson(STORAGE_KEYS.read, []);
  }

  function isRead(pageId) {
    return getReadPages().indexOf(pageId) >= 0;
  }

  function toggleRead(pageId) {
    const list = getReadPages();
    const idx = list.indexOf(pageId);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push(pageId);
    }
    setJson(STORAGE_KEYS.read, list);
    syncReadButton();
    updateBookProgress();
  }

  function syncReadButton() {
    const btn = document.querySelector("[data-read-btn]");
    if (!btn) return;
    const pageId = btn.getAttribute("data-page-id");
    const done = isRead(pageId);
    btn.classList.toggle("is-active", done);
    btn.textContent = done ? "✓ Прочитано" : "Отметить прочитанной";
    btn.setAttribute("aria-pressed", String(done));
  }

  function updateBookProgress() {
    const cards = document.querySelectorAll("[data-chapter-id]");
    if (!cards.length) return;
    const readList = getReadPages();
    let doneCount = 0;

    cards.forEach(function (card) {
      const id = card.getAttribute("data-chapter-id");
      const done = readList.indexOf(id) >= 0;
      card.classList.toggle("is-read", done);
      const badge = card.querySelector(".toc-card__badge");
      if (badge) {
        badge.textContent = done ? "✓ Прочитано" : badge.getAttribute("data-default-label") || "Глава";
      }
      if (done) doneCount += 1;
    });

    const total = cards.length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;
    const fill = document.getElementById("book-progress-fill");
    const text = document.getElementById("book-progress-text");
    if (fill) fill.style.width = pct + "%";
    if (text) text.textContent = doneCount + " из " + total + " страниц (" + pct + "%)";
  }

  /* ---- Фильтр на странице оглавления ---- */
  function initTocFilter() {
    const tabs = document.querySelectorAll("[data-filter]");
    const sections = document.querySelectorAll("[data-section-group]");
    if (!tabs.length || !sections.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        const filter = tab.getAttribute("data-filter");
        tabs.forEach(function (t) {
          t.classList.toggle("is-active", t === tab);
        });
        sections.forEach(function (section) {
          const group = section.getAttribute("data-section-group");
          const visible = filter === "all" || group === filter;
          section.style.display = visible ? "" : "none";
        });
      });
    });
  }

  /* ---- Клавиши ← / → для перехода между главами ---- */
  function initKeyboardNav() {
    const prev = document.querySelector(".chapter-nav__link--prev");
    const next = document.querySelector(".chapter-nav__link--next");
    if (!prev && !next) return;

    document.addEventListener("keydown", function (event) {
      if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "ArrowLeft" && prev) {
        window.location.href = prev.getAttribute("href");
      } else if (event.key === "ArrowRight" && next) {
        window.location.href = next.getAttribute("href");
      }
    });
  }

  /* ---- Инициализация ---- */
  function init() {
    applyTheme(safeGet(STORAGE_KEYS.theme, "paper"));
    applyFontSize(Number(safeGet(STORAGE_KEYS.fontSize, FONT_DEFAULT)));

    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-set-theme"));
      });
    });

    const dec = document.querySelector("[data-font-dec]");
    const inc = document.querySelector("[data-font-inc]");
    if (dec) {
      dec.addEventListener("click", function () {
        const cur = Number(safeGet(STORAGE_KEYS.fontSize, FONT_DEFAULT));
        applyFontSize(cur - 1);
      });
    }
    if (inc) {
      inc.addEventListener("click", function () {
        const cur = Number(safeGet(STORAGE_KEYS.fontSize, FONT_DEFAULT));
        applyFontSize(cur + 1);
      });
    }

    const bookmarkBtn = document.querySelector("[data-bookmark-btn]");
    if (bookmarkBtn) {
      bookmarkBtn.addEventListener("click", function () {
        toggleBookmark(
          bookmarkBtn.getAttribute("data-page-id"),
          bookmarkBtn.getAttribute("data-page-title"),
          bookmarkBtn.getAttribute("data-page-url")
        );
      });
      syncBookmarkButton();
    }

    const readBtn = document.querySelector("[data-read-btn]");
    if (readBtn) {
      readBtn.addEventListener("click", function () {
        toggleRead(readBtn.getAttribute("data-page-id"));
      });
      syncReadButton();
    }

    initScrollProgress();
    renderBookmarksPanel();
    updateBookProgress();
    initTocFilter();
    initKeyboardNav();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
