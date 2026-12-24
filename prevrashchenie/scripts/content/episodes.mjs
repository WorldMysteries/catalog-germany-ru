// Объединение метаданных эпизодов с их текстами.

import { episodes as meta, minutesOf } from "./site.mjs";
import { blocksToText } from "../blocks.mjs";
import { bodies as first } from "./episodes-1.mjs";
import { bodies as second } from "./episodes-2.mjs";
import { bodies as third } from "./episodes-3.mjs";

const bodies = Object.assign({}, first, second, third);

export const episodes = meta.map((m) => {
  const body = bodies[m.slug] || [];
  return Object.assign({}, m, { body, minutes: minutesOf(blocksToText(body)) });
});

export const totalMinutes = episodes.reduce((sum, e) => sum + e.minutes, 0);
