import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Footnote } from "../data/bookData";
import { veniceAudio } from "../utils/audioAmbiance";

export type ReaderTheme = "paper" | "sepia" | "night" | "lido";
export type ReaderFontSize = "sm" | "md" | "lg" | "xl" | "2xl";
export type ReaderFontFamily = "serif" | "literata" | "sans";
export type ReaderWidth = "compact" | "optimal" | "wide";
export type ReaderLineHeight = "normal" | "relaxed" | "loose";

export interface BookmarkItem {
  id: string;
  chapterId: string;
  chapterTitle: string;
  url: string;
  quote: string;
  timestamp: number;
  note?: string;
}

interface ReaderContextType {
  theme: ReaderTheme;
  setTheme: (theme: ReaderTheme) => void;
  fontSize: ReaderFontSize;
  setFontSize: (size: ReaderFontSize) => void;
  fontFamily: ReaderFontFamily;
  setFontFamily: (font: ReaderFontFamily) => void;
  contentWidth: ReaderWidth;
  setContentWidth: (width: ReaderWidth) => void;
  lineHeight: ReaderLineHeight;
  setLineHeight: (lh: ReaderLineHeight) => void;
  zenMode: boolean;
  setZenMode: (zen: boolean) => void;
  toggleZenMode: () => void;
  audioPlaying: boolean;
  toggleAudio: () => void;
  audioVolume: number;
  setAudioVolume: (vol: number) => void;
  bookmarks: BookmarkItem[];
  addBookmark: (bookmark: Omit<BookmarkItem, "id" | "timestamp">) => void;
  removeBookmark: (id: string) => void;
  isBookmarked: (quote: string) => boolean;
  readingProgress: Record<string, number>;
  setChapterProgress: (chapterId: string, progress: number) => void;
  activeFootnote: Footnote | null;
  setActiveFootnote: (fn: Footnote | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  currentRoute: string;
  navigate: (url: string) => void;
}

const ReaderContext = createContext<ReaderContextType | undefined>(undefined);

const LOCAL_STORAGE_THEME = "death_in_venice_theme";
const LOCAL_STORAGE_FONT_SIZE = "death_in_venice_font_size";
const LOCAL_STORAGE_FONT_FAMILY = "death_in_venice_font_family";
const LOCAL_STORAGE_WIDTH = "death_in_venice_width";
const LOCAL_STORAGE_LINE_HEIGHT = "death_in_venice_line_height";
const LOCAL_STORAGE_BOOKMARKS = "death_in_venice_bookmarks";
const LOCAL_STORAGE_PROGRESS = "death_in_venice_progress";

function getInitialRoute(): string {
  if (typeof window === "undefined") return "index.html";
  
  // Check hash first
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (hash.endsWith(".html")) {
    return hash;
  }
  
  // Check pathname
  const path = window.location.pathname;
  const fileName = path.split("/").pop();
  if (fileName && fileName.endsWith(".html")) {
    return fileName;
  }
  
  return "index.html";
}

export const ReaderProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ReaderTheme>(() => {
    return (localStorage.getItem(LOCAL_STORAGE_THEME) as ReaderTheme) || "paper";
  });

  const [fontSize, setFontSizeState] = useState<ReaderFontSize>(() => {
    return (localStorage.getItem(LOCAL_STORAGE_FONT_SIZE) as ReaderFontSize) || "md";
  });

  const [fontFamily, setFontFamilyState] = useState<ReaderFontFamily>(() => {
    return (localStorage.getItem(LOCAL_STORAGE_FONT_FAMILY) as ReaderFontFamily) || "serif";
  });

  const [contentWidth, setContentWidthState] = useState<ReaderWidth>(() => {
    return (localStorage.getItem(LOCAL_STORAGE_WIDTH) as ReaderWidth) || "optimal";
  });

  const [lineHeight, setLineHeightState] = useState<ReaderLineHeight>(() => {
    return (localStorage.getItem(LOCAL_STORAGE_LINE_HEIGHT) as ReaderLineHeight) || "relaxed";
  });

