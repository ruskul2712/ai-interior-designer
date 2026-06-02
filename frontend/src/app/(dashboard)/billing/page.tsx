"use client"

import { Suspense, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { Sparkles, Check, Loader2, ExternalLink, AlertCircle } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuthStore } from "@/store/auth"
import { useBillingStatus, useCreateCheckout, useCreatePortal } from "@/lib/hooks/useBilling"

const FREE_FEATURES = [
  "3 AI generations total",
  "All 9 design styles",
  "AI design consultant",
  "Project storage",
  "Image gallery",
]

const PRO_FEATURES = [
  "Unlimited AI generations",
  "Priority processing",
  "All Free plan features",
  "HD image downloads",
  "Advanced consultant context",
]

function BillingContent() {
  const { user, fetchMe } = useAuthStore()
  const { data: status, isLoading: statusLoading } = useBillingStatus()
  const { mutate: startCheckout, isPending: checkoutPending } = useCreateCheckout()
  const { mutate: openPortal, isPending: portalPending } = useCreatePortal()

  const searchParams = useSearchParams()
  const success = searchParams.get("success") === "true"
  const cancelled = searchParams.get("cancelled") === "true"

  useEffect(() => {
    if (success) {
      toast.success("Payment successful! Your plan is being upgraded.")
      const interval = setInterval(async () => {
        await fetchMe()
        if (user?.subscription?.is_pro) clearInterval(interval)
      }, 3000)
      setTimeout(() => clearInterval(interval), 30_000)
    }
    if (cancelled) {
      toast.info("Checkout cancelled. No charge was made.")
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const isPro = user?.subscription?.is_pro ?? false
  const currentPlan = user?.subscription?.plan ?? "free"

  return (
    <div className="container py-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
        <p className="text-muted-foreground mt-1">Manage your subscription and plan</p>
      </div>

      {!statusLoading && (
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Current plan</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xl font-bold capitalize">{currentPlan}</span>
                  {isPro && (
                    <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0">
                      <Sparkles className="mr-1 h-3 w-3" />
                      Active
                    </Badge>
                  )}
                </div>
                {isPro && status?.current_period_end && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Renews {format(new Date(status.current_period_end), "MMM d, yyyy")}
                  </p>
                )}
              </div>
              {isPro ? (
                <Button variant="outline" onClick={() => openPortal()} disabled={portalPending}>
                  {portalPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}
                  Manage Subscription
                </Button>
              ) : (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <AlertCircle className="h-4 w-4" />
                  <span>{status?.status === "cancelled" ? "Subscription cancelled" : "Free plan — 3 generations"}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {statusLoading && (
        <Card className="mb-8">
          <CardContent className="pt-6">
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className={currentPlan === "free" && !isPro ? "border-primary" : ""}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Free</CardTitle>
              {currentPlan === "free" && !isPro && <Badge variant="secondary">Current plan</Badge>}
            </div>
            <CardDescription>Get started with AI design</CardDescription>
            <p className="text-3xl font-bold">$0 <span className="text-sm font-normal text-muted-foreground">/mo</span></p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500 shrink-0" />{f}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className={`relative ${isPro ? "border-primary" : "border-primary/50"}`}>
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 shadow-sm">
              <Sparkles className="mr-1 h-3 w-3" />Most Popular
            </Badge>
          </div>
          <CardHeader className="pt-6">
            <div className="flex items-center justify-between">
              <CardTitle>Pro</CardTitle>
              {isPro && <Badge variant="secondary">Current plan</Badge>}
            </div>
            <CardDescription>For serious designers</CardDescription>
            <p className="text-3xl font-bold">$19 <span className="text-sm font-normal text-muted-foreground">/mo</span></p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground mb-6">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-500 shrink-0" />{f}
                </li>
              ))}
            </ul>
            {isPro ? (
              <Button variant="outline" className="w-full" onClick={() => openPortal()} disabled={portalPending}>
                {portalPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}
                Manage in Stripe
              </Button>
            ) : (
              <Button
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white border-0"
                onClick={() => startCheckout()}
                disabled={checkoutPending}
              >
                {checkoutPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                {checkoutPending ? "Redirecting…" : "Upgrade to Pro"}
              </Button>
            )}
            {!isPro && <p className="text-xs text-center text-muted-foreground mt-2">Secure payment via Stripe · Cancel anytime</p>}
          </CardContent>
        </Card>
      </div>

      <Separator className="my-8" />

      <div className="space-y-4">
        <h2 className="font-semibold">Frequently asked questions</h2>
        <div className="space-y-4 text-sm">
          {[
            { q: "What counts as a generation?", a: "Each time you run AI Design — it creates 2 image variants. That uses 1 generation credit." },
            { q: "Can I cancel my Pro subscription?", a: "Yes, anytime via Manage Subscription. You keep Pro access until the end of the billing period." },
            { q: "Is my payment information secure?", a: "Payments are handled entirely by Stripe. We never store your card details." },
          ].map(({ q, a }) => (
            <div key={q}>
              <p className="font-medium">{q}</p>
              <p className="text-muted-foreground mt-0.5">{a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function BillingPage() {
  return (
    <Suspense fallback={<div className="container py-8"><Skeleton className="h-96 w-full" /></div>}>
      <BillingContent />
    </Suspense>
  )
}
