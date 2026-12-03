import { dateKey } from "./puzzle";

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: ignore */
  }
}

interface Streak {
  count: number;
  last: string;
}
const STREAK_KEY = "inc:streak";

export function currentStreak(): number {
  const s = readJSON<Streak>(STREAK_KEY, { count: 0, last: "" });
  return s.last === dateKey() || s.last === dateKey(-1) ? s.count : 0;
}

export function bumpStreak(): number {
  const s = readJSON<Streak>(STREAK_KEY, { count: 0, last: "" });
  if (s.last !== dateKey()) {
    s.count = s.last === dateKey(-1) ? s.count + 1 : 1;
    s.last = dateKey();
    writeJSON(STREAK_KEY, s);
  }
  return s.count;
}
