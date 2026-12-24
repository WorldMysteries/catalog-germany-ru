/* Каталог: поиск, фильтры, сортировка, «продолжить чтение», индикаторы прочитанного. */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var G = window.Grimm;
    var cards = Array.prototype.slice.call(document.querySelectorAll(".card[data-search]"));
    var searchInput = document.getElementById("search");
    var empty = document.getElementById("empty");
    var countEl = document.getElementById("result-count");
    var sortEl = document.getElementById("sort");
    var activeTheme = "all";
    var onlyBookmarks = false, onlyUnread = false;

    function isRead(id) { return !!(G && G.getJSON(G.keys.READ_KEY, {})[id]); }
    function isBm(id) { return !!(G && G.getJSON(G.keys.BM_KEY, {})[id]); }

    function refreshCardState(card) {
      var ids = (card.getAttribute("data-episode-ids") || "").split(",");
      var done = ids.filter(isRead).length;
      var meter = card.querySelector(".read-meter i");
      if (meter) meter.style.width = ids.length ? (done / ids.length * 100) + "%" : "0%";
      var badge = card.querySelector("[data-read-badge]");
      if (badge) badge.style.display = done === ids.length && ids.length ? "" : "none";
      var bmBtn = card.querySelector("[data-bookmark]");
      if (bmBtn) bmBtn.setAttribute("aria-pressed", String(isBm(card.getAttribute("data-legend-id"))));
    }
    cards.forEach(refreshCardState);

    // «Продолжить чтение»
    var last = G ? G.getJSON(G.keys.LAST_KEY, null) : null;
    if (last && last.href) {
      var box = document.getElementById("resume");
      if (box) {
        document.getElementById("resume-title").textContent = last.title;
        document.getElementById("resume-sub").textContent = (last.legend ? last.legend + " · " : "") + (last.episode || "") + " — вернуться к чтению";
        document.getElementById("resume-link").href = last.href;
        box.classList.add("show");
      }
    }

    function apply() {
      var q = (searchInput.value || "").trim().toLowerCase();
      var visible = [];
      cards.forEach(function (card) {
        var ok = true;
        if (activeTheme !== "all" && card.getAttribute("data-theme") !== activeTheme) ok = false;
        if (q && card.getAttribute("data-search").toLowerCase().indexOf(q) === -1) ok = false;
        if (onlyBookmarks && !isBm(card.getAttribute("data-legend-id"))) ok = false;
        if (onlyUnread) {
          var ids = (card.getAttribute("data-episode-ids") || "").split(",");
          if (!ids.some(function (id) { return !isRead(id); })) ok = false;
        }
        card.style.display = ok ? "" : "none";
        if (ok) visible.push(card);
      });
      var mode = sortEl ? sortEl.value : "order";
      var sorted = visible.slice();
      if (mode === "title") sorted.sort(function (a, b) { return a.getAttribute("data-title").localeCompare(b.getAttribute("data-title"), "ru"); });
      else if (mode === "time") sorted.sort(function (a, b) { return (+a.getAttribute("data-time")) - (+b.getAttribute("data-time")); });
      else sorted.sort(function (a, b) { return (+a.getAttribute("data-num")) - (+b.getAttribute("data-num")); });
      sorted.forEach(function (card) { card.parentNode.appendChild(card); });
      if (empty) empty.classList.toggle("show", visible.length === 0);
      if (countEl) countEl.textContent = visible.length + " из " + cards.length;
    }

    searchInput.addEventListener("input", apply);
    if (sortEl) sortEl.addEventListener("change", apply);
    document.querySelectorAll("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-filter]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        btn.setAttribute("aria-pressed", "true");
        activeTheme = btn.getAttribute("data-filter");
        apply();
      });
    });
    var bmToggle = document.getElementById("only-bookmarks");
    if (bmToggle) bmToggle.addEventListener("click", function () {
      onlyBookmarks = !onlyBookmarks;
      bmToggle.setAttribute("aria-pressed", String(onlyBookmarks));
      apply();
    });
    var unToggle = document.getElementById("only-unread");
    if (unToggle) unToggle.addEventListener("click", function () {
      onlyUnread = !onlyUnread;
      unToggle.setAttribute("aria-pressed", String(onlyUnread));
      apply();
    });
    apply();
  });
})();
