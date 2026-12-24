import { readFileSync, writeFileSync } from 'node:fs';

let b = readFileSync('tools/build.mjs', 'utf8');
b = b.split('<dd>${cy.n}. ${p.ru}<br>').join('<dd>${cy.n}. ${cy.ru}<br>');
writeFileSync('tools/build.mjs', b, 'utf8');
console.log('метка раздела:', b.includes('${cy.n}. ${cy.ru}'));

/* блок посвящений на титульной странице */
let h = readFileSync('pages/home.html', 'utf8');
const block = `
  <section class="section">
    <div class="wrap">
      <div class="sec-head">
        <div><span class="mono">Widmung</span><h2>Двум людям, без которых книги не было бы</h2></div>
        <p>Первый том посвящён меценатам, которые выкупили Рильке из долгов и из России; второй — скульптору, который научил его смотреть.</p>
      </div>
      <div class="ded">
        <div>
          <span class="mono">Neue Gedichte, 1907</span>
          <p class="ded-line">KARL UND ELISABETH<br>VON DER HEYDT</p>
          <p class="ded-small">«IN FREUNDSCHAFT» — Карл фон дер Хейдт, вуппертальский текстильный фабрикант и собиратель, платил Рильке ежемесячное содержание с 1902 года; без этого письма-контракта оба тома остались бы в черновиках.</p>
        </div>
        <div>
          <span class="mono">Der Neuen Gedichte anderer Teil, 1908</span>
          <p class="ded-line">A MON GRAND AMI<br>AUGUSTE RODIN</p>
          <p class="ded-small">Посвящение сделано в год, когда они разошлись навсегда. Рильке всё равно поставил имя Родена на обложке — единственное имя, которое он признал своим учителем.</p>
        </div>
      </div>
    </div>
  </section>
`;
h = h.replace('<section class="section">\n    <div class="wrap">\n      <div class="sec-head">\n        <div><span class="mono">Галерея</span>', block + '\n  <section class="section">\n    <div class="wrap">\n      <div class="sec-head">\n        <div><span class="mono">Галерея</span>');
h = h.replace('</style>', `  .ded { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: clamp(22px,4vw,60px) }
  .ded > div { border-top: 2px solid var(--brass); padding-top: 22px }
  .ded > div + div { border-top-color: var(--verdigris) }
  .ded-line { font-family: var(--display); font-size: clamp(1.5rem,3.2vw,2.5rem); line-height: 1.05; color: var(--ink); margin: 12px 0 14px; letter-spacing: .01em }
  .ded-small { font-size: 15px; color: var(--ink-soft); max-width: 46ch; margin: 0 }
  @media (max-width: 760px) { .ded { grid-template-columns: minmax(0,1fr) } }
</style>`);
writeFileSync('pages/home.html', h, 'utf8');
console.log('посвящения:', h.includes('VON DER HEYDT'));
