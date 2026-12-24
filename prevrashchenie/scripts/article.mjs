// Страница эпизода и вспомогательная разметка справочных страниц.

import { esc, icons } from "./ui.mjs";
import { renderBlocks } from "./blocks.mjs";
import { episodes, parts } from "./content/site.mjs";

const pad2 = (n) => String(n).padStart(2, "0");

function pagerCard(e, dir) {
  const isNext = dir === "next";
  const label = isNext ? "Следующий эпизод" : "Предыдущий эпизод";
  const arrow = `<span class="pager__arrow" aria-hidden="true">${isNext ? "→" : "←"}</span>`;
  return `<a class="pager__link pager__link--${dir}" href="${e.slug}.html" rel="${dir}">
  <span class="pager__dir">${isNext ? `${label} ${arrow}` : `${arrow} ${label}`}</span>
  <span class="pager__label">Эпизод ${e.num} · ${esc(parts.find((p) => p.num === e.part).label.toLowerCase())}</span>
  <span class="pager__title">${esc(e.title)}</span>
</a>`;
}

function pagerFallback(dir) {
  const isNext = dir === "next";
  return `<a class="pager__link pager__link--${dir} pager__link--quiet" href="index.html">
  <span class="pager__dir">${isNext ? "Конец повести" : "Начало книги"}</span>
  <span class="pager__label">${isNext ? "Все десять эпизодов позади" : "Эпизоды ещё впереди"}</span>
  <span class="pager__title">${isNext ? "К содержанию издания" : "К содержанию издания"}</span>
</a>`;
}

export function articleHtml(ep) {
  const i = episodes.findIndex((x) => x.slug === ep.slug);
  const prev = episodes[i - 1];
  const next = episodes[i + 1];
  const part = parts.find((p) => p.num === ep.part);

  return `<article class="reading">
  <header class="ep-head">
    <p class="eyebrow">Франц Кафка · «Превращение»</p>
    <h1 class="ep-head__title">${esc(ep.title)}</h1>
    <p class="ep-head__lede">${esc(ep.lede)}</p>
    <ul class="ep-meta">
      <li>${esc(part.label)}</li>
      <li>Эпизод ${ep.num} из ${episodes.length}</li>
      <li>≈ ${ep.minutes} мин чтения</li>
    </ul>
  </header>

  <div class="prose" id="text">
${renderBlocks(ep.body)}
  </div>

  <footer class="ep-foot">
    <div class="ep-tools">
      <button class="btn btn--ghost btn--sm bookmark" type="button" data-bookmark="${ep.slug}" aria-pressed="false">${icons.bookmark}<span data-bookmark-label>Сохранить закладку</span></button>
      <p class="readout" data-progress-label></p>
    </div>
    <nav class="pager" aria-label="Соседние эпизоды">
      ${prev ? pagerCard(prev, "prev") : pagerFallback("prev")}
      ${next ? pagerCard(next, "next") : pagerFallback("next")}
    </nav>
  </footer>
</article>`;
}

export function refHead({ kicker, title, lede }) {
  return `<header class="ep-head ref-head">
  <p class="eyebrow">${kicker}</p>
  <h1 class="ep-head__title">${title}</h1>
  <p class="ep-head__lede">${lede}</p>
</header>`;
}

export function refPage({ kicker, title, lede, body }) {
  return `<article class="reading ref">
${refHead({ kicker, title, lede })}
${body}
</article>`;
}

export { pad2 };
