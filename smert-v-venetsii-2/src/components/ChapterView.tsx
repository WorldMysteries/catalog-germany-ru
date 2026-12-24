import React, { useEffect, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  MapPin,
  Users,
  Quote,
  Share2,
  Check,
} from "lucide-react";
import { useReader } from "../context/ReaderContext";
import { Chapter, CHAPTERS, Footnote } from "../data/bookData";

interface ChapterViewProps {
  chapter: Chapter;
}

export const ChapterView: React.FC<ChapterViewProps> = ({ chapter }) => {
  const {
    fontSize,
    fontFamily,
    contentWidth,
    lineHeight,
    addBookmark,
    removeBookmark,
    isBookmarked,
    bookmarks,
    setChapterProgress,
    setActiveFootnote,
    navigate,
  } = useReader();

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Compute previous and next chapters
  const currentIndex = CHAPTERS.findIndex((c) => c.id === chapter.id);
  const prevChapter = currentIndex > 0 ? CHAPTERS[currentIndex - 1] : null;
  const nextChapter = currentIndex < CHAPTERS.length - 1 ? CHAPTERS[currentIndex + 1] : null;

  // Track chapter scroll progress
  useEffect(() => {
    const handleScroll = () => {
      const el = document.getElementById("chapter-content");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      if (total <= 0) return;
      const scrolled = -rect.top;
      const pct = Math.min(100, Math.max(0, (scrolled / total) * 100));
      setChapterProgress(chapter.id, pct);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [chapter.id, setChapterProgress]);

  // Width style
  const maxContentWidth =
    contentWidth === "compact" ? "max-w-[640px]" : contentWidth === "wide" ? "max-w-[860px]" : "max-w-[740px]";

  // Font family class
  const fontClass =
    fontFamily === "serif"
      ? "font-book-serif"
      : fontFamily === "literata"
      ? "font-book-literata"
      : "font-book-sans";

  // Font size class
  const sizeClass =
    fontSize === "sm"
      ? "text-base"
      : fontSize === "md"
      ? "text-lg"
      : fontSize === "lg"
      ? "text-xl"
      : fontSize === "xl"
      ? "text-2xl"
      : "text-[26px]";

  // Line height class
  const leadingClass =
    lineHeight === "normal"
      ? "leading-relaxed"
      : lineHeight === "relaxed"
      ? "leading-[1.85]"
      : "leading-[2.1]";

  const handleToggleBookmark = (paragraphText: string) => {
    if (isBookmarked(paragraphText)) {
      const found = bookmarks.find((b) => b.quote.trim() === paragraphText.trim());
      if (found) removeBookmark(found.id);
    } else {
      addBookmark({
        chapterId: chapter.id,
        chapterTitle: `Глава ${chapter.roman}: ${chapter.title}`,
        url: chapter.url,
        quote: paragraphText,
      });
    }
  };

  const handleCopyQuote = (text: string, id: string) => {
    navigator.clipboard.writeText(`«${text}»\n— Томас Манн, «Смерть в Венеции» (Глава ${chapter.roman})`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <article id="chapter-content" className={`mx-auto px-4 sm:px-6 py-8 sm:py-14 ${maxContentWidth}`}>
      {/* Chapter Pre-header */}
      <div className="text-center space-y-3 mb-10 pb-8 border-b" style={{ borderColor: "var(--border-color)" }}>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-widest font-book-sans" style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}>
          <span>Глава {chapter.roman}</span>
          <span>•</span>
          <span>Новелла</span>
        </div>

        <h1 className="font-book-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
          {chapter.title}
        </h1>

        <p className="font-book-literata text-base sm:text-lg opacity-80 max-w-xl mx-auto italic">
          {chapter.subtitle}
        </p>

        {/* Metadata Badges */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-y-2 gap-x-4 text-xs opacity-75 font-book-sans">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            <span>Время чтения: ~{chapter.estimatedMinutes} мин</span>
          </div>
          <span>•</span>
          <div className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            <span>{chapter.wordCount} слов</span>
          </div>
          <span className="hidden sm:inline">•</span>
          <div className="flex items-center gap-1.5 w-full sm:w-auto justify-center">
            <MapPin className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            <span className="truncate max-w-xs">{chapter.setting}</span>
          </div>
        </div>
      </div>

      {/* Key Original German & Russian Excerpt Box */}
      <div
        className="my-8 p-5 sm:p-6 rounded-2xl border relative overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-color)",
        }}
      >
        <Quote className="absolute top-4 right-4 w-12 h-12 opacity-10 pointer-events-none" style={{ color: "var(--accent)" }} />
        <div className="text-[11px] font-bold uppercase tracking-wider mb-2 opacity-60 font-book-sans" style={{ color: "var(--accent)" }}>
          Ключевой мотив главы
        </div>
        <p className="font-book-literata text-sm sm:text-base italic mb-2 opacity-95" style={{ color: "var(--text-main)" }}>
          «{chapter.originalQuote.ru}»
        </p>
        <p className="text-xs font-mono opacity-65 tracking-tight">
          — {chapter.originalQuote.de}
        </p>
      </div>

      {/* Chapter Text Body */}
      <div className={`space-y-6 ${fontClass} ${sizeClass} ${leadingClass}`}>
        {chapter.paragraphs.map((p) => {
          const bookmarked = isBookmarked(p.text);

          if (p.isSectionBreak) {
            return (
              <React.Fragment key={p.id}>
                <div className="py-6 flex items-center justify-center gap-3 text-sm opacity-40 select-none">
                  <span>❖</span>
                  <span>❦</span>
                  <span>❖</span>
                </div>
                <div id={p.id} className="group relative">
                  <p className="text-justify indent-6 sm:indent-8">{p.text}</p>

                  <div className="absolute -right-2 top-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-lg border border-[var(--border-color)] shadow-md">
                    <button
                      onClick={() => handleToggleBookmark(p.text)}
                      className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                      title={bookmarked ? "Удалить из закладок" : "Сохранить абзац"}
                    >
                      {bookmarked ? (
                        <BookmarkCheck className="w-4 h-4" style={{ color: "var(--accent)" }} />
                      ) : (
                        <Bookmark className="w-4 h-4 opacity-70" />
                      )}
                    </button>
                    <button
                      onClick={() => handleCopyQuote(p.text, p.id)}
                      className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                      title="Копировать цитату"
                    >
                      {copiedId === p.id ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Share2 className="w-4 h-4 opacity-70" />
                      )}
                    </button>
                  </div>
                </div>
              </React.Fragment>
            );
          }

          if (p.isQuote) {
            return (
              <div
                key={p.id}
                id={p.id}
                className="group relative my-6 pl-5 sm:pl-6 py-2 border-l-3 italic font-book-literata opacity-95"
                style={{ borderColor: "var(--quote-border)" }}
              >
                <p>{p.text}</p>
                <div className="absolute right-0 top-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-lg border border-[var(--border-color)] shadow-md">
                  <button
                    onClick={() => handleToggleBookmark(p.text)}
                    className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    title={bookmarked ? "Удалить из закладок" : "Сохранить цитату"}
                  >
                    {bookmarked ? (
                      <BookmarkCheck className="w-4 h-4" style={{ color: "var(--accent)" }} />
                    ) : (
                      <Bookmark className="w-4 h-4 opacity-70" />
                    )}
                  </button>
                  <button
                    onClick={() => handleCopyQuote(p.text, p.id)}
                    className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    title="Копировать цитату"
                  >
                    {copiedId === p.id ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Share2 className="w-4 h-4 opacity-70" />
                    )}
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div key={p.id} id={p.id} className="group relative">
              <p className={`text-justify ${p.isDropCap ? "drop-cap" : "indent-6 sm:indent-8"}`}>
                {p.text}
              </p>

              {/* Floating Action Menu for Paragraph */}
              <div className="absolute -right-2 -top-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-lg border border-[var(--border-color)] shadow-md">
                <button
                  onClick={() => handleToggleBookmark(p.text)}
                  className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                  title={bookmarked ? "Удалить из закладок" : "Сохранить в закладки"}
                >
                  {bookmarked ? (
                    <BookmarkCheck className="w-4 h-4" style={{ color: "var(--accent)" }} />
                  ) : (
                    <Bookmark className="w-4 h-4 opacity-70" />
                  )}
                </button>
                <button
                  onClick={() => handleCopyQuote(p.text, p.id)}
                  className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                  title="Копировать цитату"
                >
                  {copiedId === p.id ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Share2 className="w-4 h-4 opacity-70" />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Chapter Footnotes & Commentary */}
      {chapter.footnotes.length > 0 && (
        <div
          className="mt-14 pt-8 border-t space-y-4"
          style={{ borderColor: "var(--border-color)" }}
        >
          <div className="text-xs font-bold uppercase tracking-wider opacity-65 font-book-sans flex items-center gap-2">
            <span>Примечания и мифологический комментарий</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {chapter.footnotes.map((fn: Footnote, idx: number) => (
              <div
                key={fn.id}
                onClick={() => setActiveFootnote(fn)}
                className="p-3.5 rounded-xl border text-left cursor-pointer hover:border-[var(--accent)] transition-all group"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-color)",
                }}
              >
                <div className="flex items-baseline gap-2 mb-1">
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold font-mono"
                    style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-book-display text-sm font-bold group-hover:text-[var(--accent)] transition-colors">
                    {fn.term}
                  </span>
                </div>
                <p className="text-xs opacity-75 font-book-literata line-clamp-2 pl-7">
                  {fn.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Characters in this chapter */}
      <div
        className="mt-8 p-4 rounded-xl border flex items-center gap-3 text-xs opacity-80"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-color)",
        }}
      >
        <Users className="w-4 h-4 flex-shrink-0" style={{ color: "var(--accent)" }} />
        <div>
          <span className="font-semibold">Действующие лица главы: </span>
          <span className="opacity-90">{chapter.characters.join(", ")}</span>
        </div>
      </div>

      {/* Bottom Navigation */}
      <nav
        className="mt-12 pt-8 border-t flex flex-col sm:flex-row items-stretch justify-between gap-4"
        style={{ borderColor: "var(--border-color)" }}
      >
        {prevChapter ? (
          <button
            onClick={() => navigate(prevChapter.url)}
            className="p-4 rounded-xl border text-left flex items-center gap-3 hover:border-[var(--accent)] transition-all flex-1 group cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            <ChevronLeft className="w-5 h-5 opacity-60 group-hover:-translate-x-1 transition-transform flex-shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider opacity-60 font-book-sans">
                Предыдущая глава
              </div>
              <div className="font-book-display text-sm sm:text-base font-bold truncate group-hover:text-[var(--accent)]">
                {prevChapter.roman}. {prevChapter.title}
              </div>
            </div>
          </button>
        ) : (
          <button
            onClick={() => navigate("index.html")}
            className="p-4 rounded-xl border text-left flex items-center gap-3 hover:border-[var(--accent)] transition-all flex-1 group cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            <ChevronLeft className="w-5 h-5 opacity-60 group-hover:-translate-x-1 transition-transform flex-shrink-0" />
            <div>
              <div className="text-[11px] uppercase tracking-wider opacity-60 font-book-sans">
                К оглавлению
              </div>
              <div className="font-book-display text-sm sm:text-base font-bold group-hover:text-[var(--accent)]">
                Титул и содержание книги
              </div>
            </div>
          </button>
        )}

        {nextChapter ? (
          <button
            onClick={() => navigate(nextChapter.url)}
            className="p-4 rounded-xl border text-right flex items-center justify-end gap-3 hover:border-[var(--accent)] transition-all flex-1 group cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider opacity-60 font-book-sans">
                Следующая глава
              </div>
              <div className="font-book-display text-sm sm:text-base font-bold truncate group-hover:text-[var(--accent)]">
                {nextChapter.roman}. {nextChapter.title}
              </div>
            </div>
            <ChevronRight className="w-5 h-5 opacity-60 group-hover:translate-x-1 transition-transform flex-shrink-0" />
          </button>
        ) : (
          <button
            onClick={() => navigate("analiz.html")}
            className="p-4 rounded-xl border text-right flex items-center justify-end gap-3 hover:border-[var(--accent)] transition-all flex-1 group cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            <div>
              <div className="text-[11px] uppercase tracking-wider opacity-60 font-book-sans">
                Послесловие к новелле
              </div>
              <div className="font-book-display text-sm sm:text-base font-bold group-hover:text-[var(--accent)]">
                Философский комментарий
              </div>
            </div>
            <ChevronRight className="w-5 h-5 opacity-60 group-hover:translate-x-1 transition-transform flex-shrink-0" />
          </button>
        )}
      </nav>
    </article>
  );
};
