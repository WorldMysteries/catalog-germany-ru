export const paths = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4V4Z"/>',
  book: '<path d="M12 6C9.5 4.5 6.5 4.2 3 5v14c3.5-.8 6.5-.5 9 1 2.5-1.5 5.5-1.8 9-1V5c-3.5-.8-6.5-.5-9 1Zm0 0v14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20.5 13a8.5 8.5 0 0 1-9.5-9.5A8.5 8.5 0 1 0 20.5 13Z"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  settings: '<path d="M4 19 10 5l6 14M6.5 13h7M17 10h5m-2.5-3v10"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  leaf: '<path d="M19 4c0 9-3 15-9 15-3 0-5-2-5-5C5 8 10 5 19 4Z"/><path d="M4 21c2-5 5-8 10-11"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  wave: '<path d="M3 8c3-4 6 4 9 0s6 4 9 0M3 13c3-4 6 4 9 0s6 4 9 0M3 18c3-4 6 4 9 0s6 4 9 0"/>',
  building: '<path d="M5 21V7l7-4 7 4v14M2 21h20M9 8v2m6-2v2M9 13v2m6-2v2M10 21v-3h4v3"/>',
  church: '<path d="M12 2v5M9 4h6M4 21V12l8-5 8 5v9M2 21h20M9 21v-5a3 3 0 0 1 6 0v5"/>',
  shield: '<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>'
};
export function icon(name, extra = '') { return `<svg ${extra ? `class="${extra}"` : ''} viewBox="0 0 24 24" fill="none" aria-hidden="true">${paths[name] || paths.book}</svg>`; }
export function escapeHTML(text) { return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
export function brand() { return `<a class="brand" href="index.html" aria-label="Между строк — главная"><svg class="brand-icon" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 8.5C12.6 5.7 7.8 5 3 6.5v19c4.8-1.5 9.6-.8 13 2 3.4-2.8 8.2-3.5 13-2v-19c-4.8-1.5-9.6-.8-13 2Z"/><path d="M16 8.5v19M7 10.5c2.1-.3 4 .1 5.5 1M7 14.5c2.1-.3 4 .1 5.5 1M25 10.5c-2.1-.3-4 .1-5.5 1M25 14.5c-2.1-.3-4 .1-5.5 1"/></svg><span>между строк</span></a>`; }
export function header(active = '') {
  return `<a class="skip-link" href="#main">Перейти к содержимому</a><header class="site-header"><div class="container header-inner">${brand()}<nav class="header-nav" aria-label="Основная навигация"><a ${active === 'about' ? 'class="active" aria-current="page"' : ''} href="index.html#about">О произведении</a><a ${active === 'contents' ? 'class="active" aria-current="page"' : ''} href="contents.html">Оглавление</a><a ${active === 'author' ? 'class="active" aria-current="page"' : ''} href="author.html">Об авторе</a></nav><div class="header-actions"><a class="shelf-link" href="library.html">${icon('bookmark')}<span>Моя полка</span><span class="shelf-count" data-shelf-count hidden>1</span></a><span class="header-divider"></span><button class="icon-button font-settings-button" data-action="settings" aria-label="Настроить чтение" title="Настроить чтение">Aa</button><button class="icon-button theme-button" data-action="theme" aria-label="Сменить тему" title="Сменить тему">${icon('sun')}</button><button class="icon-button mobile-menu-button" data-action="menu" aria-label="Открыть меню"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div></div></header>`;
}
export function footer() { return `<footer class="site-footer"><div class="container footer-inner"><div class="footer-brand"><a href="index.html">между строк</a><span>Литература для неспешного чтения.</span></div><div class="footer-links"><a href="edition.html">Об издании</a><a href="characters.html">Герои и места</a><a href="help.html">Как читать</a></div></div></footer>`; }
export function breadcrumb(current, parent = '') { return `<div class="breadcrumb" aria-label="Путь к странице"><a href="library.html">Библиотека</a><span class="breadcrumb-separator">/</span><a href="${parent === 'author' ? 'index.html' : 'index.html'}">${parent === 'author' ? 'Двадцать четыре часа из жизни женщины' : 'Стефан Цвейг'}</a><span class="breadcrumb-separator">/</span><span class="breadcrumb-current">${escapeHTML(current)}</span></div>`; }
export function cover(alt = 'Обложка новеллы «Двадцать четыре часа из жизни женщины»') { return `<div class="book-cover"><div class="cover-art"><img src="images/riviera.jpg" alt="${escapeHTML(alt)}" width="768" height="1024"><div class="cover-author">Стефан Цвейг</div></div><div class="cover-bottom"><div class="cover-title">Двадцать четыре часа<br>из жизни женщины</div><span>Психологическая новелла</span></div></div>`; }
export function facts() { return `<aside class="fact-card"><div class="fact-cover"><img src="images/riviera.jpg" alt="Иллюстрация к новелле" width="115" height="143"></div><h2>Коротко о книге</h2><dl><div><dt>Автор</dt><dd><a href="author.html">Стефан Цвейг</a></dd></div><div><dt>Год первой публикации</dt><dd>1927</dd></div><div><dt>Жанр</dt><dd>Психологическая новелла</dd></div><div><dt>Язык оригинала</dt><dd>Немецкий</dd></div><div><dt>Русский перевод</dt><dd>Л. И. Вольфсон, 1927</dd></div><div><dt>Объём издания</dt><dd>Полный текст · 10 частей</dd></div></dl><a class="button button-primary" href="chapter-1.html" data-continue-reading><span data-continue-label>Начать чтение</span>${icon('arrow')}</a></aside>`; }
export function page(title, content, options = {}) {
  const description = options.description || 'Полный текст новеллы Стефана Цвейга «Двадцать четыре часа из жизни женщины». Удобное чтение, оглавление, закладки и настройки страницы.';
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#f7f5ef">
  <meta name="description" content="${escapeHTML(description)}">
  <title>${escapeHTML(title)} · Между строк</title>
  <link rel="icon" type="image/svg+xml" href="favicon.svg">
  <link rel="stylesheet" href="fonts.css">
  <link rel="stylesheet" href="styles.css">
  <script>try{var s=JSON.parse(localStorage.getItem('ms-settings')||'{}'),r=document.documentElement;r.dataset.theme=s.theme||'light';r.dataset.font=s.font||'classic';r.dataset.width=s.width||'comfortable';r.dataset.spacing=s.spacing||'normal';r.style.setProperty('--reading-size',(s.size||20)+'px');}catch(e){}</script>
</head>
<body${options.reader ? ' class="reader-page"' : ''}>
${content}
<script src="edition-data.js" defer></script>
<script src="app.js" defer></script>
</body>
</html>`;
}
export function readerHeader() {
  return `<a class="skip-link" href="#chapter-text">Перейти к тексту</a><header class="site-header reader-header"><div class="container header-inner"><div class="reader-brand-group">${brand()}<a class="reader-back" href="index.html">${icon('back')}<span>К книге</span></a></div><div class="reader-book-label"><small>Стефан Цвейг</small>Двадцать четыре часа из жизни женщины</div><div class="reader-actions"><button class="icon-button toc-toggle" data-action="toc" aria-label="Открыть оглавление" title="Оглавление">${icon('list')}<span>Оглавление</span></button><span class="reader-divider"></span><button class="icon-button" data-action="search" aria-label="Поиск в книге" title="Поиск в книге ( / )">${icon('search')}</button><button class="icon-button" data-action="settings" aria-label="Настроить чтение" title="Настроить чтение">Aa</button><button class="icon-button" data-action="save-place" aria-label="Сохранить это место" title="Сохранить это место">${icon('bookmark')}</button><button class="icon-button" data-action="theme" aria-label="Сменить тему" title="Сменить тему">${icon('sun')}</button><button class="icon-button" data-action="focus" aria-label="Режим без отвлечений" aria-pressed="false" title="Режим без отвлечений">${icon('expand')}</button></div></div></header><div class="reading-progress-track" aria-hidden="true"><span data-progress-fill></span></div>`;
}
export function readerFooter() { return `<footer class="reader-footer"><div class="container"><span><a href="edition.html">Перевод Л. И. Вольфсона, 1927</a> · <a href="edition.html#division">О делении на части</a></span><div class="footer-links"><a href="characters.html">Герои и места</a><a href="help.html">Как читать</a><button class="icon-button" data-action="print" aria-label="Распечатать часть" title="Распечатать">${icon('settings')}</button><button class="icon-button" data-action="scroll-top" aria-label="Наверх" title="Наверх"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20V4m-6 6 6-6 6 6"/></svg></button></div></div></footer>`; }
export function editionNote() { return `<p class="edition-note">${icon('info')}В оригинале новелла не разделена на главы. Деление на части добавлено для удобства чтения.</p>`; }
