/* Страницы эпизодов: «последнее чтение», стрелки клавиатуры, оглавление. */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var G = window.Grimm; if (!G) return;
    var pageId = document.body.getAttribute("data-page-id");
    var title = document.body.getAttribute("data-page-title") || document.title;
    var href = document.body.getAttribute("data-page-href") || location.href;
    var legend = document.body.getAttribute("data-legend") || "";
    var ep = document.body.getAttribute("data-episode") || "";
    var prev = document.body.getAttribute("data-prev-href");
    var next = document.body.getAttribute("data-next-href");

    // Запоминаем последнее открытое место — для блока «Продолжить чтение»
    G.setJSON(G.keys.LAST_KEY, { pageId: pageId, title: title, href: href, legend: legend, episode: ep, ts: Date.now() });

    // Стрелки ← → : предыдущий / следующий эпизод
    document.addEventListener("keydown", function (e) {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName)) return;
      if (e.key === "ArrowLeft" && prev) window.location.href = prev;
      if (e.key === "ArrowRight" && next) window.location.href = next;
    });

    // Оглавление: открытие/закрытие
    var tocBtn = document.querySelector("[data-toc-toggle]");
    var tocPanel = document.querySelector(".toc-panel");
    if (tocBtn && tocPanel) {
      tocBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = tocPanel.style.display === "block";
        tocPanel.style.display = open ? "none" : "block";
        tocBtn.setAttribute("aria-expanded", String(!open));
      });
      document.addEventListener("click", function (e) {
        if (!tocPanel.contains(e.target)) { tocPanel.style.display = "none"; tocBtn.setAttribute("aria-expanded", "false"); }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { tocPanel.style.display = "none"; tocBtn.setAttribute("aria-expanded", "false"); }
      });
    }

    // Живой подсчёт: сколько прочитано эпизодов этой истории
    var read = G.getJSON(G.keys.READ_KEY, {});
    document.querySelectorAll("[data-legend-progress]").forEach(function (el) {
      var ids = (el.getAttribute("data-legend-progress") || "").split(",");
      var done = ids.filter(function (id) { return read[id]; }).length;
      el.textContent = done + " из " + ids.length + " прочитано";
      el.style.display = done ? "" : "none";
    });
  });
})();
