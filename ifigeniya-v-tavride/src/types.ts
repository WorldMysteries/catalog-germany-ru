export interface DialogueLine {
  speaker: string;
  text: string;
}

export interface Scene {
  id: string;
  act: number;
  num: number;
  title: string;
  setting: string;
  cast: string[];
  synopsis: string[];
  keyScene: {
    heading: string;
    lines: DialogueLine[];
  };
  note: string;
}

export interface Act {
  id: number;
  roman: string;
  title: string;
  motto: string;
  summary: string;
  themes: string[];
  image: string;
  scenes: Scene[];
}

export interface Character {
  id: string;
  name: string;
  role: string;
  short: string;
  description: string;
  arc: string;
  relations: string;
  scenes: string[];
  quote: string;
}

export interface Quote {
  text: string;
  who: string;
  where: string;
  note: string;
}

export interface GlossaryEntry {
  term: string;
  def: string;
}

export interface AnalysisEssay {
  id: string;
  title: string;
  lead: string;
  paragraphs: string[];
}

export interface Edition {
  meta: Record<string, string | number>;
  acts: Act[];
  characters: Character[];
  quotes: Quote[];
  glossary: GlossaryEntry[];
  aboutPlay: string[];
  goethe: string[];
  timeline: { year: string; event: string }[];
  facts: { n: string; label: string }[];
  analysis: AnalysisEssay[];
}

export type Theme = "paper" | "sepia" | "ink";

export interface ReadingSettings {
  theme: Theme;
  fontSize: number;
  lineHeight: number;
}
