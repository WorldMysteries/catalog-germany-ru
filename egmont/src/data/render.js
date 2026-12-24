import { ACTS_1_TO_2 } from "./acts1to2.js";
import { ACTS_3_TO_4 } from "./acts3to4.js";
import { ACT_5_AND_POST } from "./act5andpost.js";
import { PERSON_GROUPS, ABOUT_ESSAY } from "./reference.js";

export var CHAPTERS = ACTS_1_TO_2.concat(ACTS_3_TO_4, ACT_5_AND_POST);

export var TOC_GROUPS = [
  { id: "act1", label: "Действие I", heading: "Действие первое — Народ, дворец и любовь" },
  { id: "act2", label: "Действие II", heading: "Действие второе — Город на грани и предупреждение Оранского" },
  { id: "act3", label: "Действие III", heading: "Действие третье — Уход правительницы и Золотое руно" },
  { id: "act4", label: "Действие IV", heading: "Действие четвёртое — Паутина Альбы и западня в Куленбурге" },
  { id: "act5", label: "Действие V", heading: "Действие пятое — Ночь Брюсселя, яд, сон о Свободе и эшафот" },
  { id: "fin", label: "Послесловие", heading: "Послесловие — Судьба пьесы и музыка Бетховена" }
];

export function escHtml(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}

export function getChapterIndex(slug) {
  for (var i = 0; i < CHAPTERS.length; i++) {
    if (CHAPTERS[i].slug === slug) return i;
  }
  return -1;
}

export function renderHeader(currentSlug) {
  var isHome = currentSlug === "index";
  var isPersons = currentSlug === "personazhi";
  var isAbout = currentSlug === "o-tragedii";
  return (
    '<div class="progress" aria-hidden="true"><span id="bar"></span></div>\n' +
    '<header class="top">\n' +
    '  <a class="brand" href="index.html">Эгмонт<span>И. В. Гёте</span></a>\n' +
    '  <nav class="links" aria-label="Разделы издания">\n' +
    '    <a href="index.html"' + (isHome ? ' aria-current="page"' : "") + '>Оглавление</a>\n' +
    '    <a href="tir.html"' + (currentSlug === "tir" ? ' aria-current="page"' : "") + '>Читать с начала</a>\n' +
    '    <button type="button" class="nav-btn" id="open-drawer" aria-expanded="false" aria-controls="scenes-drawer">Все сцены (14)</button>\n' +
    '    <a href="personazhi.html"' + (isPersons ? ' aria-current="page"' : "") + '>Герои и места</a>\n' +
    '    <a href="o-tragedii.html"' + (isAbout ? ' aria-current="page"' : "") + '>О трагедии</a>\n' +
    '  </nav>\n' +
    '  <div class="tools">\n' +
    '    <div class="seg" role="group" aria-label="Тема оформления">\n' +
    '      <button type="button" data-set-theme="paper" aria-pressed="false">Бумага</button>\n' +
    '      <button type="button" data-set-theme="sepia" aria-pressed="false">Сепия</button>\n' +
    '      <button type="button" data-set-theme="night" aria-pressed="false">Ночь</button>\n' +
    '    </div>\n' +
    '    <div class="seg" role="group" aria-label="Размер шрифта">\n' +
    '      <button type="button" id="fs-down" aria-label="Уменьшить шрифт">А−</button>\n' +
    '      <button type="button" id="fs-up" aria-label="Увеличить шрифт">А+</button>\n' +
    '    </div>\n' +
    '  </div>\n' +
    '</header>'
  );
}

