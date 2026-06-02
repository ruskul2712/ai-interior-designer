export type RoomType =
  | "living_room"
  | "bedroom"
  | "kitchen"
  | "bathroom"
  | "office"
  | "dining_room"
  | "hallway"
  | "other"

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  living_room: "Living Room",
  bedroom: "Bedroom",
  kitchen: "Kitchen",
  bathroom: "Bathroom",
  office: "Office",
  dining_room: "Dining Room",
  hallway: "Hallway",
  other: "Other",
}

export interface ProjectImage {
  id: string
  url: string
  original_filename: string | null
  is_original: boolean
  order: number
  width: number | null
  height: number | null
  created_at: string
}

export interface Project {
  id: string
  user_id: string
  name: string
  description: string | null
  room_type: RoomType
  thumbnail_url: string | null
  is_archived: boolean
  images: ProjectImage[]
  image_count: number
  created_at: string
  updated_at: string
}

export interface ProjectListItem {
  id: string
  name: string
  room_type: RoomType
  thumbnail_url: string | null
  image_count: number
  is_archived: boolean
  created_at: string
  updated_at: string
}

export interface CreateProjectData {
  name: string
  description?: string
  room_type: RoomType
}

export interface UpdateProjectData {
  name?: string
  description?: string
  room_type?: RoomType
}
