// Генерирует статические страницы издания: index.html (корень) и остальные в public/.
import { writeFileSync, mkdirSync } from "fs";
import { chapters } from "./content.mjs";

const BOOK = "Песочный человек";
const AUTHOR = "Э. Т. А. Гофман";

const eye = (s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true"><path d="M4 32C12 18 22 12 32 12s20 6 28 20c-8 14-18 20-28 20S12 46 4 32z" fill="none" stroke="currentColor" stroke-width="3" style="color:var(--accent)"/><circle cx="32" cy="32" r="10" fill="var(--accent)"/><circle cx="35" cy="29" r="3" fill="var(--paper)"/></svg>`;

const extra = [
  { slug: "personazhi", title: "Герои и места" },
  { slug: "o-novelle", title: "О новелле" },
  { slug: "avtor", title: "Об авторе" },
];

function drawer(current) {
  const groups = {};
  chapters.forEach((c, i) => { (groups[c.part] ||= []).push([c, i]); });
  let h = `<div class="drawer-bg" id="drawerBg"></div><nav class="drawer" aria-label="Оглавление">
<div style="display:flex;justify-content:space-between;align-items:center"><h3>${BOOK}</h3><button class="btn" id="drawerClose" aria-label="Закрыть">✕</button></div>
<ol><li><a href="index.html"${current === "index" ? ' class="current"' : ""}><span class="num">⌂</span>Оглавление</a></li></ol>`;
  for (const part of Object.keys(groups)) {
    h += `<div class="sec">${part}</div><ol>`;
    for (const [c, i] of groups[part]) h += `<li><a href="${c.slug}.html" data-slug="${c.slug}"${current === c.slug ? ' class="current"' : ""}><span class="num">${i + 1}.</span>${c.title}</a></li>`;
    h += `</ol>`;
  }
  h += `<div class="sec">Приложения</div><ol>`;
  for (const e of extra) h += `<li><a href="${e.slug}.html"${current === e.slug ? ' class="current"' : ""}><span class="num">·</span>${e.title}</a></li>`;
  return h + `</ol></nav>`;
}

function layout({ slug, title, docTitle, description, body, chapter = false, prev, next }) {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${docTitle}</title>
<meta name="description" content="${description.replace(/"/g, "&quot;")}">
<meta name="theme-color" content="#8a2b1f">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&family=PT+Serif:ital,wght@0,400;0,700;1,400&display=swap">
<link rel="stylesheet" href="assets/book.css">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M4 32C12 18 22 12 32 12s20 6 28 20c-8 14-18 20-28 20S12 46 4 32z" fill="#f7f3ea" stroke="#8a2b1f" stroke-width="4"/><circle cx="32" cy="32" r="10" fill="#8a2b1f"/></svg>')}">
${prev ? `<link rel="prev" href="${prev.slug}.html">` : ""}${next ? `<link rel="next" href="${next.slug}.html">` : ""}
<script src="assets/book.js"></script>
</head>
<body data-page="${slug}" data-title="${title}"${chapter ? " data-chapter" : ""}>
<div class="progress" id="progress"></div>
<header class="bar"><div class="bar-in">
<button class="btn" id="tocBtn" aria-label="Оглавление" title="Оглавление">☰</button>
<a class="brand" href="index.html">${eye(26)}<span>${BOOK}</span></a>
${chapter ? `<button class="btn" id="bmBtn" aria-label="Закладка" title="Добавить закладку">☆</button>` : ""}
<a class="btn btn-hide-sm" href="personazhi.html" title="Герои и места">Герои</a>
<button class="btn" id="setBtn" aria-label="Настройки чтения" title="Настройки чтения">Aa</button>
</div></header>
<div class="panel" id="panel" role="dialog" aria-label="Настройки чтения">
<div class="lbl">Тема</div>
<div class="row"><button class="swatch sw-light" data-set-theme="light">Аа</button><button class="swatch sw-sepia" data-set-theme="sepia">Аа</button><button class="swatch sw-night" data-set-theme="night">Аа</button></div>
<div class="lbl">Размер текста</div>
<div class="row"><button class="btn" id="fsMinus">A−</button><span id="fsVal">19</span><button class="btn" id="fsPlus">A+</button><button class="btn" id="fsReset">↺</button></div>
<div class="lbl" style="margin-top:.4rem">Клавиши ← → листают главы</div>
</div>
${drawer(slug)}
${body}
<footer class="footer">
<div>${AUTHOR} · «${BOOK}» (Der Sandmann, 1816)</div>
<div style="margin-top:.5rem"><a href="index.html">Оглавление</a>·<a href="${chapters[0].slug}.html">Начало чтения</a>·<a href="personazhi.html">Герои и места</a>·<a href="o-novelle.html">О новелле</a>·<a href="avtor.html">Об авторе</a></div>
</footer>
</body>
</html>
`;
}

const outPublic = "public";
mkdirSync(outPublic, { recursive: true });
const total = chapters.reduce((s, c) => s + c.min, 0);

// ---- chapters ----
chapters.forEach((c, i) => {
  const prev = chapters[i - 1], next = chapters[i + 1];
  const body = `<main>
