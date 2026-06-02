import { apiClient } from "./client"

export interface BillingStatus {
  plan: "free" | "pro"
  status: string
  is_pro: boolean
  current_period_end: string | null
  stripe_customer_id: string | null
}

export const billingApi = {
  getStatus(): Promise<BillingStatus> {
    return apiClient.get<BillingStatus>("/billing/status").then((r) => r.data)
  },

  createCheckout(): Promise<{ checkout_url: string }> {
    return apiClient.post<{ checkout_url: string }>("/billing/checkout").then((r) => r.data)
  },

  createPortal(): Promise<{ portal_url: string }> {
    return apiClient.post<{ portal_url: string }>("/billing/portal").then((r) => r.data)
  },
}
