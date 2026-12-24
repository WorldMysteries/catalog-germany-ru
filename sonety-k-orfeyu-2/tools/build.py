#!/usr/bin/env python3
"""Собирает многостраничное издание «Сонетов к Орфею» из tools/rilke_data.json."""
import json, os, re, html, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = json.load(open(os.path.join(ROOT, 'tools/rilke_data.json'), encoding='utf-8'))

NOTES = {
    (1, 'X'): 'Во второй строфе помянуты могилы прославленного старого кладбища в Аллискане возле Арля, о котором говорится и в «Мальте Лауридсе Бригге».',
    (1, 'XVI'): 'Этот сонет обращён к собаке. Слова «перст Божества моего» относятся к Орфею, выступающему здесь как «Бог» поэта. Поэт хочет направить этот перст, дабы он из своего бесконечного участья и самопожертвования благословил и собаку, которая, почти как Исав (читай: Иаков. Быт. 27), обложила себя шерстью, желая приобщиться в сердце своём к не причитающемуся ей наследству: к человеческому во всей его нужде и во всём его счастье.',
    (1, 'XXI'): 'Эта весенняя песенка представляется мне как бы «толкованием» одной необычайно танцевальной музыки, которую мне однажды привелось услышать от монастырских детей в маленьком женском монастыре неподалёку от Ронды (в южной Испании) во время утренней мессы. Дети, не нарушая танцевального такта, пели неизвестный мне текст в сопровождении треугольника и тамбурина.',
    (1, 'XXV'): 'К Вере.',
    (2, 'IV'): 'Единорог является старым, в средние века непрестанно чествуемым символом девственности: поэтому утверждается, что он, несуществующий для профана, есть, стоит лишь ему появиться в «серебряном зеркале», подставленном ему девой (см. гобелены XV века), и «в ней», как во втором, столь же чистом и столь же таинственном зеркале.',
    (2, 'VI'): 'Античная роза была простым «цветком шиповника», красным и жёлтым — цвета, встречающиеся в пламени. Она цветёт здесь, в Валлисе, в отдельных садах.',
    (2, 'VIII'): 'Четвёртая строка: ягнёнок (на картинках), говорящий с помощью транспаранта.',
    (2, 'XI'): 'По старому охотничьему обычаю, в некоторых карстовых местностях бледных гротовых голубей спугивали из их подземных жилищ, свешивая осторожно в грот прозрачные платки и затем особым образом махая ими; испуганные голуби вылетали из отверстий, и тогда их убивали.',
    (2, 'XXIII'): 'К читателю.',
    (2, 'XXV'): 'Контрапункт к детской весенней песенке из первой части Сонетов (XXI).',
    (2, 'XXVIII'): 'К Вере.',
    (2, 'XXIX'): 'К другу Веры.',
}

