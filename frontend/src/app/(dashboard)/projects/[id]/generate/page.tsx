"use client"

import { use } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { GenerationForm } from "@/components/generation/GenerationForm"
import { useProject } from "@/lib/hooks/useProjects"
import { ROOM_TYPE_LABELS } from "@/types/project"
import { Badge } from "@/components/ui/badge"

interface Props {
  params: Promise<{ id: string }>
}

export default function GeneratePage({ params }: Props) {
  const { id } = use(params)
  const { data: project, isLoading } = useProject(id)

  return (
    <div className="container py-8 max-w-3xl">
      <Button variant="ghost" className="mb-6 -ml-1" asChild>
        <Link href={`/projects/${id}`}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Project
        </Link>
      </Button>

      <div className="mb-6">
        {isLoading ? (
          <Skeleton className="h-8 w-1/3" />
        ) : (
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{project?.name}</h1>
            {project && (
              <Badge variant="secondary">{ROOM_TYPE_LABELS[project.room_type]}</Badge>
            )}
          </div>
        )}
        <p className="text-muted-foreground mt-1">Configure your AI design generation</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Design Options</CardTitle>
          <CardDescription>
            Our AI will analyze your room photos and generate{" "}
            <strong>2 design variants</strong> using DALL-E 3.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <GenerationForm
              projectId={id}
              hasImages={(project?.images.length ?? 0) > 0}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
