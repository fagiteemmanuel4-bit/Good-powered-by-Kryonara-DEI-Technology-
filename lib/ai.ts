import { createOpenAICompatible } from "@ai-sdk/openai-compatible"

const openRouter = createOpenAICompatible({
  name: "openrouter",
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
})

const defaultModel = process.env.OPENROUTER_MODEL?.trim() || "openrouter/free"

export type AgentRole = "architect" | "builder" | "reviewer"

/**
 * Each role can be routed to a separately configured OpenRouter model.
 * Without role-specific environment variables, Goo safely falls back to the
 * configured default model instead of referencing unconfigured providers.
 */
export function getAgentModel(role: AgentRole) {
  const envKey = {
    architect: "OPENROUTER_MODEL_ARCHITECT",
    builder: "OPENROUTER_MODEL_BUILDER",
    reviewer: "OPENROUTER_MODEL_REVIEWER",
  }[role]
  const modelId = process.env[envKey]?.trim() || defaultModel
  return openRouter.chatModel(modelId)
}

export const openRouterModel = getAgentModel("builder")
