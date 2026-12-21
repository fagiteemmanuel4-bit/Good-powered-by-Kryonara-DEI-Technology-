import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { nextCookies } from "better-auth/next-js"

import { db } from "./db"

const vercelOrigin = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : undefined

const trustedOrigins = [
  process.env.BETTER_AUTH_URL,
  vercelOrigin,
].filter((origin): origin is string => Boolean(origin))

export const auth = betterAuth({
  appName: "Goo",
  baseURL: process.env.BETTER_AUTH_URL ?? vercelOrigin,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins,
  database: prismaAdapter(db, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  plugins: [nextCookies()],
})
