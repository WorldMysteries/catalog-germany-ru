// Рисунки: улица из девяти домов, один дом для конца главы, две схемы города.

const WW = 30, WH = 40, GX = 18, GY = 22;
const HOUSES = [
  { cols: 3, rows: [2, 3], roof: 'prison', sign: 'TEGEL', tone: 'h-brick', dx: 20, dy: 5, r: 6 },
  { cols: 3, rows: [3, 3], roof: 'mansard', tone: 'h1', dx: -22, dy: 4, r: -7 },
  { cols: 1, rows: [1, 1, 1], roof: 'gable', tone: 'h2', dx: 16, dy: 8, r: 11 },
  { cols: 3, rows: [3, 3], roof: 'saw', sign: 'SCHLACHTHOF', tone: 'h3', dx: 24, dy: 2, r: 5 },
  { cols: 3, rows: [2, 3], roof: 'flat', roofSign: 'ASCHINGER', tone: 'h1', dx: -18, dy: 3, r: -5 },
  { cols: 3, rows: [3, 3, 3], roof: 'mansard', sign: 'TANZ', tone: 'h2', dx: 24, dy: 5, r: 7 },
  { cols: 2, rows: [2, 2, 2], roof: 'gable', tone: 'h3', trees: true, dx: -17, dy: 7, r: -9 },
  { cols: 3, rows: [2, 3], roof: 'dome', sign: 'POLIZEI', tone: 'h-brick', dx: 20, dy: 4, r: 6 },
  { cols: 3, rows: [3, 3], roof: 'hip', sign: 'BUCH', tone: 'h1', dx: -22, dy: 5, r: -6 },
];

const pts = a => a.map(p => p.join(',')).join(' ');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function roofShape(kind, w, roofSign) {
  const chim = (x, h, t = 12) => `<rect x="${x}" y="${-h}" width="${t}" height="26"/>`;
  switch (kind) {
    case 'mansard':
      return `${chim(w * 0.2, 66)}${chim(w * 0.7, 62, 10)}<polygon points="${pts([[-9, 0], [15, -46], [w - 15, -46], [w + 9, 0]])}"/>`;
    case 'gable':
      return `${chim(w * 0.68, 50, 10)}<polygon points="${pts([[-9, 0], [w / 2, -60], [w + 9, 0]])}"/>`;
    case 'prison':
      return `<rect x="${w / 2 - 11}" y="-54" width="22" height="30"/><polygon points="${pts([[w / 2 - 16, -54], [w / 2, -76], [w / 2 + 16, -54]])}"/><polygon points="${pts([[-9, 0], [12, -28], [w - 12, -28], [w + 9, 0]])}"/>`;
    case 'saw': {
      let s = `<rect x="${w - 34}" y="-104" width="18" height="104"/>`;
      for (let i = 0; i < 3; i++) s += `<polygon points="${pts([[(i * w) / 3 - (i ? 0 : 7), 0], [(i * w) / 3 + 2, -32], [((i + 1) * w) / 3 + (i === 2 ? 7 : 0), 0]])}"/>`;
      return s;
    }
    case 'flat':
      return `<rect x="-9" y="-13" width="${w + 18}" height="13"/><path class="scaf" d="M22 -13V-24M${w / 2} -13V-24M${w - 22} -13V-24"/><text class="sg" x="${w / 2}" y="-27" text-anchor="middle">${roofSign}</text>`;
    case 'dome':
      return `<rect x="-9" y="-11" width="${w + 18}" height="11"/><path d="M${w / 2 - 40} -11A40 40 0 0 1 ${w / 2 + 40} -11Z"/><rect x="${w / 2 - 6}" y="-68" width="12" height="20"/><polygon points="${pts([[w / 2 - 10, -68], [w / 2, -86], [w / 2 + 10, -68]])}"/>`;
    case 'hip':
      return `<rect x="${w / 2 - 14}" y="-76" width="28" height="36"/><polygon points="${pts([[w / 2 - 19, -76], [w / 2, -98], [w / 2 + 19, -76]])}"/><polygon points="${pts([[-10, 0], [28, -44], [w - 28, -44], [w + 10, 0]])}"/><circle class="clock" cx="${w / 2}" cy="-60" r="8"/>`;
  }
  return '';
}

