import {
  ArrowRight, BookOpen, Clock, Layers, Sun, Users,
  Bookmark, Search, Type, Feather, Landmark, Ship, ChevronRight,
} from "lucide-react";
import { acts, characters, quotes, meta, edition, actImage } from "../data/edition";

interface HomeProps {
  navigate: (route: string) => void;
}

export default function Home({ navigate }: HomeProps) {
  return (
    <div>
      {/* ---------- HERO ---------- */}
      <section className="relative overflow-hidden">
        <div className="relative h-[92svh] min-h-[560px] w-full">
          <img src="/images/hero.jpg" alt="Храм Дианы на берегу Тавриды" className="anim-zoom absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/45" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-black/30 [mask-image:linear-gradient(to_top,black,transparent)]" />
          <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-16 sm:px-6 lg:px-10">
            <p className="anim-rise small-caps text-[#e8d9a8]">Иоганн Вольфганг Гёте · 1787 · Трагедия в прозе</p>
            <h1 className="anim-rise delay-1 display mt-4 max-w-3xl text-6xl font-semibold leading-[0.95] text-[#fbf6e9] sm:text-7xl lg:text-8xl">
              Ифигения
              <br />
              в Тавриде
            </h1>
            <p className="anim-rise delay-2 mt-5 max-w-xl text-lg leading-relaxed text-[#efe6cf] sm:text-xl">
              Жрица Дианы, спасённая от алтаря и брошенная в чужой край, встречает брата — убийцу матери. Пьеса о том, как человечность побеждает ритуал, а правда — страх.
            </p>
            <div className="anim-rise delay-3 mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={() => navigate("act/1")}
                className="inline-flex items-center gap-2 rounded-full bg-[#c9a24b] px-6 py-3 font-semibold text-[#221d15] shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#d8b25e]"
              >
                <BookOpen className="h-5 w-5" /> Начать чтение · Акт I
              </button>
              <button
                onClick={() => navigate("about")}
                className="inline-flex items-center gap-2 rounded-full border border-[#e8d9a8]/70 px-6 py-3 font-semibold text-[#fbf6e9] transition-colors hover:bg-white/10"
              >
                О пьесе и Гёте <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="anim-rise delay-4 mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#efe6cf]">
              <span className="flex items-center gap-2"><Layers className="h-4 w-4 text-[#c9a24b]" /> 5 актов · 20 сцен</span>
              <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-[#c9a24b]" /> {String(meta.readingTime)}</span>
              <span className="flex items-center gap-2"><Users className="h-4 w-4 text-[#c9a24b]" /> 6 действующих лиц</span>
              <span className="flex items-center gap-2"><Landmark className="h-4 w-4 text-[#c9a24b]" /> По Еврипиду</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- INTRO ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="small-caps text-[var(--paper-gold)]">Аннотация</p>
            <h2 className="display mt-3 text-4xl font-semibold leading-tight sm:text-5xl">Пьеса, где побеждает не меч, а разговор</h2>
            <div className="reader-text mt-6 text-[17px] leading-[1.85]">
              <p className="drop-cap">
                Двенадцать лет Ифигения, дочь Агамемнона, служит жрицей Дианы в далёкой Тавриде. Богиня спасла её от жертвенного алтаря в Авлиде — и бросила в чужую землю. Однажды в храм приводят двух пленников. Один из них — Орест, родной брат, убийца матери.
              </p>
              <p>
                Вместо того чтобы вести их к алтарю, Ифигения кормит пленников, выслушивает исповедь брата и решает: она не будет убивать людей, которых полюбила. Так начинается спор, в котором человек впервые ставит жалость выше обряда, а правда — выше страха. Гёте написал эту трагедию прозой, и в ней нет ни одного убийства на сцене.
              </p>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {edition.facts.map((f) => (
                <div key={f.label} className="rounded-xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-4">
                  <div className="display text-3xl font-semibold text-[var(--paper-gold)]">{f.n}</div>
                  <div className="ui mt-1 text-xs leading-snug text-[var(--paper-ink-soft)]">{f.label}</div>
                </div>
              ))}
            </div>
          </div>
          <figure className="relative">
            <img src="/images/ifigenia.jpg" alt="Статуя жрицы в священной роще" className="h-[520px] w-full rounded-2xl border border-[var(--paper-line)] object-cover shadow-xl" />
            <figcaption className="absolute bottom-4 left-4 right-4 rounded-xl bg-black/55 px-4 py-3 text-sm text-[#f2ead2] backdrop-blur-sm">
              Жрица в священной роще. Ифигения — главная героиня пьесы и голос человечности.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- ACTS ---------- */}
      <section className="border-y border-[var(--paper-line)] bg-[var(--paper-deep)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="small-caps text-[var(--paper-gold)]">Содержание</p>
              <h2 className="display mt-3 text-4xl font-semibold sm:text-5xl">Пять актов — пять шагов к свободе</h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[var(--paper-ink-soft)]">
              Каждый акт — отдельная страница с пересказом всех сцен, ключевыми эпизодами и объяснением, что происходит. Можно читать по порядку или открыть любой акт.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {acts.map((act, i) => (
              <button
                key={act.id}
                onClick={() => navigate(`act/${act.id}`)}
                className="card-hover group overflow-hidden rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-card)] text-left"
              >
                <div className="relative h-44 overflow-hidden">
                  <img src={actImage(act)} alt={act.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-black/35" />
                  <span className="display absolute bottom-3 left-5 text-6xl font-bold text-[#fbf6e9]/90 drop-shadow">{act.roman}</span>
                  <span className="ui absolute right-4 top-4 rounded-full bg-black/45 px-3 py-1 text-xs text-[#f2ead2] backdrop-blur-sm">
                    {act.scenes.length} сцен
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="display text-2xl font-semibold leading-tight">{act.title}</h3>
                  <p className="mt-1 text-sm italic text-[var(--paper-gold)]">{act.motto}</p>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--paper-ink-soft)]">{act.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {act.themes.map((t) => (
                      <span key={t} className="ui rounded-full border border-[var(--paper-line)] px-2.5 py-1 text-[11px] uppercase tracking-wider text-[var(--paper-ink-soft)]">{t}</span>
                    ))}
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--paper-gold)]">
                    Читать акт {i + 1} <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </button>
            ))}

            <button onClick={() => navigate("characters")} className="card-hover group flex flex-col justify-between rounded-2xl border border-[var(--paper-gold)] bg-[var(--paper-gold)] p-6 text-left text-[#221d15]">
              <div>
                <Users className="h-8 w-8" />
                <h3 className="display mt-4 text-3xl font-semibold leading-tight">Словарь героев</h3>
                <p className="mt-3 text-sm leading-relaxed opacity-85">
                  Кто есть кто в Тавриде: жрица, брат, друг, царь, гонец и богиня за сценой. Путь каждого — от первой сцены до финала.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 font-semibold">
                Открыть словарь <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* ---------- QUOTES ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <p className="small-caps text-[var(--paper-gold)]">Слова, которые остались</p>
        <h2 className="display mt-3 max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">Четыре фразы, в которых — вся пьеса</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {quotes.map((q) => (
            <figure key={q.text} className="rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-6 sm:p-7">
              <Feather className="h-5 w-5 text-[var(--paper-gold)]" />
              <blockquote className="display mt-4 text-2xl font-medium italic leading-snug sm:text-[28px]">«{q.text}»</blockquote>
              <figcaption className="ui mt-4 text-xs uppercase tracking-widest text-[var(--paper-ink-faint)]">
                {q.who} · {q.where}
              </figcaption>
              <p className="mt-3 text-sm leading-relaxed text-[var(--paper-ink-soft)]">{q.note}</p>
            </figure>
          ))}
        </div>
      </section>

      {/* ---------- CHARACTERS PREVIEW ---------- */}
      <section className="border-y border-[var(--paper-line)] bg-[var(--paper-deep)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="small-caps text-[var(--paper-gold)]">Действующие лица</p>
              <h2 className="display mt-3 text-4xl font-semibold sm:text-5xl">Шесть судеб — один выбор</h2>
            </div>
            <button onClick={() => navigate("characters")} className="inline-flex items-center gap-2 font-semibold text-[var(--paper-gold)]">
              Все персонажи <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {characters.map((c) => (
              <button
                key={c.id}
                onClick={() => navigate("characters")}
                className="card-hover rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-6 text-left"
              >
                <div className="display flex h-12 w-12 items-center justify-center rounded-full border border-[var(--paper-gold)] text-2xl font-semibold text-[var(--paper-gold)]">
                  {c.name[0]}
                </div>
                <h3 className="display mt-4 text-2xl font-semibold">{c.name}</h3>
                <p className="ui mt-1 text-xs uppercase tracking-wider text-[var(--paper-ink-faint)]">{c.role}</p>
                <p className="mt-3 text-sm italic text-[var(--paper-ink-soft)]">{c.short}</p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--paper-ink-soft)]">{c.description.slice(0, 150)}…</p>
                <span className="mt-4 inline-block text-xs font-semibold text-[var(--paper-gold)]">встречается в {c.scenes.length} сценах</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- READING FEATURES ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="small-caps text-[var(--paper-gold)]">Чтение</p>
            <h2 className="display mt-3 text-4xl font-semibold leading-tight sm:text-5xl">Сделано для чтения, а не для листания</h2>
            <p className="mt-5 leading-relaxed text-[var(--paper-ink-soft)]">
              Как и в хорошем бумажном издании: страницы разделены по актам и сценам, каждая сцена начинается с места действия и действующих лиц, а ключевые эпизоды выделены. Настройки сохраняются в браузере — откройте издание позже, и всё будет как вы оставили.
            </p>
            <img src="/images/ship.jpg" alt="Корабль у берегов Тавриды на закате" className="mt-8 h-56 w-full rounded-2xl border border-[var(--paper-line)] object-cover" />
            <p className="mt-3 text-sm italic text-[var(--paper-ink-faint)]">Отправление в Грецию — финал пятого акта.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Sun, title: "Три темы оформления", text: "Бумага, пергамент и чернильная ночь — для чтения днём, вечером и при свечах." },
              { icon: Type, title: "Размер и интервал", text: "Меняйте кегль и межстрочный интервал под себя — от 16 до 22 пунктов." },
              { icon: Bookmark, title: "Закладки", text: "Отмечайте сцены, которые понравились. Закладки ждут вас при следующем визите." },
              { icon: Search, title: "Поиск по акту", text: "Ищите слово в пересказе сцены — совпадения подсвечиваются прямо в тексте." },
            ].map((f, idx) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--paper-quote)] text-[var(--paper-gold)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="display mt-4 text-xl font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--paper-ink-soft)]">{f.text}</p>
                  {idx === 3 && <p className="ui mt-3 text-[11px] uppercase tracking-widest text-[var(--paper-ink-faint)]">попробуйте в акте I</p>}
                </div>
              );
            })}
            <div className="rounded-2xl border border-[var(--paper-gold)] bg-[var(--paper-quote)] p-6 sm:col-span-2">
              <div className="flex items-start gap-4">
                <Ship className="mt-1 h-6 w-6 shrink-0 text-[var(--paper-gold)]" />
                <div>
                  <h3 className="display text-xl font-semibold">Прогресс чтения</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--paper-ink-soft)]">
                    Тонкая золотая лента вверху страницы показывает, сколько акта вы уже прочитали. Содержание слева всегда под рукой — можно прыгнуть к любой сцене.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- TIMELINE ---------- */}
      <section className="border-t border-[var(--paper-line)] bg-[var(--paper-deep)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
          <p className="small-caps text-[var(--paper-gold)]">История пьесы</p>
          <h2 className="display mt-3 text-4xl font-semibold sm:text-5xl">От Еврипида до наших дней</h2>
          <div className="relative mt-12">
            <div className="absolute bottom-2 left-[7px] top-2 w-px bg-[var(--paper-gold)]/50 md:left-1/2" />
            <div className="space-y-8">
              {edition.timeline.map((t, i) => (
                <div key={t.year} className={`relative flex gap-6 md:w-1/2 ${i % 2 ? "md:ml-auto md:pl-10 md:pr-0" : "md:pr-10"} pl-8 md:pl-0 ${i % 2 ? "md:pl-10" : ""}`}>
                  <span className="absolute left-0 top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--paper-gold)] bg-[var(--paper-bg)] md:left-auto" style={i % 2 ? { right: "calc(100% - 18px)", left: "auto" } : {}} />
                  <div className={`rounded-xl border border-[var(--paper-line)] bg-[var(--paper-card)] p-5 ${i % 2 ? "md:ml-auto" : ""}`}>
                    <div className="display text-2xl font-semibold text-[var(--paper-gold)]">{t.year}</div>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--paper-ink-soft)]">{t.event}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="relative overflow-hidden">
        <img src="/images/hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/60" />
        <div className="relative mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
          <p className="small-caps text-[#e8d9a8]">Начните с первого акта</p>
          <h2 className="display mt-4 text-4xl font-semibold leading-tight text-[#fbf6e9] sm:text-6xl">
            «Боги обитают в груди людей»
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-[#efe6cf]">
            Двадцать сцен, в которых жрица, брат, друг и царь учатся одному и тому же: не бояться правды.
          </p>
          <button
            onClick={() => navigate("act/1")}
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#c9a24b] px-7 py-3.5 font-semibold text-[#221d15] transition-all hover:-translate-y-0.5 hover:bg-[#d8b25e]"
          >
            <BookOpen className="h-5 w-5" /> Читать Акт I — «Таврида. Уединение»
          </button>
        </div>
      </section>
    </div>
  );
}
