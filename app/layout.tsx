import type { Metadata } from "next"
import { Roboto } from "next/font/google"

import { ThemeProvider } from "@/components/theme-provider"
import { Providers } from "./providers"
import " ./globals.css"

export const metadata: Metadata = {
  title: "Goo — AI App Design",
  description: "Turn your ideas into complete web and mobile app designs with Goo.",
}

const roboto = Roboto({ subsets: ["latin"], variable: "--font-sans" })

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={roboto.variable}>
      <body className="flex min-h-screen min-w-screen flex-col items-center antialiased">
        <ThemeProvider>
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  )
}
