/* Поведение страниц издания: тема, размер шрифта, меню, прогресс, закладки. */
(function () {
  "use strict";

  var KEY = "taugenichts:";
  var root = document.documentElement;
  var body = document.body;
  var THEMES = ["day", "sepia", "night"];
  var FS_MIN = 0;
  var FS_MAX = 4;
  var FS_NAMES = ["самый мелкий", "мелкий", "обычный", "крупный", "самый крупный"];
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function get(k, d) { try { var v = localStorage.getItem(KEY + k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(KEY + k, v); } catch (e) {} }
  function readJSON(k, d) { try { var v = JSON.parse(get(k, "")); return v || d; } catch (e) { return d; } }
  function writeJSON(k, v) { set(k, JSON.stringify(v)); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function plural(n, one, few, many) {
    var a = Math.abs(n) % 100;
    var b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  /* ——— всплывающее сообщение ——— */
  var toastEl = $("#toast");
  var toastTimer = 0;
  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove("show"); }, 2300);
  }

  /* ——— тема оформления ——— */
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    return THEMES.indexOf(t) >= 0 ? t : "day";
  }
  function applyTheme(t) {
    if (THEMES.indexOf(t) < 0) t = "day";
    root.setAttribute("data-theme", t);
    set("theme", t);
    $all("[data-theme-set]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-theme-set") === t ? "true" : "false");
    });
  }
  $all("[data-theme-set]").forEach(function (b) {
    b.addEventListener("click", function () { applyTheme(b.getAttribute("data-theme-set")); });
  });
  applyTheme(currentTheme());

  /* ——— размер шрифта ——— */
  function currentFs() {
    var f = parseInt(root.getAttribute("data-fs"), 10);
    return (f >= FS_MIN && f <= FS_MAX) ? f : 2;
  }
  function applyFs(f, announce) {
    f = clamp(f, FS_MIN, FS_MAX);
    root.setAttribute("data-fs", String(f));
    set("fs", String(f));
    $all("[data-fs-step]").forEach(function (b) {
      var step = parseInt(b.getAttribute("data-fs-step"), 10);
      b.disabled = (step < 0 && f <= FS_MIN) || (step > 0 && f >= FS_MAX);
    });
    if (announce) showToast("Шрифт: " + FS_NAMES[f]);
  }
  $all("[data-fs-step]").forEach(function (b) {
    b.addEventListener("click", function () {
      applyFs(currentFs() + parseInt(b.getAttribute("data-fs-step"), 10), true);
    });
  });
  applyFs(currentFs(), false);

  /* ——— меню на узких экранах ——— */
  var top = $(".top");
  var menuBtn = $(".menu-btn");
  function menuOpen() { return !!(top && top.getAttribute("data-menu") === "open"); }
  function setMenu(open) {
    if (!top || !menuBtn) return;
    if (open) top.setAttribute("data-menu", "open"); else top.removeAttribute("data-menu");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  }
  if (menuBtn && top) {
    menuBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setMenu(!menuOpen());
    });
    document.addEventListener("click", function (e) {
      if (menuOpen() && !top.contains(e.target)) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuOpen()) { setMenu(false); if (menuBtn) menuBtn.focus(); }
    });
    var mq = window.matchMedia ? window.matchMedia("(min-width: 56.26rem)") : null;
    if (mq) {
      var onMq = function () { if (mq.matches) setMenu(false); };
      if (mq.addEventListener) mq.addEventListener("change", onMq);
      else if (mq.addListener) mq.addListener(onMq);
    }
  }

  /* ——— кнопка «наверх» ——— */
  var toTop = $("#to-top");
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
    var queuedTop = false;
    var checkTop = function () {
      if (queuedTop) return;
      queuedTop = true;
      window.requestAnimationFrame(function () {
        queuedTop = false;
        var y = window.pageYOffset || document.documentElement.scrollTop || 0;
        toTop.classList.toggle("show", y > 720);
      });
    };
    window.addEventListener("scroll", checkTop, { passive: true });
    checkTop();
  }

  /* ——— страница главы ——— */
  var slug = body.getAttribute("data-slug");
  var chTitle = body.getAttribute("data-title") || "";
  var chNum = parseInt(body.getAttribute("data-num"), 10) || 0;
  var bar = $("#progress-bar");

  function scrollPos() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var y = window.pageYOffset || h.scrollTop || 0;
    return max > 0 ? clamp(y / max, 0, 1) : 0;
  }

  if (slug) {
    var queued = false;
    var savePos = function (p) {
      p = +p.toFixed(3);
      var last = readJSON("last", null);
      if (!last || last.slug !== slug || Math.abs((Number(last.pos) || 0) - p) > 0.004) {
        writeJSON("last", { slug: slug, num: chNum, title: chTitle, pos: p });
      }
      var all = readJSON("progress", {});
      if (!all || typeof all !== "object") all = {};
      if (!(Number(all[slug]) >= p)) {
        all[slug] = p;
        writeJSON("progress", all);
      }
    };
    var frame = function () {
      queued = false;
      var p = scrollPos();
      if (bar) bar.style.width = (p * 100).toFixed(1) + "%";
      if (p > 0.012) savePos(p);
    };
    var onScroll = function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(frame);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    /* восстановление позиции из ссылки вида glava-04.html#pos=0.372 */
    var m = /^#pos=([0-9.]+)$/.exec(window.location.hash || "");
    if (m) {
      var target = clamp(parseFloat(m[1]) || 0, 0, 1);
      try { if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual"; } catch (e) {}
      var restore = function () {
        var h = document.documentElement;
        window.scrollTo(0, Math.max(0, (h.scrollHeight - h.clientHeight) * target));
        onScroll();
      };
      if (document.readyState === "complete") restore();
      else window.addEventListener("load", restore);
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(function () {
          if ((window.pageYOffset || 0) < 2) restore();
        });
      }
    }
    onScroll();

    /* закладка */
    var bmBtn = $("#bookmark");
    if (bmBtn) {
      var bmLabel = $(".bm-label", bmBtn);
      var paintBm = function () {
        var all = readJSON("bookmarks", {}) || {};
        var on = !!all[slug];
        bmBtn.setAttribute("aria-pressed", on ? "true" : "false");
        if (bmLabel) bmLabel.textContent = on ? "Закладка стоит" : "Поставить закладку";
      };
      paintBm();
      bmBtn.addEventListener("click", function () {
        var all = readJSON("bookmarks", {}) || {};
        if (all[slug]) {
          delete all[slug];
          writeJSON("bookmarks", all);
          paintBm();
          showToast("Закладка снята");
        } else {
          all[slug] = { num: chNum, title: chTitle, pos: +scrollPos().toFixed(3) };
          writeJSON("bookmarks", all);
          paintBm();
          showToast("Закладка поставлена");
        }
      });
    }

    /* листание главы стрелками */
    document.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var t = e.target;
      var tag = t && t.tagName ? t.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
      if (menuOpen()) return;
      var sel = e.key === "ArrowRight" ? 'a[rel="next"]' : e.key === "ArrowLeft" ? 'a[rel="prev"]' : null;
      if (!sel) return;
      var a = document.querySelector(sel);
      if (a && a.href) {
        e.preventDefault();
        window.location.href = a.href;
      }
    });
  }

  /* ——— главная страница ——— */
  if (body.getAttribute("data-page") === "home") {
    var cards = $all("[data-progress-for]");
    var known = {};
    cards.forEach(function (c) { known[c.getAttribute("data-progress-for")] = true; });
    var progress = readJSON("progress", {}) || {};

    var doneCount = 0;
    cards.forEach(function (card) {
      var id = card.getAttribute("data-progress-for");
      var p = clamp(Number(progress[id]) || 0, 0, 1);
      var done = p >= 0.97;
      if (done) doneCount++;
      var fill = card.querySelector(".toc-bar span");
      if (fill) fill.style.width = p > 0 ? Math.max(3, Math.round(p * 100)) + "%" : "0%";
      card.setAttribute("data-done", done ? "1" : "0");
      var mark = card.querySelector(".toc-mark");
      var wrap = card.querySelector(".toc-mark-wrap");
      if (mark && wrap) {
        if (done) { wrap.hidden = false; mark.textContent = "прочитано"; }
        else if (p > 0.02) { wrap.hidden = false; mark.textContent = "прочитано " + Math.round(p * 100) + "%"; }
        else { wrap.hidden = true; mark.textContent = ""; }
      }
    });

    var stat = $("#read-stat");
    if (stat && doneCount > 0) {
      stat.hidden = false;
      var st = $("#read-stat-text");
      var sp = $("#read-stat-pct");
      var sf = $("#read-stat-fill");
      var share = Math.round((doneCount / cards.length) * 100);
      if (st) st.textContent = "Прочитано " + doneCount + " " + plural(doneCount, "глава", "главы", "глав") + " из " + cards.length;
      if (sp) sp.textContent = share + "%";
      if (sf) sf.style.width = share + "%";
    }

    var last = readJSON("last", null);
    var resume = $("#resume");
    if (resume && last && last.slug && known[last.slug]) {
      resume.hidden = false;
      var rl = $("#resume-link");
      var rt = $("#resume-title");
      var rp = $("#resume-pct");
      var lp = clamp(Number(last.pos) || 0, 0, 1);
      if (rl) rl.href = last.slug + ".html" + (lp > 0.02 && lp < 0.97 ? "#pos=" + lp.toFixed(3) : "");
      if (rt) rt.textContent = "Глава " + (Number(last.num) || "") + ". " + (last.title || "");
      if (rp) rp.textContent = Math.round(lp * 100) + "%";
    }

    var bmBox = $("#bookmarks");
    var bmList = $("#bookmark-list");
    var bms = readJSON("bookmarks", {}) || {};
    var bmKeys = Object.keys(bms).filter(function (k) {
      return known[k] && bms[k] && bms[k].title;
    });
    if (bmBox && bmList && bmKeys.length) {
      bmKeys.sort(function (a, b) {
        return (Number(bms[a].num) || 0) - (Number(bms[b].num) || 0);
      });
      bmList.innerHTML = bmKeys.map(function (k) {
        var b = bms[k];
        var pct = Math.round(clamp(Number(b.pos) || 0, 0, 1) * 100);
        return '<li><span><a href="' + esc(k) + '.html#pos=' + (Number(b.pos) || 0) + '">Глава ' +
          (Number(b.num) || "") + ". " + esc(b.title) + '</a><span class="bm-pct">' + pct +
          '%</span></span><button type="button" data-bm-remove="' + esc(k) + '" aria-label="Убрать закладку">убрать</button></li>';
      }).join("");
      bmBox.hidden = false;
      bmList.addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest("[data-bm-remove]") : null;
        if (!btn) return;
        var k = btn.getAttribute("data-bm-remove");
        var all = readJSON("bookmarks", {}) || {};
        if (all[k]) {
          delete all[k];
          writeJSON("bookmarks", all);
        }
        var li = btn.closest("li");
        if (li && li.parentNode) li.parentNode.removeChild(li);
        if (!bmList.children.length) bmBox.hidden = true;
        showToast("Закладка снята");
      });
    }
  }
})();
