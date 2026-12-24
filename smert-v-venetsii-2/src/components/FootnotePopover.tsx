import React from "react";
import { X, Info } from "lucide-react";
import { useReader } from "../context/ReaderContext";

export const FootnotePopover: React.FC = () => {
  const { activeFootnote, setActiveFootnote } = useReader();

  if (!activeFootnote) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-50">
      <div
        className="p-4 rounded-2xl shadow-2xl border backdrop-blur-md animate-in fade-in slide-in-from-bottom-4 duration-200"
        style={{
          backgroundColor: "var(--bg-elevated)",
          borderColor: "var(--border-color)",
          color: "var(--text-main)",
        }}
      >
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4" style={{ color: "var(--accent)" }} />
            <h4 className="font-book-display text-sm font-bold" style={{ color: "var(--accent)" }}>
              {activeFootnote.term}
            </h4>
          </div>
          <button
            onClick={() => setActiveFootnote(null)}
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer opacity-70 hover:opacity-100"
            aria-label="Закрыть примечание"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs leading-relaxed font-book-literata opacity-85">
          {activeFootnote.note}
        </p>
      </div>
    </div>
  );
};
