import React from "react";
import { X, BookOpen, Users, MapPin, Sparkles, History, BookmarkCheck, ArrowRight } from "lucide-react";
import { useReader } from "../context/ReaderContext";
import { CHAPTERS } from "../data/bookData";

interface TableOfContentsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TableOfContentsModal: React.FC<TableOfContentsModalProps> = ({ isOpen, onClose }) => {
  const { currentRoute, navigate, readingProgress } = useReader();

  if (!isOpen) return null;

  const handleSelect = (url: string) => {
    navigate(url);
    onClose();
  };

  const extraPages = [
    { url: "personazhi.html", title: "Действующие лица", desc: "Ашенбах, Тадзио, пять вестников Танатоса", icon: Users },
    { url: "mesta.html", title: "Топография и места", desc: "Мюнхен, Лидо, гондола, лабиринт каналов", icon: MapPin },
    { url: "analiz.html", title: "Философский разбор", desc: "Платон, Ницше, Аполлон и Дионис, холера", icon: Sparkles },
    { url: "o-knige.html", title: "История создания", desc: "Густав Малер, барон Моес, Висконти (1971)", icon: History },
    { url: "zakladki.html", title: "Закладки и цитаты", desc: "Сохраненные фрагменты и заметки к тексту", icon: BookmarkCheck },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />

      <div
        className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl shadow-2xl border flex flex-col"
        style={{
          backgroundColor: "var(--bg-main)",
          borderColor: "var(--border-color)",
          color: "var(--text-main)",
        }}
      >
        {/* Header */}
        <div
          className="sticky top-0 z-10 px-6 py-4 border-b flex items-center justify-between backdrop-blur-md"
          style={{
            backgroundColor: "rgba(var(--bg-main), 0.95)",
            borderColor: "var(--border-color)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5" style={{ color: "var(--accent)" }} />
            <h2 className="font-book-display text-xl font-bold">Содержание издания</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5 opacity-70" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Main Book Cover / Home link */}
          <button
            onClick={() => handleSelect("index.html")}
            className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between group cursor-pointer ${
              currentRoute === "index.html" ? "ring-2" : "hover:border-[var(--accent)]"
            }`}
            style={{
              backgroundColor: currentRoute === "index.html" ? "var(--accent-soft)" : "var(--bg-surface)",
              borderColor: currentRoute === "index.html" ? "var(--accent)" : "var(--border-color)",
            }}
          >
            <div>
              <div className="text-xs uppercase tracking-widest font-semibold opacity-60 font-book-sans">
                Начало издания
              </div>
              <div className="font-book-display text-lg font-bold">Титул, оглавление и аннотация</div>
              <div className="text-xs opacity-70 mt-0.5">Обложка книги, эпиграф из Платона и статистика</div>
            </div>
            <ArrowRight className="w-5 h-5 opacity-50 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Chapters */}
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-wider mb-3 px-1 opacity-60 font-book-sans"
              style={{ color: "var(--text-muted)" }}
            >
              Пять глав новеллы
            </div>
            <div className="space-y-2">
              {CHAPTERS.map((ch) => {
                const isActive = currentRoute === ch.url;
                const progress = readingProgress[ch.id] || 0;

                return (
                  <button
                    key={ch.id}
                    onClick={() => handleSelect(ch.url)}
                    className={`w-full p-3.5 rounded-xl border text-left transition-all flex items-start gap-3.5 group cursor-pointer ${
                      isActive ? "ring-1.5" : "hover:border-[var(--accent)]"
                    }`}
                    style={{
                      backgroundColor: isActive ? "var(--accent-soft)" : "var(--bg-surface)",
                      borderColor: isActive ? "var(--accent)" : "var(--border-color)",
                    }}
                  >
                    <span
                      className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-book-display font-bold text-sm"
                      style={{
                        backgroundColor: isActive ? "var(--accent)" : "var(--bg-elevated)",
                        color: isActive ? "#ffffff" : "var(--accent)",
                      }}
                    >
                      {ch.roman}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-book-display text-base font-bold truncate group-hover:text-[var(--accent)] transition-colors">
                          Глава {ch.roman}: {ch.title}
                        </div>
                        <span className="text-[11px] opacity-60 whitespace-nowrap font-book-sans">
                          {ch.estimatedMinutes} мин
                        </span>
                      </div>
                      <div className="text-xs opacity-75 truncate mt-0.5 font-book-literata">
                        {ch.subtitle}
                      </div>

                      {progress > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 h-1 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${progress}%`, backgroundColor: "var(--accent)" }}
                            />
                          </div>
                          <span className="text-[10px] opacity-60">{progress}%</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Guide / Materials */}
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-wider mb-3 px-1 opacity-60 font-book-sans"
              style={{ color: "var(--text-muted)" }}
            >
              Справочный раздел и комментарии
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {extraPages.map((page) => {
                const Icon = page.icon;
                const isActive = currentRoute === page.url;

                return (
                  <button
                    key={page.url}
                    onClick={() => handleSelect(page.url)}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer group ${
                      isActive ? "ring-1.5" : "hover:border-[var(--accent)]"
                    }`}
                    style={{
                      backgroundColor: isActive ? "var(--accent-soft)" : "var(--bg-surface)",
                      borderColor: isActive ? "var(--accent)" : "var(--border-color)",
                    }}
                  >
                    <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: "var(--accent)" }} />
                    <div className="min-w-0">
                      <div className="font-book-display text-sm font-bold truncate group-hover:text-[var(--accent)] transition-colors">
                        {page.title}
                      </div>
                      <div className="text-[11px] opacity-65 line-clamp-1 mt-0.5">{page.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