  const [zenMode, setZenMode] = useState<boolean>(false);
  const [audioPlaying, setAudioPlaying] = useState<boolean>(false);
  const [audioVolume, setAudioVolumeState] = useState<number>(0.25);
  const [activeFootnote, setActiveFootnote] = useState<Footnote | null>(null);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);

  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_BOOKMARKS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [readingProgress, setReadingProgress] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_PROGRESS);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [currentRoute, setCurrentRoute] = useState<string>(getInitialRoute);

  // Sync state with local storage
  const setTheme = (t: ReaderTheme) => {
    setThemeState(t);
    localStorage.setItem(LOCAL_STORAGE_THEME, t);
  };

  const setFontSize = (s: ReaderFontSize) => {
    setFontSizeState(s);
    localStorage.setItem(LOCAL_STORAGE_FONT_SIZE, s);
  };

  const setFontFamily = (f: ReaderFontFamily) => {
    setFontFamilyState(f);
    localStorage.setItem(LOCAL_STORAGE_FONT_FAMILY, f);
  };

  const setContentWidth = (w: ReaderWidth) => {
    setContentWidthState(w);
    localStorage.setItem(LOCAL_STORAGE_WIDTH, w);
  };

  const setLineHeight = (l: ReaderLineHeight) => {
    setLineHeightState(l);
    localStorage.setItem(LOCAL_STORAGE_LINE_HEIGHT, l);
  };

  const toggleZenMode = () => setZenMode((prev) => !prev);

  const toggleAudio = () => {
    if (audioPlaying) {
      veniceAudio.stop();
      setAudioPlaying(false);
    } else {
      const started = veniceAudio.start(audioVolume);
      if (started) {
        setAudioPlaying(true);
      }
    }
  };

  const setAudioVolume = (vol: number) => {
    setAudioVolumeState(vol);
    veniceAudio.setVolume(vol);
  };

  const addBookmark = (item: Omit<BookmarkItem, "id" | "timestamp">) => {
    const newBookmark: BookmarkItem = {
      ...item,
      id: "bm-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
      timestamp: Date.now(),
    };
    setBookmarks((prev) => {
      const updated = [newBookmark, ...prev];
      localStorage.setItem(LOCAL_STORAGE_BOOKMARKS, JSON.stringify(updated));
      return updated;
    });
  };

  const removeBookmark = (id: string) => {
    setBookmarks((prev) => {
      const updated = prev.filter((b) => b.id !== id);
      localStorage.setItem(LOCAL_STORAGE_BOOKMARKS, JSON.stringify(updated));
      return updated;
    });
  };

  const isBookmarked = (quote: string) => {
    return bookmarks.some((b) => b.quote.trim() === quote.trim());
  };

  const setChapterProgress = (chapterId: string, progress: number) => {
    setReadingProgress((prev) => {
      const updated = { ...prev, [chapterId]: Math.max(prev[chapterId] || 0, Math.round(progress)) };
      localStorage.setItem(LOCAL_STORAGE_PROGRESS, JSON.stringify(updated));
      return updated;
    });
  };

  const navigate = (url: string) => {
    let cleanUrl = url;
    if (cleanUrl.startsWith("/")) cleanUrl = cleanUrl.slice(1);
    if (!cleanUrl) cleanUrl = "index.html";

    setCurrentRoute(cleanUrl);
    window.scrollTo({ top: 0, behavior: "smooth" });

    try {
      window.history.pushState({}, "", cleanUrl);
    } catch {
      // Fallback
      window.location.hash = cleanUrl;
    }
  };

  // Popstate listener
  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(getInitialRoute());
    };
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("hashchange", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("hashchange", handlePopState);
    };
  }, []);

  return (
    <ReaderContext.Provider
      value={{
        theme,
        setTheme,
        fontSize,
        setFontSize,
        fontFamily,
        setFontFamily,
        contentWidth,
        setContentWidth,
        lineHeight,
        setLineHeight,
        zenMode,
        setZenMode,
        toggleZenMode,
        audioPlaying,
        toggleAudio,
        audioVolume,
        setAudioVolume,
        bookmarks,
        addBookmark,
        removeBookmark,
        isBookmarked,
        readingProgress,
        setChapterProgress,
        activeFootnote,
        setActiveFootnote,
        searchOpen,
        setSearchOpen,
        currentRoute,
        navigate,
      }}
    >
      <div className={`theme-${theme} reader-theme min-h-screen`}>{children}</div>
    </ReaderContext.Provider>
  );
};

export const useReader = (): ReaderContextType => {
  const context = useContext(ReaderContext);
  if (!context) {
    throw new Error("useReader must be used within a ReaderProvider");
  }
  return context;
};
