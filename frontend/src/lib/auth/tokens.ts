import Cookies from "js-cookie"

const ACCESS_TOKEN_KEY = "aid_access_token"
const REFRESH_TOKEN_KEY = "aid_refresh_token"

const isServer = typeof window === "undefined"
const isProd = process.env.NODE_ENV === "production"

export const tokenStorage = {
  getAccessToken(): string | null {
    if (isServer) return null
    return localStorage.getItem(ACCESS_TOKEN_KEY)
  },

  getRefreshToken(): string | null {
    if (isServer) return null
    return Cookies.get(REFRESH_TOKEN_KEY) ?? null
  },

  setTokens(accessToken: string, refreshToken: string): void {
    if (isServer) return
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
    // Cookie readable by middleware for auth guard
    Cookies.set(ACCESS_TOKEN_KEY, "1", {
      expires: 1 / 96, // 15 minutes (matches access token TTL)
      secure: isProd,
      sameSite: "strict",
    })
    Cookies.set(REFRESH_TOKEN_KEY, refreshToken, {
      expires: 7,
      secure: isProd,
      sameSite: "strict",
    })
  },

  clearTokens(): void {
    if (isServer) return
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    Cookies.remove(ACCESS_TOKEN_KEY)
    Cookies.remove(REFRESH_TOKEN_KEY)
  },

  hasSession(): boolean {
    if (isServer) return false
    return !!Cookies.get(ACCESS_TOKEN_KEY) || !!localStorage.getItem(ACCESS_TOKEN_KEY)
  },
}
