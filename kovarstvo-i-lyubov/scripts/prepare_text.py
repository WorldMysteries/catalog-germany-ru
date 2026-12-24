#!/usr/bin/env python3
"""Prepare the public-domain Russian text of Schiller's play for the reading edition.

Source: ru.wikisource.org, «Коварство и любовь (Шиллер)/ДО» — translation by
M. L. Mikhailov (1857), from the Vengerov edition (1901). Public domain.
The script parses acts and scenes, cleans OCR noise, converts pre-reform
orthography to modern Russian spelling and writes content/play.json.
"""
from __future__ import annotations

import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "content" / "source_old.wiki"
OUT = ROOT / "content" / "play.json"
DIAG = ROOT / "content" / "diagnostics.txt"

# ----------------------------------------------------------------------------
# OCR clean-up (applied before orthography conversion)
# ----------------------------------------------------------------------------
LATIN_LOOKALIKE = {
    "a": "а", "c": "с", "e": "е", "o": "о", "p": "р", "x": "х", "y": "у",
    "A": "А", "B": "В", "C": "С", "E": "Е", "H": "Н", "K": "К", "M": "М",
    "O": "О", "P": "Р", "T": "Т", "X": "Х", "Y": "У",
}

OCR_NAME_FIXES = {
    "Фврдинанд": "Фердинанд", "Ферлинанд": "Фердинанд", "Фердинандъ": "Фердинанд",
    "Камердинвр": "Камердинер", "Камердинеръ": "Камердинер", "Камердинер": "Камердинер",
    "Милер": "Миллер", "Луиз": "Луиза", "Вypм": "Вурм", "Вyрм": "Вурм",
    "Мильфорл": "Мильфорд", "Луизаа": "Луиза", "Луизау": "Луизу",
    "Луизаой": "Луизой", "Луизаы": "Луизы", "Миллерь": "Миллер",
}


def fix_mixed_script(text: str) -> str:
    """The OCR often used Latin look-alikes inside Cyrillic words (y, M, p, a).

    Tokens are collected across both alphabets, so a stray Latin letter at the
    edge of a Russian word is caught as well. Pure Latin words (French quotes
    and the like) are left untouched; a lone "y" is the Russian preposition "у".
    """
    def repl(m: re.Match) -> str:
        token = m.group(0)
        if token == "y":
            return "у"
        if re.search(r"[А-Яа-яЁё]", token):
            return "".join(LATIN_LOOKALIKE.get(ch, ch) for ch in token)
        return token
    return re.sub(r"[A-Za-zА-Яа-яЁё]+", repl, text)


def fix_ocr_text(text: str) -> str:
    text = fix_mixed_script(text)
    # question mark inside a word stands for a lost letter (usually ѣ)
    def qrepl(m: re.Match) -> str:
        word = m.group(0)
        return word.replace("?", "ѣ")
    text = re.sub(r"[А-Яа-яЁёѣ]+(?:\?[А-Яа-яЁёѣ?]+)+", qrepl, text)
    text = text.replace("\u00ad", "").replace("\u200b", "").replace("\ufeff", "")
    text = unicodedata.normalize("NFC", text)
    # combining accents (stress marks) from the scan
    text = re.sub(r"[\u0300\u0301]", "", text)
    for bad, good in OCR_NAME_FIXES.items():
        text = text.replace(bad, good)
    return text


# ----------------------------------------------------------------------------
# Pre-reform orthography -> modern spelling
# ----------------------------------------------------------------------------
EXACT_FORMS = {
    "ея": "её", "нея": "неё", "ея-то": "её-то",
    "онѣ": "они",
    "однѣ": "одни", "однѣхъ": "одних", "однѣмъ": "одним", "однѣми": "одними",
    "двѣ": "две", "двѣсти": "двести",
    "обѣ": "обе", "обѣихъ": "обеих", "обѣимъ": "обеим", "обѣими": "обеими",
    "итти": "идти", "притти": "прийти", "войтити": "войти",
    "съ": "с", "къ": "к", "въ": "в", "изъ": "из", "безъ": "без", "подъ": "под",
    "надъ": "над", "предъ": "пред", "объ": "об", "во": "во",
    "чортъ": "чёрт", "чорта": "чёрта", "чорту": "чёрту", "чортомъ": "чёртом",
    "чортова": "чёртова", "чортовы": "чёртовы", "чортовой": "чёртовой",
}

