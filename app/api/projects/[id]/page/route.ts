import { inngest } from "@/inngest/client"
import { authSession } from "@/lib/auth-utils"
import { db } from "@/lib/db"
import { NextResponse } from "next/server"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await authSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id: projectId } = await params
  const body = (await req.json()) as { prompt?: string }
  const prompt = body.prompt?.trim()

  if (!prompt) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 })
  }
  if (prompt.length > 4000) {
    return NextResponse.json(
      { error: "Prompt must be 4000 characters or fewer" },
      { status: 400 }
    )
  }

  const project = await db.project.findFirst({
    where: { id: projectId, userId: session.user.id },
  })

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 })
  }
  if (project.status === "ANALYZING" || project.status === "GENERATING") {
    return NextResponse.json(
      { error: "Wait for the current design generation to finish" },
      { status: 409 }
    )
  }
  if (!process.env.OPENROUTER_API_KEY?.trim()) {
    return NextResponse.json(
      { error: "AI generation is not configured. Set OPENROUTER_API_KEY and try again." },
      { status: 503 }
    )
  }

  let pageId: string | undefined
  try {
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
    pageId = page.id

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
      data: { projectId, pageId, prompt, type: project.type },
    })
  } catch (error) {
    console.error("Could not start single-page generation:", error)
    if (pageId) {
      await db.page.update({
        where: { id: pageId, projectId },
        data: { generating: false, code: null },
      })
    }
    await db.project.update({
      where: { id: projectId },
      data: {
        status: "FAILED",
        currentStep: null,
        agentMessage: "Goo could not start this screen generation. Please try again.",
      },
    })
    return NextResponse.json(
      { error: "Unable to start screen generation" },
      { status: 500 }
    )
  }

  return NextResponse.json({ pageId })
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await authSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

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
}
