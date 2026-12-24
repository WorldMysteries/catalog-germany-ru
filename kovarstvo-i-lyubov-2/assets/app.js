(function () {
  "use strict";

  var doc = document.documentElement;
  var body = document.body;
  var page = body.getAttribute("data-page") || "index.html";
  var title = body.getAttribute("data-title") || document.title;
  var isReading = body.hasAttribute("data-read");

  function $(s, root) { return (root || document).querySelector(s); }
  function $$(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ── хранилище ── */
  var mem = {};
  function get(key, fallback) {
    try {
      var v = localStorage.getItem("kil:" + key);
      return v == null ? (key in mem ? mem[key] : fallback) : JSON.parse(v);
    } catch (e) { return key in mem ? mem[key] : fallback; }
  }
  function set(key, value) {
    mem[key] = value;
    try { localStorage.setItem("kil:" + key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
  }

  var ribbon = '<svg viewBox="0 0 14 18" aria-hidden="true"><path d="M2 1.5h10v15L7 12.6l-5 3.9z"/></svg>';

  /* ── настройки чтения ── */
  var pop = $("#settings");
  var popBtn = $("#settings-btn");

  function syncSettings() {
    var cur = {
      theme: doc.getAttribute("data-theme"),
      fs: doc.getAttribute("data-fs") || "2",
      font: doc.getAttribute("data-font") || "literata"
    };
    $$("[data-set]").forEach(function (b) {
      var k = b.getAttribute("data-set");
      if (k !== "fs") b.setAttribute("aria-pressed", String(b.getAttribute("data-val") === cur[k]));
    });
    var rem = $("#no-rem");
    if (rem) rem.checked = doc.classList.contains("no-rem");
  }

  $$("[data-set]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-set");
      var v = b.getAttribute("data-val");
      if (k === "fs") {
        var n = parseInt(doc.getAttribute("data-fs") || "2", 10);
        v = String(v === "0" ? 2 : Math.min(5, Math.max(1, n + (v === "+" ? 1 : -1))));
      }
      doc.setAttribute("data-" + k, v);
      set(k, v);
      syncSettings();
    });
  });

  var remBox = $("#no-rem");
  if (remBox) remBox.addEventListener("change", function () {
    doc.classList.toggle("no-rem", remBox.checked);
    set("norem", remBox.checked);
  });

  function togglePop(open) {
    if (!pop) return;
    pop.hidden = !open;
    popBtn.setAttribute("aria-expanded", String(open));
  }
  if (popBtn) popBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    togglePop(pop.hidden);
  });
  syncSettings();

  /* ── боковое оглавление ── */
  var drawer = $("#drawer");
  var scrim = $("#scrim");
  var tocBtn = $("#toc-btn");

  function toggleDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle("open", open);
    scrim.hidden = !open;
    body.classList.toggle("lock", open);
    tocBtn.setAttribute("aria-expanded", String(open));
    if (open) setTimeout(function () { $("#drawer-close").focus(); }, 60);
    else tocBtn.focus();
  }
  if (tocBtn) {
    tocBtn.addEventListener("click", function () { togglePop(false); toggleDrawer(true); });
    $("#drawer-close").addEventListener("click", function () { toggleDrawer(false); });
    scrim.addEventListener("click", function () { toggleDrawer(false); });
  }

  /* ── отметки о прочитанном ── */
  function paintRead() {
    var read = get("read", []);
    $$(".toc a, .d-grid a, .steps a").forEach(function (a) {
      a.classList.toggle("is-read", read.indexOf(a.getAttribute("href")) !== -1);
    });
    var counter = $("#read-count");
    if (counter) counter.textContent = read.length;
  }
  paintRead();

  if ("IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || window.scrollY < 40 && document.body.scrollHeight > window.innerHeight * 1.4) return;
        var u = en.target.getAttribute("data-done");
        var read = get("read", []);
        if (read.indexOf(u) === -1) { read.push(u); set("read", read); paintRead(); }
        seen.unobserve(en.target);
      });
    });
    $$("[data-done]").forEach(function (n) { seen.observe(n); });
  }

  /* ── прогресс и место чтения ── */
  var bar = $("#bar");
  var ticking = false;
  var saveTimer = null;

  function ratio() {
    var h = doc.scrollHeight - window.innerHeight;
    return h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 1;
  }
  function savePlace() {
    if (isReading) set("last", { u: page, t: title, y: ratio() });
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      if (bar) bar.style.width = (ratio() * 100).toFixed(2) + "%";
      ticking = false;
    });
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePlace, 250);
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  if (isReading) {
    var last = get("last", null);
    if (location.hash === "#resume" && last && last.u === page) {
      window.addEventListener("load", function () {
        window.scrollTo(0, last.y * (doc.scrollHeight - window.innerHeight));
        history.replaceState(null, "", location.pathname + location.search);
      });
    } else {
      savePlace();
    }
    window.addEventListener("pagehide", savePlace);
  }

  /* ── закладки ── */
  function marks() { return get("bm", []); }
  function hasMark(id) {
    return marks().some(function (m) { return m.u === page && m.id === id; });
  }
  function toggleMark(entry) {
    var list = marks();
    var i = -1;
    list.forEach(function (m, k) { if (m.u === entry.u && m.id === entry.id) i = k; });
    if (i > -1) list.splice(i, 1); else list.unshift(entry);
    set("bm", list);
    return i === -1;
  }

  var pageBm = $("#bm");
  function paintPageBm() {
    var on = hasMark("");
    pageBm.setAttribute("aria-pressed", String(on));
    pageBm.innerHTML = ribbon + (on ? "В закладках" : "Закладка");
  }
  if (pageBm) {
    paintPageBm();
    pageBm.addEventListener("click", function () {
      toggleMark({ u: page, id: "", t: title, x: "" });
      paintPageBm();
    });
  }

  $$(".line[id]").forEach(function (line) {
    var who = $(".who", line);
    if (!who) return;
    var b = el("button", "mark");
    b.type = "button";
    b.innerHTML = ribbon;
    b.title = "Закладка на эту реплику";
    b.setAttribute("aria-label", b.title);
    b.setAttribute("aria-pressed", String(hasMark(line.id)));
    b.addEventListener("click", function () {
      var say = $(".say", line);
      var name = $(".name", line).textContent;
      var text = say ? say.textContent.replace(/\s+/g, " ").trim() : "";
      if (text.length > 90) text = text.slice(0, 90).replace(/\s\S*$/, "") + "…";
      var on = toggleMark({ u: page, id: line.id, t: title, x: name + (text ? ": " + text : "") });
      b.setAttribute("aria-pressed", String(on));
    });
    who.appendChild(b);
  });

  /* ── подсветка роли ── */
  var roles = $("#roles");
  if (roles) {
    var names = [];
    var keys = [];
    $$(".line[data-who]").forEach(function (l) {
      var k = l.getAttribute("data-who");
      var n = $(".name", l);
      if (n && keys.indexOf(k) === -1) { keys.push(k); names.push(n.textContent); }
    });
    var paintRole = function (role) {
      var active = keys.indexOf(role) !== -1;
      body.classList.toggle("role-on", active);
      $$(".line[data-who]").forEach(function (l) {
        l.classList.toggle("hit", l.getAttribute("data-who") === role);
      });
      $$(".chip", roles).forEach(function (c) {
        c.setAttribute("aria-pressed", String(c.getAttribute("data-role") === role));
      });
    };
    if (keys.length > 1) {
      roles.appendChild(el("span", "", "Выделить роль:"));
      keys.forEach(function (k, i) {
        var c = el("button", "chip", names[i]);
        c.type = "button";
        c.setAttribute("data-role", k);
        c.addEventListener("click", function () {
          var next = get("role", "") === k ? "" : k;
          set("role", next);
          paintRole(next);
        });
        roles.appendChild(c);
      });
      paintRole(get("role", ""));
    }
  }

  /* ── переход к реплике по якорю ── */
  function flashHash() {
    var id = location.hash.slice(1);
    if (!id || id === "resume") return;
    var n = document.getElementById(id);
    if (!n || !n.classList.contains("line")) return;
    n.scrollIntoView({ block: "start", behavior: "instant" });
    n.classList.remove("flash");
    void n.offsetWidth;
    n.classList.add("flash");
  }
  window.addEventListener("hashchange", flashHash);
  window.addEventListener("load", flashHash);

  /* ── всплывающие примечания ── */
  var tip = null;
  function closeTip() { if (tip) { tip.remove(); tip = null; } }
  $$(".fn").forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var same = tip && tip.owner === b;
      closeTip();
      if (same) return;
      var src = document.getElementById("note-" + b.getAttribute("data-n"));
      if (!src) return;
      tip = el("div", "tip");
      tip.setAttribute("role", "note");
      tip.innerHTML = src.innerHTML;
      tip.owner = b;
      body.appendChild(tip);
      var r = b.getClientRects()[0];
      var left = Math.min(Math.max(12, r.left + window.scrollX - 20), doc.clientWidth - tip.offsetWidth - 12);
      var top = r.bottom + window.scrollY + 8;
      if (r.bottom + tip.offsetHeight + 16 > window.innerHeight && r.top > tip.offsetHeight + 80) {
        top = r.top + window.scrollY - tip.offsetHeight - 8;
      }
      tip.style.left = left + "px";
      tip.style.top = top + "px";
    });
  });

  /* ── увеличение гравюр ── */
  var box = null;
  var boxOpener = null;
  function closeBox() {
    if (!box) return;
    box.remove();
    box = null;
    body.classList.remove("lock");
    if (boxOpener) boxOpener.focus();
  }
  $$(".zoom").forEach(function (z) {
    z.addEventListener("click", function () {
      var img = $("img", z);
      boxOpener = z;
      box = el("div", "lightbox");
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      var close = el("button", "", "✕");
      close.setAttribute("aria-label", "Закрыть");
      var big = el("img");
      big.src = img.getAttribute("src");
      big.alt = img.alt;
      box.appendChild(close);
      box.appendChild(big);
      box.appendChild(el("p", "", img.alt));
      box.addEventListener("click", closeBox);
      body.appendChild(box);
      body.classList.add("lock");
      close.focus();
    });
  });

  document.addEventListener("click", function (e) {
    if (pop && !pop.hidden && !pop.contains(e.target)) togglePop(false);
    if (tip && !tip.contains(e.target)) closeTip();
  });
  window.addEventListener("resize", closeTip);

  /* ── клавиатура и свайпы ── */
  function go(rel) {
    var a = $('.pager a[rel="' + rel + '"]');
    if (a) location.href = a.getAttribute("href");
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeBox();
      closeTip();
      togglePop(false);
      if (drawer && drawer.classList.contains("open")) toggleDrawer(false);
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || box) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") go("next");
    if (e.key === "ArrowLeft") go("prev");
  });

  if (isReading) {
    var x0 = null, y0 = 0, t0 = 0;
    document.addEventListener("touchstart", function (e) {
      x0 = null;
      if (e.touches.length !== 1 || box || (drawer && drawer.classList.contains("open"))) return;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = Date.now();
    }, { passive: true });
    document.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      var dy = e.changedTouches[0].clientY - y0;
      var selecting = window.getSelection && String(window.getSelection()).length > 0;
      if (!selecting && Date.now() - t0 < 600 && Math.abs(dx) > 90 && Math.abs(dy) < 45) {
        go(dx < 0 ? "next" : "prev");
      }
    }, { passive: true });
  }

  /* ── главная: продолжить чтение и закладки ── */
  var resume = $("#resume");
  if (resume) {
    var place = get("last", null);
    if (place) {
      resume.href = place.u + "#resume";
      $("small", resume).textContent = place.t;
      resume.hidden = false;
      var start = $("#start");
      start.classList.remove("primary");
    }
  }

  var saved = $("#saved");
  function paintSaved() {
    var list = marks();
    var ul = $("ul", saved);
    ul.textContent = "";
    saved.hidden = !list.length;
    list.forEach(function (m) {
      var li = el("li");
      var a = el("a");
      a.href = m.u + (m.id ? "#" + m.id : "");
      a.appendChild(el("small", "", m.t));
      a.appendChild(document.createTextNode(m.x || "Закладка на страницу"));
      var del = el("button", "del", "×");
      del.type = "button";
      del.setAttribute("aria-label", "Удалить закладку");
      del.addEventListener("click", function () {
        set("bm", marks().filter(function (k) { return !(k.u === m.u && k.id === m.id); }));
        paintSaved();
      });
      li.appendChild(a);
      li.appendChild(del);
      ul.appendChild(li);
    });
  }
  if (saved) paintSaved();
  window.addEventListener("pageshow", function (e) { if (e.persisted) { paintRead(); if (saved) paintSaved(); } });

  /* ── поиск по пьесе ── */
  var q = $("#q");
  if (q && window.KIL_SEARCH) {
    var sel = $("#q-who");
    var out = $("#results");
    var count = $("#count");
    var norm = function (s) { return s.toLowerCase().replace(/ё/g, "е"); };
    var timer = null;

    var run = function () {
      var term = norm(q.value.trim());
      var who = sel.value;
      out.textContent = "";
      if (term.length < 2 && !who) { count.textContent = "Введите хотя бы две буквы или выберите персонажа."; return; }
      var total = 0;
      var LIMIT = 150;
      window.KIL_SEARCH.forEach(function (scene) {
        scene[2].forEach(function (r) {
          if (who && r[1] !== who) return;
          var text = r[2];
          var i = term.length >= 2 ? norm(text).indexOf(term) : 0;
          if (i === -1) return;
          total++;
          if (total > LIMIT) return;
          var from = Math.max(0, i - 80);
          if (from > 0) from = text.indexOf(" ", from) + 1;
          var li = el("li");
          var a = el("a");
          a.href = scene[0] + "#" + r[0];
          a.appendChild(el("small", "", scene[1] + (r[1] ? " · " + r[1] : "")));
          if (term.length >= 2) {
            a.appendChild(document.createTextNode((from > 0 ? "…" : "") + text.slice(from, i)));
            a.appendChild(el("mark", "", text.slice(i, i + term.length)));
            var tail = text.slice(i + term.length, i + term.length + 110);
            a.appendChild(document.createTextNode(tail + (i + term.length + 110 < text.length ? "…" : "")));
          } else {
            a.appendChild(document.createTextNode(text.length > 190 ? text.slice(0, 190) + "…" : text));
          }
          li.appendChild(a);
          out.appendChild(li);
        });
      });
      count.textContent = total ? "Найдено: " + total + (total > LIMIT ? " (показаны первые " + LIMIT + ")" : "") : "Ничего не найдено.";
      try { history.replaceState(null, "", "?q=" + encodeURIComponent(q.value) + (who ? "&who=" + encodeURIComponent(who) : "")); } catch (e) { /* file:// */ }
    };

    q.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 160); });
    sel.addEventListener("change", run);
    var params = new URLSearchParams(location.search);
    q.value = params.get("q") || "";
    sel.value = params.get("who") || "";
    run();
  }

  onScroll();
})();
