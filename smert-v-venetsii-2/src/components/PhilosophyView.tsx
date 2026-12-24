import React from "react";
import { ArrowLeft } from "lucide-react";
import { useReader } from "../context/ReaderContext";
import { PHILOSOPHY_THEMES } from "../data/bookData";

export const PhilosophyView: React.FC = () => {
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
          Философский комментарий
        </h1>
        <p className="font-book-literata text-base sm:text-lg opacity-80 max-w-xl mx-auto">
          Скрытые пласты новеллы: платонический эрос, эстетика Ницше, метафора морального распада и предчувствие гибели европейского гуманизма
        </p>
      </div>

      {/* Themes List */}
      <div className="space-y-10">
        {PHILOSOPHY_THEMES.map((item) => (
          <div
            key={item.id}
            className="p-6 sm:p-8 rounded-2xl border space-y-5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            <div className="border-b pb-4" style={{ borderColor: "var(--border-color)" }}>
              <div className="text-xs font-mono opacity-60 uppercase tracking-wider mb-1">
                {item.germanTerm}
              </div>
              <h2 className="font-book-display text-2xl sm:text-3xl font-bold" style={{ color: "var(--accent)" }}>
                {item.title}
              </h2>
            </div>

            <blockquote
              className="p-4 rounded-xl border-l-3 italic font-book-literata text-sm sm:text-base opacity-90"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--accent)",
              }}
            >
              {item.epigraph}
            </blockquote>

            <div className="space-y-4 font-book-literata text-base sm:text-lg leading-relaxed opacity-90">
              {item.content.map((paragraph, idx) => (
                <p key={idx} className="indent-4 sm:indent-6">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Navigation */}
      <div className="pt-8 border-t flex justify-between items-center" style={{ borderColor: "var(--border-color)" }}>
        <button
          onClick={() => navigate("mesta.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans"
        >
          ← Топография и места
        </button>
        <button
          onClick={() => navigate("o-knige.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans flex items-center gap-1"
          style={{ color: "var(--accent)" }}
        >
          <span>История создания</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
