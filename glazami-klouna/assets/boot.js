// Применяет сохранённый вид до отрисовки страницы, чтобы она не мигала
(function () {
  var R = document.documentElement, KEY = 'clown:view', v = {};
  var SIZES = [16, 17, 18, 19, 20, 22, 24, 27, 30];
  R.classList.add('js');
  try { v = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}

  function apply(view) {
    var dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    R.dataset.theme = view.theme || (dark ? 'night' : 'white');
    ['font', 'lead', 'width', 'align'].forEach(function (k) {
      if (view[k]) R.dataset[k] = view[k]; else delete R.dataset[k];
    });
    if (typeof view.size === 'number' && SIZES[view.size]) {
      R.style.setProperty('--read-size', SIZES[view.size] / 16 + 'rem');
    } else R.style.removeProperty('--read-size');
  }

  apply(v);
  window.VIEW = { value: v, apply: apply, sizes: SIZES, key: KEY };
})();
