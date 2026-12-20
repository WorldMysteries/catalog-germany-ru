// Генератор настоящих статических .html страниц на чистом HTML и ванильном JS в public/
// Плюс общий CSS в public/assets/style.css, ванильный движок в public/assets/app.js
// и тот же самый CSS в src/index.css для главного файла сборки.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PAGES,
  standaloneDocumentHtml,
  chapters
} from "../book-src/template.mjs";
import { personById } from "../book-src/guide.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const assetsDir = path.join(publicDir, "assets");

fs.mkdirSync(assetsDir, { recursive: true });

// 1. Общий CSS книги
const baseCss = fs.readFileSync(path.join(rootDir, "book-src/style.css"), "utf8");
const css = baseCss + "\n.cards li:target { border-color: var(--accent); }\n";
fs.writeFileSync(path.join(assetsDir, "style.css"), css, "utf8");
fs.writeFileSync(path.join(rootDir, "src/index.css"), css, "utf8");

// 2. Чистый ванильный JS для статических страниц (без импортов, экспортов и библиотек)
const runtimeSource = fs.readFileSync(path.join(rootDir, "book-src/runtime.mjs"), "utf8")
  .replace("export function mountBookPage", "function mountBookPage");

const appJs = runtimeSource + `

(function() {
  var body = document.body;
  var pageId = body.getAttribute("data-page-id") || "index";
  var slug = body.getAttribute("data-slug") || "";
  var title = body.getAttribute("data-title") || "";
  mountBookPage({
    pageId: pageId,
    slug: slug,
    title: title,
    spa: false,
    initialHash: location.hash || ""
  });
})();
`;
fs.writeFileSync(path.join(assetsDir, "app.js"), appJs, "utf8");

// 3. Отдельные .html файлы для каждой главы, словаря и страницы о романе
const written = [];
const problems = [];

for (const p of PAGES) {
  if (p.id === "index") continue; // главная оглавления собирается в index.html и рисуется теми же шаблонами
  const html = standaloneDocumentHtml(p.id);
  // Проверяем отсутствие упоминаний технологии в видимой части и метаданных
  const headAndVisible = html
    .replace(/<script>[\s\S]*?<\/script>/g, "")
    .replace(/<link[^>]*>/g, "")
    .replace(/href="assets\/[^"]*"/g, "");
  if (/HTML|JavaScript|React|Vite/i.test(headAndVisible)) {
    problems.push("Technology word found in page " + p.id);
  }
  const outPath = path.join(publicDir, p.file);
  fs.writeFileSync(outPath, html, "utf8");
  written.push(p.file);
}

// Проверка ссылок действующих лиц
for (const c of chapters) {
  for (const id of c.people) {
    if (!personById[id]) problems.push("Missing person id " + id + " in " + c.slug);
  }
}

console.log("Static .html files written to public/: " + written.length);
console.log("Files:", written.join(", "));
console.log("Problems:", problems);
