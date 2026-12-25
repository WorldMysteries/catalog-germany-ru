/* ============================================================
   Войцек — общий макет и инструменты чтения (чистый JS)
   ============================================================ */
(function () {
  "use strict";

  var NAV = [
    { href: "index.html", label: "Главная" },
    { href: "avtor.html", label: "Автор" },
    { href: "istoriya.html", label: "История" },
    { href: "personazhi.html", label: "Персонажи" },
    { href: "sceny.html", label: "Сцены" },
    { href: "analiz.html", label: "Анализ" },
    { href: "vliyanie.html", label: "Влияние" }
  ];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function renderHeader(active) {
    var host = document.getElementById("site-header");
    if (!host) return;
    var bar = el("div", "bar");
    var brand = el("a", "brand",
      'Войцек <span class="sub">Г. Бюхнер</span>');
    brand.setAttribute("href", "index.html");

    var nav = el("nav", "nav");
    NAV.forEach(function (item) {
      var a = el("a", item.href === active ? "active" : null, item.label);
      a.setAttribute("href", item.href);
      if (item.href === active) a.setAttribute("aria-current", "page");
      nav.appendChild(a);
    });

    bar.appendChild(brand);
    bar.appendChild(nav);
    host.appendChild(bar);
  }

  function renderFooter() {
    var host = document.getElementById("site-footer");
    if (!host) return;
    var inner = el("div", "inner");
    var b = el("div", "brand", "Войцек");
    var note = el("div",
      null,
      'Георг Бюхнер · 1813–1837 · Трагедия, опубликованная посмертно в 1879 году. ' +
      'Материал подготовлен для чтения и знакомства с пьесой.');
    var link = el("div", null,
      '<a href="index.html">Главная</a> · ' +
      '<a href="sceny.html">Сцены</a> · ' +
      '<a href="analiz.html">Анализ</a>');
    inner.appendChild(b);
    inner.appendChild(note);
    inner.appendChild(link);
    host.appendChild(inner);
  }

  /* Инструменты чтения: размер шрифта + тёмная тема + прогресс */
  function initReadTools() {
    var tools = document.getElementById("read-tools");
    if (!tools) return;
    var content = document.getElementById("reader-content") ||
                  document.querySelector(".reader, .content, .scene");

    var dec = el("button", null, "А —"); dec.title = "Уменьшить шрифт";
    var inc = el("button", null, "А +"); inc.title = "Увеличить шрифт";
    var theme = el("button", null, "Ночь"); theme.title = "Тёмная тема";

    function setSize(px) {
      px = Math.max(15, Math.min(24, px));
      if (content) content.style.fontSize = px + "px";
      try { localStorage.setItem("wz-size", px); } catch (e) {}
    }
    dec.onclick = function () {
      var cur = parseInt(content.style.fontSize || "18", 10);
      setSize(cur - 1);
    };
    inc.onclick = function () {
      var cur = parseInt(content.style.fontSize || "18", 10);
      setSize(cur + 1);
    };
    theme.onclick = function () {
      var night = document.body.classList.toggle("night");
      theme.textContent = night ? "День" : "Ночь";
      try { localStorage.setItem("wz-theme", night ? "1" : "0"); } catch (e) {}
    };

    tools.appendChild(dec);
    tools.appendChild(inc);
    tools.appendChild(theme);

    // восстановить настройки
    try {
      var s = localStorage.getItem("wz-size");
      if (s && content) content.style.fontSize = s + "px";
      if (localStorage.getItem("wz-theme") === "1") {
        document.body.classList.add("night");
        theme.textContent = "День";
      }
    } catch (e) {}

    // прогресс чтения
    var bar = document.getElementById("read-progress");
    if (bar) {
      function update() {
        var h = document.documentElement;
        var max = h.scrollHeight - h.clientHeight;
        var p = max > 0 ? (h.scrollTop / max) * 100 : 0;
        bar.style.width = p + "%";
      }
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      update();
    }
  }

  function init() {
    var active = document.body.getAttribute("data-page") || "";
    renderHeader(active);
    renderFooter();
    initReadTools();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
