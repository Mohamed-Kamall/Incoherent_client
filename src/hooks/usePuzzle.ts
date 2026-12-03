import { useQuery } from "@tanstack/react-query";
import { fetchPuzzle } from "@/lib/api";

export const usePuzzle = (date: string) =>
  useQuery({
    queryKey: ["puzzle", date],
    queryFn: () => fetchPuzzle(date),
    staleTime: 60_000,
  });
