// Общий каркас для всех страниц книги: только чистый HTML, встроенный CSS и чистый JS.

export const META_CHAPTERS = [
  { slug: "syn-bramina.html", num: 1, part: 1, title: "Сын брамина", german: "Der Sohn des Brahmanen", min: 6 },
  { slug: "u-shramanov.html", num: 2, part: 1, title: "У шраманов", german: "Bei den Samanas", min: 7 },
  { slug: "gotama.html", num: 3, part: 1, title: "Готама", german: "Gotama", min: 7 },
  { slug: "probuzhdenie.html", num: 4, part: 1, title: "Пробуждение", german: "Erwachen", min: 4 },
  { slug: "kamala.html", num: 5, part: 2, title: "Камала", german: "Kamala", min: 8 },
  { slug: "sredi-lyudej.html", num: 6, part: 2, title: "Среди людей", german: "Bei den Kindermenschen", min: 7 },
  { slug: "samsara.html", num: 7, part: 2, title: "Самсара", german: "Sansara", min: 7 },
  { slug: "u-reki.html", num: 8, part: 2, title: "У реки", german: "Am Flusse", min: 8 },
  { slug: "perevozchik.html", num: 9, part: 2, title: "Перевозчик", german: "Der Fährmann", min: 9 },
  { slug: "syn.html", num: 10, part: 2, title: "Сын", german: "Der Sohn", min: 9 },
  { slug: "om.html", num: 11, part: 2, title: "Ом", german: "Om", min: 6 },
  { slug: "govinda.html", num: 12, part: 2, title: "Говинда", german: "Govinda", min: 9 },
];

export const PEOPLE_MAP = {
  siddhartha: "Сиддхартха",
  govinda: "Говинда",
  otets: "Отец-брахман",
  mama: "Мать",
  shramana: "Старейший из шраманов",
  gotama: "Готама (Будда)",
  anathapindika: "Анатхапиндика",
  kamala: "Камала",
  kamaswami: "Камасвами",
  vasudeva: "Васудева",
  syn: "Мальчик Сиддхартха",
  ptitsa: "Певчая птица в клетке",
  reka: "Река",
};

export const TERMS_MAP = {
  atman: "Атман",
  brahman: "Брахман",
  brahmany: "Брахманы (сословие)",
  om: "Ом",
  shramany: "Шраманы (саманы)",
  sansara: "Самсара (сансара)",
  nirvana: "Нирвана",
  buddha: "Будда",
  dharma: "Дхарма",
  maya: "Майя",
  postsyz: "Пост и аскеза",
  sozertsanie: "Созерцание и медитация",
  deti: "«Люди-дети»",
  probuzhdenie: "Пробуждение и просветление",
  slushanie: "Искусство слушания",
  edinstvo: "Единство",
  lyubov: "Любовь",
  vremya: "Время как иллюзия",
};