export function renderDrawer(currentSlug) {
  var html =
    '<div class="drawer-backdrop" id="scenes-drawer" hidden>\n' +
    '  <aside class="drawer" role="dialog" aria-modal="true" aria-label="Быстрый переход по главам">\n' +
    '    <div class="drawer-head">\n' +
    '      <h2>Содержание издания</h2>\n' +
    '      <button type="button" class="drawer-close" id="close-drawer">Закрыть</button>\n' +
    '    </div>\n';

  for (var g = 0; g < TOC_GROUPS.length; g++) {
    var grp = TOC_GROUPS[g];
    html += '    <div class="drawer-group">\n      <h3>' + escHtml(grp.heading) + '</h3>\n      <ul class="drawer-list">\n';
    for (var i = 0; i < CHAPTERS.length; i++) {
      var ch = CHAPTERS[i];
      if (ch.group !== grp.id) continue;
      var cur = ch.slug === currentSlug ? ' aria-current="page"' : "";
      html +=
        '        <li><a href="' + ch.slug + '.html" data-drawer-slug="' + ch.slug + '"' + cur + '><span>' +
        (i + 1) + ". " + escHtml(ch.shortTitle) +
        '</span><span class="drawer-check" data-read-mark="' + ch.slug + '"></span></a></li>\n';
    }
    html += '      </ul>\n    </div>\n';
  }

  html +=
    '    <div class="drawer-group">\n' +
    '      <h3>Справочный аппарат</h3>\n' +
    '      <ul class="drawer-list">\n' +
    '        <li><a href="personazhi.html"' + (currentSlug === "personazhi" ? ' aria-current="page"' : "") + '><span>Действующие лица и места Брюсселя</span></a></li>\n' +
    '        <li><a href="o-tragedii.html"' + (currentSlug === "o-tragedii" ? ' aria-current="page"' : "") + '><span>О трагедии: история, поэтика и переводы</span></a></li>\n' +
    '      </ul>\n' +
    '    </div>\n' +
    '  </aside>\n' +
    '</div>';
  return html;
}

export function renderBrusselsSvg() {
  return (
    '<div class="emblem-wrap">\n' +
    '  <svg class="emblem" viewBox="0 0 420 290" role="img" aria-label="Брюссель XVI века: готический шпиль ратуши на Гранд-плас, лавровый венок Свободы и цепь Золотого руна">\n' +
    '    <rect class="sky1" x="0" y="0" width="420" height="290"/>\n' +
    '    <path class="sky2" d="M0 132 C95 118 325 118 420 132 V290 H0 Z"/>\n' +
    '    <circle class="gold" cx="210" cy="88" r="38" opacity="0.24"/>\n' +
    '    <circle class="gold" cx="210" cy="88" r="24" opacity="0.5"/>\n' +
    '    <!-- Лавровый венок Свободы вокруг солнца -->\n' +
    '    <path class="stroke-gold" stroke-width="2.2" d="M168 110 C152 86 164 52 198 42"/>\n' +
    '    <path class="stroke-gold" stroke-width="2.2" d="M252 110 C268 86 256 52 222 42"/>\n' +
    '    <g class="leaf">\n' +
    '      <ellipse cx="163" cy="96" rx="6" ry="3" transform="rotate(-35 163 96)"/>\n' +
    '      <ellipse cx="162" cy="78" rx="6" ry="3" transform="rotate(-15 162 78)"/>\n' +
    '      <ellipse cx="171" cy="61" rx="6" ry="3" transform="rotate(15 171 61)"/>\n' +
    '      <ellipse cx="186" cy="48" rx="6" ry="3" transform="rotate(32 186 48)"/>\n' +
    '      <ellipse cx="257" cy="96" rx="6" ry="3" transform="rotate(35 257 96)"/>\n' +
    '      <ellipse cx="258" cy="78" rx="6" ry="3" transform="rotate(15 258 78)"/>\n' +
    '      <ellipse cx="249" cy="61" rx="6" ry="3" transform="rotate(-15 249 61)"/>\n' +
    '      <ellipse cx="234" cy="48" rx="6" ry="3" transform="rotate(-32 234 48)"/>\n' +
    '    </g>\n' +
    '    <!-- Силуэты гильдейских домов и шпиля Брюссельской ратуши -->\n' +
    '    <path class="stone" d="M22 238 V178 L46 152 L70 178 V238 Z"/>\n' +
    '    <path class="stone" d="M76 238 V168 L104 140 L132 168 V238 Z"/>\n' +
    '    <path class="stone" d="M138 238 V182 H182 V238 Z"/>\n' +
    '    <path class="stone" d="M238 238 V182 H282 V238 Z"/>\n' +
    '    <path class="stone" d="M288 238 V166 L316 138 L344 166 V238 Z"/>\n' +
    '    <path class="stone" d="M350 238 V180 L374 154 L398 180 V238 Z"/>\n' +
    '    <!-- Центральная башня ратуши -->\n' +
    '    <path class="spire" d="M188 238 V142 L198 118 L205 92 L210 52 L215 92 L222 118 L232 142 V238 Z"/>\n' +
    '    <rect class="gold" x="206" y="158" width="8" height="16" rx="4" opacity="0.85"/>\n' +
    '    <rect class="gold" x="99" y="182" width="10" height="15" rx="2" opacity="0.7"/>\n' +
    '    <rect class="gold" x="311" y="180" width="10" height="15" rx="2" opacity="0.7"/>\n' +
    '    <!-- Мостовая площади и орденская лента -->\n' +
    '    <path class="spire" d="M0 236 C110 230 310 230 420 236 V290 H0 Z"/>\n' +
    '    <path class="crimson" d="M132 246 Q210 274 288 246 L282 255 Q210 282 138 255 Z"/>\n' +
    '    <circle class="gold" cx="210" cy="268" r="8"/>\n' +
    '  </svg>\n' +
    '  <p class="emblem-cap">Брюссель XVI столетия · Ратуша на Большой площади, венок Свободы и лента Золотого руна</p>\n' +
    '</div>'
  );
}

