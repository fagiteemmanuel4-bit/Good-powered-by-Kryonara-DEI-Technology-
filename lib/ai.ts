import { createOpenAICompatible } from "@ai-sdk/openai-compatible"

const openRouter = createOpenAICompatible({
  name: "openrouter",
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
})

// Use OpenRouter's free-model router by default. It selects an available
// free model instead of pinning every generation to one overloaded provider.
// An explicit OPENROUTER_MODEL can be set in Vercel when a different model
// is intentionally configured.
const modelId = process.env.OPENROUTER_MODEL?.trim() || "openrouter/free"

export const openRouterModel = openRouter.chatModel(modelId)
