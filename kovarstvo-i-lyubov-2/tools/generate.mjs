// Сборка страниц книги: node tools/generate.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ACTS, SCENE_ORD, SUMMARIES, CHARACTERS, NOTES, CAPTIONS, PLACE_EXTRA } from "./content.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const pub = path.join(root, "public");
const play = JSON.parse(fs.readFileSync(path.join(here, "play.json"), "utf8"));
const images = JSON.parse(fs.readFileSync(path.join(here, "images.json"), "utf8"));

/* ───────── подготовка данных ───────── */
const scenes = [];
play.acts.forEach((act) => act.scenes.forEach((s) => {
  const id = `${act.n}-${s.n}`;
  if (PLACE_EXTRA[id]) { s.place = PLACE_EXTRA[id]; s.newPlace = true; }
  else if (act.n === 4 && s.n > 6) s.place = PLACE_EXTRA["4-6"];
  scenes.push({ ...s, id, act: act.n, file: `d${act.n}-yav${s.n}.html`, sum: SUMMARIES[act.n - 1][s.n - 1] });
}));

const plain = (h) => h.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const speeches = (s) => s.items.flatMap((i) => (i.t === "s" ? [i] : i.t === "chorus" ? i.parts : []));
const textLength = (s) => s.items.reduce((n, i) => n + (i.h ? plain(i.h).length : i.parts ? i.parts.reduce((m, p) => m + p.h.length, 0) : 0), 0);
const minutes = (chars) => Math.max(1, Math.round(chars / 1100));
const speakers = (s) => [...new Set(speeches(s).map((p) => p.who))];
const sceneName = (s) => `Действие ${ACTS[s.act - 1].roman}, явление ${s.n}`;
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const actTitle = (n) => `Действие ${ACTS[n - 1].ord}`;
const plural = (n, one, few, many) => {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? few : many;
};

/* ───────── разметка текста ───────── */
const fmt = (h) => h.replace(/<i>\s*/g, '<i class="rem">').replace(/\s*<\/i>/g, "</i> ").replace(/<i class="rem"><\/i>/g, "").replace(/\s{2,}/g, " ").replace(/<\/i> ([,.;:!?])/g, "</i>$1").trim();

function annotator(sceneId, used) {
  return (html) => {
    for (const [id, re, where] of NOTES) {
      if (used.has(id) || (where && !where.includes(sceneId))) continue;
      const parts = html.split(/(<[^>]*>)/);
      for (let k = 0; k < parts.length; k++) {
        if (parts[k].startsWith("<") || !re.test(parts[k])) continue;
        // не вкладывать кнопку в кнопку
        const before = parts.slice(0, k).join("");
        if ((before.match(/<button/g) || []).length > (before.match(/<\/button>/g) || []).length) continue;
        parts[k] = parts[k].replace(re, (m) => `<button type="button" class="fn" data-n="${id}">${m}</button>`);
        used.add(id);
        break;
      }
      html = parts.join("");
    }
    return html;
  };
}

const noteBody = ([, , , head, text, src]) => `<b>${head}.</b> ${text}${src ? ` <small>${src[0].toUpperCase() + src.slice(1)}</small>` : ""}`;

function notesBlock(used) {
  if (!used.size) return "";
  return `<aside class="notes"><h2>Примечания</h2><ul>${NOTES.filter((n) => used.has(n[0])).map((n) => `<li id="note-${n[0]}">${noteBody(n)}</li>`).join("")}</ul></aside>`;
}

function figure(name, lazy = true, credit) {
  const [w, h] = images[name];
  const alt = CAPTIONS[name] || "Гравюра из издания 1901 года";
  const by = credit ?? (name === "09" || name === "26" ? "Д. Ходовецкий" : "Рисунок Генриха Лоссова");
  return `<figure class="plate"><button type="button" class="zoom" aria-label="Увеличить гравюру: ${alt.replace(/"/g, "&quot;")}"><img src="assets/img/${name}.jpg" width="${w}" height="${h}" style="width:min(100%,${Math.min(w, Math.round((544 * w) / h))}px);aspect-ratio:${w}/${h}" alt="${alt.replace(/"/g, "&quot;")}"${lazy ? ' loading="lazy"' : ""}></button><figcaption>${alt}<small>${by}</small></figcaption></figure>`;
}