// Дом в местных координатах: (0,0) — левый верхний угол стены.
function house(b, chapters, { links }) {
  const h = HOUSES[b - 1];
  const pad = h.cols === 1 ? 27 : 24;
  const w = h.cols * WW + (h.cols - 1) * GX + 2 * pad;
  const wallH = 26 + h.rows.length * WH + (h.rows.length - 1) * GY + 76;
  let win = '', k = 0;
  h.rows.forEach((n, ri) => {
    const rowW = n * WW + (n - 1) * GX;
    for (let i = 0; i < n; i++, k++) {
      const c = chapters[k];
      const x = (w - rowW) / 2 + i * (WW + GX), y = 26 + ri * (WH + GY);
      const r = `<rect class="win" data-win="${c.slug}" x="${x}" y="${y}" width="${WW}" height="${WH}"/><path class="mull" d="M${x + WW / 2} ${y}V${y + WH}M${x} ${y + 15}H${x + WW}"/>`;
      win += links
        ? `<a href="${c.slug}.html" tabindex="-1"><title>${esc(c.label + '. ' + c.title)}</title>${r}</a>`
        : `<g>${r}</g>`;
    }
  });
  const g = wallH;
  const sign = h.sign ? `<text class="sg" x="${w / 2}" y="${g - 53}" text-anchor="middle">${h.sign}</text>` : '';
  const trees = h.trees && links
    ? [[-52, 150], [-30, 196], [-10, 128], [w + 12, 170], [w + 34, 212], [w + 54, 138]].map(([x, t]) => `<path class="tree" d="M${x - 17} ${g}L${x} ${g - t}L${x + 17} ${g}Z"/>`).join('')
    : '';
  const svg = `${trees}<rect class="wall ${h.tone}" width="${w}" height="${wallH}"/>` +
    `<rect class="door" x="${pad}" y="${g - 38}" width="24" height="38"/>` +
    (h.cols > 1 ? `<rect class="shop" x="${pad + 38}" y="${g - 40}" width="${w - 2 * pad - 38}" height="26"/>` : '') +
    sign + win +
    `<g class="roof" data-roof="${b}" style="--dx:${h.dx}px;--dy:${h.dy}px;--r:${h.r}deg">${roofShape(h.roof, w, h.roofSign)}</g>`;
  return { svg, w, wallH };
}

