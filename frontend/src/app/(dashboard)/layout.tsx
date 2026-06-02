"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/layout/Header"
import { Sidebar } from "@/components/layout/Sidebar"
import { useAuthStore } from "@/store/auth"
import { tokenStorage } from "@/lib/auth/tokens"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { isAuthenticated, fetchMe, isLoading } = useAuthStore()

  useEffect(() => {
    if (!tokenStorage.hasSession()) {
      router.push("/login")
      return
    }
    if (!isAuthenticated) {
      fetchMe()
    }
  }, [isAuthenticated, fetchMe, router])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
