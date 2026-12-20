import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shell, heroArtSVG, META_CHAPTERS, PEOPLE_MAP, TERMS_MAP } from "./site-shell.mjs";
import { CHAPTERS_A } from "./chapters-a.mjs";
import { CHAPTERS_B } from "./chapters-b.mjs";
import {
  PEOPLE_CARDS,
  PLACE_CARDS,
  SYMBOL_CARDS,
  TERM_GROUPS,
  TERMS_CARDS,
  ABOUT_HTML,
} from "./reference-data.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");

const chapters = [...CHAPTERS_A, ...CHAPTERS_B].sort((a, b) => a.num - b.num);

// Базовые проверки согласованности данных
if (chapters.length !== 12) throw new Error("Ожидается 12 глав, получено " + chapters.length);
chapters.forEach((ch, i) => {
  const m = META_CHAPTERS[i];
  if (ch.slug !== m.slug || ch.title !== m.title || ch.part !== m.part) {
    throw new Error("Несовпадение метаданных главы " + (i + 1));
  }
  ch.people.forEach((p) => {
    if (!PEOPLE_MAP[p]) throw new Error("Неизвестный герой " + p + " в главе " + ch.num);
  });
  ch.terms.forEach((t) => {
    if (!TERMS_MAP[t]) throw new Error("Неизвестный термин " + t + " в главе " + ch.num);
  });
});

const ALL_PERSONAZHI = [...PEOPLE_CARDS, ...SYMBOL_CARDS, ...PLACE_CARDS];
PEOPLE_CARDS.forEach((c) => {
  // в PEOPLE_CARDS находятся h, а ptitsa и reka помечены s
});
const personIds = new Set(ALL_PERSONAZHI.map((c) => c.id));
Object.keys(PEOPLE_MAP).forEach((k) => {
  if (!personIds.has(k)) throw new Error("Нет карточки для героя " + k + " на personazhi.html");
});
const termIds = new Set(TERMS_CARDS.map((c) => c.id));
Object.keys(TERMS_MAP).forEach((k) => {
  if (!termIds.has(k)) throw new Error("Нет статьи для термина " + k + " в словаре");
});

function wordsCount(htmlStrings) {
  const plain = htmlStrings.join(" ").replace(/<[^>]+>/g, " ");
  return plain.split(/\s+/).filter((w) => w.length > 0).length;
}
const minBySlug = {};
const wordsByNum = {};
chapters.forEach((ch) => {
  const w = wordsCount(ch.paras);
  wordsByNum[ch.num] = w;
  minBySlug[ch.slug] = Math.max(3, Math.round(w / 135));
});
META_CHAPTERS.forEach((m) => {
  m.min = minBySlug[m.slug];
});

function chapterLinksMarkup(chaps) {
  const links = chaps.map((n) => {
    const c = chapters[n - 1];
    return `<a href="${c.slug}" title="Глава ${c.num}. ${c.title}">${c.num}</a>`;
  });
  return `<div class="ch-links">Главы: ${links.join(" · ")}</div>`;
}

function whereHTML(partLabel, extra) {
  let s = `<p class="where"><a href="index.html">Сиддхартха</a><span class="sep">·</span>`;
  if (partLabel) s += `<span>${partLabel}</span>`;
  if (extra) s += `<span class="sep">·</span><span>${extra}</span>`;
  s += `</p>`;
  return s;
}

