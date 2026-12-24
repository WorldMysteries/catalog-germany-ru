export async function getPages(titles){
  const body=new URLSearchParams({action:"query",prop:"revisions",rvprop:"content",rvslots:"main",format:"json",formatversion:"2",redirects:"1",titles:titles.join("|")});
  const r=await fetch("https://ru.wikisource.org/w/api.php",{method:"POST",body,headers:{"User-Agent":"HeineReader/1.0 (educational)"}});
  const j=await r.json();
  const map={};
  const redir={};
  (j.query.redirects||[]).forEach(x=>redir[x.from]=x.to);
  (j.query.normalized||[]).forEach(x=>redir[x.from]=x.to);
  for(const p of j.query.pages){ if(p.revisions) map[p.title]=p.revisions[0].slots.main.content; }
  const out={};
  for(const t of titles){ let k=t; let i=0; while(redir[k]&&i++<3)k=redir[k]; out[t]=map[k]||null; }
  return out;
}
