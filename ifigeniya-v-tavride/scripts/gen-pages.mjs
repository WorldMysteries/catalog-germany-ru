/* Генератор автономных страниц издания «Ифигения в Тавриде».
   Источник данных: src/data/edition.json
   Выход: public/*.html — чистый HTML + встроенный CSS + чистый JS.
   Запуск: node scripts/gen-pages.mjs */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "src/data/edition.json"), "utf8"));
const { meta, acts, characters, quotes, glossary, aboutPlay, goethe, timeline, facts, analysis } = data;

const outDir = join(root, "public");
mkdirSync(outDir, { recursive: true });

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const IMG = { hero: "images/hero.jpg", ifigenia: "images/ifigenia.jpg", ship: "images/ship.jpg", goethe: "images/goethe.jpg" };
const img = (a) => IMG[a] || IMG.hero;
const sceneLabel = (id) => {
  const [a, n] = id.split("-");
  return `Акт ${acts[Number(a) - 1].roman}, яв. ${n}`;
};

/* ---------------- shared CSS ---------------- */
const CSS = `
:root{--gold:#a67c2e;--gold-bright:#c9a24b}
[data-theme="paper"]{--bg:#f6f1e6;--ink:#221d15;--ink-soft:#4a4232;--ink-faint:#8a7f68;--card:#fbf7ec;--line:#ddd0b4;--deep:#efe7d4;--quote:#f1e9d2}
[data-theme="sepia"]{--bg:#ece1c6;--ink:#3d331d;--ink-soft:#5c4e2e;--ink-faint:#8b7a52;--card:#f3ead2;--line:#cfbb8d;--deep:#e2d3ac;--quote:#e8dcb8}
[data-theme="ink"]{--bg:#17130d;--ink:#e6dcc2;--ink-soft:#c3b78f;--ink-faint:#9a8f6e;--card:#1f1a11;--line:#3a3220;--deep:#241d12;--quote:#221b0f}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:"PT Serif",Georgia,serif;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased;transition:background .35s,color .35s}
.display{font-family:"Cormorant Garamond",Georgia,serif;letter-spacing:.01em}
.ui{font-family:"PT Sans",Segoe UI,sans-serif}
.small-caps{font-family:"PT Sans",Segoe UI,sans-serif;text-transform:uppercase;letter-spacing:.22em;font-size:.68rem;font-weight:700}
a{color:inherit}
.wrap{max-width:1280px;margin:0 auto;padding:0 16px}
@media(min-width:640px){.wrap{padding:0 24px}}
@media(min-width:1024px){.wrap{padding:0 40px}}
#progress{position:fixed;top:0;left:0;height:4px;width:0;background:var(--gold);z-index:70}
header.site{position:fixed;inset:0 0 auto 0;z-index:60;border-bottom:1px solid transparent;background:rgba(0,0,0,0)}
header.site.scrolled{border-color:var(--line);background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(10px)}
.header-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 0}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none}
.brand .mark{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border:1px solid var(--gold);border-radius:50%;color:var(--gold);font-family:"Cormorant Garamond",serif;font-size:22px;font-weight:700}
.brand b{display:block;font-family:"Cormorant Garamond",serif;font-size:20px;line-height:1.1}
.brand small{display:block;font-family:"PT Sans",sans-serif;font-size:10px;letter-spacing:.28em;text-transform:uppercase;color:var(--ink-faint)}
nav.main{display:none;align-items:center;gap:22px}
@media(min-width:1024px){nav.main{display:flex}}
nav.main a{text-decoration:none;font-family:"PT Sans",sans-serif;font-size:13px;letter-spacing:.04em;color:var(--ink-soft);border-bottom:1px solid transparent;padding-bottom:3px}
nav.main a:hover,nav.main a.active{color:var(--gold);border-color:var(--gold)}
.burger{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:999px;padding:8px 14px;background:transparent;color:var(--ink);font-family:"PT Sans",sans-serif;font-size:12px;text-transform:uppercase;letter-spacing:.12em;cursor:pointer}
@media(min-width:1024px){.burger{display:none}}
.mobile-nav{display:none;border-top:1px solid var(--line);background:var(--bg);padding:12px 16px}
.mobile-nav.open{display:block}
.mobile-nav a{display:block;padding:11px 12px;border-radius:10px;text-decoration:none}
.mobile-nav a:hover{background:var(--deep)}
main{padding-top:64px}
footer.site{border-top:1px solid var(--line);background:var(--deep);margin-top:64px}
.footer-grid{display:grid;gap:36px;padding:48px 0}
@media(min-width:768px){.footer-grid{grid-template-columns:1.4fr 1fr 1fr 1.3fr}}
footer.site h4{margin:0 0 14px;color:var(--gold)}
footer.site ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}
footer.site a{text-decoration:none}
footer.site a:hover{color:var(--gold)}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{font-family:"PT Sans",sans-serif;font-size:11px;letter-spacing:.08em;text-transform:uppercase;border:1px solid var(--line);border-radius:999px;padding:6px 12px;background:var(--card);color:var(--ink-soft)}
.chip.gold{border-color:color-mix(in srgb,var(--gold) 55%,transparent);color:var(--gold)}
.hero{position:relative;overflow:hidden}
.hero img.cover{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hero .shade{position:absolute;inset:0;background:rgba(0,0,0,.5)}
.hero .inner{position:relative;z-index:2;min-height:520px;display:flex;flex-direction:column;justify-content:flex-end;padding:40px 0 56px;color:#fbf6e9}
.hero h1{font-size:clamp(44px,8vw,88px);line-height:.95;margin:12px 0 0;font-weight:600}
.hero .kicker{font-family:"PT Sans",sans-serif;text-transform:uppercase;letter-spacing:.22em;font-size:.72rem;font-weight:700;color:#e8d9a8}
.hero p.lead{max-width:620px;font-size:19px;line-height:1.6;color:#efe6cf}
.hero-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.btn{display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:12px 24px;font-weight:700;text-decoration:none;cursor:pointer;border:1px solid transparent;font-family:"PT Serif",Georgia,serif;font-size:15px}
.btn.gold{background:var(--gold-bright);color:#221d15}
.btn.gold:hover{background:#d8b25e}
.btn.ghost{border-color:rgba(232,217,168,.7);color:#fbf6e9}
.btn.ghost:hover{background:rgba(255,255,255,.1)}
.btn.line{border-color:var(--line);background:var(--card);color:var(--ink)}
.btn.line:hover{border-color:var(--gold);color:var(--gold)}
.btn.dark{background:#221d15;color:#f2ead2}
section.block{padding:56px 0}
@media(min-width:1024px){section.block{padding:72px 0}}
section.block.tint{border-top:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--deep)}
h2.display{font-size:clamp(32px,4vw,48px);line-height:1.08;margin:10px 0 0;font-weight:600}
.reader-text{text-align:justify;hyphens:auto;line-height:1.85;font-size:17px}
.reader-text p+p{margin-top:1em}
.reader-text .drop::first-letter{font-family:"Cormorant Garamond",serif;font-weight:600;font-size:3.4em;line-height:.85;float:left;padding-right:.12em;padding-top:.08em;color:var(--gold)}
.grid-2{display:grid;gap:40px}
@media(min-width:1024px){.grid-2{grid-template-columns:1fr 1fr;align-items:center}}
.grid-3{display:grid;gap:20px}
@media(min-width:768px){.grid-3{grid-template-columns:1fr 1fr}}
@media(min-width:1280px){.grid-3{grid-template-columns:repeat(3,1fr)}}
.card{border:1px solid var(--line);background:var(--card);border-radius:18px;overflow:hidden;text-decoration:none;display:block;transition:transform .3s,box-shadow .3s}
.card:hover{transform:translateY(-4px);box-shadow:0 18px 40px -18px rgba(60,48,20,.35)}
.card .thumb{position:relative;height:176px;overflow:hidden}
.card .thumb img{width:100%;height:100%;object-fit:cover}
.card .thumb .shade{position:absolute;inset:0;background:rgba(0,0,0,.35)}
.card .thumb .num{position:absolute;left:20px;bottom:6px;font-family:"Cormorant Garamond",serif;font-size:60px;font-weight:700;color:rgba(251,246,233,.92)}
.card .thumb .badge{position:absolute;right:16px;top:14px;border-radius:999px;background:rgba(0,0,0,.45);color:#f2ead2;font-family:"PT Sans",sans-serif;font-size:12px;padding:4px 12px;backdrop-filter:blur(4px)}
.card .body{padding:20px}
.card .body h3{font-family:"Cormorant Garamond",serif;font-size:26px;margin:0;line-height:1.1}
.card .body .motto{font-style:italic;color:var(--gold);margin:4px 0 10px}
.card .body p{font-size:14px;line-height:1.6;color:var(--ink-soft);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.card .read{margin-top:14px;display:inline-flex;gap:6px;align-items:center;color:var(--gold);font-weight:700;font-size:14px}
.quote-card{border:1px solid var(--line);background:var(--card);border-radius:18px;padding:26px}
.quote-card blockquote{font-family:"Cormorant Garamond",serif;font-size:26px;font-style:italic;line-height:1.3;margin:12px 0 0}
.quote-card figcaption{font-family:"PT Sans",sans-serif;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--ink-faint);margin-top:14px}
.quote-card p.note{font-size:14px;line-height:1.6;color:var(--ink-soft)}
.feature{border:1px solid var(--line);background:var(--card);border-radius:18px;padding:24px}
.feature .icon{width:44px;height:44px;border-radius:50%;background:var(--quote);color:var(--gold);display:flex;align-items:center;justify-content:center;font-family:"Cormorant Garamond",serif;font-size:22px;font-weight:700}
.feature h3{font-family:"Cormorant Garamond",serif;font-size:22px;margin:14px 0 6px}
.feature p{font-size:14px;line-height:1.6;color:var(--ink-soft);margin:0}
.stat{border:1px solid var(--line);background:var(--card);border-radius:14px;padding:16px}
.stat b{display:block;font-family:"Cormorant Garamond",serif;font-size:32px;color:var(--gold);line-height:1}
.stat span{display:block;font-family:"PT Sans",sans-serif;font-size:12px;color:var(--ink-soft);margin-top:6px;line-height:1.4}
.figure{position:relative}
.figure img{width:100%;height:520px;object-fit:cover;border-radius:18px;border:1px solid var(--line);display:block}
.figure figcaption{position:absolute;left:16px;right:16px;bottom:16px;border-radius:12px;background:rgba(0,0,0,.55);color:#f2ead2;padding:12px 16px;font-size:14px;backdrop-filter:blur(4px)}
.controls{position:sticky;top:64px;z-index:40;background:color-mix(in srgb,var(--bg) 95%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.controls .row{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:12px 0}
.seg{display:flex;align-items:center;gap:2px;border:1px solid var(--line);border-radius:999px;padding:4px}
.seg button{border:0;background:transparent;font-family:"PT Sans",sans-serif;font-size:12px;font-weight:700;padding:7px 12px;border-radius:999px;cursor:pointer;color:var(--ink-soft)}
.seg button.on{background:var(--gold);color:#221d15}
.seg .val{min-width:40px;text-align:center;font-family:"PT Sans",sans-serif;font-size:12px;font-weight:700}
.search{position:relative;flex:1;min-width:200px}
.search input{width:100%;border:1px solid var(--line);background:var(--card);border-radius:999px;padding:11px 16px 11px 40px;font-family:"PT Sans",sans-serif;font-size:14px;color:var(--ink);outline:none}
.search input:focus{border-color:var(--gold)}
.search::before{content:"⌕";position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--ink-faint);font-size:20px}
.search-hits{color:var(--gold)}
.layout{display:grid;gap:48px;padding:36px 0 56px}
@media(min-width:1024px){.layout{grid-template-columns:260px 1fr}}
aside.toc{position:sticky;top:170px;align-self:start}
aside.toc ol{list-style:none;margin:16px 0 0;padding:0;border-left:1px solid var(--line)}
aside.toc a{display:flex;gap:12px;align-items:baseline;padding:10px 0 10px 16px;border-left:2px solid transparent;text-decoration:none;color:var(--ink-faint)}
aside.toc a.on{border-color:var(--gold);color:var(--ink)}
aside.toc a .n{font-family:"Cormorant Garamond",serif;font-size:19px;font-weight:700;color:var(--gold)}
aside.toc a span:last-child{font-size:14px;line-height:1.35}
.scene{border-bottom:1px solid var(--line);padding:44px 0;scroll-margin-top:170px}
.scene:first-child{padding-top:8px}
.scene-head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;align-items:flex-start}
.scene-head .kicker{font-family:"PT Sans",sans-serif;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--gold);font-weight:700}
.scene-head h2{font-family:"Cormorant Garamond",serif;font-size:clamp(28px,3.6vw,40px);margin:4px 0 6px;line-height:1.1}
.scene-head .where{font-size:14px;color:var(--ink-faint)}
.bmk{font-family:"PT Sans",sans-serif;font-size:12px;font-weight:700;border:1px solid var(--line);background:var(--card);color:var(--ink-soft);border-radius:999px;padding:9px 14px;cursor:pointer}
.bmk.on{border-color:var(--gold);background:var(--gold);color:#221d15}
.dialogue{border-left:2px solid var(--gold);background:var(--quote);border-radius:0 14px 14px 0;padding:20px 24px;margin-top:30px}
.dialogue .dhead{font-family:"PT Sans",sans-serif;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--ink-faint)}
.dialogue .line{display:flex;flex-direction:column;gap:2px;margin-top:16px}
@media(min-width:640px){.dialogue .line{flex-direction:row;gap:20px}}
.dialogue .who{font-family:"PT Sans",sans-serif;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);flex:0 0 130px}
.dialogue p{font-style:italic;line-height:1.7;margin:0}
.note-box{margin-top:24px;border:1px dashed var(--line);background:var(--card);border-radius:14px;padding:16px;display:flex;gap:12px}
.note-box .q{font-family:"Cormorant Garamond",serif;font-size:24px;font-weight:700;color:var(--gold);line-height:1}
.note-box .cap{font-family:"PT Sans",sans-serif;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--ink-faint)}
.note-box p{margin:4px 0 0;font-size:14px;line-height:1.65;color:var(--ink-soft)}
.prevnext{display:grid;gap:16px;margin-top:48px}
@media(min-width:640px){.prevnext{grid-template-columns:1fr 1fr}}
.prevnext .pn{border:1px solid var(--line);background:var(--card);border-radius:18px;padding:22px;text-decoration:none;display:block}
.prevnext .pn.gold{border-color:var(--gold);background:var(--gold);color:#221d15}
.prevnext .pn small{font-family:"PT Sans",sans-serif;font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.75}
.prevnext .pn b{display:block;font-family:"Cormorant Garamond",serif;font-size:26px;margin-top:6px}
.timeline{position:relative;margin-top:32px}
.timeline::before{content:"";position:absolute;left:7px;top:4px;bottom:4px;width:1px;background:color-mix(in srgb,var(--gold) 60%,transparent)}
.timeline .tl{position:relative;padding-left:32px;margin-bottom:26px}
.timeline .tl::before{content:"";position:absolute;left:0;top:6px;width:15px;height:15px;border-radius:50%;border:2px solid var(--gold);background:var(--bg)}
.timeline .yr{font-family:"Cormorant Garamond",serif;font-size:26px;font-weight:700;color:var(--gold)}
.timeline p{margin:4px 0 0;color:var(--ink-soft);line-height:1.6;max-width:640px}
.gloss{border:1px solid var(--line);background:var(--card);border-radius:14px;padding:20px}
.gloss h3{font-family:"Cormorant Garamond",serif;font-size:21px;margin:0;color:var(--gold)}
.gloss p{margin:8px 0 0;font-size:14px;line-height:1.6;color:var(--ink-soft)}
.char-list{display:flex;gap:12px;overflow-x:auto;padding-bottom:8px}
@media(min-width:1024px){.char-list{flex-direction:column;overflow:visible}}
.char-btn{flex:0 0 260px;border:1px solid var(--line);background:var(--card);border-radius:16px;padding:16px;text-align:left;cursor:pointer;font:inherit;color:var(--ink)}
@media(min-width:1024px){.char-btn{flex:none;width:100%}}
.char-btn.on{border-color:var(--gold);background:var(--quote)}
.char-btn .top{display:flex;gap:12px;align-items:center}
.char-btn .avatar{width:44px;height:44px;border-radius:50%;border:1px solid var(--gold);color:var(--gold);display:flex;align-items:center;justify-content:center;font-family:"Cormorant Garamond",serif;font-size:21px;font-weight:700}
.char-btn b{font-family:"Cormorant Garamond",serif;font-size:21px;display:block;line-height:1.1}
.char-btn small{font-family:"PT Sans",sans-serif;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-faint)}
.char-btn i{display:block;margin-top:8px;font-size:14px;color:var(--ink-soft)}
.essay{border:1px solid var(--line);background:var(--card);border-radius:18px;padding:26px}
.essay h2{font-family:"Cormorant Garamond",serif;font-size:32px;margin:0 0 6px}
.essay .lead{font-family:"Cormorant Garamond",serif;font-size:20px;font-style:italic;line-height:1.5;color:var(--gold)}
mark{background:#c9a24b;color:#221d15;border-radius:2px;padding:0 1px}
#toTop{position:fixed;right:20px;bottom:20px;z-index:60;width:48px;height:48px;border-radius:50%;border:1px solid var(--gold);background:var(--card);color:var(--gold);font-size:20px;cursor:pointer;display:none;align-items:center;justify-content:center;box-shadow:0 10px 30px -12px rgba(60,48,20,.45)}
#toTop.show{display:flex}
.crumb{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-family:"PT Sans",sans-serif;font-size:13px;color:var(--ink-faint);margin-bottom:18px}
.crumb a{color:var(--ink-soft);text-decoration:none}
.crumb a:hover{color:var(--gold)}
.empty{border:1px dashed var(--line);border-radius:18px;padding:44px;text-align:center}
`;

