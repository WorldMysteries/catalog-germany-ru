// Модель издания: части, главы, страницы, производные данные
import part1 from "./part1.mjs";
import part2 from "./part2.mjs";
import part3 from "./part3.mjs";
import part4 from "./part4.mjs";
import part5a from "./part5a.mjs";
import part5b from "./part5b.mjs";
import part6 from "./part6.mjs";
import { chapters as part7, afterword } from "./part7.mjs";
import { geroi, oRomane, obAvtore } from "./extras.mjs";

export const parts = [
  { n: 1, numeral: "I", title: "Двор, гимназия, город", span: "1885–1903", lead: "От голоса биографа — к стеклянным бабочкам отца, скотнице Ханне, дяде-скрипичному мастеру и первому учителю музыки. Здесь ещё всё цело — и уже предрешено." },
  { n: 2, numeral: "II", title: "Галле: богословие и бездна", span: "1903–1905", lead: "Четыре семестра на теологическом факультете: профессор, швыряющий булочку в дьявола, лекции о зле как корреляте святого, попытка смирения — и уход в музыку." },
  { n: 3, numeral: "III", title: "Лейпциг: Ниневия и Эсмеральда", span: "1905–1910", lead: "Город, где Адриан с первого дня попадает в публичный дом, находит Эсмеральду в Прессбурге и получает в подарок звуковую монограмму h-e-a-e-es." },
  { n: 4, numeral: "IV", title: "Палестрина: разговор с дьяволом", span: "1910–1912", lead: "Мюнхенский салон, Италия, опера по Шекспиру — и глава, вокруг которой держится весь роман." },
  { n: 5, numeral: "V", title: "Пфайферинг: годы великих работ", span: "1912–1926", lead: "Дом Швайгестилей, война, «Апокалипсис», салоны Кривисса, смерть Клариссы Родде и премьера во Франкфурте." },
  { n: 6, numeral: "VI", title: "Ле Веркюн, Мари и пять выстрелов", span: "1923–1925", lead: "Импресарио, скрипичный концерт, поздняя любовь — и выстрелы в трамвае линии 10." },
  { n: 7, numeral: "VII", title: "Плач доктора Фаустуса", span: "1926–1930", lead: "Камерная музыка 1927 года, «Эхо», смерть Непомука, «Dr. Fausti Weheklag» — и признание в мае 1930 года как конец всего." },
];

const allChapters = [...part1, ...part2, ...part3, ...part4, ...part5a, ...part5b, ...part6, ...part7];

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI", "XXII", "XXIII", "XXIV", "XXV", "XXVI", "XXVII", "XXVIII", "XXIX", "XXX", "XXXI", "XXXII", "XXXIII", "XXXIV", "XXXV", "XXXVI", "XXXVII", "XXXVIII", "XXXIX", "XL", "XLI", "XLII", "XLIII", "XLIV", "XLV", "XLVI", "XLVII", "XLVIII"];
export function roman(n) { return ROMAN[n] || String(n); }

function words(s) { return String(s).trim() ? String(s).trim().split(/\s+/).length : 0; }

export function countBlocks(blocks) {
  let n = 0;
  for (const [t, v] of blocks) {
    if (typeof v === "string") n += words(v);
    else if (Array.isArray(v)) {
      if (t === "tl") n += v.reduce((acc, pair) => acc + words(pair[0]) + words(pair[1]), 0);
      else n += v.reduce((acc, item) => acc + words(item), 0);
    }
  }
  return n;
}

function pad2(n) { return String(n).padStart(2, "0"); }

function minutesFor(w) { return Math.max(3, Math.round(w / 170)); }

function makePage(c, kind) {
  const part = kind === "chapter" ? parts.find((p) => p.n === c.part) || null : null;
  const wordsCount = countBlocks(c.blocks) + (c.cast || []).reduce((acc, [name, role]) => acc + words(name) + words(role), 0);
  const key = kind === "afterword" ? "posleslovie" : "glava-" + pad2(c.num);
  return {
    key,
    href: key + ".html",
    kind,
    num: c.num,
    roman: kind === "chapter" ? roman(c.num) : "",
    title: c.title,
    kicker: kind === "chapter" ? "Часть " + part.numeral + " · " + part.title : c.kicker,
    shortKicker: kind === "chapter" ? "Глава " + roman(c.num) : "Послесловие",
    sub: c.sub,
    years: c.years,
    teaser: c.teaser,
    blocks: c.blocks,
    cast: c.cast || [],
    partN: part ? part.n : null,
    partNumeral: part ? part.numeral : null,
    partTitle: part ? part.title : null,
    partSpan: part ? part.span : null,
    words: wordsCount,
    minutes: minutesFor(wordsCount),
  };
}

export const chapters = allChapters.map((c) => makePage(c, "chapter"));
export const readingPages = [...chapters, makePage(afterword, "afterword")];

readingPages.forEach((p, i) => {
  const prev = readingPages[i - 1];
  const next = readingPages[i + 1];
  if (prev) p.prev = { key: prev.key, href: prev.href, title: prev.title, roman: prev.roman, kind: prev.kind };
  if (next) p.next = { key: next.key, href: next.href, title: next.title, roman: next.roman, kind: next.kind };
});

export const afterwordPage = readingPages[readingPages.length - 1];

export const extras = { geroi, oRomane, obAvtore };

export const stats = {
  pages: readingPages.length,
  chapters: chapters.length,
  minutes: readingPages.reduce((a, p) => a + p.minutes, 0),
  words: readingPages.reduce((a, p) => a + p.words, 0),
};

export function humanMinutes(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? "≈ " + h + " ч " + m + " мин" : "≈ " + m + " мин";
}

export function plainText(p) {
  const parts_ = [];
  for (const [t, v] of p.blocks) {
    if (typeof v === "string") parts_.push(v);
    else if (Array.isArray(v)) {
      if (t === "tl") v.forEach((pair) => parts_.push(pair[0] + " " + pair[1]));
      else v.forEach((item) => parts_.push(String(item)));
    }
  }
  (p.cast || []).forEach(([name, role]) => parts_.push(name + " " + role));
  return parts_.join(" ");
}

export function plainTextBlocks(blocks) {
  const out = [];
  for (const [t, v] of blocks) {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) {
      if (t === "tl") v.forEach((pair) => out.push(pair[0] + " " + pair[1]));
      else v.forEach((item) => out.push(String(item)));
    }
  }
  return out.join(" ");
}
