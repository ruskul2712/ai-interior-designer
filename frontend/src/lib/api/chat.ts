import { apiClient } from "./client"
import type { ChatSession, ChatSendResponse } from "@/types/chat"

export const chatApi = {
  getSession(projectId: string): Promise<ChatSession> {
    return apiClient.get<ChatSession>(`/projects/${projectId}/chat`).then((r) => r.data)
  },

  sendMessage(projectId: string, content: string): Promise<ChatSendResponse> {
    return apiClient
      .post<ChatSendResponse>(`/projects/${projectId}/chat`, { content })
      .then((r) => r.data)
  },

  clearSession(projectId: string): Promise<void> {
    return apiClient.delete(`/projects/${projectId}/chat`).then(() => undefined)
  },
}