/* ---------------- shared JS ---------------- */
const JS = `
(function(){
  var KEY="ifigenia-settings", BKEY="ifigenia-bookmarks";
  var DEF={theme:"paper",fontSize:18,lineHeight:1.85};
  var settings;
  try{ settings=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||"{}")); }catch(e){ settings=DEF; }
  var bookmarks;
  try{ bookmarks=JSON.parse(localStorage.getItem(BKEY)||"[]"); }catch(e){ bookmarks=[]; }
  function save(){ try{ localStorage.setItem(KEY,JSON.stringify(settings)); }catch(e){} }
  function apply(){
    document.documentElement.setAttribute("data-theme",settings.theme);
    document.querySelectorAll(".reader-text").forEach(function(el){
      el.style.fontSize=settings.fontSize+"px"; el.style.lineHeight=settings.lineHeight;
    });
    document.querySelectorAll(".dialogue p").forEach(function(el){
      el.style.fontSize=Math.max(15,settings.fontSize-1)+"px";
    });
    document.querySelectorAll("[data-theme-btn]").forEach(function(b){
      b.classList.toggle("on", b.getAttribute("data-theme-btn")===settings.theme);
    });
    document.querySelectorAll(".val-font").forEach(function(el){ el.textContent=settings.fontSize+" px"; });
    document.querySelectorAll(".val-lh").forEach(function(el){ el.textContent=settings.lineHeight.toFixed(1); });
  }
  document.addEventListener("click",function(e){
    var btn=e.target.closest("[data-action]");
    if(btn){
      var a=btn.getAttribute("data-action");
      if(a.indexOf("theme:")===0){ settings.theme=a.slice(6); }
      else if(a==="font+"){ settings.fontSize=Math.min(22,settings.fontSize+1); }
      else if(a==="font-"){ settings.fontSize=Math.max(16,settings.fontSize-1); }
      else if(a==="lh+"){ settings.lineHeight=Math.min(2.2,Math.round((settings.lineHeight+0.1)*10)/10); }
      else if(a==="lh-"){ settings.lineHeight=Math.max(1.6,Math.round((settings.lineHeight-0.1)*10)/10); }
      else if(a==="burger"){
        var nav=document.querySelector(".mobile-nav"); if(nav){ nav.classList.toggle("open"); }
        return;
      } else if(a==="top"){ window.scrollTo({top:0,behavior:"smooth"}); return; }
      save(); apply(); return;
    }
    var bmk=e.target.closest("[data-bookmark]");
    if(bmk){
      var id=bmk.getAttribute("data-bookmark");
      var idx=bookmarks.indexOf(id);
      if(idx>=0){ bookmarks.splice(idx,1); bmk.classList.remove("on"); bmk.textContent="Закладка"; }
      else { bookmarks.push(id); bmk.classList.add("on"); bmk.textContent="В закладках"; }
      try{ localStorage.setItem(BKEY,JSON.stringify(bookmarks)); }catch(err){}
    }
  });
  var search=document.querySelector("#q");
  if(search){
    search.addEventListener("input",function(){
      var q=search.value.trim().toLowerCase();
      document.querySelectorAll("article.scene").forEach(function(sc){
        var hit=!q||sc.textContent.toLowerCase().indexOf(q)>=0;
        sc.style.display=hit?"":"none";
      });
      var count=document.querySelector("#sceneCount");
      if(count){
        var visible=document.querySelectorAll("article.scene:not([style*='none'])").length;
        count.textContent="Показано: "+visible+" из "+document.querySelectorAll("article.scene").length;
      }
      document.querySelectorAll(".hit").forEach(function(m){ m.outerHTML=document.createTextNode(m.textContent); });
      if(q){
        var BS=String.fromCharCode(92);
        var escRe=q.split("").map(function(ch){ return ".+*?^$()|[]{}-".indexOf(ch)>=0 ? BS+ch : ch; }).join("");
        var re=new RegExp("("+escRe+")","gi");
        var re=new RegExp("("+escRe+")","gi");
        document.querySelectorAll("article.scene:not([style*='none']) .reader-text p, article.scene:not([style*='none']) .dialogue p, article.scene:not([style*='none']) .note-box p").forEach(function(p){
          p.innerHTML=p.textContent.replace(re,"<mark class='hit'>$1</mark>");
        });
      }
    });
  }
  var toTop=document.querySelector("#toTop"), header=document.querySelector("header.site");
  window.addEventListener("scroll",function(){
    var h=document.documentElement, total=h.scrollHeight-window.innerHeight;
    var bar=document.querySelector("#progress");
    if(bar) bar.style.width=(total>0?Math.min(100,window.scrollY/total*100):0)+"%";
    if(header) header.classList.toggle("scrolled", window.scrollY>24);
    if(toTop) toTop.classList.toggle("show", window.scrollY>600);
  },{passive:true});
  var tocLinks=document.querySelectorAll("aside.toc a[data-toc]");
  if(tocLinks.length && "IntersectionObserver" in window){
    var obs=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){
          tocLinks.forEach(function(l){ l.classList.toggle("on", l.getAttribute("data-toc")===en.target.id); });
        }
      });
    },{rootMargin:"-25% 0px -60% 0px"});
    tocLinks.forEach(function(l){
      var el=document.getElementById(l.getAttribute("data-toc"));
      if(el) obs.observe(el);
    });
  }
  apply();
  document.querySelectorAll("[data-bookmark]").forEach(function(b){
    if(bookmarks.indexOf(b.getAttribute("data-bookmark"))>=0){ b.classList.add("on"); b.textContent="В закладках"; }
  });
})();
`;

