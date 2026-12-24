(function () {
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return document.querySelectorAll(s); };
  var root = document.documentElement, b = document.body;
  var get = function (k) { try { return localStorage.getItem("eg-" + k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem("eg-" + k, v); } catch (e) {} };

  var panels = [["#tocBtn", "#toc"], ["#setBtn", "#settings"]];
  function close(except) {
    panels.forEach(function (p) {
      if (p[1] !== except) { $(p[1]).hidden = true; $(p[0]).setAttribute("aria-expanded", "false"); }
    });
  }
  panels.forEach(function (p) {
    $(p[0]).addEventListener("click", function (e) {
      e.stopPropagation();
      close(p[1]);
      var el = $(p[1]);
      el.hidden = !el.hidden;
      $(p[0]).setAttribute("aria-expanded", String(!el.hidden));
    });
    $(p[1]).addEventListener("click", function (e) { e.stopPropagation(); });
  });
  document.addEventListener("click", function () { close(); });

  function mark() {
    all("[data-theme-set]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.themeSet === root.dataset.theme)); });
  }
  all("[data-theme-set]").forEach(function (x) {
    x.addEventListener("click", function () { root.dataset.theme = x.dataset.themeSet; set("theme", x.dataset.themeSet); mark(); });
  });
  mark();

  var size = +get("size") || 19;
  function applySize() { root.style.setProperty("--fs", size + "px"); $("#sizeOut").textContent = size; }
  all("[data-size]").forEach(function (x) {
    x.addEventListener("click", function () { size = Math.min(28, Math.max(15, size + +x.dataset.size)); set("size", size); applySize(); });
  });
  applySize();

  var bar = $("#progress");
  function progress() {
    var max = root.scrollHeight - innerHeight;
    var part = max > 0 ? Math.min(1, scrollY / max) : 1;
    bar.style.width = (+bar.dataset.base + part * +bar.dataset.step) + "%";
  }
  addEventListener("scroll", progress, { passive: true });
  addEventListener("resize", progress);
  progress();

  var id = b.dataset.id;
  var read = (get("read") || "").split(",").filter(Boolean);
  if (id) {
    set("last", id);
    set("label", b.dataset.label);
    if (read.indexOf(id) < 0) { read.push(id); set("read", read.join(",")); }
  }
  all("[data-scene]").forEach(function (a) {
    if (read.indexOf(a.dataset.scene) > -1) a.classList.add("read");
    if (a.dataset.scene === id) a.setAttribute("aria-current", "page");
  });
  var resume = $("#resume"), last = get("last");
  if (resume && last) {
    resume.href = "./d" + last + ".html";
    resume.textContent = "Продолжить: " + get("label");
    resume.hidden = false;
  }

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight" && b.dataset.next) location.href = "./" + b.dataset.next;
    if (e.key === "ArrowLeft" && b.dataset.prev) location.href = "./" + b.dataset.prev;
  });
})();