export function renderHomeMain() {
  var html =
    '<main class="home">\n' +
    '  <section class="hero">\n' +
    '    <div class="hero-text">\n' +
    '      <p class="author">Иоганн Вольфганг Гёте</p>\n' +
    '      <h1>Эгмонт</h1>\n' +
    '      <p class="genre">Трагедия в пяти действиях · 1788</p>\n' +
    '      <p class="lead">Издание-путеводитель по классической трагедии о графе Ламорале Эгмонте, вольностях Фландрии, любви брюссельской девушки Клерхен и поединке живой свободы с железным деспотизмом герцога Альбы. Четырнадцать глав чтения по всем сценам пяти действий, песни в классическом переводе А. К. Толстого, словарь действующих лиц и исторических мест Брюсселя.</p>\n' +
    '      <blockquote class="epi">\n' +
    '        <p>Словно бичуемые незримыми духами времени, мчат солнечные кони лёгкую колесницу нашей судьбы; и нам остаётся лишь твёрдо и мужественно править поводьями…</p>\n' +
    '        <footer>Граф Эгмонт · Действие второе, сцена в Брюсселе</footer>\n' +
    '      </blockquote>\n' +
    '      <div class="cta">\n' +
    '        <a class="btn main" href="tir.html">Читать с начала</a>\n' +
    '        <a class="btn" href="#toc">К оглавлению</a>\n' +
    '        <a class="btn" href="personazhi.html">Герои и места</a>\n' +
    '        <a class="btn" href="o-tragedii.html">О трагедии</a>\n' +
    '      </div>\n' +
    '      <p id="resume" class="resume" hidden></p>\n' +
    '    </div>\n' +
    renderBrusselsSvg() + "\n" +
    '  </section>\n\n' +
    '  <section class="mine" id="mine" hidden>\n' +
    '    <h2>Ваши закладки</h2>\n' +
    '    <ul id="bm-list"></ul>\n' +
    '  </section>\n\n' +
    '  <section id="toc" class="toc">\n' +
    '    <div class="toc-head">\n' +
    '      <div class="toc-title-wrap">\n' +
    '        <h2>Оглавление (14 глав чтения)</h2>\n' +
    '        <span class="read-stat" id="read-stat"></span>\n' +
    '      </div>\n' +
    '      <div class="chips" role="group" aria-label="Фильтр по действиям">\n' +
    '        <button type="button" class="chip" data-filter="all" aria-pressed="true">Всё</button>\n';

  for (var c = 0; c < TOC_GROUPS.length; c++) {
    html += '        <button type="button" class="chip" data-filter="' + TOC_GROUPS[c].id + '" aria-pressed="false">' + escHtml(TOC_GROUPS[c].label) + '</button>\n';
  }

  html += '      </div>\n    </div>\n';

  for (var g = 0; g < TOC_GROUPS.length; g++) {
    var grp = TOC_GROUPS[g];
    html += '    <section class="toc-group" data-group="' + grp.id + '">\n      <h3>' + escHtml(grp.heading) + '</h3>\n      <ol>\n';
    for (var i = 0; i < CHAPTERS.length; i++) {
      var ch = CHAPTERS[i];
      if (ch.group !== grp.id) continue;
      html +=
        '        <li><a href="' + ch.slug + '.html" data-toc-slug="' + ch.slug + '">' +
        '<span class="t">' + escHtml(ch.title) + '</span>' +
        '<span class="s">' + escHtml(ch.summary) + '</span>' +
        '<span class="meta-row"><span class="k">' + escHtml(ch.tocKind) + ' · ' + escHtml(ch.readTime) + '</span>' +
        '<span class="done-badge" data-done-badge="' + ch.slug + '" hidden>Прочитано</span></span>' +
        '</a></li>\n';
    }
    html += '      </ol>\n    </section>\n';
  }

  html +=
    '    <p class="note-about">Композиция издания строго следует делению оригинала И. В. Гёте (Лейпциг, 1788) на пять действий и тринадцать сцен. Каждая глава сочетает литературное изложение сцены, ключевые реплики в лицах, песни Клерхен в классическом переводе А. К. Толстого (1870) и историко-драматургический комментарий.</p>\n' +
    '  </section>\n' +
    '</main>';
  return html;
}