PREFIX_RULES = [
    ("безс", "бесс"), ("безп", "бесп"), ("безк", "беск"), ("безт", "бест"),
    ("безч", "бесч"), ("безш", "бесш"), ("безф", "бесф"), ("безх", "бесх"),
    ("безц", "бесц"), ("безщ", "бесщ"),
    ("возс", "восс"), ("возп", "воспы"), ("воск", "воск"), ("вост", "вост"),
    ("изс", "исс"), ("изп", "исп"), ("изк", "иск"), ("изт", "ист"), ("изч", "исч"),
    ("низс", "нисс"), ("нисп", "нисп"), ("ниск", "ниск"),
    ("разс", "расс"), ("разк", "раск"),
    ("розс", "рос"), # rare prefix
    ("чрезс", "черес"),
]
# note: 'возп' -> 'воспы' handled by generic prefix below instead of table misuse
PREFIX_RULES = [r for r in PREFIX_RULES if r[0] not in ("возп", "воск", "вост", "изт", "низп", "низк")]


def prefix_fix(w: str) -> str:
    for bad, good in PREFIX_RULES:
        if bad in w:
            w = w.replace(bad, good)
    # voiceless consonants after без-/воз-/из-/низ-/раз- at the start of a word
    w = re.sub(r"^без(?=[пктфшсхцчщ])", "бес", w)
    w = re.sub(r"^воз(?=[пктфшсхцчщ])", "вос", w)
    w = re.sub(r"^из(?=[пктфшсхцчщ])", "ис", w)
    w = re.sub(r"^низ(?=[пктфшсхцчщ])", "нис", w)
    w = re.sub(r"^раз(?=[пктфшсхцчщ])", "рас", w)
    w = re.sub(r"^роз(?=[пктфшсхцчщ])", "рос", w)
    return w


def ending_fix(w: str) -> str:
    # genitive -аго/-яго -> -ого/-его
    w = re.sub(r"аго$", "ого", w)
    w = re.sub(r"яго$", "его", w)
    # plural adjectives in -ыя -> -ые
    w = re.sub(r"ыя$", "ые", w)
    # soft-stem plural adjectives in -ія -> -ие; nouns in -ия stay as they are
    if w.endswith("ія"):
        if re.search(r"(?:скія|шія|щія|чія|жія|хія|гія|кія|ннія)$", w):
            w = w[:-2] + "ие"
        # прочие -ія (исторія, молнія, желанія, судія...) после транслитерации дадут -ия
    return w


def modernize_word(w: str) -> str:
    if not w:
        return w
    # split hyphenated word but keep the hyphen
    if "-" in w and w != "-":
        return "-".join(modernize_word(part) if part else part for part in w.split("-"))
    letters = [c for c in w if c.isalpha()]
    if not letters:
        return w
    upper_all = all(c.isupper() for c in letters) and len(letters) > 1
    cap_first = letters[0].isupper()
    low = w.lower()
    low = low.replace("лэди", "леди").replace("милэди", "миледи")

    # Greek letters / yo
    low = low.replace("ѳ", "ф").replace("ѵ", "и")
    # exact forms (modern-spelling result is transliterated only afterwards)
    if low in EXACT_FORMS:
        low = EXACT_FORMS[low]
    else:
        # few lexical corrections / prefixes
        low = re.sub(r"^чорт", "чёрт", low)
        low = low.replace("чорт", "чёрт")
        low = re.sub(r"^двѣнадцат", "двенадцат", low)
        low = low.replace("разсчит", "рассчит")
        low = low.replace("изподы", "исподт")  # safety, unlikely
        low = low.replace("па колѣн", "на колѣн")
        low = prefix_fix(low)
        low = ending_fix(low)
        low = low.replace("рассчет", "расчёт")

    # pre-reform letters -> modern
    low = low.replace("ѣ", "е").replace("і", "и").replace("ѳ", "ф").replace("ѵ", "и")
    # hard sign: drop it except before iotated vowels inside a word
    low = re.sub(r"ъ(?![еёюя])", "", low)
    # a couple of remaining bespoke forms
    low = low.replace("итти", "идти")

    if upper_all:
        return low.upper()
    if cap_first:
        return low[:1].upper() + low[1:]
    return low


WORD_RE = re.compile(r"[А-Яа-яЁёѢѣІіѲѳѴѵA-Za-z][А-Яа-яЁёѢѣІіѲѳѴѵA-Za-z\-']*")


