"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { generationsApi } from "@/lib/api/generations"
import type { CreateGenerationData } from "@/types/generation"

export const GEN_KEYS = {
  all: ["generations"] as const,
  forProject: (projectId: string) => [...GEN_KEYS.all, "project", projectId] as const,
  detail: (id: string) => [...GEN_KEYS.all, "detail", id] as const,
  gallery: (params?: object) => [...GEN_KEYS.all, "gallery", params] as const,
}

export function useProjectGenerations(projectId: string) {
  return useQuery({
    queryKey: GEN_KEYS.forProject(projectId),
    queryFn: () => generationsApi.listForProject(projectId),
    enabled: !!projectId,
  })
}

export function useGeneration(id: string, enabled = true) {
  return useQuery({
    queryKey: GEN_KEYS.detail(id),
    queryFn: () => generationsApi.get(id),
    enabled: enabled && !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (status === "pending" || status === "processing") return 2500
      return false
    },
  })
}

export function useGallery(params?: { page?: number }) {
  return useQuery({
    queryKey: GEN_KEYS.gallery(params),
    queryFn: () => generationsApi.getGallery(params),
  })
}

export function useStartGeneration(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateGenerationData) =>
      generationsApi.start(projectId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: GEN_KEYS.forProject(projectId) })
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Failed to start generation"
      toast.error(msg)
    },
  })
}

export function useToggleFavorite() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      generationId,
      resultId,
    }: {
      generationId: string
      resultId: string
    }) => generationsApi.toggleFavorite(generationId, resultId),
    onSuccess: (_, { generationId }) => {
      qc.invalidateQueries({ queryKey: GEN_KEYS.detail(generationId) })
      qc.invalidateQueries({ queryKey: GEN_KEYS.gallery() })
    },
  })
}