const ornament = (name) => `<div class="vignette" aria-hidden="true"><img src="assets/img/${name}.jpg" width="${images[name][0]}" height="${images[name][1]}" alt="" loading="lazy"></div>`;

/** Разбивает начальную ремарку реплики, чтобы поставить ее рядом с именем. */
function splitLead(h) {
  const m = h.match(/^<i>\s*(\((?:[^<])*?\))\s*\.?\s*<\/i>\s*\.?\s*/);
  return m ? [m[1], h.slice(m[0].length)] : ["", h];
}

function speechHtml(p, id, note) {
  const [lead, rest] = splitLead(p.h);
  const rem = lead ? ` <i class="rem">${lead}</i>` : "";
  const say = rest.trim() ? `<p class="say">${note(fmt(rest))}</p>` : "";
  return `<div class="line" id="${id}" data-who="${p.k}"><p class="who"><span class="name">${p.who}</span>${rem}</p>${say}</div>`;
}

/** prefix — приставка к якорям реплик (на странице действия). */
function sceneText(s, prefix, note) {
  const out = [];
  let r = 0;
  for (let i = 0; i < s.items.length; i++) {
    const it = s.items[i];
    if (it.t === "s") out.push(speechHtml(it, `${prefix}r${++r}`, note));
    else if (it.t === "cont") out.push(`<div class="line cont" id="${prefix}r${++r}" data-who="${it.k}"><p class="say">${note(fmt(it.h))}</p></div>`);
    else if (it.t === "chorus") out.push(`<div class="chorus"><p class="chorus-label">Все вместе</p>${it.parts.map((p) => speechHtml(p, `${prefix}r${++r}`, note)).join("")}</div>`);
    else if (it.t === "dir") out.push(`<p class="stage">${note(it.h.replace(/<i>|<\/i>/g, ""))}</p>`);
    else if (it.t === "letter") {
      const paras = [];
      while (s.items[i] && (s.items[i].t === "letter" || s.items[i].t === "sign")) {
        const x = s.items[i++];
        paras.push(x.t === "sign" ? `<p class="sign">${x.h}</p>` : `<p>${note(fmt(x.h))}</p>`);
      }
      i--;
      out.push(`<blockquote class="letter">${paras.join("")}</blockquote>`);
    } else if (it.t === "img") out.push(figure(it.f));
    else if (it.t === "orn") out.push(ornament(it.f));
  }
  return out.join("\n");
}

const castHtml = (c) => (c ? `<p class="cast">${c.replace(/<i>/g, "<i>").replace(/\s+<\/i>/g, "</i> ")}</p>` : "");

/* ───────── каркас страницы ───────── */
const NAV = [
  ["index.html#toc", "Оглавление"],
  ["personazhi.html", "Персонажи"],
  ["primechaniya.html", "Примечания"],
  ["illyustracii.html", "Гравюры"],
  ["o-pese.html", "О пьесе"],
  ["poisk.html", "Поиск"],
];

const themeInit = `(function(){var d=document.documentElement,g=function(k){try{return JSON.parse(localStorage.getItem("kil:"+k))}catch(e){return null}};var t=g("theme")||(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"night":"paper");d.setAttribute("data-theme",t);var f=g("fs");if(f)d.setAttribute("data-fs",f);var n=g("font");if(n)d.setAttribute("data-font",n);if(g("norem"))d.classList.add("no-rem")})();`;

const icon = {
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
};

