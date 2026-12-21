import { inngest } from "@/inngest/client"
import { authSession } from "@/lib/auth-utils"
import { db } from "@/lib/db"
import { NextResponse } from "next/server"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await authSession()
    const { id: projectId } = await params
    const body = (await req.json()) as { prompt?: string }

    const prompt = body.prompt?.trim()
    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 })
    }

    const project = await db.project.findFirst({
      where: { id: projectId, userId: session.user.id },
    })

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const page = await db.page.create({
      data: {
        projectId,
        name: prompt.split(" ").slice(0, 5).join(" "),
        path: `/${prompt.split(" ").slice(0, 2).join("-").toLowerCase()}`,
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
      data: { projectId, pageId: page.id, prompt, type: project.type },
    })

    return NextResponse.json({ pageId: page.id })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await authSession()
    const { id: projectId } = await params
    const body = (await req.json()) as { pageId?: string }
    const pageId = body.pageId?.trim()

    if (!pageId) {
      return NextResponse.json({ error: "Page ID is required" }, { status: 400 })
    }

    const project = await db.project.findFirst({
      where: { id: projectId, userId: session.user.id },
      select: { id: true },
    })

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    await db.page.deleteMany({ where: { id: pageId, projectId } })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
}