export function street(chaptersByBook) {
  const G = 372, H = 430;
  let x = 66, houses = '', stops = [], px = 0;
  for (let b = 1; b <= 9; b++) {
    if (b === 6) { px = x + 66; x += 132; }
    if (b === 7 || b === 8) x += 62; // лес под Фрайенвальде
    const h = house(b, chaptersByBook[b], { links: true });
    houses += `<g class="house" transform="translate(${x} ${G - h.wallH})">${h.svg}</g>`;
    stops.push(Math.round(x + ({ 1: 14, 2: h.w + 4, 4: h.w - 2, 6: h.w - 24, 8: h.w - 24, 9: h.w - 24 }[b] || h.w * 0.62)));
    x += h.w + (b === 5 ? 0 : 3);
  }
  const W = x + 122;
  const plank = (x0, n) => Array.from({ length: n }, (_, i) => `<rect x="${x0 + i * 11}" y="${G - 36 + (i % 2) * 3}" width="9" height="${36 - (i % 2) * 3}"/>`).join('');
  const lamp = (lx, id, extra = '') => `<g class="lamp" data-lamp="${id}" transform="translate(${lx} ${G})"><circle class="glow" cx="0" cy="-164" r="46"/><path class="post" d="M0 0V-150M-8 0H8"/>${extra}<path class="bulb" d="M-9 -150L-12 -172H12L9 -150Z"/><path class="post" d="M-14 -173H14"/></g>`;
  const far = `<g class="far">
<path d="M${px - 250} ${G}V236a130 130 0 0 1 260 0V${G}Z"/>
<path d="M610 ${G}V128h8v-12h14V84h22v32h14v12h8V${G}Z"/>
<path d="M${px + 330} ${G}V178l20-104 20 104V${G}Z"/>
<path d="M190 ${G}V140h12V${G}ZM222 ${G}V168h12V${G}ZM${W - 236} ${G}V150h12V${G}Z"/></g>`;
  const tram = `<g transform="translate(222 ${G - 62})"><g class="t-in">
<rect class="t-roof" x="8" y="-8" width="160" height="12" rx="6"/><rect class="t-body" width="176" height="50" rx="9"/><rect class="t-band" y="31" width="176" height="7"/>
${[12, 42, 72, 102, 132].map(a => `<rect class="t-win" x="${a}" y="8" width="24" height="18" rx="2"/>`).join('')}
<circle class="t-disc" cx="88" cy="-15" r="14"/><text class="t-no" x="88" y="-9.5" text-anchor="middle">41</text>
<circle class="t-wheel" cx="40" cy="53" r="9"/><circle class="t-wheel" cx="136" cy="53" r="9"/></g></g>`;
  const ram = `<g class="ram" transform="translate(${px} 0)">
<g class="pile" data-pile><rect class="p-beam" x="-9" y="196" width="18" height="420"/><g class="p-ham"><rect x="-21" y="150" width="42" height="46"/><path class="p-rope" d="M0 150V60"/></g></g>
<path class="p-frame" d="M-29 ${G}V58M29 ${G}V58M-38 58H38M-29 ${G}L29 268M29 ${G}L-29 268M-29 268L29 164M29 268L-29 164M-29 164L29 60M29 164L-29 60"/>
<circle class="p-wheel" cx="0" cy="58" r="9"/>
<g class="steam"><circle cx="26" cy="120" r="9"/><circle cx="40" cy="106" r="13"/><circle cx="58" cy="90" r="17"/></g></g>`;
  const franz = `<g class="franz" data-franz transform="translate(${stops[0]} ${G})">
<path class="f-leg" d="M-4 0V-22M5 0V-22"/><path class="f-arm" data-arm d="M-9 -47L-14 -25"/><path class="f-arm" d="M9 -47L14 -25"/>
<path class="f-coat" d="M-13 -17L-9.5 -49Q0 -55 9.5 -49L13 -17Z"/><circle class="f-head" cx="0" cy="-60" r="6.5"/><path class="f-hat" d="M-10.5 -63.5Q0 -66.5 10.5 -63.5L10 -66.5Q7.5 -67 6.5 -68L5.5 -72Q0 -74.5 -5.5 -72L-6.5 -68Q-7.5 -67 -10 -66.5Z"/></g>`;
  const plate = `<rect class="plate" x="-112" y="-128" width="106" height="24" rx="3"/><text class="plate-t" x="-59" y="-111" text-anchor="middle">Alexanderplatz</text>`;
  return `<svg class="street-svg" viewBox="0 0 ${W} ${H}" data-stops="${stops.join(',')}" role="img" aria-label="Вечерняя берлинская улица: девять домов с покосившимися крышами, трамвай 41, паровая баба и человек в жёлтом пальто">
${far}
<rect class="earth" y="${G}" width="${W}" height="${H - G}"/>
${houses}
${ram}
<g class="fence">${plank(px - 74, 4)}${plank(px + 34, 4)}</g>
<path class="kerb" d="M0 ${G}H${W}"/><path class="rail" d="M0 ${G + 9}H${W}"/>
${lamp(34, 'prolog')}${lamp(W - 34, 'final', plate)}
${tram}
${franz}
</svg>`;
}

export function houseMini(b, chaptersOfBook) {
  const h = house(b, chaptersOfBook, { links: false });
  return `<svg class="mini" viewBox="-34 -108 ${h.w + 68} ${h.wallH + 112}" width="${Math.round((h.w + 68) * 0.72)}" aria-hidden="true"><path class="kerb" d="M-34 ${h.wallH}H${h.w + 34}"/>${h.svg}</svg>`;
}

