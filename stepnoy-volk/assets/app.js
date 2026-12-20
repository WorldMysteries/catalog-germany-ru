/* ============================================================
   STEPPENWOLF — читальный движок (чистый JS, без зависимостей)
   ============================================================ */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const RM = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const PAGES = ["index.html","roman.html","chitat.html","personazhi.html","temy.html","citaty.html","hronologiya.html","kontekst.html"];

  /* ---------- 1. ТЕМЫ ---------- */
  const THEMES = ["nocturne", "paper", "moonlight"];
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    store.set("sw-theme", t);
    $$("[data-theme-set]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themeSet === t)));
    window.dispatchEvent(new CustomEvent("sw:theme", { detail: t }));
  }
  function initTheme() {
    if (!THEMES.includes(document.documentElement.dataset.theme)) applyTheme(store.get("sw-theme", "nocturne"));
    else {
      const saved = store.get("sw-theme", null);
      if (saved && saved !== document.documentElement.dataset.theme) applyTheme(saved);
      else $$("[data-theme-set]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themeSet === document.documentElement.dataset.theme)));
    }
    $$("[data-theme-set]").forEach(b => b.addEventListener("click", () => { applyTheme(b.dataset.themeSet); toast("Режим: " + b.dataset.themeSet); }));
  }

  /* ---------- 2. МОБИЛЬНАЯ НАВИГАЦИЯ ---------- */
  function initNav() {
    const burger = $(".burger"), nav = $("nav.main");
    if (burger && nav) burger.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
    });
  }

  /* ---------- 3. ПРОГРЕСС + ПАРАЛЛАКС ЛУНЫ ---------- */
  function initProgress() {
    const bar = $("#bar"), pctEl = $("[data-read-pct]");
    const moon = $(".ambient .moon");
    const page = location.pathname.split("/").pop() || "index.html";
    let raf = 0, lastSave = 0;
    const doc = () => document.documentElement;
    function frame() {
      raf = 0;
      const d = doc();
      const max = d.scrollHeight - d.clientHeight;
      const p = max > 0 ? Math.min(1, d.scrollTop / max) : 0;
      if (bar) bar.style.width = (p * 100).toFixed(2) + "%";
      if (pctEl) { pctEl.textContent = Math.round(p * 100) + "% прочитано"; }
      if (moon && !RM) moon.style.setProperty("--moon-y", (p * 14).toFixed(2) + "vh");
      const art = $("article.prose");
      if (art) {
        const r = art.getBoundingClientRect();
        const total = r.height - window.innerHeight * .5;
        const done = Math.max(0, Math.min(1, (-r.top + window.innerHeight * .5) / (total || 1)));
        const seg = $("[data-article-pct]");
        if (seg) seg.textContent = Math.round(done * 100) + "%";
        const now = Date.now();
        if (now - lastSave > 600) { lastSave = now; store.set("sw-pos:" + page, done); }
        const marker = $("[data-resume-marker]");
        if (marker) { marker.style.top = (done * 100) + "%"; marker.classList.toggle("hide", done > .985); }
      }
    }
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(frame); }, { passive: true });
    addEventListener("resize", () => { if (!raf) raf = requestAnimationFrame(frame); });
    frame();
  }

  /* ---------- 4. ФОН: ЗВЁЗДЫ ---------- */
  function initStars() {
    const box = $(".ambient .stars");
    if (!box || RM) return;
    const n = 46;
    let html = "";
    for (let i = 0; i < n; i++) {
      const x = (Math.random() * 100).toFixed(2), y = (Math.random() * 100).toFixed(2);
      const d = (Math.random() * 5).toFixed(2), s = (.6 + Math.random() * 1.8).toFixed(2);
      html += `<i style="left:${x}%;top:${y}%;animation-delay:${d}s;transform:scale(${s})"></i>`;
    }
    box.innerHTML = html;
  }

  /* ---------- 5. ОГЛАВЛЕНИЕ ---------- */
  function initToc() {
    const host = $("[data-toc]"), art = $("article.prose");
    const words = (art || $("main") || document.body).textContent.trim().split(/\s+/).length;
    const mins = Math.max(1, Math.round(words / 165));
    $$("[data-words]").forEach(m => m.textContent = words.toLocaleString("ru-RU") + " слов");
    $$("[data-mins]").forEach(m => m.textContent = "≈ " + mins + " мин");
    $$(".reading-estimate").forEach(e => e.textContent = `${words.toLocaleString("ru-RU")} слов · ≈ ${mins} мин`);
    if (!host || !art) return;
    const heads = $$("section[data-title] > h2", art);
    if (!heads.length) return;
    const list = document.createElement("ol");
    const meter = $(".meter", host);
    if (meter) host.insertBefore(list, meter); else host.appendChild(list);
    heads.forEach((h, i) => {
      const sec = h.closest("section");
      if (!sec.id) sec.id = "sec-" + (i + 1);
      const li = document.createElement("li");
      li.innerHTML = `<a href="#${sec.id}"><span>${sec.dataset.title}</span></a>`;
      list.appendChild(li);
    });
    const links = $$("a", list);
    const tgl = $(".toc-toggle");
    if (tgl) tgl.addEventListener("click", () => {
      const hidden = list.style.display === "none";
      list.style.display = hidden ? "" : "none";
      tgl.textContent = hidden ? "Скрыть содержание" : "Показать содержание";
    });
    if (window.innerWidth <= 1020) list.style.display = "none";
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) {
          links.forEach(l => l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id));
        }
      });
    }, { rootMargin: "-25% 0px -62% 0px", threshold: 0 });
    heads.forEach(h => io.observe(h.closest("section")));
    if (location.hash) {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) setTimeout(() => target.scrollIntoView({ block: "start", behavior: RM ? "auto" : "smooth" }), 80);
    }
  }

  /* ---------- 6. НАСТРОЙКИ ЧТЕНИЯ ---------- */
  const SIZES = [1.02, 1.09, 1.16, 1.24, 1.34];
  const MEASURES = { narrow: "narrow-measure", normal: "", wide: "wide-measure" };
  function initReader() {
    const art = $("article.prose");
    if (!art) return;
    const pref = store.get("sw-read", { size: 2, measure: "normal", lead: 0 });
    function apply() {
      art.style.setProperty("--read-size", SIZES[pref.size] + "rem");
      art.classList.remove("narrow-measure", "wide-measure");
      if (MEASURES[pref.measure]) art.classList.add(MEASURES[pref.measure]);
      const lead = [1.68, 1.78, 1.92][pref.lead];
      art.style.setProperty("--read-leading", lead);
      $$("[data-size-out]").forEach(o => o.textContent = Math.round(SIZES[pref.size] * 100) + "%");
      $$("[data-measure]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.measure === pref.measure)));
      $$("[data-lead]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lead == pref.lead)));
      $$("[data-size]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.size > 0 ? pref.size >= 3 : pref.size <= 1)));
      store.set("sw-read", pref);
    }
    $$("[data-size]").forEach(b => b.addEventListener("click", () => {
      pref.size = Math.max(0, Math.min(SIZES.length - 1, pref.size + Number(b.dataset.size))); apply();
      toast("Кегль: " + Math.round(SIZES[pref.size] * 100) + "%");
    }));
    $$("[data-measure]").forEach(b => b.addEventListener("click", () => { pref.measure = b.dataset.measure; apply(); toast("Ширина строки изменена"); }));
    $$("[data-lead]").forEach(b => b.addEventListener("click", () => { pref.lead = Number(b.dataset.lead); apply(); }));
    addEventListener("keydown", e => {
      if (e.target.matches("input,textarea")) return;
      if (e.key === "]") { pref.size = Math.min(SIZES.length - 1, pref.size + 1); apply(); toast("Кегль: " + Math.round(SIZES[pref.size] * 100) + "%"); }
      if (e.key === "[") { pref.size = Math.max(0, pref.size - 1); apply(); toast("Кегль: " + Math.round(SIZES[pref.size] * 100) + "%"); }
    });
    apply();

    /* печать / PDF */
    const bar = $(".reader-bar .row");
    if (bar && !bar.querySelector("[data-print]")) {
      const pb = document.createElement("button");
      pb.className = "chip"; pb.setAttribute("data-print", ""); pb.textContent = "печать / pdf";
      pb.title = "Сохранить раздел в PDF или на бумаге";
      pb.addEventListener("click", () => window.print());
      bar.appendChild(pb);
    }

    /* возврат к месту чтения */
    const key = "sw-pos:" + location.pathname.split("/").pop();
    const saved = store.get(key, 0);
    const restore = $("[data-restore]");
    if (restore && saved > .04 && saved < .97) {
      restore.hidden = false;
      $("[data-restore-pct]", restore).textContent = Math.round(saved * 100) + "%";
      restore.addEventListener("click", () => {
        const r = art.getBoundingClientRect();
        const total = r.height - window.innerHeight * .5;
        window.scrollTo({ top: r.top + window.scrollY + total * saved - window.innerHeight * .3, behavior: RM ? "auto" : "smooth" });
        restore.hidden = true;
      });
    }
  }

  /* ---------- 7. СНОСКИ ---------- */
  function initNotes() {
    const refs = $$("sup.n[data-note]");
    if (!refs.length) return;
    let pop = $("#popover");
    if (!pop) { pop = document.createElement("div"); pop.id = "popover"; document.body.appendChild(pop); }
    let hideTimer;
    function show(el) {
      clearTimeout(hideTimer);
      pop.innerHTML = `<b>${el.dataset.ntitle || "Примечание"}</b>${el.dataset.note}`;
      pop.classList.add("on");
      const r = el.getBoundingClientRect();
      const pw = pop.offsetWidth, ph = pop.offsetHeight;
      let left = Math.min(window.innerWidth - pw - 12, Math.max(12, r.left - pw / 2));
      let top = r.bottom + 10;
      if (top + ph > window.innerHeight - 10) top = r.top - ph - 10;
      pop.style.left = left + "px"; pop.style.top = top + "px";
    }
    function hide() { hideTimer = setTimeout(() => pop.classList.remove("on"), 220); }
    refs.forEach(el => {
      el.tabIndex = 0;
      el.addEventListener("mouseenter", () => show(el));
      el.addEventListener("mouseleave", hide);
      el.addEventListener("focus", () => show(el));
      el.addEventListener("blur", hide);
      el.addEventListener("click", e => { e.preventDefault(); show(el); });
      pop.addEventListener("mouseenter", () => clearTimeout(hideTimer));
      pop.addEventListener("mouseleave", hide);
    });
  }

  /* ---------- 8. ПОЯВЛЕНИЕ ПРИ ПРОКРУТКЕ ---------- */
  function initReveal() {
    const els = $$(".rv");
    if (!els.length || RM) { els.forEach(e => e.classList.add("in")); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    els.forEach(e => io.observe(e));
  }

  /* ---------- 9. СЛЕД: КАКИЕ РАЗДЕЛЫ ОТКРЫТЫ ---------- */
  function initVisited() {
    const here = location.pathname.split("/").pop() || "index.html";
    const v = store.get("sw-visited", []);
    if (!v.includes(here)) { v.push(here); store.set("sw-visited", v); }
    $$("[data-visited-count]").forEach(el => el.textContent = Math.min(v.length, PAGES.length));
    $$("[data-gate]").forEach(a => { if (v.includes(a.dataset.gate)) a.classList.add("read-mark"); });
  }

  /* ---------- 10. КОПИРОВАНИЕ + ЧИПЫ + ПОИСК ---------- */
  function copy(text, msg) {
    const done = () => toast(msg || "Скопировано");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => fallback(text, done));
    else fallback(text, done);
  }
  function fallback(text, cb) {
    const ta = document.createElement("textarea"); ta.value = text;
    ta.style.cssText = "position:fixed;top:-100px"; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); cb(); } catch (e) {} ta.remove();
  }
  function initCopy() {
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-copy]");
      if (!b) return;
      e.preventDefault();
      const src = b.closest("[data-quote]") || b.parentElement;
      const q = $("[data-quote-text]", src) || $("q, p", src);
      if (q) copy(q.textContent.trim());
    });
  }

  /* ---------- 11. ЦИТАТНИК: ФИЛЬТРЫ + ПОИСК + ПЕРЕМЕШКА ---------- */
  function initQuotes() {
    const grid = $("[data-quote-grid]");
    if (!grid) return;
    const cards = $$("[data-tags]", grid);
    let tag = "все", q = "";
    function paint() {
      cards.forEach(c => {
        const tags = (c.dataset.tags || "").split(",");
        const okTag = tag === "все" || tags.includes(tag);
        const okQ = !q || c.textContent.toLowerCase().includes(q);
        const show = okTag && okQ;
        c.style.display = show ? "" : "none";
        if (show && !RM && c.animate) { c.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.22,.61,.36,1)" }); }
      });
      const out = $("[data-quote-count]");
      if (out) out.textContent = cards.filter(c => c.style.display !== "none").length;
    }
    $$("[data-filter]").forEach(b => b.addEventListener("click", () => {
      tag = b.dataset.filter;
      $$("[data-filter]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      paint();
    }));
    const inp = $("[data-quote-search]");
    if (inp) inp.addEventListener("input", () => { q = inp.value.trim().toLowerCase(); paint(); });
    const shuf = $("[data-shuffle]");
    if (shuf) shuf.addEventListener("click", () => {
      const wrap = shuf.closest("[data-shuffle-wrap]") || grid;
      const pool = $$("[data-shuffle-pool] > *", wrap);
      if (!pool.length) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const host = $("[data-shuffle-out]", wrap);
      if (host) {
        host.innerHTML = pick.innerHTML;
        host.classList.remove("pulse"); void host.offsetWidth; host.classList.add("pulse");
      }
    });
    paint();
  }

  /* ---------- 12. ФИЛЬТР СЛОВАРЯ ---------- */
  function initGlossary() {
    const box = $("[data-glossary]");
    if (!box) return;
    const items = $$("[data-g-lossary-item]", box).length ? $$("[data-g-lossary-item]", box) : $$("[data-term]", box);
    const inp = $("[data-glossary-search]");
    if (!inp) return;
    inp.addEventListener("input", () => {
      const v = inp.value.trim().toLowerCase();
      items.forEach(it => { it.style.display = !v || it.textContent.toLowerCase().includes(v) ? "" : "none"; });
      const out = $("[data-glossary-count]");
      if (out) out.textContent = items.filter(i => i.style.display !== "none").length;
    });
  }

  /* ---------- 13. ЛУНА: ФАЗА ---------- */
  function moonPhase(d) {
    const lp = 2551442.8; // лунный цикл, сек
    const new_moon = new Date(1970, 0, 7, 20, 35, 0).getTime();
    const phase = ((d.getTime() - new_moon) / 1000) % lp;
    const days = (phase / 86400000 * 1000) / 1000;
    const age = phase / 86400;
    const illum = (1 - Math.cos(2 * Math.PI * (age / 29.53))) / 2;
    const names = ["новолуние", "молодая луна", "первая четверть", "растущая", "полнолуние", "убывающая", "последняя четверть", "старая луна"];
    const idx = Math.floor(((age / 29.53) * 8) + .5) % 8;
    return { illum: Math.round(illum * 100), age: age.toFixed(1), name: names[idx] };
  }
  function initMoon() {
    const out = $("[data-moon]");
    if (!out) return;
    const m = moonPhase(new Date());
    out.innerHTML = `<span class="label">Луна над Цюрихом сейчас</span>
      <b>${m.name}</b> · освещённость <b>${m.illum}%</b> · возраст <b>${m.age} сут</b>`;
    const dial = $("[data-moon-dial]");
    if (dial) {
      const c = 2 * Math.PI * 26;
      dial.style.strokeDasharray = `${(c * m.illum / 100).toFixed(1)} ${c.toFixed(1)}`;
    }
  }

  /* ---------- 14. ГРАФИКИ (Chart.js) ---------- */
  function css(name, fb) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb; }
  const charts = [];
  function initCharts() {
    const boxes = $$("canvas[data-chart]");
    if (!boxes.length) return;
    const run = () => {
      if (!window.Chart) { setTimeout(run, 260); return; }
      boxes.forEach(cv => {
        if (cv.dataset.built) return;
        cv.dataset.built = "1";
        let cfg; try { cfg = JSON.parse(cv.dataset.chart); } catch (e) { return; }
        const ink = css("--ink", "#e9e3d6"), line = css("--line", "rgba(150,150,150,.2)");
        const cols = [css("--accent", "#d04a30"), css("--brass", "#cfa64e"), css("--absinthe", "#7ec0a7"), ink, css("--accent-2", "#f0684b")];
        Chart.defaults.font.family = "'Literata', Georgia, serif";
        Chart.defaults.color = ink;
        cfg.data.datasets = JSON.parse(JSON.stringify(JSON.parse(cv.dataset.chart).datasets || "[]")).map((d, i) => Object.assign({
          backgroundColor: d.type === "line" ? "transparent" : cols[i % cols.length] + "cc",
          borderColor: cols[i % cols.length],
          borderWidth: d.type === "line" ? 2 : 1,
          borderRadius: 2,
          tension: .32,
          pointBackgroundColor: cols[i % cols.length],
          pointRadius: 3,
          hoverOffset: 8
        }, d));
        cfg.options = Object.assign({
          responsive: true, maintainAspectRatio: false,
          animation: RM ? false : { duration: 900, easing: "easeOutQuart" },
          plugins: {
            legend: { labels: { color: ink, font: { family: "'Barlow Condensed', sans-serif", size: 13 }, boxWidth: 12 } },
            tooltip: { backgroundColor: css("--panel", "#18242a"), titleColor: ink, bodyColor: ink,
              borderColor: line, borderWidth: 1, padding: 10, displayColors: false }
          },
          scales: {
            x: { ticks: { color: ink, font: { size: 11 } }, grid: { color: line, drawBorder: false } },
            y: { ticks: { color: ink, font: { size: 11 } }, grid: { color: line, drawBorder: false } }
          }
        }, cfg.options || {});
        cv._inst = new Chart(cv.getContext("2d"), cfg);
        charts.push(cv);
      });
    };
    run();
  }
  window.addEventListener("sw:theme", () => {
    if (!window.Chart) return;
    charts.splice(0).forEach(cv => {
      try { cv._inst.destroy(); } catch (e) {}
      cv.removeAttribute("data-built"); cv._inst = null;
    });
    initCharts();
  });

  /* ---------- 15. ТОСТ ---------- */
  let toastTimer;
  function toast(msg) {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 1700);
  }

  /* ---------- 16. ОТРЫВОК ДНЯ ---------- */
  const EXCERPTS = [
    { t: "В степного волка заглядывают два мира", b: "Он был человек и он был волк. Он был мыслитель и зверь, святой и бродяга — и всю жизнь прожил между двумя лунами, не зная, какая из него.", s: "Трактат о степном волке" },
    { t: "Личность — не функция", b: "Душа — это не крепкая форма, а узел из десятков тысяч нитей; каждый поступок — это ставка, в которой участвует целый мир противоположностей.", s: "Трактат, § «о самости»" },
    { t: "Магический ключ", b: "В кармане он носил ключ, которым однажды откроет себе все двери. Ключ назывался бритва, и он знал об этом с утра до ночи.", s: "Трактат, § «магический ключ»" },
    { t: "Только для сумасшедших", b: "На бумажке, подсунутой ему в руки, было нарисовано множество зеркал и стояло: «MAGIC THEATRE. 1927. Только для безумцев. Вход — несколько центов».", s: "Улица, вечер, Цюрих" },
    { t: "Юмор бессмертных", b: "Там, где кончается серьёзность и начинается смех, — не отчаяние, а ясность. Научиться смеяться — единственная учёба, которая не имеет срока.", s: "Финал" },
    { t: "Тысяча часов", b: "В башне звонаря идут тысячи часов, и каждая минута имеет свой голос. Кто слышит их сразу все, тот уже за границами времени.", s: "Трактат, § «о часах»" },
    { t: "Гермина — зеркало", b: "«Я существую лишь потому, что ты меня задумал. Я — твоя собственная душа, выставленная навстречу. Поэтому ты и убьёшь меня».", s: "Разговор на лестнице" }
  ];
  function initSpotlight() {
    const box = $("[data-spotlight]");
    if (!box) return;
    let i = Math.floor(Math.random() * EXCERPTS.length);
    function paint() {
      const e = EXCERPTS[i];
      const qt = $("[data-quote-text]", box), qs = $("[data-quote-src]", box);
      if (qt) qt.textContent = "«" + e.t + ". " + e.b + "»";
      if (qs) qs.textContent = e.s;
    }
    paint();
    const next = $("[data-spot-next]"); if (next) next.addEventListener("click", () => { i = (i + 1) % EXCERPTS.length; paint(); toast("Другой фрагмент"); });
    const rnd = $("[data-spot-rand]"); if (rnd) rnd.addEventListener("click", () => { i = Math.floor(Math.random() * EXCERPTS.length); paint(); });
    const cp = $("[data-spot-copy]"); if (cp) cp.addEventListener("click", () => copy($("[data-quote-text]", box).textContent, "Фрагмент скопирован"));
  }

  /* ---------- 17. ТОЛТИПЫ-КЛЮЧНИКИ ORBIT ---------- */
  function initOrbit() {
    const nodes = $$(".orbit .node");
    if (!nodes.length) return;
    const out = $("[data-orbit-out]");
    nodes.forEach(n => {
      const act = () => {
        nodes.forEach(x => x.classList.remove("on"));
        n.classList.add("on");
        if (out) out.innerHTML = n.dataset.info || "";
      };
      n.addEventListener("mouseenter", act); n.addEventListener("click", act); n.addEventListener("focus", act);
    });
  }

  /* ---------- 18. ГОД ---------- */
  function initYear() { $$("[data-year]").forEach(y => y.textContent = new Date().getFullYear()); }

  /* ---------- START ---------- */
  function boot() {
    initTheme(); initNav(); initStars(); initProgress(); initToc(); initReader();
    initNotes(); initReveal(); initVisited(); initCopy(); initQuotes(); initGlossary();
    initMoon(); initCharts(); initSpotlight(); initOrbit(); initYear();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.SW = { toast, copy };
})();
