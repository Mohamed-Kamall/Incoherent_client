import { useEffect, useMemo, useState } from "react"
import { Copy, Eraser, Flag, Lightbulb, Share2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { OtpBoard } from "@/components/OtpBoard"
import type { PublicPuzzle } from "@/lib/puzzle"
import { readJSON, writeJSON } from "@/lib/storage"
import { checkAnswer, requestHint, revealAnswer } from "@/lib/api"

interface Progress {
  values: string[]
  tries: number
  hints: number[]
  status: "playing" | "solved" | "revealed"
}

const fresh = (n: number): Progress => ({
  values: Array<string>(n).fill(""),
  tries: 0,
  hints: [],
  status: "playing",
})

export function IncoherentGame({
  puzzle,
  onSolved,
}: {
  puzzle: PublicPuzzle
  onSolved: () => void
}) {
  const words = useMemo(
    () => puzzle.wordLengths.map((length) => Array.from({ length }, () => "")),
    [puzzle.wordLengths],
  )
  const total = puzzle.wordLengths.reduce((sum, length) => sum + length, 0)
  const rtl = puzzle.rtl
  const storeKey = `inc:${puzzle.date}`

  const [p, setP] = useState<Progress>(() => {
    const saved = readJSON<Progress | null>(storeKey, null)
    return saved && saved.values.length === total
      ? saved
      : fresh(total)
  })
  const [shake, setShake] = useState(false)
  const [notice, setNotice] = useState("")
  const locked = p.status !== "playing"

  useEffect(() => writeJSON(storeKey, p), [p, storeKey])

  const check = async (values: string[], countMiss = true) => {
    if (!values.every(Boolean)) return setNotice("Fill every box first.")
    try {
      if (await checkAnswer(puzzle.date, values)) {
        setP((s) => ({ ...s, values, status: "solved" }))
        setNotice("")
        onSolved()
      } else {
        setP((s) => ({
          ...s,
          values,
          tries: s.tries + (countMiss ? 1 : 0),
        }))
        setShake(true)
        setNotice("Not quite. Say it out loud and listen for the real phrase.")
      }
    } catch {
      setNotice("Couldn’t check your answer. Try again.")
    }
  }

  const handleChange = (values: string[]) => {
    if (locked) return
    setP((s) => ({ ...s, values }))
    setNotice("")
    if (values.every(Boolean)) check(values)
  }

  const hint = async () => {
    if (locked) return
    try {
      const { index, letter } = await requestHint(puzzle.date, p.values)
      const values = [...p.values]
      values[index] = letter
      setP((s) => ({
        ...s,
        values,
        hints: s.hints.includes(index) ? s.hints : [...s.hints, index],
      }))
      setNotice(`Revealed one letter (${p.hints.length + 1} used).`)
      if (values.every(Boolean)) await check(values, false)
    } catch {
      setNotice("Couldn’t get a hint. Try again.")
    }
  }

  const clear = () => {
    if (locked) return
    setP((s) => ({
      ...s,
      values: s.values.map((value, i) => (s.hints.includes(i) ? value : "")),
    }))
    setNotice("")
  }

  const giveUp = async () => {
    if (locked || !window.confirm("Reveal the answer?")) return
    try {
      const answer = await revealAnswer(puzzle.date)
      setP((s) => ({ ...s, status: "revealed" }))
      setNotice(`The answer was: ${answer}`)
    } catch {
      setNotice("Couldn’t reveal the answer. Try again.")
    }
  }

  const score = Math.max(0, words.length - p.tries - Math.floor(p.hints.length / 2))
  const resultText = () => {
    const grid = `${"🟩".repeat(score)}${"⬜".repeat(words.length - score)}`
    return `Incoherent ${puzzle.date}\n${score}/${words.length} points · ${
      p.tries ? `${p.tries} misses` : "no misses"
    } · ${p.hints.length} hints\n${grid}`
  }

  const share = async () => {
    const text = resultText()
    if (navigator.share) await navigator.share({ text }).catch(() => undefined)
    else {
      await navigator.clipboard?.writeText(text)
      setNotice("Result copied.")
    }
  }

  const copyResult = async () => {
    if (!navigator.clipboard) {
      setNotice("Could not copy result.")
      return
    }
    try {
      await navigator.clipboard.writeText(resultText())
      setNotice("Result copied.")
    } catch {
      setNotice("Could not copy result.")
    }
  }

  const solvedMsg = `Solved! ${p.tries ? `${p.tries} wrong attempt${p.tries === 1 ? "" : "s"}` : "First try"}${
    p.hints.length
      ? `, ${p.hints.length} hint${p.hints.length === 1 ? "" : "s"}`
      : ""
  }.`

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm">
      <p className="mb-2 text-sm text-muted-foreground">
        Today’s incoherent sentence
      </p>
      <p
        dir="auto"
        className="wrap-break-words mb-1 font-serif text-[clamp(22px,5.5vw,34px)] leading-tight font-bold"
      >
        “{puzzle.gibberish}”
      </p>
      {puzzle.hint && (
        <p dir="auto" className="text-sm text-muted-foreground">
          Hint: {puzzle.hint}
        </p>
      )}

      <div className="my-6">
        <OtpBoard
          words={words}
          values={p.values}
          hinted={p.hints}
          locked={locked}
          solved={p.status === "solved"}
          shake={shake}
          rtl={rtl}
          onChange={handleChange}
          onSubmit={() => check(p.values)}
          onShakeEnd={() => setShake(false)}
        />
      </div>

      <p
        aria-live="polite"
        className={`min-h-6 text-center font-semibold ${
          p.status === "solved"
            ? "text-emerald-600"
            : notice.startsWith("Not") || notice.startsWith("Fill")
              ? "text-destructive"
              : ""
        }`}
      >
        {p.status === "solved"
          ? solvedMsg
          : notice}
      </p>

      {p.status === "solved" && (
        <div className="mt-3 text-center">
          <p className="mb-2 font-semibold">
            Score: {score}/{words.length} points
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={share}>
              <Share2 className="mr-1.5 size-4" />
              Share result
            </Button>
            <Button variant="outline" onClick={copyResult}>
              <Copy className="mr-1.5 size-4" />
              Copy result
            </Button>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {!locked && (
          <>
            <Button onClick={() => check(p.values)}>Check</Button>
            <Button variant="outline" onClick={hint}>
              <Lightbulb className="mr-1.5 size-4" />
              Hint
            </Button>
            <Button variant="outline" onClick={clear}>
              <Eraser className="mr-1.5 size-4" />
              Clear
            </Button>
            <Button variant="outline" onClick={giveUp}>
              <Flag className="mr-1.5 size-4" />
              Give up
            </Button>
          </>
        )}
      </div>
    </section>
  )
}
