/* «Золотой горшок» — читалка. Чистый JS, без зависимостей. */
(function () {
  "use strict";

  var LS = {
    get: function (k, d) {
      try {
        var v = localStorage.getItem(k);
        return v === null ? d : v;
      } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, v); } catch (e) {}
    },
    del: function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
    }
  };

  var THEMES = ["light", "sepia", "dark"];
  var THEME_ICON = { light: "☀", sepia: "◐", dark: "☾" };
  var THEME_NAME = { light: "Светлая", sepia: "Сепия", dark: "Тёмная" };
  var FS_MIN = 16, FS_MAX = 24, FS_STEP = 1;

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  }

  function Reader() { this.ready = false; }
  var P = Reader.prototype;

  /* ── запуск ─────────────────────────────────────────── */
  P.init = function (cfg) {
    var self = this;
    this.cfg = cfg;
    this.book = cfg.book || {};
    this.chapters = cfg.chapters || [];
    this.extras = cfg.extras || [];
    this.flow = this.chapters.concat(this.extras);
    this.mode = cfg.mode || "page";
    this.current = cfg.current || null;
    this.target = cfg.target || null;
    this.homeHTML = this.target ? this.target.innerHTML : null;

    this.applyTheme(LS.get("gt:theme", null) || this.preferredTheme());
    this.applyFont(parseFloat(LS.get("gt:fs", "19")) || 19);

    this.buildTopbar();
    this.buildProgress();
    this.buildToc();
    this.buildTotop();

    if (this.mode === "app") this.setupApp();
    this.renderNav();
    this.renderBookmark();
    this.restoreScroll();
    this.bindScroll();
    this.bindKeys();
    this.bindClicks();

    this.ready = true;
    if (typeof this.cfg.onReady === "function") this.cfg.onReady(this);
    return this;
  };

  P.preferredTheme = function () {
    try {
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
    } catch (e) {}
    return "sepia";
  };

  P.currentNode = function () {
    var id = this.current;
    if (!id) return null;
    for (var i = 0; i < this.flow.length; i++) if (this.flow[i].id === id) return this.flow[i];
    return null;
  };
  P.currentIndex = function () {
    for (var i = 0; i < this.flow.length; i++) if (this.flow[i].id === this.current) return i;
    return -1;
  };

  /* ── темы и кегль ──────────────────────────────────── */
  P.applyTheme = function (t) {
    if (THEMES.indexOf(t) < 0) t = "light";
    document.documentElement.setAttribute("data-theme", t);
    LS.set("gt:theme", t);
    var btn = document.querySelector('[data-act="theme"]');
    if (btn) {
      btn.innerHTML = THEME_ICON[t];
      btn.setAttribute("aria-label", "Тема оформления: " + THEME_NAME[t]);
      btn.title = "Тема: " + THEME_NAME[t];
    }
    this.theme = t;
  };
  P.cycleTheme = function () {
    var i = THEMES.indexOf(this.theme);
    this.applyTheme(THEMES[(i + 1) % THEMES.length]);
  };
  P.applyFont = function (px) {
    px = Math.min(FS_MAX, Math.max(FS_MIN, Math.round(px)));
    document.documentElement.style.setProperty("--fs", px + "px");
    LS.set("gt:fs", String(px));
    var out = document.querySelector('[data-out="fs"]');
    if (out) out.textContent = px + "px";
    this.fs = px;
  };
  P.stepFont = function (d) { this.applyFont((this.fs || 19) + d * FS_STEP); };

  /* ── верхняя панель ────────────────────────────────── */
  P.buildTopbar = function () {
    var bar = el("div", "topbar");
    bar.setAttribute("role", "banner");
    var toggle = el("button", "iconbtn toc-toggle", "☰");
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Оглавление");
    toggle.setAttribute("aria-controls", "toc");
    toggle.setAttribute("data-act", "toc");
    bar.appendChild(toggle);

    var node = this.currentNode();
    var label = node ? node.title : this.book.title;
    var brand = el("a", "brand",
      "<b>" + esc(this.book.title) + "</b>" +
      "<span>" + esc(this.mode === "app" && this.current ? label : (node ? node.kicker + " · " + label : this.book.subtitle)) + "</span>");
    brand.href = "index.html";
    brand.setAttribute("data-nav", "home");
    bar.appendChild(brand);

    bar.appendChild(el("span", "spacer"));

    var wrap = el("div", "a-wrap");
    var minus = el("button", "iconbtn", "A−");
    minus.type = "button"; minus.setAttribute("data-act", "fs-"); minus.setAttribute("aria-label", "Уменьшить шрифт");
    var val = el("span", "fs-val", (this.fs || 19) + "px");
    val.setAttribute("data-out", "fs");
    var plus = el("button", "iconbtn", "A+");
    plus.type = "button"; plus.setAttribute("data-act", "fs+"); plus.setAttribute("aria-label", "Увеличить шрифт");
    wrap.appendChild(minus); wrap.appendChild(val); wrap.appendChild(plus);
    bar.appendChild(wrap);

    var theme = el("button", "iconbtn", THEME_ICON[this.theme] || "☀");
    theme.type = "button"; theme.setAttribute("data-act", "theme");
    bar.appendChild(theme);

    var old = document.querySelector(".topbar");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    document.body.insertBefore(bar, document.body.firstChild);
  };

  P.buildProgress = function () {
    var old = document.querySelector(".progress");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var p = el("div", "progress", "<i></i>");
    p.setAttribute("aria-hidden", "true");
    document.body.appendChild(p);
  };

  P.buildTotop = function () {
    var old = document.querySelector(".totop");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var b = el("button", "totop", "↑");
    b.type = "button";
    b.setAttribute("aria-label", "Наверх");
    document.body.appendChild(b);
  };

  /* ── оглавление ────────────────────────────────────── */
  P.buildToc = function () {
    var nav = el("nav", "toc");
    nav.id = "toc";
    nav.setAttribute("aria-label", "Оглавление");

    var head = el("h2", null, "Содержание");
    nav.appendChild(head);

    var ol = el("ol");
    for (var i = 0; i < this.chapters.length; i++) {
      var c = this.chapters[i];
      var li = el("li");
      var a = el("a", null, "<span class='k'>" + esc(c.kicker) + ". " + esc(c.title) + "</span>");
      a.href = c.file;
      a.setAttribute("data-nav", c.id);
      li.appendChild(a);
      ol.appendChild(li);
    }
    nav.appendChild(ol);

    nav.appendChild(el("h2", null, "Справки"));
    var ex = el("ol", "extras");
    for (var j = 0; j < this.extras.length; j++) {
      var x = this.extras[j];
      var li2 = el("li");
      var a2 = el("a", null, "<span class='k'>" + esc(x.title) + "</span>");
      a2.href = x.file;
      a2.setAttribute("data-nav", x.id);
      li2.appendChild(a2);
      ex.appendChild(li2);
    }
    nav.appendChild(ex);

    var bm = el("div", "bookmark");
    bm.id = "toc-bookmark";
    nav.appendChild(bm);

    var old = document.querySelector(".toc");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    document.body.appendChild(nav);

    var scrim = el("div", "scrim");
    scrim.setAttribute("data-open", "false");
    scrim.id = "scrim";
    var oldS = document.querySelector(".scrim");
    if (oldS && oldS.parentNode) oldS.parentNode.removeChild(oldS);
    document.body.appendChild(scrim);

    this.markCurrent();
  };

  P.markCurrent = function () {
    var links = document.querySelectorAll(".toc a[data-nav]");
    for (var i = 0; i < links.length; i++) {
      var on = links[i].getAttribute("data-nav") === this.current;
      if (on) links[i].setAttribute("aria-current", "page");
      else links[i].removeAttribute("aria-current");
    }
    var bm = document.getElementById("toc-bookmark");
    if (bm && this.current) {
      var n = this.currentNode();
      bm.innerHTML = n ? "Вы читаете: <a href='" + esc(n.file) + "' data-nav='" + esc(n.id) + "'>" + esc(n.kicker) + ". " + esc(n.title) + "</a>" : "";
    }
  };

  P.toggleToc = function (open) {
    var nav = document.getElementById("toc");
    var scrim = document.getElementById("scrim");
    if (!nav) return;
    var now = open == null ? nav.getAttribute("data-open") !== "true" : !!open;
    nav.setAttribute("data-open", now ? "true" : "false");
    if (scrim) scrim.setAttribute("data-open", now ? "true" : "false");
    var btn = document.querySelector('[data-act="toc"]');
    if (btn) btn.setAttribute("aria-pressed", now ? "true" : "false");
    if (!now) this.focusArticle();
  };
  P.focusArticle = function () {
    var art = document.querySelector(".sheet");
    if (art) art.setAttribute("tabindex", "-1");
  };

  /* ── prev / next ───────────────────────────────────── */
  P.renderNav = function () {
    var host = document.querySelector(".sheet");
    var old = document.querySelector(".pn");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (!host || this.currentIndex() < 0) return;

    var i = this.currentIndex();
    var prev = this.flow[i - 1] || null;
    var next = this.flow[i + 1] || null;

    var pn = el("div", "pn");
    pn.appendChild(this.navCard(prev, "Назад", "←"));
    pn.appendChild(this.navCard(next, "Далее", "→"));
    host.appendChild(pn);
  };
  P.navCard = function (node, dir, arrow) {
    var a = el("a", dir.toLowerCase() === "далее" ? "next" : "prev");
    if (!node) {
      a.setAttribute("aria-disabled", "true");
      a.innerHTML = "<span class='dir'>" + esc(dir) + "</span><span class='lbl'>—</span>";
      return a;
    }
    a.href = node.file;
    a.setAttribute("data-nav", node.id);
    a.innerHTML = "<span class='dir'>" + esc(arrow) + " " + esc(dir) + "</span>" +
      "<span class='lbl'>" + esc(node.kicker) + ". " + esc(node.title) + "</span>";
    return a;
  };

  /* ── подвал ────────────────────────────────────────── */
  P.buildFooter = function (html) {
    var host = document.querySelector(".sheet");
    if (!host) return;
    var f = el("div", "footer");
    f.innerHTML = html ||
      "<div class='row'>" +
        "<span>Э. Т. А. Гофман · «Золотой горшок» · 1814</span>" +
        "<span><a href='index.html' data-nav='home'>Оглавление</a> · <a href='author.html' data-nav='author'>Об авторе</a> · <a href='work.html' data-nav='work'>О сказке</a></span>" +
      "</div>" +
      "<p class='note-line'>Подробный пересказ по двенадцати стражам. Проза пересказа — собственная; сюжет, персонажи и все повороты — гофмановские.</p>";
    var old = document.querySelector(".sheet > .footer");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    host.appendChild(f);
  };

  /* ── прогресс, позиция, скролл ─────────────────────── */
  P.bindScroll = function () {
    var self = this, raf = 0;
    function onScroll() {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var doc = document.documentElement;
        var h = doc.scrollHeight - window.innerHeight;
        var pct = h > 0 ? Math.min(1, Math.max(0, window.pageYOffset / h)) : 0;
        var bar = document.querySelector(".progress i");
        if (bar) bar.style.width = (pct * 100).toFixed(2) + "%";
        var up = document.querySelector(".totop");
        if (up) up.setAttribute("data-show", window.pageYOffset > 900 ? "true" : "false");
        if (pct > 0.02) {
          LS.set("gt:pos:" + location.pathname, String(Math.round(window.pageYOffset)));
          if (self.current) LS.set("gt:last", JSON.stringify({ id: self.current, pct: Math.round(pct * 100) }));
        }
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
  };

  P.restoreScroll = function () {
    var saved = parseFloat(LS.get("gt:pos:" + location.pathname, "0")) || 0;
    if (saved > 60) window.scrollTo(0, saved);
  };

  /* ── закладка «продолжить чтение» ─────────────────── */
  P.renderBookmark = function () {
    var host = document.getElementById("readingnow");
    if (!host) return;
    var raw = LS.get("gt:last", null);
    if (!raw) { if (host.parentNode) host.parentNode.removeChild(host); return; }
    host.removeAttribute("hidden");
    var data;
    try { data = JSON.parse(raw); } catch (e) { return; }
    var node = null;
    for (var i = 0; i < this.flow.length; i++) if (this.flow[i].id === data.id) node = this.flow[i];
    if (!node || !data.pct || data.pct >= 98) { if (host.parentNode) host.parentNode.removeChild(host); return; }
    host.innerHTML = "<span class='info'>Читается: <b>" + esc(node.kicker) + ". " + esc(node.title) + "</b> — " +
      data.pct + "%" + "</span>" +
      "<a href='" + esc(node.file) + "' data-nav='" + esc(node.id) + "'>Продолжить →</a>";
  };

  /* ── клавиатура ────────────────────────────────────── */
  P.bindKeys = function () {
    var self = this;
    document.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;

      if (e.key === "Escape") { self.toggleToc(false); return; }
      if (e.key === "ArrowRight" || (e.key === " " && e.shiftKey)) { self.go(1); return; }
      if (e.key === "ArrowLeft") { self.go(-1); return; }
      if (e.key === "t" || e.key === "т") { self.cycleTheme(); return; }
      if (e.key === "+" || e.key === "=" || e.key === "х") { self.stepFont(1); return; }
      if (e.key === "-" || e.key === "_") { self.stepFont(-1); return; }
    });
  };

  P.go = function (dir) {
    var i = this.currentIndex();
    if (i < 0) return;
    var node = this.flow[i + dir];
    if (!node) return;
    if (this.mode === "app") this.navigate(node.id);
    else location.href = node.file;
  };

  /* ── клики ─────────────────────────────────────────── */
  P.bindClicks = function () {
    var self = this;
    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-act]") : null;
      if (btn) {
        var act = btn.getAttribute("data-act");
        if (act === "toc") { e.preventDefault(); self.toggleToc(); return; }
        if (act === "fs+") { e.preventDefault(); self.stepFont(1); return; }
        if (act === "fs-") { e.preventDefault(); self.stepFont(-1); return; }
        if (act === "theme") { e.preventDefault(); self.cycleTheme(); return; }
        if (act === "top") { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      }

      var link = e.target.closest ? e.target.closest("a[data-nav]") : null;
      if (link) {
        var id = link.getAttribute("data-nav");
        if (self.mode === "app" && id && id !== "__raw__") {
          e.preventDefault();
          if (id === "home") self.navigate("home");
          else self.navigate(id);
          self.toggleToc(false);
        } else if (id) {
          self.toggleToc(false);
        }
      }
    });

    var scrim = document.getElementById("scrim");
    if (scrim) scrim.addEventListener("click", function () { self.toggleToc(false); });

    var up = document.querySelector(".totop");
    if (up) {
      up.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      up.setAttribute("data-act", "top");
    }
  };

  /* ── режим «одной страницы» (весь текст внутри) ─────── */
  P.setupApp = function () {
    var self = this;
    window.addEventListener("hashchange", function () {
      var id = (location.hash || "").replace(/^#\/?/, "") || "home";
      self.render(id);
    });
    var id = (location.hash || "").replace(/^#\/?/, "") || "home";
    this.render(id, true);
  };

  P.navigate = function (id) {
    var target = "#/" + id;
    if (location.hash === target) this.render(id);
    else location.hash = target;
  };

  P.render = function (id, silent) {
    if (!this.target) return;
    var node = null, i;
    for (i = 0; i < this.flow.length; i++) if (this.flow[i].id === id) node = this.flow[i];

    if (!node || !node.html) {
      this.target.innerHTML = this.homeHTML || "";
      this.current = null;
      document.title = this.book.title + " — Э. Т. А. Гофман · читать по стражам";
    } else {
      this.target.innerHTML = "<article class='page'>" + node.html + "</article>";
      this.current = id;
      document.title = node.kicker + ". " + node.title + " — «Золотой горшок»";
    }

    LS.del("gt:pos:" + location.pathname);
    this.buildTopbar();
    this.markCurrent();
    this.renderNav();
    this.renderBookmark();
    this.buildFooter();
    if (!silent) window.scrollTo(0, 0);
    var art = this.target.querySelector("article, .page");
    if (art) art.setAttribute("tabindex", "-1");
    var prog = document.querySelector(".progress i");
    if (prog) prog.style.width = "0%";
  };

  window.Reader = new Reader();
  window.ReaderLS = LS;
  window.ReaderUtils = { plural: plural, esc: esc };
})();


/* Боот для обычных страниц-глав (файлы ch01.html … ch12.html, справки). */
(function () {
  "use strict";
  function boot() {
    var cfg = window.BOOK;
    if (!cfg) return;
    window.Reader.init({
      mode: "page",
      book: cfg.book,
      chapters: cfg.chapters,
      extras: cfg.extras,
      current: cfg.current
    });
    window.Reader.buildFooter();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
