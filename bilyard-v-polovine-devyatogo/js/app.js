(function () {
  'use strict';

  // Keyboard navigation: left/right arrows for prev/next chapter
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    var link;
    if (e.key === 'ArrowLeft') {
      link = document.querySelector('.nav-prev');
    } else if (e.key === 'ArrowRight') {
      link = document.querySelector('.nav-next');
    }

    if (link && link.href) {
      e.preventDefault();
      window.location.href = link.href;
    }
  });

  // Simple reading progress bar on chapter pages
  function initProgress() {
    var bar = document.getElementById('reading-progress');
    if (!bar) return;

    function update() {
      var win = window;
      var doc = document.documentElement;
      var body = document.body;
      var scrollTop = win.pageYOffset || doc.scrollTop || body.scrollTop;
      var scrollHeight = doc.scrollHeight || body.scrollHeight;
      var clientHeight = win.innerHeight || doc.clientHeight || body.clientHeight;
      var scrolled = (scrollTop / (scrollHeight - clientHeight)) * 100;
      bar.style.width = scrolled + '%';
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  // Font size controls (optional, stored in sessionStorage)
  var root = document.documentElement;
  var savedSize = sessionStorage.getItem('reader-font-size');
  if (savedSize) {
    root.style.setProperty('--reader-size', savedSize);
  }

  function setFontSize(size) {
    root.style.setProperty('--reader-size', size);
    sessionStorage.setItem('reader-font-size', size);
  }

  var btnSmaller = document.getElementById('font-smaller');
  var btnLarger = document.getElementById('font-larger');
  var btnReset = document.getElementById('font-reset');

  if (btnSmaller) {
    btnSmaller.addEventListener('click', function () {
      var current = parseFloat(root.style.getPropertyValue('--reader-size') || '18');
      setFontSize(Math.max(14, current - 1) + 'px');
    });
  }
  if (btnLarger) {
    btnLarger.addEventListener('click', function () {
      var current = parseFloat(root.style.getPropertyValue('--reader-size') || '18');
      setFontSize(Math.min(26, current + 1) + 'px');
    });
  }
  if (btnReset) {
    btnReset.addEventListener('click', function () {
      setFontSize('18px');
    });
  }

  initProgress();
})();
