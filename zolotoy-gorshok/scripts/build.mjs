/* Генератор статического сайта «Золотой горшок».
   Читает content/ и пишет: index.html (самодостаточный), public/*.html, public/site.css, public/app.js.
   Запуск: node scripts/build.mjs
*/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const write = (p, s) => {
  const full = path.join(root, p);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, s);
};

const data = JSON.parse(read("content/book.json"));
const css = read("content/styles.css");
const core = read("content/reader-core.js");
const bootPage = read("content/boot-page.js");
const bootApp = read("content/boot-app.js");
const pageTpl = read("content/templates/page.html");
const indexTpl = read("content/templates/index.html");

const all = [...data.chapters, ...data.extras];

// Тексты глав и справок
const content = {};
for (const node of all) {
  const dir = data.chapters.includes(node) ? "content/chapters" : "content/pages";
  let html = read(`${dir}/${node.file}`).trim();
  // первый абзац собственно прозы получает буквицу
  html = html.replace(/(<\/aside>\s*)<p>/, "$1<p class=\"lead\">");
  content[node.id] = html;
}

const stripTags = (s) => String(s).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const jsonInline = (obj) =>
  JSON.stringify(obj).replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");

/* ── SVG-орнамент на обложку ───────────────────────────── */
const ornament = `
<svg class="orn" viewBox="0 0 132 104" role="img" aria-label="Золотой горшок с пальмой" width="132" height="104">
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--gold)" stop-opacity=".95"/>
      <stop offset="1" stop-color="var(--gold)" stop-opacity=".45"/>
    </linearGradient>
    <linearGradient id="leaf" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="var(--accent-2)" stop-opacity=".85"/>
      <stop offset="1" stop-color="var(--accent-2)" stop-opacity=".25"/>
    </linearGradient>
  </defs>
  <g fill="none" stroke="url(#gold)" stroke-width="2.1" stroke-linecap="round">
    <path d="M34 62c-3 0-5 2-5 5s2 5 5 5h64c3 0 5-2 5-5s-2-5-5-5z"/>
    <path d="M40 62c0-14 11-22 26-22s26 8 26 22"/>
    <path d="M46 72l4 22c0 3 2 5 5 5h22c3 0 5-2 5-5l4-22"/>
  </g>
  <g stroke="url(#leaf)" fill="none" stroke-width="2.4" stroke-linecap="round">
    <path d="M66 40V10"/>
    <path d="M66 12c-9-6-18-7-25-3 6 5 14 8 25 3"/>
    <path d="M66 12c9-6 18-7 25-3-6 5-14 8-25 3"/>
    <path d="M66 24c-8-5-15-6-21-2 5 4 12 6 21 2"/>
    <path d="M66 24c8-5 15-6 21-2-5 4-12 6-21 2"/>
  </g>
  <g fill="var(--gold)">
    <circle cx="20" cy="18" r="1.9" opacity=".8"/>
    <circle cx="112" cy="12" r="1.5" opacity=".7"/>
    <circle cx="104" cy="34" r="1.2" opacity=".6"/>
    <circle cx="14" cy="42" r="1.2" opacity=".6"/>
  </g>
</svg>`;

