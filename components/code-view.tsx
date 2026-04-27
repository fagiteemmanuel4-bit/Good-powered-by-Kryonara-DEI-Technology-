"use client"
import { highlightCode } from "@/lib/highlight"
import { useEffect, useState } from "react"

interface CodeViewProps {
  code: string
}

export default function CodeView({ code }: CodeViewProps) {
  const [html, setHtml] = useState<string>("")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const getCodeHighlight = async () => {
      setIsLoading(true)

      highlightCode(code).then((result) => {
        if (!cancelled) {
          setHtml(result)
          setIsLoading(false)
        }
      })
    }

    getCodeHighlight()

    return () => {
      cancelled = true
    }
  }, [code])

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center bg-[#0d1117]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-600" />
          <span className="font-mono text-xs text-zinc-500">
            Loading code...
          </span>
        </div>
      </div>
    )
  }

  return (
    <div
      className="h-full w-full overflow-auto bg-[#0d1117] text-sm [&>pre]:min-h-full [&>pre]:p-6 [&>pre]:font-mono [&>pre]:text-sm [&>pre]:leading-relaxed"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
