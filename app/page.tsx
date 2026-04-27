"use client"

import { Button } from "@/components/ui/button"
import { Smartphone, Monitor, ArrowUp } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"

export default function Page() {
  const router = useRouter()

  const [prompt, setPrompt] = useState("")
  const [mode, setMode] = useState<"mobile" | "web">("mobile")

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()

      router.push("/auth/sign-in")
    }
  }

  return (
    <div className="flex h-screen w-full min-w-screen overflow-hidden bg-[#f0f0f0] font-sans">
      <div
        className="relative flex flex-1 flex-col overflow-hidden bg-[#f0f0f0]"
        style={{
          backgroundImage:
            "radial-gradient(circle, #c8c8c8 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <header className="flex items-center justify-between bg-transparent px-6 py-3">
          <div className="flex items-center gap-2">
            <Image src="/logo.svg" alt="Stick logo" width={40} height={40} />
          </div>

          <div className="flex items-center gap-1">
            <Button
              onClick={() => router.push("/auth/sign-in")}
              className="h-10 bg-orange-600"
            >
              Sign in
            </Button>
          </div>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-8 pb-12">
          <div className="w-full max-w-155 space-y-6">
            <h1 className="text-[55px] leading-[1.05] font-bold tracking-tight text-zinc-900">
              Welcome to Stick
            </h1>

            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white/90 shadow-sm backdrop-blur-sm">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  mode === "mobile" ? "Design a mobile app" : "Design a web app"
                }
                rows={4}
                className="w-full resize-none bg-transparent px-5 pt-4 pb-2 text-sm leading-relaxed text-zinc-800 placeholder:text-zinc-400 focus:outline-none disabled:opacity-50"
              />

              <div className="flex items-center justify-between px-4 pt-1 pb-3">
                <div className="flex items-center gap-1">
                  <button
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${mode === "mobile" ? "bg-zinc-100 text-zinc-800" : "text-zinc-400 hover:text-zinc-600"} `}
                    onClick={() => setMode("mobile")}
                  >
                    <Smartphone className="h-4 w-4" /> Mobile
                  </button>
                  <button
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${mode === "web" ? "bg-zinc-100 text-zinc-800" : "text-zinc-400 hover:text-zinc-600"} `}
                    onClick={() => setMode("web")}
                  >
                    <Monitor className="h-4 w-4" /> Web
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => router.push("/auth/sign-in")}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-white transition-all hover:bg-zinc-600 disabled:bg-zinc-200 disabled:text-zinc-400"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
