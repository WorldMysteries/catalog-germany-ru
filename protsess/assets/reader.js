(() => {
  'use strict';

  const KEY = 'kafka-process-reader-v1';
  const CHAPTER_COUNT = 10;
  const body = document.body;
  const file = body.dataset.file || location.pathname.split('/').pop() || 'index.html';
  const root = body.dataset.root || (file.startsWith('chapter-') ? '..' : '.');

  const chapters = [
    { n: 1, file: 'chapter-01.html', short: 'Арест', title: 'Арест. Разговор с фрау Грубах, затем с фройляйн Бюрстнер', place: 'Квартира Йозефа К.', minutes: 16 },
    { n: 2, file: 'chapter-02.html', short: 'Первое следствие', title: 'Первое следствие начинается', place: 'Чердачный зал', minutes: 15 },
    { n: 3, file: 'chapter-03.html', short: 'Пустой зал и канцелярии', title: 'В пустом зале заседаний. Студент. Канцелярии', place: 'Судебный чердак', minutes: 18 },
    { n: 4, file: 'chapter-04.html', short: 'Подруга Бюрстнер', title: 'Подруга фройляйн Бюрстнер', place: 'Пансион и столовая', minutes: 12 },
    { n: 5, file: 'chapter-05.html', short: 'Экзекутор', title: 'Экзекутор', place: 'Кладовка в банке', minutes: 12 },
    { n: 6, file: 'chapter-06.html', short: 'Дядя и Лени', title: 'Дядя. Лени', place: 'Контора адвоката Хульда', minutes: 15 },
    { n: 7, file: 'chapter-07.html', short: 'Адвокат, фабрикант, художник', title: 'Адвокат. Фабрикант. Художник', place: 'Банк, мастерская Титорелли', minutes: 22 },
    { n: 8, file: 'chapter-08.html', short: 'Блок и отказ адвокату', title: 'Коммерсант Блок. Отказ адвокату', place: 'Дом Хульда', minutes: 17 },
    { n: 9, file: 'chapter-09.html', short: 'В соборе', title: 'В соборе. Притча «У врат закона»', place: 'Кафедральный собор', minutes: 16 },
    { n: 10, file: 'chapter-10.html', short: 'Конец', title: 'Конец', place: 'Окраина, каменоломня', minutes: 10 }
  ];

  const extraLinks = [
    { file: 'heroes.html', title: 'Герои и отношения' },
    { file: 'context.html', title: 'Контекст, символы и история' },
    { file: 'about.html', title: 'Об этом издании' }
  ];

  const defaults = { theme: 'paper', size: 19, font: 'serif', read: {}, bookmark: null, last: 'chapter-01.html' };
  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return { ...defaults, ...parsed, read: { ...(parsed.read || {}) } };
    } catch (_) {
      return { ...defaults, read: {} };
    }
  }

  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  }

  function u(name) {
    return root === '.' ? name : `${root}/${name}`;
  }

  function chapterByFile(name) {
    return chapters.find(c => c.file === name);
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  if (/^chapter-\d+\.html$/.test(file)) {
    state.last = file;
    saveState();
  }

  const overlayHost = document.createElement('div');
  overlayHost.innerHTML = `
    <div class="drawer-backdrop" id="drawerBackdrop" hidden></div>
    <aside class="drawer drawer-left" id="tocDrawer" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="tocHeading">
      <div class="drawer-head">
        <div>
          <span class="setting-label">Лабиринт романа</span>
          <h2 id="tocHeading">Содержание</h2>
        </div>
        <button class="icon-btn" type="button" data-close-drawer aria-label="Закрыть содержание">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"></path></svg>
        </button>
      </div>
      <div class="drawer-body">
        <input class="toc-filter" id="tocFilter" type="search" placeholder="Найти главу или тему…" aria-label="Фильтр глав">
        <ol class="toc-list" id="tocList"></ol>
        <nav class="toc-extra" id="tocExtra" aria-label="Дополнительные разделы"></nav>
      </div>
    </aside>

    <aside class="drawer drawer-right" id="settingsDrawer" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="settingsHeading">
      <div class="drawer-head">
        <div>
          <span class="setting-label">Комфорт чтения</span>
          <h2 id="settingsHeading">Настройки</h2>
        </div>
        <button class="icon-btn" type="button" data-close-drawer aria-label="Закрыть настройки">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"></path></svg>
        </button>
      </div>
      <div class="drawer-body">
        <div class="setting-group">
          <span class="setting-label">Оформление страницы</span>
          <div class="segmented" role="group" aria-label="Тема оформления">
            <button type="button" data-setting="theme" data-value="paper">День</button>
            <button type="button" data-setting="theme" data-value="sepia">Сепия</button>
            <button type="button" data-setting="theme" data-value="dark">Ночь</button>
          </div>
        </div>
        <div class="setting-group">
          <span class="setting-label">Шрифт</span>
          <div class="segmented" role="group" aria-label="Шрифт текста">
            <button type="button" data-setting="font" data-value="serif">С засечками</button>
            <button type="button" data-setting="font" data-value="sans">Без засечек</button>
          </div>
        </div>
        <div class="setting-group">
          <span class="setting-label">Размер текста</span>
          <div class="font-size-row">
            <button class="icon-btn" type="button" data-setting="size" data-value="dec" aria-label="Уменьшить шрифт">А−</button>
            <span class="font-size-value" id="fontSizeValue">19 px</span>
            <button class="icon-btn" type="button" data-setting="size" data-value="inc" aria-label="Увеличить шрифт">А+</button>
          </div>
        </div>
        <div class="setting-group">
          <button class="btn btn-secondary btn-block" id="bookmarkToggle" type="button">Добавить закладку</button>
          <p class="setting-note" id="bookmarkHint">Закладка и отметки о прочитанных главах хранятся только в этом браузере.</p>
        </div>
        <div class="setting-group">
          <button class="btn btn-ghost btn-block" id="readToggle" type="button">Отметить главу прочитанной</button>
          <button class="btn btn-ghost btn-block" id="resetProgress" type="button" style="margin-top:10px">Сбросить локальный прогресс</button>
          <p class="setting-note">Клавиши ← и → листают главы, когда курсор не находится в поле поиска.</p>
        </div>
      </div>
    </aside>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  `;
  document.body.insertAdjacentHTML('beforeend', overlayHost.innerHTML);

  const backdrop = document.getElementById('drawerBackdrop');
  const tocDrawer = document.getElementById('tocDrawer');
  const settingsDrawer = document.getElementById('settingsDrawer');
  const tocList = document.getElementById('tocList');
  const tocExtra = document.getElementById('tocExtra');
  const tocFilter = document.getElementById('tocFilter');
  const fontSizeValue = document.getElementById('fontSizeValue');
  const bookmarkToggle = document.getElementById('bookmarkToggle');
  const bookmarkHint = document.getElementById('bookmarkHint');
  const readToggle = document.getElementById('readToggle');
  const resetProgress = document.getElementById('resetProgress');
  const toastEl = document.getElementById('toast');
  const progressBar = document.getElementById('progressBar');

  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add('show');
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function renderToc(filter = '') {
    const query = filter.trim().toLowerCase();
    const visible = chapters.filter(c => {
      if (!query) return true;
      return [c.title, c.short, c.place, String(c.n)].join(' ').toLowerCase().includes(query);
    });

    tocList.innerHTML = visible.map(c => `
      <li>
        <a href="${u(c.file)}" class="${file === c.file ? 'active' : ''}" ${file === c.file ? 'aria-current="page"' : ''}>
          <span class="toc-num">${String(c.n).padStart(2, '0')}</span>
          <span>
            <span class="toc-title">${escapeHTML(c.short)}</span>
            <span class="toc-sub">${escapeHTML(c.title)}</span>
          </span>
          <span class="toc-time">${c.minutes} мин</span>
        </a>
      </li>
    `).join('') || '<li class="setting-note">Ничего не найдено. Попробуйте слово «суд», «дверь» или «художник».</li>';

    tocExtra.innerHTML = extraLinks.map(l => `<a href="${u(l.file)}">${l.title}</a>`).join('');
  }

  function openDrawer(name) {
    const drawer = name === 'toc' ? tocDrawer : settingsDrawer;
    closeDrawers(false);
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add('show'));
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    body.classList.add('drawer-open');
    const closeBtn = drawer.querySelector('[data-close-drawer]');
    if (closeBtn) setTimeout(() => closeBtn.focus(), 120);
    if (name === 'toc') setTimeout(() => tocFilter.focus(), 250);
  }

  function closeDrawers(restoreFocus = true) {
    [tocDrawer, settingsDrawer].forEach(drawer => {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
    });
    backdrop.classList.remove('show');
    setTimeout(() => { backdrop.hidden = true; }, 240);
    body.classList.remove('drawer-open');
    if (restoreFocus) {
      const trigger = document.querySelector(`[data-drawer="${tocDrawer.classList.contains('open') ? 'toc' : 'settings'}"]`);
      if (trigger) trigger.focus();
    }
  }

  document.addEventListener('click', event => {
    const hashLink = event.target.closest('a[href^="#"]');
    if (hashLink) {
      const id = hashLink.getAttribute('href').slice(1);
      const target = id ? document.getElementById(id) : null;
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        try { history.replaceState(null, '', `#${id}`); } catch (_) {}
        target.focus?.({ preventScroll: true });
      }
      return;
    }

    const opener = event.target.closest('[data-drawer]');
    if (opener) {
      event.preventDefault();
      openDrawer(opener.dataset.drawer);
      return;
    }
    if (event.target.closest('[data-close-drawer]')) {
      closeDrawers();
      return;
    }
    if (event.target === backdrop) closeDrawers();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && body.classList.contains('drawer-open')) closeDrawers();

    const tag = (event.target.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag) || event.target.isContentEditable || event.altKey || event.ctrlKey || event.metaKey) return;

    const chapterNumber = Number(body.dataset.chapter);
    if (!chapterNumber) return;
    if (event.key === 'ArrowLeft' && chapterNumber > 1) {
      location.href = u(`chapter-${String(chapterNumber - 1).padStart(2, '0')}.html`);
    }
    if (event.key === 'ArrowRight' && chapterNumber < CHAPTER_COUNT) {
      location.href = u(`chapter-${String(chapterNumber + 1).padStart(2, '0')}.html`);
    }
  });

  tocFilter.addEventListener('input', event => renderToc(event.target.value));

  function applyState() {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.font = state.font;
    document.documentElement.style.setProperty('--reader-size', `${state.size}px`);
    fontSizeValue.textContent = `${state.size} px`;

    document.querySelectorAll('[data-setting="theme"]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.value === state.theme));
    });
    document.querySelectorAll('[data-setting="font"]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.value === state.font));
    });

    const currentChapter = chapterByFile(file);
    const bookmarked = state.bookmark === file;
    bookmarkToggle.setAttribute('aria-pressed', String(bookmarked));
    bookmarkToggle.textContent = bookmarked ? 'Закладка установлена' : 'Добавить закладку';

    if (state.bookmark && state.bookmark !== file) {
      const bm = chapterByFile(state.bookmark);
      bookmarkHint.textContent = bm ? `Сохранённая закладка: «${bm.short}».` : 'Закладка сохранена на другой странице.';
    } else if (bookmarked) {
      bookmarkHint.textContent = 'Эта страница отмечена. Откройте издание позже — кнопка «Продолжить» вернёт вас сюда.';
    } else {
      bookmarkHint.textContent = 'Закладка и отметки о прочитанных главах хранятся только в этом браузере.';
    }

    const isRead = Boolean(state.read[file]);
    readToggle.setAttribute('aria-pressed', String(isRead));
    readToggle.textContent = isRead ? 'Глава отмечена прочитанной' : 'Отметить главу прочитанной';

    updateHomeProgress();
    renderToc(tocFilter.value);
  }

  document.querySelectorAll('[data-setting]').forEach(btn => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.setting;
      const value = btn.dataset.value;
      if (kind === 'theme') state.theme = value;
      if (kind === 'font') state.font = value;
      if (kind === 'size') {
        state.size = Math.min(24, Math.max(16, state.size + (value === 'inc' ? 1 : -1)));
      }
      saveState();
      applyState();
    });
  });

  bookmarkToggle.addEventListener('click', () => {
    if (state.bookmark === file) {
      state.bookmark = null;
      toast('Закладка снята');
    } else {
      state.bookmark = file;
      state.last = /^chapter-/.test(file) ? file : state.last;
      toast('Закладка сохранена в этом браузере');
    }
    saveState();
    applyState();
  });

  readToggle.addEventListener('click', () => {
    state.read[file] = !state.read[file];
    saveState();
    applyState();
    toast(state.read[file] ? 'Глава отмечена прочитанной' : 'Отметка о прочтении снята');
  });

  resetProgress.addEventListener('click', () => {
    const ok = window.confirm('Очистить закладку, отметки и настройки чтения, сохранённые в этом браузере?');
    if (!ok) return;
    state = { ...defaults, read: {} };
    saveState();
    applyState();
    toast('Локальный прогресс очищен');
  });

  function updateHomeProgress() {
    const readFiles = Object.keys(state.read).filter(f => state.read[f] && chapterByFile(f));
    const count = readFiles.length;
    const percent = Math.round((count / CHAPTER_COUNT) * 100);

    document.querySelectorAll('[data-read-count]').forEach(el => { el.textContent = String(count); });
    document.querySelectorAll('[data-progress-percent]').forEach(el => { el.textContent = `${percent}%`; });
    document.querySelectorAll('[data-progress-width]').forEach(el => { el.style.width = `${percent}%`; });
    document.querySelectorAll('[data-chapter-card]').forEach(card => {
      card.classList.toggle('is-read', Boolean(state.read[card.dataset.file]));
    });

    const continueLink = document.querySelector('[data-continue]');
    if (continueLink) {
      const target = state.bookmark || state.last || 'chapter-01.html';
      const targetChapter = chapterByFile(target);
      continueLink.href = u(target);
      const title = continueLink.querySelector('[data-continue-title]');
      const meta = continueLink.querySelector('[data-continue-meta]');
      if (title) title.textContent = targetChapter ? `Продолжить: ${targetChapter.short}` : 'Продолжить чтение';
      if (meta) meta.textContent = state.bookmark ? 'Откроется сохранённая закладка' : `Последняя открытая глава · ${percent}% романа отмечено`;
    }
  }

  function updateScrollProgress() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progressBar) progressBar.style.width = `${progress * 100}%`;

    const chapterNumber = Number(body.dataset.chapter);
    if (chapterNumber && progress > 0.91 && !state.read[file]) {
      state.read[file] = true;
      saveState();
      applyState();
      toast('Вы дочитали главу — она отмечена');
    }
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      updateScrollProgress();
      scrollTicking = false;
    });
  }, { passive: true });

  renderToc();
  applyState();
  updateScrollProgress();
})();