def modernize(text: str) -> str:
    def repl(m: re.Match) -> str:
        return modernize_word(m.group(0))
    return WORD_RE.sub(repl, text)


DASH_SPACE = "\u202f—\u2009"


def normalize_spaces(text: str) -> str:
    text = text.replace(DASH_SPACE, " — ")
    text = re.sub(r"^\)\s*", "", text)
    text = text.replace("\xa0", " ").replace("\u2009", " ").replace("\u202f", " ")
    text = text.replace("\u2015", "—").replace("\u2013", "—")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\s+([,.;:!?…])", r"\1", text)
    text = re.sub(r"([«(])\s+", r"\1", text)
    text = re.sub(r"\s+([»)])", r"\1", text)
    text = text.replace("...", "…")
    text = re.sub(r"(?<=[а-яёА-ЯЁ])-(же|бы|б|ли)\b", r" \1", text)
    text = re.sub(r"\bкак-будто\b", "как будто", text, flags=re.I)
    text = text.replace("все-таки", "всё-таки").replace("все-ж-таки", "всё-таки")
    text = re.sub(r"(?<=\S)\s+—", " —", text)
    text = re.sub(r"—\s+", "— ", text)
    text = text.strip()
    return text


def plainify(text: str) -> str:
    """Modernise a piece of play text and remove wiki/OCR markup."""
    text = fix_ocr_text(text)
    text = text.replace("''", "")
    text = re.sub(r"<[^>]+>", " ", text)
    text = text.replace("&nbsp;", " ")
    text = modernize(text)
    text = normalize_spaces(text)
    return text


# ----------------------------------------------------------------------------
# Parse the wikitext
# ----------------------------------------------------------------------------
ACT_RE = re.compile(r"^(ПЕРВОЕ|ВТОРОЕ|ТРЕТЬЕ|ЧЕТВЕРТОЕ|ПЯТОЕ)\s+ДЕЙСТВИЕ\.?$")
SCENE_RE = re.compile(r"^(ПЕРВЫЙ|ВТОРОЙ|ТРЕТИЙ|ЧЕТВЕРТЫЙ|ПЯТЫЙ|ШЕСТОЙ|СЕДЬМОЙ|ВОСЬМОЙ|ДЕВЯТЫЙ|ПОСЛЕДНИЙ)\s+ВЫХОД\.?$")
ORDINALS = {
    "ПЕРВЫЙ": 1, "ВТОРОЙ": 2, "ТРЕТИЙ": 3, "ЧЕТВЕРТЫЙ": 4, "ПЯТЫЙ": 5,
    "ШЕСТОЙ": 6, "СЕДЬМОЙ": 7, "ВОСЬМОЙ": 8, "ДЕВЯТЫЙ": 9,
}
ACT_CARDINALS = {"ПЕРВОЕ": 1, "ВТОРОЕ": 2, "ТРЕТЬЕ": 3, "ЧЕТВЕРТОЕ": 4, "ПЯТОЕ": 5}
ACT_ADJ = {1: ("ПЕРВОЕ", "первое"), 2: ("ВТОРОЕ", "второе"), 3: ("ТРЕТЬЕ", "третье"),
           4: ("ЧЕТВЕРТОЕ", "четвертое"), 5: ("ПЯТОЕ", "пятое")}

KNOWN_SPEAKERS = [
    ("Президент", ["Президент"]),
    ("Фердинанд", ["Фердинанд"]),
    ("Вурм", ["Вурм"]),
    ("Луиза", ["Луиза"]),
    ("Миллер", ["Миллер"]),
    ("Жена", ["Жена"]),
    ("Леди", ["Леди", "Миледи"]),
    ("Софи", ["Софи"]),
    ("Гофмаршал", ["Гофмаршал", "Маршал"]),
    ("Камердинер", ["Камердинер"]),
    ("Слуга", ["Слуга"]),
    ("Полицейские", ["Полицейские", "Полицейский"]),
    ("Все слуги", ["Все слуги", "Слуги"]),
    ("Голоса", ["Голоса", "Несколько голосов"]),
]
SPEAKER_LOOKUP: dict[str, str] = {}
for canon, aliases in KNOWN_SPEAKERS:
    for a in [canon] + aliases:
        SPEAKER_LOOKUP[a.lower()] = canon


