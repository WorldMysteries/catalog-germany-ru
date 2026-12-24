import React from "react";
import { Sparkles, ArrowLeft } from "lucide-react";
import { useReader } from "../context/ReaderContext";
import { CHARACTERS } from "../data/bookData";

export const CharactersView: React.FC = () => {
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
          Действующие лица
        </h1>
        <p className="font-book-literata text-base sm:text-lg opacity-80 max-w-xl mx-auto">
          Психологические портреты, мифологические прототипы и символика персонажей «Смерти в Венеции»
        </p>
      </div>

      {/* Characters List */}
      <div className="space-y-8">
        {CHARACTERS.map((char) => (
          <div
            key={char.id}
            className="p-6 sm:p-8 rounded-2xl border space-y-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b pb-4" style={{ borderColor: "var(--border-color)" }}>
              <div>
                <h2 className="font-book-display text-2xl font-bold" style={{ color: "var(--accent)" }}>
                  {char.name}
                </h2>
                <div className="text-xs font-mono opacity-60 italic mt-0.5">{char.originalName}</div>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full font-book-sans self-start" style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}>
                {char.role}
              </span>
            </div>

            {char.prototype && (
              <div className="text-xs opacity-75 font-book-sans flex items-start gap-1.5">
                <span className="font-bold">Прототип:</span>
                <span>{char.prototype}</span>
              </div>
            )}

            <p className="font-book-literata text-base sm:text-lg leading-relaxed opacity-90">
              {char.description}
            </p>

            <div
              className="p-4 rounded-xl border flex items-start gap-2.5 text-xs sm:text-sm font-book-literata italic"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-color)",
              }}
            >
              <Sparkles className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "var(--accent)" }} />
              <div>
                <span className="font-bold not-italic">Символический подтекст: </span>
                {char.symbolism}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 text-xs opacity-75 font-book-sans">
              <span className="font-semibold">Появление в главах:</span>
              {char.chapters.map((chId) => (
                <button
                  key={chId}
                  onClick={() => navigate(`${chId}.html`)}
                  className="px-2.5 py-1 rounded-md border hover:border-[var(--accent)] transition-colors cursor-pointer"
                  style={{ borderColor: "var(--border-color)" }}
                >
                  Глава {chId.replace("glava-", "").toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Navigation */}
      <div className="pt-8 border-t flex justify-between items-center" style={{ borderColor: "var(--border-color)" }}>
        <button
          onClick={() => navigate("index.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans"
        >
          ← Оглавление
        </button>
        <button
          onClick={() => navigate("mesta.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans flex items-center gap-1"
          style={{ color: "var(--accent)" }}
        >
          <span>Топография и места</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
