/* Доктор Фаустус · читательские функции: тема, кегль, прогресс, закладки, поиск */
(function () {
  "use strict";

  var KEY = "df44:";
  var THEMES = ["paper", "sepia", "night"];
  var FS_MIN = 0, FS_MAX = 3;

  var rootEl = document.documentElement;
  var body = document.body;
  var pageType = body.getAttribute("data-page") || "home";
  var pageId = body.getAttribute("data-id") || "";
  var isReading = pageType === "reading";
  var bar = document.getElementById("progress-bar");
  var upBtn = document.getElementById("to-top");
  var bmBtn = document.getElementById("bm");

  function load(name, fallback) {
    try {
      var raw = localStorage.getItem(KEY + name);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function save(name, value) {
    try { localStorage.setItem(KEY + name, JSON.stringify(value)); } catch (e) {}
  }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function on(el, type, fn, opts) { if (el) el.addEventListener(type, fn, opts || false); }
  function isTyping(el) {
    if (!el || !el.tagName) return false;
    return el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable === true;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function safeHref(h) {
    h = String(h || "");
    return /^[a-z0-9._-]+\.html(#[a-z0-9_-]+)?$/i.test(h) ? h : "soderzhanie.html";
  }

  /* ---------------- тема и размер шрифта ---------------- */

  function themeFromAttr() {
    var t = rootEl.getAttribute("data-theme");
    return THEMES.indexOf(t) >= 0 ? t : "paper";
  }
  function paintTheme(theme) {
    rootEl.setAttribute("data-theme", theme);
    each(document.querySelectorAll("[data-theme-set]"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-theme-set") === theme ? "true" : "false");
    });
  }
  function setTheme(theme) {
    if (THEMES.indexOf(theme) < 0) theme = "paper";
    paintTheme(theme);
    /* тема хранится простой строкой: её читает и скрипт в <head>, до отрисовки */
    try { localStorage.setItem(KEY + "theme", theme); } catch (e) {}
  }

  var fsIndex = (function () {
    var n = parseInt(rootEl.getAttribute("data-fs"), 10);
    return n >= FS_MIN && n <= FS_MAX ? n : 1;
  })();
  function paintFs() {
    each(document.querySelectorAll("[data-fs-step]"), function (b) {
      var step = parseInt(b.getAttribute("data-fs-step"), 10);
      b.disabled = (step < 0 && fsIndex <= FS_MIN) || (step > 0 && fsIndex >= FS_MAX);
    });
  }
  function setFs(n) {
    fsIndex = Math.max(FS_MIN, Math.min(FS_MAX, n));
    rootEl.setAttribute("data-fs", String(fsIndex));
    save("fs", fsIndex);
    paintFs();
  }

  /* ---------------- данные страницы ---------------- */

  function pageMeta() {
    var h1 = document.querySelector(".chapter h1");
    if (!h1) return null;
    var kind = body.getAttribute("data-kind") || "chapter";
    var roman = body.getAttribute("data-roman") || "";
    var href = location.href.split("#")[0].split("?")[0].split("/").pop() || "index.html";
    return {
      title: (h1.textContent || "").trim(),
      k: kind === "afterword" ? "Послесловие" : "Глава " + roman,
      href: href
    };
  }

  /* ---------------- прогресс чтения ---------------- */

  var lastPersist = 0;
  var hasScrolled = false;
  var pendingPct = 0;

  function computePct() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (max <= 8) return 100;
    var y = window.pageYOffset || doc.scrollTop || 0;
    return Math.max(0, Math.min(100, (y / max) * 100));
  }

  /* Сохраняет прогресс страницы (по максимуму) и, если читатель уже
     сдвинул страницу, — последнюю позицию для блока «Продолжить чтение». */
  function persist(pct, allowLast) {
    if (!isReading || !pageId) return;
    var prog = load("prog", {});
    if (!prog || typeof prog !== "object") prog = {};
    var rounded = Math.max(0, Math.min(100, Math.round(pct)));
    var prev = Number(prog[pageId]) || 0;
    if (rounded > prev) prog[pageId] = rounded;
    save("prog", prog);
    if (allowLast && hasScrolled) {
      var meta = pageMeta();
      if (meta) {
        save("last", { key: pageId, href: meta.href, title: meta.title, k: meta.k, pct: rounded, at: Date.now() });
      }
    }
  }

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var pct = computePct();
    if (bar) bar.style.width = pct.toFixed(2) + "%";
    if (upBtn) {
      if (y > 620) upBtn.classList.add("show");
      else upBtn.classList.remove("show");
    }
    if (!isReading) return;
    if (y > 4) hasScrolled = true;
    if (pct >= 3) hasScrolled = true;
    pendingPct = pct;
    var now = Date.now();
    /* первое сохранение — без искусственной задержки, дальше не чаще раза в 450 мс */
    if (now - lastPersist > 450 || lastPersist === 0) {
      lastPersist = now;
      persist(pct, false);
    }
  }

  function flush() {
    if (!isReading) return;
    if (bar === null) return;
    persist(pendingPct || computePct(), true);
  }

  function initScroll() {
    pendingPct = 0;
    on(window, "scroll", onScroll, { passive: true });
    on(window, "resize", onScroll);
    on(upBtn, "click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    if (isReading && bar) {
      on(window, "pagehide", flush);
      on(window, "beforeunload", flush);
      on(window, "blur", flush);
      on(document, "visibilitychange", function () {
        if (document.visibilityState === "hidden") flush();
      });
    }
    onScroll();
  }

  /* ---------------- закладка на странице главы ---------------- */

  var bmAll = null;

  function initBookmark() {
    if (!bmBtn) return;
    bmAll = load("bm", {});
    if (!bmAll || typeof bmAll !== "object") bmAll = {};
    function paint() {
      var flag = !!bmAll[pageId];
      bmBtn.setAttribute("aria-pressed", flag ? "true" : "false");
      bmBtn.textContent = flag ? "В закладках" : "В закладки";
    }
    on(bmBtn, "click", function () {
      if (bmAll[pageId]) {
        delete bmAll[pageId];
      } else {
        var meta = pageMeta();
        if (meta) bmAll[pageId] = { title: meta.title, k: meta.k, href: meta.href };
      }
      save("bm", bmAll);
      paint();
    });
    paint();
  }

  /* ---------------- клавиатура на странице главы ---------------- */

  function initKeys() {
    if (!isReading) return;
    on(document, "keydown", function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(e.target)) return;
      var key = e.key;
      if (key === "ArrowLeft") {
        var prev = document.querySelector(".pager a.prev");
        if (prev) { e.preventDefault(); location.href = prev.getAttribute("href"); }
      } else if (key === "ArrowRight") {
        var next = document.querySelector(".pager a.next");
        if (next) { e.preventDefault(); location.href = next.getAttribute("href"); }
      } else if (key === "b" || key === "B" || key === "и" || key === "И") {
        if (bmBtn) { e.preventDefault(); bmBtn.click(); }
      }
    });
  }

  /* ---------------- главная: продолжить, закладки, счётчик ---------------- */

  function initHome() {
    if (pageType !== "home") return;

    var total = parseInt(body.getAttribute("data-total"), 10) || 0;
    var prog = load("prog", {});
    var bm = load("bm", {});
    if (!prog || typeof prog !== "object") prog = {};
    if (!bm || typeof bm !== "object") bm = {};

    var completed = 0, readKeys = {};
    Object.keys(prog).forEach(function (k) {
      if ((Number(prog[k]) || 0) >= 85) { completed += 1; readKeys[k] = true; }
    });

    each(document.querySelectorAll(".card[data-id]"), function (card) {
      var id = card.getAttribute("data-id");
      if (readKeys[id]) card.classList.add("is-read");
      if (bm[id]) card.classList.add("is-marked");
    });

    var slot = document.getElementById("resume-slot");
    var last = load("last", null);
    if (slot && last && last.href && last.title) {
      var pct = Math.max(0, Math.min(100, Number(last.pct) || 0));
      var note = pct >= 90 ? "Вы почти в конце страницы." : (pct >= 4 ? "Вы остановились на " + Math.round(pct) + " % страницы." : "Вы в самом начале страницы.");
      var href = safeHref(last.href);
      slot.innerHTML = '<div class="continue">' +
        '<div><p class="lbl">Продолжить чтение</p>' +
        '<p class="ttl"><a href="' + href + '">' + escapeHtml(last.title) + '</a></p>' +
        '<p class="pct">' + escapeHtml(String(last.k || "") + " · " + note) + '</p></div>' +
        '<a class="btn small main" href="' + href + '">Продолжить <span aria-hidden="true">→</span></a>' +
        '</div>';
      slot.hidden = false;
    }

    var rc = document.getElementById("read-count");
    if (rc && completed > 0 && total > 0) {
      rc.textContent = "Прочитано: " + completed + " из " + total + " страниц. Отметка ставится, когда страница пролистана почти до конца.";
      rc.hidden = false;
    }

    var marksSec = document.getElementById("marks");
    var marksList = document.getElementById("marks-list");
    if (marksSec && marksList) {
      var keys = Object.keys(bm).filter(function (k) { return bm[k] && bm[k].title && bm[k].href; });
      if (keys.length) {
        marksList.innerHTML = keys.map(function (k) {
          var m = bm[k];
          return '<li><a href="' + safeHref(m.href) + '">' + escapeHtml(m.title) + '</a>' +
            '<span class="k">' + escapeHtml(m.k || "") + '</span></li>';
        }).join("");
        marksSec.hidden = false;
      }
    }
  }

  /* ---------------- поиск по книге ---------------- */

  function initSearch() {
    var input = document.getElementById("q");
    if (!input) return;
    var resultsEl = document.getElementById("results");
    var statusEl = document.getElementById("find-status");
    var clearBtn = document.getElementById("q-clear");
    if (!resultsEl) return;

    var timer = 0;
    var data = window.__DF_SEARCH__ || [];

    function norm(s) { return String(s).toLowerCase().replace(/ё/g, "е"); }
    function tokenRe(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
    function patternFor(t) { return tokenRe(t).replace(/е/g, "[её]"); }

    var prepared = data.map(function (e, idx) {
      return { e: e, n: idx, t: norm(e.t || ""), k: norm(e.k || ""), x: norm(e.x || ""), xt: String(e.x || "") };
    });

    function highlight(text, tokens) {
      if (!tokens.length) return escapeHtml(text);
      var re;
      try { re = new RegExp(tokens.map(patternFor).join("|"), "gi"); } catch (err) { return escapeHtml(text); }
      var out = "", last = 0, m;
      while ((m = re.exec(text)) !== null) {
        if (m[0] === "") { re.lastIndex += 1; continue; }
        out += escapeHtml(text.slice(last, m.index)) + "<mark>" + escapeHtml(m[0]) + "</mark>";
        last = m.index + m[0].length;
      }
      return out + escapeHtml(text.slice(last));
    }

    function snippet(entry, token) {
      var ix = entry.x.indexOf(token);
      if (ix < 0) return "";
      var start = Math.max(0, ix - 105);
      var end = Math.min(entry.xt.length, ix + 190);
      var s = entry.xt.slice(start, end);
      if (start > 0) s = s.replace(/^\S*\s*/, "");
      if (end < entry.xt.length) s = s.replace(/\s+\S*$/, "");
      return (start > 0 ? "… " : "") + s + (end < entry.xt.length ? " …" : "");
    }

    function reset() {
      resultsEl.innerHTML = "";
      if (statusEl) { statusEl.hidden = true; statusEl.textContent = ""; }
    }

    function search() {
      var query = input.value.trim();
      var q = norm(query);
      if (clearBtn) clearBtn.classList.toggle("on", query.length > 0);
      if (!query) { reset(); return; }

      var tokens = q.split(/\s+/).filter(function (t) { return t.length >= 2; });
      if (!tokens.length) {
        reset();
        if (statusEl) { statusEl.textContent = "Введите хотя бы два символа — имя, место или событие."; statusEl.hidden = false; }
        return;
      }

      var hits = [];
      prepared.forEach(function (entry) {
        var ok = tokens.every(function (t) {
          return entry.t.indexOf(t) >= 0 || entry.k.indexOf(t) >= 0 || entry.x.indexOf(t) >= 0;
        });
        if (!ok) return;
        var score = 0;
        tokens.forEach(function (t) {
          if (entry.t.indexOf(t) >= 0) score += 14;
          if (entry.k.indexOf(t) >= 0) score += 4;
          if (entry.t.indexOf(q) >= 0) score += 10;
          var cnt = 0, pos = 0;
          while (cnt < 8 && (pos = entry.x.indexOf(t, pos)) >= 0) { cnt += 1; pos += t.length; }
          score += cnt;
        });
        hits.push({ entry: entry, score: score });
      });

      hits.sort(function (a, b) { return b.score - a.score || a.entry.n - b.entry.n; });
      var top = hits.slice(0, 12);

      if (!top.length) {
        reset();
        if (statusEl) {
          statusEl.textContent = "По запросу «" + query + "» ничего не найдено. Попробуйте другое слово или загляните в содержание.";
          statusEl.hidden = false;
        }
        return;
      }

      resultsEl.innerHTML = top.map(function (h) {
        var e = h.entry.e;
        var text = snippet(h.entry, tokens[0]);
        return '<li><a href="' + safeHref(e.u) + '">' +
          '<span class="rk">' + escapeHtml(e.k || "") + '</span>' +
          '<span class="rt">' + highlight(e.t || "", tokens) + '</span>' +
          (text ? '<span class="rs">' + highlight(text, tokens) + '</span>' : "") +
          '</a></li>';
      }).join("");

      if (statusEl) {
        statusEl.textContent = "Найдено: " + hits.length + ". Показано: " + top.length + ".";
        statusEl.hidden = false;
      }
    }

    function runNow() { window.clearTimeout(timer); search(); }

    on(input, "input", function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(search, 140);
    });
    on(input, "keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); runNow(); }
      else if (e.key === "Escape") { input.value = ""; runNow(); }
    });
    on(clearBtn, "click", function () { input.value = ""; runNow(); input.focus(); });
    each(document.querySelectorAll("[data-q]"), function (b) {
      on(b, "click", function () {
        input.value = b.getAttribute("data-q") || "";
        runNow();
        if (input.focus) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
      });
    });
    on(document, "keydown", function (e) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(e.target)) return;
      e.preventDefault();
      input.focus();
      input.select();
    });
  }

  /* ---------------- запуск ---------------- */

  function init() {
    paintTheme(themeFromAttr());
    paintFs();
    on(document, "click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var tb = t.closest("[data-theme-set]");
      if (tb) { setTheme(tb.getAttribute("data-theme-set")); return; }
      var fb = t.closest("[data-fs-step]");
      if (fb && !fb.disabled) { setFs(fsIndex + parseInt(fb.getAttribute("data-fs-step"), 10)); }
    });
    initScroll();
    initBookmark();
    initKeys();
    initHome();
    initSearch();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