function shell({ title, description, body, navActive = "", headExtra = "" }) {
  const nav = [
    ["catalog.html", "Каталог", "catalog"],
    ...acts.map((a) => [`act${a.id}.html`, `Акт ${a.roman}`, `act${a.id}`]),
    ["characters.html", "Персонажи", "characters"],
    ["about.html", "О пьесе", "about"],
    ["analysis.html", "Анализ", "analysis"],
  ];
  const links = nav
    .map(([href, label, key]) => `<a href="${href}" class="${key === navActive ? "active" : ""}">${label}</a>`)
    .join("");
  const mlinks = nav
    .map(([href, label]) => `<a href="${href}">${label}</a>`)
    .join("");
  return `<!doctype html>
<html lang="ru" data-theme="paper">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="${esc(description)}">
<title>${esc(title)} — Ифигения в Тавриде · Гёте</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=PT+Serif:ital,wght@0,400;0,700;1,400&family=PT+Sans:wght@400;700&display=swap" rel="stylesheet">
<style>${CSS}</style>
${headExtra}
</head>
<body>
<div id="progress"></div>
<header class="site">
  <div class="wrap header-row">
    <a class="brand" href="catalog.html"><span class="mark">И</span><span><b>Ифигения в Тавриде</b><small>Гёте · 1787</small></span></a>
    <nav class="main">${links}</nav>
    <button class="burger" data-action="burger" aria-label="Меню">☰ Меню</button>
  </div>
  <div class="mobile-nav wrap">${mlinks}</div>
</header>
<main>${body}</main>
<footer class="site">
  <div class="wrap footer-grid">
    <div>
      <p class="display" style="font-size:24px;font-weight:600;margin:0">Ифигения в Тавриде</p>
      <p style="font-size:14px;line-height:1.7;color:var(--ink-soft)">Многостраничное издание трагедии Гёте: пять актов, двадцать сцен, словарь героев и анализ. Пересказ с ключевыми сценами.</p>
      <p style="font-style:italic;color:var(--ink-faint)">«Боги обитают в груди людей»</p>
    </div>
    <div>
      <h4 class="small-caps">Акты</h4>
      <ul>${acts.map((a) => `<li><a href="act${a.id}.html">Акт ${a.roman} · ${esc(a.title)}</a></li>`).join("")}</ul>
    </div>
    <div>
      <h4 class="small-caps">Разделы</h4>
      <ul>
        <li><a href="characters.html">Персонажи</a></li>
        <li><a href="about.html">О пьесе и Гёте</a></li>
        <li><a href="analysis.html">Анализ</a></li>
        <li><a href="catalog.html">Каталог издания</a></li>
      </ul>
    </div>
    <div>
      <h4 class="small-caps">Как читать</h4>
      <p style="font-size:14px;line-height:1.7;color:var(--ink-soft)">Каждому акту и каждой сцене — отдельная страница. Темы оформления, размер шрифта и закладки сохраняются в вашем браузере и работают автономно.</p>
    </div>
  </div>
</footer>
<button id="toTop" data-action="top" aria-label="Наверх">↑</button>
<script>${JS}</script>
</body>
</html>`;
}

