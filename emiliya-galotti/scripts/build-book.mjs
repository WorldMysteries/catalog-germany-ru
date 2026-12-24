// Собирает страницы книги из content/*.txt
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const SPEAKERS = ["Камилло Рота", "Камердинер", "Принц", "Конти", "Маринелли", "Клавдия", "Пирро", "Одоардо", "Анджело", "Эмилия", "Аппиани", "Баттиста", "Орсина"];
const ROMAN = ["I", "II", "III", "IV", "V"];
const ACT_NAMES = ["Действие первое", "Действие второе", "Действие третье", "Действие четвертое", "Действие пятое"];
const speakerRe = new RegExp(`^(${SPEAKERS.join("|")})(?:\\s*(\\([^)]*\\)))?\\.(?:\\s+(.*))?$`);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const remarks = (s) => esc(s).replace(/\([^)]*\)/g, (m) => `<em>${m}</em>`);

const acts = [1, 2, 3, 4, 5].map((n) => {
  const act = { n, setting: "", scenes: [] };
  let scene;
  for (const raw of readFileSync(`content/act${n}.txt`, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("## ")) act.setting = line.slice(3);
    else if (line.startsWith("=== ")) act.scenes.push((scene = { a: n, n: +line.slice(4), cast: "", blocks: [] }));
    else if (line.startsWith("@ ")) scene.cast = line.slice(2);
    else scene.blocks.push(line);
  }
  return act;
});

const all = acts.flatMap((a) => a.scenes);
const file = (s) => `d${s.a}-${s.n}.html`;

function body(blocks) {
  return blocks.map((b) => {
    if (b.startsWith("* ")) return `<p class="stage">${esc(b.slice(2))}</p>`;
    const m = b.match(speakerRe);
    if (!m) return `<p class="cont">${remarks(b)}</p>`;
    const [, who, dir, text = ""] = m;
    return `<p class="line"><b class="who">${who}</b>${dir ? ` <em>${esc(dir)}</em>` : ""} ${remarks(text)}</p>`;
  }).join("\n");
}

const translator = (n) => (n <= 2 ? "Перевод Н. М. Карамзина" : "Новый перевод с немецкого");

