"use client"

import { UserButton } from "@daveyplate/better-auth-ui"
import GooBrand from "@/components/goo-brand"
import {
  ArrowUp,
  Calendar,
  LoaderCircle,
  Monitor,
  Search,
  Smartphone,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

interface PageSnippet {
  id: string
  code: string | null
}
interface ProjectItem {
  id: string
  name: string
  createdAt: Date
  pages: PageSnippet[]
}
interface ProjectProps {
  grouped: Record<string, ProjectItem[]>
}

const formateDate = (date: Date) => {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date))
}

export default function ProjectClient({ grouped }: ProjectProps) {
  const router = useRouter()
  const [prompt, setPrompt] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [generationError, setGenerationError] = useState<string | null>(null)
  const [mode, setMode] = useState<"mobile" | "web">("mobile")
  const [agentCount, setAgentCount] = useState<1 | 2 | 3>(1)
  const [search, setSearch] = useState("")

  const allProjects = Object.values(grouped).flat()
  const filtered = search
    ? allProjects.filter((project) =>
        project.name.toLowerCase().includes(search.toLowerCase())
      )
    : null

  const handleGenerate = async (text = prompt) => {
    if (!text.trim() || isLoading) return

    setIsLoading(true)
    setGenerationError(null)

    try {
      const res = await fetch("/api/projects/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, type: mode.toUpperCase(), agentCount }),
      })
      const payload = await res.json().catch(() => ({}))

      if (!res.ok) throw new Error(payload.error || `Request failed (${res.status})`)
      if (!payload.project?.id) throw new Error("Goo did not return a project ID. Please try again.")

      router.push(`/projects/${payload.project.id}`)
    } catch (e) {
      console.error("Goo generation request failed:", e)
      setGenerationError(e instanceof Error ? e.message : "Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleGenerate()
    }
  }

  return (
    <div className="flex h-screen w-full min-w-screen overflow-hidden bg-[#f0f0f0] font-sans">
      <aside className="flex w-72.5 shrink-0 flex-col overflow-hidden border-r border-zinc-200/80 bg-[#f0f0f0]">
        <div className="flex flex-col gap-1 p-3 pb-2">
          <div className="py-3">
            <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white/60 px-3 py-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects"
                className="w-full bg-transparent text-sm text-zinc-700 placeholder:text-zinc-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
            {filtered ? (
              <div className="space-y-1">
                {filtered.map((project) => (
                  <ProjectRow key={project.id} project={project} router={router} />
                ))}
                {filtered.length === 0 && (
                  <p className="py-4 text-center text-xs text-zinc-400">No projects found</p>
                )}
              </div>
            ) : (
              Object.entries(grouped).map(([label, projects]) =>
                projects.length === 0 ? null : (
                  <div key={label}>
                    <p className="mb-2 px-1 text-xs font-semibold text-zinc-400">{label}</p>
                    <div className="space-y-0.5">
                      {projects.map((p) => (
                        <ProjectRow key={p.id} project={p} router={router} />
                      ))}
                    </div>
                  </div>
                )
              )
            )}
          </div>
        </div>
      </aside>

      <div
        className="relative flex flex-1 flex-col overflow-hidden bg-[#f0f0f0]"
        style={{
          backgroundImage: "radial-gradient(circle, #c8c8c8 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <header className="flex items-center justify-between bg-transparent px-6 py-3">
          <GooBrand className="text-xl font-black tracking-tight text-zinc-950" />
          <div className="flex items-center gap-1">
            <UserButton className="h-9 cursor-pointer" size="icon" />
          </div>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-8 pb-12">
          <div className="w-full max-w-155 space-y-6">
            <h1 className="text-[55px] leading-[1.05] font-bold tracking-tight text-zinc-900">Welcome to Goo</h1>
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white/90 shadow-sm backdrop-blur-sm">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={mode === "mobile" ? "Design a mobile app" : "Design a web app"}
                disabled={isLoading}
                rows={4}
                className="w-full resize-none bg-transparent px-5 pt-4 pb-2 text-sm leading-relaxed text-zinc-800 placeholder:text-zinc-400 focus:outline-none disabled:opacity-50"
              />
              <div className="flex items-center justify-between px-4 pt-1 pb-3">
                <div className="flex items-center gap-1">
                  <span className="mr-1 text-[11px] text-zinc-400">AI team</span>
                  {[1, 2, 3].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setAgentCount(count as 1 | 2 | 3)}
                      aria-pressed={agentCount === count}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${agentCount === count ? "bg-zinc-900 text-white" : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"}`}
                    >
                      {count} {count === 1 ? "AI" : "AIs"}
                    </button>
                  ))}
                </div>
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
                  onClick={() => handleGenerate()}
                  disabled={isLoading || !prompt.trim()}
                  aria-label="Generate design"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-white transition-all hover:bg-zinc-600 disabled:bg-zinc-200 disabled:text-zinc-400"
                >
                  {isLoading ? <LoaderCircle className="h-3 w-3 animate-spin" /> : <ArrowUp className="h-3 w-3" />}
                </button>
              </div>
              {generationError && (
                <p role="alert" className="border-t border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {generationError}
                </p>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

const ProjectRow = ({
  project,
  router,
}: {
  project: ProjectItem
  router: ReturnType<typeof useRouter>
}) => (
  <button
    onClick={() => router.push(`/projects/${project.id}`)}
    className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-all hover:bg-white/70"
  >
    <ProjectThum project={project} />
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm leading-tight font-medium text-zinc-800">{project.name}</p>
      <div className="mt-0.5 flex items-center gap-1">
        <Calendar className="h-3 w-3 text-zinc-400" />
        <span className="text-xs text-zinc-400">{formateDate(project.createdAt)}</span>
      </div>
    </div>
  </button>
)

const ProjectThum = ({ project }: { project: ProjectItem }) => {
  const colors = [
    "from-blue-400 to-indigo-600",
    "from-teal-400 to-cyan-600",
    "from-violet-400 to-purple-600",
    "from-rose-400 to-pink-600",
    "from-amber-400 to-orange-500",
    "from-slate-600 to-slate-800",
  ]

  const index = project.name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % colors.length

  return (
    <div className={`h-9 w-9 rounded-lg bg-linear-to-br ${colors[index]} flex shrink-0 items-center justify-center overflow-hidden`}>
      {project.pages[0]?.code ? (
        <div className="pointer-events-none h-full w-full origin-top-left scale-[0.08]" />
      ) : (
        <div className="h-4 w-4 rounded-r-sm border border-white/30" />
      )}
    </div>
  )
}
