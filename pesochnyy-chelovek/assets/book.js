(function () {
  var KEY = "sandman:";
  var root = document.documentElement;
  function get(k, d) { try { var v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} }

  // ---- theme & font (applied early) ----
  var theme = get("theme", "light");
  var fs = get("fs", 19);
  function applyTheme() { root.setAttribute("data-theme", theme); markSwatches(); }
  function applyFs() { root.style.setProperty("--fs", fs + "px"); var o = document.getElementById("fsVal"); if (o) o.textContent = fs; }
  applyTheme(); applyFs();

  function markSwatches() {
    var s = document.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < s.length; i++) s[i].classList.toggle("on", s[i].getAttribute("data-set-theme") === theme);
  }

  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var body = document.body;
    var page = body.getAttribute("data-page");
    var title = body.getAttribute("data-title") || document.title;
    var isChapter = body.hasAttribute("data-chapter");
    applyFs(); markSwatches();

    // ---- drawer ----
    function toggleDrawer(open) { body.classList.toggle("drawer-open", open); }
    on("#tocBtn", "click", function () { toggleDrawer(true); });
    on("#drawerBg", "click", function () { toggleDrawer(false); });
    on("#drawerClose", "click", function () { toggleDrawer(false); });

    // ---- settings ----
    var panel = document.getElementById("panel");
    on("#setBtn", "click", function (e) { e.stopPropagation(); panel.classList.toggle("open"); });
    document.addEventListener("click", function (e) { if (panel && panel.classList.contains("open") && !panel.contains(e.target)) panel.classList.remove("open"); });
    var sw = document.querySelectorAll("[data-set-theme]");
    for (var i = 0; i < sw.length; i++) sw[i].addEventListener("click", function () { theme = this.getAttribute("data-set-theme"); set("theme", theme); applyTheme(); });
    on("#fsMinus", "click", function () { fs = Math.max(15, fs - 1); set("fs", fs); applyFs(); });
    on("#fsPlus", "click", function () { fs = Math.min(26, fs + 1); set("fs", fs); applyFs(); });
    on("#fsReset", "click", function () { fs = 19; set("fs", fs); applyFs(); });

    // ---- read marks in TOCs ----
    var read = get("read", {});
    function paintRead() {
      var links = document.querySelectorAll("[data-slug]");
      for (var i = 0; i < links.length; i++) links[i].classList.toggle("read", !!read[links[i].getAttribute("data-slug")]);
    }
    paintRead();

    // ---- bookmarks ----
    var marks = get("marks", []);
    var bmBtn = document.getElementById("bmBtn");
    function hasMark() { for (var i = 0; i < marks.length; i++) if (marks[i].page === page) return true; return false; }
    function paintMark() { if (bmBtn) { var h = hasMark(); bmBtn.classList.toggle("on", h); bmBtn.title = h ? "Убрать закладку" : "Добавить закладку"; } }
    paintMark();
    if (bmBtn) bmBtn.addEventListener("click", function () {
      if (hasMark()) { marks = marks.filter(function (m) { return m.page !== page; }); toast("Закладка удалена"); }
      else { marks.push({ page: page, title: title, href: location.pathname.split("/").pop() || "index.html", y: scrollRatio() }); toast("Закладка сохранена"); }
      set("marks", marks); paintMark(); renderMarks();
    });
    function renderMarks() {
      var box = document.getElementById("marksList");
      if (!box) return;
      if (!marks.length) { box.innerHTML = "<p>Закладок пока нет. Нажмите ☆ в верхней панели на любой странице.</p>"; return; }
      var h = "<ul>";
      marks.forEach(function (m) { h += '<li><a href="' + m.href + '#resume=' + (m.y || 0).toFixed(3) + '">' + m.title + "</a></li>"; });
      box.innerHTML = h + "</ul>";
    }
    renderMarks();

    // ---- progress & position ----
    var bar = document.getElementById("progress");
    function scrollRatio() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      return h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 1;
    }
    var saveT;
    function onScroll() {
      var r = scrollRatio();
      if (bar) bar.style.width = (r * 100) + "%";
      if (!isChapter) return;
      clearTimeout(saveT);
      saveT = setTimeout(function () {
        set("last", { page: page, title: title, href: location.pathname.split("/").pop(), y: r });
        if (r > 0.92 && !read[page]) { read[page] = 1; set("read", read); paintRead(); toast("Глава отмечена как прочитанная"); }
      }, 300);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // restore position via #resume=0.42
    var m = location.hash.match(/resume=([\d.]+)/);
    if (m) {
      var y = parseFloat(m[1]);
      setTimeout(function () {
        root.style.scrollBehavior = "auto";
        window.scrollTo(0, y * (document.documentElement.scrollHeight - window.innerHeight));
        root.style.scrollBehavior = "";
      }, 60);
    }

    // ---- resume block on index ----
    var last = get("last", null);
    var rs = document.getElementById("resume");
    if (rs && last && last.href) {
      rs.innerHTML = 'Вы остановились на странице <a href="' + last.href + '#resume=' + (last.y || 0).toFixed(3) + '">«' + last.title + "»</a> — " + Math.round((last.y || 0) * 100) + "% прочитано.";
      rs.classList.add("show");
    }
    var cnt = document.getElementById("readCount");
    if (cnt) cnt.textContent = Object.keys(read).length;

    on("#resetProgress", "click", function (e) {
      e.preventDefault();
      if (!confirm("Сбросить прогресс чтения и закладки?")) return;
      read = {}; marks = []; set("read", read); set("marks", marks); set("last", null);
      paintRead(); renderMarks(); if (rs) rs.classList.remove("show"); if (cnt) cnt.textContent = 0; toast("Прогресс сброшен");
    });

    // ---- keyboard ----
    document.addEventListener("keydown", function (e) {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") { toggleDrawer(false); if (panel) panel.classList.remove("open"); }
      var rel = e.key === "ArrowLeft" ? "prev" : e.key === "ArrowRight" ? "next" : null;
      if (!rel) return;
      var l = document.querySelector('link[rel="' + rel + '"]');
      if (l) location.href = l.getAttribute("href");
    });

    function on(sel, ev, fn) { var el = document.querySelector(sel); if (el) el.addEventListener(ev, fn); }
  });
})();