function renderBlock(b) {
  if (b.type === "p") {
    return '      <p' + (b.first ? ' class="first-p"' : "") + '>' + escHtml(b.text) + '</p>\n';
  }
  if (b.type === "h2") {
    return '      <h2 class="sec-head">' + escHtml(b.text) + '</h2>\n';
  }
  if (b.type === "poem") {
    return (
      '      <blockquote class="poem">\n' +
      '        <p class="poem-title">' + escHtml(b.title) + '</p>\n' +
      '        <pre>' + escHtml(b.verse) + '</pre>\n' +
      '        <footer>' + escHtml(b.foot) + '</footer>\n' +
      '      </blockquote>\n'
    );
  }
  if (b.type === "hist") {
    return (
      '      <aside class="hist-note">\n' +
      '        <strong>' + escHtml(b.title) + '</strong>\n' +
      '        <p>' + escHtml(b.text) + '</p>\n' +
      '      </aside>\n'
    );
  }
  if (b.type === "dialogue") {
    var out = '      <div class="dialogue" role="region" aria-label="' + escHtml(b.caption) + '">\n        <p class="dialogue-cap">' + escHtml(b.caption) + '</p>\n';
    for (var i = 0; i < b.lines.length; i++) {
      var ln = b.lines[i];
      out +=
        '        <p class="speech"><span class="sp">' + escHtml(ln.sp) + '.</span>' +
        (ln.rem ? '<span class="rem">' + escHtml(ln.rem) + '</span> ' : "") +
        escHtml(ln.text) + '</p>\n';
    }
    out += '      </div>\n';
    return out;
  }
  return "";
}

