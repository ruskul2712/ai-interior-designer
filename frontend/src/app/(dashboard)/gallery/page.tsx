"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ImageIcon, Heart, ExternalLink } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useGallery } from "@/lib/hooks/useGenerations"
import { STYLE_META } from "@/types/generation"
import type { GenerationListItem } from "@/types/generation"

export default function GalleryPage() {
  const { data, isLoading } = useGallery()

  const completed = data?.items.filter((g) => g.status === "completed" && g.thumbnail_url) ?? []

  return (
    <div className="container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Gallery</h1>
        <p className="text-muted-foreground mt-1">
          {completed.length > 0
            ? `${completed.length} AI-generated design${completed.length !== 1 ? "s" : ""}`
            : "All your AI-generated designs"}
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-lg" />
          ))}
        </div>
      ) : completed.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <ImageIcon className="h-16 w-16 text-muted-foreground/30 mb-4" />
          <h2 className="text-xl font-semibold mb-2">No designs yet</h2>
          <p className="text-muted-foreground mb-6 max-w-sm">
            Your AI-generated interior designs will appear here. Go to a project and generate your first design.
          </p>
          <Button asChild variant="outline">
            <Link href="/projects">Browse projects →</Link>
          </Button>
        </div>
      ) : (
        <div className="columns-2 sm:columns-3 lg:columns-4 gap-4 space-y-4">
          {completed.map((gen) => (
            <GalleryCard key={gen.id} gen={gen} />
          ))}
        </div>
      )}
    </div>
  )
}

function GalleryCard({ gen }: { gen: GenerationListItem }) {
  const [hovered, setHovered] = useState(false)
  const styleMeta = STYLE_META[gen.style]

  return (
    <Link
      href={`/projects/${gen.project_id}/generations/${gen.id}`}
      className="block break-inside-avoid rounded-lg overflow-hidden relative group"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative w-full">
        <Image
          src={gen.thumbnail_url!}
          alt={`${styleMeta.label} design`}
          width={400}
          height={400}
          className="w-full h-auto object-cover transition-transform duration-300 group-hover:scale-105"
          unoptimized
        />
        <div
          className={`absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent transition-opacity duration-200 ${
            hovered ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          className={`absolute bottom-0 left-0 right-0 p-3 transition-opacity duration-200 ${
            hovered ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="flex items-center justify-between">
            <Badge variant="secondary" className="text-xs bg-white/20 text-white border-0 backdrop-blur-sm">
              {styleMeta.emoji} {styleMeta.label}
            </Badge>
            <span className="text-white/80 text-xs">
              {formatDistanceToNow(new Date(gen.created_at), { addSuffix: true })}
            </span>
          </div>
          {gen.result_count > 1 && (
            <p className="text-white/70 text-xs mt-1">{gen.result_count} variants</p>
          )}
        </div>
      </div>
    </Link>
  )
}
