import axios from "axios";
import type { PublicPuzzle, Puzzle } from "./puzzle";

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? "/api" });

/** Returns null when no sentence has been set for that date. */
export async function fetchPuzzle(date: string): Promise<PublicPuzzle | null> {
  try {
    const { data } = await http.get<PublicPuzzle>("/puzzle", { params: { date } });
    return data;
  } catch (e) {
    if (axios.isAxiosError(e) && e.response?.status === 404) return null;
    throw e;
  }
}

export async function fetchAdminPuzzle(date: string, token: string): Promise<Puzzle | null> {
  try {
    const { data } = await http.get<Puzzle>("/puzzle/admin", {
      params: { date },
      headers: { "X-Admin-Token": token },
    });
    return data;
  } catch (e) {
    if (axios.isAxiosError(e) && e.response?.status === 404) return null;
    throw e;
  }
}

export async function checkAnswer(date: string, values: string[]): Promise<boolean> {
  const { data } = await http.post<{ correct: boolean }>(`/puzzle/${date}/check`, { values });
  return data.correct;
}

export async function requestHint(
  date: string,
  values: string[],
): Promise<{ index: number; letter: string }> {
  const { data } = await http.post<{ index: number; letter: string }>(
    `/puzzle/${date}/hint`,
    { values },
  );
  return data;
}

export async function revealAnswer(date: string): Promise<string> {
  const { data } = await http.get<{ answer: string }>(`/puzzle/${date}/answer`);
  return data.answer;
}

export async function savePuzzle(puzzle: Puzzle, token: string): Promise<void> {
  await http.put("/puzzle", puzzle, { headers: { "X-Admin-Token": token } });
}