export function renderChapterMain(slug) {
  var idx = getChapterIndex(slug);
  if (idx < 0) return "";
  var ch = CHAPTERS[idx];
  var prev = idx > 0 ? CHAPTERS[idx - 1] : null;
  var next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;

  var html =
    '<main class="reader">\n' +
    '  <article class="ch">\n' +
    '    <p class="where"><a href="index.html">Эгмонт</a> · ' + escHtml(ch.actLabel) + ' · глава ' + (idx + 1) + ' из ' + CHAPTERS.length + '</p>\n' +
    '    <h1>' + escHtml(ch.title) + '</h1>\n' +
    '    <p class="sub">' + escHtml(ch.sub) + '</p>\n' +
    '    <div class="ch-actions">\n' +
    '      <button type="button" id="bm" aria-pressed="false">Поставить закладку</button>\n' +
    '      <span class="ch-time">' + escHtml(ch.readTime) + ' · клавиши ← → для листания</span>\n' +
    '    </div>\n' +
    '    <blockquote class="qblock">\n' +
    '      <p class="sense">' + escHtml(ch.thesis) + '</p>\n' +
    '      <footer>' + escHtml(ch.thesisFoot) + '</footer>\n' +
    '    </blockquote>\n' +
    '    <div class="text">\n';

  for (var i = 0; i < ch.blocks.length; i++) {
    html += renderBlock(ch.blocks[i]);
  }

  html +=
    '    </div>\n' +
    '    <section class="persons">\n' +
    '      <h2>Действующие лица главы</h2>\n' +
    '      <div class="tags">\n';

  for (var p = 0; p < ch.persons.length; p++) {
    var per = ch.persons[p];
    if (per.id) {
      html += '        <a href="personazhi.html#' + escHtml(per.id) + '">' + escHtml(per.name) + '</a>\n';
    } else {
      html += '        <span>' + escHtml(per.name) + '</span>\n';
    }
  }

  html +=
    '      </div>\n' +
    '    </section>\n' +
    '  </article>\n' +
    '  <nav class="pager" aria-label="Предыдущая и следующая главы">\n';

  if (prev) {
    html += '    <a class="prev" href="' + prev.slug + '.html" rel="prev"><small>← ' + escHtml(prev.actLabel) + '</small><span>' + escHtml(prev.shortTitle) + '</span></a>\n';
  } else {
    html += '    <a class="prev" href="index.html" rel="prev"><small>← Назад</small><span>К оглавлению издания</span></a>\n';
  }

  if (next) {
    html += '    <a class="next" href="' + next.slug + '.html" rel="next"><small>' + escHtml(next.actLabel) + ' →</small><span>' + escHtml(next.shortTitle) + '</span></a>\n';
  } else {
    html += '    <a class="next" href="personazhi.html" rel="next"><small>Справочник →</small><span>Действующие лица и места Брюсселя</span></a>\n';
  }

  html += '  </nav>\n</main>';
  return html;
}

