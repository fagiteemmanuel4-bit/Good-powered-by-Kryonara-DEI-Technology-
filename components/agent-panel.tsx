"use client"

import { CheckCircle2, ChevronDown, ChevronRight, Loader2, PanelLeftClose } from "lucide-react"
import { useEffect, useRef, useState } from "react"

interface AgentPanelProps {
  prompt: string
  agentMessage: string
  currentStep: string | null
  status: string
  totalPages: number
  donePages: number
}

export default function AgentPanel({
  prompt,
  agentMessage,
  currentStep,
  status,
  totalPages,
  donePages,
}: AgentPanelProps) {
  const textRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(true)
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    if (textRef.current && isOpen) {
      textRef.current.scrollTop = textRef.current.scrollHeight
    }
  }, [agentMessage, isOpen])

  const handleToggle = () => {
    setIsOpen((prev) => !prev)
  }

  const isGenerating = status === "ANALYZING" || status === "GENERATING"
  const isComplete = status === "COMPLETED"
  const isFailed = status === "FAILED"

  return (
    <div className={`absolute top-14 left-3 z-40 ${isCollapsed ? "w-auto" : "w-58"}`}>
      {isCollapsed ? (
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          aria-label="Expand AI activity sidebar"
          title="Expand AI activity"
          className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 shadow-lg transition hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        >
          <span className={`h-2 w-2 rounded-full ${isGenerating ? "animate-pulse bg-violet-500" : isFailed ? "bg-red-500" : "bg-emerald-500"}`} />
          <span>AI activity</span>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
        </button>
      ) : (
      <div
        className="rounded-2xl p-[1.5px]"
        style={{
          background: isGenerating
            ? "linear-gradient(135deg, #6366f1 0%, #a885f7 50%, #3b82f6 100%"
            : isFailed
              ? "#fecaca"
              : "#e4e4e7",
        }}
      >
        <div className="overflow-hidden rounded-lg bg-white">
          <div className="flex items-center justify-between px-3 pt-3 pb-2">
            <div className="flex items-center gap-1">
            {Array.from({ length: 3 })
              .fill(0)
              .map((_, index) => (
                <div
                  key={index}
                  className="h-1.5 w-1.5 rounded-full bg-zinc-300"
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              aria-label="Collapse AI activity sidebar"
              title="Collapse sidebar"
              className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            onClick={handleToggle}
            className="w-[calc(100% - 1.5rem)] mx-3 mb-3 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5"
          >
            <div className="h-5 w-5 shrink-0 rounded-full bg-linear-to-br from-violet-400 to-pink-400" />

            <span className="flex-1 truncate text-left text-xs font-medium text-zinc-600">
              {prompt}
            </span>

            <ChevronDown
              className={`h-3 w-3 shrink-0 text-zinc-400 transition-transform ${isOpen ? "rotate-180" : "rotate-0"} `}
            />
          </button>

          {isOpen && (
            <>
              {agentMessage && (
                <div
                  className="max-h-64 overflow-y-auto px-3 pb-2"
                  style={{ scrollbarWidth: "none" }}
                >
                  <p className="text-[11px] leading-[1.65] whitespace-pre-wrap text-zinc-700">
                    {agentMessage}
                  </p>
                </div>
              )}

              {(currentStep || isComplete || isFailed || isGenerating) && (
                <div className="px-3 pt-1 pb-3">
                  <div className="flex items-center-safe gap-2">
                    {isComplete ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    ) : isFailed ? (
                      <span className="mt-0.5 h-4 w-4 shrink-0 text-center text-sm font-bold text-red-500">!</span>
                    ) : (
                      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-violet-500" />
                    )}

                    <span className={`text-[11px] leading-tight italic ${isFailed ? "text-red-600" : "text-zinc-400"}`}>
                      {isFailed
                        ? "Generation failed. Please try again."
                        : isComplete
                          ? `Design generated (${donePages}/${totalPages} screens)`
                          : currentStep ?? "Waiting for the AI worker to start…"}
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      )}
    </div>
  )
}
