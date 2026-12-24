import React from "react";
import { BookOpen, Feather } from "lucide-react";
import { useReader } from "../context/ReaderContext";
import { CHAPTERS } from "../data/bookData";

export const Footer: React.FC = () => {
  const { navigate } = useReader();

  return (
    <footer
      className="border-t mt-20 pt-12 pb-16 transition-colors font-book-sans"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-color)",
        color: "var(--text-main)",
      }}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          {/* Column 1: Book Info */}
          <div className="space-y-3 sm:col-span-2 md:col-span-1">
            <div className="flex items-center gap-2" style={{ color: "var(--accent)" }}>
              <Feather className="w-5 h-5" />
              <span className="font-book-display text-lg font-bold">Смерть в Венеции</span>
            </div>
            <p className="text-xs opacity-75 leading-relaxed font-book-literata">
              Новелла Томаса Манна (1912). Электронное комментированное издание для неспешного и вдумчивого чтения с полным текстом, мифологическим словарем и историческим очерком.
            </p>
            <div className="text-[11px] opacity-60 font-mono">
              Der Tod in Venedig • S. Fischer Verlag
            </div>
          </div>

          {/* Column 2: Chapters */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider opacity-60">
              Главы новеллы
            </div>
            <ul className="space-y-1.5 text-xs opacity-80">
              {CHAPTERS.map((ch) => (
                <li key={ch.id}>
                  <button
                    onClick={() => navigate(ch.url)}
                    className="hover:underline hover:text-[var(--accent)] transition-colors cursor-pointer text-left"
                  >
                    Глава {ch.roman}. {ch.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Guide */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider opacity-60">
              Путеводитель
            </div>
            <ul className="space-y-1.5 text-xs opacity-80">
              <li>
                <button
                  onClick={() => navigate("personazhi.html")}
                  className="hover:underline hover:text-[var(--accent)] transition-colors cursor-pointer text-left"
                >
                  Действующие лица и проводники
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigate("mesta.html")}
                  className="hover:underline hover:text-[var(--accent)] transition-colors cursor-pointer text-left"
                >
                  Топография и атмосфера мест
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigate("analiz.html")}
                  className="hover:underline hover:text-[var(--accent)] transition-colors cursor-pointer text-left"
                >
                  Философский комментарий
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigate("o-knige.html")}
                  className="hover:underline hover:text-[var(--accent)] transition-colors cursor-pointer text-left"
                >
                  История создания и Малер
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigate("zakladki.html")}
                  className="hover:underline hover:text-[var(--accent)] transition-colors cursor-pointer text-left"
                >
                  Закладки и заметки читателя
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Reading Tools */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider opacity-60">
              Чтение издания
            </div>
            <p className="text-xs opacity-75 leading-relaxed font-book-literata">
              Все настройки шрифта, размера кегля, цветовой гаммы и сохраненные цитаты автоматически сохраняются в вашем браузере.
            </p>
            <div className="pt-1">
              <button
                onClick={() => navigate("index.html")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer"
                style={{ color: "var(--accent)" }}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Титульный лист и оглавление</span>
              </button>
            </div>
          </div>
        </div>

        {/* Colophon */}
        <div
          className="pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs opacity-60 text-center sm:text-left font-book-literata"
          style={{ borderColor: "var(--border-color)" }}
        >
          <div>
            «Смерть в Венеции» (Der Tod in Venedig) — Томас Манн, 1912.
          </div>
          <div className="text-[11px] font-mono">
            Мюнхен — Пола — Венеция (Лидо)
          </div>
        </div>
      </div>
    </footer>
  );
};
