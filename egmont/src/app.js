import { CHAPTERS, getPageMeta, renderBodyInner } from "./data/render.js";

(function () {
  "use strict";

  var KEY = "egmont:";
  var TOTAL_CHAPTERS = CHAPTERS.length;
  var scrollCleanup = null;
  var multiPageStatus = null; // null = unknown, true = real .html files served, false = single-file fallback

  var VALID_PAGES = { index: true, personazhi: true, "o-tragedii": true };
  for (var idx = 0; idx < CHAPTERS.length; idx++) {
    VALID_PAGES[CHAPTERS[idx].slug] = true;
  }

  function getStore(k, fallback) {
    try {
      var v = localStorage.getItem(KEY + k);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function setStore(k, v) {
    try {
      localStorage.setItem(KEY + k, v);
    } catch (e) {}
  }

  function readJSON(k, fallback) {
    try {
      var raw = getStore(k, "");
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function scrollFraction() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (max <= 0) return 1;
    var cur = window.pageYOffset || h.scrollTop || 0;
    return Math.min(1, Math.max(0, cur / max));
  }

  function applyTheme(t) {
    var root = document.documentElement;
    root.setAttribute("data-theme", t);
    setStore("theme", t);
    var btns = document.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute(
        "aria-pressed",
        btns[i].getAttribute("data-set-theme") === t ? "true" : "false"
      );
    }
  }

  function stepFontSize(delta) {
    var root = document.documentElement;
    var cur = parseInt(root.getAttribute("data-fs") || "1", 10);
    if (isNaN(cur)) cur = 1;
    var next = Math.max(0, Math.min(3, cur + delta));
    root.setAttribute("data-fs", String(next));
    setStore("fs", String(next));
  }

  function paintReadMarks() {
    var readMap = readJSON("read", {});
    var marks = document.querySelectorAll("[data-read-mark]");
    for (var i = 0; i < marks.length; i++) {
      var s = marks[i].getAttribute("data-read-mark");
      marks[i].textContent = readMap[s] ? "✓" : "";
      marks[i].title = readMap[s] ? "Глава прочитана" : "";
    }
    var badges = document.querySelectorAll("[data-done-badge]");
    for (var j = 0; j < badges.length; j++) {
      var bs = badges[j].getAttribute("data-done-badge");
      badges[j].hidden = !readMap[bs];
    }
    var stat = document.getElementById("read-stat");
    if (stat) {
      var count = Object.keys(readMap).length;
      stat.textContent = count > 0 ? "Прочитано: " + count + " из " + TOTAL_CHAPTERS : "";
    }
  }

  function handleHashTarget(hash) {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    var posMatch = hash.match(/^#pos=([0-9.]+)/);
    if (posMatch) {
      var frac = parseFloat(posMatch[1]);
      if (!isNaN(frac)) {
        setTimeout(function () {
          var h = document.documentElement;
          window.scrollTo(0, (h.scrollHeight - h.clientHeight) * frac);
        }, 25);
      }
      return;
    }
    var targetId = hash.slice(1);
    if (targetId) {
      var el = document.getElementById(targetId);
      if (el) {
        el.classList.add("is-highlighted");
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo(0, 0);
  }

  function bindPage() {
    if (scrollCleanup) {
      scrollCleanup();
      scrollCleanup = null;
    }

    var root = document.documentElement;
    applyTheme(root.getAttribute("data-theme") || "paper");

    var themeBtns = document.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < themeBtns.length; i++) {
      themeBtns[i].addEventListener("click", function (e) {
        applyTheme(e.currentTarget.getAttribute("data-set-theme"));
      });
    }

    var up = document.getElementById("fs-up");
    var dn = document.getElementById("fs-down");
    if (up) up.addEventListener("click", function () { stepFontSize(1); });
    if (dn) dn.addEventListener("click", function () { stepFontSize(-1); });

    var openDrawer = document.getElementById("open-drawer");
    var closeDrawer = document.getElementById("close-drawer");
    var drawer = document.getElementById("scenes-drawer");
    function setDrawer(open) {
      if (!drawer || !openDrawer) return;
      drawer.hidden = !open;
      openDrawer.setAttribute("aria-expanded", open ? "true" : "false");
    }
    if (openDrawer && drawer) {
      openDrawer.addEventListener("click", function () { setDrawer(drawer.hidden); });
      if (closeDrawer) closeDrawer.addEventListener("click", function () { setDrawer(false); });
      drawer.addEventListener("click", function (e) {
        if (e.target === drawer) setDrawer(false);
      });
    }

    paintReadMarks();

    var body = document.body;
    var slug = body.getAttribute("data-slug");
    var title = body.getAttribute("data-title");
    var bar = document.getElementById("bar");
    var tick = false;

    function updateProgress() {
      tick = false;
      var p = scrollFraction();
      if (bar) {
        var h = document.documentElement;
        var hasScroll = h.scrollHeight - h.clientHeight > 20;
        bar.style.width = (hasScroll ? p * 100 : 0).toFixed(1) + "%";
      }
      if (slug) {
        setStore("last", JSON.stringify({ slug: slug, title: title, pos: +p.toFixed(3) }));
        if (p >= 0.78) {
          var readMap = readJSON("read", {});
          if (!readMap[slug]) {
            readMap[slug] = 1;
            setStore("read", JSON.stringify(readMap));
            paintReadMarks();
          }
        }
      }
    }

    function onScroll() {
      if (tick) return;
      tick = true;
      requestAnimationFrame(updateProgress);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    scrollCleanup = function () {
      window.removeEventListener("scroll", onScroll);
    };
    updateProgress();

    var bmBtn = document.getElementById("bm");
    function paintBm() {
      if (!bmBtn || !slug) return;
      var all = readJSON("bm", {});
      var active = !!all[slug];
      bmBtn.setAttribute("aria-pressed", active ? "true" : "false");
      bmBtn.textContent = active ? "В закладках (снять)" : "Поставить закладку";
    }
    if (bmBtn && slug) {
      paintBm();
      bmBtn.addEventListener("click", function () {
        var all = readJSON("bm", {});
        if (all[slug]) {
          delete all[slug];
        } else {
          all[slug] = { title: title, pos: +scrollFraction().toFixed(3) };
        }
        setStore("bm", JSON.stringify(all));
        paintBm();
      });
    }

    if (body.classList.contains("page-home")) {
      function fmtPos(p) {
        var pct = Math.round((p || 0) * 100);
        return pct < 2 ? "начало главы" : pct + "%";
      }

      var last = readJSON("last", null);
      var resumeEl = document.getElementById("resume");
      if (last && last.slug && resumeEl) {
        resumeEl.hidden = false;
        resumeEl.innerHTML =
          'Вы остановились на главе: <a href="' +
          esc(last.slug) +
          ".html#pos=" +
          last.pos +
          '">' +
          esc(last.title) +
          "</a> (" +
          fmtPos(last.pos) +
          ")";
      }

      var bmList = document.getElementById("bm-list");
      var mineBox = document.getElementById("mine");
      function renderBookmarksList() {
        if (!bmList || !mineBox) return;
        var all = readJSON("bm", {});
        var keys = Object.keys(all);
        mineBox.hidden = keys.length === 0;
        bmList.innerHTML = "";
        for (var k = 0; k < keys.length; k++) {
          var key = keys[k];
          var item = all[key];
          var li = document.createElement("li");
          li.innerHTML =
            '<a href="' +
            esc(key) +
            ".html#pos=" +
            item.pos +
            '">' +
            esc(item.title) +
            " (" +
            fmtPos(item.pos) +
            ')</a><button type="button" data-del="' +
            esc(key) +
            '">Удалить</button>';
          bmList.appendChild(li);
        }
      }
      if (bmList) {
        bmList.addEventListener("click", function (e) {
          var delKey = e.target && e.target.getAttribute && e.target.getAttribute("data-del");
          if (!delKey) return;
          var all = readJSON("bm", {});
          delete all[delKey];
          setStore("bm", JSON.stringify(all));
          renderBookmarksList();
        });
        renderBookmarksList();
      }

      var chips = document.querySelectorAll(".toc .chip");
      var groups = document.querySelectorAll(".toc-group");
      for (var c = 0; c < chips.length; c++) {
        chips[c].addEventListener("click", function (e) {
          var filter = e.currentTarget.getAttribute("data-filter");
          for (var a = 0; a < chips.length; a++) {
            chips[a].setAttribute("aria-pressed", chips[a] === e.currentTarget ? "true" : "false");
          }
          for (var b = 0; b < groups.length; b++) {
            groups[b].hidden = !(filter === "all" || groups[b].getAttribute("data-group") === filter);
          }
        });
      }
    }

    var searchInput = document.getElementById("person-search");
    var pChips = document.querySelectorAll(".p-chip");
    var pSections = document.querySelectorAll(".p-section");
    var activePGroup = "all";

    function filterPersons() {
      var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
      for (var s = 0; s < pSections.length; s++) {
        var sec = pSections[s];
        var gKey = sec.getAttribute("data-psection");
        var groupMatch = activePGroup === "all" || activePGroup === gKey;
        var items = sec.querySelectorAll("li[data-search]");
        var visibleCount = 0;
        for (var m = 0; m < items.length; m++) {
          var hay = items[m].getAttribute("data-search") || "";
          var show = groupMatch && (!q || hay.indexOf(q) !== -1);
          items[m].hidden = !show;
          if (show) visibleCount++;
        }
        sec.hidden = visibleCount === 0;
      }
    }

    if (searchInput) {
      searchInput.addEventListener("input", filterPersons);
    }
    for (var pc = 0; pc < pChips.length; pc++) {
      pChips[pc].addEventListener("click", function (e) {
        activePGroup = e.currentTarget.getAttribute("data-pgroup") || "all";
        for (var x = 0; x < pChips.length; x++) {
          pChips[x].setAttribute("aria-pressed", pChips[x] === e.currentTarget ? "true" : "false");
        }
        filterPersons();
      });
    }
  }

  function renderInPlace(pageKey, hash, pushHistory) {
    var meta = getPageMeta(pageKey);
    document.title = meta.title;
    var body = document.body;
    body.className = meta.bodyClass;
    body.setAttribute("data-page", pageKey);
    if (meta.slug) {
      body.setAttribute("data-slug", meta.slug);
      body.setAttribute("data-title", meta.shortTitle);
    } else {
      body.removeAttribute("data-slug");
      body.removeAttribute("data-title");
    }
    body.innerHTML = renderBodyInner(pageKey);
    if (pushHistory) {
      try {
        history.pushState({ pageKey: pageKey, hash: hash || "" }, meta.title, "#" + pageKey + (hash || ""));
      } catch (e) {}
    }
    bindPage();
    handleHashTarget(hash || "");
  }

  function detectMultiPage() {
    if (multiPageStatus !== null) return Promise.resolve(multiPageStatus);
    var proto = location.protocol;
    if (proto === "file:") {
      multiPageStatus = true;
      return Promise.resolve(true);
    }
    if (proto === "blob:" || proto === "about:" || proto === "data:") {
      multiPageStatus = false;
      return Promise.resolve(false);
    }
    return fetch("tir.html", { method: "GET", credentials: "same-origin" })
      .then(function (res) {
        if (!res.ok) {
          multiPageStatus = false;
          return false;
        }
        return res.text().then(function (txt) {
          multiPageStatus = txt.indexOf('data-egmont-static="1"') !== -1;
          return multiPageStatus;
        });
      })
      .catch(function () {
        multiPageStatus = false;
        return false;
      });
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var rawHref = a.getAttribute("href") || "";
    if (rawHref.charAt(0) === "#" && rawHref.length > 1) {
      var anchorEl = document.getElementById(rawHref.slice(1));
      if (anchorEl) {
        e.preventDefault();
        anchorEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }
    var m = rawHref.match(/^([a-z0-9-]+)\.html(#.*)?$/i);
    if (!m) return;
    var pageKey = m[1].toLowerCase();
    var hash = m[2] || "";
    if (!VALID_PAGES[pageKey]) return;

    if (multiPageStatus === true) return; // Let browser navigate natively to .html file

    e.preventDefault();
    if (multiPageStatus === false) {
      renderInPlace(pageKey, hash, true);
      return;
    }

    detectMultiPage().then(function (hasStaticFiles) {
      if (hasStaticFiles) {
        location.href = rawHref;
      } else {
        renderInPlace(pageKey, hash, true);
      }
    });
  });

  window.addEventListener("popstate", function (e) {
    if (multiPageStatus === false) {
      var st = e.state;
      if (st && st.pageKey && VALID_PAGES[st.pageKey]) {
        renderInPlace(st.pageKey, st.hash || "", false);
      } else {
        renderInPlace("index", "", false);
      }
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      var drawer = document.getElementById("scenes-drawer");
      var openBtn = document.getElementById("open-drawer");
      if (drawer && !drawer.hidden) {
        drawer.hidden = true;
        if (openBtn) openBtn.setAttribute("aria-expanded", "false");
        return;
      }
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    var rel = e.key === "ArrowRight" ? "next" : e.key === "ArrowLeft" ? "prev" : null;
    if (!rel) return;
    var link = document.querySelector('a[rel="' + rel + '"]');
    if (link) link.click();
  });

  bindPage();
  if (location.hash) {
    handleHashTarget(location.hash);
  }
})();
