// Собирает страницы книги из текстов в source/ru. Запуск: node source/build-pages.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
const BOOK = 'Из жизни одного бездельника'
const NOTES = {
  'Et habeat bonam pacem,': 'лат.: «И да наслаждается добрым покоем…»',
  'Qui sedet post fornacem!': 'лат.: «…тот, кто сидит за печкой!»',
  'Beatus ille homo,': 'лат.: «Блажен тот человек,»',
  'Qui sedet in sua domo': 'лат.: «который сидит в своём доме,»',
  'Et sedet post fornacem': 'лат.: «и сидит за печкой,»',
  'Et habet bonam pacem!': 'лат.: «и наслаждается добрым покоем!»',
  'Come è bello!': 'итал.: «Как красиво!»',
  'Parlez-vous français?': 'фр.: «Говорите ли вы по-французски?»',
  'Felicissima notte!': 'итал.: «Счастливейшей ночи!»',
  'point d’honneur': 'фр.: вопрос чести, самолюбие.',
  'odi profanum vulgus et arceo': 'лат.: «Ненавижу невежественную толпу и держу её вдали» (Гораций).',
  'clericus clericum non decimat': 'лат.: «клирик с клирика десятины не берёт», то есть свой своего не обирает.',
  'distinguendum est inter et inter': 'лат.: «надо различать одно и другое».',
  'quod licet Jovi, non licet bovi!': 'лат.: «что позволено Юпитеру, не позволено быку».',
  'Aurora musis amica': 'лат.: «Заря — подруга муз».',
  'ludi magister': 'лат.: школьный учитель; здесь шутливо о музыканте.',
  'Et habeat bonam pacem, Qui sedet post fornacem!': 'ломаная латынь: «Пусть наслаждается покоем тот, кто сидит за печкой!»',
  'Venit ex sua domo': 'лат.: «выходит из своего дома».',
  'Beatus ille homo!': 'лат.: «Блажен тот человек!»',
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const note = (key, label) => `<button type="button" class="note" data-note="${esc(NOTES[key])}">${label}</button>`
const inline = (s) =>
  esc(s).replace(/\*([^*]+)\*/g, (_, t) => (NOTES[t] ? note(t, t) : `<em>${t}</em>`))

const chapters = ROMAN.map((num, i) => {
  const raw = readFileSync(`source/ru/${String(i + 1).padStart(2, '0')}.txt`, 'utf8').trim()
  const [head, ...rest] = raw.split(/\n\s*\n/)
  let n = 0
  const body = rest
    .map((block) => {
      const id = `p${++n}`
      if (!block.startsWith('|')) return `<p id="${id}">${inline(block)}</p>`
      let verse = block.split('\n').map((l) => l.replace(/^\|\s?/, '')).join('\n')
      // многострочные курсивные латинские строки размечаем построчно
      verse = verse.replace(/\*([^*]+)\*/g, (_, t) => t.split('\n').map((l) => `*${l}*`).join('\n'))
      const stanzas = verse.split(/\n\s*\n/).map(
        (s) => `<span class="stanza">${s.split('\n').map((l) => `<span class="l">${inline(l)}</span>`).join('')}</span>`,
      )
      return `<div class="verse" id="${id}"><div>${stanzas.join('')}</div></div>`
    })
    .join('\n')
  const words = raw.split(/\s+/).length
  return { num, i, file: `glava-${i + 1}`, title: head.replace(/^#\s*/, ''), body, minutes: Math.round(words / 180) }
})

const tocItems = (current) =>
  [...chapters.map((c) => [c.file, `${c.num}. ${c.title}`]), ['geroi', 'Герои и места'], ['o-knige', 'О повести']]
    .map(([f, t]) => `<li><a href="${f}.html"${f === current ? ' aria-current="page"' : ''}>${t}</a></li>`)
    .join('')

const seg = (key, options) =>
  `<div class="seg">${options.map(([v, l]) => `<button type="button" data-set="${key}" data-value="${v}">${l}</button>`).join('')}</div>`

function page({ name, title, main, isChapter = false, description }) {
  const base = './book/'
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(description)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap">
<link rel="stylesheet" href="${base}style.css">
<script>try{var p=JSON.parse(localStorage.getItem('tg-prefs'));if(p){document.documentElement.dataset.theme=p.theme;document.documentElement.dataset.font=p.font}}catch(e){}</script>
</head>
<body data-page="${name}">
<div class="progress"></div>
<header class="bar">
<a href="index.html">← Книга</a>
<span class="title">Эйхендорф · ${BOOK}</span>
<div class="actions">
${isChapter ? '<button type="button" id="mark">Закладка</button>' : ''}
<button type="button" data-open="toc" aria-expanded="false">Главы</button>
<button type="button" data-open="settings" aria-expanded="false" aria-label="Настройки чтения">Аа</button>
</div>
</header>
<nav class="panel" id="toc" hidden><h4>Содержание</h4><ol>${tocItems(name)}</ol></nav>
<div class="panel" id="settings" hidden>
<h4>Тема</h4>${seg('theme', [['light', 'Светлая'], ['sepia', 'Сепия'], ['dark', 'Тёмная']])}
<h4>Размер текста</h4><div class="seg"><button type="button" data-step="-1">А−</button><button type="button" data-step="1">А+</button></div>
<h4>Шрифт</h4>${seg('font', [['serif', 'С засечками'], ['sans', 'Без засечек']])}
<h4>Ширина строки</h4>${seg('width', [['560', 'Узкая'], ['680', 'Средняя'], ['820', 'Широкая']])}
</div>
<main>
${main}
<footer>Йозеф фон Эйхендорф. «${BOOK}», 1826.</footer>
</main>
<div class="pop" role="status" hidden></div>
<script src="${base}reader.js"></script>
</body>
</html>
`
}

const link = (rel, cls, label, file, title) =>
  `<a rel="${rel}" class="${cls}" href="${file}.html"><small>${label}</small>${title}</a>`

for (const c of chapters) {
  const prev = chapters[c.i - 1]
  const next = chapters[c.i + 1]
  const main = `<div class="head">
<div class="kicker">Глава ${c.num} из X</div>
<h1>${c.title}</h1>
<div class="meta">около ${c.minutes} мин чтения</div>
</div>
<article class="text">
${c.body}
</article>
<div class="ornament">✻✻✻</div>
<nav class="pager">
${prev ? link('prev', 'prev', '← Назад', prev.file, `Глава ${prev.num}`) : link('prev', 'prev', '← Назад', 'index', 'Оглавление')}
${next ? link('next', 'next', 'Дальше →', next.file, `Глава ${next.num}`) : link('next', 'next', 'Дальше →', 'o-knige', 'О повести')}
</nav>
<p class="meta hint">Листать главы можно клавишами ← и →</p>`
  writeFileSync(`public/${c.file}.html`, page({ name: c.file, title: `Глава ${c.num}. ${c.title} — ${BOOK}`, description: `Глава ${c.num} повести Эйхендорфа «${BOOK}».`, main, isChapter: true }))
}

const total = Math.round(chapters.reduce((a, c) => a + c.minutes, 0) / 60 * 2) / 2
writeFileSync('index.html', page({
  name: 'index',
  title: `${BOOK} — Йозеф фон Эйхендорф`,
  description: `Повесть Йозефа фон Эйхендорфа «${BOOK}» на русском языке, все десять глав.`,
  main: `<img class="cover" src="./book/cover.jpg" alt="Молодой скрипач идёт по дороге к долине с рекой и замком">
<div class="head">
<div class="kicker">Йозеф фон Эйхендорф</div>
<h1>${BOOK}</h1>
<div class="meta">Повесть · 1826 · перевод с немецкого · около ${String(total).replace('.', ',')} часов чтения</div>
</div>
<p class="lead">Сын мельника берёт скрипку и уходит по свету искать счастья — в Вену, в Италию и обратно, вслед за прекрасной дамой.</p>
<div class="cta">
<a class="btn fill" href="glava-1.html">Начать чтение</a>
<a class="btn" id="continue" href="#" hidden>Продолжить</a>
<a class="btn" id="bookmark" href="#" hidden>К закладке</a>
</div>
<h2>Содержание</h2>
<ol class="toc">
${chapters.map((c) => `<li><a href="${c.file}.html"><span class="n">${c.num}</span><span>${c.title}</span><small data-chapter="${c.file}">${c.minutes} мин</small></a></li>`).join('\n')}
</ol>
<h2>Приложения</h2>
<ol class="toc">
<li><a href="geroi.html"><span class="n">❦</span><span>Герои и места</span><small></small></a></li>
<li><a href="o-knige.html"><span class="n">❦</span><span>О повести и авторе</span><small></small></a></li>
</ol>`,
}))

const simple = (name, title, content) =>
  writeFileSync(`public/${name}.html`, page({
    name, title: `${title} — ${BOOK}`, description: `${title}: повесть «${BOOK}».`,
    main: `<div class="head"><div class="kicker">Приложение</div><h1>${title}</h1></div><div class="text">${content}</div>
<nav class="pager"><a href="index.html"><small>← Назад</small>Оглавление</a></nav>`,
  }))

const dl = (items) => `<dl>${items.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl>`

simple('geroi', 'Герои и места', `<p>Здесь нет разгадок: можно заглядывать, не боясь узнать развязку.</p>
<h2>Герои</h2>${dl([
  ['Бездельник', 'Рассказчик, сын мельника. Скрипач, мечтатель, недолгое время садовник и сборщик пошлины.'],
  ['Прекрасная госпожа', 'Дама из замка под Веной, в которую влюблён рассказчик.'],
  ['Старшая дама', 'Её спутница в карете, особа пышная и решительная.'],
  ['Камеристка', 'Бойкая и насмешливая горничная из замка.'],
  ['Швейцар', 'Обладатель «курфюрстского» носа, фагота и житейской мудрости.'],
  ['Леонгард и Гвидо', 'Два художника, которых рассказчик встречает ночью в лесу.'],
  ['Пражские студенты', 'Бродячие музыканты, знатоки латыни и даровых обедов.'],
])}
<h2>Места</h2>${dl([
  ['Мельница', 'Родной дом, о котором герой вспоминает на чужбине.'],
  ['Замок под Веной', 'Сад, пруд с лебедями и домик дорожной заставы.'],
  ['Горный замок', 'Уединённое и странное пристанище в Италии.'],
  ['Рим', 'Город художников, фонтанов и ночных садов.'],
  ['Дунай', 'Дорога домой.'],
])}`)

simple('o-knige', 'О повести и авторе', `<p>Барон Йозеф фон Эйхендорф (1788–1857) — один из главных поэтов немецкого романтизма. Он родился в Силезии, изучал право, служил чиновником и писал стихи, которые потом перекладывали на музыку Шуман, Мендельсон и Гуго Вольф.</p>
<p>«Из жизни одного бездельника» (Aus dem Leben eines Taugenichts) вышла в 1826 году. В этой лёгкой повести есть всё, что любили романтики: дорога, музыка, лунные сады, переодевания и тоска по дому. Её герой ничего не добивается расчётом и тем не менее находит своё счастье.</p>
<h2>О переводе</h2>
<p>Русский текст выполнен специально для этого издания с помощью искусственного интеллекта по немецкому оригиналу, оцифрованному Project Gutenberg. Текст передан по главам полностью; профессиональной редактуры перевод не проходил. Стихи переведены вольно, с сохранением смысла и песенного строя.</p>
<p>Названия глав добавлены для удобства: у автора главы только пронумерованы. Латинские и другие иноязычные выражения подчёркнуты пунктиром — нажмите на них, чтобы увидеть пояснение.</p>`)

console.log(chapters.map((c) => `${c.file}: ${c.minutes} мин`).join('\n'))
