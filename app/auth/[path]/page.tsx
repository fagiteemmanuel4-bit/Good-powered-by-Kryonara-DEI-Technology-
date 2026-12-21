import { AuthView } from "@daveyplate/better-auth-ui"
import { authViewPaths } from "@daveyplate/better-auth-ui/server"

export const dynamicParams = false

export function generateStaticParams() {
  return Object.values(authViewPaths).map((path) => ({ path }))
}

export default async function AuthPage({
  params,
}: {
  params: Promise<{ path: string }>
}) {
  const { path } = await params

  return (
    <main className="container flex grow flex-col items-center justify-center self-center p-4 md:p-6">
      <div className="mb-6 text-center">
        <a href="/" className="text-3xl font-black tracking-tight text-foreground">
          goo<span className="text-orange-600">.</span>
        </a>
        <p className="mt-2 text-sm text-muted-foreground">
          Create, design, and build with AI.
        </p>
      </div>
      <AuthView path={path} className="border-none shadow-2xl" />
    </main>
  )
}