function buildChapterPage(ch) {
  const partTitle = ch.part === 1 ? "Часть первая" : "Часть вторая";
  const partKicker = `${partTitle} · Глава ${ch.num} из 12`;
  const parasHTML = ch.paras
    .map((p, idx) => `<p${idx === 0 ? ' class="first"' : ""}>${p}</p>`)
    .join("\n      ");

  const personsLinks = ch.people
    .map((id) => `<a href="personazhi.html#${id}">${PEOPLE_MAP[id]}</a>`)
    .join("\n      ");
  const termsLinks = ch.terms
    .map((id) => `<a href="slovar.html#${id}">${TERMS_MAP[id]}</a>`)
    .join("\n      ");

  const numsLinks = META_CHAPTERS.map(
    (m) =>
      `<a href="${m.slug}"${m.slug === ch.slug ? ' aria-current="page"' : ""} title="Глава ${m.num}. ${m.title}">${m.num}</a>`
  ).join("\n      ");

  let prevHtml = "";
  if (ch.num > 1) {
    const p = chapters[ch.num - 2];
    prevHtml = `<a class="prev" href="${p.slug}" rel="prev"><small>← Глава ${p.num} · ${p.part === 1 ? "часть первая" : "часть вторая"}</small><span>${p.title}</span></a>`;
  } else {
    prevHtml = `<a class="prev" href="index.html" rel="prev"><small>← Вернуться</small><span>К оглавлению</span></a>`;
  }

  let nextHtml = "";
  if (ch.num < 12) {
    const n = chapters[ch.num];
    nextHtml = `<a class="next" href="${n.slug}" rel="next"><small>Глава ${n.num} →</small><span>${n.title}</span></a>`;
  } else {
    nextHtml = `<a class="next" href="o-knige.html" rel="next"><small>После последней главы</small><span>О книге и её судьбе</span></a>`;
  }

  const content = `<main class="reader">
  <article class="ch">
    ${whereHTML(`<a href="index.html#part${ch.part}">${partTitle}</a>`, `Глава ${ch.num} из 12`)}
    <header class="ch-head">
      <p class="part-kicker">${partKicker}</p>
      <h1>${ch.title}</h1>
      <p class="sub">${ch.german}</p>
      <div class="ch-rule" aria-hidden="true"></div>
    </header>
    <div class="ch-meta">
      <div class="ch-meta-left">
        <span>≈ ${minBySlug[ch.slug]} мин чтения</span>
        <span class="done-flag" id="done-flag" hidden>· прочитано</span>
      </div>
      <div class="ch-actions">
        <button type="button" class="bm-btn" id="bm" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg><span>Закладка</span></button>
      </div>
    </div>
    <blockquote class="qblock">
      <p class="sense">${ch.sense}</p>
      <footer>Ключевая сцена главы · авторский пересказ</footer>
    </blockquote>
    <div class="text">
      ${parasHTML}
    </div>
    <aside class="motif">
      <h2>Мотив главы</h2>
      <p>${ch.motif}</p>
    </aside>
    <section class="persons" aria-label="Герои и понятия главы">
      <h2>Действующие лица и герои</h2>
      <div class="tags">
      ${personsLinks}
      </div>
      <h2>Понятия этой главы</h2>
      <div class="tags">
      ${termsLinks}
      </div>
    </section>
  </article>
  <nav class="chjump" aria-label="Переход к любой главе">
    <p>Все двенадцать глав</p>
    <div class="nums">
      ${numsLinks}
    </div>
  </nav>
  <nav class="pager" aria-label="Предыдущая и следующая глава">
    ${prevHtml}
    ${nextHtml}
  </nav>
  <p class="back-top"><a href="index.html#toc">↑ Оглавление книги</a> · <a href="o-knige.html">О книге и её судьбе</a></p>
</main>`;

  return shell({
    title: `Глава ${ch.num}. ${ch.title} — Сиддхартха · Герман Гессе`,
    description: ch.summary,
    bodyClass: "page-reader",
    slug: ch.slug,
    dataTitle: `Глава ${ch.num}. ${ch.title}`,
    active: "read",
    content,
  });
}

