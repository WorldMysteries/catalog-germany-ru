/* Применяем настройки чтения до отрисовки страницы, чтобы не было «мигания». */
(function () {
  var d = document.documentElement;
  var s = {};
  try { s = JSON.parse(localStorage.getItem('zaches:settings')) || {}; } catch (e) {}
  var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  d.setAttribute('data-theme', s.theme || (dark ? 'night' : 'paper'));
  d.setAttribute('data-font', s.font || 'literata');
  d.setAttribute('data-size', s.size || '3');
  d.setAttribute('data-leading', s.leading || 'normal');
  d.setAttribute('data-width', s.width || 'normal');
  d.setAttribute('data-align', s.align || 'justify');
  d.classList.add('js');
})();
