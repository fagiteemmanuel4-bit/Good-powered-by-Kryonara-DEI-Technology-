import { inngest } from "@/inngest/client"
import { authSession } from "@/lib/auth-utils"
import { db } from "@/lib/db"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  try {
    const session = await authSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = (await req.json()) as { prompt?: string; type?: "WEB" | "MOBILE" }
    const prompt = body.prompt?.trim()
    const type = body.type === "WEB" ? "WEB" : "MOBILE"

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 })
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

    await inngest.send({
      name: "app/generate.requested",
      data: { projectId: project.id, prompt, type },
    })

    return NextResponse.json({ project }, { status: 201 })
  } catch (error) {
    console.error("Project generation request failed:", error)
    return NextResponse.json(
      { error: "Unable to start project generation" },
      { status: 500 }
    )
  }
}
