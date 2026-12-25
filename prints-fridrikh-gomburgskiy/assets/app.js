/* «Принц Фридрих Гомбургский» — поведение издания: темы, шрифт, оглавление,
   лента прогресса, закладка и переход по страницам. Без внешних зависимостей. */
(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;
  if (!body) return;

  function rawGet(k, fb) { try { var v = localStorage.getItem(k); return v === null ? fb : v; } catch (e) { return fb; } }
  function rawSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function rawDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function jsonGet(k, fb) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
  function jsonSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ------------------------------------------------------------- тема */

  var THEMES = ["night", "sepia", "paper"];
  var THEME_COLORS = { night: "#0e1116", sepia: "#efe3cf", paper: "#f8f5ef" };
  var themeBtns = Array.prototype.slice.call(document.querySelectorAll("[data-theme-btn]"));

  function applyTheme(name) {
    if (THEMES.indexOf(name) === -1) name = "night";
    root.setAttribute("data-theme", name);
    rawSet("kh.theme", name);
    themeBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-theme-btn") === name ? "true" : "false");
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLORS[name]);
  }

  themeBtns.forEach(function (b) {
    b.addEventListener("click", function () { applyTheme(b.getAttribute("data-theme-btn")); });
  });
  applyTheme(rawGet("kh.theme", root.getAttribute("data-theme") || "night"));

  /* -------------------------------------------------- размер шрифта */

  var FONT_MAX = 3, FONT_STEP = 9;
  var fontBtns = Array.prototype.slice.call(document.querySelectorAll("[data-font-btn]"));
  var fontIdx = parseInt(rawGet("kh.font", "0"), 10);
  if (isNaN(fontIdx)) fontIdx = 0;

  function applyFont(i) {
    fontIdx = Math.max(0, Math.min(FONT_MAX, i));
    root.style.fontSize = (100 + fontIdx * FONT_STEP) + "%";
    rawSet("kh.font", String(fontIdx));
    fontBtns.forEach(function (b) {
      var dec = b.getAttribute("data-font-btn") === "dec";
      b.disabled = dec ? fontIdx === 0 : fontIdx === FONT_MAX;
    });
  }

  fontBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      applyFont(fontIdx + (b.getAttribute("data-font-btn") === "inc" ? 1 : -1));
    });
  });
  applyFont(fontIdx);

  /* ------------------------------------------ выдвижное оглавление */

  var navToggle = document.querySelector("[data-nav-toggle]");
  var nav = document.getElementById("sidenav");
  var scrim = document.querySelector("[data-scrim]");
  var narrow = window.matchMedia("(max-width: 1024px)");

  function setNav(open) {
    var isOpen = !!open && narrow.matches;
    body.classList.toggle("nav-open", isOpen);
    if (navToggle) navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (isOpen && nav) {
      var first = nav.querySelector("a, button");
      if (first) first.focus({ preventScroll: true });
    }
  }

  if (navToggle) navToggle.addEventListener("click", function () { setNav(!body.classList.contains("nav-open")); });
  if (scrim) scrim.addEventListener("click", function () { setNav(false); });
  if (nav) {
    nav.querySelectorAll("[data-nav-close]").forEach(function (b) {
      b.addEventListener("click", function () { setNav(false); });
    });
    nav.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a") : null;
      if (a && narrow.matches) setNav(false);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.key === "Esc") setNav(false);
  });
  var onResize = function () { if (!narrow.matches) setNav(false); };
  if (narrow.addEventListener) narrow.addEventListener("change", onResize);
  else if (narrow.addListener) narrow.addListener(onResize);

  /* --------------------------------------------- прогресс и «прочитано» */

  var slug = body.getAttribute("data-slug") || "";
  var isReading = body.classList.contains("type-reading") && !!slug;
  var bar = document.querySelector("[data-progress-bar]");
  var progress = jsonGet("kh.progress", {});
  if (!progress || typeof progress !== "object" || Array.isArray(progress)) progress = {};

  var slugs = (function () {
    var nodes = document.querySelectorAll("[data-reading]"), out = [], seen = {};
    for (var i = 0; i < nodes.length; i++) {
      var s = nodes[i].getAttribute("data-slug");
      if (s && !seen[s]) { seen[s] = 1; out.push(s); }
    }
    return out;
  })();

  function isRead(s) { return (progress[s] || 0) >= 90; }

  function markRead() {
    var count = 0;
    slugs.forEach(function (s) { if (isRead(s)) count++; });
    var nodes = document.querySelectorAll("[data-slug]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i], s = el.getAttribute("data-slug");
      if (!el.classList.contains("tcard") && !el.classList.contains("toc__i")) continue;
      if (isRead(s)) el.classList.add("is-read"); else el.classList.remove("is-read");
    }
    var counters = document.querySelectorAll("[data-readcount]");
    for (var j = 0; j < counters.length; j++) counters[j].textContent = String(count);
  }

  var saveTimer = null, maxPct = 0, ticking = false;

  function flushProgress() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    jsonSet("kh.progress", progress);
  }

  function updateProgress() {
    var docEl = document.documentElement;
    var scrollable = docEl.scrollHeight - window.innerHeight;
    var y = window.pageYOffset || docEl.scrollTop || 0;
    var pct = scrollable > 8 ? Math.min(100, Math.max(0, (y / scrollable) * 100)) : 100;
    if (bar) bar.style.width = pct.toFixed(2) + "%";
    if (!isReading) return;
    var rounded = Math.round(pct);
    if (rounded > maxPct) maxPct = rounded;
    var effective = maxPct >= 92 ? 100 : maxPct;
    if (effective > (progress[slug] || 0)) {
      progress[slug] = effective;
      markRead();
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(flushProgress, 400);
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; updateProgress(); });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("load", updateProgress);
  window.addEventListener("pagehide", flushProgress);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flushProgress();
  });

  /* --------------------------------------------------------- закладка */

  var bmBtn = document.querySelector("[data-bookmark-btn]");
  var bm = jsonGet("kh.bookmark", null);
  if (!bm || typeof bm !== "object" || !bm.slug) bm = null;

  function syncBmBtn() {
    if (!bmBtn) return;
    var here = !!bm && bm.slug === slug;
    bmBtn.setAttribute("aria-pressed", here ? "true" : "false");
    var lbl = bmBtn.querySelector(".tool__lbl");
    if (lbl) lbl.textContent = here ? "Место запомнено" : "Закладка";
    bmBtn.title = here
      ? "Закладка стоит на этой странице — нажмите, чтобы снять"
      : "Запомнить это место";
  }

  if (bmBtn) {
    bmBtn.addEventListener("click", function () {
      if (bm && bm.slug === slug) {
        bm = null;
        rawDel("kh.bookmark");
      } else {
        var h1 = document.querySelector(".reading__title") || document.querySelector("h1");
        bm = {
          slug: slug,
          label: h1 ? h1.textContent.replace(/\s+/g, " ").trim() : slug,
          scroll: Math.round(window.pageYOffset || 0),
          ts: Date.now()
        };
        jsonSet("kh.bookmark", bm);
      }
      syncBmBtn();
    });
  }
  syncBmBtn();

  function restoreFromBookmark() {
    if (window.location.hash !== "#continue") return;
    if (!isReading || !bm || bm.slug !== slug) return;
    var y = Math.max(0, bm.scroll || 0);
    window.setTimeout(function () {
      try { window.scrollTo(0, y); } catch (e) {}
    }, 90);
    try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e) {}
  }

  /* ------------------------------------------- «Продолжить чтение» на главной */

  var cont = document.querySelector("[data-continue]");
  if (cont) {
    if (bm && bm.slug) {
      cont.href = bm.slug + ".html#continue";
      cont.hidden = false;
      cont.textContent = "Продолжить чтение";
      cont.title = bm.label ? "Открыть: " + bm.label : "Открыть сохранённое место";
    } else {
      cont.hidden = true;
    }
  }

  /* --------------------------------------------- переход по страницам */

  var prevHref = body.getAttribute("data-prev");
  var nextHref = body.getAttribute("data-next");

  document.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var t = e.target || {};
    var tag = String(t.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || t.isContentEditable) return;
    if (e.key === "ArrowLeft" && prevHref) window.location.href = prevHref;
    else if (e.key === "ArrowRight" && nextHref) window.location.href = nextHref;
  });

  /* ------------------------------------------------------------- запуск */

  markRead();
  updateProgress();
  restoreFromBookmark();
})();