META = {
 (1,'I'): ('Дремучий слух', 'Дерево растёт в ушах, звери выходят из берлог: первая песнь устраивает храм внутри слуха.'),
 (1,'II'): ('Почти как девочка', 'Рождённая слиянием голоса и лиры, она ложится в ухо поэта и усыпляет собой весь мир.'),
 (1,'III'): ('Бытие песни', 'Песнь не есть нужда, но бытие; смертный спрашивает, как пройти за Богом сквозь лиру.'),
 (1,'IV'): ('Лёгконогие', 'Входя в дыхание, они не дробят его, а возвращают миру целостность и простор.'),
 (1,'V'): ('Не воздвигай надгробья', 'Пусть роза цветёт ему из года в год: Орфей переживёт её хотя бы на день и переступит порог.'),
 (1,'VI'): ('Двойное царство', 'На распутье двух царств поэт славит перстень, браслет и кувшин — образы зримого здесь.'),
 (1,'VII'): ('Славить, и только', 'Орфей вышел из молчанья камней, как руда, и кличет у порога умерших с чашами плодов.'),
 (1,'VIII'): ('Нимфа слезного ключа', 'Жалоба учится считать обиды по ночам, чтобы с первыми лучами стать звездой'),
 (1,'IX'): ('Двойная отчизна', 'Кто ел с мёртвыми горький мак, ведает знак утраты; голос вечен лишь в отчизне двойной.'),
 (1,'X'): ('Вековые гробницы', 'Привет старому кладбищу в Аллискане и всем устам, узнавшим, что значит молчать.'),
 (1,'XI'): ('Всадник', 'Звёздный образ коня и всадника: гнёт, шпоры и попытка уловить цельность фигуры.'),
 (1,'XII'): ('Связующий дух', 'Мы живы лишь в фигурах; первородство жеста, чистота напряжения и дар земли.'),
 (1,'XIII'): ('Спор во рту', 'Спелость плодов: смерть и жизнь ведут разговор во рту ребёнка — смесь земли и солнца.'),
 (1,'XIV'): ('Умершие в плоде', 'Плод вырастает из тьмы, удобренной телами умерших: кто здесь господин, кто раб?'),
 (1,'XV'): ('Вкус апельсина', 'Плод не выдержал собственной сладости и захлебнулся — приглашение станцевать его вкус.'),
 (1,'XVI'): ('Косматый Исав', 'Сонет о собаке: перст Божества благословляет её почти человеческую нужду и счастье.'),
 (1,'XVII'): ('Корень подспудный', 'Шлемы, братская ярость и лютни внизу; лишь одной ветви удалось согнуться в лиру.'),
 (1,'XVIII'): ('Новая эра', 'Гудит новая вера скоростей; машина, которой не хватает ушей, требует дифирамбов.'),
 (1,'XIX'): ('Первопеснь', 'Мир преходит, всё совершенное уходит в корни; только поющее вновь причащает всё.'),
 (1,'XX'): ('Россия, весна, конь', 'Дар Орфею: память о коне, что скакал из деревни сквозь тьму, влача за собою привязь.'),
 (1,'XXI'): ('Земля-ученица', 'Весна: земля громко читает стихи, а уроки, впечатанные в корни, становятся песней.'),
 (1,'XXII'): ('Проходящие', 'Мы проходящие, но временным семеним непреходящее; пытливое нас посвящает.'),
 (1,'XXIII'): ('Полёт аппарата', 'Лишь чистый порыв ввысь, превысивший подростковую гордость, приближает к одиноким высям.'),
 (1,'XXIV'): ('Неподкупные друзья', 'Разве отвергнем богов ради выплавки стали? Толпы бродят одиноко, теряя последние силы.'),
 (1,'XXV'): ('К Вере', 'Вспомнить Тебя, словно цветок, что рос неназванно, и показать подругою всех незаглотанных слёз.'),
 (1,'XXVI'): ('В разгар менад', 'Бессмертная песня умиротворяет разъярённых менад и вносит зиждительный лад в разрушение.'),
 (2,'I'): ('Незримый стих', 'Стих снова здесь: ритмическое свершение, противовес, в котором поэт опознаёт себя.'),
 (2,'II'): ('Лист у художника', 'О властном штрихе и о том, кто голосом славящим воспел бы единое всем сердце.'),
 (2,'III'): ('Вы, зеркала', 'Где скрыта суть отражения, неуловимая, как сон, пока в щёки не прольётся Нарцисс?'),
 (2,'IV'): ('Единорог', 'Не сказка и не быль: является лишь в серебряном зеркале, подставленном девой.'),
 (2,'V'): ('Мускул анемона', 'Напряжение цвета, встречающее рассвет, и вопрос: когда мы открыты для приятия?'),
 (2,'VI'): ('Роза, престольная', 'Древняя роза-чаша, цвет пламени: вздох возвращает ей память о прошлых мгновениях.'),
 (2,'VII'): ('Сорванные руки', 'Цветы и руки, их сорвавшие: тепло переходит из одного в другое, цветущее.'),
 (2,'VIII'): ('Мячи детства', 'Забытые городские сады, агнец с картинки и напряжённый полёт мяча: памяти Эгона фон Рильке.'),
 (2,'IX'): ('Судьи без пыток', 'О那些, кто кичится отсутствием пыток, и о внутренней игре, в которой нас выигрывают.'),
 (2,'X'): ('Машина и музыка', 'Раб, возжелавший утвердиться в духе, грозит достиженьям; музыка строит божественный дом.'),
 (2,'XI'): ('Правила смерти', 'Многие стройные правила родились с тех пор, как смерть вышла на охоту; дух хранит свершающееся.'),
 (2,'XII'): ('Огневое превращенье', 'Полюби перемену: превращённая в лавр Дафна хочет, чтобы ветер стал её голосом.'),
 (2,'XIII'): ('Впереди разлук', 'Идти навстречу метели, не дожидаясь её, и причислить себя к неисчислимым запасам природы.'),
 (2,'XIV'): ('Верность цветов', 'Цветы хранят верность, а мы заставляем судьбу делить с нами; тихая вера цветения.'),
 (2,'XV'): ('Рот источника', 'Неистощимый говорун дней: кувшин лишь на миг кажется ему перерывом.'),
 (2,'XVI'): ('Целебный родник', 'Сквозь растерзанье брызжет Бог; ягнёнок инстинктивно ждёт свой колокольчик.'),
 (2,'XVII'): ('Блаженные сады', 'Из каких чаш и ветвей это лето обрушивает невозмутимость на наше безвременно зрелое лето?'),
 (2,'XVIII'): ('Танцовщица', 'Она — переход всепреходящего в поступь, приношенье и подпись брови в просторе поворота.'),
 (2,'XIX'): ('Золото и нищий', 'Золото нежится в банке, а слепой оборванец слышит то, что сказáно лишь для поющего.'),
 (2,'XX'): ('Здешний урок', 'Между звёздами близко, но здешний урок дальше; может, однажды мы вымолвим рыбью речь.'),
 (2,'XXI'): ('Сады сердца', 'Воспой недоступные глазу сады: даже мгновение страдания здесь — весь восхваленный ковёр.'),
 (2,'XXII'): ('Божественный избыток', 'Вопреки судьбе он пенится в парках и садах: ничто не пропадёт, всё восстанет.'),
 (2,'XXIII'): ('Подай мне знаки', 'Только в неподатливейший час: мы — ветви и лозы, ножницы и спелый риск.'),
 (2,'XXIV'): ('Радость глины', 'Быть первенцем и глядеть опасности в упор; безмолвная смерть знает свою прибыль.'),
 (2,'XXV'): ('Первые грабли', 'Контрапункт весенней песенке: с каждым минутой земля молодеет, полнясь знаками.'),
 (2,'XXVI'): ('Птичий крик', 'Первозданность крика мимо нас; песнословящий Бог выстраивает его в лиру и лик.'),
 (2,'XXVII'): ('Где же время', 'Неужели мы так хрупки? В самом потоке мы остаёмся нуждою Богов.'),
 (2,'XXVIII'): ('Фигура танца', 'Почти дитя, она полнит созвездье танца и держит нить к центру, где разлука сгибалась в лиру.'),
 (2,'XXIX'): ('Я есмь', 'Тихий друг пространств: если горько пить — стань вином; шепни земле: Я быстротечен.'),
}
# исправление опечатки в одной аннотации
META[(2,'IX')] = ('Судьи без пыток', 'О тех, кто кичится отсутствием пыток, и о внутренней игре, в которой нас выигрывают.')


