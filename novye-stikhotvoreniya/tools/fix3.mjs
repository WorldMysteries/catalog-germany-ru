import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('pages/poetik.html', 'utf8');
const pairs = [
  ['».Torс', '». Торс'],
  ['<b>Кесура после «lautlos auf».**', '<b>Цезура после «lautlos auf» — пауза,'],
  ['data-part="терцет I · e"', 'data-part="катрен III · e"'],
  ['переведённое', 'переложенное'],
  ['во времени́е', 'во времени'],
  ['которое нас разворачивает', 'которое нас разворачивает'],
];
for (const [a, b] of pairs) {
  if (!s.includes(a)) { console.log('skip:', a); continue; }
  s = s.split(a).join(b);
}
writeFileSync('pages/poetik.html', s, 'utf8');
console.log('poetik ok');
