import React, { useRef } from "react"

interface EmailCodeInputProps {
  value: string
  onChange: (code: string) => void
  onComplete?: (code: string) => void
  disabled?: boolean
  hasError?: boolean
  length?: number
}

export function EmailCodeInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  hasError = false,
  length = 6,
}: EmailCodeInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([])

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, length)
    onChange(clean)
    if (clean.length === length) onComplete?.(clean)
  }

  const focusAt = (index: number) => {
    const target = refs.current[Math.max(0, Math.min(index, length - 1))]
    target?.focus()
    target?.select()
  }

  const handleChange = (index: number, raw: string) => {
    const typed = raw.replace(/\D/g, "")
    if (!typed) return
    const chars = value.split("")
    for (let i = 0; i < typed.length && index + i < length; i++) {
      chars[index + i] = typed[i]
    }
    const next = chars.join("").slice(0, length)
    commit(next)
    focusAt(index + typed.length)
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault()
      const chars = value.split("")
      if (chars[index]) {
        chars[index] = ""
        commit(chars.join("").replace(/\s/g, ""))
        focusAt(index)
      } else {
        chars[index - 1] = ""
        commit(chars.join("").replace(/\s/g, ""))
        focusAt(index - 1)
      }
      return
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault()
      focusAt(index - 1)
    }
    if (e.key === "ArrowRight") {
      e.preventDefault()
      focusAt(index + 1)
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "")
    if (!pasted) return
    commit(pasted)
    focusAt(Math.min(pasted.length, length - 1))
  }

  return (
    <div className="flex gap-2" role="group" aria-label="Code de verification a 6 chiffres">
      {Array.from({ length }).map((_, index) => (
        <input
          key={index}
          ref={(el) => { refs.current[index] = el }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={length}
          value={value[index] ?? ""}
          disabled={disabled}
          aria-label={`Chiffre ${index + 1}`}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.currentTarget.select()}
          className={`h-14 w-12 rounded-lg border bg-white text-center text-xl font-mono font-semibold text-ink-900 outline-none transition-colors focus:border-accent-400 focus:ring-2 focus:ring-accent-200 disabled:bg-ink-50 disabled:text-ink-400 ${
            hasError ? "border-danger" : "border-ink-200"
          }`}
        />
      ))}
    </div>
  )
}