const CSS = `
:root{--fs:20px;--w:42.5rem;--bg:#f5efe2;--surface:#fcfaf3;--ink:#272118;--muted:#7b6d57;--accent:#2b676b;--accent-soft:rgba(43,103,107,.11);--gold:#b87a28;--line:#e2d7bf;--line-strong:#cfc1a1;
--sky-top:#efe3c8;--sky-bot:#f8f0da;--sun:#dc9a35;--hill:#cbb98e;--hill2:#b7a276;--leaf:#74815b;--leaf-d:#556346;--trunk:#6b5338;--water:#8db4b0;--water-d:#669492;--ripple:#eaf3ef;--bank:#8d7654;--figure:#3e3325}
[data-theme="sepia"]{--bg:#ece0c4;--surface:#f5ebd4;--ink:#33291b;--muted:#80704f;--accent:#295e68;--accent-soft:rgba(41,94,104,.12);--gold:#a96c1e;--line:#dacaa6;--line-strong:#c7b48a;
--sky-top:#e8d7ad;--sky-bot:#f2e5c3;--sun:#d1872b;--hill:#bfa97a;--hill2:#ab945f;--leaf:#68754a;--leaf-d:#4f5d38;--trunk:#60482e;--water:#7ea29e;--water-d:#5b8784;--ripple:#e3eee6;--bank:#82683f;--figure:#382b1c}
[data-theme="night"]{--bg:#12171c;--surface:#1a222a;--ink:#e2e2d7;--muted:#a19e8d;--accent:#86c3c6;--accent-soft:rgba(134,195,198,.13);--gold:#d9a652;--line:#2a343e;--line-strong:#3a4754;
--sky-top:#16202b;--sky-bot:#253644;--sun:#e6c97c;--hill:#283b47;--hill2:#21313c;--leaf:#334c4c;--leaf-d:#283e40;--trunk:#26303a;--water:#224b56;--water-d:#193a45;--ripple:#8fc5c9;--bank:#2d373c;--figure:#0d1217}
[data-fs="0"]{--fs:17px}[data-fs="1"]{--fs:18px}[data-fs="2"]{--fs:20px}[data-fs="3"]{--fs:22px}[data-fs="4"]{--fs:25px}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:5.5rem;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Iowan Old Style","Palatino Linotype","Book Antiqua","PT Serif",Palatino,Georgia,serif;font-size:var(--fs);line-height:1.76;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;transition:background-color .25s ease,color .25s ease}
a{color:var(--accent);text-decoration-thickness:1px;text-underline-offset:.18em}
a:hover{color:var(--ink)}
a:focus-visible,button:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:4px}
button{font:inherit}
[hidden]{display:none!important}
.progress{position:fixed;top:0;left:0;right:0;height:3px;z-index:40;pointer-events:none}
.progress span{display:block;height:100%;width:0;background:var(--accent);transition:width .08s linear}
.top{position:sticky;top:0;z-index:30;background:var(--bg);background:color-mix(in srgb,var(--bg) 94%,transparent);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-bottom:1px solid var(--line);font-family:"Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif;font-size:.8rem;line-height:1.3}
.top-in{max-width:74rem;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:.45rem 1.3rem;padding:.62rem clamp(1rem,4vw,2.4rem)}
.brand{font-weight:700;font-size:1.06rem;text-decoration:none;color:var(--ink);letter-spacing:.01em;display:inline-flex;align-items:center;gap:.5rem;white-space:nowrap}
.brand svg{width:20px;height:20px;flex:none;color:var(--accent)}
.brand small{font-weight:400;color:var(--muted);font-size:.84rem;letter-spacing:0}
.links{display:flex;gap:1.05rem;flex:1;flex-wrap:wrap}
.links a{color:var(--muted);text-decoration:none;padding:.22rem 0;border-bottom:2px solid transparent;white-space:nowrap}
.links a:hover{color:var(--ink)}
.links a[aria-current="page"]{color:var(--ink);border-bottom-color:var(--accent)}
.tools{display:flex;gap:.5rem;align-items:center}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:7px;overflow:hidden;background:var(--surface)}
.seg button{font:inherit;font-size:.79rem;background:transparent;color:var(--muted);border:0;padding:.34rem .62rem;cursor:pointer;transition:background-color .15s ease,color .15s ease}
.seg button+button{border-left:1px solid var(--line)}
.seg button[aria-pressed="true"]{background:var(--accent);color:#fff}
[data-theme="night"] .seg button[aria-pressed="true"]{color:#111920}
.seg button:hover:not([aria-pressed="true"]){color:var(--ink);background:var(--accent-soft)}
@media(max-width:980px){.brand small{display:none}.links{order:3;flex-basis:100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:.12rem}.links::-webkit-scrollbar{display:none}.top-in{gap:.35rem .8rem;padding:.5rem 1rem}.tools{margin-left:auto}}
@media(max-width:430px){.seg button{padding:.3rem .48rem;font-size:.74rem}.top-in{padding:.46rem .8rem}.links{gap:.95rem}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*::before,*::after{transition:none!important}}
/* Главная */
.home{max-width:69rem;margin:0 auto;padding:0 clamp(1.1rem,4.5vw,2.5rem) 2rem}
.hero{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:clamp(1.5rem,4vw,3.4rem);align-items:center;padding:clamp(2rem,5vw,3.8rem) 0 1.8rem}
.author{margin:0 0 .5rem;color:var(--muted);font-style:italic;font-size:1.05rem;letter-spacing:.01em}
.hero h1{font-size:clamp(3.1rem,8.6vw,5.6rem);line-height:.98;margin:0 0 1.2rem;font-weight:500;letter-spacing:-.025em;text-wrap:balance}
.lead{max-width:35rem;margin:0 0 1.1rem;font-size:1.02rem;line-height:1.68;color:var(--ink)}
.lead-note{max-width:35rem;margin:0 0 1.45rem;font-family:"Segoe UI",system-ui,sans-serif;font-size:.86rem;line-height:1.58;color:var(--muted)}
.epi{margin:0 0 1.6rem;padding:.15rem 0 .15rem 1.15rem;border-left:3px solid var(--gold);max-width:31rem}
.epi p{margin:0;font-style:italic;line-height:1.55}
.epi footer{margin-top:.45rem;color:var(--muted);font-family:"Segoe UI",system-ui,sans-serif;font-size:.78rem;font-style:normal}
.cta{display:flex;gap:.65rem;flex-wrap:wrap}
.btn{display:inline-block;font-family:"Segoe UI",system-ui,sans-serif;font-size:.89rem;padding:.62rem 1.1rem;border:1px solid var(--accent);border-radius:7px;color:var(--accent);text-decoration:none;background:transparent;cursor:pointer;transition:background-color .15s ease,border-color .15s ease}
.btn:hover{background:var(--accent-soft);color:var(--accent)}
.btn.main{background:var(--accent);color:#fff;border-color:var(--accent)}
[data-theme="night"] .btn.main{color:#111920}
.btn.main:hover{filter:brightness(1.07)}
.art{margin:0}
.art-box{background:linear-gradient(180deg,var(--sky-bot),var(--surface));border:1px solid var(--line);border-radius:14px;padding:.6rem;box-shadow:0 14px 34px -24px rgba(40,28,10,.35)}
.art svg{display:block;width:100%;height:auto;border-radius:10px}
.art figcaption{margin-top:.55rem;padding:0 .35rem .2rem;text-align:center;color:var(--muted);font-size:.86rem;font-style:italic}
.resume-card{margin:.2rem 0 1.6rem;padding:1.05rem 1.3rem;background:var(--surface);border:1px solid var(--line-strong);border-left:4px solid var(--accent);border-radius:10px;font-family:"Segoe UI",system-ui,sans-serif}
.resume-card h2{margin:0 0 .35rem;font-size:.78rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:600}
.resume-card .r-line{margin:0;font-family:"Iowan Old Style",Georgia,serif;font-size:1.12rem;color:var(--ink)}
.resume-card .r-line a{font-weight:600;text-decoration:none}
.resume-card .r-line a:hover{text-decoration:underline}
.resume-card .r-actions{margin-top:.65rem;display:flex;gap:1rem;flex-wrap:wrap;align-items:center;font-size:.82rem}
.link-quiet{color:var(--muted);text-decoration:underline;text-underline-offset:.2em;background:none;border:0;padding:0;font:inherit;font-family:"Segoe UI",system-ui,sans-serif;font-size:.82rem;cursor:pointer}
.link-quiet:hover{color:var(--ink)}
.facts{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:.6rem 0 1.8rem}
.facts div{padding:.85rem .6rem .85rem 0}
.facts b{display:block;font-weight:500;font-size:1.32rem;color:var(--ink)}
.facts span{font-family:"Segoe UI",system-ui,sans-serif;font-size:.76rem;color:var(--muted)}
.mine{margin:0 0 2rem;padding:1.25rem 1.4rem;background:var(--surface);border:1px solid var(--line);border-radius:10px}
.mine-head{display:flex;justify-content:space-between;align-items:baseline;gap:1rem;flex-wrap:wrap;margin-bottom:.7rem}
.mine h2{margin:0;font-size:1.25rem;font-weight:600}
.ch-dots{display:flex;flex-wrap:wrap;gap:.42rem;margin:.3rem 0 .9rem}
.ch-dots .dot{display:inline-flex;align-items:center;justify-content:center;width:2.05rem;height:2.05rem;border-radius:50%;border:1px solid var(--line-strong);color:var(--muted);text-decoration:none;font-family:"Segoe UI",system-ui,sans-serif;font-size:.8rem;font-weight:600;background:var(--bg)}
.ch-dots .dot:hover{border-color:var(--accent);color:var(--accent)}
.ch-dots .dot.is-done{background:var(--accent);border-color:var(--accent);color:#fff}
[data-theme="night"] .ch-dots .dot.is-done{color:#111920}
.mine ul{list-style:none;margin:0;padding:0;font-size:.98rem}
.mine li{display:flex;justify-content:space-between;align-items:baseline;gap:1rem;padding:.5rem 0;border-top:1px solid var(--line)}
.mine li:first-child{border-top:0}
.mine li a{text-decoration:none;font-weight:600}
.mine li a:hover{text-decoration:underline}
.mine .pct{font-family:"Segoe UI",system-ui,sans-serif;font-size:.78rem;color:var(--muted);margin-left:.4rem;font-weight:400}
.chips{display:flex;gap:.45rem;flex-wrap:wrap}
.chip{font-family:"Segoe UI",system-ui,sans-serif;font-size:.8rem;background:transparent;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:.34rem .9rem;cursor:pointer;transition:all .15s ease}
.chip:hover{color:var(--ink);border-color:var(--line-strong)}
.chip[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:#fff}
[data-theme="night"] .chip[aria-pressed="true"]{color:#111920}
.toc{margin-top:.6rem}
.toc-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.8rem;margin:1.4rem 0 .4rem;border-bottom:1px solid var(--line);padding-bottom:.9rem}
.toc-head h2{margin:0;font-size:1.55rem;font-weight:600;letter-spacing:-.01em}
.toc-sub{margin:0;color:var(--muted);font-size:.9rem;font-style:italic;width:100%}
.toc-group{margin-top:1.2rem}
.toc-group h3{margin:1.2rem 0 .2rem;font-size:1.12rem;color:var(--ink);font-weight:600}
.toc-group .g-sub{margin:0 0 .8rem;color:var(--muted);font-size:.88rem}
.toc ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(19.5rem,1fr));gap:.75rem}
.toc li{position:relative}
.toc li a{display:flex;flex-direction:column;height:100%;padding:.9rem 1.05rem .85rem;background:var(--surface);border:1px solid var(--line);border-radius:9px;text-decoration:none;color:var(--ink);transition:border-color .15s ease,transform .15s ease}
.toc li a:hover{border-color:var(--accent);transform:translateY(-1px)}
.toc .t{display:block;font-weight:600;font-size:1.02rem;line-height:1.3}
.toc .s{display:block;margin-top:.4rem;font-size:.88rem;line-height:1.5;color:var(--muted);flex:1}
.toc .k{display:flex;justify-content:space-between;align-items:center;gap:.5rem;margin-top:.7rem;font-family:"Segoe UI",system-ui,sans-serif;font-size:.71rem;color:var(--accent);letter-spacing:.03em;text-transform:uppercase}
.toc .st{color:var(--muted);letter-spacing:0;text-transform:none;font-weight:600}
.toc .st.done{color:var(--accent)}
.toc li a.is-done{border-left:3px solid var(--accent);padding-left:calc(1.05rem - 2px)}
.guide-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(18rem,1fr));gap:.8rem;margin-top:.9rem}
.guide-card{display:block;padding:1.05rem 1.15rem;background:var(--surface);border:1px solid var(--line);border-radius:9px;text-decoration:none;color:var(--ink)}
.guide-card:hover{border-color:var(--accent)}
.guide-card b{display:block;font-size:1.08rem;margin-bottom:.3rem}
.guide-card span{display:block;font-size:.89rem;line-height:1.52;color:var(--muted)}
.sec-h{margin:2.6rem 0 .4rem;font-size:1.5rem;font-weight:600}
.sec-p{margin:0;color:var(--muted);font-size:.95rem}
.note-about{margin-top:2.2rem;color:var(--muted);font-size:.92rem;line-height:1.62}
/* Страница чтения */
.reader{max-width:var(--w);margin:0 auto;padding:2.1rem clamp(1.15rem,5vw,2rem) 1rem}
.where{margin:0 0 1.2rem;font-family:"Segoe UI",system-ui,sans-serif;font-size:.8rem;color:var(--muted);display:flex;flex-wrap:wrap;gap:.35rem .55rem;align-items:center}
.where a{color:var(--muted);text-decoration:none;border-bottom:1px solid transparent}
.where a:hover{color:var(--accent);border-bottom-color:var(--accent)}
.where .sep{opacity:.55}
.ch{margin-bottom:1.2rem}
.part-kicker{margin:0 0 .35rem;color:var(--accent);font-family:"Segoe UI",system-ui,sans-serif;font-size:.8rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase}
.ch h1{margin:0;font-size:clamp(2.25rem,6vw,3.35rem);line-height:1.08;font-weight:500;letter-spacing:-.02em;text-wrap:balance}
.ch .sub{margin:.65rem 0 0;color:var(--muted);font-style:italic;font-size:1.05rem}
.ch-rule{width:3.2rem;height:2px;background:var(--gold);margin:1.25rem 0 1rem;border:0}
.ch-meta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.7rem;margin:0 0 1.7rem;font-family:"Segoe UI",system-ui,sans-serif;font-size:.8rem;color:var(--muted)}
.ch-meta-left{display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}
.done-flag{color:var(--accent);font-weight:600}
.bm-btn{display:inline-flex;align-items:center;gap:.42rem;font:inherit;font-size:.8rem;background:transparent;color:var(--accent);border:1px solid var(--accent);border-radius:7px;padding:.38rem .85rem;cursor:pointer;transition:background-color .15s ease}
.bm-btn svg{width:14px;height:14px}
.bm-btn:hover{background:var(--accent-soft)}
.bm-btn[aria-pressed="true"]{background:var(--accent);color:#fff}
[data-theme="night"] .bm-btn[aria-pressed="true"]{color:#111920}
.qblock{margin:0 0 2.1rem;padding:1.15rem 1.3rem;background:var(--surface);border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:0 10px 10px 0;font-size:calc(var(--fs) * .95);line-height:1.68}
.qblock p{margin:0;text-align:left;text-indent:0;font-style:italic}
.qblock footer{margin-top:.7rem;color:var(--muted);font-family:"Segoe UI",system-ui,sans-serif;font-size:.75rem;text-align:left;letter-spacing:.02em}
.text{font-size:var(--fs);line-height:1.78}
.text p{margin:0 0 1.05em;text-align:justify;hyphens:auto;-webkit-hyphens:auto;text-indent:1.45em;orphans:2;widows:2}
.text p.first{text-indent:0}
.text p.first::first-letter{float:left;font-size:3.05em;line-height:.86;padding:.07em .13em 0 0;font-weight:500;color:var(--accent)}
.text a{color:inherit;text-decoration:none;border-bottom:1px dotted var(--accent);transition:color .15s ease,background-color .15s ease}
.text a:hover{color:var(--accent);background:var(--accent-soft);border-bottom-style:solid}
.orn{display:flex;justify-content:center;align-items:center;gap:.55rem;margin:1.85rem 0 1.95rem;color:var(--gold);text-indent:0}
.orn::before,.orn::after{content:"";height:1px;width:3.5rem;background:var(--line)}
.orn i{width:5px;height:5px;background:var(--gold);transform:rotate(45deg);display:block}
.orn i:nth-child(2){width:7px;height:7px;background:var(--accent);opacity:.75}
.motif{margin:2.2rem 0 0;padding:1.1rem 1.25rem;background:var(--accent-soft);border-radius:9px;font-size:calc(var(--fs) * .88);line-height:1.68}
.motif h2{margin:0 0 .35rem;font-family:"Segoe UI",system-ui,sans-serif;font-size:.76rem;text-transform:uppercase;letter-spacing:.08em;color:var(--accent);font-weight:700}
.motif p{margin:0;text-align:left;text-indent:0}
.persons{margin:2rem 0 0;padding-top:1.2rem;border-top:1px solid var(--line)}
.persons h2{font-family:"Segoe UI",system-ui,sans-serif;font-size:.79rem;margin:0 0 .65rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.08em}
.persons h2+h2,.tags+.tags+h2{margin-top:1.1rem}
.tags{display:flex;flex-wrap:wrap;gap:.45rem}
.tags a{font-family:"Segoe UI",system-ui,sans-serif;font-size:.81rem;line-height:1.25;padding:.43rem .78rem;background:var(--surface);border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none;transition:border-color .15s ease,color .15s ease}
.tags a:hover{border-color:var(--accent);color:var(--accent)}
.chjump{margin:2.3rem 0 0;padding:.85rem 1rem;background:var(--surface);border:1px solid var(--line);border-radius:10px;font-family:"Segoe UI",system-ui,sans-serif}
.chjump p{margin:0 0 .55rem;font-size:.74rem;color:var(--muted);text-transform:uppercase;letter-spacing:.07em}
.chjump .nums{display:flex;flex-wrap:wrap;gap:.35rem}
.chjump a{display:inline-flex;align-items:center;justify-content:center;min-width:2rem;height:2rem;padding:0 .45rem;border-radius:6px;font-size:.84rem;text-decoration:none;color:var(--muted);border:1px solid transparent}
.chjump a:hover{border-color:var(--accent);color:var(--accent)}
.chjump a[aria-current="page"]{background:var(--accent);color:#fff;font-weight:600}
[data-theme="night"] .chjump a[aria-current="page"]{color:#111920}
.pager{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;margin:1.1rem 0 1rem}
.pager a{display:flex;flex-direction:column;justify-content:center;padding:.95rem 1.15rem;border:1px solid var(--line);border-radius:10px;text-decoration:none;color:var(--ink);background:var(--surface);font-family:"Segoe UI",system-ui,sans-serif;transition:border-color .15s ease}
.pager a:hover{border-color:var(--accent)}
.pager small{display:block;color:var(--muted);font-size:.75rem;margin-bottom:.25rem}
.pager span{display:block;font-size:.96rem;font-weight:600;line-height:1.35}
.pager .next{text-align:right}
.back-top{font-family:"Segoe UI",system-ui,sans-serif;font-size:.78rem;color:var(--muted);margin:.4rem 0 0}
.foot{max-width:var(--w);margin:2.2rem auto 0;padding:1.4rem clamp(1.15rem,5vw,2rem) 3rem;border-top:1px solid var(--line);color:var(--muted);font-family:"Segoe UI",system-ui,sans-serif;font-size:.78rem;line-height:1.65}
.foot.wide{max-width:56rem}
.foot p{margin:.3rem 0}
.foot a{color:var(--muted)}
.foot a:hover{color:var(--accent)}
/* Справочные страницы */
.wide{max-width:56rem;margin:0 auto;padding:2.1rem clamp(1.15rem,5vw,2rem) 1rem}
.back-read{margin:0 0 1rem;font-family:"Segoe UI",system-ui,sans-serif;font-size:.83rem}
.wide h1{margin:0;font-size:clamp(2.1rem,5.5vw,3rem);line-height:1.12;font-weight:500;letter-spacing:-.02em;text-wrap:balance}
.wide .lead-in{margin:.8rem 0 1.4rem;color:var(--ink);font-size:1.04rem;line-height:1.65;max-width:46rem}
.filter-bar{position:sticky;top:calc(var(--hdr-h,60px) - 1px);z-index:15;background:var(--bg);padding:.75rem 0;border-bottom:1px solid var(--line);margin-bottom:1.4rem}
.ref-group{margin:2rem 0}
.ref-group>h2{font-size:1.32rem;font-weight:600;margin:0 0 .3rem}
.ref-group>.g-sub{margin:0 0 1rem;color:var(--muted);font-size:.92rem}
.cards{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(22rem,1fr));gap:.85rem}
.cards li{padding:1.1rem 1.2rem;background:var(--surface);border:1px solid var(--line);border-radius:10px;transition:border-color .2s ease,box-shadow .2s ease}
.cards li:target{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.cards .kicker{font-family:"Segoe UI",system-ui,sans-serif;font-size:.72rem;color:var(--accent);text-transform:uppercase;letter-spacing:.06em;margin:0 0 .3rem}
.cards h3{margin:0 0 .45rem;font-size:1.2rem;font-weight:600;line-height:1.25}
.cards .d{margin:0 0 .7rem;font-size:.95rem;line-height:1.64;color:var(--ink);text-align:left;text-indent:0}
.cards .ch-links{font-family:"Segoe UI",system-ui,sans-serif;font-size:.76rem;color:var(--muted);line-height:1.6}
.cards .ch-links a{white-space:nowrap;text-decoration:none;border-bottom:1px solid var(--line-strong)}.cards .ch-links a:hover{color:var(--accent);border-bottom-color:var(--accent)}
.prose{max-width:44.5rem}
.prose h2{font-size:1.42rem;margin:2.4rem 0 .8rem;line-height:1.25;font-weight:600;text-wrap:balance}
.prose h2:first-child{margin-top:.4rem}
.prose h3{font-size:1.12rem;margin:1.6rem 0 .5rem;font-weight:600}
.prose p{margin:0 0 1.05em;text-align:left;text-indent:0;line-height:1.74}
.prose ul,.prose ol{margin:0 0 1.2rem;padding-left:1.4em}
.prose li{margin-bottom:.45rem;line-height:1.68}
.prose blockquote{margin:1.3rem 0;padding:.85rem 1.2rem;border-left:3px solid var(--gold);background:var(--surface);font-style:italic}
.prose blockquote p{margin:0;font-style:italic}
.prose table{border-collapse:collapse;width:100%;margin:1rem 0 1.5rem;font-family:"Segoe UI",system-ui,sans-serif;font-size:.85rem}
.prose th,.prose td{text-align:left;padding:.55rem .65rem;border-bottom:1px solid var(--line);vertical-align:top}
.prose th{color:var(--muted);font-weight:600}
.abc{display:flex;flex-wrap:wrap;gap:.3rem;margin-bottom:1rem}
.abc a{font-family:"Segoe UI",system-ui,sans-serif;font-size:.8rem;padding:.3rem .6rem;border-radius:6px;border:1px solid var(--line);color:var(--muted);text-decoration:none;background:var(--surface)}
.abc a:hover{border-color:var(--accent);color:var(--accent)}
@media(max-width:820px){.hero{grid-template-columns:1fr;padding-top:1.5rem}.art{max-width:27rem;margin:0 auto;width:100%}.art svg{max-height:16rem}.facts{grid-template-columns:repeat(2,1fr)}.facts div{padding:.65rem 0}}
@media(max-width:760px){.reader,.wide{padding-top:1.4rem}.text p{text-align:left;hyphens:none;-webkit-hyphens:none;text-indent:1.3em;margin-bottom:.95em}.text p.first::first-letter{font-size:2.8em}.pager{grid-template-columns:1fr}.pager .next{text-align:left}.toc ol,.cards{grid-template-columns:1fr}.qblock{padding:1rem 1.05rem}}
@media print{.top,.progress,.pager,.chjump,#bm,.ch-actions,.filter-bar,.back-read,.ch-meta,.chjump,.back-top,.mine,.cta,.chips{display:none!important}body{background:#fff!important;color:#000!important;font-size:12pt}.reader,.wide,.home{max-width:none;padding:0}.text p{color:#000}.qblock,.motif,.cards li{background:#fff;border-color:#ccc;break-inside:avoid}a{color:#000;text-decoration:none}}
`;

