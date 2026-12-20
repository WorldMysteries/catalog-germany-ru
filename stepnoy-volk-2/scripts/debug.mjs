import fs from 'node:fs';
import { JSDOM } from 'jsdom';
const html = fs.readFileSync('dist/index.html','utf8');
const wait = ms => new Promise(r=>setTimeout(r,ms));
const dom = new JSDOM(html, { url:'http://localhost/index.html', runScripts:'dangerously', pretendToBeVisual:true });
const w = dom.window, d = w.document;
await wait(300);
d.getElementById('themeBtn').click();
d.getElementById('sizeUp').click();
const stored = w.localStorage.getItem('steppenwolf.v1');
console.log('stored:', stored);
const dom2 = new JSDOM(html, { url:'http://localhost/index.html#/traktat', runScripts:'dangerously', pretendToBeVisual:true,
  beforeParse(win){ win.localStorage.setItem('steppenwolf.v1', stored); } });
await wait(500);
const d2 = dom2.window.document;
console.log('theme after reload:', d2.documentElement.getAttribute('data-theme'));
console.log('size after reload:', d2.documentElement.style.getPropertyValue('--fs'));
console.log('route after reload:', d2.querySelector('#app-content .page-title')?.textContent);
console.log('hash:', dom2.window.location.hash);
