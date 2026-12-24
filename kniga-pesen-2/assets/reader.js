(function () {
  var book = window.HEINE_BOOK;
  var root = document.getElementById("poems");
  var cycleKey = document.body.getAttribute("data-cycle");
  var cycle = book.cycles[cycleKey];
  if (!root || !cycle) return;

  var prefs = JSON.parse(localStorage.getItem("heine-prefs") || "{}");
  var state = {
    mode: prefs.mode || "both",
    size: prefs.size || "m",
    theme: prefs.theme || "light"
  };

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function stanzas(text) {
    return text.split(/\n\s*\n/).map(function (st) {
      return '<div class="stanza"><p>' + esc(st).replace(/\n/g, "<br>") + "</p></div>";
    }).join("");
  }

  function renderPoems() {
    var html = "";
    html += '<ul class="toc">';
    cycle.poems.forEach(function (p, i) {
      html += '<li><a href="#p' + (i + 1) + '">' + (i + 1) + ". " + esc(p.title) +
        '</a><span class="ru-sub">' + esc(p.de) + "</span></li>";
    });
    html += "</ul>";

    cycle.poems.forEach(function (p, i) {
      html += '<article class="poem" id="p' + (i + 1) + '">';
      html += "<h2>" + esc(p.title) + '<span class="de-title">' + esc(p.de) + "</span></h2>";
      html += '<div class="cols">';
      html += '<div class="col de"><div class="lbl">Deutsch</div>' + stanzas(p.de_text) + "</div>";
      html += '<div class="col ru"><div class="lbl">Перевод</div>' + stanzas(p.ru_text) + "</div>";
      html += "</div></article>";
    });
    root.innerHTML = html;

    var idx = book.order.indexOf(cycleKey);
    var prev = book.order[idx - 1];
    var next = book.order[idx + 1];
    var pager = document.getElementById("pager");
    if (pager) {
      pager.innerHTML =
        (prev ? '<a href="' + prev + '.html">← ' + esc(book.cycles[prev].title) + "</a>" : "<span></span>") +
        (next ? '<a href="' + next + '.html">' + esc(book.cycles[next].title) + " →</a>" : "<span></span>");
    }
  }

  function apply() {
    document.body.classList.remove("mode-both", "mode-de", "mode-ru", "size-s", "size-m", "size-l", "size-xl", "theme-light", "theme-dark");
    document.body.classList.add("mode-" + state.mode);
    document.body.classList.add("size-" + state.size);
    document.body.classList.add("theme-" + state.theme);
    document.querySelectorAll("[data-set]").forEach(function (b) {
      var on = b.getAttribute("data-set");
      var val = b.getAttribute("data-val");
      b.classList.toggle("active", on in state && state[on] === val);
    });
    localStorage.setItem("heine-prefs", JSON.stringify(state));
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-set]");
    if (!b) return;
    state[b.getAttribute("data-set")] = b.getAttribute("data-val");
    apply();
  });

  renderPoems();
  apply();
})();
