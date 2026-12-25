import assert from 'node:assert/strict';
import { readFile, access, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const url = process.env.TEST_URL || 'http://localhost:5173/';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
await mkdir('artifacts', { recursive: true });

try {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  assert.match(await page.locator('h1').innerText(), /Принц Фридрих\s+Гомбургский/);
  assert.equal(await page.locator('[data-action-row]').count(), 5);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: 'artifacts/home-desktop.png', fullPage: true });
  await page.locator('[data-bookmark-book]').click();
  assert.equal(await page.locator('[data-bookmark-book]').getAttribute('aria-pressed'), 'true');
  await page.locator('a.header-tool[href*="bookmarks"]').click();
  await page.waitForURL('**/bookmarks.html');
  assert.equal(await page.locator('.saved-book-card').count(), 1);
  assert.match(await page.locator('.saved-book-card').innerText(), /Принц Фридрих Гомбургский/);

  await page.keyboard.press('Control+k');
  assert.equal(await page.locator('#search-dialog').evaluate(el => el.open), true);
  await page.locator('#book-search-input').fill('Наталия');
  assert.ok(await page.locator('.search-result').count() > 0);
  await page.locator('.search-result').first().click();
  await page.waitForURL('**/read/action-*-scene-*.html?*');
  await page.locator('.reading-tools [data-open-settings]').click();
  await page.locator('[data-setting="theme"][data-value="dark"]').click();
  await page.locator('[data-setting="font"][data-value="sans"]').click();
  await page.locator('[data-setting="lines"][data-value="prose"]').click();
  await page.locator('[data-setting="spacing"][data-value="relaxed"]').click();
  await page.locator('[data-setting="width"][data-value="wide"]').click();
  await page.locator('#settings-dialog [data-font-step="1"]').click();
  assert.equal(await page.locator('html').evaluate(el => el.classList.contains('theme-dark')), true);
  assert.equal(await page.locator('html').evaluate(el => el.classList.contains('prose-mode')), true);
  assert.equal(await page.locator('[data-font-output]').innerText(), '20');
  await page.locator('#settings-dialog [data-close-dialog]').last().click();
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal(await page.locator('html').evaluate(el => el.classList.contains('theme-dark')), true);
  assert.match(await page.locator('.verse').first().evaluate(el => getComputedStyle(el).fontFamily), /Golos/);
  await page.locator('.reading-tools [data-open-settings]').click();
  await page.locator('[data-reset-settings]').click();
  await page.locator('#settings-dialog [data-close-dialog]').last().click();
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(300);
  await page.locator('.reading-tools [data-bookmark-position]').click();
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('quiet-archive-homburg-v1')).bookmarks.length >= 1));
  await page.locator('a.header-tool[href*="bookmarks"]').click();
  await page.waitForURL('**/bookmarks.html');
  assert.ok(await page.locator('.saved-fragment').count() >= 1);
  await page.locator('.fragment-actions .small-link').first().click();
  await page.waitForURL('**/read/action-*-scene-*.html?fragment=*');
  await page.waitForFunction(() => window.scrollY > 100, { timeout: 4000 });
  await page.locator('[data-mark-read]').click();
  await page.locator('a.header-tool[href*="bookmarks"]').click();
  await page.waitForURL('**/bookmarks.html');
  assert.match(await page.locator('.saved-progress-line').innerText(), /[1-9][0-9]*% прочитано/);
  await page.locator('[data-clear-bookmarks]').click();
  await page.locator('[data-confirm-clear]').click();
  assert.equal(await page.locator('[data-bookmarks-empty]').isVisible(), true);
  console.log('PASS: bookmarks, fragment links, search, themes, font settings, persistence and progress');

  await page.goto(url, { waitUntil: 'networkidle' });
  assert.match(await page.locator('#start-reading').innerText(), /Продолжить чтение/);
  await page.locator('a[href*="characters.html"]').first().click();
  await page.waitForURL('**/characters.html');
  assert.equal(await page.locator('.person-card:visible').count(), 12);
  await page.locator('[data-person-filter="court"]').click();
  assert.equal(await page.locator('.person-card:visible').count(), 3);
  await page.locator('[data-person-filter="all"]').click();
  await page.locator('#people-search').fill('Коттвиц');
  assert.equal(await page.locator('.person-card:visible').count(), 1);
  await page.locator('#people-search').fill('');
  await page.locator('a[href*="about.html#author"]').first().click();
  await page.waitForURL('**/about.html*');
  assert.match(await page.locator('#author').innerText(), /Генрих фон Клейст/);
  await page.locator('a[href*="preface.html"]').click();
  await page.waitForURL('**/preface.html');
  assert.equal(await page.locator('.dramatis-personae dt').count(), 14);
  assert.match(await page.locator('.dedication-verse').innerText(), /Бард/);
  console.log('PASS: contents, cast filters, author and dedication pages');

  const expectedScenes = [6, 10, 5, 4, 11];
  let totalWords = 0;
  let totalSpeeches = 0;
  for (let act = 1; act <= 5; act++) {
    await page.goto(new URL(`read/action-${act}.html`, url).href, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('.scene-heading').count(), expectedScenes[act - 1]);
    assert.ok(await page.locator('.speech').count() > 50);
    assert.equal(await page.locator('#reading-text').innerText().then(t => t.includes('Текст готовится')), false);
    totalWords += await page.locator('#reading-text').innerText().then(t => t.trim().split(/\s+/).length);
    totalSpeeches += await page.locator('.speech').count();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.evaluate(() => /html|react/i.test(document.body.innerText)), false);
  }
  let shortPages = 0;
  for (let act = 1; act <= 5; act++) {
    for (let scene = 1; scene <= expectedScenes[act - 1]; scene++) {
      await page.goto(new URL(`read/action-${act}-scene-${scene}.html`, url).href, { waitUntil: 'networkidle' });
      assert.equal(await page.locator('.scene-heading').count(), 1);
      if (act === 1 && scene === 2) assert.equal(await page.locator('.speech').count(), 0); else assert.ok(await page.locator('.speech').count() > 0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      shortPages++;
    }
  }
  await page.goto(new URL('read/action-1-scene-1.html?start=1', url).href, { waitUntil: 'networkidle' });
  await page.locator('.next-action-card').click();
  await page.waitForURL('**/read/action-1-scene-2.html');
  await page.keyboard.press('ArrowRight');
  await page.waitForURL('**/read/action-1-scene-3.html');
  await page.keyboard.press('ArrowLeft');
  await page.waitForURL('**/read/action-1-scene-2.html');
  console.log('PASS: next, previous and keyboard navigation between scenes');
  console.log(`PASS: complete play, 5 acts, ${expectedScenes.reduce((a, b) => a + b)} full scenes, ${shortPages} short pages, ${totalSpeeches} speeches, ${totalWords} words`);

  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const mobile = await mobileContext.newPage();
  mobile.on('pageerror', error => errors.push(error.message));
  await mobile.goto(url, { waitUntil: 'networkidle' });
  await mobile.evaluate(() => document.fonts.ready);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await mobile.screenshot({ path: 'artifacts/home-mobile.png', fullPage: true });
  await mobile.locator('#start-reading').click();
  await mobile.waitForURL('**/read/action-1-scene-1.html?*');
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollHeight < 15000));
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await mobile.locator('.reading-tools [data-open-settings]').click();
  await mobile.locator('[data-setting="theme"][data-value="paper"]').click();
  await mobile.locator('#settings-dialog [data-font-step="1"]').click();
  await mobile.waitForTimeout(250);
  await mobile.screenshot({ path: 'artifacts/settings-mobile.png' });
  await mobile.locator('#settings-dialog [data-close-dialog]').last().click();
  await mobile.reload({ waitUntil: 'networkidle' });
  assert.equal(await mobile.locator('html').evaluate(el => el.classList.contains('theme-paper')), true);
  await mobile.evaluate(() => document.fonts.ready);
  await mobile.waitForTimeout(250);
  await mobile.screenshot({ path: 'artifacts/reader-mobile.png', fullPage: true });
  console.log('PASS: compact mobile pages, reading, settings and no horizontal overflow');

  const offline = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  offline.on('pageerror', error => errors.push(error.message));
  await offline.goto('file://' + path.resolve('public/home.html'), { waitUntil: 'load' });
  await offline.evaluate(() => document.fonts.ready);
  assert.equal(await offline.locator('[data-action-row]').count(), 5);
  assert.ok(await offline.locator('.site-header').evaluate(el => getComputedStyle(el).height === '100px'));
  await offline.locator('#start-reading').click();
  await offline.waitForURL('**/read/action-1-scene-1.html?*');
  assert.equal(await offline.locator('.scene-heading').count(), 1);
  await offline.locator('.reading-tools [data-open-settings]').click();
  assert.equal(await offline.locator('#settings-dialog').evaluate(el => el.open), true);
  console.log('PASS: standalone pages work directly from files without a server');

  const files = ['home.html', 'preface.html', 'about.html', 'characters.html', 'bookmarks.html', 'read/action-1.html', 'read/action-2.html', 'read/action-3.html', 'read/action-4.html', 'read/action-5.html'];
  for (let act = 1; act <= 5; act++) for (let scene = 1; scene <= expectedScenes[act - 1]; scene++) files.push(`read/action-${act}-scene-${scene}.html`);
  for (const file of files) {
    const html = await readFile(path.join('public', file), 'utf8');
    const base = path.dirname(path.join('public', file));
    assert.ok(!html.includes('Текст готовится'));
    const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(match => match[1]);
    for (const ref of refs) {
      if (ref.startsWith('data:') || ref.startsWith('http') || ref.startsWith('#')) continue;
      const target = ref.split('#')[0].split('?')[0];
      if (target) await access(path.resolve(base, target));
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS: all internal links and assets exist; no browser errors');
} finally {
  await browser.close();
}
