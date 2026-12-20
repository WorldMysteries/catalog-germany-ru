// Проверка отдельной страницы (внешние site.css / site.js) в jsdom.
import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";

const file = "dist/predisl.html";
const html = fs.readFileSync(file, "utf8");
const dom = new JSDOM(html, {
  url: "file://" + path.resolve(file),
  runScripts: "dangerously",
  resources: "usable",
  pretendToBeVisual: true
});
const { window } = dom;
const { document } = window;

await new Promise((r) => setTimeout(r, 1200));

console.log("title:", document.title);
console.log("rail toc links:", document.querySelectorAll(".rail-toc a").length);
console.log(
  "current nav:",
  (document.querySelector(".nav-list a.is-current") || {}).textContent || "—"
);
console.log("bookmark label:", document.getElementById("bookmarkBtn").textContent);
console.log("theme label:", document.querySelector("[data-theme-cycle]").textContent);
console.log("font size:", document.documentElement.style.getPropertyValue("--fs"));

document.getElementById("bookmarkBtn").click();
console.log("after bookmark:", document.getElementById("bookmarkBtn").textContent);
console.log("stored:", window.localStorage.getItem("steppenwolf.v1"));
