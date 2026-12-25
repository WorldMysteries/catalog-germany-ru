import readingA from "./reading-a.mjs";
import readingB from "./reading-b.mjs";
import readingC from "./reading-c.mjs";
import { site, aux } from "./aux.mjs";

export const reading = [...readingA, ...readingB, ...readingC].map((p, i) => ({
  ...p,
  num: i + 1,
  type: "reading",
}));

export { site, aux };

export const all = [...reading, ...aux];