def lev(a: str, b: str) -> int:
    if a == b:
        return 0
    if len(a) < len(b):
        a, b = b, a
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def match_speaker(name: str) -> str | None:
    n = name.strip().lower().replace("ё", "е")
    if n in SPEAKER_LOOKUP:
        return SPEAKER_LOOKUP[n]
    best, best_d = None, 99
    for alias, canon in SPEAKER_LOOKUP.items():
        if len(alias) < 3:
            continue
        d = lev(n, alias)
        if d < best_d:
            best, best_d = canon, d
    if best_d <= (2 if len(n) >= 7 else 1):
        return best
    return None


CUE_RE = re.compile(r"^([А-ЯЁ][а-яё\-']*(?:\s+[А-ЯЁа-яё][а-яё\-']*){0,2})(?:\s*(\([^()]*\)+))?(\s*\.)?\s*(.*)$", re.S)


def blocks_of(seg: str):
    """Yield ('div'|'file'|'heading'|'p', text) blocks separated by blank lines."""
    for block in re.split(r"\n\s*\n", seg):
        b = block.strip()
        if not b:
            continue
        if re.fullmatch(r"\[\[(?:Файл|File):.*?\]\]", b, flags=re.S):
            yield "file", ""
            continue
        m = re.fullmatch(r'<div style="text-align: center;">(.*?)</div>', b, flags=re.S)
        if m:
            yield "div", m.group(1).strip()
            continue
        if re.match(r"^={2,}", b):
            yield "heading", b
            continue
        if b.startswith("{{"):
            yield "template", b
            continue
        # join soft line breaks inside a paragraph
        yield "p", " ".join(line.strip() for line in b.split("\n")).strip()


def infer_speaker(settings: list[str]) -> str | None:
    """Speaker of an opening monologue: the first person named in the setting."""
    names = set()
    for canon, aliases in KNOWN_SPEAKERS:
        names.add(canon)
        names.update(aliases)
    pattern = re.compile(
        r"(?<![А-Яа-яЁё])(" + "|".join(re.escape(n) for n in sorted(names, key=len, reverse=True)) + r")(?![А-Яа-яЁё])"
    )
    for text in settings:
        m = pattern.search(text)
        if m:
            return SPEAKER_LOOKUP[m.group(1).lower()]
    return None


