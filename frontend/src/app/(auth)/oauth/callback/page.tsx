"use client"

import { Suspense, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { useAuthStore } from "@/store/auth"

function OAuthCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setTokens, fetchMe } = useAuthStore()

  useEffect(() => {
    const accessToken = searchParams.get("access_token")
    const refreshToken = searchParams.get("refresh_token")
    const error = searchParams.get("error")

    if (error) {
      toast.error("Google sign-in failed. Please try again.")
      router.push("/login")
      return
    }

    if (!accessToken || !refreshToken) {
      toast.error("Invalid authentication response.")
      router.push("/login")
      return
    }

    setTokens(accessToken, refreshToken)
    fetchMe()
      .then(() => {
        toast.success("Signed in with Google!")
        router.push("/dashboard")
      })
      .catch(() => {
        toast.error("Failed to load user data.")
        router.push("/login")
      })
  }, [searchParams, router, setTokens, fetchMe])

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-muted-foreground">Completing sign in…</p>
      </div>
    </div>
  )
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <OAuthCallbackContent />
    </Suspense>
  )
}
