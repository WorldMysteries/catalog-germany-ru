import React from "react";
import { ArrowLeft, MapPin } from "lucide-react";
import { useReader } from "../context/ReaderContext";
import { LOCATIONS } from "../data/bookData";

export const LocationsView: React.FC = () => {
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
          Топография и атмосфера
        </h1>
        <p className="font-book-literata text-base sm:text-lg opacity-80 max-w-xl mx-auto">
          География странствия Ашенбаха: от Северного кладбища Мюнхена до черной гондолы, песчаной отмели Лидо и чумных переулков Венеции
        </p>
      </div>

      {/* Locations List */}
      <div className="space-y-10">
        {LOCATIONS.map((loc) => (
          <div
            key={loc.id}
            className="rounded-2xl border overflow-hidden shadow-xs space-y-0"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            {loc.imageUrl && (
              <div className="relative h-48 sm:h-64 overflow-hidden">
                <img
                  src={loc.imageUrl}
                  alt={loc.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-4 sm:p-6">
                  <div className="text-white">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-amber-200 font-book-sans">
                      {loc.region}
                    </span>
                    <h2 className="font-book-display text-xl sm:text-2xl font-bold leading-tight">
                      {loc.name}
                    </h2>
                  </div>
                </div>
              </div>
            )}

            <div className="p-6 sm:p-8 space-y-4">
              {!loc.imageUrl && (
                <div className="border-b pb-3" style={{ borderColor: "var(--border-color)" }}>
                  <span className="text-xs uppercase tracking-wider opacity-60 font-book-sans">
                    {loc.region}
                  </span>
                  <h2 className="font-book-display text-2xl font-bold mt-1" style={{ color: "var(--accent)" }}>
                    {loc.name}
                  </h2>
                </div>
              )}

              <div className="flex items-center gap-2 text-xs font-semibold font-book-sans opacity-75">
                <MapPin className="w-4 h-4" style={{ color: "var(--accent)" }} />
                <span>Атмосфера: {loc.atmosphere}</span>
              </div>

              <p className="font-book-literata text-base sm:text-lg leading-relaxed opacity-90">
                {loc.description}
              </p>

              <div
                className="p-4 rounded-xl border text-xs sm:text-sm font-book-literata italic"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-color)",
                }}
              >
                <span className="font-bold not-italic">Мифологический смысл: </span>
                {loc.symbolism}
              </div>

              <div className="flex items-center gap-2 pt-2 text-xs opacity-75 font-book-sans">
                <span className="font-semibold">Главы новеллы:</span>
                {loc.chapters.map((chId) => (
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
          </div>
        ))}
      </div>

      {/* Footer Navigation */}
      <div className="pt-8 border-t flex justify-between items-center" style={{ borderColor: "var(--border-color)" }}>
        <button
          onClick={() => navigate("personazhi.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans"
        >
          ← Действующие лица
        </button>
        <button
          onClick={() => navigate("analiz.html")}
          className="text-xs font-semibold uppercase tracking-wider hover:underline cursor-pointer font-book-sans flex items-center gap-1"
          style={{ color: "var(--accent)" }}
        >
          <span>Философский разбор</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
