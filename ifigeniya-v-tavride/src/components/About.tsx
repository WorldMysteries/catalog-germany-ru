import { BookOpen, Feather, Landmark, Quote } from "lucide-react";
import { edition, glossary } from "../data/edition";

export default function About({ navigate }: { navigate: (route: string) => void }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
      <p className="small-caps text-[var(--paper-gold)]">О пьесе и авторе</p>
      <h1 className="display mt-3 max-w-3xl text-5xl font-semibold leading-tight sm:text-6xl">Почему Гёте переписал Еврипида</h1>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_380px]">
        <div>
          <section>
            <h2 className="display flex items-center gap-3 text-3xl font-semibold">
              <Landmark className="h-7 w-7 text-[var(--paper-gold)]" /> О пьесе
            </h2>
            <div className="reader-text mt-5 text-[17px] leading-[1.85]">
              {edition.aboutPlay.map((p, i) => (
                <p key={i} className={i === 0 ? "drop-cap" : undefined}>{p}</p>
              ))}
            </div>
          </section>

          <section className="mt-14">
            <h2 className="display flex items-center gap-3 text-3xl font-semibold">
              <BookOpen className="h-7 w-7 text-[var(--paper-gold)]" /> История создания
            </h2>
            <ol className="relative mt-6 space-y-6 border-l border-[var(--paper-gold)]/50 pl-6">
              {edition.timeline.map((t) => (
                <li key={t.year} className="relative">
                  <span className="absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-[var(--paper-gold)] bg-[var(--paper-bg)]" />
                  <div className="display text-2xl font-semibold text-[var(--paper-gold)]">{t.year}</div>
                  <p className="mt-1 max-w-xl leading-relaxed text-[var(--paper-ink-soft)]">{t.event}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-14">
            <h2 className="display flex items-center gap-3 text-3xl font-semibold">
              <Quote className="h-7 w-7 text-[var(--paper-gold)]" /> О переводе
            </h2>
            <div className="reader-text mt-5 text-[17px] leading-[1.85]">
              <p>
                Пьеса переведена на русский язык несколько раз. Наиболее известны переводы Василия Водовозова (1874) и С. М. Соловьёва (1926), сохранившие прозаическую свободу речи оригинала. Страницы этого издания — редакционный пересказ сцен с ключевыми эпизодами: они помогут сориентироваться в сюжете и решить, стоит ли читать пьесу целиком. Стоит.
              </p>
            </div>
          </section>
        </div>

        <aside>
          <figure className="overflow-hidden rounded-2xl border border-[var(--paper-line)]">
            <img src="/images/goethe.jpg" alt="Гёте в старости" className="h-80 w-full object-cover" />
            <figcaption className="bg-[var(--paper-card)] px-5 py-4 text-sm text-[var(--paper-ink-soft)]">
              Иоганн Вольфганг Гёте, 1749–1832. Портрет в духе эпохи.
            </figcaption>
          </figure>

          <section className="mt-8 rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-6">
            <h3 className="display flex items-center gap-2 text-2xl font-semibold">
              <Feather className="h-5 w-5 text-[var(--paper-gold)]" /> Автор
            </h3>
            <div className="reader-text mt-4 text-[16px] leading-[1.8]">
              {edition.goethe.map((p, i) => (
                <p key={i} className={i === 0 ? "drop-cap" : undefined}>{p}</p>
              ))}
            </div>
          </section>

          <button
            onClick={() => navigate("act/1")}
            className="mt-6 w-full rounded-2xl bg-[var(--paper-gold)] px-6 py-4 text-left font-semibold text-[#221d15] transition-all hover:-translate-y-0.5"
          >
            <span className="display block text-2xl font-semibold">Читать пьесу</span>
            <span className="text-sm opacity-80">Начать с акта I — «Таврида. Уединение»</span>
          </button>
        </aside>
      </div>

      {/* glossary */}
      <section className="mt-16 border-t border-[var(--paper-line)] pt-12">
        <p className="small-caps text-[var(--paper-gold)]">Словарь мест и имён</p>
        <h2 className="display mt-3 text-4xl font-semibold">Мифологический путеводитель</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {glossary.map((g) => (
            <div key={g.term} className="rounded-xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-5">
              <h3 className="display text-xl font-semibold text-[var(--paper-gold)]">{g.term}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--paper-ink-soft)]">{g.def}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
