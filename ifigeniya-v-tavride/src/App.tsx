import { useEffect, useMemo, useState } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./components/Home";
import Reader from "./components/Reader";
import Characters from "./components/Characters";
import About from "./components/About";
import Analysis from "./components/Analysis";
import type { ReadingSettings } from "./types";

const DEFAULT_SETTINGS: ReadingSettings = { theme: "paper", fontSize: 18, lineHeight: 1.85 };

function loadSettings(): ReadingSettings {
  try {
    const raw = localStorage.getItem("ifigenia-settings");
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULT_SETTINGS;
}

function loadBookmarks(): Set<string> {
  try {
    const raw = localStorage.getItem("ifigenia-bookmarks");
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch {
    /* ignore */
  }
  return new Set();
}

export default function App() {
  const [route, setRoute] = useState<string>(() => window.location.hash.replace(/^#\/?/, ""));
  const [settings, setSettings] = useState<ReadingSettings>(loadSettings);
  const [bookmarks, setBookmarks] = useState<Set<string>>(loadBookmarks);

  useEffect(() => {
    const onHash = () => setRoute(window.location.hash.replace(/^#\/?/, ""));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("ifigenia-settings", JSON.stringify(settings));
    } catch {
      /* ignore */
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem("ifigenia-bookmarks", JSON.stringify([...bookmarks]));
    } catch {
      /* ignore */
    }
  }, [bookmarks]);

  const navigate = (r: string) => {
    window.location.hash = r ? `/${r}` : "/";
  };

  const toggleBookmark = (id: string) =>
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const view = useMemo(() => {
    const [head, tail] = route.split("/");
    if (head === "act" && tail) {
      const id = Number(tail);
      if (Number.isFinite(id) && id >= 1 && id <= 5) {
        return <Reader actId={id} navigate={navigate} settings={settings} onSettings={setSettings} bookmarks={bookmarks} toggleBookmark={toggleBookmark} />;
      }
    }
    if (route === "characters") return <Characters navigate={navigate} />;
    if (route === "about") return <About navigate={navigate} />;
    if (route === "analysis") return <Analysis navigate={navigate} />;
    return <Home navigate={navigate} />;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, settings, bookmarks]);

  return (
    <div data-theme={settings.theme} className="paper-noise min-h-screen bg-[var(--paper-bg)] text-[var(--paper-ink)]">
      <Header route={route} navigate={navigate} bookmarksCount={bookmarks.size} />
      <main className="pt-[64px]">{view}</main>
      <Footer navigate={navigate} />
    </div>
  );
}
