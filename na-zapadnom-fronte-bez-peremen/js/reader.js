/* Общий скрипт сайта: настройки чтения, прогресс, навигация по главам */
(function () {
  "use strict";

  var CHAPTERS = [
    { file: "chapter-01.html", title: "Школьный класс и призыв" },
    { file: "chapter-02.html", title: "Учебка под началом Химмельштоса" },
    { file: "chapter-03.html", title: "Первый день на фронте" },
    { file: "chapter-04.html", title: "Смерть Кеммериха" },
    { file: "chapter-05.html", title: "Окопная жизнь" },
    { file: "chapter-06.html", title: "Тихий день и вши" },
    { file: "chapter-07.html", title: "Тыл и первый отпуск" },
    { file: "chapter-08.html", title: "Дом, которого больше нет" },
    { file: "chapter-09.html", title: "Возвращение на передовую" },
    { file: "chapter-10.html", title: "Воронка" },
    { file: "chapter-11.html", title: "Потери" },
    { file: "chapter-12.html", title: "Тихий день" }
  ];

  var KEY = "zapad-reader";
  var defaults = { theme: "light", font: "serif", size: 19, width: 680 };
  var prefs = load();

  function load() {
    try {
      return Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || "{}"));
    } catch (e) {
      return Object.assign({}, defaults);
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function applyPrefs() {
    var root = document.documentElement;
    root.setAttribute("data-theme", prefs.theme);
    root.setAttribute("data-font", prefs.font);
    root.style.setProperty("--font-size", prefs.size + "px");
    root.style.setProperty("--line-width", prefs.width + "px");
    document.querySelectorAll("[data-set-theme]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-set-theme") === prefs.theme);
    });
    document.querySelectorAll("[data-set-font]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-set-font") === prefs.font);
    });
    document.querySelectorAll("[data-set-width]").forEach(function (b) {
      b.classList.toggle("active", Number(b.getAttribute("data-set-width")) === prefs.width);
    });
    var label = document.getElementById("size-label");
    if (label) label.textContent = prefs.size + "px";
  }

  function bindSettings() {
    var panel = document.getElementById("settings");
    var toggle = document.getElementById("settings-toggle");
    if (toggle && panel) {
      toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        panel.classList.toggle("open");
      });
      document.addEventListener("click", function (e) {
        if (!panel.contains(e.target) && e.target !== toggle) panel.classList.remove("open");
      });
    }
    document.querySelectorAll("[data-set-theme]").forEach(function (b) {
      b.addEventListener("click", function () { prefs.theme = b.getAttribute("data-set-theme"); save(); applyPrefs(); });
    });
    document.querySelectorAll("[data-set-font]").forEach(function (b) {
      b.addEventListener("click", function () { prefs.font = b.getAttribute("data-set-font"); save(); applyPrefs(); });
    });
    document.querySelectorAll("[data-set-width]").forEach(function (b) {
      b.addEventListener("click", function () { prefs.width = Number(b.getAttribute("data-set-width")); save(); applyPrefs(); });
    });
    var inc = document.getElementById("size-up");
    var dec = document.getElementById("size-down");
    if (inc) inc.addEventListener("click", function () { prefs.size = Math.min(28, prefs.size + 1); save(); applyPrefs(); });
    if (dec) dec.addEventListener("click", function () { prefs.size = Math.max(14, prefs.size - 1); save(); applyPrefs(); });
  }

  function currentFile() {
    var p = location.pathname.split("/").pop();
    return p || "index.html";
  }

  function buildChapterNav() {
    var host = document.getElementById("chapter-nav");
    if (!host) return;
    var idx = -1;
    var cur = currentFile();
    CHAPTERS.forEach(function (c, i) { if (c.file === cur) idx = i; });
    if (idx === -1) return;
    var html = "";
    if (idx > 0) {
      var prev = CHAPTERS[idx - 1];
      html += '<a class="prev" href="' + prev.file + '"><small>← Предыдущая глава</small>' + prev.title + "</a>";
    } else {
      html += '<a class="prev" href="index.html"><small>← К оглавлению</small>Содержание</a>';
    }
    if (idx < CHAPTERS.length - 1) {
      var next = CHAPTERS[idx + 1];
      html += '<a class="next" href="' + next.file + '"><small>Следующая глава →</small>' + next.title + "</a>";
    } else {
      html += '<a class="next" href="about.html"><small>Далее →</small>Об авторе и романе</a>';
    }
    host.innerHTML = html;

    var select = document.getElementById("chapter-select");
    if (select) {
      select.innerHTML = CHAPTERS.map(function (c, i) {
        return '<option value="' + c.file + '"' + (i === idx ? " selected" : "") + ">" +
          (i + 1) + ". " + c.title + "</option>";
      }).join("");
      select.addEventListener("change", function () { location.href = select.value; });
    }
  }

  function bindProgress() {
    var bar = document.getElementById("progress");
    var btn = document.getElementById("back-top");
    if (!bar && !btn) return;
    function onScroll() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? (window.scrollY / h) * 100 : 0;
      if (bar) bar.style.width = Math.min(100, p) + "%";
      if (btn) btn.classList.toggle("show", window.scrollY > 600);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (btn) btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  function markActiveNav() {
    var cur = currentFile();
    document.querySelectorAll(".topbar nav a").forEach(function (a) {
      if (a.getAttribute("href") === cur) a.classList.add("active");
    });
  }

  // Клавиатура: стрелки листают главы
  document.addEventListener("keydown", function (e) {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
    var cur = currentFile();
    var idx = -1;
    CHAPTERS.forEach(function (c, i) { if (c.file === cur) idx = i; });
    if (idx === -1) return;
    if (e.key === "ArrowRight" && idx < CHAPTERS.length - 1) location.href = CHAPTERS[idx + 1].file;
    if (e.key === "ArrowLeft" && idx > 0) location.href = CHAPTERS[idx - 1].file;
  });

  document.addEventListener("DOMContentLoaded", function () {
    applyPrefs();
    bindSettings();
    buildChapterNav();
    bindProgress();
    markActiveNav();
  });
})();
