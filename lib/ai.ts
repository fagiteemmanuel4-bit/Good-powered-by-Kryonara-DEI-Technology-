import { createGateway } from "ai"

export const aiGateway = createGateway({
  apiKey: process.env.AI_GATEWAY_API_KEY,
})

export const googleModel = aiGateway("google/gemini-3.1-pro-preview")
