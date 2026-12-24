/* Книга песен — читалка. Чистый JavaScript, без зависимостей. */
(function () {
  "use strict";
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem("kp:" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("kp:" + k, JSON.stringify(v)); } catch (e) {} }
  };
  var BOOK = window.BOOK || { pages: [] };
  var root = document.documentElement;
  var body = document.body;
  var slug = body.getAttribute("data-page") || "";
  var kind = body.getAttribute("data-kind") || "";
  var pageInfo = BOOK.pages.filter(function (p) { return p.slug === slug; })[0];

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- настройки ---------- */
  var S = LS.get("settings", { theme: "paper", size: 20, font: "serif", lh: 1.75 });
  function applySettings() {
    root.setAttribute("data-theme", S.theme);
    root.setAttribute("data-font", S.font);
    root.style.setProperty("--fs", S.size + "px");
    root.style.setProperty("--lh", S.lh);
    LS.set("settings", S);
    $$("[data-set]").forEach(function (b) {
      var p = b.getAttribute("data-set").split(":");
      b.classList.toggle("on", String(S[p[0]]) === p[1]);
    });
    var r = $("#fs-range"); if (r) { r.value = S.size; $("#fs-out").textContent = S.size + " px"; }
  }

  /* ---------- toast ---------- */
  var toastEl = el("div", { class: "toast", role: "status" });
  body.appendChild(toastEl);
  var tt;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove("on"); }, 1800);
  }

  /* ---------- панели ---------- */
  var scrim = el("div", { class: "scrim" });
  body.appendChild(scrim);
  function drawer(id, side, title) {
    var d = el("aside", { class: "drawer " + side, id: id, "aria-hidden": "true" },
      '<header><h3>' + title + '</h3><button class="x" aria-label="Закрыть">×</button></header><div class="body"></div>');
    body.appendChild(d);
    $(".x", d).addEventListener("click", closeAll);
    return d;
  }
  var dToc = drawer("d-toc", "left", "Оглавление");
  var dBm = drawer("d-bm", "right", "Закладки");
  var dSet = drawer("d-set", "right", "Оформление");
  function closeAll() { $$(".drawer").forEach(function (d) { d.classList.remove("on"); d.setAttribute("aria-hidden", "true"); }); scrim.classList.remove("on"); }
  function open(d) { closeAll(); if (d === dBm) renderBm(); if (d === dToc) renderToc(); d.classList.add("on"); d.setAttribute("aria-hidden", "false"); scrim.classList.add("on"); }
  scrim.addEventListener("click", closeAll);
  $$("[data-open]").forEach(function (b) {
    b.addEventListener("click", function () {
      var w = b.getAttribute("data-open");
      open(w === "toc" ? dToc : w === "bm" ? dBm : dSet);
    });
  });

  /* оглавление */
  function renderToc() {
    var read = LS.get("read", {});
    var html = "", lastPart = "";
    html += '<div class="toc-part"><a href="index.html"' + (slug === "index" ? ' class="cur"' : "") + '><span>Обложка и содержание</span></a>' +
      '<a href="o-knige.html"' + (slug === "o-knige" ? ' class="cur"' : "") + '><span>О книге и об авторе</span></a></div>';
    BOOK.pages.forEach(function (p) {
      if (p.part !== lastPart) {
        if (lastPart) html += "</div>";
        html += '<div class="toc-part"><h4>' + esc(p.part) + "</h4>";
        lastPart = p.part;
      }
      var cls = (p.slug === slug ? "cur " : "") + (read[p.slug] ? "read" : "");
      html += '<a class="' + cls + '" href="' + p.slug + '.html"><span>' + esc(p.title) + '</span><span class="meta">' + p.count + "</span></a>";
      if (p.slug === slug) {
        html += '<div class="toc-poems">';
        $$(".poem").forEach(function (a) {
          html += '<a href="#' + a.id + '">' + esc(a.getAttribute("data-label")) + "</a>";
        });
        html += "</div>";
      }
    });
    html += "</div>";
    html += '<div class="toc-part"><h4>Справочное</h4><a href="ukazatel.html"' + (slug === "ukazatel" ? ' class="cur"' : "") + '><span>Указатель первых строк</span></a>' +
      '<a href="perevodchiki.html"' + (slug === "perevodchiki" ? ' class="cur"' : "") + '><span>Переводчики</span></a></div>';
    $(".body", dToc).innerHTML = html;
    $$(".toc-poems a", dToc).forEach(function (a) { a.addEventListener("click", closeAll); });
    var cur = $("a.cur", dToc); if (cur) setTimeout(function () { cur.scrollIntoView({ block: "center" }); }, 50);
  }

  /* закладки */
  function getBm() { return LS.get("bm", []); }
  function renderBm() {
    var list = getBm();
    var b = $(".body", dBm);
    if (!list.length) { b.innerHTML = '<p class="empty">Закладок пока нет. Наведите на стихотворение и нажмите «В закладки» — оно появится здесь.</p>'; return; }
    b.innerHTML = list.slice().reverse().map(function (x) {
      return '<a class="bm-item" href="' + x.slug + ".html#" + x.id + '">' + esc(x.label) +
        "<small>" + esc(x.page) + "</small><button class=\"del\" data-key=\"" + x.slug + "#" + x.id + '" title="Удалить">×</button></a>';
    }).join("");
    $$(".del", b).forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        var k = btn.getAttribute("data-key");
        LS.set("bm", getBm().filter(function (x) { return x.slug + "#" + x.id !== k; }));
        markBm(); renderBm();
      });
    });
  }
  function markBm() {
    var keys = getBm().map(function (x) { return x.slug + "#" + x.id; });
    $$(".poem").forEach(function (a) {
      var on = keys.indexOf(slug + "#" + a.id) >= 0;
      a.classList.toggle("marked", on);
      var b = $(".ptool.bm", a); if (b) b.textContent = on ? "★ В закладках" : "☆ В закладки";
    });
  }

  /* настройки */
  $(".body", dSet).innerHTML =
    '<div class="set-group"><h4>Тема</h4><div class="seg">' +
    '<button data-set="theme:paper"><span class="swatch" style="background:#f7f2e8"></span>Бумага</button>' +
    '<button data-set="theme:light"><span class="swatch" style="background:#fff"></span>Светлая</button>' +
    '<button data-set="theme:dark"><span class="swatch" style="background:#17181b"></span>Ночная</button></div></div>' +
    '<div class="set-group"><h4>Размер текста</h4><div class="size-row"><button id="fs-minus" aria-label="Меньше">A−</button>' +
    '<input type="range" id="fs-range" min="15" max="30" step="1"><button id="fs-plus" aria-label="Больше">A+</button><output id="fs-out"></output></div></div>' +
    '<div class="set-group"><h4>Шрифт</h4><div class="seg">' +
    '<button data-set="font:serif" style="font-family:var(--serif)">Антиква</button>' +
    '<button data-set="font:display" style="font-family:var(--display);font-size:1rem">Гарамон</button>' +
    '<button data-set="font:sans" style="font-family:var(--sans)">Гротеск</button></div></div>' +
    '<div class="set-group"><h4>Межстрочный интервал</h4><div class="seg">' +
    '<button data-set="lh:1.5">Плотный</button><button data-set="lh:1.75">Обычный</button><button data-set="lh:2">Свободный</button></div></div>' +
    '<p class="empty" style="font-size:.85rem">Настройки, закладки и место чтения сохраняются в этом браузере. Горячие клавиши: ← и → — предыдущая и следующая страница, Esc — закрыть панель.</p>';
  $$("[data-set]", dSet).forEach(function (b) {
    b.addEventListener("click", function () {
      var p = b.getAttribute("data-set").split(":");
      S[p[0]] = p[0] === "lh" ? parseFloat(p[1]) : p[1];
      applySettings();
    });
  });
  $("#fs-range").addEventListener("input", function (e) { S.size = +e.target.value; applySettings(); });
  $("#fs-minus").addEventListener("click", function () { S.size = Math.max(15, S.size - 1); applySettings(); });
  $("#fs-plus").addEventListener("click", function () { S.size = Math.min(30, S.size + 1); applySettings(); });
  applySettings();

  /* ---------- страница чтения ---------- */
  if (kind === "chapter") {
    var poems = $$(".poem");
    poems.forEach(function (a) {
      var tools = el("div", { class: "poem-tools" });
      var bm = el("button", { class: "ptool bm", type: "button" }, "☆ В закладки");
      var ln = el("button", { class: "ptool", type: "button" }, "🔗 Ссылка");
      tools.appendChild(bm); tools.appendChild(ln);
      var foot = $(".poem-foot", a);
      (foot || a).appendChild(tools);
      bm.addEventListener("click", function () {
        var list = getBm();
        var key = slug + "#" + a.id;
        var has = list.some(function (x) { return x.slug + "#" + x.id === key; });
        if (has) { list = list.filter(function (x) { return x.slug + "#" + x.id !== key; }); toast("Закладка удалена"); }
        else { list.push({ slug: slug, id: a.id, label: a.getAttribute("data-label"), page: pageInfo ? pageInfo.part + " · " + pageInfo.title : document.title, t: Date.now() }); toast("Добавлено в закладки"); }
        LS.set("bm", list); markBm();
      });
      ln.addEventListener("click", function () {
        var url = location.href.split("#")[0] + "#" + a.id;
        history.replaceState(null, "", "#" + a.id);
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast("Ссылка скопирована"); }, function () { toast("Адрес обновлён в строке браузера"); });
        else toast("Адрес обновлён в строке браузера");
      });
    });
    markBm();

    var bar = el("div", { class: "progress" });
    body.appendChild(bar);
    var ticking = false;
    function onScroll() {
      var h = document.documentElement.scrollHeight - innerHeight;
      var r = h > 0 ? Math.min(1, scrollY / h) : 1;
      bar.style.width = (r * 100) + "%";
      var cur = poems[0];
      for (var i = 0; i < poems.length; i++) { if (poems[i].getBoundingClientRect().top < innerHeight * 0.4) cur = poems[i]; else break; }
      if (cur) LS.set("last", { slug: slug, id: cur.id, label: cur.getAttribute("data-label"), page: pageInfo ? pageInfo.part + " · " + pageInfo.title : "", t: Date.now() });
      if (r > 0.92) { var rd = LS.get("read", {}); if (!rd[slug]) { rd[slug] = Date.now(); LS.set("read", rd); } }
      ticking = false;
    }
    addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }

  /* ---------- главная ---------- */
  if (kind === "home") {
    var read = LS.get("read", {});
    $$(".card[data-slug]").forEach(function (c) { if (read[c.getAttribute("data-slug")]) c.classList.add("read"); });
    var last = LS.get("last", null);
    var box = $("#continue");
    if (last && box) {
      box.innerHTML = "Вы остановились: <a href=\"" + last.slug + ".html#" + last.id + "\"><b>" + esc(last.label) + "</b></a> — " + esc(last.page);
      box.classList.add("on");
      var cbtn = $("#btn-continue");
      if (cbtn) { cbtn.href = last.slug + ".html#" + last.id; cbtn.style.display = ""; }
    }
    var n = Object.keys(read).length, st = $("#stat-read");
    if (st) st.textContent = n + " / " + BOOK.pages.length;
  }

  /* ---------- указатель первых строк ---------- */
  var q = $("#idx-q");
  if (q) {
    q.addEventListener("input", function () {
      var v = q.value.trim().toLowerCase();
      $$(".idx-block").forEach(function (b) {
        var any = false;
        $$("li", b).forEach(function (li) { var ok = !v || li.textContent.toLowerCase().indexOf(v) >= 0; li.style.display = ok ? "" : "none"; if (ok) any = true; });
        b.style.display = any ? "" : "none";
      });
    });
  }

  /* ---------- клавиатура и «наверх» ---------- */
  addEventListener("keydown", function (e) {
    if (e.key === "Escape") return closeAll();
    if (/input|textarea/i.test(document.activeElement.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
    var a;
    if (e.key === "ArrowLeft") a = $('link[rel="prev"]');
    if (e.key === "ArrowRight") a = $('link[rel="next"]');
    if (a) location.href = a.getAttribute("href");
  });
  var top = el("button", { class: "totop", "aria-label": "Наверх", type: "button" }, "↑");
  body.appendChild(top);
  top.addEventListener("click", function () { scrollTo({ top: 0, behavior: "smooth" }); });
  addEventListener("scroll", function () { top.classList.toggle("on", scrollY > 900); }, { passive: true });
})();