export function renderPersonsMain() {
  var html =
    '<main class="reader geroi">\n' +
    '  <article class="ch">\n' +
    '    <p class="where"><a href="index.html">Эгмонт</a> · Справочный раздел</p>\n' +
    '    <h1>Действующие лица и места Брюсселя</h1>\n' +
    '    <p class="sub">Все персонажи трагедии Гёте, исторические битвы и топография Нидерландов XVI века</p>\n' +
    '    <div class="search-tools">\n' +
    '      <input type="search" id="person-search" class="search-input" placeholder="Быстрый поиск по имени, сословию или месту…" aria-label="Поиск по героям и местам">\n' +
    '      <div class="chips" role="group" aria-label="Группы персонажей">\n' +
    '        <button type="button" class="chip p-chip" data-pgroup="all" aria-pressed="true">Все</button>\n';

  for (var c = 0; c < PERSON_GROUPS.length; c++) {
    html += '        <button type="button" class="chip p-chip" data-pgroup="' + PERSON_GROUPS[c].key + '" aria-pressed="false">' + escHtml(PERSON_GROUPS[c].title) + '</button>\n';
  }

  html += '      </div>\n    </div>\n    <div class="text" id="persons-container">\n';

  for (var g = 0; g < PERSON_GROUPS.length; g++) {
    var grp = PERSON_GROUPS[g];
    html += '      <section class="p-section" data-psection="' + grp.key + '">\n        <h2>' + escHtml(grp.title) + '</h2>\n        <ul class="cards">\n';
    for (var i = 0; i < grp.items.length; i++) {
      var it = grp.items[i];
      html +=
        '          <li id="' + escHtml(it.id) + '" data-search="' + escHtml((it.name + " " + it.role + " " + it.desc).toLowerCase()) + '">\n' +
        '            <div class="card-head"><h3>' + escHtml(it.name) + '</h3><span class="role-tag">' + escHtml(it.role) + '</span></div>\n' +
        '            <p>' + escHtml(it.desc) + '</p>\n' +
        '          </li>\n';
    }
    html += '        </ul>\n      </section>\n';
  }

  html +=
    '      <p class="hint">Написание имён собственных дано в соответствии с русской академической и театральной традицией («Эгмонт», «Клерхен», «Оранский», «Маргарита Пармская», «Фанзен»); исторические даты сверены по хроникам Нидерландского восстания XVI века.</p>\n' +
    '    </div>\n' +
    '  </article>\n' +
    '  <nav class="pager" aria-label="Навигация по разделам">\n' +
    '    <a class="prev" href="posleslovie.html" rel="prev"><small>← Послесловие</small><span>Судьба «Эгмонта» и музыка Бетховена</span></a>\n' +
    '    <a class="next" href="o-tragedii.html" rel="next"><small>Далее →</small><span>О трагедии: история и поэтика</span></a>\n' +
    '  </nav>\n' +
    '</main>';
  return html;
}

export function renderAboutMain() {
  var html =
    '<main class="reader">\n' +
    '  <article class="ch">\n' +
    '    <p class="where"><a href="index.html">Эгмонт</a> · О произведении</p>\n' +
    '    <h1>О трагедии «Эгмонт»</h1>\n' +
    '    <p class="sub">Замысел 1775 года, завершение в Риме, понятие «демонического» и русские переводы</p>\n' +
    '    <nav class="mini-toc" aria-label="Разделы статьи">\n' +
    '      <strong>В этой статье</strong>\n' +
    '      <ol>\n';

  for (var m = 0; m < ABOUT_ESSAY.length; m++) {
    html += '        <li><a href="#' + escHtml(ABOUT_ESSAY[m].id) + '">' + escHtml(ABOUT_ESSAY[m].title.replace(/^[0-9]+\.\s*/, "")) + '</a></li>\n';
  }

  html += '      </ol>\n    </nav>\n    <div class="text essay">\n';

  for (var s = 0; s < ABOUT_ESSAY.length; s++) {
    var sec = ABOUT_ESSAY[s];
    html += '      <h2 class="sec-head" id="' + escHtml(sec.id) + '">' + escHtml(sec.title) + '</h2>\n';
    for (var p = 0; p < sec.paragraphs.length; p++) {
      html += '      <p>' + escHtml(sec.paragraphs[p]) + '</p>\n';
    }
  }

  html +=
    '    </div>\n' +
    '  </article>\n' +
    '  <nav class="pager" aria-label="Навигация по разделам">\n' +
    '    <a class="prev" href="personazhi.html" rel="prev"><small>← Справочник</small><span>Действующие лица и места Брюсселя</span></a>\n' +
    '    <a class="next" href="tir.html" rel="next"><small>К началу пьесы →</small><span>Действие I, сцена 1. Стрельбище в Брюсселе</span></a>\n' +
    '  </nav>\n' +
    '</main>';
  return html;
}

