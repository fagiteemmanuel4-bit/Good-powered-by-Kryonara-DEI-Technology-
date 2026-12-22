// src/inngest/functions.ts
import { Prisma } from "@/generated/prisma/client"
import { inngest } from "./client"
import { db } from "@/lib/db"
import { streamText, generateText, Output } from "ai"
import { getAgentModel, openRouterModel } from "@/lib/ai"
import { z } from "zod"

const PageSchema = z.object({
  // Free models sometimes return the same list under "sitemap" instead of
  // "pages", and may omit descriptions. Normalize both forms after generation.
  pages: z.array(
    z.object({
      name: z.string(),
      path: z.string(),
      description: z.string().optional(),
      type: z.string().trim().min(1).transform((value) => value.toLowerCase()),
    })
  ).optional(),
  sitemap: z.array(
    z.object({
      name: z.string(),
      path: z.string(),
      description: z.string().optional(),
      type: z.string().trim().min(1).transform((value) => value.toLowerCase()),
    })
  ).optional(),
})

type ProjectData = Prisma.ProjectUpdateInput & {
  agentMessage?: string | null
  currentStep?: string | null
  totalPages?: number
  donePages?: number
  suggestions?: string | null
}

const updateProject = async (id: string, data: ProjectData) => {
  await db.project.update({
    where: { id },
    data,
  })
}

const getFailureEventData = (event: unknown): {
  projectId?: unknown
  pageId?: unknown
} => {
  const payload = event as {
    data?: {
      projectId?: unknown
      pageId?: unknown
      event?: { data?: { projectId?: unknown; pageId?: unknown } }
    }
    event?: { data?: { projectId?: unknown; pageId?: unknown } }
  }

  return (
    payload.data?.event?.data ??
    payload.data ??
    payload.event?.data ??
    {}
  )
}

const markGenerationFailed = async (projectId: string, error: unknown, pageId?: string) => {
  const detail = error instanceof Error ? error.message : String(error)
  const isRateLimited = /429|rate.?limit/i.test(detail)

  await db.$transaction(async (tx) => {
    await tx.project.update({
      where: { id: projectId },
      data: {
        status: "FAILED",
        currentStep: null,
        agentMessage: isRateLimited
          ? "The AI provider is temporarily rate-limited. Please try again later. If this continues, check your OpenRouter usage limits."
          : "Goo couldn't finish generating this design. Please try again.",
      },
    })

    await tx.page.updateMany({
      where: pageId ? { id: pageId, projectId } : { projectId, generating: true },
      data: { generating: false },
    })
  })
}

