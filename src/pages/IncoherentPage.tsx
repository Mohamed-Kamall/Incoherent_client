import { useState } from "react"
import { Flame } from "lucide-react"
import { HostPanel } from "@/components/HostPanel"
import { IncoherentGame } from "@/components/IncoherentGame"
import { usePuzzle } from "@/hooks/usePuzzle"
import { dateKey } from "@/lib/puzzle"
import { bumpStreak, currentStreak } from "@/lib/storage"

export default function IncoherentPage() {
  const today = dateKey()
  const { data, isLoading, isError } = usePuzzle(today)
  const [streak, setStreak] = useState(currentStreak)
  // open the host panel with  /?host=1
  const isHost = new URLSearchParams(window.location.search).has("host")

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-6">
      <header className="mb-5 flex items-center justify-between gap-3">
        <h1 className="font-serif text-[clamp(24px,6vw,34px)] font-extrabold tracking-tight">
          <span className="inline-block skew-x-12 bg-amber-50 text-amber-700">
            Inc
          </span>
          <span className="inline-block skew-y-6 border border-black bg-amber-50 text-emerald-800">
            oherent
          </span>
        </h1>
        <div className="flex gap-2 text-sm text-muted-foreground">
          <span className="rounded-full border bg-card px-3 py-1">
            {new Date().toLocaleDateString(undefined, {
              weekday: "short",
              day: "numeric",
              month: "short",
            })}
          </span>
          <span className="flex items-center gap-1 rounded-full border bg-card px-3 py-1">
            <Flame className="size-4" />
            {streak}
          </span>
        </div>
      </header>

      {isLoading && (
        <p className="py-10 text-center text-muted-foreground">
          Loading today’s sentence…
        </p>
      )}
      {isError && (
        <p className="py-10 text-center text-destructive">
          Couldn’t load today’s sentence. Refresh to try again.
        </p>
      )}
      {!isLoading && !isError && !data && (
        <div className="py-10 text-center">
          <h2 className="font-serif text-xl font-bold">No sentence yet</h2>
          <p className="text-muted-foreground">
            Today’s sentence hasn’t been set. Check back soon.
          </p>
        </div>
      )}
      {data && (
        <IncoherentGame
          key={`${data.date}:${data.gibberish}`}
          puzzle={data}
          onSolved={() => setStreak(bumpStreak())}
        />
      )}

      {isHost ? (
        <HostPanel today={today} />
      ) : (
        <details className="mt-5 mb-4 rounded-2xl border bg-card px-5 py-3 text-sm">
          <summary className="cursor-pointer font-semibold">
            How to play
          </summary>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Each day you get one sentence of gibberish that sounds like a real
            phrase when you say it out loud. Read it aloud, or sound it out
            slowly, and work out what it’s really saying. Type your answer into
            the boxes: one box per letter, with a gap between words. Punctuation
            and capital letters don’t matter. When every box is filled, your
            answer is checked automatically. Stuck? Use Hint to reveal one
            letter, but each hint counts against your result. Solve it on
            consecutive days to build your streak.
          </p>
        </details>
      )}
    </main>
  )
}