<p class="kicker">${c.part} · Глава ${i + 1} из ${chapters.length}</p>
<h1>${c.title}</h1>
<p class="lead">${c.desc}</p>
<div class="meta"><span>≈ ${c.min} мин чтения</span><span>${AUTHOR}</span><span>«${BOOK}»</span></div>
<article class="text">${c.text}</article>
<section class="scene"><h2>${c.scene.title}</h2><blockquote>${c.scene.text}</blockquote></section>
<h2>Действующие лица главы</h2>
<ul class="cast">${c.cast.map(([n, d]) => `<li><b>${n}</b> — ${d}</li>`).join("")}</ul>
<div class="note"><p><b>Комментарий.</b> ${c.note}</p></div>
<nav class="pager">
${prev ? `<a class="prev" href="${prev.slug}.html"><small>← Предыдущая глава</small>${prev.title}</a>` : `<a class="prev" href="index.html"><small>← К оглавлению</small>Оглавление</a>`}
${next ? `<a class="next" href="${next.slug}.html"><small>Следующая глава →</small>${next.title}</a>` : `<a class="next" href="o-novelle.html"><small>Дальше →</small>О новелле</a>`}
</nav>
</main>`;
  writeFileSync(`${outPublic}/${c.slug}.html`, layout({
    slug: c.slug, title: c.title, chapter: true, prev: prev || null, next: next || null,
    docTitle: `${c.title} — ${BOOK} — ${AUTHOR}`, description: c.desc, body,
  }));
});

// ---- index ----
const tocItems = (part) => chapters.map((c, i) => c.part !== part ? "" : `<li><a href="${c.slug}.html" data-slug="${c.slug}"><span class="n">${i + 1}</span><span><span class="t">${c.title}</span><span class="d">${c.desc}</span></span><span class="k">${c.min} мин</span></a></li>`).join("");
const indexBody = `<main class="wide">
<section class="hero">
${eye(84).replace("<svg", '<svg class="eye"')}
<div class="author">${AUTHOR}</div>
<h1>${BOOK}</h1>
<p class="lead">Новелла из цикла «Ночные этюды» (1816) — история студента Натанаэля, которого с детства преследует образ похитителя глаз. Одиннадцать глав-эпизодов с подробным пересказом, ключевыми сценами и комментариями.</p>
</section>
<blockquote class="epigraph" style="border:none;background:none"><p>«Ну, дети, в постель! Песочный человек идёт, я уже слышу».</p></blockquote>
<div class="resume" id="resume"></div>
<div class="cta"><a class="primary" href="${chapters[0].slug}.html">Начать чтение</a><a href="personazhi.html">Герои и места</a><a href="o-novelle.html">О новелле</a></div>
<div class="meta" style="justify-content:center"><span>${chapters.length} глав</span><span>≈ ${total} минут чтения</span><span>Прочитано: <b id="readCount">0</b> из ${chapters.length}</span></div>
<h2>Письма — три голоса</h2>
<p>Первая часть новеллы написана в форме переписки: два письма Натанаэля другу Лотару и ответ его невесты Клары.</p>
<ol class="toc">${tocItems("Письма")}</ol>
<h2>Повествование — от возвращения до башни</h2>
<p>После писем слово берёт рассказчик — друг героя, обращающийся к «благосклонному читателю».</p>
<ol class="toc">${tocItems("Повествование")}</ol>
<h2>Приложения</h2>
<ol class="toc">
<li><a href="personazhi.html"><span class="n">◉</span><span><span class="t">Герои и места</span><span class="d">Словарь действующих лиц, мест и ключевых предметов новеллы.</span></span></a></li>
<li><a href="o-novelle.html"><span class="n">◉</span><span><span class="t">О новелле</span><span class="d">История публикации, мотивы и толкования — от Фрейда до Оффенбаха и балета «Коппелия».</span></span></a></li>
<li><a href="avtor.html"><span class="n">◉</span><span><span class="t">Об авторе</span><span class="d">Юрист, композитор, художник и писатель: краткая биография Гофмана.</span></span></a></li>
</ol>
<h2>Мои закладки</h2>
<div class="marks" id="marksList"></div>
<div class="note">
<p>Деление на главы — редакционное: в оригинале новелла состоит из трёх писем и сплошного повествования. Каждая страница — подробный пересказ эпизода с ключевой сценой, списком действующих лиц и комментарием. Цитаты даны в редакционном переводе с немецкого оригинала, находящегося в общественном достоянии.</p>
<p>Тема оформления, размер шрифта, место остановки и закладки сохраняются в вашем браузере. <a href="#" id="resetProgress">Сбросить прогресс</a>.</p>
</div>
</main>`;
writeFileSync("index.html", layout({
  slug: "index", title: "Оглавление", docTitle: `${BOOK} — ${AUTHOR} — читать по главам`,
  description: "«Песочный человек» Э. Т. А. Гофмана: подробный пересказ по главам, ключевые сцены, герои и комментарии.",
  body: indexBody, next: chapters[0],
}));

// ---- characters ----
const people = [
  ["Натанаэль", "Главный герой, студент. Мечтательный поэт, с детства травмированный сказкой о Песочном человеке и смертью отца. Видит мир сквозь призму мистических страхов; влюбляется в автомат Олимпию; гибнет, бросившись с башни ратуши.", "barometry"],
  ["Клара", "Невеста Натанаэля, сирота, воспитанная его матерью. Воплощение ясного ума, жизнерадостности и здравого смысла. Натанаэль в гневе называет её «бездушным автоматом». В финале обретает семейное счастье.", "klara"],
  ["Лотар", "Брат Клары, друг и названый брат Натанаэля. Адресат его писем; вызывает его на дуэль, а в финале спасает сестру на башне.", "poema"],
  ["Адвокат Коппелиус", "Отвратительный старик, ночной гость и алхимический «мастер» отца Натанаэля. Для мальчика — живой Песочный человек. После взрыва исчезает; появляется снова в последней сцене.", "kabinet"],
  ["Джузеппе Коппола", "Пьемонтский торговец барометрами и оптикой. Продаёт Натанаэлю подзорную трубку; изготовил глаза для Олимпии. Натанаэль считает его двойником Коппелиуса.", "truba"],
  ["Профессор Спаланцани", "Профессор физики в G., создатель механизма Олимпии, которую выдаёт за свою дочь. После разоблачения покидает город.", "spalanzani"],
  ["Олимпия", "Автомат, «дочь» Спаланцани. Красивая, неподвижная, поёт и танцует с механической точностью, говорит лишь «Ах!». Предмет страсти Натанаэля.", "bal"],
  ["Зигмунд", "Университетский друг Натанаэля, трезво замечающий безжизненность Олимпии; удерживает друга во время приступа безумия.", "bal"],
  ["Отец Натанаэля", "Добрый, но скрытный человек, тайно занимавшийся алхимией с Коппелиусом. Погибает при взрыве.", "vzryv"],
  ["Мать Натанаэля", "Любящая и разумная женщина; объясняет детям, что Песочного человека не существует. Приютила Клару и Лотара.", "skazka"],
  ["Нянька", "Старая служанка, рассказавшая маленькому Натанаэлю страшную сказку о Песочном человеке.", "skazka"],
  ["Рассказчик", "Друг Натанаэля, который берёт слово после трёх писем и обращается к «благосклонному читателю».", "poema"],
];
const places = [
  ["Отцовский кабинет", "Место вечерних историй — и ночных алхимических опытов с очагом за дверцами «шкафа»."],
  ["Университетский город G.", "Город, где учится Натанаэль; здесь живут Спаланцани и Олимпия."],
  ["Дом напротив Спаланцани", "Новое жильё Натанаэля после пожара; из окна видна комната Олимпии."],
  ["Башня ратуши", "Место финальной сцены на рыночной площади родного города."],
  ["Подзорная трубка", "Карманный оптический прибор Копполы — «чужие глаза», через которые Натанаэль видит Олимпию живой, а Клару — куклой."],
  ["Огненный круг", "Образ из поэмы Натанаэля, ставший формулой его безумия: «Кружись, огненный круг!»"],
  ["Глаза", "Сквозной мотив: страх их потери, «красивые глазки» Копполы, мёртвый взгляд Олимпии, «глаза-озёра» Клары."],
];
writeFileSync(`${outPublic}/personazhi.html`, layout({
  slug: "personazhi", title: "Герои и места", docTitle: `Герои и места — ${BOOK} — ${AUTHOR}`,
  description: "Словарь героев, мест и ключевых образов новеллы Гофмана «Песочный человек».",
  body: `<main><p class="kicker">Приложение</p><h1>Герои и места</h1><p class="lead">Краткий словарь действующих лиц и ключевых образов. Ссылка ведёт к главе, где персонаж раскрывается полнее всего.</p>
