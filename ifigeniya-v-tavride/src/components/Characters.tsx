import { useState } from "react";
import { ArrowRight, MapPin, Users } from "lucide-react";
import { characters, acts } from "../data/edition";
import { cn } from "../utils/cn";

export default function Characters({ navigate }: { navigate: (route: string) => void }) {
  const [selected, setSelected] = useState<string>("ifigenia");
  const active = characters.find((c) => c.id === selected) ?? characters[0];

  const sceneLabel = (id: string) => {
    const [a, n] = id.split("-").map(Number);
    return `Акт ${acts[a - 1].roman}, яв. ${n}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
      <p className="small-caps text-[var(--paper-gold)]">Словарь героев и мест</p>
      <h1 className="display mt-3 max-w-3xl text-5xl font-semibold leading-tight sm:text-6xl">Действующие лица</h1>
      <p className="mt-5 max-w-2xl leading-relaxed text-[var(--paper-ink-soft)]">
        Шесть фигур, шесть судеб — и одна общая линия: научиться не бояться правды. Выберите героя слева, чтобы узнать его путь от первой сцены до финала.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[320px_1fr]">
        {/* list */}
        <div className="flex gap-3 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
          {characters.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelected(c.id)}
              className={cn(
                "card-hover shrink-0 rounded-2xl border p-4 text-left lg:w-full",
                selected === c.id
                  ? "border-[var(--paper-gold)] bg-[var(--paper-quote)]"
                  : "border-[var(--paper-line)] bg-[var(--paper-card)]"
              )}
            >
              <div className="flex items-center gap-3">
                <span className="display flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--paper-gold)] text-xl font-semibold text-[var(--paper-gold)]">
                  {c.name[0]}
                </span>
                <span className="min-w-0">
                  <span className="display block truncate text-xl font-semibold leading-tight">{c.name}</span>
                  <span className="ui block truncate text-[11px] uppercase tracking-wider text-[var(--paper-ink-faint)]">{c.role}</span>
                </span>
              </div>
              <p className="mt-2 line-clamp-1 text-sm italic text-[var(--paper-ink-soft)]">{c.short}</p>
            </button>
          ))}
        </div>

        {/* detail */}
        <article key={active.id} className="anim-fade rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-6 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="display text-4xl font-semibold sm:text-5xl">{active.name}</h2>
              <p className="ui mt-2 text-sm uppercase tracking-widest text-[var(--paper-ink-faint)]">{active.role}</p>
            </div>
            <span className="ui rounded-full border border-[var(--paper-line)] px-3 py-1.5 text-xs text-[var(--paper-ink-soft)]">
              {active.scenes.length} сцен
            </span>
          </div>

          <blockquote className="display mt-6 border-l-2 border-[var(--paper-gold)] pl-5 text-2xl font-medium italic leading-snug">
            {active.quote}
          </blockquote>

          <div className="reader-text mt-6 text-[17px] leading-[1.85]">
            <p className="drop-cap">{active.description}</p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-[var(--paper-quote)] p-5">
              <h4 className="small-caps text-[var(--paper-gold)]">Путь героя</h4>
              <p className="mt-2 text-sm leading-relaxed text-[var(--paper-ink-soft)]">{active.arc}</p>
            </div>
            <div className="rounded-xl bg-[var(--paper-quote)] p-5">
              <h4 className="small-caps text-[var(--paper-gold)]">Связи</h4>
              <p className="mt-2 text-sm leading-relaxed text-[var(--paper-ink-soft)]">{active.relations}</p>
            </div>
          </div>

          <h4 className="small-caps mt-8 text-[var(--paper-ink-faint)]">Где встречается</h4>
          <div className="mt-3 flex flex-wrap gap-2">
            {active.scenes.map((id) => (
              <button
                key={id}
                onClick={() => navigate(`act/${id.split("-")[0]}`)}
                className="ui inline-flex items-center gap-1.5 rounded-full border border-[var(--paper-line)] px-3 py-1.5 text-xs text-[var(--paper-ink-soft)] transition-colors hover:border-[var(--paper-gold)] hover:text-[var(--paper-gold)]"
              >
                <MapPin className="h-3.5 w-3.5" /> {sceneLabel(id)}
              </button>
            ))}
          </div>

          <button onClick={() => navigate("act/1")} className="mt-8 inline-flex items-center gap-2 font-semibold text-[var(--paper-gold)]">
            <Users className="h-4 w-4" /> Начать с первого акта <ArrowRight className="h-4 w-4" />
          </button>
        </article>
      </div>
    </div>
  );
}
