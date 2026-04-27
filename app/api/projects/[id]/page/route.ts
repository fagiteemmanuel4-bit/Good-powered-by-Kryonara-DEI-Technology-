import { inngest } from "@/inngest/client"
import { db } from "@/lib/db"
import { NextResponse } from "next/server"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params
  const { prompt } = await req.json()

  if (!prompt.trim())
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 })

  const project = await db.project.findUnique({ where: { id: projectId } })

  if (!project)
    return NextResponse.json({ error: "Project not found" }, { status: 404 })

  const page = await db.page.create({
    data: {
      projectId,
      name: prompt.split(" ").slice(0, 5).join(" "),
      path: `/${prompt.split(" ").slice(0, 2).join(" ").toLowerCase()}`,
      type: "dashboard",
      generating: true,
      code: null,
    },
  })

  await db.project.update({
    where: { id: projectId },
    data: {
      status: "GENERATING",
      currentStep: "Generating screen",
      agentMessage: `I will create a ${prompt} screen that fits the existing design system.`,
    },
  })

  await inngest.send({
    name: "app/add-page.requested",
    data: { projectId, pageId: page.id, prompt },
  })

  return NextResponse.json({ pageId: page.id })
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params
  const { pageId: id } = await req.json()

  await db.page.delete({ where: { id, projectId } })

  return NextResponse.json({ ok: true })
}
