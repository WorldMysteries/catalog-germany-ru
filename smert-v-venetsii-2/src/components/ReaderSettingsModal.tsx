import React from "react";
import { X, Type, Volume2, Check } from "lucide-react";
import {
  useReader,
  ReaderFontSize,
  ReaderFontFamily,
  ReaderWidth,
  ReaderLineHeight,
  ReaderTheme,
} from "../context/ReaderContext";

interface ReaderSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ReaderSettingsModal: React.FC<ReaderSettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    theme,
    setTheme,
    fontSize,
    setFontSize,
    fontFamily,
    setFontFamily,
    contentWidth,
    setContentWidth,
    lineHeight,
    setLineHeight,
    audioPlaying,
    toggleAudio,
    audioVolume,
    setAudioVolume,
  } = useReader();

  if (!isOpen) return null;

  const fontSizes: { id: ReaderFontSize; label: string; preview: string }[] = [
    { id: "sm", label: "Мелкий", preview: "16 px" },
    { id: "md", label: "Стандарт", preview: "18 px" },
    { id: "lg", label: "Крупный", preview: "20 px" },
    { id: "xl", label: "Большой", preview: "22 px" },
    { id: "2xl", label: "Максимум", preview: "24 px" },
  ];

  const fonts: { id: ReaderFontFamily; name: string; sample: string; desc: string }[] = [
    {
      id: "serif",
      name: "Cormorant Garamond",
      sample: "Классическая книжная антиква",
      desc: "Изящный классический шрифт рубежа веков",
    },
    {
      id: "literata",
      name: "Literata",
      sample: "Современный литературный шрифт",
      desc: "Оптимизирован для долгого цифрового чтения",
    },
    {
      id: "sans",
      name: "Inter",
      sample: "Чистый современный гротеск",
      desc: "Четкий, контрастный и лаконичный",
    },
  ];

  const widths: { id: ReaderWidth; label: string; max: string }[] = [
    { id: "compact", label: "Компактная", max: "640 px" },
    { id: "optimal", label: "Книжная", max: "740 px" },
    { id: "wide", label: "Широкая", max: "860 px" },
  ];

  const lineHeights: { id: ReaderLineHeight; label: string; desc: string }[] = [
    { id: "normal", label: "1.6", desc: "Плотный" },
    { id: "relaxed", label: "1.8", desc: "Книжный" },
    { id: "loose", label: "2.0", desc: "Просторный" },
  ];

  const themes: { id: ReaderTheme; name: string; bg: string; text: string; border: string }[] = [
    { id: "paper", name: "Бумага", bg: "#fcfaf6", text: "#2b241e", border: "#e4dbc9" },
    { id: "sepia", name: "Сепия", bg: "#f3e9d7", text: "#3a2e22", border: "#d6c6ad" },
    { id: "night", name: "Ночь", bg: "#13161a", text: "#e4ded5", border: "#2b323c" },
    { id: "lido", name: "Лидо", bg: "#182022", text: "#e2e4dc", border: "#2f3c40" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />

      <div
        className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl shadow-2xl border flex flex-col"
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
            <Type className="w-5 h-5" style={{ color: "var(--accent)" }} />
            <h2 className="font-book-display text-xl font-bold">Настройки чтения</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5 opacity-70" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Theme Palette */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2.5 opacity-60 font-book-sans">
              Тема страницы
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                    theme === t.id ? "ring-2" : "hover:border-black/30 dark:hover:border-white/30"
                  }`}
                  style={{
                    backgroundColor: t.bg,
                    color: t.text,
                    borderColor: theme === t.id ? "var(--accent)" : t.border,
                  }}
                >
                  <span className="text-xs font-medium font-book-sans">{t.name}</span>
                  {theme === t.id && (
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: "var(--accent)" }}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Font Family */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2.5 opacity-60 font-book-sans">
              Гарнитура шрифта
            </label>
            <div className="space-y-2">
              {fonts.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFontFamily(f.id)}
                  className={`w-full p-3.5 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                    fontFamily === f.id ? "ring-1.5" : "hover:border-[var(--accent)]"
                  }`}
                  style={{
                    backgroundColor: fontFamily === f.id ? "var(--accent-soft)" : "var(--bg-surface)",
                    borderColor: fontFamily === f.id ? "var(--accent)" : "var(--border-color)",
                  }}
                >
                  <div>
                    <div
                      className="text-base font-bold"
                      style={{
                        fontFamily:
                          f.id === "serif"
                            ? "var(--font-serif)"
                            : f.id === "literata"
                            ? "var(--font-literata)"
                            : "var(--font-sans)",
                      }}
                    >
                      {f.name}
                    </div>
                    <div className="text-xs opacity-65 mt-0.5">{f.desc}</div>
                  </div>
                  {fontFamily === f.id && <Check className="w-4 h-4" style={{ color: "var(--accent)" }} />}
                </button>
              ))}
            </div>
          </div>

          {/* Font Size */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-semibold uppercase tracking-wider opacity-60 font-book-sans">
                Размер текста
              </label>
              <span className="text-xs opacity-65 font-book-sans">
                {fontSizes.find((s) => s.id === fontSize)?.preview}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {fontSizes.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setFontSize(s.id)}
                  className={`py-2 px-1 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    fontSize === s.id ? "ring-1.5" : "hover:border-[var(--accent)]"
                  }`}
                  style={{
                    backgroundColor: fontSize === s.id ? "var(--accent-soft)" : "var(--bg-surface)",
                    borderColor: fontSize === s.id ? "var(--accent)" : "var(--border-color)",
                  }}
                >
                  <span
                    className="font-bold"
                    style={{ fontSize: `${13 + idx * 2}px` }}
                  >
                    А
                  </span>
                  <span className="text-[10px] opacity-60">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Line Height & Width */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Line Height */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-60 font-book-sans">
                Интервал строк
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {lineHeights.map((lh) => (
                  <button
                    key={lh.id}
                    onClick={() => setLineHeight(lh.id)}
                    className={`py-2 px-1 rounded-lg border text-center transition-all cursor-pointer ${
                      lineHeight === lh.id ? "ring-1.5" : "hover:border-[var(--accent)]"
                    }`}
                    style={{
                      backgroundColor: lineHeight === lh.id ? "var(--accent-soft)" : "var(--bg-surface)",
                      borderColor: lineHeight === lh.id ? "var(--accent)" : "var(--border-color)",
                    }}
                  >
                    <div className="font-semibold text-xs">{lh.label}</div>
                    <div className="text-[10px] opacity-60">{lh.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Column Width */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 opacity-60 font-book-sans">
                Ширина полосы
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {widths.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setContentWidth(w.id)}
                    className={`py-2 px-1 rounded-lg border text-center transition-all cursor-pointer ${
                      contentWidth === w.id ? "ring-1.5" : "hover:border-[var(--accent)]"
                    }`}
                    style={{
                      backgroundColor: contentWidth === w.id ? "var(--accent-soft)" : "var(--bg-surface)",
                      borderColor: contentWidth === w.id ? "var(--accent)" : "var(--border-color)",
                    }}
                  >
                    <div className="font-semibold text-xs">{w.label}</div>
                    <div className="text-[10px] opacity-60">{w.max}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Soundscape Control */}
          <div
            className="p-4 rounded-xl border"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4" style={{ color: "var(--accent)" }} />
                <span className="font-book-display text-sm font-bold">Атмосфера венецианской лагуны</span>
              </div>
              <button
                onClick={toggleAudio}
                className="text-xs px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer text-white"
                style={{ backgroundColor: "var(--accent)" }}
              >
                {audioPlaying ? "Выключить" : "Включить"}
              </button>
            </div>
            <p className="text-xs opacity-70 mb-3">
              Генеративный синтез мягкого плеска воды каналов и далеких колокольных перезвонов кампанилы.
            </p>
            <div className="flex items-center gap-3">
              <span className="text-xs opacity-60">Громкость:</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={audioVolume}
                onChange={(e) => setAudioVolume(parseFloat(e.target.value))}
                className="flex-1 accent-[var(--accent)] cursor-pointer"
              />
              <span className="text-xs font-mono opacity-70">{Math.round(audioVolume * 100)}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