<h2>Действующие лица</h2><dl class="gloss">${people.map(([n, d, s]) => `<dt>${n}</dt><dd>${d} <a href="${s}.html">Читать главу →</a></dd>`).join("")}</dl>
<h2>Места и образы</h2><dl class="gloss">${places.map(([n, d]) => `<dt>${n}</dt><dd>${d}</dd>`).join("")}</dl></main>`,
}));

// ---- about the novella ----
writeFileSync(`${outPublic}/o-novelle.html`, layout({
  slug: "o-novelle", title: "О новелле", docTitle: `О новелле — ${BOOK} — ${AUTHOR}`,
  description: "История создания, мотивы и толкования новеллы «Песочный человек».",
  body: `<main><p class="kicker">Приложение</p><h1>О новелле</h1><p class="lead">Самое знаменитое «ночное» произведение Гофмана — и один из главных текстов европейского романтизма.</p>
<article class="text">
<p>«Песочный человек» (Der Sandmann) открывает сборник «Ночные этюды» (Nachtstücke), первый том которого вышел в Берлине в конце 1816 года (на титуле — 1817). Сохранилась черновая рукопись, датированная ноябрём 1815 года; при подготовке к печати Гофман значительно переработал текст.</p>
<h2>Композиция</h2>
<p>Новелла построена необычно: три письма — Натанаэля, Клары и снова Натанаэля — сменяются повествованием рассказчика, который признаётся читателю в трудности «начать» историю. Читатель сначала видит события изнутри сознания героя, затем — глазами здравомыслящей Клары и лишь потом получает рассказ «со стороны». Но и этот рассказчик не даёт окончательного ответа, реален ли Коппелиус.</p>
<h2>Главные мотивы</h2>
<p><b>Глаза и зрение.</b> Страх лишиться глаз, «красивые глазки» Копполы, подзорная трубка, мёртвый взгляд Олимпии и ясные глаза Клары образуют сеть образов, через которую Гофман говорит о восприятии: мы видим не мир, а то, что позволяет увидеть наше «стекло».</p>
<p><b>Человек и машина.</b> Эпоха Гофмана была увлечена механическими автоматами — флейтистом Вокансона, «писцом» и «музыкантшей» Жаке-Дро. В Олимпии писатель доводит это увлечение до кошмара: идеальная, послушная, «правильная» кукла оказывается желаннее живой женщины с собственным мнением.</p>
<p><b>Двойники.</b> Коппелиус и Коппола, отец и Спаланцани, Клара и Олимпия — персонажи складываются в пары, отражающие друг друга.</p>
<p><b>Безумие и творчество.</b> Натанаэль — романтический поэт, чьё воображение отрывается от действительности. Гофман одновременно сочувствует ему и иронизирует над ним.</p>
<h2>Фрейд и «жуткое»</h2>
<p>В 1919 году Зигмунд Фрейд сделал «Песочного человека» центральным примером в эссе «Жуткое» (Das Unheimliche). Он спорил с психиатром Эрнстом Йенчем, видевшим источник жути в неуверенности, жива ли Олимпия, и утверждал: подлинный центр новеллы — страх лишиться глаз, связанный с детским страхом кастрации, а Коппелиус — образ «плохого отца». Это эссе сделало новеллу одним из самых обсуждаемых текстов в психоанализе и теории литературы.</p>
<h2>Наследие</h2>
<p>Сюжет об Олимпии лёг в основу балета Лео Делиба «Коппелия» (1870) — правда, в комическом и счастливом варианте — и первого акта оперы Жака Оффенбаха «Сказки Гофмана» (1881), где сам писатель становится героем. Мотивы новеллы отзываются в литературе о двойниках и искусственных людях, в кино и в современных спорах об андроидах и «зловещей долине».</p>
</article>
<nav class="pager"><a class="prev" href="${chapters[chapters.length - 1].slug}.html"><small>← Последняя глава</small>${chapters[chapters.length - 1].title}</a><a class="next" href="avtor.html"><small>Дальше →</small>Об авторе</a></nav></main>`,
}));

// ---- author ----
writeFileSync(`${outPublic}/avtor.html`, layout({
  slug: "avtor", title: "Об авторе", docTitle: `Об авторе — ${AUTHOR}`,
  description: "Краткая биография Эрнста Теодора Амадея Гофмана.",
  body: `<main><p class="kicker">Приложение</p><h1>Эрнст Теодор Амадей Гофман</h1><p class="lead">1776, Кёнигсберг — 1822, Берлин. Юрист, композитор, дирижёр, художник-карикатурист и один из величайших писателей немецкого романтизма.</p>