function controlsHTML() {
  return `<div class="controls"><div class="wrap row">
    <div class="seg">
      <button data-action="theme:paper" data-theme-btn="paper">Бумага</button>
      <button data-action="theme:sepia" data-theme-btn="sepia">Пергамент</button>
      <button data-action="theme:ink" data-theme-btn="ink">Чернильная</button>
    </div>
    <div class="seg">
      <button data-action="font-" aria-label="Меньше шрифт">−</button>
      <span class="val val-font">18 px</span>
      <button data-action="font+" aria-label="Больше шрифт">+</button>
    </div>
    <div class="seg">
      <button data-action="lh-" aria-label="Уже строки">−</button>
      <span class="val val-lh">1.9</span>
      <button data-action="lh+" aria-label="Шире строки">+</button>
    </div>
    <div class="search"><input id="q" type="search" placeholder="Поиск по странице…"></div>
  </div></div>`;
}

function sceneHTML(s, { standalone = false } = {}) {
  const paras = s.synopsis.map((p, i) => `<p class="${i === 0 ? "drop" : ""}">${esc(p)}</p>`).join("");
  const lines = s.keyScene.lines
    .map((l) => `<div class="line"><span class="who">${esc(l.speaker)}</span><p>«${esc(l.text)}»</p></div>`)
    .join("");
  const cast = s.cast.map((c) => `<span class="chip">${esc(c)}</span>`).join("");
  const link = standalone
    ? `<a class="bmk" href="scene-${s.id}.html" style="text-decoration:none">Открыть сцену →</a>`
    : `<button class="bmk" data-bookmark="${s.id}">Закладка</button>`;
  return `<article class="scene" id="scene-${s.id}">
    <div class="scene-head">
      <div>
        <div class="kicker">Явление ${s.num}</div>
        <h2>${esc(s.title)}</h2>
        <div class="where">▸ ${esc(s.setting)}</div>
      </div>
      ${link}
    </div>
    <div class="chips" style="margin-top:14px">${cast}</div>
    <div class="reader-text" style="margin-top:24px">${paras}</div>
    <div class="dialogue">
      <div class="dhead">Ключевая сцена · ${esc(s.keyScene.heading)}</div>
      ${lines}
    </div>
    <div class="note-box"><span class="q">»</span><div><div class="cap">Значение сцены</div><p>${esc(s.note)}</p></div></div>
  </article>`;
}

