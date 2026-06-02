"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { projectsApi } from "@/lib/api/projects"
import type { CreateProjectData, UpdateProjectData } from "@/types/project"

export const PROJECT_KEYS = {
  all: ["projects"] as const,
  list: (params?: object) => [...PROJECT_KEYS.all, "list", params] as const,
  detail: (id: string) => [...PROJECT_KEYS.all, "detail", id] as const,
}

export function useProjects(params?: { page?: number; per_page?: number }) {
  return useQuery({
    queryKey: PROJECT_KEYS.list(params),
    queryFn: () => projectsApi.list(params),
  })
}

export function useProject(id: string) {
  return useQuery({
    queryKey: PROJECT_KEYS.detail(id),
    queryFn: () => projectsApi.get(id),
    enabled: !!id,
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateProjectData) => projectsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROJECT_KEYS.all })
    },
  })
}

export function useUpdateProject(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateProjectData) => projectsApi.update(id, data),
    onSuccess: (updated) => {
      qc.setQueryData(PROJECT_KEYS.detail(id), updated)
      qc.invalidateQueries({ queryKey: PROJECT_KEYS.list() })
    },
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => projectsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROJECT_KEYS.all })
      toast.success("Project deleted")
    },
  })
}

export function useUploadImage(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      file,
      onProgress,
    }: {
      file: File
      onProgress?: (pct: number) => void
    }) => projectsApi.uploadImage(projectId, file, onProgress),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROJECT_KEYS.detail(projectId) })
      toast.success("Image uploaded!")
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || "Upload failed"
      toast.error(msg)
    },
  })
}

export function useDeleteImage(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (imageId: string) => projectsApi.deleteImage(projectId, imageId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROJECT_KEYS.detail(projectId) })
      toast.success("Image removed")
    },
  })
}
