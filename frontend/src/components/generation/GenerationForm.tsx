"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { StyleSelector } from "./StyleSelector"
import { BudgetSelector } from "./BudgetSelector"
import { ColorPaletteSelector } from "./ColorPaletteSelector"
import { useStartGeneration } from "@/lib/hooks/useGenerations"
import { useAuthStore } from "@/store/auth"
import type { BudgetRange, DesignStyle } from "@/types/generation"

interface GenerationFormProps {
  projectId: string
  hasImages: boolean
}

export function GenerationForm({ projectId, hasImages }: GenerationFormProps) {
  const router = useRouter()
  const { user } = useAuthStore()
  const { mutateAsync: startGeneration, isPending } = useStartGeneration(projectId)

  const [style, setStyle] = useState<DesignStyle>("modern")
  const [budget, setBudget] = useState<BudgetRange>("medium")
  const [colorPalette, setColorPalette] = useState<string | null>(null)
  const [customPrompt, setCustomPrompt] = useState("")

  const isPro = user?.subscription?.is_pro ?? false

  const handleGenerate = async () => {
    if (!hasImages) {
      toast.error("Please upload at least one room photo first")
      return
    }
    try {
      const generation = await startGeneration({
        style,
        budget,
        color_palette: colorPalette ?? undefined,
        custom_prompt: customPrompt.trim() || undefined,
      })
      toast.success("Generation started! This takes about 30–60 seconds.")
      router.push(`/projects/${projectId}/generations/${generation.id}`)
    } catch {
      // error toast handled in hook
    }
  }

  return (
    <div className="space-y-8">
      {/* Style */}
      <div className="space-y-3">
        <div>
          <Label className="text-base font-semibold">Interior Style</Label>
          <p className="text-sm text-muted-foreground">Choose the aesthetic you want</p>
        </div>
        <StyleSelector value={style} onChange={setStyle} />
      </div>

      <Separator />

      {/* Budget */}
      <div className="space-y-3">
        <div>
          <Label className="text-base font-semibold">Budget Range</Label>
          <p className="text-sm text-muted-foreground">Guides furniture and material choices</p>
        </div>
        <BudgetSelector value={budget} onChange={setBudget} />
      </div>

      <Separator />

      {/* Color */}
      <div className="space-y-3">
        <div>
          <Label className="text-base font-semibold">Color Palette</Label>
          <p className="text-sm text-muted-foreground">Or let AI choose the best palette</p>
        </div>
        <ColorPaletteSelector value={colorPalette} onChange={setColorPalette} />
      </div>

      <Separator />

      {/* Custom prompt */}
      <div className="space-y-2">
        <Label htmlFor="custom" className="text-base font-semibold">
          Additional Instructions{" "}
          <span className="font-normal text-sm text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="custom"
          placeholder='e.g. "Add a reading nook" or "Keep the fireplace"'
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          maxLength={500}
        />
        <p className="text-xs text-muted-foreground text-right">{customPrompt.length}/500</p>
      </div>

      <Separator />

      {/* Usage info */}
      {!isPro && (
        <div className="rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">Free Plan — 3 generations total</p>
          <p className="text-muted-foreground text-xs mt-0.5">
            Upgrade to Pro for unlimited generations.
          </p>
        </div>
      )}

      <Button
        size="lg"
        className="w-full"
        onClick={handleGenerate}
        disabled={isPending || !hasImages}
      >
        {isPending ? (
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        ) : (
          <Sparkles className="mr-2 h-5 w-5" />
        )}
        {isPending ? "Starting generation…" : "Generate Design"}
      </Button>

      {!hasImages && (
        <p className="text-center text-sm text-muted-foreground">
          Upload photos to the project first
        </p>
      )}
    </div>
  )
}
