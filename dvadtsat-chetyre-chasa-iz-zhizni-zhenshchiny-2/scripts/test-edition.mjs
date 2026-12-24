import { chromium } from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
fs.mkdirSync('artifacts', { recursive: true });
const base = process.env.BASE_URL || 'http://localhost:4173';
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();
const errors = [];
const failures = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('response', response => { if (response.status() >= 400 && response.url().startsWith(base)) failures.push(response.url() + ': ' + response.status()); });
const go = async path => { await page.goto(base + '/' + path, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); };
const close = async () => page.locator('dialog[open] [data-action="close-dialog"]').click();
const check = (name, condition) => { assert.ok(condition, name); console.log('PASS:', name); };

await go('');
check('Russian homepage title', (await page.title()).includes('Двадцать четыре часа'));
check('Local title font loaded', await page.evaluate(() => document.fonts.check('600 20px "Cormorant Garamond"')));
await page.screenshot({ path: 'artifacts/final-home-desktop.png' });
await page.locator('.hero-buttons [data-action="save-book"]').click();
check('Book saved', (await page.locator('[data-save-label]').textContent()).includes('В вашей'));
await page.reload({ waitUntil: 'networkidle' });
check('Saved book survives reload', (await page.locator('[data-save-label]').textContent()).includes('В вашей'));

await page.locator('.comfort-actions [data-action="settings"]').first().click();
await page.locator('[data-theme-choice="sepia"]').click();
await page.locator('[data-font-choice="modern"]').click();
await page.locator('[data-action="font-plus"]').click();
await page.locator('[data-width-choice="narrow"]').click();
await page.locator('[data-spacing-choice="wide"]').click();
let preferences = await page.evaluate(() => JSON.parse(localStorage.getItem('ms-settings')));
check('All reading settings saved', preferences.theme === 'sepia' && preferences.font === 'modern' && preferences.size === 21 && preferences.width === 'narrow' && preferences.spacing === 'wide');
await page.locator('[data-action="reset-settings"]').click();
await page.locator('[data-theme-choice="night"]').click();
await close();
check('Night theme applied', await page.locator('html').getAttribute('data-theme') === 'night');
await page.screenshot({ path: 'artifacts/final-home-night.png' });
await page.locator('.header-actions [data-action="theme"]').click();
check('Theme cycles back to light', await page.locator('html').getAttribute('data-theme') === 'light');

await go('chapter-1.html');
check('First chapter text present', await page.locator('.prose p').count() > 10);
await page.evaluate(() => { const p = document.querySelector('#p5'); p.scrollIntoView({ block: 'center' }); });
await page.waitForTimeout(800);
const bookmarkedParagraph = await page.evaluate(() => {
  const p = Array.from(document.querySelectorAll('.prose p')).find(el => { const r = el.getBoundingClientRect(); return r.bottom > 100 && r.top < 170; });
  return p.id;
});
await page.locator('.reader-actions [data-action="save-place"]').click();
const bookmark = await page.evaluate(() => JSON.parse(localStorage.getItem('ms-bookmarks'))[0]);
check('Bookmark records actual paragraph', bookmark.paragraph === bookmarkedParagraph);

await page.evaluate(() => { const p = document.getElementById('p3'); const range = document.createRange(); range.selectNodeContents(p); const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); document.dispatchEvent(new Event('selectionchange')); });
await page.waitForTimeout(400);
check('Selection quote action visible', await page.locator('#selection-action').isVisible());
await page.locator('#selection-action').click();
check('Quote saved', await page.evaluate(() => JSON.parse(localStorage.getItem('ms-quotes')).length) === 1);
await go('library.html');
await page.locator('[data-library-tab="quote"]').click();
check('Saved quote visible on shelf', await page.locator('[data-quotes-list] .library-item').count() === 1);
await page.locator('[data-action="copy-quote"]').click();
check('Quote copied to clipboard', (await page.evaluate(() => navigator.clipboard.readText())).includes('«'));
await page.locator('[data-library-tab="bookmark"]').click();
await page.locator('[data-bookmarks-list] .text-link').click();
await page.waitForLoadState('networkidle');
await page.waitForTimeout(300);
check('Bookmark link returns to highlighted paragraph', await page.locator('#' + bookmark.paragraph).evaluate(el => el.classList.contains('position-highlight')));

