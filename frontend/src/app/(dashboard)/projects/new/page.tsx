"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ProjectForm, type ProjectFormData } from "@/components/projects/ProjectForm"
import { useCreateProject } from "@/lib/hooks/useProjects"

export default function NewProjectPage() {
  const router = useRouter()
  const { mutateAsync: createProject, isPending } = useCreateProject()

  const onSubmit = async (data: ProjectFormData) => {
    try {
      const project = await createProject({
        name: data.name,
        description: data.description || undefined,
        room_type: data.room_type,
      })
      toast.success("Project created!")
      router.push(`/projects/${project.id}`)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      toast.error(msg || "Failed to create project")
    }
  }

  return (
    <div className="container py-8 max-w-2xl">
      <Button variant="ghost" className="mb-6 -ml-1" asChild>
        <Link href="/projects">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Projects
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Create New Project</CardTitle>
          <CardDescription>
            Set up a project for a specific room. You&apos;ll upload photos and generate designs next.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectForm
            onSubmit={onSubmit}
            submitLabel="Create Project"
            isLoading={isPending}
          />
        </CardContent>
      </Card>
    </div>
  )
}
