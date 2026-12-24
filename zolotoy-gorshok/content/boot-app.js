/* Боот титульной страницы. Два режима:
   page  — рядом лежат отдельные файлы глав, переход идёт по настоящим .html;
   app   — читалка прямо здесь, глава выбирается адресом #/ch07.
   Режим выбирается автоматически: проверяем, отвечает ли сервер настоящей страницей главы. */
(function () {
  "use strict";

  var MARKER = "gt-page-marker";

  function boot() {
    var cfg = window.BOOK;
    if (!cfg) return;
    var target = document.querySelector(".sheet .page-host") || document.querySelector(".sheet");
    var startId = (location.hash || "").replace(/^#\/?/, "") || "home";

    window.Reader.init({
      mode: "app",
      book: cfg.book,
      chapters: cfg.chapters,
      extras: cfg.extras,
      current: null,
      target: target
    });
    window.Reader.buildFooter();

    probe(function (pagesExist) {
      if (pagesExist) {
        /* Каталог собран целиком: ссылки ведут на ch01.html … ch12.html */
        window.Reader.mode = "page";
        var node = find(startId);
        if (node && node.file) {
          try { location.replace(node.file); } catch (e) {}
        }
      } else {
        /* Доступна только эта страница — читаем главы внутри неё */
        window.Reader.mode = "app";
        if (startId !== "home") window.Reader.render(startId, true);
      }
    });
  }

  function find(id) {
    var list = (window.BOOK.chapters || []).concat(window.BOOK.extras || []);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* GET, а не HEAD: некоторые серверы на любой адрес отвечают титульной страницей.
     Поэтому проверяем не код ответа, а особую метку внутри настоящей главы. */
  function probe(done) {
    var first = (window.BOOK.chapters || [])[0];
    if (!first) return done(true);
    var xhr;
    try { xhr = new XMLHttpRequest(); } catch (e) { return done(false); }
    var settled = false;
    function finish(ok) {
      if (settled) return;
      settled = true;
      done(ok);
    }
    xhr.open("GET", first.file, true);
    xhr.onload = function () {
      var text = String(xhr.responseText || "");
      finish(text.indexOf(MARKER) !== -1);
    };
    xhr.onerror = function () { finish(false); };
    xhr.ontimeout = function () { finish(false); };
    try { xhr.send(); } catch (e) { finish(false); }
    setTimeout(function () { finish(false); }, 2500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