def esc(t):
    return html.escape(t, quote=True)


def prepare():
    out = []
    for s in DATA['sonnets']:
        x = dict(s)
        lines = [l for st in x['stanzas'] for l in st]
        dedication = ''
        if (x['part'], x['roman']) == (2, 'VIII') and lines and lines[-1].startswith('(Памяти'):
            dedication = lines.pop()
        if (x['part'], x['roman']) == (1, 'XX'):
            # в источнике одна строка случайно разбита двойным переносом
            idx = next((i for i, l in enumerate(lines) if l == 'кудри гривы его сгоряча'), None)
            if idx is not None and idx + 1 < len(lines):
                lines[idx] = lines[idx] + ' ' + lines[idx + 1]
                del lines[idx + 1]
        assert len(lines) == 14, (x['part'], x['roman'], len(lines))
        # латинская T в кириллическом тексте источника
        lines = [l.replace('T', 'Т') for l in lines]
        x['lines'] = lines
        x['stanzas'] = [lines[0:4], lines[4:8], lines[8:11], lines[11:14]]
        x['dedication'] = dedication
        x['id'] = '%d-%s' % (x['part'], x['roman'])
        x['href'] = 'sonnets/%s.html' % x['id']
        x['title'], x['desc'] = META[(x['part'], x['roman'])]
        x['first_line'] = lines[0]
        x['note'] = NOTES.get((x['part'], x['roman']), '')
        x['fulltext'] = ' '.join(lines)
        out.append(x)
    return out


SONNETS = prepare()
BY_ID = {s['id']: s for s in SONNETS}

ORNAMENT = '''<svg viewBox="0 0 220 44" fill="none" aria-hidden="true">
  <path d="M8 22h74m56 0h74" stroke="currentColor" stroke-width="1"/>
  <path d="M110 8c-7 6-11 10-11 14 0 4 4 9 11 14 7-5 11-10 11-14 0-4-4-8-11-14Z" stroke="currentColor" stroke-width="1.2"/>
  <circle cx="110" cy="22" r="2.5" fill="currentColor"/>
  <circle cx="91" cy="22" r="1.6" fill="currentColor"/>
  <circle cx="129" cy="22" r="1.6" fill="currentColor"/>
</svg>'''

STAR_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/></svg>'
LINK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>'
SEARCH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
ARROW_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'


