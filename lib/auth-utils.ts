import { headers } from "next/headers"
import { auth } from "./auth"
import { redirect } from "next/navigation"

export const authSession = async () => {
  return auth.api.getSession({ headers: await headers() })
}

export const authIsRequired = async () => {
  const session = await authSession()

  if (!session) {
    redirect("/auth/sign-in")
  }

  return session
}

export const authIsNotRequired = async () => {
  const session = await authSession()

  if (session) {
    redirect("/")
  }
}
