(function () {
  'use strict';

  var SETTINGS_KEY = 'kafkaReader';
  var THEMES = ['light', 'sepia', 'dark'];
  var THEME_NAMES = { light: 'Светлая', sepia: 'Сепия', dark: 'Тёмная' };
  var root = document.documentElement;

  // ---------- Настройки ----------
  var settings = { fs: 19, theme: 'light', wide: false };
  try {
    Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
  } catch (e) { /* игнорируем повреждённые данные */ }

  function applySettings() {
    root.style.setProperty('--fs', settings.fs + 'px');
    root.style.setProperty('--w', settings.wide ? '900px' : '680px');
    root.setAttribute('data-theme', settings.theme);
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  // ---------- Прогресс-бар ----------
  var progress = document.createElement('div');
  progress.className = 'progress';
  progress.innerHTML = '<span></span>';
  document.body.insertBefore(progress, document.body.firstChild);
  var bar = progress.querySelector('span');

  function updateProgress() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    bar.style.width = Math.min(100, Math.max(0, pct)) + '%';
  }

  // ---------- Панель инструментов ----------
  var tools = document.createElement('div');
  tools.className = 'rtools';
  tools.setAttribute('role', 'toolbar');
  tools.setAttribute('aria-label', 'Настройки чтения');
  tools.innerHTML =
    '<button type="button" data-act="smaller" title="Уменьшить шрифт">A−</button>' +
    '<button type="button" data-act="bigger" title="Увеличить шрифт">A+</button>' +
    '<button type="button" data-act="theme" title="Сменить тему"></button>' +
    '<button type="button" data-act="width" title="Ширина текста"></button>';
  document.body.appendChild(tools);

  function refreshToolLabels() {
    tools.querySelector('[data-act="theme"]').textContent = THEME_NAMES[settings.theme];
    tools.querySelector('[data-act="width"]').textContent = settings.wide ? '↔ Шире' : '↔ Уже';
  }

  tools.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    if (act === 'bigger') settings.fs = Math.min(28, settings.fs + 1);
    if (act === 'smaller') settings.fs = Math.max(14, settings.fs - 1);
    if (act === 'theme') {
      settings.theme = THEMES[(THEMES.indexOf(settings.theme) + 1) % THEMES.length];
    }
    if (act === 'width') settings.wide = !settings.wide;
    applySettings();
    refreshToolLabels();
  });

  // ---------- Позиция чтения ----------
  var posKey = 'kafkaPos:' + location.pathname.split('/').pop();
  var saveTimer = null;

  function savePosition() {
    try { localStorage.setItem(posKey, String(Math.round(window.scrollY))); } catch (e) {}
  }

  var toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = '<span>Вы остановились на этом месте.</span><button type="button">Продолжить</button>';
  document.body.appendChild(toast);

  function showToast(y) {
    toast.querySelector('button').onclick = function () {
      window.scrollTo({ top: y, behavior: 'smooth' });
      toast.classList.remove('show');
    };
    toast.classList.add('show');
    setTimeout(function () { toast.classList.remove('show'); }, 8000);
  }

  // ---------- Навигация ----------
  var prevLink = document.querySelector('[data-nav="prev"]:not(.disabled)');
  var nextLink = document.querySelector('[data-nav="next"]:not(.disabled)');

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowRight' && nextLink) window.location.href = nextLink.href;
    if (e.key === 'ArrowLeft' && prevLink) window.location.href = prevLink.href;
  });

  // ---------- Оглавление и активная ссылка ----------
  var currentFile = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('a[href]').forEach(function (a) {
    if (a.getAttribute('href') === currentFile) a.classList.add('active');
  });

  // ---------- Время чтения ----------
  var reader = document.querySelector('.reader');
  var rt = document.querySelector('[data-readtime]');
  if (reader && rt) {
    var words = (reader.textContent || '').trim().split(/\s+/).length;
    var mins = Math.max(1, Math.round(words / 200));
    rt.textContent = '≈ ' + mins + ' мин чтения';
  }

  // ---------- Старт ----------
  applySettings();
  refreshToolLabels();

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(function () {
        updateProgress();
        ticking = false;
      });
      ticking = true;
    }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePosition, 300);
  }, { passive: true });

  window.addEventListener('load', function () {
    updateProgress();
    var saved = parseInt(localStorage.getItem(posKey) || '0', 10);
    if (!location.hash && saved > 300) showToast(saved);
  });
  window.addEventListener('beforeunload', savePosition);
  updateProgress();
})();
