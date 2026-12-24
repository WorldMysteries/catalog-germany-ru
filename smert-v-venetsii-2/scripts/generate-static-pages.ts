import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { CHAPTERS, CHARACTERS, LOCATIONS, PHILOSOPHY_THEMES, CREATION_HISTORY, BOOK_METADATA } from "../src/data/bookData";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "../public");

if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

function getBaseTemplate(title: string, contentHtml: string, currentUrl: string): string {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} | Томас Манн — Смерть в Венеции</title>
  <meta name="description" content="Томас Манн — «Смерть в Венеции» (Der Tod in Venedig, 1912). Литературное комментированное издание." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;0,7..72,600;1,7..72,400&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-main: #fcfaf6;
      --bg-surface: #f4efe4;
      --bg-elevated: #ede6d6;
      --text-main: #2b241e;
      --text-secondary: #5e5246;
      --text-muted: #827568;
      --border-color: #e4dbc9;
      --accent: #8b2612;
      --accent-soft: rgba(139, 38, 18, 0.08);
      --font-serif: "Cormorant Garamond", Georgia, serif;
      --font-literata: "Literata", "Merriweather", Georgia, serif;
      --font-sans: "Inter", sans-serif;
      --font-display: "Playfair Display", Georgia, serif;
      --base-font-size: 19px;
      --base-line-height: 1.85;
      --max-width: 760px;
    }

    body.theme-sepia {
      --bg-main: #f3e9d7;
      --bg-surface: #e9deca;
      --bg-elevated: #dfd2bc;
      --text-main: #3a2e22;
      --text-secondary: #635240;
      --text-muted: #88745f;
      --border-color: #d6c6ad;
      --accent: #9a3518;
      --accent-soft: rgba(154, 53, 24, 0.1);
    }

    body.theme-night {
      --bg-main: #13161a;
      --bg-surface: #1b1f24;
      --bg-elevated: #242a32;
      --text-main: #e4ded5;
      --text-secondary: #aaa296;
      --text-muted: #7e786f;
      --border-color: #2b323c;
      --accent: #dca368;
      --accent-soft: rgba(220, 163, 104, 0.12);
    }

    body.theme-lido {
      --bg-main: #182022;
      --bg-surface: #222b2e;
      --bg-elevated: #2c373a;
      --text-main: #e2e4dc;
      --text-secondary: #a4aaa0;
      --text-muted: #798175;
      --border-color: #2f3c40;
      --accent: #68b8a0;
      --accent-soft: rgba(104, 184, 160, 0.12);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg-main);
      color: var(--text-main);
      font-family: var(--font-serif);
      font-size: var(--base-font-size);
      line-height: var(--base-line-height);
      transition: background-color 0.25s, color 0.25s;
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
    }

    /* Top progress */
    #progress-bar {
      position: fixed;
      top: 0;
      left: 0;
      height: 3px;
      width: 0%;
      background-color: var(--accent);
      z-index: 100;
      transition: width 0.1s ease-out;
    }

    header.book-nav {
      position: sticky;
      top: 0;
      z-index: 90;
      background: var(--bg-main);
      border-bottom: 1px solid var(--border-color);
      padding: 10px 16px;
      backdrop-filter: blur(8px);
    }

    .header-inner {
      max-width: 1000px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .book-title-link {
      color: var(--accent);
      text-decoration: none;
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 1.15rem;
    }

    .controls-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-ctrl {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      color: var(--text-main);
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 0.8rem;
      cursor: pointer;
      font-family: var(--font-sans);
      transition: all 0.2s;
    }
    .btn-ctrl:hover { border-color: var(--accent); }

    main.book-container {
      max-width: var(--max-width);
      margin: 0 auto;
      padding: 36px 20px 80px;
    }

    .chapter-prehead {
      text-align: center;
      margin-bottom: 32px;
      padding-bottom: 24px;
      border-bottom: 1px solid var(--border-color);
    }

    .ch-badge {
      display: inline-block;
      padding: 3px 12px;
      background: var(--accent-soft);
      color: var(--accent);
      border-radius: 20px;
      font-size: 0.75rem;
      font-family: var(--font-sans);
      text-transform: uppercase;
      font-weight: 600;
      letter-spacing: 1px;
      margin-bottom: 12px;
    }

    h1.ch-title {
      font-family: var(--font-display);
      font-size: 2.2rem;
      line-height: 1.25;
      margin-bottom: 8px;
    }

    .ch-sub {
      font-family: var(--font-literata);
      font-style: italic;
      color: var(--text-secondary);
      font-size: 1.1rem;
      margin-bottom: 14px;
    }

    .ch-meta {
      font-family: var(--font-sans);
      font-size: 0.8rem;
      color: var(--text-muted);
      display: flex;
      justify-content: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .key-quote-box {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 20px;
      margin: 28px 0;
      font-family: var(--font-literata);
    }

    .key-quote-box .q-label {
      font-family: var(--font-sans);
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--accent);
      letter-spacing: 1px;
      margin-bottom: 6px;
    }

    .key-quote-box .q-ru {
      font-size: 1.05rem;
      font-style: italic;
      margin-bottom: 6px;
    }

    .key-quote-box .q-de {
      font-size: 0.8rem;
      color: var(--text-muted);
      font-family: monospace;
    }

    .content-body p {
      margin-bottom: 1.25em;
      text-align: justify;
      text-indent: 1.8em;
    }

    .content-body p.drop-cap::first-letter {
      float: left;
      font-family: var(--font-display);
      font-size: 3.8em;
      line-height: 0.82;
      padding: 4px 12px 2px 0;
      color: var(--accent);
      font-weight: 700;
    }

    .section-break {
      text-align: center;
      padding: 24px 0;
      opacity: 0.4;
      font-size: 1.1rem;
      user-select: none;
    }

    .blockquote-styled {
      margin: 24px 0;
      padding: 12px 20px;
      border-left: 3px solid var(--accent);
      font-style: italic;
      font-family: var(--font-literata);
      background: var(--bg-surface);
      border-radius: 0 8px 8px 0;
    }

    .footnotes-card {
      margin-top: 48px;
      padding-top: 24px;
      border-top: 1px solid var(--border-color);
    }

    .fn-title {
      font-family: var(--font-sans);
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: var(--text-muted);
      margin-bottom: 16px;
    }

    .fn-item {
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 10px;
      font-size: 0.85rem;
      font-family: var(--font-literata);
    }

    .fn-item strong {
      color: var(--accent);
      display: block;
      margin-bottom: 4px;
    }

    .ch-bottom-nav {
      margin-top: 48px;
      padding-top: 24px;
      border-top: 1px solid var(--border-color);
      display: flex;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .nav-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 10px 18px;
      background: var(--bg-surface);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      color: var(--text-main);
      text-decoration: none;
      font-family: var(--font-sans);
      font-size: 0.85rem;
      font-weight: 600;
      transition: all 0.2s;
    }
    .nav-btn:hover { border-color: var(--accent); color: var(--accent); }

    footer.book-footer {
      border-top: 1px solid var(--border-color);
      background: var(--bg-surface);
      padding: 32px 20px;
      text-align: center;
      font-family: var(--font-sans);
      font-size: 0.8rem;
      color: var(--text-muted);
    }

    .footer-links {
      display: flex;
      justify-content: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }

    .footer-links a {
      color: var(--text-main);
      text-decoration: none;
    }
    .footer-links a:hover { color: var(--accent); }
  </style>
</head>
<body id="book-body">
  <div id="progress-bar"></div>

  <header class="book-nav">
    <div class="header-inner">
      <a href="index.html" class="book-title-link">Смерть в Венеции</a>
      <div class="controls-row">
        <button class="btn-ctrl" onclick="adjustFontSize(-1)" title="Уменьшить шрифт">A−</button>
        <button class="btn-ctrl" onclick="adjustFontSize(1)" title="Увеличить шрифт">A+</button>
        <select class="btn-ctrl" onchange="setTheme(this.value)" id="theme-select" title="Тема оформления">
          <option value="paper">Бумага</option>
          <option value="sepia">Сепия</option>
          <option value="night">Ночь</option>
          <option value="lido">Лидо</option>
        </select>
        <button class="btn-ctrl" onclick="toggleVeniceAudio()" id="audio-btn" title="Звуки венецианской лагуны">♫ Лагуна</button>
        <a href="zakladki.html" class="btn-ctrl" style="text-decoration: none;">Закладки</a>
        <a href="index.html" class="btn-ctrl" style="text-decoration: none;">Оглавление</a>
      </div>
    </div>
  </header>

  <main class="book-container">
    ${contentHtml}
  </main>

  <footer class="book-footer">
    <div class="footer-links">
      <a href="index.html">Оглавление</a>
      <a href="glava-1.html">Глава I</a>
      <a href="glava-2.html">Глава II</a>
      <a href="glava-3.html">Глава III</a>
      <a href="glava-4.html">Глава IV</a>
      <a href="glava-5.html">Глава V</a>
      <a href="personazhi.html">Действующие лица</a>
      <a href="mesta.html">Топография</a>
      <a href="analiz.html">Философия</a>
      <a href="o-knige.html">О новелле</a>
      <a href="zakladki.html">Закладки</a>
    </div>
    <p>«Смерть в Венеции» (Der Tod in Venedig) — Томас Манн, 1912.</p>
  </footer>

  <script>
    // Theme & Font persistence
    function setTheme(t) {
      document.body.className = 'theme-' + t;
      localStorage.setItem('death_in_venice_theme', t);
      const sel = document.getElementById('theme-select');
      if (sel) sel.value = t;
    }

    let currentSize = parseInt(localStorage.getItem('death_in_venice_font_px') || '19');
    function adjustFontSize(delta) {
      currentSize = Math.max(15, Math.min(26, currentSize + delta));
      document.documentElement.style.setProperty('--base-font-size', currentSize + 'px');
      localStorage.setItem('death_in_venice_font_px', currentSize);
    }

    // Restore saved settings
    const savedTheme = localStorage.getItem('death_in_venice_theme') || 'paper';
    setTheme(savedTheme);
    document.documentElement.style.setProperty('--base-font-size', currentSize + 'px');

    // Scroll progress bar
    window.addEventListener('scroll', () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total > 0) {
        const pct = (window.scrollY / total) * 100;
        document.getElementById('progress-bar').style.width = pct + '%';
      }
    });

    // Web Audio Lagoon Soundscape
    let audioCtx = null;
    let isAudioPlaying = false;
    let masterGain = null;
    let bellTimer = null;

    function toggleVeniceAudio() {
      const btn = document.getElementById('audio-btn');
      if (isAudioPlaying) {
        if (audioCtx) audioCtx.suspend();
        clearInterval(bellTimer);
        isAudioPlaying = false;
        btn.textContent = '♫ Лагуна';
        btn.style.color = 'inherit';
      } else {
        if (!audioCtx) {
          const AudioC = window.AudioContext || window.webkitAudioContext;
          audioCtx = new AudioC();
          masterGain = audioCtx.createGain();
          masterGain.gain.setValueAtTime(0.2, audioCtx.currentTime);
          masterGain.connect(audioCtx.destination);

          // Water sound
          const bufferSize = audioCtx.sampleRate * 2;
          const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.05;
          }
          const noise = audioCtx.createBufferSource();
          noise.buffer = buffer;
          noise.loop = true;

          const filter = audioCtx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(240, audioCtx.currentTime);

          noise.connect(filter);
          filter.connect(masterGain);
          noise.start();
        }
        audioCtx.resume();
        isAudioPlaying = true;
        btn.textContent = '♫ Играет';
        btn.style.color = 'var(--accent)';
      }
    }
  </script>
