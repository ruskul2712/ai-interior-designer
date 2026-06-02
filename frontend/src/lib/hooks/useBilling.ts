"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { billingApi } from "@/lib/api/billing"

export function useBillingStatus() {
  return useQuery({
    queryKey: ["billing", "status"],
    queryFn: () => billingApi.getStatus(),
  })
}

export function useCreateCheckout() {
  return useMutation({
    mutationFn: () => billingApi.createCheckout(),
    onSuccess: (data) => {
      window.location.href = data.checkout_url
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Failed to start checkout"
      toast.error(msg)
    },
  })
}

export function useCreatePortal() {
  return useMutation({
    mutationFn: () => billingApi.createPortal(),
    onSuccess: (data) => {
      window.location.href = data.portal_url
    },
    onError: () => {
      toast.error("Failed to open billing portal")
    },
  })
}