/* ── титульная страница ────────────────────────────────── */
function homeHTML() {
  const totalMin = data.chapters.reduce((a, c) => a + (c.minutes || 5), 0);
  const rows = data.chapters
    .map(
      (c, i) => `
    <a class="tocrow" href="${c.file}" data-nav="${c.id}">
      <span class="n">${String(i + 1).padStart(2, "0")}</span>
      <span class="t"><b>${esc(c.kicker)}. ${esc(c.title)}</b><small>${esc(c.summary)}</small></span>
      <span class="m">${c.minutes} мин</span>
    </a>`
    )
    .join("");

  const extras = data.extras
    .map(
      (x) => `
    <a href="${x.file}" data-nav="${x.id}"><b>${esc(x.title)}</b><small>${esc(x.summary)}</small></a>`
    )
    .join("");

  return `
  <div class="cover" id="article">
    ${ornament}
    <p class="author-line">Эрнст Теодор Амадей Гофман · ${data.book.year}</p>
    <h1>Золотой горшок</h1>
    <p class="sub">Сказка из новых времён · двенадцать страж</p>
    <p class="cover-note">${esc(data.book.tagline)}. Подробный пересказ по стражам: все повороты, все лица, все испытания студента Ансельма — и его выбор между стеклянным сосудом и золотисто-зелёным сиянием.</p>
    <div class="tags">
      <span>Дрезден, 1814</span><span>романтизм</span><span>волшебная сказка</span><span>≈ ${totalMin} минут</span>
    </div>
    <a class="start" href="${data.chapters[0].file}" data-nav="${data.chapters[0].id}">Начать чтение →</a>
  </div>

  <div class="readingnow" id="readingnow" hidden></div>

  <section class="page" aria-labelledby="contents-h">
    <h2 id="contents-h" style="margin-top:0">Содержание</h2>
    <hr class="rule" />
    <div class="tocgrid">${rows}
    </div>

    <h2>Справки</h2>
    <hr class="rule" />
    <div class="extras-grid">${extras}
    </div>

    <h2>Как читать</h2>
    <hr class="rule" />
    <ul>
      <li><strong>Оглавление</strong> — кнопка ☰ слева вверху; на широком экране оно всегда на месте.</li>
      <li><strong>Шрифт</strong> — A− и A+ в верхней панели; размер запоминается.</li>
      <li><strong>Три темы</strong> — светлая, сепия, тёмная. Переключатель ☽/☀ или клавиша <kbd>T</kbd>.</li>
      <li><strong>Глава дальше и назад</strong> — клавиши ← и →, либо карточки под текстом.</li>
      <li><strong>Позиция</strong> сохраняется сама: вернувшись на страницу, вы продолжите с того же места.</li>
    </ul>
    <p class="chapter-end" style="margin-top:26px">Пересказ выполнен по оригинальному сюжету 1814 года; проза — собственная. <a href="work.html" data-nav="work">Подробнее о тексте →</a></p>
  </section>`;
}

/* ── отдельные страницы глав и справок ─────────────────── */
const meta = all.map(({ id, file, kicker, title, minutes, summary }) => ({
  id,
  file,
  kicker,
  title,
  minutes,
  summary,
}));

for (const node of all) {
  const isChapter = data.chapters.includes(node);
  const title = isChapter
    ? `${node.kicker}. ${node.title} — «Золотой горшок»`
    : `${node.title} — «Золотой горшок»`;
  const desc = `${node.summary} Э. Т. А. Гофман, «Золотой горшок», подробный пересказ по стражам.`;
  const cfg = { book: data.book, chapters: data.chapters, extras: data.extras, current: node.id };
  const html = pageTpl
    .replace("__TITLE__", esc(title))
    .replace("__DESC__", esc(desc))
    .replace("__FILE__", node.file)
    .replace("__DATA__", jsonInline(cfg))
    .replace("__CONTENT__", content[node.id]);
  write(`public/${node.file}`, html);
}

write("public/site.css", css);
write("public/app.js", `${core}\n\n${bootPage}`);

/* ── index.html: всё внутри, работает даже как один файл ── */
const fullData = {
  book: data.book,
  chapters: data.chapters.map((c) => ({ ...c, html: content[c.id] })),
  extras: data.extras.map((x) => ({ ...x, html: content[x.id] })),
};

const index = indexTpl
  .replace("__CSS__", () => css)
  .replace("__HOME__", () => homeHTML())
  .replace("__DATA__", () => jsonInline(fullData))
  .replace("__CORE__", () => core)
  .replace("__APP__", () => bootApp);

write("index.html", index);

/* копия титульной страницы рядом с главами — на случай, если сайт раздаётся из public/ */
console.log(
  `Готово: index.html + ${all.length} страниц (${data.chapters.length} страж, ${data.extras.length} справки), site.css, app.js`
);
