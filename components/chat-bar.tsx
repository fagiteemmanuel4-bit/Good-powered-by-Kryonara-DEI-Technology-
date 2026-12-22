"use client"

import { LoaderCircle, ArrowUp } from "lucide-react"
import { useState } from "react"

interface ChatBarProps {
  projectId: string
  status?: string
  suggestions?: string[]
  onSubmit?: (prompt: string) => void
  tip?: string
}

export default function ChatBar({
  projectId,
  status,
  suggestions = [],
  onSubmit,
  tip,
}: ChatBarProps) {
  const [prompt, setPrompt] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isGenerating = status === "ANALYZING" || status === "GENERATING"

  const handleSubmit = async (text = prompt) => {
    const trimmed = text.trim()

    if (!trimmed || isLoading || isGenerating) return

    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch(`/api/projects/${projectId}/page`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`)

      onSubmit?.(trimmed)
      setPrompt("")
    } catch (e) {
      console.error("Goo page generation failed:", e)
      setError(e instanceof Error ? e.message : "Unable to add this screen. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="max-w-[calc(100% - 300px)] absolute bottom-4 left-1/2 z-50 flex w-135 -translate-x-1/2 flex-col items-center gap-2">
      {tip && <p className="text-center text-[11px] text-zinc-400"> {tip} </p>}
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

      {suggestions?.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {suggestions.map((s, i) => (
            <button
              key={i}
              className="flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/90 px-3 py-1.5 text-xs text-zinc-600 shadow-sm transition-all hover:bg-white"
              onClick={() => handleSubmit(s)}
            >
              {s}

              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-zinc-100 text-[10px] font-medium text-zinc-400">
                {i + 1}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white/95 shadow-xl backdrop-blur-xl">
        <div className="px-4 pt-3 pb-1">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading || isGenerating}
            rows={4}
            className="w-full resize-none bg-transparent px-5 pt-4 pb-2 text-sm leading-relaxed text-zinc-800 placeholder:text-zinc-400 focus:outline-none disabled:opacity-50"
            style={{ maxHeight: "100px" }}
          />
        </div>
        <div className="flex items-center justify-end px-4 pt-1 pb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleSubmit()}
              disabled={isLoading || isGenerating || !prompt.trim()}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-white transition-all hover:bg-zinc-600 disabled:bg-zinc-200 disabled:text-zinc-400"
            >
              {isLoading ? (
                <LoaderCircle className="h-3 w-3 animate-spin" />
              ) : (
                <ArrowUp className="h-3 w-3" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