</body>
</html>`;
}

// Generate chapter pages
CHAPTERS.forEach((ch, idx) => {
  const prev = idx > 0 ? CHAPTERS[idx - 1] : null;
  const next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;

  const paragraphsHtml = ch.paragraphs
    .map((p) => {
      if (p.isSectionBreak) {
        return `<div class="section-break">❖ ❦ ❖</div><p>${p.text}</p>`;
      }
      if (p.isQuote) {
        return `<div class="blockquote-styled">${p.text}</div>`;
      }
      return `<p class="${p.isDropCap ? "drop-cap" : ""}">${p.text}</p>`;
    })
    .join("\n");

  const footnotesHtml = ch.footnotes.length
    ? `<div class="footnotes-card">
        <div class="fn-title">Примечания и комментарии</div>
        ${ch.footnotes
          .map(
            (fn, fidx) => `
            <div class="fn-item">
              <strong>[${fidx + 1}] ${fn.term}</strong>
              <div>${fn.note}</div>
            </div>`
          )
          .join("")}
      </div>`
    : "";

  const contentHtml = `
    <article>
      <div class="chapter-prehead">
        <div class="ch-badge">Глава ${ch.roman} • Новелла</div>
        <h1 class="ch-title">${ch.title}</h1>
        <div class="ch-sub">${ch.subtitle}</div>
        <div class="ch-meta">
          <span>Время чтения: ~${ch.estimatedMinutes} мин</span>
          <span>•</span>
          <span>${ch.wordCount} слов</span>
          <span>•</span>
          <span>${ch.setting}</span>
        </div>
      </div>

      <div class="key-quote-box">
        <div class="q-label">Ключевой мотив главы</div>
        <div class="q-ru">«${ch.originalQuote.ru}»</div>
        <div class="q-de">— ${ch.originalQuote.de}</div>
      </div>

      <div class="content-body">
        ${paragraphsHtml}
      </div>

      ${footnotesHtml}

      <div class="ch-bottom-nav">
        ${
          prev
            ? `<a href="${prev.url}" class="nav-btn">← Глава ${prev.roman}: ${prev.title}</a>`
            : `<a href="index.html" class="nav-btn">← К оглавлению</a>`
        }
        ${
          next
            ? `<a href="${next.url}" class="nav-btn">Глава ${next.roman}: ${next.title} →</a>`
            : `<a href="analiz.html" class="nav-btn">Философский разбор →</a>`
        }
      </div>
    </article>
  `;

  const html = getBaseTemplate(`Глава ${ch.roman}. ${ch.title}`, contentHtml, ch.url);
  fs.writeFileSync(path.join(publicDir, ch.url), html, "utf-8");
});

// Generate personazhi.html
const charactersHtml = `
  <div class="chapter-prehead">
    <div class="ch-badge">Справочник</div>
    <h1 class="ch-title">Действующие лица</h1>
    <div class="ch-sub">Психологические портреты, мифологические прообразы и скрытый подтекст</div>
  </div>
  <div class="content-body">
    ${CHARACTERS.map(
      (c) => `
      <div style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
        <h2 style="font-family: var(--font-display); color: var(--accent); font-size: 1.5rem; margin-bottom: 4px;">${c.name}</h2>
        <div style="font-family: monospace; font-size: 0.8rem; color: var(--text-muted); margin-bottom: 12px;">${c.originalName} — ${c.role}</div>
        ${c.prototype ? `<p style="font-size: 0.85rem; margin-bottom: 10px;"><strong>Прототип:</strong> ${c.prototype}</p>` : ""}
        <p style="margin-bottom: 12px;">${c.description}</p>
        <div class="blockquote-styled" style="margin: 12px 0 0; font-size: 0.9rem;">
          <strong>Символизм:</strong> ${c.symbolism}
        </div>
      </div>`
    ).join("")}
  </div>
  <div class="ch-bottom-nav">
    <a href="index.html" class="nav-btn">← К оглавлению</a>
    <a href="mesta.html" class="nav-btn">Топография и места →</a>
  </div>
