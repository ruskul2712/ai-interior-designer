"use client"

import { use } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ProjectForm, type ProjectFormData } from "@/components/projects/ProjectForm"
import { useProject, useUpdateProject } from "@/lib/hooks/useProjects"

interface Props {
  params: Promise<{ id: string }>
}

export default function EditProjectPage({ params }: Props) {
  const { id } = use(params)
  const router = useRouter()
  const { data: project, isLoading } = useProject(id)
  const { mutateAsync: updateProject, isPending } = useUpdateProject(id)

  const onSubmit = async (data: ProjectFormData) => {
    try {
      await updateProject({
        name: data.name,
        description: data.description || undefined,
        room_type: data.room_type,
      })
      toast.success("Project updated!")
      router.push(`/projects/${id}`)
    } catch {
      toast.error("Failed to update project")
    }
  }

  return (
    <div className="container py-8 max-w-2xl">
      <Button variant="ghost" className="mb-6 -ml-1" asChild>
        <Link href={`/projects/${id}`}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Project
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Edit Project</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <ProjectForm
              defaultValues={{
                name: project?.name,
                description: project?.description ?? "",
                room_type: project?.room_type,
              }}
              onSubmit={onSubmit}
              submitLabel="Save Changes"
              isLoading={isPending}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
