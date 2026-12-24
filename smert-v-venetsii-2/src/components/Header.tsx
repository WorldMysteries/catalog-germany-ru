import React, { useState, useEffect } from "react";
import {
  Volume2,
  VolumeX,
  Sliders,
  Bookmark,
  Search,
  Maximize2,
  Minimize2,
  Menu,
  Palette,
  Check,
} from "lucide-react";
import { useReader, ReaderTheme } from "../context/ReaderContext";
import { CHAPTERS } from "../data/bookData";

interface HeaderProps {
  onOpenSettings: () => void;
  onOpenToc: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings, onOpenToc }) => {
  const {
    theme,
    setTheme,
    audioPlaying,
    toggleAudio,
    zenMode,
    toggleZenMode,
    bookmarks,
    setSearchOpen,
    currentRoute,
    navigate,
  } = useReader();

  const [scrollProgress, setScrollProgress] = useState(0);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

  // Track scroll progress
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const current = (window.scrollY / totalHeight) * 100;
        setScrollProgress(Math.min(100, Math.max(0, current)));
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const themes: { id: ReaderTheme; name: string; bg: string; text: string; border: string }[] = [
    { id: "paper", name: "Бумага", bg: "#fcfaf6", text: "#2b241e", border: "#e4dbc9" },
    { id: "sepia", name: "Сепия", bg: "#f3e9d7", text: "#3a2e22", border: "#d6c6ad" },
    { id: "night", name: "Ночь", bg: "#13161a", text: "#e4ded5", border: "#2b323c" },
    { id: "lido", name: "Лидо", bg: "#182022", text: "#e2e4dc", border: "#2f3c40" },
  ];

  const currentChapter = CHAPTERS.find((c) => c.url === currentRoute);

  return (
    <>
      {/* Scroll Progress Bar at the top */}
      <div className="fixed top-0 left-0 right-0 h-1 z-50 bg-black/5 dark:bg-white/5">
        <div
          className="h-full transition-all duration-150 ease-out"
          style={{
            width: `${scrollProgress}%`,
            backgroundColor: "var(--accent)",
          }}
        />
      </div>

      <header
        className={`sticky top-0 z-40 backdrop-blur-md border-b transition-colors duration-200 ${
          zenMode ? "opacity-0 hover:opacity-100 transition-opacity" : ""
        }`}
        style={{
          backgroundColor: "rgba(var(--bg-main), 0.92)",
          borderColor: "var(--border-color)",
        }}
      >
        <div className="max-w-6xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-3">
          {/* Left: Menu & Book Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onOpenToc}
              className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center gap-2 cursor-pointer"
              title="Оглавление и разделы"
              aria-label="Оглавление"
            >
              <Menu className="w-5 h-5" style={{ color: "var(--text-main)" }} />
              <span className="hidden md:inline text-xs font-medium uppercase tracking-widest opacity-80">
                Оглавление
              </span>
            </button>

            <div className="h-4 w-px bg-black/10 dark:bg-white/10 hidden sm:block" />

            <button
              onClick={() => navigate("index.html")}
              className="text-left min-w-0 group cursor-pointer"
            >
              <div
                className="font-book-display text-base sm:text-lg font-bold tracking-tight truncate group-hover:opacity-80 transition-opacity"
                style={{ color: "var(--accent)" }}
              >
                Смерть в Венеции
              </div>
              <div
                className="text-[11px] uppercase tracking-wider truncate opacity-65 font-book-sans"
                style={{ color: "var(--text-muted)" }}
              >
                {currentChapter ? `${currentChapter.roman}. ${currentChapter.title}` : "Томас Манн"}
              </div>
            </button>
          </div>

          {/* Right: Controls Toolbar */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Search */}
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              title="Поиск по тексту (Ctrl+K)"
              aria-label="Поиск"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "var(--text-main)" }} />
            </button>

            {/* Ambient Venice Audio */}
            <button
              onClick={toggleAudio}
              className={`p-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                audioPlaying ? "ring-1 ring-inset" : ""
              }`}
              style={{
                color: audioPlaying ? "var(--accent)" : "var(--text-main)",
                borderColor: "var(--accent)",
                backgroundColor: audioPlaying ? "var(--accent-soft)" : "transparent",
              }}
              title={audioPlaying ? "Выключить звуки Венеции" : "Включить звуки лагуны (плеск волн и колокола)"}
              aria-label="Атмосфера"
            >
              {audioPlaying ? (
                <>
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
                  <span className="hidden lg:inline text-xs font-book-sans font-medium">Лагуна</span>
                </>
              ) : (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 opacity-70" />
              )}
            </button>

            {/* Quick Theme Switcher */}
            <div className="relative">
              <button
                onClick={() => setThemeMenuOpen(!themeMenuOpen)}
                className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer flex items-center gap-1"
                title="Тема оформления"
                aria-label="Сменить тему"
              >
                <Palette className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "var(--text-main)" }} />
              </button>

              {themeMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setThemeMenuOpen(false)}
                  />
                  <div
                    className="absolute right-0 mt-2 w-44 rounded-xl shadow-xl border py-2 z-20"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-color)",
                    }}
                  >
                    <div
                      className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider opacity-60 font-book-sans"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Цветовая гамма
                    </div>
                    {themes.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setTheme(t.id);
                          setThemeMenuOpen(false);
                        }}
                        className="w-full px-3 py-2 flex items-center justify-between text-sm hover:opacity-85 cursor-pointer text-left"
                        style={{ color: "var(--text-main)" }}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-4 h-4 rounded-full border shadow-xs"
                            style={{ backgroundColor: t.bg, borderColor: t.border }}
                          />
                          <span>{t.name}</span>
                        </div>
                        {theme === t.id && <Check className="w-4 h-4" style={{ color: "var(--accent)" }} />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Typography / Settings */}
            <button
              onClick={onOpenSettings}
              className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              title="Настройки чтения (шрифт, размер, интервал)"
              aria-label="Настройки текста"
            >
              <Sliders className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "var(--text-main)" }} />
            </button>

            {/* Bookmarks */}
            <button
              onClick={() => navigate("zakladki.html")}
              className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer relative"
              title="Закладки и избранные цитаты"
              aria-label="Закладки"
            >
              <Bookmark className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "var(--text-main)" }} />
              {bookmarks.length > 0 && (
                <span
                  className="absolute top-1 right-1 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {bookmarks.length}
                </span>
              )}
            </button>

            {/* Zen Distraction-Free Mode */}
            <button
              onClick={toggleZenMode}
              className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer hidden sm:block"
              title={zenMode ? "Выйти из режима дзен" : "Режим без отвлечений (Дзен)"}
              aria-label="Режим чтения"
            >
              {zenMode ? (
                <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "var(--accent)" }} />
              ) : (
                <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "var(--text-main)" }} />
              )}
            </button>
          </div>
        </div>
      </header>
    </>
  );
};
