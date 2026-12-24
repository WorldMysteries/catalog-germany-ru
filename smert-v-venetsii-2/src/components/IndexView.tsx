import React from "react";
import {
  BookOpen,
  ArrowRight,
  Clock,
  Sparkles,
  Users,
  MapPin,
  History,
  BookmarkCheck,
  Quote,
  Feather,
} from "lucide-react";
import { useReader } from "../context/ReaderContext";
import { BOOK_METADATA, CHAPTERS } from "../data/bookData";

export const IndexView: React.FC = () => {
  const { navigate, readingProgress } = useReader();

  const companionPages = [
    {
      url: "personazhi.html",
      title: "Действующие лица",
      desc: "Густав фон Ашенбах, Тадзио, пять вестников Танатоса и обитатели Лидо",
      icon: Users,
    },
    {
      url: "mesta.html",
      title: "Топография и атмосфера",
      desc: "От Северного кладбища Мюнхена до Grand Hôtel des Bains и чумных каналов",
      icon: MapPin,
    },
    {
      url: "analiz.html",
      title: "Философский комментарий",
      desc: "Аполлон и Дионис, диалог Платона «Федр», красота как бездна и символ холеры",
      icon: Sparkles,
    },
    {
      url: "o-knige.html",
      title: "История создания и судьба",
      desc: "Поездка на Лидо в мае 1911 года, смерть Густава Малера, барон Моес и фильм Висконти",
      icon: History,
    },
    {
      url: "zakladki.html",
      title: "Закладки читателя",
      desc: "Сохраненные цитаты, избранные фрагменты текста и личные заметки",
      icon: BookmarkCheck,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-16 space-y-16">
      {/* Hero Book Cover Section */}
      <section className="text-center space-y-6 pt-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest font-book-sans" style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}>
          <Feather className="w-3.5 h-3.5" />
          <span>{BOOK_METADATA.author} • {BOOK_METADATA.year}</span>
        </div>

        <div className="space-y-2">
          <h1 className="font-book-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-none" style={{ color: "var(--text-main)" }}>
            {BOOK_METADATA.title}
          </h1>
          <div className="font-book-literata text-base sm:text-xl opacity-60 tracking-wider italic">
            {BOOK_METADATA.originalTitle}
          </div>
        </div>

        {/* Cover Art Image */}
        <div className="relative max-w-xl mx-auto rounded-2xl overflow-hidden shadow-2xl border aspect-[16/9] group" style={{ borderColor: "var(--border-color)" }}>
          <img
            src="/images/cover.jpg"
            alt="Венеция на рассвете — Томас Манн"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-6">
            <div className="text-left text-white">
              <div className="text-xs uppercase tracking-widest font-semibold text-amber-200/90 font-book-sans">
                Венецианская лагуна • 1912 год
              </div>
              <p className="font-book-literata text-sm sm:text-base opacity-90 max-w-md mt-1">
                «Город, рожденный из воды и предназначенный воде...»
              </p>
            </div>
          </div>
        </div>

        <p className="font-book-literata text-base sm:text-lg opacity-85 max-w-2xl mx-auto leading-relaxed">
          {BOOK_METADATA.description}
        </p>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => navigate("glava-1.html")}
            className="px-6 py-3.5 rounded-xl font-bold font-book-sans text-sm sm:text-base text-white shadow-lg transition-all hover:scale-102 flex items-center gap-2 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <BookOpen className="w-5 h-5" />
            <span>Начать чтение: Глава I</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>

          <button
            onClick={() => navigate("personazhi.html")}
            className="px-5 py-3.5 rounded-xl font-semibold font-book-sans text-sm sm:text-base border transition-all hover:border-[var(--accent)] flex items-center gap-2 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-color)",
            }}
          >
            <Users className="w-4 h-4" style={{ color: "var(--accent)" }} />
            <span>Действующие лица</span>
          </button>
        </div>

        {/* Edition Stats Bar */}
        <div
          className="p-4 rounded-2xl border grid grid-cols-2 sm:grid-cols-4 gap-4 text-center mt-6"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-color)",
          }}
        >
          <div>
            <div className="text-xl sm:text-2xl font-bold font-book-display" style={{ color: "var(--accent)" }}>
              {BOOK_METADATA.stats.chapters}
            </div>
            <div className="text-xs opacity-60 font-book-sans mt-0.5">Глав новеллы</div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold font-book-display" style={{ color: "var(--accent)" }}>
              ~{BOOK_METADATA.stats.words}
            </div>
            <div className="text-xs opacity-60 font-book-sans mt-0.5">Объем текста</div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold font-book-display" style={{ color: "var(--accent)" }}>
              {BOOK_METADATA.stats.estimatedReadingTime}
            </div>
            <div className="text-xs opacity-60 font-book-sans mt-0.5">Время чтения</div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold font-book-display" style={{ color: "var(--accent)" }}>
              1912
            </div>
            <div className="text-xs opacity-60 font-book-sans mt-0.5">Год публикации</div>
          </div>
        </div>
      </section>

      {/* Epigraph */}
      <section
        className="p-6 sm:p-8 rounded-2xl border text-center space-y-3 relative overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-color)",
        }}
      >
        <Quote className="w-10 h-10 mx-auto opacity-20" style={{ color: "var(--accent)" }} />
        <blockquote className="font-book-display text-lg sm:text-xl italic max-w-xl mx-auto opacity-90 leading-relaxed">
          {BOOK_METADATA.epigraph.text}
        </blockquote>
        <div className="text-xs font-semibold tracking-wider opacity-60 uppercase font-book-sans">
          {BOOK_METADATA.epigraph.source}
        </div>
      </section>

      {/* Chapters Table of Contents */}
      <section className="space-y-6">
        <div className="border-b pb-3 flex items-baseline justify-between" style={{ borderColor: "var(--border-color)" }}>
          <h2 className="font-book-display text-2xl sm:text-3xl font-bold">
            Оглавление — пять глав
          </h2>
          <span className="text-xs opacity-60 font-book-sans">Полный текст</span>
        </div>

        <div className="space-y-3.5">
          {CHAPTERS.map((ch) => {
            const progress = readingProgress[ch.id] || 0;

            return (
              <div
                key={ch.id}
                onClick={() => navigate(ch.url)}
                className="p-5 rounded-2xl border transition-all hover:border-[var(--accent)] hover:shadow-md group cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-color)",
                }}
              >
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-book-display font-bold text-base flex-shrink-0"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--accent)",
                    }}
                  >
                    {ch.roman}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-book-display text-lg sm:text-xl font-bold group-hover:text-[var(--accent)] transition-colors truncate">
                        Глава {ch.roman}: {ch.title}
                      </h3>
                    </div>
                    <p className="font-book-literata text-xs sm:text-sm opacity-75 mt-1 line-clamp-1">
                      {ch.subtitle}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-60 mt-2 font-book-sans">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        ~{ch.estimatedMinutes} мин
                      </span>
                      <span>•</span>
                      <span>{ch.wordCount} слов</span>
                    </div>

                    {progress > 0 && (
                      <div className="mt-2.5 flex items-center gap-2 max-w-xs">
                        <div className="flex-1 h-1 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${progress}%`, backgroundColor: "var(--accent)" }}
                          />
                        </div>
                        <span className="text-[10px] opacity-60 font-mono">{progress}% прочитано</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <span className="text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity font-book-sans" style={{ color: "var(--accent)" }}>
                    Читать
                  </span>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center border group-hover:bg-[var(--accent)] group-hover:text-white transition-all"
                    style={{ borderColor: "var(--border-color)" }}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Companion Sections */}
      <section className="space-y-6">
        <div className="border-b pb-3" style={{ borderColor: "var(--border-color)" }}>
          <h2 className="font-book-display text-2xl sm:text-3xl font-bold">
            Путеводитель по новелле
          </h2>
          <p className="text-xs opacity-65 mt-1 font-book-literata">
            Справочные материалы, разбор поэтики и историко-культурный контекст
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {companionPages.map((page) => {
            const Icon = page.icon;

            return (
              <div
                key={page.url}
                onClick={() => navigate(page.url)}
                className="p-5 rounded-2xl border transition-all hover:border-[var(--accent)] hover:shadow-md group cursor-pointer flex items-start gap-4"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-color)",
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-book-display text-base font-bold group-hover:text-[var(--accent)] transition-colors">
                    {page.title}
                  </h3>
                  <p className="font-book-literata text-xs opacity-70 mt-1 leading-relaxed">
                    {page.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