// ————— схемы города —————
const D = Math.PI / 180;
function projector(lat0, lat1, lon0, lon1, W) {
  const k = Math.cos(((lat0 + lat1) / 2) * D), S = W / ((lon1 - lon0) * k);
  const H = Math.round((lat1 - lat0) * S);
  return { H, W, p: ([la, lo]) => [Math.round((lo - lon0) * k * S), Math.round((lat1 - la) * S)] };
}
const line = (P, a, cls) => `<polyline class="${cls}" points="${a.map(q => P.p(q).join(',')).join(' ')}"/>`;
const marker = ([x, y], n, id, name) => `<a href="#${id}"><title>${esc(name)}</title><circle class="mk" cx="${x}" cy="${y}" r="21"/><text class="mk-t" x="${x}" y="${y + 7.5}" text-anchor="middle">${n}</text></a>`;
const label = (P, q, t, rot = 0, cls = 'st-t') => { const [x, y] = P.p(q); return `<text class="${cls}" x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})">${t}</text>`; };

export function mapCenter(list) {
  const P = projector(52.5128, 52.5348, 13.3805, 13.4228, 1000);
  const s = {
    tor: [[52.5262, 13.3805], [52.5288, 13.3945], [52.5297, 13.4012], [52.5293, 13.4065], [52.5284, 13.412], [52.529, 13.4195], [52.5296, 13.4228]],
    ros: [[52.5297, 13.4012], [52.5262, 13.4025], [52.5232, 13.4022]],
    mue: [[52.5257, 13.4062], [52.5247, 13.4087], [52.5232, 13.4122]],
    asc: [[52.5257, 13.4062], [52.5278, 13.4093], [52.5287, 13.4106]],
    lin: [[52.5265, 13.3925], [52.5281, 13.3995], [52.5283, 13.4045], [52.5273, 13.411]],
    bru: [[52.5297, 13.4012], [52.5348, 13.3982]],
    ack: [[52.5283, 13.396], [52.5348, 13.3925]],
    inv: [[52.5303, 13.3805], [52.5318, 13.3878], [52.5325, 13.3945], [52.5316, 13.3998]],
    pre: [[52.523, 13.4138], [52.5262, 13.4168], [52.529, 13.4195]],
    lan: [[52.523, 13.4138], [52.5238, 13.4228]],
    gru: [[52.5222, 13.4138], [52.5185, 13.4105]],
    ale: [[52.5222, 13.4145], [52.5178, 13.4182]],
    sop: [[52.5257, 13.4025], [52.5255, 13.3985]],
    gor: [[52.5283, 13.4045], [52.5262, 13.4045]],
    str: [[52.5166, 13.4075], [52.5152, 13.4125], [52.5146, 13.417]],
    bahn: [[52.5203, 13.3805], [52.5205, 13.387], [52.5214, 13.396], [52.5226, 13.4025], [52.5214, 13.4115], [52.5175, 13.4163], [52.5145, 13.4185], [52.5128, 13.4215]],
    spree: [[52.5226, 13.3795], [52.5236, 13.3845], [52.5222, 13.3905], [52.5216, 13.396], [52.5188, 13.4008], [52.516, 13.4065], [52.5138, 13.413], [52.5122, 13.421]],
  };
  const roads = ['tor', 'ros', 'mue', 'asc', 'lin', 'bru', 'ack', 'inv', 'pre', 'lan', 'gru', 'ale', 'sop', 'gor', 'str'].map(k => line(P, s[k], 'st')).join('');
  const at = (x, y, t, rot = 0, extra = '') => `<text class="st-t" x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})"${extra}>${t}</text>`;
  const labels = label(P, [52.52735, 13.3816], 'Эльзассерштрассе', -17) + label(P, [52.52975, 13.4128], 'Лотрингерштрассе', -5) +
    at(626, 14, 'Брунненштрассе', 70) + label(P, [52.5333, 13.3812], 'Инвалиденштрассе', -8) +
    label(P, [52.5178, 13.3966], 'Шпрее', 38, 'wa-t') + at(988, 472, 'к Ландсбергер-аллее', 0, ' text-anchor="end"') +
    at(20, 588, 'городская железная дорога', -3);
  const [ax, ay] = P.p([52.5222, 13.4131]);
  return `<svg class="map" viewBox="0 0 ${P.W} ${P.H}" role="img" aria-label="Схема центра Берлина: Александерплац, Розенталер-плац и улицы между ними">
${line(P, s.spree, 'spree')}${roads}${line(P, s.bahn, 'bahn')}${labels}<circle class="alex" cx="${ax}" cy="${ay}" r="44"/>
${list.map(o => marker(P.p(o.geo), o.n, o.id, o.name)).join('')}</svg>`;
}

