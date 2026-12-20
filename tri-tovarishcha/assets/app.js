// Чистый ванильный JS движка чтения (без библиотек).
// Используется и как обычный подключаемый скрипт на отдельных .html страницах,
// и подключается из React-оболочки для навигации без перезагрузки.

function mountBookPage(opts) {
  opts = opts || {};
  var KEY = "tovarishchi:";
  var doc = document;
  var root = doc.documentElement;
  var timers = [];
  var rafs = [];
  var disposed = false;

  function on(el, ev, fn, optsObj) {
    if (!el) return;
    el.addEventListener(ev, fn, optsObj);
    cleanups.push(function() {
      el.removeEventListener(ev, fn, optsObj);
    });
  }
  var cleanups = [];
  function later(fn, ms) {
    var id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }
  function get(k, d) {
    try {
      var v = localStorage.getItem(KEY + k);
      return v === null ? d : v;
    } catch (e) {
      return d;
    }
  }
  function set(k, v) {
    try { localStorage.setItem(KEY + k, v); } catch (e) {}
  }
  function readJSON(k, d) {
    try { var s = get(k, ""); return s ? JSON.parse(s) : d; } catch (e) { return d; }
  }
  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // 1. Темы
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t !== "paper" && t !== "sepia" && t !== "night") {
      t = get("theme", "paper");
    }
    if (t !== "paper" && t !== "sepia" && t !== "night") t = "paper";
    return t;
  }
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    set("theme", t);
    var bs = doc.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < bs.length; i++) {
      bs[i].setAttribute("aria-pressed", bs[i].getAttribute("data-set-theme") === t ? "true" : "false");
    }
    var meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", t === "night" ? "#11161d" : t === "sepia" ? "#eae0c4" : "#f4eede");
    }
  }
  applyTheme(currentTheme());
  var themeBtns = doc.querySelectorAll("[data-set-theme]");
  for (var i = 0; i < themeBtns.length; i++) {
    (function(btn) {
      on(btn, "click", function() {
        applyTheme(btn.getAttribute("data-set-theme"));
      });
    })(themeBtns[i]);
  }

  // 2. Размер шрифта
  function currentFs() {
    var f = parseInt(root.getAttribute("data-fs"), 10);
    if (isNaN(f)) f = parseInt(get("fs", "1"), 10);
    if (isNaN(f)) f = 1;
    return Math.max(0, Math.min(3, f));
  }
  function applyFs(v) {
    root.setAttribute("data-fs", String(v));
    set("fs", String(v));
  }
  applyFs(currentFs());
  on(doc.getElementById("fs-down"), "click", function() {
    applyFs(Math.max(0, currentFs() - 1));
  });
  on(doc.getElementById("fs-up"), "click", function() {
    applyFs(Math.min(3, currentFs() + 1));
  });

  // 3. Прогресс, последнее место чтения и закладки
  var pageId = opts.pageId || "index";
  var slug = opts.slug || "";
  var chTitle = opts.title || (doc.querySelector(".ch h1") ? doc.querySelector(".ch h1").textContent : "");
  var bar = doc.getElementById("bar");
  var lastWrite = 0;

  function pos() {
    var h = doc.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (max <= 0) return 0;
    var y = window.pageYOffset || h.scrollTop || 0;
    return Math.min(1, Math.max(0, y / max));
  }
  function saveProgress(force) {
    var now = Date.now();
    if (!force && now - lastWrite < 450) return;
    lastWrite = now;
    var p = +pos().toFixed(3);
    if (slug) {
      set("last", JSON.stringify({ slug: slug, title: chTitle, pos: p }));
      var read = readJSON("read", {});
      if (p > (read[slug] || 0)) {
        read[slug] = p;
        set("read", JSON.stringify(read));
      }
    }
  }
  var tick = false;
  var rafId = 0;
  function onScroll() {
    if (tick || disposed) return;
    tick = true;
    rafId = requestAnimationFrame(function() {
      tick = false;
      if (disposed) return;
      var p = pos();
      if (bar) bar.style.width = (p * 100).toFixed(1) + "%";
      saveProgress(false);
    });
    rafs.push(rafId);
  }
  on(window, "scroll", onScroll, { passive: true });
  on(window, "resize", onScroll, { passive: true });
  onScroll();

  function scrollToFraction(f) {
    var h = doc.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    window.scrollTo(0, Math.max(0, max * f));
  }
  function scrollToElementId(id) {
    try { id = decodeURIComponent(id); } catch (e) {}
    var el = doc.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "auto", block: "start" });
  }
  function applyInitialScroll() {
    var hash = opts.initialHash || "";
    var m = hash.match(/#pos=([0-9.]+)/);
    if (m) {
      var f = parseFloat(m[1]);
      if (!isNaN(f)) {
        window.scrollTo(0, 0);
        scrollToFraction(Math.min(1, Math.max(0, f)));
        onScroll();
      }
    } else if (hash && hash.length > 1) {
      scrollToElementId(hash.slice(1));
    }
    onScroll();
  }
  later(applyInitialScroll, 60);
  later(function() {
    var hash = opts.initialHash || "";
    if (hash) applyInitialScroll();
  }, 350);

  // Закладка на странице главы
  var bmBtn = doc.getElementById("bm");
  function paintBm() {
    if (!bmBtn || !slug) return;
    var all = readJSON("bm", {});
    var onFlag = !!all[slug];
    bmBtn.setAttribute("aria-pressed", onFlag ? "true" : "false");
    bmBtn.textContent = onFlag ? "Закладка стоит (снять)" : "Поставить закладку";
  }
  paintBm();
  on(bmBtn, "click", function() {
    if (!slug) return;
    var all = readJSON("bm", {});
    if (all[slug]) {
      delete all[slug];
    } else {
      all[slug] = { title: chTitle, pos: +pos().toFixed(3) };
    }
    set("bm", JSON.stringify(all));
    paintBm();
  });

  // Главная: возобновление чтения, закладки, фильтры и метки прочитанного
  function updateTocMarks() {
    var marks = doc.querySelectorAll(".meta-state[data-state-for]");
    var read = readJSON("read", {});
    var bms = readJSON("bm", {});
    for (var i = 0; i < marks.length; i++) {
      var k = marks[i].getAttribute("data-state-for");
      var rp = read[k] || 0;
      var hasBm = !!bms[k];
      var text = "";
      if (rp >= 0.92) text = "Прочитано";
      else if (rp >= 0.03) text = "Открывалась · " + Math.round(rp * 100) + "%";
      if (hasBm) text = text ? text + " · закладка" : "Есть закладка";
      marks[i].textContent = text;
      marks[i].className = "meta-state" + (rp >= 0.92 ? " read-done" : "");
    }
  }

  if (pageId === "index") {
    var last = readJSON("last", null);
    var rs = doc.getElementById("resume");
    if (last && last.slug && typeof last.slug === "string" && last.slug.indexOf("glava-") === 0 && rs) {
      rs.hidden = false;
      var pr = Math.round((last.pos || 0) * 100);
      rs.innerHTML = 'Вы остановились на странице: <a href="' +
        escHtml(last.slug) + '.html#pos=' + (+last.pos || 0) + '">' +
        escHtml(last.title) + "</a> (" + pr + "%)";
    }

    function listBookmarks() {
      var all = readJSON("bm", {});
      var ks = Object.keys(all);
      ks.sort(function(a, b) {
        var na = parseInt(String(a).split("-")[1], 10) || 0;
        var nb = parseInt(String(b).split("-")[1], 10) || 0;
        return na - nb;
      });
      var box = doc.getElementById("mine");
      var ul = doc.getElementById("bm-list");
      if (!box || !ul) return;
      box.hidden = ks.length === 0;
      while (ul.firstChild) ul.removeChild(ul.firstChild);
      ks.forEach(function(k) {
        if (!all[k]) return;
        var item = all[k];
        var li = doc.createElement("li");
        var a = doc.createElement("a");
        a.setAttribute("href", k + ".html#pos=" + (item.pos || 0));
        a.textContent = (item.title || k) + " (" + Math.round((item.pos || 0) * 100) + "%)";
        var btn = doc.createElement("button");
        btn.setAttribute("type", "button");
        btn.setAttribute("data-del-bm", k);
        btn.textContent = "Удалить";
        li.appendChild(a);
        li.appendChild(btn);
        ul.appendChild(li);
      });
      updateTocMarks();
    }

    var bmList = doc.getElementById("bm-list");
    on(bmList, "click", function(e) {
      var t = e.target;
      while (t && t !== bmList && !t.getAttribute("data-del-bm")) t = t.parentNode;
      if (t && t !== bmList) {
        var key = t.getAttribute("data-del-bm");
        var all = readJSON("bm", {});
        delete all[key];
        set("bm", JSON.stringify(all));
        listBookmarks();
      }
    });
    listBookmarks();

    var chips = doc.querySelectorAll(".chip[data-filter]");
    var groups = doc.querySelectorAll(".toc-group[data-group]");
    for (var j = 0; j < chips.length; j++) {
      (function(chip) {
        on(chip, "click", function() {
          var f = chip.getAttribute("data-filter");
          for (var a = 0; a < chips.length; a++) {
            chips[a].setAttribute("aria-pressed", chips[a] === chip ? "true" : "false");
          }
          for (var g = 0; g < groups.length; g++) {
            var show = f === "all" || groups[g].getAttribute("data-group") === f;
            groups[g].hidden = !show;
          }
        });
      })(chips[j]);
    }
  }

  // Страница словаря: поиск по карточкам
  if (pageId === "geroi") {
    var input = doc.getElementById("hero-search");
    var smeta = doc.getElementById("search-meta");
    var cards = doc.querySelectorAll(".cards li");
    var ggroups = doc.querySelectorAll(".guide-group");
    function runSearch() {
      if (!input) return;
      var q = String(input.value || "").trim().toLowerCase();
      var visibleCount = 0;
      for (var i = 0; i < cards.length; i++) {
        var ok = !q || cards[i].textContent.toLowerCase().indexOf(q) !== -1;
        cards[i].hidden = !ok;
        if (ok) visibleCount++;
      }
      for (var g = 0; g < ggroups.length; g++) {
        var items = ggroups[g].querySelectorAll(".cards li");
        var anyVis = false;
        for (var k = 0; k < items.length; k++) {
          if (!items[k].hidden) { anyVis = true; break; }
        }
        ggroups[g].hidden = !anyVis;
      }
      if (smeta) {
        if (!q) {
          smeta.textContent = "В словаре " + cards.length + " карточек — можно листать или ввести имя для быстрого поиска.";
        } else if (visibleCount === 0) {
          smeta.textContent = "По запросу ничего не найдено. Попробуйте короткое имя или другое слово.";
        } else {
          smeta.textContent = "Найдено карточек: " + visibleCount + ".";
        }
      }
    }
    on(input, "input", runSearch);
    on(input, "search", runSearch);
    runSearch();
  }

  // Навигация по ссылкам: внутри одной страницы якоря; в SPA — мягкие переходы по .html
  on(doc, "click", function(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var t = e.target;
    while (t && t !== doc && !(t.tagName === "A" && t.getAttribute("href"))) {
      t = t.parentNode;
    }
    if (!t || t === doc) return;
    var a = t;
    if (a.getAttribute("target") === "_blank" || a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (!href) return;

    if (href.charAt(0) === "#" && href !== "#") {
      e.preventDefault();
      var el = null;
      try { el = doc.getElementById(decodeURIComponent(href.slice(1))); } catch (err) { el = null; }
      if (el) {
        var topOffset = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
        var y = el.getBoundingClientRect().top + (window.pageYOffset || doc.documentElement.scrollTop || 0) - topOffset;
        window.scrollTo(0, Math.max(0, y));
      }
      return;
    }

    if (opts.spa && typeof opts.onNavigate === "function") {
      // Проверяем, что это наша относительная страница .html (не внешняя ссылка)
      if (/^[a-z0-9-]+\.html(#.*)?$/i.test(href)) {
        e.preventDefault();
        opts.onNavigate(href);
      }
    }
  });

  // Клавиши ← и → для листания глав
  on(doc, "keydown", function(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var tg = e.target;
    var tn = tg && tg.tagName;
    if (tn === "INPUT" || tn === "TEXTAREA" || tn === "SELECT" || (tg && tg.isContentEditable)) return;
    var rel = null;
    if (e.key === "ArrowRight") rel = "next";
    else if (e.key === "ArrowLeft") rel = "prev";
    if (!rel) return;
    var link = doc.querySelector('a[rel="' + rel + '"]');
    if (!link) return;
    e.preventDefault();
    var href = link.getAttribute("href");
    if (opts.spa && typeof opts.onNavigate === "function") {
      opts.onNavigate(href);
    } else {
      window.location.href = href;
    }
  });

  // Очистка при смене страницы или размонтировании
  return function cleanup() {
    if (disposed) return;
    saveProgress(true);
    disposed = true;
    for (var i = 0; i < cleanups.length; i++) {
      try { cleanups[i](); } catch (e) {}
    }
    cleanups.length = 0;
    for (var t = 0; t < timers.length; t++) clearTimeout(timers[t]);
    timers.length = 0;
    for (var r = 0; r < rafs.length; r++) {
      try { cancelAnimationFrame(rafs[r]); } catch (e) {}
    }
    rafs.length = 0;
  };
}


(function() {
  var body = document.body;
  var pageId = body.getAttribute("data-page-id") || "index";
  var slug = body.getAttribute("data-slug") || "";
  var title = body.getAttribute("data-title") || "";
  mountBookPage({
    pageId: pageId,
    slug: slug,
    title: title,
    spa: false,
    initialHash: location.hash || ""
  });
})();
