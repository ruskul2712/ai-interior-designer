export type MessageRole = "user" | "assistant" | "system"

export interface ChatMessage {
  id: string
  role: MessageRole
  content: string
  tokens_used: number | null
  created_at: string
}

export interface ChatSession {
  id: string
  messages: ChatMessage[]
  created_at: string
}

export interface ChatSendResponse {
  user_message: ChatMessage
  assistant_message: ChatMessage
}

export interface ChatMessageCreate {
  content: string
}
