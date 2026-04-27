import { inngest } from "@/inngest/client"
import { authSession } from "@/lib/auth-utils"
import { db } from "@/lib/db"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  try {
    const { prompt, type } = await req.json()
    const session = await authSession()

    const project = await db.project.create({
      data: {
        name: prompt.split("").slice(0, 30).join(" ") + "...",
        prompt,
        status: "ANALYZING",
        userId: session?.user.id as string,
        type,
      },
    })

    await inngest.send({
      name: "app/generate.requested",
      data: {
        projectId: project.id,
        prompt,
        type,
      },
    })
    return NextResponse.json({ project })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Internal server error", status: 500 })
  }
}