`;
fs.writeFileSync(path.join(publicDir, "personazhi.html"), getBaseTemplate("Действующие лица", charactersHtml, "personazhi.html"), "utf-8");

// Generate mesta.html
const locationsHtml = `
  <div class="chapter-prehead">
    <div class="ch-badge">Топография</div>
    <h1 class="ch-title">Места действия и атмосфера</h1>
    <div class="ch-sub">От Северного кладбища Мюнхена до Grand Hôtel des Bains и чумной лагуны</div>
  </div>
  <div class="content-body">
    ${LOCATIONS.map(
      (l) => `
      <div style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
        <h2 style="font-family: var(--font-display); color: var(--accent); font-size: 1.5rem; margin-bottom: 4px;">${l.name}</h2>
        <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 12px;"><strong>Регион:</strong> ${l.region} • <strong>Атмосфера:</strong> ${l.atmosphere}</div>
        <p style="margin-bottom: 12px;">${l.description}</p>
        <div class="blockquote-styled" style="margin: 12px 0 0; font-size: 0.9rem;">
          <strong>Символический смысл:</strong> ${l.symbolism}
        </div>
      </div>`
    ).join("")}
  </div>
  <div class="ch-bottom-nav">
    <a href="personazhi.html" class="nav-btn">← Действующие лица</a>
    <a href="analiz.html" class="nav-btn">Философский разбор →</a>
  </div>