def chrome(title, description, base='', body_attrs='', content='', current_id=''):
    return '''<!DOCTYPE html>
<html lang="ru" data-theme="paper">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(title)s — Сонеты к Орфею</title>
<meta name="description" content="%(desc)s">
%(base)s<link rel="stylesheet" href="css/archive.css">
<script>
try{var t=JSON.parse(localStorage.getItem('orfej-theme')||'"paper"');if(['paper','snow','night'].indexOf(t)>=0)document.documentElement.setAttribute('data-theme',t);
var s=Number(JSON.parse(localStorage.getItem('orfej-scale')||'1'));if(!isNaN(s))document.documentElement.style.setProperty('--poem-scale',String(Math.min(1.35,Math.max(0.85,s))));}catch(e){}
</script>
</head>
<body %(body_attrs)s>
<div class="progress-track" aria-hidden="true"><div class="progress-fill" id="progress-fill"></div></div>
<header class="site-header">
  <div class="header-inner">
    <a class="brand" href="index.html">
      <span class="brand-main">Сонеты к Орфею</span>
      <span class="brand-sub">Райнер Мария Рильке</span>
    </a>
    <div class="header-mid" id="header-pos">%(pos)s</div>
    <div class="header-tools">
      <button class="tool-btn" type="button" data-scale="-0.1" title="Уменьшить шрифт" aria-label="Уменьшить шрифт">А−</button>
      <button class="tool-btn" type="button" data-scale="0.1" title="Увеличить шрифт" aria-label="Увеличить шрифт">А+</button>
      <span class="tool-sep"></span>
      <button class="tool-btn" type="button" data-theme-cycle title="Сменить тему"><span data-theme-name>Пергамент</span></button>
      <button class="tool-btn icon-only" type="button" data-marks-btn title="Закладки" aria-label="Закладки">%(star)s<span class="count-pill" data-marks-count>0</span></button>
      <button class="tool-btn" type="button" data-open-drawer title="Оглавление"><span class="tool-label">Оглавление</span> ☰</button>
    </div>
  </div>
</header>
<div class="popover" id="marks-popover" role="dialog" aria-label="Закладки">
  <div class="popover-head"><span>Закладки</span><span data-marks-count>0</span></div>
  <div id="marks-popover-list"></div>
  <div class="popover-foot"><a href="zakladki.html">Открыть все закладки →</a></div>
</div>
<div class="drawer-overlay" id="drawer-overlay"></div>
<aside class="drawer" id="drawer" aria-hidden="true" aria-label="Оглавление">
  <div class="drawer-head">
    <div><div class="drawer-title">Оглавление</div><div class="drawer-sub">55 сонетов · две части</div></div>
    <button class="tool-btn icon-only" type="button" data-close-drawer aria-label="Закрыть">✕</button>
  </div>
  <div class="drawer-scroll" id="drawer-list"></div>
  <div class="drawer-footer">
    <a href="index.html">Обложка</a>
    <a href="primecaniya.html">Примечания</a>
    <a href="slovar.html">Словарь</a>
    <a href="o-perevode.html">О переводе</a>
    <a href="zakladki.html">Закладки</a>
  </div>
</aside>
<main>
%(content)s
</main>
<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-links">
      <a href="index.html">Оглавление</a>
      <a href="chast-pervaya.html">Часть первая</a>
      <a href="chast-vtoraya.html">Часть вторая</a>
      <a href="primecaniya.html">Примечания Рильке</a>
      <a href="slovar.html">Словарь образов</a>
      <a href="o-perevode.html">О книге и переводе</a>
      <a href="zakladki.html">Закладки</a>
    </div>
    <div class="footer-copy">Райнер Мария Рильке. «Сонеты к Орфею». Замок Мюзот, февраль 1922. Перевод с немецкого — Карен Свасьян.</div>
  </div>
</footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script src="js/data.js"></script>
<script src="js/archive.js"></script>
</body>
</html>
''' % {
    'title': esc(title), 'desc': esc(description), 'base': base,
    'body_attrs': body_attrs, 'content': content,
    'pos': esc(pos_for(current_id)),
    'star': STAR_SVG.replace('<svg', '<svg style="width:15px;height:15px"')
}


def pos_for(cid):
    if cid in BY_ID:
        s = BY_ID[cid]
        part = 'Часть первая' if s['part'] == 1 else 'Часть вторая'
        return '%s · Сонет %s' % (part, s['roman'])
    return 'Райнер Мария Рильке · 1922'


def part_intro(part):
    if part == 1:
        return ('Часть первая', '26 сонетов',
                'Написаны в Мюзоте в феврале 1922 года как надгробие Вере Оукама-Кнооп. Орфей здесь — не мифологический герой, а само движение песни, превращающее слух в храм, а смерть в метаморфозу.')
    return ('Часть вторая', '29 сонетов · Памяти Эгона фон Рильке',
            'Второй цикл углубляет тот же разговор: зеркала и единорог, роза и цветы, машина и музыка, танец и «Я есмь». Песнь остаётся единственным прибежищем непреходящего.')


