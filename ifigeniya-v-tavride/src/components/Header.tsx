import { useEffect, useState } from "react";
import { BookOpen, Library, ScrollText, Users, Feather, Menu, X, Bookmark } from "lucide-react";
import { acts } from "../data/edition";
import { cn } from "../utils/cn";

interface HeaderProps {
  route: string;
  navigate: (route: string) => void;
  bookmarksCount: number;
}

export default function Header({ route, navigate, bookmarksCount }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (r: string) => {
    setOpen(false);
    navigate(r);
  };

  const linkCls = (r: string) =>
    cn("nav-link ui text-[13px] tracking-wide transition-colors", route === r ? "active text-[var(--paper-gold)]" : "text-[var(--paper-ink-soft)] hover:text-[var(--paper-ink)]");

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-all duration-300",
        scrolled
          ? "border-[var(--paper-line)] bg-[var(--paper-bg)]/90 shadow-[0_8px_30px_-18px_rgba(60,48,20,0.5)] backdrop-blur-md"
          : "border-transparent bg-transparent"
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
        <button onClick={() => go("")} className="flex items-center gap-3 text-left">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--paper-gold)] text-[var(--paper-gold)]">
            <Library className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="display block text-xl font-semibold text-[var(--paper-ink)]">Ифигения в Тавриде</span>
            <span className="ui block text-[10px] uppercase tracking-[0.28em] text-[var(--paper-ink-faint)]">Гёте · 1787</span>
          </span>
        </button>

        <nav className="hidden items-center gap-7 lg:flex">
          <button className={linkCls("")} onClick={() => go("")}>Каталог</button>
          <div className="flex items-center gap-5">
            {acts.map((a) => (
              <button key={a.id} className={linkCls(`act/${a.id}`)} onClick={() => go(`act/${a.id}`)}>
                Акт {a.roman}
              </button>
            ))}
          </div>
          <button className={linkCls("characters")} onClick={() => go("characters")}>Персонажи</button>
          <button className={linkCls("about")} onClick={() => go("about")}>О пьесе</button>
          <button className={linkCls("analysis")} onClick={() => go("analysis")}>Анализ</button>
          <span className="flex items-center gap-1.5 text-[var(--paper-ink-faint)]" title="Закладки">
            <Bookmark className={cn("h-4 w-4", bookmarksCount > 0 && "fill-[var(--paper-gold)] text-[var(--paper-gold)]")} />
            <span className="ui text-xs">{bookmarksCount}</span>
          </span>
        </nav>

        <button
          className="flex items-center gap-2 rounded-full border border-[var(--paper-line)] px-3 py-2 text-[var(--paper-ink)] lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Меню"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          <span className="ui text-xs uppercase tracking-widest">Меню</span>
        </button>
      </div>

      {open && (
        <nav className="anim-fade space-y-1 border-t border-[var(--paper-line)] bg-[var(--paper-bg)] px-4 py-4 lg:hidden">
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--paper-deep)]" onClick={() => go("")}>
            <BookOpen className="h-4 w-4 text-[var(--paper-gold)]" /> Каталог
          </button>
          {acts.map((a) => (
            <button key={a.id} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--paper-deep)]" onClick={() => go(`act/${a.id}`)}>
              <ScrollText className="h-4 w-4 text-[var(--paper-gold)]" /> Акт {a.roman} · {a.title}
            </button>
          ))}
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--paper-deep)]" onClick={() => go("characters")}>
            <Users className="h-4 w-4 text-[var(--paper-gold)]" /> Персонажи
          </button>
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--paper-deep)]" onClick={() => go("about")}>
            <Feather className="h-4 w-4 text-[var(--paper-gold)]" /> О пьесе и Гёте
          </button>
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--paper-deep)]" onClick={() => go("analysis")}>
            <ScrollText className="h-4 w-4 text-[var(--paper-gold)]" /> Анализ
          </button>
        </nav>
      )}
    </header>
  );
}
