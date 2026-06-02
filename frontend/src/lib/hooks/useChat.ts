"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { chatApi } from "@/lib/api/chat"
import type { ChatMessage } from "@/types/chat"

export const CHAT_KEYS = {
  session: (projectId: string) => ["chat", "session", projectId] as const,
}

export function useChatSession(projectId: string) {
  return useQuery({
    queryKey: CHAT_KEYS.session(projectId),
    queryFn: () => chatApi.getSession(projectId),
    enabled: !!projectId,
  })
}

export function useSendMessage(projectId: string) {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: (content: string) => chatApi.sendMessage(projectId, content),
    onSuccess: (data) => {
      qc.setQueryData(
        CHAT_KEYS.session(projectId),
        (prev: { id: string; messages: ChatMessage[]; created_at: string } | undefined) => {
          if (!prev) return prev
          return {
            ...prev,
            messages: [
              ...prev.messages,
              data.user_message,
              data.assistant_message,
            ],
          }
        }
      )
    },
    onError: () => {
      toast.error("Failed to send message. Please try again.")
    },
  })
}

export function useClearChat(projectId: string) {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: () => chatApi.clearSession(projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAT_KEYS.session(projectId) })
      toast.success("Chat history cleared")
    },
  })
}