export const generateAppAction = inngest.createFunction(
  {
    id: "generate-web-app",
    retries: 2,
    triggers: { event: "app/generate.requested" },
    onFailure: async ({ event, error }) => {
      const payload = getFailureEventData(event)
      const projectId = payload?.projectId
      if (typeof projectId === "string") {
        await markGenerationFailed(projectId, error)
      }
    },
  },
  async ({ event, step }) => {
    const { prompt, projectId } = event.data
    const agentCount = event.data.agentCount === 2 || event.data.agentCount === 3 ? event.data.agentCount : 1

    const architectureBrief = await step.run("stram-planning", async () => {
      await updateProject(projectId, {
        status: "ANALYZING",
        currentStep: "Planning your app",
      })

      const { fullStream } = streamText({
        model: getAgentModel("architect"),
        abortSignal: AbortSignal.timeout(45_000),
        system:
          "Your are a friendly AI designer. In 2-3 sentences explain how you will build this app, mentioning the design system and key screens. Then list each screen as a short bullet. Be concise",
        prompt: `Plan the design for ${prompt}`,
      })

      let accumulated = ""
      let lastWrite = 0

      for await (const chunk of fullStream) {
        if (chunk.type === "text-delta") {
          accumulated += chunk.text

          if (accumulated.length - lastWrite > 80) {
            await updateProject(projectId, { agentMessage: accumulated })
            lastWrite = accumulated.length
          }
        }
      }

      await updateProject(projectId, { agentMessage: accumulated })
      return accumulated
    })

    const schema = await step.run("generate-schema", async () => {
      await updateProject(projectId, {
        status: "GENERATING",
        currentStep: "Building the design system",
      })

      // Free-model structured output is not reliable enough to block the
      // entire project. Fall back to a valid, deterministic sitemap on errors.
      let rawPages: z.infer<typeof PageSchema>["pages"] = undefined
      try {
        const result = await generateText({
          model: getAgentModel("architect"),
          abortSignal: AbortSignal.timeout(45_000),
          output: Output.object({ schema: PageSchema }),
          system:
            "Return a valid app sitemap. Always include a Design System page first. Use concise screen categories such as dashboard, landing, ecommerce, form, settings, editor, or library.",
          prompt: `Sitemap for ${prompt}. Include 4 pages total. First page must be name="Design System", path="/design-system", type="dashboard".`,
        })
        rawPages = result.output?.pages ?? result.output?.sitemap
      } catch (error) {
        console.warn("Sitemap model response failed; using fallback:", error)
      }

      if (!rawPages?.length) {
        const lowerPrompt = prompt.toLowerCase()
        const secondPage = /shop|store|commerce|product|market/i.test(lowerPrompt)
          ? { name: "Products", path: "/products", type: "ecommerce" }
          : /task|project|team|manage|work/i.test(lowerPrompt)
            ? { name: "Workspace", path: "/workspace", type: "dashboard" }
            : { name: "Home", path: "/home", type: "landing" }
        rawPages = [
          { name: "Design System", path: "/design-system", type: "dashboard" },
          secondPage,
          { name: "Dashboard", path: "/dashboard", type: "dashboard" },
          { name: "Settings", path: "/settings", type: "settings" },
        ]
      }

      const seenPaths = new Set<string>()
      const pages = rawPages
        .map((page, index) => {
          const normalizedPath =
            page.path.trim().startsWith("/")
              ? page.path.trim()
              : `/${page.path.trim()}`
          return {
            ...page,
            path: normalizedPath,
            description:
              page.description?.trim() ||
              (index === 0
                ? "Shared visual foundations, typography, colors, spacing, and reusable components."
                : `The ${page.name} screen for the requested application.`),
          }
        })
        .filter((page) => {
          if (!page.path || seenPaths.has(page.path)) return false
          seenPaths.add(page.path)
          return true
        })
        .slice(0, 12)

      if (!pages.length) {
        throw new Error("The AI model returned an invalid sitemap. Please retry generation.")
      }

      await updateProject(projectId, {
        totalPages: pages.length,
        name: prompt.split(" ").slice(0, 5).join(" "),
      })

      return { pages }
    })

    await step.run("generate-skeleton", async () => {
      for (const page of schema.pages) {
        await db.page.create({
          data: {
            projectId,
            name: page.name,
            path: page.path,
            type: page.type,
            description: page.description,
            generating: true,
            code: null,
          },
        })
      }
    })

    // Generate two screens at a time to reduce latency without flooding
    // the free-model router or the database with concurrent requests.
    for (let batchStart = 0; batchStart < schema.pages.length; batchStart += 2) {
      const batch = schema.pages.slice(batchStart, batchStart + 2)
      await Promise.all(batch.map(async (page, batchIndex) => {
        const i = batchStart + batchIndex
        const generated = await step.run(`generate-page-${i}`, async () => {
          await updateProject(projectId, {
            currentStep: `Generating screen ${i + 1} of ${schema.pages.length}: ${page.name}`,
          })

          const projectPage = await db.page.findFirst({
            where: { projectId, path: page.path },
          })
          if (!projectPage) throw new Error(`Could not find page record for ${page.path}`)

          const result = streamText({
            model: getAgentModel("builder"),
            abortSignal: AbortSignal.timeout(60_000),
            system:
              "You are a Master Web Designer. Output ONLY raw inner HTML for the <body> tag. Use Tailwind via CDN. NO markdown, no code fences, no DOCTYPE. Start with the actual HTML immediately; do not explain your work.",
            prompt: `Build a polished, responsive "${page.name}" screen.
            App context: ${prompt}
            Screen purpose: ${page.description}
            Architect handoff: ${architectureBrief || "Use the app prompt and sitemap as the design direction."}
            AI team size: ${agentCount}. The architect has already established the app direction. Build only this screen.
            Style: professional, cohesive design system, strong hierarchy, realistic data, accessible contrast, Tailwind only.`,
          })

          let html = ""
          let lastSavedLength = 0
          for await (const delta of result.textStream) {
            html += delta
            if (html.length - lastSavedLength >= 1200) {
              const partial = html.replace(/```html|```/g, "").trim()
              if (partial.length >= 80) {
                await db.page.update({
                  where: { id: projectPage.id },
                  data: { code: partial, generating: true },
                })
                lastSavedLength = html.length
                await updateProject(projectId, {
                  currentStep: `Drawing ${page.name} · ${Math.round(html.length / 1000)}k characters streamed`,
                })
              }
            }
          }

          html = html.replace(/```html|```/g, "").trim()
          if (!html || html.length < 80) {
            throw new Error(`The model returned empty or incomplete HTML for ${page.name}`)
          }

          if (agentCount === 3) {
            await updateProject(projectId, {
              currentStep: `Reviewer AI checking ${page.name}`,
              agentMessage: `Builder AI completed ${page.name}. Reviewer AI is checking layout consistency, accessibility and missing interactions.`,
            })
            const review = await generateText({
              model: getAgentModel("reviewer"),
              abortSignal: AbortSignal.timeout(20_000),
              system: "You are a strict UI quality reviewer. Return PASS if the screen is sound. Otherwise return up to 3 specific, high-impact fixes. Do not rewrite the HTML.",
              prompt: `Review this screen for visual hierarchy, responsive layout, accessibility and broken/inert interactions. App: ${prompt}. HTML: ${html.slice(0, 12000)}`,
            })
            const critique = review.text.trim()
            if (critique && !critique.toUpperCase().startsWith("PASS")) {
              await updateProject(projectId, {
                currentStep: `Builder AI applying reviewer feedback to ${page.name}`,
                agentMessage: `Architect AI: design direction established.\nBuilder AI: ${page.name} generated.\nReviewer AI: ${critique}\nBuilder AI: applying the review.`,
              })
              const refinement = await generateText({
                model: getAgentModel("builder"),
                abortSignal: AbortSignal.timeout(25_000),
                system: "You are a senior web designer. Return the complete corrected raw inner HTML only. Preserve the existing layout and improve only the review issues.",
                prompt: `Improve this screen using the review below. App: ${prompt}. Review: ${critique}. Current HTML: ${html.slice(0, 18000)}`,
              })
              const refinedHtml = refinement.text.replace(/```html|```/g, "").trim()
              if (refinedHtml.length >= 80) html = refinedHtml
            }
            await updateProject(projectId, {
              agentMessage: `Architect AI: design direction established.\nBuilder AI: ${page.name} generated.\nReviewer AI: ${critique}`,
            })
          }

          return { html, pageId: projectPage.id }
        })

        await step.run(`save-page-${i}`, async () => {
          await db.page.update({
            where: { id: generated.pageId },
            data: { code: generated.html, generating: false },
          })
          const donePages = await db.page.count({
            where: { projectId, code: { not: null } },
          })
          await updateProject(projectId, { donePages })
        })
      }))
    }

    await step.run("finish", async () => {
      // Suggestions are optional polish, not part of the generated app.
      // Free models frequently return a different JSON shape (for example
      // "prompts" instead of "suggestions"), which previously kept completed
      // page generation stuck in retries. Finalize deterministically.
      const suggestions = [
        "Add more screens to this app",
        "Refine the visual style",
        "Make the layout responsive",
        "Improve navigation and interactions",
      ]

      const [donePages, generatingPages] = await Promise.all([
        db.page.count({ where: { projectId, code: { not: null } } }),
        db.page.count({ where: { projectId, generating: true } }),
      ])

      await updateProject(projectId, {
        status: generatingPages === 0 ? "COMPLETED" : "GENERATING",
        currentStep: generatingPages === 0 ? null : "Completing remaining screens",
        donePages,
        suggestions: generatingPages === 0 ? JSON.stringify(suggestions) : null,
      })
    })

    return { pageCount: schema.pages.length }
  }
)