`;
fs.writeFileSync(path.join(publicDir, "mesta.html"), getBaseTemplate("Топография и места", locationsHtml, "mesta.html"), "utf-8");

// Generate analiz.html
const philosophyHtml = `
  <div class="chapter-prehead">
    <div class="ch-badge">Поэтика</div>
    <h1 class="ch-title">Философский комментарий</h1>
    <div class="ch-sub">Платон, Ницше, эстетика гибели и азиатская холера</div>
  </div>
  <div class="content-body">
    ${PHILOSOPHY_THEMES.map(
      (t) => `
      <div style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
        <div style="font-family: monospace; font-size: 0.8rem; color: var(--text-muted);">${t.germanTerm}</div>
        <h2 style="font-family: var(--font-display); color: var(--accent); font-size: 1.5rem; margin: 4px 0 12px;">${t.title}</h2>
        <div class="blockquote-styled">${t.epigraph}</div>
        ${t.content.map((p) => `<p>${p}</p>`).join("")}
      </div>`
    ).join("")}
  </div>
  <div class="ch-bottom-nav">
    <a href="mesta.html" class="nav-btn">← Топография</a>
    <a href="o-knige.html" class="nav-btn">История создания →</a>
  </div>
`;
fs.writeFileSync(path.join(publicDir, "analiz.html"), getBaseTemplate("Философский комментарий", philosophyHtml, "analiz.html"), "utf-8");

// Generate o-knige.html
const aboutHtml = `
  <div class="chapter-prehead">
    <div class="ch-badge">История текста</div>
    <h1 class="ch-title">${CREATION_HISTORY.title}</h1>
    <div class="ch-sub">${CREATION_HISTORY.summary}</div>
  </div>
  <div class="content-body">
    ${CREATION_HISTORY.sections.map(
      (s, idx) => `
      <div style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; margin-bottom: 20px;">
        <h2 style="font-family: var(--font-display); color: var(--accent); font-size: 1.3rem; margin-bottom: 8px;">0${idx + 1}. ${s.heading}</h2>
        <p>${s.text}</p>
      </div>`
    ).join("")}
  </div>
  <div class="ch-bottom-nav">
    <a href="analiz.html" class="nav-btn">← Философский разбор</a>
    <a href="glava-1.html" class="nav-btn">Начать чтение (Глава I) →</a>
  </div>