def toc_section(part):
    title, meta, intro = part_intro(part)
    items = [s for s in SONNETS if s['part'] == part]
    rows = []
    for s in items:
        hay = esc(s['title'] + ' ' + s['first_line'] + ' ' + s['desc'] + ' ' + s['fulltext'] + ' ' + s['roman'])
        rows.append('''<li class="toc-entry" data-id="%(id)s" data-search="%(hay)s">
  <a href="sonnets/%(id)s.html">
    <span class="toc-index">%(roman)s</span>
    <span class="toc-body"><h3>%(title)s</h3><p class="toc-quote">«%(first)s»</p><p class="toc-desc">%(desc)s</p></span>
    <span class="toc-side"><span class="toc-kind">сонет</span><button type="button" class="entry-star" data-star-id="%(id)s" title="Добавить в закладки" aria-label="Добавить в закладки">☆</button></span>
  </a>
</li>''' % {'id': s['id'], 'roman': s['roman'], 'title': esc(s['title']),
            'first': esc(s['first_line']), 'desc': esc(s['desc']), 'hay': hay})
    return '''<section class="toc-section" data-part="%(p)d">
  <div class="part-head"><h2>%(title)s</h2><span class="part-meta">%(meta)s</span></div>
  <p class="part-note">%(intro)s</p>
  <ol class="toc-list">%(rows)s</ol>
</section>''' % {'p': part, 'title': title, 'meta': esc(meta), 'intro': esc(intro), 'rows': '\n'.join(rows)}


def catalog_content(short=False):
    hero = '''<section class="hero wrap">
  <div class="overline">Райнер Мария Рильке · 1922</div>
  <h1>Сонеты к Орфею</h1>
  <p class="hero-dedication">Написаны как надгробие Вере Оукама-Кнооп</p>
  <div class="ornament">%s</div>
  <p class="hero-lead">Пятьдесят пять сонетов, созданных <em>на одном дыхании</em> в швейцарском замке Мюзот в феврале 1922 года. Два цикла, в которых смерть перестаёт быть концом и становится превращением — «метаморфозой» голоса, цветка и света.</p>
  <div class="hero-meta">55 сонетов · две части · перевод Карена Свасьяна</div>
  <div class="actions">
    <a class="btn btn-primary" href="sonnets/1-I.html">Начать чтение %s</a>
    <button class="btn" type="button" data-random>Случайный сонет</button>
    <a class="btn" href="o-perevode.html">О книге</a>
  </div>
</section>''' % (ORNAMENT, ARROW_SVG)
    bar = '''<div class="wrap">
  <div class="catalog-bar">%s<input id="catalog-search" type="search" placeholder="Найти сонет по названию, строке или слову…" autocomplete="off" aria-label="Поиск по сонетам"><span class="search-count" id="search-count">55 сонетов</span><button class="clear-search" id="clear-search" type="button" aria-label="Очистить поиск">✕</button></div>
</div>''' % SEARCH_SVG
    return hero + bar + '<div class="wrap">' + toc_section(1) + toc_section(2) + \
        '<p class="no-results" id="no-results">По этому запросу ничего не найдено.</p></div>'


def sonnet_content(s):
    idx = SONNETS.index(s)
    prev = SONNETS[idx - 1] if idx > 0 else None
    nxt = SONNETS[idx + 1] if idx + 1 < len(SONNETS) else None
    part_title = 'Часть первая' if s['part'] == 1 else 'Часть вторая'
    stanzas = '\n'.join('<div class="stanza">' + '\n'.join('<span class="line">%s</span>' % esc(l) for l in st) + '</div>' for st in s['stanzas'])
    note = ''
    if s['note']:
        note = '<aside class="rilke-note"><div class="note-label">Примечание Рильке</div><p>%s</p></aside>' % esc(s['note'])
    dedication = '<p class="poem-dedication">%s</p>' % esc(s['dedication']) if s['dedication'] else ''
    pager_left = ('<a class="pager-card prev" href="sonnets/%s.html"><span class="dir">← Предыдущий</span><span class="rn">Сонет %s</span><span class="ttl">%s</span></a>'
                  % (prev['id'], prev['roman'], esc(prev['title']))) if prev else '<span class="pager-card placeholder"></span>'
    pager_right = ('<a class="pager-card next" href="sonnets/%s.html"><span class="dir">Следующий →</span><span class="rn">Сонет %s</span><span class="ttl">%s</span></a>'
                   % (nxt['id'], nxt['roman'], esc(nxt['title']))) if nxt else ''
    return '''<div class="wrap-narrow">
  <div class="crumb"><a href="index.html">Оглавление</a><span>/</span><a href="%(partfile)s">%(part)s</a><span>/</span>Сонет %(roman)s</div>
  <article class="sonnet-article" data-sonnet="%(id)s" data-read-id="%(id)s">
    <header class="sonnet-head">
      <div class="overline">%(part)s · Сонет %(roman)s</div>
      <div class="sonnet-roman">%(roman)s</div>
      <h1>%(title)s</h1>
    </header>
    <div class="sonnet-rule"></div>
    <div class="poem" lang="ru">%(stanzas)s</div>
    %(dedication)s
    <div class="poem-credit">Перевод с немецкого — Карен Свасьян</div>
    %(note)s
    <div class="article-actions">
      <button class="action-btn" type="button" data-bookmark-id="%(id)s">%(star)s<span data-bookmark-label>В закладки</span></button>
      <button class="action-btn" type="button" data-copy-link>%(link)s<span>Скопировать ссылку</span></button>
    </div>
  </article>
  <nav class="pager" aria-label="Навигация по сонетам">
    %(left)s
    <div class="pager-center"><a href="index.html">К оглавлению</a> · %(num)d / 55</div>
    %(right)s
  </nav>
</div>''' % {'id': s['id'], 'part': part_title, 'partfile': 'chast-pervaya.html' if s['part'] == 1 else 'chast-vtoraya.html',
             'roman': s['roman'], 'title': esc(s['title']), 'stanzas': stanzas, 'dedication': dedication,
             'note': note, 'num': idx + 1, 'left': pager_left, 'right': pager_right,
             'star': STAR_SVG, 'link': LINK_SVG}


