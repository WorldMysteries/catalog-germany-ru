import fs from "fs";
import {getPages} from "./api.mjs";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const CACHE=fs.existsSync("cache.json")?JSON.parse(fs.readFileSync("cache.json","utf8")):{};
async function batch(titles){
  const out={}; let uniq=[...new Set(titles)];
  for(const t of uniq) if(t in CACHE) out[t]=CACHE[t];
  uniq=uniq.filter(t=>!(t in CACHE));
  for(let i=0;i<uniq.length;i+=40){
    let tries=0;
    while(true){ try{ const g=await getPages(uniq.slice(i,i+40)); Object.assign(out,g); Object.assign(CACHE,g); fs.writeFileSync("cache.json",JSON.stringify(CACHE)); break;}catch(e){ if(++tries>8) throw e; await sleep(8000*tries);} }
    await sleep(2500);
  }
  return out;
}
const CYCLES=["Страдания юности (Гейне)","Лирическое интермеццо (Гейне)","Возвращение домой (Гейне)","Из путешествия по Гарцу (Гейне)","Северное море (Гейне)"];
const raw=await batch(CYCLES);
function sections(txt){
  const res=[]; const re=/<section begin="([^"]+)"\s*\/>([\s\S]*?)<section end="\1"\s*\/>/g; let m;
  while((m=re.exec(txt))) res.push({name:m[1],body:m[2]});
  return res;
}
// collect lst
const lstNames=new Set();
for(const c of CYCLES){ for(const m of raw[c].matchAll(/\{\{#lst:([^|}]+)\|переводы\}\}/g)) lstNames.add(m[1].trim()); }
const lst=await batch([...lstNames]);
function expand(body){
  return body.replace(/\{\{#lst:([^|}]+)\|переводы\}\}/g,(_,n)=>{const t=lst[n.trim()]||""; const s=sections(t).find(x=>x.name==="переводы"); return s?s.body:"";});
}
function deLabel(line){
  let m=line.match(/\[\[:de:[^|\]]+\|([^\]]+)\]\]/); if(m) return m[1];
  m=line.match(/\{\{langi?\|de\|([^}]*)\}\}/); if(m) return m[1].replace(/\[\[|\]\]/g,"");
  return line;
}
const book=[];
for(const c of CYCLES){
  const secs=sections(raw[c]).filter(s=>!/1822|Путев|не вош/i.test(s.name));
  const cyc={title:c.replace(" (Гейне)",""),sections:[]};
  for(const s of secs){
    const sec={name:s.name,poems:[]}; let cur=null;
    for(let line of expand(s.body).split("\n")){
      line=line.trim(); if(!line) continue;
      const isTr=/^[#*]*\*/.test(line) || /^\*/.test(line);
      if(!isTr && /langi?\|de/.test(line)){
        cur={num:(line.match(/^(\d+)\./)||[])[1]||(line.startsWith("#")?"#":""),de:deLabel(line).replace(/&nbsp;/g," "),cands:[]}; sec.poems.push(cur); continue;
      }
      if(isTr && cur){
        const lm=line.match(/\[\[([^:\]|][^\]|]*)\|([^\]]+)\]\]/); const tm=line.match(/\{\{перевод\|([^|}]+)/);
        if(lm&&tm) cur.cands.push({title:lm[1],label:lm[2],tr:tm[1].trim()});
      }
    }
    sec.poems=sec.poems.filter(p=>p.cands.length);
    cyc.sections.push(sec);
  }
  book.push(cyc);
}
const PRI=["Лермонтов","Тютчев","Блок","Фет","Майков","Плещеев","Мей","Михайлов","Апухтин","Анненский","Григорьев","Минаев","Вейнберг","Зоргенфрей","Миллер","Аргамаков","Быков","Курочкин"];
const pri=n=>{const i=PRI.findIndex(p=>n.includes(p));return i<0?99:i;};
const allPoems=book.flatMap(c=>c.sections.flatMap(s=>s.poems));
for(const p of allPoems){
  p.cands.sort((a,b)=>pri(a.tr)-pri(b.tr));
  p.queue=[]; for(const c of p.cands){ if(c.title.endsWith("/ДО")) p.queue.push({...c,title:c.title.slice(0,-3)}); p.queue.push(c);} 
}
console.error("poems",allPoems.length);
function extract(txt){
  if(!txt) return null;
  const blocks=[...txt.matchAll(/<poem[^>]*>([\s\S]*?)<\/poem>/g)].map(m=>m[1]);
  if(!blocks.length) return null;
  const f=k=>{const m=txt.match(new RegExp("\\|\\s*"+k+"\\s*=([^\\n]*)"));return m?m[1].trim():"";};
  return {blocks,name:f("НАЗВАНИЕ"),date:f("ДАТАСОЗДАНИЯ")||f("ДАТАПУБЛИКАЦИИ"),trf:f("ПЕРЕВОДЧИК"),sub:f("ПОДЗАГОЛОВОК")};
}
let pending=allPoems.slice();
for(let round=0;round<8&&pending.length;round++){
  const want=[]; for(const p of pending){ if(!p.queue.length){p.fail=true;continue;} want.push(p.queue[0].title);} 
  const got=await batch(want);
  const next=[];
  for(const p of pending){ if(p.fail) continue; const c=p.queue.shift(); const t=got[c.title];
    const ex=extract(t);
    if(ex){ p.chosen={...c,...ex}; continue; }
    if(t){ const sub=[...t.matchAll(/\[\[(\/[^\]|]+)\|/g)].map(m=>c.title+m[1]); if(sub.length) p.queue.unshift(...sub.map(s=>({...c,title:s,dorev:/ДО/.test(s)}))); }
    next.push(p);
  }
  pending=next; console.error("round",round,"pending",pending.length);
}
for(const p of allPoems){ delete p.queue; }
fs.writeFileSync("book.json",JSON.stringify(book,null,1));
console.error("ok",allPoems.filter(p=>p.chosen).length,"failed",allPoems.filter(p=>!p.chosen).map(p=>p.de).join(" | "));
for(const c of book) console.error(c.title, c.sections.map(s=>s.name+":"+s.poems.length).join(", "));
