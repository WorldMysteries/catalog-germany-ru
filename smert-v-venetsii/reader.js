/* Читалка «Смерть в Венеции»: тема, размер шрифта, оглавление, прогресс, навигация */
(function () {
  "use strict";

  var CHAPTERS = [
    { file: "chapter-1.html", roman: "I", title: "Глава первая", desc: "Прогулка в Мюнхене" },
    { file: "chapter-2.html", roman: "II", title: "Глава вторая", desc: "Жизнь и творчество Ашенбаха" },
    { file: "chapter-3.html", roman: "III", title: "Глава третья", desc: "Путешествие в Венецию" },
    { file: "chapter-4.html", roman: "IV", title: "Глава четвёртая", desc: "Лидо и Тадзио" },
    { file: "chapter-5.html", roman: "V", title: "Глава пятая", desc: "Холера в Венеции" }
  ];

  var SIZE_MIN = 15, SIZE_MAX = 26, SIZE_STEP = 1;
  var THEMES = ["light", "sepia", "dark"];
  var THEME_LABEL = { light: "Светлая", sepia: "Сепия", dark: "Ночная" };

  var root = document.documentElement;
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("venice_" + k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("venice_" + k, v); } catch (e) {} }
  };

  /* ---------- Тема ---------- */
  function applyTheme(name) {
    if (name === "light") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", name);
    store.set("theme", name);
    var btn = document.getElementById("themeBtn");
    if (btn) btn.setAttribute("title", "Тема: " + THEME_LABEL[name]);
    var lbl = document.getElementById("themeLabel");
    if (lbl) lbl.textContent = THEME_LABEL[name];
  }

  function cycleTheme() {
    var cur = store.get("theme", "light");
    var next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
    applyTheme(next);
  }

  /* ---------- Размер шрифта ---------- */
  function applySize(px) {
    px = Math.max(SIZE_MIN, Math.min(SIZE_MAX, px));
    root.style.setProperty("--reader-size", px + "px");
    store.set("size", String(px));
    var val = document.getElementById("sizeVal");
    if (val) val.textContent = px;
  }

  function currentSize() {
    var v = parseInt(store.get("size", "19"), 10);
    return isNaN(v) ? 19 : v;
  }

  /* ---------- Оглавление ---------- */
  function buildToc() {
    var ol = document.getElementById("tocList");
    if (!ol) return;
    var here = location.pathname.split("/").pop() || "index.html";
    ol.innerHTML = CHAPTERS.map(function (c) {
      var cls = c.file === here ? ' class="current"' : "";
      return '<li><a href="' + c.file + '"' + cls + '>' + c.roman + '. ' + c.title +
        '<span class="sub">' + c.desc + '</span></a></li>';
    }).join("");
  }

  function openToc(open) {
    var d = document.getElementById("tocDrawer");
    var o = document.getElementById("tocOverlay");
    if (!d || !o) return;
    d.classList.toggle("open", open);
    o.classList.toggle("open", open);
  }

  /* ---------- Прогресс чтения ---------- */
  function updateProgress() {
    var bar = document.getElementById("progress");
    if (!bar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    bar.style.width = Math.min(100, Math.max(0, pct)) + "%";
  }

  /* ---------- Текущая глава и соседи ---------- */
  function currentIndex() {
    var here = location.pathname.split("/").pop();
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].file === here) return i;
    return -1;
  }

  /* ---------- Клавиатура ---------- */
  function onKey(e) {
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var idx = currentIndex();
    if (e.key === "Escape") openToc(false);
    var drawer = document.getElementById("tocDrawer");
    if ((e.key === "t" || e.key === "T") && drawer) openToc(!drawer.classList.contains("open"));
    if (e.key === "+" || e.key === "=") applySize(currentSize() + SIZE_STEP);
    if (e.key === "-" || e.key === "_") applySize(currentSize() - SIZE_STEP);
    if (idx < 0) return;
    if (e.key === "ArrowRight" && idx < CHAPTERS.length - 1) location.href = CHAPTERS[idx + 1].file;
    if (e.key === "ArrowLeft" && idx > 0) location.href = CHAPTERS[idx - 1].file;
  }

  /* ---------- Инициализация ---------- */
  function init() {
    applyTheme(store.get("theme", "light"));
    applySize(currentSize());
    buildToc();

    var bind = function (id, fn) { var el = document.getElementById(id); if (el) el.addEventListener("click", fn); };
    bind("themeBtn", cycleTheme);
    bind("tocBtn", function () { openToc(true); });
    bind("tocClose", function () { openToc(false); });
    bind("tocOverlay", function () { openToc(false); });
    bind("sizeUp", function () { applySize(currentSize() + SIZE_STEP); });
    bind("sizeDown", function () { applySize(currentSize() - SIZE_STEP); });
    bind("toTop", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

    // Первый абзац главы — с буквицей
    var first = document.querySelector(".text p");
    if (first) first.classList.add("first");

    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    document.addEventListener("keydown", onKey);
    updateProgress();

    // Запоминаем место чтения
    var idx = currentIndex();
    if (idx >= 0) {
      store.set("last", CHAPTERS[idx].file);
      var saved = parseFloat(store.get("pos_" + CHAPTERS[idx].file, "0"));
      if (saved > 0 && location.hash === "") {
        setTimeout(function () { window.scrollTo(0, saved); }, 30);
      }
      var saveTimer = null;
      window.addEventListener("scroll", function () {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          store.set("pos_" + CHAPTERS[idx].file, String(window.scrollY));
        }, 300);
      }, { passive: true });
    }

    // Кнопка «продолжить чтение» на главной
    var cont = document.getElementById("continueLink");
    if (cont) {
      var last = store.get("last", "");
      var lastIdx = CHAPTERS.map(function (c) { return c.file; }).indexOf(last);
      if (lastIdx >= 0) {
        cont.href = last;
        cont.textContent = "Продолжить: " + CHAPTERS[lastIdx].roman + ". " + CHAPTERS[lastIdx].desc;
        cont.style.display = "inline-flex";
      }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