def part_page(part):
    title, meta, intro = part_intro(part)
    items = [s for s in SONNETS if s['part'] == part]
    rows = '\n'.join('''<li class="toc-entry" data-id="%(id)s" data-search="%(hay)s">
  <a href="sonnets/%(id)s.html"><span class="toc-index">%(roman)s</span>
  <span class="toc-body"><h3>%(title)s</h3><p class="toc-quote">«%(first)s»</p><p class="toc-desc">%(desc)s</p></span>
  <span class="toc-side"><span class="toc-kind">сонет</span><button type="button" class="entry-star" data-star-id="%(id)s" title="Добавить в закладки" aria-label="Добавить в закладки">☆</button></span></a>
</li>''' % {'id': s['id'], 'roman': s['roman'], 'title': esc(s['title']), 'first': esc(s['first_line']),
            'desc': esc(s['desc']), 'hay': esc(s['title'] + ' ' + s['first_line'] + ' ' + s['desc'] + ' ' + s['fulltext'])}
           for s in items)
    return '''<div class="prose">
  <div class="overline">%(meta)s</div>
  <h1>%(title)s</h1>
  <p class="subtitle">%(intro)s</p>
  <div class="ornament" style="margin-left:0">%(orn)s</div>
  <p class="lead">Здесь %(count)d сонетов. Каждый открывается отдельной страницей; стрелки ← и → перелистывают цикл.</p>
  <ol class="toc-list">%(rows)s</ol>
  <div class="prose-nav"><a href="index.html">← Всё оглавление</a><a href="%(other)s">%(other_title)s →</a></div>
</div>''' % {'title': title, 'meta': esc(meta), 'intro': esc(intro), 'orn': ORNAMENT,
             'count': len(items), 'rows': rows,
             'other': 'chast-vtoraya.html' if part == 1 else 'chast-pervaya.html',
             'other_title': 'Часть вторая' if part == 1 else 'Часть первая'}


def notes_page():
    blocks = []
    for s in SONNETS:
        if not s['note']: continue
        blocks.append('<li><strong>%s · Сонет %s — %s</strong>%s</li>' %
                      ('Часть первая' if s['part'] == 1 else 'Часть вторая', s['roman'],
                       esc(s['title']), esc(s['note'])))
    return '''<div class="prose">
  <div class="overline">Издание 1923 года</div>
  <h1>Примечания Рильке</h1>
  <p class="subtitle">Авторские пояснения к отдельным сонетам</p>
  <p class="lead">Рильке снабдил «Сонеты к Орфею» короткими примечаниями — часть из них называет конкретных людей и места, другие раскрывают скрытую отсылку или состояние, из которого вырос стих.</p>
  <ul class="note-list">%s</ul>
  <div class="prose-nav"><a href="index.html">← К оглавлению</a><a href="o-perevode.html">О книге и переводе →</a></div>
</div>''' % '\n'.join(blocks)


