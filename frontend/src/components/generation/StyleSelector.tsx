"use client"

import { cn } from "@/lib/utils"
import { STYLE_META, type DesignStyle } from "@/types/generation"

interface StyleSelectorProps {
  value: DesignStyle
  onChange: (style: DesignStyle) => void
}

export function StyleSelector({ value, onChange }: StyleSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {(Object.keys(STYLE_META) as DesignStyle[]).map((style) => {
        const { label, description, emoji } = STYLE_META[style]
        const selected = value === style
        return (
          <button
            key={style}
            type="button"
            onClick={() => onChange(style)}
            className={cn(
              "flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all hover:border-primary/50",
              selected
                ? "border-primary bg-primary/5 ring-1 ring-primary"
                : "border-border"
            )}
          >
            <span className="text-xl">{emoji}</span>
            <span className="text-sm font-semibold">{label}</span>
            <span className="text-xs text-muted-foreground leading-tight">{description}</span>
          </button>
        )
      })}
    </div>
  )
}
