import { readFileSync, writeFileSync } from 'node:fs';

/* статический HTML оглавления (работает и без JS, JS потом перерисовывает) */
let b = readFileSync('tools/build.mjs', 'utf8');
const rows = `
/* заранее собранный список для таблицы содержания */
function tocRows() {
  return poems.map((p, i) =>
    '<a class="prow" href="' + p.href + '">' +
    '<span class="n">' + ('0' + (i + 1)).slice(-2) + '</span>' +
    '<span class="t">' + p.ru + '<em>' + p.dePrinted + '</em></span>' +
    '<span class="i">' + escapeHtml(p.incipitRu) + '</span>' +
    '<span class="d">' + p.when + '</span>' +
    '<span class="go">читать →</span></a>').join('\\n');
}
`;
b = b.replace('/* ---------- сборка ---------- */', rows + '\n/* ---------- сборка ---------- */');
b = b.replace("      .replace('<!--@footer-->', footer(depth))",
              "      .replace('<!--@footer-->', footer(depth))\n      .replace('<!--@toc-->', tocRows())");
writeFileSync('tools/build.mjs', b, 'utf8');

let h = readFileSync('pages/inhalt.html', 'utf8');
h = h.replace('<div class="plist" id="toc-list"></div>', '<div class="plist" id="toc-list"><!--@toc--></div>');
writeFileSync('pages/inhalt.html', h, 'utf8');
console.log('toc:', b.includes('function tocRows'), h.includes('<!--@toc-->'));
