// Сборка всех страниц издания.
// Запуск: node scripts/build-pages.mjs
// Главная страница пишется в корень проекта (index.html → dist/index.html),
// остальные — в public/, откуда Vite копирует их в dist без изменений.

import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { page, esc } from "./ui.mjs";
import { articleHtml } from "./article.mjs";
import { episodes, totalMinutes } from "./content/episodes.mjs";
import { site, references } from "./content/site.mjs";
import { homeMain, personazhiMain, hronikaMain } from "./content/pages-front.mjs";
import { slovarMain, aboutMain, istochnikiMain, notFoundMain } from "./content/pages-back.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const PUBLIC = join(ROOT, "public");

function write(path, html) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, html, "utf8");
  return html.length;
}

let pages = 0;
let bytes = 0;

function emit(path, html) {
  bytes += write(path, html);
  pages += 1;
}

/* ---------- Главная ---------- */
emit(
  join(ROOT, "index.html"),
  page({
    slug: "index",
    kind: "home",
    current: "",
    title: `${site.title} — ${site.author} · издание для чтения`,
    description: site.short,
    main: homeMain(),
    totalMinutes,
  })
);

/* ---------- Эпизоды ---------- */
for (const ep of episodes) {
  emit(
    join(PUBLIC, `${ep.slug}.html`),
    page({
      slug: ep.slug,
      kind: "episode",
      current: ep.slug,
      episode: ep,
      title: `${ep.title} — ${site.title} · ${site.author}`,
      description: ep.lede,
      main: articleHtml(ep),
      totalMinutes,
    })
  );
}

/* ---------- Справочник ---------- */
const refPages = [
  {
    slug: "personazhi",
    title: "Герои и места",
    description: "Герои и места «Превращения» Франца Кафки: Грегор, Грета, родители, прокурист, жильцы, подёнщица; квартира и её комнаты.",
    main: personazhiMain(),
  },
  {
    slug: "hronika",
    title: "Хроника действия",
    description: "Хроника действия «Превращения»: двенадцать остановок от первого утра до трамвая за город.",
    main: hronikaMain(),
  },
  {
    slug: "slovar",
    title: "Словарь",
    description: "Словарь «Превращения»: Ungeziefer, Die Verwandlung, прокурист, Der jüngste Tag и другие слова и понятия.",
    main: slovarMain(),
  },
  {
    slug: "o-povesti",
    title: "О повести",
    description: "История создания и публикации «Превращения» Франца Кафки, основные прочтения и устройство этого издания.",
    main: aboutMain(),
  },
  {
    slug: "istochniki",
    title: "Источники и примечания",
    description: "Источники и примечания к изданию «Превращения»: немецкий оригинал, письма Кафки, исследования.",
    main: istochnikiMain(),
  },
];

for (const r of refPages) {
  if (!references.some((x) => x.slug === r.slug)) {
    throw new Error(`Страница «${r.slug}» отсутствует в списке references`);
  }
  emit(
    join(PUBLIC, `${r.slug}.html`),
    page({
      slug: r.slug,
      kind: "reference",
      current: r.slug,
      title: `${r.title} — ${site.title} · ${site.author}`,
      description: r.description,
      main: r.main,
      totalMinutes,
    })
  );
}

/* ---------- 404 ---------- */
emit(
  join(PUBLIC, "404.html"),
  page({
    slug: "404",
    kind: "notfound",
    current: "",
    title: `Страница не найдена — ${site.title} · ${site.author}`,
    description: "Такой страницы в книге нет. Откройте содержание издания «Превращение» Франца Кафки.",
    main: notFoundMain(),
    totalMinutes,
  })
);

/* ---------- Проверка обязательных файлов ---------- */
const required = [
  "public/assets/css/main.css",
  "public/assets/css/fonts.css",
  "public/assets/js/book.js",
  "public/assets/img/cover.jpg",
  "public/assets/img/still-life.jpg",
];
for (const rel of required) {
  if (!existsSync(join(ROOT, rel))) throw new Error(`Не найден обязательный файл: ${rel}`);
}

console.log(
  `Готово: ${pages} страниц, ${(bytes / 1024).toFixed(1)} КБ HTML. ` +
    `Эпизодов: ${episodes.length}, справочных страниц: ${refPages.length}, время чтения: ≈ ${totalMinutes} мин.`
);
console.log(episodes.map((e) => `${e.num}. ${e.slug} — ${e.minutes} мин — ${esc(e.title)}`).join("\n"));
