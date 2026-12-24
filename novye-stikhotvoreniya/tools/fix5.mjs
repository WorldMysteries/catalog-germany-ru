import { readFileSync, writeFileSync } from 'node:fs';

/* 1. точное совпадение токена в комментарии */
let b = readFileSync('tools/build.mjs', 'utf8');
b = b.split('/<!--[ ]@(?:title|desc):[\\s\\S]*?-->/g').join('/<!--[ ]*@(?:title|desc):[\\s\\S]*?-->/g');

/* 2. кнопки размера шрифта: явный класс */
b = b.split('<button class="btn sm" data-act="-1" aria-label="Мельче">−</button>')
     .join('<button class="btn sm size" data-d="-1" aria-label="Мельче">−</button>');
b = b.split('<button class="btn sm" data-act="1" aria-label="Крупнее">+</button>')
     .join('<button class="btn sm size" data-d="1" aria-label="Крупнее">+</button>');
writeFileSync('tools/build.mjs', b, 'utf8');

/* 3. обработчик размера */
let j = readFileSync('build/site.js', 'utf8');
j = j.split(`var sz = e.target.closest('[data-act="size"]');
    if (sz) { applySize(store.size + parseInt(sz.getAttribute('data-act'), 10)); return; }`)
 .join(`var sz = e.target.closest('.size');
    if (sz) { applySize(store.size + parseInt(sz.getAttribute('data-d'), 10)); return; }`);
writeFileSync('build/site.js', j, 'utf8');

/* 4. цифры титульной страницы — считаем по факту */
const poems = JSON.parse(readFileSync('data/poems.json', 'utf8'));
const lines = poems.reduce((a, p) => a + p.lines, 0);
let h = readFileSync('pages/home.html', 'utf8');
h = h.replace('data-count="587"', 'data-count="' + lines + '"');
h = h.replace('<span>строк подлинника</span>', '<span>строк подлинника</span>');
h = h.replace('<span>стихотворений с Капри</span>', '<span>текстов обоих томов — с Капри</span>');
writeFileSync('pages/home.html', h, 'utf8');

console.log('всего строк подлинника:', lines, '| текстов:', poems.length);
console.log('site.js обработчик:', j.includes(".closest('.size')"));
