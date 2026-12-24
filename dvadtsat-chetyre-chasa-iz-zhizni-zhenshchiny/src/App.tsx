import { useEffect, useState } from 'react';

type Chapter = {
  slug: string;
  n: string;
  title: string;
  desc: string;
  min: number;
  time: string;
};

const CHAPTERS: Chapter[] = [
  { slug: 'glava-01.html', n: '01', title: 'Скандал за столом', desc: 'Мадам Анриэт убегает с молодым человеком, а тихий пансион на Ривьере спорит до оскорблений.', min: 6, time: 'Лето 1913 · Пансион' },
  { slug: 'glava-02.html', n: '02', title: '«Я не знаю, поступила бы я так»', desc: 'Миссис К. просит рассказчика остаться. Ей — шестьдесят семь, а рассказать она хочет про один день.', min: 5, time: 'Та же ночь · После ужина' },
  { slug: 'glava-03.html', n: '03', title: 'Вдова в поисках жизни', desc: 'Смерть мужа, взрослые сыновья и пустые годы. Почему она снова стала ходить в казино.', min: 6, time: 'Последняя неделя марта · 42 года' },
  { slug: 'glava-04.html', n: '04', title: 'Руки игрока', desc: 'Она читает игроков по рукам. Молодой поляк проигрывает всё за один вечер.', min: 6, time: 'Вечер · Игровой зал' },
  { slug: 'glava-05.html', n: '05', title: 'Дождь, скамейка и сто франков', desc: 'Она идёт за разбитым человеком в ночной дождь — и находит его на скамейке парка.', min: 6, time: 'Полночь · Дождь, парк' },
  { slug: 'glava-06.html', n: '06', title: 'Ночь, которой не было', desc: 'Скромная гостиница, чужой номер и утро, когда она впервые видит его спокойным.', min: 6, time: 'Ночь и утро · Гостиница' },
  { slug: 'glava-07.html', n: '07', title: 'Обед и исповедь', desc: 'Полдень, еда и признание: дипломат, наследство, закладные и кража у тёти.', min: 7, time: 'Полдень · Обед в казино' },
  { slug: 'glava-08.html', n: '08', title: 'Клятва в часовне', desc: 'Прогулка вдоль моря, колени в церкви и деньги, которые должны всё исправить.', min: 6, time: 'День · Побережье, часовня' },
  { slug: 'glava-09.html', n: '09', title: 'Вокзал, который ушёл', desc: 'Она собирает чемоданы и мчится вслед за поездом. Но поезд уходит без неё.', min: 5, time: 'Вечер · Вокзал' },
  { slug: 'glava-10.html', n: '10', title: 'Рулетка на следующее утро', desc: 'Он снова в казино — с её деньгами. Один жест перед толпой ломает всё.', min: 7, time: 'Следующее утро · Казино' },
];

const HERO_IMG = 'https://images.pexels.com/photos/34025114/pexels-photo-34025114.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=1600';
const CASINO_IMG = 'https://images.pexels.com/photos/29038882/pexels-photo-29038882.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940';
const ROULETTE_IMG = 'https://images.pexels.com/photos/7594187/pexels-photo-7594187.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940';
const RIVIERA_IMG = 'https://images.pexels.com/photos/28942047/pexels-photo-28942047.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940';

