import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve("dist");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png"
};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  const file = path.join(root, p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    res.end("not found");
    return;
  }
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(4173, r));

const browser = await chromium.launch();

async function shoot(name, viewport, steps) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  if (steps) await steps(page);
  await page.screenshot({ path: "/tmp/" + name + ".png" });
  console.log("shot", name);
  await page.close();
}

await shoot("home-desktop", { width: 1440, height: 1000 });

await shoot("home-full", { width: 1440, height: 1000 }, async (page) => {
  await page.screenshot({ path: "/tmp/home-full.png", fullPage: true });
});

await shoot("article-desktop", { width: 1440, height: 1000 }, async (page) => {
  await page.click('a[data-nav="predisl"]');
  await page.waitForTimeout(400);
});

await shoot("article-night", { width: 1440, height: 1000 }, async (page) => {
  await page.click('a[data-nav="mag-teatr"]');
  await page.waitForTimeout(400);
  await page.click("#themeBtn");
  await page.click("#themeBtn");
  await page.waitForTimeout(300);
});

await shoot("home-mobile", { width: 390, height: 844 }, async (page) => {
  await page.waitForTimeout(300);
});

await shoot("article-mobile", { width: 390, height: 844 }, async (page) => {
  await page.click('a[data-nav="zapiski-4"]');
  await page.waitForTimeout(400);
});

await browser.close();
server.close();
