"use client"

import { cn } from "@/lib/utils"
import { BUDGET_META, type BudgetRange } from "@/types/generation"

interface BudgetSelectorProps {
  value: BudgetRange
  onChange: (budget: BudgetRange) => void
}

export function BudgetSelector({ value, onChange }: BudgetSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {(Object.keys(BUDGET_META) as BudgetRange[]).map((budget) => {
        const { label, description, range } = BUDGET_META[budget]
        const selected = value === budget
        return (
          <button
            key={budget}
            type="button"
            onClick={() => onChange(budget)}
            className={cn(
              "flex flex-col gap-0.5 rounded-lg border p-3 text-left transition-all hover:border-primary/50",
              selected
                ? "border-primary bg-primary/5 ring-1 ring-primary"
                : "border-border"
            )}
          >
            <span className="text-sm font-semibold">{label}</span>
            <span className="text-xs font-medium text-primary">{range}</span>
            <span className="text-xs text-muted-foreground">{description}</span>
          </button>
        )
      })}
    </div>
  )
}
