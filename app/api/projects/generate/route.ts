import { inngest } from "@/inngest/client"
import { authSession } from "@/lib/auth-utils"
import { db } from "@/lib/db"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  let createdProjectId: string | null = null

  try {
    const session = await authSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = (await req.json()) as { prompt?: string; type?: "WEB" | "MOBILE"; agentCount?: number }
    const prompt = body.prompt?.trim()
    const type = body.type === "WEB" ? "WEB" : "MOBILE"
    const agentCount = body.agentCount === 2 || body.agentCount === 3 ? body.agentCount : 1

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 })
    }
    if (prompt.length > 4000) {
      return NextResponse.json({ error: "Prompt must be 4000 characters or fewer" }, { status: 400 })
    }
    if (!process.env.OPENROUTER_API_KEY?.trim()) {
      return NextResponse.json(
        { error: "AI generation is not configured. Set OPENROUTER_API_KEY and try again." },
        { status: 503 }
      )
    }

    const project = await db.project.create({
      data: {
        name: prompt.split(" ").slice(0, 5).join(" "),
        prompt,
        status: "ANALYZING",
        userId: session.user.id,
        type,
      },
    })

    createdProjectId = project.id

    await inngest.send({
      name: "app/generate.requested",
      data: { projectId: project.id, prompt, type, agentCount },
    })

    return NextResponse.json({ project }, { status: 201 })
  } catch (error) {
    console.error("Project generation request failed:", error)
    if (createdProjectId) {
      try {
        await db.project.update({
          where: { id: createdProjectId },
          data: {
            status: "FAILED",
            currentStep: null,
            agentMessage: "Goo could not start the AI generation worker. Please try again. If this keeps happening, reconnect the background worker.",
          },
        })
      } catch (updateError) {
        console.error("Could not mark failed project:", updateError)
      }
    }
    return NextResponse.json(
      { error: "Unable to start project generation" },
      { status: 500 }
    )
  }
}