def afterword_page():
    paras = DATA['afterword']
    body = '\n'.join('<p>%s</p>' % esc(p) for p in paras[1:])
    return '''<div class="prose">
  <div class="overline">О книге и переводе</div>
  <h1>Надгробие, ставшее песнью</h1>
  <p class="subtitle">К. Свасьян · От переводчика</p>
  <blockquote><p>«…это не стихи, а панихида (Totenamt), причем такая, где смерть не оплакивается извне из намертво вцепившейся в себя жизни, а празднуется изнутри, как пробуждение в проспанный прижизненно мир вещей».</p></blockquote>
  <p class="lead">Райнер Мария Рильке написал цикл из 55 сонетов в феврале 1922 года в замке Мюзот в Швейцарии — несколько недель спустя после смерти девятнадцатилетней Веры Оукама-Кнооп. Второй раздел посвящён памяти рано ушедшего племянника поэта, Эгона фон Рильке.</p>
  <p>Орфей у Рильке — не просто герой античного мифа: это само певучее начало, способное превратить ухо в храм, а утрату — в непрерывное превращение. «Не воздвигай надгробья. Пусть лишь роза из года в год цветёт ему опять» — эта строка стала ключом ко всему циклу.</p>
  <h2>От переводчика</h2>
  %s
  <div class="prose-nav"><a href="index.html">← К оглавлению</a><a href="primecaniya.html">Примечания Рильке →</a></div>
</div>''' % body


def glossary_page():
    cards = [
      ('Орфей', 'Бог песни и «господин» поэта. У Рильке он не оплакивает Евридику извне, а уводит её в двойное царство, где смерть становится метаморфозой.', 'I, V; I, XXVI'),
      ('Вера Оукама-Кнооп', 'Дочь друзей Рильке, умершая в 1922 году от лейкемии, не дожив до девятнадцати лет. Ей посвящён весь цикл: «написаны как надгробие»; сонет I, XXV — «К Вере».', 'посвящение; I, XXV'),
      ('Двойное царство', 'Пограничье жизни и смерти, где голоса не обрываются, а переходят в иное бытие. «Только в отчизне двойной голос наш вечен и невредим».', 'I, VI; I, IX'),
      ('Метаморфоза', 'Превращение — главный закон этого мира: дерево в ухе, роза, плод из тел умерших, Дафна-лавр, превращение боли в звук.', 'I, V; II, XII'),
      ('Слух', 'Не просто орган, а внутреннее пространство, куда входит песнь и где вырастает храм: «в дремучем слухе храм ты им воздвиг».', 'I, I; I, XXVI'),
      ('Роза', 'Цветок памяти и пламени. Вместо каменного надгробия — ежегодное цветение; древняя роза была чашей с простой каймой.', 'I, V; II, VI'),
      ('Плод и вкус', 'Спелость, в которой смерть и жизнь ведут спор во рту; апельсин, не выдержавший своей сладости; земля и солнце в одном вкусе.', 'I, XIII–XV'),
      ('Единорог', 'Средневековый символ девственности: невидимый профану, он является лишь в серебряном зеркале, подставленном девой.', 'II, IV'),
      ('Машина', 'Символ новой эры скоростей, требующей дифирамбов и грозящейreach достиженьям; ей противопоставлена «божественная» музыка.', 'I, XVIII; II, X'),
      ('Танец', 'Фигура, в которой преходящее становится поступью и созвездьем; танцует даже вкус апельсина, танцует почти дитя в финале.', 'I, XV; II, XVIII; II, XXVIII'),
      ('Эгон фон Рильке', 'Племянник поэта, погибший на фронте в 1916 году; ему посвящена Вторая часть.', 'посвящение II части'),
      ('«Я есмь»', 'Финальное утверждение перед лицом быстротечности: «ты шепни земле: Я быстротечен. И теченью вымолви: Я есмь».', 'II, XXIX'),
    ]
    # убрать случайную латинскую вставку
    cards = [(a, b.replace('грозящейreach достиженьям', 'грозящей достиженьям'), c) for a, b, c in cards]
    html_cards = '\n'.join('<div class="glossary-card"><h3>%s</h3><p>%s</p><span class="cite">%s</span></div>' %
                           (esc(a), esc(b), esc(c)) for a, b, c in cards)
    return '''<div class="prose">
  <div class="overline">Справочный раздел</div>
  <h1>Словарь образов</h1>
  <p class="subtitle">Имена, места и мотивы, повторяющиеся в обоих циклах</p>
  <p class="lead">Сонеты не требуют комментария, чтобы звучать, но несколько опор помогают разглядеть их внутреннюю связь: кто такой «Поющий Бог», почему нет надгробия и что значит «двойная отчизна».</p>
  <div class="glossary-grid">%s</div>
  <div class="prose-nav"><a href="index.html">← К оглавлению</a><a href="primecaniya.html">Примечания Рильке →</a></div>
</div>''' % html_cards


