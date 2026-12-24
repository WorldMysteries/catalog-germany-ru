import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

/* --- build.mjs: относительные ссылки + очистка токенов --- */
let s = readFileSync('tools/build.mjs', 'utf8');
s = s.split('href="${prev.href}"').join('href="../${prev.href}"');
s = s.split('href="${next.href}"').join('href="../${next.href}"');
s = s.split('href="${r.href}"').join('href="../${r.href}"');
s = s.split(".replace(/\\{\\{P\\}\\}/g, '');")
     .join(".replace(/<!--[ ]@(?:title|desc):[\\s\\S]*?-->/g, '')\n      .replace(/\\{\\{P\\}\\}/g, '');");
writeFileSync('tools/build.mjs', s, 'utf8');

/* --- страницы: убираем дублирующий <html> (его даёт шаблон head) --- */
for (const f of readdirSync('pages')) {
  if (!f.endsWith('.html')) continue;
  const p = 'pages/' + f;
  let t = readFileSync(p, 'utf8');
  const before = t;
  t = t.replace(/^<html lang="ru">\n/m, '');
  if (t !== before) writeFileSync(p, t, 'utf8');
  else console.log('нет тега html в', f);
}
console.log('ok');