function buildHomePage() {
  const part1 = chapters.filter((c) => c.part === 1);
  const part2 = chapters.filter((c) => c.part === 2);

  const renderItems = (list) =>
    list
      .map(
        (ch) => `<li data-slug="${ch.slug}"><a href="${ch.slug}"><span class="t">${ch.num}. ${ch.title}</span><span class="s">${ch.summary}</span><span class="k"><span>${ch.part === 1 ? "Часть первая" : "Часть вторая"} · ≈ ${minBySlug[ch.slug]} мин</span><span class="st"></span></span></a></li>`
      )
      .join("\n");

  const content = `<main class="home">
  <section class="hero">
    <div class="hero-text">
      <p class="author">Герман Гессе · Индийская поэма</p>
      <h1>Сиддхартха</h1>
      <p class="lead">Путь сына жреца, странствующего отшельника, любовника и торговца — к большой реке и к себе самому. Здесь книга разложена на двенадцать спокойных страниц чтения по её настоящим главам, с вниманием к деталям, образам и перекличкам судеб.</p>
      <p class="lead-note">Каждая страница — развёрнутый авторский литературный пересказ главы с описанием ключевой сцены и кратким комментарием. Это издание бережно сопровождает чтение и перечитывание и не воспроизводит дословно ни немецкий текст, ни один из русских переводов.</p>
      <blockquote class="epi">
        <p>«Когда он научился слушать, в шуме одной реки прозвучали тысячи голосов — и один звук»</p>
        <footer>мотив финала повести · река, слушание и единство</footer>
      </blockquote>
      <div class="cta">
        <a class="btn main" href="syn-bramina.html">Читать с начала</a>
        <a class="btn" href="#toc">К оглавлению</a>
        <a class="btn" href="personazhi.html">Герои и места</a>
        <a class="btn" href="o-knige.html">О книге</a>
      </div>
    </div>
    ${heroArtSVG()}
  </section>

  <section class="resume-card" id="resume-card" hidden>
    <h2>Вы останавливались на чтении</h2>
    <p class="r-line"><span id="resume-title"></span></p>
    <div class="r-actions">
      <a class="btn main" id="resume-link" href="syn-bramina.html">Продолжить чтение →</a>
      <span id="resume-pct"></span>
    </div>
  </section>

  <div class="facts">
    <div><b>1922</b><span>год первого полного издания</span></div>
    <div><b>12 глав</b><span>в двух частях, как в оригинале</span></div>
    <div><b>18 понятий</b><span>и 21 карточка героев, мест и образов</span></div>
    <div><b>Три темы</b><span>Бумага, Сепия и Ночь, закладки и память прогресса</span></div>
  </div>

  <section class="mine" id="mine" hidden>
    <div class="mine-head">
      <h2>Ваше чтение</h2>
      <span style="font-family:'Segoe UI',system-ui,sans-serif;font-size:.84rem;color:var(--muted)">Пройдено глав: <strong id="done-count" style="color:var(--accent)">0</strong> из 12</span>
    </div>
    <div class="ch-dots" id="ch-dots" aria-label="Главы книги и отметки о прочитанном"></div>
    <h3 id="bm-h" style="font-size:.98rem;font-weight:600;margin:1.1rem 0 .2rem;color:var(--muted)">Ваши закладки</h3>
    <ul id="bm-list"></ul>
    <p style="margin:.9rem 0 0"><button type="button" class="link-quiet" id="reset-progress">Сбросить прогресс и отметки о прочитанных главах</button></p>
  </section>

  <section id="toc" class="toc">
    <div class="toc-head">
      <h2>Оглавление</h2>
      <div class="chips" role="group" aria-label="Фильтр оглавления">
        <button type="button" class="chip" data-filter="all" data-scope="toc" aria-pressed="true">Все главы</button>
        <button type="button" class="chip" data-filter="part1" data-scope="toc" aria-pressed="false">Часть первая</button>
        <button type="button" class="chip" data-filter="part2" data-scope="toc" aria-pressed="false">Часть вторая</button>
      </div>
      <p class="toc-sub">Деление на главы — авторское, как в первом издании. Две части отмечены собственными посвящениями Гессе.</p>
    </div>

    <section class="toc-group" id="part1" data-group="part1">
      <h3>Часть первая — четыре главы</h3>
      <p class="g-sub">От солнечного берега у браминского дома до леса Джетаваны и шага в одиночество. Первую часть Гессе посвятил писателю Ромену Роллану.</p>
      <ol>
${renderItems(part1)}
      </ol>
    </section>

    <section class="toc-group" id="part2" data-group="part2">
      <h3>Часть вторая — восемь глав</h3>
      <p class="g-sub">Город, любовь, богатство, река и старость — мир, который герой сначала познаёт игрой, а потом принимает сердцем. Вторую часть он посвятил кузену Вильгельму Гундерту в Японии.</p>
      <ol>
${renderItems(part2)}
      </ol>
    </section>
  </section>

  <h2 class="sec-h">Материалы для чтения</h2>
  <p class="sec-p">Справочные страницы помогают не запутаться в именах и индийских понятиях — на них удобно заглядывать между главами.</p>
  <div class="guide-grid">
    <a class="guide-card" href="personazhi.html"><b>Герои и места</b><span>21 карточка: кто есть кто — от Говинды и Камалы до Васудевы и мальчика Сиддхартхи, плюс города, сады, переправа и главные образы.</span></a>
    <a class="guide-card" href="slovar.html"><b>Словарь понятий</b><span>18 слов, без которых трудно читать повесть: Атман, Брахман, Ом, самсара, нирвана, «люди-дети», время как иллюзия и любовь.</span></a>
    <a class="guide-card" href="o-knige.html"><b>О книге и её судьбе</b><span>Почему Гессе писал её двумя рывками с трёхлетним перерывом, что значит «индийская поэма», почему переводы различаются.</span></a>
  </div>
  <p class="note-about">Подсказка: в шапке страницы можно переключать тему («Бумага», «Сепия», «Ночь») и размер шрифта («А−», «А+»). На страницах глав работают клавиши ← и → для перехода к соседним главам. Если книга заканчивается на вашем экране на отметке более чем 88% страницы, глава сама помечается как прочитанная.</p>
</main>`;

  return shell({
    title: "Сиддхартха — Герман Гессе — читать по главам",
    description:
      "Сиддхартха Германа Гессе для неспешного чтения: две части и 12 глав на отдельных страницах, герои и места, словарь понятий, история книги, закладки и три темы оформления.",
    bodyClass: "page-home",
    active: "toc",
    content,
    footerWide: true,
  });
}

