import { useEffect, useMemo, useRef, useState } from "react";
import { SONNETS, type Sonnet } from "./data";

type Theme = "paper" | "snow" | "night";
const THEMES: Theme[] = ["paper", "snow", "night"];
const THEME_NAMES: Record<Theme, string> = {
  paper: "Пергамент",
  snow: "Снег",
  night: "Ночь",
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* игнорируем ограничения хранилища */
  }
}
function norm(s: string) {
  return s.toLowerCase().replace(/ё/g, "е");
}

const ORNAMENT = (
  <svg viewBox="0 0 220 44" fill="none" aria-hidden="true">
    <path d="M8 22h74m56 0h74" stroke="currentColor" strokeWidth="1" />
    <path
      d="M110 8c-7 6-11 10-11 14 0 4 4 9 11 14 7-5 11-10 11-14 0-4-4-8-11-14Z"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    <circle cx="110" cy="22" r="2.5" fill="currentColor" />
    <circle cx="91" cy="22" r="1.6" fill="currentColor" />
    <circle cx="129" cy="22" r="1.6" fill="currentColor" />
  </svg>
);

const STAR = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2" />
  </svg>
);
const SEARCH = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);
const ARROW = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14m-6-6 6 6-6 6" />
  </svg>
);

const PART_INFO = {
  1: {
    title: "Часть первая",
    meta: "26 сонетов",
    intro:
      "Написаны в Мюзоте в феврале 1922 года как надгробие Вере Оукама-Кнооп. Орфей здесь — не мифологический герой, а само движение песни, превращающее слух в храм, а смерть в метаморфозу.",
  },
  2: {
    title: "Часть вторая",
    meta: "29 сонетов · Памяти Эгона фон Рильке",
    intro:
      "Второй цикл углубляет тот же разговор: зеркала и единорог, роза и цветы, машина и музыка, танец и «Я есмь». Песнь остаётся единственным прибежищем непреходящего.",
  },
};

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    const t = load<string>("orfej-theme", "paper");
    return THEMES.includes(t as Theme) ? (t as Theme) : "paper";
  });
  const [scale, setScale] = useState<number>(() => {
    const s = Number(load<number>("orfej-scale", 1));
    return isNaN(s) ? 1 : Math.min(1.35, Math.max(0.85, s));
  });
  const [marks, setMarks] = useState<string[]>(() => {
    const m = load<string[]>("orfej-bookmarks", []);
    return Array.isArray(m) ? m : [];
  });
  const read = useMemo<string[]>(() => {
    const r = load<string[]>("orfej-read", []);
    return Array.isArray(r) ? r : [];
  }, []);
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [toast, setToast] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    save("orfej-theme", theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.style.setProperty("--poem-scale", String(scale));
    save("orfej-scale", scale);
  }, [scale]);
  useEffect(() => save("orfej-bookmarks", marks), [marks]);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) * 100 : 100);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2000);
  }

  function toggleMark(id: string) {
    const had = marks.includes(id);
    setMarks((prev) => (had ? prev.filter((x) => x !== id) : [...prev, id]));
    showToast(had ? "Закладка снята" : "Закладка добавлена");
  }

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    return SONNETS.filter(
      (s) =>
        !q ||
        norm(`${s.title} ${s.first} ${s.desc} ${s.text} ${s.roman}`).includes(q)
    );
  }, [query]);

  const saved = useMemo(
    () => SONNETS.filter((s) => marks.includes(s.id)),
    [marks]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const typing = tag === "input" || tag === "textarea";
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setPopoverOpen(false);
        searchRef.current?.blur();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  function renderPart(part: 1 | 2, items: Sonnet[]) {
    if (!items.length) return null;
    const info = PART_INFO[part];
    return (
      <section className="toc-section" key={part}>
        <div className="part-head">
          <h2>{info.title}</h2>
          <span className="part-meta">{info.meta}</span>
        </div>
        <p className="part-note">{info.intro}</p>
        <ol className="toc-list">
          {items.map((s) => {
            const marked = marks.includes(s.id);
            return (
              <li className={`toc-entry${read.includes(s.id) ? " is-read" : ""}`} key={s.id}>
                <a href={s.href}>
                  <span className="toc-index">{s.roman}</span>
                  <span className="toc-body">
                    <h3>{s.title}</h3>
                    <p className="toc-quote">«{s.first}»</p>
                    <p className="toc-desc">{s.desc}</p>
                  </span>
                  <span className="toc-side">
                    <span className="toc-kind">сонет</span>
                    <button
                      type="button"
                      className={`entry-star${marked ? " active" : ""}`}
                      aria-label={marked ? "Убрать из закладок" : "Добавить в закладки"}
                      title={marked ? "Убрать из закладок" : "Добавить в закладки"}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleMark(s.id);
                      }}
                    >
                      {marked ? "★" : "☆"}
                    </button>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  return (
    <>
      <div className="progress-track" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="index.html">
            <span className="brand-main">Сонеты к Орфею</span>
            <span className="brand-sub">Райнер Мария Рильке</span>
          </a>
          <div className="header-mid">Райнер Мария Рильке · 1922</div>
          <div className="header-tools">
            <button className="tool-btn" type="button" title="Уменьшить шрифт" aria-label="Уменьшить шрифт" onClick={() => setScale((s) => Math.max(0.85, Math.round((s - 0.1) * 100) / 100))}>А−</button>
            <button className="tool-btn" type="button" title="Увеличить шрифт" aria-label="Увеличить шрифт" onClick={() => setScale((s) => Math.min(1.35, Math.round((s + 0.1) * 100) / 100))}>А+</button>
            <span className="tool-sep" />
            <button
              className="tool-btn"
              type="button"
              title="Сменить тему"
              onClick={() => {
                const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
                setTheme(next);
                showToast("Тема: " + THEME_NAMES[next]);
              }}
            >
              <span>{THEME_NAMES[theme]}</span>
            </button>
            <button
              className={`tool-btn icon-only${marks.length ? " has-bookmarks" : ""}`}
              type="button"
              data-marks-btn
              title="Закладки"
              aria-label="Закладки"
              onClick={(e) => {
                e.stopPropagation();
                setPopoverOpen((v) => !v);
              }}
            >
              <span style={{ width: 15, height: 15, display: "inline-flex" }}>{STAR}</span>
              <span className="count-pill">{marks.length}</span>
            </button>
            <button className="tool-btn" type="button" onClick={() => setDrawerOpen(true)} title="Оглавление">
              <span className="tool-label">Оглавление</span> ☰
            </button>
          </div>
        </div>
      </header>

      {popoverOpen && (
        <div className="popover open" role="dialog" aria-label="Закладки" onClick={(e) => e.stopPropagation()}>
          <div className="popover-head">
            <span>Закладки</span>
            <span>{marks.length}</span>
          </div>
          {saved.length ? (
            <ul className="popover-list">
              {saved.map((s) => (
                <li key={s.id}>
                  <a href={s.href}>
                    <span className="r">{s.roman}</span>
                    <span>{s.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="popover-empty">Пока нет закладок. Отметьте сонет звёздочкой.</p>
          )}
          <div className="popover-foot">
            <a href="zakladki.html">Открыть все закладки →</a>
          </div>
        </div>
      )}

      <div
        className={`drawer-overlay${drawerOpen ? " open" : ""}`}
        onClick={() => setDrawerOpen(false)}
      />
      <aside className={`drawer${drawerOpen ? " open" : ""}`} aria-hidden={!drawerOpen} aria-label="Оглавление">
        <div className="drawer-head">
          <div>
            <div className="drawer-title">Оглавление</div>
            <div className="drawer-sub">55 сонетов · две части</div>
          </div>
          <button className="tool-btn icon-only" type="button" aria-label="Закрыть" onClick={() => setDrawerOpen(false)}>✕</button>
        </div>
        <div className="drawer-scroll">
          {([1, 2] as const).map((part) => (
            <div key={part}>
              <div className="drawer-part">{PART_INFO[part].title}</div>
              {SONNETS.filter((s) => s.part === part).map((s) => (
                <a className="drawer-item" href={s.href} key={s.id}>
                  <span className="rn">{s.roman}</span>
                  <span className="ttl">{s.title}</span>
                  <span className="star">{marks.includes(s.id) ? "★" : ""}</span>
                </a>
              ))}
            </div>
          ))}
        </div>
        <div className="drawer-footer">
          <a href="index.html">Обложка</a>
          <a href="primecaniya.html">Примечания</a>
          <a href="slovar.html">Словарь</a>
          <a href="o-perevode.html">О переводе</a>
          <a href="zakladki.html">Закладки</a>
        </div>
      </aside>

      <main>
        <section className="hero wrap">
          <div className="overline">Райнер Мария Рильке · 1922</div>
          <h1>Сонеты к Орфею</h1>
          <p className="hero-dedication">Написаны как надгробие Вере Оукама-Кнооп</p>
          <div className="ornament">{ORNAMENT}</div>
          <p className="hero-lead">
            Пятьдесят пять сонетов, созданных <em>на одном дыхании</em> в швейцарском замке Мюзот в феврале 1922 года. Два цикла, в которых смерть перестаёт быть концом и становится превращением — «метаморфозой» голоса, цветка и света.
          </p>
          <div className="hero-meta">55 сонетов · две части · перевод Карена Свасьяна</div>
          <div className="actions">
            <a className="btn btn-primary" href={SONNETS[0].href}>
              Начать чтение {ARROW}
            </a>
            <button
              className="btn"
              type="button"
              onClick={() => {
                const pick = SONNETS[Math.floor(Math.random() * SONNETS.length)];
                window.location.href = pick.href;
              }}
            >
              Случайный сонет
            </button>
            <a className="btn" href="o-perevode.html">О книге</a>
          </div>
        </section>

        <div className="wrap">
          <div className="catalog-bar">
            {SEARCH}
            <input
              ref={searchRef}
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Найти сонет по названию, строке или слову…"
              autoComplete="off"
              aria-label="Поиск по сонетам"
            />
            {query && (
              <button className="clear-search show" type="button" aria-label="Очистить поиск" onClick={() => setQuery("")}>✕</button>
            )}
            <span className="search-count">{query ? `${filtered.length} из ${SONNETS.length}` : `${SONNETS.length} сонетов`}</span>
          </div>

          {renderPart(1, filtered.filter((s) => s.part === 1))}
          {renderPart(2, filtered.filter((s) => s.part === 2))}
          {filtered.length === 0 && <p className="no-results show">По этому запросу ничего не найдено.</p>}
        </div>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-links">
            <a href="index.html">Оглавление</a>
            <a href="chast-pervaya.html">Часть первая</a>
            <a href="chast-vtoraya.html">Часть вторая</a>
            <a href="primecaniya.html">Примечания Рильке</a>
            <a href="slovar.html">Словарь образов</a>
            <a href="o-perevode.html">О книге и переводе</a>
            <a href="zakladki.html">Закладки</a>
          </div>
          <div className="footer-copy">
            Райнер Мария Рильке. «Сонеты к Орфею». Замок Мюзот, февраль 1922. Перевод с немецкого — Карен Свасьян.
          </div>
        </div>
      </footer>

      <div className={`toast${toast ? " show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </>
  );
}
