import { BookOpen, ScrollText, Users, Feather, Library } from "lucide-react";
import { acts } from "../data/edition";

interface FooterProps {
  navigate: (route: string) => void;
}

export default function Footer({ navigate }: FooterProps) {
  return (
    <footer className="border-t border-[var(--paper-line)] bg-[var(--paper-deep)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--paper-gold)] text-[var(--paper-gold)]">
                <Library className="h-5 w-5" />
              </span>
              <span className="display text-xl font-semibold">Ифигения в Тавриде</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[var(--paper-ink-soft)]">
              Многостраничное издание трагедии Гёте: пять актов, двадцать сцен, словарь героев и анализ. Пересказ с ключевыми сценами.
            </p>
            <p className="mt-4 text-sm italic text-[var(--paper-ink-faint)]">«Боги обитают в груди людей»</p>
          </div>

          <div>
            <h4 className="small-caps text-[var(--paper-gold)]">Акты</h4>
            <ul className="mt-4 space-y-2.5">
              {acts.map((a) => (
                <li key={a.id}>
                  <button onClick={() => navigate(`act/${a.id}`)} className="text-sm text-[var(--paper-ink-soft)] transition-colors hover:text-[var(--paper-gold)]">
                    Акт {a.roman} · {a.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="small-caps text-[var(--paper-gold)]">Разделы</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button onClick={() => navigate("characters")} className="flex items-center gap-2 text-[var(--paper-ink-soft)] transition-colors hover:text-[var(--paper-gold)]">
                  <Users className="h-4 w-4" /> Персонажи
                </button>
              </li>
              <li>
                <button onClick={() => navigate("about")} className="flex items-center gap-2 text-[var(--paper-ink-soft)] transition-colors hover:text-[var(--paper-gold)]">
                  <Feather className="h-4 w-4" /> О пьесе и Гёте
                </button>
              </li>
              <li>
                <button onClick={() => navigate("analysis")} className="flex items-center gap-2 text-[var(--paper-ink-soft)] transition-colors hover:text-[var(--paper-gold)]">
                  <ScrollText className="h-4 w-4" /> Анализ
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="small-caps text-[var(--paper-gold)]">Страницы издания</h4>
            <p className="mt-4 text-sm leading-relaxed text-[var(--paper-ink-soft)]">
              Каждому акту и каждой сцене — отдельная страница. Можно читать издание целиком или открыть любой фрагмент.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href="catalog.html" className="ui inline-flex items-center gap-1.5 rounded-full border border-[var(--paper-line)] px-3 py-1.5 text-xs text-[var(--paper-ink)] transition-colors hover:border-[var(--paper-gold)] hover:text-[var(--paper-gold)]">
                <BookOpen className="h-3.5 w-3.5" /> Каталог
              </a>
              {acts.map((a) => (
                <a key={a.id} href={`act${a.id}.html`} className="ui inline-flex items-center gap-1.5 rounded-full border border-[var(--paper-line)] px-3 py-1.5 text-xs text-[var(--paper-ink)] transition-colors hover:border-[var(--paper-gold)] hover:text-[var(--paper-gold)]">
                  Акт {a.roman}
                </a>
              ))}
              <a href="characters.html" className="ui inline-flex items-center gap-1.5 rounded-full border border-[var(--paper-line)] px-3 py-1.5 text-xs text-[var(--paper-ink)] transition-colors hover:border-[var(--paper-gold)] hover:text-[var(--paper-gold)]">
                Герои
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--paper-line)] pt-6 text-xs text-[var(--paper-ink-faint)] sm:flex-row sm:items-center sm:justify-between">
          <span>Иоганн Вольфганг Гёте · «Iphigenie auf Tauris» · 1787 · По Еврипиду</span>
          <span>Темы, размер шрифта и закладки сохраняются в вашем браузере</span>
        </div>
      </div>
    </footer>
  );
}
