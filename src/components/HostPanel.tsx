import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchAdminPuzzle, savePuzzle } from "@/lib/api";
import { MAX_WORDS, countWords, puzzleSchema, type Puzzle } from "@/lib/puzzle";

const TOKEN_KEY = "inc:token";

export function HostPanel({ today }: { today: string }) {
  const qc = useQueryClient();
  const [date, setDate] = useState(today);
  const [form, setForm] = useState({ gibberish: "", answer: "", hint: "" });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const existing = useQuery({
    queryKey: ["admin-puzzle", date],
    queryFn: () => fetchAdminPuzzle(date, token),
    enabled: Boolean(token),
    staleTime: 0,
    refetchOnMount: "always",
  });

  // load whatever is already saved for the chosen date
  useEffect(() => {
    const d = existing.data;
    setForm({ gibberish: d?.gibberish ?? "", answer: d?.answer ?? "", hint: d?.hint ?? "" });
  }, [existing.data, date]);

  useEffect(() => {
    if (token) void existing.refetch();
  }, [token, existing.refetch]);

  const save = useMutation({
    mutationFn: (p: Puzzle) => savePuzzle(p, token),
    onSuccess: (_, p) => {
      localStorage.setItem(TOKEN_KEY, token);
      qc.invalidateQueries({ queryKey: ["puzzle"] });
      qc.invalidateQueries({ queryKey: ["admin-puzzle"] });
      setStatus(`Saved for ${p.date}.`);
    },
    onError: (e) =>
      setStatus(
        axios.isAxiosError(e) && e.response?.status === 401
          ? "Wrong host token."
          : "Couldn’t save. Check the server and try again.",
      ),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = puzzleSchema.safeParse({ date, ...form });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setStatus("Saving…");
    save.mutate(parsed.data);
  };

  const field = (key: "gibberish" | "answer", label: string, placeholder: string) => (
    <div className="grid gap-1.5">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        dir="auto"
        value={form[key]}
        placeholder={placeholder}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
      <p className={`text-xs ${countWords(form[key]) > MAX_WORDS ? "text-destructive" : "text-muted-foreground"}`}>
        {countWords(form[key])}/{MAX_WORDS} words {errors[key] && `· ${errors[key]}`}
      </p>
    </div>
  );

  return (
    <form onSubmit={submit} className="mt-6 grid gap-4 rounded-2xl border bg-card p-5">
      <h2 className="font-semibold">Host panel: set the sentence</h2>
      <div className="grid gap-1.5">
        <Label htmlFor="date">Date</Label>
        <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        {errors.date && <p className="text-xs text-destructive">{errors.date}</p>}
      </div>
      {field("gibberish", "Gibberish sentence (what players see)", "Ice cream, you scream")}
      {field("answer", "Solution (what players type)", "I scream, you scream")}
      <div className="grid gap-1.5">
        <Label htmlFor="hint">Hint (optional)</Label>
        <Input id="hint" dir="auto" value={form.hint} onChange={(e) => setForm({ ...form, hint: e.target.value })} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="token">Host token</Label>
        <Input id="token" type="password" value={token} onChange={(e) => setToken(e.target.value)} />
        {existing.isError && (
          <p className="text-xs text-destructive">
            Couldn’t load the saved sentence. Check the host token and server.
          </p>
        )}
      </div>
      <Button type="submit" disabled={save.isPending}>Save sentence</Button>
      {status && <p className="text-sm text-muted-foreground">{status}</p>}
    </form>
  );
}
