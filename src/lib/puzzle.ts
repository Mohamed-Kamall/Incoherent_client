import { z } from "zod";

export const MAX_WORDS = 10;

/** YYYY-MM-DD in the player's local time. offset = days from today (e.g. -1 = yesterday). */
export function dateKey(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export const countWords = (s: string): number =>
  s.trim().split(/\s+/).filter(Boolean).length;

/** Lowercase and strip Latin accents + Arabic diacritics/tatweel so answers compare fairly. */
export const normalize = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, "")
    .normalize("NFC")
    .toLowerCase();

export const isLetter = (c: string): boolean => /[\p{L}\p{N}]/u.test(c);

/** "I scream, you scream" -> [["i"], ["s","c","r","e","a","m"], ...] (punctuation ignored) */
export function toWords(answer: string): string[][] {
  return normalize(answer)
    .split(/\s+/)
    .map((w) => Array.from(w).filter(isLetter))
    .filter((w) => w.length > 0);
}

export const isRtl = (s: string): boolean => /[\u0590-\u08FF]/.test(s);

const sentence = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine((s) => countWords(s) <= MAX_WORDS, `Use ${MAX_WORDS} words or fewer`);

export const puzzleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date"),
  gibberish: sentence("The gibberish sentence"),
  answer: sentence("The solution").refine(
    (s) => toWords(s).length > 0,
    "The solution needs at least one letter",
  ),
  hint: z.string().trim(),
});

export type Puzzle = z.infer<typeof puzzleSchema>;

export interface PublicPuzzle {
  date: string;
  gibberish: string;
  hint: string;
  wordLengths: number[];
  rtl: boolean;
}
