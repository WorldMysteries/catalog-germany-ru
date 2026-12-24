import React, { useState, useMemo } from "react";
import { X, Search, ArrowRight } from "lucide-react";
import { useReader } from "../context/ReaderContext";
import { CHAPTERS, CHARACTERS, LOCATIONS, PHILOSOPHY_THEMES } from "../data/bookData";

export const SearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, navigate } = useReader();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    if (!query.trim() || query.trim().length < 2) return [];

    const q = query.toLowerCase();
    const list: {
      type: "chapter" | "character" | "location" | "philosophy";
      title: string;
      subtitle: string;
      snippet: string;
      url: string;
      anchorId?: string;
    }[] = [];

    // Search in chapters
    CHAPTERS.forEach((ch) => {
      ch.paragraphs.forEach((p) => {
        if (p.text.toLowerCase().includes(q)) {
          const idx = p.text.toLowerCase().indexOf(q);
          const start = Math.max(0, idx - 60);
          const end = Math.min(p.text.length, idx + q.length + 80);
          const snippet = (start > 0 ? "…" : "") + p.text.slice(start, end) + (end < p.text.length ? "…" : "");

          list.push({
            type: "chapter",
            title: `Глава ${ch.roman}: ${ch.title}`,
            subtitle: ch.subtitle,
            snippet,
            url: ch.url,
            anchorId: p.id,
          });
        }
      });
    });

    // Search in characters
    CHARACTERS.forEach((c) => {
      if (
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.symbolism.toLowerCase().includes(q)
      ) {
        list.push({
          type: "character",
          title: c.name,
          subtitle: c.role,
          snippet: c.description.slice(0, 140) + "…",
          url: "personazhi.html",
        });
      }
    });

    // Search in locations
    LOCATIONS.forEach((l) => {
      if (l.name.toLowerCase().includes(q) || l.description.toLowerCase().includes(q)) {
        list.push({
          type: "location",
          title: l.name,
          subtitle: l.region,
          snippet: l.description.slice(0, 140) + "…",
          url: "mesta.html",
        });
      }
    });

    // Search in philosophy
    PHILOSOPHY_THEMES.forEach((theme) => {
      const matched = theme.content.find((c) => c.toLowerCase().includes(q));
      if (theme.title.toLowerCase().includes(q) || matched) {
        list.push({
          type: "philosophy",
          title: theme.title,
          subtitle: theme.germanTerm,
          snippet: (matched || theme.content[0]).slice(0, 140) + "…",
          url: "analiz.html",
        });
      }
    });

    return list.slice(0, 25);
  }, [query]);

  if (!searchOpen) return null;

  const handleSelect = (url: string, anchorId?: string) => {
    navigate(url);
    setSearchOpen(false);
    if (anchorId) {
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.classList.add("ring-2", "ring-[var(--accent)]", "rounded-lg");
          setTimeout(() => el.classList.remove("ring-2", "ring-[var(--accent)]"), 3000);
        }
      }, 300);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 pt-16 sm:pt-24">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setSearchOpen(false)} />

      <div
        className="relative w-full max-w-2xl max-h-[80vh] overflow-hidden rounded-2xl shadow-2xl border flex flex-col"
        style={{
          backgroundColor: "var(--bg-main)",
          borderColor: "var(--border-color)",
          color: "var(--text-main)",
        }}
      >
        {/* Search Input Bar */}
        <div
          className="p-4 border-b flex items-center gap-3"
          style={{ borderColor: "var(--border-color)" }}
        >
          <Search className="w-5 h-5 opacity-60" style={{ color: "var(--accent)" }} />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по тексту новеллы, именам, местам..."
            className="flex-1 bg-transparent border-none outline-hidden text-base sm:text-lg font-book-sans"
            style={{ color: "var(--text-main)" }}
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="text-xs px-2 py-1 rounded bg-black/5 dark:bg-white/5 opacity-60 hover:opacity-100 cursor-pointer"
            >
              Очистить
            </button>
          )}
          <button
            onClick={() => setSearchOpen(false)}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5 opacity-70" />
          </button>
        </div>

        {/* Results list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {query.trim().length >= 2 && results.length === 0 && (
            <div className="py-12 text-center opacity-60 text-sm">
              По запросу «{query}» ничего не найдено.
            </div>
          )}

          {query.trim().length < 2 && (
            <div className="py-10 text-center opacity-50 text-xs sm:text-sm space-y-2">
              <p>Введите слово или фразу для поиска по всем пяти главам и статьям.</p>
              <p className="opacity-70 text-[11px]">
                Например: <span className="underline cursor-pointer" onClick={() => setQuery("Тадзио")}>Тадзио</span>,{" "}
                <span className="underline cursor-pointer" onClick={() => setQuery("холера")}>холера</span>,{" "}
                <span className="underline cursor-pointer" onClick={() => setQuery("Федр")}>Федр</span>,{" "}
                <span className="underline cursor-pointer" onClick={() => setQuery("гондола")}>гондола</span>
              </p>
            </div>
          )}

          {results.map((res, i) => (
            <button
              key={i}
              onClick={() => handleSelect(res.url, res.anchorId)}
              className="w-full p-3.5 rounded-xl border text-left transition-all hover:border-[var(--accent)] group cursor-pointer flex items-start justify-between gap-3"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-color)",
              }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md"
                    style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                  >
                    {res.type === "chapter" ? "Глава" : res.type === "character" ? "Герой" : res.type === "location" ? "Место" : "Анализ"}
                  </span>
                  <span className="font-book-display text-sm font-bold truncate group-hover:text-[var(--accent)] transition-colors">
                    {res.title}
                  </span>
                </div>
                <p className="text-xs opacity-80 leading-relaxed font-book-literata line-clamp-2">
                  {res.snippet}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 mt-1 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
