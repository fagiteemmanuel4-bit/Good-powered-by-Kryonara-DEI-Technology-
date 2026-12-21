import Link from "next/link"
import { Loader2 } from "lucide-react"
import { UserButton } from "@daveyplate/better-auth-ui"
import GooBrand from "@/components/goo-brand"

interface NavbarProps {
  projectName: string
  status: string
  currentStep: string | null
}

export default function Navbar({
  projectName,
  status,
  currentStep,
}: NavbarProps) {
  const isGenerating = status === "ANALYZING" || status === "GENERATING"

  return (
    <div className="absolute top-0 right-0 left-0 z-50 flex items-center justify-between border-b border-zinc-200/70 bg-white/80 px-4 py-2.5 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-3">
        <GooBrand className="shrink-0 text-xl font-black tracking-tight text-zinc-950" />
        <span className="h-5 w-px shrink-0 bg-zinc-200" />
        <Link href="/projects/new" className="truncate text-sm font-semibold text-zinc-800 transition-colors hover:text-zinc-500">
          {projectName}
        </Link>
      </div>

      {isGenerating && (
        <div className="mx-3 flex min-w-0 items-center gap-2 text-zinc-400">
          <Loader2 className="h-3 w-3 shrink-0 animate-spin" />
          <span className="truncate text-xs font-medium">
            {currentStep ?? "Generating screen..."}
          </span>
        </div>
      )}

      <div className="flex shrink-0 items-center gap-2">
        <UserButton className="h-9 cursor-pointer" size="icon" />
      </div>
    </div>
  )
}
