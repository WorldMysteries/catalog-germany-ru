import { useState } from "react";
import { ArrowRight, BookOpen, ChevronDown } from "lucide-react";
import { analysis } from "../data/edition";
import { cn } from "../utils/cn";

export default function Analysis({ navigate }: { navigate: (route: string) => void }) {
  const [open, setOpen] = useState<string>("humanity");

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
      <p className="small-caps text-[var(--paper-gold)]">Анализ</p>
      <h1 className="display mt-3 max-w-3xl text-5xl font-semibold leading-tight sm:text-6xl">Что хотел сказать Гёте</h1>
      <p className="mt-5 max-w-2xl leading-relaxed text-[var(--paper-ink-soft)]">
        Шесть эссе о том, почему «Ифигения» — не просто пересказ Еврипида, а манифест гуманизма: о человечности, памяти, прозе и богах, которые живут в человеке.
      </p>

      <div className="mt-12 grid gap-10 lg:grid-cols-[340px_1fr]">
        {/* index */}
        <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
          {analysis.map((essay, i) => (
            <button
              key={essay.id}
              onClick={() => setOpen(essay.id)}
              className={cn(
                "card-hover shrink-0 rounded-2xl border p-5 text-left lg:w-full",
                open === essay.id
                  ? "border-[var(--paper-gold)] bg-[var(--paper-quote)]"
                  : "border-[var(--paper-line)] bg-[var(--paper-card)]"
              )}
            >
              <span className="display text-lg font-semibold text-[var(--paper-gold)]">0{i + 1}</span>
              <span className="display mt-1 block text-xl font-semibold leading-tight">{essay.title}</span>
              <span className="mt-2 block text-sm leading-relaxed text-[var(--paper-ink-soft)]">{essay.lead}</span>
            </button>
          ))}
        </div>

        {/* essay */}
        {analysis
          .filter((e) => e.id === open)
          .map((essay) => (
            <article key={essay.id} className="anim-fade min-w-0">
              <h2 className="display text-4xl font-semibold leading-tight sm:text-5xl">{essay.title}</h2>
              <p className="display mt-4 text-xl font-medium italic leading-relaxed text-[var(--paper-gold)] sm:text-2xl">{essay.lead}</p>
              <div className="reader-text mt-6 text-[17px] leading-[1.9]">
                {essay.paragraphs.map((p, i) => (
                  <p key={i} className={i === 0 ? "drop-cap" : undefined}>{p}</p>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <button onClick={() => navigate("act/3")} className="inline-flex items-center gap-2 rounded-full bg-[var(--paper-gold)] px-5 py-3 font-semibold text-[#221d15] transition-all hover:-translate-y-0.5">
                  <BookOpen className="h-4 w-4" /> Проверить по тексту · Акт III
                </button>
                <button onClick={() => navigate("")} className="inline-flex items-center gap-2 rounded-full border border-[var(--paper-line)] px-5 py-3 font-semibold transition-colors hover:border-[var(--paper-gold)] hover:text-[var(--paper-gold)]">
                  Каталог <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
      </div>

      <div className="mt-16 rounded-2xl border border-[var(--paper-gold)] bg-[var(--paper-quote)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="display text-3xl font-semibold">Прочитали анализ? Перечитайте сцены заново.</h3>
            <p className="mt-2 max-w-xl text-[var(--paper-ink-soft)]">
              После эссе пересказы звучат иначе: отказ Ифигении, «дай мне время» Тоаса и лебедь в саду читаются как один длинный разговор о том, что значит быть человеком.
            </p>
          </div>
          <button onClick={() => navigate("act/1")} className="inline-flex items-center gap-2 rounded-full bg-[#221d15] px-6 py-3 font-semibold text-[#f2ead2] transition-all hover:-translate-y-0.5">
            К чтению <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
