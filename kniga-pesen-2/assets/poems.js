// Генрих Гейне — «Книга песен» (Buch der Lieder).
// Немецкий текст — public domain. Русские переводы — подстрочно-ритмические версии для этого издания.
window.HEINE_BOOK = {
  order: ["intermezzo", "heimkehr"],
  cycles: {
    intermezzo: {
      title: "Лирическое интермеццо",
      de: "Lyrisches Intermezzo",
      description: "Цикл любовной лирики: весна, тоска, невозможная любовь.",
      poems: [
        {
          title: "В чудесный месяц май",
          de: "Im wunderschönen Monat Mai",
          de_text: `Im wunderschönen Monat Mai,
Als alle Knospen sprangen,
Da ist in meinem Herzen
Die Liebe aufgegangen.

Im wunderschönen Monat Mai,
Als alle Vögel sangen,
Da hab' ich ihr gestanden
Mein Sehnen und Verlangen.`,
          ru_text: `В чудесный месяц май,
Когда распускались почки,
В моём сердце
Взошла любовь.

В чудесный месяц май,
Когда пели все птицы,
Я ей открыл
Свою тоску и желанье.`
        },
        {
          title: "Ты как цветок",
          de: "Du bist wie eine Blume",
          de_text: `Du bist wie eine Blume,
So hold und schön und rein;
Ich schau' dich an, und Wehmut
Schleicht mir ins Herz hinein.

Mir ist, als ob ich die Hände
Aufs Haupt dir legen sollt',
Betend, daß Gott dich erhalte
So rein und schön und hold.`,
          ru_text: `Ты как цветок,
Так нежна, прекрасна и чиста;
Я смотрю на тебя, и грусть
Вкрадывается в сердце.

Мне хочется возложить руки
На твою голову,
Молясь, чтобы Бог сохранил тебя
Такой чистой, прекрасной и милой.`
        }
      ]
    },
    heimkehr: {
      title: "Возвращение",
      de: "Heimkehr",
      description: "Стихи о возвращении, одиночестве и северной природе.",
      poems: [
        {
          title: "Не знаю, что бы значило",
          de: "Ich weiß nicht, was soll es bedeuten",
          de_text: `Ich weiß nicht, was soll es bedeuten,
Daß ich so traurig bin;
Ein Märchen aus uralten Zeiten,
Das kommt mir nicht aus dem Sinn.

Die Luft ist kühl und es dunkelt,
Und ruhig fließt der Rhein;
Der Gipfel des Berges funkelt,
Im Abendsonnenschein.

Die schönste Jungfrau sitzet
Dort oben wunderbar,
Ihr gold'nes Geschmeide blitzet,
Sie kämmt ihr goldenes Haar.

Sie kämmt es mit goldenem Kamme,
Und singt ein Lied dabei;
Das hat eine wundersame,
Gewalt'ge Melodei.

Den Schiffer im kleinen Schiffe
Ergreift es mit wildem Weh;
Er schaut nicht die Felsenriffe,
Er schaut nur hinauf in die Höh'.

Ich glaube, die Wellen verschlingen
Am Ende Schiffer und Kahn;
Und das hat mit ihrem Singen
Die Loreley getan.`,
          ru_text: `Не знаю, что бы значило,
Что я так печален;
Сказка давних времён
Не выходит из головы.

Воздух прохладен, и темнеет,
И тихо течёт Рейн;
Вершина горы сверкает
В лучах вечернего солнца.

Прекраснейшая из дев сидит
Там, наверху, чудесно;
Её золотые украшенья блестят,
Она расчёсывает золотые волосы.

Золотым гребнем расчёсывает их
И при этом поёт песню;
И в ней дивная,
Могучая мелодия.

Лодочника в маленькой лодке
Охватывает дикая боль;
Он не видит скальных рифов,
Он смотрит только вверх, в высоту.

Думаю, волны поглотят
В конце концов и лодочника, и ладью;
И это сделала с ними её песня —
Лорелей.`
        },
        {
          title: "Сосна стоит одиноко",
          de: "Ein Fichtenbaum steht einsam",
          de_text: `Ein Fichtenbaum steht einsam
Im Norden auf kahler Höh'.
Ihn schläfert; mit weißer Decke
Umhüllen ihn Eis und Schnee.

Er träumt von einer Palme,
Die, fern im Morgenland,
Einsam und schweigend trauert
Auf brennender Felsenwand.`,
          ru_text: `Сосна стоит одиноко
На севере, на голой вершине.
Её клонит в сон: белым покрывалом
Окутывают её лёд и снег.

Ей снится пальма,
Что далеко, в восточной стране,
Одиноко и молча тоскует
На раскалённой скале.`
        },
        {
          title: "На крыльях песни",
          de: "Auf Flügeln des Gesanges",
          de_text: `Auf Flügeln des Gesanges,
Herzliebchen, trag' ich dich fort,
Fort nach den Fluren des Ganges,
Dort weiß ich den schönsten Ort.

Dort liegt ein rotblühender Garten
Im stillen Mondenschein;
Die Lotosblumen erwarten
Ihr trautes Schwesterlein.`,
          ru_text: `На крыльях песни
Унесу тебя, любимая,
Прочь, к полям Ганга,
Там я знаю самое прекрасное место.

Там лежит багряно цветущий сад
В тихом лунном свете;
Лотосы ждут
Свою милую сестрёнку.`
        }
      ]
    }
  }
};
