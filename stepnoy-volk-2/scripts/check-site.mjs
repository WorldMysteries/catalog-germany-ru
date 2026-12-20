// Проверка собранного издания: разбор HTML, links, images, ключи навигации.
import fs from "node:fs";
import path from "node:path";
import * as parse5 from "parse5";

const dist = path.resolve("dist");
const files = fs
  .readdirSync(dist)
  .filter((f) => f.endsWith(".html"))
  .map((f) => path.join(dist, f));

let problems = 0;

function walk(node, out) {
  if (node.tagName) out.push(node);
  const children = node.childNodes || [];
  for (const c of children) walk(c, out);
}

for (const file of files) {
  const html = fs.readFileSync(file, "utf8");
  const errors = [];
  const doc = parse5.parse(html, {
    onParseError: (e) => errors.push(e.code + " @line " + e.startLine)
  });
  const nodes = [];
  walk(doc, nodes);

  const links = nodes
    .filter((n) => n.tagName === "a")
    .map((n) => attr(n, "href"))
    .filter(Boolean);
  const imgs = nodes
    .filter((n) => n.tagName === "img")
    .map((n) => attr(n, "src"))
    .filter(Boolean);

  const missing = [];
  for (const href of links) {
    if (/^(https?:|mailto:|#|data:)/.test(href)) continue;
    const target = path.resolve(path.dirname(file), href.split("#")[0]);
    if (!fs.existsSync(target)) missing.push(href);
  }
  const missingImgs = [];
  for (const src of imgs) {
    if (/^data:/.test(src)) continue;
    const target = path.resolve(path.dirname(file), src);
    if (!fs.existsSync(target)) missingImgs.push(src);
  }

  const scripts = nodes.filter((n) => n.tagName === "script");
  const scriptText = scripts.map((s) => textOf(s)).join("\n");
  const mainCount = nodes.filter((n) => n.tagName === "main").length;

  console.log(
    [
      path.basename(file).padEnd(16),
      "errors:" + errors.length,
      "links:" + links.length,
      "imgs:" + imgs.length,
      "scripts:" + scripts.length,
      "main:" + mainCount,
      "js:" + /steppenwolf\.v1/.test(scriptText)
    ].join("  ")
  );

  if (errors.length) {
    problems++;
    console.log("   parse:", errors.slice(0, 5).join(" | "));
  }
  if (missing.length) {
    problems++;
    console.log("   missing links:", [...new Set(missing)].join(", "));
  }
  if (missingImgs.length) {
    problems++;
    console.log("   missing images:", [...new Set(missingImgs)].join(", "));
  }
  if (!/steppenwolf\.v1/.test(scriptText)) {
    problems++;
    console.log("   !! inline/external JS не найден");
  }
}

function attr(node, name) {
  const a = (node.attrs || []).find((x) => x.name === name);
  return a ? a.value : null;
}
function textOf(node) {
  if (node.nodeName === "#text") return node.value || "";
  return (node.childNodes || []).map(textOf).join("");
}

console.log(problems ? "\nПроблемы: " + problems : "\nВсе страницы разобраны, ссылки и картинки на месте.");
