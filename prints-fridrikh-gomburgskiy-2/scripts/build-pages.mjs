import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import '../src/texts.js';
import { renderShell } from '../src/archive.js';

const publicDir = path.resolve('public');
await mkdir(path.join(publicDir, 'read'), { recursive: true });
await mkdir(path.join(publicDir, 'assets'), { recursive: true });

const pages = [
  { file: 'home.html', page: 'home', base: './', title: 'Принц Фридрих Гомбургский' },
  { file: 'preface.html', page: 'preface', base: './', title: 'Перед первым действием' },
  { file: 'about.html', page: 'about', base: './', title: 'Автор и пьеса — Генрих фон Клейст' },
  { file: 'characters.html', page: 'characters', base: './', title: 'Действующие лица пьесы' },
  { file: 'bookmarks.html', page: 'bookmarks', base: './', title: 'Мои закладки' },
  { file: 'read/action-1.html', page: 'act1', base: '../', title: 'Действие первое' },
  { file: 'read/action-2.html', page: 'act2', base: '../', title: 'Действие второе' },
  { file: 'read/action-3.html', page: 'act3', base: '../', title: 'Действие третье' },
  { file: 'read/action-4.html', page: 'act4', base: '../', title: 'Действие четвёртое' },
  { file: 'read/action-5.html', page: 'act5', base: '../', title: 'Действие пятое' }
];

const actionTitles = ['Действие первое', 'Действие второе', 'Действие третье', 'Действие четвёртое', 'Действие пятое'];
const sceneCounts = [6, 10, 5, 4, 11];
for (let act = 1; act <= 5; act++) {
  for (let scene = 1; scene <= sceneCounts[act - 1]; scene++) {
    pages.push({ file: `read/action-${act}-scene-${scene}.html`, page: `scene${act}-${scene}`, base: '../', title: `${actionTitles[act - 1]} · явление ${scene}` });
  }
}

const preferencesScript = `<script>try{var s=JSON.parse(localStorage.getItem('quiet-archive-homburg-v1')||'{}').settings||{};var c=document.documentElement.classList;if(s.theme==='dark')c.add('theme-dark');else if(s.theme==='paper')c.add('theme-paper');if(s.font==='sans')c.add('sans-reading');if(s.lines==='prose')c.add('prose-mode');if(s.spacing==='relaxed')c.add('relaxed-reading');if(s.width==='wide')c.add('wide-reading');if(s.width==='narrow')c.add('narrow-reading');document.documentElement.style.setProperty('--reader-size',Math.max(16,Math.min(26,Number(s.fontSize)||19))+'px')}catch(e){}</script>`;

for (const page of pages) {
  const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#f8f7f2">
  <meta name="description" content="${page.title}. Принц Фридрих Гомбургский — пьеса Генриха фон Клейста. Полный текст и удобное чтение в «Тихом архиве».">
  <title>${page.title} · Принц Фридрих Гомбургский · Тихий архив</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23344f3e'/%3E%3Cpath d='M20 12c-4-3-9-3-12-2v19c4-1 8 0 12 3 4-3 8-4 12-3V10c-3-1-8-1-12 2zm0 0v20' fill='none' stroke='%23f8f7f2' stroke-width='1.8'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="${page.base}assets/styles.css">
  <link rel="preload" href="${page.base}fonts/lora-regular.ttf" as="font" type="font/ttf" crossorigin>
  <link rel="preload" href="${page.base}fonts/golos-regular.ttf" as="font" type="font/ttf" crossorigin>
  ${preferencesScript}
  <script src="${page.base}assets/texts.js" defer></script>
  <script src="${page.base}assets/archive.js" defer></script>
</head>
<body class="${page.page.startsWith('act') || page.page.startsWith('scene') ? 'reader-page' : ''}">
  <div id="archive" data-page="${page.page}" data-base="${page.base}">
    <a href="#main-content" class="skip-link" style="position:absolute;left:-9999px">Перейти к содержанию</a>
    ${renderShell(page.page, page.base)}
  </div>
</body>
</html>
`;
  await writeFile(path.join(publicDir, page.file), html, 'utf8');
}

const preface = (await readFile('src/preface.js', 'utf8')).replace(/^export /gm, '');
const readerPage = (await readFile('src/reader-page.js', 'utf8')).replace(/^export /gm, '');
const markup = (await readFile('src/markup.js', 'utf8')).replace(/^import[^\n]*\n/gm, '').replace(/^export /gm, '');
const runtime = (await readFile('src/archive.js', 'utf8'))
  .replace(/^import[^\n]*\n/gm, '')
  .replace(/^export \{[^}]*\} from[^\n]*\n?/gm, '')
  .replace(/^export /gm, '');
await writeFile(path.join(publicDir, 'assets/archive.js'), `/* Тихий архив — приложение для чтения, без внешних зависимостей. */\n(() => {\n${preface}\n${readerPage}\n${markup}\n${runtime}\n})();\n`, 'utf8');
const actionFiles = (await readdir('src/text')).filter(name => /^action-\d\.js$/.test(name)).sort();
const textSource = (await readFile('src/texts.js', 'utf8')).replace(/^import[^\n]*\n/gm, '');
const actionSources = await Promise.all(actionFiles.map(name => readFile(path.join('src/text', name), 'utf8')));
await writeFile(path.join(publicDir, 'assets/texts.js'), [textSource, ...actionSources].join('\n'), 'utf8');
console.log(`Created ${pages.length} standalone pages and the shared plain-JavaScript reader.`);