function drawer(current) {
  const act = (a) => `<div class="d-act"><a href="deystvie-${a.n}.html">${actTitle(a.n)}</a><div class="d-grid">${scenes.filter((s) => s.act === a.n).map((s) => `<a href="${s.file}" title="${s.sum.replace(/"/g, "&quot;")}" aria-label="${sceneName(s)}"${s.file === current ? ' aria-current="page"' : ""}>${s.n}</a>`).join("")}</div></div>`;
  return `<div class="scrim" id="scrim" hidden></div>
<nav class="drawer" id="drawer" aria-label="Оглавление">
<div class="drawer-head"><strong>Оглавление</strong><button type="button" class="tbtn" id="drawer-close" aria-label="Закрыть оглавление">✕</button></div>
<div class="drawer-body">
<div class="d-links"><a href="index.html">Обложка</a>${NAV.slice(1).map(([u, t]) => `<a href="${u}">${t}</a>`).join("")}</div>
${play.acts.map(act).join("\n")}
</div></nav>`;
}

const settings = `<div class="pop" id="settings" hidden role="dialog" aria-label="Настройки чтения">
<h4>Оформление</h4><div class="seg"><button type="button" data-set="theme" data-val="paper">Бумага</button><button type="button" data-set="theme" data-val="sepia">Сепия</button><button type="button" data-set="theme" data-val="night">Ночь</button></div>
<h4>Размер текста</h4><div class="seg"><button type="button" data-set="fs" data-val="-" aria-label="Уменьшить">А−</button><button type="button" data-set="fs" data-val="0">Обычный</button><button type="button" data-set="fs" data-val="+" aria-label="Увеличить">А+</button></div>
<h4>Шрифт</h4><div class="seg"><button type="button" data-set="font" data-val="literata">Книжный</button><button type="button" data-set="font" data-val="garamond">Гарамон</button><button type="button" data-set="font" data-val="sans">Простой</button></div>
<label class="check"><input type="checkbox" id="no-rem"> Скрыть ремарки в тексте</label>
<p class="hint">Листать явления можно клавишами ← → или свайпом. Значок ленты рядом с именем сохраняет реплику в закладки.</p>
</div>`;

