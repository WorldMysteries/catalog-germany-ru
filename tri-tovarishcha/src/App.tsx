import { useEffect, useRef, useState } from "react";
import {
  pageById,
  pageFromFileName,
  pageTitle,
  mainHtmlFor,
  headerHtml,
  footerHtml
} from "../book-src/template.mjs";
import { mountBookPage } from "../book-src/runtime.mjs";

function initialPageId(): string {
  try {
    const pathname = window.location.pathname || "";
    const parts = pathname.split("/").filter(Boolean);
    const lastPart = parts.length ? parts[parts.length - 1] : "";
    if (lastPart && lastPart !== "index.html" && /\.html$/i.test(lastPart)) {
      const id = pageFromFileName(lastPart);
      if (id) return id;
    }
  } catch {
    /* песочница может ограничивать доступ к location */
  }
  return "index";
}

export function App() {
  const [pageId, setPageId] = useState<string>(initialPageId);
  const pendingHash = useRef<string>("");
  const goRef = useRef<(href: string, push?: boolean) => void>(() => {});
  const pageIdRef = useRef<string>(pageId);
  pageIdRef.current = pageId;

  const go = (href: string, push: boolean = true) => {
    const raw = String(href || "").trim();
    if (!raw) return;

    // Чистый якорь на текущей странице
    if (raw.startsWith("#")) {
      const id = decodeURIComponent(raw.slice(1));
      const el = document.getElementById(id);
      if (el) {
        const topOffset = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
        const y = el.getBoundingClientRect().top + window.scrollY - topOffset;
        window.scrollTo(0, Math.max(0, y));
      }
      return;
    }

    const hashIdx = raw.indexOf("#");
    const filePart = hashIdx >= 0 ? raw.slice(0, hashIdx) : raw;
    const hashPart = hashIdx >= 0 ? "#" + raw.slice(hashIdx + 1) : "";

    // Внешние ссылки не перехватываем
    if (/^(https?:|mailto:|tel:|\/\/)/i.test(filePart)) {
      window.location.href = raw;
      return;
    }

    const cleanFile = filePart.split("/").pop() || "index.html";
    const nextId = pageFromFileName(cleanFile) || "index";
    pendingHash.current = hashPart;

    if (push) {
      try {
        const urlToPush = cleanFile || "index.html";
        window.history.pushState({ bookPage: nextId }, "", urlToPush);
      } catch {
        /* в песочнице pushState может быть запрещён — продолжаем мягко без ошибки */
      }
    }

    if (nextId === pageIdRef.current) {
      // Остаёмся на той же странице — только перемещаем полосу прокрутки
      if (hashPart.match(/^#pos=/)) {
        const f = parseFloat(hashPart.slice(5)) || 0;
        const h = document.documentElement;
        window.scrollTo(0, (h.scrollHeight - h.clientHeight) * f);
      } else if (hashPart.length > 1) {
        const el = document.getElementById(decodeURIComponent(hashPart.slice(1)));
        if (el) el.scrollIntoView({ block: "start" });
      } else {
        window.scrollTo(0, 0);
      }
      pendingHash.current = "";
      return;
    }

    setPageId(nextId);
  };
  goRef.current = go;

  useEffect(() => {
    const onPop = () => {
      const id = initialPageId();
      pendingHash.current = window.location.hash || "";
      setPageId(id);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const page = pageById[pageId] || pageById.index;
  const chapter = (page as { chapter?: { slug: string; title: string; roman: string } }).chapter;

  useEffect(() => {
    document.title = pageTitle(pageId);
    const bodyClass = (page as { bodyClass?: string }).bodyClass || "page-home";
    document.body.className = bodyClass;
    document.body.setAttribute("data-page-id", pageId);
    if (chapter) {
      document.body.setAttribute("data-slug", chapter.slug);
      document.body.setAttribute("data-title", "Глава " + chapter.roman + ". " + chapter.title);
    } else {
      document.body.removeAttribute("data-slug");
      document.body.removeAttribute("data-title");
    }

    const initHash = pendingHash.current;
    pendingHash.current = "";
    if (!initHash) window.scrollTo(0, 0);

    const cleanup = (mountBookPage as (o: unknown) => () => void)({
      pageId,
      slug: chapter ? chapter.slug : "",
      title: chapter ? "Глава " + chapter.roman + ". " + chapter.title : "",
      spa: true,
      initialHash: initHash,
      onNavigate: (href: string) => goRef.current(href, true)
    });
    return cleanup;
    // page вычисляется из pageId — зависимость одна
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  return (
    <div className={(page as { bodyClass?: string }).bodyClass || "page-home"}>
      <div key={pageId}>
        <div dangerouslySetInnerHTML={{ __html: headerHtml(pageId) }} />
        <div dangerouslySetInnerHTML={{ __html: mainHtmlFor(pageId) }} />
        <div dangerouslySetInnerHTML={{ __html: footerHtml() }} />
      </div>
    </div>
  );
}

export default App;
