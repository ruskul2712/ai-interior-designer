import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import { tokenStorage } from "@/lib/auth/tokens"
import { authApi } from "@/lib/api/auth"
import { usersApi } from "@/lib/api/users"
import type { User } from "@/types"

interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean

  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name?: string) => Promise<void>
  logout: () => Promise<void>
  setTokens: (accessToken: string, refreshToken: string) => void
  fetchMe: () => Promise<void>
  reset: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      isAuthenticated: false,

      login: async (email, password) => {
        set({ isLoading: true })
        try {
          const tokens = await authApi.login({ email, password })
          tokenStorage.setTokens(tokens.access_token, tokens.refresh_token)
          const user = await usersApi.getMe()
          set({ user, isAuthenticated: true })
        } finally {
          set({ isLoading: false })
        }
      },

      register: async (email, password, name) => {
        set({ isLoading: true })
        try {
          const tokens = await authApi.register({ email, password, name })
          tokenStorage.setTokens(tokens.access_token, tokens.refresh_token)
          const user = await usersApi.getMe()
          set({ user, isAuthenticated: true })
        } finally {
          set({ isLoading: false })
        }
      },

      logout: async () => {
        const refreshToken = tokenStorage.getRefreshToken()
        if (refreshToken) {
          try {
            await authApi.logout(refreshToken)
          } catch {
            // Ignore errors on logout
          }
        }
        tokenStorage.clearTokens()
        set({ user: null, isAuthenticated: false })
      },

      setTokens: (accessToken, refreshToken) => {
        tokenStorage.setTokens(accessToken, refreshToken)
      },

      fetchMe: async () => {
        set({ isLoading: true })
        try {
          const user = await usersApi.getMe()
          set({ user, isAuthenticated: true })
        } catch {
          tokenStorage.clearTokens()
          set({ user: null, isAuthenticated: false })
        } finally {
          set({ isLoading: false })
        }
      },

      reset: () => {
        tokenStorage.clearTokens()
        set({ user: null, isAuthenticated: false, isLoading: false })
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? localStorage : {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        }
      ),
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
)
