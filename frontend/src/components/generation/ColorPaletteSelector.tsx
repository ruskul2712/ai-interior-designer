"use client"

import { cn } from "@/lib/utils"
import { COLOR_PALETTES } from "@/types/generation"

interface ColorPaletteSelectorProps {
  value: string | null
  onChange: (paletteId: string | null) => void
}

export function ColorPaletteSelector({ value, onChange }: ColorPaletteSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onChange(null)}
        className={cn(
          "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-all",
          value === null
            ? "border-primary bg-primary/5 ring-1 ring-primary font-medium"
            : "border-border hover:border-primary/50"
        )}
      >
        <span className="text-muted-foreground">✦</span>
        AI Choice
      </button>

      {COLOR_PALETTES.map((palette) => (
        <button
          key={palette.id}
          type="button"
          onClick={() => onChange(palette.id)}
          className={cn(
            "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-all",
            value === palette.id
              ? "border-primary bg-primary/5 ring-1 ring-primary font-medium"
              : "border-border hover:border-primary/50"
          )}
        >
          <div className="flex -space-x-1">
            {palette.colors.slice(0, 4).map((color, i) => (
              <div
                key={i}
                className="h-4 w-4 rounded-full border border-white"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          {palette.label}
        </button>
      ))}
    </div>
  )
}
