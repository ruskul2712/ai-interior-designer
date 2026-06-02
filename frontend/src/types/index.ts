export type Plan = "free" | "pro"
export type SubscriptionStatus = "active" | "cancelled" | "past_due" | "trialing" | "incomplete"

export interface SubscriptionInfo {
  plan: Plan
  status: SubscriptionStatus
  current_period_end: string | null
  is_pro: boolean
}

export interface UsageLimitInfo {
  generation_count: number
}

export interface User {
  id: string
  email: string
  name: string | null
  avatar_url: string | null
  is_active: boolean
  is_verified: boolean
  created_at: string
  subscription: SubscriptionInfo | null
  usage_limit: UsageLimitInfo | null
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface ApiError {
  detail: string | ValidationError[]
  status?: number
}

export interface ValidationError {
  loc: string[]
  msg: string
  type: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  per_page: number
  pages: number
}