export function renderFooter() {
  return (
    '<footer class="foot">\n' +
    '  <p>«Эгмонт» (Egmont. Ein Trauerspiel in fünf Aufzügen) — Иоганн Вольфганг Гёте, 1788. Издание-путеводитель по всем пяти действиям и тринадцати сценам трагедии с историческим послесловием и справочником Брюсселя XVI века.</p>\n' +
    '  <p>Немецкий оригинал Гёте и стихотворные переводы песен А. К. Толстого (1870) находятся в общественном достоянии; главы содержат литературное изложение, ключевые диалоги и историко-драматургические пояснения. Выбранная тема оформления, размер шрифта и закладки сохраняются автоматически на вашем устройстве. Навигация: <a href="index.html">оглавление</a>, <a href="tir.html">начало чтения</a>, <a href="personazhi.html">герои и места</a>, <a href="o-tragedii.html">о трагедии</a>.</p>\n' +
    '</footer>'
  );
}

export function getPageMeta(pageKey) {
  if (pageKey === "index") {
    return {
      title: "Эгмонт — Иоганн Вольфганг Гёте — трагедия в пяти действиях",
      bodyClass: "page-home",
      slug: "",
      shortTitle: "Оглавление"
    };
  }
  if (pageKey === "personazhi") {
    return {
      title: "Действующие лица и места Брюсселя — Эгмонт — И. В. Гёте",
      bodyClass: "page-ref",
      slug: "",
      shortTitle: "Герои и места"
    };
  }
  if (pageKey === "o-tragedii") {
    return {
      title: "О трагедии «Эгмонт» — Иоганн Вольфганг Гёте",
      bodyClass: "page-ref",
      slug: "",
      shortTitle: "О трагедии"
    };
  }
  var idx = getChapterIndex(pageKey);
  var ch = CHAPTERS[idx];
  return {
    title: ch.title + " — Эгмонт — И. В. Гёте",
    bodyClass: "page-reader",
    slug: ch.slug,
    shortTitle: ch.title
  };
}

export function renderBodyInner(pageKey) {
  var mainHtml = "";
  if (pageKey === "index") mainHtml = renderHomeMain();
  else if (pageKey === "personazhi") mainHtml = renderPersonsMain();
  else if (pageKey === "o-tragedii") mainHtml = renderAboutMain();
  else mainHtml = renderChapterMain(pageKey);

  return (
    renderHeader(pageKey) + "\n" +
    renderDrawer(pageKey) + "\n" +
    mainHtml + "\n" +
    renderFooter()
  );
}

export function renderFullDocument(pageKey, cssHref, jsSrc, isModule, isStaticSubpage) {
  var meta = getPageMeta(pageKey);
  var bodyAttrs = 'class="' + meta.bodyClass + '" data-page="' + escHtml(pageKey) + '"';
  if (isStaticSubpage) {
    bodyAttrs += ' data-egmont-static="1"';
  }
  if (meta.slug) {
    bodyAttrs += ' data-slug="' + escHtml(meta.slug) + '" data-title="' + escHtml(meta.shortTitle) + '"';
  }
  var themeInit =
    "(function(){try{var t=localStorage.getItem('egmont:theme');if(!t){t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'night':'paper'}document.documentElement.setAttribute('data-theme',t);var f=localStorage.getItem('egmont:fs');if(f)document.documentElement.setAttribute('data-fs',f);}catch(e){document.documentElement.setAttribute('data-theme','paper')}})();";

  return (
    '<!DOCTYPE html>\n' +
    '<html lang="ru" data-theme="paper">\n' +
    '<head>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + escHtml(meta.title) + '</title>\n' +
    '<script>' + themeInit + '</script>\n' +
    '<link rel="stylesheet" href="' + escHtml(cssHref) + '">\n' +
    '</head>\n' +
    '<body ' + bodyAttrs + '>\n' +
    renderBodyInner(pageKey) + "\n" +
    '<script' + (isModule ? ' type="module"' : "") + ' src="' + escHtml(jsSrc) + '"></script>\n' +
    '</body>\n' +
    '</html>\n'
  );
}