function actHeaderHTML(act) {
  return `<section class="hero">
    <img class="cover" src="${img(act.image)}" alt="${esc(act.title)}">
    <div class="shade"></div>
    <div class="wrap inner">
      <a class="kicker" href="catalog.html" style="color:#e8d9a8;text-decoration:none">← Каталог</a>
      <div class="kicker" style="margin-top:18px">Акт ${act.roman} · ${act.scenes.length} сцен</div>
      <h1>${esc(act.title)}</h1>
      <p class="lead" style="font-style:italic;color:#e8d9a8">${esc(act.motto)}</p>
    </div>
  </section>`;
}

function actPage(act) {
  const toc = act.scenes
    .map((s) => `<li><a data-toc="scene-${s.id}" href="#scene-${s.id}"><span class="n">${s.num}</span><span>${esc(s.title)}</span></a></li>`)
    .join("");
  const prev = acts[act.id - 2];
  const next = acts[act.id];
  const pn = `<div class="prevnext">
    ${prev ? `<a class="pn" href="act${prev.id}.html"><small>← Предыдущий акт</small><b>${prev.roman} · ${esc(prev.title)}</b></a>` : `<a class="pn" href="catalog.html"><small>← Назад</small><b>Каталог издания</b></a>`}
    ${next ? `<a class="pn gold" href="act${next.id}.html"><small>Следующий акт →</small><b>${next.roman} · ${esc(next.title)}</b></a>` : `<a class="pn gold" href="analysis.html"><small>Дальше →</small><b>Анализ пьесы</b></a>`}
  </div>`;
  const body = `${actHeaderHTML(act)}${controlsHTML()}
  <div class="wrap">
    <div class="layout">
      <aside class="toc"><h4 class="small-caps" style="color:var(--gold)">Содержание акта</h4><ol>${toc}</ol>
        <p class="ui" style="font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:var(--ink-faint);margin-top:28px">Совет</p>
        <p style="font-size:14px;line-height:1.65;color:var(--ink-soft)">Ключевые эпизоды в золотых рамках — сердце сцены. «Значение» внизу объясняет, зачем Гёте это написал.</p>
      </aside>
      <div>
        <div class="reader-text" style="margin-bottom:18px"><p>${esc(act.summary)}</p></div>
        <div class="chips">${act.themes.map((t) => `<span class="chip gold">${esc(t)}</span>`).join("")}</div>
        ${act.scenes.map((s) => sceneHTML(s)).join("")}
        ${pn}
      </div>
    </div>
  </div>`;
  return shell({ title: `Акт ${act.roman} · ${act.title}`, description: act.summary, body, navActive: `act${act.id}` });
}

