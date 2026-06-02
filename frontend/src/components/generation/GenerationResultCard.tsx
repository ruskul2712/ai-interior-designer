"use client"

import { useState } from "react"
import Image from "next/image"
import { Heart, Download, ZoomIn } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog } from "@radix-ui/react-dialog"
import { cn } from "@/lib/utils"
import { useToggleFavorite } from "@/lib/hooks/useGenerations"
import type { GenerationResult } from "@/types/generation"

interface GenerationResultCardProps {
  result: GenerationResult
  generationId: string
  variantLabel?: string
}

export function GenerationResultCard({
  result,
  generationId,
  variantLabel,
}: GenerationResultCardProps) {
  const [lightbox, setLightbox] = useState(false)
  const { mutate: toggleFav, isPending } = useToggleFavorite()

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation()
    toggleFav(
      { generationId, resultId: result.id },
      {
        onSuccess: (updated) => {
          toast.success(updated.is_favorite ? "Added to favorites" : "Removed from favorites")
        },
      }
    )
  }

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const res = await fetch(result.url)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `design-variant-${result.variant_index + 1}.png`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error("Download failed")
    }
  }

  return (
    <>
      <div
        className="group relative aspect-square overflow-hidden rounded-xl border bg-muted cursor-pointer"
        onClick={() => setLightbox(true)}
      >
        <Image
          src={result.url}
          alt={`Design variant ${result.variant_index + 1}`}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, 50vw"
        />

        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />

        {/* Actions */}
        <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={handleFavorite}
            disabled={isPending}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
              result.is_favorite
                ? "bg-red-500 text-white"
                : "bg-black/50 text-white hover:bg-red-500"
            )}
          >
            <Heart className={cn("h-4 w-4", result.is_favorite && "fill-current")} />
          </button>
          <button
            onClick={handleDownload}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>

        {/* Zoom indicator */}
        <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-xs text-white">
            <ZoomIn className="h-3 w-3" />
            View
          </div>
        </div>

        {/* Variant label */}
        {variantLabel && (
          <div className="absolute top-2 left-2">
            <span className="rounded-full bg-black/50 px-2 py-0.5 text-xs text-white">
              {variantLabel}
            </span>
          </div>
        )}

        {result.is_favorite && (
          <div className="absolute bottom-2 left-2">
            <Heart className="h-4 w-4 fill-red-500 text-red-500" />
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightbox(false)}
        >
          <div
            className="relative max-h-[90vh] max-w-[90vw]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={result.url}
              alt="Design full view"
              width={1024}
              height={1024}
              className="rounded-lg object-contain max-h-[90vh]"
            />
            <div className="absolute top-2 right-2 flex gap-2">
              <Button size="sm" variant="secondary" onClick={handleFavorite}>
                <Heart className={cn("mr-1 h-4 w-4", result.is_favorite && "fill-red-500 text-red-500")} />
                {result.is_favorite ? "Favorited" : "Favorite"}
              </Button>
              <Button size="sm" variant="secondary" onClick={handleDownload}>
                <Download className="mr-1 h-4 w-4" />
                Download
              </Button>
              <Button size="sm" variant="outline" onClick={() => setLightbox(false)}>
                ✕
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
