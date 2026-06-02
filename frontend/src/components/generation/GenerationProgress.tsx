"use client"

import { useEffect, useState } from "react"
import { Loader2, Sparkles, CheckCircle, XCircle } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import type { GenerationStatus } from "@/types/generation"

const PROGRESS_STEPS = [
  { pct: 5, label: "Queued…" },
  { pct: 20, label: "Analyzing your room with GPT-4o Vision…" },
  { pct: 45, label: "Building design prompt…" },
  { pct: 65, label: "Generating variant 1 with DALL-E 3…" },
  { pct: 85, label: "Generating variant 2 with DALL-E 3…" },
  { pct: 95, label: "Uploading results…" },
]

interface GenerationProgressProps {
  status: GenerationStatus
  error?: string | null
}

export function GenerationProgress({ status, error }: GenerationProgressProps) {
  const [stepIndex, setStepIndex] = useState(0)
  const [progress, setProgress] = useState(PROGRESS_STEPS[0].pct)

  useEffect(() => {
    if (status !== "pending" && status !== "processing") return

    const interval = setInterval(() => {
      setStepIndex((prev) => {
        const next = Math.min(prev + 1, PROGRESS_STEPS.length - 1)
        setProgress(PROGRESS_STEPS[next].pct)
        return next
      })
    }, 4500)

    return () => clearInterval(interval)
  }, [status])

  if (status === "completed") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <CheckCircle className="h-12 w-12 text-green-500" />
        <p className="font-semibold text-green-600">Designs ready!</p>
      </div>
    )
  }

  if (status === "failed") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <XCircle className="h-12 w-12 text-destructive" />
        <p className="font-semibold text-destructive">Generation failed</p>
        {error && <p className="text-sm text-muted-foreground max-w-sm">{error}</p>}
      </div>
    )
  }

  const currentStep = PROGRESS_STEPS[stepIndex]

  return (
    <div className="flex flex-col items-center gap-4 py-8 text-center">
      <div className="relative">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Sparkles className="h-8 w-8 text-primary animate-pulse" />
        </div>
      </div>
      <div>
        <p className="font-semibold mb-1">Generating your design…</p>
        <p className="text-sm text-muted-foreground">{currentStep.label}</p>
        <p className="text-xs text-muted-foreground mt-1">This usually takes 30–60 seconds</p>
      </div>
      <div className="w-full max-w-xs">
        <Progress value={progress} className="h-2 transition-all duration-1000" />
        <p className="text-xs text-muted-foreground mt-1 text-right">{progress}%</p>
      </div>
    </div>
  )
}
