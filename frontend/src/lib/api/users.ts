import apiClient from "./client"
import type { User } from "@/types"

export interface UpdateUserData {
  name?: string
  avatar_url?: string
}

export const usersApi = {
  getMe: () => apiClient.get<User>("/users/me").then((r) => r.data),

  updateMe: (data: UpdateUserData) =>
    apiClient.put<User>("/users/me", data).then((r) => r.data),

  updatePassword: (data: { current_password: string; new_password: string }) =>
    apiClient.put("/users/me/password", data).then((r) => r.data),

  deleteMe: () => apiClient.delete("/users/me").then((r) => r.data),
}
