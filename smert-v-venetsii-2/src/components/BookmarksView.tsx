import React, { useState } from "react";
import { ArrowLeft, Bookmark, Trash2, Share2, Check, BookOpen, Download } from "lucide-react";
import { useReader } from "../context/ReaderContext";

export const BookmarksView: React.FC = () => {
  const { bookmarks, removeBookmark, navigate } = useReader();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (quote: string, chapterTitle: string, id: string) => {
    navigator.clipboard.writeText(`«${quote}»\n— Томас Манн, «Смерть в Венеции» (${chapterTitle})`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExport = () => {
    if (bookmarks.length === 0) return;
    const content = bookmarks
      .map(
        (b, i) =>
          `[${i + 1}] ${b.chapterTitle}\n«${b.quote}»\nДата сохранения: ${new Date(b.timestamp).toLocaleString("ru-RU")}\n`
      )
      .join("\n--------------------\n\n");

    const blob = new Blob([`Закладки и цитаты — Томас Манн «Смерть в Венеции»\n\n${content}`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zakladki-smert-v-venezii.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-14 space-y-10">
      {/* Header */}
      <div className="space-y-3 text-center border-b pb-8" style={{ borderColor: "var(--border-color)" }}>
        <button
          onClick={() => navigate("index.html")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider opacity-65 hover:opacity-100 mb-2 cursor-pointer font-book-sans"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>К оглавлению издания</span>
        </button>

        <h1 className="font-book-display text-3xl sm:text-5xl font-bold tracking-tight">
          Закладки и цитаты
        </h1>
        <p className="font-book-literata text-base sm:text-lg opacity-80 max-w-xl mx-auto">
          Фрагменты текста и афоризмы, сохраненные вами во время чтения новеллы
        </p>

        {bookmarks.length > 0 && (
          <div className="pt-2 flex justify-center">
            <button
              onClick={handleExport}
              className="px-4 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 hover:border-[var(--accent)] transition-colors cursor-pointer font-book-sans"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-color)",
              }}
            >
              <Download className="w-4 h-4" style={{ color: "var(--accent)" }} />
              <span>Экспортировать заметки (.txt)</span>
            </button>
          </div>
        )}
      </div>

      {/* Bookmarks List */}
      {bookmarks.length === 0 ? (
        <div
          className="p-12 text-center rounded-2xl border space-y-4"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-color)",
          }}
        >
          <Bookmark className="w-12 h-12 mx-auto opacity-30" style={{ color: "var(--accent)" }} />
          <h2 className="font-book-display text-xl font-bold">Закладок пока нет</h2>
          <p className="font-book-literata text-sm opacity-75 max-w-md mx-auto">
            Во время чтения любой главы наведите курсор на понравившийся абзац или нажмите на значок флажка, чтобы сохранить его в свою коллекцию.
          </p>
          <button
            onClick={() => navigate("glava-1.html")}
            className="px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-white shadow-md hover:opacity-90 cursor-pointer font-book-sans"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Начать чтение новеллы
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookmarks.map((b) => (
            <div
              key={b.id}
              className="p-6 rounded-2xl border space-y-3 relative group transition-all"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-color)",
              }}
            >
              <div className="flex items-center justify-between gap-2 border-b pb-2" style={{ borderColor: "var(--border-color)" }}>
                <button
                  onClick={() => navigate(b.url)}
                  className="font-book-display text-sm font-bold flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" style={{ color: "var(--accent)" }} />
                  <span>{b.chapterTitle}</span>
                </button>
                <span className="text-[11px] opacity-50 font-mono">
                  {new Date(b.timestamp).toLocaleDateString("ru-RU")}
                </span>
              </div>

              <blockquote className="font-book-literata text-base sm:text-lg italic opacity-95 leading-relaxed pl-3 border-l-2" style={{ borderColor: "var(--accent)" }}>
                «{b.quote}»
              </blockquote>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => navigate(b.url)}
                  className="text-xs font-semibold hover:underline cursor-pointer font-book-sans"
                  style={{ color: "var(--accent)" }}
                >
                  Перейти к главе в тексте →
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(b.quote, b.chapterTitle, b.id)}
                    className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    title="Копировать цитату"
                  >
                    {copiedId === b.id ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Share2 className="w-4 h-4 opacity-70" />
                    )}
                  </button>

                  <button
                    onClick={() => removeBookmark(b.id)}
                    className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
                    title="Удалить закладку"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer Navigation */}
      <div className="pt-8 border-t flex justify-between items-center" style={{ borderColor: "var(--border-color)" }}>
        <button
          onClick={() => navigate("index.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans"
        >
          ← Оглавление
        </button>
        <button
          onClick={() => navigate("glava-1.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans flex items-center gap-1"
          style={{ color: "var(--accent)" }}
        >
          <span>К чтению новеллы</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