const HEAD_BOOT = `(function(){try{var t=localStorage.getItem('siddhartha:theme');if(!t){t=(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'night':'paper'}if(['paper','sepia','night'].indexOf(t)<0)t='paper';document.documentElement.setAttribute('data-theme',t);var f=localStorage.getItem('siddhartha:fs');if(f!==null)document.documentElement.setAttribute('data-fs',f);}catch(e){document.documentElement.setAttribute('data-theme','paper')}})();`;

const APP_JS = `(function(){
"use strict";
var KEY="siddhartha:";
var root=document.documentElement;
function get(k,d){try{var v=localStorage.getItem(KEY+k);return v===null?d:v}catch(e){return d}}
function set(k,v){try{localStorage.setItem(KEY+k,v)}catch(e){}}
function readJSON(k,d){try{var raw=get(k,"");return raw?JSON.parse(raw):d}catch(e){return d}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function setTheme(t){
 root.setAttribute("data-theme",t);set("theme",t);
 var bs=document.querySelectorAll("[data-set-theme]");
 for(var i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].getAttribute("data-set-theme")===t?"true":"false");
 var meta=document.querySelector('meta[name="theme-color"]');
 var bg=getComputedStyle(document.body).backgroundColor;
 if(meta)meta.setAttribute("content",bg);
}
setTheme(root.getAttribute("data-theme")||"paper");
var tbs=document.querySelectorAll("[data-set-theme]");
for(var i=0;i<tbs.length;i++){tbs[i].addEventListener("click",function(e){setTheme(e.currentTarget.getAttribute("data-set-theme"));});}
var FSV=["0","1","2","3","4"];
function fs(d){
 var cur=root.getAttribute("data-fs");var idx=FSV.indexOf(cur);if(idx<0)idx=2;
 idx=Math.max(0,Math.min(4,idx+d));
 root.setAttribute("data-fs",FSV[idx]);set("fs",FSV[idx]);
}
var up=document.getElementById("fs-up"),dn=document.getElementById("fs-down");
if(up)up.addEventListener("click",function(){fs(1)});
if(dn)dn.addEventListener("click",function(){fs(-1)});
// Высота липкой шапки для корректных переходов по якорям
var topBar=document.querySelector(".top");
function syncHdr(){
 if(!topBar)return;
 var h=Math.round(topBar.getBoundingClientRect().height);
 root.style.setProperty("--hdr-h",h+"px");
 var fb=document.querySelector(".filter-bar");
 var extra=fb?Math.round(fb.getBoundingClientRect().height)+16:20;
 root.style.scrollPaddingTop=(h+extra)+"px";
}
syncHdr();
if(window.ResizeObserver&&topBar){try{new ResizeObserver(syncHdr).observe(topBar)}catch(e){}}
window.addEventListener("resize",syncHdr,{passive:true});
// Метки «Прочитано» и прогресс в заголовке статуса на странице чтения
function pos(){
 var h=document.documentElement,max=h.scrollHeight-h.clientHeight;
 return max>0?Math.min(1,Math.max(0,(window.pageYOffset||h.scrollTop||0)/max)):0;
}
var body=document.body,slug=body.getAttribute("data-slug"),title=body.getAttribute("data-title");
var CHAPTERS=[{"slug":"syn-bramina.html"},{"slug":"u-shramanov.html"},{"slug":"gotama.html"},{"slug":"probuzhdenie.html"},{"slug":"kamala.html"},{"slug":"sredi-lyudej.html"},{"slug":"samsara.html"},{"slug":"u-reki.html"},{"slug":"perevozchik.html"},{"slug":"syn.html"},{"slug":"om.html"},{"slug":"govinda.html"}];
function isChapter(sl){for(var i=0;i<CHAPTERS.length;i++)if(CHAPTERS[i].slug===sl)return true;return false}
var bar=document.getElementById("bar"),tick=false,currentPos=0;
function markDone(){
 if(!slug||!isChapter(slug))return;
 var done=readJSON("done",{});var changed=false;
 if(currentPos>=0.88&&!done[slug]){done[slug]=true;set("done",JSON.stringify(done));paintDone();}
 if(currentPos>=0.05){
  var v=readJSON("visited",{});if(!v[slug]){v[slug]=true;set("visited",JSON.stringify(v));}
 }
}
function paintDone(){
 if(!slug)return;
 var done=readJSON("done",{}),f=document.getElementById("done-flag");
 if(f)f.hidden=!done[slug];
}
function onScroll(){
 if(tick)return;tick=true;
 requestAnimationFrame(function(){
  tick=false;currentPos=pos();
  if(bar)bar.style.width=(currentPos*100).toFixed(2)+"%";
  if(slug){
   set("last",JSON.stringify({slug:slug,title:title,pos:+currentPos.toFixed(3),t:Date.now()}));
   markDone();
  }
 });
}
window.addEventListener("scroll",onScroll,{passive:true});
window.addEventListener("resize",onScroll,{passive:true});
window.addEventListener("pagehide",function(){if(slug&&currentPos>0)set("last",JSON.stringify({slug:slug,title:title,pos:+currentPos.toFixed(3),t:Date.now()}));});
onScroll();paintDone();
// Переход по ссылке #pos=0.43
var m=location.hash.match(/^#pos=([0-9.]+)/);
if(m){
 var restore=function(){var h=document.documentElement;window.scrollTo(0,Math.max(0,h.scrollHeight-h.clientHeight)*parseFloat(m[1]));};
 window.addEventListener("load",function(){setTimeout(restore,20);setTimeout(restore,220);});
}
// Закладки
var bm=document.getElementById("bm");
function paintBm(){
 if(!bm)return;
 var all=readJSON("bm",{}),on=!!all[slug];
 bm.setAttribute("aria-pressed",on?"true":"false");
 var lbl=bm.querySelector("span");if(lbl)lbl.textContent=on?"Закладка стоит":"Закладка";
}
if(bm){
 paintBm();
 bm.addEventListener("click",function(){
  var all=readJSON("bm",{});
  if(all[slug]){delete all[slug];}else{all[slug]={title:title,pos:+pos().toFixed(3),t:Date.now()};}
  set("bm",JSON.stringify(all));paintBm();
 });
}
// Возврат к чтению со справочных страниц
var backRead=document.getElementById("back-read");
if(backRead){
 var ref="";
 try{ref=document.referrer||""}catch(e){}
 var ourPages=["index.html","syn-bramina.html","u-shramanov.html","gotama.html","probuzhdenie.html","kamala.html","sredi-lyudej.html","samsara.html","u-reki.html","perevozchik.html","syn.html","om.html","govinda.html"];
 for(var r=0;r<ourPages.length;r++){
  if(ref&&(ref.lastIndexOf(ourPages[r])===ref.length-ourPages[r].length||ref.indexOf("/"+ourPages[r]+"#")>=0)){backRead.hidden=false;backRead.href=ourPages[r];backRead.textContent="← Вернуться к прочитанной странице";break;}
 }
 if(ref){try{if(history.length>1)backRead.addEventListener("click",function(ev){ev.preventDefault();history.back();});}catch(e){}}
}
// Фильтры на главной и в справочниках
var chips=document.querySelectorAll("[data-filter]");
for(var c=0;c<chips.length;c++){
 chips[c].addEventListener("click",function(e){
  var f=e.currentTarget.getAttribute("data-filter");
  var scope=e.currentTarget.getAttribute("data-scope")||"toc";
  var allCh=document.querySelectorAll('[data-filter][data-scope="'+scope+'"]');
  for(var a=0;a<allCh.length;a++)allCh[a].setAttribute("aria-pressed",allCh[a]===e.currentTarget?"true":"false");
  if(scope==="toc"){
   var gs=document.querySelectorAll(".toc-group[data-group]");
   for(var g=0;g<gs.length;g++)gs[g].hidden=!(f==="all"||gs[g].getAttribute("data-group")===f);
  }else{
   var items=document.querySelectorAll("[data-cat]");
   for(var k=0;k<items.length;k++){
    var cat=items[k].getAttribute("data-cat")||"";
    items[k].hidden=!(f==="all"||cat===f||(cat.indexOf(f+" ")===0));
   }
   var groups=document.querySelectorAll("[data-ref-group]");
   for(var j=0;j<groups.length;j++){
    var vis=groups[j].querySelectorAll("[data-cat]:not([hidden])");
    groups[j].hidden=vis.length===0;
   }
  }
 });
}
// Главная страница: продолжение, закладки, статистика
if(body.classList.contains("page-home")){
 var last=readJSON("last",null),done=readJSON("done",{}),bmAll=readJSON("bm",{});
 var rs=document.getElementById("resume-card");
 if(last&&last.slug){
  var isKnown=false;for(var q=0;q<CHAPTERS.length;q++)if(CHAPTERS[q].slug===last.slug)isKnown=true;
  if(isKnown&&rs){
   rs.hidden=false;
   var u=Math.round((last.pos||0)*100);
   var rTitle=document.getElementById("resume-title");
   var rLink=document.getElementById("resume-link");
   if(rTitle)rTitle.textContent=last.title||"Продолжить чтение";
   if(rLink){rLink.href=esc(last.slug)+"#pos="+(last.pos||0);rLink.innerHTML="Продолжить чтение →";}
   var rPct=document.getElementById("resume-pct");if(rPct)rPct.textContent="Остановились примерно на "+u+"% страницы.";
  }
 }
 // Сетка 12 глав прогресса
 var dots=document.getElementById("ch-dots");
 var doneCount=0;for(var d=0;d<CHAPTERS.length;d++)if(done[CHAPTERS[d].slug])doneCount++;
 var mine=document.getElementById("mine");
 var bmKeys=Object.keys(bmAll);
 if(dots){
  dots.innerHTML="";
  CHAPTERS.forEach(function(ch,ix){
   var a=document.createElement("a");a.href=ch.slug;a.className="dot"+(done[ch.slug]?" is-done":"");a.textContent=String(ix+1);
   a.title="Глава "+(ix+1);dots.appendChild(a);
  });
  var dc=document.getElementById("done-count");if(dc)dc.textContent=String(doneCount);
 }
 if(mine&&(doneCount>0||bmKeys.length>0)){
  mine.hidden=false;
  var ul=document.getElementById("bm-list");
  if(ul){
   ul.innerHTML="";
   bmKeys.sort(function(a,b){return(bmAll[b].t||0)-(bmAll[a].t||0);});
   bmKeys.forEach(function(k){
    var li=document.createElement("li");
    li.innerHTML='<div><a href="'+esc(k)+"#pos="+(bmAll[k].pos||0)+'">'+esc(bmAll[k].title)+'</a><span class="pct">'+Math.round((bmAll[k].pos||0)*100)+'% страницы</span></div><button type="button" class="link-quiet" data-del="'+esc(k)+'">Убрать</button>';
    ul.appendChild(li);
   });
  }
  var bmH=document.getElementById("bm-h");if(bmH)bmH.hidden=bmKeys.length===0;
 }
 if(ul)ul.addEventListener("click",function(e){
  var k=e.target.getAttribute("data-del");if(!k)return;
  var all=readJSON("bm",{});delete all[k];set("bm",JSON.stringify(all));
  location.reload();
 });
 var resetBtn=document.getElementById("reset-progress");
 if(resetBtn){
  resetBtn.addEventListener("click",function(){
   if(resetBtn.getAttribute("data-confirm")==="1"){
    set("done","{}");set("visited","{}");set("last","");
    location.reload();
   }else{
    resetBtn.setAttribute("data-confirm","1");resetBtn.textContent="Нажмите ещё раз, чтобы подтвердить";
   }
  });
 }
 // Подсветка прочитанных в оглавлении
 var lis=document.querySelectorAll(".toc li[data-slug]");
 for(var L=0;L<lis.length;L++){
  var s=lis[L].getAttribute("data-slug"),st=lis[L].querySelector(".st"),link=lis[L].querySelector("a");
  if(done[s]&&st){st.textContent="прочитано";st.classList.add("done");if(link)link.classList.add("is-done");}
 }
}
// Стрелки влево и вправо для перехода между главами
document.addEventListener("keydown",function(e){
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 var t=e.target&&e.target.tagName;if(t==="INPUT"||t==="TEXTAREA"||t==="SELECT")return;
 var rel=e.key==="ArrowRight"?"next":(e.key==="ArrowLeft"?"prev":null);
 if(!rel)return;
 var a=document.querySelector('.pager a[rel="'+rel+'"]');
 if(a){e.preventDefault();window.location.href=a.getAttribute("href");}
});
})();`;

