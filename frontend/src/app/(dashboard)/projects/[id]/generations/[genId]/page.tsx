"use client"

import { use } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { ArrowLeft, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { GenerationProgress } from "@/components/generation/GenerationProgress"
import { GenerationResultCard } from "@/components/generation/GenerationResultCard"
import { useGeneration } from "@/lib/hooks/useGenerations"
import { STYLE_META, BUDGET_META } from "@/types/generation"

interface Props {
  params: Promise<{ id: string; genId: string }>
}

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  processing: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
}

export default function GenerationDetailPage({ params }: Props) {
  const { id: projectId, genId } = use(params)
  const { data: generation, isLoading } = useGeneration(genId)

  useEffect(() => {
    if (generation?.status === "completed" && generation.results.length > 0) {
      toast.success(`${generation.results.length} designs ready!`, { id: "gen-done" })
    }
  }, [generation?.status])

  return (
    <div className="container py-8 max-w-4xl">
      <Button variant="ghost" className="mb-6 -ml-1" asChild>
        <Link href={`/projects/${projectId}`}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Project
        </Link>
      </Button>

      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">AI Design Generation</h1>
        {generation && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
              STATUS_BADGE[generation.status] ?? ""
            }`}
          >
            {generation.status}
          </span>
        )}
      </div>

      {/* Config summary */}
      {generation && (
        <div className="flex flex-wrap gap-2 mb-6">
          <Badge variant="outline">
            {STYLE_META[generation.style].emoji} {STYLE_META[generation.style].label}
          </Badge>
          <Badge variant="outline">
            💰 {BUDGET_META[generation.budget].label}
          </Badge>
          {generation.color_palette && (
            <Badge variant="outline">🎨 {generation.color_palette}</Badge>
          )}
          {generation.custom_prompt && (
            <Badge variant="outline" className="max-w-xs truncate">
              💬 {generation.custom_prompt}
            </Badge>
          )}
        </div>
      )}

      {/* Progress or Results */}
      <Card>
        <CardContent className="pt-6">
          {(!generation || generation.status === "pending" || generation.status === "processing") && (
            <GenerationProgress
              status={generation?.status ?? "pending"}
              error={generation?.error_message}
            />
          )}

          {generation?.status === "failed" && (
            <div className="space-y-4">
              <GenerationProgress
                status="failed"
                error={generation.error_message}
              />
              <div className="flex justify-center">
                <Button asChild variant="outline">
                  <Link href={`/projects/${projectId}/generate`}>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Try Again
                  </Link>
                </Button>
              </div>
            </div>
          )}

          {generation?.status === "completed" && generation.results.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">
                  {generation.results.length} Design Variant{generation.results.length !== 1 ? "s" : ""}
                </h2>
                <Button size="sm" asChild variant="outline">
                  <Link href={`/projects/${projectId}/generate`}>
                    <RefreshCw className="mr-2 h-3.5 w-3.5" />
                    Generate Again
                  </Link>
                </Button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {generation.results.map((result, i) => (
                  <GenerationResultCard
                    key={result.id}
                    result={result}
                    generationId={generation.id}
                    variantLabel={`Variant ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