export function mapCity(list, out) {
  const P = projector(52.42, 52.665, 13.2, 13.74, 1000);
  const ring = [[52.5487, 13.3885], [52.5494, 13.415], [52.5405, 13.4405], [52.5285, 13.4552], [52.5031, 13.4693], [52.4936, 13.4614], [52.4693, 13.4424], [52.4707, 13.3857], [52.4755, 13.3653], [52.4796, 13.3305], [52.4966, 13.2902], [52.5186, 13.2841], [52.5302, 13.2989], [52.5427, 13.3663]].map(P.p);
  const spree = [[52.432, 13.77], [52.434, 13.72], [52.437, 13.66], [52.446, 13.575], [52.465, 13.52], [52.49, 13.47], [52.505, 13.445], [52.513, 13.415], [52.521, 13.395], [52.523, 13.37], [52.516, 13.345], [52.522, 13.31], [52.53, 13.27], [52.535, 13.2]];
  const smooth = r => { let d = ''; const n = r.length; for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; d += i ? `Q${a[0]} ${a[1]} ${m[0]} ${m[1]}` : `M${m[0]} ${m[1]}`; } const a = r[0], b = r[1]; return d + `Q${a[0]} ${a[1]} ${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}Z`; };
  const [x0, y0] = P.p([52.5348, 13.3805]), [x1, y1] = P.p([52.5128, 13.4228]);
  const [mx, my] = P.p([52.4375, 13.652]);
  // За краем схемы: центр кружка, стрелка, подпись
  const edge = {
    bernau: [716, 36, 'M744 28l22 -18m-14 -1h14v14'], 'freienwalde-m': [872, 36, 'M900 28l22 -18m-14 -1h14v14'],
    'brandenburg-m': [70, 610, 'M40 610h-28m9 -9l-9 9 9 9'], magdeburg: [70, 672, 'M40 672h-28m9 -9l-9 9 9 9'],
  };
  const t = (x, y, s, a = 'start') => `<text class="nm" x="${x}" y="${y}" text-anchor="${a}">${s}</text>`;
  const side = { 'tegel-m': 'r', 'buch-m': 'r', schlachthof: 'r', 'treptow-m': 'r', 'moabit-m': 'l', wilmersdorf: 'l', 'hasenheide-m': 't', mueggelsee: 't' };
  const short = { 'tegel-m': 'Тегель', schlachthof: 'бойня', 'buch-m': 'Бух', mueggelsee: 'Мюггельзее' };
  const named = o => { const [x, y] = P.p(o.geo), s = short[o.id] || o.name, d = side[o.id]; return d === 'r' ? t(x + 29, y + 7, s) : d === 'l' ? t(x - 29, y + 7, s, 'end') : d === 't' ? t(x, y - 31, s, 'middle') : ''; };
  const cx = (x0 + x1) / 2;
  return `<svg class="map" viewBox="0 0 ${P.W} ${P.H}" role="img" aria-label="Схема Берлина с окраинами: Тегель, Бух, скотобойня, Хазенхайде, Трептов, Мюггельзее">
<path class="ring" d="${smooth(ring)}"/>${line(P, spree, 'spree')}<ellipse class="lake" cx="${mx}" cy="${my}" rx="62" ry="24"/>
<path class="box" d="M${cx} ${y0}V318"/><rect class="box" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/><text class="st-t" x="${cx}" y="306" text-anchor="middle">центр, на схеме выше</text>
<text class="st-t" x="300" y="634">кольцевая дорога</text>
${list.map(named).join('')}${list.map(o => marker(P.p(o.geo), o.n, o.id, o.name)).join('')}
${out.map(o => { const e = edge[o.id]; return `<path class="arr" d="${e[2]}"/>` + (e[0] < 100 ? t(e[0] + 29, e[1] + 7, o.name) : t(e[0], e[1] + 46, o.name, 'middle')) + marker([e[0], e[1]], o.n, o.id, o.name); }).join('')}</svg>`;
}
