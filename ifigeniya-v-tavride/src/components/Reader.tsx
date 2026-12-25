import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, ChevronRight, MapPin, Search,
  Sun, Moon, Feather, Minus, Plus, AlignVerticalSpaceAround,
} from "lucide-react";
import { actById, actImage } from "../data/edition";
import type { Act, ReadingSettings, Scene, Theme } from "../types";
import { cn } from "../utils/cn";

interface ReaderProps {
  actId: number;
  navigate: (route: string) => void;
  settings: ReadingSettings;
  onSettings: (s: ReadingSettings) => void;
  bookmarks: Set<string>;
  toggleBookmark: (id: string) => void;
}

function highlight(text: string, query: string) {
  if (!query.trim()) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, i) =>
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <mark key={i} className="search-hit">{part}</mark>
    ) : (
      part
    )
  );
}

const THEMES: { id: Theme; label: string; icon: typeof Sun }[] = [
  { id: "paper", label: "Бумага", icon: Sun },
  { id: "sepia", label: "Пергамент", icon: Feather },
  { id: "ink", label: "Чернильная", icon: Moon },
];

export default function Reader({ actId, navigate, settings, onSettings, bookmarks, toggleBookmark }: ReaderProps) {
  const act: Act | undefined = actById(actId);
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState(0);
  const [activeScene, setActiveScene] = useState<string>("");
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setQuery("");
    setProgress(0);
  }, [actId]);

  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const total = el.scrollHeight - window.innerHeight;
      setProgress(total > 0 ? Math.min(1, window.scrollY / total) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveScene(entry.target.id);
        }
      },
      { rootMargin: "-30% 0px -55% 0px" }
    );
    act?.scenes.forEach((s) => {
      const el = document.getElementById(`scene-${s.id}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [act, query]);

  const visibleScenes = useMemo(() => {
    if (!act) return [];
    if (!query.trim()) return act.scenes;
    const q = query.trim().toLowerCase();
    return act.scenes.filter((s) =>
      [s.title, s.setting, ...s.synopsis, ...s.keyScene.lines.map((l) => `${l.speaker} ${l.text}`), s.note].join(" ").toLowerCase().includes(q)
    );
  }, [act, query]);

  if (!act) return null;
  const prevAct = actById(act.id - 1);
  const nextAct = actById(act.id + 1);

  const jumpTo = (sceneId: string) => {
    document.getElementById(`scene-${sceneId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div ref={topRef}>
      {/* progress */}
      <div className="fixed inset-x-0 top-0 z-[60] h-1 bg-[var(--paper-line)]/40">
        <div className="h-full bg-[var(--paper-gold)] transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
      </div>

      {/* ---------- ACT HEADER ---------- */}
      <section className="relative overflow-hidden">
        <div className="relative h-[46svh] min-h-[340px] w-full">
          <img src={actImage(act)} alt={act.title} className="anim-zoom absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-10 sm:px-6 lg:px-10">
            <button onClick={() => navigate("")} className="anim-rise mb-4 inline-flex w-fit items-center gap-2 text-sm text-[#efe6cf] transition-colors hover:text-white">
              <ArrowLeft className="h-4 w-4" /> Каталог
            </button>
            <p className="anim-rise small-caps text-[#e8d9a8]">Акт {act.roman} · {act.scenes.length} сцен</p>
            <h1 className="anim-rise delay-1 display mt-2 text-5xl font-semibold leading-none text-[#fbf6e9] sm:text-6xl">{act.title}</h1>
            <p className="anim-rise delay-2 mt-3 text-lg italic text-[#e8d9a8]">{act.motto}</p>
          </div>
        </div>
      </section>

      {/* ---------- CONTROLS + TOC ---------- */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="sticky top-[64px] z-40 -mx-4 border-b border-[var(--paper-line)] bg-[var(--paper-bg)]/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-full border border-[var(--paper-line)] p-1">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onSettings({ ...settings, theme: t.id })}
                  className={cn(
                    "ui flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                    settings.theme === t.id ? "bg-[var(--paper-gold)] text-[#221d15]" : "text-[var(--paper-ink-soft)] hover:text-[var(--paper-ink)]"
                  )}
                >
                  <t.icon className="h-3.5 w-3.5" /> {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-full border border-[var(--paper-line)] p-1">
              <button onClick={() => onSettings({ ...settings, fontSize: Math.max(16, settings.fontSize - 1) })} className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--paper-ink-soft)] hover:text-[var(--paper-gold)]" aria-label="Меньше шрифт">
                <Minus className="h-4 w-4" />
              </button>
              <span className="ui min-w-10 text-center text-xs font-bold">{settings.fontSize} px</span>
              <button onClick={() => onSettings({ ...settings, fontSize: Math.min(22, settings.fontSize + 1) })} className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--paper-ink-soft)] hover:text-[var(--paper-gold)]" aria-label="Больше шрифт">
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-[var(--paper-line)] p-1">
              <AlignVerticalSpaceAround className="ml-2 h-4 w-4 text-[var(--paper-ink-faint)]" />
              <button onClick={() => onSettings({ ...settings, lineHeight: Math.max(1.6, +(settings.lineHeight - 0.1).toFixed(1)) })} className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--paper-ink-soft)] hover:text-[var(--paper-gold)]" aria-label="Уже строки">
                <Minus className="h-4 w-4" />
              </button>
              <span className="ui min-w-10 text-center text-xs font-bold">{settings.lineHeight.toFixed(1)}</span>
              <button onClick={() => onSettings({ ...settings, lineHeight: Math.min(2.2, +(settings.lineHeight + 0.1).toFixed(1)) })} className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--paper-ink-soft)] hover:text-[var(--paper-gold)]" aria-label="Шире строки">
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--paper-ink-faint)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по акту…"
                className="ui w-full rounded-full border border-[var(--paper-line)] bg-[var(--paper-card)] py-2.5 pl-10 pr-4 text-sm text-[var(--paper-ink)] outline-none placeholder:text-[var(--paper-ink-faint)] focus:border-[var(--paper-gold)]"
              />
            </div>

            <span className="ui hidden text-xs uppercase tracking-widest text-[var(--paper-ink-faint)] md:block">
              {visibleScenes.length} из {act.scenes.length} сцен
            </span>
          </div>

          {/* mobile scene chips */}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {act.scenes.map((s) => (
              <button
                key={s.id}
                onClick={() => jumpTo(s.id)}
                className={cn(
                  "ui shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors",
                  activeScene === `scene-${s.id}` ? "border-[var(--paper-gold)] bg-[var(--paper-gold)] text-[#221d15]" : "border-[var(--paper-line)] text-[var(--paper-ink-soft)]"
                )}
              >
                {s.num}. {s.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ---------- BODY ---------- */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <p className="reader-text max-w-3xl text-[17px] leading-[1.85]">{highlight(act.summary, query)}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {act.themes.map((t) => (
            <span key={t} className="ui rounded-full border border-[var(--paper-gold)]/50 px-3 py-1 text-[11px] uppercase tracking-widest text-[var(--paper-gold)]">{t}</span>
          ))}
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-[260px_1fr]">
          {/* desktop TOC */}
          <aside className="hidden lg:block">
            <div className="sticky top-[150px]">
              <h4 className="small-caps text-[var(--paper-gold)]">Содержание акта</h4>
              <ol className="mt-4 space-y-1 border-l border-[var(--paper-line)]">
                {act.scenes.map((s) => (
                  <li key={s.id}>
                    <button
                      onClick={() => jumpTo(s.id)}
                      className={cn(
                        "flex w-full items-baseline gap-3 border-l-2 py-2.5 pl-4 text-left transition-colors",
                        activeScene === `scene-${s.id}` ? "-ml-px border-[var(--paper-gold)] text-[var(--paper-ink)]" : "border-transparent text-[var(--paper-ink-faint)] hover:text-[var(--paper-ink)]"
                      )}
                    >
                      <span className="display text-lg font-semibold text-[var(--paper-gold)]">{s.num}</span>
                      <span className="text-sm leading-snug">{s.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
              <div className="mt-8 rounded-xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-4">
                <p className="ui text-xs uppercase tracking-widest text-[var(--paper-ink-faint)]">Совет</p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--paper-ink-soft)]">
                  Ключевые эпизоды в золотых рамках — это сердце сцены. Объяснение «значение» внизу помогает понять, зачем Гёте это написал.
                </p>
              </div>
            </div>
          </aside>

          {/* scenes */}
          <div className="min-w-0">
            {visibleScenes.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[var(--paper-line)] p-10 text-center">
                <Search className="mx-auto h-8 w-8 text-[var(--paper-ink-faint)]" />
                <p className="display mt-3 text-2xl font-semibold">Ничего не найдено</p>
                <p className="mt-2 text-sm text-[var(--paper-ink-soft)]">Попробуйте другое слово — например «Тоас», «храм» или «богиня».</p>
              </div>
            )}

            {visibleScenes.map((scene) => (
              <SceneBlock
                key={scene.id}
                scene={scene}
                settings={settings}
                query={query}
                bookmarked={bookmarks.has(scene.id)}
                onToggleBookmark={() => toggleBookmark(scene.id)}
              />
            ))}

            {/* prev / next */}
            <nav className="mt-14 grid gap-4 sm:grid-cols-2">
              {prevAct ? (
                <button onClick={() => navigate(`act/${prevAct.id}`)} className="card-hover group rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-6 text-left">
                  <span className="ui inline-flex items-center gap-1 text-xs uppercase tracking-widest text-[var(--paper-ink-faint)]"><ArrowLeft className="h-4 w-4" /> Предыдущий акт</span>
                  <span className="display mt-2 block text-2xl font-semibold">{prevAct.roman} · {prevAct.title}</span>
                </button>
              ) : (
                <button onClick={() => navigate("")} className="card-hover group rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-6 text-left">
                  <span className="ui inline-flex items-center gap-1 text-xs uppercase tracking-widest text-[var(--paper-ink-faint)]"><ArrowLeft className="h-4 w-4" /> Назад</span>
                  <span className="display mt-2 block text-2xl font-semibold">Каталог издания</span>
                </button>
              )}
              {nextAct ? (
                <button onClick={() => navigate(`act/${nextAct.id}`)} className="card-hover group rounded-2xl border border-[var(--paper-gold)] bg-[var(--paper-gold)] p-6 text-left text-[#221d15]">
                  <span className="ui inline-flex items-center gap-1 text-xs uppercase tracking-widest opacity-70"><ArrowRight className="h-4 w-4" /> Следующий акт</span>
                  <span className="display mt-2 block text-2xl font-semibold">{nextAct.roman} · {nextAct.title}</span>
                  <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold">Читать <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                </button>
              ) : (
                <button onClick={() => navigate("analysis")} className="card-hover group rounded-2xl border border-[var(--paper-gold)] bg-[var(--paper-gold)] p-6 text-left text-[#221d15]">
                  <span className="ui inline-flex items-center gap-1 text-xs uppercase tracking-widest opacity-70"><ArrowRight className="h-4 w-4" /> Дальше</span>
                  <span className="display mt-2 block text-2xl font-semibold">Анализ пьесы</span>
                  <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold">Что хотел сказать Гёте <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                </button>
              )}
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}

function SceneBlock({
  scene,
  settings,
  query,
  bookmarked,
  onToggleBookmark,
}: {
  scene: Scene;
  settings: ReadingSettings;
  query: string;
  bookmarked: boolean;
  onToggleBookmark: () => void;
}) {
  return (
    <article id={`scene-${scene.id}`} className="anim-fade scroll-mt-[170px] border-b border-[var(--paper-line)] py-10 first:pt-0">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="ui text-xs uppercase tracking-[0.22em] text-[var(--paper-gold)]">
            Явление {scene.num}
          </p>
          <h2 className="display mt-1 text-3xl font-semibold leading-tight sm:text-4xl">{scene.title}</h2>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--paper-ink-faint)]">
            <MapPin className="h-4 w-4 shrink-0" /> {highlight(scene.setting, query)}
          </p>
        </div>
        <button
          onClick={onToggleBookmark}
          aria-label={bookmarked ? "Убрать закладку" : "Поставить закладку"}
          className={cn(
            "ui inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition-colors",
            bookmarked
              ? "border-[var(--paper-gold)] bg-[var(--paper-gold)] text-[#221d15]"
              : "border-[var(--paper-line)] text-[var(--paper-ink-soft)] hover:border-[var(--paper-gold)] hover:text-[var(--paper-gold)]"
          )}
        >
          {bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          {bookmarked ? "В закладках" : "Закладка"}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {scene.cast.map((c) => (
          <span key={c} className="ui rounded-full bg-[var(--paper-deep)] px-3 py-1 text-xs text-[var(--paper-ink-soft)]">{c}</span>
        ))}
      </div>

      <div className="reader-text mt-6" style={{ fontSize: `${settings.fontSize}px`, lineHeight: settings.lineHeight }}>
        {scene.synopsis.map((para, i) => (
          <p key={i} className={i === 0 ? "drop-cap" : undefined}>{highlight(para, query)}</p>
        ))}
      </div>

      {/* key scene */}
      <div className="dialogue mt-8 rounded-r-xl px-5 py-5 sm:px-6 sm:py-6">
        <p className="ui text-xs uppercase tracking-[0.22em] text-[var(--paper-ink-faint)]">Ключевая сцена · {scene.keyScene.heading}</p>
        <div className="mt-4 space-y-4">
          {scene.keyScene.lines.map((line, i) => (
            <div key={i} className="flex flex-col gap-1 sm:flex-row sm:gap-5">
              <span className="speaker shrink-0 sm:w-32">{line.speaker}</span>
              <p className="text-[15px] italic leading-relaxed text-[var(--paper-ink)]" style={{ fontSize: `${Math.max(15, settings.fontSize - 1)}px` }}>
                {highlight(line.text, query)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex gap-3 rounded-xl border border-dashed border-[var(--paper-line)] bg-[var(--paper-card)] p-4">
        <span className="display text-xl font-semibold text-[var(--paper-gold)]">»</span>
        <div>
          <p className="ui text-[11px] uppercase tracking-[0.2em] text-[var(--paper-ink-faint)]">Значение сцены</p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--paper-ink-soft)]">{highlight(scene.note, query)}</p>
        </div>
      </div>
    </article>
  );
}