def parse():
    wt = SRC.read_text(encoding="utf-8")
    start = wt.index("=== КОВАРСТВО")
    m_end = re.search(r"Прим[ѣе]чанія\s+ко\s+II\s+тому", wt[start:])
    end = start + m_end.start() if m_end else len(wt)
    seg = wt[start:end]

    acts: list[dict] = []
    cur_act: dict | None = None
    cur_scene: dict | None = None
    scene_seq = 0
    diagnostics: list[str] = []
    nonstandard: list[tuple[str, str]] = []

    def new_act(num: int, heading: str) -> dict:
        return {
            "number": num, "heading": heading, "location": [], "scenes": [],
            "_stage_started": False,
        }

    for kind, raw in blocks_of(seg):
        if kind in ("file", "heading"):
            continue
        if kind == "template":
            continue
        if kind == "div":
            text = plainify(raw)
            if not text:
                continue
            up = re.sub(r"\s+", " ", text.upper()).strip()
            if ACT_RE.match(up):
                m = ACT_RE.match(up)
                num = ACT_CARDINALS[m.group(1)]
                cur_act = new_act(num, text)
                acts.append(cur_act)
                cur_scene = None
                continue
            if SCENE_RE.match(up):
                m = SCENE_RE.match(up)
                word = m.group(1)
                if word == "ПОСЛЕДНИЙ":
                    # the closing scene is numbered after the explicitly numbered ones
                    num = (cur_scene["number"] + 1) if cur_scene else 1
                else:
                    num = ORDINALS[word]
                scene_seq += 1
                cur_scene = {
                    "id": f"{cur_act['number']}-{num}",
                    "number": num,
                    "act": cur_act["number"],
                    "heading_word": word,
                    "setting": [],
                    "cues": [],
                    "seq": scene_seq,
                    "_started": False,
                    "_blocks": [],
                }
                cur_act["scenes"].append(cur_scene)
                continue
            # a setting / location / mid-scene stage direction
            if cur_scene is None:
                if cur_act is not None:
                    cur_act["location"].append(text)
            else:
                if cur_scene["_started"]:
                    cur_scene["_blocks"].append({"type": "stage", "text": text})
                else:
                    cur_scene["setting"].append(text)
            continue

        if kind != "p":
            continue
        if cur_scene is None or cur_act is None:
            continue
        plain = plainify(raw)
        if not plain:
            continue
        m = CUE_RE.match(plain)
        speaker = None
        if m:
            cand = m.group(1)
            speaker = match_speaker(cand)
        if speaker:
            stage = (m.group(2) or "").strip()
            stage = stage.strip("()").strip() if stage else ""
            rest = m.group(4).strip()
            cur_scene["_started"] = True
            cur_scene["cues"].append({
                "who": speaker, "stage": stage,
                "paras": ([rest] if rest else []),
            })
        else:
            # continuation of the previous speech, a quoted letter, or an opening monologue
            cur_scene["_started"] = True
            if re.match(r"^Камердинер и Софи\.", plain):
                cur_scene["cues"].append({"who": "__stage__", "stage": "", "paras": [plain]})
            elif cur_scene["cues"]:
                cur_scene["cues"][-1]["paras"].append(plain)
                if len(nonstandard) < 80:
                    nonstandard.append(("продолжение", plain[:160]))
            else:
                implied = infer_speaker(cur_scene["setting"])
                if implied:
                    cur_scene["cues"].append({
                        "who": implied, "stage": "", "paras": [plain], "implied": True,
                    })
                    if len(nonstandard) < 80:
                        nonstandard.append(("монолог", f"{implied}: {plain[:120]}"))
                else:
                    cur_scene.setdefault("orphans", []).append(plain)
                    nonstandard.append(("без реплики", plain[:160]))

    # merge collected mid-scene 'stage' blocks that were also appended to cues wrongly:
    # (we only ever append to cur_scene['_blocks'] pointer, not to cues, so nothing to do)
    for a in acts:
        a.pop("_stage_started", None)
        for s in a["scenes"]:
            for k in ("_started", "_blocks"):
                s.pop(k, None)
            s["paras_count"] = sum(len(c["paras"]) for c in s["cues"])
            s["chars"] = sum(len(p) for c in s["cues"] for p in c["paras"])

    # dramatis personae
    front = seg[:seg.find("ПЕРВОЕ ДѢЙСТВІЕ") if "ПЕРВОЕ ДѢЙСТВІЕ" in seg else 0]
    persons = []
    for kind, raw in blocks_of(front):
        if kind != "p":
            continue
        t = plainify(raw)
        if not t or t.startswith("Действующие лица") or t.startswith("Дѣйствующія"):
            continue
        if t.startswith("Мещанская трагедія") or t.startswith("Коварство и любовь"):
            continue
        persons.append(t)

    data = {
        "title": "Коварство и любовь",
        "subtitle": "Мещанская трагедия в пяти действиях",
        "author": "Фридрих Шиллер",
        "translator": "М. Л. Михайлов",
        "acts": acts,
        "dramatis_personae": persons,
    }
    return data, diagnostics, nonstandard


def main():
    data, diagnostics, nonstandard = parse()
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")

    # -------- diagnostics --------
    acts = data["acts"]
    lines = []
    for a in acts:
        lines.append(f"Действие {a['number']}: location={a['location']}; scenes={len(a['scenes'])}")
        for s in a["scenes"]:
            speakers = Counter(c["who"] for c in s["cues"])
            lines.append(f"  {s['id']} (seq {s['seq']}): paras={s['paras_count']}, chars={s['chars']}, setting={s['setting']}, speakers={dict(speakers)}")
            if s.get("orphans"):
                lines.append(f"    ORPHANS: {s['orphans']}")
    if nonstandard:
        lines.append("\nNonstandard paragraphs:")
        for tag, t in nonstandard:
            lines.append(f"  [{tag}] {t}")
    DIAG.write_text("\n".join(lines), encoding="utf-8")

    # sample preview for proof-reading
    preview = []
    for a in acts[:1]:
        for s in a["scenes"][:2]:
            preview.append(f"\n=== {s['id']} setting: {' / '.join(s['setting'])}")
            for c in s["cues"][:8]:
                preview.append(f"{c['who']}{(' ('+c['stage']+')') if c['stage'] else ''}: " + " ".join(c["paras"])[:420])
    (ROOT / "content" / "preview.txt").write_text("\n".join(preview), encoding="utf-8")
    print(f"acts={len(acts)} scenes={sum(len(a['scenes']) for a in acts)}")
    print(f"words={sum(s['chars'] for a in acts for s in a['scenes'])} chars")


if __name__ == "__main__":
    main()