await go('chapter-1.html');
await page.evaluate(() => { window.getSelection().removeAllRanges(); window.scrollTo(0, 1400); });
await page.waitForTimeout(850);
const savedY = await page.evaluate(() => JSON.parse(localStorage.getItem('ms-positions'))[1].y);
await go('');
await page.locator('.hero-buttons [data-continue-reading]').click();
await page.waitForLoadState('networkidle');
await page.waitForTimeout(350);
check('Continue restores reading position', Math.abs(await page.evaluate(() => window.scrollY) - savedY) < 12);
await page.evaluate(() => window.getSelection().removeAllRanges());
await page.keyboard.press('ArrowRight');
await page.waitForURL('**/chapter-2.html');
await page.waitForLoadState('networkidle');
check('Keyboard next chapter works', page.url().includes('chapter-2.html'));

await go('chapter-1.html');
await page.locator('.reader-actions [data-action="focus"]').click();
check('Focus mode hides sidebar', !await page.locator('.reader-sidebar').isVisible());
await page.keyboard.press('Escape');
check('Escape exits focus mode', !await page.locator('body').evaluate(el => el.classList.contains('focus-mode')));
await page.locator('.reader-actions [data-action="search"]').click();
await page.locator('#book-search-input').fill('Монте-Карло');
check('Full-text search finds results', await page.locator('.search-result').count() > 0);
await page.locator('.search-result').first().click();
await page.waitForURL('**/*?place=*');
await page.waitForLoadState('networkidle');
check('Search result links to exact paragraph', page.url().includes('?place='));

for (let i = 1; i <= 10; i++) {
  await go('chapter-' + i + '.html');
  check('Chapter ' + i + ' has readable text', await page.locator('.prose p').count() >= 3);
}
await page.locator('[data-finish-reading]').click();
await page.waitForURL('**/finish.html');
await page.waitForLoadState('networkidle');
check('Finishing the book opens completion page', (await page.locator('[data-finish-title]').textContent()).includes('остаются с нами'));

await go('help.html');
await page.locator('[data-action="reset-progress"]').click();
await page.locator('[data-action="cancel-confirm"]').click();
check('Cancel does not reset progress', await page.evaluate(() => JSON.parse(localStorage.getItem('ms-progress')).finished));
await page.locator('[data-action="reset-progress"]').click();
await page.locator('[data-action="confirm"]').click();
check('Confirmed reset clears progress only', await page.evaluate(() => !JSON.parse(localStorage.getItem('ms-progress')).finished && JSON.parse(localStorage.getItem('ms-bookmarks')).length === 1 && JSON.parse(localStorage.getItem('ms-quotes')).length === 1));
await page.locator('[data-action="reset-progress"]').count();

const pages = ['', 'contents.html', 'chapter-1.html', 'author.html', 'characters.html', 'library.html', 'help.html', 'edition.html', 'about.html', 'finish.html'];
for (const width of [320, 390, 768, 1024]) {
  await page.setViewportSize({ width, height: 900 });
  for (const path of pages) {
    await go(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    check('No overflow at ' + width + ' on ' + (path || 'home'), !overflow);
  }
}
await page.setViewportSize({ width: 1440, height: 1000 });
await go('chapter-1.html');
await page.screenshot({ path: 'artifacts/final-reader-desktop.png' });
await page.evaluate(() => window.scrollTo(0, 1400));
await page.locator('.reader-actions [data-action="theme"]').click();
await page.locator('.reader-actions [data-action="theme"]').click();
await page.screenshot({ path: 'artifacts/final-reader-night.png' });
const offline = await browser.newPage({ viewport: { width: 1200, height: 900 } });
offline.on('pageerror', error => errors.push('offline: ' + error.message));
await offline.goto('file://' + process.cwd() + '/dist/index.html', { waitUntil: 'load' });
await offline.waitForTimeout(250);
check('Main page works as a local file', await offline.locator('#book-title').isVisible());
await offline.locator('.comfort-actions [data-action="settings"]').first().click();
check('Local file reader settings work', await offline.locator('#settings-dialog').isVisible());
await offline.locator('dialog[open] [data-action="close-dialog"]').click();
await offline.goto('file://' + process.cwd() + '/dist/chapter-1.html', { waitUntil: 'load' });
await offline.waitForTimeout(200);
check('Chapter works as a local file', await offline.locator('.prose p').count() > 10);
check('No runtime errors', errors.length === 0);
check('No missing production assets', failures.length === 0);
console.log('Runtime errors:', errors);
console.log('Missing assets:', failures);
await browser.close();