//generate new page for existing design
export const generatePageAction = inngest.createFunction(
  {
    id: "generate-single-page",
    retries: 1,
    triggers: { event: "app/add-page.requested" },
    onFailure: async ({ event, error }) => {
      const originalEvent = getFailureEventData(event)
      const projectId = originalEvent?.projectId
      const pageId = originalEvent?.pageId
      if (typeof projectId === "string") {
        await markGenerationFailed(
          projectId,
          error,
          typeof pageId === "string" ? pageId : undefined
        )
      }
    },
  },
  async ({ event, step }) => {
    const { projectId, pageId, prompt, type } = event.data

    const project = await step.run("get-context", async () => {
      return db.project.findUnique({
        where: { id: projectId },
        include: { pages: { where: { code: { not: null } }, take: 1 } },
      })
    })

    await step.run("plan-page", async () => {
      await updateProject(projectId, {
        status: "GENERATING",
        currentStep: `Designing: ${prompt}`,
      })

      const { fullStream } = streamText({
        model: openRouterModel,
        abortSignal: AbortSignal.timeout(120_000),
        system:
          "You are a friendly dedsigner. In 1-2 sentences describe how you will build this screen to match the existing app design. Be specific.",
        prompt: `Plan a new screen: "${prompt}" for an app about: ${project?.prompt ?? ""}`,
      })

      let accumulated = ""
      let lastWrite = 0

      for await (const chunk of fullStream) {
        if (chunk.type === "text-delta") {
          accumulated += chunk.text

          if (accumulated.length - lastWrite > 80) {
            await updateProject(projectId, { agentMessage: accumulated })
            lastWrite = accumulated.length
          }
        }
      }

      await updateProject(projectId, { agentMessage: accumulated })
    })

    const html = await step.run("generate-html", async () => {
      const styleRef = project?.pages[0]?.code?.slice(0, 600) ?? ""

      const { text } = await generateText({
        model: openRouterModel,
        abortSignal: AbortSignal.timeout(100_000),
        system: `You are a Master ${type === "WEB" ? "Web" : "Mobile App"} Designer. Output ONLY raw inner HTML for the <body> tag. Use Tailwind via CDN. NO markdown, no code fences, no DOCTYPE.`,
        prompt: `Build a pixel-perfect "${prompt}" screen
        App context: ${project?.prompt ?? prompt}
        ${styleRef ? `Match the visual style of the existing screens. Reference snippet:\n${styleRef}` : "Style: vibrant accents, Inter font, realistic data, Tailwind only."}
         Output only the <body> inner HTML.`,
      })

      const html = text.replace(/```html|```/g, "").trim()
      if (!html || html.length < 80) {
        throw new Error("The model returned empty or incomplete HTML. Please retry this screen.")
      }
      return html
    })

    await step.run("save-page", async () => {
      await db.page.update({
        where: { id: pageId, projectId },
        data: {
          name: prompt.split(" ").slice(0, 5).join(" "),
          code: html,
          generating: false,
        },
      })

      const [donePages, totalPages, generatingPages] = await Promise.all([
        db.page.count({ where: { projectId, code: { not: null } } }),
        db.page.count({ where: { projectId } }),
        db.page.count({ where: { projectId, generating: true } }),
      ])

      await updateProject(projectId, {
        status: generatingPages === 0 ? "COMPLETED" : "GENERATING",
        currentStep: generatingPages === 0 ? null : "Completing remaining screens",
        donePages,
        totalPages,
      })
    })

    return { pageId }
  }
)
