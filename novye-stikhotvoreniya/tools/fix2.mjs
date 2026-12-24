import { readFileSync, writeFileSync } from 'node:fs';

const edit = (file, pairs) => {
  let s = readFileSync(file, 'utf8');
  for (const { a, b, re } of pairs) {
    if (re) {
      const before = s;
      s = s.replace(re(a), b);
      if (s === before) console.log('НЕ НАЙДЕНО (regex):', file, String(a).slice(0, 40));
    } else if (s.includes(a)) {
      s = s.split(a).join(b);
    } else {
      console.log('НЕ НАЙДЕНО:', file, JSON.stringify(a).slice(0, 70));
    }
  }
  writeFileSync(file, s, 'utf8');
};

/* ---------- генератор: две независимые колонки, порядок, дата ---------- */
edit('tools/build.mjs', [
  { a: /    dedication: [^\n]*\n/, b: "    dedication: '',", re: (a) => a },
  { a: '<button class="btn sm" data-act="size-1" onclick="">−</button>', b: '<button class="btn sm" data-act="-1" aria-label="Мельче">−</button>' },
  { a: '<button class="btn sm" data-act="size1">+</button>', b: '<button class="btn sm" data-act="1" aria-label="Крупнее">+</button>' },
  { a: /\$\{yearBars\}\n/, b: '', re: (a) => a },
  { a: /  const yearBars = '';\n/, b: '', re: (a) => a },
  {
    a: 'when: p.when, year: p.year, place: p.place,',
    b: 'when: p.when, year: p.year, place: p.place, dateISO: p.dateISO, order: i,',
  },
  { a: 'const slim = poems.map((p) => ({', b: 'const slim = poems.map((p, i) => ({' },
]);

/* замена блока генерации строф (делается отдельно — многострочная) */
{
  let s = readFileSync('tools/build.mjs', 'utf8');
  s = s.replace(
    /  const stanzasHtml = [\s\S]*?\n    : '';\n/,
    `  const stanzasHtml = '<div class="bi">' +
    '<div class="de-col">' + p.deStanzas.map((s2) => '<p>' + s2.map(lineSpan).join('<br>') + '</p>').join('') + '</div>' +
    '<div class="ru-col">' + p.ruStanzas.map((s2) => '<p>' + s2.map(lineSpan).join('<br>') + '</p>').join('') + '</div>' +
  '</div>';
`
  );
  s = s.replace(/<div class="poem-layout numbers">/, '<div class="poem-layout">');
  writeFileSync('tools/build.mjs', s, 'utf8');
}

/* ---------- логика: порядок «как в книге» ---------- */
edit('build/site.js', [
  { a: "return (a.volume - b.volume) || (a.pos - b.pos);", b: "return (a.volume - b.volume) || (a.order - b.order);" },
]);

/* ---------- отступы между строфами в колонках ---------- */
edit('build/site.css', [
  { a: '.de-col p, .ru-col p { margin: 0 }', b: '.de-col p, .ru-col p { margin: 0 0 1.4em }\n.de-col p:last-child, .ru-col p:last-child { margin-bottom: 0 }' },
]);

/* ---------- данные: форма «Пантеры» ---------- */
edit('data/edition-a.js', [
  { a: "form: 'сонет; парная рифма, два терцета',", b: "form: 'три четверостишия (12 строк); перекрёстная рифма a-b-a-b / c-d-c-d / e-f-e-f', " },
]);

/* ---------- страницы ---------- */
edit('pages/home.html', [
  { a: 'про то, что看ит в ответ', b: 'про то, что видит в ответ' },
  { a: 'границy зрения', b: 'границу зрения' },
  { a: 'Вorpsecide', b: 'Ворпсведе' },
]);

edit('pages/chronik.html', [
  { a: 'Вorpsecide', b: 'Ворпсведе' },
  { a: 'Париж · ВальMOND-Сальт', b: 'Париж · Вёзнэ-су-Луни' },
  { a: 'открой тему всего тома', b: 'откроет тему всего тома' },
  { a: 'разговоры о «viewing»', b: 'разговоры о том, как смотреть' },
  { a: 'но «средний том» уже собран', b: 'но первый том уже собран' },
  { a: 'соборы, portail, витражи', b: 'соборы, порталы, витражи' },
  { a: 'оффицина', b: 'типография' },
]);

edit('pages/poetik.html', [
  { a: 'Вorpsecide', b: 'Ворпсведе' },
  { a: 'сколько в веще́мместа остаётся', b: 'сколько в вещи остаётся места' },
  { a: 'время́е', b: 'во времени' },
  { a: 'Сонет обычноreserve развязку для последней строки.', b: 'Сонет обычно держит развязку для последней строки.' },
  { a: 'Четырнадцать строк, которые держатся', b: 'Двенадцать строк, которые держатся' },
  { a: 'единственный theater, который здесь остаётся', b: 'единственный театр, который здесь остаётся' },
  { a: '<b>Кесура после «lautlos auf»**', b: '<b>Цезура после «lautlos auf»' },
  { a: 'data-part="терцет I · e-f-e"', b: 'data-part="катрен III · e-f-e-f"' },
  { a: 'data-part="терцет I · f"', b: 'data-part="катрен III · продолжение"' },
  { a: 'data-part="терцет II · f"', b: 'data-part="катрен III · заключение"' },
  { a: '<span>Схема:</span><b>a b a b</b><b>c d c d</b><b>e f e</b><b>f</b>', b: '<span>Схема:</span><b>a b a b</b><b>c d c d</b><b>e f e f</b>' },
  { a: '<b>Отрицание бытия.</b> Сонет кончается тем, что образ перестает быть', b: '<b>Отрицание бытия.</b> Двенадцатистрочие кончается тем, что образ перестаёт быть' },
  { a: 'смерти: «Du mußt dein Leben ändern».Torс', b: 'смерти: «Du mußt dein Leben ändern». Торс' },
]);

edit('pages/suche.html', [
  { a: '1084 строки · два языка', b: 'Два языка · тридцать три текста' },
  { a: '«Kandелябр»', b: '«канделябр»' },
]);

edit('pages/quellen.html', [
  { a: 'Colophon ·-editorial notes', b: 'Colophon · Editorische Notiz' },
  { a: 'печатались вOffizine W. Drugulin', b: 'печатались в типографии В. Другулина (Offizin W. Drugulin)' },
  { a: '«Vier Gedichte aus Wozneek» и «Die Sonette an Orpheus» (1923)', b: '«Duineser Elegien» и «Die Sonette an Orpheus» (1923)' },
]);

console.log('правки внесены');