function scenePage(act, s, idx) {
  const flat = acts.flatMap((a) => a.scenes.map((sc) => ({ act: a, scene: sc })));
  const pos = flat.findIndex((f) => f.scene.id === s.id);
  const prev = flat[pos - 1];
  const next = flat[pos + 1];
  const crumb = `<div class="crumb"><a href="catalog.html">Каталог</a> <span>›</span> <a href="act${act.id}.html">Акт ${act.roman} · ${esc(act.title)}</a> <span>›</span> <span>Явление ${s.num}</span></div>`;
  const body = `${actHeaderHTML(act)}
  <div class="wrap" style="padding-top:36px">
    ${crumb}
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px">
      <span class="chip gold">Акт ${act.roman}</span>
      <span class="chip">Явление ${s.num} из ${act.scenes.length}</span>
    </div>
    ${sceneHTML(s)}
    <div class="prevnext">
      ${prev ? `<a class="pn" href="scene-${prev.scene.id}.html"><small>← Предыдущая сцена</small><b>Акт ${prev.act.roman}, яв. ${prev.scene.num} · ${esc(prev.scene.title)}</b></a>` : `<a class="pn" href="catalog.html"><small>← Назад</small><b>Каталог</b></a>`}
      ${next ? `<a class="pn gold" href="scene-${next.scene.id}.html"><small>Следующая сцена →</small><b>Акт ${next.act.roman}, яв. ${next.scene.num} · ${esc(next.scene.title)}</b></a>` : `<a class="pn gold" href="catalog.html"><small>Финал →</small><b>Каталог издания</b></a>`}
    </div>
    <div style="margin-top:36px"><a class="btn line" href="act${act.id}.html">← Все сцены акта ${act.roman}</a></div>
  </div>`;
  return shell({ title: `Акт ${act.roman}, яв. ${s.num} · ${s.title}`, description: `${esc(act.title)} — ${esc(s.title)}: ${esc(s.setting)}`, body, navActive: `act${act.id}` });
}

