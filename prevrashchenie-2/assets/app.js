(function () {
"use strict";

var KEY = "prevraschenie:";
function get(k, d) {
  try {
    var v = localStorage.getItem(KEY + k);
    return v === null ? d : v;
  } catch (e) {
    return d;
  }
}
function set(k, v) {
  try {
    localStorage.setItem(KEY + k, v);
  } catch (e) {}
}
function readJSON(k, d) {
  try {
    var raw = get(k, "");
    return raw ? JSON.parse(raw) : d;
  } catch (e) {
    return d;
  }
}
function escHtml(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}

var root = document.documentElement;

function applyTheme(t) {
  root.setAttribute("data-theme", t);
  set("theme", t);
  var bs = document.querySelectorAll("[data-set-theme]");
  for (var i = 0; i < bs.length; i++) {
    bs[i].setAttribute("aria-pressed", bs[i].getAttribute("data-set-theme") === t ? "true" : "false");
  }
}

function stepFs(delta) {
  var cur = parseInt(root.getAttribute("data-fs") || "1", 10);
  if (isNaN(cur)) cur = 1;
  cur = Math.max(0, Math.min(4, cur + delta));
  root.setAttribute("data-fs", String(cur));
  set("fs", String(cur));
}

function toggleWide() {
  var on = root.getAttribute("data-wide") === "1";
  var next = on ? "0" : "1";
  if (next === "1") root.setAttribute("data-wide", "1");
  else root.removeAttribute("data-wide");
  set("wide", next);
  syncWideBtn();
}

function syncWideBtn() {
  var wb = document.getElementById("wide-btn");
  if (wb) wb.setAttribute("aria-pressed", root.getAttribute("data-wide") === "1" ? "true" : "false");
}

function getScrollRatio() {
  var h = document.documentElement;
  var max = h.scrollHeight - h.clientHeight;
  if (max <= 0) return 0;
  var y = window.pageYOffset || h.scrollTop || 0;
  return Math.min(1, Math.max(0, y / max));
}

function captureVisibleSnippet() {
  var ps = document.querySelectorAll(".text p");
  for (var i = 0; i < ps.length; i++) {
    var r = ps[i].getBoundingClientRect();
    if (r.bottom > 90 && r.top < window.innerHeight * 0.75) {
      var txt = (ps[i].textContent || "").trim().replace(/\s+/g, " ");
      if (txt.length > 110) txt = txt.slice(0, 107) + "…";
      return txt;
    }
  }
  return "";
}

var scrollTick = false;
function handleScroll() {
  if (scrollTick) return;
  scrollTick = true;
  requestAnimationFrame(function () {
    scrollTick = false;
    var bar = document.getElementById("bar");
    var slug = document.body.getAttribute("data-slug");
    var title = document.body.getAttribute("data-title");
    var part = document.body.getAttribute("data-part") || "";
    var p = getScrollRatio();
    if (bar) {
      bar.style.width = slug ? (p * 100).toFixed(1) + "%" : "0%";
    }
    if (slug && title) {
      var rounded = +p.toFixed(3);
      set("last", JSON.stringify({ slug: slug, title: title, part: part, pos: rounded }));
      var prog = readJSON("prog", {});
      var prevBest = prog[slug] || 0;
      if (rounded > prevBest) {
        prog[slug] = rounded;
        set("prog", JSON.stringify(prog));
      }
    }
  });
}

function paintBookmarkBtn() {
  var bm = document.getElementById("bm");
  var slug = document.body.getAttribute("data-slug");
  if (!bm || !slug) return;
  var all = readJSON("bm", {});
  var on = !!all[slug];
  bm.setAttribute("aria-pressed", on ? "true" : "false");
  bm.textContent = on ? "Закладка стоит (снять)" : "Поставить закладку";
}

function renderBookmarksList() {
  var box = document.getElementById("mine");
  var ul = document.getElementById("bm-list");
  if (!box || !ul) return;
  var all = readJSON("bm", {});
  var ks = Object.keys(all);
  box.hidden = ks.length === 0;
  ul.innerHTML = "";
  ks.forEach(function (k) {
    var item = all[k];
    var pct = Math.round((item.pos || 0) * 100);
    var li = document.createElement("li");
    var quoteHtml = item.quote ? '<span class="bm-quote">«' + escHtml(item.quote) + '»</span>' : "";
    li.innerHTML =
      '<div><a href="' +
      escHtml(k) +
      ".html#pos=" +
      (item.pos || 0) +
      '">' +
      escHtml(item.title) +
      " (" +
      pct +
      "%)</a>" +
      quoteHtml +
      '</div><button type="button" data-del-bm="' +
      escHtml(k) +
      '">Удалить</button>';
    ul.appendChild(li);
  });
}

function paintHomeState() {
  var home = document.querySelector(".page-home");
  if (!home) return;
  var last = readJSON("last", null);
  var rs = document.getElementById("resume");
  if (rs) {
    if (last && last.slug && last.title) {
      rs.hidden = false;
      rs.innerHTML =
        'Вы остановились на главе: <a href="' +
        escHtml(last.slug) +
        ".html#pos=" +
        (last.pos || 0) +
        '">' +
        escHtml(last.title) +
        "</a> (" +
        Math.round((last.pos || 0) * 100) +
        "%)";
    } else {
      rs.hidden = true;
    }
  }
  renderBookmarksList();

  var prog = readJSON("prog", {});
  var badges = document.querySelectorAll("[data-badge-for]");
  var doneCount = 0;
  for (var i = 0; i < badges.length; i++) {
    var s = badges[i].getAttribute("data-badge-for");
    var v = prog[s] || 0;
    if (v >= 0.85) {
      badges[i].textContent = "прочитано";
      badges[i].className = "read-badge done";
      doneCount++;
    } else if (v > 0.03) {
      badges[i].textContent = Math.round(v * 100) + "%";
      badges[i].className = "read-badge";
    } else {
      badges[i].textContent = "";
      badges[i].className = "read-badge";
    }
  }
  var stats = document.getElementById("toc-stats");
  if (stats) {
    stats.textContent = doneCount > 0 ? "Прочитано: " + doneCount + " из " + badges.length : "";
  }
}

function restoreHashScroll() {
  var h = location.hash || "";
  var m = h.match(/pos=([0-9.]+)/);
  if (m) {
    var ratio = parseFloat(m[1]);
    if (!isNaN(ratio)) {
      setTimeout(function () {
        var doc = document.documentElement;
        window.scrollTo(0, (doc.scrollHeight - doc.clientHeight) * ratio);
      }, 30);
    }
    return;
  }
  var anchorMatch = h.match(/^#([a-z0-9_-]+)$/i);
  if (anchorMatch) {
    var el = document.getElementById(anchorMatch[1]);
    if (el) {
      setTimeout(function () {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 30);
    }
  }
}

function initPageInteractions() {
  applyTheme(root.getAttribute("data-theme") || "paper");
  syncWideBtn();
  paintBookmarkBtn();
  paintHomeState();
  handleScroll();
  restoreHashScroll();
}

function bindGlobalEvents() {
  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    // Close open jump-menu if clicking outside
    var openMenu = document.querySelector(".jump-menu[open]");
    if (openMenu && !target.closest(".jump-menu")) {
      openMenu.removeAttribute("open");
    }

    var themeBtn = target.closest("[data-set-theme]");
    if (themeBtn) {
      applyTheme(themeBtn.getAttribute("data-set-theme"));
      return;
    }

    if (target.closest("#fs-up")) {
      stepFs(1);
      return;
    }
    if (target.closest("#fs-down")) {
      stepFs(-1);
      return;
    }
    if (target.closest("#wide-btn")) {
      toggleWide();
      return;
    }

    var bmBtn = target.closest("#bm");
    if (bmBtn) {
      var slug = document.body.getAttribute("data-slug");
      var title = document.body.getAttribute("data-title");
      if (!slug || !title) return;
      var all = readJSON("bm", {});
      if (all[slug]) {
        delete all[slug];
      } else {
        all[slug] = {
          title: title,
          pos: +getScrollRatio().toFixed(3),
          quote: captureVisibleSnippet()
        };
      }
      set("bm", JSON.stringify(all));
      paintBookmarkBtn();
      return;
    }

    var delBtn = target.closest("[data-del-bm]");
    if (delBtn) {
      var delKey = delBtn.getAttribute("data-del-bm");
      var bms = readJSON("bm", {});
      delete bms[delKey];
      set("bm", JSON.stringify(bms));
      renderBookmarksList();
      return;
    }

    var chip = target.closest(".chip[data-filter]");
    if (chip) {
      var f = chip.getAttribute("data-filter");
      var chips = document.querySelectorAll(".chip[data-filter]");
      for (var i = 0; i < chips.length; i++) {
        chips[i].setAttribute("aria-pressed", chips[i] === chip ? "true" : "false");
      }
      var groups = document.querySelectorAll(".toc-group");
      for (var j = 0; j < groups.length; j++) {
        groups[j].hidden = !(f === "all" || groups[j].getAttribute("data-group") === f);
      }
      return;
    }
  });

  document.addEventListener("input", function (e) {
    var input = e.target;
    if (!input || input.id !== "char-search") return;
    var q = (input.value || "").trim().toLowerCase();
    var sections = document.querySelectorAll("[data-char-section]");
    for (var s = 0; s < sections.length; s++) {
      var cards = sections[s].querySelectorAll("[data-char-card]");
      var visibleInSec = 0;
      for (var c = 0; c < cards.length; c++) {
        var match = !q || (cards[c].textContent || "").toLowerCase().indexOf(q) !== -1;
        cards[c].hidden = !match;
        if (match) visibleInSec++;
      }
      sections[s].hidden = visibleInSec === 0;
    }
  });

  window.addEventListener("scroll", handleScroll, { passive: true });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      var openMenu = document.querySelector(".jump-menu[open]");
      if (openMenu) openMenu.removeAttribute("open");
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    var rel = e.key === "ArrowRight" ? "next" : e.key === "ArrowLeft" ? "prev" : null;
    if (!rel) return;
    var link = document.querySelector('.pager a[rel="' + rel + '"]');
    if (link) link.click();
  });
}

bindGlobalEvents();
initPageInteractions();
})();
