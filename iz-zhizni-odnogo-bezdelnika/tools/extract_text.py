#!/usr/bin/env python3
"""Собирает tools/book.json (главы, абзацы, песни) из вики-разметки источника.

Запуск:  python3 tools/extract_text.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "source" / "wikitext.txt"
OUT = ROOT / "tools" / "book.json"

NBSP = "\u00a0"

# Песни: для каждой главы — начало первой строки и разбиение на строфы.
# Ключ «notes» означает, что после каждой строфы в тексте стоит перевод латинских строк.
POEMS = {
    0: [
        ("Кому Бог милость посылает,", [4, 4, 4, 4], False),
        ("В лесу ли я блуждаю,", [5], False),
        ("В лесу ли я блуждаю,", [5, 5, 5, 5], False),
    ],
    1: [("Бог — мой вожатый неизменный.", [4], False)],
    2: [("Только утра первый луч", [4, 4], False)],
    3: [("Смолкли голоса людей,", [7], False), ("В час, когда кричит удод,", [4], False)],
    4: [],
    5: [("Кто вдаль уходит из дому,", [4, 4, 4, 4], False)],
    6: [("Ах, быть бы птичкой мне —", [4], False)],
    7: [],
    8: [
        ("Стоят на страже выси гор,", [8, 8], False),
        ("Уж снова птицы в южный", [12, 12, 12], True),
    ],
    9: [
        ("Смолкли голоса людей,", [7], False),
        ("Мы свадебный венок несем", [6], False),
        ("Я за то тебе в награду", [4], False),
    ],
}

# Опечатки и мелкие правки по смыслу (сверено с изданием 1935 года и другими публикациями перевода).
# Шаблоны используют \s, чтобы находить слова и через неразрывный пробел.
FIXES = [
    (r"во!фуг", "вокруг"),
    (r"стал\.\s+боязливо", "стал боязливо"),
    (r"превращенный\s+в\.\s+камень", "превращенный в камень"),
    (r"той\.\s+что\s+играла", "той, что играла"),
    (r"внимания,\s+А\s+у\s+меня", "внимания, а у меня"),
    (r'Трубят они:\s+"Прости!', "Трубят они: «Прости!"),
]

# Строки, которые являются прямыми продолжениями цитаты в песне студентов.
QUOTE_CLOSE = {"Счастливо оставаться!": "Счастливо оставаться!»"}

NOTE_RE = re.compile(r"^\[(\*+)\]\s*—\s*''(.*)''$", re.S)


def clean(s: str) -> str:
    """Типографика и мелкие исправления; сохраняет неразрывные пробелы."""
    s = s.strip()
    s = s.replace("\u202f—\u2009", NBSP + "— ").replace("\u202f—", NBSP + "—")
    s = s.replace("\u202f", NBSP).replace("\u2009", " ")
    s = re.sub(r"[ \t\r\n]+", " ", s).strip()
    for pat, rep in FIXES:
        s = re.sub(pat, rep, s)
    return s


def norm(s: str) -> str:
    """Ключ для сравнения строк: любые пробелы (включая неразрывные) → один обычный."""
    return re.sub(r"\s+", " ", s.replace(NBSP, " ")).strip()


def same_line(a: str, b: str) -> bool:
    """Сравнение первых строк песен без учёта конечной пунктуации."""
    strip = ".,!?;:—–- "
    return norm(a).rstrip(strip) == norm(b).rstrip(strip)


def to_html(s: str, verse: bool = False) -> str:
    """Экранирует текст и превращает вики-штрихи в разметку."""
    s = html.escape(s, quote=False)
    s = re.sub(r"''([^']+?)''", r"<em>\1</em>", s)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[([^\]|]*\|)?([^\]]*)\]\]", r"\2", s)
    if verse:
        s = re.sub(
            r"\[\*+\]",
            lambda m: '<sup class="fn" aria-hidden="true">' + m.group(0)[1:-1] + "</sup>",
            s,
        )
    return s


def plain(s: str) -> str:
    s = re.sub(r"<[^>]+>", "", s)
    s = s.replace(NBSP, " ")
    return s


def count_words(s: str) -> int:
    return len(re.findall(r"[A-Za-zА-Яа-яЁё0-9]+(?:[-’'][A-Za-zА-Яа-яЁё0-9]+)*", plain(s)))


def expand_poem_template(m: re.Match) -> str:
    body = m.group(1).lstrip("|").strip("\n")
    lines = [ln.strip() for ln in body.split("\n") if ln.strip() and ln.strip() != "|"]
    return "\n\n" + "\n\n".join(lines) + "\n\n"


def main() -> None:
    raw = SRC.read_text(encoding="utf-8")
    start = raw.find("=== ГЛАВА ПЕРВАЯ ===")
    assert start > 0, "в источнике не найдена первая глава"

    body = "\n" + raw[start:]
    body = re.sub(r"\n\[\[Категория:[^\]]*\]\]", "", body)
    body = re.sub(r"\{\{poemx1\|(.*?)\n\}\}", expand_poem_template, body, flags=re.S)
    body = body.replace("{{poemx1|", "{{")

    parts = re.split(r"\n===\s*(ГЛАВА [А-ЯЁ]+)\s*===\n", body)
    titles = parts[1::2]
    segments = parts[2::2]
    assert len(titles) == 10, f"ожидалось 10 глав, найдено {len(titles)}"

    chapters = []
    poem_counter = 0
    total_words = 0

    for ci, (title, seg) in enumerate(zip(titles, segments)):
        paras = [clean(p) for p in re.split(r"\n\s*\n", seg) if p.strip()]
        paras = [p for p in paras if p and p != "|"]
        specs = [
            {"start": norm(clean(s[0])), "stanzas": s[1], "notes": s[2], "used": False}
            for s in POEMS.get(ci, [])
        ]
        blocks = []
        words = 0
        i = 0
        last_verse = False

        while i < len(paras):
            p = paras[i]
            note_m = NOTE_RE.match(p)
            spec = next((sp for sp in specs if not sp["used"] and same_line(sp["start"], p)), None)

            if note_m and not spec:
                # отдельно стоящее примечание — присоединяем к последней песне
                if blocks and blocks[-1]["t"] == "poem":
                    blocks[-1]["stanzas"][-1]["note"] = {
                        "mark": note_m.group(1),
                        "lines": [to_html(x.strip()) for x in note_m.group(2).split("//")],
                    }
                    i += 1
                    continue
                raise AssertionError(f"глава {ci + 1}: примечание без песни: {p[:80]}")

            if spec:
                spec["used"] = True
                stanza_sizes = spec["stanzas"]
                need = sum(stanza_sizes)
                raw_lines = paras[i:i + need]
                assert len(raw_lines) == need, f"глава {ci + 1}: песня «{p[:30]}» оборвана"
                for ln in raw_lines[1:]:
                    assert 0 < len(ln) <= 90, f"глава {ci + 1}: в песню попала не стихотворная строка: {ln[:70]}"
                lines_html = []
                for ln in raw_lines:
                    ln = QUOTE_CLOSE.get(ln, ln)
                    lines_html.append(to_html(ln, verse=True))
                    words += count_words(ln)

                stanzas = []
                pos = 0
                for size in stanza_sizes:
                    stanzas.append({"lines": lines_html[pos:pos + size]})
                    pos += size

                if spec["notes"]:
                    for st in stanzas:
                        np = paras[i + need]
                        m = NOTE_RE.match(np)
                        assert m, f"глава {ci + 1}: ожидалось примечание, получено: {np[:70]}"
                        st["note"] = {
                            "mark": m.group(1),
                            "lines": [to_html(x.strip()) for x in m.group(2).split("//")],
                        }
                        i += 1
                        words += count_words(m.group(2))

                poem_counter += 1
                blocks.append({"t": "poem", "n": poem_counter, "stanzas": stanzas})
                i += need
                last_verse = True
                continue

            assert "{{" not in p and "}}" not in p, f"глава {ci + 1}: остатки разметки: {p[:90]}"
            blocks.append({"t": "p", "x": to_html(p)})
            words += count_words(p)
            i += 1

        unused = [sp["start"] for sp in specs if not sp["used"]]
        assert not unused, f"глава {ci + 1}: не найдены песни: {unused}"
        assert blocks, f"глава {ci + 1}: пустая глава"

        chapters.append({
            "num": ci + 1,
            "label": title,
            "blocks": blocks,
            "words": words,
            "poems": [b["n"] for b in blocks if b["t"] == "poem"],
        })
        total_words += words
        print(f"{title}: абзацев {sum(1 for b in blocks if b['t'] == 'p')}, песен {len(chapters[-1]['poems'])}, слов {words}")

    book = {
        "chapters": chapters,
        "totals": {"words": total_words, "poems": poem_counter},
    }
    OUT.write_text(json.dumps(book, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"\nВсего: {total_words} слов, {poem_counter} песен → {OUT.relative_to(ROOT)} ({OUT.stat().st_size} байт)")


if __name__ == "__main__":
    main()
