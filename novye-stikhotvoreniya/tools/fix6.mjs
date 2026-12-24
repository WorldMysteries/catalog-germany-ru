import { readFileSync, writeFileSync } from 'node:fs';

/* --- генератор: разметка языка + классы для плавного появления --- */
let b = readFileSync('tools/build.mjs', 'utf8');
b = b.split(`'<div class="de-col">'`).join(`'<div class="de-col" lang="de">`);
b = b.split(`'<div class="ru-col">'`).join(`'<div class="ru-col" lang="ru">`);
b = b.split(`.map((s2) => '<p>' + s2.map(lineSpan).join('<br>') + '</p>')`)
     .join(`.map((s2, si) => '<p class="vs" style="transition-delay:' + Math.min(si, 6) * 70 + 'ms">' + s2.map(lineSpan).join('<br>') + '</p>')`);
b = b.split('<div class="de">${p.dePrinted}</div>').join('<div class="de" lang="de">${p.dePrinted}</div>');
b = b.split('<dd class="note" style="font-family:var(--display);font-style:italic;font-size:19px;color:var(--ink);border:0;padding:0">«${escapeHtml(p.incipit)}»</dd>')
     .join('<dd class="note" lang="de" style="font-family:var(--display);font-style:italic;font-size:19px;color:var(--ink);border:0;padding:0">«${escapeHtml(p.incipit)}»</dd>');
writeFileSync('tools/build.mjs', b, 'utf8');

/* --- стили: появление строф только при включённом JS --- */
let c = readFileSync('build/site.css', 'utf8');
c += `
/* плавное появление строф при прокрутке (только если работает JS) */
.js-anim .reading .vs { opacity: 0; transform: translateY(14px); transition: opacity .75s cubic-bezier(.2,.7,.2,1), transform .75s cubic-bezier(.2,.7,.2,1) }
.js-anim .reading .vs.in { opacity: 1; transform: none }
@media (prefers-reduced-motion: reduce) { .js-anim .reading .vs { opacity: 1; transform: none } }
`;
writeFileSync('build/site.css', c, 'utf8');

/* --- логика: наблюдатель за строфами + флаг js-anim --- */
let j = readFileSync('build/site.js', 'utf8');
j = j.replace("  var root = document.documentElement;", "  var root = document.documentElement;\n  root.classList.add('js-anim');");
j = j.replace("  /* ---------- страница стихотворения ---------- */", `  /* ---------- появление строф ---------- */
  var verses = document.querySelectorAll('.reading .vs');
  if (verses.length && 'IntersectionObserver' in window) {
    var vo = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); vo.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.12 });
    verses.forEach(function (v) { vo.observe(v); });
  } else {
    verses.forEach(function (v) { v.classList.add('in'); });
  }

  /* ---------- страница стихотворения ---------- */`);
writeFileSync('build/site.js', j, 'utf8');

/* --- мелочь на странице поиска --- */
let s = readFileSync('pages/suche.html', 'utf8');
s = s.split('data-quick=" Blick"').join('data-quick="Blick"');
writeFileSync('pages/suche.html', s, 'utf8');

console.log('штрихи:', b.includes('class="vs"'), j.includes("js-anim"), c.includes('.js-anim .reading .vs'));
