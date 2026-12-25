import { ACTIONS, escapeHTML, icon, renderShell, formatMinutes } from './markup.js';
export { renderShell, renderHome, renderReader, renderSceneReader, renderAbout, renderPreface, renderCharacters, renderBookmarks, renderDialogs } from './markup.js';

const STORAGE_KEY = 'quiet-archive-homburg-v1';
export const DEFAULT_SETTINGS = { font: 'serif', fontSize: 19, theme: 'light', lines: 'verse', spacing: 'normal', width: 'normal' };
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const normalize = value => String(value || '').toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
const wordsIn = scene => scene.blocks.map(block => block.text || '').join(' ').split(/\s+/).filter(Boolean).length;

export function getState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch { saved = {}; }
  return {
    settings: { ...DEFAULT_SETTINGS, ...(saved.settings || {}) },
    bookmarked: Boolean(saved.bookmarked),
    bookmarks: Array.isArray(saved.bookmarks) ? saved.bookmarks : [],
    progress: { acts: saved.progress?.acts || {}, scenes: saved.progress?.scenes || {}, last: saved.progress?.last || null }
  };
}

function storeState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export function applyPreferences(settings) {
  settings = settings || getState().settings;
  const root = document.documentElement;
  root.classList.remove('theme-paper', 'theme-dark', 'sans-reading', 'prose-mode', 'relaxed-reading', 'wide-reading', 'narrow-reading');
  root.classList.add(settings.theme === 'dark' ? 'theme-dark' : settings.theme === 'paper' ? 'theme-paper' : 'theme-light');
  root.classList.toggle('sans-reading', settings.font === 'sans');
  root.classList.toggle('prose-mode', settings.lines === 'prose');
  root.classList.toggle('relaxed-reading', settings.spacing === 'relaxed');
  root.classList.toggle('wide-reading', settings.width === 'wide');
  root.classList.toggle('narrow-reading', settings.width === 'narrow');
  const size = clamp(Number(settings.fontSize) || 19, 16, 26);
  root.style.setProperty('--reader-size', `${size}px`);
  document.querySelectorAll('[data-setting]').forEach(button => {
    const active = settings[button.dataset.setting] === button.dataset.value;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('[data-font-output]').forEach(output => { output.textContent = String(size); });
  document.querySelectorAll('[data-font-step="-1"]').forEach(button => { button.disabled = size <= 16; });
  document.querySelectorAll('[data-font-step="1"]').forEach(button => { button.disabled = size >= 26; });
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = settings.theme === 'dark' ? '#19211c' : settings.theme === 'paper' ? '#f0ebdf' : '#f8f7f2';
}

function pageFromLocation() {
  const path = window.location.pathname;
  const scene = path.match(/action-(\d)-scene-(\d+)\.html/);
  if (scene) return `scene${clamp(Number(scene[1]), 1, 5)}-${Number(scene[2])}`;
  const act = path.match(/action-(\d+)\.html/);
  if (act) return `act${clamp(Number(act[1]), 1, 5)}`;
  if (path.includes('preface')) return 'preface';
  if (path.includes('about')) return 'about';
  if (path.includes('characters')) return 'characters';
  if (path.includes('bookmarks')) return 'bookmarks';
  return 'home';
}

export function mountArchive(container) {
  if (!container) return () => {};
  let base = container.dataset.base || './';
  let page = container.dataset.page || pageFromLocation();
  if (container.dataset.app === 'true') { page = pageFromLocation(); base = page.startsWith('act') || page.startsWith('scene') ? '../' : './'; }
  if (!container.querySelector('#main-content')) container.innerHTML = renderShell(page, base);
  document.body.classList.toggle('reader-page', page.startsWith('act') || page.startsWith('scene'));
  const scenePage = page.match(/^scene(\d+)-(\d+)$/);
  const actPage = page.match(/^act(\d+)$/);
  const actNumber = scenePage ? Number(scenePage[1]) : actPage ? Number(actPage[1]) : 0;
  const sceneNumber = scenePage ? Number(scenePage[2]) : 0;
  const sceneMode = sceneNumber > 0;
  let state = getState();
  let toastTimer, saveTimer, frame;
  let currentScene = sceneNumber || 1;
  let currentFragment = '';
  let lastPercent = -1;
  let activeDialog = null;
  const events = new AbortController();
  const eventOptions = { signal: events.signal };
  const on = (element, event, handler) => element?.addEventListener(event, handler, eventOptions);
  const actions = () => globalThis.ARCHIVE_TEXTS?.actions || [];
  const action = id => actions().find(a => a.id === id);
  const sceneKey = (act, scene) => `${act}-${scene}`;
  const sceneEntry = (act, scene) => state.progress.scenes[sceneKey(act, scene)];
  applyPreferences(state.settings);

  function notify(message) {
    const toast = container.querySelector('.toast');
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
  }
  function save(message) {
    const stored = storeState(state);
    if (!stored && message) notify('Браузер не разрешает сохранить данные. Настройки действуют до закрытия страницы.');
    updateSavedUI();
  }
  function readingPath(act = 1, scene = 1, full = false, resume = false) {
    return `${base}read/action-${act}${full ? '' : `-scene-${scene || 1}`}.html${resume ? '?resume=1' : '?start=1'}`;
  }
  function fragmentPath(bookmark) {
    const full = bookmark.mode === 'act';
    return `${base}read/action-${bookmark.act}${full ? '' : `-scene-${bookmark.scene || 1}`}.html?fragment=${encodeURIComponent(bookmark.fragmentId)}`;
  }
  function totalProgress() {
    let read = 0, total = 0;
    for (const a of actions()) {
      for (let i = 0; i < a.scenes.length; i++) {
        const entry = sceneEntry(a.id, i + 1);
        const full = state.progress.acts[a.id];
        const percent = entry ? entry.completed ? 1 : clamp(entry.percent || 0, 0, 1) : full?.completed ? 1 : full?.hasSceneProgress ? 0 : clamp(full?.percent || 0, 0, 1);
        const weight = wordsIn(a.scenes[i]);
        total += weight; read += weight * percent;
      }
    }
    return total ? read / total : 0;
  }
  function updateActProgress(id) {
    const a = action(id);
    if (!a) return;
    let read = 0, total = 0;
    let completed = true;
    for (let i = 0; i < a.scenes.length; i++) {
      const entry = sceneEntry(id, i + 1);
      const weight = wordsIn(a.scenes[i]);
      total += weight; read += weight * (entry?.completed ? 1 : clamp(entry?.percent || 0, 0, 1));
      if (!entry?.completed) completed = false;
    }
    state.progress.acts[id] = { ...(state.progress.acts[id] || {}), percent: total ? read / total : 0, completed, hasSceneProgress: true };
  }
  function actionCompleted(id) {
    const a = action(id);
    return Boolean(state.progress.acts[id]?.completed || a && a.scenes.every((_, i) => sceneEntry(id, i + 1)?.completed));
  }
  function currentPosition() {
    if (!actNumber) return null;
    const speeches = [...container.querySelectorAll('.speech')];
    let current = speeches[0];
    for (const speech of speeches) {
      if (speech.getBoundingClientRect().top <= Math.min(window.innerHeight * 0.4, 270)) current = speech;
      else break;
    }
    currentFragment = current?.id || '';
    currentScene = sceneMode ? sceneNumber : Number(current?.dataset.scene) || 1;
    return current;
  }
  function positionBookmarkId() { return `position-${sceneMode ? 'scene' : 'act'}-${actNumber}-${currentFragment}`; }
  function updateSavedUI() {
    const count = (state.bookmarked ? 1 : 0) + state.bookmarks.length;
    container.querySelectorAll('[data-saved-count]').forEach(element => { element.textContent = String(count); element.hidden = !count; });
    container.querySelectorAll('[data-bookmark-book]').forEach(button => {
      button.classList.toggle('saved', state.bookmarked);
      button.setAttribute('aria-pressed', String(state.bookmarked));
      button.querySelector('span').textContent = state.bookmarked ? 'В закладках' : 'В закладки';
    });
    if (actNumber) {
      const savedPosition = state.bookmarks.some(b => b.id === positionBookmarkId());
      container.querySelectorAll('[data-bookmark-position]').forEach(button => {
        button.classList.toggle('saved', savedPosition);
        button.setAttribute('aria-pressed', String(savedPosition));
        const label = button.querySelector('[data-position-label]');
        if (label) label.textContent = savedPosition ? 'Закладка поставлена' : button.classList.contains('mobile-bookmark') ? 'Сохранить место чтения' : button.classList.contains('reader-bookmark') ? 'Добавить закладку' : 'Закладка';
      });
      const completed = sceneMode ? sceneEntry(actNumber, sceneNumber)?.completed : actionCompleted(actNumber);
      const markRead = container.querySelector('[data-mark-read]');
      if (markRead) markRead.querySelector('span').textContent = completed ? sceneMode ? 'Явление прочитано' : 'Действие прочитано' : `Отметить ${sceneMode ? 'явление' : 'действие'} прочитанным`;
    }
    if (page === 'home') updateHomeProgress();
    if (page === 'bookmarks') renderSavedPage();
  }
  function updateHomeProgress() {
    const start = container.querySelector('#start-reading');
    if (start) {
      const last = state.progress.last;
      start.href = readingPath(last?.act || 1, last?.scene || 1, last?.mode === 'act', Boolean(last));
      start.querySelector('span').textContent = last ? 'Продолжить чтение' : 'Начать чтение';
    }
    const targetAct = state.progress.last?.act || 1;
    container.querySelectorAll('[data-action-row]').forEach(row => {
      const id = Number(row.dataset.actionRow);
      const entry = state.progress.acts[id];
      row.classList.toggle('is-read', actionCompleted(id));
      row.classList.toggle('first-action', id === targetAct);
      const end = row.querySelector('.action-end');
      if (end) {
        if (!row.dataset.minutes) row.dataset.minutes = row.querySelector('.action-minutes')?.textContent || '';
        end.innerHTML = `<span class="action-minutes">${actionCompleted(id) ? 'Прочитано' : id === targetAct ? entry ? 'Продолжить' : 'Начать здесь' : row.dataset.minutes}</span>${icon(actionCompleted(id) ? 'check' : 'arrow-right')}`;
      }
    });
    const totalTime = container.querySelector('[data-total-time]');
    const count = actions().reduce((sum, a) => sum + a.scenes.reduce((n, s) => n + wordsIn(s), 0), 0);
    if (totalTime && count) totalTime.textContent = formatMinutes(Math.ceil(count / 190 / 5) * 5);
  }
  function updateReadingUI(percent) {
    const percentText = Math.round(percent * 100);
    const totalText = Math.round(totalProgress() * 100);
    container.querySelectorAll('[data-act-progress]').forEach(bar => { bar.style.width = `${percentText}%`; });
    container.querySelectorAll('[data-act-percent]').forEach(label => { label.textContent = String(percentText); });
    container.querySelectorAll('[data-total-progress]').forEach(bar => { bar.style.width = `${totalText}%`; });
    container.querySelectorAll('[data-total-percent]').forEach(label => { label.textContent = String(totalText); });
    container.querySelectorAll('[data-top-progress]').forEach(bar => { bar.style.width = `${percentText}%`; });
    container.querySelectorAll('.scene-links a').forEach(link => {
      const number = Number(link.getAttribute('href')?.match(/scene-(\d+)/)?.[1]);
      const active = number === currentScene;
      link.classList.toggle('active', active);
      if (active && !sceneMode) link.setAttribute('aria-current', 'location');
    });
    container.querySelectorAll('[data-go-scene]').forEach(button => { button.classList.toggle('active', Number(button.dataset.goScene) === currentScene); });
  }
  function computeProgress() {
    if (!actNumber) return;
    const article = container.querySelector('#reading-text');
    if (!article) return;
    const rect = article.getBoundingClientRect();
    const articleTop = rect.top + window.scrollY;
    const start = articleTop - window.innerHeight * 0.35;
    const end = articleTop + rect.height - window.innerHeight * 0.55;
    const value = clamp((window.scrollY - start) / Math.max(1, end - start), 0, 1);
    currentPosition();
    if (sceneMode) {
      const key = sceneKey(actNumber, sceneNumber);
      const entry = state.progress.scenes[key] || { percent: 0, scroll: 0, completed: false };
      entry.percent = Math.max(entry.percent || 0, value);
      entry.scroll = window.scrollY;
      entry.fragment = currentFragment;
      if (value >= 0.985) entry.completed = true;
      state.progress.scenes[key] = entry;
      updateActProgress(actNumber);
    } else {
      const entry = state.progress.acts[actNumber] || { percent: 0, scroll: 0, scene: 1, completed: false };
      entry.percent = Math.max(entry.percent || 0, value);
      entry.scroll = window.scrollY;
      entry.scene = currentScene;
      state.progress.acts[actNumber] = entry;
      const headings = [...article.querySelectorAll('.scene-heading')];
      const readingLine = window.scrollY + Math.min(window.innerHeight * 0.4, 300);
      headings.forEach((heading, i) => {
        const number = i + 1;
        const headingTop = heading.getBoundingClientRect().top + window.scrollY;
        const nextTop = i + 1 < headings.length ? headings[i + 1].getBoundingClientRect().top + window.scrollY - 20 : articleTop + rect.height;
        const percent = value >= 0.985 ? 1 : number < currentScene ? 1 : number === currentScene ? clamp((readingLine - headingTop) / Math.max(1, nextTop - headingTop), 0, 1) : 0;
        const key = sceneKey(actNumber, number);
        const previous = state.progress.scenes[key] || { percent: 0, completed: false };
        if (percent > 0 || previous.percent) state.progress.scenes[key] = { ...previous, percent: Math.max(previous.percent || 0, percent), completed: previous.completed || percent >= 0.985 };
      });
      if (value >= 0.985) entry.completed = true;
      entry.hasSceneProgress = true;
    }
    state.progress.last = { act: actNumber, scene: currentScene, fragment: currentFragment, scroll: window.scrollY, mode: sceneMode ? 'scene' : 'act', updatedAt: new Date().toISOString() };
    if (Math.abs(value - lastPercent) > 0.001 || container.querySelector('[data-bookmark-position]')?.getAttribute('aria-pressed') !== String(state.bookmarks.some(b => b.id === positionBookmarkId()))) { updateSavedUI(); lastPercent = value; }
    const percent = sceneMode ? sceneEntry(actNumber, sceneNumber)?.percent || 0 : state.progress.acts[actNumber].percent;
    updateReadingUI(percent);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => storeState(state), 250);
  }
  function onScroll() { if (frame) return; frame = requestAnimationFrame(() => { frame = 0; computeProgress(); }); }
  function goToFragment(id) { const element = document.getElementById(id); if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function saveFragment(id) {
    const element = document.getElementById(id);
    if (!element) return;
    const existing = state.bookmarks.findIndex(b => b.fragmentId === id);
    if (existing >= 0) { state.bookmarks.splice(existing, 1); notify('Закладка на этом фрагменте удалена'); }
    else {
      state.bookmarked = true;
      state.bookmarks.push({ id: `fragment-${id}`, act: actNumber, scene: Number(element.dataset.scene) || 1, fragmentId: id, speaker: element.dataset.speaker || '', text: element.dataset.fragmentText || '', mode: sceneMode ? 'scene' : 'act', createdAt: new Date().toISOString() });
      notify('Фрагмент сохранён. Его можно найти в «Моих закладках».');
    }
    save();
  }
  function savePosition() {
    const speech = currentPosition();
    if (!speech) return;
    const id = positionBookmarkId();
    const existing = state.bookmarks.findIndex(b => b.id === id);
    if (existing >= 0) { state.bookmarks.splice(existing, 1); notify('Закладка на этом месте удалена'); }
    else {
      state.bookmarked = true;
      state.bookmarks.push({ id, act: actNumber, scene: currentScene, fragmentId: speech.id, speaker: speech.dataset.speaker || '', text: speech.dataset.fragmentText || '', scroll: window.scrollY, mode: sceneMode ? 'scene' : 'act', createdAt: new Date().toISOString() });
      const entry = state.progress.acts[actNumber] || { percent: 0, scene: 1, completed: false };
      entry.scroll = window.scrollY; entry.scene = currentScene;
      state.progress.acts[actNumber] = entry;
      notify('Место чтения сохранено');
    }
    save();
  }
  function openDialog(id) {
    const dialog = document.getElementById(id);
    if (!dialog || typeof dialog.showModal !== 'function') return;
    container.querySelectorAll('dialog[open]').forEach(other => { if (other !== dialog) other.close(); });
    activeDialog = dialog;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    if (id === 'settings-dialog') applyPreferences(state.settings);
    if (id === 'search-dialog') { const input = dialog.querySelector('#book-search-input'); input.focus(); input.select(); }
  }
  function setPreference(key, value) { state.settings[key] = value; applyPreferences(state.settings); storeState(state); }
  function renderSavedPage() {
    const list = container.querySelector('[data-bookmarks-list]');
    const empty = container.querySelector('[data-bookmarks-empty]');
    if (!list || !empty) return;
    const hasAny = state.bookmarked || state.bookmarks.length > 0;
    empty.hidden = hasAny;
    if (!hasAny) { list.innerHTML = ''; return; }
    const percent = Math.round(totalProgress() * 100);
    const last = state.progress.last;
    const a = ACTIONS.find(a => a.id === last?.act) || ACTIONS[0];
    let html = '';
    if (state.bookmarked) {
      html += `<article class="saved-book-card"><a class="mini-cover" href="${base}home.html" aria-label="Открыть книгу"><img src="${base}images/homburg-engraving.jpg" alt="Обложка пьесы" width="1080" height="1440"></a><div><h2><a href="${base}home.html">Принц Фридрих Гомбургский</a></h2><p class="saved-author">Генрих фон Клейст · пьеса в пяти действиях</p><div class="saved-progress-line"><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div><span>${percent ? `${percent}% прочитано` : 'Ещё не начато'}</span></div>${last ? `<p class="saved-author" style="margin-top:8px;margin-bottom:0;font-size:9.5px">Остановились: ${a.title.toLowerCase()}${last.mode === 'scene' ? ` · явление ${last.scene}` : ''}</p>` : ''}</div><div class="saved-book-actions"><a class="button button-primary" href="${readingPath(last?.act || 1, last?.scene || 1, last?.mode === 'act', Boolean(last))}">${last ? 'Продолжить чтение' : 'Начать чтение'} ${icon('arrow-right')}</a><button class="remove-link" data-remove-bookmark>${icon('trash')}Убрать книгу</button></div></article>`;
    }
    if (state.bookmarks.length) {
      html += `<div class="saved-fragments-heading"><h2>Сохранённые фрагменты <span style="font-family:var(--sans);font-size:12px;color:var(--muted)">(${state.bookmarks.length})</span></h2><button class="remove-link" data-clear-bookmarks>Удалить все</button></div><div class="fragment-list">${[...state.bookmarks].reverse().map(bookmark => {
        const a = ACTIONS.find(a => a.id === bookmark.act) || ACTIONS[0];
        return `<article class="saved-fragment"><div><span class="fragment-label">${a.title} · явление ${bookmark.scene}${bookmark.speaker ? ` · ${escapeHTML(bookmark.speaker)}` : ''}</span><blockquote>${escapeHTML((bookmark.text || 'Сохранённое место чтения').slice(0, 170))}${(bookmark.text || '').length > 170 ? '…' : ''}</blockquote></div><div class="fragment-actions"><a class="small-link" href="${fragmentPath(bookmark)}"><span>К фрагменту</span>${icon('arrow-up-right')}</a><button class="remove-link" data-remove-fragment="${escapeHTML(bookmark.id)}" aria-label="Удалить сохранённый фрагмент">${icon('trash')}</button></div></article>`;
      }).join('')}</div>`;
    }
    list.innerHTML = html;
  }
  let personFilter = 'all';
  function filterPeople() {
    const query = normalize(container.querySelector('#people-search')?.value || '');
    let found = 0;
    container.querySelectorAll('[data-person-group]').forEach(card => { const visible = (personFilter === 'all' || card.dataset.personGroup === personFilter) && normalize(card.dataset.personName).includes(query); card.hidden = !visible; if (visible) found++; });
    const empty = container.querySelector('[data-people-empty]');
    if (empty) empty.hidden = found > 0;
  }
  const textIndex = actions().flatMap(a => a.scenes.flatMap((scene, si) => scene.blocks.flatMap((block, bi) => block.type === 'speech' ? [{ act: a.id, actionTitle: a.title, scene: si + 1, speaker: block.speaker || '', text: block.text, fragmentId: `act-${a.id}-scene-${si + 1}-line-${bi + 1}`, search: normalize(block.speaker + ' ' + block.text) }] : [])));
  const workSearch = normalize('Принц Фридрих Гомбургский Генрих фон Клейст драма');
  function highlight(text, query) {
    const escaped = escapeHTML(text);
    const terms = normalize(query).split(' ').filter(t => t.length >= 2).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!terms.length) return escaped;
    try { return escaped.replace(new RegExp(`(${terms.join('|')})`, 'giu'), '<mark>$1</mark>'); } catch { return escaped; }
  }
  function renderSearch() {
    const input = container.querySelector('#book-search-input');
    const output = container.querySelector('#search-content');
    if (!input || !output) return;
    const query = normalize(input.value);
    if (query.length < 2) {
      output.innerHTML = `<p class="search-hint">Начните вводить слово или фразу.</p><div class="search-suggestions"><button data-search-suggestion="принц">Принц</button><button data-search-suggestion="Наталия">Наталия</button><button data-search-suggestion="Фербеллин">Фербеллин</button><button data-search-suggestion="курфюрст">Курфюрст</button></div><a class="search-work" href="${base}home.html">${icon('book')}<div><h3 class="search-work-title">Принц Фридрих Гомбургский</h3><p>Генрих фон Клейст · пьеса в пяти действиях</p></div></a>`;
      return;
    }
    const terms = query.split(' ').filter(Boolean);
    const workMatches = terms.every(term => workSearch.includes(term));
    const results = textIndex.filter(item => terms.every(term => item.search.includes(term)));
    let html = '';
    if (workMatches) html += `<a class="search-work" href="${base}home.html">${icon('book')}<div><h3 class="search-work-title">${highlight('Принц Фридрих Гомбургский', input.value)}</h3><p>Генрих фон Клейст · открыть оглавление</p></div></a>`;
    html += `<p class="search-hint">${results.length ? `Найдено фрагментов: ${results.length}${results.length > 15 ? ' · показаны первые 15' : ''}` : workMatches ? 'В тексте пьесы точных совпадений нет.' : 'Ничего не найдено. Попробуйте другое слово или имя героя.'}</p>`;
    if (results.length) html += `<div class="search-results">${results.slice(0, 15).map(item => {
      const plainText = item.text.replace(/\n/g, ' ');
      const normalizedText = normalize(plainText);
      const firstTerm = terms.find(t => normalizedText.includes(t)) || terms[0];
      const index = normalizedText.indexOf(firstTerm);
      const start = Math.max(0, index - 45);
      const snippet = `${start ? '…' : ''}${plainText.slice(start, start + 205)}${start + 205 < plainText.length ? '…' : ''}`;
      return `<a class="search-result" href="${base}read/action-${item.act}-scene-${item.scene}.html?fragment=${encodeURIComponent(item.fragmentId)}&find=${encodeURIComponent(input.value.trim())}"><p class="search-result-label">${item.actionTitle} · явление ${item.scene} · ${escapeHTML(item.speaker)}</p><p>${highlight(snippet, input.value)}</p></a>`;
    }).join('')}</div>`;
    output.innerHTML = html;
  }
  on(container, 'click', event => {
    const target = event.target.closest('button, a');
    if (!target || !container.contains(target)) return;
    if (target.hasAttribute('data-open-settings')) openDialog('settings-dialog');
    else if (target.hasAttribute('data-open-search')) openDialog('search-dialog');
    else if (target.hasAttribute('data-open-help')) openDialog('help-dialog');
    else if (target.hasAttribute('data-close-dialog')) target.closest('dialog')?.close();
    else if (target.hasAttribute('data-scroll-top')) window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (target.hasAttribute('data-bookmark-book')) { state.bookmarked = !state.bookmarked; save(); notify(state.bookmarked ? 'Книга добавлена в закладки' : 'Книга убрана из закладок'); }
    else if (target.hasAttribute('data-bookmark-position')) savePosition();
    else if (target.hasAttribute('data-bookmark-fragment')) saveFragment(target.dataset.bookmarkFragment);
    else if (target.hasAttribute('data-go-scene')) goToFragment(`scene-${target.dataset.goScene}`);
    else if (target.hasAttribute('data-font-step')) setPreference('fontSize', clamp(Number(state.settings.fontSize) + Number(target.dataset.fontStep), 16, 26));
    else if (target.hasAttribute('data-setting')) setPreference(target.dataset.setting, target.dataset.value);
    else if (target.hasAttribute('data-reset-settings')) { state.settings = { ...DEFAULT_SETTINGS }; applyPreferences(state.settings); save(); notify('Настройки чтения сброшены'); }
    else if (target.hasAttribute('data-mark-read')) {
      if (!actNumber) return;
      if (sceneMode) state.progress.scenes[sceneKey(actNumber, sceneNumber)] = { ...(sceneEntry(actNumber, sceneNumber) || {}), completed: true, percent: 1, scroll: window.scrollY, fragment: currentFragment };
      else {
        const a = action(actNumber);
        a?.scenes.forEach((_, i) => { state.progress.scenes[sceneKey(actNumber, i + 1)] = { ...(sceneEntry(actNumber, i + 1) || {}), completed: true, percent: 1 }; });
        state.progress.acts[actNumber] = { ...(state.progress.acts[actNumber] || {}), completed: true, percent: 1, scene: currentScene, scroll: window.scrollY, hasSceneProgress: true };
      }
      updateActProgress(actNumber); save(); updateReadingUI(1); notify(`${sceneMode ? 'Явление' : 'Действие'} отмечено прочитанным`);
    }
    else if (target.hasAttribute('data-person-filter')) {
      personFilter = target.dataset.personFilter;
      container.querySelectorAll('[data-person-filter]').forEach(button => { const active = button === target; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
      filterPeople();
    }
    else if (target.hasAttribute('data-search-suggestion')) { const input = container.querySelector('#book-search-input'); input.value = target.dataset.searchSuggestion; renderSearch(); input.focus(); }
    else if (target.hasAttribute('data-remove-bookmark')) { state.bookmarked = false; save(); notify('Книга убрана из закладок'); }
    else if (target.hasAttribute('data-remove-fragment')) { state.bookmarks = state.bookmarks.filter(b => b.id !== target.dataset.removeFragment); save(); notify('Фрагмент удалён'); }
    else if (target.hasAttribute('data-clear-bookmarks')) openDialog('confirm-dialog');
    else if (target.hasAttribute('data-confirm-clear')) { state.bookmarked = false; state.bookmarks = []; container.querySelector('#confirm-dialog')?.close(); save(); notify('Все закладки удалены'); }
  });
  container.querySelectorAll('dialog').forEach(dialog => {
    on(dialog, 'click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    on(dialog, 'close', () => { activeDialog = null; if (!container.querySelector('dialog[open]')) document.body.style.overflow = ''; });
  });
  on(container.querySelector('#book-search-input'), 'input', renderSearch);
  on(container.querySelector('#book-search-input'), 'keydown', event => { if (event.key === 'Enter' && normalize(event.target.value).length >= 2) { const first = container.querySelector('.search-result, .search-work'); if (first) { event.preventDefault(); first.click(); } } });
  on(container.querySelector('#people-search'), 'input', filterPeople);
  on(document, 'keydown', event => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable;
    if ((event.ctrlKey || event.metaKey) && (event.key.toLowerCase() === 'k' || event.code === 'KeyK')) { event.preventDefault(); openDialog('search-dialog'); }
    else if (!activeDialog && !typing && actNumber && !event.ctrlKey && !event.altKey && !event.metaKey) {
      let href = '';
      if (sceneMode) {
        const sequence = actions().flatMap(a => a.scenes.map((_, i) => ({ act: a.id, scene: i + 1 })));
        const index = sequence.findIndex(s => s.act === actNumber && s.scene === sceneNumber);
        const next = event.key === 'ArrowRight' ? sequence[index + 1] : event.key === 'ArrowLeft' ? sequence[index - 1] : null;
        if (next) href = `${base}read/action-${next.act}-scene-${next.scene}.html`;
      } else if (event.key === 'ArrowRight' && actNumber < 5) href = `${base}read/action-${actNumber + 1}.html`;
      else if (event.key === 'ArrowLeft' && actNumber > 1) href = `${base}read/action-${actNumber - 1}.html`;
      if (href) { storeState(state); window.location.href = href; }
    }
  });
  on(window, 'scroll', onScroll);
  on(window, 'resize', onScroll);
  on(window, 'pagehide', () => { if (actNumber) computeProgress(); storeState(state); });
  on(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden') { if (actNumber) computeProgress(); storeState(state); } });
  on(window, 'storage', event => { if (event.key !== STORAGE_KEY) return; state = getState(); applyPreferences(state.settings); updateSavedUI(); if (actNumber) updateReadingUI(sceneMode ? sceneEntry(actNumber, sceneNumber)?.percent || 0 : state.progress.acts[actNumber]?.percent || 0); });
  if (actNumber) currentPosition();
  updateSavedUI();
  if (actNumber) {
    updateReadingUI(sceneMode ? sceneEntry(actNumber, sceneNumber)?.percent || 0 : state.progress.acts[actNumber]?.percent || 0);
    const params = new URLSearchParams(window.location.search);
    const restore = () => {
      if (events.signal.aborted) return;
      const fragment = params.get('fragment');
      if (fragment) {
        goToFragment(fragment);
        const query = params.get('find');
        if (query) { const terms = normalize(query).split(' ').filter(Boolean); container.querySelectorAll('.speech').forEach(speech => { if (terms.every(term => normalize(speech.dataset.speaker + ' ' + speech.dataset.fragmentText).includes(term))) speech.classList.add('located'); }); }
      } else if (!window.location.hash && params.get('start') !== '1') {
        const entry = sceneMode ? sceneEntry(actNumber, sceneNumber) : state.progress.acts[actNumber];
        const lastMatches = state.progress.last?.act === actNumber && (!sceneMode || state.progress.last?.scene === sceneNumber) && (sceneMode ? state.progress.last?.mode !== 'act' : state.progress.last?.mode === 'act');
        if (entry && (params.has('resume') || lastMatches) && entry.scroll > 30) window.scrollTo({ top: entry.scroll, behavior: 'instant' });
      }
      computeProgress();
    };
    if (document.fonts?.ready) document.fonts.ready.then(() => setTimeout(restore, 80));
    else setTimeout(restore, 100);
  }
  return () => { events.abort(); clearTimeout(toastTimer); clearTimeout(saveTimer); if (frame) cancelAnimationFrame(frame); storeState(state); document.body.classList.remove('reader-page'); document.body.style.overflow = ''; };
}

if (typeof document !== 'undefined' && !document.getElementById('archive')?.hasAttribute('data-app')) {
  const root = document.getElementById('archive');
  if (root) mountArchive(root);
}