export function brandSVG() {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8c3-3 5 3 8 0s5 3 8 0"/><path d="M4 13c3-3 5 3 8 0s5 3 8 0"/><path d="M7 18c3-3 5 3 10 0"/></svg>`;
}

export function bookmarkSVG() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>`;
}

export function headerHTML(active = "") {
  const links = [
    { key: "toc", href: "index.html", label: "Оглавление" },
    { key: "read", href: "syn-bramina.html", label: "Читать с начала" },
    { key: "people", href: "personazhi.html", label: "Герои и места" },
    { key: "terms", href: "slovar.html", label: "Словарь понятий" },
    { key: "about", href: "o-knige.html", label: "О книге" },
  ];
  const nav = links.map((l) => `<a href="${l.href}"${active === l.key ? ' aria-current="page"' : ""}>${l.label}</a>`).join(" ");
  return `<div class="progress" aria-hidden="true"><span id="bar"></span></div>
<header class="top">
  <div class="top-in">
    <a class="brand" href="index.html">${brandSVG()}<span>Сиддхартха</span><small>Герман Гессе</small></a>
    <nav class="links" aria-label="Разделы книги">${nav}</nav>
    <div class="tools">
      <div class="seg" role="group" aria-label="Тема оформления">
        <button type="button" data-set-theme="paper" aria-pressed="true">Бумага</button>
        <button type="button" data-set-theme="sepia" aria-pressed="false">Сепия</button>
        <button type="button" data-set-theme="night" aria-pressed="false">Ночь</button>
      </div>
      <div class="seg" role="group" aria-label="Размер шрифта">
        <button type="button" id="fs-down" aria-label="Уменьшить шрифт">А−</button>
        <button type="button" id="fs-up" aria-label="Увеличить шрифт">А+</button>
      </div>
    </div>
  </div>
