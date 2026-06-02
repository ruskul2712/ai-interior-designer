"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  FolderOpen,
  Image,
  CreditCard,
  User,
  Sparkles,
} from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/projects", icon: FolderOpen, label: "Projects" },
  { href: "/gallery", icon: Image, label: "Gallery" },
  { href: "/profile", icon: User, label: "Profile" },
  { href: "/billing", icon: CreditCard, label: "Billing" },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="hidden md:flex w-64 flex-col border-r bg-background">
      <div className="flex flex-col gap-1 p-4 flex-1">
        {navItems.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                isActive
                  ? "bg-accent text-accent-foreground font-medium"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          )
        })}
      </div>

      <div className="p-4 border-t">
        <div className="rounded-lg bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 p-3 text-sm">
          <div className="flex items-center gap-2 font-medium mb-1">
            <Sparkles className="h-4 w-4 text-purple-500" />
            Upgrade to Pro
          </div>
          <p className="text-xs text-muted-foreground mb-2">
            Unlimited AI generations
          </p>
          <Link
            href="/billing"
            className="block text-center rounded-md bg-primary text-primary-foreground px-3 py-1.5 text-xs font-medium hover:bg-primary/90 transition-colors"
          >
            Get Pro
          </Link>
        </div>
      </div>
    </aside>
  )
}
