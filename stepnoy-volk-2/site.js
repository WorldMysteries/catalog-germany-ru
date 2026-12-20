/* ============================================================
   Степной волк — многостраничное издание
   Чистый JavaScript: настройки чтения, прогресс, закладки,
   оглавление раздела и режим навигации внутри index.html.
   ============================================================ */
(function () {
  "use strict";

  var KEY = "steppenwolf.v1";
  var THEMES = [
    { id: "paper", label: "Бумага" },
    { id: "sepia", label: "Сепия" },
    { id: "night", label: "Ночь" }
  ];
  var DEFAULTS = { theme: "paper", size: 19, bookmarks: [], progress: {}, last: null };

  var state = readState();
  var pageIndex = readIndex();

  var isApp = document.body.getAttribute("data-app") === "true";
  var contentHost = document.getElementById("app-content");
  var pageStore = document.getElementById("page-store");
  var shell = document.querySelector(".shell");
  var homeHTML = contentHost ? contentHost.innerHTML : "";
  var articleObserver = null;
  var lastWrite = 0;

  /* ---------------- хранилище ---------------- */

  function readState() {
    var out = {};
    for (var k in DEFAULTS) out[k] = DEFAULTS[k];
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        for (var k2 in parsed) {
          if (Object.prototype.hasOwnProperty.call(DEFAULTS, k2)) out[k2] = parsed[k2];
        }
      }
    } catch (e) {}
    if (!Array.isArray(out.bookmarks)) out.bookmarks = [];
    if (!out.progress || typeof out.progress !== "object") out.progress = {};
    if (typeof out.size !== "number" || out.size < 16 || out.size > 24) out.size = 19;
    return out;
  }

  function writeState() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function readIndex() {
    var el = document.getElementById("page-index");
    if (!el) return [];
    try {
      var data = JSON.parse(el.textContent);
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function findPage(slug) {
    for (var i = 0; i < pageIndex.length; i++) {
      if (pageIndex[i].slug === slug) return pageIndex[i];
    }
    return null;
  }

  function titleFor(slug) {
    var p = findPage(slug);
    if (p) return p.title;
    var h = document.querySelector("#app-content .page-title, #app-content .hero h1");
    if (!h) h = document.querySelector(".page-title, .hero h1");
    if (h) return h.textContent.trim();
    return "Степной волк";
  }

  function fileFor(slug) {
    var p = findPage(slug);
    return p ? p.file : "index.html";
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------------- настройки чтения ---------------- */

  var bookmarkBtn = document.getElementById("bookmarkBtn");
  var themeButtons = document.querySelectorAll("[data-theme-cycle]");
  var sizeButtons = document.querySelectorAll("[data-size]");

  function currentTheme() {
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === state.theme) return THEMES[i];
    }
    return THEMES[0];
  }

  function applySettings() {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.documentElement.style.setProperty("--fs", state.size + "px");

    for (var i = 0; i < themeButtons.length; i++) {
      themeButtons[i].textContent = "Тема · " + currentTheme().label.toLowerCase();
      themeButtons[i].setAttribute(
        "aria-label",
        "Сменить тему оформления. Сейчас: " + currentTheme().label
      );
    }
    for (var j = 0; j < sizeButtons.length; j++) {
      sizeButtons[j].setAttribute(
        "aria-label",
        "Размер шрифта. Сейчас " + state.size + " пикселей"
      );
    }

    updateBookmarkBtn();
  }

  function cycleTheme() {
    var idx = 0;
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === state.theme) idx = i;
    }
    state.theme = THEMES[(idx + 1) % THEMES.length].id;
    writeState();
    applySettings();
  }

  function changeSize(delta) {
    state.size = Math.min(24, Math.max(16, state.size + delta));
    writeState();
    applySettings();
  }

  for (var ti = 0; ti < themeButtons.length; ti++) {
    themeButtons[ti].addEventListener("click", cycleTheme);
  }
  for (var si = 0; si < sizeButtons.length; si++) {
    sizeButtons[si].addEventListener("click", function () {
      changeSize(Number(this.getAttribute("data-size")));
    });
  }

  /* ---------------- закладки ---------------- */

  function currentSlug() {
    var s = document.body.getAttribute("data-slug");
    if (s) return s;
    return isApp ? "glavnaya" : "";
  }

  function scrollRatio() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (max <= 0) return 0;
    return Math.min(1, Math.max(0, window.scrollY / max));
  }

  function bookmarkIndex(slug) {
    for (var i = 0; i < state.bookmarks.length; i++) {
      if (state.bookmarks[i].slug === slug) return i;
    }
    return -1;
  }

  function toggleBookmark() {
    var slug = currentSlug();
    if (!slug) return;
    var idx = bookmarkIndex(slug);
    if (idx >= 0) {
      state.bookmarks.splice(idx, 1);
    } else {
      state.bookmarks.unshift({
        slug: slug,
        title: titleFor(slug),
        ratio: Math.round(scrollRatio() * 100),
        ts: Date.now()
      });
      if (state.bookmarks.length > 24) state.bookmarks.length = 24;
    }
    writeState();
    updateBookmarkBtn();
    renderHomeExtras();
  }

  function unbookmark(slug) {
    var idx = bookmarkIndex(slug);
    if (idx >= 0) {
      state.bookmarks.splice(idx, 1);
      writeState();
      updateBookmarkBtn();
      renderHomeExtras();
    }
  }

  function updateBookmarkBtn() {
    if (!bookmarkBtn) return;
    var slug = currentSlug();
    var on = slug ? bookmarkIndex(slug) >= 0 : false;
    bookmarkBtn.setAttribute("aria-pressed", on ? "true" : "false");
    bookmarkBtn.textContent = on ? "В закладках" : "Закладка";
  }

  if (bookmarkBtn) bookmarkBtn.addEventListener("click", toggleBookmark);

  /* ---------------- главная: продолжить чтение и закладки ---------------- */

  function renderHomeExtras() {
    var resume = document.getElementById("resumeSlot");
    if (resume) {
      var last = state.last;
      if (last && last.slug && last.slug !== "glavnaya" && findPage(last.slug)) {
        var href = fileFor(last.slug);
        resume.innerHTML =
          '<div class="resume"><div>' +
          '<span class="r-label">Продолжить чтение</span>' +
          '<a class="r-title" href="' +
          href +
          '" data-nav="' +
          last.slug +
          '">' +
          escapeHTML(last.title || titleFor(last.slug)) +
          "</a></div>" +
          '<a class="btn ghost" href="' +
          href +
          '" data-nav="' +
          last.slug +
          '">Открыть</a></div>';
      } else {
        resume.innerHTML = "";
      }
    }

    var section = document.getElementById("bookmarksSection");
    if (section) section.hidden = state.bookmarks.length === 0;

    var slot = document.getElementById("bookmarksSlot");
    if (slot) {
      if (!state.bookmarks.length) {
        slot.innerHTML = "";
        return;
      }
      var html = '<ul class="bookmarks">';
      for (var i = 0; i < state.bookmarks.length; i++) {
        var b = state.bookmarks[i];
        var f = fileFor(b.slug);
        html +=
          '<li><span><a href="' +
          f +
          '" data-nav="' +
          b.slug +
          '">' +
          escapeHTML(b.title || titleFor(b.slug)) +
          '</a> <span class="b-meta">· ' +
          (b.ratio || 0) +
          '%</span></span>' +
          '<button type="button" class="tool" data-unbookmark="' +
          b.slug +
          '">Убрать</button></li>';
      }
      html += "</ul>";
      slot.innerHTML = html;
    }
  }

  /* ---------------- прогресс чтения ---------------- */

  function updateProgress() {
    var ratio = scrollRatio();
    var bar = document.querySelector(".progress span");
    if (bar) bar.style.width = (ratio * 100).toFixed(1) + "%";

    var pct = document.querySelector("#app-content .rail-pct");
    if (pct) pct.textContent = "Прочитано " + Math.round(ratio * 100) + "%";

    var slug = currentSlug();
    if (slug && slug !== "glavnaya") {
      state.progress[slug] = Math.max(state.progress[slug] || 0, ratio);
      if (ratio > 0.02) state.last = { slug: slug, ratio: ratio };
      var now = Date.now();
      if (now - lastWrite > 1200) {
        lastWrite = now;
        writeState();
        markSeen();
      }
    }
  }

  function markSeen() {
    var links = document.querySelectorAll(".nav-list a[data-slug]");
    for (var i = 0; i < links.length; i++) {
      var s = links[i].getAttribute("data-slug");
      var seen = (state.progress[s] || 0) > 0.2 && s !== currentSlug();
      links[i].classList.toggle("is-seen", seen);
    }
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      updateProgress();
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  /* ---------------- оглавление раздела ---------------- */

  function initArticle() {
    if (articleObserver) {
      articleObserver.disconnect();
      articleObserver = null;
    }
    var route = document.body.getAttribute("data-slug") || (isApp ? "glavnaya" : "");
    if (route === "glavnaya") return;

    var main = (contentHost && contentHost.querySelector(".article-wrap")) || document.querySelector(".article-wrap");
    if (!main) return;

    var heads = main.querySelectorAll(".prose h2");
    var toc = (contentHost && contentHost.querySelector(".rail-toc")) || document.querySelector(".rail-toc");
    if (!toc) return;
    toc.innerHTML = "";

    if (!heads.length) {
      var title = toc.parentNode.querySelector(".rail-title");
      if (title) title.textContent = "Содержание";
      return;
    }

    for (var i = 0; i < heads.length; i++) {
      var h = heads[i];
      if (!h.id) h.id = "sec-" + (i + 1);
      var a = document.createElement("a");
      a.href = "#" + h.id;
      a.setAttribute("data-scroll", h.id);
      a.textContent = h.textContent;
      toc.appendChild(a);
    }

    if ("IntersectionObserver" in window) {
      articleObserver = new IntersectionObserver(
        function (entries) {
          for (var j = 0; j < entries.length; j++) {
            if (!entries[j].isIntersecting) continue;
            var id = entries[j].target.id;
            var links = toc.querySelectorAll("a");
            for (var k = 0; k < links.length; k++) {
              links[k].classList.toggle("is-active", links[k].getAttribute("data-scroll") === id);
            }
          }
        },
        { rootMargin: "-84px 0px -66% 0px", threshold: 0 }
      );
      for (var m = 0; m < heads.length; m++) articleObserver.observe(heads[m]);
    }
  }

  /* ---------------- навигация ---------------- */

  function getSlugFromHash() {
    var m = (window.location.hash || "").match(/^#\/([a-z0-9-]+)/);
    return m ? m[1] : "";
  }

  function setCurrentNav(slug) {
    var links = document.querySelectorAll(".nav-list a[data-slug]");
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle("is-current", links[i].getAttribute("data-slug") === slug);
    }
    markSeen();
  }

  function closeSidebar() {
    var sb = document.getElementById("sidebar");
    var scrim = document.getElementById("scrim");
    if (sb) sb.classList.remove("is-open");
    if (scrim) scrim.classList.remove("is-open");
  }

  function openSidebar() {
    var sb = document.getElementById("sidebar");
    var scrim = document.getElementById("scrim");
    if (sb) sb.classList.add("is-open");
    if (scrim) scrim.classList.add("is-open");
  }

  var menuBtn = document.getElementById("menuBtn");
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      var sb = document.getElementById("sidebar");
      if (sb && sb.classList.contains("is-open")) closeSidebar();
      else openSidebar();
    });
  }
  var scrimEl = document.getElementById("scrim");
  if (scrimEl) scrimEl.addEventListener("click", closeSidebar);

  function render(slug, push) {
    if (!isApp || !contentHost) return false;

    if (!slug || slug === "glavnaya") {
      contentHost.innerHTML = homeHTML;
      contentHost.classList.add("is-home");
      if (shell) shell.classList.add("is-home");
      document.body.setAttribute("data-slug", "glavnaya");
      document.title = "Степной волк — Герман Гессе · многостраничное издание";
    } else {
      var node = pageStore ? pageStore.querySelector('[data-page="' + slug + '"]') : null;
      if (!node) return false;
      contentHost.innerHTML = node.innerHTML;
      contentHost.classList.remove("is-home");
      if (shell) shell.classList.remove("is-home");
      document.body.setAttribute("data-slug", slug);
      state.last = { slug: slug, ratio: state.progress[slug] || 0 };
      writeState();
      var t = node.querySelector(".page-title");
      document.title = (t ? t.textContent.trim() : titleFor(slug)) + " — Степной волк";
    }

    initArticle();
    setCurrentNav(document.body.getAttribute("data-slug"));
    updateBookmarkBtn();
    updateProgress();

    if (slug === "glavnaya" || !slug) renderHomeExtras();

    if (push) {
      try {
        window.history.pushState({ slug: slug }, "", slug === "glavnaya" ? "#/" : "#/" + slug);
      } catch (e) {}
    }

    var root = document.documentElement;
    var previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousBehavior;
    closeSidebar();
    return true;
  }

  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    var un = target.closest("[data-unbookmark]");
    if (un) {
      e.preventDefault();
      unbookmark(un.getAttribute("data-unbookmark"));
      return;
    }

    var scrollLink = target.closest("a[data-scroll]");
    if (scrollLink) {
      var id = scrollLink.getAttribute("data-scroll");
      var el = document.getElementById(id);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    var navLink = target.closest("a[data-nav]");
    if (navLink && isApp) {
      var slug = navLink.getAttribute("data-nav");
      if (render(slug, true)) e.preventDefault();
    }
  });

  window.addEventListener("popstate", function () {
    if (!isApp) return;
    render(getSlugFromHash() || "glavnaya", false);
  });

  /* ---------------- запуск ---------------- */

  applySettings();
  initArticle();
  setCurrentNav(currentSlug());
  updateProgress();

  if (isApp) {
    var initial = getSlugFromHash();
    if (initial && initial !== "glavnaya") render(initial, false);
    else renderHomeExtras();
  } else {
    renderHomeExtras();
  }
})();
