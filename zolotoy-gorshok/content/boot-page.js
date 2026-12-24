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