function catalogPage() {
  const actCards = acts
    .map(
      (a) => `<a class="card" href="act${a.id}.html">
        <div class="thumb"><img src="${img(a.image)}" alt="${esc(a.title)}"><div class="shade"></div><span class="num">${a.roman}</span><span class="badge">${a.scenes.length} сцен</span></div>
        <div class="body"><h3>${esc(a.title)}</h3><p class="motto">${esc(a.motto)}</p><p>${esc(a.summary)}</p>
        <div class="chips" style="margin-top:12px">${a.themes.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
        <span class="read">Читать акт →</span></div></a>`
    )
    .join("");
  const charCards = characters
    .map(
      (c) => `<a class="card" href="characters.html" style="padding:24px">
        <span class="display" style="display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;border:1px solid var(--gold);border-radius:50%;color:var(--gold);font-size:24px;font-weight:700">${esc(c.name[0])}</span>
        <h3 class="display" style="font-size:26px;margin:14px 0 2px">${esc(c.name)}</h3>
        <p class="ui" style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-faint)">${esc(c.role)}</p>
        <p style="font-style:italic;color:var(--ink-soft);font-size:14px">${esc(c.short)}</p>
        <span class="read">встречается в ${c.scenes.length} сценах →</span></a>`
    )
    .join("");
  const quoteCards = quotes
    .map(
      (q) => `<figure class="quote-card"><span class="display" style="font-size:30px;color:var(--gold)">❝</span><blockquote>«${esc(q.text)}»</blockquote>
        <figcaption>${esc(q.who)} · ${esc(q.where)}</figcaption><p class="note">${esc(q.note)}</p></figure>`
    )
    .join("");
  const body = `
  <section class="hero">
    <img class="cover" src="${IMG.hero}" alt="Храм Дианы на берегу Тавриды">
    <div class="shade"></div>
    <div class="wrap inner">
      <div class="kicker">Иоганн Вольфганг Гёте · 1787 · Трагедия в прозе</div>
      <h1>Ифигения<br>в Тавриде</h1>
      <p class="lead">Жрица Дианы, спасённая от алтаря и брошенная в чужой край, встречает брата — убийцу матери. Пьеса о том, как человечность побеждает ритуал, а правда — страх.</p>
      <div class="hero-actions">
        <a class="btn gold" href="act1.html">Начать чтение · Акт I →</a>
        <a class="btn ghost" href="about.html">О пьесе и Гёте</a>
      </div>
      <div class="chips" style="margin-top:26px">
        <span class="chip" style="background:rgba(0,0,0,.4);color:#efe6cf;border-color:transparent">5 актов · 20 сцен</span>
        <span class="chip" style="background:rgba(0,0,0,.4);color:#efe6cf;border-color:transparent">${esc(String(meta.readingTime))}</span>
        <span class="chip" style="background:rgba(0,0,0,.4);color:#efe6cf;border-color:transparent">6 действующих лиц</span>
        <span class="chip" style="background:rgba(0,0,0,.4);color:#efe6cf;border-color:transparent">По Еврипиду</span>
      </div>
    </div>
  </section>

  <section class="block"><div class="wrap grid-2">
    <div>
      <p class="small-caps" style="color:var(--gold)">Аннотация</p>
      <h2 class="display">Пьеса, где побеждает не меч, а разговор</h2>
      <div class="reader-text" style="margin-top:22px">
        <p class="drop">Двенадцать лет Ифигения, дочь Агамемнона, служит жрицей Дианы в далёкой Тавриде. Богиня спасла её от жертвенного алтаря в Авлиде — и бросила в чужую землю. Однажды в храм приводят двух пленников. Один из них — Орест, родной брат, убийца матери.</p>
        <p>Вместо того чтобы вести их к алтарю, Ифигения кормит пленников, выслушивает исповедь брата и решает: она не будет убивать людей, которых полюбила. Так начинается спор, в котором человек впервые ставит жалость выше обряда, а правду — выше страха. Гёте написал эту трагедию прозой, и в ней нет ни одного убийства на сцене.</p>
      </div>
      <div class="grid-3" style="margin-top:28px">
        ${facts.map((f) => `<div class="stat"><b>${esc(f.n)}</b><span>${esc(f.label)}</span></div>`).join("")}
      </div>
    </div>
    <figure class="figure"><img src="${IMG.ifigenia}" alt="Статуя жрицы в священной роще">
      <figcaption>Жрица в священной роще. Ифигения — главная героиня пьесы и голос человечности.</figcaption></figure>
  </div></section>

  <section class="block tint"><div class="wrap">
    <p class="small-caps" style="color:var(--gold)">Содержание</p>
    <h2 class="display">Пять актов — пять шагов к свободе</h2>
    <p style="max-width:560px;color:var(--ink-soft);line-height:1.7;margin-top:12px">Каждый акт — отдельная страница с пересказом всех сцен, ключевыми эпизодами и объяснением, что происходит. Можно читать по порядку или открыть любой акт.</p>
    <div class="grid-3" style="margin-top:36px">${actCards}</div>
  </div></section>

  <section class="block"><div class="wrap">
    <p class="small-caps" style="color:var(--gold)">Слова, которые остались</p>
    <h2 class="display">Четыре фразы, в которых — вся пьеса</h2>
    <div class="grid-2" style="margin-top:36px;gap:20px">${quoteCards}</div>
  </div></section>

  <section class="block tint"><div class="wrap">
    <p class="small-caps" style="color:var(--gold)">Действующие лица</p>
    <h2 class="display">Шесть судеб — один выбор</h2>
    <div class="grid-3" style="margin-top:36px">${charCards}</div>
  </div></section>

  <section class="block"><div class="wrap grid-2">
    <div>
      <p class="small-caps" style="color:var(--gold)">Чтение</p>
      <h2 class="display">Сделано для чтения, а не для листания</h2>
      <p style="line-height:1.75;color:var(--ink-soft);margin-top:16px">Страницы разделены по актам и сценам, каждая сцена начинается с места действия и действующих лиц, а ключевые эпизоды выделены. Настройки сохраняются в браузере — откройте издание позже, и всё будет как вы оставили.</p>
      <img src="${IMG.ship}" alt="Корабль у берегов Тавриды на закате" style="width:100%;height:240px;object-fit:cover;border-radius:18px;border:1px solid var(--line);margin-top:24px">
    </div>
    <div class="grid-2" style="gap:16px">
      ${[
        ["☀", "Три темы оформления", "Бумага, пергамент и чернильная ночь — для чтения днём, вечером и при свечах."],
        ["Aa", "Размер и интервал", "Меняйте кегль и межстрочный интервал под себя — от 16 до 22 пунктов."],
        ["🔖", "Закладки", "Отмечайте сцены, которые понравились. Закладки ждут вас при следующем визите."],
        ["⌕", "Поиск по странице", "Ищите слово в пересказе сцены — совпадения подсвечиваются прямо в тексте."],
      ].map(([i, t, p]) => `<div class="feature"><div class="icon">${i}</div><h3>${t}</h3><p>${p}</p></div>`).join("")}
      <div class="feature" style="grid-column:1/-1"><div class="icon">▸</div><h3>Прогресс чтения</h3><p>Тонкая золотая лента вверху страницы показывает, сколько уже прочитано. Содержание слева всегда под рукой.</p></div>
    </div>
  </div></section>

  <section class="block tint"><div class="wrap">
    <p class="small-caps" style="color:var(--gold)">История пьесы</p>
    <h2 class="display">От Еврипида до наших дней</h2>
    <div class="timeline">
      ${timeline.map((t) => `<div class="tl"><div class="yr">${esc(t.year)}</div><p>${esc(t.event)}</p></div>`).join("")}
    </div>
  </div></section>

  <section class="hero"><img class="cover" src="${IMG.hero}" alt=""><div class="shade"></div>
    <div class="wrap inner" style="text-align:center;align-items:center;min-height:440px;justify-content:center">
      <div class="kicker">Начните с первого акта</div>
      <h2 class="display" style="font-size:clamp(34px,5vw,58px);margin-top:14px">«Боги обитают в груди людей»</h2>
      <p style="max-width:560px;color:#efe6cf;line-height:1.7">Двадцать сцен, в которых жрица, брат, друг и царь учатся одному и тому же: не бояться правды.</p>
      <a class="btn gold" href="act1.html" style="margin-top:10px">Читать Акт I — «Таврида. Уединение» →</a>
    </div>
  </section>`;
  return shell({ title: "Каталог издания", description: "Многостраничное издание трагедии Гёте «Ифигения в Тавриде»: пять актов, двадцать сцен, персонажи и анализ.", body, navActive: "catalog" });
}

function charactersPage() {
  const cards = characters
    .map(
      (c) => `<article class="essay" id="char-${c.id}" style="scroll-margin-top:90px">
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <h2>${esc(c.name)}</h2>
          <span class="chip" style="align-self:flex-start">${c.scenes.length} сцен</span>
        </div>
        <p class="ui" style="font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--ink-faint)">${esc(c.role)}</p>
        <blockquote class="display" style="font-size:26px;font-style:italic;border-left:2px solid var(--gold);padding-left:18px;margin:18px 0 0">${esc(c.quote)}</blockquote>
        <div class="reader-text" style="margin-top:20px"><p>${esc(c.description)}</p></div>
        <div class="grid-2" style="gap:16px;margin-top:24px">
          <div style="background:var(--quote);border-radius:14px;padding:18px"><p class="small-caps" style="color:var(--gold)">Путь героя</p><p style="font-size:14px;line-height:1.65;color:var(--ink-soft);margin:8px 0 0">${esc(c.arc)}</p></div>
          <div style="background:var(--quote);border-radius:14px;padding:18px"><p class="small-caps" style="color:var(--gold)">Связи</p><p style="font-size:14px;line-height:1.65;color:var(--ink-soft);margin:8px 0 0">${esc(c.relations)}</p></div>
        </div>
        <p class="small-caps" style="color:var(--ink-faint);margin-top:26px">Где встречается</p>
        <div class="chips" style="margin-top:10px">${c.scenes.map((id) => `<a class="chip" href="scene-${id}.html" style="text-decoration:none">${esc(sceneLabel(id))}</a>`).join("")}</div>
      </article>`
    )
    .join("");
  const side = `<div class="char-list" style="position:sticky;top:90px">
    ${characters.map((c) => `<a class="char-btn" href="#char-${c.id}"><div class="top"><span class="avatar">${esc(c.name[0])}</span><span><b>${esc(c.name)}</b><small>${esc(c.role)}</small></span></div><i>${esc(c.short)}</i></a>`).join("")}
  </div>`;
  const body = `<div class="wrap" style="padding:56px 0">
    <p class="small-caps" style="color:var(--gold)">Словарь героев и мест</p>
    <h1 class="display" style="font-size:clamp(38px,5vw,58px);margin-top:10px">Действующие лица</h1>
    <p style="max-width:680px;line-height:1.7;color:var(--ink-soft);margin-top:14px">Шесть фигур, шесть судеб — и одна общая линия: научиться не бояться правды. Выберите героя, чтобы узнать его путь от первой сцены до финала.</p>
    <div class="layout" style="padding-top:36px">
      ${side}
      <div style="display:grid;gap:24px;min-width:0">${cards}</div>
    </div>
    <div style="margin-top:36px"><a class="btn gold" href="act1.html">Начать с первого акта →</a></div>
  </div>`;
  return shell({ title: "Действующие лица", description: "Словарь героев «Ифигении в Тавриде»: Ифигения, Орест, Пилад, Тоас, Аркас, Диана.", body, navActive: "characters" });
}