function buildPeoplePage() {
  const groups = [
    { cat: "h", title: "Герои и люди", sub: "Те, кто сопровождает Сиддхартху на разных этапах его пути — и те, кого он любит или чьи ошибки повторяет." },
    { cat: "s", title: "Образы и символы", sub: "Образы, которые живут почти как самостоятельные персонажи: река, птица, деревья у реки и особая улыбка." },
    { cat: "p", title: "Места и пространства", sub: "Родительский дом, лес отшельников, Саваттхи с рощей Джетавана, большой город и переправа у реки." },
  ];
  const sections = groups
    .map((g) => {
      const cards = ALL_PERSONAZHI.filter((c) => c.cat === g.cat);
      return `<section class="ref-group" data-ref-group>
      <h2>${g.title}</h2>
      <p class="g-sub">${g.sub}</p>
      <ul class="cards">
${cards
  .map(
    (c) => `<li id="${c.id}" data-cat="${c.cat}"><p class="kicker">${c.kicker}</p><h3>${PEOPLE_MAP[c.id] || c.title}</h3><p class="d">${c.desc}</p>${chapterLinksMarkup(c.chaps)}</li>`
  )
  .join("\n")}
      </ul>
    </section>`;
    })
    .join("\n");

  const content = `<main class="wide">
  <p class="where"><a href="index.html">Сиддхартха</a><span class="sep">·</span><span>Герои, места и образы</span></p>
  <p class="back-read"><a id="back-read" href="index.html" hidden>← Вернуться к прочитанной странице</a></p>
  <h1>Герои, места и образы</h1>
  <p class="lead-in">Кто есть кто в «Сиддхартхе» — с краткими портретами, ролью каждого в длинном пути героя и указанием глав, где человек, место или образ появляются. На числа глав в карточке можно нажать, чтобы перейти прямо к нужной странице чтения.</p>
  <div class="filter-bar">
    <div class="chips" role="group" aria-label="Фильтр карточек">
      <button type="button" class="chip" data-filter="all" data-scope="ref" aria-pressed="true">Всё</button>
      <button type="button" class="chip" data-filter="h" data-scope="ref" aria-pressed="false">Герои</button>
      <button type="button" class="chip" data-filter="s" data-scope="ref" aria-pressed="false">Образы</button>
      <button type="button" class="chip" data-filter="p" data-scope="ref" aria-pressed="false">Места</button>
    </div>
  </div>
${sections}
</main>`;

  return shell({
    title: "Герои, места и образы — Сиддхартха · Герман Гессе",
    description: "Словарь персонажей «Сиддхартхи» Гессе: Сиддхартха, Говинда, Камала, Камасвами, Васудева, Готама, мальчик Сиддхартха, а также города, леса, сады и символы повести.",
    bodyClass: "page-ref",
    active: "people",
    content,
    footerWide: true,
  });
}

