(function () {
  "use strict";

  var PREFIX = "woyzeck:";
  var root = document.documentElement;
  var body = document.body;

  function get(key, fallback) {
    try {
      var v = localStorage.getItem(PREFIX + key);
      return v === null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function set(key, value) {
    try { localStorage.setItem(PREFIX + key, value); } catch (e) {}
  }
  function readJSON(key, fallback) {
    try {
      var v = JSON.parse(get(key, ""));
      return v && typeof v === "object" ? v : fallback;
    } catch (e) { return fallback; }
  }
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function clamp01(n) {
    n = Number(n);
    if (!isFinite(n)) return 0;
    return n < 0 ? 0 : (n > 1 ? 1 : n);
  }
  function byId(id) { return document.getElementById(id); }

  /* ——— тема оформления ——————————————————————————————— */
  var THEMES = ["paper", "sepia", "night"];
  var THEME_NAMES = { paper: "Бумага", sepia: "Сепия", night: "Ночь" };

  function currentTheme() {
    var t = root.getAttribute("data-theme");
    return THEMES.indexOf(t) >= 0 ? t : "paper";
  }
  function paintTheme() {
    var t = currentTheme();
    var buttons = document.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-pressed", buttons[i].getAttribute("data-set-theme") === t ? "true" : "false");
    }
    var cycle = document.querySelector("[data-theme-cycle]");
    if (cycle) cycle.setAttribute("aria-label", "Тема оформления: " + THEME_NAMES[t] + ". Нажмите, чтобы сменить");
  }
  function setTheme(t) {
    if (THEMES.indexOf(t) < 0) t = "paper";
    root.setAttribute("data-theme", t);
    set("theme", t);
    paintTheme();
  }
  (function initTheme() {
    var t = currentTheme();
    root.setAttribute("data-theme", t);
    paintTheme();
    var buttons = document.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function () {
        setTheme(this.getAttribute("data-set-theme"));
      });
    }
    var cycle = document.querySelector("[data-theme-cycle]");
    if (cycle) {
      cycle.addEventListener("click", function () {
        var t2 = currentTheme();
        setTheme(THEMES[(THEMES.indexOf(t2) + 1) % THEMES.length]);
      });
    }
  })();

  /* ——— размер шрифта ————————————————————————————————— */
  function currentFs() {
    var v = parseInt(root.getAttribute("data-fs") || "1", 10);
    if (!(v >= 0 && v <= 3)) v = 1;
    return v;
  }
  function paintFs() {
    var v = currentFs();
    root.setAttribute("data-fs", String(v));
    var up = byId("fs-up");
    var down = byId("fs-down");
    if (up) up.disabled = v >= 3;
    if (down) down.disabled = v <= 0;
  }
  function changeFs(delta) {
    var v = Math.max(0, Math.min(3, currentFs() + delta));
    root.setAttribute("data-fs", String(v));
    set("fs", String(v));
    paintFs();
  }
  paintFs();
  var fsUp = byId("fs-up");
  var fsDown = byId("fs-down");
  if (fsUp) fsUp.addEventListener("click", function () { changeFs(1); });
  if (fsDown) fsDown.addEventListener("click", function () { changeFs(-1); });

  /* ——— панель со сценами ————————————————————————————— */
  var drawer = byId("drawer");
  var backdrop = document.querySelector(".drawer-backdrop");
  var openButton = document.querySelector("[data-drawer-open]");
  var lastFocus = null;

  function isOpen() { return root.classList.contains("nav-open"); }

  function setDrawer(open) {
    if (!drawer) return;
    if (open) {
      if (isOpen()) return;
      lastFocus = document.activeElement;
      root.classList.add("nav-open");
      drawer.setAttribute("aria-hidden", "false");
      if (backdrop) backdrop.setAttribute("aria-hidden", "false");
      if (openButton) openButton.setAttribute("aria-expanded", "true");
      window.setTimeout(function () {
        var close = drawer.querySelector("[data-drawer-close]");
        if (close) close.focus();
      }, 60);
    } else {
      if (!isOpen()) return;
      root.classList.remove("nav-open");
      drawer.setAttribute("aria-hidden", "true");
      if (backdrop) backdrop.setAttribute("aria-hidden", "true");
      if (openButton) openButton.setAttribute("aria-expanded", "false");
      if (lastFocus && typeof lastFocus.focus === "function") {
        try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); }
      }
    }
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("[data-drawer-open]")) { setDrawer(true); return; }
    if (t.closest("[data-drawer-close]")) { setDrawer(false); }
  });

  document.addEventListener("keydown", function (e) {
    if (!isOpen()) return;
    if (e.key === "Escape") {
      e.preventDefault();
      setDrawer(false);
      return;
    }
    if (e.key !== "Tab") return;
    var focusable = drawer.querySelectorAll('a[href], button:not([disabled])');
    if (!focusable.length) { e.preventDefault(); return; }
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === drawer)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }, true);

  /* ——— прогресс чтения и последняя страница ——————————— */
  var bar = byId("bar");
  var slug = body ? body.getAttribute("data-slug") : null;
  var pageTitle = body ? (body.getAttribute("data-title") || document.title) : document.title;

  function scrollRatio() {
    var max = root.scrollHeight - root.clientHeight;
    if (max <= 0) return 0;
    return clamp01((window.pageYOffset || root.scrollTop || 0) / max);
  }

  var hashMatch = location.hash.match(/^#pos=([0-9.]+)$/);
  var pendingRestore = !!(hashMatch && bar);

  function paintBar(force) {
    if (!bar) return;
    var p = scrollRatio();
    bar.style.width = (p * 100).toFixed(1) + "%";
    if (slug && (force || !pendingRestore)) {
      try {
        localStorage.setItem(PREFIX + "last", JSON.stringify({ slug: slug, title: pageTitle, pos: +p.toFixed(3) }));
      } catch (e) {}
    }
  }

  var scrollQueued = false;
  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(function () {
      scrollQueued = false;
      paintBar(false);
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  if (hashMatch && bar) {
    var targetFraction = clamp01(parseFloat(hashMatch[1]));
    var restorePosition = function () {
      pendingRestore = false;
      var previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      var max = root.scrollHeight - root.clientHeight;
      window.scrollTo(0, Math.round(max * targetFraction));
      root.style.scrollBehavior = previous;
      paintBar(true);
    };
    if (document.readyState === "complete") {
      window.setTimeout(restorePosition, 70);
    } else {
      window.addEventListener("load", function () {
        restorePosition();
        window.setTimeout(restorePosition, 160);
      });
    }
  }
  paintBar(false);

  /* ——— закладка на странице сцены ————————————————————— */
  var bmButton = byId("bm");
  if (bmButton && slug) {
    var paintBookmark = function () {
      var all = readJSON("bm", {});
      var active = !!all[slug];
      bmButton.setAttribute("aria-pressed", active ? "true" : "false");
      var label = bmButton.querySelector(".bm-label");
      if (label) label.textContent = active ? "В закладках" : "В закладку";
    };
    paintBookmark();
    bmButton.addEventListener("click", function () {
      var all = readJSON("bm", {});
      if (all[slug]) {
        delete all[slug];
      } else {
        all[slug] = { title: pageTitle, pos: +scrollRatio().toFixed(3) };
      }
      set("bm", JSON.stringify(all));
      paintBookmark();
    });
  }

  /* ——— стрелки ← → на страницах чтения ——————————————— */
  document.addEventListener("keydown", function (e) {
    if (isOpen() || e.defaultPrevented) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!slug) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ""))) return;
    var direction = e.key === "ArrowRight" ? "next" : "prev";
    var link = document.querySelector('a[rel="' + direction + '"]');
    if (!link) return;
    e.preventDefault();
    window.location.href = link.href;
  });

  /* ——— обложка: продолжить чтение, закладки, фильтр ————— */
  if (body && body.classList.contains("page-home")) {
    var resumeWrap = byId("resume-wrap");
    var resumeBox = byId("resume");
    var last = readJSON("last", null);

    function paintResume() {
      if (!resumeWrap || !resumeBox) return;
      var last2 = readJSON("last", null);
      if (!last2 || typeof last2.slug !== "string" || !/^[a-z0-9-]+$/.test(last2.slug)) {
        resumeWrap.hidden = true;
        return;
      }
      var pos = clamp01(last2.pos);
      var title = String(last2.title || "Продолжить чтение");
      resumeBox.innerHTML = 'Вы остановились на: <a href="' + esc(last2.slug) + '.html#pos=' + encodeURIComponent(String(Math.round(pos * 1000) / 1000)) + '">' +
        esc(title) + '</a> <span>· ' + Math.round(pos * 100) + '%</span>' +
        '<button type="button" class="resume-clear" data-clear-last>Забыть</button>';
      resumeWrap.hidden = false;
    }

    if (last) paintResume();

    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("[data-clear-last]")) {
        try { localStorage.removeItem(PREFIX + "last"); } catch (err) {}
        if (resumeWrap) resumeWrap.hidden = true;
      }
    });

    var bmBox = byId("bookmarks");
    var bmList = byId("bm-list");

    function paintBookmarkList() {
      if (!bmBox || !bmList) return;
      var all = readJSON("bm", {});
      var keys = Object.keys(all).filter(function (k) {
        return /^[a-z0-9-]+$/.test(k) && all[k] && typeof all[k] === "object";
      });
      bmList.innerHTML = "";
      if (!keys.length) { bmBox.hidden = true; return; }
      keys.forEach(function (k) {
        var item = all[k];
        var pos = clamp01(item.pos);
        var title = String(item.title || k);
        var li = document.createElement("li");
        li.className = "bm-item";
        li.innerHTML = '<a class="bm-link" href="' + esc(k) + '.html#pos=' + encodeURIComponent(String(Math.round(pos * 1000) / 1000)) + '">' +
          '<span class="bm-title">' + esc(title) + '</span>' +
          '<span class="bm-pos">' + Math.round(pos * 100) + '%</span></a>' +
          '<button type="button" class="bm-del" data-bm-del="' + esc(k) + '" aria-label="Убрать закладку: ' + esc(title) + '">Убрать</button>';
        bmList.appendChild(li);
      });
      bmBox.hidden = false;
    }

    paintBookmarkList();

    if (bmList) {
      bmList.addEventListener("click", function (e) {
        var t = e.target;
        var button = t && t.closest ? t.closest("[data-bm-del]") : null;
        if (!button) return;
        var all = readJSON("bm", {});
        delete all[button.getAttribute("data-bm-del")];
        set("bm", JSON.stringify(all));
        paintBookmarkList();
      });
    }

    var chips = document.querySelectorAll(".chips-filter button[data-filter]");
    var groups = document.querySelectorAll(".toc-group[data-group]");

    function applyFilter(filter) {
      for (var g = 0; g < groups.length; g++) {
        groups[g].hidden = !(filter === "all" || groups[g].getAttribute("data-group") === filter);
      }
      for (var c = 0; c < chips.length; c++) {
        chips[c].setAttribute("aria-pressed", chips[c].getAttribute("data-filter") === filter ? "true" : "false");
      }
    }

    for (var ci = 0; ci < chips.length; ci++) {
      chips[ci].addEventListener("click", function () {
        applyFilter(this.getAttribute("data-filter"));
      });
    }
  }
})();
