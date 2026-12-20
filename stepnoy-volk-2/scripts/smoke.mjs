// Дымовой тест навигации и настроек в jsdom.
import fs from "node:fs";
import { JSDOM } from "jsdom";

const html = fs.readFileSync("dist/index.html", "utf8");
const dom = new JSDOM(html, {
  url: "http://localhost/index.html",
  runScripts: "dangerously",
  pretendToBeVisual: true
});
const { window } = dom;
const { document } = window;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);

await wait(400);

log("title:", document.title);
log("home rendered:", Boolean(document.querySelector("#app-content .home")));
log("hero title:", document.querySelector("#app-content .hero h1")?.textContent);
log("toc entries:", document.querySelectorAll("#app-content .toc a").length);
log("store pages:", document.querySelectorAll("#page-store > [data-page]").length);

// навигация по ссылке
const link = document.querySelector('a[data-nav="predisl"]');
link.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
await wait(150);
log("after nav title:", document.querySelector("#app-content .page-title")?.textContent);
log("hash:", window.location.hash);
log("rail toc links:", document.querySelectorAll("#app-content .rail-toc a").length);
log("current nav:", document.querySelector(".nav-list a.is-current")?.textContent.trim());

// тема
document.getElementById("themeBtn").click();
log("theme:", document.documentElement.getAttribute("data-theme"));

// размер шрифта
document.getElementById("sizeUp").click();
log("font size:", document.documentElement.style.getPropertyValue("--fs"));

// закладка
document.getElementById("bookmarkBtn").click();
log("bookmark button:", document.getElementById("bookmarkBtn").textContent);

// назад на главную
const homeLink = document.querySelector('.nav-list a[data-slug="o-romane"]');
homeLink.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
await wait(150);
log("next page:", document.querySelector("#app-content .page-title")?.textContent);

const back = document.querySelector('.brand a, a.brand');
back.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
await wait(150);
log("back home:", Boolean(document.querySelector("#app-content .home")));
log("resume block:", Boolean(document.querySelector("#app-content .resume")));
log("bookmarks section hidden:", document.getElementById("bookmarksSection").hidden);
log("bookmark entries:", document.querySelectorAll("#app-content .bookmarks li").length);

// перезагрузка — настройки должны сохраниться
const dom2 = new JSDOM(html, {
  url: "http://localhost/index.html#/predisl",
  runScripts: "dangerously",
  pretendToBeVisual: true
});
await new Promise((r) => setTimeout(r, 400));
const d2 = dom2.window.document;
log("reloaded theme:", d2.documentElement.getAttribute("data-theme"));
log("reloaded route:", d2.querySelector("#app-content .page-title")?.textContent);
log("reloaded hash:", dom2.window.location.hash);
