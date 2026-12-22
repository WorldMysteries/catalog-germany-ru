/* Читалка: размер шрифта, тема, индикатор прогресса, навигация стрелками */
(function () {
  var root = document.documentElement;
  var FS_KEY = 'ofterdingen-fs';
  var THEME_KEY = 'ofterdingen-theme';
  var MIN_FS = 15, MAX_FS = 26;

  var fs = parseInt(localStorage.getItem(FS_KEY), 10);
  if (isNaN(fs)) fs = 19;

  function applyFs() {
    root.style.setProperty('--fs', fs + 'px');
  }

  function applyTheme(theme) {
    document.body.classList.toggle('dark', theme === 'dark');
  }

  applyFs();

  document.addEventListener('DOMContentLoaded', function () {
    var theme = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(theme);

    var btnUp = document.getElementById('fs-up');
    var btnDn = document.getElementById('fs-dn');
    var btnTheme = document.getElementById('theme');
    var bar = document.getElementById('progress');

    if (btnUp) btnUp.addEventListener('click', function () {
      fs = Math.min(MAX_FS, fs + 1);
      localStorage.setItem(FS_KEY, fs);
      applyFs();
    });

    if (btnDn) btnDn.addEventListener('click', function () {
      fs = Math.max(MIN_FS, fs - 1);
      localStorage.setItem(FS_KEY, fs);
      applyFs();
    });

    if (btnTheme) btnTheme.addEventListener('click', function () {
      theme = document.body.classList.contains('dark') ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, theme);
      applyTheme(theme);
    });

    function updateProgress() {
      if (!bar) return;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      bar.style.width = Math.min(100, pct) + '%';
    }
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();

    // Стрелки клавиатуры: ← предыдущая глава, → следующая
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      var link = null;
      if (e.key === 'ArrowLeft') link = document.querySelector('a[rel="prev"]');
      if (e.key === 'ArrowRight') link = document.querySelector('a[rel="next"]');
      if (link) window.location.href = link.getAttribute('href');
    });
  });
})();