</header>`;
}

export function footerHTML(wide = false) {
  return `<footer class="foot${wide ? " wide" : ""}">
  <p>«Сиддхартха» (<i>Siddhartha. Eine indische Dichtung</i>) — Герман Гессе, 1922. Издание для неспешного чтения и перечитывания: двенадцать страниц по главам повести, словарь героев и понятий и история текста.</p>
  <p>Страницы содержат авторский литературный пересказ и комментарии — они сопровождают чтение, но не заменяют полный текст книги и не воспроизводят дословно ни немецкое произведение, ни конкретный русский перевод. Тема, размер шрифта, прогресс и закладки сохраняются в вашем браузере и работают без подключения к сети.</p>
  <p>Разделы: <a href="index.html">оглавление</a> · <a href="syn-bramina.html">начало чтения</a> · <a href="personazhi.html">герои и места</a> · <a href="slovar.html">словарь понятий</a> · <a href="o-knige.html">о книге</a></p>
</footer>`;
}

export function shell({ title, description, bodyClass, slug, dataTitle, active, content, footerWide = false }) {
  const slugAttrs = slug ? ` data-slug="${slug}"` : "";
  const dtAttrs = dataTitle ? ` data-title="${dataTitle}"` : "";
  const desc = (description || title).replace(/"/g, "&quot;");
  return `<!DOCTYPE html>
