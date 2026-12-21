"use client"

import { Button } from "@/components/ui/button"
import { Smartphone, Monitor, ArrowUp } from "lucide-react"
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
          backgroundImage: "radial-gradient(circle, #c8c8c8 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <header className="flex items-center justify-between bg-transparent px-6 py-3">
          <a href="/" aria-label="Goo home" className="text-3xl font-black tracking-tight text-zinc-950">
            goo<span className="text-orange-600">.</span>
          </a>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => router.push("/auth/sign-in")}
              variant="outline"
              className="h-10 border-zinc-300 bg-white text-zinc-900"
            >
              Sign in
            </Button>
            <Button
              onClick={() => router.push("/auth/sign-up")}
              className="h-10 bg-orange-600"
            >
              Create account
            </Button>
          </div>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-8 pb-12">
          <div className="w-full max-w-155 space-y-6">
            <h1 className="text-[55px] leading-[1.05] font-bold tracking-tight text-zinc-900">
              Welcome to Goo
            </h1>

            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white/90 shadow-sm backdrop-blur-sm">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={mode === "mobile" ? "Describe the mobile app you want to design" : "Describe the web app you want to design"}
                rows={4}
                className="w-full resize-none bg-transparent px-5 pt-4 pb-2 text-sm leading-relaxed text-zinc-800 placeholder:text-zinc-400 focus:outline-none disabled:opacity-50"
              />

              <div className="flex items-center justify-between px-4 pt-1 pb-3">
                <div className="flex items-center gap-1">
                  <button
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${mode === "mobile" ? "bg-zinc-100 text-zinc-800" : "text-zinc-400 hover:text-zinc-600"}`}
                    onClick={() => setMode("mobile")}
                  >
                    <Smartphone className="h-4 w-4" /> Mobile
                  </button>
                  <button
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${mode === "web" ? "bg-zinc-100 text-zinc-800" : "text-zinc-400 hover:text-zinc-600"}`}
                    onClick={() => setMode("web")}
                  >
                    <Monitor className="h-4 w-4" /> Web
                  </button>
                </div>

                <button
                  onClick={() => router.push("/auth/sign-in")}
                  aria-label="Continue to Goo"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-white transition-all hover:bg-zinc-600"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
              </div>
            </div>
            <p className="text-center text-sm text-zinc-500">
              Turn a prompt into a complete app design.
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}
