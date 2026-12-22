// Главная страница: живой стол и запасной путь.
//
// Обычно каждая ссылка ведёт на соседний файл. Но если обложку сохранили или открыли отдельно,
// без остальных файлов, ссылки вели бы в пустоту. Поэтому тексты страниц при сборке вшиваются
// и сюда; пока соседние файлы на месте, эта копия не используется.
import { cover } from './oblozhka.js';
import '../public/assets/app.js';
import { table } from './bilyard.js';

const files = import.meta.glob('../public/*.html', { query: '?raw', import: 'default', eager: true });
const book = Object.fromEntries(Object.entries(files).map(([path, html]) => [path.split('/').pop(), html]));
const HOME = 'index.html';

let stop = null;
function play() {
  const canvas = document.querySelector('.cover canvas');
  if (canvas) stop = table(canvas, document.querySelector('#udar'));
}
play();

// Есть ли рядом остальные файлы? Проверяем маленькой картинкой: это работает и на сайте, и с диска.
let alone = null;
const probe = new Promise(done => {
  const img = new Image();
  img.onload = () => done(false);
  img.onerror = () => done(true);
  img.src = 'assets/shary.svg';
  setTimeout(() => done(true), 5000);
}).then(v => (alone = v));

function show(name, hash, push = true) {
  let next = cover;
  if (name !== HOME) {
    const doc = new DOMParser().parseFromString(book[name], 'text/html');
    next = { html: doc.body.innerHTML, data: { ...doc.body.dataset }, title: doc.title };
  }
  stop?.(); stop = null;
  document.querySelector('dialog[open]')?.close();
  Object.keys(document.body.dataset).forEach(k => delete document.body.dataset[k]);
  Object.assign(document.body.dataset, next.data);
  document.body.innerHTML = next.html;
  document.title = next.title;
  if (push) {
    try { history.pushState({ name, hash }, '', '#/' + name.replace('.html', '') + (hash ? '/' + hash : '')); } catch { /* адрес не меняется, страница всё равно открыта */ }
  }
  scrollTo({ top: 0, behavior: 'instant' });
  if (hash) document.getElementById(hash)?.scrollIntoView();
  window.Kniga.mount();
  if (name === HOME) play();
}

document.addEventListener('click', async e => {
  const a = e.target.closest?.('a[href]');
  if (!a || alone === false || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const [name, hash] = a.getAttribute('href').split('#');
  if (!name) { // ссылка внутри страницы
    const to = document.getElementById(hash);
    if (alone && to) { e.preventDefault(); to.scrollIntoView(); }
    return;
  }
  if (name !== HOME && !(name in book)) return;
  e.preventDefault();
  if (await probe) show(name, hash); else location.href = a.href;
});

addEventListener('popstate', e => { if (alone) show(e.state?.name || HOME, e.state?.hash, false); });

probe.then(yes => {
  if (!yes) return;
  const [, slug, hash] = location.hash.match(/^#\/([\w-]+)(?:\/([\w-]+))?$/) || [];
  const asked = slug ? slug + '.html' : location.pathname.split('/').pop();
  if (asked in book) show(asked, hash || (slug ? '' : location.hash.slice(1)), false);
});