function buildTermsPage() {
  const sections = TERM_GROUPS.map((g) => {
    const cards = TERMS_CARDS.filter((c) => c.cat === g.key);
    return `<section class="ref-group" data-ref-group>
      <h2>${g.title}</h2>
      <p class="g-sub">${g.sub}</p>
      <ul class="cards">
${cards
  .map(
    (c) => `<li id="${c.id}" data-cat="${c.cat}"><p class="kicker">${c.kicker}</p><h3>${TERMS_MAP[c.id]}</h3><p class="d">${c.desc}</p>${chapterLinksMarkup(c.chaps)}</li>`
  )
  .join("\n")}
      </ul>
    </section>`;
  }).join("\n");

  const abc = `<div class="abc" aria-label="Быстрый переход к термину">${TERMS_CARDS.map(
    (c) => `<a href="#${c.id}">${TERMS_MAP[c.id].split(" ")[0]}</a>`
  ).join("")}</div>`;

  const content = `<main class="wide">
  <p class="where"><a href="index.html">Сиддхартха</a><span class="sep">·</span><span>Словарь понятий</span></p>
  <p class="back-read"><a id="back-read" href="index.html" hidden>← Вернуться к прочитанной странице</a></p>
  <h1>Словарь понятий</h1>
  <p class="lead-in">18 слов и идей, с которыми встречается читатель «Сиддхартхи» — от Атмана и брахманов до «людей-детей» и слушания. Здесь объясняется и традиционный смысл слова, и то, как его использует сам Гессе в этой книге.</p>
  ${abc}
  <div class="filter-bar">
    <div class="chips" role="group" aria-label="Фильтр понятий">
      <button type="button" class="chip" data-filter="all" data-scope="ref" aria-pressed="true">Все 18</button>
      <button type="button" class="chip" data-filter="ind" data-scope="ref" aria-pressed="false">Индийская традиция</button>
      <button type="button" class="chip" data-filter="bud" data-scope="ref" aria-pressed="false">Учение Будды</button>
      <button type="button" class="chip" data-filter="hesse" data-scope="ref" aria-pressed="false">Ключевые слова Гессе</button>
    </div>
  </div>
${sections}
</main>`;

  return shell({
    title: "Словарь понятий — Сиддхартха · Герман Гессе",
    description: "Словарь ключевых понятий «Сиддхартхи» Гессе: Атман, Брахман, брахманы, Ом, шраманы, самсара (сансара), нирвана, дхарма, майя, «люди-дети», время и любовь.",
    bodyClass: "page-ref",
    active: "terms",
    content,
    footerWide: true,
  });
}

function buildAboutPage() {
  const content = `<main class="wide">
  <p class="where"><a href="index.html">Сиддхартха</a><span class="sep">·</span><span>О книге и её судьбе</span></p>
  <p class="back-read"><a id="back-read" href="index.html" hidden>← Вернуться к прочитанной странице</a></p>
  <h1>О книге и её судьбе</h1>
  <p class="lead-in">Как Монтаньола в Швейцарии стала «индийской поэмой», почему герой пишется как человек Будды и почему две части повести посвящены двум разным людям — и как книга шла к русскому читателю.</p>
  ${ABOUT_HTML}
  <div class="motif" style="margin-top:2.5rem">
    <h2>С чего начать</h2>
    <p>Если вы знакомы с книгой — загляните в <a href="kamala.html">главу о Камале</a> или сразу к финальной встрече с <a href="govinda.html">Говиндой</a>. Если открываете «Сиддхартху» впервые, лучше начать с <a href="syn-bramina.html">первой главы</a> и идти по порядку.</p>
  </div>
</main>`;

  return shell({
    title: "О книге и её судьбе — Сиддхартха · Герман Гессе",
    description: "История создания «Сиддхартхи» Гессе в 1919–1922 годах, почему подзаголовок «Индийская поэма», датировки первых публикаций, переводы Б. Прозоровской, Эйвадис, Фёдоровой и Ноткина и жанр книги.",
    bodyClass: "page-ref",
    active: "about",
    content,
    footerWide: true,
  });
}

