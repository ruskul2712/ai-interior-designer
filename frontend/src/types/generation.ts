export type DesignStyle =
  | "modern"
  | "scandinavian"
  | "loft"
  | "classic"
  | "minimalist"
  | "bohemian"
  | "industrial"
  | "art_deco"
  | "other"

export type BudgetRange = "low" | "medium" | "high" | "luxury"
export type GenerationStatus = "pending" | "processing" | "completed" | "failed"

export const STYLE_META: Record<DesignStyle, { label: string; description: string; emoji: string }> = {
  modern: { label: "Modern", description: "Clean lines, neutral palette, sleek furniture", emoji: "🏙️" },
  scandinavian: { label: "Scandinavian", description: "Light wood, cozy textiles, functional simplicity", emoji: "🌿" },
  loft: { label: "Loft", description: "Exposed brick, metal, open space, industrial edge", emoji: "🏭" },
  classic: { label: "Classic", description: "Rich wood, elegant details, timeless warmth", emoji: "🏛️" },
  minimalist: { label: "Minimalist", description: "Bare essentials, monochromatic, zen aesthetics", emoji: "⬜" },
  bohemian: { label: "Bohemian", description: "Layered textiles, plants, warm global patterns", emoji: "🌺" },
  industrial: { label: "Industrial", description: "Steel, concrete, dark urban factory feel", emoji: "⚙️" },
  art_deco: { label: "Art Deco", description: "Geometric patterns, gold accents, glamorous luxury", emoji: "💎" },
  other: { label: "Other", description: "Custom elegant contemporary design", emoji: "✨" },
}

export const BUDGET_META: Record<BudgetRange, { label: string; description: string; range: string }> = {
  low: { label: "Budget", description: "Affordable finds, IKEA & similar", range: "< $5K" },
  medium: { label: "Mid-range", description: "Quality furnishings, good value", range: "$5K–$20K" },
  high: { label: "Premium", description: "High-end brands, quality materials", range: "$20K–$60K" },
  luxury: { label: "Luxury", description: "Designer bespoke, finest materials", range: "$60K+" },
}

export const COLOR_PALETTES = [
  { id: "neutral", label: "Neutral", colors: ["#F5F5F0", "#E8E0D5", "#C8B89A", "#9B8B7A"] },
  { id: "warm", label: "Warm", colors: ["#F4E4D4", "#E8A87C", "#C85A2C", "#8B3A22"] },
  { id: "cool", label: "Cool", colors: ["#E8F0F8", "#B0C4DE", "#4682B4", "#2F4F6F"] },
  { id: "earthy", label: "Earthy", colors: ["#F2EAD3", "#C4A882", "#8B7355", "#4A3728"] },
  { id: "bold", label: "Bold", colors: ["#FF6B6B", "#FFE66D", "#4ECDC4", "#292F36"] },
  { id: "monochrome", label: "Mono", colors: ["#FFFFFF", "#AAAAAA", "#555555", "#000000"] },
  { id: "pastel", label: "Pastel", colors: ["#FFD3E8", "#D3E8FF", "#D3FFE8", "#FFE8D3"] },
  { id: "dark", label: "Dark", colors: ["#1A1A2E", "#16213E", "#0F3460", "#E94560"] },
]

export interface GenerationResult {
  id: string
  url: string
  variant_index: number
  is_favorite: boolean
  created_at: string
}

export interface Generation {
  id: string
  project_id: string
  style: DesignStyle
  budget: BudgetRange
  color_palette: string | null
  custom_prompt: string | null
  status: GenerationStatus
  error_message: string | null
  results: GenerationResult[]
  created_at: string
  completed_at: string | null
}

export interface GenerationListItem {
  id: string
  project_id: string
  style: DesignStyle
  budget: BudgetRange
  status: GenerationStatus
  result_count: number
  thumbnail_url: string | null
  created_at: string
  completed_at: string | null
}

export interface CreateGenerationData {
  style: DesignStyle
  budget: BudgetRange
  color_palette?: string
  custom_prompt?: string
}