function layout({ file, title, desc, main, read = false, short, isRoot = false, extra = "" }) {
  const vi = isRoot ? " vite-ignore" : "";
  return `<!doctype html>
<html lang="ru" data-theme="paper">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc.replace(/"/g, "&quot;")}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%238b1e2d'/%3E%3Ctext x='32' y='44' font-family='Georgia,serif' font-size='36' text-anchor='middle' fill='%23f4eee1'%3EШ%3C/text%3E%3C/svg%3E"${vi}>
<script>${themeInit}</script>
<link rel="stylesheet" href="assets/style.css"${vi}>
</head>
<body data-page="${file}" data-title="${short || title}"${read ? " data-read" : ""}>
<a class="skip" href="#main">К тексту</a>
<div class="progress" aria-hidden="true"><span id="bar"></span></div>
<header class="top">
<div class="top-in">
<button type="button" class="tbtn" id="toc-btn" aria-controls="drawer" aria-expanded="false">${icon.menu}<span class="lbl">Явления</span></button>
<a class="brand" href="index.html">Коварство <em>и любовь</em></a>
<nav class="links" aria-label="Разделы">${NAV.map(([u, t]) => `<a href="${u}"${u === file ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
<div class="tools"><button type="button" class="tbtn" id="settings-btn" aria-controls="settings" aria-expanded="false" aria-label="Настройки чтения">Аа</button></div>
</div>
${settings}
</header>
${drawer(file)}
<main id="main">
${main}
</main>
<footer class="foot">
<p><strong>Фридрих Шиллер. «Коварство и любовь»</strong></p>
<p>Перевод М. Л. Михайлова. Рисунки Генриха Лоссова. Текст и гравюры — по изданию под редакцией С. А. Венгерова (Санкт-Петербург, 1901); находятся в общественном достоянии.</p>
</footer>
${extra}<script src="assets/app.js"${vi}></script>
</body>
</html>
`;
}

const write = (file, html) => fs.writeFileSync(path.join(file === "index.html" ? root : pub, file), html);

/* ───────── страницы явлений ───────── */
function pager(prev, next) {
  const a = (rel, cls, small, label, href) => `<a class="${cls}" rel="${rel}" href="${href}"><small>${small}</small><span>${label}</span></a>`;
  return `<nav class="pager" aria-label="Переход между страницами">${a("prev", "prev", "← Назад", prev[1], prev[0])}${a("next", "next", "Далее →", next[1], next[0])}</nav>`;
}

scenes.forEach((s, idx) => {
  const A = ACTS[s.act - 1];
  const prev = scenes[idx - 1];
  const next = scenes[idx + 1];
  const inAct = scenes.filter((x) => x.act === s.act);
  const used = new Set();
  const note = annotator(s.id, used);
  const cast = note(castHtml(s.cast));
  const text = sceneText(s, "", note);
  const main = `<article class="reader">
<p class="crumbs"><a href="index.html#toc">Оглавление</a> · <a href="deystvie-${s.act}.html">${actTitle(s.act)}</a> · ${s.n} из ${inAct.length}</p>
<nav class="steps" aria-label="Явления действия">${inAct.map((x) => `<a href="${x.file}" aria-label="${sceneName(x)}" title="Явление ${x.n}"${x.id === s.id ? ' aria-current="page"' : ""}></a>`).join("")}</nav>
<header class="ch-head">
<p class="kicker">${actTitle(s.act)}</p>
<h1>Явление ${SCENE_ORD[s.n - 1]}</h1>
<p class="place">${s.place}</p>
<div class="fleuron" aria-hidden="true">❦</div>
${cast}
</header>
<div class="ch-tools"><button type="button" class="chip" id="bm" aria-pressed="false">Закладка</button><span class="chip">≈ ${minutes(textLength(s))} мин чтения</span><div class="roles" id="roles"></div></div>
<div class="text">
${text}
</div>
${!next ? '<p class="curtain">Занавес</p>' : ""}
<div data-done="${s.file}"></div>
${notesBlock(used)}
${pager(
    prev ? [prev.file, prev.act === s.act ? `Явление ${prev.n}` : `${actTitle(prev.act)}, явление ${prev.n}`] : ["index.html#toc", "К оглавлению"],
    next ? [next.file, next.act === s.act ? `Явление ${next.n}` : actTitle(next.act)] : ["o-pese.html", "О пьесе"],
  )}
<p class="below"><a href="deystvie-${s.act}.html#yav-${s.n}">Читать всё действие на одной странице</a></p>
</article>`;
  write(s.file, layout({
    file: s.file,
    title: `${actTitle(s.act)}, явление ${s.n} — Коварство и любовь`,
    short: `${sceneName(s)}`,
    desc: `Фридрих Шиллер, «Коварство и любовь». ${actTitle(s.act)}, явление ${SCENE_ORD[s.n - 1]}. ${s.sum}`,
    read: true,
    main,
  }));
});

/* ───────── действия целиком ───────── */
play.acts.forEach((act) => {
  const n = act.n;
  const list = scenes.filter((s) => s.act === n);
  const used = new Set();
  const sections = list.map((s) => {
    const note = annotator(s.id, used);
    return `<section class="scene-sec" id="yav-${s.n}">
<header class="ch-head"><h2>Явление ${SCENE_ORD[s.n - 1]}</h2>${s.newPlace || s.n === 1 ? `<p class="place">${s.place}</p>` : ""}${note(castHtml(s.cast))}</header>
<div class="text">
${sceneText(s, `y${s.n}-`, note)}
</div>
<div data-done="${s.file}"></div>
</section>`;
  }).join("\n");
  const file = `deystvie-${n}.html`;
  const total = list.reduce((m, s) => m + textLength(s), 0);
  const main = `<article class="reader">
<p class="crumbs"><a href="index.html#toc">Оглавление</a> · действие целиком</p>
<header class="ch-head"><p class="kicker">${list.length} ${plural(list.length, "явление", "явления", "явлений")} · ≈ ${minutes(total)} мин</p><h1>${actTitle(n)}</h1></header>
<div class="ch-tools">${list.map((s) => `<a class="chip" href="#yav-${s.n}">${s.n}</a>`).join("")}<button type="button" class="chip" id="bm" aria-pressed="false">Закладка</button><div class="roles" id="roles"></div></div>
${sections}
<p class="curtain">${n === 5 ? "Занавес" : `Конец ${["первого", "второго", "третьего", "четвертого"][n - 1]} действия`}</p>
${notesBlock(used)}
${pager(
    n > 1 ? [`deystvie-${n - 1}.html`, actTitle(n - 1)] : ["index.html#toc", "К оглавлению"],
    n < 5 ? [`deystvie-${n + 1}.html`, actTitle(n + 1)] : ["o-pese.html", "О пьесе"],
  )}
</article>`;
  write(file, layout({ file, title: `${actTitle(n)} — Коварство и любовь`, short: `${actTitle(n)} целиком`, desc: `${actTitle(n)} трагедии Шиллера «Коварство и любовь» на одной странице.`, read: true, main }));
});

/* ───────── главная ───────── */
const totalChars = scenes.reduce((n, s) => n + textLength(s), 0);
const hours = Math.round((minutes(totalChars) / 60) * 2) / 2;

const toc = play.acts.map((act) => {
  const list = scenes.filter((s) => s.act === act.n);
  return `<section class="act" id="act-${act.n}">
<div class="act-head"><div><h3>${actTitle(act.n)}</h3><p>${ACTS[act.n - 1].sum}</p></div><a href="deystvie-${act.n}.html">Всё действие целиком →</a></div>
<ol class="toc">${list.map((s) => `<li><a href="${s.file}"><span class="num">${s.n}</span><span><span class="sum">${s.sum}</span><span class="ppl">${speakers(s).join(" · ")}</span></span><span class="min">${minutes(textLength(s))} мин</span></a></li>`).join("")}</ol>
</section>`;
}).join("\n");

write("index.html", layout({
  file: "index.html",
  isRoot: true,
  title: "Коварство и любовь — Фридрих Шиллер, читать полностью",
  desc: "Фридрих Шиллер, «Коварство и любовь»: полный текст мещанской трагедии в пяти действиях в переводе М. Л. Михайлова, с гравюрами и примечаниями.",
  main: `<section class="hero">
<div class="hero-art"><img src="assets/img/02.jpg" width="${images["02"][0]}" height="${images["02"][1]}" alt="Гравированный титульный лист «Коварство и любовь»" vite-ignore></div>
<div>
<p class="author">Фридрих Шиллер</p>
<h1>Коварство <em>и любовь</em></h1>
<p class="genre">Мещанская трагедия в пяти действиях, 1784<br>Перевод М. Л. Михайлова</p>
<blockquote>«Кто может разорвать союз двух сердец? разъединить тоны одного аккорда?»<footer>Фердинанд, действие первое</footer></blockquote>
<div class="cta">
<a class="btn primary" id="start" href="d1-yav1.html">Начать чтение</a>
<a class="btn primary" id="resume" href="#" hidden>Продолжить<small></small></a>
<a class="btn" href="#toc">Оглавление</a>
</div>
<ul class="facts"><li><b>5</b>действий</li><li><b>${scenes.length}</b>явлений</li><li><b>≈ ${String(hours).replace(".", ",")} ч</b>чтения</li><li><b id="read-count">0</b>прочитано явлений</li></ul>
</div>
</section>
<div class="band" aria-hidden="true"><img src="assets/img/03.jpg" width="${images["03"][0]}" height="${images["03"][1]}" alt="" vite-ignore></div>
<section class="saved" id="saved" hidden><h2>Ваши закладки</h2><ul></ul></section>
<section class="wrap" id="toc">
<h2>Оглавление</h2>
<p class="lead">Читайте по явлениям или целыми действиями. Место, на котором вы остановились, запоминается.</p>
${toc}
<p class="below"><a href="personazhi.html">Кто есть кто в пьесе</a> · <a href="o-pese.html">История пьесы</a> · <a href="poisk.html">Поиск по тексту</a></p>
</section>`,
}));

/* ───────── персонажи ───────── */
const appearances = (k) => scenes.filter((s) => speeches(s).some((p) => p.k === k));
const lineCount = (k) => scenes.reduce((n, s) => n + speeches(s).filter((p) => p.k === k).length, 0);

write("personazhi.html", layout({
  file: "personazhi.html",
  title: "Действующие лица — Коварство и любовь",
  desc: "Персонажи трагедии Шиллера «Коварство и любовь» и явления, в которых они участвуют.",
  main: `<div class="wrap">
<h1 class="page-title">Действующие лица</h1>
<p class="lead">Три мира пьесы: мещанский дом, дом первого министра и герцогский двор. Самого герцога зритель так и не увидит.</p>
${CHARACTERS.map((h) => `<section class="house"><h2>${h.house}</h2><div class="people">${h.list.map((c) => {
    const at = appearances(c.k);
    const n = lineCount(c.k);
    return `<article class="person" id="${c.k}">${c.img ? `<div class="portrait"><img src="assets/img/${c.img}.jpg" width="${images[c.img][0]}" height="${images[c.img][1]}" alt="${c.full}. Рисунок Генриха Лоссова" loading="lazy"></div>` : `<div class="portrait monogram" aria-hidden="true"><span>${c.name[0]}</span></div>`}
<h3>${c.full}</h3><p class="role">${c.role}</p><p>${c.text}</p>
<div class="where">${n} ${plural(n, "реплика", "реплики", "реплик")} · <a href="poisk.html?who=${encodeURIComponent(c.name)}">все реплики</a><br>${play.acts.map((a) => { const x = at.filter((s) => s.act === a.n); return x.length ? `${ACTS[a.n - 1].roman}: ${x.map((s) => `<a href="${s.file}" aria-label="${sceneName(s)}">${s.n}</a>`).join("")}` : ""; }).filter(Boolean).join("<br>")}</div></article>`;
  }).join("")}</div></section>`).join("\n")}
</div>`,
}));

/* ───────── примечания ───────── */
const noteScene = (n) => scenes.find((s) => s.id === n[2][0]);
write("primechaniya.html", layout({
  file: "primechaniya.html",
  title: "Примечания и словарь — Коварство и любовь",
  desc: "Примечания к трагедии «Коварство и любовь»: исторические комментарии, французские выражения, придворные чины.",
  main: `<div class="prose">
<h1 class="page-title">Примечания</h1>
<p>В тексте поясняемые слова подчеркнуты пунктиром и отмечены кружком — коснитесь их, чтобы прочитать пояснение, не отрываясь от чтения.</p>
${play.acts.map((a) => `<h2>${actTitle(a.n)}</h2><dl>${NOTES.filter((n) => noteScene(n).act === a.n).map((n) => `<dt>${n[3]}</dt><dd>${n[4]}${n[5] ? ` <em>(${cap(n[5]).toLowerCase()})</em>` : ""} — <a href="${noteScene(n).file}">явление ${noteScene(n).n}</a></dd>`).join("")}</dl>`).join("\n")}
</div>`,
}));

/* ───────── гравюры ───────── */
const gallery = ["04", "05", "06", "08", "10", "11", "13", "14", "15", "17", "19", "20", "22", "25", "27", "28", "16", "21", "23"];
write("illyustracii.html", layout({
  file: "illyustracii.html",
  title: "Гравюры — Коварство и любовь",
  desc: "Иллюстрации Генриха Лоссова и Даниеля Ходовецкого к трагедии «Коварство и любовь».",
  main: `<div class="wrap">
<h1 class="page-title">Гравюры</h1>
<p class="lead">Рисунки Генриха Лоссова из собрания сочинений Шиллера 1901 года и два листа Даниеля Ходовецкого. Нажмите на изображение, чтобы увеличить.</p>
<div class="gallery">${gallery.map((g) => figure(g)).join("")}</div>
${figure("09")}
${figure("26")}
</div>`,
}));

/* ───────── о пьесе ───────── */
write("o-pese.html", layout({
  file: "o-pese.html",
  title: "О пьесе — Коварство и любовь",
  desc: "История создания трагедии Шиллера «Коварство и любовь», ее премьера, прототипы, русский перевод.",
  main: `<article class="prose">
<h1 class="page-title">О пьесе</h1>
${ornament("01")}
<p>«Коварство и любовь» (<em>Kabale und Liebe</em>) — третья драма Фридриха Шиллера, вершина его юношеского творчества и самая известная немецкая «мещанская трагедия» XVIII века. Она принадлежит эпохе «Бури и натиска»: в ней страсть и личное достоинство восстают против сословных перегородок и произвола двора.</p>
<h2>Как она создавалась</h2>
<p>Замысел возник еще в Штутгарте, где полковой лекарь Шиллер отбывал арест за самовольную поездку на представление своих «Разбойников». Осенью 1782 года поэт бежал из владений герцога Вюртембергского и дописывал пьесу уже вдали от родины, в частности в деревне Бауэрбах.</p>
<p>Поначалу драма называлась по имени героини — «Луиза Миллерин». Название «Коварство и любовь» предложил актер и драматург Август Вильгельм Иффланд.</p>
<h2>Премьера и судьба</h2>
<p>Пьеса вышла из печати в Мангейме в 1784 году и в апреле того же года была поставлена во Франкфурте-на-Майне и в Мангейме. Успех был огромным. В 1849 году Джузеппе Верди написал по ней оперу «Луиза Миллер».</p>
<h2>Жизнь за сценой</h2>
<p>Зрители узнавали в пьесе современность. Невидимый герцог напоминает Карла-Евгения Вюртембергского с его расточительным двором; в леди Мильфорд видят поэтически преображенную Франциску фон Гогенгейм, его подругу. Сцена с камердинером во втором действии говорит о торговле солдатами, которых немецкие князья продавали Англии для войны в Америке.</p>
<h2>Переводчик</h2>
<p>Михаил Ларионович Михайлов (1829–1865) — поэт, прозаик, один из лучших переводчиков своего времени и участник революционного движения; умер в сибирской ссылке. Его перевод «Коварства и любви» (1857) долгие годы оставался основным русским текстом трагедии.</p>
<h2>Об этом издании</h2>
<p>Текст приводится полностью по собранию сочинений Шиллера под редакцией С. А. Венгерова (том II, Санкт-Петербург, 1901). Орфография приведена к современной с сохранением особенностей языка переводчика, исправлены явные опечатки. «Выходы» названы привычным словом «явления». Редакторские добавления заключены в квадратные скобки.</p>
<p><a href="d1-yav1.html">Перейти к первому явлению →</a></p>
</article>`,
}));

/* ───────── поиск ───────── */
const index = scenes.map((s) => {
  const rows = [];
  let r = 0;
  for (const it of s.items) {
    if (it.t === "s") rows.push([`r${++r}`, it.who, plain(it.h)]);
    else if (it.t === "cont") { const prev = [...rows].reverse().find((x) => x[1]); rows.push([`r${++r}`, prev ? prev[1] : "", plain(it.h)]); }
    else if (it.t === "chorus") it.parts.forEach((p) => rows.push([`r${++r}`, p.who, plain(p.h)]));
  }
  return [s.file, sceneName(s), rows];
});
fs.writeFileSync(path.join(pub, "assets", "search-data.js"), `window.KIL_SEARCH=${JSON.stringify(index)};\n`);

const who = [...new Set(scenes.flatMap((s) => speeches(s).map((p) => p.who)))];
write("poisk.html", layout({
  file: "poisk.html",
  title: "Поиск по тексту — Коварство и любовь",
  desc: "Поиск реплик и цитат в трагедии «Коварство и любовь».",
  extra: '<script src="assets/search-data.js"></script>\n',
  main: `<div class="prose">
<h1 class="page-title">Поиск по тексту</h1>
<div class="search-box" role="search"><label class="sr" for="q">Слово или фраза</label><input type="search" id="q" placeholder="Например: лимонад" autocomplete="off"><label class="sr" for="q-who">Персонаж</label><select id="q-who"><option value="">Все персонажи</option>${who.map((w) => `<option>${w}</option>`).join("")}</select></div>
<p class="count" id="count" aria-live="polite"></p>
<ol class="results" id="results"></ol>
</div>`,
}));

console.log(`Готово: ${scenes.length} явлений, ${play.acts.length} действий, ≈ ${minutes(totalChars)} мин чтения.`);