function aboutPage() {
  const body = `<div class="wrap" style="padding:56px 0">
    <p class="small-caps" style="color:var(--gold)">О пьесе и авторе</p>
    <h1 class="display" style="font-size:clamp(38px,5vw,58px);margin-top:10px">Почему Гёте переписал Еврипида</h1>
    <div class="grid-2" style="margin-top:44px;align-items:start">
      <div>
        <h2 class="display" style="font-size:32px">О пьесе</h2>
        <div class="reader-text" style="margin-top:18px">${aboutPlay.map((p, i) => `<p class="${i === 0 ? "drop" : ""}">${esc(p)}</p>`).join("")}</div>
        <h2 class="display" style="font-size:32px;margin-top:44px">История создания</h2>
        <div class="timeline">${timeline.map((t) => `<div class="tl"><div class="yr">${esc(t.year)}</div><p>${esc(t.event)}</p></div>`).join("")}</div>
      </div>
      <aside>
        <figure class="figure"><img src="${IMG.goethe}" alt="Гёте в старости" style="height:360px"><figcaption>Иоганн Вольфганг Гёте, 1749–1832. Портрет в духе эпохи.</figcaption></figure>
        <div class="essay" style="margin-top:24px">
          <h2>Автор</h2>
          <div class="reader-text" style="margin-top:14px">${goethe.map((p, i) => `<p class="${i === 0 ? "drop" : ""}">${esc(p)}</p>`).join("")}</div>
        </div>
        <a class="btn gold" href="act1.html" style="width:100%;margin-top:24px;justify-content:center">Читать пьесу →</a>
      </aside>
    </div>
    <section style="border-top:1px solid var(--line);padding-top:48px;margin-top:56px">
      <p class="small-caps" style="color:var(--gold)">Словарь мест и имён</p>
      <h2 class="display">Мифологический путеводитель</h2>
      <div class="grid-3" style="margin-top:32px">${glossary.map((g) => `<div class="gloss"><h3>${esc(g.term)}</h3><p>${esc(g.def)}</p></div>`).join("")}</div>
    </section>
  </div>`;
  return shell({ title: "О пьесе и Гёте", description: "История «Ифигении в Тавриде»: Еврипид, Гёте, проза в трагедии, переводы и словарь мест.", body, navActive: "about" });
}

function analysisPage() {
  const nav = analysis
    .map((e, i) => `<a class="char-btn" href="#essay-${e.id}"><b>0${i + 1} · ${esc(e.title)}</b><i>${esc(e.lead)}</i></a>`)
    .join("");
  const essays = analysis
    .map(
      (e) => `<article class="essay" id="essay-${e.id}" style="scroll-margin-top:90px">
        <h2>${esc(e.title)}</h2>
        <p class="lead">${esc(e.lead)}</p>
        <div class="reader-text" style="margin-top:20px">${e.paragraphs.map((p, i) => `<p class="${i === 0 ? "drop" : ""}">${esc(p)}</p>`).join("")}</div>
      </article>`
    )
    .join("");
  const body = `<div class="wrap" style="padding:56px 0">
    <p class="small-caps" style="color:var(--gold)">Анализ</p>
    <h1 class="display" style="font-size:clamp(38px,5vw,58px);margin-top:10px">Что хотел сказать Гёте</h1>
    <p style="max-width:680px;line-height:1.7;color:var(--ink-soft);margin-top:14px">Шесть эссе о том, почему «Ифигения» — не просто пересказ Еврипида, а манифест гуманизма: о человечности, памяти, прозе и богах, которые живут в человеке.</p>
    <div class="layout" style="padding-top:36px">
      <div class="char-list" style="position:sticky;top:90px">${nav}</div>
      <div style="display:grid;gap:24px;min-width:0">${essays}</div>
    </div>
    <div style="border:1px solid var(--gold);background:var(--quote);border-radius:18px;padding:28px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;margin-top:44px">
      <div><h3 class="display" style="font-size:28px;margin:0">Прочитали анализ? Перечитайте сцены заново.</h3>
      <p style="color:var(--ink-soft);margin:8px 0 0;max-width:560px">После эссе пересказы звучат иначе: отказ Ифигении, «дай мне время» Тоаса и лебедь в саду читаются как один длинный разговор о том, что значит быть человеком.</p></div>
      <a class="btn dark" href="act1.html">К чтению →</a>
    </div>
  </div>`;
  return shell({ title: "Анализ пьесы", description: "Эссе о «Ифигении в Тавриде»: человечность против ритуала, узнавание через память, проза в трагедии, боги в груди людей.", body, navActive: "analysis" });
}

/* ---------------- write ---------------- */
const write = (name, html) => {
  writeFileSync(join(outDir, name), html, "utf8");
  console.log("✓", name);
};

write("catalog.html", catalogPage());
for (const act of acts) {
  write(`act${act.id}.html`, actPage(act));
  for (const s of act.scenes) write(`scene-${s.id}.html`, scenePage(act, s));
}
write("characters.html", charactersPage());
write("about.html", aboutPage());
write("analysis.html", analysisPage());
console.log("Готово: 28 страниц");