def bookmarks_page():
    return '''<div class="prose" data-bookmarks-page>
  <div class="overline">Ваше чтение</div>
  <h1>Закладки</h1>
  <p class="subtitle">Сонеты, отмеченные звездочкой, сохраняются в этом браузере</p>
  <p class="lead" id="bm-empty" style="display:none">Здесь пока пусто. Отметьте любимый сонет звёздочкой в оглавлении или на странице чтения — он появится в этом списке.</p>
  <ul class="bookmark-list" id="bm-list"></ul>
  <div class="prose-nav"><a href="index.html">← К оглавлению</a><a href="chast-pervaya.html">Начать с первого сонета →</a></div>
</div>
<script>
(function(){
  try {
    var marks = JSON.parse(localStorage.getItem('orfej-bookmarks') || '[]');
    var cat = window.ORPHEUS_CATALOG || [];
    var list = document.getElementById('bm-list');
    var empty = document.getElementById('bm-empty');
    var saved = cat.filter(function(x){ return marks.indexOf(x.id) >= 0; });
    if (!saved.length) { empty.style.display = 'block'; return; }
    list.innerHTML = saved.map(function(x){
      return '<li><a href="' + x.href + '"><span class="rn">' + x.roman + '</span><span><span class="ttl">' + x.title + '</span><span class="q">«' + x.first + '»</span></span></a></li>';
    }).join('');
  } catch(e) {}
})();
</script>'''


def main():
    pub = os.path.join(ROOT, 'public')
    os.makedirs(os.path.join(pub, 'sonnets'), exist_ok=True)
    os.makedirs(os.path.join(pub, 'css'), exist_ok=True)
    os.makedirs(os.path.join(pub, 'js'), exist_ok=True)

    # данные для навигации на всех страницах
    cat = [{'id': s['id'], 'part': s['part'], 'roman': s['roman'], 'title': s['title'],
            'first': s['first_line'], 'href': 'sonnets/%s.html' % s['id']} for s in SONNETS]
    with open(os.path.join(pub, 'js/data.js'), 'w', encoding='utf-8') as f:
        f.write('window.ORPHEUS_CATALOG = ' + json.dumps(cat, ensure_ascii=False, separators=(',', ':')) + ';\n')

    # React-версия данных для главной страницы
    with open(os.path.join(ROOT, 'src/data.ts'), 'w', encoding='utf-8') as f:
        f.write('export type Sonnet = {\n  id: string; part: number; num: number; roman: string;\n'
                '  title: string; first: string; desc: string; href: string; text: string; note: string;\n};\n\n')
        f.write('export const SONNETS: Sonnet[] = ' + json.dumps([
            {'id': s['id'], 'part': s['part'], 'num': s['num'], 'roman': s['roman'],
             'title': s['title'], 'first': s['first_line'], 'desc': s['desc'],
             'href': 'sonnets/%s.html' % s['id'], 'text': s['fulltext'], 'note': s['note']}
            for s in SONNETS], ensure_ascii=False, indent=2) + ';\n')
    shutil.copyfile(os.path.join(pub, 'css/archive.css'), os.path.join(ROOT, 'src/archive.css'))

    base = '<base href="../">'
    for s in SONNETS:
        page = chrome(s['title'] + ' — Сонет ' + s['roman'],
                      'Сонет %s (%s). %s — Райнер Мария Рильке, «Сонеты к Орфею», перевод Карена Свасьяна.' % (s['roman'], s['title'], s['first_line']),
                      base=base, body_attrs='data-sonnet="%s"' % s['id'],
                      content=sonnet_content(s), current_id=s['id'])
        open(os.path.join(pub, 'sonnets', s['id'] + '.html'), 'w', encoding='utf-8').write(page)

    pages = [
      ('primecaniya.html', 'Примечания Рильке', 'Авторские примечания к «Сонетам к Орфею»', notes_page()),
      ('o-perevode.html', 'О книге и переводе', 'О цикле «Сонеты к Орфею» и переводе Карена Свасьяна', afterword_page()),
      ('slovar.html', 'Словарь образов', 'Имена, места и мотивы «Сонетов к Орфею»', glossary_page()),
      ('zakladki.html', 'Закладки', 'Сохранённые сонеты', bookmarks_page()),
      ('chast-pervaya.html', 'Часть первая', '26 сонетов первой части «Сонетов к Орфею»', part_page(1)),
      ('chast-vtoraya.html', 'Часть вторая', '29 сонетов второй части «Сонетов к Орфею»', part_page(2)),
    ]
    for fn, title, desc, content in pages:
        open(os.path.join(pub, fn), 'w', encoding='utf-8').write(chrome(title, desc, content=content))

    # главная страница (для автономного открытия издания как статичного файла)
    open(os.path.join(pub, 'catalog.html'), 'w', encoding='utf-8').write(
        chrome('Оглавление', 'Полное оглавление «Сонетов к Орфею» Райнера Марии Рильке', content=catalog_content()))

    print('Создано:', len(SONNETS), 'сонетов +', len(pages) + 1, 'вспомогательных страниц')


if __name__ == '__main__':
    main()
