"use client"

import { use } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChatInterface } from "@/components/chat/ChatInterface"
import { useProject } from "@/lib/hooks/useProjects"
import { Skeleton } from "@/components/ui/skeleton"

interface Props {
  params: Promise<{ id: string }>
}

export default function ProjectChatPage({ params }: Props) {
  const { id: projectId } = use(params)
  const { data: project, isLoading } = useProject(projectId)

  return (
    <div className="container py-6 max-w-4xl flex flex-col" style={{ height: "calc(100vh - 4rem)" }}>
      <div className="flex items-center gap-4 mb-4 shrink-0">
        <Button variant="ghost" size="sm" className="-ml-1" asChild>
          <Link href={`/projects/${projectId}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Project
          </Link>
        </Button>
        {isLoading ? (
          <Skeleton className="h-5 w-48" />
        ) : (
          <div>
            <h1 className="text-lg font-semibold leading-none">{project?.name}</h1>
            <p className="text-xs text-muted-foreground mt-0.5">AI Design Consultant</p>
          </div>
        )}
      </div>

      <div className="flex-1 rounded-xl border bg-card overflow-hidden min-h-0">
        <ChatInterface
          projectId={projectId}
          projectName={project?.name ?? ""}
        />
      </div>
    </div>
  )
}
