import { AuthView } from "@daveyplate/better-auth-ui"
import { authViewPaths } from "@daveyplate/better-auth-ui/server"

export const dynamicParams = false

export function generateStaticParams() {
  return Object.values(authViewPaths).map((path) => ({ path }))
}

function ComingSoonSocialOptions() {
  return (
    <div className="mx-auto mb-5 w-full max-w-md">
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled
          aria-label="Continue with Google — coming soon"
          className="flex cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-3 text-sm font-medium text-muted-foreground opacity-80"
        >
          <span className="text-base font-bold text-[#4285F4]" aria-hidden="true">G</span>
          <span>Google</span>
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
            Coming soon
          </span>
        </button>
        <button
          type="button"
          disabled
          aria-label="Continue with GitHub — coming soon"
          className="flex cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-3 text-sm font-medium text-muted-foreground opacity-80"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 fill-current"
          >
            <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.75 2.03 3.24 1.55.1-.72.39-1.22.7-1.5-2.47-.28-5.07-1.24-5.07-5.51 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3.01 0 4.28-2.6 5.22-5.08 5.5.4.35.75 1.02.75 2.06v3.06c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
          </svg>
          <span>GitHub</span>
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
            Coming soon
          </span>
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        More ways to sign in are on the way.
      </p>
    </div>
  )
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
      <ComingSoonSocialOptions />
      <AuthView path={path} className="border-none shadow-2xl" />
    </main>
  )
}
