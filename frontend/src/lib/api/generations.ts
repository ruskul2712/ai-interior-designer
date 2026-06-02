import apiClient from "./client"
import type { PaginatedResponse } from "@/types"
import type {
  CreateGenerationData,
  Generation,
  GenerationListItem,
  GenerationResult,
} from "@/types/generation"

export const generationsApi = {
  start: (projectId: string, data: CreateGenerationData) =>
    apiClient
      .post<Generation>(`/projects/${projectId}/generate`, data)
      .then((r) => r.data),

  get: (id: string) =>
    apiClient.get<Generation>(`/generations/${id}`).then((r) => r.data),

  listForProject: (projectId: string, params?: { page?: number; per_page?: number }) =>
    apiClient
      .get<PaginatedResponse<GenerationListItem>>(
        `/projects/${projectId}/generations`,
        { params }
      )
      .then((r) => r.data),

  getGallery: (params?: { page?: number; per_page?: number }) =>
    apiClient
      .get<PaginatedResponse<GenerationListItem>>("/gallery", { params })
      .then((r) => r.data),

  toggleFavorite: (generationId: string, resultId: string) =>
    apiClient
      .post<GenerationResult>(
        `/generations/${generationId}/results/${resultId}/favorite`
      )
      .then((r) => r.data),
}
