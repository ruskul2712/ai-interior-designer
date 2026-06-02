"use client"

import { use } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Sparkles, Pencil, Trash2, ImageIcon, MessageCircle } from "lucide-react"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ImageUploader } from "@/components/projects/ImageUploader"
import { useDeleteProject, useProject } from "@/lib/hooks/useProjects"
import { ROOM_TYPE_LABELS } from "@/types/project"

interface Props {
  params: Promise<{ id: string }>
}

export default function ProjectDetailPage({ params }: Props) {
  const { id } = use(params)
  const router = useRouter()
  const { data: project, isLoading } = useProject(id)
  const { mutate: deleteProject, isPending: isDeleting } = useDeleteProject()

  const handleDelete = () => {
    if (!confirm(`Delete project "${project?.name}"? This cannot be undone.`)) return
    deleteProject(id, {
      onSuccess: () => {
        toast.success("Project deleted")
        router.push("/projects")
      },
      onError: () => toast.error("Failed to delete project"),
    })
  }

  if (isLoading) {
    return (
      <div className="container py-8 space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-4 w-1/4" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    )
  }

  if (!project) return null

  return (
    <div className="container py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/projects">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{project.name}</h1>
              <Badge variant="secondary">{ROOM_TYPE_LABELS[project.room_type]}</Badge>
            </div>
            {project.description && (
              <p className="text-muted-foreground text-sm mt-0.5">{project.description}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Updated {formatDistanceToNow(new Date(project.updated_at), { addSuffix: true })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/projects/${id}/edit`}>
              <Pencil className="mr-2 h-3.5 w-3.5" />
              Edit
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            <Trash2 className="mr-2 h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Photos */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Room Photos
              </CardTitle>
              <span className="text-sm text-muted-foreground">
                {project.images.length}/10
              </span>
            </CardHeader>
            <CardContent>
              <ImageUploader
                projectId={id}
                images={project.images}
                maxImages={10}
              />
            </CardContent>
          </Card>

          {/* AI Tools */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-500" />
                AI Tools
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">Generate Design</p>
                  <p className="text-xs text-muted-foreground">
                    Create AI interior variants
                  </p>
                </div>
                <Button size="sm" asChild disabled={project.images.length === 0}>
                  <Link href={`/projects/${id}/generate`}>
                    <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                    Generate
                  </Link>
                </Button>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">Design Consultant</p>
                  <p className="text-xs text-muted-foreground">
                    Chat with AI about your space
                  </p>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link href={`/projects/${id}/chat`}>
                    <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                    Chat
                  </Link>
                </Button>
              </div>
              {project.images.length === 0 && (
                <p className="text-xs text-muted-foreground text-center">
                  Upload photos to enable AI generation
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Project Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Room Type</span>
                <span>{ROOM_TYPE_LABELS[project.room_type]}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">Photos</span>
                <span>{project.images.length}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span>
                  {formatDistanceToNow(new Date(project.created_at), { addSuffix: true })}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
