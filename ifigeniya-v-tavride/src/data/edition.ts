import raw from "./edition.json";
import type { Edition } from "../types";

export const edition = raw as unknown as Edition;

export const meta = edition.meta;
export const acts = edition.acts;
export const characters = edition.characters;
export const quotes = edition.quotes;
export const glossary = edition.glossary;
export const analysis = edition.analysis;

export function actById(id: number) {
  return acts.find((a) => a.id === id);
}

export function sceneById(id: string) {
  for (const act of acts) {
    const scene = act.scenes.find((s) => s.id === id);
    if (scene) return scene;
  }
  return undefined;
}

export function flatScenes() {
  return acts.flatMap((a) => a.scenes);
}

export function actImage(act: { image: string }) {
  const map: Record<string, string> = {
    hero: "/images/hero.jpg",
    ifigenia: "/images/ifigenia.jpg",
    ship: "/images/ship.jpg",
    goethe: "/images/goethe.jpg",
  };
  return map[act.image] ?? "/images/hero.jpg";
}
