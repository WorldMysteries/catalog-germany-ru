import "../public/styles.css";
import "../public/reader.js";
import fallbackPages from "./pages-fallback.json";

(function () {
  "use strict";

  function renderFallbackPage(targetHref, pushHash) {
    var parts = targetHref.split("#");
    var file = parts[0] || "index.html";
    var anchor = parts[1] || "";

    var page = fallbackPages[file];
    if (!page) return false;

    document.title = page.title;
    document.body.dataset.pageFile = page.pageFile;
    document.body.dataset.pageTitle = page.pageTitle;
    document.body.innerHTML = page.bodyHtml;

    if (pushHash) {
      try {
        window.location.hash = targetHref;
      } catch (e) {
        // ignore
      }
    }

    if (window.BAReader && typeof window.BAReader.reinit === "function") {
      window.BAReader.reinit();
    }

    if (anchor) {
      var el = document.getElementById(anchor);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        el.classList.add("is-highlighted");
        return true;
      }
    }
    window.scrollTo(0, 0);
    return true;
  }

  function enableFallbackRouter() {
    document.addEventListener("click", function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
      if (!a) return;
      var href = a.getAttribute("href") || "";
      if (!href || href.indexOf("http") === 0 || href.indexOf("#") === 0) return;
      var file = href.split("#")[0];
      if (fallbackPages[file]) {
        ev.preventDefault();
        renderFallbackPage(href, true);
      }
    });

    window.addEventListener("hashchange", function () {
      var raw = (window.location.hash || "").replace(/^#/, "");
      if (!raw) return;
      var file = raw.split("#")[0];
      if (fallbackPages[file]) {
        renderFallbackPage(raw, false);
      }
    });

    var initialHash = (window.location.hash || "").replace(/^#/, "");
    if (initialHash) {
      var initialFile = initialHash.split("#")[0];
      if (fallbackPages[initialFile]) {
        renderFallbackPage(initialHash, false);
      }
    }
  }

  var proto = window.location.protocol;
  if (proto === "about:" || proto === "blob:" || proto === "data:") {
    enableFallbackRouter();
  } else if (proto === "http:" || proto === "https:") {
    fetch("kniga-1.html", { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("not-served");
        return res.text();
      })
      .then(function (html) {
        if (html.indexOf('content="kniga-1"') === -1) {
          enableFallbackRouter();
        }
      })
      .catch(function () {
        enableFallbackRouter();
      });
  }
})();
