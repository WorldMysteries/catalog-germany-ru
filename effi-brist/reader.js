/* Простая читалка: оглавление, размер шрифта, тема, прогресс, навигация */
(function () {
  var PAGES = [
    { href: "index.html", title: "Титул" },
    { href: "author.html", title: "Об авторе" },
    { href: "characters.html", title: "Действующие лица" },
    { href: "chapters-01.html", title: "Главы 1–3" },
    { href: "chapters-02.html", title: "Главы 4–6" },
    { href: "chapters-03.html", title: "Главы 7–9" },
    { href: "chapters-04.html", title: "Главы 10–12" },
    { href: "chapters-05.html", title: "Главы 13–15" },
    { href: "chapters-06.html", title: "Главы 16–18" },
    { href: "chapters-07.html", title: "Главы 19–21" },
    { href: "chapters-08.html", title: "Главы 22–24" },
    { href: "chapters-09.html", title: "Главы 25–27" },
    { href: "chapters-10.html", title: "Главы 28–30" },
    { href: "chapters-11.html", title: "Главы 31–33" },
    { href: "chapters-12.html", title: "Главы 34–36" }
  ];

  var FONT_MIN = 15, FONT_MAX = 26;
  var THEMES = ["light", "sepia", "dark"];
  var THEME_LABEL = { light: "☀ Светлая", sepia: "📜 Сепия", dark: "🌙 Тёмная" };

  var root = document.documentElement;
  var page = (location.pathname.split("/").pop() || "index.html");
  if (page === "") page = "index.html";
  var idx = PAGES.findIndex(function (p) { return p.href === page; });

  function getStore(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function setStore(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // Восстановление настроек
  var size = parseInt(getStore("effi-size", "19"), 10);
  root.style.setProperty("--font-size", size + "px");
  var theme = getStore("effi-theme", "light");
  if (THEMES.indexOf(theme) === -1) theme = "light";
  root.setAttribute("data-theme", theme);

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  // Панель инструментов
  var bar = el("div", { class: "toolbar" });
  var brand = el("a", { class: "brand", href: "index.html", text: "Эффи Брист · Фонтане" });

  var select = el("select", { "aria-label": "Оглавление" });
  PAGES.forEach(function (p) {
    var o = el("option", { value: p.href, text: p.title });
    if (p.href === page) o.selected = true;
    select.appendChild(o);
  });
  select.addEventListener("change", function () { location.href = select.value; });

  var btnSmaller = el("button", { text: "А−", title: "Уменьшить шрифт" });
  var btnBigger = el("button", { text: "А+", title: "Увеличить шрифт" });
  var btnTheme = el("button", { text: THEME_LABEL[theme], title: "Сменить тему" });

  function applySize(s) {
    size = Math.max(FONT_MIN, Math.min(FONT_MAX, s));
    root.style.setProperty("--font-size", size + "px");
    setStore("effi-size", String(size));
  }
  btnSmaller.addEventListener("click", function () { applySize(size - 1); });
  btnBigger.addEventListener("click", function () { applySize(size + 1); });
  btnTheme.addEventListener("click", function () {
    var i = THEMES.indexOf(root.getAttribute("data-theme"));
    var next = THEMES[(i + 1) % THEMES.length];
    root.setAttribute("data-theme", next);
    btnTheme.textContent = THEME_LABEL[next];
    setStore("effi-theme", next);
  });

  bar.appendChild(brand);
  bar.appendChild(select);
  bar.appendChild(btnSmaller);
  bar.appendChild(btnBigger);
  bar.appendChild(btnTheme);
  document.body.insertBefore(bar, document.body.firstChild);

  // Индикатор прочтения
  var progress = el("div", { class: "progress" });
  document.body.appendChild(progress);

  function updateProgress() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? (window.scrollY / h) * 100 : 0;
    progress.style.width = Math.min(100, p).toFixed(1) + "%";
    setStore("effi-pos:" + page, String(Math.round(window.scrollY)));
  }
  window.addEventListener("scroll", updateProgress, { passive: true });

  // Навигация «назад / вперёд»
  var wrap = document.querySelector(".wrap") || document.body;
  if (idx !== -1 && wrap) {
    var pager = el("nav", { class: "pager", "aria-label": "Навигация по главам" });
    if (idx > 0) {
      pager.appendChild(el("a", { href: PAGES[idx - 1].href, html: "← " + PAGES[idx - 1].title }));
    } else {
      pager.appendChild(el("span"));
    }
    if (idx < PAGES.length - 1) {
      pager.appendChild(el("a", { href: PAGES[idx + 1].href, class: "next", html: PAGES[idx + 1].title + " →" }));
    }
    wrap.appendChild(pager);
    wrap.appendChild(el("div", { class: "footer", text: "Теодор Фонтане · «Эффи Брист» · пересказ для чтения" }));
  }

  // Клавиатура: стрелки для перехода между страницами
  document.addEventListener("keydown", function (e) {
    if (e.target && (e.target.tagName === "SELECT" || e.target.tagName === "INPUT")) return;
    if (e.key === "ArrowRight" && idx < PAGES.length - 1 && e.altKey) location.href = PAGES[idx + 1].href;
    if (e.key === "ArrowLeft" && idx > 0 && e.altKey) location.href = PAGES[idx - 1].href;
  });

  // Восстановление позиции чтения
  var saved = parseInt(getStore("effi-pos:" + page, "0"), 10);
  if (saved > 0) {
    window.addEventListener("load", function () {
      window.scrollTo({ top: saved, behavior: "auto" });
      updateProgress();
    });
  }
  updateProgress();
})();