`;
fs.writeFileSync(path.join(publicDir, "o-knige.html"), getBaseTemplate("История создания", aboutHtml, "o-knige.html"), "utf-8");

// Generate zakladki.html
const bookmarksHtml = `
  <div class="chapter-prehead">
    <div class="ch-badge">Заметки</div>
    <h1 class="ch-title">Закладки и избранные цитаты</h1>
    <div class="ch-sub">Фрагменты текста, сохраненные вами во время чтения</div>
  </div>
  <div class="content-body" id="bookmarks-container">
    <p style="text-align: center; opacity: 0.7;">Загрузка сохраненных закладок из памяти браузера...</p>
  </div>
  <script>
    document.addEventListener('DOMContentLoaded', () => {
      const container = document.getElementById('bookmarks-container');
      try {
        const list = JSON.parse(localStorage.getItem('death_in_venice_bookmarks') || '[]');
        if (!list.length) {
          container.innerHTML = '<div style="text-align: center; padding: 40px; background: var(--bg-surface); border-radius: 12px;"><p>Закладок пока нет. Во время чтения сохраняйте цитаты кнопкой сохранения.</p><br><a href="glava-1.html" class="nav-btn">Начать чтение</a></div>';
        } else {
          container.innerHTML = list.map(b => \`
            <div style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 12px; padding: 20px; margin-bottom: 16px;">
              <div style="display: flex; justify-content: space-between; font-size: 0.8rem; opacity: 0.7; margin-bottom: 8px;">
                <strong>\${b.chapterTitle}</strong>
                <span>\${new Date(b.timestamp).toLocaleDateString('ru-RU')}</span>
              </div>
              <blockquote style="font-style: italic; font-family: var(--font-literata); margin-bottom: 12px;">«\${b.quote}»</blockquote>
              <a href="\${b.url}" style="color: var(--accent); font-size: 0.85rem; font-weight: 600; text-decoration: none;">Перейти к главе →</a>
            </div>
          \`).join('');
        }
      } catch (e) {
        container.innerHTML = '<p>Не удалось загрузить закладки.</p>';
      }
    });
  </script>
  <div class="ch-bottom-nav">
    <a href="index.html" class="nav-btn">← К оглавлению</a>
    <a href="glava-1.html" class="nav-btn">К чтению новеллы →</a>
  </div>
`;
fs.writeFileSync(path.join(publicDir, "zakladki.html"), getBaseTemplate("Закладки и цитаты", bookmarksHtml, "zakladki.html"), "utf-8");

console.log("Static HTML pages generated successfully in public/");
