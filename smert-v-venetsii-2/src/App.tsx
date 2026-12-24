import React, { useState, useEffect } from "react";
import { ReaderProvider, useReader } from "./context/ReaderContext";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { ChapterView } from "./components/ChapterView";
import { IndexView } from "./components/IndexView";
import { CharactersView } from "./components/CharactersView";
import { LocationsView } from "./components/LocationsView";
import { PhilosophyView } from "./components/PhilosophyView";
import { AboutBookView } from "./components/AboutBookView";
import { BookmarksView } from "./components/BookmarksView";
import { TableOfContentsModal } from "./components/TableOfContentsModal";
import { ReaderSettingsModal } from "./components/ReaderSettingsModal";
import { SearchModal } from "./components/SearchModal";
import { FootnotePopover } from "./components/FootnotePopover";
import { CHAPTERS } from "./data/bookData";

const MainContent: React.FC = () => {
  const { currentRoute, setSearchOpen, navigate, zenMode, setZenMode } = useReader();
  const [tocOpen, setTocOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }

      // Ctrl+K or Cmd+K: Search
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      // Escape: close modals / zen mode
      if (e.key === "Escape") {
        setTocOpen(false);
        setSettingsOpen(false);
        setSearchOpen(false);
        if (zenMode) setZenMode(false);
      }

      // Chapter arrow navigation
      const currentChapterIdx = CHAPTERS.findIndex((c) => c.url === currentRoute);
      if (currentChapterIdx !== -1) {
        if (e.key === "ArrowLeft" && currentChapterIdx > 0) {
          navigate(CHAPTERS[currentChapterIdx - 1].url);
        } else if (e.key === "ArrowRight" && currentChapterIdx < CHAPTERS.length - 1) {
          navigate(CHAPTERS[currentChapterIdx + 1].url);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentRoute, navigate, setSearchOpen, zenMode, setZenMode]);

  // Route selector
  const renderView = () => {
    // Check if it's one of the chapters
    const chapter = CHAPTERS.find((c) => c.url === currentRoute);
    if (chapter) {
      return <ChapterView chapter={chapter} />;
    }

    switch (currentRoute) {
      case "personazhi.html":
        return <CharactersView />;
      case "mesta.html":
        return <LocationsView />;
      case "analiz.html":
        return <PhilosophyView />;
      case "o-knige.html":
        return <AboutBookView />;
      case "zakladki.html":
        return <BookmarksView />;
      case "index.html":
      default:
        return <IndexView />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenToc={() => setTocOpen(true)}
      />

      <main className="flex-1">
        {renderView()}
      </main>

      {!zenMode && <Footer />}

      {/* Modals & Drawers */}
      <TableOfContentsModal isOpen={tocOpen} onClose={() => setTocOpen(false)} />
      <ReaderSettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <SearchModal />
      <FootnotePopover />
    </div>
  );
};

export default function App() {
  return (
    <ReaderProvider>
      <MainContent />
    </ReaderProvider>
  );
}
