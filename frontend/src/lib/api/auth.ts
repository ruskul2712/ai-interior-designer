import apiClient from "./client"
import type { AuthTokens } from "@/types"

export interface RegisterData {
  email: string
  password: string
  name?: string
}

export interface LoginData {
  email: string
  password: string
}

export const authApi = {
  register: (data: RegisterData) =>
    apiClient.post<AuthTokens>("/auth/register", data).then((r) => r.data),

  login: (data: LoginData) =>
    apiClient.post<AuthTokens>("/auth/login", data).then((r) => r.data),

  logout: (refreshToken: string) =>
    apiClient
      .post("/auth/logout", { refresh_token: refreshToken })
      .then((r) => r.data),

  refresh: (refreshToken: string) =>
    apiClient
      .post<AuthTokens>("/auth/refresh", { refresh_token: refreshToken })
      .then((r) => r.data),

  getGoogleAuthUrl: () =>
    `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/google`,
}
