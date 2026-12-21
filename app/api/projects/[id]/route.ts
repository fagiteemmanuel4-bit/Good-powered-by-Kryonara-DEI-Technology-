import { authSession } from "@/lib/auth-utils"
import { db } from "@/lib/db"
import { NextResponse } from "next/server"

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let session
  try {
    session = await authSession()
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const project = await db.project.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!project) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const pages = await db.page.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "asc" },
  })

  return NextResponse.json({
    ...project,
    suggestions: project.suggestions
      ? (JSON.parse(project.suggestions) as string[])
      : [],
    pages,
  })
}