<html lang="ru" data-theme="paper">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${desc}">
<meta name="theme-color" content="#f5efe2">
<title>${title}</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='30' fill='%23f5efe2'/%3E%3Ccircle cx='32' cy='26' r='11' fill='%23d5942e'/%3E%3Cpath d='M8 40q12-8 24 0t24 0v10q-12-8-24 0t-24 0z' fill='%232b676b'/%3E%3C/svg%3E">
<script>${HEAD_BOOT}</script>
<style>${CSS}</style>
</head>
<body class="${bodyClass}"${slugAttrs}${dtAttrs}>
${headerHTML(active)}
${content}
${footerHTML(footerWide)}
<script>${APP_JS}</script>
</body>
</html>`;
}

export function heroArtSVG() {
  return `<figure class="art">
  <div class="art-box">
  <svg viewBox="0 0 480 410" role="img" aria-labelledby="hero-art-t" xmlns="http://www.w3.org/2000/svg">
    <title id="hero-art-t">Река и перевозчик: солнце над водой, склоняющееся дерево на берегу и лодка с шестом</title>
    <defs>
      <linearGradient id="sky-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" style="stop-color:var(--sky-top)"/>
        <stop offset="100%" style="stop-color:var(--sky-bot)"/>
      </linearGradient>
      <linearGradient id="wat-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" style="stop-color:var(--water)"/>
        <stop offset="100%" style="stop-color:var(--water-d)"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="480" height="410" fill="url(#sky-g)"/>
    <!-- солнце / луна и мягкие кольца -->
    <circle cx="318" cy="116" r="76" fill="none" stroke="var(--sun)" stroke-opacity=".16" stroke-width="1.5"/>
    <circle cx="318" cy="116" r="54" fill="none" stroke="var(--sun)" stroke-opacity=".25" stroke-width="1.5"/>
    <circle cx="318" cy="116" r="35" fill="var(--sun)" opacity=".92"/>
    <!-- далёкие холмы и заросли пальм -->
    <path d="M0 176 C60 152 118 158 180 170 C242 182 292 160 356 164 C408 167 446 158 480 170 V236 H0Z" fill="var(--hill)"/>
    <path d="M0 198 C72 184 140 194 214 192 C290 190 360 184 480 198 V252 H0Z" fill="var(--hill2)"/>
    <g fill="var(--hill2)" opacity=".75">
      <path d="M410 166 v-22 h2 v22 z"/><path d="M411 145 q-12-9-20-2 q11-2 20 2z"/><path d="M411 145 q12-9 20-2 q-11-2-20 2z"/><path d="M411 145 q-4-13-12-13 q8 4 12 13z"/>
      <path d="M432 168 v-16 h2 v16 z"/><path d="M433 153 q-10-7-16-1 q9-2 16 1z"/><path d="M433 153 q10-7 16-1 q-9-2-16 1z"/>
    </g>
    <!-- широкая река -->
    <path d="M0 224 C100 214 260 220 480 226 V410 H0Z" fill="url(#wat-g)"/>
    <path d="M296 154 h44 M290 168 h56 M283 182 h70 M272 196 h92" stroke="var(--sun)" stroke-width="3" stroke-linecap="round" opacity=".45"/>
    <!-- солнечная дорожка на воде -->
    <g stroke="var(--sun)" stroke-linecap="round" opacity=".5">
      <path d="M286 234 h64" stroke-width="3"/><path d="M276 248 h84" stroke-width="3"/><path d="M296 264 h52" stroke-width="2.6"/>
      <path d="M268 282 h96" stroke-width="2.6"/><path d="M284 300 h60" stroke-width="2.4"/>
    </g>
    <!-- водные волны -->
    <g fill="none" stroke="var(--ripple)" stroke-linecap="round" opacity=".72">
      <path d="M22 246 q18-5 36 0 t36 0" stroke-width="2"/>
      <path d="M128 236 q14-4 28 0 t28 0" stroke-width="1.8"/>
      <path d="M52 276 q22-6 44 0 t44 0" stroke-width="2.2"/>
      <path d="M386 258 q18-5 36 0 t36 0" stroke-width="2"/>
      <path d="M366 316 q24-6 48 0 t38 0" stroke-width="2.2"/>
      <path d="M196 336 q26-7 52 0 t52 0" stroke-width="2.4"/>
      <path d="M42 344 q22-6 44 0 t44 0" stroke-width="2.2"/>
      <path d="M284 362 q20-5 40 0 t40 0" stroke-width="2"/>
    </g>
    <!-- берег слева и наклонённая над водой кокосовая пальма -->
    <path d="M0 196 C58 196 112 214 132 242 C102 260 70 292 44 336 L0 352 Z" fill="var(--bank)"/>
    <path d="M0 232 C50 236 96 248 118 258 C88 284 62 316 36 356 L0 368 Z" fill="var(--leaf)" opacity=".35"/>
    <!-- ствол пальмы, изогнутый к реке -->
    <path d="M48 224 C54 168 74 104 152 62 L158 69 C88 112 72 172 64 228 Z" fill="var(--trunk)"/>
    <!-- крона пальмы -->
    <g fill="var(--leaf)">
      <path d="M155 64 C118 38 86 44 58 70 C92 58 124 58 155 64 Z"/>
      <path d="M156 62 C136 24 104 16 76 26 C112 32 136 48 156 62 Z"/>
      <path d="M158 62 C170 24 204 14 238 24 C200 32 178 46 158 62 Z"/>
      <path d="M159 65 C202 40 244 48 274 76 C232 60 194 60 159 65 Z"/>
      <path d="M158 67 C196 70 222 92 234 122 C204 96 180 82 158 67 Z"/>
      <path d="M154 68 C130 78 112 102 108 128 C126 100 140 84 154 68 Z"/>
    </g>
    <g fill="var(--leaf-d)">
      <circle cx="151" cy="69" r="5"/><circle cx="162" cy="70" r="5"/><circle cx="157" cy="76" r="4.5"/>
    </g>
    <!-- баньян / смоковница на дальнем левом берегу -->
    <g fill="var(--leaf-d)" opacity=".7">
      <ellipse cx="46" cy="168" rx="44" ry="26"/>
      <ellipse cx="80" cy="178" rx="30" ry="20"/>
      <ellipse cx="22" cy="182" rx="28" ry="20"/>
      <path d="M48 188 h7 l-2 38 h-4z"/>
    </g>
    <!-- лодка перевозчика -->
    <g>
      <!-- отражение лодки -->
      <path d="M222 328 q70 12 146 0 l-18 10 q-54 6-110 0 z" fill="var(--water-d)" opacity=".55"/>
      <!-- корпус лодки -->
      <path d="M198 300 C226 312 336 314 378 292 L366 322 C328 336 244 334 214 322 Z" fill="var(--figure)"/>
      <path d="M198 300 C236 308 334 308 378 292 L372 300 C330 314 236 314 202 306 Z" fill="var(--trunk)"/>
      <!-- пассажир, сидящий на корме -->
      <circle cx="238" cy="273" r="8" fill="var(--figure)"/>
      <path d="M226 286 q12-10 24 0 l6 16 h-36 z" fill="var(--figure)"/>
      <!-- перевозчик стоит у кормы с шестом -->
      <circle cx="336" cy="240" r="9.5" fill="var(--figure)"/>
      <path d="M327 252 C321 270 320 284 322 299 L347 299 C349 282 346 266 344 252 C339 248 332 248 327 252 Z" fill="var(--figure)"/>
      <path d="M340 258 C348 262 356 258 362 252 L359 248 C352 253 346 253 341 250 Z" fill="var(--figure)"/>
      <path d="M368 214 L346 344" stroke="var(--figure)" stroke-width="3.4" stroke-linecap="round"/>
    </g>
    <!-- птицы в небе -->
    <g fill="none" stroke="var(--figure)" stroke-width="1.8" stroke-linecap="round" opacity=".7">
      <path d="M206 84 q7-7 14 0 q7-7 14 0"/>
      <path d="M234 70 q5-5 10 0 q5-5 10 0"/>
      <path d="M222 104 q4-4 8 0 q4-4 8 0"/>
    </g>
    <!-- камыши на переднем плане справа и слева -->
    <g fill="none" stroke="var(--leaf-d)" stroke-width="2.2" stroke-linecap="round">
      <path d="M28 404 q4-44 14-72"/><path d="M44 408 q0-40 -4-62"/><path d="M58 410 q6-30 18-52"/>
      <path d="M452 410 q-2-38 -12-64"/><path d="M466 410 q-6-28 -18-46"/>
    </g>
    <g fill="var(--trunk)">
      <ellipse cx="43" cy="330" rx="3.2" ry="9"/>
      <ellipse cx="40" cy="344" rx="3" ry="8"/>
      <ellipse cx="440" cy="345" rx="3.2" ry="9"/>
    </g>
  </svg>
  </div>
  <figcaption>Река, лодка и молчание перевозчика — главные учителя героя</figcaption>
</figure>`;
}
