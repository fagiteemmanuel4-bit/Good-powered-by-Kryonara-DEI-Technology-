import { Page } from "@/types"
import { useEffect, useRef, useState } from "react"
import { Rnd } from "react-rnd"
import { Separator } from "./ui/separator"
import { Button } from "./ui/button"
import { Code2Icon, MonitorIcon, TrashIcon } from "lucide-react"
import { Skeleton } from "./ui/skeleton"
import { htmlContentWrapper } from "@/lib/html-content-wrapper"
import { cn } from "@/lib/utils"
import CodeView from "./code-view"

interface ScreenFrameProps {
  page: Page
  initialPosition?: { x: number; y: number }
  scale?: number
  onDeletePage?: (pageId: string) => void
  isSelected: boolean
  onSelect: (e: MouseEvent) => void
  type: "WEB" | "MOBILE"
}

export default function ScreenFrame({
  page,
  initialPosition = { x: 0, y: 0 },
  scale = 1,
  onDeletePage,
  isSelected,
  onSelect,
  type,
}: ScreenFrameProps) {
  const initialSize =
    type === "WEB" ? { width: 1550, height: 900 } : { width: 700, height: 900 }
  const [size, setSize] = useState(initialSize)
  const [viewMode, setViewMode] = useState<"code" | "design">("design")

  const iframeRef = useRef<HTMLIFrameElement>(null)

  const htmlContent = htmlContentWrapper(
    page.code as string,
    page.name,
    page.id
  )

  useEffect(() => {
    const handleSizeChange = (e: MessageEvent) => {
      if (
        e.source === iframeRef.current?.contentWindow &&
        e.data?.type === "FRAME_HEIGHT" &&
        e.data.pageId === page.id
      ) {
        setSize((prev) => ({
          ...prev,
          height: e.data.height,
        }))
      }
    }

    window.addEventListener("message", handleSizeChange)

    return () => window.removeEventListener("message", handleSizeChange)
  }, [page.id])

  return (
    <Rnd
      default={{
        x: initialPosition.x,
        y: initialPosition.y,
        width: size.width,
        height: size.height,
      }}
      size={{ width: size.width, height: size.height }}
      minWidth={320}
      minHeight={900}
      scale={scale}
      onMouseDown={onSelect}
      onResize={(_, __, ref) => {
        setSize({
          width: parseInt(ref.style.width),
          height: parseInt(ref.style.height),
        })
      }}
      className={cn(
        "relative z-30 cursor-move",
        isSelected && "ring-4 ring-blue-600 ring-offset-1"
      )}
    >
      {isSelected && (
        <div
          className="absolute -top-13 left-0 z-50 flex items-center rounded-lg bg-card p-1 shadow-md"
          style={{
            transform: `scale(${1 / scale})`,
            transformOrigin: "bottom left",
          }}
        >
          <h5 className="max-w-37 truncate pr-6 pl-3 text-xs font-medium">
            {page.name}
          </h5>
          <Separator orientation="vertical" className="h-4" />
          <div className="flex items-center gap-1 px-2">
            <div className="flex items-center gap-0.5 px-1">
              <Button
                className="size-6 cursor-pointer p-1 hover:bg-accent"
                size="icon"
                variant={viewMode === "design" ? "secondary" : "ghost"}
                onClick={() => setViewMode("design")}
              >
                <MonitorIcon className="size-4" />
              </Button>
              <Button
                className="size-6 cursor-pointer p-1 hover:bg-accent"
                size="icon"
                variant={viewMode === "code" ? "secondary" : "ghost"}
                onClick={() => setViewMode("code")}
              >
                <Code2Icon className="size-4" />
              </Button>
            </div>

            <Button
              className="size-6 cursor-pointer p-1 hover:bg-accent"
              size="icon"
              variant="ghost"
              onClick={() => onDeletePage?.(page.id)}
            >
              <TrashIcon className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="relative w-full overflow-hidden rounded-sm">
        {page.generating && !page.code ? (
          <div
            className="mx-px flex h-full w-full animate-pulse flex-col gap-3 rounded-sm bg-black/50 p-10"
            style={{ width: size.width, height: size.height }}
          >
            <Skeleton className="h-8 w-full bg-black/50" />
            <Skeleton className="h-10 w-1/2 bg-black/50" />
          </div>
        ) : viewMode === "code" ? (
          <div
            className="w-full overflow-hidden rounded-2xl"
            style={{ height: size.height }}
          >
            <CodeView code={page?.code ?? ""} />
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            srcDoc={htmlContent}
            title={page.name}
            sandbox="allow-scripts"
            style={{
              width: "100%",
              height: `${size.height}px`,
              border: "none",
              display: "block",
              pointerEvents: "none",
            }}
          />
        )}
      </div>
    </Rnd>
  )
}
