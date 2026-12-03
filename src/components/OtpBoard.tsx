import { useRef, type ClipboardEvent, type KeyboardEvent } from "react"
import { cn } from "@/lib/utils"
import { isLetter, normalize } from "@/lib/puzzle"

interface OtpBoardProps {
  words: string[][]
  values: string[]
  hinted: number[]
  locked: boolean
  solved: boolean
  shake: boolean
  rtl: boolean
  onChange: (values: string[]) => void
  onSubmit: () => void
  onShakeEnd: () => void
}

export function OtpBoard({
  words,
  values,
  hinted,
  locked,
  solved,
  shake,
  rtl,
  onChange,
  onSubmit,
  onShakeEnd,
}: OtpBoardProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const total = values.length
  const focus = (i: number) => refs.current[i]?.focus()

  // first flat index of each word
  const starts: number[] = []
  let acc = 0
  for (const w of words) {
    starts.push(acc)
    acc += w.length
  }

  const setAt = (i: number, ch: string) => {
    const next = [...values]
    next[i] = ch
    onChange(next)
  }

  const handleInput = (i: number, raw: string) => {
    const ch = Array.from(normalize(raw)).filter(isLetter).pop() ?? ""
    setAt(i, ch)
    if (ch) focus(i + 1)
  }

  const handleKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !values[i] && i > 0) {
      e.preventDefault()
      if (!hinted.includes(i - 1)) setAt(i - 1, "")
      focus(i - 1)
    } else if (e.key === "ArrowLeft") {
      e.preventDefault()
      focus(i + (rtl ? 1 : -1))
    } else if (e.key === "ArrowRight") {
      e.preventDefault()
      focus(i + (rtl ? -1 : 1))
    } else if (e.key === "Enter") {
      e.preventDefault()
      onSubmit()
    }
  }

  const handlePaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const chars = Array.from(normalize(e.clipboardData.getData("text"))).filter(
      isLetter
    )
    const next = [...values]
    let k = i
    for (const ch of chars) {
      while (k < total && hinted.includes(k)) k++
      if (k >= total) break
      next[k++] = ch
    }
    onChange(next)
    focus(Math.min(k, total - 1))
  }

  return (
    <div
      dir={rtl ? "rtl" : undefined}
      onAnimationEnd={onShakeEnd}
      className={cn(
        "flex flex-wrap justify-start gap-x-7 gap-y-4",
        shake && "inc-shake"
      )}
    >
      {words.map((w, wi) => (
        <div key={wi} className="flex gap-x-0.5">
          {w.map((_, li) => {
            const i = starts[wi] + li
            return (
              <input
                key={i}
                ref={(el) => {
                  refs.current[i] = el
                }}
                value={values[i] ?? ""}
                maxLength={1}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                readOnly={locked || hinted.includes(i)}
                aria-label={`Letter ${i + 1} of ${total}`}
                onChange={(e) => handleInput(i, e.target.value)}
                onKeyDown={(e) => handleKey(i, e)}
                onPaste={(e) => handlePaste(i, e)}
                onFocus={(e) => e.target.select()}
                className={cn(
                  "h-[clamp(36px,11vw,56px)] w-[clamp(26px,8vw,46px)] rounded-lg border-2 border-input bg-background p-0",
                  "text-center text-[clamp(16px,4.5vw,26px)] font-bold uppercase caret-primary transition outline-none",
                  "focus:-translate-y-0.5 focus:border-primary",
                  values[i] && "border-muted-foreground",
                  hinted.includes(i) && "border-amber-500 bg-amber-500/15",
                  solved && "border-emerald-500 bg-emerald-500/15",
                  shake && "border-destructive"
                )}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