<article class="text">
<p>Эрнст Теодор Вильгельм Гофман родился 24 января 1776 года в Кёнигсберге в семье адвоката. Родители рано разошлись, и мальчика воспитывали в доме бабушки, под присмотром дяди-юриста. Он изучал право в Кёнигсбергском университете и поступил на прусскую государственную службу, служил в Глогау, Познани, Плоцке и Варшаве.</p>
<p>Музыку Гофман любил больше всего на свете; из восхищения Моцартом он заменил своё третье имя Вильгельм на Амадей. Когда в 1806 году после вторжения Наполеона прусская администрация в Варшаве была распущена, он остался без места и несколько лет жил искусством: был капельмейстером, театральным композитором и декоратором в Бамберге, затем работал в Дрездене и Лейпциге. Он написал оперу «Ундина», симфонию, мессу, камерную музыку, а его музыкальные рецензии — особенно о Бетховене — стали классикой.</p>
<p>Литературная слава пришла к нему с «Фантазиями в манере Калло» (1814–1815), куда вошла сказка «Золотой горшок». С 1814 года Гофман снова служил в Берлине — судьёй Апелляционного суда — и вёл двойную жизнь: днём добросовестный чиновник, вечером завсегдатай погребка «Лютер и Вегнер» и автор фантастических историй.</p>
<p>За немногие годы он создал роман «Эликсиры сатаны», «Ночные этюды» с «Песочным человеком», сказки «Щелкунчик и мышиный король» и «Крошка Цахес», цикл «Серапионовы братья», новеллу «Мадемуазель де Скюдери» и роман «Житейские воззрения кота Мурра». Гофман умер 25 июня 1822 года в Берлине от тяжёлой болезни.</p>
<p>В Германии его долго считали «слишком причудливым», зато во Франции и России он стал одним из самых влиятельных иностранных авторов: его читали и любили Пушкин, Гоголь, Одоевский, Достоевский, а позднее Булгаков.</p>
</article>
<nav class="pager"><a class="prev" href="o-novelle.html"><small>← Назад</small>О новелле</a><a class="next" href="index.html"><small>→</small>К оглавлению</a></nav></main>`,
}));

console.log("Pages generated:", chapters.length + 4);
