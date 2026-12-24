// Рендеринг текстовых блоков эпизодов и справочных страниц.
// Блоки: p, h2, h3, quote, scene, note, figure, list, html.

import { esc } from "./ui.mjs";

const pad = (n) => String(n).padStart(2, "0");

function renderBlock(block, ctx) {
  switch (block.t) {
    case "p": {
      const lead = !ctx.leadUsed ? ' class="lead"' : "";
      ctx.leadUsed = true;
      return `<p${lead}>${block.x}</p>`;
    }
    case "h2":
      return `<h2 class="prose__h">${block.x}</h2>`;
    case "h3":
      return `<h3 class="prose__h prose__h--sm">${block.x}</h3>`;
    case "quote": {
      const cite = block.by ? `<footer class="quote__by">${block.by}</footer>` : "";
      return `<blockquote class="quote"><p>${block.x}</p>${cite}</blockquote>`;
    }
    case "scene": {
      ctx.sceneCount += 1;
      const n = pad(ctx.sceneCount);
      const label = block.label || "Ключевая сцена";
      const paras = (block.paras || []).map((p) => `<p>${p}</p>`).join("\n");
      const source = block.source ? `<p class="scene__source">${block.source}</p>` : "";
      return [
        `<figure class="scene" data-scene="${n}">`,
        `  <figcaption class="scene__head"><span class="scene__glyph" aria-hidden="true">◆</span><span class="scene__label">${label} ${n}</span></figcaption>`,
        `  <h3 class="scene__title">${block.title}</h3>`,
        `  <div class="scene__body">${paras}</div>`,
        source ? `  ${source}` : "",
        `</figure>`,
      ]
        .filter(Boolean)
        .join("\n");
    }
    case "note": {
      const paras = (block.paras || []).map((p) => `<p>${p}</p>`).join("\n");
      return [
        `<aside class="note" aria-label="${esc(block.label || "Заметка на полях")}">`,
        `  <p class="note__label">${block.label || "Заметка на полях"}</p>`,
        `  <h3 class="note__title">${block.title}</h3>`,
        `  <div class="note__body">${paras}</div>`,
        `</aside>`,
      ].join("\n");
    }
    case "figure": {
      const cap = block.caption ? `<figcaption>${block.caption}</figcaption>` : "";
      return `<figure class="plate"><img src="${block.src}" alt="${esc(block.alt || "")}" width="${block.w || 1086}" height="${block.h || 1448}" loading="lazy" decoding="async">${cap}</figure>`;
    }
    case "list": {
      const items = (block.items || []).map((i) => `<li>${i}</li>`).join("");
      return `<ul class="ticks">${items}</ul>`;
    }
    case "html":
      return block.x;
    default:
      return "";
  }
}

export function renderBlocks(blocks) {
  const ctx = { leadUsed: false, sceneCount: 0 };
  return (blocks || []).map((b) => renderBlock(b, ctx)).join("\n");
}

// Только текст — для подсчёта слов и времени чтения.
export function blocksToText(blocks) {
  const out = [];
  for (const b of blocks || []) {
    if (b.x) out.push(String(b.x).replace(/<[^>]+>/g, " "));
    if (b.paras) out.push(b.paras.join(" "));
    if (b.items) out.push(b.items.join(" "));
    if (b.source) out.push(b.source);
    if (b.title) out.push(b.title);
    if (b.caption) out.push(String(b.caption).replace(/<[^>]+>/g, " "));
  }
  return out.join(" ");
}
