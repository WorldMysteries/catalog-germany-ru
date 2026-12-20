export interface ChapterItem {
  slug: string;
  n: number;
  roman: string;
  title: string;
  period: string;
  group: string;
  summary: string;
  keyScene: string;
  paragraphs: string[];
  people: string[];
}
export interface BookPageItem {
  id: string;
  slug?: string;
  file: string;
  type: "home" | "chapter" | "geroi" | "about";
  chapter?: ChapterItem;
  bodyClass: string;
}
export const chapters: ChapterItem[];
export const chapterBySlug: Record<string, ChapterItem>;
export const PAGES: BookPageItem[];
export const pageById: Record<string, BookPageItem>;
export function pageFromFileName(fileName: string): string | null;
export function fileForPage(id: string): string;
export function pageTitle(id: string): string;
export function headerHtml(pageId: string): string;
export function footerHtml(): string;
export function mainHtmlFor(pageId: string): string;
export function standaloneDocumentHtml(pageId: string): string;
