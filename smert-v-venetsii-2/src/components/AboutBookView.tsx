import React from "react";
import { ArrowLeft, Film, Music } from "lucide-react";
import { useReader } from "../context/ReaderContext";
import { CREATION_HISTORY } from "../data/bookData";

export const AboutBookView: React.FC = () => {
  const { navigate } = useReader();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-14 space-y-12">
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
          {CREATION_HISTORY.title}
        </h1>
        <p className="font-book-literata text-base sm:text-lg opacity-80 max-w-xl mx-auto">
          {CREATION_HISTORY.summary}
        </p>
      </div>

      {/* Sections */}
      <div className="space-y-8">
        {CREATION_HISTORY.sections.map((sec, i) => (
          <div
            key={i}
            className="p-6 sm:p-8 rounded-2xl border space-y-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            <h2 className="font-book-display text-xl sm:text-2xl font-bold flex items-center gap-2.5" style={{ color: "var(--accent)" }}>
              <span className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold" style={{ backgroundColor: "var(--accent-soft)" }}>
                0{i + 1}
              </span>
              <span>{sec.heading}</span>
            </h2>

            <p className="font-book-literata text-base sm:text-lg leading-relaxed opacity-90 indent-4">
              {sec.text}
            </p>
          </div>
        ))}
      </div>

      {/* Legacy cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          className="p-6 rounded-2xl border space-y-2.5"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-color)",
          }}
        >
          <div className="flex items-center gap-2" style={{ color: "var(--accent)" }}>
            <Film className="w-5 h-5" />
            <h3 className="font-book-display text-lg font-bold">Фильм Лукино Висконти (1971)</h3>
          </div>
          <p className="text-xs sm:text-sm font-book-literata opacity-80 leading-relaxed">
            Шедевр мирового кино с Дирком Богардом в роли Ашенбаха и Бьёрном Андресеном в роли Тадзио. В картине Ашенбах сделан композитором, а лейтмотивом звучит Adagietto из 5-й симфонии Малера.
          </p>
        </div>

        <div
          className="p-6 rounded-2xl border space-y-2.5"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-color)",
          }}
        >
          <div className="flex items-center gap-2" style={{ color: "var(--accent)" }}>
            <Music className="w-5 h-5" />
            <h3 className="font-book-display text-lg font-bold">Опера Бенджамина Бриттена (1973)</h3>
          </div>
          <p className="text-xs sm:text-sm font-book-literata opacity-80 leading-relaxed">
            Последняя опера британского композитора, где партия Ашенбаха написана для тенора Питера Пирса, а партия Тадзио исполняется безмолвным танцовщиком под тембр гамелана.
          </p>
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="pt-8 border-t flex justify-between items-center" style={{ borderColor: "var(--border-color)" }}>
        <button
          onClick={() => navigate("analiz.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans"
        >
          ← Философский разбор
        </button>
        <button
          onClick={() => navigate("glava-1.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans flex items-center gap-1"
          style={{ color: "var(--accent)" }}
        >
          <span>Перейти к чтению (Глава I)</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