const pages = {};
pages["index.html"] = buildHomePage();
chapters.forEach((ch) => {
  pages[ch.slug] = buildChapterPage(ch);
});
pages["personazhi.html"] = buildPeoplePage();
pages["slovar.html"] = buildTermsPage();
pages["o-knige.html"] = buildAboutPage();

// Проверки итоговых страниц: якоря, ссылки, случайные ударения, отсутствие упоминаний технологии в видимом тексте
const fileNames = new Set(Object.keys(pages));
const errors = [];

for (const [name, html] of Object.entries(pages)) {
  if (html.includes("\u0301")) errors.push(`${name}: найден случайный символ ударения (U+0301)`);
  const visibleText = html
    .replace(/<style>[\s\S]*?<\/style>/g, " ")
    .replace(/<script>[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ");
  if (/\bHTML\b|html-издан/i.test(visibleText)) {
    errors.push(`${name}: в видимом тексте встречается слово HTML`);
  }
  if (/React|Vite|TypeScript/i.test(visibleText)) {
    errors.push(`${name}: в видимом тексте встречается название технологии`);
  }

  const markupOnly = html.replace(/<script>[\s\S]*?<\/script>/g, " ").replace(/<style>[\s\S]*?<\/style>/g, " ");
  const hrefRe = /<a\b[^>]*\bhref="([^"]+)"/g;
  let m;
  while ((m = hrefRe.exec(markupOnly)) !== null) {
    const href = m[1];
    if (/^(https?:|mailto:|tel:|data:)/.test(href)) continue;
    const [filePart, hashPart] = href.split("#");
    const targetFile = filePart || name;
    if (!fileNames.has(targetFile)) {
      errors.push(`${name}: ссылка ведёт на несуществующий файл ${targetFile} (href="${href}")`);
    } else if (hashPart && !hashPart.startsWith("pos=")) {
      const targetHtml = pages[targetFile];
      const idRe = new RegExp('id="' + hashPart.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"');
      if (!idRe.test(targetHtml)) {
        errors.push(`${name}: якорь #${hashPart} не найден в файле ${targetFile}`);
      }
    }
  }

  // Каждая страница должна быть чистой: без внешних скриптов и модулей
  if (/<script[^>]+\bsrc=/.test(html) || /<script[^>]*type=["']module["']/.test(html)) {
    errors.push(`${name}: найден внешний или модульный скрипт`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

// Записываем файлы: главная — корень проекта (её обрабатывает сборщик напрямую), остальные 15 — public/ для попадания в dist/
fs.mkdirSync(publicDir, { recursive: true });
for (const old of fs.readdirSync(publicDir)) {
  if (old.endsWith(".html") && !pages[old]) fs.unlinkSync(path.join(publicDir, old));
}
for (const [name, html] of Object.entries(pages)) {
  if (name === "index.html") {
    fs.writeFileSync(path.join(rootDir, "index.html"), html, "utf8");
  } else {
    fs.writeFileSync(path.join(publicDir, name), html, "utf8");
  }
}

console.log(`Создано ${Object.keys(pages).length} страниц (.html) — проверены все ссылки и якоря.`);
console.log("Объём текста пересказа по главам (слов):");
for (const ch of chapters) {
  console.log(`  ${String(ch.num).padStart(2)}. ${ch.title.padEnd(20)} ${String(wordsByNum[ch.num]).padStart(4)} слов (~${minBySlug[ch.slug]} мин)`);
}
console.log(`Итого пересказ: ${Object.values(wordsByNum).reduce((a, b) => a + b, 0)} слов.`);
