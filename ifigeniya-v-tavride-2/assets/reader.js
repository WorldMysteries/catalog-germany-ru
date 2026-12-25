(function () {
  var root = document.documentElement;
  var saved = JSON.parse(localStorage.getItem('goethe-reader') || '{}');
  if (saved.fs) root.style.setProperty('--fs', saved.fs + 'px');
  if (saved.theme) root.setAttribute('data-theme', saved.theme);

  function save() {
    localStorage.setItem('goethe-reader', JSON.stringify(saved));
  }

  document.addEventListener('DOMContentLoaded', function () {
    var progress = document.getElementById('progress');
    if (progress) {
      var onScroll = function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = h > 0 ? (window.scrollY / h * 100) + '%' : '0';
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    var size = parseInt(getComputedStyle(root).getPropertyValue('--fs'), 10) || 19;
    var bigger = document.getElementById('fs-up');
    var smaller = document.getElementById('fs-down');
    var theme = document.getElementById('theme');

    if (bigger) bigger.addEventListener('click', function () {
      size = Math.min(26, size + 1);
      root.style.setProperty('--fs', size + 'px');
      saved.fs = size; save();
    });
    if (smaller) smaller.addEventListener('click', function () {
      size = Math.max(15, size - 1);
      root.style.setProperty('--fs', size + 'px');
      saved.fs = size; save();
    });
    if (theme) theme.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      saved.theme = next; save();
    });

    // Подсветка текущего раздела в меню
    var page = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('nav.menu a').forEach(function (a) {
      if (a.getAttribute('href') === page) a.classList.add('active');
    });
  });
})();
