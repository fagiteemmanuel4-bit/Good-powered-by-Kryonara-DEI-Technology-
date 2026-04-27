import { createGateway } from "ai"

export const aiGateway = createGateway({
  apiKey: process.env.AI_AGETEWAY_API_KEY,
})

export const googleModel = aiGateway("google/gemini-3.1-pro-preview")
