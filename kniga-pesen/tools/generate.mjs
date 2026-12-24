// Сборка страниц «Книги песен» из tools/book.json → public/*.html и index.html
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUB = path.join(ROOT, "public");
const book = JSON.parse(fs.readFileSync(path.join(__dirname, "book.json"), "utf8"));

/* ---------- утилиты ---------- */
const esc = (s) => String(s).replace(/&(?!(nbsp|mdash|ndash|laquo|raquo|#\d+);)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ROM = [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
const roman = (n) => { let r = ""; for (const [v, s] of ROM) while (n >= v) { r += s; n -= v; } return r; };
function dorev(s) {
  if (!/[ѣѢіІѳѲѵ]|[бвгджзклмнпрстфхцчшщ]ъ(?![а-яё])/i.test(s)) return s;
  return s.replace(/ѣ/g, "е").replace(/Ѣ/g, "Е").replace(/і/g, "и").replace(/І/g, "И").replace(/ѳ/g, "ф").replace(/Ѳ/g, "Ф").replace(/ѵ/g, "и")
    .replace(/([бвгджзклмнпрстфхцчшщБВГДЖЗКЛМНПРСТФХЦЧШЩ])ъ(?![а-яёА-ЯЁ])/g, "$1").replace(/([БВГДЖЗКЛМНПРСТФХЦЧШЩ])Ъ(?![а-яёА-ЯЁ])/g, "$1");
}
function stripTemplates(s, mode) {
  let prev;
  do {
    prev = s;
    s = s.replace(/\{\{([^{}]*)\}\}/g, (_, inner) => {
      const parts = inner.split("|");
      const name = parts[0].trim().toLowerCase();
      const last = parts.length > 1 ? parts[parts.length - 1] : "";
      if (name === "№" || name === "примечания" || name === "rh") return "";
      if (name === "=") return "=";
      if (name === "!") return "|";
      if (name === "---" || name === "—") return "—";
      if (name === "razr" || name === "разрядка") return mode === "html" ? `\u0002${last}\u0003` : last;
      if (name === "indent" || name === "gap" || name === "отступ") return "\u0001" + (parts.length > 2 ? last : "");
      if (name === "lang" || name === "langi") return parts[2] || "";
      if (name.startsWith("lang-")) return parts[1] || "";
      if (name === "ударение" && parts.length === 1) return "\u0301";
      return last;
    });
  } while (s !== prev);
  return s;
}
function cleanInline(s) {
  s = s.replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "");
  s = stripTemplates(s);
  s = s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/<[^>]+>/g, "").replace(/'''?/g, "");
  return dorev(s.replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim());
}
function verseHtml(blocks) {
  let txt = blocks.join("\n\n");
  txt = txt.replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  txt = stripTemplates(txt, "html");
  txt = dorev(txt);
  txt = txt.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1");
  txt = txt.replace(/<br\s*\/?>/gi, "\n");
  txt = txt.replace(/<\/?(?!(?:i|b|em|strong|sup)\b)[a-z][^>]*>/gi, "");
  const lines = txt.split("\n");
  const stanzas = []; let cur = [];
  for (let raw of lines) {
    if (!raw.trim() || raw.trim() === "\u0001") { if (cur.length) { stanzas.push(cur); cur = []; } continue; }
    let ind = 0;
    const m = raw.match(/^(\s*)(:*)(\u0001*)/);
    if (m) { ind = m[2].length + m[3].length + (m[1].length >= 2 ? 1 : 0); raw = raw.slice(m[0].length); }
    raw = raw.replace(/\u0001/g, "");
    let h = esc(raw.trim()).replace(/&amp;(?=[a-z]+;|#\d+;)/g, "&");
    h = h.replace(/'''(.+?)'''/g, "<strong>$1</strong>").replace(/''(.+?)''/g, "<em>$1</em>");
    h = h.replace(/\u0002/g, '<span class="razr">').replace(/\u0003/g, "</span>");
    h = h.replace(/&lt;(\/?)(i|b|em|strong|sup)&gt;/g, "<$1$2>");
    cur.push(`<span class="ln${ind ? " i" + Math.min(ind, 2) : ""}">${h}</span>`);
  }
  if (cur.length) stanzas.push(cur);
  return stanzas.map((s) => `<p class="st">${s.join("\n")}</p>`).join("\n");
}
function firstLine(blocks) {
  const t = cleanInline(blocks.join("\n").split("\n").map((l) => l.trim()).find((l) => l && !/^\{\{№/.test(l) && cleanInline(l)) || "");
  return t.replace(/^[:\s\u0001]+/, "");
}
function shortName(full) {
  const p = full.split(/\s+/);
  if (p.length < 2) return full;
  const last = p[p.length - 1];
  return p.slice(0, -1).map((x) => x[0] + ".").join("\u00a0") + "\u00a0" + last;
}

/* ---------- структура книги ---------- */
const PARTS = [
  { key: "Страдания юности", n: "I", de: "Junge Leiden · 1817–1821", short: "Страдания юности",
    desc: "Ранние стихи Гейне, написанные в Гамбурге, Бонне и Гёттингене: мрачные «сновидения» в духе немецкой романтической баллады, песни безответной любви, романсы — среди них знаменитые «Гренадеры» и «Валтасар» — и сонеты, обращённые к матери и друзьям.",
    subs: { "Сновидения": { slug: "snovideniya", de: "Traumbilder", intro: "Десять «сновидений» — готические видения с призраками, кладбищами и мёртвыми невестами. Здесь молодой Гейне ещё всерьёз говорит языком романтической баллады, но уже ищет собственную интонацию." },
      "Песни": { slug: "pesni", de: "Lieder", intro: "Девять коротких песен ожидания, нетерпения и прощания — первые образцы того лаконичного «гейневского» лиризма, который прославит «Книгу песен»." },
      "Романсы": { slug: "romansy", de: "Romanzen", intro: "Баллады и романсы на легендарные, исторические и бытовые сюжеты: от «Гренадеров» и «Валтасара» до «Дона Рамиро» и «Бедного Петера»." },
      "Сонеты": { slug: "sonety", de: "Sonette", intro: "Сонеты Августу Вильгельму Шлегелю, матери поэта, другу Генриху Штраубе и «фресковые сонеты» Христиану Зете — гневные, насмешливые и исповедальные." } } },
  { key: "Лирическое интермеццо", n: "II", de: "Lyrisches Intermezzo · 1822–1823", short: "Лирическое интермеццо", slug: "intermezzo", parts: 3,
    desc: "Шестьдесят пять коротких стихотворений, складывающихся в повесть о любви, измене и горькой иронии. Именно отсюда «На севере диком стоит одиноко…» и стихи, положенные Робертом Шуманом в основу цикла «Любовь поэта» (1840)." ,
    intro: "Цикл открывается прологом о печальном рыцаре и разворачивается как лирический дневник: майское счастье, ревность, свадьба возлюбленной с другим, сны и насмешка над собственной болью." },
  { key: "Возвращение домой", n: "III", de: "Die Heimkehr · 1823–1824", short: "Возвращение домой", slug: "vozvrashchenie", parts: 4,
    desc: "Самый обширный цикл книги: восемьдесят восемь стихотворений о возвращении в Гамбург, о море, о старой любви и новых встречах. Здесь — «Лорелея», шесть стихотворений «Лебединой песни» Шуберта и завершающие баллады, от «Сумерек богов» до «Богомольцев в Кевларе».",
    intro: "Поэт возвращается в родные места, где всё напоминает о прошлом. Ирония становится острее, пейзажи — шире: Рейн, Северное море, Гарц, Гамбург." },
  { key: "Из путешествия по Гарцу", n: "IV", de: "Aus der Harzreise · 1824", short: "Из путешествия по Гарцу", slug: "garc", parts: 1,
    desc: "Стихи из прозаической книги «Путешествие на Гарц»: насмешливый пролог против чопорных гёттингенских профессоров, «Горная идиллия», «Пастушок», «На Брокене» и сказочная «Ильза».",
    intro: "Летом 1824 года студент Гейне пешком прошёл горы Гарца. Прозаический рассказ о путешествии он перемежал стихами — они и составили этот небольшой раздел." },
  { key: "Северное море", n: "V", de: "Die Nordsee · 1825–1826", short: "Северное море", slug: "severnoe-more",
    desc: "Два цикла свободных стихов, рождённых на острове Нордерней: море, буря, античные боги и вопросы к безответным волнам. Для немецкой поэзии 1820-х это была смелая новизна — верлибр большого дыхания.",
    subs: { "первый цикл": { slug: "severnoe-more-1", title: "Первый цикл", de: "Erster Cyklus", intro: "«Коронование», «Сумерки», «Ночь на берегу», «Посейдон», «Буря», «Морской призрак» — море здесь становится главным собеседником поэта." },
      "второй цикл": { slug: "severnoe-more-2", title: "Второй цикл", de: "Zweiter Cyklus", intro: "От ликующего «Привета морю» до «Богов Греции», «Вопросов» и «Эпилога» — самые знаменитые свободные стихи Гейне." } } },
];

/* Лермонтовская «Сосна» — основной текст для XXXIII стихотворения интермеццо */
const LERMONTOV = { tr: "Михаил Юрьевич Лермонтов", date: "1841", text:
`На севере диком стоит одиноко
На голой вершине сосна
И дремлет, качаясь, и снегом сыпучим
Одета, как ризой, она.

И снится ей всё, что в пустыне далёкой —
В том крае, где солнца восход,
Одна и грустна на утёсе горючем
Прекрасная пальма растёт.` };

const TRANSLATORS = {};
function prepPoem(p, idx) {
  const c = p.chosen;
  let name = cleanInline(c.name || "").replace(/\s*\(.*?\)\s*$/, "");
  const fl = firstLine(c.blocks);
  if (!name) name = "«" + fl.replace(/[,.;:!?—–-]+$/, "") + "…»";
  name = name.replace(/\.{3}/g, "…").replace(/…+/g, "…").replace(/…\.+/g, "…");
  const titled = !/^«/.test(name);
  const num = /^\d+$/.test(p.num || "") ? +p.num : null;
  let deLabel = cleanInline(p.de).replace(/^.*?«/, "«").replace(/\s*\(.*$/, "");
  if (!/«/.test(deLabel)) deLabel = cleanInline(p.de);
  const yearsM = (c.trf || "").match(/\((\d{4})\s*[—–-]\s*(\d{4})\)/);
  const date = cleanInline((c.date || "").split("<ref")[0]).replace(/,?\s*опубл\..*$/i, "").slice(0, 40);
  let tr = c.tr, html = verseHtml(c.blocks), alt = null, first = fl;
  if (/Fichtenbaum/.test(p.de)) {
    alt = { tr: c.tr, date, html };
    tr = LERMONTOV.tr; html = verseHtml([LERMONTOV.text]); first = "На севере диком стоит одиноко";
    name = "«На севере диком стоит одиноко…»";
  }
  return { num, titled, name, first, html, tr, date: alt ? LERMONTOV.date : date, years: yearsM ? `${yearsM[1]}–${yearsM[2]}` : "", de: deLabel, alt };
}

const pages = [];
const chunk = (arr, n) => { const out = []; const size = Math.ceil(arr.length / n); for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size)); return out; };
for (const part of PARTS) {
  const cyc = book.find((c) => c.title === part.key);
  const secs = cyc.sections.filter((s) => !/1823/.test(s.name));
  if (part.subs) {
    for (const s of secs) {
      const sub = part.subs[s.name]; if (!sub) continue;
      const poems = s.poems.filter((p) => p.chosen).map(prepPoem);
      let k = 0; poems.forEach((p) => { if (p.num == null && !p.titled) p.num = ++k; });
      pages.push({ slug: sub.slug, part: part.short, partObj: part, title: sub.title || s.name, de: sub.de, intro: sub.intro, poems });
    }
  } else {
    let poems = secs.flatMap((s) => s.poems).filter((p) => p.chosen && !/Steiget auf/.test(p.de)).map(prepPoem);
    const groups = chunk(poems, part.parts || 1);
    groups.forEach((g, i) => {
      const nums = g.map((p) => p.num).filter((x) => x != null);
      let range = nums.length ? (nums.length > 1 ? `${roman(Math.min(...nums))}–${roman(Math.max(...nums))}` : roman(nums[0])) : "";
      const hasProlog = g.some((p) => p.num == null && /Пролог|рыцарь/i.test(p.name + p.de));
      const hasBallads = g.some((p) => p.num == null && p.titled && !/Пролог/i.test(p.name));
      if (hasProlog && /intermezzo/.test(part.slug)) range = "Пролог, " + range;
      if (hasBallads && part.parts > 1) range += (range ? " и баллады" : "Баллады");
      const title = part.parts > 1 ? `Часть ${i + 1}` : part.short;
      pages.push({ slug: part.parts > 1 ? `${part.slug}-${i + 1}` : part.slug, part: part.short, partObj: part, title, range, de: part.de.split(" · ")[0], intro: i === 0 ? part.intro : "", poems: g });
    });
  }
}
// id и подписи
for (const pg of pages) {
  const used = new Set();
  pg.poems.forEach((p, i) => {
    let id = p.num != null ? "n" + p.num : "t" + (i + 1);
    while (used.has(id)) id += "x"; used.add(id); p.id = id;
    p.label = (p.num != null && !p.titled ? roman(p.num) + ". " : "") + p.name;
    if (!p.titled && p.num == null) p.label = p.name;
    (TRANSLATORS[p.tr] ||= { years: p.years, list: [] }).list.push({ pg, p });
    if (!TRANSLATORS[p.tr].years && p.years) TRANSLATORS[p.tr].years = p.years;
  });
  if (!pg.range) pg.range = "";
}
TRANSLATORS[LERMONTOV.tr].years = "1814–1841";
const total = pages.reduce((a, p) => a + p.poems.length, 0);

/* ---------- шаблон ---------- */
const ICON = {
  toc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  bm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  set: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19 9 5l5 14M6 14h6M15 19l3-8 3 8M16 16h4"/></svg>',
};
function layout({ slug, kind, title, where, content, prev, next, desc }) {
  return `<!doctype html>
<html lang="ru" data-theme="paper">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc || "Генрих Гейне. «Книга песен» в классических русских переводах: удобное чтение, темы оформления, закладки и оглавление.")}">
<meta name="theme-color" content="#f7f2e8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=PT+Sans&family=PT+Serif:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css">
${prev ? `<link rel="prev" href="${prev.slug}.html">` : ""}${next ? `<link rel="next" href="${next.slug}.html">` : ""}
<script>try{var s=JSON.parse(localStorage.getItem("kp:settings"));if(s){var d=document.documentElement;d.setAttribute("data-theme",s.theme);d.setAttribute("data-font",s.font);d.style.setProperty("--fs",s.size+"px");d.style.setProperty("--lh",s.lh)}}catch(e){}</script>
</head>
<body data-page="${slug}" data-kind="${kind}">
<header class="topbar">
<button class="tbtn" data-open="toc" type="button">${ICON.toc}<span class="lbl">Оглавление</span></button>
<a class="brand" href="index.html">Книга песен</a>
<div class="where">${where || "Генрих Гейне"}</div>
<button class="tbtn" data-open="bm" type="button">${ICON.bm}<span class="lbl">Закладки</span></button>
<button class="tbtn" data-open="set" type="button" aria-label="Оформление">${ICON.set}</button>
</header>
${content}
<footer class="site-foot">
<nav><a href="index.html">Содержание</a><a href="o-knige.html">О книге</a><a href="ukazatel.html">Указатель первых строк</a><a href="perevodchiki.html">Переводчики</a></nav>
<div>Генрих Гейне · «Книга песен» (Buch der Lieder, 1827) · русские переводы XIX — начала XX века, находящиеся в общественном достоянии</div>
</footer>
<script src="js/book.js"></script>
<script src="js/reader.js"></script>
</body>
</html>
`;
}

/* ---------- страницы чтения ---------- */
pages.forEach((pg, i) => {
  const prev = pages[i - 1], next = pages[i + 1];
  const poemsHtml = pg.poems.map((p) => {
    const head = `<div class="poem-head">${p.num != null && !(p.titled && pg.slug.startsWith("severnoe")) ? `<span class="num">${roman(p.num)}</span>` : ""}${p.titled ? `<h2>${esc(p.name)}</h2>` : ""}</div>`;
    const alt = p.alt ? `<details class="alt"><summary>Другой перевод — ${esc(shortName(p.alt.tr))}</summary><div class="verse">${p.alt.html}</div><div class="poem-foot">Перевод: ${esc(shortName(p.alt.tr))}${p.alt.date ? " · " + esc(p.alt.date) : ""}</div></details>` : "";
    return `<article class="poem" id="${p.id}" data-label="${esc(p.label)}">
${head}
<div class="verse">
${p.html}
</div>
<div class="poem-foot">Перевод: ${esc(shortName(p.tr))}${p.date ? " · " + esc(p.date) : ""}<br><span class="de">${esc(p.de)}</span></div>
${alt}
</article>`;
  }).join("\n");
  const where = `${pg.part} · ${pg.title}${pg.range && pg.title.startsWith("Часть") ? " · " + pg.range : ""}`;
  const content = `<main class="reader">
<div class="crumbs"><a href="index.html">Книга песен</a> · ${esc(pg.partObj.n)}. ${esc(pg.part)}</div>
<div class="ch-head">
<div class="kicker">${esc(pg.partObj.n)} · ${esc(pg.part)}</div>
<h1>${esc(pg.title === pg.part ? pg.part : pg.title)}</h1>
<div class="de">${esc(pg.de)}${pg.range ? " · " + esc(pg.range) : ""}</div>
${pg.intro ? `<p class="intro">${esc(pg.intro)}</p>` : ""}
<div class="orn">✦ ✦ ✦</div>
</div>
${poemsHtml}
</main>
<nav class="pager">
${prev ? `<a class="prev" href="${prev.slug}.html"><small>← Назад</small><span>${esc(prev.title.startsWith("Часть") ? prev.part + ", " + prev.title.toLowerCase() : prev.title)}</span></a>` : `<a class="prev" href="index.html"><small>← К обложке</small><span>Содержание</span></a>`}
${next ? `<a class="next" href="${next.slug}.html"><small>Далее →</small><span>${esc(next.title.startsWith("Часть") ? next.part + ", " + next.title.toLowerCase() : next.title)}</span></a>` : `<a class="next" href="o-knige.html"><small>Послесловие →</small><span>О книге</span></a>`}
</nav>`;
  fs.writeFileSync(path.join(PUB, pg.slug + ".html"), layout({ slug: pg.slug, kind: "chapter", title: `${pg.title === pg.part ? pg.part : pg.part + ". " + pg.title} — Генрих Гейне, «Книга песен»`, where: esc(where), content, prev: prev || { slug: "index" }, next: next || { slug: "o-knige" }, desc: `${pg.part}: ${pg.title}. ${pg.intro || pg.partObj.desc}` }));
});

/* ---------- данные для скрипта ---------- */
fs.mkdirSync(path.join(PUB, "js"), { recursive: true });
fs.writeFileSync(path.join(PUB, "js/book.js"), "window.BOOK=" + JSON.stringify({ total, pages: pages.map((p) => ({ slug: p.slug, part: p.partObj.n + ". " + p.part, title: p.title + (p.range && p.title.startsWith("Часть") ? " · " + p.range : ""), count: p.poems.length })) }) + ";\n");

/* ---------- главная ---------- */
const partsHtml = PARTS.map((part) => {
  const pp = pages.filter((p) => p.partObj === part);
  const cards = pp.map((p) => `<a class="card" data-slug="${p.slug}" href="${p.slug}.html">
<span class="k">${esc(p.de)}${p.range ? " · " + esc(p.range) : ""}</span>
<h4>${esc(p.title)}</h4>
<p>${esc(p.poems[0].first)}…</p>
<span class="foot"><span>${p.poems.length} ${plural(p.poems.length, "стихотворение", "стихотворения", "стихотворений")}</span><span>читать →</span></span>
</a>`).join("\n");
  return `<section class="part">
<div class="part-head"><span class="pn">${part.n}</span><div><h3>${esc(part.short)}</h3><div class="de">${esc(part.de)}</div></div></div>
<p class="part-desc">${esc(part.desc)}</p>
<div class="cards">${cards}</div>
</section>`;
}).join("\n");
function plural(n, a, b, c) { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; }
const homeContent = `<main>
<section class="hero"><div class="wrap">
<div class="ornament">✦ ✦ ✦</div>
<div class="author">Генрих Гейне</div>
<h1>Книга песен</h1>
<div class="orig">Buch der Lieder · Гамбург, 1827</div>
<p class="lead">Первый и самый знаменитый поэтический сборник Гейне — пять разделов, от юношеских баллад до свободных стихов о Северном море. ${total} ${plural(total, "стихотворение", "стихотворения", "стихотворений")} в классических русских переводах Лермонтова, Тютчева, Фета, Блока, Михайлова, Майкова, Плещеева и других.</p>
<div class="cta"><a class="btn primary" href="${pages[0].slug}.html">Начать чтение</a><a class="btn ghost" id="btn-continue" href="#" style="display:none">Продолжить</a><a class="btn ghost" href="o-knige.html">О книге</a></div>
<div class="continue" id="continue"></div>
<blockquote class="epi" style="border:0;padding:0">Из слёз моих много родится<br>Роскошных и пёстрых цветов,<br>И вздохи мои обратятся<br>В полуночный хор соловьёв.<cite>«Лирическое интермеццо», II · перевод А. А. Фета</cite></blockquote>
<div class="stats"><div><b>5</b>разделов</div><div><b>${pages.length}</b>страниц чтения</div><div><b>${total}</b>стихотворений</div><div><b>${Object.keys(TRANSLATORS).length}</b>переводчиков</div><div><b id="stat-read">0 / ${pages.length}</b>прочитано</div></div>
</div></section>
<section class="contents"><div class="wrap">
<h2 class="section-title">Содержание</h2>
<p class="section-sub">Порядок разделов и стихотворений — по первому изданию 1827 года. Каждое стихотворение дано в одном из классических переводов; под текстом указаны переводчик, дата и первая строка оригинала.</p>
${partsHtml}
<div class="extra-links">
<a class="card" href="o-knige.html"><span class="k">Послесловие</span><h4>О книге и об авторе</h4><p>Как создавалась «Книга песен», её музыкальная судьба и русские переводы.</p></a>
<a class="card" href="ukazatel.html"><span class="k">Справочное</span><h4>Указатель первых строк</h4><p>Все стихотворения по алфавиту с быстрым поиском.</p></a>
<a class="card" href="perevodchiki.html"><span class="k">Справочное</span><h4>Переводчики</h4><p>${Object.keys(TRANSLATORS).length} русских поэтов и переводчиков — и что перевёл каждый.</p></a>
</div>
</div></section>
</main>`;
let home = layout({ slug: "index", kind: "home", title: "Генрих Гейне — Книга песен", where: "Генрих Гейне · Книга песен", content: homeContent, next: pages[0] });
fs.writeFileSync(path.join(ROOT, "index.html"), home);

/* ---------- указатель первых строк ---------- */
const entries = pages.flatMap((pg) => pg.poems.map((p) => ({ first: p.first.replace(/^[«"„(\s—–-]+/, ""), p, pg }))).sort((a, b) => a.first.localeCompare(b.first, "ru"));
const byLetter = {};
for (const e of entries) { const L = (e.first[0] || "#").toUpperCase(); (byLetter[L] ||= []).push(e); }
const idxHtml = Object.entries(byLetter).map(([L, list]) => `<div class="idx-block"><div class="idx-letter">${esc(L)}</div><ul class="idx-list">${list.map((e) => `<li><a href="${e.pg.slug}.html#${e.p.id}">${esc(e.first)}${e.p.titled ? ` <em style="color:var(--muted)">(${esc(e.p.name)})</em>` : ""}</a><span>${esc(e.pg.part)}${e.p.num != null ? ", " + roman(e.p.num) : ""}<br>${esc(shortName(e.p.tr))}</span></li>`).join("")}</ul></div>`).join("\n");
fs.writeFileSync(path.join(PUB, "ukazatel.html"), layout({ slug: "ukazatel", kind: "prose", title: "Указатель первых строк — Генрих Гейне, «Книга песен»", where: "Указатель первых строк", content: `<main class="prose" style="max-width:48rem"><div class="crumbs"><a href="index.html">Книга песен</a> · Справочное</div><h1>Указатель первых строк</h1><div class="idx-search"><input id="idx-q" type="search" placeholder="Найти по строке, названию или переводчику…" autocomplete="off"></div>${idxHtml}</main>` }));

/* ---------- переводчики ---------- */
const trHtml = Object.entries(TRANSLATORS).sort((a, b) => b[1].list.length - a[1].list.length || a[0].localeCompare(b[0], "ru")).map(([name, t]) => `<div class="tr-card"><h3>${esc(name)}</h3><div class="yrs">${t.years ? esc(t.years) + " · " : ""}${t.list.length} ${plural(t.list.length, "перевод", "перевода", "переводов")}</div><ul>${t.list.map(({ pg, p }) => `<li><a href="${pg.slug}.html#${p.id}">${esc(p.titled ? p.name : p.first)}</a></li>`).join("")}</ul></div>`).join("\n");
fs.writeFileSync(path.join(PUB, "perevodchiki.html"), layout({ slug: "perevodchiki", kind: "prose", title: "Переводчики — Генрих Гейне, «Книга песен»", where: "Переводчики", content: `<main class="prose" style="max-width:48rem"><div class="crumbs"><a href="index.html">Книга песен</a> · Справочное</div><h1>Переводчики</h1><p>«Книгу песен» начали переводить на русский язык ещё при жизни Гейне: первым был Фёдор Тютчев, познакомившийся с поэтом в Мюнхене в 1828 году. За ним последовали Лермонтов, Фет, Майков, Мей, Плещеев; Михаил Михайлов посвятил Гейне многие годы, а в начале XX века Александр Блок редактировал и сам переводил стихи для собрания сочинений. Здесь собраны все переводчики, чьи тексты вошли в это издание.</p>${trHtml}</main>` }));

/* ---------- о книге ---------- */
const about = fs.readFileSync(path.join(__dirname, "about.html"), "utf8");
fs.writeFileSync(path.join(PUB, "o-knige.html"), layout({ slug: "o-knige", kind: "prose", title: "О книге и об авторе — Генрих Гейне, «Книга песен»", where: "О книге и об авторе", content: about.replace("{{TOTAL}}", total), prev: pages[pages.length - 1] }));

console.log("pages:", pages.map((p) => p.slug + "(" + p.poems.length + ")").join(" "), "total", total);
