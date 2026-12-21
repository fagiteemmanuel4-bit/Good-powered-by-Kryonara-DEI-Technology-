// src/inngest/functions.ts
import { Prisma } from "@/generated/prisma/client"
import { inngest } from "./client"
import { db } from "@/lib/db"
import { streamText, generateText } from "ai"
import { openRouterModel } from "@/lib/ai"
import { z } from "zod"

const PageSchema = z.object({
  pages: z.array(
    z.object({
      name: z.string(),
      path: z.string(),
      description: z.string(),
      // Page.type is stored as a plain string in Prisma and is descriptive
      // metadata only. Keep validation flexible so new screen categories from
      // different free models do not abort the entire generation.
      type: z.string().trim().min(1).transform((value) => value.toLowerCase()),
    })
  ),
})

const SuggestionsSchema = z.object({
  suggestions: z.array(z.string()).min(3).max(5),
})

/**
 * Free models do not all implement provider-enforced JSON schemas consistently.
 * Ask for plain JSON, parse it locally, validate it, and retry once with the
 * validation error instead of failing immediately on provider-specific formats.
 */
async function generateJsonObject<T>(
  system: string,
  prompt: string,
  schema: z.ZodType<T>
): Promise<T> {
  let lastError = "The model did not return valid JSON."

  for (let attempt = 0; attempt < 2; attempt++) {
    const { text } = await generateText({
      model: openRouterModel,
      system: `${system} Return ONLY one valid JSON object. Do not use markdown or code fences.`,
      prompt:
        attempt === 0
          ? prompt
          : `${prompt}\n\nIMPORTANT: Your previous response was invalid: ${lastError}. Return a corrected JSON object with every required field.`,
    })

    try {
      const start = text.indexOf("{")
      const end = text.lastIndexOf("}")
      if (start < 0 || end <= start) {
        throw new Error("No JSON object found in model response.")
      }

      const parsed = schema.safeParse(JSON.parse(text.slice(start, end + 1)))
      if (parsed.success) return parsed.data
      lastError = parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ")
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
    }
  }

  throw new Error(`The AI returned an invalid structured response after retrying: ${lastError}`)
}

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

const markGenerationFailed = async (projectId: string, error: unknown, pageId?: string) => {
  const detail = error instanceof Error ? error.message : String(error)
  const isRateLimited = /429|rate.?limit/i.test(detail)

  await db.project.update({
    where: { id: projectId },
    data: {
      status: "FAILED",
      currentStep: null,
      agentMessage: isRateLimited
        ? "The AI provider is temporarily rate-limited. Please try again later. If this continues, check your OpenRouter usage limits."
        : "Goo couldn't finish generating this design. Please try again.",
    },
  })

  if (pageId) {
    await db.page.updateMany({
      where: { id: pageId },
      data: { generating: false },
    })
  }
}

export const generateAppAction = inngest.createFunction(
  {
    id: "generate-web-app",
    triggers: { event: "app/generate.requested" },
    onFailure: async ({ event, error }) => {
      const projectId = event.data.event?.data?.projectId
      if (typeof projectId === "string") {
        await markGenerationFailed(projectId, error)
      }
    },
  },
  async ({ event, step }) => {
    const { prompt, projectId } = event.data

    await step.run("stram-planning", async () => {
      await updateProject(projectId, {
        status: "ANALYZING",
        currentStep: "Planning your app",
      })

      const { fullStream } = streamText({
        model: openRouterModel,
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
    })

    const schema = await step.run("generate-schema", async () => {
      await updateProject(projectId, {
        status: "GENERATING",
        currentStep: "Building the design system",
      })

      const sitemap = await generateJsonObject(
        "You are an expert product designer creating a multi-screen application sitemap.",
        `Create a sitemap for this app: ${prompt}
Return an object with exactly this shape:
{"pages":[{"name":"Design System","path":"/design-system","description":"Design tokens and reusable components","type":"dashboard"}]}
Include exactly 4 pages. Every page MUST include non-empty name, path, description, and type strings. The first page must be named "Design System" with path "/design-system" and type "dashboard". Use sensible screen types such as dashboard, landing, ecommerce, form, settings, editor, or library. The top-level key must be "pages".`,
        PageSchema
      )

      await updateProject(projectId, {
        totalPages: sitemap.pages.length,
        name: prompt.split(" ").slice(0, 5).join(" "),
      })

      return sitemap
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

    for (let i = 0; i < schema.pages.length; i++) {
      const page = schema.pages[i]

      const generated = await step.run(`generate-page-${i}`, async () => {
        const stepLabel =
          i === 0
            ? "Building the design system"
            : `Applying the design system to the screens (${i}/${schema.pages.length - 1})`

        await updateProject(projectId, { currentStep: stepLabel })

        const project = await db.page.findFirst({
          where: { projectId, path: page.path },
        })

        const { text } = await generateText({
          model: openRouterModel,
          system:
            "You are a Master Web Designer. Output ONLY raw inner HTML for the <body> tag. Use Tailwind via CDN. NO markdown, no code fences, no DOCTYPE.",
          prompt: `Build a pixel-perfect "${page.name}" screen. 
          App context: ${prompt}
          Screen purpose: ${page.description}
          Style: vibrant, accents, Inter font, realistic data, Tailwind only.
          `,
        })

        return {
          html: text.replace(/```html|```/g, "").trim(),
          pageId: project?.id ?? "",
        }
      })

      await step.run(`save-page-${i}`, async () => {
        if (generated.pageId) {
          await db.page.update({
            where: { id: generated.pageId },
            data: { code: generated.html, generating: false },
          })
        }

        await updateProject(projectId, { donePages: i + 1 })
      })
    }

    await step.run("finish", async () => {
      const { suggestions } = await generateJsonObject(
        "You suggest useful next design tasks for an app builder.",
        `For the app "${prompt}", return {"suggestions":["...","...","..."]} with 3 to 5 short follow-up design prompts. Keep each under 45 characters.`,
        SuggestionsSchema
      )

      await updateProject(projectId, {
        status: "COMPLETED",
        currentStep: null,
        suggestions: JSON.stringify(suggestions),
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
      const originalEvent = event.data.event?.data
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
        system: `You are a Master ${type === "WEB" ? "Web" : "Mobile App"} Designer. Output ONLY raw inner HTML for the <body> tag. Use Tailwind via CDN. NO markdown, no code fences, no DOCTYPE.`,
        prompt: `Build a pixel-perfect "${prompt}" screen
        App context: ${project?.prompt ?? prompt}
        ${styleRef ? `Match the visual style of the existing screens. Reference snippet:\n${styleRef}` : "Style: vibrant accents, Inter font, realistic data, Tailwind only."}
         Output only the <body> inner HTML.`,
      })

      return text.replace(/```html|```/g, "").trim()
    })

    await step.run("save-page", async () => {
      await db.page.update({
        where: { id: pageId },
        data: {
          name: prompt.split(" ").slice(0, 5).join(" "),
          code: html,
          generating: false,
        },
      })

      await updateProject(projectId, {
        status: "COMPLETED",
        currentStep: null,
      })
    })

    return { pageId }
  }
)
