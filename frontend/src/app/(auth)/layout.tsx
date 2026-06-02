import Link from "next/link"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="container flex h-16 items-center">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <span className="text-xs font-bold text-primary-foreground">AI</span>
          </div>
          <span className="font-semibold">Interior Designer</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md">
          {children}
        </div>
      </main>

      <footer className="container py-4 text-center text-sm text-muted-foreground">
        <p>© 2024 AI Interior Designer</p>
      </footer>
    </div>
  )
}