function page({ title, main, id = "", prev = "", next = "", label = "", progress = 0, cls = "" }) {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap">
<link rel="stylesheet" href="./style.css">
<script src="./theme.js"></script>
</head>
<body class="${cls}" data-id="${id}" data-label="${label}" data-prev="${prev}" data-next="${next}">
<div class="bar"><i id="progress" data-base="${progress}" data-step="${id ? 100 / all.length : 0}"></i></div>
<header class="top">
  <a class="brand" href="./index.html">Эмилия Галотти</a>
  <nav>
    <button id="tocBtn" aria-expanded="false" aria-controls="toc">Оглавление</button>
    <button id="setBtn" aria-expanded="false" aria-controls="settings" aria-label="Настройки чтения">Аа</button>
  </nav>
</header>
<div id="settings" class="panel settings" hidden>
  <p>Оформление</p>
  <div class="row"><button data-theme-set="light">Светлое</button><button data-theme-set="sepia">Сепия</button><button data-theme-set="dark">Ночное</button></div>
  <p>Размер букв</p>
  <div class="row"><button data-size="-1" aria-label="Меньше">А−</button><output id="sizeOut"></output><button data-size="1" aria-label="Больше">А+</button></div>
</div>
<aside id="toc" class="panel toc" hidden>
  <a href="./index.html">Обложка</a>
  <a href="./personazhi.html">Действующие лица</a>
  <a href="./o-piese.html">О пьесе и переводе</a>
  ${acts.map((a) => `<h3>${ACT_NAMES[a.n - 1]}</h3><div class="grid">${a.scenes.map((s) => `<a href="./${file(s)}" data-scene="${s.a}-${s.n}" title="${esc(s.cast)}">${s.n}</a>`).join("")}</div>`).join("\n  ")}
  <p class="hint">Цифры — номера явлений</p>
</aside>
<main>
${main}
</main>
<script src="./reader.js"></script>
</body>
</html>
`;
}

mkdirSync("public", { recursive: true });

all.forEach((s, i) => {
  const act = acts[s.a - 1];
  const prev = i ? file(all[i - 1]) : "personazhi.html";
  const next = i < all.length - 1 ? file(all[i + 1]) : "o-piese.html";
  const label = `Действие ${ROMAN[s.a - 1]}, явление ${s.n}`;
  writeFileSync(`public/${file(s)}`, page({
    title: `${label} — Эмилия Галотти`, id: `${s.a}-${s.n}`, label, prev, next, progress: (i * 100) / all.length,
    main: `<article class="scene">
<header class="head">
  <p class="kicker">${ACT_NAMES[s.a - 1]} · ${translator(s.a)}</p>
  <h1>Явление ${s.n}</h1>
  <p class="cast">${esc(s.cast)}</p>
  ${s.n === 1 ? `<p class="setting">${esc(act.setting)}</p>` : ""}
</header>
${body(s.blocks)}
${i === all.length - 1 ? '<p class="fin">Конец</p>' : s.n === act.scenes.length ? '<p class="fin">Занавес</p>' : ""}
</article>
<nav class="pager">
  <a href="./${prev}"><small>Назад</small>${i ? `Действие ${ROMAN[all[i - 1].a - 1]}, явл. ${all[i - 1].n}` : "Действующие лица"}</a>
  <a href="./${next}"><small>Дальше</small>${i < all.length - 1 ? `Действие ${ROMAN[all[i + 1].a - 1]}, явл. ${all[i + 1].n}` : "О пьесе"}</a>
</nav>`,
  }));
});

const people = [
  ["Эмилия Галотти", "Девушка из честной семьи, невеста графа Аппиани. Набожна, робка и вместе с тем решительна."],
  ["Одоардо Галотти", "Отец Эмилии, полковник. Прям, горд, вспыльчив, не доверяет двору."],
  ["Клавдия Галотти", "Мать Эмилии. Нежна и доверчива; городская жизнь прельщает ее."],
  ["Гетторе Гонзага, принц Гвастальский", "Молодой правитель, привыкший получать желаемое. Просвещен, любезен и слаб."],
  ["Маринелли", "Камергер принца. Ловкий придворный, готовый на всё ради милости государя."],
  ["Граф Аппиани", "Жених Эмилии. Благороден, задумчив, чужд придворных искательств."],
  ["Графиня Орсина", "Оставленная возлюбленная принца. Умна, горда и близка к отчаянию."],
  ["Камилло Рота", "Советник принца, человек совести."],
  ["Конти", "Живописец, чей портрет разжигает страсть принца."],
  ["Анджело", "Наемный убийца."],
  ["Пирро", "Слуга в доме Галотти."],
  ["Баттиста", "Слуга Маринелли."],
];

writeFileSync("public/personazhi.html", page({
  title: "Действующие лица — Эмилия Галотти", prev: "index.html", next: "d1-1.html",
  main: `<article><header class="head"><h1>Действующие лица</h1></header>
<dl class="people">${people.map(([n, d]) => `<div><dt>${n}</dt><dd>${d}</dd></div>`).join("")}</dl>
<p class="note">А также камердинер принца и слуги. Место действия — Италия, княжество Гвасталла. Все события умещаются в один день.</p></article>
<nav class="pager"><a href="./index.html"><small>Назад</small>Обложка</a><a href="./d1-1.html"><small>Дальше</small>Действие I, явл. 1</a></nav>`,
}));

writeFileSync("public/o-piese.html", page({
  title: "О пьесе и переводе — Эмилия Галотти", prev: "d5-8.html",
  main: `<article class="prose"><header class="head"><h1>О пьесе и переводе</h1></header>
<p>Готхольд Эфраим Лессинг (1729–1781) — немецкий драматург, критик и мыслитель эпохи Просвещения. «Эмилию Галотти» он закончил в 1772 году; в том же году ее впервые сыграли в Брауншвейге.</p>
<p>В основу положено римское предание о Виргинии, которую отец убил, чтобы спасти от посягательств властителя. Лессинг перенес его в небольшое итальянское княжество и обратил в «мещанскую трагедию»: в центре ее — частная семья, столкнувшаяся с произволом двора.</p>
<h2>О тексте этого издания</h2>
<p><b>Действия I и II</b> даны в переводе Н. М. Карамзина (1787). Сохранены язык и правописание электронной публикации, в том числе обороты XVIII века.</p>
<p><b>Действия III–V</b> переведены с немецкого оригинала специально для этого издания с помощью искусственного интеллекта. Это не перевод Карамзина; слог намеренно приближен к старинному. Для цитирования в учебных и научных работах сверяйтесь с печатным изданием.</p>
<p class="note">Источники: русская Викитека (перевод Карамзина, действия I–II); Project Gutenberg, № 9108 (немецкий оригинал).</p></article>
<nav class="pager"><a href="./d5-8.html"><small>Назад</small>Действие V, явл. 8</a><a href="./index.html"><small>Дальше</small>На обложку</a></nav>`,
}));

const summaries = [
  "Кабинет принца. Портрет, весть о свадьбе и роковое поручение.",
  "Дом Галотти. Встреча в церкви, жених и незваный гость.",
  "Замок Дозало. Выстрелы на дороге и мнимое спасение.",
  "Приезд графини Орсины. Правда выходит наружу.",
  "Отец и дочь. Сорванная роза.",
];

writeFileSync("index.html", page({
  title: "Эмилия Галотти — Готхольд Эфраим Лессинг", cls: "home", next: "personazhi.html",
  main: `<section class="hero">
  <img src="./cover.jpg" alt="Роза и кинжал, гравюра">
  <div>
    <p class="kicker">Готхольд Эфраим Лессинг</p>
    <h1>Эмилия<br>Галотти</h1>
    <p class="sub">Трагедия в пяти действиях · 1772</p>
    <blockquote>«Сорвана роза, прежде чем буря оборвала ее лепестки…»</blockquote>
    <p class="actions"><a class="btn" href="./d1-1.html">Начать чтение</a><a class="btn ghost" id="resume" href="./d1-1.html" hidden></a></p>
    <p class="links"><a href="./personazhi.html">Действующие лица</a><a href="./o-piese.html">О пьесе и переводе</a></p>
  </div>
</section>
<section class="acts">
${acts.map((a, i) => `<div class="act">
  <span class="num">${ROMAN[i]}</span>
  <div><h2><a href="./d${a.n}-1.html">${ACT_NAMES[i]}</a></h2><p>${summaries[i]}</p><p class="small">${translator(a.n)}</p>
  <ol>${a.scenes.map((s) => `<li><a href="./${file(s)}" data-scene="${s.a}-${s.n}"><span>Явление ${s.n}</span><span>${esc(s.cast.replace(/\.$/, ""))}</span></a></li>`).join("")}</ol></div>
</div>`).join("\n")}
</section>`,
}));
console.log("scenes:", all.length);
