"use client"

import { Page } from "@/types"
import {
  TransformWrapper,
  TransformComponent,
  useControls,
  useTransformContext,
} from "react-zoom-pan-pinch"
import ScreenFrame from "./screen-frame"
import { MousePointer2, ZoomIn, ZoomOut } from "lucide-react"
import { useEffect, useState } from "react"

interface DesignCanvasProps {
  pages: Page[]
  isGenerating?: boolean
  type: "WEB" | "MOBILE"
  onDeletePage?: (pageId: string) => void
}

const CANVAS_PAD = 600
const FRAME_WIDTH = 1440

export default function DesignCanvas({
  pages,
  isGenerating,
  type,
  onDeletePage,
}: DesignCanvasProps) {
  const SCALE = 0.4
  const initX = 80 - CANVAS_PAD * SCALE
  const initY = 80 - CANVAS_PAD * SCALE

  const [selectedPageId, setSelectedPageId] = useState<string | null>(null)

  return (
    <div className="absolute inset-0 top-12.25">
      {isGenerating && (
        <div className="goo-live-cursor pointer-events-none absolute left-[22%] top-[28%] z-40 hidden sm:block" aria-hidden="true">
          <MousePointer2 className="h-6 w-6 fill-zinc-950 text-white drop-shadow-md" />
          <span className="ml-4 -mt-1 block rounded-md bg-zinc-950 px-2 py-1 text-[10px] font-medium text-white shadow-lg">Goo · drawing UI</span>
        </div>
      )}
      <TransformWrapper
        minScale={0.05}
        maxScale={2}
        limitToBounds={false}
        initialScale={SCALE}
        initialPositionX={initX}
        initialPositionY={initY}
        panning={{ excluded: ["input", "button", "textarea"] }}
        wheel={{ step: 0.04 }}
        doubleClick={{ disabled: true }}
      >
        <ZoomControls />
        <TransformComponent
          wrapperClass="!w-full !h-full cursor-grab active:cursor-grabbing bg-[#e8e8e8]"
          wrapperStyle={{
            backgroundImage:
              "radial-gradient(circle, #b8b8b8 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          <div className="flex items-start">
            {pages.map((page, i) => {
              const x = type === "WEB" ? 100 + i * 1000 : 100 + i * 500
              const y = 500

              if (page.generating && !page.code)
                return <SkeletonFrame key={page.id} />
              return (
                <ScreenFrame
                  key={page.id}
                  page={page}
                  initialPosition={{ x, y }}
                  isSelected={selectedPageId === page.id}
                  onSelect={(e) => {
                    e.stopPropagation()
                    setSelectedPageId(page.id)
                  }}
                  type={type}
                  onDeletePage={onDeletePage}
                />
              )
            })}

            {pages.length === 0 && !isGenerating && (
              <div className="flex flex-col items-center justify-center gap-3 pt-5 text-zinc-400/50 select-none">
                <p className="text-2xl font-light">
                  Enter a prompt to start generating
                </p>
              </div>
            )}
          </div>
        </TransformComponent>
      </TransformWrapper>
    </div>
  )
}

function SkeletonFrame() {
  return (
    <div className="flex flex-col gap-5" style={{ width: FRAME_WIDTH }}>
      <div className="flex h-8 items-center gap-2 px-1">
        <div
          className="relative animate-pulse overflow-hidden rounded-2xl border border-gray-200 bg-gray-400"
          style={{ width: FRAME_WIDTH, height: 1600 }}
        />

        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-zinc-200 bg-white/90 px-4 py-1.5 shadow">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent" />
          <h3 className="text-2xl font-medium text-zinc-500">
            Generating screen...
          </h3>
        </div>
      </div>
    </div>
  )
}

const ZoomControls = () => {
  const { zoomIn, zoomOut } = useControls()
  const [zoom, setZoom] = useState(40)
  const ctx = useTransformContext()

  useEffect(() => {
    return ctx.onChange((c) => setZoom(Math.round(c.state.scale * 100)))
  }, [ctx])

  return (
    <div className="absolute right-4 bottom-4 z-50 flex items-center gap-2">
      <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-white/90 px-2 shadow-sm backdrop-blur-sm">
        <button
          className="flex h-10 w-10 items-center justify-center text-zinc-500 hover:text-zinc-800"
          onClick={() => zoomOut()}
        >
          <ZoomOut className="h-5 w-5" />
        </button>
        <span className="w-7 text-center font-mono text-xs text-zinc-600">
          {zoom}%
        </span>
        <button
          className="flex h-5 w-5 items-center justify-center text-zinc-500 hover:text-zinc-800"
          onClick={() => zoomIn()}
        >
          <ZoomIn className="h-5 w-5" />
        </button>
      </div>
    </div>
  )
}
