import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/providers/Providers"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: {
    default: "AI Interior Designer",
    template: "%s | AI Interior Designer",
  },
  description:
    "Transform your space with AI-powered interior design. Upload a photo and get stunning redesign suggestions instantly.",
  keywords: ["interior design", "AI", "room redesign", "home decor"],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
