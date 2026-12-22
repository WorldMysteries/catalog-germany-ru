// Запасной режим для хостингов и предпросмотров, которые отдают один только index.html.
// При сборке сюда вшивается копия всех страниц и картинок. Если соседние файлы на месте,
// этот код ничего не делает и ссылки работают как обычно.
const raw = import.meta.glob('../public/*.html', { query: '?raw', import: 'default', eager: true });
const img = import.meta.glob('../public/images/*.webp', { query: '?inline', import: 'default', eager: true });

const name = (path) => path.split('/').pop();
const pages = new Map(Object.entries(raw).map(([path, html]) => [name(path), html]));
const images = new Map(Object.entries(img).map(([path, url]) => ['images/' + name(path), url]));
const home = { title: document.title, html: document.body.innerHTML, attrs: [['data-page', 'index']] };

let alone = null; // null: ещё проверяем, true: рядом нет других файлов
let current = 'index.html';
let clicked = false;
const scrolls = new Map();

const probe = new Promise((done) => {
  const i = new Image();
  i.onload = () => done(false);
  i.onerror = () => done(true);
  i.src = 'favicon.svg';
}).then((v) => (alone = v));

const parse = (html) => new DOMParser().parseFromString(html, 'text/html');

window.BOOK_COPY_TEXT = () => [...pages].map(([f, html]) => {
  const doc = parse(html);
  const h1 = doc.querySelector('h1').textContent;
  const n = doc.body.dataset.n;
  return {
    f,
    t: n ? `${n}. ${h1}` : h1,
    p: [...doc.querySelectorAll('[data-s]')].map((el) => [el.id, (el.tagName === 'P' ? [el] : [...el.children]).map((x) => x.textContent).join('. ').replace(/\s+/g, ' ')]),
  };
});

function show(file, anchor, y = 0) {
  let view = home;
  if (pages.has(file)) {
    const doc = parse(pages.get(file));
    doc.querySelectorAll('img').forEach((el) => {
      const url = images.get(el.getAttribute('src'));
      if (url) el.src = url;
    });
    view = { title: doc.title, html: doc.body.innerHTML, attrs: [...doc.body.attributes].map((a) => [a.name, a.value]) };
  }
  current = pages.has(file) ? file : 'index.html';
  document.title = view.title;
  [...document.body.attributes].forEach((a) => document.body.removeAttribute(a.name));
  view.attrs.forEach(([k, v]) => document.body.setAttribute(k, v));
  document.body.innerHTML = view.html;
  window.Book.mount();
  if (anchor) window.Book.focusOn(anchor);
  else window.scrollTo(0, y);
}

const read = () => {
  const m = location.hash.match(/^#\/([^:]*)(?::(.+))?$/);
  return m ? [m[1] || 'index.html', m[2] && decodeURIComponent(m[2])] : ['index.html', ''];
};

function go(file, anchor) {
  const hash = '#/' + file + (anchor ? ':' + anchor : '');
  scrolls.set(location.hash, window.scrollY);
  clicked = true;
  if (location.hash === hash) { clicked = false; show(file, anchor); return; }
  const before = location.hash;
  try { location.hash = hash; } catch (e) { /* песочница не даёт менять адрес */ }
  if (location.hash === before) { clicked = false; show(file, anchor); }
}

window.addEventListener('hashchange', () => {
  if (!alone) return;
  const [file, anchor] = read();
  const y = clicked ? 0 : scrolls.get(location.hash) || 0;
  if (file === current && anchor && clicked) window.Book.focusOn(anchor);
  else show(file, clicked ? anchor : y ? '' : anchor, y);
  clicked = false;
});

document.addEventListener('click', (e) => {
  if (alone === false || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('data-js')) return;
  const [file, anchor] = a.getAttribute('href').split('#');
  if (file && file !== 'index.html' && !pages.has(file)) return;
  e.preventDefault();
  probe.then(() => (alone ? go(file || current, anchor || '') : (location.href = a.href)));
});

probe.then(() => {
  if (!alone) return;
  const here = location.pathname.split('/').pop();
  if (location.hash.startsWith('#/')) show(...read());
  else if (pages.has(here)) show(here, location.hash.slice(1));
});
