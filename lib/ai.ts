import { createOpenAICompatible } from "@ai-sdk/openai-compatible"

const openRouter = createOpenAICompatible({
  name: "openrouter",
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
})

export const openRouterModel = openRouter.chatModel("z-ai/glm-5.3:free")