export default function App() {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [bookmark, setBookmark] = useState<{ slug: string; title: string } | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem('zweig-done') || '{}'));
      const bm = JSON.parse(localStorage.getItem('zweig-bookmark') || 'null');
      if (bm?.slug) setBookmark(bm);
    } catch {}
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const readCount = CHAPTERS.filter((c) => done[c.slug]).length;
  const totalMin = CHAPTERS.reduce((a, c) => a + c.min, 0) + 5;

  return (
    <div className="min-h-screen bg-paper text-ink antialiased">
      {/* Header */}
      <header className={`fixed inset-x-0 top-0 z-50 transition-all ${scrolled ? 'bg-paper/90 shadow-sm backdrop-blur' : 'bg-transparent'}`}>
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3.5">
          <a href="./" className="font-display text-lg font-bold tracking-tight sm:text-xl">
            Цвейг <span className="text-accent">· 24 часа</span>
          </a>
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            <a href="#contents" className="rounded-full px-3.5 py-2 text-sm font-semibold text-muted transition hover:bg-cream hover:text-ink">Оглавление</a>
            <a href="personazhi.html" className="rounded-full px-3.5 py-2 text-sm font-semibold text-muted transition hover:bg-cream hover:text-ink">Герои и места</a>
            <a href="o-knige.html" className="rounded-full px-3.5 py-2 text-sm font-semibold text-muted transition hover:bg-cream hover:text-ink">О новелле</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {readCount > 0 && (
              <span className="hidden rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-bold text-muted sm:block">
                Прочитано {readCount} / 10
              </span>
            )}
            <a href="glava-01.html" className="rounded-full bg-accent px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#822f22]">
              Начать чтение
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <img src={HERO_IMG} alt="Вход в казино Монте-Карло ночью" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-[#1a140d]" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center px-5 pb-16 pt-32 text-center text-[#f6efe3] sm:pt-40 sm:pb-20">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.28em] text-[#e8c987] sm:text-xs">Стефан Цвейг · Новелла · 1927</p>
          <h1 className="mt-5 max-w-4xl font-display text-5xl font-extrabold leading-[1.02] sm:text-7xl">
            Двадцать четыре<br />
            <span className="font-medium italic text-[#f0dfb8]">часа</span> из жизни<br />
            женщины
          </h1>
          <p className="mt-6 max-w-2xl font-serif text-base leading-relaxed text-[#e9e0cc] sm:text-lg">
            Шестьдесят семь лет «правильной» жизни — и один день, который весит больше всех остальных.
            Исповедь вдовы, которая в сорок два года в ночном Монте-Карло встретила молодого игрока
            и за сутки успела всё: спасти, любить и понять, что колесо не останавливается.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="glava-01.html" className="rounded-full bg-[#f6efe3] px-6 py-3 text-sm font-extrabold text-ink shadow-lg transition hover:-translate-y-0.5 hover:bg-white">
              Начать с эпизода 1 →
            </a>
            <a href="#contents" className="rounded-full border border-white/40 bg-black/20 px-6 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-black/35">
              Смотреть оглавление
            </a>
          </div>

          {bookmark && (
            <a href={bookmark.slug} className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#e8c987]/60 bg-[#e8c987]/15 px-4 py-2 text-sm font-semibold text-[#f0dfb8] backdrop-blur transition hover:bg-[#e8c987]/25">
              Ваша закладка: {bookmark.title || bookmark.slug} — продолжить
            </a>
          )}

          <blockquote className="mt-12 max-w-2xl border-t border-white/20 pt-6 font-display text-xl italic leading-relaxed text-[#f0dfb8] sm:text-2xl">
            «Всё, что я хочу вам рассказать, произошло на протяжении двадцати четырёх часов, а ведь я живу на свете уже шестьдесят семь лет»
            <span className="mt-3 block font-sans text-[11px] font-extrabold uppercase not-italic tracking-[0.22em] text-white/60">Миссис К. · из исповеди</span>
          </blockquote>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-line bg-cream">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-line px-5 lg:grid-cols-4">
          {[
            ['10', 'эпизодов', 'от скандала за столом до рулетки'],
            ['11', 'страниц чтения', 'включая послесловие'],
            [`${totalMin} мин`, 'на всё чтение', 'в спокойном темпе'],
            ['67 → 24', 'лет и часов', 'жизнь против одного дня'],
          ].map(([num, label, sub]) => (
            <div key={label} className="px-4 py-6 text-center sm:py-7">
              <p className="font-display text-3xl font-bold text-accent sm:text-4xl">{num}</p>
              <p className="mt-1 text-sm font-bold">{label}</p>
              <p className="mt-0.5 text-xs text-muted">{sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contents */}
      <main id="contents" className="mx-auto max-w-6xl px-5 py-14 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">Новелла по эпизодам</p>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-5xl">Десять эпизодов —<br />от скандала до рулетки</h2>
          </div>
          <p className="max-w-sm font-serif text-[15px] leading-relaxed text-muted">
            Деление на эпизоды — редакционное: в оригинале новелла едина. Каждый эпизод — подробный
            пересказ с ключевой сценой и списком действующих лиц.
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          {CHAPTERS.map((c) => (
            <a key={c.slug} href={c.slug} className="group flex gap-5 rounded-3xl border border-line bg-cream p-5 transition hover:-translate-y-0.5 hover:border-gold hover:shadow-[0_14px_36px_rgba(60,40,10,0.12)] sm:p-6">
              <div className="flex flex-col items-center gap-2">
                <span className="font-display text-4xl font-bold leading-none text-accent/90 group-hover:text-accent sm:text-5xl">{c.n}</span>
                {done[c.slug] ? (
                  <span className="rounded-full bg-emerald-700/10 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-800">✓ прочитано</span>
                ) : (
                  <span className="rounded-full border border-line px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-muted">{c.min} мин</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-gold">{c.time}</p>
                <h3 className="mt-1.5 font-display text-xl font-bold leading-snug sm:text-[22px]">{c.title}</h3>
                <p className="mt-1.5 font-serif text-[15px] leading-relaxed text-muted">{c.desc}</p>
                <p className="mt-3 text-sm font-bold text-accent">Читать эпизод →</p>
              </div>
            </a>
          ))}
        </div>

        {/* Epilogue */}
        <a href="epilog.html" className="group mt-6 flex gap-5 rounded-3xl border border-accent/30 bg-[#2b2419] p-6 text-[#f6efe3] transition hover:-translate-y-0.5 hover:shadow-xl sm:p-7">
          <div className="flex flex-col items-center gap-2">
            <span className="font-display text-4xl font-bold leading-none text-[#e8c987]">✦</span>
            <span className="rounded-full border border-white/25 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white/70">5 мин</span>
          </div>
          <div className="flex-1">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#e8c987]">Послесловие · Двадцать лет спустя</p>
            <h3 className="mt-1.5 font-display text-xl font-bold sm:text-2xl">Что осталось от двадцати четырёх часов</h3>
            <p className="mt-1.5 font-serif text-[15px] leading-relaxed text-[#ddd0b4]">
              Газета, самоубийство игрока и урок, который Цвейг ставит выше морали: почему миссис К. наконец перестала молчать.
            </p>
            <p className="mt-3 text-sm font-bold text-[#e8c987]">Читать послесловие →</p>
          </div>
        </a>

        {/* How reading works */}
        <section className="mt-16">
          <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">Чтение</p>
          <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Удобно читать —<br />как книгу, а не как статью</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: '◐', t: 'Три темы оформления', d: 'Бумага, ночь и сепия — переключение в одну секунду, тема запоминается.' },
              { icon: 'A+', t: 'Размер шрифта', d: 'Увеличивайте и уменьшайте текст прямо на странице. Шрифт сохраняется.' },
              { icon: '★', t: 'Закладки и прогресс', d: 'Ставьте закладку в любом месте — вернётесь точно к тому же абзацу.' },
              { icon: '← →', t: 'Навигация стрелками', d: 'Листайте эпизоды клавишами, переходите вперёд и назад — без поиска.' },
            ].map((f) => (
              <div key={f.t} className="rounded-3xl border border-line bg-cream p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper font-display text-lg font-bold text-accent">{f.icon}</div>
                <h3 className="mt-4 font-bold">{f.t}</h3>
                <p className="mt-1.5 font-serif text-[15px] leading-relaxed text-muted">{f.d}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 font-serif text-sm leading-relaxed text-muted">
            Лента прогресса показывает, сколько страницы осталось. Закладка и пройденные эпизоды хранятся
            только в вашем браузере — ничего никуда не отправляется.
          </p>
        </section>

        {/* Heroes preview */}
        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">Справочник</p>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Герои и места</h2>
            </div>
            <a href="personazhi.html" className="text-sm font-bold text-accent">Все герои и места →</a>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Миссис К.', 'Вдова, 42 года', 'Женщина, у которой не осталось роли. Один день, в котором она была собой.'],
              ['Молодой поляк', 'Дипломат, 24 года', 'Безымянный игрок, проигравший всё. Без имени — потому что для неё он сначала «питомец».'],
              ['Мадам Анриэт', '33 года', 'Жена и мать, уехавшая с незнакомцем. Скандал, с которого начинается новелла.'],
              ['Рассказчик', 'Австриец', 'Единственный слушатель. Слушает, не вмешивается — и потому исповедь существует.'],
            ].map(([name, meta, desc]) => (
              <a key={name} href="personazhi.html" className="rounded-3xl border border-line bg-cream p-6 transition hover:-translate-y-0.5 hover:border-gold">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-gold">{meta}</p>
                <h3 className="mt-2 font-display text-xl font-bold">{name}</h3>
                <p className="mt-2 font-serif text-[15px] leading-relaxed text-muted">{desc}</p>
              </a>
            ))}
          </div>
        </section>

        {/* About / quote block */}
        <section className="mt-16 grid gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-3xl border border-line">
            <img src={CASINO_IMG} alt="Казино Монте-Карло днём" className="h-56 w-full object-cover sm:h-64" />
            <div className="bg-cream p-6">
              <h3 className="font-display text-2xl font-bold">Казино как исповедальня</h3>
              <p className="mt-2 font-serif text-[15px] leading-relaxed text-muted">
                Она не приходила играть — она приходила смотреть на руки игроков. Рука выдаёт то, что прячет лицо:
                страх, надежду, отчаяние. Одна пара рук останавливает её взгляд — и с этого начинается всё.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <div className="overflow-hidden rounded-3xl border border-line">
              <img src={RIVIERA_IMG} alt="Закат над побережьем Лазурного берега" className="h-56 w-full object-cover sm:h-64" />
              <div className="bg-cream p-6">
                <h3 className="font-display text-2xl font-bold">Один день против всей жизни</h3>
                <p className="mt-2 font-serif text-[15px] leading-relaxed text-muted">
                  Цвейг не осуждает героиню. Он показывает, как дорого обходится «правильная» жизнь,
                  когда в человеке живёт ещё один, непрожитый день.
                </p>
              </div>
            </div>
            <a href="o-knige.html" className="rounded-3xl border border-line bg-[#2b2419] p-6 text-[#f6efe3] transition hover:-translate-y-0.5">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#e8c987]">О новелле · 1927</p>
              <p className="mt-2 font-display text-2xl font-bold leading-snug">Строение, переводы и экранизации — что стоит знать до чтения</p>
              <p className="mt-3 text-sm font-bold text-[#e8c987]">Открыть «О новелле» →</p>
            </a>
          </div>
        </section>

        <p className="drop-cap mt-14 max-w-3xl font-serif text-lg leading-relaxed">
          Эта книга — не собрание цитат, а попытка пройти новеллу заново: от скандала за столом,
          где женщина, знавшая молодого человека всего несколько часов, уезжает с ним, до той ночи
          в казино, когда миссис К., спустя двадцать лет молчания, наконец рассказывает, что
          произошло с ней самой.
        </p>

        {/* Final CTA */}
        <div className="mt-12 overflow-hidden rounded-3xl border border-line">
          <img src={ROULETTE_IMG} alt="Рулетка в казино" className="h-44 w-full object-cover" />
          <div className="bg-cream p-7 text-center sm:p-9">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">Один день. Один незнакомец.<br />Один жест перед толпой.</h2>
            <p className="mx-auto mt-3 max-w-xl font-serif text-[15px] leading-relaxed text-muted">
              Начните с первого эпизода — и листайте дальше стрелками. Закладка сохранит ваше место.
            </p>
            <a href="glava-01.html" className="mt-6 inline-block rounded-full bg-accent px-7 py-3.5 text-sm font-extrabold text-white shadow transition hover:-translate-y-0.5 hover:bg-[#822f22]">
              Начать чтение — эпизод 1 →
            </a>
          </div>
        </div>
      </main>

      <footer className="border-t border-line bg-cream">
        <div className="mx-auto max-w-6xl px-5 py-10 text-center">
          <p className="font-display text-lg font-bold">«Двадцать четыре часа из жизни женщины»</p>
          <p className="mt-1 text-sm text-muted">Стефан Цвейг · Vierundzwanzig Stunden aus dem Leben einer Frau · 1927</p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted">
            Страницы этого издания содержат редакционный пересказ по эпизодам и ключевые сцены, а не текст
            оригинала и не текст русского перевода. Навигация: <a className="font-semibold text-accent" href="#contents">оглавление</a>,{' '}
            <a className="font-semibold text-accent" href="glava-01.html">начало чтения</a>,{' '}
            <a className="font-semibold text-accent" href="personazhi.html">герои и места</a>,{' '}
            <a className="font-semibold text-accent" href="o-knige.html">о новелле</a>.
          </p>
        </div>
      </footer>
    </div>
  );
}
