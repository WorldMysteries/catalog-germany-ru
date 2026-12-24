/* Общие функции чтения: темы, кегль, закладки, прогресс. Чистый JS. */
(function () {
  "use strict";
  var THEME_KEY = "grimm-theme", SIZE_KEY = "grimm-size", LEADING_KEY = "grimm-leading",
      BM_KEY = "grimm-bookmarks", READ_KEY = "grimm-read", LAST_KEY = "grimm-last";

  function get(key, fallback) {
    try { var v = localStorage.getItem(key); return v === null ? fallback : v; } catch (e) { return fallback; }
  }
  function set(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function getJSON(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function setJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    set(THEME_KEY, theme);
    document.querySelectorAll("[data-theme-btn]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-theme-btn") === theme));
    });
  }
  function applySize(px) {
    px = Math.min(24, Math.max(16, px));
    document.documentElement.style.setProperty("--read-size", px + "px");
    set(SIZE_KEY, String(px));
    document.querySelectorAll("[data-size-label]").forEach(function (el) { el.textContent = px + " px"; });
  }
  function applyLeading(v) {
    document.documentElement.style.setProperty("--leading", v);
    set(LEADING_KEY, v);
    document.querySelectorAll("[data-leading-btn]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-leading-btn") === v));
    });
  }
  function isBookmarked(id) { return !!getJSON(BM_KEY, {})[id]; }
  function toggleBookmark(id) {
    var bm = getJSON(BM_KEY, {});
    if (bm[id]) delete bm[id]; else bm[id] = Date.now();
    setJSON(BM_KEY, bm);
    document.querySelectorAll('[data-bookmark="' + id + '"]').forEach(function (b) {
      b.setAttribute("aria-pressed", String(!!bm[id]));
      var lab = b.querySelector("[data-bm-label]");
      if (lab) lab.textContent = bm[id] ? "В закладках" : "В закладки";
    });
    return !!bm[id];
  }
  function refreshBookmarks() {
    document.querySelectorAll("[data-bookmark]").forEach(function (b) {
      var id = b.getAttribute("data-bookmark");
      b.setAttribute("aria-pressed", String(isBookmarked(id)));
      var lab = b.querySelector("[data-bm-label]");
      if (lab) lab.textContent = isBookmarked(id) ? "В закладках" : "В закладки";
    });
  }
  function markRead(id) {
    var read = getJSON(READ_KEY, {});
    if (!read[id]) { read[id] = Date.now(); setJSON(READ_KEY, read); }
  }
  function updateProgress() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
    var fill = document.querySelector(".progress__fill");
    if (fill) fill.style.width = pct + "%";
    var top = document.querySelector(".to-top");
    if (top) top.classList.toggle("show", h.scrollTop > 700);
    if (pct > 85) {
      var id = document.body.getAttribute("data-page-id");
      if (id) markRead(id);
      document.querySelectorAll("[data-read-badge]").forEach(function (el) { el.style.display = ""; });
    }
    return pct;
  }

  window.Grimm = {
    applyTheme: applyTheme, applySize: applySize, applyLeading: applyLeading,
    toggleBookmark: toggleBookmark, refreshBookmarks: refreshBookmarks,
    isBookmarked: isBookmarked, markRead: markRead, updateProgress: updateProgress,
    getJSON: getJSON, setJSON: setJSON, get: get, set: set,
    keys: { THEME_KEY: THEME_KEY, SIZE_KEY: SIZE_KEY, LEADING_KEY: LEADING_KEY, BM_KEY: BM_KEY, READ_KEY: READ_KEY, LAST_KEY: LAST_KEY }
  };

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(get(THEME_KEY, "light"));
    applySize(parseInt(get(SIZE_KEY, "19"), 10) || 19);
    applyLeading(get(LEADING_KEY, "1.78"));
    refreshBookmarks();
    updateProgress();

    document.querySelectorAll("[data-theme-btn]").forEach(function (b) {
      b.addEventListener("click", function () { applyTheme(b.getAttribute("data-theme-btn")); });
    });
    document.querySelectorAll("[data-size-dec]").forEach(function (b) {
      b.addEventListener("click", function () { applySize((parseInt(get(SIZE_KEY, "19"), 10) || 19) - 1); });
    });
    document.querySelectorAll("[data-size-inc]").forEach(function (b) {
      b.addEventListener("click", function () { applySize((parseInt(get(SIZE_KEY, "19"), 10) || 19) + 1); });
    });
    document.querySelectorAll("[data-leading-btn]").forEach(function (b) {
      b.addEventListener("click", function () { applyLeading(b.getAttribute("data-leading-btn")); });
    });
    document.querySelectorAll("[data-bookmark]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        toggleBookmark(b.getAttribute("data-bookmark"));
      });
    });
    document.querySelectorAll(".to-top").forEach(function (b) {
      b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    });
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { updateProgress(); ticking = false; }); }
    }, { passive: true });
  });
})();
