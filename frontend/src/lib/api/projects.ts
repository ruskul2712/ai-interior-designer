import apiClient from "./client"
import type { PaginatedResponse } from "@/types"
import type {
  CreateProjectData,
  Project,
  ProjectImage,
  ProjectListItem,
  UpdateProjectData,
} from "@/types/project"

export const projectsApi = {
  list: (params?: { page?: number; per_page?: number; include_archived?: boolean }) =>
    apiClient
      .get<PaginatedResponse<ProjectListItem>>("/projects", { params })
      .then((r) => r.data),

  get: (id: string) =>
    apiClient.get<Project>(`/projects/${id}`).then((r) => r.data),

  create: (data: CreateProjectData) =>
    apiClient.post<Project>("/projects", data).then((r) => r.data),

  update: (id: string, data: UpdateProjectData) =>
    apiClient.put<Project>(`/projects/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/projects/${id}`).then((r) => r.data),

  uploadImage: (projectId: string, file: File, onProgress?: (pct: number) => void) => {
    const form = new FormData()
    form.append("file", file)
    return apiClient
      .post<ProjectImage>(`/projects/${projectId}/images`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (onProgress && e.total) {
            onProgress(Math.round((e.loaded * 100) / e.total))
          }
        },
      })
      .then((r) => r.data)
  },

  deleteImage: (projectId: string, imageId: string) =>
    apiClient
      .delete(`/projects/${projectId}/images/${imageId}`)
      .then((r) => r.data),
}
